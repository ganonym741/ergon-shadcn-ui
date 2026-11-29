import * as React from 'react'
import {
  Bold,
  Italic,
  Code,
  Heading2,
  Quote,
  List,
  ListOrdered,
  ListTodo,
  Table2,
  Minus,
  GitBranch,
  Link,
  ImagePlus,
  Upload,
  Undo2,
  Redo2,
  Columns2,
  FileText,
  Eye,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { StreamingMarkdown, type StreamingMarkdownProps } from '@/components/ui/streaming-markdown'
import { useControllableState, useDebouncedValue } from '@/components/ui/util'
import { cn } from '@/lib/utils'
import { clamp, productURL } from '@/components/ui/product-utils'
import {
  markdownCommand,
  replaceMarkdown,
  mapMarkdownSelection,
  markdownLabel,
  markdownDestination,
  type MarkdownSelection,
  type MarkdownCommand,
} from '@/components/ui/markdown-editor-utils'
const MermaidDiagram = React.lazy(() => import('@/components/ui/markdown-editor-diagram'))

export type MarkdownEditorMode = 'edit' | 'split' | 'preview'
export interface MarkdownImage {
  src: string
  alt?: string
}
export type MarkdownImageUploader = (
  file: File,
  options: { signal: AbortSignal; onProgress: (percent: number) => void },
) => string | MarkdownImage | Promise<string | MarkdownImage>
export interface MarkdownEditorProps extends Omit<
  React.ComponentProps<'div'>,
  'defaultValue' | 'onChange'
> {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  mode?: MarkdownEditorMode
  defaultMode?: MarkdownEditorMode
  onModeChange?: (mode: MarkdownEditorMode) => void
  label?: string
  name?: string
  placeholder?: string
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  height?: number
  maxLength?: number
  previewDebounce?: number
  toolbar?: boolean
  status?: boolean
  mermaid?: boolean
  renderDiagram?: StreamingMarkdownProps['renderDiagram']
  previewOptions?: Pick<
    StreamingMarkdownProps,
    'breaks' | 'allowImages' | 'renderCode' | 'renderImage' | 'renderMath'
  >
  onImageUpload?: MarkdownImageUploader
  onImageUploadError?: (error: Error, file: File) => void
  maxImageSize?: number
  imageAccept?: string
}
interface Snapshot {
  value: string
  selection: MarkdownSelection
  focus?: boolean
}
export interface MarkdownEditorApi {
  value: string
  mode: MarkdownEditorMode
  setMode: (mode: MarkdownEditorMode) => void
  command: (command: MarkdownCommand) => void
  insertLink: (url: string, text?: string, image?: boolean) => boolean
  uploadImage: (file: File) => Promise<void>
  cancelUpload: () => void
  focus: () => void
  undo: () => void
  redo: () => void
  canUndo: boolean
  canRedo: boolean
  uploading: boolean
}
interface EditorContext extends MarkdownEditorApi {
  disabled: boolean
  readOnly: boolean
  label: string
  name?: string
  placeholder: string
  required: boolean
  maxLength: number
  previewDebounce: number
  mermaid: boolean
  renderDiagram?: StreamingMarkdownProps['renderDiagram']
  previewOptions?: MarkdownEditorProps['previewOptions']
  imageAccept: string
  canUpload: boolean
  input: React.RefObject<HTMLTextAreaElement | null>
  selection: React.RefObject<MarkdownSelection>
  change: (next: string, selection: MarkdownSelection) => void
  error: string
  uploadLabel: string
  progress?: number
}
const Context = React.createContext<EditorContext | null>(null)
function useEditor() {
  const value = React.useContext(Context)
  if (!value) throw new Error('Markdown Editor parts need MarkdownEditor.')
  return value
}
export function useMarkdownEditor(): MarkdownEditorApi {
  return useEditor()
}

export function MarkdownEditor({
  value: supplied,
  defaultValue = '',
  onValueChange,
  mode: suppliedMode,
  defaultMode = 'split',
  onModeChange,
  label = 'Markdown',
  name,
  placeholder = 'Write your story in Markdown…',
  disabled = false,
  readOnly = false,
  required = false,
  height = 440,
  maxLength = 100000,
  previewDebounce = 150,
  toolbar = true,
  status = true,
  mermaid = true,
  renderDiagram,
  previewOptions,
  onImageUpload,
  onImageUploadError,
  maxImageSize = 10 * 1024 * 1024,
  imageAccept = 'image/png,image/jpeg,image/webp,image/gif',
  className,
  style,
  children,
  ...props
}: MarkdownEditorProps) {
  const [value, setValue] = useControllableState({
      value: supplied,
      defaultValue,
      onChange: onValueChange,
    }),
    [mode, setMode] = useControllableState({
      value: suppliedMode,
      defaultValue: defaultMode,
      onChange: onModeChange,
    })
  const input = React.useRef<HTMLTextAreaElement>(null),
    selection = React.useRef<MarkdownSelection>({ start: 0, end: 0 }),
    current = React.useRef(value),
    expected = React.useRef(value)
  const pending = React.useRef<Snapshot | null>(null),
    history = React.useRef<{
      past: Snapshot[]
      future: Snapshot[]
      inputAt: number
      inputEnd: number
    }>({ past: [], future: [], inputAt: 0, inputEnd: -1 })
  const active = React.useRef<{
    controller: AbortController
    anchor: MarkdownSelection | null
  } | null>(null)
  const [version, refresh] = React.useReducer((number) => number + 1, 0),
    [error, setError] = React.useState(''),
    [upload, setUpload] = React.useState<{ busy: boolean; label: string; progress?: number }>({
      busy: false,
      label: '',
    })
  const limit = Math.round(clamp(maxLength, 100, 1000000)),
    latest = React.useRef({
      disabled,
      readOnly,
      onImageUpload,
      onImageUploadError,
      maxImageSize,
      imageAccept,
      limit,
    })
  latest.current = {
    disabled,
    readOnly,
    onImageUpload,
    onImageUploadError,
    maxImageSize,
    imageAccept,
    limit,
  }
  const cancelUpload = React.useCallback(() => {
    active.current?.controller.abort()
    active.current = null
    setUpload({ busy: false, label: 'Image upload cancelled.' })
  }, [])
  React.useEffect(
    () => () => {
      active.current?.controller.abort()
      active.current = null
    },
    [],
  )
  React.useEffect(() => {
    if (disabled || readOnly) {
      active.current?.controller.abort()
      active.current = null
      setUpload({ busy: false, label: '' })
    }
  }, [disabled, readOnly])
  React.useLayoutEffect(() => {
    if (value !== expected.current) {
      const hadHistory = history.current.past.length > 0 || history.current.future.length > 0
      history.current = { past: [], future: [], inputAt: 0, inputEnd: -1 }
      if (hadHistory) refresh()
      if (active.current) active.current.anchor = null
    }
    expected.current = value
    current.current = value
    const next = pending.current
    if (next) {
      pending.current = null
      if (next.value === value) {
        if (next.focus !== false) input.current?.focus({ preventScroll: true })
        input.current?.setSelectionRange(next.selection.start, next.selection.end)
        selection.current = next.selection
      }
    }
  }, [value, version])
  const write = (
    next: string,
    range: MarkdownSelection,
    kind: 'input' | 'command' | 'history' = 'command',
    focus = true,
  ) => {
    if (latest.current.disabled || latest.current.readOnly) return false
    const before = current.current
    if (kind !== 'history' && next.length > latest.current.limit && next.length > before.length) {
      setError(`Keep the document within ${latest.current.limit.toLocaleString()} characters.`)
      return false
    }
    if (next === before) return true
    if (active.current?.anchor)
      active.current.anchor = mapMarkdownSelection(before, next, active.current.anchor)
    const h = history.current
    if (kind !== 'history') {
      const now = Date.now(),
        coalesce =
          kind === 'input' &&
          h.inputAt > 0 &&
          now - h.inputAt < 600 &&
          selection.current.start === selection.current.end &&
          selection.current.start === h.inputEnd
      if (!coalesce)
        h.past = [...h.past, { value: before, selection: { ...selection.current } }].slice(-50)
      h.future = []
      h.inputAt = kind === 'input' ? now : 0
      h.inputEnd = range.end
    }
    current.current = next
    expected.current = next
    selection.current = range
    if (kind !== 'input') pending.current = { value: next, selection: range, focus }
    setError('')
    setValue(next)
    refresh()
    return true
  }
  const command = (type: MarkdownCommand) => {
    const edit = markdownCommand(current.current, selection.current, type)
    write(edit.value, edit.selection)
  }
  const insertLink = (url: string, text?: string, image = false) => {
    const safe = productURL(url, image)
    if (!safe) {
      setError('Enter a supported URL.')
      return false
    }
    const selected = current.current.slice(selection.current.start, selection.current.end),
      labelText = text ?? (selected || (image ? 'Image description' : 'Link text'))
    const edit = replaceMarkdown(
      current.current,
      selection.current,
      `${image ? '!' : ''}[${markdownLabel(labelText)}](${markdownDestination(safe)})`,
    )
    return write(edit.value, edit.selection)
  }
  const undo = () => {
    const h = history.current,
      last = h.past[h.past.length - 1]
    if (!last || disabled || readOnly) return
    h.future = [...h.future, { value: current.current, selection: { ...selection.current } }]
    h.past = h.past.slice(0, -1)
    h.inputAt = 0
    write(last.value, last.selection, 'history')
  }
  const redo = () => {
    const h = history.current,
      last = h.future[h.future.length - 1]
    if (!last || disabled || readOnly) return
    h.past = [...h.past, { value: current.current, selection: { ...selection.current } }]
    h.future = h.future.slice(0, -1)
    h.inputAt = 0
    write(last.value, last.selection, 'history')
  }
  const uploadImage = async (file: File) => {
    const settings = latest.current
    if (settings.disabled || settings.readOnly || active.current || !settings.onImageUpload) return
    const task = {
      controller: new AbortController(),
      anchor: { ...selection.current } as MarkdownSelection | null,
    }
    active.current = task
    setError('')
    setUpload({ busy: true, label: `Uploading ${file.name}` })
    const valid = () => active.current === task && !task.controller.signal.aborted
    try {
      const accepted = settings.imageAccept
        .split(',')
        .map((type) => type.trim().toLowerCase())
        .some((type) =>
          type.startsWith('.')
            ? file.name.toLowerCase().endsWith(type)
            : type.endsWith('/*')
              ? file.type.startsWith(type.slice(0, -1))
              : file.type === type,
        )
      if (!file.type.startsWith('image/') || !accepted)
        throw new Error('Choose a supported image file.')
      if (file.size > settings.maxImageSize)
        throw new Error(
          `Image must be smaller than ${Math.round(settings.maxImageSize / 1024 / 1024)} MB.`,
        )
      const response = await settings.onImageUpload(file, {
        signal: task.controller.signal,
        onProgress: (percent) => {
          if (valid() && Number.isFinite(percent))
            setUpload({
              busy: true,
              label: `Uploading ${file.name}`,
              progress: clamp(percent, 0, 100),
            })
        },
      })
      if (!valid()) return
      const image = typeof response === 'string' ? { src: response, alt: file.name } : response
      if (!image || typeof image.src !== 'string' || !productURL(image.src, true))
        throw new Error('The upload must return a supported image URL.')
      if (!task.anchor)
        throw new Error(
          'The image insertion position was replaced. Choose a new position and upload again.',
        )
      const edit = replaceMarkdown(
        current.current,
        task.anchor,
        `![${markdownLabel(image.alt ?? file.name)}](${markdownDestination(image.src)})`,
      )
      const sameSelection =
        selection.current.start === task.anchor.start && selection.current.end === task.anchor.end
      if (!sameSelection)
        edit.selection =
          mapMarkdownSelection(current.current, edit.value, selection.current) ?? edit.selection
      if (!write(edit.value, edit.selection, 'command', document.activeElement === input.current))
        throw new Error('The image URL could not be inserted within the document limit.')
      setUpload({ busy: false, label: `Uploaded ${file.name}` })
    } catch (failure) {
      if (valid()) {
        const reason = failure instanceof Error ? failure : new Error('Image upload failed.')
        setError(reason.message)
        setUpload({ busy: false, label: '' })
        latest.current.onImageUploadError?.(reason, file)
      }
    } finally {
      if (active.current === task) active.current = null
    }
  }
  const context: EditorContext = {
    value,
    mode,
    setMode,
    command,
    insertLink,
    uploadImage,
    cancelUpload,
    focus: () => {
      input.current?.focus({ preventScroll: true })
      input.current?.setSelectionRange(selection.current.start, selection.current.end)
    },
    undo,
    redo,
    canUndo: history.current.past.length > 0,
    canRedo: history.current.future.length > 0,
    uploading: upload.busy,
    disabled,
    readOnly,
    label,
    name,
    placeholder,
    required,
    maxLength: limit,
    previewDebounce: clamp(previewDebounce, 0, 2000),
    mermaid,
    renderDiagram,
    previewOptions,
    imageAccept,
    canUpload: !!onImageUpload,
    input,
    selection,
    change: (next, range) => {
      write(next, range, 'input')
    },
    error,
    uploadLabel: upload.label,
    progress: upload.progress,
  }
  return (
    <Context.Provider value={context}>
      <div
        {...props}
        data-slot="markdown-editor"
        data-mode={mode}
        data-disabled={disabled || undefined}
        data-readonly={readOnly || undefined}
        className={cn(
          '@container/markdown-editor min-w-0 overflow-hidden rounded-xl border bg-background text-foreground shadow-sm',
          className,
        )}
        style={
          {
            '--markdown-editor-height': `${clamp(height, 240, 1200)}px`,
            ...style,
          } as React.CSSProperties
        }
      >
        {children ?? (
          <>
            {toolbar && <MarkdownEditorToolbar />}
            <MarkdownEditorContent />
            {status && <MarkdownEditorStatus />}
          </>
        )}
        {error && (
          <p role="alert" className="border-t px-4 py-2 text-xs text-destructive">
            {error}
          </p>
        )}
      </div>
    </Context.Provider>
  )
}
export function MarkdownEditorContent({
  className,
  children,
  ...props
}: React.ComponentProps<'div'>) {
  const c = useEditor()
  return (
    <div
      {...props}
      data-slot="markdown-editor-content"
      className={cn(
        'grid h-[var(--markdown-editor-height)] min-h-0 min-w-0',
        c.mode === 'split'
          ? 'grid-cols-1 grid-rows-2 @min-[560px]/markdown-editor:grid-cols-2 @min-[560px]/markdown-editor:grid-rows-1'
          : 'grid-cols-1 grid-rows-1',
        className,
      )}
    >
      {children ?? (
        <>
          <MarkdownEditorInput />
          <MarkdownEditorPreview />
        </>
      )}
    </div>
  )
}
export function MarkdownEditorInput({
  className,
  onChange,
  onSelect,
  onKeyDown,
  onPaste,
  onDrop,
  ref,
  ...props
}: Omit<React.ComponentProps<'textarea'>, 'value' | 'defaultValue'>) {
  const c = useEditor(),
    remember = () => {
      const el = c.input.current
      if (el) c.selection.current = { start: el.selectionStart, end: el.selectionEnd }
    }
  React.useImperativeHandle(ref, () => c.input.current!)
  return (
    <div
      hidden={c.mode === 'preview'}
      data-slot="markdown-editor-source"
      className={cn(
        'min-h-0 min-w-0',
        c.mode === 'split' &&
          'border-b @min-[560px]/markdown-editor:border-e @min-[560px]/markdown-editor:border-b-0',
      )}
    >
      <textarea
        {...props}
        ref={c.input}
        data-slot="markdown-editor-input"
        aria-label={props['aria-label'] ?? `${c.label} source`}
        name={props.name ?? c.name}
        required={props.required ?? c.required}
        value={c.value}
        disabled={c.disabled || props.disabled}
        readOnly={c.readOnly || props.readOnly}
        placeholder={props.placeholder ?? c.placeholder}
        maxLength={c.maxLength}
        spellCheck={props.spellCheck ?? false}
        className={cn(
          'block size-full min-h-0 min-w-0 resize-none overflow-auto bg-muted/15 p-4 font-mono text-sm leading-6 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60',
          className,
        )}
        onChange={(event) => {
          onChange?.(event)
          if (!event.defaultPrevented)
            c.change(event.target.value, {
              start: event.target.selectionStart,
              end: event.target.selectionEnd,
            })
        }}
        onSelect={(event) => {
          remember()
          onSelect?.(event)
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event)
          if (
            event.defaultPrevented ||
            event.nativeEvent.isComposing ||
            c.disabled ||
            c.readOnly ||
            !(event.ctrlKey || event.metaKey)
          )
            return
          const key = event.key.toLowerCase()
          if (key === 'b' || key === 'i' || key === 'e') {
            event.preventDefault()
            remember()
            c.command(key === 'b' ? 'bold' : key === 'i' ? 'italic' : 'code')
          } else if (key === 'z' || key === 'y') {
            event.preventDefault()
            if (key === 'y' || event.shiftKey) c.redo()
            else c.undo()
          }
        }}
        onPaste={(event) => {
          onPaste?.(event)
          const image = Array.from(event.clipboardData.files).find((file) =>
            file.type.startsWith('image/'),
          )
          if (!event.defaultPrevented && image && c.canUpload && !c.disabled && !c.readOnly) {
            event.preventDefault()
            remember()
            void c.uploadImage(image)
          }
        }}
        onDragOver={(event) => {
          props.onDragOver?.(event)
          if (
            c.canUpload &&
            !c.disabled &&
            !c.readOnly &&
            event.dataTransfer.types.includes('Files')
          )
            event.preventDefault()
        }}
        onDrop={(event) => {
          onDrop?.(event)
          const image = Array.from(event.dataTransfer.files).find((file) =>
            file.type.startsWith('image/'),
          )
          if (!event.defaultPrevented && image && c.canUpload && !c.disabled && !c.readOnly) {
            event.preventDefault()
            remember()
            void c.uploadImage(image)
          }
        }}
      />
    </div>
  )
}
export function MarkdownEditorPreview({
  className,
  children,
  ...props
}: React.ComponentProps<'div'>) {
  const c = useEditor(),
    content = useDebouncedValue(c.value, c.previewDebounce)
  return (
    <div
      {...props}
      hidden={c.mode === 'edit'}
      data-slot="markdown-editor-preview"
      role={props.role ?? 'region'}
      aria-label={props['aria-label'] ?? `${c.label} preview`}
      tabIndex={props.tabIndex ?? 0}
      className={cn(
        'min-h-0 min-w-0 overflow-auto p-4 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
        className,
      )}
    >
      {c.mode !== 'edit' &&
        (children ??
          (content ? (
            <StreamingMarkdown
              {...c.previewOptions}
              content={content}
              maxCharacters={c.maxLength}
              textAnimation="none"
              renderDiagram={
                c.renderDiagram ??
                (c.mermaid
                  ? (source) => (
                      <React.Suspense
                        fallback={
                          <p role="status" className="text-xs text-muted-foreground">
                            Loading diagram renderer…
                          </p>
                        }
                      >
                        <MermaidDiagram source={source} />
                      </React.Suspense>
                    )
                  : undefined)
              }
            />
          ) : (
            <p className="text-sm text-muted-foreground">Your preview will appear here.</p>
          )))}
    </div>
  )
}
export function MarkdownEditorStatus({ className, ...props }: React.ComponentProps<'div'>) {
  const c = useEditor(),
    words = c.value.trim() ? c.value.trim().split(/\s+/).length : 0
  return (
    <div
      {...props}
      data-slot="markdown-editor-status"
      className={cn(
        'flex flex-wrap items-center justify-between gap-2 border-t px-3 py-2 text-[11px] text-muted-foreground',
        className,
      )}
    >
      <span>
        {words.toLocaleString()} words · {c.value.length.toLocaleString()} /{' '}
        {c.maxLength.toLocaleString()} characters
      </span>
      <span role="status">
        {c.uploading ? (
          <span className="inline-flex items-center gap-2">
            {c.uploadLabel}
            {c.progress !== undefined && ` ${Math.round(c.progress)}%`}
            <button
              type="button"
              onClick={c.cancelUpload}
              className="rounded p-1 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Cancel image upload"
            >
              <X className="size-3" />
            </button>
          </span>
        ) : (
          c.uploadLabel ||
          (c.readOnly ? 'Read only' : c.disabled ? 'Disabled' : 'Markdown supported')
        )}
      </span>
    </div>
  )
}
export function MarkdownEditorToolbar({ className, ...props }: React.ComponentProps<'div'>) {
  const c = useEditor(),
    file = React.useRef<HTMLInputElement>(null),
    [dialog, setDialog] = React.useState<'link' | 'image' | null>(null),
    [url, setURL] = React.useState(''),
    [text, setText] = React.useState(''),
    [dialogError, setDialogError] = React.useState('')
  const dialogErrorId = React.useId()
  const commands: [MarkdownCommand, string, React.ElementType][] = [
    ['bold', 'Bold (Ctrl/⌘+B)', Bold],
    ['italic', 'Italic (Ctrl/⌘+I)', Italic],
    ['heading', 'Heading', Heading2],
    ['quote', 'Block quote', Quote],
    ['bullet', 'Bullet list', List],
    ['ordered', 'Numbered list', ListOrdered],
    ['task', 'Task list', ListTodo],
    ['code', 'Inline code (Ctrl/⌘+E)', Code],
    ['fence', 'Code block', FileText],
    ['table', 'Table', Table2],
    ['divider', 'Divider', Minus],
    ['diagram', 'Mermaid diagram', GitBranch],
  ]
  const blocked = c.disabled || c.readOnly || c.mode === 'preview'
  const action = (label: string, Icon: React.ElementType, click: () => void, off = false) => (
    <button
      key={label}
      type="button"
      title={label}
      aria-label={label}
      disabled={blocked || off}
      onMouseDown={(event) => event.preventDefault()}
      onClick={click}
      className="inline-flex size-8 shrink-0 items-center justify-center rounded-md outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-35 disabled:pointer-events-none"
    >
      <Icon aria-hidden className="size-4" />
    </button>
  )
  const open = (kind: 'link' | 'image') => {
    setDialog(kind)
    setURL('')
    setDialogError('')
    setText(c.value.slice(c.selection.current.start, c.selection.current.end))
  }
  return (
    <div
      {...props}
      data-slot="markdown-editor-toolbar"
      className={cn('flex flex-wrap items-center justify-between gap-2 border-b p-2', className)}
    >
      <div
        role="group"
        aria-label="Markdown formatting"
        className="flex min-w-0 flex-wrap items-center gap-0.5"
      >
        {action('Undo', Undo2, c.undo, !c.canUndo)}
        {action('Redo', Redo2, c.redo, !c.canRedo)}
        <span aria-hidden className="mx-1 h-5 w-px bg-border" />
        {commands.map(([command, label, Icon]) => action(label, Icon, () => c.command(command)))}
        {action('Insert link', Link, () => open('link'))}
        {action('Insert image from URL', ImagePlus, () => open('image'))}
        {c.canUpload && action('Upload image', Upload, () => file.current?.click(), c.uploading)}
        <input
          ref={file}
          type="file"
          accept={c.imageAccept}
          hidden
          aria-label="Choose image file"
          onChange={(event) => {
            const selected = event.target.files?.[0]
            event.target.value = ''
            if (selected) void c.uploadImage(selected)
          }}
        />
      </div>
      <div role="group" aria-label="Editor view" className="inline-flex rounded-lg border p-0.5">
        {(
          [
            ['edit', 'Write', FileText],
            ['split', 'Split', Columns2],
            ['preview', 'Preview', Eye],
          ] as const
        ).map(([mode, label, Icon]) => (
          <button
            key={mode}
            type="button"
            aria-pressed={c.mode === mode}
            aria-label={`${label} mode`}
            title={`${label} mode`}
            onClick={() => c.setMode(mode)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring',
              c.mode === mode
                ? 'bg-primary/10 text-primary'
                : 'text-muted-foreground hover:bg-accent',
            )}
          >
            <Icon aria-hidden className="size-3.5" />
            {label}
          </button>
        ))}
      </div>
      <Dialog
        open={dialog !== null}
        onOpenChange={(value) => {
          if (!value) setDialog(null)
        }}
      >
        <DialogContent
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            c.focus()
          }}
        >
          <DialogHeader>
            <DialogTitle>{dialog === 'image' ? 'Insert image' : 'Insert link'}</DialogTitle>
            <DialogDescription>
              {dialog === 'image'
                ? 'Use an image URL from your storage provider.'
                : 'Add a destination for the selected text.'}
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault()
              if (!productURL(url, dialog === 'image')) {
                setDialogError('Enter a supported URL.')
                return
              }
              if (c.insertLink(url, text || undefined, dialog === 'image')) setDialog(null)
              else setDialogError('The insertion could not fit within the document limit.')
            }}
          >
            <label className="block space-y-1 text-sm">
              <span>{dialog === 'image' ? 'Image description' : 'Link text'}</span>
              <input
                className="h-9 w-full rounded-md border bg-background px-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={text}
                onChange={(event) => setText(event.target.value)}
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span>URL</span>
              <input
                className="h-9 w-full rounded-md border bg-background px-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={url}
                aria-invalid={!!dialogError}
                aria-describedby={dialogError ? dialogErrorId : undefined}
                onChange={(event) => setURL(event.target.value)}
                required
                placeholder="https://…"
              />
            </label>
            {dialogError && (
              <p id={dialogErrorId} role="alert" className="text-xs text-destructive">
                {dialogError}
              </p>
            )}
            <Button type="submit" disabled={!url.trim() || blocked}>
              Insert
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

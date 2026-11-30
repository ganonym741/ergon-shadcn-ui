import * as React from 'react'
import {
  MarkdownEditor,
  type MarkdownEditorMode,
  type MarkdownImageUploader,
} from '@/components/ui/markdown-editor'
import { Button } from '@/components/ui/button'
import type { PreviewProps } from './preview'
export default function MarkdownEditorPreview({ config: v, onEvent }: PreviewProps) {
  const [value, setValue] = React.useState(String(v.content)),
    [mode, setMode] = React.useState(v.mode as MarkdownEditorMode),
    urls = React.useRef<string[]>([])
  React.useEffect(
    () => () => {
      urls.current.forEach((url) => URL.revokeObjectURL(url))
    },
    [],
  )
  const upload: MarkdownImageUploader = async (file, { signal, onProgress }) => {
    onEvent({
      type: 'upload:start',
      value: { name: file.name, mode: v.uploadMode },
      time: Date.now(),
    })
    if (v.uploadMode === 'Custom endpoint') {
      const body = new FormData()
      body.append('file', file)
      const response = await fetch(String(v.uploadEndpoint), { method: 'POST', body, signal })
      if (!response.ok) throw new Error(`Upload failed (${response.status})`)
      const result = await response.json()
      if (typeof result.url !== 'string' && typeof result.src !== 'string')
        throw new Error('Endpoint must return { url: string } or { src: string }.')
      return result.url ?? result.src
    }
    for (let step = 1; step <= 4; step++) {
      if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
      await new Promise<void>((resolve, reject) => {
        const abort = () => {
          clearTimeout(timer)
          reject(new DOMException('Aborted', 'AbortError'))
        }
        const timer = setTimeout(
          () => {
            signal.removeEventListener('abort', abort)
            resolve()
          },
          Number(v.uploadDelay) / 4,
        )
        signal.addEventListener('abort', abort, { once: true })
      })
      onProgress(step * 25)
    }
    if (v.uploadFailure)
      throw new Error('Simulated upload failure. Try again with this setting disabled.')
    const src = URL.createObjectURL(file)
    urls.current.push(src)
    return src
  }
  return (
    <div className="w-full min-w-0 space-y-4">
      <p className="text-xs leading-5 text-muted-foreground">
        Write, preview or split the editor. Mermaid blocks render diagrams.{' '}
        {v.uploadMode === 'Local preview'
          ? 'Image uploads use temporary local URLs; no files are sent to a server.'
          : v.uploadMode === 'Custom endpoint'
            ? 'Image files POST to the configured endpoint as multipart field “file”.'
            : 'Provide onImageUpload to enable file uploads; image URLs remain available.'}
      </p>
      <MarkdownEditor
        value={value}
        onValueChange={(next) => {
          setValue(next)
          onEvent({ type: 'change', value: { characters: next.length }, time: Date.now() })
        }}
        mode={mode}
        onModeChange={(next) => {
          setMode(next)
          onEvent({ type: 'mode', value: next, time: Date.now() })
        }}
        height={Number(v.height)}
        maxLength={Number(v.maxLength)}
        previewDebounce={Number(v.debounce)}
        readOnly={!!v.readOnly}
        disabled={!!v.disabled}
        toolbar={!!v.toolbar}
        status={!!v.status}
        mermaid={!!v.mermaid}
        onImageUpload={v.uploadMode === 'Disabled' ? undefined : upload}
        onImageUploadError={(error) =>
          onEvent({ type: 'upload:error', value: error.message, time: Date.now() })
        }
        maxImageSize={Number(v.maxImageSize) * 1024 * 1024}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setValue(String(v.content))}
        >
          Reset document
        </Button>
        <span className="text-xs text-muted-foreground">
          Your application owns saved content and upload destinations.
        </span>
      </div>
    </div>
  )
}

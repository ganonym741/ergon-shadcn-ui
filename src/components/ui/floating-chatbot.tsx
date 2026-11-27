import * as React from 'react'
import { Dialog } from 'radix-ui'
import { ArrowUp, Bot, MessageCircle, RotateCcw, Square, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Conversation, type ConversationProps } from '@/components/ui/conversation'
import { PromptComposer, PromptComposerEditor } from '@/components/ui/prompt-composer'
import { useUIConfig } from '@/components/ui/config-provider'
import { clamp, productId, productURL } from '@/components/ui/product-utils'
import { useControllableState, useMediaQuery } from '@/components/ui/util'
import { useTextStream } from '@/components/ui/text-stream'
import { cn } from '@/lib/utils'

export interface FloatingChatbotMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  status?: 'complete' | 'streaming' | 'error' | 'cancelled'
}
export type FloatingChatbotResponse = string | AsyncIterable<string>
export type FloatingChatbotLauncherState = 'idle' | 'yes' | 'no' | 'loading' | 'waiting' | 'warning'
export interface FloatingChatbotProps extends Omit<React.ComponentProps<'div'>, 'onError'> {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  messages?: FloatingChatbotMessage[]
  defaultMessages?: FloatingChatbotMessage[]
  onMessagesChange?: (messages: FloatingChatbotMessage[]) => void
  /** Call your server, which owns credentials and provider-specific stream parsing. Chunks are text deltas. */
  onSendMessage?: (
    text: string,
    options: { messages: readonly FloatingChatbotMessage[]; signal: AbortSignal },
  ) => FloatingChatbotResponse | Promise<FloatingChatbotResponse>
  onError?: (error: Error) => void
  title?: string
  description?: string
  avatar?: React.ReactNode
  /** Visual content inside the accessible launcher button: an image, animation or custom component. */
  launcher?: React.ReactNode
  yesState?: React.ReactNode
  noState?: React.ReactNode
  loadingState?: React.ReactNode
  waitingState?: React.ReactNode
  warningState?: React.ReactNode
  /** auto: loading while responding, waiting while composing an open chat, otherwise idle. */
  launcherState?: FloatingChatbotLauncherState | 'auto'
  launcherSize?: number
  /** system follows reduced motion; full explicitly enables animation; none disables it. Hidden pages always pause. */
  motion?: 'system' | 'full' | 'none'
  launcherLabel?: string
  greeting?: string
  greetingAnimation?: 'none' | 'typewriter'
  /** Graphemes revealed per second. Defaults to 40. */
  greetingCharactersPerSecond?: number
  /** Pause in milliseconds after typing before replaying. Defaults to 5000; 0 plays once. */
  greetingLoopInterval?: number
  unreadCount?: number
  side?: 'right' | 'left'
  position?: 'fixed' | 'absolute'
  offset?: number
  width?: number
  height?: number
  disabled?: boolean
  placeholder?: string
  maxLength?: number
  suggestions?: readonly string[]
  footer?: React.ReactNode
  renderMessage?: ConversationProps['renderMessage']
  dismissOnOutsideClick?: boolean
}
export interface FloatingChatbotContextValue {
  open: boolean
  setOpen: (open: boolean) => void
  messages: FloatingChatbotMessage[]
  draft: string
  setDraft: (text: string) => void
  busy: boolean
  error: string
  send: (text: string) => Promise<void>
  stop: () => void
  retry: () => void
  clear: () => void
  canRetry: boolean
  available: boolean
  unread: number
  title: string
  description: string
  titleId: string
  descriptionId: string
  direction: 'ltr' | 'rtl'
  motionAllowed: boolean
  launcherState: FloatingChatbotLauncherState
  config: FloatingChatbotProps
}
const Context = React.createContext<FloatingChatbotContextValue | null>(null)
export function useFloatingChatbot(): FloatingChatbotContextValue {
  const value = React.useContext(Context)
  if (!value) throw new Error('Floating Chatbot parts must be used inside FloatingChatbot.')
  return value
}
const emptyMessages: FloatingChatbotMessage[] = []
/** A nonmodal, floating chat composition. No requests, credentials or persistence are built in. */
export function FloatingChatbot({
  open: providedOpen,
  defaultOpen = false,
  onOpenChange,
  messages: providedMessages,
  defaultMessages = emptyMessages,
  onMessagesChange,
  onSendMessage,
  onError,
  title = 'Your AI assistant',
  description = 'A little help, right when you need it.',
  side = 'right',
  position = 'fixed',
  offset = 24,
  width = 392,
  height = 560,
  launcherState: providedLauncherState = 'auto',
  launcherSize = 56,
  motion = 'system',
  maxLength = 4000,
  disabled = false,
  children,
  className,
  style,
  ...props
}: FloatingChatbotProps) {
  // Widget-only options are consumed by named parts, never spread onto a DOM node.
  const {
    avatar,
    launcher,
    yesState,
    noState,
    loadingState,
    waitingState,
    warningState,
    launcherLabel,
    greeting,
    greetingAnimation,
    greetingCharactersPerSecond,
    greetingLoopInterval,
    unreadCount,
    placeholder,
    suggestions,
    footer,
    renderMessage,
    dismissOnOutsideClick,
    ...domProps
  } = props
  const config: FloatingChatbotProps = {
    avatar,
    launcher,
    yesState,
    noState,
    loadingState,
    waitingState,
    warningState,
    motion,
    launcherLabel,
    greeting,
    greetingAnimation,
    greetingCharactersPerSecond,
    greetingLoopInterval,
    unreadCount,
    placeholder,
    suggestions,
    footer,
    renderMessage,
    dismissOnOutsideClick,
    side,
    position,
    disabled,
    maxLength: clamp(maxLength, 1, 32000),
  }
  const ui = useUIConfig(),
    direction = domProps.dir === 'rtl' || domProps.dir === 'ltr' ? domProps.dir : ui.direction
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [hidden, setHidden] = React.useState(
    () => typeof document !== 'undefined' && document.hidden,
  )
  React.useEffect(() => {
    const update = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])
  const motionAllowed = !hidden && motion !== 'none' && (motion === 'full' || !reducedMotion)
  const [open, setOpen] = useControllableState({
    value: providedOpen,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  })
  const [messages, setMessages] = useControllableState({
    value: providedMessages,
    defaultValue: defaultMessages,
    onChange: onMessagesChange,
  })
  const [draft, setDraft] = React.useState(''),
    [busy, setBusy] = React.useState(false),
    [error, setError] = React.useState(''),
    [unread, setUnread] = React.useState(0)
  const root = React.useRef<HTMLDivElement>(null),
    [boundary, setBoundary] = React.useState<{ width: number; height: number } | null>(null)
  const latest = React.useRef({ messages, open, onSendMessage, onError, disabled }),
    active = React.useRef<{ controller: AbortController; assistantId: string } | null>(null),
    failed = React.useRef<{ text: string; userId: string; assistantId: string } | null>(null)
  latest.current = { messages, open, onSendMessage, onError, disabled }
  const titleId = React.useId(),
    descriptionId = React.useId()
  React.useImperativeHandle(domProps.ref, () => root.current!)
  React.useEffect(() => {
    if (open) setUnread(0)
  }, [open])
  React.useEffect(
    () => () => {
      active.current?.controller.abort()
      active.current = null
    },
    [],
  )
  React.useLayoutEffect(() => {
    if (position !== 'absolute') return
    const parent = root.current?.offsetParent
    if (!(parent instanceof HTMLElement)) return
    const update = () => setBoundary({ width: parent.clientWidth, height: parent.clientHeight })
    update()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update)
      return () => window.removeEventListener('resize', update)
    }
    const observer = new ResizeObserver(update)
    observer.observe(parent)
    return () => observer.disconnect()
  }, [position])
  const update = (change: (messages: FloatingChatbotMessage[]) => FloatingChatbotMessage[]) =>
    setMessages((current) => {
      const next = change(current)
      latest.current.messages = next
      return next
    })
  const stop = () => {
    const request = active.current
    if (!request) return
    active.current = null
    request.controller.abort()
    setBusy(false)
    update((current) =>
      current.map((message) =>
        message.id === request.assistantId ? { ...message, status: 'cancelled' } : message,
      ),
    )
  }
  const run = async (
    text: string,
    retry?: { text: string; userId: string; assistantId: string },
  ) => {
    const handler = latest.current.onSendMessage
    if (
      active.current ||
      latest.current.disabled ||
      !handler ||
      !text.trim() ||
      text.length > config.maxLength!
    )
      return
    const user: FloatingChatbotMessage = {
      id: retry?.userId ?? productId(),
      role: 'user',
      content: text.trim(),
      status: 'complete',
    }
    const assistant: FloatingChatbotMessage = {
      id: retry?.assistantId ?? productId(),
      role: 'assistant',
      content: '',
      status: 'streaming',
    }
    const history = retry
      ? latest.current.messages.slice(
          0,
          latest.current.messages.findIndex((message) => message.id === retry.assistantId),
        )
      : [...latest.current.messages, user]
    if (
      retry &&
      (!history.some((message) => message.id === retry.userId) ||
        !latest.current.messages.some((message) => message.id === retry.assistantId))
    )
      return
    const request = { controller: new AbortController(), assistantId: assistant.id }
    active.current = request
    failed.current = null
    setBusy(true)
    setError('')
    update(() => [...history, assistant])
    const valid = () => active.current === request && !request.controller.signal.aborted
    let content = ''
    const publish = (status: FloatingChatbotMessage['status']) =>
      update((current) =>
        current.map((message) =>
          message.id === assistant.id ? { ...message, content, status } : message,
        ),
      )
    try {
      const response = await handler(user.content, {
        messages: history.map((message) => ({ ...message })),
        signal: request.controller.signal,
      })
      if (!valid()) return
      if (typeof response === 'string') content = response
      else if (response && typeof response[Symbol.asyncIterator] === 'function') {
        for await (const chunk of response) {
          if (!valid()) break
          if (typeof chunk !== 'string') throw new Error('Chat streams must yield text chunks.')
          content += chunk
          publish('streaming')
        }
      } else throw new Error('Return reply text or an async iterable of text chunks.')
      if (valid()) {
        publish('complete')
        if (!latest.current.open) setUnread((count) => count + 1)
      }
    } catch (failure) {
      if (valid()) {
        const reason =
          failure instanceof Error
            ? failure
            : new Error('The assistant could not respond. Please try again.')
        failed.current = { text: user.content, userId: user.id, assistantId: assistant.id }
        publish('error')
        setError(reason.message)
        latest.current.onError?.(reason)
      }
    } finally {
      if (active.current === request) {
        active.current = null
        setBusy(false)
      }
    }
  }
  const clear = () => {
    stop()
    failed.current = null
    setError('')
    setDraft('')
    setUnread(0)
    update(() => [])
  }
  const launcherState: FloatingChatbotLauncherState =
    providedLauncherState === 'auto'
      ? busy
        ? 'loading'
        : open && draft.trim()
          ? 'waiting'
          : 'idle'
      : providedLauncherState
  return (
    <Context.Provider
      value={{
        open,
        setOpen,
        messages,
        draft,
        setDraft,
        busy,
        error,
        send: (text) => run(text),
        stop,
        retry: () => {
          if (failed.current) void run(failed.current.text, failed.current)
        },
        clear,
        canRetry: !!failed.current,
        available: !!onSendMessage && !disabled,
        unread: clamp(unreadCount ?? unread, 0, 999),
        title,
        description,
        titleId,
        descriptionId,
        direction,
        motionAllowed,
        launcherState,
        config,
      }}
    >
      <Dialog.Root open={open} onOpenChange={setOpen} modal={false}>
        <div
          {...domProps}
          ref={root}
          dir={direction}
          data-slot="floating-chatbot"
          data-launcher-state={launcherState}
          className={cn('z-50', position === 'fixed' ? 'fixed' : 'absolute', className)}
          style={
            {
              '--chatbot-offset': `${clamp(offset, 8, 120)}px`,
              '--chatbot-launcher-size': `${clamp(launcherSize, 32, 160)}px`,
              '--chatbot-panel-width': `${clamp(width, 280, 720)}px`,
              '--chatbot-panel-height': `${clamp(height, 300, 900)}px`,
              '--chatbot-boundary-width':
                position === 'absolute' && boundary ? `min(${boundary.width}px, 100dvw)` : '100dvw',
              '--chatbot-boundary-height':
                position === 'absolute' && boundary
                  ? `min(${boundary.height}px, 100dvh)`
                  : '100dvh',
              bottom: 'max(var(--chatbot-offset), env(safe-area-inset-bottom))',
              [side]: `max(var(--chatbot-offset), env(safe-area-inset-${side}))`,
              width: 'var(--chatbot-launcher-size)',
              height: 'var(--chatbot-launcher-size)',
              ...style,
            } as React.CSSProperties
          }
        >
          {children ?? (
            <>
              <FloatingChatbotLauncher />
              <FloatingChatbotPanel />
            </>
          )}
        </div>
      </Dialog.Root>
    </Context.Provider>
  )
}
/** Original transparent SVG mascot, usable as launcher or state content. */
export function FloatingChatbotMascot(props: React.ComponentProps<'svg'>) {
  return (
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true" focusable="false" {...props}>
      <ellipse cx="48" cy="87" rx="25" ry="4" fill="currentColor" opacity=".12" />
      <path d="M28 65 23 81c-1 4 8 3 13-2M68 65l5 16c1 4-8 3-13-2" fill="var(--primary)" />
      <path d="M22 44C9 41 7 54 16 60l9 3M74 44c13-3 15 10 6 16l-9 3" fill="var(--primary)" />
      <path d="M48 25V14" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <circle cx="48" cy="11" r="5" fill="var(--primary)" />
      <rect
        x="19"
        y="25"
        width="58"
        height="50"
        rx="22"
        fill="var(--background)"
        stroke="var(--primary)"
        strokeWidth="3"
      />
      <rect x="27" y="35" width="42" height="26" rx="12" fill="var(--primary)" />
      <path
        d="M37 46v3m22-3v3"
        stroke="var(--primary-foreground)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M43 54q5 4 10 0"
        stroke="var(--primary-foreground)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="30" cy="66" r="3" fill="var(--primary)" opacity=".25" />
      <circle cx="66" cy="66" r="3" fill="var(--primary)" opacity=".25" />
    </svg>
  )
}
export function FloatingChatbotLauncher({
  children,
  className,
  ...props
}: React.ComponentProps<'button'>) {
  const c = useFloatingChatbot(),
    stateContent = c.launcherState === 'idle' ? undefined : c.config[`${c.launcherState}State`],
    content = children ?? stateContent ?? c.config.launcher,
    custom = content != null
  return (
    <Dialog.Trigger asChild>
      <button
        type="button"
        {...props}
        data-slot="floating-chatbot-launcher"
        disabled={props.disabled || c.config.disabled}
        aria-label={
          props['aria-label'] ??
          `${c.open ? 'Minimize AI chat' : (c.config.launcherLabel ?? 'Open AI chat')}${c.unread ? ` (${c.unread} unread)` : ''}`
        }
        className={cn(
          'relative flex size-full items-center justify-center rounded-full outline-none transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 disabled:pointer-events-none disabled:opacity-50',
          custom
            ? 'bg-transparent text-primary'
            : 'bg-primary text-primary-foreground shadow-lg shadow-primary/20',
          className,
        )}
      >
        <span
          data-slot="floating-chatbot-launcher-art"
          className="pointer-events-none flex size-full items-center justify-center"
        >
          {content ?? (c.open ? <X className="size-6" /> : <MessageCircle className="size-6" />)}
        </span>
        <FloatingChatbotGreeting />
        {!c.open && c.unread > 0 && (
          <span
            aria-hidden
            className="absolute end-0 top-0 grid min-w-5 place-items-center rounded-full border-2 border-background bg-primary px-1 text-[10px] font-semibold text-primary-foreground"
          >
            {c.unread > 99 ? '99+' : c.unread}
          </span>
        )}
      </button>
    </Dialog.Trigger>
  )
}
export interface FloatingChatbotImageProps extends Omit<
  React.ComponentProps<'img'>,
  'src' | 'srcSet'
> {
  src: string
  /** Optional still image while motion is disabled or the page is hidden. */
  staticSrc?: string
  fallback?: React.ReactNode
}
/** Optional visual helper. Plain images, SVGs and custom components also work as launcher/state content. */
export function FloatingChatbotImage({
  src,
  staticSrc,
  fallback,
  className,
  alt = '',
  onError,
  ...props
}: FloatingChatbotImageProps) {
  const c = useFloatingChatbot()
  const source = productURL(!c.motionAllowed && staticSrc ? staticSrc : src, true)
  const [broken, setBroken] = React.useState(false)
  React.useEffect(() => setBroken(false), [source])
  if (!source || broken)
    return <>{fallback ?? <FloatingChatbotMascot className={cn('size-full', className)} />}</>
  return (
    <img
      {...props}
      src={source}
      alt={alt}
      draggable={false}
      decoding="async"
      loading="lazy"
      data-slot="floating-chatbot-image"
      className={cn('size-full object-contain', className)}
      onError={(event) => {
        setBroken(true)
        onError?.(event)
      }}
    />
  )
}
function GreetingPlayback({
  content,
  speed,
  interval,
}: {
  content: string
  speed: number
  interval: number
}) {
  const [cycle, setCycle] = React.useState(0)
  const { text, isRevealing } = useTextStream(content, {
    streaming: true,
    textAnimation: 'typewriter',
    charactersPerSecond: speed,
    streamKey: cycle,
  })
  React.useEffect(() => {
    if (isRevealing || interval === 0) return
    const timer = setTimeout(() => setCycle((value) => value + 1), interval)
    return () => clearTimeout(timer)
  }, [isRevealing, interval, cycle])
  return <>{text}</>
}
function AnimatedGreeting({
  content,
  speed,
  interval,
}: {
  content: string
  speed: number
  interval: number
}) {
  const c = useFloatingChatbot()
  if (!c.motionAllowed || typeof Intl.Segmenter !== 'function') return <>{content}</>
  return <GreetingPlayback key={content} content={content} speed={speed} interval={interval} />
}
/** Decorative launcher greeting. Reuses the Unicode-safe text reveal used by AI messages. */
export function FloatingChatbotGreeting({
  className,
  style,
  ...props
}: Omit<React.ComponentProps<'span'>, 'children'>) {
  const c = useFloatingChatbot(),
    content = c.config.greeting
  if (c.open || !content) return null
  const animated = c.config.greetingAnimation === 'typewriter'
  const interval =
    c.config.greetingLoopInterval === undefined || !Number.isFinite(c.config.greetingLoopInterval)
      ? 5000
      : clamp(c.config.greetingLoopInterval, 0, 3600000)
  return (
    <span
      {...props}
      aria-hidden="true"
      data-slot="floating-chatbot-greeting"
      className={cn(
        'absolute bottom-2 w-max break-words rounded-xl border bg-popover px-3 py-2 text-start text-xs font-medium text-popover-foreground shadow-sm',
        c.config.side === 'left' ? 'left-full ml-3' : 'right-full mr-3',
        className,
      )}
      style={{
        maxWidth:
          'min(14rem, calc(var(--chatbot-boundary-width) - var(--chatbot-launcher-size) - 2 * var(--chatbot-offset) - 12px))',
        ...style,
      }}
    >
      {animated ? (
        <span className="relative block">
          <span className="invisible">{content}</span>
          <span data-slot="floating-chatbot-greeting-text" className="absolute inset-0">
            <AnimatedGreeting
              content={content}
              speed={c.config.greetingCharactersPerSecond ?? 40}
              interval={interval}
            />
          </span>
        </span>
      ) : (
        <span data-slot="floating-chatbot-greeting-text">{content}</span>
      )}
    </span>
  )
}
export function FloatingChatbotPanel({
  children,
  className,
  style,
  ...props
}: React.ComponentProps<typeof Dialog.Content>) {
  const c = useFloatingChatbot()
  return (
    <Dialog.Content
      {...props}
      dir={c.direction}
      aria-labelledby={c.titleId}
      aria-describedby={c.descriptionId}
      data-slot="floating-chatbot-panel"
      className={cn(
        'absolute bottom-[calc(100%+12px)] flex min-h-0 flex-col overflow-hidden rounded-2xl border bg-background text-foreground shadow-2xl outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-2 motion-reduce:animate-none',
        c.config.side === 'left' ? 'left-0' : 'right-0',
        className,
      )}
      style={{
        width:
          'min(var(--chatbot-panel-width), calc(var(--chatbot-boundary-width) - max(var(--chatbot-offset), env(safe-area-inset-left)) - max(var(--chatbot-offset), env(safe-area-inset-right))))',
        height:
          'min(var(--chatbot-panel-height), calc(var(--chatbot-boundary-height) - max(var(--chatbot-offset), env(safe-area-inset-bottom)) - var(--chatbot-launcher-size) - 24px - env(safe-area-inset-top)))',
        ...style,
      }}
      onOpenAutoFocus={(event) => {
        props.onOpenAutoFocus?.(event)
        if (!event.defaultPrevented) {
          event.preventDefault()
          requestAnimationFrame(() => {
            const panel = document
              .getElementById(c.titleId)
              ?.closest<HTMLElement>('[data-slot="floating-chatbot-panel"]')
            const focus =
              panel?.querySelector<HTMLElement>('textarea:not(:disabled)') ??
              panel?.querySelector<HTMLElement>('button:not(:disabled)') ??
              panel
            if (c.config.position === 'absolute')
              panel?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
            focus?.focus({ preventScroll: true })
          })
        }
      }}
      onInteractOutside={(event) => {
        props.onInteractOutside?.(event)
        if (!c.config.dismissOnOutsideClick) event.preventDefault()
      }}
    >
      {children ?? (
        <>
          <FloatingChatbotHeader />
          <FloatingChatbotMessages />
          <FloatingChatbotComposer />
        </>
      )}
    </Dialog.Content>
  )
}
export function FloatingChatbotHeader({
  className,
  children,
  ...props
}: React.ComponentProps<'div'>) {
  const c = useFloatingChatbot()
  return (
    <div
      {...props}
      data-slot="floating-chatbot-header"
      className={cn('flex shrink-0 items-center gap-3 border-b bg-primary/5 p-4', className)}
    >
      {children ?? (
        <>
          <span
            aria-hidden
            className="grid size-10 shrink-0 place-content-center rounded-xl bg-primary/10 text-primary"
          >
            {c.config.avatar ?? <Bot className="size-5" />}
          </span>
          <div className="min-w-0 flex-1">
            <Dialog.Title id={c.titleId} className="truncate text-sm font-semibold">
              {c.title}
            </Dialog.Title>
            <Dialog.Description
              id={c.descriptionId}
              className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground"
            >
              {c.description}
            </Dialog.Description>
          </div>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label="Clear conversation"
            disabled={!c.messages.length}
            onClick={c.clear}
          >
            <RotateCcw className="size-3.5" />
          </Button>
          <Dialog.Close asChild>
            <Button type="button" size="icon-sm" variant="ghost" aria-label="Minimize chat">
              <X className="size-4" />
            </Button>
          </Dialog.Close>
        </>
      )}
    </div>
  )
}
export function FloatingChatbotMessages({ className, ...props }: React.ComponentProps<'div'>) {
  const c = useFloatingChatbot()
  const messages = React.useMemo(
    () =>
      c.messages.map((message) => ({
        ...message,
        author: message.role === 'user' ? 'You' : c.title,
      })),
    [c.messages, c.title],
  )
  return (
    <div
      {...props}
      data-slot="floating-chatbot-messages"
      className={cn('flex min-h-0 flex-1 flex-col', className)}
    >
      <Conversation
        messages={messages}
        renderMessage={c.config.renderMessage}
        textAnimation="none"
        className="flex min-h-0 flex-1 flex-col rounded-none border-0 [&>div[tabindex]]:h-auto! [&>div[tabindex]]:min-h-0 [&>div[tabindex]]:flex-1 [&>div[tabindex]]:[scrollbar-width:none] [&>div[tabindex]::-webkit-scrollbar]:hidden"
        emptyState={
          <div className="grid min-h-40 content-center gap-3 p-3 text-center">
            <span className="mx-auto grid size-12 place-content-center rounded-2xl bg-primary/10 text-primary">
              <Bot className="size-6" />
            </span>
            <p className="text-base font-semibold">How can I help you?</p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {c.available
                ? 'Ask a question or choose a starting point below.'
                : 'Connect your AI service to enable replies.'}
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              {c.config.suggestions?.map((text, index) => (
                <Button
                  key={`${index}-${text}`}
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!c.available || c.busy}
                  className="h-auto max-w-full whitespace-normal rounded-full py-2 text-xs"
                  onClick={() => void c.send(text)}
                >
                  {text}
                </Button>
              ))}
            </div>
          </div>
        }
      />
      {c.error && (
        <div
          role="alert"
          className="flex shrink-0 items-center gap-2 border-t bg-destructive/5 px-4 py-2 text-xs text-destructive"
        >
          <span className="min-w-0 flex-1 break-words">{c.error}</span>
          {c.canRetry && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={c.busy || !c.available}
              onClick={c.retry}
            >
              Retry
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
export function FloatingChatbotComposer({ className, ...props }: React.ComponentProps<'div'>) {
  const c = useFloatingChatbot()
  const send = () => {
    if (!c.available || c.busy || !c.draft.trim() || c.draft.length > c.config.maxLength!) return
    void c.send(c.draft)
    c.setDraft('')
  }
  return (
    <div
      {...props}
      data-slot="floating-chatbot-composer"
      className={cn('shrink-0 border-t p-3', className)}
    >
      <PromptComposer
        value={c.draft}
        onValueChange={c.setDraft}
        onSubmit={send}
        disabled={!c.available}
        status={c.busy ? 'streaming' : 'idle'}
        maxFiles={0}
        maxLength={c.config.maxLength}
        placeholder={c.config.placeholder ?? 'Write a message…'}
        className="rounded-xl shadow-none [&_textarea]:min-h-16 [&_textarea]:max-h-24 [&_textarea]:resize-none"
      >
        <PromptComposerEditor />
        <div className="flex items-center gap-2 px-3 pb-2">
          <span className="min-w-0 flex-1 text-[10px] text-muted-foreground">
            Enter to send · Shift+Enter for a new line
          </span>
          <Button
            type="button"
            size="icon-sm"
            aria-label={c.busy ? 'Stop response' : 'Send message'}
            disabled={
              c.busy
                ? false
                : !c.available || !c.draft.trim() || c.draft.length > c.config.maxLength!
            }
            onClick={c.busy ? c.stop : send}
          >
            {c.busy ? <Square className="size-3.5" /> : <ArrowUp className="size-4" />}
          </Button>
        </div>
      </PromptComposer>
      {c.config.footer && (
        <div className="mt-2 text-center text-[10px] text-muted-foreground">{c.config.footer}</div>
      )}
    </div>
  )
}

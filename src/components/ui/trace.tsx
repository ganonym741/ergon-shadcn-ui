import * as React from 'react'
import { Collapsible } from 'radix-ui'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTextStream, type TextStreamOptions } from '@/components/ui/text-stream'
import { useMediaQuery } from '@/components/ui/util'

export interface TraceProps extends React.ComponentProps<'div'> {
  density?: 'comfortable' | 'compact'
  connected?: boolean
}
/** Composable rows for application-published activity, summaries, tools and sources. */
export function Trace({
  density = 'comfortable',
  connected = false,
  className,
  ...props
}: TraceProps) {
  return (
    <div
      {...props}
      role={props.role ?? (props['aria-label'] || props['aria-labelledby'] ? 'group' : undefined)}
      data-slot="trace"
      data-density={density}
      data-connected={connected}
      className={cn(
        'min-w-0 [&_a]:block [&_a]:rounded-lg [&_a]:outline-none [&_a:focus-visible]:ring-2 [&_a:focus-visible]:ring-ring [&_a:hover]:bg-accent',
        density === 'compact' ? 'space-y-0.5' : 'space-y-2',
        connected && 'border-s border-border ps-3',
        className,
      )}
    />
  )
}
export interface TraceLineProps extends React.ComponentProps<'span'> {
  status?: 'running' | 'error' | 'pending' | 'success'
}
export function TraceLine({ status, className, children, ...props }: TraceLineProps) {
  return (
    <span
      {...props}
      data-slot="trace-line"
      data-status={status}
      className={cn(
        'group/trace-line flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-2 text-start text-sm',
        status === 'error' && 'text-destructive',
        status === 'pending' && 'text-muted-foreground',
        className,
      )}
    >
      {children}
      {status && <span className="sr-only"> ({status})</span>}
    </span>
  )
}
export function TraceIcon({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      {...props}
      aria-hidden="true"
      data-slot="trace-icon"
      className={cn(
        'inline-flex size-5 shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-4 group-data-[status=error]/trace-line:text-destructive',
        className,
      )}
    />
  )
}
export function TraceTitle({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      {...props}
      data-slot="trace-title"
      className={cn(
        'min-w-0 flex-1 truncate font-medium group-data-[status=running]/trace-line:animate-pulse motion-reduce:animate-none',
        className,
      )}
    />
  )
}
export function TraceDescription({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      {...props}
      data-slot="trace-description"
      className={cn(
        'max-w-[40%] shrink-0 text-xs text-muted-foreground [overflow-wrap:anywhere]',
        className,
      )}
    />
  )
}
export interface TraceCollapsibleProps extends React.ComponentProps<typeof Collapsible.Root> {
  /** Opens while streaming until the reader explicitly chooses to open or close it. */
  streaming?: boolean
}
export function TraceCollapsible({
  className,
  streaming = false,
  open,
  defaultOpen,
  onOpenChange,
  ...props
}: TraceCollapsibleProps) {
  const [initialOpen] = React.useState(defaultOpen ?? false)
  const [readerOpen, setReaderOpen] = React.useState<boolean>()
  return (
    <Collapsible.Root
      {...props}
      open={open ?? readerOpen ?? (streaming || initialOpen)}
      onOpenChange={(next) => {
        setReaderOpen(next)
        onOpenChange?.(next)
      }}
      data-slot="trace-collapsible"
      data-streaming={streaming}
      className={cn('group/trace min-w-0', className)}
    />
  )
}
export function TraceCollapsibleTrigger({
  className,
  children,
  asChild,
  ...props
}: React.ComponentProps<typeof Collapsible.Trigger>) {
  return (
    <Collapsible.Trigger
      type="button"
      {...props}
      asChild={asChild}
      data-slot="trace-trigger"
      className={cn(
        'flex w-full min-w-0 items-center rounded-lg text-start outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 data-[state=open]:[&>svg]:rotate-90 rtl:data-[state=open]:[&>svg]:rotate-90',
        className,
      )}
    >
      {asChild ? (
        children
      ) : (
        <>
          {children}
          <ChevronRight
            aria-hidden
            className="me-2 size-4 shrink-0 text-muted-foreground transition-transform rtl:rotate-180 motion-reduce:transition-none"
          />
        </>
      )}
    </Collapsible.Trigger>
  )
}
export function TraceCollapsibleContent({
  keepMounted = false,
  forceMount,
  className,
  ...props
}: React.ComponentProps<typeof Collapsible.Content> & { keepMounted?: boolean }) {
  return (
    <Collapsible.Content
      {...props}
      forceMount={keepMounted || forceMount || undefined}
      data-slot="trace-content"
      className={cn(
        'min-w-0 py-2 ps-9 pe-2 text-sm text-muted-foreground data-[state=closed]:hidden [overflow-wrap:anywhere]',
        className,
      )}
    />
  )
}

export interface TraceTextProps
  extends Omit<React.ComponentProps<'div'>, 'children' | 'content'>, TextStreamOptions {
  /** Accumulated text from the application; append each incoming delta to this value. */
  content: string
  streaming?: boolean
  /** Change when starting a different message to reset any pending text reveal. */
  streamKey?: string | number
  showCursor?: boolean
}
/** Renders live chunks as safe text; transport, stream parsing and provider state belong to the app. */
export function TraceText({
  content,
  streaming = false,
  streamKey,
  textAnimation = 'none',
  charactersPerSecond = 60,
  showCursor = true,
  className,
  ...props
}: TraceTextProps) {
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const { text, isRevealing } = useTextStream(content, {
    streaming,
    streamKey,
    textAnimation,
    charactersPerSecond,
    immediate: reduced,
  })
  const busy = streaming || isRevealing
  return (
    <div
      {...props}
      role={props.role ?? (props['aria-label'] || props['aria-labelledby'] ? 'group' : undefined)}
      data-slot="trace-text"
      data-streaming={streaming}
      aria-busy={busy}
      className={cn(
        'min-w-0 whitespace-pre-wrap leading-relaxed [overflow-wrap:anywhere]',
        className,
      )}
    >
      {text}
      {showCursor && busy && (
        <span
          aria-hidden="true"
          data-slot="trace-cursor"
          className="ms-0.5 inline-block h-[1em] w-0.5 translate-y-0.5 animate-pulse bg-current motion-reduce:animate-none"
        />
      )}
    </div>
  )
}

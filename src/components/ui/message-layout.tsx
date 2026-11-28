import * as React from 'react'
import { cn } from '@/lib/utils'

interface MessageStyle {
  align: 'start' | 'end'
  variant: 'soft' | 'outline' | 'solid'
}
const Context = React.createContext<MessageStyle>({ align: 'start', variant: 'soft' })
export interface MessageProps extends React.ComponentProps<'article'> {
  align?: 'start' | 'end'
  variant?: 'soft' | 'outline' | 'solid'
  density?: 'comfortable' | 'compact'
}
/** Conversation layout; separate from ErgonUI's imperative notification message API. */
export function Message({
  align = 'start',
  variant = 'soft',
  density = 'comfortable',
  className,
  ...props
}: MessageProps) {
  return (
    <Context.Provider value={{ align, variant }}>
      <article
        {...props}
        data-slot="message-layout"
        data-align={align}
        data-density={density}
        className={cn(
          'grid w-full min-w-0 gap-y-1 [&:not(:has([data-slot=message-avatar]))]:gap-x-0',
          align === 'start' ? 'grid-cols-[auto_minmax(0,1fr)]' : 'grid-cols-[minmax(0,1fr)_auto]',
          density === 'compact' ? 'gap-x-2' : 'gap-x-3',
          className,
        )}
      />
    </Context.Provider>
  )
}
const column = (align: MessageStyle['align']) =>
  align === 'start' ? 'col-start-2 justify-self-start' : 'col-start-1 justify-self-end'
export function MessageGroup({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      {...props}
      role={props.role ?? 'group'}
      data-slot="message-group"
      className={cn('space-y-2', className)}
    />
  )
}
export function MessageAvatar({ className, ...props }: React.ComponentProps<'div'>) {
  const { align } = React.useContext(Context)
  return (
    <div
      {...props}
      role={props.role ?? (props['aria-label'] || props['aria-labelledby'] ? 'img' : undefined)}
      data-slot="message-avatar"
      className={cn(
        'row-start-2 grid size-9 shrink-0 self-end place-items-center overflow-hidden rounded-full border bg-background text-xs font-semibold [&_img]:size-full [&_img]:object-cover [&_svg]:size-4',
        align === 'start' ? 'col-start-1' : 'col-start-2',
        className,
      )}
    />
  )
}
/** Keeps header, bubble and footer in the row grid, so the avatar clears the footer. */
export function MessageContent({ className, ...props }: React.ComponentProps<'div'>) {
  return <div {...props} data-slot="message-content" className={cn('contents', className)} />
}
export function MessageHeader({ className, ...props }: React.ComponentProps<'div'>) {
  const { align } = React.useContext(Context)
  return (
    <div
      {...props}
      data-slot="message-header"
      className={cn(
        'row-start-1 flex min-w-0 max-w-full flex-wrap items-center gap-x-2 text-xs text-muted-foreground',
        column(align),
        className,
      )}
    />
  )
}
export function MessageBubble({ className, ...props }: React.ComponentProps<'div'>) {
  const { align, variant } = React.useContext(Context)
  return (
    <div
      {...props}
      data-slot="message-bubble"
      className={cn(
        'row-start-2 min-w-0 max-w-[min(100%,36rem)] rounded-2xl border px-4 py-3 text-sm leading-relaxed [overflow-wrap:anywhere] [&_img]:max-w-full',
        column(align),
        align === 'start' ? 'rounded-es-md' : 'rounded-ee-md',
        variant === 'solid'
          ? 'border-primary bg-primary text-primary-foreground'
          : variant === 'outline'
            ? 'bg-background text-foreground'
            : 'border-transparent bg-muted text-foreground',
        className,
      )}
    />
  )
}
export function MessageFooter({ className, ...props }: React.ComponentProps<'div'>) {
  const { align } = React.useContext(Context)
  return (
    <div
      {...props}
      data-slot="message-footer"
      className={cn(
        'row-start-3 flex min-w-0 max-w-full flex-wrap items-center gap-2 pt-1 text-[11px] text-muted-foreground',
        column(align),
        className,
      )}
    />
  )
}

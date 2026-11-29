import * as React from 'react'
import { ArrowUp, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
export function FloatButton({ className, children, ...props }: React.ComponentProps<'button'>) {
  return (
    <button
      type="button"
      data-slot="float-button"
      className={cn(
        'fixed right-6 bottom-6 z-40 flex size-12 items-center justify-center rounded-full border bg-background text-foreground shadow-lg transition hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}
export function BackTop({
  threshold = 240,
  target,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  threshold?: number
  target?: () => HTMLElement | null
}) {
  const [visible, setVisible] = React.useState(false)
  React.useEffect(() => {
    const el = target?.() ?? window
    const update = () => setVisible((el instanceof Window ? el.scrollY : el.scrollTop) >= threshold)
    update()
    el.addEventListener('scroll', update, { passive: true })
    return () => el.removeEventListener('scroll', update)
  }, [threshold, target])
  return visible ? (
    <FloatButton
      aria-label="Back to top"
      onClick={() => (target?.() ?? window).scrollTo({ top: 0, behavior: 'smooth' })}
      {...props}
    >
      <ArrowUp size={19} />
    </FloatButton>
  ) : null
}
export interface FloatButtonGroupProps extends React.ComponentProps<'div'> {
  expandable?: boolean
  label?: string
  duration?: number
  disabled?: boolean
}
export function FloatButtonGroup({
  children,
  expandable = true,
  className,
  label = 'Quick actions',
  duration = 220,
  disabled = false,
  style,
  onKeyDown,
  ...props
}: FloatButtonGroupProps) {
  const [open, setOpen] = React.useState(false)
  const expanded = !expandable || open
  const actionsId = React.useId()
  const trigger = React.useRef<HTMLButtonElement>(null)
  const time = Number.isFinite(duration) ? Math.min(2000, Math.max(0, duration)) : 220
  return (
    <div
      {...props}
      data-slot="float-button-group"
      data-state={expanded ? 'open' : 'closed'}
      className={cn('fixed right-6 bottom-6 z-40 w-fit', className)}
      style={{ '--float-button-duration': `${time}ms`, ...style } as React.CSSProperties}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (!event.defaultPrevented && event.key === 'Escape' && expandable && open) {
          event.preventDefault()
          setOpen(false)
          trigger.current?.focus({ preventScroll: true })
        }
      }}
    >
      <div
        id={actionsId}
        role="group"
        aria-label={label}
        aria-hidden={!expanded || undefined}
        inert={!expanded}
        data-slot="float-button-actions"
        data-state={expanded ? 'open' : 'closed'}
        className={cn(
          'flex origin-bottom-right flex-col items-end gap-3 transition-[opacity,translate,scale,visibility] duration-[var(--float-button-duration)] ease-out motion-reduce:transition-none [&_button]:static',
          expandable && 'absolute right-0 bottom-full mb-3',
          expanded
            ? 'visible translate-y-0 scale-100 opacity-100'
            : 'invisible pointer-events-none translate-y-2 scale-90 opacity-0',
        )}
      >
        {children}
      </div>
      {expandable && (
        <FloatButton
          ref={trigger}
          aria-label={label}
          aria-expanded={expanded}
          aria-controls={actionsId}
          disabled={disabled}
          className="static bg-primary text-primary-foreground hover:bg-primary/90"
          onClick={() => setOpen((v) => !v)}
        >
          <Plus
            aria-hidden
            size={20}
            className={cn(
              'transition-transform duration-[var(--float-button-duration)] ease-out motion-reduce:transition-none',
              expanded && 'rotate-45',
            )}
          />
        </FloatButton>
      )}
    </div>
  )
}

import * as React from 'react'
import { ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { clamp } from '@/components/ui/product-utils'
import { useControllableState, useMediaQuery } from '@/components/ui/util'

export interface CardStackProps extends React.ComponentProps<'div'> {
  order?: string[]
  defaultOrder?: string[]
  onOrderChange?: (order: string[]) => void
  label?: string
  height?: number
  visibleCount?: number
  offset?: number
  scaleStep?: number
  rotation?: number
  direction?: 'left' | 'right' | 'up' | 'down'
  duration?: number
  motion?: 'system' | 'full' | 'none'
  disabled?: boolean
}
export interface CardStackApi {
  order: string[]
  frontId?: string
  isAnimating: boolean
  canAdvance: boolean
  next: () => void
}
interface StackContext extends CardStackApi {
  ids: string[]
  moving?: string
  visible: number
  offset: number
  scale: number
  rotation: number
  duration: number
  instructions: string
  elements: React.RefObject<Map<string, HTMLElement>>
}
const Context = React.createContext<StackContext | null>(null)
function useStackContext() {
  const value = React.useContext(Context)
  if (!value) throw new Error('Card Stack parts must be used inside CardStack.')
  return value
}
export function useCardStack(): CardStackApi {
  return useStackContext()
}
function parts(children: React.ReactNode): React.ReactElement<CardStackItemProps>[] {
  const result: React.ReactElement<CardStackItemProps>[] = []
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return
    if (child.type === React.Fragment)
      result.push(...parts((child.props as { children?: React.ReactNode }).children))
    else if (child.type === CardStackItem)
      result.push(child as React.ReactElement<CardStackItemProps>)
  })
  return result
}
function reconcile(order: string[], ids: string[]) {
  return [...new Set([...order.filter((id) => ids.includes(id)), ...ids])]
}
function transform(
  index: number,
  visible: number,
  offset: number,
  scale: number,
  rotation: number,
) {
  const depth = Math.min(index, visible - 1)
  return `translate3d(0, ${depth * offset}px, 0) scale(${Math.max(0.4, 1 - depth * scale)}) rotate(${depth * rotation}deg)`
}
interface Flight {
  cancelled: boolean
  allowed: string[]
  animations: Animation[]
  release?: () => void
}
/** Click or activate the front card to move it behind the deck. No animation dependency required. */
export function CardStack({
  order: controlled,
  defaultOrder,
  onOrderChange,
  label = 'Card stack',
  height = 280,
  visibleCount = 3,
  offset = 14,
  scaleStep = 0.045,
  rotation = -2,
  direction = 'right',
  duration = 480,
  motion = 'system',
  disabled = false,
  children,
  className,
  style,
  ...props
}: CardStackProps) {
  const cards = parts(children),
    ids = cards.map((card) => card.props.value)
  const issue =
    ids.length > 100 ||
    ids.some((id) => typeof id !== 'string' || !id.trim()) ||
    new Set(ids).size !== ids.length
  const [stored, setOrder] = useControllableState({
    value: controlled,
    defaultValue: defaultOrder ?? ids,
    onChange: onOrderChange,
  })
  const order = reconcile(stored, ids),
    signature = JSON.stringify(order)
  const visible = Math.min(
    Math.max(1, Math.round(clamp(visibleCount, 1, 10))),
    Math.max(1, ids.length),
  )
  const gap = clamp(offset, 0, 40),
    scale = clamp(scaleStep, 0, 0.15),
    angle = clamp(rotation, -10, 10),
    time = clamp(duration, 0, 3000)
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)'),
    animate = motion !== 'none' && (motion === 'full' || !reduced)
  const instructions = React.useId(),
    elements = React.useRef(new Map<string, HTMLElement>())
  const active = React.useRef<Flight | null>(null),
    current = React.useRef(order)
  const [moving, setMoving] = React.useState<string>(),
    [announcement, setAnnouncement] = React.useState(''),
    [commitVersion, setCommitVersion] = React.useState(0)
  React.useLayoutEffect(() => {
    current.current = order
  }, [order])
  const settings = JSON.stringify([
    ids,
    visible,
    gap,
    scale,
    angle,
    time,
    direction,
    animate,
    disabled,
  ])
  const cancel = React.useCallback(() => {
    const flight = active.current
    if (!flight) return
    flight.cancelled = true
    active.current = null
    flight.animations.forEach((animation) => animation.cancel())
    flight.release?.()
  }, [])
  React.useEffect(() => () => cancel(), [cancel])
  React.useLayoutEffect(() => {
    const flight = active.current
    if (flight && !flight.allowed.includes(signature)) {
      cancel()
      setMoving(undefined)
    }
  }, [signature, cancel])
  React.useLayoutEffect(() => {
    cancel()
    setMoving(undefined)
  }, [settings, cancel])
  React.useLayoutEffect(() => {
    active.current?.release?.()
  }, [commitVersion])
  const next = () => {
    if (active.current || disabled || issue || order.length < 2) return
    const first = current.current[0],
      before = [...current.current],
      after = [...before.slice(1), first]
    const element = elements.current.get(first)
    const focus = element?.contains(document.activeElement)
    const flight: Flight = {
      cancelled: false,
      allowed: [JSON.stringify(before)],
      animations: [],
    }
    active.current = flight
    setMoving(first)
    const start = transform(0, visible, gap, scale, angle)
    const distance = element ? Math.min(64, element.getBoundingClientRect().width * 0.22) : 48
    const exit = `translate3d(${direction === 'left' ? -distance : direction === 'right' ? distance : 0}px, ${direction === 'up' ? -distance : direction === 'down' ? distance : -18}px, 0) scale(.96) rotate(${direction === 'left' ? -9 : 9}deg)`
    const play = async (from: string, to: string, length: number) => {
      if (!element?.animate || !animate || time === 0) return
      const animation = element.animate([{ transform: from }, { transform: to }], {
        duration: length,
        easing: 'cubic-bezier(.22,.8,.25,1)',
        fill: 'forwards',
      })
      flight.animations.push(animation)
      try {
        await animation.finished
      } catch {
        /* Cancellation intentionally abandons this flight. */
      }
    }
    void (async () => {
      try {
        await play(start, exit, time * 0.45)
        if (flight.cancelled) return
        flight.allowed = [JSON.stringify(before), JSON.stringify(after)]
        // A layout effect acknowledges the commit, including when a controlled owner
        // declines the proposal. An animation frame can run before React commits.
        await new Promise<void>((resolve) => {
          flight.release = () => {
            flight.release = undefined
            resolve()
          }
          setOrder(after)
          setCommitVersion((version) => version + 1)
        })
        if (flight.cancelled) return
        const actual = current.current,
          index = actual.indexOf(first)
        flight.allowed = [JSON.stringify(actual)]
        if (
          focus &&
          (document.activeElement === document.body || element?.contains(document.activeElement))
        )
          elements.current.get(actual[0])?.focus({ preventScroll: true })
        const end = transform(Math.max(0, index), visible, gap, scale, angle)
        await play(exit, end, time * 0.55)
        if (flight.cancelled) return
        const title = cards.find((card) => card.props.value === actual[0])?.props.label ?? actual[0]
        setAnnouncement(
          actual[0] === first ? 'Card order unchanged.' : `${title} is now the front card.`,
        )
      } finally {
        flight.animations.forEach((animation) => animation.cancel())
        if (active.current === flight) {
          active.current = null
          setMoving(undefined)
        }
      }
    })()
  }
  return (
    <Context.Provider
      value={{
        order,
        frontId: order[0],
        next,
        isAnimating: !!moving,
        canAdvance: !disabled && !moving && !issue && order.length > 1,
        ids,
        moving,
        visible,
        offset: gap,
        scale,
        rotation: angle,
        duration: animate ? time * 0.55 : 0,
        instructions,
        elements,
      }}
    >
      <div
        {...props}
        role={props.role ?? 'region'}
        aria-label={props['aria-label'] ?? label}
        aria-roledescription="card stack"
        aria-busy={!!moving}
        data-slot="card-stack"
        className={cn('relative isolate w-full', className)}
        style={
          {
            '--card-stack-height': `${clamp(height, 120, 1000)}px`,
            height: clamp(height, 120, 1000) + (visible - 1) * gap,
            ...style,
          } as React.CSSProperties
        }
      >
        <p id={instructions} className="sr-only">
          Activate the front card with Enter or Space to move it to the back. Links, buttons and
          form controls inside a card keep their normal behavior.
        </p>
        {issue ? (
          <p role="alert" className="p-4 text-sm text-destructive">
            Provide at most 100 cards with unique, nonempty values.
          </p>
        ) : (
          children
        )}
        <span role="status" aria-live="polite" className="sr-only">
          {announcement}
        </span>
      </div>
    </Context.Provider>
  )
}
export interface CardStackItemProps extends React.ComponentProps<'article'> {
  value: string
  label?: string
}
const interactive =
  'a,button,input,textarea,select,summary,[role="button"],[role="link"],[contenteditable]:not([contenteditable="false"]),[data-card-stack-no-cycle]'
export function CardStackItem({
  value,
  label,
  className,
  style,
  onClick,
  onKeyDown,
  ...props
}: CardStackItemProps) {
  const c = useStackContext(),
    index = c.order.indexOf(value),
    front = index === 0
  const ref = React.useCallback(
    (node: HTMLElement | null) => {
      if (node) c.elements.current.set(value, node)
      else c.elements.current.delete(value)
      const external = props.ref
      if (typeof external === 'function') {
        const cleanup = external(node)
        if (typeof cleanup === 'function')
          return () => {
            c.elements.current.delete(value)
            cleanup()
          }
      } else if (external) external.current = node
    },
    [c.elements, props.ref, value],
  )
  if (index < 0) return null
  return (
    <article
      {...props}
      ref={ref}
      role={props.role ?? 'group'}
      aria-label={props['aria-label'] ?? label ?? `Card ${c.ids.indexOf(value) + 1}`}
      aria-roledescription="card"
      aria-describedby={props['aria-describedby'] ?? (front ? c.instructions : undefined)}
      aria-hidden={!front || undefined}
      inert={!front}
      tabIndex={front ? 0 : -1}
      data-slot="card-stack-item"
      data-value={value}
      data-front={front}
      data-moving={c.moving === value}
      className={cn(
        'absolute inset-x-0 top-0 min-w-0 overflow-hidden rounded-2xl border bg-card p-6 text-card-foreground shadow-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4',
        front && c.canAdvance && 'cursor-pointer',
        className,
      )}
      style={{
        height: 'var(--card-stack-height)',
        transform: transform(index, c.visible, c.offset, c.scale, c.rotation),
        transformOrigin: '50% 65%',
        zIndex: c.order.length - index,
        visibility: index < c.visible || c.moving === value ? 'visible' : 'hidden',
        pointerEvents: front ? 'auto' : 'none',
        transition: `transform ${c.duration}ms cubic-bezier(.22,.8,.25,1)`,
        ...style,
      }}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented && front && !(event.target as Element).closest(interactive))
          c.next()
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (
          !event.defaultPrevented &&
          front &&
          event.target === event.currentTarget &&
          (event.key === 'Enter' || event.key === ' ')
        ) {
          event.preventDefault()
          c.next()
        }
      }}
    />
  )
}
export function CardStackNext({ children, className, ...props }: React.ComponentProps<'button'>) {
  const c = useStackContext()
  return (
    <button
      type="button"
      {...props}
      disabled={props.disabled || !c.canAdvance}
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border bg-background px-4 py-2 text-sm text-foreground outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40',
        className,
      )}
      onClick={(event) => {
        props.onClick?.(event)
        if (!event.defaultPrevented) c.next()
      }}
    >
      {children ?? (
        <>
          Next card <ArrowRight className="size-4" />
        </>
      )}
    </button>
  )
}

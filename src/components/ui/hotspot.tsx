import * as React from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

/** A detail attached to a position on the image. Coordinates are percentages from its top-left. */
export interface HotspotItem {
  id: string
  label: string
  x: number
  y: number
  title: string
  description?: string
  image?: string
  price?: string
  href?: string
  actionLabel?: string
}

export interface HotspotProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  image: string
  alt: string
  items: HotspotItem[]
  activeId?: string | null
  defaultActiveId?: string | null
  onActiveIdChange?: (activeId: string | null) => void
  onItemSelect?: (item: HotspotItem | null) => void
  activeOnHover?: boolean
  disabled?: boolean
}

/** Places accessible, interactive detail pins over an image. */
export function Hotspot({
  image,
  alt,
  items,
  activeId: activeIdProp,
  defaultActiveId = null,
  onActiveIdChange,
  onItemSelect,
  activeOnHover = false,
  disabled = false,
  className,
  ...props
}: HotspotProps) {
  const rootRef = React.useRef<HTMLDivElement>(null)
  const generatedId = React.useId().replaceAll(':', '')
  const [uncontrolledId, setUncontrolledId] = React.useState<string | null>(defaultActiveId)
  const isControlled = activeIdProp !== undefined
  const activeId = isControlled ? activeIdProp : uncontrolledId
  const activeItem = items.find((item) => item.id === activeId) ?? null

  const changeActive = React.useCallback(
    (nextId: string | null) => {
      if (!isControlled) setUncontrolledId(nextId)
      onActiveIdChange?.(nextId)
      onItemSelect?.(items.find((item) => item.id === nextId) ?? null)
    },
    [isControlled, items, onActiveIdChange, onItemSelect],
  )

  React.useEffect(() => {
    if (!activeItem) return
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) changeActive(null)
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        const activeIndex = items.findIndex((item) => item.id === activeId)
        rootRef.current
          ?.querySelector<HTMLButtonElement>(`[data-hotspot-index="${activeIndex}"]`)
          ?.focus()
        changeActive(null)
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [activeId, activeItem, changeActive, items])

  return (
    <div
      ref={rootRef}
      data-slot="hotspot"
      className={cn('relative isolate w-full', className)}
      {...props}
    >
      <img src={image} alt={alt} className="block h-auto w-full rounded-xl" />
      {items.map((item, index) => {
        const isActive = item.id === activeId
        const panelId = `hotspot-${generatedId}-panel-${index}`
        const leftCard = item.x < 50
        const abovePin = item.y > 58
        return (
          <React.Fragment key={item.id}>
            <button
              type="button"
              data-slot="hotspot-pin"
              data-hotspot-index={index}
              className={cn(
                'absolute z-10 grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-primary text-primary-foreground shadow-lg transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50',
                isActive && 'scale-110',
              )}
              style={{
                left: `${Math.min(100, Math.max(0, item.x))}%`,
                top: `${Math.min(100, Math.max(0, item.y))}%`,
              }}
              aria-label={item.label}
              aria-expanded={isActive}
              aria-controls={isActive ? panelId : undefined}
              disabled={disabled}
              onClick={() => changeActive(isActive ? null : item.id)}
              onMouseEnter={() => activeOnHover && changeActive(item.id)}
              onMouseLeave={() => activeOnHover && changeActive(null)}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'absolute inset-0 rounded-full bg-primary/50',
                  isActive ? 'animate-ping opacity-20' : 'animate-pulse opacity-40',
                )}
              />
              {isActive && <X className="relative size-3" />}
            </button>
            {isActive && activeItem && (
              <div
                id={panelId}
                data-slot="hotspot-card"
                role="group"
                aria-label={`${item.title} details`}
                className={cn(
                  'absolute z-20 w-[min(18rem,calc(100%-1rem))] overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xl',
                  leftCard ? 'left-2' : 'right-2',
                  abovePin ? 'bottom-2' : 'top-2',
                )}
                style={{
                  left: leftCard
                    ? `calc(${Math.min(100, Math.max(0, item.x))}% + 1.25rem)`
                    : undefined,
                  right: leftCard
                    ? undefined
                    : `calc(${100 - Math.min(100, Math.max(0, item.x))}% + 1.25rem)`,
                  top: abovePin
                    ? undefined
                    : `calc(${Math.min(100, Math.max(0, item.y))}% + 1.25rem)`,
                  bottom: abovePin
                    ? `calc(${100 - Math.min(100, Math.max(0, item.y))}% + 1.25rem)`
                    : undefined,
                }}
              >
                <div className="flex gap-3 p-3">
                  {item.image && (
                    <img
                      src={item.image}
                      alt=""
                      className="size-16 shrink-0 rounded-md object-cover"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{item.title}</p>
                        {item.price && <p className="mt-0.5 text-sm font-medium">{item.price}</p>}
                      </div>
                      <button
                        type="button"
                        aria-label={`Close ${item.title} details`}
                        className="-mr-1 -mt-1 grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        onClick={() => {
                          changeActive(null)
                          rootRef.current
                            ?.querySelector<HTMLButtonElement>(`[data-hotspot-index="${index}"]`)
                            ?.focus()
                        }}
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                    {item.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                        {item.description}
                      </p>
                    )}
                    {item.href && (
                      <a
                        href={item.href}
                        className="mt-2 inline-flex text-xs font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {item.actionLabel ?? 'View details'}
                      </a>
                    )}
                  </div>
                </div>
              </div>
            )}
          </React.Fragment>
        )
      })}
    </div>
  )
}

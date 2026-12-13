import * as React from 'react'
import { Check, FlipHorizontal2, RotateCcw, Undo2, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export type DeckVariant = 'stack' | 'fan'
export type DeckSwipeDirection = 'left' | 'right'

export interface DeckItem {
  id: string
  title: string
  subtitle?: string
  description?: string
  image?: string
  badge?: string
  backTitle?: string
  backDescription?: string
}

export interface DeckSwipeEntry {
  id: string
  direction: DeckSwipeDirection
}

export interface DeckCardRenderContext {
  isTop: boolean
  index: number
  flipped: boolean
  toggleFlip: () => void
}

export interface DeckCardProps extends React.ComponentProps<'div'> {
  /** Unique card identifier when composing cards as children. */
  value: string
  /** Optional back-face content shown when flippable is enabled and the card is flipped. */
  back?: React.ReactNode
}

/** Composable card slot for Deck when not using the items prop. */
export function DeckCard({
  value: _value,
  back: _back,
  children,
  className,
  ...props
}: DeckCardProps) {
  return (
    <div className={cn('flex size-full flex-col', className)} {...props}>
      {children}
    </div>
  )
}

export interface DeckProps extends React.ComponentProps<'div'> {
  /** Data-driven list of cards. Ignored when DeckCard children are supplied. */
  items?: DeckItem[]
  /** Custom renderer for each item in items. */
  renderItem?: (item: DeckItem, context: DeckCardRenderContext) => React.ReactNode
  /** Visual arrangement of underlying cards behind the top card. */
  variant?: DeckVariant
  /** Number of stacked cards visible at once. */
  visibleCount?: number
  /** Horizontal drag distance in pixels required to commit a swipe. */
  threshold?: number
  /** Cycle swiped cards to the back instead of emptying the deck. */
  loop?: boolean
  /** Enable undo support and the undo action button. */
  allowUndo?: boolean
  /** Allow flipping cards to reveal back-face content (flashcard mode). */
  flippable?: boolean
  /** Show action controls (Pass, Undo, Flip, Keep) and card counter below the deck. */
  showControls?: boolean
  /** Show left/right directional stamp labels while dragging. */
  showStamps?: boolean
  /** Label shown on the left-swipe stamp and pass button. */
  leftLabel?: string
  /** Label shown on the right-swipe stamp and keep button. */
  rightLabel?: string
  /** Accessible label for the deck region. */
  ariaLabel?: string
  /** Minimum height in pixels of the card stack stage. */
  height?: number
  /** Disable drag, keyboard, and button interactions. */
  disabled?: boolean
  /** Called whenever a card is swiped left or right. */
  onSwipe?: (id: string, direction: DeckSwipeDirection, item?: DeckItem) => void
  /** Called when the most recent swipe is undone. */
  onUndo?: (id: string, previousDirection: DeckSwipeDirection) => void
  /** Called when the deck is reset back to its initial state. */
  onReset?: () => void
}

interface InternalCard {
  id: string
  item?: DeckItem
  front: React.ReactNode
  back?: React.ReactNode
}

function extractDeckCards(children: React.ReactNode): React.ReactElement<DeckCardProps>[] {
  const result: React.ReactElement<DeckCardProps>[] = []
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return
    if (child.type === React.Fragment) {
      result.push(...extractDeckCards((child.props as { children?: React.ReactNode }).children))
    } else if (child.type === DeckCard) {
      result.push(child as React.ReactElement<DeckCardProps>)
    }
  })
  return result
}

function getCardTransform(
  index: number,
  variant: DeckVariant,
  dragX: number,
  dragY: number,
  exitingDirection: DeckSwipeDirection | null,
): string {
  if (index === 0) {
    if (exitingDirection) {
      const exitX = exitingDirection === 'right' ? 420 : -420
      const exitRotate = exitingDirection === 'right' ? 18 : -18
      return `translate3d(${exitX}px, 24px, 0) rotate(${exitRotate}deg)`
    }
    const rotate = Math.max(-16, Math.min(16, dragX * 0.055))
    return `translate3d(${dragX}px, ${dragY}px, 0) rotate(${rotate}deg)`
  }

  if (variant === 'fan') {
    const side = index % 2 === 1 ? 1 : -1
    const tier = Math.ceil(index / 2)
    const offsetX = side * tier * 16
    const offsetY = index * 5
    const rotate = side * tier * 4.5
    const scale = Math.max(0.84, 1 - index * 0.04)
    return `translate3d(${offsetX}px, ${offsetY}px, 0) scale(${scale}) rotate(${rotate}deg)`
  }

  const offsetY = index * 10
  const scale = Math.max(0.84, 1 - index * 0.045)
  return `translate3d(0, ${offsetY}px, 0) scale(${scale})`
}

function DefaultCardFace({
  item,
  flipped,
  flippable,
  onToggleFlip,
}: {
  item: DeckItem
  flipped: boolean
  flippable: boolean
  onToggleFlip: () => void
}) {
  if (flipped && (item.backTitle || item.backDescription)) {
    return (
      <div className="flex size-full flex-col justify-between p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
            Answer
          </span>
          {flippable && (
            <button
              type="button"
              data-deck-no-drag=""
              onClick={onToggleFlip}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <FlipHorizontal2 className="size-3.5" />
              Front
            </button>
          )}
        </div>
        <div className="my-auto space-y-2 py-4">
          {item.backTitle && <h3 className="text-lg font-semibold">{item.backTitle}</h3>}
          {item.backDescription && (
            <p className="text-sm leading-relaxed text-muted-foreground">{item.backDescription}</p>
          )}
        </div>
        <p className="text-[11px] text-muted-foreground">Swipe left or right to continue</p>
      </div>
    )
  }

  return (
    <div className="flex size-full flex-col overflow-hidden">
      {item.image && (
        <div className="relative h-44 w-full shrink-0 overflow-hidden bg-muted">
          <img
            src={item.image}
            alt={item.title}
            draggable={false}
            className="block size-full object-cover select-none"
          />
          {item.badge && (
            <span className="absolute top-3 left-3 rounded-full bg-background/90 px-2.5 py-0.5 text-[11px] font-medium text-foreground shadow-xs">
              {item.badge}
            </span>
          )}
        </div>
      )}
      <div className="flex flex-1 flex-col justify-between gap-2 p-5">
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              {!item.image && item.badge && (
                <span className="mb-1.5 inline-block rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
                  {item.badge}
                </span>
              )}
              <h3 className="text-base font-semibold leading-snug">{item.title}</h3>
              {item.subtitle && (
                <p className="text-xs font-medium text-muted-foreground">{item.subtitle}</p>
              )}
            </div>
            {flippable && (item.backTitle || item.backDescription) && (
              <button
                type="button"
                data-deck-no-drag=""
                onClick={onToggleFlip}
                aria-label="Flip card"
                className="inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <FlipHorizontal2 className="size-3.5" />
                Reveal
              </button>
            )}
          </div>
          {item.description && (
            <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
              {item.description}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

/** Interactive swipeable and flippable card deck with fan/stack layouts, undo, and keyboard controls. */
export function Deck({
  items = [],
  renderItem,
  variant = 'stack',
  visibleCount = 3,
  threshold = 90,
  loop = false,
  allowUndo = true,
  flippable = false,
  showControls = true,
  showStamps = true,
  leftLabel = 'Pass',
  rightLabel = 'Keep',
  ariaLabel = 'Interactive card deck',
  height = 340,
  disabled = false,
  onSwipe,
  onUndo,
  onReset,
  children,
  className,
  ...props
}: DeckProps) {
  const childCards = React.useMemo(() => extractDeckCards(children), [children])
  const allCards: InternalCard[] = React.useMemo(() => {
    if (childCards.length > 0) {
      return childCards.map((card) => ({
        id: card.props.value,
        front: card,
        back: card.props.back,
      }))
    }
    return items.map((item) => ({
      id: item.id,
      item,
      front: null,
    }))
  }, [childCards, items])

  const cardMap = React.useMemo(() => new Map(allCards.map((card) => [card.id, card])), [allCards])
  const allIdsSignature = allCards.map((c) => c.id).join('\0')

  const [queue, setQueue] = React.useState<string[]>(() => allCards.map((c) => c.id))
  const [history, setHistory] = React.useState<DeckSwipeEntry[]>([])
  const [flippedId, setFlippedId] = React.useState<string | null>(null)
  const [drag, setDrag] = React.useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  })
  const [exiting, setExiting] = React.useState<{
    id: string
    direction: DeckSwipeDirection
  } | null>(null)

  const pointerState = React.useRef<{
    pointerId: number
    startX: number
    startY: number
    moved: boolean
  } | null>(null)
  const stageRef = React.useRef<HTMLDivElement>(null)
  const exitTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  React.useEffect(() => {
    setQueue(allIdsSignature ? allIdsSignature.split('\0') : [])
    setHistory([])
    setFlippedId(null)
    setDrag({ x: 0, y: 0, active: false })
    setExiting(null)
  }, [allIdsSignature, loop])

  React.useEffect(() => {
    return () => {
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current)
    }
  }, [])

  const safeVisible = Math.max(1, Math.min(6, Math.round(visibleCount)))
  const safeThreshold = Math.max(24, threshold)
  const safeHeight = Math.max(200, Math.round(height))
  const activeQueue = queue.filter((id) => cardMap.has(id))
  const topId = activeQueue[0]
  const topOriginalIndex = topId ? allCards.findIndex((c) => c.id === topId) : -1
  const visibleIds = activeQueue.slice(0, safeVisible)
  const keptCount = history.filter((entry) => entry.direction === 'right').length
  const passedCount = history.filter((entry) => entry.direction === 'left').length

  const commitSwipe = React.useCallback(
    (direction: DeckSwipeDirection) => {
      if (disabled || !topId || exiting) return
      const targetId = topId
      const targetItem = cardMap.get(targetId)?.item
      const focusInsideStage = Boolean(
        stageRef.current &&
        document.activeElement &&
        stageRef.current.contains(document.activeElement),
      )

      setExiting({ id: targetId, direction })
      setDrag({ x: 0, y: 0, active: false })

      if (exitTimerRef.current) clearTimeout(exitTimerRef.current)
      exitTimerRef.current = setTimeout(() => {
        setExiting(null)
        setFlippedId((prev) => (prev === targetId ? null : prev))
        setHistory((prev) => [...prev, { id: targetId, direction }])
        setQueue((prev) => {
          const remaining = prev.filter((id) => id !== targetId)
          return loop ? [...remaining, targetId] : remaining
        })
        onSwipe?.(targetId, direction, targetItem)
        if (focusInsideStage) {
          requestAnimationFrame(() => {
            const nextTop = stageRef.current?.querySelector<HTMLElement>(
              '[data-top="true"], [data-slot="deck-empty"] button',
            )
            nextTop?.focus()
          })
        }
      }, 170)
    },
    [cardMap, disabled, exiting, loop, onSwipe, topId],
  )

  const handleUndo = React.useCallback(() => {
    if (disabled || !allowUndo || history.length === 0 || exiting) return
    const last = history[history.length - 1]
    setHistory((prev) => prev.slice(0, -1))
    setQueue((prev) => [last.id, ...prev.filter((id) => id !== last.id)])
    setFlippedId(null)
    onUndo?.(last.id, last.direction)
  }, [allowUndo, disabled, exiting, history, onUndo])

  const handleReset = React.useCallback(() => {
    if (disabled || exiting) return
    setQueue(allCards.map((c) => c.id))
    setHistory([])
    setFlippedId(null)
    setDrag({ x: 0, y: 0, active: false })
    onReset?.()
  }, [allCards, disabled, exiting, onReset])

  const toggleFlip = React.useCallback(
    (id: string) => {
      if (!flippable || disabled) return
      setFlippedId((prev) => (prev === id ? null : id))
    },
    [disabled, flippable],
  )

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || exiting || !topId) return
    if (event.button !== 0 && event.pointerType === 'mouse') return
    const target = event.target as HTMLElement | null
    if (target?.closest('button, a, input, textarea, select, [data-deck-no-drag]')) return

    event.currentTarget.setPointerCapture?.(event.pointerId)
    pointerState.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
    }
    setDrag({ x: 0, y: 0, active: true })
  }

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = pointerState.current
    if (!state || state.pointerId !== event.pointerId) return
    const dx = event.clientX - state.startX
    const dy = (event.clientY - state.startY) * 0.25
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) state.moved = true
    setDrag({ x: dx, y: dy, active: true })
  }

  const finishPointer = (event: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const state = pointerState.current
    if (!state || state.pointerId !== event.pointerId) return
    pointerState.current = null
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }

    if (cancelled) {
      setDrag({ x: 0, y: 0, active: false })
      return
    }

    const dx = event.clientX - state.startX
    if (Math.abs(dx) >= safeThreshold) {
      commitSwipe(dx > 0 ? 'right' : 'left')
    } else {
      setDrag({ x: 0, y: 0, active: false })
      if (!state.moved && flippable && topId) {
        toggleFlip(topId)
      }
    }
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      commitSwipe('left')
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      commitSwipe('right')
    } else if ((event.key === ' ' || event.key === 'Enter') && flippable && topId) {
      const target = event.target as HTMLElement | null
      if (!target?.closest('button, a, input, textarea, select')) {
        event.preventDefault()
        toggleFlip(topId)
      }
    } else if ((event.key === 'z' || event.key === 'Z') && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      handleUndo()
    }
  }

  const rightStampOpacity =
    exiting?.direction === 'right'
      ? 1
      : drag.x > 18
        ? Math.min(1, (drag.x - 18) / Math.max(24, safeThreshold - 18))
        : 0
  const leftStampOpacity =
    exiting?.direction === 'left'
      ? 1
      : drag.x < -18
        ? Math.min(1, (-drag.x - 18) / Math.max(24, safeThreshold - 18))
        : 0

  return (
    <div
      data-slot="deck"
      data-variant={variant}
      role="region"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={cn('mx-auto flex w-full max-w-sm flex-col items-center gap-4', className)}
      {...props}
    >
      <div
        ref={stageRef}
        data-slot="deck-stage"
        className={cn(
          'relative w-full select-none',
          variant === 'fan' && visibleIds.length > 1 && 'px-4',
        )}
        style={{ height: safeHeight }}
      >
        {visibleIds.length === 0 ? (
          <div
            data-slot="deck-empty"
            className="flex size-full flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-muted/25 p-6 text-center"
          >
            <p className="text-sm font-semibold">You’re all caught up</p>
            <p className="text-xs text-muted-foreground">
              {rightLabel}: {keptCount} · {leftLabel}: {passedCount}
            </p>
            <button
              type="button"
              onClick={handleReset}
              disabled={disabled}
              className="inline-flex items-center gap-1.5 rounded-lg border bg-background px-3 py-1.5 text-xs font-medium shadow-xs hover:bg-muted disabled:pointer-events-none disabled:opacity-50"
            >
              <RotateCcw className="size-3.5" />
              Start over
            </button>
          </div>
        ) : (
          [...visibleIds].reverse().map((id, revIndex) => {
            const index = visibleIds.length - 1 - revIndex
            const isTop = index === 0
            const card = cardMap.get(id)
            if (!card) return null
            const isFlipped = flippedId === id
            const exitDir = exiting?.id === id ? exiting.direction : null
            const transform = getCardTransform(
              index,
              variant,
              isTop ? drag.x : 0,
              isTop ? drag.y : 0,
              exitDir,
            )

            const content = card.item ? (
              renderItem ? (
                renderItem(card.item, {
                  isTop,
                  index,
                  flipped: isFlipped,
                  toggleFlip: () => toggleFlip(id),
                })
              ) : (
                <DefaultCardFace
                  item={card.item}
                  flipped={isFlipped}
                  flippable={flippable}
                  onToggleFlip={() => toggleFlip(id)}
                />
              )
            ) : isFlipped && card.back ? (
              <div className="flex size-full flex-col p-5">{card.back}</div>
            ) : (
              card.front
            )

            return (
              <div
                key={id}
                data-slot="deck-card"
                data-card-id={id}
                data-top={isTop ? 'true' : undefined}
                tabIndex={isTop && !disabled ? 0 : -1}
                aria-hidden={!isTop || undefined}
                onPointerDown={isTop ? onPointerDown : undefined}
                onPointerMove={isTop ? onPointerMove : undefined}
                onPointerUp={isTop ? (e) => finishPointer(e, false) : undefined}
                onPointerCancel={isTop ? (e) => finishPointer(e, true) : undefined}
                className={cn(
                  'absolute inset-0 overflow-hidden rounded-xl border bg-card text-card-foreground shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  isTop && !disabled
                    ? 'cursor-grab touch-none active:cursor-grabbing'
                    : 'pointer-events-none',
                  !(isTop && drag.active) && 'transition-transform duration-200 ease-out',
                  exitDir && 'opacity-0 transition-all duration-200 ease-out',
                )}
                style={{
                  zIndex: visibleIds.length - index,
                  transform,
                }}
              >
                {isTop && showStamps && (
                  <>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-4 left-4 z-20 -rotate-12 rounded-md border-2 border-emerald-600 bg-background/90 px-2.5 py-0.5 text-xs font-bold tracking-wider text-emerald-600 uppercase shadow-xs"
                      style={{ opacity: rightStampOpacity }}
                    >
                      {rightLabel}
                    </span>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-4 right-4 z-20 rotate-12 rounded-md border-2 border-destructive bg-background/90 px-2.5 py-0.5 text-xs font-bold tracking-wider text-destructive uppercase shadow-xs"
                      style={{ opacity: leftStampOpacity }}
                    >
                      {leftLabel}
                    </span>
                  </>
                )}
                {content}
              </div>
            )
          })
        )}
      </div>

      {showControls && (
        <div
          data-slot="deck-controls"
          className="flex w-full items-center justify-between gap-2 px-1"
        >
          <div className="flex items-center gap-2">
            {allowUndo && (
              <button
                type="button"
                aria-label="Undo swipe"
                disabled={disabled || history.length === 0 || !!exiting}
                onClick={handleUndo}
                className="grid size-9 place-items-center rounded-full border bg-background text-muted-foreground shadow-xs transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
              >
                <Undo2 className="size-4" />
              </button>
            )}
            <span className="text-xs font-medium text-muted-foreground tabular-nums">
              {topOriginalIndex >= 0
                ? `${topOriginalIndex + 1} / ${allCards.length}`
                : `${allCards.length} / ${allCards.length}`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={leftLabel}
              disabled={disabled || !topId || !!exiting}
              onClick={() => commitSwipe('left')}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border bg-background px-3.5 text-xs font-medium text-destructive shadow-xs transition-colors hover:bg-destructive/10 disabled:pointer-events-none disabled:opacity-40"
            >
              <X className="size-4" />
              {leftLabel}
            </button>
            {flippable && topId && (
              <button
                type="button"
                aria-label="Toggle card face"
                disabled={disabled || !!exiting}
                onClick={() => toggleFlip(topId)}
                className="grid size-9 place-items-center rounded-full border bg-background text-muted-foreground shadow-xs transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
              >
                <FlipHorizontal2 className="size-4" />
              </button>
            )}
            <button
              type="button"
              aria-label={rightLabel}
              disabled={disabled || !topId || !!exiting}
              onClick={() => commitSwipe('right')}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border bg-background px-3.5 text-xs font-medium text-emerald-700 shadow-xs transition-colors hover:bg-emerald-500/10 dark:text-emerald-400 disabled:pointer-events-none disabled:opacity-40"
            >
              <Check className="size-4" />
              {rightLabel}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

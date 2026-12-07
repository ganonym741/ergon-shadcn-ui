import * as React from 'react'
import { cn } from '@/lib/utils'

export interface MarqueeProps extends React.ComponentProps<'div'> {
  children: React.ReactNode
  /** Scroll direction along the horizontal track. */
  direction?: 'left' | 'right'
  /** Time in seconds for one complete loop. */
  duration?: number
  /** Space in pixels between children and between repeated sequences. */
  gap?: number
  /** Pause animation while the pointer is over the marquee or focus is inside it. */
  pauseOnHover?: boolean
  /** Stop motion when the operating system requests reduced motion. Off by default. */
  respectReducedMotion?: boolean
  /** Fade the content at the left and right edges. */
  fade?: boolean
  /** Accessible label for the marquee region. */
  ariaLabel?: string
}

/** Continuously scrolls arbitrary React content on the compositor thread and repeats it to fill the viewport. */
export function Marquee({
  children,
  direction = 'left',
  duration = 28,
  gap = 24,
  pauseOnHover = false,
  respectReducedMotion = false,
  fade = false,
  ariaLabel,
  className,
  style,
  ...props
}: MarqueeProps) {
  const viewportRef = React.useRef<HTMLDivElement>(null)
  const firstSegmentRef = React.useRef<HTMLDivElement>(null)
  const trackRef = React.useRef<HTMLDivElement>(null)
  const [copies, setCopies] = React.useState(1)
  const safeGap = Number.isFinite(gap) ? Math.max(0, gap) : 24
  const safeDuration = Number.isFinite(duration) ? Math.max(0.1, duration) : 28

  React.useEffect(() => {
    const viewport = viewportRef.current
    const firstSegment = firstSegmentRef.current
    if (!viewport || !firstSegment) return
    const updateCopies = () => {
      const viewportWidth = viewport.getBoundingClientRect().width
      const itemWidth = firstSegment.getBoundingClientRect().width
      if (viewportWidth <= 0 || itemWidth <= 0) return
      const nextCopies = Math.min(
        24,
        Math.max(1, Math.ceil(viewportWidth / Math.max(1, itemWidth))),
      )
      setCopies((current) => (current === nextCopies ? current : nextCopies))
    }
    updateCopies()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateCopies)
      return () => window.removeEventListener('resize', updateCopies)
    }
    const observer = new ResizeObserver(updateCopies)
    observer.observe(viewport)
    observer.observe(firstSegment)
    return () => observer.disconnect()
  }, [safeGap, children])

  React.useEffect(() => {
    const viewport = viewportRef.current
    const track = trackRef.current
    if (!viewport || !track || typeof track.animate !== 'function') return

    const frames =
      direction === 'left'
        ? [{ transform: 'translate3d(0, 0, 0)' }, { transform: 'translate3d(-50%, 0, 0)' }]
        : [{ transform: 'translate3d(-50%, 0, 0)' }, { transform: 'translate3d(0, 0, 0)' }]

    // Web Animations API runs on the GPU compositor without a main-thread rAF loop
    // and stays active when CSS reduced-motion rules override CSS animations.
    const animation = track.animate(frames, {
      duration: safeDuration * 1000,
      iterations: Infinity,
      easing: 'linear',
    })

    const reducedMotion =
      respectReducedMotion && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null

    let hovered = false
    let focused = false

    const syncPlayback = () => {
      const shouldPause =
        document.hidden ||
        (respectReducedMotion && !!reducedMotion?.matches) ||
        (pauseOnHover && (hovered || focused))
      if (shouldPause) {
        animation.pause()
      } else if (animation.playState === 'paused') {
        animation.play()
      }
    }

    const onPointerEnter = () => {
      hovered = true
      syncPlayback()
    }
    const onPointerLeave = () => {
      hovered = false
      syncPlayback()
    }
    const onFocusIn = () => {
      focused = true
      syncPlayback()
    }
    const onFocusOut = (event: FocusEvent) => {
      if (!viewport.contains(event.relatedTarget as Node | null)) {
        focused = false
        syncPlayback()
      }
    }

    syncPlayback()
    document.addEventListener('visibilitychange', syncPlayback)
    reducedMotion?.addEventListener('change', syncPlayback)
    if (pauseOnHover) {
      viewport.addEventListener('pointerenter', onPointerEnter)
      viewport.addEventListener('pointerleave', onPointerLeave)
      viewport.addEventListener('focusin', onFocusIn)
      viewport.addEventListener('focusout', onFocusOut)
    }

    return () => {
      document.removeEventListener('visibilitychange', syncPlayback)
      reducedMotion?.removeEventListener('change', syncPlayback)
      if (pauseOnHover) {
        viewport.removeEventListener('pointerenter', onPointerEnter)
        viewport.removeEventListener('pointerleave', onPointerLeave)
        viewport.removeEventListener('focusin', onFocusIn)
        viewport.removeEventListener('focusout', onFocusOut)
      }
      animation.cancel()
    }
  }, [direction, pauseOnHover, respectReducedMotion, safeDuration])

  const renderGroup = (clone: boolean) => (
    <div
      className="flex w-max shrink-0 items-center"
      aria-hidden={clone || undefined}
      inert={clone || undefined}
    >
      {Array.from({ length: copies }, (_, index) => (
        <div
          ref={!clone && index === 0 ? firstSegmentRef : undefined}
          key={index}
          className="flex w-max shrink-0 items-center"
          aria-hidden={clone || index > 0 || undefined}
          inert={clone || index > 0 || undefined}
          style={{ gap: safeGap, paddingRight: safeGap }}
        >
          {children}
        </div>
      ))}
    </div>
  )

  return (
    <div
      ref={viewportRef}
      data-slot="marquee"
      role={ariaLabel ? 'region' : undefined}
      aria-label={ariaLabel}
      className={cn('group relative w-full overflow-hidden', className)}
      style={{
        ...style,
        ...(fade
          ? {
              maskImage: 'linear-gradient(to right, transparent, black 6%, black 94%, transparent)',
              WebkitMaskImage:
                'linear-gradient(to right, transparent, black 6%, black 94%, transparent)',
            }
          : {}),
      }}
      {...props}
    >
      <div ref={trackRef} data-slot="marquee-track" className="flex w-max">
        {renderGroup(false)}
        {renderGroup(true)}
      </div>
    </div>
  )
}

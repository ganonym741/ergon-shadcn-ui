import * as React from 'react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, fireEvent } from '@testing-library/react'
import { Marquee } from '@/components/ui/marquee'

describe('Marquee', () => {
  const originalAnimate = HTMLElement.prototype.animate
  const originalMatchMedia = window.matchMedia
  const originalHidden = Object.getOwnPropertyDescriptor(Document.prototype, 'hidden')

  let mockAnimation: {
    playState: AnimationPlayState
    pause: ReturnType<typeof vi.fn>
    play: ReturnType<typeof vi.fn>
    cancel: ReturnType<typeof vi.fn>
  }
  let animateSpy: ReturnType<typeof vi.fn>
  let rafSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    mockAnimation = {
      playState: 'running',
      pause: vi.fn(() => {
        mockAnimation.playState = 'paused'
      }),
      play: vi.fn(() => {
        mockAnimation.playState = 'running'
      }),
      cancel: vi.fn(),
    }
    animateSpy = vi.fn(() => mockAnimation as unknown as Animation)
    HTMLElement.prototype.animate = animateSpy as unknown as typeof HTMLElement.prototype.animate
    rafSpy = vi.spyOn(window, 'requestAnimationFrame')
  })

  afterEach(() => {
    HTMLElement.prototype.animate = originalAnimate
    window.matchMedia = originalMatchMedia
    if (originalHidden) Object.defineProperty(Document.prototype, 'hidden', originalHidden)
    rafSpy.mockRestore()
  })

  it('animates via compositor-thread Web Animations API without requestAnimationFrame', () => {
    render(
      <Marquee direction="right" duration={20}>
        <span>One</span>
        <span>Two</span>
      </Marquee>,
    )

    expect(rafSpy).not.toHaveBeenCalled()
    expect(animateSpy).toHaveBeenCalledWith(
      [{ transform: 'translate3d(-50%, 0, 0)' }, { transform: 'translate3d(0, 0, 0)' }],
      { duration: 20000, iterations: Infinity, easing: 'linear' },
    )
    expect(mockAnimation.pause).not.toHaveBeenCalled()
  })

  it('forces motion against reduced-motion preferences unless respectReducedMotion is enabled', () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))

    const { rerender } = render(
      <Marquee>
        <span>Item</span>
      </Marquee>,
    )
    expect(mockAnimation.pause).not.toHaveBeenCalled()

    rerender(
      <Marquee respectReducedMotion>
        <span>Item</span>
      </Marquee>,
    )
    expect(mockAnimation.pause).toHaveBeenCalled()
  })

  it('pauses on background tab visibilitychange and on hover/focus when pauseOnHover is true', () => {
    let isHidden = false
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => isHidden,
    })

    const { container } = render(
      <Marquee pauseOnHover>
        <button type="button">Action</button>
      </Marquee>,
    )
    const viewport = container.querySelector('[data-slot="marquee"]') as HTMLElement

    fireEvent.pointerEnter(viewport)
    expect(mockAnimation.pause).toHaveBeenCalledTimes(1)

    fireEvent.pointerLeave(viewport)
    expect(mockAnimation.play).toHaveBeenCalledTimes(1)

    isHidden = true
    fireEvent(document, new Event('visibilitychange'))
    expect(mockAnimation.pause).toHaveBeenCalledTimes(2)

    isHidden = false
    fireEvent(document, new Event('visibilitychange'))
    expect(mockAnimation.play).toHaveBeenCalledTimes(2)
  })
})

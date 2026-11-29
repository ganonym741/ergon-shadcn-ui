import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render } from '@testing-library/react'
import {
  FloatingChatbot,
  FloatingChatbotLauncher,
  type FloatingChatbotProps,
} from '@/components/ui/floating-chatbot'
import FloatingChatbotPreview from '@/playground/floating-chatbot-preview'
import { defaultConfig } from '@/playground/schema'

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
const clock = () =>
  vi.useFakeTimers({
    toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'performance'],
  })
const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms)
  })
function Greeting(props: FloatingChatbotProps) {
  return (
    <FloatingChatbot {...props}>
      <FloatingChatbotLauncher />
    </FloatingChatbot>
  )
}
const text = (container: HTMLElement) =>
  container.querySelector('[data-slot="floating-chatbot-greeting-text"]')?.textContent

describe('floating chatbot launcher greetings', () => {
  it('allows explicit full motion under reduced motion and can disable it without leaving timers', () => {
    clock()
    const original = window.matchMedia
    window.matchMedia = vi.fn((query) => ({
      matches: true,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))
    try {
      const view = render(
        <Greeting
          greeting="Hello"
          greetingAnimation="typewriter"
          greetingCharactersPerSecond={10}
          motion="full"
        />,
      )
      expect(text(view.container)).toBe('')
      advance(120)
      expect(text(view.container)).toBe('H')
      view.rerender(<Greeting greeting="Hello" greetingAnimation="typewriter" motion="none" />)
      expect(text(view.container)).toBe('Hello')
      expect(vi.getTimerCount()).toBe(0)
      view.rerender(<Greeting greeting="Hello" greetingAnimation="typewriter" motion="system" />)
      expect(text(view.container)).toBe('Hello')
      expect(vi.getTimerCount()).toBe(0)
    } finally {
      window.matchMedia = original
    }
  })

  it('makes the default playground animation visible even under reduced motion and selects the requested GIF', () => {
    clock()
    const original = window.matchMedia
    window.matchMedia = vi.fn((query) => ({
      matches: true,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))
    try {
      const view = render(
        <FloatingChatbotPreview
          id="floating-chatbot"
          config={defaultConfig('floating-chatbot')}
          onEvent={() => {}}
        />,
      )
      expect(
        view.container.querySelector('[data-slot="floating-chatbot-launcher"] img'),
      ).toHaveAttribute('src', '/animations/ai-robo-idle.gif')
      expect(text(view.container)).toBe('')
      advance(120)
      expect(text(view.container)?.length).toBeGreaterThan(0)
      expect(text(view.container)?.length).toBeLessThan('Need a hand?'.length)
    } finally {
      window.matchMedia = original
    }
  })
  it('keeps the existing greeting static by default without animation timers', () => {
    clock()
    const view = render(<Greeting greeting="Need a hand?" />)
    expect(text(view.container)).toBe('Need a hand?')
    expect(vi.getTimerCount()).toBe(0)
    expect(view.container.querySelector('[data-slot="floating-chatbot-greeting"]')).toHaveAttribute(
      'aria-hidden',
      'true',
    )
  })

  it('types progressively and restarts after the configured completed-text pause', () => {
    clock()
    const view = render(
      <Greeting
        greeting="Hello"
        greetingAnimation="typewriter"
        greetingCharactersPerSecond={10}
        greetingLoopInterval={1000}
      />,
    )
    expect(text(view.container)).toBe('')
    advance(120)
    expect(text(view.container)).toBe('H')
    advance(480)
    expect(text(view.container)).toBe('Hello')
    advance(999)
    expect(text(view.container)).toBe('Hello')
    advance(1)
    expect(text(view.container)).toBe('')
    advance(120)
    expect(text(view.container)).toBe('H')
    view.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('can type once with no repeat timer and never splits grapheme clusters', () => {
    clock()
    const view = render(
      <Greeting
        greeting="👨‍👩‍👧‍👦🇮🇩é"
        greetingAnimation="typewriter"
        greetingCharactersPerSecond={10}
        greetingLoopInterval={0}
      />,
    )
    advance(120)
    expect(text(view.container)).toBe('👨‍👩‍👧‍👦')
    advance(120)
    expect(text(view.container)).toBe('👨‍👩‍👧‍👦🇮🇩')
    advance(120)
    expect(text(view.container)).toBe('👨‍👩‍👧‍👦🇮🇩é')
    expect(vi.getTimerCount()).toBe(0)
    advance(5000)
    expect(text(view.container)).toBe('👨‍👩‍👧‍👦🇮🇩é')
  })

  it('stops playback while chat is open and starts fresh after minimizing', () => {
    clock()
    const props = {
      greeting: 'Hello',
      greetingAnimation: 'typewriter' as const,
      greetingCharactersPerSecond: 10,
    }
    const view = render(<Greeting {...props} open={false} />)
    advance(120)
    expect(text(view.container)).toBe('H')
    view.rerender(<Greeting {...props} open />)
    expect(text(view.container)).toBeUndefined()
    expect(vi.getTimerCount()).toBe(0)
    view.rerender(<Greeting {...props} open={false} />)
    expect(text(view.container)).toBe('')
    advance(120)
    expect(text(view.container)).toBe('H')
    view.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('suspends timers in a hidden tab and restarts when visible', () => {
    clock()
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
    const view = render(
      <Greeting greeting="Hello" greetingAnimation="typewriter" greetingCharactersPerSecond={10} />,
    )
    advance(120)
    expect(text(view.container)).toBe('H')
    act(() => {
      hidden.mockReturnValue(true)
      fireEvent(document, new Event('visibilitychange'))
    })
    expect(text(view.container)).toBe('Hello')
    expect(vi.getTimerCount()).toBe(0)
    act(() => {
      hidden.mockReturnValue(false)
      fireEvent(document, new Event('visibilitychange'))
    })
    expect(text(view.container)).toBe('')
    advance(120)
    expect(text(view.container)).toBe('H')
  })

  it('shows intact text with no timers when reduced motion is requested', () => {
    clock()
    const originalMatchMedia = window.matchMedia
    window.matchMedia = vi.fn((query) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))
    try {
      const view = render(<Greeting greeting="Hello" greetingAnimation="typewriter" />)
      expect(text(view.container)).toBe('Hello')
      expect(vi.getTimerCount()).toBe(0)
    } finally {
      window.matchMedia = originalMatchMedia
    }
  })

  it('restarts changed text and cleans up when animation or the greeting is disabled', () => {
    clock()
    const view = render(
      <Greeting greeting="Hello" greetingAnimation="typewriter" greetingCharactersPerSecond={10} />,
    )
    advance(120)
    view.rerender(
      <Greeting
        greeting="Welcome"
        greetingAnimation="typewriter"
        greetingCharactersPerSecond={10}
      />,
    )
    expect(text(view.container)).toBe('')
    advance(120)
    expect(text(view.container)).toBe('W')
    view.rerender(<Greeting greeting="Welcome" greetingAnimation="none" />)
    expect(text(view.container)).toBe('Welcome')
    expect(vi.getTimerCount()).toBe(0)
    view.rerender(<Greeting greetingAnimation="typewriter" />)
    expect(text(view.container)).toBeUndefined()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('uses a static fallback without timers when grapheme segmentation is unavailable', () => {
    clock()
    vi.stubGlobal('Intl', Object.create(Intl, { Segmenter: { value: undefined } }))
    const view = render(<Greeting greeting="👋 Hello" greetingAnimation="typewriter" />)
    expect(text(view.container)).toBe('👋 Hello')
    expect(vi.getTimerCount()).toBe(0)
  })
})

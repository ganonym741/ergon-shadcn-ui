import * as React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, fireEvent } from '@testing-library/react'
import {
  TraceCollapsible,
  TraceCollapsibleTrigger,
  TraceCollapsibleContent,
  TraceText,
} from '@/components/ui/trace'
import TraceStreamPreview from '@/playground/trace-stream-preview'
import { defaultConfig } from '@/playground/schema'
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})
function Row({
  streaming = false,
  content = '',
  open,
}: {
  streaming?: boolean
  content?: string
  open?: boolean
}) {
  return (
    <TraceCollapsible streaming={streaming} open={open}>
      <TraceCollapsibleTrigger>Activity</TraceCollapsibleTrigger>
      <TraceCollapsibleContent keepMounted>
        <TraceText content={content} streaming={streaming} aria-label="Live content" />
      </TraceCollapsibleContent>
    </TraceCollapsible>
  )
}
describe('streaming Trace', () => {
  it('opens automatically as streaming starts and collapses on completion', () => {
    const { rerender } = render(<Row />)
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'false')
    rerender(<Row streaming content="First chunk" />)
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('group', { name: 'Live content' })).toHaveTextContent('First chunk')
    rerender(<Row content="First chunk, completed" />)
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'false')
  })
  it('preserves reader collapse while new chunks arrive and retains full content for reopening', () => {
    const { rerender } = render(<Row streaming content="First" />)
    fireEvent.click(screen.getByRole('button'))
    rerender(<Row streaming content="First and second" />)
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(screen.getByRole('button'))
    expect(screen.getByRole('group', { name: 'Live content' })).toHaveTextContent(
      'First and second',
    )
    rerender(<Row content="First and second, complete" />)
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'true')
  })
  it('gives controlled open state priority over streaming and resets reader choices with a new key', () => {
    const { rerender } = render(<Row streaming open={false} />)
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'false')
    rerender(<Row key="one" streaming />)
    fireEvent.click(screen.getByRole('button'))
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'false')
    rerender(<Row key="two" streaming />)
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'true')
  })
  it('renders chunk updates immediately as safe text, with no character-by-character live announcements', () => {
    const { rerender, container } = render(
      <TraceText content="Hello" streaming aria-label="Output" />,
    )
    const output = screen.getByRole('group', { name: 'Output' })
    expect(output).toHaveTextContent('Hello')
    expect(output).toHaveAttribute('aria-busy', 'true')
    expect(output).not.toHaveAttribute('aria-live')
    rerender(
      <TraceText content={'Hello <img src=x onerror=alert(1)>'} streaming aria-label="Output" />,
    )
    expect(output.textContent).toContain('<img src=x onerror=alert(1)>')
    expect(container.querySelector('img')).toBeNull()
    rerender(<TraceText content="Complete" aria-label="Output" />)
    expect(output).toHaveAttribute('aria-busy', 'false')
    expect(container.querySelector('[data-slot="trace-cursor"]')).toBeNull()
  })
  it('smooths Unicode text optionally, drains buffered text after completion, and clears timers on unmount', () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance'] })
    const { rerender, unmount } = render(
      <TraceText
        content="👨‍👩‍👧‍👦Hi"
        streaming
        textAnimation="typewriter"
        charactersPerSecond={10}
        aria-label="Output"
      />,
    )
    const output = screen.getByRole('group', { name: 'Output' })
    expect(output.textContent).toBe('')
    act(() => vi.advanceTimersByTime(112))
    expect(output.textContent).toBe('👨‍👩‍👧‍👦')
    rerender(
      <TraceText
        content="👨‍👩‍👧‍👦Hi"
        textAnimation="typewriter"
        charactersPerSecond={10}
        aria-label="Output"
      />,
    )
    expect(output).toHaveAttribute('aria-busy', 'true')
    act(() => vi.advanceTimersByTime(300))
    expect(output.textContent).toBe('👨‍👩‍👧‍👦Hi')
    expect(output).toHaveAttribute('aria-busy', 'false')
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
  it('resets text reveal for a different stream identity', () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance'] })
    const { rerender } = render(
      <TraceText
        content="Earlier"
        streaming
        streamKey="one"
        textAnimation="typewriter"
        charactersPerSecond={10}
        aria-label="Output"
      />,
    )
    act(() => vi.advanceTimersByTime(220))
    expect(screen.getByRole('group').textContent).toBe('Ea')
    rerender(
      <TraceText
        content="New"
        streaming
        streamKey="two"
        textAnimation="typewriter"
        charactersPerSecond={10}
        aria-label="Output"
      />,
    )
    expect(screen.getByRole('group').textContent).toBe('')
    act(() => vi.advanceTimersByTime(112))
    expect(screen.getByRole('group').textContent).toBe('N')
  })
  it('shows intact chunks immediately when reduced motion is requested', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      onchange: null,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))
    render(<TraceText content="👨‍👩‍👧‍👦Hello" streaming textAnimation="typewriter" aria-label="Output" />)
    expect(screen.getByRole('group').textContent).toBe('👨‍👩‍👧‍👦Hello')
  })
})
describe('Trace streaming playground', () => {
  const setup = (extra = {}) =>
    render(
      <TraceStreamPreview
        id="trace"
        config={{ ...defaultConfig('trace'), chunkDelay: 10, ...extra }}
        onEvent={vi.fn()}
      />,
    )
  const advance = async (ms: number) => {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ms)
    })
  }
  it('actually appends partial chunks, then tool output and a final reply', async () => {
    vi.useFakeTimers()
    setup()
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    await advance(40)
    const early = screen.getByRole('group', { name: 'Investigation summary' }).textContent
    expect(early!.length).toBeGreaterThan(0)
    expect(early).not.toContain('reported error.')
    await advance(3000)
    expect(screen.getByRole('status')).toHaveTextContent('Response complete.')
    expect(screen.getByRole('group', { name: 'Streamed reply' }).textContent).toContain(
      'The build failed because',
    )
    expect(screen.getByRole('button', { name: /Workspace build failed/ })).toBeInTheDocument()
  })
  it('stops the iterator and keeps partial content without accepting later chunks', async () => {
    vi.useFakeTimers()
    setup()
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    await advance(50)
    const before = screen.getByRole('group', { name: 'Investigation summary' }).textContent
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }))
    await advance(5000)
    expect(screen.getByRole('status')).toHaveTextContent('Response stopped.')
    expect(screen.getByRole('group', { name: 'Investigation summary' }).textContent).toBe(before)
    expect(screen.queryByRole('group', { name: 'Streamed reply' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    await advance(3000)
    expect(screen.getByRole('status')).toHaveTextContent('Response complete.')
  })
  it('keeps partial output after a stream failure and offers retry', async () => {
    vi.useFakeTimers()
    setup({ responseFailure: true })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    await advance(3000)
    expect(screen.getByRole('alert')).toHaveTextContent('simulated response stream disconnected')
    expect(
      screen.getByRole('group', { name: 'Streamed reply' }).textContent!.length,
    ).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Retry' })).toBeEnabled()
  })
  it('aborts pending iterator work when unmounted', async () => {
    vi.useFakeTimers()
    const { unmount } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    await advance(20)
    unmount()
    await advance(5000)
    expect(vi.getTimerCount()).toBe(0)
  })
})

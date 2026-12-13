import * as React from 'react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Deck, DeckCard, type DeckItem } from '@/components/ui/deck'
import DeckPlayground from '@/playground/expansion/deck'

const sampleItems: DeckItem[] = [
  {
    id: 'one',
    title: 'First Card',
    subtitle: 'Subtitle one',
    description: 'Description one',
    backTitle: 'Answer One',
    backDescription: 'Back detail one',
  },
  {
    id: 'two',
    title: 'Second Card',
    subtitle: 'Subtitle two',
    description: 'Description two',
    backTitle: 'Answer Two',
    backDescription: 'Back detail two',
  },
]

describe('Deck', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders items, swipes via buttons, supports undo and reset', () => {
    const onSwipe = vi.fn()
    const onUndo = vi.fn()
    const onReset = vi.fn()

    const { container } = render(
      <Deck
        items={sampleItems}
        variant="fan"
        onSwipe={onSwipe}
        onUndo={onUndo}
        onReset={onReset}
      />,
    )

    expect(container.querySelector('[data-slot="deck"]')).toHaveAttribute('data-variant', 'fan')
    expect(screen.getByText('1 / 2')).toBeInTheDocument()
    expect(screen.getByText('First Card')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Keep' }))
    act(() => {
      vi.advanceTimersByTime(200)
    })

    expect(onSwipe).toHaveBeenCalledWith('one', 'right', sampleItems[0])
    expect(screen.getByText('2 / 2')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Undo swipe' }))
    expect(onUndo).toHaveBeenCalledWith('one', 'right')
    expect(screen.getByText('1 / 2')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Pass' }))
    act(() => {
      vi.advanceTimersByTime(200)
    })
    fireEvent.click(screen.getByRole('button', { name: 'Keep' }))
    act(() => {
      vi.advanceTimersByTime(200)
    })

    expect(screen.getByText('You’re all caught up')).toBeInTheDocument()
    expect(screen.getByText('Keep: 1 · Pass: 1')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Start over' }))
    expect(onReset).toHaveBeenCalledTimes(1)
    expect(screen.getByText('1 / 2')).toBeInTheDocument()
  })

  it('supports pointer drag swipe above threshold and spring-back below threshold', () => {
    const onSwipe = vi.fn()
    const { container } = render(<Deck items={sampleItems} threshold={80} onSwipe={onSwipe} />)

    const topCard = container.querySelector('[data-top="true"]') as HTMLElement
    expect(topCard).toBeInTheDocument()

    // Short drag springs back without swiping
    fireEvent.pointerDown(topCard, { pointerId: 1, button: 0, clientX: 100, clientY: 100 })
    fireEvent.pointerMove(topCard, { pointerId: 1, clientX: 130, clientY: 100 })
    fireEvent.pointerUp(topCard, { pointerId: 1, clientX: 130, clientY: 100 })
    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(onSwipe).not.toHaveBeenCalled()

    // Drag past threshold commits swipe
    fireEvent.pointerDown(topCard, { pointerId: 2, button: 0, clientX: 100, clientY: 100 })
    fireEvent.pointerMove(topCard, { pointerId: 2, clientX: 210, clientY: 100 })
    fireEvent.pointerUp(topCard, { pointerId: 2, clientX: 210, clientY: 100 })
    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(onSwipe).toHaveBeenCalledWith('one', 'right', sampleItems[0])
  })

  it('supports flashcard flipping, loop mode, keyboard navigation, and DeckCard children', () => {
    const onSwipe = vi.fn()
    const { container, rerender } = render(
      <Deck items={sampleItems} flippable loop onSwipe={onSwipe} />,
    )

    const topCard = container.querySelector('[data-top="true"]') as HTMLElement
    fireEvent.keyDown(topCard, { key: ' ' })
    expect(screen.getByText('Answer One')).toBeInTheDocument()

    fireEvent.keyDown(topCard, { key: 'ArrowLeft' })
    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(onSwipe).toHaveBeenCalledWith('one', 'left', sampleItems[0])
    expect(screen.getByText('2 / 2')).toBeInTheDocument()

    // Swiping second card loops back to first card
    const nextTop = container.querySelector('[data-top="true"]') as HTMLElement
    fireEvent.keyDown(nextTop, { key: 'ArrowRight' })
    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(screen.getByText('1 / 2')).toBeInTheDocument()

    rerender(
      <Deck flippable>
        <DeckCard value="a" back={<span>Back A</span>}>
          <span>Front A</span>
        </DeckCard>
      </Deck>,
    )
    expect(screen.getByText('Front A')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Toggle card face' }))
    expect(screen.getByText('Back A')).toBeInTheDocument()
  })

  it('renders the Deck playground preview', async () => {
    vi.useRealTimers()
    const user = userEvent.setup()
    const onEvent = vi.fn()
    render(
      <DeckPlayground
        id="deck"
        config={{
          variant: 'fan',
          visibleCount: 3,
          threshold: 90,
          height: 340,
          leftLabel: 'Pass',
          rightLabel: 'Keep',
          flippable: false,
          loop: false,
          allowUndo: true,
          showControls: true,
          showStamps: true,
          disabled: false,
          items: JSON.stringify(sampleItems),
        }}
        onEvent={onEvent}
      />,
    )

    expect(screen.getByText('First Card')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Keep' }))
    expect(await screen.findByText('Saved: 1')).toBeInTheDocument()
  })
})

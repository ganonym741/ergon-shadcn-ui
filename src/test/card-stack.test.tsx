import * as React from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  CardStack,
  CardStackItem,
  CardStackNext,
  type CardStackProps,
} from '@/components/ui/card-stack'

const entries = [
  { id: 'a', label: 'First' },
  { id: 'b', label: 'Second' },
  { id: 'c', label: 'Third' },
]
function Deck({ items = entries, ...props }: CardStackProps & { items?: typeof entries }) {
  return (
    <CardStack {...props}>
      {items.map((item) => (
        <CardStackItem key={item.id} value={item.id} label={item.label}>
          <h2>{item.label}</h2>
        </CardStackItem>
      ))}
      <CardStackNext />
    </CardStack>
  )
}
const front = () => document.querySelector('[data-slot="card-stack-item"][data-front="true"]')!
const animateDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'animate')
afterEach(() => {
  if (animateDescriptor) Object.defineProperty(HTMLElement.prototype, 'animate', animateDescriptor)
  else Reflect.deleteProperty(HTMLElement.prototype, 'animate')
  vi.restoreAllMocks()
})
function animationMock() {
  const calls: {
    element: HTMLElement
    frames: Keyframe[]
    finish: () => void
    cancel: ReturnType<typeof vi.fn>
  }[] = []
  const fn = vi.fn(function (this: HTMLElement, frames: Keyframe[]) {
    let finish!: () => void, reject!: (reason: Error) => void
    const finished = new Promise<void>((resolve, no) => {
      finish = resolve
      reject = no
    })
    const cancel = vi.fn(() => reject(new DOMException('Cancelled', 'AbortError')))
    calls.push({ element: this, frames, finish, cancel })
    return { finished, cancel } as unknown as Animation
  })
  Object.defineProperty(HTMLElement.prototype, 'animate', {
    value: fn,
    configurable: true,
    writable: true,
  })
  return { fn, calls }
}

describe('card stack', () => {
  it('follows reduced motion in system mode and allows explicit animation', async () => {
    const user = userEvent.setup(),
      { fn } = animationMock(),
      original = window.matchMedia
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
      const view = render(<Deck motion="system" />)
      await user.click(front())
      await waitFor(() => expect(screen.getByRole('button', { name: 'Next card' })).toBeEnabled())
      expect(front()).toHaveAttribute('data-value', 'b')
      expect(fn).not.toHaveBeenCalled()
      view.rerender(<Deck motion="full" />)
      await user.click(front())
      expect(fn).toHaveBeenCalledTimes(1)
      view.unmount()
    } finally {
      window.matchMedia = original
    }
  })
  it('cycles the front card to the back and exposes only the current card to keyboard and assistive technology', async () => {
    const user = userEvent.setup(),
      change = vi.fn()
    render(<Deck motion="none" onOrderChange={change} />)
    expect(front()).toHaveAttribute('data-value', 'a')
    expect(document.querySelector('[data-value="b"]')).toHaveAttribute('inert')
    expect(screen.queryByRole('group', { name: 'Second' })).not.toBeInTheDocument()
    await user.click(front())
    await waitFor(() => expect(front()).toHaveAttribute('data-value', 'b'))
    expect(change).toHaveBeenCalledWith(['b', 'c', 'a'])
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('Second is now the front card.'),
    )
    expect(document.querySelector('[data-value="a"]')).toHaveAttribute('aria-hidden', 'true')
  })

  it('supports Enter and Space and transfers focus to the newly exposed card', async () => {
    const user = userEvent.setup()
    render(<Deck motion="none" />)
    ;(front() as HTMLElement).focus()
    await user.keyboard('{Enter}')
    await waitFor(() => expect(screen.getByRole('group', { name: 'Second' })).toHaveFocus())
    await waitFor(() => expect(screen.getByRole('button', { name: 'Next card' })).toBeEnabled())
    await user.keyboard(' ')
    await waitFor(() => expect(screen.getByRole('group', { name: 'Third' })).toHaveFocus())
  })

  it('animates outward before reordering, then settles the same mounted element behind the others', async () => {
    const user = userEvent.setup(),
      { calls } = animationMock(),
      change = vi.fn()
    render(<Deck motion="full" duration={600} onOrderChange={change} />)
    const first = front()
    await user.click(first)
    expect(calls).toHaveLength(1)
    expect(calls[0].element).toBe(first)
    expect(front()).toBe(first)
    expect(change).not.toHaveBeenCalled()
    await user.click(first)
    expect(calls).toHaveLength(1)
    await act(async () => calls[0].finish())
    await waitFor(() => expect(calls).toHaveLength(2))
    expect(change).toHaveBeenCalledTimes(1)
    expect(front()).toHaveAttribute('data-value', 'b')
    expect(calls[1].element).toBe(first)
    expect(document.querySelector('[data-value="a"]')).toBe(first)
    expect(screen.getByRole('button', { name: 'Next card' })).toBeDisabled()
    await act(async () => calls[1].finish())
    await waitFor(() => expect(screen.getByRole('button', { name: 'Next card' })).toBeEnabled())
  })

  it('supports caller-owned order without inventing a local controlled order', async () => {
    const user = userEvent.setup(),
      change = vi.fn()
    const view = render(<Deck order={['a', 'b', 'c']} onOrderChange={change} motion="none" />)
    await user.click(front())
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('Card order unchanged.'),
    )
    expect(change).toHaveBeenCalledWith(['b', 'c', 'a'])
    expect(front()).toHaveAttribute('data-value', 'a')
    view.rerender(<Deck order={['c', 'b', 'a']} onOrderChange={change} motion="none" />)
    expect(front()).toHaveAttribute('data-value', 'c')
  })

  it('updates a controlled deck when its owner accepts order changes', async () => {
    const user = userEvent.setup()
    function Owner() {
      const [order, setOrder] = React.useState(['c', 'a', 'b'])
      return <Deck order={order} onOrderChange={setOrder} motion="none" />
    }
    render(<Owner />)
    await user.click(front())
    await waitFor(() => expect(front()).toHaveAttribute('data-value', 'a'))
  })

  it('keeps nested actions and opt-out regions independent from cycling', async () => {
    const user = userEvent.setup(),
      action = vi.fn(),
      change = vi.fn()
    render(
      <CardStack motion="none" onOrderChange={change}>
        <CardStackItem value="a" label="First">
          <button onClick={action}>Action</button>
          <input aria-label="Draft" />
          <span data-card-stack-no-cycle>Stay here</span>
        </CardStackItem>
        <CardStackItem value="b">Second</CardStackItem>
      </CardStack>,
    )
    await user.click(screen.getByRole('button', { name: 'Action' }))
    expect(action).toHaveBeenCalledTimes(1)
    await user.type(screen.getByRole('textbox', { name: 'Draft' }), 'A thought')
    await user.click(screen.getByText('Stay here'))
    expect(change).not.toHaveBeenCalled()
    expect(front()).toHaveAttribute('data-value', 'a')
  })

  it('preserves a card’s internal component state through a full rotation', async () => {
    const user = userEvent.setup()
    function Editor() {
      const [value, setValue] = React.useState('')
      return (
        <input aria-label="Card note" value={value} onChange={(e) => setValue(e.target.value)} />
      )
    }
    render(
      <CardStack motion="none">
        <CardStackItem value="a">
          <Editor />
        </CardStackItem>
        <CardStackItem value="b">B</CardStackItem>
        <CardStackItem value="c">C</CardStackItem>
        <CardStackNext />
      </CardStack>,
    )
    await user.type(screen.getByRole('textbox', { name: 'Card note' }), 'Keep this')
    for (let i = 0; i < 3; i++) {
      await user.click(screen.getByRole('button', { name: 'Next card' }))
      await waitFor(() => expect(screen.getByRole('button', { name: 'Next card' })).toBeEnabled())
    }
    expect(front()).toHaveAttribute('data-value', 'a')
    expect(screen.getByRole('textbox', { name: 'Card note' })).toHaveValue('Keep this')
  })

  it('cancels when cards change and cannot publish stale order after unmount', async () => {
    const user = userEvent.setup(),
      { calls } = animationMock(),
      change = vi.fn()
    const view = render(<Deck motion="full" onOrderChange={change} />)
    await user.click(front())
    view.rerender(<Deck items={entries.slice(1)} motion="full" onOrderChange={change} />)
    expect(calls[0].cancel).toHaveBeenCalled()
    await act(async () => calls[0].finish())
    expect(front()).toHaveAttribute('data-value', 'b')
    expect(change).not.toHaveBeenCalled()
    await user.click(front())
    view.unmount()
    expect(calls[1].cancel).toHaveBeenCalled()
    await act(async () => calls[1].finish())
    expect(change).not.toHaveBeenCalled()
  })

  it('does not overwrite a newer controlled order during the return animation', async () => {
    const user = userEvent.setup(),
      { calls } = animationMock(),
      change = vi.fn()
    const view = render(<Deck order={['a', 'b', 'c']} onOrderChange={change} motion="full" />)
    await user.click(front())
    await act(async () => calls[0].finish())
    await waitFor(() => expect(calls).toHaveLength(2))
    view.rerender(<Deck order={['c', 'b', 'a']} onOrderChange={change} motion="full" />)
    await act(async () => calls[1].finish())
    expect(front()).toHaveAttribute('data-value', 'c')
    expect(change).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Next card' })).toBeEnabled()
  })

  it('reconciles added and removed IDs while preserving the remaining order', async () => {
    const view = render(<Deck defaultOrder={['c', 'a', 'b']} motion="none" />)
    view.rerender(
      <Deck items={[entries[0], entries[2], { id: 'd', label: 'Fourth' }]} motion="none" />,
    )
    expect(front()).toHaveAttribute('data-value', 'c')
    fireEvent.click(front())
    await waitFor(() => expect(front()).toHaveAttribute('data-value', 'a'))
  })

  it('handles disabled, single-card and empty decks without cycling', async () => {
    const user = userEvent.setup(),
      change = vi.fn()
    const view = render(<Deck disabled onOrderChange={change} />)
    await user.click(front())
    expect(change).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Next card' })).toBeDisabled()
    view.rerender(<Deck items={entries.slice(0, 1)} onOrderChange={change} />)
    expect(screen.getByRole('button', { name: 'Next card' })).toBeDisabled()
    view.rerender(<Deck items={[]} onOrderChange={change} />)
    expect(screen.getByRole('button', { name: 'Next card' })).toBeDisabled()
  })

  it('reports duplicate IDs instead of rendering ambiguous cards', () => {
    render(<Deck items={[entries[0], entries[0]]} />)
    expect(screen.getByRole('alert')).toHaveTextContent('unique, nonempty values')
    expect(document.querySelector('[data-slot="card-stack-item"]')).toBeNull()
  })

  it('does not submit an enclosing form through the next control', async () => {
    const user = userEvent.setup(),
      submit = vi.fn()
    render(
      <form
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <Deck motion="none" />
      </form>,
    )
    await user.click(screen.getByRole('button', { name: 'Next card' }))
    await waitFor(() => expect(front()).toHaveAttribute('data-value', 'b'))
    expect(submit).not.toHaveBeenCalled()
  })
})

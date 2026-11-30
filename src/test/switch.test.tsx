import * as React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Switch } from '@/components/ui/switch'

describe('Switch', () => {
  it('keeps a stable setting name when the visual state labels change', async () => {
    const user = userEvent.setup(),
      change = vi.fn()
    render(
      <label>
        <Switch defaultChecked checkedLabel="On" uncheckedLabel="Off" onCheckedChange={change} />
        Email updates
      </label>,
    )
    const toggle = screen.getByRole('switch', { name: 'Email updates' })
    expect(toggle).toBeChecked()
    await user.click(toggle)
    expect(toggle).not.toBeChecked()
    expect(toggle).toHaveAccessibleName('Email updates')
    expect(change).toHaveBeenCalledWith(false)
  })
  it('keeps controlled state with its owner', async () => {
    const user = userEvent.setup(),
      change = vi.fn()
    const { rerender } = render(
      <Switch aria-label="Updates" checked={false} onCheckedChange={change} />,
    )
    await user.click(screen.getByRole('switch'))
    expect(change).toHaveBeenCalledWith(true)
    expect(screen.getByRole('switch')).not.toBeChecked()
    rerender(<Switch aria-label="Updates" checked onCheckedChange={change} />)
    expect(screen.getByRole('switch')).toBeChecked()
  })
  it('supports Space activation and clicking the associated label', async () => {
    const user = userEvent.setup()
    render(
      <>
        <Switch id="updates" aria-label="Updates" />
        <label htmlFor="updates">Email updates</label>
      </>,
    )
    const toggle = screen.getByRole('switch')
    await user.tab()
    expect(toggle).toHaveFocus()
    await user.keyboard(' ')
    expect(toggle).toBeChecked()
    await user.click(screen.getByText('Email updates'))
    expect(toggle).not.toBeChecked()
  })
  it('does not change or notify when disabled', async () => {
    const user = userEvent.setup(),
      change = vi.fn()
    render(<Switch aria-label="Updates" disabled defaultChecked onCheckedChange={change} />)
    await user.click(screen.getByRole('switch'))
    expect(screen.getByRole('switch')).toBeChecked()
    expect(change).not.toHaveBeenCalled()
  })
  it('retains native form values and never submits while toggling', async () => {
    const user = userEvent.setup(),
      submit = vi.fn((event) => event.preventDefault())
    render(
      <form aria-label="Preferences" onSubmit={submit}>
        <Switch aria-label="Updates" name="updates" value="enabled" defaultChecked />
      </form>,
    )
    const form = screen.getByRole('form', { name: 'Preferences' }) as HTMLFormElement
    expect(new FormData(form).get('updates')).toBe('enabled')
    await user.click(screen.getByRole('switch'))
    expect(new FormData(form).has('updates')).toBe(false)
    expect(submit).not.toHaveBeenCalled()
  })
  it('accepts numeric state labels, one-sided labels, and no labels', () => {
    const { rerender, container } = render(
      <Switch aria-label="Count" checkedLabel={1} uncheckedLabel={0} />,
    )
    expect(screen.getByText('0')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByText('1')).toHaveAttribute('aria-hidden', 'true')
    rerender(<Switch aria-label="Count" checkedLabel="Enabled" />)
    expect(screen.getByText('Enabled')).toBeInTheDocument()
    rerender(<Switch aria-label="Count" checkedLabel="" uncheckedLabel="" />)
    expect(container.querySelector('[data-slot="switch-checked-label"]')).toBeNull()
  })
  it('forwards root refs, direction, and caller handlers', () => {
    const ref = React.createRef<HTMLButtonElement>(),
      click = vi.fn()
    render(<Switch aria-label="Updates" dir="rtl" ref={ref} onClick={click} />)
    expect(ref.current).toBe(screen.getByRole('switch'))
    expect(ref.current).toHaveAttribute('dir', 'rtl')
    fireEvent.click(ref.current!)
    expect(click).toHaveBeenCalledOnce()
  })
})

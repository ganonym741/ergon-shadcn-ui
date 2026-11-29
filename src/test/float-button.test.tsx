import * as React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FloatButton, FloatButtonGroup } from '@/components/ui/float-button'

describe('Float Button expandable group', () => {
  it('keeps collapsed actions mounted but hidden and inert', async () => {
    const user = userEvent.setup(),
      onAction = vi.fn()
    const { container } = render(
      <FloatButtonGroup>
        <FloatButton aria-label="Create" onClick={onAction}>
          +
        </FloatButton>
        <FloatButton aria-label="Messages">M</FloatButton>
      </FloatButtonGroup>,
    )
    const trigger = screen.getByRole('button', { name: 'Quick actions' }),
      panel = container.querySelector('[data-slot="float-button-actions"]')!
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).toHaveAttribute('aria-controls', panel.id)
    expect(panel).toHaveAttribute('inert')
    expect(panel).toHaveAttribute('aria-hidden', 'true')
    expect(screen.queryByRole('button', { name: 'Create' })).not.toBeInTheDocument()
    await user.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(panel).not.toHaveAttribute('inert')
    await user.click(screen.getByRole('button', { name: 'Create' }))
    expect(onAction).toHaveBeenCalledOnce()
    await user.click(trigger)
    expect(panel).toHaveAttribute('data-state', 'closed')
    expect(panel).toHaveAttribute('inert')
  })
  it('preserves action content state through repeated open/close cycles', async () => {
    const user = userEvent.setup()
    render(
      <FloatButtonGroup>
        <input aria-label="Action value" defaultValue="Original" />
      </FloatButtonGroup>,
    )
    const trigger = screen.getByRole('button', { name: 'Quick actions' })
    await user.click(trigger)
    const input = screen.getByRole('textbox', { name: 'Action value' })
    await user.clear(input)
    await user.type(input, 'Kept')
    await user.click(trigger)
    await user.click(trigger)
    expect(screen.getByRole('textbox', { name: 'Action value' })).toBe(input)
    expect(input).toHaveValue('Kept')
  })
  it('collapses from Escape in an action and returns focus to the trigger', async () => {
    const user = userEvent.setup()
    render(
      <FloatButtonGroup>
        <FloatButton aria-label="Create">+</FloatButton>
      </FloatButtonGroup>,
    )
    const trigger = screen.getByRole('button', { name: 'Quick actions' })
    await user.click(trigger)
    screen.getByRole('button', { name: 'Create' }).focus()
    await user.keyboard('{Escape}')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).toHaveFocus()
  })
  it('honors a prevented Escape and disabled trigger', () => {
    const { rerender } = render(
      <FloatButtonGroup onKeyDown={(event) => event.preventDefault()}>
        <FloatButton aria-label="Create">+</FloatButton>
      </FloatButtonGroup>,
    )
    const trigger = screen.getByRole('button', { name: 'Quick actions' })
    fireEvent.click(trigger)
    fireEvent.keyDown(trigger, { key: 'Escape' })
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    rerender(
      <FloatButtonGroup disabled>
        <FloatButton aria-label="Create">+</FloatButton>
      </FloatButtonGroup>,
    )
    expect(trigger).toBeDisabled()
  })
  it('shows non-expandable actions without adding an expansion trigger', () => {
    const { rerender } = render(
      <FloatButtonGroup expandable={false}>
        <FloatButton aria-label="Create">+</FloatButton>
      </FloatButtonGroup>,
    )
    expect(screen.getByRole('group', { name: 'Quick actions' })).not.toHaveAttribute('inert')
    expect(screen.getByRole('button', { name: 'Create' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Quick actions' })).not.toBeInTheDocument()
    rerender(
      <FloatButtonGroup expandable>
        <FloatButton aria-label="Create">+</FloatButton>
      </FloatButtonGroup>,
    )
    expect(screen.getByRole('button', { name: 'Quick actions' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })
  it('uses native button behavior without submitting a containing form', async () => {
    const user = userEvent.setup(),
      submit = vi.fn((event) => event.preventDefault())
    render(
      <form onSubmit={submit}>
        <FloatButtonGroup>
          <FloatButton aria-label="Create">+</FloatButton>
        </FloatButtonGroup>
      </form>,
    )
    screen.getByRole('button', { name: 'Quick actions' }).focus()
    expect(screen.getByRole('button', { name: 'Quick actions' })).toHaveFocus()
    await user.keyboard('{Enter}')
    await user.click(screen.getByRole('button', { name: 'Create' }))
    expect(submit).not.toHaveBeenCalled()
  })
  it('supports zero duration, bounds invalid duration, and gives every group unique control IDs', () => {
    const { container, rerender } = render(
      <>
        <FloatButtonGroup duration={0} label="First">
          <FloatButton>One</FloatButton>
        </FloatButtonGroup>
        <FloatButtonGroup label="Second">
          <FloatButton>Two</FloatButton>
        </FloatButtonGroup>
      </>,
    )
    const groups = container.querySelectorAll<HTMLElement>('[data-slot="float-button-group"]')
    expect(groups[0].style.getPropertyValue('--float-button-duration')).toBe('0ms')
    expect(screen.getByRole('button', { name: 'First' }).getAttribute('aria-controls')).not.toBe(
      screen.getByRole('button', { name: 'Second' }).getAttribute('aria-controls'),
    )
    rerender(
      <FloatButtonGroup duration={NaN}>
        <FloatButton>One</FloatButton>
      </FloatButtonGroup>,
    )
    expect(
      container
        .querySelector<HTMLElement>('[data-slot="float-button-group"]')!
        .style.getPropertyValue('--float-button-duration'),
    ).toBe('220ms')
  })
})

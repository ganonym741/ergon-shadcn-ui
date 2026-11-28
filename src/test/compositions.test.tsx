import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ButtonGroup, ButtonGroupText, ButtonGroupSeparator } from '@/components/ui/button-group'

describe('Button Group composition', () => {
  it('keeps the native Tab order and disabled actions out of it', async () => {
    const user = userEvent.setup(),
      onClick = vi.fn()
    render(
      <ButtonGroup aria-label="Actions">
        <button onClick={onClick}>Archive</button>
        <button disabled>Unavailable</button>
        <button>Share</button>
      </ButtonGroup>,
    )
    await user.tab()
    expect(screen.getByRole('button', { name: 'Archive' })).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(onClick).toHaveBeenCalledOnce()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Share' })).toHaveFocus()
    expect(screen.getByRole('group', { name: 'Actions' })).not.toHaveAttribute('tabindex')
  })
  it('composes an editable input with a label addon and a separator', async () => {
    const user = userEvent.setup()
    render(
      <ButtonGroup orientation="vertical" variant="separated" aria-label="Amount">
        <ButtonGroupText asChild>
          <label htmlFor="amount">Amount</label>
        </ButtonGroupText>
        <input id="amount" />
        <ButtonGroupSeparator orientation="horizontal" />
        <button>Apply</button>
      </ButtonGroup>,
    )
    await user.type(screen.getByRole('textbox', { name: 'Amount' }), '12')
    expect(screen.getByRole('textbox', { name: 'Amount' })).toHaveValue('12')
    expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', 'horizontal')
  })
})

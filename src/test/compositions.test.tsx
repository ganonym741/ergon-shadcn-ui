import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ButtonGroup, ButtonGroupText, ButtonGroupSeparator } from '@/components/ui/button-group'
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageHeader,
  MessageBubble,
  MessageFooter,
  MessageGroup,
} from '@/components/ui/message-layout'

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
describe('Message Layout composition', () => {
  it('keeps arbitrary content and footer actions accessible on either side', async () => {
    const onClick = vi.fn(),
      user = userEvent.setup()
    const { rerender } = render(
      <Message align="end" variant="solid" aria-label="Your reply">
        <MessageAvatar aria-label="You">ME</MessageAvatar>
        <MessageContent>
          <MessageHeader>09:41</MessageHeader>
          <MessageBubble>
            <strong>Ready</strong>
            <a href="/details">Details</a>
          </MessageBubble>
          <MessageFooter>
            <button onClick={onClick}>Helpful</button>
          </MessageFooter>
        </MessageContent>
      </Message>,
    )
    await user.click(screen.getByRole('button', { name: 'Helpful' }))
    expect(onClick).toHaveBeenCalledOnce()
    expect(screen.getByRole('link', { name: 'Details' })).toHaveAttribute('href', '/details')
    expect(screen.getByRole('img', { name: 'You' })).toBeVisible()
    expect(screen.getByRole('article', { name: 'Your reply' })).toHaveAttribute('data-align', 'end')
    rerender(
      <Message align="start" density="compact">
        <MessageContent>
          <MessageBubble>Incoming</MessageBubble>
        </MessageContent>
      </Message>,
    )
    expect(screen.getByText('Incoming')).toBeVisible()
    expect(screen.getByRole('article')).toHaveAttribute('data-density', 'compact')
  })
  it('supports grouped consecutive messages without avatars or metadata', () => {
    render(
      <MessageGroup aria-label="Conversation">
        <Message>
          <MessageContent>
            <MessageBubble>First</MessageBubble>
          </MessageContent>
        </Message>
        <Message>
          <MessageContent>
            <MessageBubble>Second</MessageBubble>
          </MessageContent>
        </Message>
      </MessageGroup>,
    )
    expect(screen.getByRole('group', { name: 'Conversation' })).toBeVisible()
    expect(screen.getAllByRole('article')).toHaveLength(2)
  })
})

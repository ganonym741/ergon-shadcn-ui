import * as React from 'react'
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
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
import * as Menu from '@/components/ui/context-menu'
import { ConfigProvider } from '@/components/ui/config-provider'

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
function MenuExample({
  disabled = false,
  prevent = false,
}: {
  disabled?: boolean
  prevent?: boolean
}) {
  const [grid, setGrid] = React.useState(false),
    [density, setDensity] = React.useState('compact')
  return (
    <ConfigProvider accent="#123456">
      <Menu.ContextMenu>
        <Menu.ContextMenuTrigger
          disabled={disabled}
          onKeyDown={(e) => {
            if (prevent) e.preventDefault()
          }}
        >
          Canvas
        </Menu.ContextMenuTrigger>
        <Menu.ContextMenuContent>
          <Menu.ContextMenuItem disabled>Unavailable</Menu.ContextMenuItem>
          <Menu.ContextMenuItem>Open</Menu.ContextMenuItem>
          <Menu.ContextMenuCheckboxItem
            checked={grid}
            onCheckedChange={(value) => setGrid(value === true)}
          >
            Grid
          </Menu.ContextMenuCheckboxItem>
          <Menu.ContextMenuRadioGroup value={density} onValueChange={setDensity}>
            <Menu.ContextMenuRadioItem value="compact">Compact</Menu.ContextMenuRadioItem>
            <Menu.ContextMenuRadioItem value="comfortable">Comfortable</Menu.ContextMenuRadioItem>
          </Menu.ContextMenuRadioGroup>
          <Menu.ContextMenuSub>
            <Menu.ContextMenuSubTrigger>Export</Menu.ContextMenuSubTrigger>
            <Menu.ContextMenuSubContent>
              <Menu.ContextMenuItem>PDF document</Menu.ContextMenuItem>
            </Menu.ContextMenuSubContent>
          </Menu.ContextMenuSub>
        </Menu.ContextMenuContent>
      </Menu.ContextMenu>
      <output>
        {grid ? 'Grid on' : 'Grid off'} · {density}
      </output>
    </ConfigProvider>
  )
}
describe('Context Menu interaction', () => {
  it('opens on right-click and portals into the theme container', async () => {
    render(<MenuExample />)
    fireEvent.contextMenu(screen.getByText('Canvas'), { clientX: 20, clientY: 20 })
    const menu = await screen.findByRole('menu')
    expect(menu.closest('[data-ergon-portals]')).not.toBeNull()
    expect(screen.getByRole('menuitem', { name: 'Unavailable' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })
  it('opens from Shift+F10 and ContextMenu keys and closes with Escape', async () => {
    const user = userEvent.setup()
    render(<MenuExample />)
    const target = screen.getByText('Canvas')
    target.focus()
    await user.keyboard('{Shift>}{F10}{/Shift}')
    expect(await screen.findByRole('menu')).toBeVisible()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
    fireEvent.keyDown(target, { key: 'ContextMenu' })
    expect(await screen.findByRole('menu')).toBeVisible()
  })
  it('updates controlled checkbox/radio state and preserves the selection on reopen', async () => {
    const user = userEvent.setup()
    render(<MenuExample />)
    const target = screen.getByText('Canvas')
    fireEvent.contextMenu(target)
    await user.click(await screen.findByRole('menuitemcheckbox', { name: 'Grid' }))
    expect(screen.getByText('Grid on · compact')).toBeVisible()
    fireEvent.contextMenu(target)
    expect(await screen.findByRole('menuitemcheckbox', { name: 'Grid' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    await user.click(screen.getByRole('menuitemradio', { name: 'Comfortable' }))
    expect(screen.getByText('Grid on · comfortable')).toBeVisible()
  })
  it('opens a nested submenu with keyboard and keeps its portal inside the provider', async () => {
    const user = userEvent.setup()
    render(<MenuExample />)
    fireEvent.contextMenu(screen.getByText('Canvas'))
    const submenu = await screen.findByRole('menuitem', { name: 'Export' })
    submenu.focus()
    await user.keyboard('{ArrowRight}')
    const pdf = await screen.findByRole('menuitem', { name: 'PDF document' })
    expect(pdf.closest('[data-ergon-portals]')).not.toBeNull()
  })
  it('honors disabled triggers and prevented key events', () => {
    const { rerender } = render(<MenuExample disabled />)
    fireEvent.contextMenu(screen.getByText('Canvas'))
    fireEvent.keyDown(screen.getByText('Canvas'), { key: 'ContextMenu' })
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    rerender(<MenuExample prevent />)
    fireEvent.keyDown(screen.getByText('Canvas'), { key: 'F10', shiftKey: true })
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })
})

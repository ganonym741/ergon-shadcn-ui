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
import {
  Trace,
  TraceLine,
  TraceTitle,
  TraceCollapsible,
  TraceCollapsibleTrigger,
  TraceCollapsibleContent,
} from '@/components/ui/trace'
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
function Details({
  keepMounted = false,
  open,
  onOpenChange,
  disabled = false,
}: {
  keepMounted?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
  disabled?: boolean
}) {
  return (
    <Trace>
      <TraceCollapsible open={open} onOpenChange={onOpenChange} disabled={disabled}>
        <TraceCollapsibleTrigger>
          <TraceLine status="running">
            <TraceTitle>Checking workspace</TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent keepMounted={keepMounted}>
          <input aria-label="Result note" defaultValue="Initial" />
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  )
}
describe('Trace interaction', () => {
  it('gives an explicitly labelled trace valid group semantics', () => {
    render(
      <Trace aria-label="Published activity">
        <TraceLine>
          <TraceTitle>Prepared settings</TraceTitle>
        </TraceLine>
      </Trace>,
    )
    expect(screen.getByRole('group', { name: 'Published activity' })).toBeVisible()
  })
  it('exposes running status and expands with Enter/Space without submitting a form', async () => {
    const user = userEvent.setup(),
      submit = vi.fn((event) => event.preventDefault())
    render(
      <form onSubmit={submit}>
        <Details />
      </form>,
    )
    const trigger = screen.getByRole('button', { name: /Checking workspace/ })
    expect(trigger).toHaveAccessibleName(/running/)
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await user.tab()
    await user.keyboard('{Enter}')
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('textbox', { name: 'Result note' })).toBeVisible()
    await user.keyboard(' ')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('textbox', { name: 'Result note' })).not.toBeInTheDocument()
    expect(submit).not.toHaveBeenCalled()
  })
  it('leaves controlled state with its owner', async () => {
    const user = userEvent.setup(),
      onOpenChange = vi.fn()
    const { rerender } = render(<Details open={false} onOpenChange={onOpenChange} />)
    await user.click(screen.getByRole('button'))
    expect(onOpenChange).toHaveBeenCalledWith(true)
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'false')
    rerender(<Details open onOpenChange={onOpenChange} />)
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'true')
  })
  it('preserves nested input state with keepMounted', async () => {
    const user = userEvent.setup()
    render(<Details keepMounted />)
    await user.click(screen.getByRole('button'))
    const input = screen.getByLabelText('Result note')
    await user.clear(input)
    await user.type(input, 'Kept')
    await user.click(screen.getByRole('button'))
    await user.click(screen.getByRole('button'))
    expect(screen.getByLabelText('Result note')).toBe(input)
    expect(input).toHaveValue('Kept')
  })
  it('does not expand a disabled row', async () => {
    const user = userEvent.setup()
    render(<Details disabled />)
    await user.click(screen.getByRole('button'))
    expect(screen.getByRole('button')).toBeDisabled()
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'false')
  })
  it('composes native links and custom asChild buttons', async () => {
    const user = userEvent.setup()
    render(
      <Trace>
        <a href="/source">
          <TraceLine>
            <TraceTitle>Read source</TraceTitle>
          </TraceLine>
        </a>
        <TraceCollapsible>
          <TraceCollapsibleTrigger asChild>
            <button>Custom action</button>
          </TraceCollapsibleTrigger>
          <TraceCollapsibleContent>Result</TraceCollapsibleContent>
        </TraceCollapsible>
      </Trace>,
    )
    expect(screen.getByRole('link', { name: 'Read source' })).toHaveAttribute('href', '/source')
    await user.click(screen.getByRole('button', { name: 'Custom action' }))
    expect(screen.getByText('Result')).toBeVisible()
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

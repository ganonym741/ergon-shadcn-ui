import * as React from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  FloatingChatbot,
  FloatingChatbotLauncher,
  FloatingChatbotPanel,
  FloatingChatbotHeader,
  FloatingChatbotMessages,
  FloatingChatbotComposer,
  FloatingChatbotImage,
  useFloatingChatbot,
  type FloatingChatbotMessage,
} from '@/components/ui/floating-chatbot'
import { ConfigProvider } from '@/components/ui/config-provider'

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((yes) => {
    resolve = yes
  })
  return { promise, resolve }
}
const editor = () => screen.getByRole('textbox', { name: 'Message prompt' })
async function submit(user: ReturnType<typeof userEvent.setup>, text = 'Hello') {
  await user.type(editor(), text)
  await user.click(screen.getByRole('button', { name: 'Send message' }))
}

describe('floating chatbot', () => {
  it.each(['yes', 'no', 'loading', 'waiting', 'warning'] as const)(
    'renders the %s visual and falls back to launcher when it is absent',
    (state) => {
      const visuals = {
        yesState: <span>Yes visual</span>,
        noState: <span>No visual</span>,
        loadingState: <span>Loading visual</span>,
        waitingState: <span>Waiting visual</span>,
        warningState: <span>Warning visual</span>,
      }
      const view = render(
        <FloatingChatbot launcher={<span>Base visual</span>} launcherState={state} {...visuals} />,
      )
      expect(screen.queryByText('Base visual')).not.toBeInTheDocument()
      expect(view.container.querySelector('[data-launcher-state]')).toHaveAttribute(
        'data-launcher-state',
        state,
      )
      const key = `${state}State` as const
      const { [key]: _unused, ...remaining } = visuals
      view.rerender(
        <FloatingChatbot
          launcher={<span>Base visual</span>}
          launcherState={state}
          {...remaining}
        />,
      )
      expect(screen.getByText('Base visual')).toBeInTheDocument()
    },
  )

  it('automatically selects waiting while composing, loading while responding, then idle when finished', async () => {
    const user = userEvent.setup(),
      reply = deferred<string>()
    render(
      <FloatingChatbot
        defaultOpen
        launcher={<span>Idle visual</span>}
        waitingState={<span>Waiting visual</span>}
        loadingState={<span>Loading visual</span>}
        onSendMessage={() => reply.promise}
      />,
    )
    expect(screen.getByText('Idle visual')).toBeInTheDocument()
    await user.type(editor(), 'Hello')
    expect(screen.getByText('Waiting visual')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Send message' }))
    expect(screen.getByText('Loading visual')).toBeInTheDocument()
    await act(async () => reply.resolve('A complete reply'))
    expect(screen.getByText('Idle visual')).toBeInTheDocument()
  })

  it('prioritizes loading over a queued draft and a caller-selected state over automatic state', async () => {
    const user = userEvent.setup(),
      reply = deferred<string>()
    const props = {
      defaultOpen: true,
      launcher: <span>Idle visual</span>,
      waitingState: <span>Waiting visual</span>,
      loadingState: <span>Loading visual</span>,
      warningState: <span>Warning visual</span>,
      onSendMessage: () => reply.promise,
    }
    const view = render(<FloatingChatbot {...props} />)
    await submit(user)
    await user.type(editor(), 'Next question')
    expect(screen.getByText('Loading visual')).toBeInTheDocument()
    view.rerender(<FloatingChatbot {...props} launcherState="warning" />)
    expect(screen.getByText('Warning visual')).toBeInTheDocument()
    view.rerender(<FloatingChatbot {...props} launcherState="auto" />)
    expect(screen.getByText('Loading visual')).toBeInTheDocument()
    await act(async () => reply.resolve('Complete'))
    expect(screen.getByText('Waiting visual')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Minimize chat' }))
    expect(screen.getByText('Idle visual')).toBeInTheDocument()
  })

  it('keeps warning under application control instead of inferring it from service errors', async () => {
    const user = userEvent.setup()
    render(
      <FloatingChatbot
        defaultOpen
        launcher={<span>Idle visual</span>}
        warningState={<span>Warning visual</span>}
        onSendMessage={() => {
          throw Error('Service failed')
        }}
      />,
    )
    await submit(user)
    expect(await screen.findByRole('alert')).toHaveTextContent('Service failed')
    expect(screen.getByText('Idle visual')).toBeInTheDocument()
    expect(screen.queryByText('Warning visual')).not.toBeInTheDocument()
  })

  it('exposes the effective state to a caller-defined launcher component', async () => {
    const user = userEvent.setup()
    function Launcher() {
      return <span>Visual: {useFloatingChatbot().launcherState}</span>
    }
    render(<FloatingChatbot defaultOpen launcher={<Launcher />} onSendMessage={() => 'Reply'} />)
    expect(screen.getByText('Visual: idle')).toBeInTheDocument()
    await user.type(editor(), 'Draft')
    expect(screen.getByText('Visual: waiting')).toBeInTheDocument()
  })
  it('opens an accessible nonmodal panel, focuses the composer, and preserves drafts on minimize', async () => {
    const user = userEvent.setup()
    render(
      <>
        <button>Page action</button>
        <FloatingChatbot title="Milo" onSendMessage={() => 'Hello!'} />
      </>,
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Open AI chat' }))
    expect(screen.getByRole('dialog', { name: 'Milo' })).toHaveAccessibleDescription(
      'A little help, right when you need it.',
    )
    await waitFor(() => expect(editor()).toHaveFocus())
    await user.type(editor(), 'My draft')
    await user.click(screen.getByRole('button', { name: 'Page action' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Minimize chat' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: 'Open AI chat' })).toHaveFocus()
    await user.click(screen.getByRole('button', { name: 'Open AI chat' }))
    expect(editor()).toHaveValue('My draft')
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('injects history and an abort signal, displays replies, and keeps stable messages on reopening', async () => {
    const user = userEvent.setup(),
      send = vi.fn(() => Promise.resolve('Welcome to the studio.')),
      change = vi.fn()
    render(<FloatingChatbot defaultOpen onSendMessage={send} onMessagesChange={change} />)
    await submit(user)
    await screen.findByText('Welcome to the studio.')
    expect(send).toHaveBeenCalledWith(
      'Hello',
      expect.objectContaining({
        signal: expect.any(AbortSignal),
        messages: [expect.objectContaining({ role: 'user', content: 'Hello' })],
      }),
    )
    expect(editor()).toHaveValue('')
    const completed = change.mock.calls.at(-1)![0] as FloatingChatbotMessage[]
    expect(completed).toHaveLength(2)
    expect(new Set(completed.map((message) => message.id)).size).toBe(2)
    await user.click(screen.getByRole('button', { name: 'Minimize chat' }))
    await user.click(screen.getByRole('button', { name: 'Open AI chat' }))
    expect(screen.getByText('Welcome to the studio.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Clear conversation' }))
    expect(change).toHaveBeenLastCalledWith([])
    expect(screen.queryByText('Welcome to the studio.')).not.toBeInTheDocument()
  })

  it('supports externally controlled open and message state', async () => {
    const user = userEvent.setup(),
      openChange = vi.fn()
    const view = render(<FloatingChatbot open={false} onOpenChange={openChange} />)
    await user.click(screen.getByRole('button', { name: 'Open AI chat' }))
    expect(openChange).toHaveBeenCalledWith(true)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    function Controlled() {
      const [messages, setMessages] = React.useState<FloatingChatbotMessage[]>([])
      return (
        <FloatingChatbot
          open
          messages={messages}
          onMessagesChange={setMessages}
          onSendMessage={() => 'Controlled reply'}
        />
      )
    }
    view.rerender(<Controlled />)
    await submit(user, 'Controlled request')
    await screen.findByText('Controlled reply')
    expect(screen.getByText('Controlled request')).toBeInTheDocument()
  })

  it('streams text deltas, prevents concurrent sends and ignores chunks after Stop', async () => {
    const user = userEvent.setup(),
      gate = deferred<string>(),
      change = vi.fn()
    let signal!: AbortSignal
    const send = vi.fn((_text: string, options: { signal: AbortSignal }) => {
      signal = options.signal
      return (async function* () {
        yield 'First chunk'
        yield await gate.promise
      })()
    })
    render(<FloatingChatbot defaultOpen onSendMessage={send} onMessagesChange={change} />)
    await submit(user)
    await screen.findByText('First chunk')
    await user.type(editor(), 'Another request{Enter}')
    expect(send).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole('button', { name: 'Stop response' }))
    expect(signal.aborted).toBe(true)
    await act(async () => gate.resolve(' should be ignored'))
    expect(screen.queryByText(/should be ignored/)).not.toBeInTheDocument()
    const last = change.mock.calls.at(-1)![0] as FloatingChatbotMessage[]
    expect(last.at(-1)).toEqual(
      expect.objectContaining({ content: 'First chunk', status: 'cancelled' }),
    )
    expect(screen.getByRole('button', { name: 'Send message' })).toBeInTheDocument()
  })

  it('retries a failed response without duplicating the user message', async () => {
    const user = userEvent.setup(),
      error = vi.fn(),
      change = vi.fn()
    const send = vi
      .fn()
      .mockRejectedValueOnce(new Error('Temporarily unavailable'))
      .mockResolvedValueOnce('Recovered reply')
    render(
      <FloatingChatbot
        defaultOpen
        onSendMessage={send}
        onError={error}
        onMessagesChange={change}
      />,
    )
    await submit(user)
    expect(await screen.findByRole('alert')).toHaveTextContent('Temporarily unavailable')
    const failed = change.mock.calls.at(-1)![0] as FloatingChatbotMessage[]
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    await screen.findByText('Recovered reply')
    const recovered = change.mock.calls.at(-1)![0] as FloatingChatbotMessage[]
    expect(recovered.map((message) => message.id)).toEqual(failed.map((message) => message.id))
    expect(send).toHaveBeenCalledTimes(2)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(error).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Temporarily unavailable' }),
    )
  })

  it('aborts on Clear and ignores an obsolete response after a newer request', async () => {
    const user = userEvent.setup(),
      old = deferred<string>()
    let oldSignal!: AbortSignal
    const send = vi.fn((_text: string, { signal }: { signal: AbortSignal }) => {
      if (send.mock.calls.length === 1) {
        oldSignal = signal
        return old.promise
      }
      return 'New reply'
    })
    render(<FloatingChatbot defaultOpen onSendMessage={send} />)
    await submit(user, 'Old request')
    await user.click(screen.getByRole('button', { name: 'Clear conversation' }))
    expect(oldSignal.aborted).toBe(true)
    await submit(user, 'New request')
    await screen.findByText('New reply')
    await act(async () => old.resolve('Obsolete reply'))
    expect(screen.queryByText('Obsolete reply')).not.toBeInTheDocument()
    expect(screen.queryByText('Old request')).not.toBeInTheDocument()
  })

  it('aborts pending work on unmount without emitting later message changes', async () => {
    const user = userEvent.setup(),
      reply = deferred<string>(),
      change = vi.fn()
    let signal!: AbortSignal
    const view = render(
      <FloatingChatbot
        defaultOpen
        onMessagesChange={change}
        onSendMessage={(_text, options) => {
          signal = options.signal
          return reply.promise
        }}
      />,
    )
    await submit(user)
    view.unmount()
    expect(signal.aborted).toBe(true)
    const calls = change.mock.calls.length
    await act(async () => reply.resolve('Late reply'))
    expect(change).toHaveBeenCalledTimes(calls)
  })

  it('continues a reply while minimized, shows an unread badge, and clears it on reopening', async () => {
    const user = userEvent.setup(),
      reply = deferred<string>()
    render(<FloatingChatbot defaultOpen onSendMessage={() => reply.promise} />)
    await submit(user)
    await user.click(screen.getByRole('button', { name: 'Minimize chat' }))
    await act(async () => reply.resolve('A reply while away'))
    await user.click(screen.getByRole('button', { name: 'Open AI chat (1 unread)' }))
    expect(screen.getByText('A reply while away')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Minimize chat' }))
    expect(screen.getByRole('button', { name: 'Open AI chat' })).toBeInTheDocument()
  })

  it('does not imply a live service without a callback and supports suggested prompts', async () => {
    const user = userEvent.setup(),
      send = vi.fn((_text: string) => 'A suggested response')
    const view = render(<FloatingChatbot defaultOpen suggestions={['Help me start']} />)
    expect(editor()).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Help me start' })).toBeDisabled()
    expect(screen.getByText('Connect your AI service to enable replies.')).toBeInTheDocument()
    view.rerender(
      <FloatingChatbot defaultOpen suggestions={['Help me start']} onSendMessage={send} />,
    )
    await user.click(screen.getByRole('button', { name: 'Help me start' }))
    await screen.findByText('A suggested response')
    expect(send.mock.calls[0][0]).toBe('Help me start')
  })

  it('keeps Shift+Enter and IME composition from accidentally sending messages', async () => {
    const user = userEvent.setup(),
      send = vi.fn(() => 'Reply')
    render(<FloatingChatbot defaultOpen maxLength={20} onSendMessage={send} />)
    await user.type(editor(), 'One')
    await user.keyboard('{Shift>}{Enter}{/Shift}Two')
    expect(editor()).toHaveValue('One\nTwo')
    fireEvent.keyDown(editor(), { key: 'Enter', keyCode: 229, isComposing: true })
    expect(send).not.toHaveBeenCalled()
    await user.keyboard('{Enter}')
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1))
  })

  it('renders transparent/custom launchers, safely falls back on image failure, and inherits RTL', async () => {
    const user = userEvent.setup()
    const view = render(
      <ConfigProvider direction="rtl">
        <FloatingChatbot launcher={<FloatingChatbotImage src="/mascot.png" />} />
      </ConfigProvider>,
    )
    const launcher = screen.getByRole('button', { name: 'Open AI chat' })
    const image = launcher.querySelector('img')!
    expect(image).toHaveAttribute('src', '/mascot.png')
    fireEvent.error(image)
    expect(launcher.querySelector('img')).toBeNull()
    expect(launcher.querySelector('svg')).toBeInTheDocument()
    await user.click(launcher)
    expect(screen.getByRole('dialog')).toHaveAttribute('dir', 'rtl')
    view.rerender(<FloatingChatbot launcher={<span>Custom animation</span>} />)
    expect(screen.getByText('Custom animation')).toBeInTheDocument()
  })

  it('uses a still image when paused or hidden and permits state animations while chat is open', async () => {
    const user = userEvent.setup(),
      hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
    try {
      const props = { launcher: <FloatingChatbotImage src="/robot.gif" staticSrc="/robot.png" /> }
      const view = render(<FloatingChatbot {...props} motion="full" />)
      const image = () =>
        view.container.querySelector('[data-slot="floating-chatbot-launcher"] img')
      expect(image()).toHaveAttribute('src', '/robot.gif')
      act(() => {
        hidden.mockReturnValue(true)
        fireEvent(document, new Event('visibilitychange'))
      })
      expect(image()).toHaveAttribute('src', '/robot.png')
      act(() => {
        hidden.mockReturnValue(false)
        fireEvent(document, new Event('visibilitychange'))
      })
      expect(image()).toHaveAttribute('src', '/robot.gif')
      await user.click(screen.getByRole('button', { name: 'Open AI chat' }))
      expect(image()).toHaveAttribute('src', '/robot.gif')
      await user.click(screen.getByRole('button', { name: 'Minimize chat' }))
      expect(image()).toHaveAttribute('src', '/robot.gif')
      view.rerender(<FloatingChatbot {...props} motion="none" />)
      expect(image()).toHaveAttribute('src', '/robot.png')
    } finally {
      hidden.mockRestore()
    }
  })

  it('supports named parts and a custom hook-driven action', async () => {
    const user = userEvent.setup()
    function CustomAction() {
      const c = useFloatingChatbot()
      return <button onClick={() => void c.send('Custom prompt')}>Custom send</button>
    }
    render(
      <FloatingChatbot onSendMessage={() => 'Custom reply'}>
        <FloatingChatbotLauncher>Ask us</FloatingChatbotLauncher>
        <FloatingChatbotPanel>
          <FloatingChatbotHeader />
          <FloatingChatbotMessages />
          <CustomAction />
          <FloatingChatbotComposer />
        </FloatingChatbotPanel>
      </FloatingChatbot>,
    )
    await user.click(screen.getByRole('button', { name: 'Open AI chat' }))
    await user.click(screen.getByRole('button', { name: 'Custom send' }))
    await screen.findByText('Custom reply')
  })

  it('keeps instance IDs independent and optionally dismisses on outside interaction', async () => {
    const user = userEvent.setup()
    render(
      <>
        <button>Page action</button>
        <FloatingChatbot title="First" />
        <FloatingChatbot title="Second" dismissOnOutsideClick />
      </>,
    )
    await user.click(screen.getAllByRole('button', { name: 'Open AI chat' })[1])
    expect(screen.getByRole('dialog', { name: 'Second' })).toBeInTheDocument()
    const ids = [...document.querySelectorAll('[id]')].map((node) => node.id)
    expect(new Set(ids).size).toBe(ids.length)
    await user.click(screen.getByRole('button', { name: 'Page action' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('rejects invalid stream chunks through the normal error and retry UI', async () => {
    const user = userEvent.setup()
    async function* stream() {
      yield 42 as unknown as string
    }
    render(<FloatingChatbot defaultOpen onSendMessage={() => stream()} />)
    await submit(user)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Chat streams must yield text chunks.',
    )
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
  })
})

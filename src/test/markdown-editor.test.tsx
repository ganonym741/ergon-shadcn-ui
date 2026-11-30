import * as React from 'react'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  MarkdownEditor,
  MarkdownEditorInput,
  MarkdownEditorToolbar,
  MarkdownEditorContent,
  MarkdownEditorPreview,
  type MarkdownImageUploader,
} from '@/components/ui/markdown-editor'
import { markdownCommand, mapMarkdownSelection } from '@/components/ui/markdown-editor-utils'
const source = () => screen.getByRole('textbox', { name: 'Markdown source' }) as HTMLTextAreaElement
const select = (from: number, to = from) => {
  const input = source()
  input.focus()
  input.setSelectionRange(from, to)
  fireEvent.select(input)
}
const deferred = <T,>() => {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

describe('Markdown Editor', () => {
  it('edits Markdown and renders the side-by-side preview', async () => {
    const user = userEvent.setup()
    render(<MarkdownEditor defaultValue="# Heading" previewDebounce={0} />)
    expect(await screen.findByRole('heading', { name: 'Heading', level: 1 })).toBeInTheDocument()
    await user.type(source(), '{End}{Enter}**A new thought**')
    expect(await screen.findByText('A new thought')).toBeInTheDocument()
  })
  it('formats only the selected text and restores the selection', async () => {
    const user = userEvent.setup()
    render(<MarkdownEditor defaultMode="edit" defaultValue="Hello world" />)
    select(6, 11)
    await user.click(screen.getByRole('button', { name: 'Bold (Ctrl/⌘+B)' }))
    expect(source()).toHaveValue('Hello **world**')
    expect(source()).toHaveFocus()
    expect(source().selectionStart).toBe(8)
    expect(source().selectionEnd).toBe(13)
    await user.click(screen.getByRole('button', { name: 'Bold (Ctrl/⌘+B)' }))
    expect(source()).toHaveValue('Hello world')
  })
  it('uses keyboard formatting and coalesces typed input for undo/redo', async () => {
    const user = userEvent.setup()
    render(<MarkdownEditor defaultMode="edit" />)
    await user.type(source(), 'hello')
    select(0, 5)
    await user.keyboard('{Control>}b{/Control}')
    expect(source()).toHaveValue('**hello**')
    await user.keyboard('{Control>}z{/Control}')
    expect(source()).toHaveValue('hello')
    await user.keyboard('{Control>}z{/Control}')
    expect(source()).toHaveValue('')
    await user.keyboard('{Control>}y{/Control}')
    expect(source()).toHaveValue('hello')
  })
  it('keeps value and view state controlled by the owner', async () => {
    const user = userEvent.setup(),
      change = vi.fn(),
      mode = vi.fn()
    const { rerender } = render(
      <MarkdownEditor value="Original" mode="edit" onValueChange={change} onModeChange={mode} />,
    )
    await user.type(source(), '!')
    expect(change).toHaveBeenCalled()
    expect(source()).toHaveValue('Original')
    await user.click(screen.getByRole('button', { name: 'Preview mode' }))
    expect(mode).toHaveBeenCalledWith('preview')
    expect(source()).toBeVisible()
    rerender(
      <MarkdownEditor
        value="# New document"
        mode="preview"
        onValueChange={change}
        onModeChange={mode}
      />,
    )
    expect(await screen.findByRole('heading', { name: 'New document', level: 1 })).toBeVisible()
    expect(screen.queryByRole('textbox', { name: 'Markdown source' })).not.toBeInTheDocument()
  })
  it('clears obsolete undo history after an external value replacement', async () => {
    const user = userEvent.setup()
    const { rerender } = render(<MarkdownEditor defaultMode="edit" defaultValue="Old" />)
    await user.type(source(), ' text')
    expect(screen.getByRole('button', { name: 'Undo' })).toBeEnabled()
    rerender(<MarkdownEditor defaultMode="edit" value="Replaced externally" />)
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled()
  })
  it('keeps the native field available for form submission and honors readonly/disabled', async () => {
    const user = userEvent.setup()
    const { rerender } = render(
      <form aria-label="Article">
        <MarkdownEditor name="body" defaultValue="Draft" readOnly />
      </form>,
    )
    expect(source()).toHaveAttribute('readonly')
    expect(new FormData(screen.getByRole('form') as HTMLFormElement).get('body')).toBe('Draft')
    expect(screen.getByRole('button', { name: 'Heading' })).toBeDisabled()
    rerender(<MarkdownEditor defaultValue="Draft" disabled />)
    expect(source()).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Heading' }))
    expect(source()).toHaveValue('Draft')
  })
  it('inserts validated links with a visible dialog error and returns focus to the editor', async () => {
    const user = userEvent.setup()
    render(<MarkdownEditor defaultMode="edit" defaultValue="Read this" />)
    select(0, 4)
    await user.click(screen.getByRole('button', { name: 'Insert link' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('URL'), 'javascript:alert(1)')
    await user.click(within(dialog).getByRole('button', { name: 'Insert' }))
    expect(within(dialog).getByRole('alert')).toHaveTextContent('supported URL')
    await user.clear(within(dialog).getByLabelText('URL'))
    await user.type(within(dialog).getByLabelText('URL'), 'https://example.com/a(b)')
    await user.click(within(dialog).getByRole('button', { name: 'Insert' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(source()).toHaveValue('[Read](<https://example.com/a(b)>) this')
    expect(source()).toHaveFocus()
  })
  it('maps asynchronous image insertion through edits made before the upload finishes', async () => {
    const pending = deferred<string>(),
      upload = vi.fn<MarkdownImageUploader>(() => pending.promise)
    render(<MarkdownEditor defaultMode="edit" defaultValue="Hello world" onImageUpload={upload} />)
    select(6)
    fireEvent.change(screen.getByLabelText('Choose image file'), {
      target: { files: [new File(['image'], 'test.png', { type: 'image/png' })] },
    })
    fireEvent.change(source(), {
      target: { value: 'Hey Hello world', selectionStart: 4, selectionEnd: 4 },
    })
    await act(async () => pending.resolve('https://example.com/image.png'))
    expect(source()).toHaveValue('Hey Hello ![test.png](<https://example.com/image.png>)world')
    expect(upload.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal)
  })
  it('cancels upload requests and ignores late results, including after unmount', async () => {
    const user = userEvent.setup(),
      pending = deferred<string>(),
      upload = vi.fn<MarkdownImageUploader>(() => pending.promise)
    const { unmount } = render(
      <MarkdownEditor defaultMode="edit" defaultValue="Draft" onImageUpload={upload} />,
    )
    select(5)
    fireEvent.change(screen.getByLabelText('Choose image file'), {
      target: { files: [new File(['image'], 'test.png', { type: 'image/png' })] },
    })
    await user.click(screen.getByRole('button', { name: 'Cancel image upload' }))
    expect(upload.mock.calls[0][1].signal.aborted).toBe(true)
    await act(async () => pending.resolve('https://example.com/late.png'))
    expect(source()).toHaveValue('Draft')
    unmount()
  })
  it('does not overwrite text that replaced the image insertion anchor', async () => {
    const pending = deferred<string>()
    render(
      <MarkdownEditor
        defaultMode="edit"
        defaultValue="Hello world"
        onImageUpload={() => pending.promise}
      />,
    )
    select(6, 11)
    fireEvent.change(screen.getByLabelText('Choose image file'), {
      target: { files: [new File(['image'], 'test.png', { type: 'image/png' })] },
    })
    fireEvent.change(source(), {
      target: { value: 'Hello everyone', selectionStart: 14, selectionEnd: 14 },
    })
    await act(async () => pending.resolve('https://example.com/image.png'))
    expect(source()).toHaveValue('Hello everyone')
    expect(screen.getByRole('alert')).toHaveTextContent('insertion position was replaced')
  })
  it('rejects unsupported files and invalid upload URLs without inserting broken Markdown', async () => {
    const upload = vi.fn().mockResolvedValue('javascript:alert(1)'),
      onError = vi.fn()
    render(
      <MarkdownEditor defaultMode="edit" onImageUpload={upload} onImageUploadError={onError} />,
    )
    fireEvent.change(screen.getByLabelText('Choose image file'), {
      target: { files: [new File(['text'], 'notes.txt', { type: 'text/plain' })] },
    })
    expect(await screen.findByRole('alert')).toHaveTextContent('supported image')
    expect(upload).not.toHaveBeenCalled()
    fireEvent.change(screen.getByLabelText('Choose image file'), {
      target: { files: [new File(['image'], 'test.png', { type: 'image/png' })] },
    })
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('supported image URL'))
    expect(source()).toHaveValue('')
    expect(onError).toHaveBeenCalledTimes(2)
  })
  it('allows reducing an oversized initial document without silently discarding its content', async () => {
    render(<MarkdownEditor defaultMode="edit" defaultValue={'a'.repeat(150)} maxLength={100} />)
    expect(source().value.length).toBe(150)
    fireEvent.change(source(), {
      target: { value: 'a'.repeat(149), selectionStart: 149, selectionEnd: 149 },
    })
    expect(source().value.length).toBe(149)
  })
  it('accepts an injected diagram renderer and composable source refs', async () => {
    const ref = React.createRef<HTMLTextAreaElement>()
    render(
      <MarkdownEditor
        defaultValue={'```mermaid\nflowchart LR\nA-->B\n```'}
        previewDebounce={0}
        renderDiagram={(source) => (
          <div role="img" aria-label="Application diagram">
            {source}
          </div>
        )}
      >
        <MarkdownEditorToolbar />
        <MarkdownEditorContent>
          <MarkdownEditorInput ref={ref} />
          <MarkdownEditorPreview />
        </MarkdownEditorContent>
      </MarkdownEditor>,
    )
    expect(await screen.findByRole('img', { name: 'Application diagram' })).toHaveTextContent(
      'A-->B',
    )
    expect(ref.current).toBe(source())
  })
})
describe('Markdown text operations', () => {
  it('formats complete selected lines including a blank first line', () => {
    expect(markdownCommand('\nHello', { start: 0, end: 0 }, 'heading').value).toBe('## \nHello')
    expect(markdownCommand('One\nTwo', { start: 0, end: 7 }, 'ordered').value).toBe(
      '1. One\n2. Two',
    )
    expect(markdownCommand('> One\n> Two', { start: 0, end: 11 }, 'quote').value).toBe('One\nTwo')
  })
  it('keeps code fences intact when the selected content already contains backticks', () => {
    expect(markdownCommand('```nested```', { start: 0, end: 12 }, 'fence').value).toContain(
      '````text\n```nested```\n````',
    )
  })
  it('moves pending insertion points through added/deleted text and invalidates replaced ranges', () => {
    expect(mapMarkdownSelection('One two', 'New One two', { start: 4, end: 4 })).toEqual({
      start: 8,
      end: 8,
    })
    expect(mapMarkdownSelection('One two', 'One new two', { start: 4, end: 4 })).toEqual({
      start: 8,
      end: 8,
    })
    expect(mapMarkdownSelection('One two', 'One new', { start: 4, end: 7 })).toBeNull()
  })
})

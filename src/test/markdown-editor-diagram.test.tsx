import * as React from 'react'
import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Diagram from '@/components/ui/markdown-editor-diagram'
const mocked = vi.hoisted(() => ({
  render: vi.fn(),
  palette: {
    background: '#fff',
    foreground: '#111',
    primary: '#c43',
    muted: '#eee',
    border: '#aaa',
    fontFamily: 'Arial',
    dark: false,
  },
}))
vi.mock('@/components/ui/markdown-editor-mermaid', () => ({
  readMarkdownDiagramPalette: () => mocked.palette,
  renderMarkdownDiagram: mocked.render,
}))
const create = vi.fn(() => `blob:diagram-${create.mock.calls.length}`),
  revoke = vi.fn()
beforeEach(() => {
  vi.useFakeTimers()
  mocked.render.mockReset()
  create.mockClear()
  revoke.mockClear()
  vi.stubGlobal(
    'URL',
    class extends URL {
      static createObjectURL = create
      static revokeObjectURL = revoke
    },
  )
  mocked.render.mockResolvedValue('<svg xmlns="http://www.w3.org/2000/svg"><text>A</text></svg>')
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
const advance = async () => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(240)
  })
}
describe('Markdown Mermaid preview', () => {
  it('renders an SVG as an image with accessible source details', async () => {
    render(<Diagram source={'flowchart LR\nA-->B'} />)
    await advance()
    expect(screen.getByRole('img', { name: 'Mermaid diagram' })).toHaveAttribute(
      'src',
      'blob:diagram-1',
    )
    expect(document.querySelector('svg')).toBeNull()
    expect(screen.getByText('Diagram source')).toBeInTheDocument()
    expect(screen.getByText('flowchart LR A-->B')).toBeInTheDocument()
  })
  it('ignores stale renders when source changes and aborts work on unmount', async () => {
    let resolve!: (value: string) => void
    mocked.render.mockImplementationOnce(
      () =>
        new Promise<string>((done) => {
          resolve = done
        }),
    )
    const { rerender, unmount } = render(<Diagram source={'flowchart LR\nA-->B'} />)
    await advance()
    const signal = mocked.render.mock.calls[0][2] as AbortSignal
    rerender(<Diagram source={'flowchart LR\nC-->D'} />)
    expect(signal.aborted).toBe(true)
    await advance()
    await act(async () => resolve('<svg>old</svg>'))
    expect(create).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('img')).toHaveAttribute('src', 'blob:diagram-1')
    unmount()
    expect(revoke).toHaveBeenCalledWith('blob:diagram-1')
  })
  it('shows syntax feedback without injecting error markup', async () => {
    mocked.render.mockRejectedValue(new Error('Unexpected token <script>'))
    render(<Diagram source={'bad syntax'} />)
    await advance()
    expect(screen.getByRole('alert')).toHaveTextContent('Unable to render')
    expect(screen.getByRole('alert')).toHaveTextContent('Unexpected token <script>')
    expect(document.querySelector('script')).toBeNull()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })
  it('revokes the previous SVG when a new source is rendered', async () => {
    const { rerender } = render(<Diagram source={'flowchart LR\nA-->B'} />)
    await advance()
    rerender(<Diagram source={'sequenceDiagram\nA->>B: Hello'} />)
    expect(revoke).toHaveBeenCalledWith('blob:diagram-1')
    await advance()
    expect(screen.getByRole('img')).toHaveAttribute('src', 'blob:diagram-2')
  })
})

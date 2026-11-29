import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  renderMarkdownDiagram,
  type MarkdownDiagramPalette,
} from '@/components/ui/markdown-editor-mermaid'
const engine = vi.hoisted(() => ({ initialize: vi.fn(), render: vi.fn() }))
vi.mock('mermaid', () => ({ default: engine }))
const palette: MarkdownDiagramPalette = {
  background: '#fff',
  foreground: '#111',
  primary: '#c43',
  muted: '#eee',
  border: '#aaa',
  fontFamily: 'Arial',
  dark: false,
}
beforeEach(() => {
  engine.initialize.mockReset()
  engine.render.mockReset()
  engine.render.mockResolvedValue({ svg: '<svg></svg>' })
})
describe('Mermaid engine adapter', () => {
  it('uses protected strict settings and cleans its temporary render container', async () => {
    await expect(
      renderMarkdownDiagram('flowchart LR\nA-->B', palette, new AbortController().signal),
    ).resolves.toBe('<svg></svg>')
    const config = engine.initialize.mock.calls[0][0]
    expect(config.securityLevel).toBe('strict')
    expect(config.htmlLabels).toBe(false)
    expect(config.layout).toBe('dagre')
    expect(config.secure).toEqual(
      expect.arrayContaining(['securityLevel', 'dompurifyConfig', 'htmlLabels', 'maxEdges']),
    )
    const container = engine.render.mock.calls[0][2] as HTMLElement
    expect(container.isConnected).toBe(false)
  })
  it('rejects oversized diagrams before starting engine work', async () => {
    await expect(
      renderMarkdownDiagram('A'.repeat(20001), palette, new AbortController().signal),
    ).rejects.toThrow('20,000')
    expect(engine.render).not.toHaveBeenCalled()
  })
  it('fits the entire drawing when Mermaid returns a responsive SVG for inline use', async () => {
    engine.render.mockResolvedValueOnce({
      svg: '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="auto" style="max-width: 168px; color: red" viewBox="-12 4 168 420"><text x="80" y="400">Last node</text></svg>',
    })

    const result = await renderMarkdownDiagram(
      'flowchart TD\nA-->B',
      palette,
      new AbortController().signal,
    )
    const image = new DOMParser().parseFromString(result, 'image/svg+xml').documentElement
    expect(image.getAttribute('viewBox')).toBe('-12 4 168 420')
    expect(image.getAttribute('width')).toBe('168')
    expect(image.getAttribute('height')).toBe('420')
    expect(image.getAttribute('preserveAspectRatio')).toBe('xMidYMid meet')
    expect(image.getAttribute('style')).not.toContain('max-width')
    expect(image.getAttribute('style')).toContain('color: red')
    expect(image.textContent).toBe('Last node')
  })
  it('serializes renders and skips a cancelled queued job', async () => {
    let release!: (value: { svg: string }) => void
    engine.render.mockImplementationOnce(
      () =>
        new Promise<{ svg: string }>((resolve) => {
          release = resolve
        }),
    )
    const first = renderMarkdownDiagram(
      'flowchart LR\nA-->B',
      palette,
      new AbortController().signal,
    )
    await vi.waitFor(() => expect(engine.render).toHaveBeenCalledOnce())
    const controller = new AbortController(),
      second = renderMarkdownDiagram('flowchart LR\nC-->D', palette, controller.signal),
      rejection = expect(second).rejects.toThrow()
    controller.abort()
    release({ svg: '<svg>first</svg>' })
    await first
    await rejection
    expect(engine.render).toHaveBeenCalledOnce()
  })
  it('cleans render failures and allows the following diagram to render', async () => {
    engine.render.mockRejectedValueOnce(new Error('Parse failed'))
    await expect(
      renderMarkdownDiagram('invalid', palette, new AbortController().signal),
    ).rejects.toThrow('Parse failed')
    expect((engine.render.mock.calls[0][2] as HTMLElement).isConnected).toBe(false)
    await expect(
      renderMarkdownDiagram('flowchart LR\nA-->B', palette, new AbortController().signal),
    ).resolves.toBe('<svg></svg>')
  })
})

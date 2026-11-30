import * as React from 'react'
import {
  renderMarkdownDiagram,
  readMarkdownDiagramPalette,
  type MarkdownDiagramPalette,
} from '@/components/ui/markdown-editor-mermaid'
export interface MarkdownEditorDiagramProps {
  source: string
  label?: string
}
/** Mermaid output is displayed as an SVG image, never inserted as executable document markup. */
export default function MarkdownEditorDiagram({
  source,
  label = 'Mermaid diagram',
}: MarkdownEditorDiagramProps) {
  const host = React.useRef<HTMLDivElement>(null),
    [visible, setVisible] = React.useState(false),
    [palette, setPalette] = React.useState<MarkdownDiagramPalette | null>(null)
  const [result, setResult] = React.useState<{
    source: string
    palette: MarkdownDiagramPalette
    url: string
    error: string
  } | null>(null)
  React.useEffect(() => {
    const element = host.current
    if (!element) return
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '160px' },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  React.useEffect(() => {
    const element = host.current
    if (!element || !visible) return
    const read = () => {
      const next = readMarkdownDiagramPalette(element)
      setPalette((previous) =>
        JSON.stringify(previous) === JSON.stringify(next) ? previous : next,
      )
    }
    read()
    const observer = new MutationObserver(read)
    for (let parent: HTMLElement | null = element; parent; parent = parent.parentElement)
      observer.observe(parent, {
        attributes: true,
        attributeFilter: ['class', 'style', 'data-theme'],
      })
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    media.addEventListener('change', read)
    return () => {
      observer.disconnect()
      media.removeEventListener('change', read)
    }
  }, [visible])
  React.useEffect(() => {
    if (!palette || !visible) return
    const controller = new AbortController()
    let objectURL = ''
    const timer = setTimeout(() => {
      renderMarkdownDiagram(source, palette, controller.signal).then(
        (svg) => {
          if (controller.signal.aborted) return
          objectURL = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
          setResult({ source, palette, url: objectURL, error: '' })
        },
        (failure) => {
          if (controller.signal.aborted) return
          const error =
            failure instanceof Error ? failure.message : 'This diagram could not be rendered.'
          setResult({ source, palette, url: '', error: error.slice(0, 600) })
        },
      )
    }, 200)
    return () => {
      clearTimeout(timer)
      controller.abort()
      if (objectURL) URL.revokeObjectURL(objectURL)
    }
  }, [source, palette, visible])
  const current = result?.source === source && result.palette === palette ? result : null,
    busy = visible && !current
  return (
    <div
      ref={host}
      data-slot="markdown-editor-diagram"
      aria-busy={busy}
      className="min-w-0 rounded-lg border bg-background"
    >
      <div className="flex items-center justify-between gap-2 border-b px-3 py-2 text-[11px] text-muted-foreground">
        <span>Mermaid</span>
        <span role="status">
          {!visible
            ? 'Scroll to render'
            : busy
              ? 'Rendering diagram…'
              : current?.error
                ? 'Check diagram syntax'
                : 'Diagram preview'}
        </span>
      </div>
      <div className="min-h-24 overflow-auto p-3">
        {current?.url ? (
          <img
            src={current.url}
            alt={label}
            className="mx-auto block h-auto max-h-64 w-auto max-w-full object-contain"
          />
        ) : current?.error ? (
          <div role="alert" className="space-y-2 text-xs">
            <p className="font-medium text-destructive">Unable to render this Mermaid diagram.</p>
            <pre className="whitespace-pre-wrap font-mono text-muted-foreground [overflow-wrap:anywhere]">
              {current.error}
            </pre>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            {visible ? 'Preparing your diagram…' : 'The diagram will render when it enters view.'}
          </p>
        )}
      </div>
      <details className="border-t px-3 py-2">
        <summary className="cursor-pointer rounded-sm text-xs text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
          Diagram source
        </summary>
        <pre className="mt-3 overflow-auto whitespace-pre-wrap font-mono text-xs leading-5 [overflow-wrap:anywhere]">
          {source}
        </pre>
      </details>
    </div>
  )
}

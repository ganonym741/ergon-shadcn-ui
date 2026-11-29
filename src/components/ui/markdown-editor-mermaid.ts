export interface MarkdownDiagramPalette {
  background: string
  foreground: string
  primary: string
  muted: string
  border: string
  fontFamily: string
  dark: boolean
}
let engine: Promise<typeof import('mermaid')> | undefined
let queue: Promise<unknown> = Promise.resolve()
let nextId = 0
/** Resolves CSS theme colors to the hex format expected by Mermaid's color operations. */
export function readMarkdownDiagramPalette(host: HTMLElement): MarkdownDiagramPalette {
  const span = document.createElement('span')
  span.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none'
  host.appendChild(span)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  const context = canvas.getContext('2d', { willReadFrequently: true })
  const color = (variable: string, fallback: string) => {
    span.style.color = `var(${variable}, ${fallback})`
    const css = getComputedStyle(span).color
    if (!context) return fallback
    context.clearRect(0, 0, 1, 1)
    context.fillStyle = css
    context.fillRect(0, 0, 1, 1)
    return (
      '#' +
      Array.from(context.getImageData(0, 0, 1, 1).data)
        .slice(0, 3)
        .map((value) => value.toString(16).padStart(2, '0'))
        .join('')
    )
  }
  try {
    const background = color('--background', '#ffffff'),
      foreground = color('--foreground', '#202020'),
      primary = color('--primary', '#b93e28'),
      muted = color('--muted', '#f4f4f4'),
      border = color('--border', '#d4d4d4')
    const rgb = background
      .slice(1)
      .match(/../g)!
      .map((part) => parseInt(part, 16))
    return {
      background,
      foreground,
      primary,
      muted,
      border,
      fontFamily: 'Arial, Helvetica, sans-serif',
      dark: rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722 < 128,
    }
  } finally {
    span.remove()
  }
}

/** Give the SVG intrinsic dimensions before using it as a standalone image. */
function sizeDiagramImage(svg: string): string {
  const root = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement
  if (!(root instanceof SVGSVGElement)) return svg

  const bounds = root
    .getAttribute('viewBox')
    ?.trim()
    .split(/[\s,]+/)
    .map(Number)
  if (bounds?.length !== 4 || !bounds.every(Number.isFinite)) return svg
  const [, , width, height] = bounds
  if (width <= 0 || height <= 0) return svg

  for (const property of ['width', 'height', 'max-width', 'max-height']) {
    root.style.removeProperty(property)
  }
  root.setAttribute('width', String(width))
  root.setAttribute('height', String(height))
  root.setAttribute('preserveAspectRatio', 'xMidYMid meet')
  return new XMLSerializer().serializeToString(root)
}

/** Serializes Mermaid's global configuration/render API and abandons stale queued work. */
export function renderMarkdownDiagram(
  source: string,
  palette: MarkdownDiagramPalette,
  signal: AbortSignal,
): Promise<string> {
  const job = queue.then(async () => {
    signal.throwIfAborted()
    if (source.length > 20000)
      throw new Error('Diagram exceeds 20,000 characters. Shorten it to preview.')
    const module = await (engine ??= import('mermaid').catch((error) => {
      engine = undefined
      throw error
    }))
    signal.throwIfAborted()
    await document.fonts?.ready
    signal.throwIfAborted()
    module.default.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      htmlLabels: false,
      suppressErrorRendering: true,
      maxTextSize: 20000,
      maxEdges: 200,
      layout: 'dagre',
      fontFamily: palette.fontFamily,
      theme: 'base',
      secure: [
        'secure',
        'securityLevel',
        'startOnLoad',
        'maxTextSize',
        'maxEdges',
        'suppressErrorRendering',
        'dompurifyConfig',
        'themeCSS',
        'htmlLabels',
        'flowchart',
        'layout',
      ],
      flowchart: { htmlLabels: false, useMaxWidth: true },
      themeVariables: {
        darkMode: palette.dark,
        background: palette.background,
        primaryColor: palette.muted,
        primaryTextColor: palette.foreground,
        primaryBorderColor: palette.primary,
        secondaryColor: palette.muted,
        tertiaryColor: palette.background,
        textColor: palette.foreground,
        lineColor: palette.foreground,
        mainBkg: palette.muted,
        nodeBorder: palette.primary,
        actorBkg: palette.muted,
        actorTextColor: palette.foreground,
        actorBorder: palette.primary,
        signalColor: palette.foreground,
        signalTextColor: palette.foreground,
        labelBoxBkgColor: palette.muted,
        labelTextColor: palette.foreground,
        edgeLabelBackground: palette.background,
        fontFamily: palette.fontFamily,
      },
    })
    const container = document.createElement('div')
    container.style.cssText =
      'position:fixed;left:-100000px;top:0;visibility:hidden;pointer-events:none'
    container.setAttribute('aria-hidden', 'true')
    document.body.appendChild(container)
    try {
      const result = await module.default.render(
        `ergon-mermaid-${Date.now()}-${++nextId}`,
        source,
        container,
      )
      signal.throwIfAborted()
      return sizeDiagramImage(result.svg)
    } finally {
      container.remove()
    }
  })
  queue = job.catch(() => {})
  return job
}

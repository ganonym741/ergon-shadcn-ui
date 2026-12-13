import * as React from 'react'
import {
  Circle,
  Download,
  ImagePlus,
  Loader2,
  RectangleHorizontal,
  RotateCcw,
  RotateCw,
  Upload,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useControllableState } from '@/components/ui/util'
import { cn } from '@/lib/utils'

export interface ImageCropArea {
  x: number
  y: number
  width: number
  height: number
}
export interface ImageCropPoint {
  x: number
  y: number
}
export interface ImageCropRect {
  x: number
  y: number
  width: number
  height: number
}
export interface ImageCropExport {
  area: ImageCropArea
  rotation: number
  type: 'image/png' | 'image/jpeg' | 'image/webp'
  signal: AbortSignal
}
export interface ImageCropperHandle {
  getBlob: () => Promise<Blob>
}
export interface ImageCropperAspectPreset {
  label: string
  value: number | 'free' | 'original'
}
export interface ImageCropperProps extends Omit<
  React.ComponentProps<'section'>,
  'onChange' | 'ref'
> {
  image?: string | Blob
  defaultImage?: string | Blob
  onImageChange?: (image: string | Blob) => void
  crop?: ImageCropPoint
  defaultCrop?: ImageCropPoint
  onCropChange?: (crop: ImageCropPoint) => void
  zoom?: number
  defaultZoom?: number
  onZoomChange?: (zoom: number) => void
  rotation?: number
  defaultRotation?: number
  onRotationChange?: (rotation: number) => void
  aspect?: number | 'free' | 'original'
  defaultAspect?: number | 'free' | 'original'
  onAspectChange?: (aspect: number | 'free' | 'original') => void
  aspectPresets?: ImageCropperAspectPreset[]
  shape?: 'rectangle' | 'circle'
  defaultShape?: 'rectangle' | 'circle'
  onShapeChange?: (shape: 'rectangle' | 'circle') => void
  showGrid?: boolean
  defaultShowGrid?: boolean
  onShowGridChange?: (show: boolean) => void
  showControls?: boolean
  disabled?: boolean
  label?: string
  maxZoom?: number
  maxFileSize?: number
  maxOutputSize?: number
  outputType?: ImageCropExport['type']
  quality?: number
  onAreaChange?: (area: ImageCropArea) => void
  onExport?: (image: Blob, details: ImageCropExport) => void | Promise<void>
  onImageUpload?: (image: Blob, details: ImageCropExport) => string | Promise<string>
  onUploaded?: (url: string) => void
  ref?: React.Ref<ImageCropperHandle>
}

const DEFAULT_ASPECT_PRESETS: ImageCropperAspectPreset[] = [
  { label: 'Free', value: 'free' },
  { label: '1:1', value: 1 },
  { label: '4:3', value: 4 / 3 },
  { label: '16:9', value: 16 / 9 },
]

const CHECKERBOARD_BG =
  'bg-[length:16px_16px] [background-image:linear-gradient(45deg,color-mix(in_oklab,var(--muted)_70%,transparent)_25%,transparent_25%),linear-gradient(-45deg,color-mix(in_oklab,var(--muted)_70%,transparent)_25%,transparent_25%),linear-gradient(45deg,transparent_75%,color-mix(in_oklab,var(--muted)_70%,transparent)_75%),linear-gradient(-45deg,transparent_75%,color-mix(in_oklab,var(--muted)_70%,transparent)_75%)] [background-position:0_0,0_8px,8px_-8px,-8px_0]'

type HandleId = 'move' | 'n' | 's' | 'e' | 'w' | 'nw' | 'ne' | 'sw' | 'se'

const RESIZE_HANDLES: { id: Exclude<HandleId, 'move'>; className: string; cursor: string }[] = [
  { id: 'nw', className: '-top-1.5 -left-1.5', cursor: 'nwse-resize' },
  { id: 'n', className: '-top-1.5 left-1/2 -translate-x-1/2', cursor: 'ns-resize' },
  { id: 'ne', className: '-top-1.5 -right-1.5', cursor: 'nesw-resize' },
  { id: 'e', className: 'top-1/2 -right-1.5 -translate-y-1/2', cursor: 'ew-resize' },
  { id: 'se', className: '-bottom-1.5 -right-1.5', cursor: 'nwse-resize' },
  { id: 's', className: '-bottom-1.5 left-1/2 -translate-x-1/2', cursor: 'ns-resize' },
  { id: 'sw', className: '-bottom-1.5 -left-1.5', cursor: 'nesw-resize' },
  { id: 'w', className: 'top-1/2 -left-1.5 -translate-y-1/2', cursor: 'ew-resize' },
]

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

function sameAspect(a: number | 'free' | 'original', b: number | 'free' | 'original') {
  if (typeof a !== 'number' || typeof b !== 'number') return a === b
  return Math.abs(a - b) < 0.001
}

function formatAspectLabel(aspect: number | 'free' | 'original') {
  if (aspect === 'free') return 'Free'
  if (aspect === 'original') return 'Original'
  if (Math.abs(aspect - 1) < 0.01) return '1:1'
  if (Math.abs(aspect - 4 / 3) < 0.01) return '4:3'
  if (Math.abs(aspect - 3 / 4) < 0.01) return '3:4'
  if (Math.abs(aspect - 4 / 5) < 0.01) return '4:5'
  if (Math.abs(aspect - 16 / 9) < 0.01) return '16:9'
  return `${aspect.toFixed(2)}:1`
}

function resolveLockedAspect(
  shape: 'rectangle' | 'circle',
  aspect: number | 'free' | 'original',
  naturalAspect: number,
) {
  if (shape === 'circle') return 1
  if (aspect === 'free') return undefined
  if (aspect === 'original') return naturalAspect > 0 ? naturalAspect : 1
  return Number.isFinite(aspect) && aspect > 0 ? aspect : undefined
}

function fitRectToAspect(
  rect: ImageCropRect,
  boundsW: number,
  boundsH: number,
  lockedAspect?: number,
): ImageCropRect {
  if (!lockedAspect || boundsW <= 0 || boundsH <= 0) return rect
  const cx = (rect.x + rect.width / 2) * boundsW
  const cy = (rect.y + rect.height / 2) * boundsH
  let pxW = rect.width * boundsW
  let pxH = pxW / lockedAspect
  if (pxH > boundsH * 0.9 || pxW > boundsW * 0.9) {
    const scale = Math.min((boundsW * 0.85) / pxW, (boundsH * 0.85) / pxH)
    pxW *= scale
    pxH *= scale
  }
  const minSide = Math.min(24, boundsW * 0.25, boundsH * 0.25)
  if (pxW < minSide) {
    pxW = minSide
    pxH = pxW / lockedAspect
  }
  if (pxH < minSide) {
    pxH = minSide
    pxW = pxH * lockedAspect
  }
  const x = clamp(cx - pxW / 2, 0, Math.max(0, boundsW - pxW)) / boundsW
  const y = clamp(cy - pxH / 2, 0, Math.max(0, boundsH - pxH)) / boundsH
  return {
    x,
    y,
    width: clamp(pxW / boundsW, 0.05, 1),
    height: clamp(pxH / boundsH, 0.05, 1),
  }
}

function defaultRectForBounds(
  boundsW: number,
  boundsH: number,
  lockedAspect?: number,
): ImageCropRect {
  const base: ImageCropRect = { x: 0.1, y: 0.1, width: 0.8, height: 0.8 }
  return fitRectToAspect(base, boundsW, boundsH, lockedAspect)
}

function applyDragToRect({
  start,
  handle,
  dxPx,
  dyPx,
  displayW,
  displayH,
  boundsW,
  boundsH,
  lockedAspect,
}: {
  start: ImageCropRect
  handle: HandleId
  dxPx: number
  dyPx: number
  displayW: number
  displayH: number
  boundsW: number
  boundsH: number
  lockedAspect?: number
}): ImageCropRect {
  if (displayW <= 0 || displayH <= 0 || boundsW <= 0 || boundsH <= 0) return start

  if (handle === 'move') {
    const dx = dxPx / displayW
    const dy = dyPx / displayH
    return {
      ...start,
      x: clamp(start.x + dx, 0, 1 - start.width),
      y: clamp(start.y + dy, 0, 1 - start.height),
    }
  }

  const dx = dxPx * (boundsW / displayW)
  const dy = dyPx * (boundsH / displayH)
  const minPx = Math.min(24, boundsW * 0.2, boundsH * 0.2)

  let left = start.x * boundsW
  let top = start.y * boundsH
  let right = (start.x + start.width) * boundsW
  let bottom = (start.y + start.height) * boundsH

  const hasW = handle.includes('w')
  const hasE = handle.includes('e')
  const hasN = handle.includes('n')
  const hasS = handle.includes('s')

  if (!lockedAspect) {
    if (hasW) left = clamp(left + dx, 0, right - minPx)
    if (hasE) right = clamp(right + dx, left + minPx, boundsW)
    if (hasN) top = clamp(top + dy, 0, bottom - minPx)
    if (hasS) bottom = clamp(bottom + dy, top + minPx, boundsH)
    return {
      x: left / boundsW,
      y: top / boundsH,
      width: (right - left) / boundsW,
      height: (bottom - top) / boundsH,
    }
  }

  if (!hasW && !hasE) {
    const cx = (left + right) / 2
    const anchorY = hasN ? bottom : top
    const maxHByY = hasN ? anchorY : boundsH - anchorY
    const maxHByX = (2 * Math.min(cx, boundsW - cx)) / lockedAspect
    const maxH = Math.max(minPx, Math.min(maxHByY, maxHByX))
    const rawH = hasN ? anchorY - (top + dy) : bottom + dy - anchorY
    const h = clamp(rawH, minPx, maxH)
    const w = h * lockedAspect
    return {
      x: clamp(cx - w / 2, 0, boundsW - w) / boundsW,
      y: (hasN ? anchorY - h : anchorY) / boundsH,
      width: w / boundsW,
      height: h / boundsH,
    }
  }

  if (!hasN && !hasS) {
    const cy = (top + bottom) / 2
    const anchorX = hasW ? right : left
    const maxWByX = hasW ? anchorX : boundsW - anchorX
    const maxWByY = 2 * Math.min(cy, boundsH - cy) * lockedAspect
    const maxW = Math.max(minPx, Math.min(maxWByX, maxWByY))
    const rawW = hasW ? anchorX - (left + dx) : right + dx - anchorX
    const w = clamp(rawW, minPx, maxW)
    const h = w / lockedAspect
    return {
      x: (hasW ? anchorX - w : anchorX) / boundsW,
      y: clamp(cy - h / 2, 0, boundsH - h) / boundsH,
      width: w / boundsW,
      height: h / boundsH,
    }
  }

  const anchorX = hasW ? right : left
  const anchorY = hasN ? bottom : top
  const maxWAllowed = hasW ? anchorX : boundsW - anchorX
  const maxHAllowed = hasN ? anchorY : boundsH - anchorY
  const maxW = Math.max(minPx, Math.min(maxWAllowed, maxHAllowed * lockedAspect))
  const minW = Math.min(maxW, Math.max(minPx, minPx * lockedAspect))

  const candW = hasW ? anchorX - (left + dx) : right + dx - anchorX
  const candH = hasN ? anchorY - (top + dy) : bottom + dy - anchorY
  const w = clamp(
    Math.abs(dx) >= Math.abs(dy * lockedAspect) ? candW : candH * lockedAspect,
    minW,
    maxW,
  )
  const h = w / lockedAspect
  return {
    x: (hasW ? anchorX - w : anchorX) / boundsW,
    y: (hasN ? anchorY - h : anchorY) / boundsH,
    width: w / boundsW,
    height: h / boundsH,
  }
}

function rectToArea(rect: ImageCropRect, boundsW: number, boundsH: number): ImageCropArea {
  const x = clamp(Math.round(rect.x * boundsW), 0, Math.max(0, boundsW - 1))
  const y = clamp(Math.round(rect.y * boundsH), 0, Math.max(0, boundsH - 1))
  const width = clamp(Math.round(rect.width * boundsW), 1, Math.max(1, boundsW - x))
  const height = clamp(Math.round(rect.height * boundsH), 1, Math.max(1, boundsH - y))
  return { x, y, width, height }
}

/** Exports rotated image coordinates directly into a bounded canvas, avoiding a full-size intermediate bitmap. */
export async function cropImage(
  source: string | Blob,
  area: ImageCropArea,
  {
    rotation = 0,
    type = 'image/png',
    quality = 0.92,
    maxSize = 4096,
    circle = false,
    signal,
  }: {
    rotation?: number
    type?: ImageCropExport['type']
    quality?: number
    maxSize?: number
    circle?: boolean
    signal?: AbortSignal
  } = {},
): Promise<Blob> {
  if (
    !Object.values(area).every(Number.isFinite) ||
    area.width <= 0 ||
    area.height <= 0 ||
    area.x < 0 ||
    area.y < 0 ||
    !Number.isFinite(rotation)
  )
    throw new Error('Choose a valid crop area.')
  signal?.throwIfAborted()
  const temporary = source instanceof Blob,
    src = temporary ? URL.createObjectURL(source) : source,
    image = new Image()
  image.crossOrigin = 'anonymous'
  try {
    await new Promise<void>((resolve, reject) => {
      const cleanup = () => {
          image.onload = null
          image.onerror = null
          signal?.removeEventListener('abort', abort)
        },
        abort = () => {
          cleanup()
          image.src = ''
          reject(new DOMException('Cancelled', 'AbortError'))
        }
      image.onload = () => {
        cleanup()
        resolve()
      }
      image.onerror = () => {
        cleanup()
        reject(new Error('Could not load the image. Remote images must allow cross-origin access.'))
      }
      signal?.addEventListener('abort', abort, { once: true })
      image.src = src
    })
    signal?.throwIfAborted()
    const radians = (rotation * Math.PI) / 180,
      bounds = {
        width:
          Math.abs(Math.cos(radians)) * image.naturalWidth +
          Math.abs(Math.sin(radians)) * image.naturalHeight,
        height:
          Math.abs(Math.sin(radians)) * image.naturalWidth +
          Math.abs(Math.cos(radians)) * image.naturalHeight,
      }
    if (area.x + area.width > bounds.width + 2 || area.y + area.height > bounds.height + 2)
      throw new Error('The crop area falls outside the image.')
    const limit = Number.isFinite(maxSize) ? Math.max(1, Math.min(8192, maxSize)) : 4096,
      scale = Math.min(
        1,
        limit / area.width,
        limit / area.height,
        Math.sqrt(16000000 / (area.width * area.height)),
      ),
      canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(area.width * scale))
    canvas.height = Math.max(1, Math.round(area.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas export is not available.')
    if (type === 'image/jpeg') {
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
    }
    if (circle) {
      context.beginPath()
      context.ellipse(
        canvas.width / 2,
        canvas.height / 2,
        canvas.width / 2,
        canvas.height / 2,
        0,
        0,
        Math.PI * 2,
      )
      context.clip()
    }
    context.scale(canvas.width / area.width, canvas.height / area.height)
    context.translate(-area.x, -area.y)
    context.translate(bounds.width / 2, bounds.height / 2)
    context.rotate(radians)
    context.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2)
    const blob = await new Promise<Blob>((resolve, reject) => {
      try {
        canvas.toBlob(
          (result) =>
            result ? resolve(result) : reject(new Error('Could not export this image.')),
          type,
          Number.isFinite(quality) ? Math.min(1, Math.max(0, quality)) : 0.92,
        )
      } catch {
        reject(new Error('Export blocked. Remote images must allow cross-origin canvas access.'))
      }
    })
    signal?.throwIfAborted()
    return blob
  } finally {
    if (temporary) URL.revokeObjectURL(src)
  }
}

interface CropContext {
  src: string
  rect: ImageCropRect
  setRect: (rect: ImageCropRect) => void
  rotation: number
  rotate90: () => void
  aspect: number | 'free' | 'original'
  setAspect: (aspect: number | 'free' | 'original') => void
  aspectPresets: ImageCropperAspectPreset[]
  naturalSize: { width: number; height: number } | null
  setNaturalSize: (size: { width: number; height: number } | null) => void
  boundsSize: { width: number; height: number }
  lockedAspect?: number
  shape: 'rectangle' | 'circle'
  setShape: (shape: 'rectangle' | 'circle') => void
  showGrid: boolean
  showControls: boolean
  disabled: boolean
  area: ImageCropArea | null
  exportedArea: ImageCropArea | null
  outputType: ImageCropExport['type']
  setError: (error: string) => void
  exportImage: () => void
  busy: boolean
  ready: boolean
  choose: (file: File) => void
  pickFile: () => void
  preview: string
  uploadUrl: string
  reset: () => void
  canUpload: boolean
}

const Context = React.createContext<CropContext | null>(null)
function useCrop() {
  const c = React.useContext(Context)
  if (!c) throw new Error('Image cropper parts need ImageCropper.')
  return c
}

/** Composes a direct-manipulation image cropper with movable/resizable crop box, shape and aspect toggles, 90° rotation, and Blob export. */
export function ImageCropper({
  image,
  defaultImage,
  onImageChange,
  crop: _crop,
  defaultCrop = { x: 0, y: 0 },
  onCropChange,
  zoom: _zoom,
  defaultZoom: _defaultZoom = 1,
  onZoomChange: _onZoomChange,
  rotation,
  defaultRotation = 0,
  onRotationChange,
  aspect,
  defaultAspect = 'free',
  onAspectChange,
  aspectPresets = DEFAULT_ASPECT_PRESETS,
  shape,
  defaultShape = 'rectangle',
  onShapeChange,
  showGrid,
  defaultShowGrid = true,
  onShowGridChange,
  showControls = true,
  disabled = false,
  label = 'Image cropper',
  maxZoom: _maxZoom = 5,
  maxFileSize = 20 * 1024 * 1024,
  maxOutputSize = 4096,
  outputType = 'image/png',
  quality = 0.92,
  onAreaChange,
  onExport,
  onImageUpload,
  onUploaded,
  ref,
  className,
  children,
  ...props
}: ImageCropperProps) {
  const [source, setSource] = useControllableState({
      value: image,
      defaultValue: defaultImage ?? '',
      onChange: onImageChange,
    }),
    [angle, setRotation] = useControllableState({
      value: rotation,
      defaultValue: defaultRotation,
      onChange: onRotationChange,
    }),
    [ratio, setAspectState] = useControllableState<number | 'free' | 'original'>({
      value: aspect,
      defaultValue: defaultAspect,
      onChange: onAspectChange,
    }),
    [cropShape, setCropShapeState] = useControllableState<'rectangle' | 'circle'>({
      value: shape,
      defaultValue: defaultShape,
      onChange: onShapeChange,
    }),
    [gridVisible] = useControllableState<boolean>({
      value: showGrid,
      defaultValue: defaultShowGrid,
      onChange: onShowGridChange,
    })

  const [src, setSrc] = React.useState(''),
    [naturalSize, setNaturalSize] = React.useState<{ width: number; height: number } | null>(null),
    [rect, setRectState] = React.useState<ImageCropRect>({
      x: 0.1,
      y: 0.1,
      width: 0.8,
      height: 0.8,
    }),
    [error, setError] = React.useState(''),
    [busy, setBusy] = React.useState(false),
    [exported, setExported] = React.useState<{ blob: Blob; area: ImageCropArea } | null>(null),
    [preview, setPreview] = React.useState(''),
    [uploadUrl, setUploadUrl] = React.useState(''),
    request = React.useRef<AbortController | null>(null),
    fileInputRef = React.useRef<HTMLInputElement | null>(null)

  const effectiveAngle = Number.isFinite(angle)
    ? (((Math.round(angle / 90) * 90) % 360) + 360) % 360
    : 0
  const boundsSize = React.useMemo(() => {
    if (!naturalSize) return { width: 0, height: 0 }
    return effectiveAngle % 180 === 90
      ? { width: naturalSize.height, height: naturalSize.width }
      : { width: naturalSize.width, height: naturalSize.height }
  }, [naturalSize, effectiveAngle])

  const naturalAspect = boundsSize.height > 0 ? boundsSize.width / boundsSize.height : 1
  const lockedAspect = resolveLockedAspect(cropShape, ratio, naturalAspect)

  const area = React.useMemo(
    () =>
      naturalSize && boundsSize.width > 0 && boundsSize.height > 0
        ? rectToArea(rect, boundsSize.width, boundsSize.height)
        : null,
    [naturalSize, boundsSize.width, boundsSize.height, rect],
  )

  React.useEffect(() => {
    if (area) onAreaChange?.(area)
  }, [area, onAreaChange])

  React.useEffect(() => {
    const url = source instanceof Blob ? URL.createObjectURL(source) : (source ?? '')
    setSrc(url)
    setNaturalSize(null)
    setError('')
    setExported(null)
    setUploadUrl('')
    setBusy(false)
    request.current?.abort()
    return () => {
      if (source instanceof Blob) URL.revokeObjectURL(url)
      request.current?.abort()
    }
  }, [source])

  React.useEffect(() => {
    if (!exported) {
      setPreview('')
      return
    }
    const url = URL.createObjectURL(exported.blob)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [exported])

  const updateRect = (next: ImageCropRect) => {
    setRectState(next)
    onCropChange?.({
      x: Math.round((next.x - defaultCrop.x) * 100),
      y: Math.round((next.y - defaultCrop.y) * 100),
    })
  }

  const handleNaturalLoaded = (size: { width: number; height: number }) => {
    setNaturalSize(size)
    const bw = effectiveAngle % 180 === 90 ? size.height : size.width
    const bh = effectiveAngle % 180 === 90 ? size.width : size.height
    const locked = resolveLockedAspect(cropShape, ratio, bh > 0 ? bw / bh : 1)
    setRectState(defaultRectForBounds(bw, bh, locked))
  }

  const handleSetAspect = (next: number | 'free' | 'original') => {
    setAspectState(next)
    if (boundsSize.width > 0 && boundsSize.height > 0) {
      const locked = resolveLockedAspect(cropShape, next, naturalAspect)
      setRectState((prev) => fitRectToAspect(prev, boundsSize.width, boundsSize.height, locked))
    }
  }

  const handleSetShape = (nextShape: 'rectangle' | 'circle') => {
    setCropShapeState(nextShape)
    if (boundsSize.width > 0 && boundsSize.height > 0) {
      const locked = resolveLockedAspect(nextShape, ratio, naturalAspect)
      setRectState((prev) => fitRectToAspect(prev, boundsSize.width, boundsSize.height, locked))
    }
  }

  const rotate90 = () => {
    if (disabled || busy || !src) return
    const nextAngle = (effectiveAngle + 90) % 360
    setRotation(nextAngle)
    if (naturalSize) {
      const nextBW = nextAngle % 180 === 90 ? naturalSize.height : naturalSize.width
      const nextBH = nextAngle % 180 === 90 ? naturalSize.width : naturalSize.height
      const rotatedRect: ImageCropRect = {
        x: clamp(1 - (rect.y + rect.height), 0, 1),
        y: clamp(rect.x, 0, 1),
        width: rect.height,
        height: rect.width,
      }
      const nextLocked = resolveLockedAspect(cropShape, ratio, nextBH > 0 ? nextBW / nextBH : 1)
      setRectState(fitRectToAspect(rotatedRect, nextBW, nextBH, nextLocked))
    }
  }

  const reset = () => {
    setRotation(0)
    if (naturalSize) {
      const locked = resolveLockedAspect(
        cropShape,
        ratio,
        naturalSize.height > 0 ? naturalSize.width / naturalSize.height : 1,
      )
      setRectState(defaultRectForBounds(naturalSize.width, naturalSize.height, locked))
    } else {
      setRectState({ x: 0.1, y: 0.1, width: 0.8, height: 0.8 })
    }
  }

  const resolvedPresets = React.useMemo(() => {
    const hasActive = aspectPresets.some((p) => sameAspect(p.value, ratio))
    if (hasActive) return aspectPresets
    return [...aspectPresets, { label: formatAspectLabel(ratio), value: ratio }]
  }, [aspectPresets, ratio])

  const getBlob = async (signal?: AbortSignal) => {
    if (!src || !area) throw new Error('Choose an image and crop area first.')
    return cropImage(src, area, {
      rotation: effectiveAngle,
      type: outputType,
      quality,
      maxSize: maxOutputSize,
      circle: cropShape === 'circle',
      signal,
    })
  }
  React.useImperativeHandle(ref, () => ({ getBlob: () => getBlob() }))

  const exportImage = async () => {
    if (disabled || busy || !area) return
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setBusy(true)
    setError('')
    try {
      const blob = await getBlob(controller.signal),
        details = { area, rotation: effectiveAngle, type: outputType, signal: controller.signal }
      await onExport?.(blob, details)
      if (controller.signal.aborted) return
      setExported({ blob, area })
      if (onImageUpload) {
        const url = await onImageUpload(blob, details)
        if (typeof url !== 'string' || !url.trim())
          throw new Error('The upload callback must return an image URL.')
        controller.signal.throwIfAborted()
        const parsed = new URL(url, window.location.href)
        if (!['http:', 'https:', 'blob:'].includes(parsed.protocol))
          throw new Error('The upload callback must return a browser-displayable image URL.')
        setUploadUrl(url)
        onUploaded?.(url)
      }
    } catch (reason) {
      if (!controller.signal.aborted)
        setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  const choose = (file: File) => {
    if (disabled || busy) return
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file.')
      return
    }
    if (file.size > (Number.isFinite(maxFileSize) ? Math.max(1, maxFileSize) : 20 * 1024 * 1024)) {
      setError('This image exceeds the configured file-size limit.')
      return
    }
    setRotation(0)
    setSource(file)
  }

  return (
    <Context.Provider
      value={{
        src,
        rect,
        setRect: updateRect,
        rotation: effectiveAngle,
        rotate90,
        aspect: ratio,
        setAspect: handleSetAspect,
        aspectPresets: resolvedPresets,
        naturalSize,
        setNaturalSize: (size) => {
          if (size) handleNaturalLoaded(size)
          else setNaturalSize(null)
        },
        boundsSize,
        lockedAspect,
        shape: cropShape,
        setShape: handleSetShape,
        showGrid: gridVisible,
        showControls,
        disabled: disabled || busy,
        area,
        exportedArea: exported?.area ?? null,
        outputType,
        setError,
        exportImage: () => void exportImage(),
        busy,
        ready: !!area,
        choose,
        pickFile: () => {
          if (!disabled && !busy) fileInputRef.current?.click()
        },
        preview,
        uploadUrl,
        reset,
        canUpload: !!onImageUpload,
      }}
    >
      <section
        {...props}
        aria-label={label}
        data-slot="image-cropper"
        aria-busy={busy}
        className={cn('w-full min-w-0 space-y-3', className)}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label="Choose image file"
          disabled={disabled || busy}
          onChange={(event) => {
            const chosen = event.target.files?.[0]
            if (chosen) choose(chosen)
            event.target.value = ''
          }}
        />
        {children ?? (
          <div className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs">
            {showControls && <ImageCropperToolbar />}
            <ImageCropperViewport className="rounded-none border-x-0 border-t-0" />
            <ImageCropperControls />
            <ImageCropperPreview />
          </div>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </section>
    </Context.Provider>
  )
}

/** Minimal header configuration bar for shape (rectangle/circle), aspect ratio (free/fixed), and 90° rotation. */
export function ImageCropperToolbar({ className, ...props }: React.ComponentProps<'div'>) {
  const c = useCrop()
  const activeValue = c.shape === 'circle' ? 1 : c.aspect

  return (
    <div
      {...props}
      data-slot="image-cropper-toolbar"
      className={cn(
        'flex flex-wrap items-center justify-between gap-2 border-b bg-muted/25 px-3 py-2',
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <div
          role="radiogroup"
          aria-label="Crop shape"
          className="inline-flex items-center gap-0.5 rounded-lg border border-border/60 bg-muted/70 p-0.5"
        >
          {(
            [
              { value: 'rectangle', label: 'Rectangle', Icon: RectangleHorizontal },
              { value: 'circle', label: 'Circle', Icon: Circle },
            ] as const
          ).map(({ value, label, Icon }) => {
            const active = c.shape === value
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-label={label}
                aria-checked={active}
                disabled={c.disabled}
                onClick={() => c.setShape(value)}
                className={cn(
                  'inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-all disabled:pointer-events-none disabled:opacity-45',
                  active
                    ? 'bg-background text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <Icon className="size-3.5" />
                <span>{label}</span>
              </button>
            )
          })}
        </div>

        <div
          role="radiogroup"
          aria-label="Crop aspect ratio"
          className="inline-flex flex-wrap items-center gap-0.5 rounded-lg border border-border/60 bg-muted/70 p-0.5"
        >
          {c.aspectPresets.map((preset) => {
            const active = sameAspect(activeValue, preset.value)
            const itemDisabled =
              c.disabled || (c.shape === 'circle' && !sameAspect(preset.value, 1))
            return (
              <button
                key={preset.label}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={itemDisabled}
                onClick={() => c.setAspect(preset.value)}
                className={cn(
                  'rounded-md px-2 py-1 text-xs font-medium transition-all disabled:pointer-events-none disabled:opacity-45',
                  active
                    ? 'bg-background text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {preset.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="flex items-center gap-1">
        <Button
          type="button"
          size="xs"
          variant="ghost"
          aria-label="Rotate 90 degrees"
          disabled={c.disabled || !c.src}
          onClick={c.rotate90}
        >
          <RotateCw className="size-3.5" />
          90°
        </Button>
        <Button
          type="button"
          size="icon-xs"
          variant="ghost"
          aria-label="Reset crop"
          title="Reset crop"
          disabled={c.disabled || !c.src}
          onClick={c.reset}
        >
          <RotateCcw className="size-3.5" />
        </Button>
      </div>
    </div>
  )
}

/** Interactive viewport displaying the full image with a directly movable and edge/corner-resizable crop grid. */
export function ImageCropperViewport({ className, ...props }: React.ComponentProps<'div'>) {
  const c = useCrop()
  const containerRef = React.useRef<HTMLDivElement | null>(null)
  const [viewportSize, setViewportSize] = React.useState({ width: 560, height: 300 })
  const [draggingFile, setDraggingFile] = React.useState(false)
  const dragSession = React.useRef<{
    handle: HandleId
    startX: number
    startY: number
    startRect: ImageCropRect
    displayW: number
    displayH: number
  } | null>(null)

  React.useEffect(() => {
    const node = containerRef.current
    if (!node) return
    const measure = () => {
      const rect = node.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        setViewportSize({ width: rect.width, height: rect.height })
      }
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const { boundsSize, naturalSize, rotation } = c
  const bw = boundsSize.width || 1000
  const bh = boundsSize.height || 600
  const availW = Math.max(120, viewportSize.width - 24)
  const availH = Math.max(120, viewportSize.height - 24)
  const fitScale = Math.min(availW / bw, availH / bh)
  const displayW = Math.max(80, Math.round(bw * fitScale))
  const displayH = Math.max(60, Math.round(bh * fitScale))

  const startDrag = (handle: HandleId) => (event: React.PointerEvent<HTMLElement>) => {
    if (c.disabled || !naturalSize) return
    event.preventDefault()
    event.stopPropagation()
    dragSession.current = {
      handle,
      startX: event.clientX,
      startY: event.clientY,
      startRect: c.rect,
      displayW,
      displayH,
    }
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // Synthetic events in tests may not provide an active pointerId.
    }
  }

  const moveDrag = (event: React.PointerEvent<HTMLElement>) => {
    const session = dragSession.current
    if (!session) return
    const next = applyDragToRect({
      start: session.startRect,
      handle: session.handle,
      dxPx: event.clientX - session.startX,
      dyPx: event.clientY - session.startY,
      displayW: session.displayW,
      displayH: session.displayH,
      boundsW: bw,
      boundsH: bh,
      lockedAspect: c.lockedAspect,
    })
    c.setRect(next)
  }

  const endDrag = (event: React.PointerEvent<HTMLElement>) => {
    if (!dragSession.current) return
    dragSession.current = null
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
    } catch {
      // Ignore synthetic pointer release errors.
    }
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (c.disabled || !naturalSize) return
    const step = event.shiftKey ? 0.05 : 0.01
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      c.setRect({ ...c.rect, x: clamp(c.rect.x - step, 0, 1 - c.rect.width) })
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      c.setRect({ ...c.rect, x: clamp(c.rect.x + step, 0, 1 - c.rect.width) })
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      c.setRect({ ...c.rect, y: clamp(c.rect.y - step, 0, 1 - c.rect.height) })
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      c.setRect({ ...c.rect, y: clamp(c.rect.y + step, 0, 1 - c.rect.height) })
    }
  }

  return (
    <div
      {...props}
      ref={containerRef}
      aria-label="Crop image; drag or use arrow keys to move, drag handles to resize"
      role="group"
      inert={c.disabled || undefined}
      onDragOver={(event) => {
        if (c.disabled) return
        event.preventDefault()
        setDraggingFile(true)
      }}
      onDragLeave={() => setDraggingFile(false)}
      onDrop={(event) => {
        event.preventDefault()
        setDraggingFile(false)
        if (c.disabled) return
        const file = event.dataTransfer.files?.[0]
        if (file) c.choose(file)
      }}
      className={cn(
        'relative flex h-80 items-center justify-center overflow-hidden rounded-xl border p-3 select-none transition-colors',
        CHECKERBOARD_BG,
        draggingFile && 'ring-2 ring-primary/50',
        c.disabled && 'pointer-events-none opacity-60',
        className,
      )}
    >
      {c.src ? (
        <>
          <div
            data-slot="image-cropper-stage"
            className="relative overflow-hidden shadow-sm"
            style={{ width: displayW, height: displayH }}
          >
            <img
              key={c.src}
              src={c.src}
              alt="Crop source"
              draggable={false}
              onLoad={(event) => {
                const img = event.currentTarget
                if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                  c.setNaturalSize({ width: img.naturalWidth, height: img.naturalHeight })
                }
              }}
              onError={() =>
                c.setError('Could not load the image. Check its URL and cross-origin permissions.')
              }
              className="pointer-events-none max-w-none select-none"
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                width: naturalSize ? naturalSize.width * fitScale : displayW,
                height: naturalSize ? naturalSize.height * fitScale : displayH,
                transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
              }}
            />

            {naturalSize && (
              <div
                role="slider"
                tabIndex={c.disabled ? -1 : 0}
                aria-label="Reposition or resize crop selection"
                aria-valuetext={
                  c.area ? `${c.area.width} by ${c.area.height} pixels` : 'Crop selection'
                }
                data-slot="image-cropper-selection"
                onKeyDown={handleKeyDown}
                onPointerDown={startDrag('move')}
                onPointerMove={moveDrag}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                className={cn(
                  'absolute touch-none cursor-move border-[1.5px] border-dashed border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.52)] outline-none focus-visible:ring-2 focus-visible:ring-primary',
                  c.shape === 'circle' ? 'rounded-full' : 'rounded-[1px]',
                )}
                style={{
                  left: `${c.rect.x * 100}%`,
                  top: `${c.rect.y * 100}%`,
                  width: `${c.rect.width * 100}%`,
                  height: `${c.rect.height * 100}%`,
                }}
              >
                {c.showGrid && (
                  <div
                    aria-hidden="true"
                    className={cn(
                      'pointer-events-none absolute inset-0 overflow-hidden',
                      c.shape === 'circle' && 'rounded-full',
                    )}
                  >
                    <div className="absolute inset-y-0 left-1/3 w-px bg-white/35" />
                    <div className="absolute inset-y-0 left-2/3 w-px bg-white/35" />
                    <div className="absolute inset-x-0 top-1/3 h-px bg-white/35" />
                    <div className="absolute inset-x-0 top-2/3 h-px bg-white/35" />
                  </div>
                )}

                {RESIZE_HANDLES.map((h) => (
                  <span
                    key={h.id}
                    role="presentation"
                    data-handle={h.id}
                    onPointerDown={startDrag(h.id)}
                    onPointerMove={moveDrag}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    style={{ cursor: h.cursor }}
                    className={cn(
                      'absolute size-3 touch-none rounded-[2px] border border-primary bg-white shadow-xs transition-transform hover:scale-125',
                      h.className,
                    )}
                  />
                ))}
              </div>
            )}
          </div>

          {c.area && (
            <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 flex items-center justify-between gap-2">
              <span className="rounded-md border bg-background/85 px-2 py-0.5 text-[11px] font-medium text-foreground shadow-xs backdrop-blur-xs">
                {c.shape === 'circle' ? 'Circle · 1:1' : formatAspectLabel(c.aspect)}
              </span>
              <span
                dir="ltr"
                className="rounded-md border bg-background/85 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-foreground shadow-xs backdrop-blur-xs"
              >
                {c.area.width} × {c.area.height} px
              </span>
            </div>
          )}
        </>
      ) : (
        <button
          type="button"
          disabled={c.disabled}
          onClick={c.pickFile}
          className="flex size-full flex-col items-center justify-center gap-2.5 rounded-lg p-6 text-center text-muted-foreground transition-colors hover:bg-muted/25 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex size-11 items-center justify-center rounded-full border bg-background shadow-xs">
            <ImagePlus className="size-5" />
          </span>
          <span className="text-sm font-medium text-foreground">Choose or drop an image</span>
          <span className="text-xs text-muted-foreground">PNG, JPEG, or WebP up to 20 MB</span>
        </button>
      )}
    </div>
  )
}

/** Provides file chooser, reset, and apply/upload actions cleanly in one bar. */
export function ImageCropperControls({ className, ...props }: React.ComponentProps<'div'>) {
  const c = useCrop()

  return (
    <div
      {...props}
      data-slot="image-cropper-controls"
      className={cn(
        'flex flex-wrap items-center justify-between gap-2 border-t bg-card px-3 py-2.5',
        className,
      )}
    >
      <Button type="button" size="sm" variant="outline" disabled={c.disabled} onClick={c.pickFile}>
        <ImagePlus className="size-4" />
        {c.src ? 'Replace image' : 'Choose image'}
      </Button>

      <div className="flex items-center gap-1.5">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={c.disabled || !c.src}
          onClick={c.reset}
        >
          Reset
        </Button>
        <Button type="button" size="sm" disabled={c.disabled || !c.ready} onClick={c.exportImage}>
          {c.busy ? (
            <Loader2 className="size-4 animate-spin" />
          ) : c.canUpload ? (
            <Upload className="size-4" />
          ) : (
            <Download className="size-4" />
          )}
          {c.busy ? 'Processing…' : c.canUpload ? 'Crop and upload' : 'Apply crop'}
        </Button>
      </div>
    </div>
  )
}

/** Shows the cropped preview thumbnail with dimensions, download link, and upload URL. */
export function ImageCropperPreview() {
  const c = useCrop()
  if (!c.preview) return null

  const formatExt = c.outputType.split('/')[1]?.toUpperCase() ?? 'PNG'

  return (
    <div
      data-slot="image-cropper-preview"
      className="flex flex-wrap items-center justify-between gap-3 border-t bg-muted/20 px-3 py-2.5"
    >
      <div className="flex min-w-0 items-center gap-3">
        <div
          className={cn(
            'size-14 shrink-0 overflow-hidden border shadow-xs',
            CHECKERBOARD_BG,
            c.shape === 'circle' ? 'rounded-full' : 'rounded-lg',
          )}
        >
          <img src={c.preview} alt="Cropped preview" className="size-full object-cover" />
        </div>
        <div className="min-w-0 space-y-0.5 text-xs">
          <p className="font-medium text-foreground">Cropped preview</p>
          {c.exportedArea && (
            <p dir="ltr" className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {c.exportedArea.width} × {c.exportedArea.height} px · {formatExt}
            </p>
          )}
          {c.uploadUrl && (
            <p role="status" className="break-all text-muted-foreground">
              Uploaded: {c.uploadUrl}
            </p>
          )}
        </div>
      </div>

      <Button asChild size="sm" variant="outline">
        <a href={c.preview} download={`cropped-image.${formatExt.toLowerCase()}`}>
          <Download className="size-3.5" />
          Download
        </a>
      </Button>
    </div>
  )
}

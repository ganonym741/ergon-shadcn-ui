import * as React from 'react'
import {
  Battery,
  ChevronLeft,
  ChevronRight,
  Globe,
  Loader2,
  Lock,
  Monitor,
  RotateCw,
  Smartphone,
  Tablet,
  Wifi,
} from 'lucide-react'
import { cn } from '@/lib/utils'

export type DeviceType = 'phone' | 'tablet' | 'desktop'
export type DeviceOrientation = 'portrait' | 'landscape'
export type DeviceFinish = 'black' | 'titanium' | 'silver'
export type DeviceCutout = 'island' | 'notch' | 'punch-hole' | 'none'
export type DeviceChrome = 'browser' | 'minimal' | 'none'
export type DeviceSrcMode = 'auto' | 'iframe' | 'image'

export interface DeviceProps extends React.ComponentProps<'div'> {
  /** Hardware form factor to frame the preview. */
  device?: DeviceType
  /** Frame orientation. Defaults to landscape for desktop and portrait for phone and tablet. */
  orientation?: DeviceOrientation
  /** Hardware bezel finish. */
  finish?: DeviceFinish
  /** Camera cutout style for phone frames. */
  cutout?: DeviceCutout
  /** Top browser or window bar inside the screen. Defaults to browser for desktop. */
  chrome?: DeviceChrome
  /** Display URL shown in the browser bar when chrome is enabled. */
  url?: string
  /** Optional image or webpage URL to load inside the device screen when children are omitted. */
  src?: string
  /** Optional inline HTML document to render in an iframe when children are omitted. */
  srcDoc?: string
  /** Controls whether src is rendered as an image or an iframe. */
  srcMode?: DeviceSrcMode
  /** Accessible alt text when src renders an image. */
  alt?: string
  /** Accessible title for the device frame and iframe preview. */
  title?: string
  /** Show the status bar on phone and tablet frames. */
  showStatusBar?: boolean
  /** Time text rendered in the phone and tablet status bar. */
  statusBarTime?: string
  /** Allow vertical scrolling inside the screen for overflowing children. */
  scrollable?: boolean
  /** Custom screen width in CSS pixels. Omit or pass 0 for responsive sizing. */
  width?: number
  /** Custom screen height in CSS pixels. Omit or pass 0 to derive from device orientation. */
  height?: number
  /** Scale the frame down when custom pixel dimensions exceed the container width. */
  fit?: boolean
  /** Show the monitor stand beneath desktop frames. Defaults to true for desktop. */
  stand?: boolean
  /** Optional sandbox attribute applied when rendering an iframe preview. */
  iframeSandbox?: string
  /** Called when an image or iframe preview finishes loading. */
  onLoad?: () => void
  /** Called when the browser chrome reload control is triggered. */
  onReload?: () => void
}

const IMAGE_URL_PATTERN = /^(?:data:image\/|.*\.(?:png|jpe?g|gif|webp|avif|svg)(?:[?#].*)?$)/i

function resolveSafeUrl(raw?: string): { valid: boolean; value?: string } {
  if (!raw) return { valid: true, value: undefined }
  const trimmed = raw.trim()
  if (!trimmed) return { valid: true, value: undefined }
  if (/^(?:\/(?!\/)|\.\/|\.\.\/|#)/.test(trimmed)) return { valid: true, value: trimmed }
  if (/^data:image\/(?:png|jpeg|jpg|gif|webp|avif|svg\+xml);/i.test(trimmed)) {
    return { valid: true, value: trimmed }
  }
  try {
    const parsed = new URL(trimmed)
    if (
      parsed.protocol === 'http:' ||
      parsed.protocol === 'https:' ||
      parsed.protocol === 'blob:'
    ) {
      return { valid: true, value: trimmed }
    }
  } catch {
    return { valid: false }
  }
  return { valid: false }
}

function formatAddressLabel(rawUrl?: string, fallbackTitle?: string): string {
  const source = rawUrl?.trim()
  if (!source) return fallbackTitle?.trim() || 'ergonui.app/preview'
  if (source.startsWith('data:')) return 'inline-preview'
  try {
    const parsed = new URL(source)
    return `${parsed.host}${parsed.pathname === '/' ? '' : parsed.pathname}${parsed.search}`
  } catch {
    return source
  }
}

const finishStyles: Record<
  DeviceFinish,
  { shell: string; gasket: string; button: string; accent: string }
> = {
  black: {
    shell:
      'bg-zinc-950 border-zinc-800 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.12)]',
    gasket: 'ring-1 ring-white/10',
    button: 'bg-zinc-800 border-zinc-700',
    accent: 'text-zinc-400',
  },
  titanium: {
    shell:
      'bg-gradient-to-b from-stone-400 via-stone-500 to-stone-600 border-stone-400/80 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.45)]',
    gasket: 'ring-[3px] ring-zinc-950',
    button: 'bg-stone-500 border-stone-400',
    accent: 'text-stone-300',
  },
  silver: {
    shell:
      'bg-gradient-to-b from-zinc-100 via-zinc-200 to-zinc-300 border-zinc-300 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.8)]',
    gasket: 'ring-[3px] ring-zinc-950',
    button: 'bg-zinc-300 border-zinc-400/70',
    accent: 'text-zinc-500',
  },
}

const frameChromeSizing: Record<DeviceType, Record<DeviceOrientation, string>> = {
  phone: {
    portrait: 'rounded-[2.75rem] p-[11px]',
    landscape: 'rounded-[2.5rem] p-[11px]',
  },
  tablet: {
    portrait: 'rounded-[1.85rem] p-[14px]',
    landscape: 'rounded-[1.85rem] p-[14px]',
  },
  desktop: {
    portrait: 'rounded-[1.35rem] p-[10px]',
    landscape: 'rounded-[1.35rem] p-[10px]',
  },
}

const frameResponsiveWidth: Record<DeviceType, Record<DeviceOrientation, string>> = {
  phone: {
    portrait: 'w-full max-w-[340px]',
    landscape: 'w-full max-w-[660px]',
  },
  tablet: {
    portrait: 'w-full max-w-[480px]',
    landscape: 'w-full max-w-[700px]',
  },
  desktop: {
    portrait: 'w-full max-w-[460px]',
    landscape: 'w-full max-w-[860px]',
  },
}

const screenRadiusSizing: Record<DeviceType, Record<DeviceOrientation, string>> = {
  phone: {
    portrait: 'rounded-[2.0625rem]',
    landscape: 'rounded-[1.8125rem]',
  },
  tablet: {
    portrait: 'rounded-[0.975rem]',
    landscape: 'rounded-[0.975rem]',
  },
  desktop: {
    portrait: 'rounded-[0.725rem]',
    landscape: 'rounded-[0.725rem]',
  },
}

const screenAspectClasses: Record<DeviceType, Record<DeviceOrientation, string>> = {
  phone: {
    portrait: 'aspect-[9/19.5]',
    landscape: 'aspect-[19.5/9]',
  },
  tablet: {
    portrait: 'aspect-[3/4]',
    landscape: 'aspect-[4/3]',
  },
  desktop: {
    portrait: 'aspect-[10/16]',
    landscape: 'aspect-[16/10]',
  },
}

const defaultAspectRatios: Record<DeviceType, Record<DeviceOrientation, number>> = {
  phone: {
    portrait: 9 / 19.5,
    landscape: 19.5 / 9,
  },
  tablet: {
    portrait: 3 / 4,
    landscape: 4 / 3,
  },
  desktop: {
    portrait: 10 / 16,
    landscape: 16 / 10,
  },
}

function clampPixelSize(value?: number): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return undefined
  return Math.round(Math.min(3840, Math.max(160, value)))
}

/** Frames live UI, images, or webpage previews inside phone, tablet, or desktop hardware. */
export function Device({
  device = 'phone',
  orientation: orientationProp,
  finish = 'black',
  cutout = 'island',
  chrome: chromeProp,
  url,
  src,
  srcDoc,
  srcMode = 'auto',
  alt = 'Device preview',
  title = 'Device preview',
  showStatusBar = true,
  statusBarTime = '9:41',
  scrollable = true,
  width,
  height,
  fit = true,
  stand,
  iframeSandbox,
  onLoad,
  onReload,
  children,
  className,
  ...props
}: DeviceProps) {
  const resolvedOrientation: DeviceOrientation =
    orientationProp ?? (device === 'desktop' ? 'landscape' : 'portrait')
  const resolvedChrome: DeviceChrome = chromeProp ?? (device === 'desktop' ? 'browser' : 'none')
  const hasChildren =
    children !== undefined && children !== null && children !== false && children !== ''

  const safeUrl = React.useMemo(() => resolveSafeUrl(src), [src])
  const isImagePreview =
    !hasChildren &&
    Boolean(safeUrl.value) &&
    (srcMode === 'image' || (srcMode === 'auto' && IMAGE_URL_PATTERN.test(safeUrl.value!)))
  const isIframePreview =
    !hasChildren && !isImagePreview && (Boolean(safeUrl.value) || Boolean(srcDoc))

  const [reloadNonce, setReloadNonce] = React.useState(0)
  const [iframeLoading, setIframeLoading] = React.useState(isIframePreview)
  const [imageFailed, setImageFailed] = React.useState(false)
  const hostRef = React.useRef<HTMLDivElement>(null)
  const stageRef = React.useRef<HTMLDivElement>(null)
  const [fitLayout, setFitLayout] = React.useState<{ scale: number; height?: number }>({
    scale: 1,
  })

  const customWidth = clampPixelSize(width)
  const customHeight = clampPixelSize(height)
  const hasCustomSize = customWidth !== undefined || customHeight !== undefined
  const aspectRatio = defaultAspectRatios[device][resolvedOrientation]
  const resolvedScreenWidth =
    customWidth ?? (customHeight !== undefined ? Math.round(customHeight * aspectRatio) : undefined)
  const resolvedScreenHeight =
    customHeight ?? (customWidth !== undefined ? Math.round(customWidth / aspectRatio) : undefined)

  React.useEffect(() => {
    setIframeLoading(isIframePreview)
  }, [isIframePreview, safeUrl.value, srcDoc, reloadNonce])

  React.useEffect(() => {
    setImageFailed(false)
  }, [safeUrl.value, isImagePreview])

  React.useEffect(() => {
    if (!hasCustomSize || !fit) {
      setFitLayout({ scale: 1 })
      return
    }
    const host = hostRef.current
    const stage = stageRef.current
    if (!host || !stage) return

    const updateScale = () => {
      const availableWidth = host.clientWidth
      const naturalWidth = stage.offsetWidth
      const naturalHeight = stage.offsetHeight
      if (availableWidth <= 0 || naturalWidth <= 0 || naturalWidth <= availableWidth) {
        setFitLayout((prev) =>
          prev.scale === 1 && prev.height === undefined ? prev : { scale: 1 },
        )
        return
      }
      const nextScale = availableWidth / naturalWidth
      const nextHeight = naturalHeight > 0 ? Math.ceil(naturalHeight * nextScale) : undefined
      setFitLayout((prev) =>
        Math.abs(prev.scale - nextScale) < 0.002 && prev.height === nextHeight
          ? prev
          : { scale: nextScale, height: nextHeight },
      )
    }

    updateScale()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateScale)
      return () => window.removeEventListener('resize', updateScale)
    }
    const observer = new ResizeObserver(updateScale)
    observer.observe(host)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [fit, hasCustomSize, resolvedScreenWidth, resolvedScreenHeight, device, resolvedOrientation])

  const palette = finishStyles[finish]
  const isPhone = device === 'phone'
  const isTablet = device === 'tablet'
  const isDesktop = device === 'desktop'
  const isPortrait = resolvedOrientation === 'portrait'
  const phoneCutout = isPhone ? cutout : 'none'
  const displayStatusBar = !isDesktop && showStatusBar && resolvedChrome === 'none'
  const showStand = stand ?? isDesktop
  const addressLabel = formatAddressLabel(url ?? src, title)

  const handleReload = () => {
    if (isIframePreview) setReloadNonce((n) => n + 1)
    onReload?.()
  }

  const renderPhoneButtons = () => {
    if (!isPhone) return null
    if (isPortrait) {
      return (
        <>
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute -left-[3px] top-20 h-6 w-[3px] rounded-l-sm border-y border-l',
              palette.button,
            )}
          />
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute -left-[3px] top-30 h-11 w-[3px] rounded-l-sm border-y border-l',
              palette.button,
            )}
          />
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute -left-[3px] top-44 h-11 w-[3px] rounded-l-sm border-y border-l',
              palette.button,
            )}
          />
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute -right-[3px] top-32 h-16 w-[3px] rounded-r-sm border-y border-r',
              palette.button,
            )}
          />
        </>
      )
    }
    return (
      <>
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute -top-[3px] right-28 h-[3px] w-16 rounded-t-sm border-x border-t',
            palette.button,
          )}
        />
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute -bottom-[3px] left-24 h-[3px] w-11 rounded-b-sm border-x border-b',
            palette.button,
          )}
        />
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute -bottom-[3px] left-38 h-[3px] w-11 rounded-b-sm border-x border-b',
            palette.button,
          )}
        />
      </>
    )
  }

  const renderTabletButtons = () => {
    if (!isTablet) return null
    if (isPortrait) {
      return (
        <>
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute -top-[3px] right-10 h-[3px] w-10 rounded-t-sm border-x border-t',
              palette.button,
            )}
          />
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute -right-[3px] top-16 h-8 w-[3px] rounded-r-sm border-y border-r',
              palette.button,
            )}
          />
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute -right-[3px] top-26 h-8 w-[3px] rounded-r-sm border-y border-r',
              palette.button,
            )}
          />
        </>
      )
    }
    return (
      <>
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute -left-[3px] top-10 h-10 w-[3px] rounded-l-sm border-y border-l',
            palette.button,
          )}
        />
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute -top-[3px] left-16 h-[3px] w-8 rounded-t-sm border-x border-t',
            palette.button,
          )}
        />
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute -top-[3px] left-26 h-[3px] w-8 rounded-t-sm border-x border-t',
            palette.button,
          )}
        />
      </>
    )
  }

  const renderPhoneCutout = () => {
    if (phoneCutout === 'none') return null
    if (isPortrait) {
      if (phoneCutout === 'island') {
        return (
          <div
            aria-hidden="true"
            data-slot="device-cutout"
            className="pointer-events-none absolute top-2.5 left-1/2 z-20 flex h-[22px] w-[88px] -translate-x-1/2 items-center justify-end rounded-full bg-zinc-950 px-2.5 shadow-sm ring-1 ring-white/10"
          >
            <span className="size-2.5 rounded-full bg-zinc-800 ring-1 ring-zinc-700/70" />
          </div>
        )
      }
      if (phoneCutout === 'notch') {
        return (
          <div
            aria-hidden="true"
            data-slot="device-cutout"
            className="pointer-events-none absolute top-0 left-1/2 z-20 flex h-[22px] w-[124px] -translate-x-1/2 items-center justify-center gap-2 rounded-b-2xl bg-zinc-950 px-3"
          >
            <span className="h-1 w-9 rounded-full bg-zinc-800" />
            <span className="size-2 rounded-full bg-zinc-800 ring-1 ring-zinc-700/70" />
          </div>
        )
      }
      return (
        <div
          aria-hidden="true"
          data-slot="device-cutout"
          className="pointer-events-none absolute top-3 left-1/2 z-20 flex size-3.5 -translate-x-1/2 items-center justify-center rounded-full bg-zinc-950 ring-1 ring-white/15"
        >
          <span className="size-1.5 rounded-full bg-zinc-800" />
        </div>
      )
    }

    if (phoneCutout === 'island') {
      return (
        <div
          aria-hidden="true"
          data-slot="device-cutout"
          className="pointer-events-none absolute top-1/2 left-2.5 z-20 flex h-[84px] w-[22px] -translate-y-1/2 flex-col items-center justify-end rounded-full bg-zinc-950 py-2.5 shadow-sm ring-1 ring-white/10"
        >
          <span className="size-2.5 rounded-full bg-zinc-800 ring-1 ring-zinc-700/70" />
        </div>
      )
    }
    if (phoneCutout === 'notch') {
      return (
        <div
          aria-hidden="true"
          data-slot="device-cutout"
          className="pointer-events-none absolute top-1/2 left-0 z-20 flex h-[112px] w-[22px] -translate-y-1/2 flex-col items-center justify-center gap-2 rounded-r-2xl bg-zinc-950 py-3"
        >
          <span className="h-9 w-1 rounded-full bg-zinc-800" />
          <span className="size-2 rounded-full bg-zinc-800 ring-1 ring-zinc-700/70" />
        </div>
      )
    }
    return (
      <div
        aria-hidden="true"
        data-slot="device-cutout"
        className="pointer-events-none absolute top-1/2 left-3 z-20 flex size-3.5 -translate-y-1/2 items-center justify-center rounded-full bg-zinc-950 ring-1 ring-white/15"
      >
        <span className="size-1.5 rounded-full bg-zinc-800" />
      </div>
    )
  }

  const renderStatusBar = () => {
    if (!displayStatusBar) return null
    const overlayOnMedia = isImagePreview || isIframePreview
    return (
      <div
        aria-hidden="true"
        data-slot="device-status-bar"
        className={cn(
          'z-10 flex shrink-0 items-center justify-between px-5 text-[11px] font-semibold tracking-tight select-none',
          isPhone && isPortrait ? 'h-10 pt-1' : 'h-7',
          isPhone && !isPortrait && phoneCutout !== 'none' && 'pl-10',
          overlayOnMedia
            ? 'pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-background/80 via-background/45 to-transparent text-foreground'
            : 'bg-background/95 text-foreground',
        )}
      >
        <span>{statusBarTime}</span>
        <span className="flex items-center gap-1.5">
          <Wifi className="size-3" />
          <Battery className="size-3.5" />
        </span>
      </div>
    )
  }

  const renderChrome = () => {
    if (resolvedChrome === 'none') return null
    const compactMobile = isPhone && isPortrait
    return (
      <div
        data-slot="device-chrome"
        className={cn(
          'z-10 flex shrink-0 items-center gap-2 rounded-t-[inherit] border-b bg-muted/60 px-3 text-xs text-muted-foreground',
          compactMobile && phoneCutout !== 'none' ? 'pt-9 pb-2' : 'h-9',
          isPhone && !isPortrait && phoneCutout !== 'none' && 'pl-10',
        )}
      >
        {!compactMobile && (
          <div aria-hidden="true" className="flex shrink-0 items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-red-500/80" />
            <span className="size-2.5 rounded-full bg-amber-400/80" />
            <span className="size-2.5 rounded-full bg-emerald-500/80" />
          </div>
        )}
        {resolvedChrome === 'browser' ? (
          <>
            {!compactMobile && (
              <div aria-hidden="true" className="hidden items-center gap-0.5 sm:flex">
                <span className="grid size-6 place-items-center rounded text-muted-foreground/70">
                  <ChevronLeft className="size-3.5" />
                </span>
                <span className="grid size-6 place-items-center rounded text-muted-foreground/70">
                  <ChevronRight className="size-3.5" />
                </span>
              </div>
            )}
            <div className="mx-auto flex h-6 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md border bg-background/90 px-2.5 text-[11px] text-foreground/80">
              {addressLabel.startsWith('localhost') || addressLabel.startsWith('127.') ? (
                <Globe className="size-3 shrink-0 text-muted-foreground" />
              ) : (
                <Lock className="size-2.5 shrink-0 text-muted-foreground" />
              )}
              <span className="truncate">{addressLabel}</span>
            </div>
            {(isIframePreview || onReload) && (
              <button
                type="button"
                aria-label="Reload preview"
                onClick={handleReload}
                className="grid size-6 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <RotateCw className="size-3" />
              </button>
            )}
          </>
        ) : (
          <span className="mx-auto truncate text-[11px] font-medium text-foreground/80">
            {title || addressLabel}
          </span>
        )}
      </div>
    )
  }

  const renderBody = () => {
    if (hasChildren) {
      return (
        <div
          data-slot="device-content"
          className={cn(
            '@container relative flex-1 min-h-0',
            scrollable ? 'overflow-auto' : 'overflow-hidden',
            isPhone &&
              isPortrait &&
              phoneCutout !== 'none' &&
              !displayStatusBar &&
              resolvedChrome === 'none' &&
              'pt-8',
            isPhone && !isPortrait && phoneCutout !== 'none' && 'pl-8',
            !isDesktop && 'pb-3',
          )}
        >
          {children}
        </div>
      )
    }

    if (!safeUrl.valid) {
      return (
        <div
          role="alert"
          className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center text-xs text-destructive"
        >
          <p className="font-medium">Blocked preview URL</p>
          <p className="text-muted-foreground">
            Provide an http(s), relative, blob, or image data URL.
          </p>
        </div>
      )
    }

    if (isImagePreview && safeUrl.value) {
      if (imageFailed) {
        return (
          <div
            role="alert"
            className="flex flex-1 flex-col items-center justify-center gap-1.5 p-6 text-center text-xs text-muted-foreground"
          >
            <p className="font-medium text-foreground">Unable to load image preview</p>
            <p className="max-w-[26ch] truncate">{safeUrl.value}</p>
          </div>
        )
      }
      return (
        <div className="relative flex-1 min-h-0 overflow-hidden bg-muted/20">
          <img
            src={safeUrl.value}
            alt={alt}
            onLoad={() => onLoad?.()}
            onError={() => setImageFailed(true)}
            className="block size-full object-cover"
          />
        </div>
      )
    }

    if (isIframePreview) {
      return (
        <div className="relative flex-1 min-h-0 overflow-hidden bg-background">
          {iframeLoading && (
            <div
              aria-live="polite"
              className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center gap-2 bg-background/80 text-xs text-muted-foreground backdrop-blur-[1px]"
            >
              <Loader2 className="size-4 animate-spin" />
              <span>Loading preview…</span>
            </div>
          )}
          <iframe
            key={reloadNonce}
            src={srcDoc ? undefined : safeUrl.value}
            srcDoc={srcDoc}
            title={title}
            sandbox={iframeSandbox}
            onLoad={() => {
              setIframeLoading(false)
              onLoad?.()
            }}
            className={cn(
              'block size-full border-0 bg-background',
              isPhone && !isPortrait && phoneCutout !== 'none' && 'pl-7',
            )}
          />
        </div>
      )
    }

    const EmptyIcon = isPhone ? Smartphone : isTablet ? Tablet : Monitor
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center text-muted-foreground">
        <EmptyIcon className="size-8 opacity-45" />
        <p className="text-xs font-medium text-foreground">No preview loaded</p>
        <p className="max-w-[22ch] text-[11px]">
          Pass children, a preview URL via src, or inline HTML via srcDoc.
        </p>
      </div>
    )
  }

  return (
    <div
      ref={hostRef}
      data-slot="device"
      data-device={device}
      data-orientation={resolvedOrientation}
      data-finish={finish}
      data-screen-width={resolvedScreenWidth}
      data-screen-height={resolvedScreenHeight}
      role="region"
      aria-label={title}
      className={cn('mx-auto flex w-full flex-col items-center', className)}
      {...props}
    >
      <div
        data-slot="device-viewport"
        className={cn(
          'flex w-full items-start',
          hasCustomSize && fit && 'justify-center overflow-hidden',
          hasCustomSize && !fit && 'overflow-x-auto',
          !hasCustomSize && 'justify-center',
        )}
        style={
          hasCustomSize && fit && fitLayout.scale < 1 && fitLayout.height
            ? { height: fitLayout.height }
            : undefined
        }
      >
        <div
          ref={stageRef}
          data-slot="device-stage"
          className={cn(
            'flex shrink-0 flex-col items-center',
            hasCustomSize && !fit && 'mx-auto',
            !hasCustomSize && 'w-full',
          )}
          style={
            hasCustomSize && fit && fitLayout.scale < 1
              ? { transform: `scale(${fitLayout.scale})`, transformOrigin: 'top center' }
              : undefined
          }
        >
          <div
            data-slot="device-frame"
            className={cn(
              'relative border transition-colors duration-200',
              palette.shell,
              frameChromeSizing[device][resolvedOrientation],
              hasCustomSize ? 'w-fit' : frameResponsiveWidth[device][resolvedOrientation],
            )}
          >
            {renderPhoneButtons()}
            {renderTabletButtons()}

            {(isTablet || isDesktop) && (
              <span
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute top-[5px] left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-zinc-700/80 ring-1 ring-white/10',
                  isDesktop && 'top-[3px]',
                )}
              />
            )}

            <div
              data-slot="device-screen"
              className={cn(
                'relative isolate flex flex-col overflow-hidden bg-background text-foreground',
                palette.gasket,
                screenRadiusSizing[device][resolvedOrientation],
                !hasCustomSize && ['w-full', screenAspectClasses[device][resolvedOrientation]],
              )}
              style={
                hasCustomSize
                  ? { width: resolvedScreenWidth, height: resolvedScreenHeight }
                  : undefined
              }
            >
              {renderPhoneCutout()}
              {renderChrome()}
              {renderStatusBar()}
              {renderBody()}

              {!isDesktop && (
                <div
                  aria-hidden="true"
                  data-slot="device-home-indicator"
                  className="pointer-events-none absolute inset-x-0 bottom-1.5 z-20 flex justify-center"
                >
                  <span
                    className={cn(
                      'h-1 rounded-full bg-foreground/25',
                      isPortrait ? 'w-28' : 'w-36',
                    )}
                  />
                </div>
              )}
            </div>
          </div>

          {showStand && (
            <div
              aria-hidden="true"
              data-slot="device-stand"
              className="flex flex-col items-center select-none"
            >
              <div className="h-5 w-16 border-x border-border/60 bg-gradient-to-b from-zinc-400/50 to-zinc-300/20 dark:from-zinc-700/70 dark:to-zinc-800/40" />
              <div className="h-1.5 w-36 rounded-full border border-border/60 bg-zinc-300/70 shadow-sm dark:bg-zinc-700/80" />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

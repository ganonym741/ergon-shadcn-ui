import * as React from 'react'
import {
  Device,
  type DeviceChrome,
  type DeviceCutout,
  type DeviceFinish,
  type DeviceOrientation,
  type DeviceType,
} from '@/components/ui/device'
import type { PreviewProps } from '../preview'
import { report } from './shared'

const samplePreviewHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<style>
  :root { color-scheme: light dark; font-family: system-ui, -apple-system, sans-serif; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 16px; background: #f8f7f4; color: #1f231e; }
  @media (prefers-color-scheme: dark) {
    body { background: #191c1a; color: #eceee9; }
    .card { background: #232724; border-color: #343a32; }
    .muted { color: #9ea49b; }
  }
  .wrap { max-width: 780px; margin: 0 auto; display: grid; gap: 12px; }
  .hero { display: flex; flex-direction: column; gap: 6px; padding: 14px; border-radius: 14px; background: #b93e28; color: #fff; }
  .grid { display: grid; grid-template-columns: 1fr; gap: 10px; }
  .card { background: #fff; border: 1px solid #e5e4dd; border-radius: 12px; padding: 12px; }
  .muted { color: #62695e; font-size: 12px; margin: 4px 0 0; }
  @media (min-width: 440px) { .grid { grid-template-columns: repeat(2, 1fr); } }
  @media (min-width: 640px) { .grid { grid-template-columns: repeat(3, 1fr); } }
</style>
</head>
<body>
  <div class="wrap">
    <div class="hero">
      <strong style="font-size:15px">Responsive Iframe Preview</strong>
      <span style="font-size:12px;opacity:.9">Resize or switch between phone, tablet, and desktop to test CSS breakpoints.</span>
    </div>
    <div class="grid">
      <div class="card"><strong>Overview</strong><p class="muted">Active layout adapts to screen width.</p></div>
      <div class="card"><strong>Metrics</strong><p class="muted">99.94% uptime across edge nodes.</p></div>
      <div class="card"><strong>Releases</strong><p class="muted">Latest build ready to ship.</p></div>
    </div>
  </div>
</body>
</html>`

function LiveWorkspacePreview() {
  const [tab, setTab] = React.useState<'overview' | 'activity'>('overview')
  return (
    <div className="flex min-h-full flex-col gap-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-muted-foreground">Workspace</p>
          <h3 className="text-sm font-semibold">Northstar Studio</h3>
        </div>
        <div className="inline-flex rounded-lg border bg-muted/40 p-0.5 text-[11px]">
          {(['overview', 'activity'] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-md px-2.5 py-1 font-medium capitalize transition-colors ${
                tab === key
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {key}
            </button>
          ))}
        </div>
      </div>

      {tab === 'overview' ? (
        <div className="grid grid-cols-1 gap-2.5 @sm:grid-cols-2 @lg:grid-cols-3">
          <div className="rounded-xl border bg-card p-3 shadow-xs">
            <p className="text-[11px] text-muted-foreground">Monthly visitors</p>
            <p className="mt-1 text-lg font-semibold tabular-nums">48.2k</p>
            <span className="mt-1 inline-block rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
              +14.2%
            </span>
          </div>
          <div className="rounded-xl border bg-card p-3 shadow-xs">
            <p className="text-[11px] text-muted-foreground">Conversion rate</p>
            <p className="mt-1 text-lg font-semibold tabular-nums">4.6%</p>
            <span className="mt-1 inline-block rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
              Steady
            </span>
          </div>
          <div className="overflow-hidden rounded-xl border bg-card shadow-xs @sm:col-span-2 @lg:col-span-1">
            <img
              src="/demos/landscape.svg"
              alt="Featured campaign"
              className="h-20 w-full object-cover"
            />
            <div className="p-2.5">
              <p className="text-xs font-medium">Autumn campaign</p>
              <p className="text-[11px] text-muted-foreground">Live across 3 regions</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {[
            ['Design review approved', '2m ago'],
            ['Mobile layout verified in portrait', '18m ago'],
            ['Release candidate published', '1h ago'],
          ].map(([item, time]) => (
            <div
              key={item}
              className="flex items-center justify-between rounded-lg border bg-card px-3 py-2 text-xs"
            >
              <span className="font-medium">{item}</span>
              <span className="text-[11px] text-muted-foreground">{time}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function Preview(props: PreviewProps) {
  const v = props.config
  const device = (v.device as DeviceType) || 'phone'
  const orientation = (v.orientation as DeviceOrientation) || 'portrait'
  const finish = (v.finish as DeviceFinish) || 'black'
  const cutout = (v.cutout as DeviceCutout) || 'island'
  const chrome = v.chrome && v.chrome !== 'auto' ? (v.chrome as DeviceChrome) : undefined
  const width = Number(v.width) > 0 ? Number(v.width) : undefined
  const height = Number(v.height) > 0 ? Number(v.height) : undefined
  const fit = v.fit !== false
  const previewMode = String(v.preview || 'live')
  const rawSrc = String(v.src || '').trim()

  return (
    <div className="w-full space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <p>
          Switch between phone, tablet, and desktop in portrait or landscape, set custom pixel
          dimensions, or load an image or webpage preview.
        </p>
        <span className="rounded-md border bg-muted/40 px-2 py-0.5 font-mono text-[11px] text-foreground tabular-nums">
          {width || height
            ? `${width ?? 'auto'} × ${height ?? 'auto'} px`
            : `${device} · ${orientation} · responsive`}
        </span>
      </div>
      <Device
        device={device}
        orientation={orientation}
        finish={finish}
        cutout={cutout}
        chrome={chrome}
        width={width}
        height={height}
        fit={fit}
        url={String(v.url || '') || undefined}
        showStatusBar={v.showStatusBar !== false}
        stand={v.stand !== false}
        src={
          previewMode === 'image'
            ? rawSrc || '/demos/landscape.svg'
            : previewMode === 'iframe' && rawSrc
              ? rawSrc
              : undefined
        }
        srcDoc={previewMode === 'iframe' && !rawSrc ? samplePreviewHtml : undefined}
        srcMode={previewMode === 'image' ? 'image' : previewMode === 'iframe' ? 'iframe' : 'auto'}
        onReload={() => report(props, 'reload-preview', { device, orientation })}
      >
        {previewMode === 'live' ? <LiveWorkspacePreview /> : undefined}
      </Device>
    </div>
  )
}

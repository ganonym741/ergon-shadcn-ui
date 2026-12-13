import * as React from 'react'
import { Hotspot, type HotspotItem } from '@/components/ui/hotspot'
import type { PreviewProps } from '../preview'
import { report } from './shared'
import { hotspotData } from '../expansion-data'

export default function Preview(props: PreviewProps) {
  const v = props.config
  const items = Array.isArray(v.items) ? (v.items as HotspotItem[]) : hotspotData
  return (
    <div className="w-full space-y-3">
      <p className="text-xs text-muted-foreground">
        Select a pin to explore a detail. Pins use image-relative percentage coordinates and work
        with pointer, touch, and keyboard input.
      </p>
      <Hotspot
        image={String(v.image || '/demos/landscape.svg')}
        alt="A mountain lodge surrounded by pine trees"
        items={items}
        disabled={!!v.disabled}
        onActiveIdChange={(id) => report(props, 'active-hotspot', id)}
        activeOnHover={!!v.activeOnHover}
      />
    </div>
  )
}

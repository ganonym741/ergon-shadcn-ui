import * as React from 'react'
import { Marquee } from '@/components/ui/marquee'
import type { PreviewProps } from '../preview'
import { marqueeItems } from '../expansion-data'

export default function Preview({ config }: PreviewProps) {
  const items = Array.isArray(config.items) ? config.items : marqueeItems
  return (
    <div className="w-full space-y-3">
      <p className="text-xs text-muted-foreground">
        Add any React content as children. The sequence repeats to fill the available width and
        scrolls continuously.
      </p>
      <Marquee
        ariaLabel="Featured studios"
        direction={config.direction === 'right' ? 'right' : 'left'}
        duration={Number(config.duration) || 28}
        gap={Number(config.gap ?? 24)}
        pauseOnHover={!!config.pauseOnHover}
        respectReducedMotion={!!config.respectReducedMotion}
        fade={!!config.fade}
        className="rounded-xl py-5"
      >
        {items.map((item: { name: string; mark: string }, index: number) => (
          <div
            key={`${item.name}-${index}`}
            className="flex h-12 items-center gap-3 rounded-full px-5 text-sm font-medium text-card-foreground"
          >
            <span className="grid size-7 place-items-center rounded-full bg-primary/10 font-semibold text-primary">
              {item.mark}
            </span>
            {item.name}
          </div>
        ))}
      </Marquee>
    </div>
  )
}

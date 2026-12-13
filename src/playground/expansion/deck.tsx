import * as React from 'react'
import {
  Deck,
  type DeckItem,
  type DeckSwipeDirection,
  type DeckVariant,
} from '@/components/ui/deck'
import type { PreviewProps } from '../preview'
import { parseData } from '../schema'
import { report } from './shared'
import { deckItems } from '../expansion-data'

export default function Preview(props: PreviewProps) {
  const v = props.config
  const items = parseData<DeckItem[]>(v, 'items', deckItems)
  const [kept, setKept] = React.useState<string[]>([])

  const handleSwipe = (id: string, direction: DeckSwipeDirection, item?: DeckItem) => {
    report(props, 'swipe-card', { id, direction })
    if (direction === 'right') {
      setKept((prev) => (prev.includes(item?.title ?? id) ? prev : [...prev, item?.title ?? id]))
    } else {
      setKept((prev) => prev.filter((title) => title !== (item?.title ?? id)))
    }
  }

  const handleUndo = (id: string, previousDirection: DeckSwipeDirection) => {
    report(props, 'undo-swipe', { id, previousDirection })
    const itemTitle = items.find((item) => item.id === id)?.title ?? id
    if (previousDirection === 'right') {
      setKept((prev) => prev.filter((title) => title !== itemTitle))
    }
  }

  const handleReset = () => {
    setKept([])
    report(props, 'reset-deck', true)
  }

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <p>
          Drag a card left or right, use the action buttons, or focus the top card and press Arrow
          Left / Arrow Right.
        </p>
        {kept.length > 0 && (
          <span className="rounded-full border bg-muted/40 px-2.5 py-0.5 text-[11px] font-medium text-foreground">
            Saved: {kept.length}
          </span>
        )}
      </div>

      <Deck
        items={items}
        variant={(v.variant as DeckVariant) || 'fan'}
        visibleCount={Number(v.visibleCount) || 3}
        threshold={Number(v.threshold) || 90}
        height={Number(v.height) || 340}
        leftLabel={String(v.leftLabel || 'Pass')}
        rightLabel={String(v.rightLabel || 'Keep')}
        loop={!!v.loop}
        allowUndo={v.allowUndo !== false}
        flippable={!!v.flippable}
        showControls={v.showControls !== false}
        showStamps={v.showStamps !== false}
        disabled={!!v.disabled}
        onSwipe={handleSwipe}
        onUndo={handleUndo}
        onReset={handleReset}
      />
    </div>
  )
}

import * as React from 'react'
import { ArrowUpRight, Layers } from 'lucide-react'
import { CardStack, CardStackItem, CardStackNext, useCardStack } from '@/components/ui/card-stack'
import { Button } from '@/components/ui/button'
import { parseData } from './schema'
import { cardStackData } from './card-stack-data'
import type { PreviewProps } from './preview'

function Controls({ ids }: { ids: string[] }) {
  const c = useCardStack()
  return (
    <div className="absolute -bottom-16 inset-x-0 flex items-center justify-between gap-3">
      <span className="whitespace-nowrap text-xs tabular-nums text-muted-foreground">
        {c.order.length ? `${ids.indexOf(c.frontId!) + 1} / ${c.order.length}` : 'No cards'}
      </span>
      <CardStackNext />
    </div>
  )
}
export default function CardStackPreview({ config: v, onEvent }: PreviewProps) {
  const [order, setOrder] = React.useState<string[]>([])
  const items = parseData(v, 'data', cardStackData)
  const emit = (type: string, value: unknown) => onEvent({ type, value, time: Date.now() })
  if (
    !Array.isArray(items) ||
    items.some(
      (item) =>
        !item ||
        typeof item.id !== 'string' ||
        typeof item.title !== 'string' ||
        typeof item.body !== 'string' ||
        typeof item.tag !== 'string',
    )
  )
    return <p role="alert">Provide cards with string IDs, titles, body text and tags.</p>
  return (
    <div className="w-full space-y-3">
      <div className="w-full overflow-hidden rounded-2xl border bg-muted/15 px-10 pb-24 pt-14 sm:px-16">
        <CardStack
          label="Ideas to explore"
          className="mx-auto max-w-sm"
          height={Number(v.height)}
          visibleCount={Number(v.visibleCount)}
          offset={Number(v.offset)}
          scaleStep={Number(v.scaleStep)}
          rotation={Number(v.rotation)}
          direction={v.direction as 'left' | 'right' | 'up' | 'down'}
          duration={Number(v.duration)}
          motion={v.motion as 'system' | 'full' | 'none'}
          disabled={!!v.disabled}
          order={v.controlled ? order : undefined}
          onOrderChange={(next) => {
            if (v.controlled) setOrder(next)
            emit('order-change', next)
          }}
        >
          {items.map((item) => {
            const color =
              typeof item.color === 'string' && /^#[\da-f]{6}$/i.test(item.color)
                ? item.color
                : '#b93e28'
            return (
              <CardStackItem
                key={item.id}
                value={item.id}
                label={item.title}
                className="flex flex-col justify-between p-5 sm:p-7"
                style={{
                  background: `linear-gradient(145deg, color-mix(in srgb, var(--card) 91%, ${color}), var(--card))`,
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[9px] font-medium uppercase tracking-widest text-muted-foreground">
                    {item.tag}
                  </span>
                  <Layers className="size-4 shrink-0" style={{ color }} />
                </div>
                <div>
                  <h3 className="line-clamp-3 text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
                    {item.title}
                  </h3>
                  <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                    {item.body}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[10px] text-muted-foreground">
                    Click to see what is next
                  </span>
                  {v.innerAction ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => emit('card-action', item.id)}
                    >
                      Details
                    </Button>
                  ) : (
                    <span className="grid size-8 place-content-center rounded-full border bg-background">
                      <ArrowUpRight className="size-4" />
                    </span>
                  )}
                </div>
              </CardStackItem>
            )
          })}
          <Controls ids={items.map((item) => item.id)} />
        </CardStack>
        {!items.length && (
          <p className="text-center text-sm text-muted-foreground">Add a card to begin.</p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {v.controlled && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              setOrder((current) =>
                [...(current.length ? current : items.map((item) => item.id))].reverse(),
              )
              emit('reverse-order', true)
            }}
          >
            Reverse controlled order
          </Button>
        )}
        <p className="min-w-0 flex-1 text-xs leading-relaxed text-muted-foreground">
          Click the front card, use Enter or Space, or choose Next card. Inner buttons keep their
          own behavior. Each card retains its content while moving through the deck.
        </p>
      </div>
    </div>
  )
}

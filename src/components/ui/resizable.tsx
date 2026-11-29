import { cn } from '@/lib/utils'
import { GripVerticalIcon } from 'lucide-react'
import * as ResizablePrimitive from 'react-resizable-panels'
import * as React from 'react'

export interface ResizablePanelGroupProps extends ResizablePrimitive.GroupProps {
  storageKey?: string
}
function validLayout(value: unknown): value is ResizablePrimitive.Layout {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const sizes = Object.values(value)
  return (
    sizes.length > 0 &&
    sizes.every(
      (size) => typeof size === 'number' && Number.isFinite(size) && size >= 0 && size <= 100,
    ) &&
    Math.abs(sizes.reduce<number>((total, size) => total + size, 0) - 100) < 0.5
  )
}
/** Persistence is optional. Use stable panel IDs and a distinct key per layout. */
function ResizablePanelGroup({
  className,
  storageKey,
  defaultLayout,
  onLayoutChanged,
  orientation = 'horizontal',
  ...props
}: ResizablePanelGroupProps) {
  const [saved] = React.useState(() => {
    if (!storageKey) return defaultLayout
    try {
      const candidate: unknown = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
      return validLayout(candidate) ? candidate : defaultLayout
    } catch {
      return defaultLayout
    }
  })
  return (
    <ResizablePrimitive.Group
      {...props}
      orientation={orientation}
      data-slot="resizable-panel-group"
      data-orientation={orientation}
      className={cn(
        'flex h-full w-full min-w-0 overflow-hidden',
        orientation === 'vertical' && 'flex-col',
        className,
      )}
      defaultLayout={saved}
      onLayoutChanged={(layout, meta) => {
        if (storageKey)
          try {
            localStorage.setItem(storageKey, JSON.stringify(layout))
          } catch {
            /* Resizing works without browser storage. */
          }
        onLayoutChanged?.(layout, meta)
      }}
    />
  )
}
function ResizablePanel({ className, ...props }: ResizablePrimitive.PanelProps) {
  return (
    <ResizablePrimitive.Panel
      {...props}
      data-slot="resizable-panel"
      className={cn('min-w-0', className)}
    />
  )
}
function ResizableHandle({
  withHandle,
  className,
  children,
  ...props
}: ResizablePrimitive.SeparatorProps & { withHandle?: boolean }) {
  return (
    <ResizablePrimitive.Separator
      {...props}
      data-slot="resizable-handle"
      className={cn(
        'relative z-10 flex w-px shrink-0 items-center justify-center bg-border outline-none after:absolute after:inset-y-0 after:left-1/2 after:w-2 after:-translate-x-1/2 hover:bg-primary/40 focus-visible:ring-2 focus-visible:ring-ring aria-[orientation=horizontal]:h-px aria-[orientation=horizontal]:w-full aria-[orientation=horizontal]:after:left-0 aria-[orientation=horizontal]:after:top-1/2 aria-[orientation=horizontal]:after:h-2 aria-[orientation=horizontal]:after:w-full aria-[orientation=horizontal]:after:translate-x-0 aria-[orientation=horizontal]:after:-translate-y-1/2 [&[aria-orientation=horizontal]>[data-slot=resizable-grip]]:rotate-90',
        className,
      )}
    >
      {children ??
        (withHandle && (
          <div
            aria-hidden
            data-slot="resizable-grip"
            className="z-10 flex h-6 w-3 items-center justify-center rounded-full border bg-background shadow-sm"
          >
            <GripVerticalIcon className="size-3" />
          </div>
        ))}
    </ResizablePrimitive.Separator>
  )
}
export { ResizableHandle, ResizablePanel, ResizablePanelGroup }
export {
  useGroupRef as useResizableGroupRef,
  usePanelRef as useResizablePanelRef,
} from 'react-resizable-panels'
export type {
  GroupImperativeHandle as ResizableGroupHandle,
  PanelImperativeHandle as ResizablePanelHandle,
  Layout as ResizableLayout,
} from 'react-resizable-panels'

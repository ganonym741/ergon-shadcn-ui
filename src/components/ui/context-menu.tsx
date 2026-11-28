import * as React from 'react'
import { ContextMenu as Primitive } from 'radix-ui'
import { Check, ChevronRight, Circle } from 'lucide-react'
import { usePortalContainer } from '@/components/ui/config-provider'
import { cn } from '@/lib/utils'
export const ContextMenu = Primitive.Root
export const ContextMenuGroup = Primitive.Group
export const ContextMenuRadioGroup = Primitive.RadioGroup
export const ContextMenuSub = Primitive.Sub
export const ContextMenuPortal = Primitive.Portal

export function ContextMenuTrigger({
  disabled,
  onKeyDown,
  className,
  ...props
}: React.ComponentProps<typeof Primitive.Trigger>) {
  return (
    <Primitive.Trigger
      {...props}
      disabled={disabled}
      data-slot="context-menu-trigger"
      tabIndex={props.tabIndex ?? (disabled ? -1 : 0)}
      className={cn('outline-none focus-visible:ring-2 focus-visible:ring-ring', className)}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (
          event.defaultPrevented ||
          disabled ||
          !(event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10'))
        )
          return
        event.preventDefault()
        const bounds = event.currentTarget.getBoundingClientRect()
        event.currentTarget.dispatchEvent(
          new MouseEvent('contextmenu', {
            bubbles: true,
            cancelable: true,
            clientX: bounds.left + bounds.width / 2,
            clientY: bounds.top + bounds.height / 2,
          }),
        )
      }}
    />
  )
}
const surface =
  'z-50 min-w-48 max-w-[calc(100vw-1rem)] max-h-[var(--radix-context-menu-content-available-height)] overflow-y-auto overflow-x-hidden rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-xl outline-none'
const itemStyle =
  'relative flex cursor-default select-none items-center gap-2 rounded-md px-2.5 py-2 text-sm outline-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-40 [&_svg]:size-4 [&_svg]:shrink-0'
export function ContextMenuContent({
  className,
  ...props
}: React.ComponentProps<typeof Primitive.Content>) {
  const container = usePortalContainer()
  return (
    <Primitive.Portal container={container}>
      <Primitive.Content
        {...props}
        data-slot="context-menu-content"
        className={cn(surface, className)}
      />
    </Primitive.Portal>
  )
}
export function ContextMenuItem({
  inset,
  variant = 'default',
  className,
  ...props
}: React.ComponentProps<typeof Primitive.Item> & {
  inset?: boolean
  variant?: 'default' | 'destructive'
}) {
  return (
    <Primitive.Item
      {...props}
      data-slot="context-menu-item"
      data-variant={variant}
      className={cn(
        itemStyle,
        inset && 'ps-8',
        variant === 'destructive' &&
          'text-destructive data-[highlighted]:bg-destructive/10 data-[highlighted]:text-destructive',
        className,
      )}
    />
  )
}
export function ContextMenuCheckboxItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof Primitive.CheckboxItem>) {
  return (
    <Primitive.CheckboxItem
      {...props}
      data-slot="context-menu-checkbox-item"
      className={cn(itemStyle, 'ps-8', className)}
    >
      <span className="absolute start-2 flex size-4 items-center justify-center">
        <Primitive.ItemIndicator>
          <Check aria-hidden className="size-4" />
        </Primitive.ItemIndicator>
      </span>
      {children}
    </Primitive.CheckboxItem>
  )
}
export function ContextMenuRadioItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof Primitive.RadioItem>) {
  return (
    <Primitive.RadioItem
      {...props}
      data-slot="context-menu-radio-item"
      className={cn(itemStyle, 'ps-8', className)}
    >
      <span className="absolute start-2 flex size-4 items-center justify-center">
        <Primitive.ItemIndicator>
          <Circle aria-hidden className="size-2 fill-current" />
        </Primitive.ItemIndicator>
      </span>
      {children}
    </Primitive.RadioItem>
  )
}
export function ContextMenuSubTrigger({
  className,
  children,
  inset,
  ...props
}: React.ComponentProps<typeof Primitive.SubTrigger> & { inset?: boolean }) {
  return (
    <Primitive.SubTrigger
      {...props}
      data-slot="context-menu-sub-trigger"
      className={cn(itemStyle, inset && 'ps-8', 'data-[state=open]:bg-accent', className)}
    >
      {children}
      <ChevronRight aria-hidden className="ms-auto rtl:rotate-180" />
    </Primitive.SubTrigger>
  )
}
export function ContextMenuSubContent({
  className,
  ...props
}: React.ComponentProps<typeof Primitive.SubContent>) {
  const container = usePortalContainer()
  return (
    <Primitive.Portal container={container}>
      <Primitive.SubContent
        {...props}
        data-slot="context-menu-sub-content"
        className={cn(surface, className)}
      />
    </Primitive.Portal>
  )
}
export function ContextMenuLabel({
  inset,
  className,
  ...props
}: React.ComponentProps<typeof Primitive.Label> & { inset?: boolean }) {
  return (
    <Primitive.Label
      {...props}
      data-slot="context-menu-label"
      className={cn(
        'px-2.5 py-1.5 text-xs font-semibold text-muted-foreground',
        inset && 'ps-8',
        className,
      )}
    />
  )
}
export function ContextMenuSeparator({
  className,
  ...props
}: React.ComponentProps<typeof Primitive.Separator>) {
  return (
    <Primitive.Separator
      {...props}
      data-slot="context-menu-separator"
      className={cn('-mx-1.5 my-1 h-px bg-border', className)}
    />
  )
}
/** A visual hint; applications register the actual shortcut. */
export function ContextMenuShortcut({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      {...props}
      data-slot="context-menu-shortcut"
      className={cn('ms-auto ps-4 text-xs tracking-wide text-muted-foreground', className)}
    />
  )
}

import * as React from 'react'
import { cn } from '@/lib/utils'
import { Switch as SwitchPrimitive } from 'radix-ui'

export interface SwitchProps extends React.ComponentProps<typeof SwitchPrimitive.Root> {
  size?: 'sm' | 'default'
  checkedLabel?: React.ReactNode
  uncheckedLabel?: React.ReactNode
}
function Switch({
  className,
  size = 'default',
  checkedLabel,
  uncheckedLabel,
  style,
  ...props
}: SwitchProps) {
  const hasLabel = [checkedLabel, uncheckedLabel].some(
    (label) => label !== undefined && label !== null && label !== false && label !== '',
  )
  return (
    <SwitchPrimitive.Root
      {...props}
      data-slot="switch"
      data-size={size}
      data-with-label={hasLabel}
      className={cn(
        'peer group/switch relative inline-grid h-[var(--switch-height)] shrink-0 cursor-pointer select-none items-center rounded-full border border-transparent align-middle shadow-xs outline-none transition-[background-color,border-color,box-shadow] duration-200 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground data-[state=unchecked]:bg-muted-foreground data-[state=unchecked]:text-background motion-reduce:transition-none',
        hasLabel ? 'w-auto min-w-[var(--switch-label-width)]' : 'w-[var(--switch-width)]',
        className,
      )}
      style={
        {
          '--switch-height': size === 'sm' ? '20px' : '24px',
          '--switch-width': size === 'sm' ? '36px' : '44px',
          '--switch-thumb-size': size === 'sm' ? '14px' : '18px',
          '--switch-label-width': size === 'sm' ? '56px' : '64px',
          ...style,
        } as React.CSSProperties
      }
    >
      {hasLabel && (
        <>
          <span
            aria-hidden="true"
            data-slot="switch-checked-label"
            className={cn(
              'pointer-events-none col-start-1 row-start-1 whitespace-nowrap ps-2 pe-[calc(var(--switch-thumb-size)+8px)] text-center font-medium leading-none opacity-0 transition-opacity duration-200 group-data-[state=checked]/switch:opacity-100 motion-reduce:transition-none',
              size === 'sm' ? 'text-[10px]' : 'text-[11px]',
            )}
          >
            {checkedLabel}
          </span>
          <span
            aria-hidden="true"
            data-slot="switch-unchecked-label"
            className={cn(
              'pointer-events-none col-start-1 row-start-1 whitespace-nowrap ps-[calc(var(--switch-thumb-size)+8px)] pe-2 text-center font-medium leading-none opacity-0 transition-opacity duration-200 group-data-[state=unchecked]/switch:opacity-100 motion-reduce:transition-none',
              size === 'sm' ? 'text-[10px]' : 'text-[11px]',
            )}
          >
            {uncheckedLabel}
          </span>
        </>
      )}
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        aria-hidden="true"
        className="pointer-events-none absolute start-0.5 top-1/2 block size-[var(--switch-thumb-size)] -translate-y-1/2 rounded-full bg-background shadow-sm ring-0 transition-[inset-inline-start,background-color] duration-200 ease-out data-[state=checked]:start-[calc(100%-var(--switch-thumb-size)-2px)] data-[state=checked]:bg-primary-foreground motion-reduce:transition-none"
      />
    </SwitchPrimitive.Root>
  )
}
export { Switch }

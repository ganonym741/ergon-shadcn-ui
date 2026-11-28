import * as React from 'react'
import { Slot } from 'radix-ui'
import { cn } from '@/lib/utils'

export interface ButtonGroupProps extends React.ComponentProps<'div'> {
  orientation?: 'horizontal' | 'vertical'
  variant?: 'attached' | 'separated'
}
/** Groups actions without introducing selection state or changing their Tab order. */
export function ButtonGroup({
  orientation = 'horizontal',
  variant = 'attached',
  className,
  ...props
}: ButtonGroupProps) {
  return (
    <div
      {...props}
      role={props.role ?? 'group'}
      data-slot="button-group"
      data-orientation={orientation}
      data-variant={variant}
      className={cn(
        'inline-flex max-w-full items-stretch [&>*]:min-w-0 [&>*]:shrink-0 [&>*:focus-within]:relative [&>*:focus-within]:z-10',
        orientation === 'vertical' ? 'flex-col' : 'flex-row',
        variant === 'separated'
          ? 'gap-2'
          : orientation === 'vertical'
            ? '[&>:not(:first-child)]:-mt-px [&>:not(:first-child)]:rounded-t-none [&>:not(:last-child)]:rounded-b-none'
            : '[&>:not(:first-child)]:-ms-px [&>:not(:first-child)]:rounded-s-none [&>:not(:last-child)]:rounded-e-none',
        className,
      )}
    />
  )
}
export function ButtonGroupText({
  asChild = false,
  className,
  ...props
}: React.ComponentProps<'span'> & { asChild?: boolean }) {
  const Component = asChild ? Slot.Root : 'span'
  return (
    <Component
      {...props}
      data-slot="button-group-text"
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-md border bg-muted/50 px-3 text-sm text-muted-foreground [&_svg]:size-4',
        className,
      )}
    />
  )
}
export function ButtonGroupSeparator({
  orientation = 'vertical',
  className,
  ...props
}: React.ComponentProps<'span'> & { orientation?: 'horizontal' | 'vertical' }) {
  return (
    <span
      {...props}
      role="separator"
      aria-orientation={orientation}
      data-slot="button-group-separator"
      className={cn(
        'relative z-1 shrink-0 self-stretch bg-border',
        orientation === 'vertical' ? 'w-px' : 'h-px',
        className,
      )}
    />
  )
}

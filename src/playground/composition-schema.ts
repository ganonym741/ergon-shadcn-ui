import type { Control, Config } from './schema'
const flag = (key: string, label: string, initial = true): Control => ({
  key,
  label,
  initial,
  type: 'boolean',
})
const select = (key: string, label: string, initial: string, options: string[]): Control => ({
  key,
  label,
  initial,
  options,
  type: 'select',
})
export const compositionControls: Record<string, Control[]> = {
  'button-group': [
    select('orientation', 'Orientation', 'horizontal', ['horizontal', 'vertical']),
    select('variant', 'Group style', 'attached', ['attached', 'separated']),
    select('buttonVariant', 'Button appearance', 'outline', [
      'outline',
      'default',
      'secondary',
      'ghost',
    ]),
    select('size', 'Button size', 'sm', ['sm', 'default', 'lg']),
    select('example', 'Composition', 'actions', ['actions', 'quantity', 'input', 'split']),
    flag('icons', 'Show icons'),
    flag('disabled', 'Disable actions', false),
  ],
}
export const compositionPresets: Record<string, { name: string; values: Config }[]> = {
  'button-group': [
    { name: 'Vertical actions', values: { orientation: 'vertical' } },
    { name: 'Quantity control', values: { example: 'quantity' } },
    { name: 'Input composition', values: { example: 'input' } },
    { name: 'Split action', values: { example: 'split' } },
    { name: 'Separated', values: { variant: 'separated' } },
    { name: 'Disabled', values: { disabled: true } },
  ],
}

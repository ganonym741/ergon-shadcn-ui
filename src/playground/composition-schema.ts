import type { Control, Config } from './schema'
const text = (key: string, label: string, initial: string): Control => ({
  key,
  label,
  initial,
  type: 'text',
})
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
  'message-layout': [
    text('incoming', 'Incoming message', 'The new workspace is ready. Want to take a look?'),
    text('outgoing', 'Outgoing message', 'Absolutely. The details look beautiful.'),
    select('align', 'Reply alignment', 'end', ['start', 'end']),
    select('variant', 'Reply surface', 'solid', ['soft', 'outline', 'solid']),
    select('density', 'Density', 'comfortable', ['comfortable', 'compact']),
    flag('avatar', 'Show avatars'),
    flag('header', 'Show sender and time'),
    flag('footer', 'Show status and actions'),
    flag('grouped', 'Consecutive messages', false),
    flag('composer', 'Show reply composer'),
  ],
  'context-menu': [
    text('label', 'Target label', 'Project canvas'),
    flag('nested', 'Submenu'),
    flag('checkbox', 'Checkbox item'),
    flag('radio', 'Radio items'),
    flag('shortcuts', 'Shortcut hints'),
    flag('destructive', 'Destructive action'),
    flag('disabledItem', 'Disable duplicate', false),
    flag('disabled', 'Disable menu', false),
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
  'message-layout': [
    { name: 'Consecutive messages', values: { grouped: true } },
    { name: 'Outline reply', values: { variant: 'outline' } },
    { name: 'Same-side conversation', values: { align: 'start', variant: 'soft' } },
    { name: 'Compact', values: { density: 'compact', header: false } },
    { name: 'Without avatars', values: { avatar: false } },
  ],
  'context-menu': [
    {
      name: 'Basic actions',
      values: { nested: false, checkbox: false, radio: false, destructive: false },
    },
    { name: 'Selection controls', values: { checkbox: true, radio: true } },
    { name: 'Disabled menu', values: { disabled: true } },
    { name: 'Disabled action', values: { disabledItem: true } },
  ],
}

import { components } from '@/catalog'
import { expansionControls } from './expansion-schema'
import { productControls } from './product-schema'
import { headerItems } from './header-data'
import { cardStackData } from './card-stack-data'
import { compositionControls, compositionPresets } from './composition-schema'
import { markdownEditorDemo, sequenceMarkdownDemo } from './markdown-editor-data'
import { chartIds, chartData, chartSeries, customChartOption, radarIndicators } from './chart-data'
import {
  advancedChartIds,
  advancedChartData,
  advancedChartTitles,
  comboSeries,
  comboAxes,
  sankeyLinks,
} from './advanced-chart-data'
export type Config = Record<string, string | number | boolean>
export interface Control {
  key: string
  label: string
  type: 'text' | 'textarea' | 'number' | 'boolean' | 'select' | 'color' | 'json'
  initial: string | number | boolean
  options?: string[]
  min?: number
  max?: number
  group?: string
  jsonShape?: 'array' | 'object'
}
const text = (key: string, label: string, initial = ''): Control => ({
  key,
  label,
  type: 'text',
  initial,
})
const num = (key: string, label: string, initial: number, min = 0, max = 100): Control => ({
  key,
  label,
  type: 'number',
  initial,
  min,
  max,
})
const bool = (key: string, label: string, initial = false): Control => ({
  key,
  label,
  type: 'boolean',
  initial,
})
const select = (key: string, label: string, initial: string, options: string[]): Control => ({
  key,
  label,
  type: 'select',
  initial,
  options,
})
const json = (key: string, label: string, initial: unknown): Control => ({
  key,
  label,
  type: 'json',
  jsonShape: Array.isArray(initial) ? 'array' : 'object',
  initial: JSON.stringify(initial, null, 2),
  group: 'Data',
})
const choices = ['Alpha', 'Beta', 'Gamma', 'Delta']
const optionData = choices.map((label, index) => ({ value: String(index), label }))
const title = text('title', 'Title', 'A thoughtful workspace'),
  description = text('description', 'Description', 'Make room for your next idea.'),
  disabled = bool('disabled', 'Disabled'),
  vertical = bool('vertical', 'Vertical'),
  loading = bool('loading', 'Loading'),
  searchable = bool('searchable', 'Searchable', true)
const controls: Record<string, Control[]> = {
  'markdown-editor': [
    { ...text('content', 'Initial Markdown', markdownEditorDemo), type: 'textarea' },
    select('mode', 'Initial view', 'split', ['edit', 'split', 'preview']),
    num('height', 'Editor height', 440, 240, 1000),
    num('maxLength', 'Document character limit', 100000, 100, 1000000),
    num('debounce', 'Preview debounce (ms)', 150, 0, 2000),
    bool('mermaid', 'Render Mermaid diagrams', true),
    bool('toolbar', 'Show toolbar', true),
    bool('status', 'Show status', true),
    bool('readOnly', 'Read only'),
    disabled,
    select('uploadMode', 'Image uploads', 'Local preview', [
      'Local preview',
      'Custom endpoint',
      'Disabled',
    ]),
    text('uploadEndpoint', 'Image upload endpoint', '/api/images'),
    num('uploadDelay', 'Simulated upload duration (ms)', 600, 0, 3000),
    num('maxImageSize', 'Maximum image size (MB)', 10, 1, 50),
    bool('uploadFailure', 'Simulate upload failure'),
  ],
  quotes: [
    select('format', 'Quote format', 'block', ['block', 'inline', 'pull']),
    {
      ...text(
        'content',
        'Quotation',
        'Good interfaces make room for people, not the other way around.',
      ),
      type: 'textarea',
    },
    select('variant', 'Block surface', 'card', ['bordered', 'soft', 'card', 'plain']),
    select('size', 'Text size', 'default', ['sm', 'default', 'lg']),
    select('align', 'Alignment', 'start', ['start', 'center']),
    select('mark', 'Quote mark', 'icon', ['icon', 'curly', 'none']),
    bool('serif', 'Serif typography'),
    bool('italic', 'Italic typography'),
    bool('attribution', 'Show block attribution', true),
    text('author', 'Author', 'ErgonUI studio'),
    text('role', 'Author description', 'Design team'),
    text('source', 'Source title', 'Interface notes'),
    text('href', 'Source URL'),
    bool('newTab', 'Open source in a new tab'),
    bool('avatar', 'Show author avatar', true),
    text('initials', 'Avatar initials', 'EU'),
    text('avatarUrl', 'Avatar image URL'),
    select('language', 'Inline quote language', 'en', ['en', 'fr', 'de', 'ja', 'id']),
  ],
  'card-stack': [
    json('data', 'Cards', cardStackData),
    num('height', 'Card height', 280, 160, 600),
    num('visibleCount', 'Visible cards', 3, 1, 10),
    num('offset', 'Stack offset', 14, 0, 40),
    num('scaleStep', 'Scale per layer', 0.045, 0, 0.15),
    num('rotation', 'Rotation per layer', -2, -10, 10),
    select('direction', 'Cycle direction', 'right', ['right', 'left', 'up', 'down']),
    num('duration', 'Animation duration (ms)', 480, 0, 3000),
    select('motion', 'Motion preference', 'full', ['full', 'system', 'none']),
    bool('controlled', 'Controlled order'),
    bool('innerAction', 'Show an inner button'),
    disabled,
  ],
  'floating-chatbot': [
    text('title', 'Assistant name', 'Milo'),
    text('description', 'Description', 'Your friendly workspace assistant'),
    select('launcherContent', 'Launcher content', 'GIF mascot', [
      'GIF mascot',
      'Button',
      'SVG mascot',
      'Image URL',
      'Custom component',
    ]),
    num('launcherSize', 'Launcher size', 80, 32, 160),
    select('launcherState', 'Launcher state', 'auto', [
      'auto',
      'idle',
      'yes',
      'no',
      'loading',
      'waiting',
      'warning',
    ]),
    bool('yesState', 'Provide yes state', true),
    bool('noState', 'Provide no state', true),
    bool('loadingState', 'Provide loading state', true),
    bool('waitingState', 'Provide waiting state', true),
    bool('warningState', 'Provide warning state', true),
    select('motion', 'Motion preference', 'full', ['full', 'system', 'none']),
    text('imageSrc', 'Custom launcher image URL'),
    text('staticImageSrc', 'Custom launcher still-image URL'),
    bool('greeting', 'Show launcher greeting', true),
    text('greetingText', 'Launcher greeting', 'Need a hand?'),
    select('greetingAnimation', 'Greeting animation', 'typewriter', ['none', 'typewriter']),
    num('greetingSpeed', 'Greeting characters per second', 20, 1, 200),
    num('greetingInterval', 'Greeting repeat pause (seconds, 0 = once)', 3, 0, 120),
    bool('open', 'Initially open'),
    select('side', 'Corner', 'right', ['right', 'left']),
    num('width', 'Panel width', 392, 280, 720),
    num('height', 'Panel height', 500, 300, 900),
    num('offset', 'Corner offset', 16, 8, 120),
    bool('connected', 'Simulated AI callback', true),
    bool('streaming', 'Stream simulated replies', true),
    bool('failure', 'Fail first reply'),
    num('delay', 'Reply delay (ms)', 1500, 0, 5000),
    num('unread', 'Unread badge override', 0, 0, 99),
    text('placeholder', 'Input placeholder', 'Ask Milo anything…'),
    num('maxLength', 'Maximum message length', 4000, 1, 32000),
    json('suggestions', 'Suggested prompts', ['What can you help with?', 'How do I get started?']),
    bool('footer', 'Show demo footer', true),
    bool('outside', 'Dismiss on outside interaction'),
    disabled,
  ],
  header: [
    json('items', 'Navigation items', headerItems),
    text('brand', 'Brand name', 'Forma'),
    select('variant', 'Surface', 'solid', ['solid', 'glass', 'floating']),
    select('size', 'Header size', 'default', ['sm', 'default', 'lg']),
    num('contentWidth', 'Maximum content width', 1200, 320, 1800),
    num('collapseAt', 'Mobile breakpoint (available width)', 760, 320, 2400),
    select('activation', 'Menu activation', 'hover', ['hover', 'click']),
    num('delay', 'Hover delay (ms)', 160, 0, 1000),
    select('menu', 'Initially open menu', 'closed', ['closed', 'products', 'resources']),
    bool('sticky', 'Sticky header', true),
    bool('mobileOpen', 'Initially open mobile navigation'),
    bool('icons', 'Menu icons', true),
    bool('descriptions', 'Link descriptions', true),
    bool('badges', 'Link badges', true),
    bool('featured', 'Featured menu panel', true),
    bool('language', 'Language selector', true),
    select('locale', 'Initial language', 'en', ['en', 'id', 'ja']),
    select('actions', 'Action area', 'buttons', ['buttons', 'account', 'none']),
    bool('login', 'Show sign-in action'),
    text('loginLabel', 'Sign-in label', 'Log in'),
    text('actionLabel', 'Primary action label', 'Get started'),
    text('active', 'Initial active destination ID', 'pricing'),
  ],
  'rich-text-editor': [
    text('label', 'Accessible label', 'Article editor'),
    text('placeholder', 'Placeholder', 'Tell your story…'),
    select('uploadMode', 'Image upload destination', 'Local preview', [
      'Local preview',
      'Custom endpoint',
      'Images by URL only',
    ]),
    text('uploadEndpoint', 'Custom upload endpoint', '/api/images'),
    text(
      'imageAccept',
      'Accepted image types',
      'image/png,image/jpeg,image/webp,image/gif,image/avif',
    ),
    num('maxImageMB', 'Maximum image size (MB)', 10, 1, 50),
    num('maxFiles', 'Images per selection', 5, 1, 10),
    num('uploadDelay', 'Local upload delay (ms)', 1200, 0, 5000),
    bool('failure', 'Fail first local upload attempt'),
    bool('toolbar', 'Formatting toolbar', true),
    bool('readOnly', 'Read only'),
    disabled,
    num('minHeight', 'Minimum editor height', 260, 100, 800),
    num('maxHeight', 'Maximum editor height', 580, 200, 1200),
    bool('showOutput', 'Show HTML / JSON output', true),
    text(
      'initialHTML',
      'Initial HTML',
      '<h2>A story worth sharing</h2><p>Write an introduction, then add an image at the cursor.</p><img src="/landscape.svg" alt="An illustrated landscape" width="480"><p>Keep writing below the image. Upload, paste, or drop your own images anywhere in the story.</p>',
    ),
  ],
  button: [
    text('label', 'Label', 'Save changes'),
    select('variant', 'Variant', 'default', [
      'default',
      'outline',
      'soft',
      'secondary',
      'ghost',
      'dashed',
      'success',
      'warning',
      'destructive',
      'link',
    ]),
    select('size', 'Size', 'default', ['xs', 'sm', 'default', 'lg', 'icon']),
    disabled,
    loading,
    bool('icon', 'Show icon', true),
  ],
  'float-button': [
    text('label', 'Label', 'Create'),
    bool('expandable', 'Expandable group', true),
    num('duration', 'Animation duration (ms)', 220, 0, 2000),
    bool('backTop', 'Back to top'),
    num('threshold', 'Scroll threshold', 80, 0, 500),
    disabled,
  ],
  icon: [
    select('icon', 'Symbol', 'Sparkles', [
      'Sparkles',
      'Heart',
      'Settings',
      'Users',
      'Bell',
      'Star',
      'Search',
      'Folder',
    ]),
    num('size', 'Size', 28, 12, 80),
    num('stroke', 'Stroke width', 1.5, 0.5, 4),
    { key: 'color', label: 'Color', type: 'color', initial: '#b93e28' },
    bool('sprite', 'Use SVG sprite'),
  ],
  typography: [
    text('content', 'Text', 'Good ideas deserve a clear voice.'),
    select('as', 'Element', 'h3', ['h1', 'h2', 'h3', 'h4', 'p', 'span', 'blockquote', 'code']),
    bool('muted', 'Muted'),
    bool('copyable', 'Copyable', true),
    bool('editable', 'Editable', true),
    select('editTrigger', 'Edit trigger', 'icon', ['icon', 'text', 'doubleClick']),
    num('ellipsis', 'Maximum lines', 2, 0, 6),
    bool('expandable', 'Expandable', true),
  ],
  divider: [
    text('content', 'Inline label', 'A little breathing room'),
    select('align', 'Label alignment', 'center', ['start', 'center', 'end']),
    vertical,
    bool('dashed', 'Dashed'),
  ],
  flex: [
    select('justify', 'Justify', 'flex-start', [
      'flex-start',
      'center',
      'flex-end',
      'space-between',
      'space-around',
    ]),
    select('align', 'Align', 'center', ['flex-start', 'center', 'flex-end', 'stretch']),
    num('gap', 'Gap', 16, 0, 48),
    num('count', 'Items', 4, 1, 12),
    vertical,
    bool('wrap', 'Wrap', true),
    bool('responsive', 'Responsive spacing'),
  ],
  grid: [
    select('mode', 'Layout', 'auto', ['auto', 'columns']),
    num('count', 'Items', 6, 1, 24),
    num('minWidth', 'Minimum card width', 150, 60, 400),
    num('gap', 'Gutter', 16, 0, 48),
    num('span', 'Columns out of 24', 8, 1, 24),
    num('offset', 'Offset', 0, 0, 12),
    bool('responsive', 'Responsive spans', true),
  ],
  layout: [
    title,
    bool('collapsible', 'Collapsible sidebar', true),
    bool('collapsed', 'Initially collapsed'),
    num('width', 'Sidebar width', 180, 80, 320),
    bool('footer', 'Show footer', true),
  ],
  'layout-plus': [
    title,
    bool('collapsed', 'Collapsed sidebar'),
    bool('permissions', 'Restrict settings'),
    bool('tabs', 'Workspace tabs', true),
    bool('settings', 'Settings drawer', true),
    text('path', 'Initial destination', 'overview'),
  ],
  masonry: [
    num('count', 'Items', 12, 1, 1000),
    num('minWidth', 'Minimum column width', 160, 80, 400),
    num('gap', 'Gap', 16, 0, 48),
    bool('measured', 'Measured layout'),
    bool('virtual', 'Virtual scrolling'),
    num('height', 'Viewport height', 400, 200, 800),
  ],
  space: [
    num('count', 'Controls', 3, 1, 8),
    num('gap', 'Gap', 12, 0, 40),
    vertical,
    bool('compact', 'Join controls'),
  ],
  splitter: [
    vertical,
    num('first', 'First panel percentage', 40, 10, 90),
    bool('handle', 'Visible handle', true),
    bool('persist', 'Remember layout', true),
    bool('disabled', 'Disable resizing'),
  ],
  anchor: [
    bool('horizontal', 'Horizontal navigation'),
    num('offset', 'Active offset', 90, 0, 200),
    json('sections', 'Section titles', ['Introduction', 'The details', 'Next steps']),
  ],
  breadcrumb: [
    text('path', 'Path', '/workspace/projects/design'),
    text('separator', 'Separator', '/'),
    bool('automatic', 'Build from path', true),
  ],
  dropdown: [
    text('label', 'Trigger label', 'Project actions'),
    select('side', 'Placement', 'bottom', ['top', 'right', 'bottom', 'left']),
    bool('nested', 'Submenu', true),
    bool('context', 'Context-menu trigger'),
    disabled,
  ],
  menu: [
    select('mode', 'Orientation', 'vertical', ['vertical', 'horizontal']),
    bool('collapsed', 'Collapsed'),
    bool('nested', 'Nested items', true),
    text('selected', 'Initially selected', 'overview'),
    disabled,
  ],
  pagination: [
    num('total', 'Total records', 234, 0, 10000),
    num('pageSize', 'Page size', 10, 1, 100),
    num('page', 'Initial page', 2, 1, 100),
    bool('sizes', 'Page-size selector', true),
  ],
  steps: [
    num('current', 'Current step', 1, 0, 3),
    select('status', 'Current status', 'process', ['wait', 'process', 'finish', 'error']),
    vertical,
    bool('responsive', 'Adapt to available width', true),
    bool('description', 'Descriptions', true),
    bool('icons', 'Custom icons'),
  ],
  tabs: [
    num('count', 'Tabs', 4, 1, 20),
    bool('closable', 'Closable', true),
    bool('reorderable', 'Drag to reorder', true),
    select('orientation', 'Orientation', 'horizontal', ['horizontal', 'vertical']),
  ],
  'auto-complete': [
    text('value', 'Initial text', ''),
    text('placeholder', 'Placeholder', 'Search frameworks…'),
    searchable,
    bool('async', 'Asynchronous suggestions'),
    num('count', 'Suggestions', 12, 3, 10000),
    disabled,
  ],
  cascader: [
    searchable,
    bool('multiple', 'Multiple paths'),
    bool('async', 'Load branches asynchronously'),
    bool('changeOnSelect', 'Select parent nodes'),
    disabled,
  ],
  checkbox: [
    text('label', 'Label', 'Keep the team updated'),
    bool('checked', 'Initially checked', true),
    bool('indeterminate', 'Indeterminate'),
    bool('group', 'Checkbox group'),
    disabled,
    json('options', 'Group options', optionData),
  ],
  'check-card-plus': [
    title,
    description,
    bool('multiple', 'Multiple selection'),
    num('max', 'Maximum checked', 2, 1, 4),
    num('min', 'Minimum checked', 0, 0, 3),
    disabled,
  ],
  'color-picker': [
    { key: 'value', label: 'Initial color', type: 'color', initial: '#b93e28' },
    bool('allowAlpha', 'Opacity', true),
    select('format', 'Editor format', 'hex', ['hex', 'rgb', 'hsl', 'hsb']),
    bool('gradient', 'Gradient editor'),
    num('stops', 'Gradient stops', 3, 2, 8),
    disabled,
  ],
  'date-picker': [
    select('mode', 'Picker', 'single', [
      'single',
      'range',
      'multiple',
      'month',
      'year',
      'week',
      'quarter',
      'datetime',
      'datetime-range',
    ]),
    text('value', 'Initial date', '2026-10-24'),
    select('locale', 'Locale', 'en-US', ['en-US', 'id-ID', 'de-DE', 'fr-FR', 'ja-JP']),
    select('timeZone', 'Time zone', 'Asia/Jakarta', [
      'Asia/Jakarta',
      'UTC',
      'America/New_York',
      'Europe/Berlin',
    ]),
    disabled,
  ],
  form: [
    text('submitLabel', 'Submit label', 'Create project'),
    bool('required', 'Required fields', true),
    bool('dynamic', 'Repeatable fields'),
    num('columns', 'Columns', 2, 1, 3),
    bool('scrollToError', 'Focus first error', true),
    disabled,
  ],
  'form-plus': [
    select('mode', 'Form mode', 'standard', [
      'standard',
      'steps',
      'modal',
      'drawer',
      'query',
      'light',
      'login',
    ]),
    text('submitLabel', 'Submit label', 'Save changes'),
    num('columns', 'Columns', 2, 1, 3),
    bool('dependencies', 'Dependent remote field', true),
    bool('dynamic', 'Repeatable fields', true),
    bool('failure', 'Simulate submit failure'),
    disabled,
  ],
  'field-plus': [
    select('type', 'Field type', 'money', [
      'text',
      'textarea',
      'password',
      'number',
      'money',
      'percent',
      'date',
      'datetime',
      'time',
      'select',
      'switch',
      'checkbox',
      'rate',
      'color',
      'date-range',
      'datetime-range',
      'upload',
      'slider',
      'radio',
      'checkbox-group',
      'tree-select',
    ]),
    select('mode', 'Mode', 'edit', ['read', 'edit']),
    text('value', 'Initial value', '1280'),
    text('currency', 'Currency', 'USD'),
    disabled,
  ],
  input: [
    select('type', 'Input type', 'text', ['text', 'password', 'search', 'email', 'url', 'otp']),
    text('value', 'Initial value', ''),
    text('placeholder', 'Placeholder', 'Your next big idea'),
    bool('allowClear', 'Clear action', true),
    bool('showCount', 'Character count', true),
    num('maxLength', 'Maximum length', 80, 1, 500),
    bool('leading', 'Leading icon', true),
    disabled,
  ],
  'input-number': [
    select('mode', 'Number mode', 'number', ['number', 'decimal']),
    text('value', 'Initial value', '24'),
    text('step', 'Step', '0.1'),
    text('min', 'Minimum', '0'),
    text('max', 'Maximum', '100'),
    select('locale', 'Locale', 'en-US', ['en-US', 'de-DE', 'id-ID']),
    disabled,
  ],
  mentions: [
    text('value', 'Initial message', 'Hello @'),
    text('trigger', 'Trigger', '@'),
    bool('async', 'Asynchronous search'),
    disabled,
    json('options', 'People', [
      { value: 'sarah', label: 'Sarah Kim' },
      { value: 'alex', label: 'Alex Morgan' },
      { value: 'maya', label: 'Maya Chen' },
    ]),
  ],
  radio: [
    select('style', 'Presentation', 'standard', ['standard', 'buttons']),
    text('value', 'Initial value', '1'),
    disabled,
    json('options', 'Choices', optionData),
  ],
  rate: [
    num('value', 'Initial rating', 3.5, 0, 10),
    num('count', 'Rating symbols', 5, 1, 10),
    bool('allowHalf', 'Half steps', true),
    bool('allowClear', 'Allow clearing', true),
    select('character', 'Character', 'star', ['star', 'heart', 'number']),
    disabled,
  ],
  select: [
    bool('multiple', 'Multiple selection'),
    bool('creatable', 'Create custom tags'),
    bool('async', 'Remote options'),
    bool('descriptions', 'Descriptions', true),
    num('count', 'Option count', 20, 3, 10000),
    disabled,
  ],
  slider: [
    num('value', 'Initial value', 40, 0, 100),
    bool('range', 'Two handles'),
    num('step', 'Step', 5, 1, 20),
    bool('marks', 'Labeled marks', true),
    bool('tooltip', 'Value tooltip', true),
    vertical,
    disabled,
  ],
  switch: [
    bool('checked', 'Initially enabled', true),
    text('checkedLabel', 'Enabled label', 'On'),
    text('uncheckedLabel', 'Disabled label', 'Off'),
    select('size', 'Size', 'default', ['sm', 'default']),
    disabled,
  ],
  'time-picker': [
    text('value', 'Initial time', '10:30:00'),
    bool('seconds', 'Show seconds', true),
    bool('range', 'Time range'),
    bool('use12Hours', '12-hour clock'),
    num('step', 'Minute step', 5, 1, 30),
    text('min', 'Earliest time', '08:00'),
    text('max', 'Latest time', '20:00'),
    disabled,
  ],
  transfer: [
    num('count', 'Item count', 20, 4, 10000),
    bool('pagination', 'Paginate'),
    num('pageSize', 'Items per page', 5, 2, 50),
    bool('customFilter', 'Prefix search'),
    bool('draggable', 'Drag between lists', true),
    disabled,
  ],
  'tree-select': [
    bool('multiple', 'Multiple selection'),
    searchable,
    bool('async', 'Asynchronous children'),
    bool('virtual', 'Virtual tree'),
    num('maxTags', 'Visible selection labels', 2, 1, 5),
    disabled,
  ],
  upload: [
    text('accept', 'Accepted files', '.png,.jpg,.pdf,.txt'),
    num('maxCount', 'Maximum files', 5, 1, 20),
    num('maxSize', 'Maximum size in MB', 10, 1, 50),
    bool('thumbnails', 'Image thumbnails', true),
    bool('crop', 'Crop images'),
    bool('request', 'Simulated upload', true),
    bool('failure', 'Simulate request failure'),
    bool('paste', 'Paste files', true),
    disabled,
  ],
  avatar: [
    text('initials', 'Fallback', 'SK'),
    num('size', 'Avatar size', 44, 24, 96),
    bool('group', 'Avatar group', true),
    num('count', 'People', 7, 1, 12),
    num('max', 'Visible people', 4, 1, 10),
    bool('image', 'Use illustration'),
  ],
  badge: [
    select('mode', 'Mode', 'count', ['count', 'dot', 'status', 'ribbon']),
    num('count', 'Count', 7, 0, 150),
    num('max', 'Overflow limit', 99, 1, 100),
    bool('showZero', 'Show zero'),
    select('status', 'Status', 'processing', [
      'success',
      'processing',
      'warning',
      'error',
      'default',
    ]),
    text('label', 'Label', 'Workspace'),
  ],
  calendar: [
    select('mode', 'View', 'month', ['compact', 'month', 'year']),
    bool('events', 'Sample events', true),
    text('date', 'Selected date', '2026-10-24'),
  ],
  card: [
    title,
    description,
    bool('cover', 'Cover image', true),
    bool('meta', 'Metadata', true),
    bool('grid', 'Grid sections'),
    bool('loading', 'Loading state'),
    bool('actions', 'Footer actions', true),
  ],
  'card-plus': [
    title,
    description,
    bool('collapsible', 'Collapsible', true),
    bool('collapsed', 'Initially collapsed'),
    bool('tabs', 'Tabbed card'),
    bool('checkable', 'Selectable card'),
    loading,
  ],
  carousel: [
    num('count', 'Slides', 5, 2, 10),
    bool('loop', 'Loop', true),
    bool('autoplay', 'Autoplay'),
    num('interval', 'Autoplay interval ms', 3000, 1000, 10000),
    bool('dots', 'Pagination dots', true),
    vertical,
  ],
  collapse: [
    bool('multiple', 'Multiple open panels'),
    select('variant', 'Treatment', 'bordered', ['bordered', 'ghost', 'borderless']),
    num('count', 'Panels', 3, 1, 8),
    bool('disabled', 'Disable final panel'),
  ],
  descriptions: [
    title,
    num('columns', 'Columns', 2, 1, 4),
    select('layout', 'Label position', 'vertical', ['vertical', 'horizontal']),
    bool('bordered', 'Bordered', true),
  ],
  'descriptions-plus': [
    title,
    bool('remote', 'Remote record'),
    bool('perField', 'Save each field'),
    bool('validate', 'Validate name', true),
    bool('failure', 'Simulate save failure'),
    num('columns', 'Columns', 2, 1, 3),
  ],
  empty: [
    title,
    description,
    select('illustration', 'Illustration', 'inbox', ['inbox', 'search', 'folder', 'cloud']),
    bool('action', 'Show next action', true),
  ],
  image: [
    bool('gallery', 'Image gallery', true),
    bool('error', 'Unavailable image'),
    bool('preview', 'Enable preview', true),
    bool('download', 'Download control', true),
  ],
  list: [
    bool('actions', 'Item actions', true),
    num('count', 'Items', 200, 0, 10000),
    bool('grid', 'Grid layout'),
    bool('virtual', 'Virtual rendering', true),
    bool('infinite', 'Load more on scroll'),
  ],
  'list-plus': [
    bool('infinite', 'Load more on scroll'),
    num('count', 'Items', 30, 0, 10000),
    bool('remote', 'Remote request'),
    bool('virtual', 'Virtual list'),
    bool('grid', 'Grid layout'),
    bool('selection', 'Selection', true),
    num('pageSize', 'Page size', 5, 2, 50),
  ],
  popover: [
    title,
    description,
    select('side', 'Placement', 'bottom', ['top', 'right', 'bottom', 'left']),
    bool('nested', 'Nested overlay'),
    bool('modal', 'Modal focus behavior'),
  ],
  'qr-code': [
    text('value', 'Encoded value', 'https://example.com/ergonui'),
    num('size', 'Code size', 150, 80, 260),
    select('level', 'Error correction', 'M', ['L', 'M', 'Q', 'H']),
    select('status', 'Status', 'active', ['active', 'loading', 'expired', 'scanned']),
    bool('icon', 'Center icon'),
    select('format', 'Download format', 'svg', ['svg', 'png']),
  ],
  segmented: [
    json('options', 'Choices', optionData),
    text('value', 'Initial choice', '0'),
    vertical,
    disabled,
  ],
  statistic: [
    title,
    num('value', 'Value', 24680, -1000000, 1000000),
    num('precision', 'Decimal places', 2, 0, 6),
    text('prefix', 'Prefix', '$'),
    text('suffix', 'Suffix', ''),
    num('trend', 'Trend', 12.8, -100, 100),
    bool('animated', 'Animate count'),
    bool('countdown', 'Countdown'),
    num('seconds', 'Countdown duration', 120, 10, 3600),
  ],
  table: [
    select('rowMode', 'Row content', 'Flat rows', [
      'Flat rows',
      'Nested rows',
      'Row details',
      'Nested table',
    ]),
    num('childCount', 'Children per parent', 2, 1, 5),
    num('childLevels', 'Child levels', 2, 1, 2),
    bool('expandFirst', 'Initially expand first row', true),
    num('rows', 'Rows', 64, 1, 100000),
    num('columns', 'Data columns', 6, 3, 120),
    bool('virtual', 'Virtual rows'),
    bool('virtualColumns', 'Virtual columns'),
    bool('selection', 'Row selection', true),
    bool('editing', 'Inline editing', true),
    bool('reorder', 'Reorder rows'),
    bool('spans', 'Merged cells'),
    bool('grouped', 'Grouped headers'),
    bool('summary', 'Summary', true),
    select('density', 'Row density', 'comfortable', ['comfortable', 'compact']),
    loading,
    bool('error', 'Error state'),
  ],
  'table-plus': [
    select('rowMode', 'Row content', 'Flat rows', [
      'Flat rows',
      'Nested rows',
      'Row details',
      'Nested table',
    ]),
    num('childCount', 'Children per parent', 2, 1, 5),
    num('childLevels', 'Child levels', 2, 1, 2),
    bool('expandFirst', 'Initially expand first row', true),
    bool('editing', 'Inline editing', true),
    num('rows', 'Rows', 100, 1, 100000),
    bool('remote', 'Server request'),
    bool('virtual', 'Virtual rows'),
    bool('query', 'Schema search builder', true),
    bool('views', 'Saved views', true),
    bool('batch', 'Batch operations', true),
    bool('selection', 'Cross-page selection', true),
    loading,
    bool('error', 'Fail requests'),
  ],
  'editable-table-plus': [
    num('rows', 'Rows', 5, 1, 100),
    bool('transactional', 'Save/cancel transactions', true),
    bool('batch', 'Edit selected rows together', true),
    bool('optimistic', 'Optimistic save', true),
    bool('failure', 'Simulate save failure'),
    bool('validate', 'Validate names', true),
  ],
  tag: [
    text('label', 'Text', 'Design'),
    select('color', 'Color', 'coral', ['neutral', 'coral', 'green', 'blue', 'purple', 'amber']),
    bool('closable', 'Closable', true),
    bool('selectable', 'Selectable'),
    bool('iconOnly', 'Icon only'),
  ],
  timeline: [
    select('layout', 'Layout', 'vertical', ['vertical', 'horizontal', 'alternate']),
    bool('reverse', 'Reverse order'),
    num('count', 'Milestones', 4, 1, 8),
    bool('timestamps', 'Show time', true),
  ],
  tooltip: [
    text('content', 'Content', 'A helpful detail, where you need it.'),
    select('side', 'Placement', 'top', ['top', 'right', 'bottom', 'left']),
    num('delay', 'Open delay ms', 300, 0, 1200),
    bool('touch', 'Touch trigger', true),
  ],
  tour: [
    num('steps', 'Steps', 3, 1, 5),
    bool('targets', 'Anchor to targets', true),
    bool('crossRoute', 'Navigate between steps'),
    select('placement', 'Placement', 'bottom', ['top', 'right', 'bottom', 'left']),
  ],
  tree: [
    bool('checkable', 'Checkbox selection', true),
    bool('virtual', 'Virtual rows'),
    num('count', 'Extra leaf nodes', 0, 0, 10000),
    bool('async', 'Async children'),
    bool('draggable', 'Drag and drop', true),
  ],
  alert: [
    title,
    description,
    select('variant', 'Status', 'info', ['info', 'success', 'warning', 'error']),
    bool('closable', 'Dismissible', true),
    bool('banner', 'Banner'),
    bool('rolling', 'Rotating messages'),
  ],
  drawer: [
    title,
    description,
    select('side', 'Placement', 'right', ['top', 'right', 'bottom', 'left']),
    bool('nested', 'Nested drawer'),
    bool('push', 'Push content'),
  ],
  message: [
    select('status', 'Message type', 'success', ['success', 'error', 'info', 'warning', 'promise']),
    text('content', 'Message', 'Your work is saved.'),
    num('duration', 'Duration ms', 3500, 500, 10000),
    bool('scoped', 'Scoped instance'),
  ],
  modal: [
    title,
    description,
    bool('draggable', 'Draggable', true),
    bool('resizable', 'Resizable', true),
    bool('staticConfirm', 'Static confirmation helper'),
    bool('nested', 'Nested dialog'),
  ],
  notification: [
    title,
    description,
    select('position', 'Placement', 'bottom-right', [
      'top-left',
      'top-center',
      'top-right',
      'bottom-left',
      'bottom-center',
      'bottom-right',
    ]),
    num('visible', 'Visible notifications', 3, 1, 8),
    bool('expand', 'Expand stack', true),
    bool('action', 'Action button', true),
  ],
  popconfirm: [
    title,
    description,
    bool('destructive', 'Destructive'),
    select('side', 'Placement', 'top', ['top', 'right', 'bottom', 'left']),
    bool('async', 'Async confirmation'),
  ],
  progress: [
    num('value', 'Progress', 64, 0, 100),
    select('type', 'Presentation', 'line', ['line', 'circle', 'steps', 'dashboard']),
    select('status', 'Status', 'normal', ['normal', 'success', 'error', 'active']),
    num('success', 'Success portion', 25, 0, 100),
    num('steps', 'Segments', 8, 3, 20),
  ],
  result: [
    title,
    description,
    select('status', 'Result', 'success', [
      'success',
      'error',
      'info',
      'warning',
      '403',
      '404',
      '500',
    ]),
    bool('action', 'Show action', true),
  ],
  skeleton: [
    select('type', 'Shape', 'card', ['card', 'avatar', 'button', 'input', 'image', 'text']),
    select('animation', 'Animation', 'wave', ['wave', 'pulse']),
    bool('animated', 'Animate', true),
    num('rows', 'Text rows', 4, 1, 10),
  ],
  'skeleton-plus': [
    select('type', 'Layout', 'dashboard', ['dashboard', 'list', 'form', 'table', 'chart']),
    select('animation', 'Animation', 'wave', ['wave', 'pulse']),
    num('rows', 'Rows', 5, 1, 12),
    bool('animated', 'Animate', true),
  ],
  spin: [
    bool('loading', 'Initially loading', true),
    num('delay', 'Delay ms', 250, 0, 2000),
    num('minimum', 'Minimum display ms', 600, 0, 3000),
    text('label', 'Loading message', 'Preparing your workspace'),
  ],
  watermark: [
    text('text', 'Signature', 'ERGONUI'),
    bool('image', 'Image watermark'),
    num('opacity', 'Opacity %', 12, 2, 60),
    bool('protect', 'Restore removed overlay', true),
  ],
  affix: [
    num('offset', 'Offset', 8, 0, 100),
    bool('bottom', 'Stick to bottom'),
    bool('target', 'Use scroll container', true),
  ],
  app: [
    text('label', 'Message', 'Your application, configured.'),
    bool('scoped', 'Scoped overlays', true),
  ],
  'border-beam': [
    title,
    description,
    num('duration', 'Travel time in seconds', 8, 2, 30),
    { key: 'beamColor', label: 'Beam color', type: 'color', initial: '#b93e28' },
    num('width', 'Border width', 2, 1, 6),
  ],
  'config-provider': [
    { key: 'accent', label: 'Accent', type: 'color', initial: '#4f8a6c' },
    num('radius', 'Radius', 12, 0, 24),
    select('locale', 'Locale', 'en-US', ['en-US', 'id-ID', 'de-DE', 'fr-FR', 'ja-JP']),
    bool('portal', 'Scoped overlay', true),
  ],
  util: [
    num('debounce', 'Debounce ms', 300, 0, 1500),
    text('value', 'Initial text', ''),
    bool('breakpoints', 'Live breakpoint map', true),
  ],
}
for (const id of [...chartIds, ...advancedChartIds]) {
  controls[id] = [
    text(
      'title',
      'Title',
      advancedChartTitles[id] ??
        (id === 'chart'
          ? 'Revenue & targets'
          : id === 'gauge-chart'
            ? 'Quarterly goal'
            : id === 'heatmap-chart'
              ? 'Weekly activity'
              : id === 'radar-chart'
                ? 'Team strengths'
                : id === 'pie-chart'
                  ? 'Traffic sources'
                  : id === 'scatter-chart'
                    ? 'Project performance'
                    : 'Revenue overview'),
    ),
    text('description', 'Description', 'Sample data. Every detail is yours to shape.'),
    num(
      'height',
      'Chart height',
      id === 'candlestick-chart' ? 420 : id === 'calendar-heatmap-chart' ? 220 : 320,
      180,
      900,
    ),
    select('renderer', 'Renderer', 'svg', ['svg', 'canvas']),
    select('theme', 'Chart theme', 'auto', ['auto', 'light', 'dark']),
    bool('animated', 'Animate', true),
    bool('showTooltip', 'Tooltips', true),
    ...(!['map-chart', 'boxplot-chart', 'calendar-heatmap-chart'].includes(id)
      ? [json('palette', 'Custom palette', [])]
      : []),
    bool('showDataTable', 'Data table', true),
    ...(![
      'heatmap-chart',
      'gauge-chart',
      'map-chart',
      'boxplot-chart',
      'calendar-heatmap-chart',
      'sankey-chart',
    ].includes(id)
      ? [bool('showLegend', 'Legend', true)]
      : []),
    bool('loading', 'Loading'),
    bool('empty', 'Empty data'),
    bool('error', 'Error state'),
    ...(['map-chart', 'calendar-heatmap-chart'].includes(id)
      ? [
          json(
            'colors',
            'Color scale',
            id === 'map-chart'
              ? ['#dcece4', '#72b7a1', '#146c51']
              : ['#f0f2ed', '#b3d4bd', '#589c76', '#216645'],
          ),
          num('min', 'Color minimum', 0, -10000, 10000),
          bool('autoMax', 'Automatic color maximum', true),
          num('max', 'Color maximum', 100, -10000, 10000),
        ]
      : []),
    ...(id === 'chart'
      ? [json('option', 'ECharts option', customChartOption)]
      : id === 'gauge-chart'
        ? [
            num('value', 'Value', 72, 0, 200),
            num('max', 'Maximum', 100, 1, 200),
            text('unit', 'Unit', '%'),
            bool('showPointer', 'Show pointer'),
          ]
        : [json('data', 'Data', advancedChartData[id] ?? chartData[id])]),
    ...(id === 'map-chart'
      ? [
          text('geoJSONURL', 'GeoJSON URL', '/maps/world.geo.json'),
          text('nameProperty', 'Region-name property', 'name'),
          select('roam', 'Map navigation', 'pan-and-zoom', ['pan-and-zoom', 'pan', 'zoom', 'none']),
          select('selectedMode', 'Selection mode', 'single', ['single', 'multiple', 'none']),
          bool('showLabels', 'Region labels'),
          bool('showSelectionControl', 'Keyboard selection control', true),
          bool('showNavigation', 'Navigation controls', true),
          bool('showVisualMap', 'Color scale', true),
        ]
      : []),
    ...(id === 'boxplot-chart'
      ? [
          bool('horizontal', 'Horizontal'),
          bool('showOutliers', 'Show outliers', true),
          { key: 'boxColor', label: 'Box outline', type: 'color', initial: '#b93e28' } as Control,
          {
            key: 'outlierColor',
            label: 'Outlier color',
            type: 'color',
            initial: '#5579bd',
          } as Control,
          bool('zoom', 'Data zoom'),
        ]
      : []),
    ...(id === 'calendar-heatmap-chart'
      ? [
          text('range', 'Calendar range (year, month, or start,end)', '2026'),
          select('orientation', 'Orientation', 'horizontal', ['horizontal', 'vertical']),
          select('firstDay', 'First weekday (0 = Sunday)', '1', [
            '0',
            '1',
            '2',
            '3',
            '4',
            '5',
            '6',
          ]),
          num('minimumCellSize', 'Minimum cell size', 12, 8, 30),
          bool('showDayLabels', 'Weekday labels', true),
          bool('showMonthLabels', 'Month labels', true),
          bool('showVisualMap', 'Color scale', true),
        ]
      : []),
    ...(id === 'combo-chart'
      ? [
          json('series', 'Series', comboSeries),
          json('axes', 'Value axes', comboAxes),
          bool('zoom', 'Data zoom'),
          bool('showGrid', 'Grid lines', true),
          bool('showLabels', 'Data labels'),
        ]
      : []),
    ...(id === 'sankey-chart'
      ? [
          json('links', 'Links', sankeyLinks),
          select('orientation', 'Orientation', 'horizontal', ['horizontal', 'vertical']),
          select('nodeAlign', 'Node alignment', 'justify', ['left', 'right', 'justify']),
          num('nodeWidth', 'Node width', 18, 8, 40),
          num('nodeGap', 'Node gap', 14, 4, 40),
          bool('draggable', 'Drag nodes', true),
          bool('showLabels', 'Node labels', true),
        ]
      : []),
    ...(id === 'candlestick-chart'
      ? ([
          json('movingAverages', 'Moving-average periods', [5, 10, 20]),
          bool('showVolume', 'Volume panel', true),
          bool('zoom', 'Linked data zoom', true),
          bool('brush', 'Brush selection', true),
          { key: 'upColor', label: 'Rising candle', type: 'color', initial: '#16956d' },
          { key: 'downColor', label: 'Falling candle', type: 'color', initial: '#d95454' },
        ] as Control[])
      : []),
    ...(['line-chart', 'area-chart', 'bar-chart'].includes(id)
      ? [
          json('series', 'Series', chartSeries),
          bool('stacked', 'Stack series'),
          bool('horizontal', 'Horizontal'),
          bool('smooth', 'Smooth curves', true),
          bool('showGrid', 'Grid lines', true),
          bool('showLabels', 'Data labels'),
          bool('zoom', 'Data zoom'),
        ]
      : []),
    ...(id === 'pie-chart'
      ? [
          bool('donut', 'Donut', true),
          bool('rose', 'Rose layout'),
          bool('showLabels', 'Data labels'),
        ]
      : []),
    ...(id === 'scatter-chart'
      ? [bool('showGrid', 'Grid lines', true), bool('zoom', 'Data zoom')]
      : []),
    ...(id === 'radar-chart'
      ? [
          json('indicators', 'Indicators', radarIndicators),
          select('shape', 'Shape', 'polygon', ['polygon', 'circle']),
          bool('filled', 'Filled areas', true),
        ]
      : []),
    ...(id === 'heatmap-chart'
      ? [
          text('xCategories', 'X categories', 'Mon,Tue,Wed,Thu,Fri'),
          text('yCategories', 'Y categories', 'Morning,Afternoon,Evening'),
          bool('showLabels', 'Data labels', true),
        ]
      : []),
  ]
}
export interface PlaygroundSpec {
  id: string
  controls: Control[]
  presets: { name: string; values: Config }[]
}
Object.assign(controls, expansionControls)
Object.assign(controls, productControls)
Object.assign(controls, compositionControls)
export const playgrounds: Record<string, PlaygroundSpec> = Object.fromEntries(
  components.map((component) => {
    const fields = controls[component.id]
    if (!fields) throw new Error(`Missing playground controls: ${component.id}`)
    const defaults = Object.fromEntries(fields.map((field) => [field.key, field.initial]))
    return [
      component.id,
      {
        id: component.id,
        controls: fields,
        presets: [
          { name: 'Default', values: defaults },
          ...(component.id === 'markdown-editor'
            ? [
                {
                  name: 'Sequence diagram',
                  values: { ...defaults, content: sequenceMarkdownDemo },
                },
                { name: 'Preview only', values: { ...defaults, mode: 'preview' } },
                { name: 'Write only', values: { ...defaults, mode: 'edit' } },
                {
                  name: 'Plain Markdown',
                  values: {
                    ...defaults,
                    content:
                      '# A fresh page\n\nWrite **something meaningful**.\n\n- One clear idea\n- A little room to think',
                  },
                },
                { name: 'Read only', values: { ...defaults, readOnly: true } },
                { name: 'Disabled', values: { ...defaults, disabled: true } },
                {
                  name: 'Diagram syntax error',
                  values: {
                    ...defaults,
                    content: '# Work in progress\n\n```mermaid\nflowchart LR\nA[Unclosed node\n```',
                  },
                },
                { name: 'Mermaid as source', values: { ...defaults, mermaid: false } },
                { name: 'Upload failure', values: { ...defaults, uploadFailure: true } },
              ]
            : []),
          ...(component.id === 'quotes'
            ? [
                {
                  name: 'Editorial block',
                  values: { ...defaults, variant: 'bordered', serif: true, avatar: false },
                },
                { name: 'Soft testimonial', values: { ...defaults, variant: 'soft' } },
                {
                  name: 'Centered quote',
                  values: {
                    ...defaults,
                    variant: 'plain',
                    align: 'center',
                    size: 'lg',
                    serif: true,
                    mark: 'curly',
                  },
                },
                { name: 'Inline quote', values: { ...defaults, format: 'inline' } },
                {
                  name: 'Pull quote',
                  values: { ...defaults, format: 'pull', serif: true, size: 'lg', mark: 'none' },
                },
                {
                  name: 'Text only',
                  values: { ...defaults, attribution: false, mark: 'none', variant: 'bordered' },
                },
                {
                  name: 'Multiple paragraphs',
                  values: {
                    ...defaults,
                    content:
                      'Good interfaces make room for people, not the other way around.\n\nThe details should make the next step feel natural, even when the work is complex.',
                  },
                },
                {
                  name: 'Long attribution',
                  values: {
                    ...defaults,
                    author: 'The ErgonUI design and engineering team',
                    role: 'A collaborative practice for more comfortable digital experiences',
                    source: 'Notes on designing thoughtful, adaptable interfaces',
                  },
                },
              ]
            : []),
          ...(component.id === 'switch'
            ? [
                {
                  name: 'Plain switch',
                  values: { ...defaults, checkedLabel: '', uncheckedLabel: '' },
                },
                { name: 'Small switch', values: { ...defaults, size: 'sm' } },
                {
                  name: 'Unequal labels',
                  values: { ...defaults, checkedLabel: 'Enabled', uncheckedLabel: 'Turned off' },
                },
                { name: 'Off', values: { ...defaults, checked: false } },
                { name: 'Disabled switch', values: { ...defaults, disabled: true } },
              ]
            : []),
          ...(compositionPresets[component.id] ?? []).map((preset) => ({
            name: preset.name,
            values: { ...defaults, ...preset.values },
          })),
          ...(component.id === 'card-stack'
            ? [
                { name: 'Fanned deck', values: { ...defaults, rotation: 5, offset: 20 } },
                { name: 'Cycle left', values: { ...defaults, direction: 'left' } },
                { name: 'Controlled order', values: { ...defaults, controlled: true } },
                { name: 'Inner actions', values: { ...defaults, innerAction: true } },
                {
                  name: 'Single card',
                  values: { ...defaults, data: JSON.stringify(cardStackData.slice(0, 1)) },
                },
                { name: 'Empty', values: { ...defaults, data: '[]' } },
                { name: 'No motion', values: { ...defaults, motion: 'none' } },
              ]
            : []),
          ...(component.id === 'floating-chatbot'
            ? [
                { name: 'SVG mascot', values: { ...defaults, launcherContent: 'SVG mascot' } },
                {
                  name: 'Typewriter greeting',
                  values: {
                    ...defaults,
                    greetingAnimation: 'typewriter',
                  },
                },
                {
                  name: 'GIF state animations',
                  values: { ...defaults, launcherContent: 'GIF mascot' },
                },
                { name: 'Open conversation', values: { ...defaults, open: true } },
                {
                  name: 'Custom launcher',
                  values: { ...defaults, launcherContent: 'Custom component' },
                },
                {
                  name: 'Plain button',
                  values: { ...defaults, launcherContent: 'Button', launcherSize: 56 },
                },
                { name: 'Manual yes state', values: { ...defaults, launcherState: 'yes' } },
                { name: 'Manual no state', values: { ...defaults, launcherState: 'no' } },
                { name: 'Manual warning state', values: { ...defaults, launcherState: 'warning' } },
                {
                  name: 'State fallback',
                  values: { ...defaults, launcherState: 'warning', warningState: false },
                },
                { name: 'Retry an error', values: { ...defaults, open: true, failure: true } },
                {
                  name: 'Connect your service',
                  values: { ...defaults, open: true, connected: false },
                },
              ]
            : []),
          ...(component.id === 'header'
            ? [
                { name: 'Mega menu', values: { ...defaults, menu: 'products', collapseAt: 640 } },
                {
                  name: 'Mobile navigation',
                  values: { ...defaults, collapseAt: 2400, mobileOpen: true },
                },
                { name: 'Floating', values: { ...defaults, variant: 'floating', _radius: 16 } },
                { name: 'Glass', values: { ...defaults, variant: 'glass' } },
                { name: 'Signed in', values: { ...defaults, actions: 'account' } },
              ]
            : []),
          ...(component.category === 'Chart'
            ? [
                { name: 'Loading', values: { ...defaults, loading: true } },
                { name: 'Empty', values: { ...defaults, empty: true } },
                { name: 'Error', values: { ...defaults, error: true } },
                { name: 'Dark', values: { ...defaults, theme: 'dark' } },
                { name: 'Canvas renderer', values: { ...defaults, renderer: 'canvas' } },
              ]
            : []),
          ...(['button', 'card', 'card-plus'].includes(component.id)
            ? [{ name: 'Loading', values: { ...defaults, loading: true } }]
            : []),
          ...(component.id === 'badge'
            ? [
                {
                  name: 'Processing',
                  values: { ...defaults, mode: 'status', status: 'processing' },
                },
              ]
            : []),
          ...(component.id === 'progress'
            ? [{ name: 'Active', values: { ...defaults, type: 'line', status: 'active' } }]
            : []),
          ...(component.id === 'device'
            ? [
                {
                  name: 'Phone landscape',
                  values: { ...defaults, device: 'phone', orientation: 'landscape' },
                },
                {
                  name: 'Tablet portrait',
                  values: {
                    ...defaults,
                    device: 'tablet',
                    orientation: 'portrait',
                    finish: 'silver',
                  },
                },
                {
                  name: 'Tablet landscape',
                  values: {
                    ...defaults,
                    device: 'tablet',
                    orientation: 'landscape',
                    finish: 'titanium',
                  },
                },
                {
                  name: 'Desktop browser',
                  values: {
                    ...defaults,
                    device: 'desktop',
                    orientation: 'landscape',
                    chrome: 'browser',
                    finish: 'silver',
                  },
                },
                {
                  name: 'Desktop portrait',
                  values: {
                    ...defaults,
                    device: 'desktop',
                    orientation: 'portrait',
                    chrome: 'browser',
                  },
                },
                {
                  name: 'Iframe preview',
                  values: {
                    ...defaults,
                    device: 'desktop',
                    orientation: 'landscape',
                    chrome: 'browser',
                    preview: 'iframe',
                  },
                },
                {
                  name: '390×844 phone',
                  values: {
                    ...defaults,
                    device: 'phone',
                    orientation: 'portrait',
                    width: 390,
                    height: 844,
                  },
                },
                {
                  name: '1440×900 desktop',
                  values: {
                    ...defaults,
                    device: 'desktop',
                    orientation: 'landscape',
                    chrome: 'browser',
                    width: 1440,
                    height: 900,
                  },
                },
              ]
            : []),
          ...(component.id === 'deck'
            ? [
                { name: 'Stacked', values: { ...defaults, variant: 'stack' } },
                {
                  name: 'Flashcards',
                  values: {
                    ...defaults,
                    variant: 'stack',
                    flippable: true,
                    leftLabel: 'Again',
                    rightLabel: 'Got it',
                  },
                },
                { name: 'Looping', values: { ...defaults, loop: true } },
                { name: 'Gesture only', values: { ...defaults, showControls: false } },
              ]
            : []),
          ...(component.id === 'rich-text-editor'
            ? [
                { name: 'Blank document', values: { ...defaults, initialHTML: '<p></p>' } },
                { name: 'Read only', values: { ...defaults, readOnly: true } },
                { name: 'Upload failure', values: { ...defaults, failure: true } },
                { name: 'Custom storage', values: { ...defaults, uploadMode: 'Custom endpoint' } },
              ]
            : []),
          ...(['table', 'table-plus'].includes(component.id)
            ? (['Nested rows', 'Row details', 'Nested table'] as const).map((rowMode) => ({
                name: rowMode,
                values: {
                  ...defaults,
                  rowMode,
                  rows: 4,
                  childCount: 2,
                  childLevels: 2,
                  expandFirst: true,
                  editing: true,
                  virtual: false,
                  ...(component.id === 'table'
                    ? { spans: false }
                    : { query: false, views: false, batch: false }),
                },
              }))
            : []),
          {
            name: 'Showcase',
            values: {
              ...defaults,
              ...Object.fromEntries(
                fields
                  .filter((field) => field.type === 'boolean')
                  .map((field) => [
                    field.key,
                    (component.id === 'spin' && field.key === 'loading') ||
                      ![
                        'disabled',
                        'loading',
                        'empty',
                        'error',
                        'failure',
                        'collapsed',
                        'readOnly',
                        'disabledAction',
                        ...(component.id === 'approval-request' ? ['expired', 'reject'] : []),
                      ].includes(field.key),
                  ]),
              ),
            },
          },
          { name: 'Compact', values: { ...defaults, _density: 'compact', _radius: 4 } },
          { name: 'Expressive', values: { ...defaults, _accent: '#6976c5', _radius: 16 } },
        ],
      },
    ]
  }),
)
export function defaultConfig(id: string): Config {
  return {
    ...playgrounds[id].presets[0].values,
    _density: 'comfortable',
    _direction: 'ltr',
    _radius: 10,
    _accent: '#b93e28',
  }
}
export function parseData<T>(config: Config, key: string, fallback: T): T {
  try {
    const parsed = JSON.parse(String(config[key]))
    return (Array.isArray(fallback) && !Array.isArray(parsed) ? fallback : parsed) as T
  } catch {
    return fallback
  }
}

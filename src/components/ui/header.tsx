import * as React from 'react'
import { NavigationMenu, Slot } from 'radix-ui'
import { ChevronDown, Globe, Menu } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { useUIConfig } from '@/components/ui/config-provider'
import { useControllableState } from '@/components/ui/util'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from '@/components/ui/dropdown-menu'
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from '@/components/ui/sheet'

export interface HeaderLinkItem {
  id: string
  label: string
  href: string
  description?: string
  icon?: React.ReactNode
  badge?: React.ReactNode
  active?: boolean
  disabled?: boolean
  target?: React.HTMLAttributeAnchorTarget
  rel?: string
}
export interface HeaderMenuGroupData {
  id: string
  label?: string
  links: readonly HeaderLinkItem[]
}
export interface HeaderMenuItem {
  id: string
  label: string
  groups: readonly HeaderMenuGroupData[]
  featured?: React.ReactNode
  disabled?: boolean
}
export type HeaderNavItem = HeaderLinkItem | HeaderMenuItem
export interface HeaderProps extends React.ComponentProps<'header'> {
  items?: readonly HeaderNavItem[]
  brand?: React.ReactNode
  brandHref?: string
  actions?: React.ReactNode
  mobileActions?: React.ReactNode
  navigationLabel?: string
  variant?: 'solid' | 'glass' | 'floating'
  size?: 'sm' | 'default' | 'lg'
  sticky?: boolean
  maxContentWidth?: React.CSSProperties['maxWidth']
  /** Collapse according to available content width, including embedded previews. */
  collapseAt?: number
  activation?: 'hover' | 'click'
  hoverDelay?: number
  menuValue?: string
  defaultMenuValue?: string
  onMenuValueChange?: (value: string) => void
  mobileOpen?: boolean
  defaultMobileOpen?: boolean
  onMobileOpenChange?: (open: boolean) => void
  onNavigate?: (item: HeaderLinkItem, event: React.MouseEvent<HTMLAnchorElement>) => void
  /** Return a single link element; its ref, click handlers and classes must reach the anchor. */
  renderLink?: (item: HeaderLinkItem, children: React.ReactNode) => React.ReactElement
}
interface HeaderContext {
  items: readonly HeaderNavItem[]
  compact: boolean
  direction: 'ltr' | 'rtl'
  activation: 'hover' | 'click'
  hoverDelay: number
  label: string
  issue?: string
  closeMobile: () => void
  onNavigate?: HeaderProps['onNavigate']
  renderLink?: HeaderProps['renderLink']
}
const Context = React.createContext<HeaderContext | null>(null)
function useHeader() {
  const context = React.useContext(Context)
  if (!context) throw new Error('Header parts must be used inside Header.')
  return context
}
/** Validates the bounded, shallow navigation model; labels and IDs are application supplied. */
export function validateHeaderItems(items: readonly HeaderNavItem[]): string | undefined {
  if (!Array.isArray(items) || items.length > 30) return 'Provide at most 30 navigation items.'
  const ids = new Set<string>()
  let count = 0
  const identify = (item: { id: string; label?: string }) => {
    if (!item || typeof item.id !== 'string' || !item.id.trim() || ids.has(item.id)) return false
    ids.add(item.id)
    return ++count <= 1000
  }
  const link = (item: HeaderLinkItem) =>
    identify(item) &&
    typeof item.label === 'string' &&
    !!item.label.trim() &&
    typeof item.href === 'string' &&
    !!item.href.trim() &&
    (item.description === undefined || typeof item.description === 'string')
  for (const item of items) {
    if (!item || typeof item.label !== 'string' || !item.label.trim())
      return 'Navigation items need labels.'
    if ('groups' in item) {
      if (
        !identify(item) ||
        !Array.isArray(item.groups) ||
        !item.groups.length ||
        item.groups.length > 6
      )
        return 'Menus need unique IDs and one to six groups.'
      for (const group of item.groups) {
        if (
          !identify(group) ||
          (group.label !== undefined && typeof group.label !== 'string') ||
          !Array.isArray(group.links) ||
          !group.links.every(link)
        )
          return 'Groups and links need unique IDs; links also need labels and destinations.'
      }
    } else if (!link(item)) return 'Links need unique IDs, labels and destinations.'
  }
}
/** Responsive site header with composable branding, wide navigation panels, actions and a focus-managed mobile sheet. */
export function Header({
  items = [],
  brand,
  brandHref = '/',
  actions,
  mobileActions,
  navigationLabel = 'Main navigation',
  variant = 'solid',
  size = 'default',
  sticky = false,
  maxContentWidth = '80rem',
  collapseAt = 960,
  activation = 'hover',
  hoverDelay = 160,
  menuValue,
  defaultMenuValue,
  onMenuValueChange,
  mobileOpen,
  defaultMobileOpen = false,
  onMobileOpenChange,
  onNavigate,
  renderLink,
  children,
  className,
  style,
  ...props
}: HeaderProps) {
  const config = useUIConfig(),
    direction = props.dir === 'rtl' || props.dir === 'ltr' ? props.dir : config.direction
  const [open, setOpen] = useControllableState({
      value: mobileOpen,
      defaultValue: defaultMobileOpen,
      onChange: onMobileOpenChange,
    }),
    [compact, setCompact] = React.useState(false),
    bar = React.useRef<HTMLDivElement>(null),
    threshold = Number.isFinite(collapseAt) ? Math.max(320, Math.min(2400, collapseAt)) : 960,
    issue = React.useMemo(() => validateHeaderItems(items), [items])
  React.useLayoutEffect(() => {
    const element = bar.current
    if (!element) return
    const update = () => {
      const narrow = element.getBoundingClientRect().width < threshold
      setCompact(narrow)
      if (!narrow && open) setOpen(false)
    }
    update()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update)
      return () => window.removeEventListener('resize', update)
    }
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [threshold, open, setOpen])
  return (
    <Context.Provider
      value={{
        items,
        compact,
        direction,
        activation,
        hoverDelay: Number.isFinite(hoverDelay) ? Math.max(0, Math.min(1000, hoverDelay)) : 160,
        label: navigationLabel,
        issue,
        closeMobile: () => setOpen(false),
        onNavigate,
        renderLink,
      }}
    >
      <Sheet open={open} onOpenChange={setOpen}>
        <header
          {...props}
          dir={direction}
          data-slot="header"
          data-compact={compact}
          data-variant={variant}
          className={cn(
            'relative z-40 w-full border-b bg-background text-foreground',
            variant === 'glass' && 'bg-background/85 backdrop-blur-xl',
            variant === 'floating' && 'mx-auto w-[calc(100%-2rem)] rounded-2xl border shadow-sm',
            sticky && 'sticky top-0',
            sticky && variant === 'floating' && 'top-4',
            className,
          )}
          style={
            {
              '--header-content-width':
                typeof maxContentWidth === 'number' ? `${maxContentWidth}px` : maxContentWidth,
              ...style,
            } as React.CSSProperties
          }
        >
          <div
            ref={bar}
            data-slot="header-bar"
            className={cn(
              'mx-auto flex w-full max-w-[var(--header-content-width)] items-center gap-4 px-4 sm:px-6',
              size === 'sm' ? 'min-h-14' : size === 'lg' ? 'min-h-20' : 'min-h-16',
            )}
          >
            {children ?? (
              <>
                {brand && <HeaderBrand href={brandHref}>{brand}</HeaderBrand>}
                <HeaderNavigation
                  value={menuValue}
                  defaultValue={defaultMenuValue}
                  onValueChange={onMenuValueChange}
                />
                <HeaderActions>{actions}</HeaderActions>
                {items.length > 0 && <HeaderMobileTrigger />}
                <HeaderMobileContent>{mobileActions ?? actions}</HeaderMobileContent>
              </>
            )}
          </div>
        </header>
      </Sheet>
    </Context.Provider>
  )
}
export function HeaderBrand({
  asChild = false,
  className,
  ...props
}: React.ComponentProps<'a'> & { asChild?: boolean }) {
  const Component = asChild ? Slot.Root : 'a'
  return (
    <Component
      data-slot="header-brand"
      className={cn(
        'inline-flex max-w-[60%] shrink-0 items-center gap-2.5 overflow-hidden rounded-md text-xl font-semibold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-7 [&_svg]:shrink-0',
        className,
      )}
      {...props}
    />
  )
}
export function HeaderLink({
  asChild = false,
  className,
  ...props
}: React.ComponentProps<'a'> & { asChild?: boolean }) {
  const Component = asChild ? Slot.Root : 'a'
  return (
    <Component
      data-slot="header-link"
      className={cn(
        'rounded-lg text-sm outline-none transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:text-primary',
        className,
      )}
      {...props}
    />
  )
}
export function HeaderActions({
  showOnMobile = false,
  className,
  ...props
}: React.ComponentProps<'div'> & { showOnMobile?: boolean }) {
  const { compact } = useHeader()
  return (
    <div
      data-slot="header-actions"
      hidden={compact && !showOnMobile}
      className={cn('ms-auto flex shrink-0 items-center gap-2 [hidden]:hidden', className)}
      {...props}
    />
  )
}
/** Register links in hand-composed desktop panels for Radix arrow-key navigation. */
export function HeaderMenuLink({
  active,
  ...props
}: React.ComponentProps<typeof HeaderLink> & { active?: boolean }) {
  return (
    <NavigationMenu.Link asChild active={active}>
      <HeaderLink aria-current={active ? 'page' : undefined} {...props} />
    </NavigationMenu.Link>
  )
}
export function HeaderMenuGroup({
  label,
  className,
  children,
  ...props
}: React.ComponentProps<'div'> & { label?: string }) {
  return (
    <div {...props} className={cn('min-w-0 space-y-2', className)}>
      {label && (
        <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </p>
      )}
      <div className="space-y-1">{children}</div>
    </div>
  )
}
function NavigationLink({
  item,
  mobile = false,
  card = false,
  afterSelect,
}: {
  item: HeaderLinkItem
  mobile?: boolean
  card?: boolean
  afterSelect?: () => void
}) {
  const c = useHeader()
  const body = (
    <>
      {item.icon && (
        <span
          aria-hidden
          className={cn(
            'shrink-0 text-primary [&_svg]:size-5',
            card && 'mt-0.5 rounded-lg bg-primary/8 p-2',
          )}
        >
          {item.icon}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2 font-medium">
          {item.label}
          {item.badge && (
            <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] leading-none text-primary">
              {item.badge}
            </span>
          )}
        </span>
        {card && item.description && (
          <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
            {item.description}
          </span>
        )}
      </span>
    </>
  )
  const classes = cn(
    'flex items-center gap-3 px-3 py-2.5',
    card && 'items-start',
    item.active && 'bg-primary/8 text-primary',
  )
  if (item.disabled)
    return (
      <span
        role="link"
        aria-disabled="true"
        className={cn(classes, 'cursor-not-allowed rounded-lg opacity-40')}
      >
        {body}
      </span>
    )
  const link = (
    <HeaderLink
      asChild
      className={classes}
      aria-current={item.active ? 'page' : undefined}
      onClick={(event) => {
        c.onNavigate?.(item, event)
        if (mobile) c.closeMobile()
        afterSelect?.()
      }}
    >
      {c.renderLink?.(item, body) ?? (
        <a
          href={item.href}
          target={item.target}
          rel={item.rel ?? (item.target === '_blank' ? 'noopener noreferrer' : undefined)}
        >
          {body}
        </a>
      )}
    </HeaderLink>
  )
  return mobile ? (
    link
  ) : (
    <NavigationMenu.Link asChild active={item.active}>
      {link}
    </NavigationMenu.Link>
  )
}
export function HeaderMenu(props: React.ComponentProps<typeof NavigationMenu.Item>) {
  return <NavigationMenu.Item data-slot="header-menu" {...props} />
}
export function HeaderMenuTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<typeof NavigationMenu.Trigger>) {
  return (
    <NavigationMenu.Trigger
      type="button"
      {...props}
      data-slot="header-menu-trigger"
      className={cn(
        'group inline-flex items-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40 data-[state=open]:bg-accent data-[state=open]:text-foreground',
        className,
      )}
    >
      {children}
      <ChevronDown
        aria-hidden
        className="size-3.5 transition-transform group-data-[state=open]:rotate-180"
      />
    </NavigationMenu.Trigger>
  )
}
export function HeaderMenuContent({
  className,
  ...props
}: React.ComponentProps<typeof NavigationMenu.Content>) {
  return (
    <NavigationMenu.Content
      data-slot="header-menu-content"
      className={cn(
        'absolute start-0 top-0 w-full p-5 data-[motion=from-start]:animate-in data-[motion=from-end]:animate-in data-[motion=from-start]:fade-in data-[motion=from-end]:fade-in motion-reduce:animate-none',
        className,
      )}
      {...props}
    />
  )
}
export interface HeaderNavigationProps extends React.ComponentProps<typeof NavigationMenu.Root> {
  /** Omit items and supply HeaderMenu parts to compose a custom navigation tree. */
  items?: readonly HeaderNavItem[]
}
export function HeaderNavigation({
  items: providedItems,
  className,
  value,
  defaultValue = '',
  onValueChange,
  children,
  ...props
}: HeaderNavigationProps) {
  const c = useHeader(),
    items = providedItems ?? c.items,
    [current, setCurrent] = useControllableState({ value, defaultValue, onChange: onValueChange }),
    issue = providedItems ? validateHeaderItems(items) : c.issue
  React.useEffect(() => {
    if (c.compact && current) setCurrent('')
  }, [c.compact, current, setCurrent])
  if (issue)
    return (
      <p role="alert" className="min-w-0 flex-1 text-xs text-destructive">
        {issue}
      </p>
    )
  return (
    <NavigationMenu.Root
      aria-label={c.label}
      dir={c.direction}
      activationMode={c.activation === 'click' ? 'manual' : 'automatic'}
      delayDuration={c.hoverDelay}
      {...props}
      value={current}
      onValueChange={setCurrent}
      data-slot="header-navigation"
      hidden={c.compact}
      className={cn('min-w-0 flex-1 [hidden]:hidden', className)}
    >
      <NavigationMenu.List className="flex flex-wrap items-center gap-0.5">
        {children ??
          items.map((item) => (
            <HeaderMenu key={item.id} value={item.id}>
              {'groups' in item ? (
                <>
                  <HeaderMenuTrigger disabled={item.disabled}>{item.label}</HeaderMenuTrigger>
                  <HeaderMenuContent>
                    <div className="flex gap-6">
                      <div
                        className={cn(
                          'grid min-w-0 flex-1 gap-4',
                          item.groups.length === 1
                            ? 'grid-cols-1'
                            : item.groups.length === 2
                              ? 'grid-cols-2'
                              : 'grid-cols-3',
                        )}
                      >
                        {item.groups.map((group) => (
                          <HeaderMenuGroup key={group.id} label={group.label}>
                            {group.links.map((link) => (
                              <NavigationLink
                                key={link.id}
                                item={link}
                                card
                                afterSelect={() => setCurrent('')}
                              />
                            ))}
                          </HeaderMenuGroup>
                        ))}
                      </div>
                      {item.featured && (
                        <aside className="w-64 shrink-0 rounded-xl bg-muted/60 p-5">
                          {item.featured}
                        </aside>
                      )}
                    </div>
                  </HeaderMenuContent>
                </>
              ) : (
                <NavigationLink item={item} afterSelect={() => setCurrent('')} />
              )}
            </HeaderMenu>
          ))}
      </NavigationMenu.List>
      <div className="absolute inset-x-0 top-full z-50 px-4 pt-2">
        <NavigationMenu.Viewport className="relative mx-auto h-[var(--radix-navigation-menu-viewport-height)] max-h-[min(70dvh,36rem)] w-full max-w-[var(--header-content-width)] overflow-x-hidden overflow-y-auto rounded-2xl border bg-popover text-popover-foreground shadow-xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 motion-reduce:animate-none" />
      </div>
    </NavigationMenu.Root>
  )
}
export function HeaderMobileTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<typeof Button>) {
  const c = useHeader()
  return (
    <SheetTrigger asChild>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Open navigation"
        {...props}
        disabled={props.disabled || !!c.issue}
        hidden={!c.compact}
        className={cn('ms-auto shrink-0 [hidden]:hidden', className)}
      >
        {children ?? <Menu aria-hidden />}
      </Button>
    </SheetTrigger>
  )
}
export function HeaderMobileContent({
  title,
  description = 'Browse the site navigation.',
  children,
  className,
  ...props
}: Omit<React.ComponentProps<typeof SheetContent>, 'title'> & {
  title?: string
  description?: string
}) {
  const c = useHeader()
  return (
    <SheetContent
      side={c.direction === 'rtl' ? 'left' : 'right'}
      {...props}
      dir={c.direction}
      data-slot="header-mobile-content"
      className={cn(
        'gap-0 overflow-y-auto p-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        c.direction === 'rtl' && '[&>button:last-child]:left-4 [&>button:last-child]:right-auto',
        className,
      )}
    >
      <div className="border-b px-5 py-5 pe-12">
        <SheetTitle>{title ?? c.label}</SheetTitle>
        <SheetDescription className="sr-only">{description}</SheetDescription>
      </div>
      <nav aria-label={`${c.label} mobile`} className="space-y-1 p-3">
        {c.issue ? (
          <p role="alert" className="text-sm text-destructive">
            {c.issue}
          </p>
        ) : (
          c.items.map((item) =>
            'groups' in item ? (
              <details
                key={item.id}
                className="group rounded-xl border-b last:border-b-0"
                onToggle={(event) => {
                  if (item.disabled) event.currentTarget.open = false
                }}
              >
                <summary
                  aria-disabled={item.disabled || undefined}
                  tabIndex={item.disabled ? -1 : undefined}
                  onClick={(event) => {
                    if (item.disabled) event.preventDefault()
                  }}
                  className={cn(
                    'flex cursor-pointer list-none items-center justify-between gap-3 rounded-lg px-3 py-4 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden',
                    item.disabled && 'cursor-not-allowed opacity-40',
                  )}
                >
                  {item.label}
                  <ChevronDown
                    aria-hidden
                    className="size-4 transition-transform group-open:rotate-180"
                  />
                </summary>
                <div className="space-y-4 px-1 pb-4">
                  {item.groups.map((group) => (
                    <HeaderMenuGroup key={group.id} label={group.label}>
                      {group.links.map((link) => (
                        <NavigationLink key={link.id} item={link} mobile card />
                      ))}
                    </HeaderMenuGroup>
                  ))}
                  {item.featured && (
                    <aside className="rounded-xl bg-muted/60 p-4">{item.featured}</aside>
                  )}
                </div>
              </details>
            ) : (
              <NavigationLink key={item.id} item={item} mobile />
            ),
          )
        )}
      </nav>
      {children && (
        <div className="mt-auto flex flex-wrap items-center gap-2 border-t p-5">{children}</div>
      )}
    </SheetContent>
  )
}
export interface HeaderLocaleSelectProps extends Omit<
  React.ComponentProps<typeof Button>,
  'value' | 'defaultValue' | 'onChange' | 'children' | 'asChild'
> {
  options: readonly { value: string; label: string; disabled?: boolean }[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  label?: string
}
/** Language picker composed from ErgonUI Dropdown radio items. Applications own translation. */
export function HeaderLocaleSelect({
  options,
  value,
  defaultValue = options[0]?.value ?? '',
  onValueChange,
  label = 'Language',
  name,
  className,
  ...props
}: HeaderLocaleSelectProps) {
  const config = useUIConfig(),
    header = React.useContext(Context)
  const direction =
    props.dir === 'rtl' || props.dir === 'ltr' ? props.dir : (header?.direction ?? config.direction)
  const [current, setCurrent] = useControllableState({
    value,
    defaultValue,
    onChange: onValueChange,
  })
  const selected = options.find((option) => option.value === current),
    disabled = props.disabled || !options.length
  return (
    <>
      {name && (
        <input type="hidden" name={name} value={current} disabled={disabled} form={props.form} />
      )}
      <DropdownMenu dir={direction} modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            {...props}
            dir={direction}
            disabled={disabled}
            aria-label={props['aria-label'] ?? (selected ? `${label}: ${selected.label}` : label)}
            data-slot="header-locale-select"
            className={cn('gap-2 rounded-lg text-xs font-normal', className)}
          >
            <Globe aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate">{selected?.label ?? label}</span>
            <ChevronDown aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align={header?.compact ? 'start' : 'end'}
          sideOffset={8}
          className="min-w-40 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <DropdownMenuRadioGroup value={current} onValueChange={setCurrent}>
            {options.map((option) => (
              <DropdownMenuRadioItem
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                className={
                  direction === 'rtl'
                    ? 'pl-2 pr-8 [&>span:first-child]:left-auto [&>span:first-child]:right-2'
                    : undefined
                }
              >
                {option.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}

import * as React from 'react'
import {
  ArrowUpRight,
  BookOpen,
  ChartNoAxesCombined,
  Folder,
  LayoutTemplate,
  Layers,
  Sparkles,
  Users,
} from 'lucide-react'
import {
  Header,
  HeaderLocaleSelect,
  type HeaderNavItem,
  type HeaderLinkItem,
} from '@/components/ui/header'
import { Button } from '@/components/ui/button'
import type { PreviewProps } from './preview'
import { parseData } from './schema'
import { headerItems, headerLanguages } from './header-data'

const icons = {
  layout: LayoutTemplate,
  folder: Folder,
  sparkles: Sparkles,
  chart: ChartNoAxesCombined,
  book: BookOpen,
  users: Users,
}
/** Original navigation data and simulated actions; applications own destinations, authentication and translations. */
export default function HeaderPreview({ config: v, onEvent }: PreviewProps) {
  const [locale, setLocale] = React.useState(String(v.locale)),
    [selected, setSelected] = React.useState(''),
    [active, setActive] = React.useState(String(v.active)),
    emit = (type: string, value: unknown) => onEvent({ type, value, time: Date.now() })
  const raw = parseData(v, 'items', headerItems) as HeaderNavItem[]
  const decorate = (item: HeaderLinkItem & { icon?: unknown }): HeaderLinkItem => {
    if (item.badge != null && typeof item.badge !== 'string' && typeof item.badge !== 'number')
      throw new Error('Use text for navigation badges in the JSON editor.')
    const key =
      typeof item.icon === 'string' && Object.hasOwn(icons, item.icon)
        ? (item.icon as keyof typeof icons)
        : undefined
    const Icon = key ? icons[key] : undefined
    return {
      ...item,
      icon: v.icons && Icon ? <Icon /> : undefined,
      badge: v.badges ? item.badge : undefined,
      description: v.descriptions ? item.description : undefined,
      active: item.id === active,
    }
  }
  let items: HeaderNavItem[]
  try {
    items = raw.map((item) =>
      'groups' in item
        ? {
            ...item,
            groups: item.groups.map((group) => ({
              ...group,
              links: group.links.map((link) => decorate(link as unknown as HeaderLinkItem)),
            })),
            featured:
              v.featured && item.id === 'products' ? (
                <div className="space-y-3">
                  <span className="inline-flex rounded-lg bg-primary/10 p-2 text-primary">
                    <Sparkles className="size-5" />
                  </span>
                  <h3 className="text-base font-semibold">Start with a little inspiration.</h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Explore a collection of thoughtful starting points, ready for your ideas.
                  </p>
                  <Button
                    type="button"
                    variant="link"
                    className="h-auto p-0 text-xs"
                    onClick={() => emit('action', 'explore-templates')}
                  >
                    Explore templates <ArrowUpRight />
                  </Button>
                </div>
              ) : undefined,
          }
        : decorate(item as unknown as HeaderLinkItem),
    )
  } catch {
    return (
      <p role="alert" className="text-sm text-destructive">
        Use navigation items with IDs, labels, destinations and menu groups matching the usage
        example.
      </p>
    )
  }
  const actions = (
    <>
      {v.language && (
        <HeaderLocaleSelect
          options={headerLanguages}
          value={locale}
          onValueChange={(value) => {
            setLocale(value)
            emit('locale', value)
          }}
        />
      )}
      {v.actions === 'buttons' && (
        <>
          {v.login && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => emit('action', 'sign-in')}
            >
              {String(v.loginLabel)}
            </Button>
          )}
          <Button type="button" size="sm" onClick={() => emit('action', 'get-started')}>
            {String(v.actionLabel)}
          </Button>
        </>
      )}
      {v.actions === 'account' && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => emit('action', 'open-workspace')}
        >
          <span className="grid size-5 place-items-center rounded-full bg-primary/10 text-[10px] text-primary">
            AM
          </span>
          Workspace
        </Button>
      )}
    </>
  )
  return (
    <div className="w-full space-y-3">
      <div
        className="h-[540px] w-full overflow-y-auto rounded-2xl border bg-background"
        data-slot="header-preview-page"
      >
        <Header
          items={items}
          brand={
            <>
              <Layers className="text-primary" />
              <span className="truncate">{String(v.brand)}</span>
            </>
          }
          onClick={(event) => {
            if ((event.target as Element).closest('[data-slot="header-brand"]')) {
              event.preventDefault()
              emit('navigate', { id: 'home', href: '/' })
            }
          }}
          brandHref="/"
          actions={actions}
          variant={v.variant as 'solid' | 'glass' | 'floating'}
          size={v.size as 'sm' | 'default' | 'lg'}
          sticky={!!v.sticky}
          collapseAt={Number(v.collapseAt)}
          maxContentWidth={Number(v.contentWidth)}
          activation={v.activation as 'hover' | 'click'}
          hoverDelay={Number(v.delay)}
          defaultMenuValue={v.menu === 'closed' ? '' : String(v.menu)}
          defaultMobileOpen={!!v.mobileOpen}
          onMobileOpenChange={(open) => emit('mobile-open', open)}
          onMenuValueChange={(value) => emit('menu', value)}
          onNavigate={(item, event) => {
            event.preventDefault()
            setSelected(item.label)
            setActive(item.id)
            emit('navigate', { id: item.id, href: item.href })
          }}
        />
        <div className="bg-linear-to-b from-primary/5 to-transparent px-6 py-16 text-center sm:px-10">
          <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-primary">
            Your next chapter
          </span>
          <h2 className="mx-auto mt-4 max-w-lg text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
            Make room for your next great idea.
          </h2>
          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
            A flexible header that gives every destination a clear place. Open a menu, try the
            keyboard, or switch the preview to mobile.
          </p>
          <Button
            type="button"
            className="mt-6 rounded-lg"
            onClick={() => emit('action', 'explore-demo')}
          >
            Explore the possibilities <ArrowUpRight />
          </Button>
          {selected && (
            <p role="status" className="mt-5 text-xs text-primary">
              Selected destination: {selected}
            </p>
          )}
        </div>
        <div className="grid gap-3 px-6 pb-8 sm:grid-cols-3">
          {['A clear starting point', 'Details that feel right', 'Room for your own style'].map(
            (label, index) => (
              <div key={label} className="rounded-xl border bg-muted/20 p-4 text-start">
                <span className="text-[10px] text-primary">0{index + 1}</span>
                <h3 className="mt-3 text-sm font-medium">{label}</h3>
                <div className="mt-3 h-1.5 w-4/5 rounded bg-border/60" />
                <div className="mt-2 h-1.5 w-3/5 rounded bg-border/40" />
              </div>
            ),
          )}
        </div>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Navigation, sign-in and locale changes are local demonstrations. Supply your own links,
        router, actions and translations. The menu adapts to the preview's width.
      </p>
    </div>
  )
}

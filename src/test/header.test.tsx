import * as React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  Header,
  HeaderActions,
  HeaderBrand,
  HeaderMenuLink,
  HeaderLocaleSelect,
  HeaderMenu,
  HeaderMenuContent,
  HeaderMenuTrigger,
  HeaderMobileContent,
  HeaderMobileTrigger,
  HeaderNavigation,
  validateHeaderItems,
  type HeaderNavItem,
} from '@/components/ui/header'
import { ConfigProvider } from '@/components/ui/config-provider'
import HeaderPreview from '@/playground/header-preview'
import { defaultConfig } from '@/playground/schema'

const items: HeaderNavItem[] = [
  {
    id: 'products',
    label: 'Products',
    groups: [
      {
        id: 'create',
        label: 'Create',
        links: [
          {
            id: 'builder',
            label: 'Page builder',
            href: '/builder',
            description: 'Build something useful.',
          },
          { id: 'disabled', label: 'Unavailable', href: '/disabled', disabled: true },
          { id: 'portfolio', label: 'Portfolio', href: '/portfolio' },
        ],
      },
    ],
    featured: <a href="/featured">Featured guide</a>,
  },
  { id: 'pricing', label: 'Pricing', href: '/pricing', active: true },
]
let width = 1200
const localeOptions = [
  { value: 'en', label: 'English' },
  { value: 'fr', label: 'French', disabled: true },
  { value: 'id', label: 'Indonesia' },
]
const observations = new Map<Element, ResizeObserverCallback>()
beforeEach(() => {
  width = 1200
  observations.clear()
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
    return {
      x: 0,
      y: 0,
      top: 0,
      left: 0,
      right: width,
      bottom: 64,
      width,
      height: 64,
      toJSON: () => ({}),
    }
  })
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private callback: ResizeObserverCallback) {}
      observe(target: Element) {
        observations.set(target, this.callback)
      }
      unobserve(target: Element) {
        observations.delete(target)
      }
      disconnect() {
        for (const [target, callback] of observations)
          if (callback === this.callback) observations.delete(target)
      }
    },
  )
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
function resize(next: number) {
  width = next
  act(() => {
    for (const [target, callback] of observations)
      if (target.getAttribute('data-slot') === 'header-bar')
        callback([{ target } as ResizeObserverEntry], {} as ResizeObserver)
  })
}

describe('site header navigation', () => {
  it('does not submit an enclosing form when a menu opens', async () => {
    const user = userEvent.setup(),
      submit = vi.fn()
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <Header items={items} activation="click" />
      </form>,
    )
    await user.click(screen.getByRole('button', { name: 'Products' }))
    expect(submit).not.toHaveBeenCalled()
    expect(await screen.findByRole('link', { name: /Page builder/ })).toBeInTheDocument()
  })
  it('renders semantic branding, actions and an active destination', () => {
    render(<Header brand="Forma" items={items} actions={<button>Get started</button>} />)
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Forma' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Pricing' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: 'Get started' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Open navigation' })).not.toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('opens grouped content by click, skips disabled links and closes after navigation', async () => {
    const user = userEvent.setup(),
      navigate = vi.fn((_item, event: React.MouseEvent) => event.preventDefault())
    render(<Header brand="Forma" items={items} activation="click" onNavigate={navigate} />)
    const trigger = screen.getByRole('button', { name: 'Products' })
    await user.hover(trigger)
    expect(screen.queryByRole('link', { name: /Page builder/ })).not.toBeInTheDocument()
    await user.click(trigger)
    expect(await screen.findByRole('link', { name: /Page builder/ })).toHaveAttribute(
      'href',
      '/builder',
    )
    expect(screen.getByRole('link', { name: 'Featured guide' })).toBeInTheDocument()
    const disabled = screen.getByRole('link', { name: 'Unavailable' })
    expect(disabled).toHaveAttribute('aria-disabled', 'true')
    expect(disabled).not.toHaveAttribute('href')
    await user.click(disabled)
    expect(navigate).not.toHaveBeenCalled()
    await user.click(screen.getByRole('link', { name: 'Portfolio' }))
    expect(navigate.mock.calls[0][0].id).toBe('portfolio')
    await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'))
  })

  it('supports arrow-key entry and Escape returns focus to the menu trigger', async () => {
    const user = userEvent.setup()
    render(<Header items={items} activation="click" />)
    const trigger = screen.getByRole('button', { name: 'Products' })
    trigger.focus()
    await user.keyboard('{Enter}')
    await user.keyboard('{ArrowDown}')
    const first = await screen.findByRole('link', { name: /Page builder/ })
    await waitFor(() => expect(first).toHaveFocus())
    await user.keyboard('{ArrowDown}')
    await waitFor(() => expect(screen.getByRole('link', { name: 'Portfolio' })).toHaveFocus())
    await user.keyboard('{Escape}')
    await waitFor(() => expect(trigger).toHaveFocus())
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  it('supports controlled desktop menu state', async () => {
    const user = userEvent.setup(),
      change = vi.fn()
    function Harness() {
      const [value, setValue] = React.useState('')
      return (
        <Header
          items={items}
          activation="click"
          menuValue={value}
          onMenuValueChange={(next) => {
            setValue(next)
            change(next)
          }}
        />
      )
    }
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Products' }))
    expect(change).toHaveBeenCalledWith('products')
    await user.keyboard('{Escape}')
    expect(change).toHaveBeenLastCalledWith('')
  })

  it('uses available container width and restores focus after mobile navigation', async () => {
    width = 375
    const user = userEvent.setup(),
      navigate = vi.fn((_item, event: React.MouseEvent) => event.preventDefault())
    render(
      <Header
        brand="Forma"
        items={items}
        actions={<button>Get started</button>}
        onNavigate={navigate}
      />,
    )
    expect(screen.queryByRole('navigation', { name: 'Main navigation' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Get started' })).not.toBeInTheDocument()
    const trigger = screen.getByRole('button', { name: 'Open navigation' })
    await user.click(trigger)
    const dialog = await screen.findByRole('dialog', { name: 'Main navigation' })
    expect(within(dialog).getByRole('button', { name: 'Get started' })).toBeInTheDocument()
    await user.click(within(dialog).getByText('Products', { exact: true }))
    await user.click(within(dialog).getByRole('link', { name: /Page builder/ }))
    expect(navigate.mock.calls[0][0].id).toBe('builder')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(trigger).toHaveFocus()
  })

  it('traps mobile focus and dismisses with Escape', async () => {
    width = 375
    const user = userEvent.setup()
    render(<Header items={items} actions={<button>Sign in</button>} />)
    const trigger = screen.getByRole('button', { name: 'Open navigation' })
    await user.click(trigger)
    const dialog = await screen.findByRole('dialog')
    await user.tab({ shift: true })
    expect(dialog.contains(document.activeElement)).toBe(true)
    await user.keyboard('{Escape}')
    await waitFor(() => expect(trigger).toHaveFocus())
  })

  it('closes the sheet when its container grows to the desktop breakpoint', async () => {
    width = 375
    const user = userEvent.setup(),
      change = vi.fn()
    render(<Header items={items} onMobileOpenChange={change} />)
    await user.click(screen.getByRole('button', { name: 'Open navigation' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    resize(1200)
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument()
    expect(change).toHaveBeenLastCalledWith(false)
  })

  it('renders a controlled mobile sheet without local shadow state', async () => {
    width = 375
    const user = userEvent.setup(),
      change = vi.fn()
    const view = render(<Header items={items} mobileOpen={false} onMobileOpenChange={change} />)
    await user.click(screen.getByRole('button', { name: 'Open navigation' }))
    expect(change).toHaveBeenCalledWith(true)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    view.rerender(<Header items={items} mobileOpen onMobileOpenChange={change} />)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('forwards a custom router link and still closes the desktop menu', async () => {
    const user = userEvent.setup(),
      route = vi.fn()
    render(
      <Header
        items={items}
        activation="click"
        renderLink={(item, children) => (
          <a
            href={item.href}
            data-router="custom"
            onClick={(event) => {
              event.preventDefault()
              route(item.href)
            }}
          >
            {children}
          </a>
        )}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Products' }))
    const link = await screen.findByRole('link', { name: /Page builder/ })
    expect(link).toHaveAttribute('data-router', 'custom')
    await user.click(link)
    expect(route).toHaveBeenCalledWith('/builder')
    expect(screen.getByRole('button', { name: 'Products' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  it('composes named parts with custom desktop content and mobile actions', async () => {
    const user = userEvent.setup()
    render(
      <Header items={items} activation="click">
        <HeaderBrand asChild>
          <a href="/home">Custom brand</a>
        </HeaderBrand>
        <HeaderNavigation>
          <HeaderMenu value="custom">
            <HeaderMenuTrigger>Custom menu</HeaderMenuTrigger>
            <HeaderMenuContent>
              <HeaderMenuLink href="/custom">Custom destination</HeaderMenuLink>
              <HeaderMenuLink href="/second">Second destination</HeaderMenuLink>
            </HeaderMenuContent>
          </HeaderMenu>
        </HeaderNavigation>
        <HeaderActions>
          <button>Desktop action</button>
        </HeaderActions>
        <HeaderMobileTrigger />
        <HeaderMobileContent title="Explore">
          <button>Mobile action</button>
        </HeaderMobileContent>
      </Header>,
    )
    screen.getByRole('button', { name: 'Custom menu' }).focus()
    await user.keyboard('{Enter}{ArrowDown}')
    await waitFor(() =>
      expect(screen.getByRole('link', { name: 'Custom destination' })).toHaveFocus(),
    )
    await user.keyboard('{ArrowDown}')
    await waitFor(() =>
      expect(screen.getByRole('link', { name: 'Second destination' })).toHaveFocus(),
    )
    expect(await screen.findByRole('link', { name: 'Custom destination' })).toHaveAttribute(
      'href',
      '/custom',
    )
    resize(375)
    await user.click(screen.getByRole('button', { name: 'Open navigation' }))
    expect(
      within(screen.getByRole('dialog', { name: 'Explore' })).getByRole('button', {
        name: 'Mobile action',
      }),
    ).toBeInTheDocument()
  })

  it.each(['provider', 'prop'])('supports RTL via %s', async (mode) => {
    width = 375
    const user = userEvent.setup()
    render(
      <ConfigProvider direction={mode === 'provider' ? 'rtl' : 'ltr'}>
        <Header items={items} dir={mode === 'prop' ? 'rtl' : undefined} />
      </ConfigProvider>,
    )
    expect(document.querySelector('[data-slot="header"]')).toHaveAttribute('dir', 'rtl')
    await user.click(screen.getByRole('button', { name: 'Open navigation' }))
    expect(screen.getByRole('dialog')).toHaveAttribute('dir', 'rtl')
    expect(screen.getByRole('dialog')).toHaveClass('left-0')
  })

  it('keeps multiple header instances and their sheet IDs independent', async () => {
    width = 375
    const user = userEvent.setup()
    render(
      <>
        <Header items={items} navigationLabel="Primary site" />
        <Header items={items} navigationLabel="Second site" />
      </>,
    )
    await user.click(screen.getAllByRole('button', { name: 'Open navigation' })[1])
    expect(screen.getByRole('dialog', { name: 'Second site' })).toBeInTheDocument()
    const ids = [...document.querySelectorAll('[id]')].map((element) => element.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('allows controlled locale selection without pretending to translate the application', async () => {
    const user = userEvent.setup(),
      change = vi.fn()
    function Harness() {
      const [value, setValue] = React.useState('en')
      return (
        <HeaderLocaleSelect
          options={localeOptions}
          value={value}
          onValueChange={(next) => {
            setValue(next)
            change(next)
          }}
        />
      )
    }
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Language: English' }))
    expect(screen.getByRole('menu', { name: 'Language: English' })).toHaveAttribute(
      'data-slot',
      'dropdown-menu-content',
    )
    expect(screen.getByRole('menuitemradio', { name: 'English' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    await user.click(screen.getByRole('menuitemradio', { name: 'Indonesia' }))
    expect(change).toHaveBeenCalledWith('id')
    expect(change).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: 'Language: Indonesia' })).toHaveFocus()
    await user.click(screen.getByRole('button', { name: 'Language: Indonesia' }))
    expect(screen.getByRole('menuitemradio', { name: 'Indonesia' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
  })

  it('supports locale keyboard selection, skips disabled languages and submits the selected form value', async () => {
    const user = userEvent.setup(),
      submit = vi.fn()
    const view = render(
      <form
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <HeaderLocaleSelect name="locale" options={localeOptions} />
      </form>,
    )
    const trigger = screen.getByRole('button', { name: 'Language: English' })
    trigger.focus()
    await user.keyboard('{ArrowDown}')
    await waitFor(() =>
      expect(screen.getByRole('menuitemradio', { name: 'English' })).toHaveFocus(),
    )
    expect(screen.getByRole('menuitemradio', { name: 'French' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    await user.keyboard('{ArrowDown}')
    await waitFor(() =>
      expect(screen.getByRole('menuitemradio', { name: 'Indonesia' })).toHaveFocus(),
    )
    await user.keyboard('{Enter}')
    await waitFor(() => expect(trigger).toHaveFocus())
    expect(trigger).toHaveAccessibleName('Language: Indonesia')
    expect(new FormData(view.container.querySelector('form')!).get('locale')).toBe('id')
    expect(submit).not.toHaveBeenCalled()
  })

  it('keeps externally controlled locale state until the caller updates it', async () => {
    const user = userEvent.setup(),
      change = vi.fn()
    const view = render(
      <HeaderLocaleSelect options={localeOptions} value="en" onValueChange={change} />,
    )
    await user.click(screen.getByRole('button', { name: 'Language: English' }))
    await user.click(screen.getByRole('menuitemradio', { name: 'Indonesia' }))
    expect(change).toHaveBeenCalledWith('id')
    expect(screen.getByRole('button', { name: 'Language: English' })).toBeInTheDocument()
    view.rerender(<HeaderLocaleSelect options={localeOptions} value="id" onValueChange={change} />)
    expect(screen.getByRole('button', { name: 'Language: Indonesia' })).toBeInTheDocument()
    view.rerender(<HeaderLocaleSelect options={localeOptions} disabled />)
    expect(screen.getByRole('button')).toBeDisabled()
    view.rerender(<HeaderLocaleSelect options={[]} />)
    expect(screen.getByRole('button', { name: 'Language' })).toBeDisabled()
  })

  it('keeps the mobile sheet open while choosing a language and dismisses only the top menu with Escape', async () => {
    width = 375
    const user = userEvent.setup(),
      change = vi.fn()
    render(
      <ConfigProvider>
        <Header
          items={items}
          dir="rtl"
          actions={<HeaderLocaleSelect options={localeOptions} onValueChange={change} />}
        />
      </ConfigProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Open navigation' }))
    const dialog = screen.getByRole('dialog', { name: 'Main navigation' })
    const trigger = within(dialog).getByRole('button', { name: 'Language: English' })
    await user.click(trigger)
    expect(screen.getByRole('menu', { name: 'Language: English' })).toHaveAttribute('dir', 'rtl')
    expect(screen.getByRole('menu').closest('[data-ergon-portals]')).not.toBeNull()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
    expect(dialog).toBeInTheDocument()
    expect(trigger).toHaveFocus()
    await user.click(trigger)
    await user.click(screen.getByRole('menuitemradio', { name: 'Indonesia' }))
    expect(change).toHaveBeenCalledWith('id')
    expect(dialog).toBeInTheDocument()
    await waitFor(() => expect(trigger).toHaveFocus())
    expect(trigger).toHaveAccessibleName('Language: Indonesia')
  })

  it('validates IDs and group shape before rendering ambiguous navigation', () => {
    expect(validateHeaderItems(items)).toBeUndefined()
    expect(validateHeaderItems([items[1], items[1]])).toMatch(/unique IDs/)
    expect(validateHeaderItems([{ id: 'bad', label: 'Broken', groups: [] }])).toMatch(/one to six/)
    render(<Header items={[items[1], items[1]]} />)
    expect(screen.getByRole('alert')).toHaveTextContent('unique IDs')
    expect(screen.queryByRole('link', { name: 'Pricing' })).not.toBeInTheDocument()
  })

  it('reports real playground navigation and supports edited menu data', async () => {
    const user = userEvent.setup(),
      event = vi.fn()
    render(
      <HeaderPreview
        id="header"
        config={{
          ...defaultConfig('header'),
          collapseAt: 640,
          activation: 'click',
          items: JSON.stringify([{ id: 'custom', label: 'Custom route', href: '/custom' }]),
        }}
        onEvent={event}
      />,
    )
    await user.click(screen.getByRole('link', { name: 'Custom route' }))
    expect(event).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'navigate', value: { id: 'custom', href: '/custom' } }),
    )
    expect(screen.getByRole('status')).toHaveTextContent('Selected destination: Custom route')
    expect(screen.getByRole('link', { name: 'Custom route' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('shows a useful data error for malformed playground groups', () => {
    render(
      <HeaderPreview
        id="header"
        config={{
          ...defaultConfig('header'),
          items: '[{"id":"broken","label":"Broken","groups":null}]',
        }}
        onEvent={() => {}}
      />,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('usage example')
  })

  it('ignores unknown icon keys and rejects non-text JSON badges without crashing', () => {
    const config = {
      ...defaultConfig('header'),
      collapseAt: 640,
      items: '[{"id":"link","label":"Custom","href":"/custom","icon":"__proto__"}]',
    }
    const view = render(<HeaderPreview id="header" config={config} onEvent={() => {}} />)
    expect(screen.getByRole('link', { name: 'Custom' })).toBeInTheDocument()
    view.rerender(
      <HeaderPreview
        id="header"
        config={{
          ...config,
          items: '[{"id":"link","label":"Custom","href":"/custom","badge":{}}]',
        }}
        onEvent={() => {}}
      />,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('usage example')
  })
})

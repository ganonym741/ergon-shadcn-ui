import * as React from 'react'
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Device } from '@/components/ui/device'
import DevicePlayground from '@/playground/expansion/device'

describe('Device', () => {
  it('renders phone, tablet, and desktop defaults with expected orientations', () => {
    const { container, rerender } = render(
      <Device title="App preview">
        <p>Live content</p>
      </Device>,
    )

    const root = container.querySelector('[data-slot="device"]')
    expect(root).toHaveAttribute('data-device', 'phone')
    expect(root).toHaveAttribute('data-orientation', 'portrait')
    expect(root).toHaveAttribute('data-finish', 'black')
    expect(screen.getByText('Live content')).toBeInTheDocument()
    expect(container.querySelector('[data-slot="device-cutout"]')).toBeInTheDocument()
    expect(container.querySelector('[data-slot="device-status-bar"]')).toHaveTextContent('9:41')
    expect(container.querySelector('[data-slot="device-home-indicator"]')).toBeInTheDocument()

    rerender(
      <Device device="tablet" finish="silver">
        <p>Tablet content</p>
      </Device>,
    )
    expect(root).toHaveAttribute('data-device', 'tablet')
    expect(root).toHaveAttribute('data-orientation', 'portrait')
    expect(root).toHaveAttribute('data-finish', 'silver')
    expect(container.querySelector('[data-slot="device-cutout"]')).not.toBeInTheDocument()

    rerender(
      <Device device="desktop" finish="titanium" url="https://ergonui.app/dashboard">
        <p>Desktop content</p>
      </Device>,
    )
    expect(root).toHaveAttribute('data-device', 'desktop')
    expect(root).toHaveAttribute('data-orientation', 'landscape')
    expect(root).toHaveAttribute('data-finish', 'titanium')
    expect(container.querySelector('[data-slot="device-chrome"]')).toHaveTextContent(
      'ergonui.app/dashboard',
    )
    expect(container.querySelector('[data-slot="device-stand"]')).toBeInTheDocument()
  })

  it('supports explicit portrait/landscape, cutout variants, and stand toggle', () => {
    const { container, rerender } = render(
      <Device device="phone" orientation="landscape" cutout="notch" showStatusBar={false}>
        <span>Landscape phone</span>
      </Device>,
    )
    const root = container.querySelector('[data-slot="device"]')
    expect(root).toHaveAttribute('data-orientation', 'landscape')
    expect(container.querySelector('[data-slot="device-cutout"]')).toBeInTheDocument()
    expect(container.querySelector('[data-slot="device-status-bar"]')).not.toBeInTheDocument()

    rerender(
      <Device device="phone" cutout="none">
        <span>Clean phone</span>
      </Device>,
    )
    expect(container.querySelector('[data-slot="device-cutout"]')).not.toBeInTheDocument()

    rerender(
      <Device
        device="desktop"
        orientation="portrait"
        stand={false}
        chrome="minimal"
        title="Vertical IDE"
      >
        <span>Vertical monitor</span>
      </Device>,
    )
    expect(root).toHaveAttribute('data-orientation', 'portrait')
    expect(container.querySelector('[data-slot="device-stand"]')).not.toBeInTheDocument()
    expect(container.querySelector('[data-slot="device-chrome"]')).toHaveTextContent('Vertical IDE')
  })

  it('loads image previews and handles broken image URLs', () => {
    const onLoad = vi.fn()
    render(
      <Device
        device="tablet"
        orientation="landscape"
        src="/demos/landscape.svg"
        alt="Mountain lodge"
        onLoad={onLoad}
      />,
    )
    const img = screen.getByRole('img', { name: 'Mountain lodge' })
    expect(img).toHaveAttribute('src', '/demos/landscape.svg')
    fireEvent.load(img)
    expect(onLoad).toHaveBeenCalledTimes(1)

    fireEvent.error(img)
    expect(screen.getByRole('alert')).toHaveTextContent('Unable to load image preview')
  })

  it('loads iframe previews, clears loading state on load, and supports reload', async () => {
    const user = userEvent.setup()
    const onLoad = vi.fn()
    const onReload = vi.fn()
    render(
      <Device
        device="desktop"
        src="https://example.com/docs"
        title="Docs preview"
        onLoad={onLoad}
        onReload={onReload}
      />,
    )

    expect(screen.getByText('Loading preview…')).toBeInTheDocument()
    const iframe = screen.getByTitle('Docs preview')
    expect(iframe).toHaveAttribute('src', 'https://example.com/docs')

    fireEvent.load(iframe)
    expect(onLoad).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('Loading preview…')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Reload preview' }))
    expect(onReload).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Loading preview…')).toBeInTheDocument()
  })

  it('blocks unsafe preview URLs and shows an empty state when no preview is supplied', () => {
    const { rerender } = render(<Device device="desktop" src="javascript:alert(1)" />)
    expect(screen.getByRole('alert')).toHaveTextContent('Blocked preview URL')

    rerender(<Device device="phone" />)
    expect(screen.getByText('No preview loaded')).toBeInTheDocument()
  })

  it('supports custom pixel width and height configuration', () => {
    const { container, rerender } = render(
      <Device device="phone" width={390} height={844}>
        <span>Exact phone viewport</span>
      </Device>,
    )

    const root = container.querySelector('[data-slot="device"]')
    const screenEl = container.querySelector('[data-slot="device-screen"]')
    expect(root).toHaveAttribute('data-screen-width', '390')
    expect(root).toHaveAttribute('data-screen-height', '844')
    expect(screenEl).toHaveStyle({ width: '390px', height: '844px' })

    rerender(
      <Device device="tablet" orientation="landscape" width={800}>
        <span>Derived height</span>
      </Device>,
    )
    expect(root).toHaveAttribute('data-screen-width', '800')
    expect(root).toHaveAttribute('data-screen-height', '600')
    expect(screenEl).toHaveStyle({ width: '800px', height: '600px' })

    rerender(
      <Device device="desktop" width={0} height={0} fit={false}>
        <span>Auto responsive</span>
      </Device>,
    )
    expect(root).not.toHaveAttribute('data-screen-width')
    expect(root).not.toHaveAttribute('data-screen-height')
  })

  it('scales oversized virtual dimensions to fit container without collapsing height', () => {
    const callbacks: ResizeObserverCallback[] = []
    const originalRO = globalThis.ResizeObserver
    globalThis.ResizeObserver = class {
      constructor(cb: ResizeObserverCallback) {
        callbacks.push(cb)
      }
      observe() {}
      disconnect() {}
      unobserve() {}
    } as unknown as typeof ResizeObserver

    try {
      const { container } = render(
        <Device device="desktop" width={2560} height={1600} fit>
          <span>Virtual 2560x1600 screen</span>
        </Device>,
      )

      const host = container.querySelector('[data-slot="device"]') as HTMLElement
      const viewport = container.querySelector('[data-slot="device-viewport"]') as HTMLElement
      const stage = container.querySelector('[data-slot="device-stage"]') as HTMLElement
      const screenEl = container.querySelector('[data-slot="device-screen"]') as HTMLElement

      Object.defineProperty(host, 'clientWidth', { configurable: true, value: 1000 })
      Object.defineProperty(stage, 'offsetWidth', { configurable: true, value: 2582 })
      Object.defineProperty(stage, 'offsetHeight', { configurable: true, value: 1648 })

      act(() => {
        for (const cb of callbacks) cb([], {} as ResizeObserver)
      })

      expect(screenEl).toHaveStyle({ width: '2560px', height: '1600px' })
      expect(viewport).toHaveClass('items-start', 'overflow-hidden')
      expect(stage).toHaveClass('shrink-0')
      expect(stage.style.transform).toContain('scale(')
      expect(Number.parseInt(viewport.style.height, 10)).toBeGreaterThan(600)
    } finally {
      globalThis.ResizeObserver = originalRO
    }
  })

  it('renders the Device playground preview across live, image, and iframe modes', async () => {
    const user = userEvent.setup()
    const onEvent = vi.fn()
    const baseProps = {
      id: 'device',
      onEvent,
    }

    const { rerender } = render(
      <DevicePlayground
        {...baseProps}
        config={{
          device: 'phone',
          orientation: 'portrait',
          finish: 'black',
          cutout: 'island',
          chrome: 'auto',
          preview: 'live',
          url: 'ergonui.app/workspace',
          src: '',
          showStatusBar: true,
          stand: true,
        }}
      />,
    )
    expect(screen.getByText('Northstar Studio')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'activity' }))
    expect(screen.getByText('Design review approved')).toBeInTheDocument()

    rerender(
      <DevicePlayground
        {...baseProps}
        config={{
          device: 'desktop',
          orientation: 'landscape',
          finish: 'silver',
          cutout: 'island',
          chrome: 'auto',
          preview: 'image',
          url: 'ergonui.app/workspace',
          src: '/demos/landscape.svg',
          showStatusBar: true,
          stand: true,
        }}
      />,
    )
    expect(screen.getByRole('img', { name: 'Device preview' })).toHaveAttribute(
      'src',
      '/demos/landscape.svg',
    )

    rerender(
      <DevicePlayground
        {...baseProps}
        config={{
          device: 'tablet',
          orientation: 'landscape',
          finish: 'titanium',
          cutout: 'island',
          chrome: 'browser',
          preview: 'iframe',
          url: 'ergonui.app/workspace',
          src: '',
          showStatusBar: true,
          stand: true,
        }}
      />,
    )
    expect(screen.getByTitle('Device preview')).toHaveAttribute('srcdoc')
  })
})

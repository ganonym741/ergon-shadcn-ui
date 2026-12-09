import * as React from 'react'
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ConfigProvider } from '@/components/ui/config-provider'
import { Tour } from '@/components/ui/tour'
import { Select, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Segmented } from '@/components/ui/segmented'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Slider } from '@/components/ui/slider'
import { Ribbon } from '@/components/ui/badge'
import { Deck } from '@/components/ui/deck'
import { Result } from '@/components/ui/result'
import type { ChartProps } from '@/components/ui/chart'
import { MapChart } from '@/components/ui/map-chart'

const capturedMapOption = vi.hoisted(() => ({ option: {} as any }))
vi.mock('@/components/ui/chart', async (original) => {
  const module = await original<typeof import('@/components/ui/chart')>()
  return {
    ...module,
    registerChartModules: () => {},
    Chart: ({ option, children, label }: ChartProps) => {
      capturedMapOption.option = option
      return <figure aria-label={label}>{children}</figure>
    },
    ChartCanvas: () => <div data-testid="map-canvas" />,
  }
})

describe('Theming provider compatibility', () => {
  it('portals Tour spotlight inside ConfigProvider portal container', () => {
    const { container } = render(
      <ConfigProvider accent="#eab308" radius={16}>
        <div id="tour-target">Target element</div>
        <Tour
          open
          onOpenChange={() => {}}
          steps={[{ title: 'Welcome', description: 'Scoped tour', target: '#tour-target' }]}
        />
      </ConfigProvider>,
    )

    const root = container.querySelector('.ergon-root') as HTMLElement
    const portalHost = root.querySelector('[data-ergon-portals]')!
    expect(portalHost.querySelector('.border-primary')).toBeInTheDocument()
  })

  it('applies scoped CSS variables, density, radius, and contrast tokens across controls', () => {
    const { container } = render(
      <ConfigProvider accent="#eab308" radius={16} density="compact" direction="rtl" locale="ar">
        <Select>
          <SelectTrigger aria-label="Pick one">
            <SelectValue placeholder="Choose" />
          </SelectTrigger>
        </Select>
        <Segmented options={[{ value: 'a', label: 'A' }]} />
        <Tabs defaultValue="t1">
          <TabsList>
            <TabsTrigger value="t1">Tab 1</TabsTrigger>
          </TabsList>
        </Tabs>
        <Slider defaultValue={[40]} aria-label="Level" />
        <Ribbon text="New">
          <div>Card</div>
        </Ribbon>
        <Deck items={[{ id: '1', title: 'Item 1' }]} />
        <Result status="404" title="Missing" />
      </ConfigProvider>,
    )

    const root = container.querySelector('.ergon-root') as HTMLElement
    expect(root).toHaveAttribute('data-density', 'compact')
    expect(root).toHaveAttribute('dir', 'rtl')
    expect(root).toHaveAttribute('lang', 'ar')
    expect(root.style.getPropertyValue('--primary')).toBe('#eab308')
    expect(root.style.getPropertyValue('--ring')).toBe('#eab308')
    expect(root.style.getPropertyValue('--radius')).toBe('16px')
    expect(root.style.getPropertyValue('--ergon-control-height')).toBe('30px')

    // Select, Segmented, and Tabs read compact density variables
    expect(screen.getByRole('combobox', { name: 'Pick one' }).className).toContain(
      'var(--ergon-control-height',
    )
    expect(screen.getByRole('radio', { name: 'A' }).className).toContain('var(--ergon-control-py')
    expect(screen.getByRole('tab', { name: 'Tab 1' }).className).toContain(
      'var(--ergon-control-height',
    )

    // Slider thumb uses semantic bg-background instead of hardcoded bg-white
    expect(container.querySelector('[data-slot="slider-thumb"]')?.className).toContain(
      'bg-background',
    )

    // Ribbon default text uses contrasting text-primary-foreground
    expect(screen.getByText('New').className).toContain('text-primary-foreground')

    // Deck cards and Result illustration scale with --radius via rounded-xl
    expect(container.querySelector('[data-slot="deck-card"]')?.className).toContain('rounded-xl')
    expect(screen.getByLabelText('HTTP 404').className).toContain('rounded-xl')
  })

  it('uses dark-mode map area and border colors when MapChart theme is dark', () => {
    render(
      <MapChart
        label="World regions"
        mapName="world-theme-test"
        theme="dark"
        showNavigation={false}
        showSelectionControl={false}
        showDataTable={false}
        geoJSON={{ type: 'FeatureCollection', features: [] } as any}
        data={[{ id: 'id-1', name: 'Region A', value: 10 }]}
      />,
    )
    const series = capturedMapOption.option.series[0]
    expect(series.itemStyle.areaColor).toBe('#2d322c')
    expect(series.itemStyle.borderColor).toBe('#1b1d1c')
  })
})

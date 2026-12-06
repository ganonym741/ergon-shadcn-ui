import type * as React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  DatePicker,
  DateRangePicker,
  DateTimePicker,
  DateTimeRangePicker,
  MonthPicker,
  MultiDatePicker,
  QuarterPicker,
  WeekPicker,
  YearPicker,
} from '@/components/ui/date-picker'

// Retain the calendar across close/reopen, as it remains mounted during an exit animation.
vi.mock('@/components/ui/popover', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/components/ui/popover')>()
  return {
    ...actual,
    PopoverContent: (props: React.ComponentProps<typeof actual.PopoverContent>) => (
      <actual.PopoverContent {...props} forceMount />
    ),
  }
})

describe('date picker retained calendar', () => {
  it('resets a navigated month even when reopening before the content unmounts', async () => {
    const user = userEvent.setup()
    render(<DatePicker value={new Date(2034, 2, 14, 12)} />)
    const trigger = screen.getByRole('button', { name: 'Mar 14, 2034' })
    await user.click(trigger)
    await user.click(screen.getByRole('button', { name: /next month/i }))
    expect(screen.getByText('April 2034')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await user.click(trigger)
    expect(screen.getByText('March 2034')).toBeInTheDocument()
  })

  it('follows an externally changed date while the calendar is open', async () => {
    const user = userEvent.setup()
    const view = render(<DatePicker value={new Date(2034, 2, 14, 12)} />)
    await user.click(screen.getByRole('button', { name: 'Mar 14, 2034' }))
    view.rerender(<DatePicker value={new Date(2035, 0, 2, 12)} />)
    expect(screen.getByText('January 2035')).toBeInTheDocument()
  })
})

describe('unified date picker suite', () => {
  it('updates trigger display when picking a date in uncontrolled DatePicker and clears on hover/Backspace', async () => {
    const user = userEvent.setup()
    render(<DatePicker defaultValue={undefined} />)
    const trigger = screen.getByRole('button', { name: 'Choose a date' })
    await user.click(trigger)
    await user.click(screen.getByRole('button', { name: 'Today' }))
    expect(trigger).not.toHaveAccessibleName('Choose a date')

    trigger.focus()
    await user.keyboard('{Backspace}')
    expect(trigger).toHaveAccessibleName('Choose a date')
  })

  it('updates placeholder on uncontrolled DateRangePicker, keeps 2-month view stable, and formats cross-year ranges', async () => {
    const user = userEvent.setup()
    const { rerender } = render(<DateRangePicker />)
    const trigger = screen.getByRole('button', { name: 'Choose a date range' })
    await user.click(trigger)
    await user.click(screen.getByRole('button', { name: /next month/i }))
    const firstBtn = screen.getAllByRole('gridcell')[10].querySelector('button')!
    await user.click(firstBtn)
    expect(screen.getByRole('dialog')).toHaveAttribute('data-state', 'open')
    expect(trigger.textContent).toContain('End')
    const secondBtn = screen.getAllByRole('gridcell')[14].querySelector('button')!
    await user.click(secondBtn)
    expect(trigger.textContent).not.toContain('End')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).not.toHaveAccessibleName('Choose a date range')

    rerender(
      <DateRangePicker
        label="Fiscal"
        value={{ from: new Date(2033, 11, 28), to: new Date(2034, 0, 4) }}
      />,
    )
    expect(
      screen.getByRole('button', { name: 'Fiscal: Dec 28, 2033 – Jan 4, 2034' }),
    ).toBeInTheDocument()
  })

  it('supports presets, period grids, and quick-type input on DatePicker', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(
      <DatePicker
        onValueChange={onValueChange}
        presets={[{ label: 'Launch Day', value: new Date(2030, 5, 15, 12) }]}
      />,
    )
    const trigger = screen.getByRole('button', { name: 'Choose a date' })
    await user.click(trigger)
    await user.click(screen.getByRole('button', { name: 'Launch Day' }))
    expect(onValueChange).toHaveBeenCalled()
    expect(trigger).toHaveAccessibleName('Jun 15, 2030')

    await user.click(trigger)
    const input = screen.getByRole('textbox', { name: 'Type date' })
    await user.clear(input)
    await user.type(input, '2031-08-20{Enter}')
    expect(trigger).toHaveAccessibleName('Aug 20, 2031')
  })

  it('updates DateTimePicker and DateTimeRangePicker trigger text and supports Month, Week, Quarter, and MultiDatePickers uncontrolled', async () => {
    const user = userEvent.setup()
    render(
      <>
        <DateTimePicker label="Deploy" />
        <DateTimeRangePicker
          label="Window"
          defaultValue={{ from: new Date(2034, 2, 14, 9, 30), to: new Date(2034, 2, 15, 17, 0) }}
        />
        <MultiDatePicker />
        <MonthPicker />
        <WeekPicker />
        <QuarterPicker />
      </>,
    )

    const dtTrigger = screen.getByRole('button', { name: 'Deploy: Select date & time' })
    await user.click(dtTrigger)
    await user.click(screen.getByRole('button', { name: 'Now' }))
    await user.click(screen.getByRole('button', { name: 'OK' }))
    expect(dtTrigger).not.toHaveAccessibleName('Deploy: Select date & time')

    const dtrTrigger = screen.getByRole('button', { name: /^Window:/ })
    expect(dtrTrigger).not.toHaveAccessibleName('Window: Choose date-time range')

    const monthTrigger = screen.getByRole('button', { name: 'Select month' })
    await user.click(monthTrigger)
    await user.click(screen.getByRole('button', { name: 'Mar' }))
    expect(monthTrigger).not.toHaveAccessibleName('Select month')

    const quarterTrigger = screen.getByRole('button', { name: 'Choose a quarter' })
    await user.click(quarterTrigger)
    await user.click(screen.getByRole('button', { name: 'Q3' }))
    expect(quarterTrigger.textContent).toContain('Quarter 3')

    const weekTrigger = screen.getByRole('button', { name: 'Select week' })
    await user.click(weekTrigger)
    const weekDay = screen.getAllByRole('gridcell')[10].querySelector('button')!
    await user.click(weekDay)
    expect(weekTrigger.textContent).toMatch(/\d{4}-W\d{2}/)
    await user.click(weekTrigger)
    await user.click(screen.getByRole('button', { name: 'Clear' }))
    expect(weekTrigger).toHaveAccessibleName('Select week')
  })

  it('renders YearPicker with the unified trigger+grid UI (no spinbutton) and switches to Month/Year grids from caption headers across all date/range pickers', async () => {
    const user = userEvent.setup()
    const onYearChange = vi.fn()
    render(
      <>
        <YearPicker onValueChange={onYearChange} />
        <DatePicker value={new Date(2034, 2, 14, 12)} />
        <DateTimePicker defaultValue={new Date(2034, 2, 14, 10, 30)} />
        <DateRangePicker
          defaultValue={{ from: new Date(2034, 2, 14), to: new Date(2034, 2, 20) }}
        />
        <DateTimeRangePicker
          label="Window"
          defaultValue={{ from: new Date(2034, 2, 14, 9, 0), to: new Date(2034, 2, 20, 17, 0) }}
        />
      </>,
    )

    const openDialog = () =>
      within(screen.getAllByRole('dialog').find((el) => el.getAttribute('data-state') === 'open')!)

    // Unified YearPicker (no number spinbutton)
    expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument()
    const yearTrigger = screen.getByRole('button', { name: 'Select year' })
    await user.click(yearTrigger)
    await user.click(openDialog().getByRole('button', { name: '2027' }))
    expect(yearTrigger).toHaveAccessibleName('2027')
    expect(onYearChange).toHaveBeenCalledWith(2027)

    // Single DatePicker caption Month -> Month grid -> Year grid -> Day view
    const dpTrigger = screen.getByRole('button', { name: 'Mar 14, 2034' })
    await user.click(dpTrigger)
    await user.click(openDialog().getByRole('button', { name: 'March' }))
    await user.click(openDialog().getByRole('button', { name: 'Jun' }))
    expect(openDialog().getByText('June 2034')).toBeInTheDocument()
    await user.click(openDialog().getByRole('button', { name: '2034' }))
    await user.click(openDialog().getByRole('button', { name: '2036' }))
    expect(openDialog().getByText('June 2036')).toBeInTheDocument()
    await user.keyboard('{Escape}')

    // DateTimePicker header Month / Year drill-up keeps time panel intact upon return
    const dtTrigger = screen.getByRole('button', { name: /^Date and time:/ })
    await user.click(dtTrigger)
    await user.click(openDialog().getByRole('button', { name: 'March' }))
    await user.click(openDialog().getByRole('button', { name: 'Aug' }))
    expect(openDialog().getByText('August 2034')).toBeInTheDocument()
    expect(openDialog().getByRole('button', { name: 'OK' })).toBeInTheDocument()
    await user.keyboard('{Escape}')

    // DateRangePicker header Month & Year drill-up across 2-month view
    const rangeTrigger = screen.getByRole('button', { name: 'Mar 14 – Mar 20, 2034' })
    await user.click(rangeTrigger)
    await user.click(openDialog().getAllByRole('button', { name: '2034' })[0])
    await user.click(openDialog().getByRole('button', { name: '2035' }))
    expect(openDialog().getByText('March 2035')).toBeInTheDocument()
    await user.click(openDialog().getByRole('button', { name: 'March' }))
    await user.click(openDialog().getByRole('button', { name: 'May' }))
    expect(openDialog().getByText('May 2035')).toBeInTheDocument()
    await user.keyboard('{Escape}')

    // DateTimeRangePicker header Year drill-up restores Start/End time tabs
    const dtrTrigger = screen.getByRole('button', { name: /^Window:/ })
    await user.click(dtrTrigger)
    await user.click(openDialog().getAllByRole('button', { name: '2034' })[0])
    await user.click(openDialog().getByRole('button', { name: '2036' }))
    expect(openDialog().getByText('March 2036')).toBeInTheDocument()
    expect(openDialog().getByRole('button', { name: 'OK' })).toBeInTheDocument()
  })
})

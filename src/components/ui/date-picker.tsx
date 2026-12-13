import {
  addMonths,
  endOfWeek,
  format as formatDate,
  getISOWeek,
  getISOWeekYear,
  getQuarter,
  isSameMonth,
  isSameYear,
  isValid,
  parse as parseDate,
  setHours,
  setMinutes,
  setSeconds,
  startOfMonth,
  startOfQuarter,
  startOfWeek,
} from 'date-fns'
import * as React from 'react'
import {
  CalendarIcon,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  X,
} from 'lucide-react'
import type { DateRange } from 'react-day-picker'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { useUIConfig } from '@/components/ui/config-provider'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { fromZonedInput, getDateLocale, toZonedInput } from '@/lib/date-adapter'
import { cn } from '@/lib/utils'

export type DatePickerGranularity = 'date' | 'week' | 'month' | 'quarter' | 'year'
export type DatePickerStatus = 'error' | 'warning'
export type DatePickerSize = 'sm' | 'default' | 'lg'

export interface DatePickerPreset<T> {
  label: React.ReactNode
  value: T | (() => T)
}

export interface TimePanelOptions {
  seconds?: boolean
  use12Hours?: boolean
  minuteStep?: number
}

const SIZE_CLASSES: Record<DatePickerSize, string> = {
  sm: 'h-8 px-2.5 text-xs',
  default:
    'h-[var(--ergon-control-height,2.25rem)] px-3 py-[var(--ergon-control-py,0.5rem)] text-sm',
  lg: 'h-10 px-3.5 text-sm',
}

const STATUS_CLASSES: Record<DatePickerStatus, string> = {
  error: 'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20',
  warning: 'border-amber-500 focus-visible:border-amber-500 focus-visible:ring-amber-500/20',
}

function usePickerState<T>({
  value,
  defaultValue,
  onChange,
}: {
  value?: T
  defaultValue: T
  onChange?: (value: T) => void
}) {
  const [internal, setInternal] = React.useState(defaultValue)
  const current = value === undefined ? internal : value
  const currentRef = React.useRef(current)
  const valueRef = React.useRef(value)
  const changeRef = React.useRef(onChange)
  const prevValueRef = React.useRef(value)
  currentRef.current = current
  valueRef.current = value
  changeRef.current = onChange

  React.useEffect(() => {
    if (prevValueRef.current !== undefined && value === undefined) {
      setInternal(defaultValue)
    }
    prevValueRef.current = value
  }, [value, defaultValue])

  const set = React.useCallback((next: T | ((previous: T) => T)) => {
    const previous = currentRef.current
    const result = typeof next === 'function' ? (next as (previous: T) => T)(previous) : next
    if (Object.is(previous, result)) return
    currentRef.current = result
    if (valueRef.current === undefined) setInternal(result)
    changeRef.current?.(result)
  }, [])

  return [current, set] as const
}

function resolvePreset<T>(preset: DatePickerPreset<T>): T {
  return typeof preset.value === 'function' ? (preset.value as () => T)() : preset.value
}

function isDateBlocked(
  date: Date,
  minDate?: Date,
  maxDate?: Date,
  disabledDate?: (date: Date) => boolean,
) {
  if (minDate && date < minDate) return true
  if (maxDate && date > maxDate) return true
  return !!disabledDate?.(date)
}

function isDayBlocked(
  date: Date,
  minDate?: Date,
  maxDate?: Date,
  disabledDate?: (date: Date) => boolean,
) {
  const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999)
  const dayEnd = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0)
  if (minDate && dayStart < new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate()))
    return true
  if (maxDate && dayEnd > new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate()))
    return true
  return !!disabledDate?.(date)
}

function clampInitialDate(selected?: Date, minDate?: Date, maxDate?: Date) {
  if (selected && Number.isFinite(+selected)) return new Date(+selected)
  const now = new Date()
  if (minDate && now < minDate) return new Date(+minDate)
  if (maxDate && now > maxDate) return new Date(+maxDate)
  return now
}

/**
 * Synchronizes the visible calendar month with external date changes and resets it whenever the picker opens.
 */
const usePickerMonth = (selected?: Date, visibleMonths = 1, minDate?: Date, maxDate?: Date) => {
  const selectedTime = selected?.getTime()
  const [month, setMonth] = React.useState(() => clampInitialDate(selected, minDate, maxDate))
  const monthRef = React.useRef(month)
  monthRef.current = month

  React.useEffect(() => {
    if (selectedTime === undefined) return
    const next = new Date(selectedTime)
    const visible = Array.from({ length: visibleMonths }, (_, i) => addMonths(monthRef.current, i))
    if (!visible.some((m) => isSameMonth(m, next))) {
      setMonth(next)
    }
  }, [selectedTime, visibleMonths])

  return {
    month,
    onMonthChange: setMonth,
    onOpenChange: (open: boolean) => {
      if (open) setMonth(clampInitialDate(selected, minDate, maxDate))
    },
  }
}

function resolveTimeOptions(showTime?: boolean | TimePanelOptions): TimePanelOptions | undefined {
  if (!showTime) return undefined
  return showTime === true ? {} : showTime
}

function formatSingleValue(
  date: Date,
  picker: DatePickerGranularity,
  locale: string,
  timeZone?: string,
  showTime?: boolean | TimePanelOptions,
  customFormat?: string | ((date: Date) => string),
) {
  if (typeof customFormat === 'function') return customFormat(date)
  const dateLocale = getDateLocale(locale)
  if (customFormat) return formatDate(date, customFormat, { locale: dateLocale })
  if (picker === 'year') return String(date.getFullYear())
  if (picker === 'month')
    return new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric', timeZone }).format(
      date,
    )
  if (picker === 'quarter') return `${date.getFullYear()}-Q${getQuarter(date)}`
  if (picker === 'week')
    return `${getISOWeekYear(date)}-W${String(getISOWeek(date)).padStart(2, '0')}`
  if (showTime) {
    const opts = resolveTimeOptions(showTime)
    return new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium',
      timeStyle: opts?.seconds ? 'medium' : 'short',
      timeZone,
    }).format(date)
  }
  return new Intl.DateTimeFormat(locale, { timeZone, dateStyle: 'medium' }).format(date)
}

function formatRangeDisplay(
  range: DateRange | undefined,
  picker: DatePickerGranularity,
  locale: string,
  timeZone?: string,
  showTime?: boolean | TimePanelOptions,
  customFormat?: string | ((date: Date) => string),
) {
  if (!range?.from) return { fromText: '', toText: '', combined: '' }
  if (picker === 'date' && !showTime && !customFormat && !timeZone) {
    const dateLocale = getDateLocale(locale)
    const sameYear = range.to ? isSameYear(range.from, range.to) : true
    const fromText = formatDate(range.from, sameYear ? 'MMM d' : 'MMM d, yyyy', {
      locale: dateLocale,
    })
    const toText = range.to ? formatDate(range.to, 'MMM d, yyyy', { locale: dateLocale }) : ''
    return {
      fromText,
      toText,
      combined: toText
        ? `${fromText} – ${toText}`
        : formatDate(range.from, 'MMM d, yyyy', { locale: dateLocale }),
    }
  }
  const fromText = formatSingleValue(range.from, picker, locale, timeZone, showTime, customFormat)
  const toText = range.to
    ? formatSingleValue(range.to, picker, locale, timeZone, showTime, customFormat)
    : ''
  const sep = showTime ? ' → ' : ' – '
  return {
    fromText,
    toText,
    combined: toText ? `${fromText}${sep}${toText}` : fromText,
  }
}

function tryParseUserDate(
  raw: string,
  showTime?: boolean,
  timeZone?: string,
  picker: DatePickerGranularity = 'date',
): Date | undefined {
  const text = raw.trim()
  if (!text) return undefined
  if (/^\d{4}$/.test(text)) {
    return new Date(Number(text), 0, 1)
  }
  if (picker === 'month' && /^\d{4}-\d{2}$/.test(text)) {
    const [y, m] = text.split('-').map(Number)
    if (m >= 1 && m <= 12) return new Date(y, m - 1, 1)
  }
  if (showTime && timeZone && /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2})?$/.test(text)) {
    return fromZonedInput(text.replace(' ', 'T'), timeZone)
  }
  const patterns = showTime
    ? ['yyyy-MM-dd HH:mm:ss', 'yyyy-MM-dd HH:mm', "yyyy-MM-dd'T'HH:mm:ss", "yyyy-MM-dd'T'HH:mm"]
    : ['yyyy-MM-dd', 'MM/dd/yyyy', 'MMM d, yyyy']
  for (const pat of patterns) {
    const parsed = parseDate(text, pat, new Date())
    if (isValid(parsed)) return parsed
  }
  const native = new Date(text)
  return isValid(native) ? native : undefined
}

function getZonedTimeParts(date: Date, timeZone?: string) {
  if (timeZone) {
    const iso = toZonedInput(date, timeZone)
    if (iso) {
      const [, timePart = '00:00:00'] = iso.split('T')
      const [h, m, s] = timePart.split(':').map(Number)
      return { hours: h || 0, minutes: m || 0, seconds: s || 0 }
    }
  }
  return { hours: date.getHours(), minutes: date.getMinutes(), seconds: date.getSeconds() }
}

function applyTimeParts(
  base: Date,
  hours: number,
  minutes: number,
  seconds: number,
  timeZone?: string,
) {
  if (timeZone) {
    const [datePart] = toZonedInput(base, timeZone).split('T')
    if (datePart) {
      const hh = String(hours).padStart(2, '0')
      const mm = String(minutes).padStart(2, '0')
      const ss = String(seconds).padStart(2, '0')
      return fromZonedInput(`${datePart}T${hh}:${mm}:${ss}`, timeZone)
    }
  }
  return setSeconds(setMinutes(setHours(new Date(+base), hours), minutes), seconds)
}

function preserveDayTime(day: Date, base: Date | undefined, hasTime: boolean, timeZone?: string) {
  if (!hasTime || !base) return day
  const parts = getZonedTimeParts(base, timeZone)
  return applyTimeParts(day, parts.hours, parts.minutes, parts.seconds, timeZone)
}

function dayOrderKey(date: Date, timeZone?: string) {
  if (timeZone) {
    const [datePart] = toZonedInput(date, timeZone).split('T')
    if (datePart) return datePart
  }
  return formatDate(date, 'yyyy-MM-dd')
}

interface PickerTriggerProps {
  children: React.ReactNode
  accessibleText: string
  label?: string
  hasValue: boolean
  allowClear?: boolean
  disabled?: boolean
  readOnly?: boolean
  size?: DatePickerSize
  status?: DatePickerStatus
  onClear?: () => void
  className?: string
}

const PickerTrigger = React.forwardRef<HTMLButtonElement, PickerTriggerProps>(
  function PickerTrigger(
    {
      children,
      accessibleText,
      label,
      hasValue,
      allowClear = true,
      disabled,
      readOnly,
      size = 'default',
      status,
      onClear,
      className,
      ...rest
    },
    ref,
  ) {
    const [hovered, setHovered] = React.useState(false)
    const canClear = allowClear && hasValue && !disabled && !readOnly && !!onClear
    const showClear = hovered && canClear

    return (
      <Button
        ref={ref}
        type="button"
        variant="outline"
        disabled={disabled}
        aria-readonly={readOnly || undefined}
        aria-invalid={status === 'error' || undefined}
        aria-label={label ? `${label}: ${accessibleText}` : accessibleText}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onKeyDown={(event) => {
          if (canClear && (event.key === 'Backspace' || event.key === 'Delete')) {
            event.preventDefault()
            onClear()
          }
        }}
        className={cn(
          'w-full min-w-52 justify-between gap-2 font-normal',
          SIZE_CLASSES[size],
          status && STATUS_CLASSES[status],
          className,
        )}
        {...rest}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2 truncate">{children}</span>
        {showClear ? (
          <span
            role="button"
            tabIndex={-1}
            aria-label="Clear selection"
            className="inline-flex size-4 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              onClear()
            }}
          >
            <X className="size-3.5" />
          </span>
        ) : (
          <CalendarIcon className="size-4 shrink-0 text-muted-foreground" />
        )}
      </Button>
    )
  },
)

function TimeColumnPanel({
  value,
  timeZone,
  options,
  onChange,
}: {
  value: Date
  timeZone?: string
  options: TimePanelOptions
  onChange: (next: Date) => void
}) {
  const { hours, minutes, seconds } = getZonedTimeParts(value, timeZone)
  const minuteStep = Math.max(1, options.minuteStep ?? 1)
  const use12 = !!options.use12Hours
  const hourCount = use12 ? 12 : 24
  const minuteCount = Math.ceil(60 / minuteStep)
  const isPm = hours >= 12

  return (
    <div className="flex border-s bg-background p-2">
      <div className="flex gap-1.5">
        <div role="listbox" aria-label="Hours" className="h-56 w-12 overflow-y-auto rounded border">
          {Array.from({ length: hourCount }, (_, idx) => {
            const display = use12 ? idx + 1 : idx
            const actual = use12 ? (display % 12) + (isPm ? 12 : 0) : idx
            const selected = hours === actual
            return (
              <button
                key={idx}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => onChange(applyTimeParts(value, actual, minutes, seconds, timeZone))}
                className={cn(
                  'block w-full py-1.5 text-center text-xs transition hover:bg-muted',
                  selected && 'bg-primary/10 font-semibold text-primary',
                )}
              >
                {String(display).padStart(2, '0')}
              </button>
            )
          })}
        </div>
        <div
          role="listbox"
          aria-label="Minutes"
          className="h-56 w-12 overflow-y-auto rounded border"
        >
          {Array.from({ length: minuteCount }, (_, idx) => {
            const actual = idx * minuteStep
            const selected = minutes === actual
            return (
              <button
                key={idx}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => onChange(applyTimeParts(value, hours, actual, seconds, timeZone))}
                className={cn(
                  'block w-full py-1.5 text-center text-xs transition hover:bg-muted',
                  selected && 'bg-primary/10 font-semibold text-primary',
                )}
              >
                {String(actual).padStart(2, '0')}
              </button>
            )
          })}
        </div>
        {options.seconds && (
          <div
            role="listbox"
            aria-label="Seconds"
            className="h-56 w-12 overflow-y-auto rounded border"
          >
            {Array.from({ length: 60 }, (_, idx) => {
              const selected = seconds === idx
              return (
                <button
                  key={idx}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => onChange(applyTimeParts(value, hours, minutes, idx, timeZone))}
                  className={cn(
                    'block w-full py-1.5 text-center text-xs transition hover:bg-muted',
                    selected && 'bg-primary/10 font-semibold text-primary',
                  )}
                >
                  {String(idx).padStart(2, '0')}
                </button>
              )
            })}
          </div>
        )}
        {use12 && (
          <div className="flex flex-col gap-1">
            {(['AM', 'PM'] as const).map((period) => {
              const active = (period === 'PM') === isPm
              return (
                <Button
                  key={period}
                  type="button"
                  size="xs"
                  variant={active ? 'soft' : 'ghost'}
                  onClick={() => {
                    const nextH = period === 'PM' ? (hours % 12) + 12 : hours % 12
                    onChange(applyTimeParts(value, nextH, minutes, seconds, timeZone))
                  }}
                >
                  {period}
                </Button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

type CalendarMonthCaptionProps = React.ComponentProps<
  NonNullable<NonNullable<React.ComponentProps<typeof Calendar>['components']>['MonthCaption']>
>

interface CalendarCaptionHandler {
  locale: string
  onSelectMonth: (displayIndex: number, date: Date) => void
  onSelectYear: (displayIndex: number, date: Date) => void
}

const CalendarCaptionContext = React.createContext<CalendarCaptionHandler | null>(null)

function InteractiveMonthCaption({
  calendarMonth,
  displayIndex,
  className,
  children,
  ...divProps
}: CalendarMonthCaptionProps) {
  const ctx = React.useContext(CalendarCaptionContext)
  if (!ctx) {
    return (
      <div {...divProps} className={className}>
        {children}
      </div>
    )
  }
  const dateLocale = getDateLocale(ctx.locale)
  const monthLabel = formatDate(calendarMonth.date, 'LLLL', { locale: dateLocale })
  const yearLabel = formatDate(calendarMonth.date, 'yyyy')
  const btnClass =
    'pointer-events-auto rounded px-1.5 py-0.5 text-sm font-medium transition-colors hover:bg-accent hover:text-primary'
  return (
    <div
      {...divProps}
      className={cn(
        className,
        'pointer-events-none relative z-10 flex items-center justify-center gap-0.5',
      )}
    >
      <span className="sr-only" aria-live="polite">
        {`${monthLabel} ${yearLabel}`}
      </span>
      <button
        type="button"
        className={btnClass}
        onClick={() => ctx.onSelectMonth(displayIndex, calendarMonth.date)}
      >
        {monthLabel}
      </button>{' '}
      <button
        type="button"
        className={btnClass}
        onClick={() => ctx.onSelectYear(displayIndex, calendarMonth.date)}
      >
        {yearLabel}
      </button>
    </div>
  )
}

const CALENDAR_CAPTION_COMPONENTS = {
  MonthCaption: InteractiveMonthCaption,
}

function PeriodGridPanel({
  mode,
  viewDate,
  selected,
  range,
  hovered,
  locale,
  minDate,
  maxDate,
  disabledDate,
  onViewDateChange,
  onSelectDate,
  onHoverDate,
  onDrillUp,
}: {
  mode: 'month' | 'quarter' | 'year'
  viewDate: Date
  selected?: Date
  range?: DateRange
  hovered?: Date
  locale: string
  minDate?: Date
  maxDate?: Date
  disabledDate?: (date: Date) => boolean
  onViewDateChange: (next: Date) => void
  onSelectDate: (date: Date) => void
  onHoverDate?: (date: Date | undefined) => void
  onDrillUp?: () => void
}) {
  const year = viewDate.getFullYear()
  const decadeStart = Math.floor(year / 10) * 10

  const isInRange = (cell: Date, granularity: 'month' | 'quarter' | 'year') => {
    const start = range?.from
    const end = range?.to ?? (range?.from && hovered ? hovered : undefined)
    if (!start) return { isStart: false, isEnd: false, inBetween: false }
    const normalize = (d: Date) =>
      granularity === 'year'
        ? d.getFullYear()
        : granularity === 'quarter'
          ? d.getFullYear() * 4 + (getQuarter(d) - 1)
          : d.getFullYear() * 12 + d.getMonth()
    const c = normalize(cell)
    const a = normalize(start)
    const b = end ? normalize(end) : a
    const lo = Math.min(a, b)
    const hi = Math.max(a, b)
    return {
      isStart: c === lo,
      isEnd: c === hi && !!end,
      inBetween: c > lo && c < hi,
    }
  }

  if (mode === 'year') {
    const years = Array.from({ length: 12 }, (_, i) => decadeStart - 1 + i)
    return (
      <div className="w-64 p-3">
        <div className="mb-3 flex items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Previous decade"
            onClick={() => onViewDateChange(new Date(year - 10, viewDate.getMonth(), 1))}
          >
            <ChevronsLeft className="size-4" />
          </Button>
          <span className="text-sm font-medium">
            {decadeStart}–{decadeStart + 9}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Next decade"
            onClick={() => onViewDateChange(new Date(year + 10, viewDate.getMonth(), 1))}
          >
            <ChevronsRight className="size-4" />
          </Button>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {years.map((y, idx) => {
            const cellDate = new Date(y, 0, 1)
            const outside = idx === 0 || idx === 11
            const blocked =
              (minDate && y < minDate.getFullYear()) ||
              (maxDate && y > maxDate.getFullYear()) ||
              !!disabledDate?.(cellDate)
            const isSelected = selected && selected.getFullYear() === y
            const r = isInRange(cellDate, 'year')
            return (
              <Button
                key={y}
                type="button"
                size="sm"
                disabled={blocked}
                variant={
                  isSelected || r.isStart || r.isEnd ? 'default' : r.inBetween ? 'soft' : 'ghost'
                }
                className={cn('h-9 font-normal', outside && 'text-muted-foreground')}
                onMouseEnter={() => onHoverDate?.(cellDate)}
                onMouseLeave={() => onHoverDate?.(undefined)}
                onClick={() => onSelectDate(cellDate)}
              >
                {y}
              </Button>
            )
          })}
        </div>
      </div>
    )
  }

  if (mode === 'quarter') {
    return (
      <div className="w-64 p-3">
        <div className="mb-3 flex items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Previous year"
            onClick={() => onViewDateChange(new Date(year - 1, 0, 1))}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={onDrillUp}>
            {year}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Next year"
            onClick={() => onViewDateChange(new Date(year + 1, 0, 1))}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {[1, 2, 3, 4].map((q) => {
            const cellDate = new Date(year, (q - 1) * 3, 1)
            const blocked = isDayBlocked(cellDate, minDate, maxDate, disabledDate)
            const isSelected =
              selected && selected.getFullYear() === year && getQuarter(selected) === q
            const r = isInRange(cellDate, 'quarter')
            return (
              <Button
                key={q}
                type="button"
                size="sm"
                disabled={blocked}
                variant={
                  isSelected || r.isStart || r.isEnd ? 'default' : r.inBetween ? 'soft' : 'ghost'
                }
                className="h-10 font-normal"
                onMouseEnter={() => onHoverDate?.(cellDate)}
                onMouseLeave={() => onHoverDate?.(undefined)}
                onClick={() => onSelectDate(cellDate)}
              >
                Q{q}
              </Button>
            )
          })}
        </div>
      </div>
    )
  }

  const months = Array.from({ length: 12 }, (_, m) => ({
    month: m,
    label: new Intl.DateTimeFormat(locale, { month: 'short' }).format(new Date(year, m, 1)),
  }))

  return (
    <div className="w-64 p-3">
      <div className="mb-3 flex items-center justify-between">
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="Previous year"
          onClick={() => onViewDateChange(new Date(year - 1, viewDate.getMonth(), 1))}
        >
          <ChevronLeft className="size-4" />
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onDrillUp}>
          {year}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="Next year"
          onClick={() => onViewDateChange(new Date(year + 1, viewDate.getMonth(), 1))}
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {months.map(({ month: m, label }) => {
          const cellDate = new Date(year, m, 1)
          const blocked =
            (minDate &&
              new Date(year, m + 1, 0) < new Date(minDate.getFullYear(), minDate.getMonth(), 1)) ||
            (maxDate && cellDate > new Date(maxDate.getFullYear(), maxDate.getMonth(), 1)) ||
            !!disabledDate?.(cellDate)
          const isSelected = selected && isSameMonth(selected, cellDate)
          const r = isInRange(cellDate, 'month')
          return (
            <Button
              key={m}
              type="button"
              size="sm"
              disabled={blocked}
              variant={
                isSelected || r.isStart || r.isEnd ? 'default' : r.inBetween ? 'soft' : 'ghost'
              }
              className="h-9 font-normal"
              onMouseEnter={() => onHoverDate?.(cellDate)}
              onMouseLeave={() => onHoverDate?.(undefined)}
              onClick={() => onSelectDate(cellDate)}
            >
              {label}
            </Button>
          )
        })}
      </div>
    </div>
  )
}

function PresetsPanel<T>({
  presets,
  onSelect,
  onHover,
}: {
  presets: DatePickerPreset<T>[]
  onSelect: (value: T) => void
  onHover?: (value: T | undefined) => void
}) {
  if (!presets.length) return null
  return (
    <div className="flex flex-col gap-1 border-e p-2">
      {presets.map((preset, index) => (
        <Button
          key={index}
          type="button"
          size="xs"
          variant="ghost"
          className="justify-start font-normal whitespace-nowrap"
          onMouseEnter={() => onHover?.(resolvePreset(preset))}
          onMouseLeave={() => onHover?.(undefined)}
          onClick={() => onSelect(resolvePreset(preset))}
        >
          {preset.label}
        </Button>
      ))}
    </div>
  )
}

export interface DatePickerProps {
  value?: Date
  defaultValue?: Date
  onValueChange?: (date: Date | undefined) => void
  picker?: DatePickerGranularity
  showTime?: boolean | TimePanelOptions
  presets?: DatePickerPreset<Date>[]
  allowClear?: boolean
  needConfirm?: boolean
  disabled?: boolean
  readOnly?: boolean
  placeholder?: string
  label?: string
  status?: DatePickerStatus
  size?: DatePickerSize
  minDate?: Date
  maxDate?: Date
  disabledDate?: (date: Date) => boolean
  locale?: string
  timeZone?: string
  format?: string | ((date: Date) => string)
  className?: string
}

/**
 * Unified single-value date, week, month, quarter, year, and date-time picker with presets, clear control, and controllable state.
 */
export function DatePicker({
  value,
  defaultValue,
  onValueChange,
  picker = 'date',
  showTime,
  presets = [],
  allowClear = true,
  needConfirm,
  disabled,
  readOnly,
  placeholder,
  label,
  status,
  size = 'default',
  minDate,
  maxDate,
  disabledDate,
  locale,
  timeZone,
  format: customFormat,
  className,
}: DatePickerProps) {
  const [selected, setSelected] = usePickerState<Date | undefined>({
    value,
    defaultValue,
    onChange: onValueChange,
  })
  const [open, setOpen] = React.useState(false)
  const [panelView, setPanelView] = React.useState<DatePickerGranularity>(picker)
  const [yearReturnView, setYearReturnView] = React.useState<DatePickerGranularity>(picker)
  const [draft, setDraft] = React.useState<Date | undefined>(selected)
  const [textInput, setTextInput] = React.useState('')
  const [parseError, setParseError] = React.useState('')

  const timeOptions = resolveTimeOptions(showTime && picker === 'date' ? showTime : undefined)
  const confirmRequired = needConfirm ?? !!timeOptions
  const config = useUIConfig()
  const resolvedLocale = locale ?? config.locale
  const {
    month,
    onMonthChange,
    onOpenChange: syncMonth,
  } = usePickerMonth(selected, 1, minDate, maxDate)

  React.useEffect(() => {
    setPanelView(picker)
    setYearReturnView(picker)
  }, [picker])

  React.useEffect(() => {
    setDraft(selected)
  }, [selected])

  const defaultPlaceholder =
    picker === 'month'
      ? 'Select month'
      : picker === 'quarter'
        ? 'Select quarter'
        : picker === 'year'
          ? 'Select year'
          : picker === 'week'
            ? 'Select week'
            : timeOptions
              ? 'Select date & time'
              : 'Choose a date'
  const resolvedPlaceholder = placeholder ?? defaultPlaceholder
  const activeValue = open && confirmRequired ? draft : selected
  const displayText = selected
    ? formatSingleValue(selected, picker, resolvedLocale, timeZone, showTime, customFormat)
    : resolvedPlaceholder

  const commitDate = (next: Date | undefined, closeAfter = !confirmRequired) => {
    if (readOnly) return
    if (
      next &&
      isDateBlocked(next, minDate, maxDate, disabledDate) &&
      picker === 'date' &&
      timeOptions
    ) {
      setParseError('Choose a date within the allowed range')
      return
    }
    setParseError('')
    setDraft(next)
    if (confirmRequired && !closeAfter) return
    setSelected(next)
    if (closeAfter) setOpen(false)
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (disabled || (readOnly && nextOpen)) return
    setOpen(nextOpen)
    syncMonth(nextOpen)
    if (nextOpen) {
      setPanelView(picker)
      setYearReturnView(picker)
      setDraft(selected)
      setParseError('')
      setTextInput(
        selected
          ? picker === 'year'
            ? String(selected.getFullYear())
            : picker === 'month'
              ? formatDate(selected, 'yyyy-MM')
              : timeOptions && timeZone
                ? toZonedInput(selected, timeZone)
                    .slice(0, timeOptions.seconds ? 19 : 16)
                    .replace('T', ' ')
                : formatDate(selected, timeOptions ? 'yyyy-MM-dd HH:mm' : 'yyyy-MM-dd')
          : '',
      )
    }
  }

  const handleDaySelect = (day: Date | undefined) => {
    if (!day) {
      commitDate(undefined, false)
      return
    }
    let next = new Date(+day)
    if (picker === 'week') {
      next = startOfWeek(day, { weekStartsOn: 1 })
    } else if (timeOptions) {
      const baseTime = draft ?? selected ?? new Date()
      const parts = getZonedTimeParts(baseTime, timeZone)
      next = applyTimeParts(day, parts.hours, parts.minutes, parts.seconds, timeZone)
    }
    commitDate(next, !confirmRequired)
  }

  const todayBlocked = isDayBlocked(new Date(), minDate, maxDate, disabledDate)

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <PickerTrigger
          accessibleText={displayText}
          label={label}
          hasValue={!!selected}
          allowClear={allowClear}
          disabled={disabled}
          readOnly={readOnly}
          size={size}
          status={status}
          className={className}
          onClear={() => {
            setSelected(undefined)
            setDraft(undefined)
          }}
        >
          <span className={cn('truncate', !selected && 'text-muted-foreground')}>
            {displayText}
          </span>
        </PickerTrigger>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <div className="flex flex-col">
          <div className="flex items-center gap-2 border-b px-3 py-2">
            <Input
              aria-label={label ? `${label} input` : 'Type date'}
              placeholder={
                picker === 'year'
                  ? 'YYYY'
                  : picker === 'month'
                    ? 'YYYY-MM'
                    : timeOptions
                      ? 'YYYY-MM-DD HH:mm'
                      : 'YYYY-MM-DD'
              }
              value={textInput}
              onChange={(e) => {
                setTextInput(e.target.value)
                setParseError('')
              }}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return
                e.preventDefault()
                try {
                  const parsed = tryParseUserDate(textInput, !!timeOptions, timeZone, picker)
                  if (!parsed) {
                    setParseError('Enter a valid date')
                    return
                  }
                  if (isDayBlocked(parsed, minDate, maxDate, disabledDate)) {
                    setParseError('Choose a date within the allowed range')
                    return
                  }
                  onMonthChange(parsed)
                  commitDate(parsed, true)
                } catch (err) {
                  setParseError(err instanceof Error ? err.message : String(err))
                }
              }}
              className="h-7 text-xs"
            />
          </div>
          {parseError && (
            <p
              role="alert"
              className="border-b bg-destructive/5 px-3 py-1 text-xs text-destructive"
            >
              {parseError}
            </p>
          )}
          <div className="flex">
            {presets.length > 0 && (
              <PresetsPanel
                presets={presets}
                onSelect={(next) => {
                  onMonthChange(next)
                  commitDate(next, true)
                }}
              />
            )}
            {panelView === 'month' || panelView === 'quarter' || panelView === 'year' ? (
              <PeriodGridPanel
                mode={panelView}
                viewDate={month}
                selected={activeValue}
                locale={resolvedLocale}
                minDate={minDate}
                maxDate={maxDate}
                disabledDate={disabledDate}
                onViewDateChange={onMonthChange}
                onDrillUp={() => {
                  setYearReturnView(panelView)
                  setPanelView('year')
                }}
                onSelectDate={(cellDate) => {
                  if (panelView === 'year' && picker !== 'year') {
                    onMonthChange(new Date(cellDate.getFullYear(), month.getMonth(), 1))
                    setPanelView(yearReturnView)
                    return
                  }
                  if (panelView === 'month' && (picker === 'date' || picker === 'week')) {
                    onMonthChange(new Date(cellDate.getFullYear(), cellDate.getMonth(), 1))
                    setPanelView(picker)
                    return
                  }
                  const normalized =
                    panelView === 'month'
                      ? startOfMonth(cellDate)
                      : panelView === 'quarter'
                        ? startOfQuarter(cellDate)
                        : new Date(cellDate.getFullYear(), 0, 1)
                  commitDate(normalized, !confirmRequired)
                }}
              />
            ) : (
              <CalendarCaptionContext.Provider
                value={{
                  locale: resolvedLocale,
                  onSelectMonth: () => setPanelView('month'),
                  onSelectYear: () => {
                    setYearReturnView(panelView)
                    setPanelView('year')
                  },
                }}
              >
                <Calendar
                  mode="single"
                  locale={getDateLocale(resolvedLocale)}
                  timeZone={timeZone}
                  showWeekNumber={picker === 'week'}
                  selected={activeValue}
                  month={month}
                  onMonthChange={onMonthChange}
                  components={CALENDAR_CAPTION_COMPONENTS}
                  modifiers={
                    picker === 'week' && activeValue
                      ? {
                          week_selected: {
                            from: startOfWeek(activeValue, { weekStartsOn: 1 }),
                            to: endOfWeek(activeValue, { weekStartsOn: 1 }),
                          },
                        }
                      : undefined
                  }
                  modifiersClassNames={
                    picker === 'week'
                      ? { week_selected: 'bg-primary/15 text-primary rounded-md' }
                      : undefined
                  }
                  onSelect={handleDaySelect}
                  disabled={[
                    ...(minDate ? [{ before: minDate }] : []),
                    ...(maxDate ? [{ after: maxDate }] : []),
                    ...(disabledDate ? [disabledDate] : []),
                  ]}
                  autoFocus
                />
              </CalendarCaptionContext.Provider>
            )}
            {timeOptions && panelView === 'date' && (
              <TimeColumnPanel
                value={draft ?? selected ?? new Date()}
                timeZone={timeZone}
                options={timeOptions}
                onChange={(next) => {
                  try {
                    commitDate(next, false)
                  } catch (err) {
                    setParseError(err instanceof Error ? err.message : String(err))
                  }
                }}
              />
            )}
          </div>
          <div className="flex items-center justify-between gap-2 border-t px-3 py-2">
            <div className="flex items-center gap-1">
              {picker === 'date' && (
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  disabled={todayBlocked}
                  onClick={() => {
                    const now = new Date()
                    onMonthChange(now)
                    setPanelView(picker)
                    commitDate(now, !confirmRequired)
                  }}
                >
                  {timeOptions ? 'Now' : 'Today'}
                </Button>
              )}
              {allowClear && (activeValue || selected) && (
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  onClick={() => {
                    setSelected(undefined)
                    setDraft(undefined)
                    setOpen(false)
                  }}
                >
                  Clear
                </Button>
              )}
            </div>
            {confirmRequired && (
              <Button
                type="button"
                size="xs"
                onClick={() => {
                  if (draft && isDateBlocked(draft, minDate, maxDate, disabledDate)) {
                    setParseError('Choose a date within the allowed range')
                    return
                  }
                  setSelected(draft)
                  setOpen(false)
                }}
              >
                OK
              </Button>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}

export interface DateRangePickerProps {
  value?: DateRange
  defaultValue?: DateRange
  onValueChange?: (range: DateRange | undefined) => void
  picker?: DatePickerGranularity
  showTime?: boolean | TimePanelOptions
  presets?: DatePickerPreset<DateRange>[]
  allowClear?: boolean
  allowEmpty?: [boolean, boolean]
  needConfirm?: boolean
  disabled?: boolean
  readOnly?: boolean
  placeholder?: string | [string, string]
  separator?: React.ReactNode
  label?: string
  status?: DatePickerStatus
  size?: DatePickerSize
  minDate?: Date
  maxDate?: Date
  disabledDate?: (date: Date) => boolean
  locale?: string
  timeZone?: string
  format?: string | ((date: Date) => string)
  className?: string
}

/**
 * Dual-panel range picker for dates, weeks, months, quarters, years, and date-times with presets, clear control, and controllable state.
 */
export function DateRangePicker({
  value,
  defaultValue,
  onValueChange,
  picker = 'date',
  showTime,
  presets = [],
  allowClear = true,
  allowEmpty = [false, false],
  needConfirm,
  disabled,
  readOnly,
  placeholder = 'Choose a date range',
  separator = '→',
  label,
  status,
  size = 'default',
  minDate,
  maxDate,
  disabledDate,
  locale,
  timeZone,
  format: customFormat,
  className,
}: DateRangePickerProps) {
  const [selected, setSelected] = usePickerState<DateRange | undefined>({
    value,
    defaultValue,
    onChange: onValueChange,
  })
  const [open, setOpen] = React.useState(false)
  const [rangeDrill, setRangeDrill] = React.useState<{
    mode: 'month' | 'year'
    paneIndex: number
    returnTo: DatePickerGranularity
  } | null>(null)
  const [draft, setDraft] = React.useState<DateRange | undefined>(selected)
  const [hoveredDate, setHoveredDate] = React.useState<Date | undefined>(undefined)
  const [timeEndpoint, setTimeEndpoint] = React.useState<'from' | 'to'>('from')

  const timeOptions = resolveTimeOptions(showTime && picker === 'date' ? showTime : undefined)
  const confirmRequired = needConfirm ?? !!timeOptions
  const config = useUIConfig()
  const resolvedLocale = locale ?? config.locale
  const visibleCount = picker === 'date' || picker === 'week' ? 2 : 1
  const {
    month,
    onMonthChange,
    onOpenChange: syncMonth,
  } = usePickerMonth(selected?.from ?? selected?.to, visibleCount, minDate, maxDate)

  React.useEffect(() => {
    setDraft(selected)
  }, [selected])

  const activeRange = open && confirmRequired ? draft : selected
  const { fromText, toText, combined } = formatRangeDisplay(
    selected,
    picker,
    resolvedLocale,
    timeZone,
    showTime,
    customFormat,
  )
  const tuplePlaceholder = Array.isArray(placeholder) ? placeholder : undefined
  const accessibleText =
    combined || (Array.isArray(placeholder) ? `${placeholder[0]} – ${placeholder[1]}` : placeholder)

  const commitRange = (next: DateRange | undefined, closeAfter: boolean) => {
    if (readOnly) return
    const normalized = next && (next.from || next.to) ? next : undefined
    setDraft(normalized)
    if (confirmRequired && !closeAfter) return
    setSelected(normalized)
    if (closeAfter) setOpen(false)
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (disabled || (readOnly && nextOpen)) return
    setOpen(nextOpen)
    syncMonth(nextOpen)
    if (nextOpen) {
      setRangeDrill(null)
      setDraft(selected)
      setHoveredDate(undefined)
      setTimeEndpoint('from')
    }
  }

  const handlePeriodSelect = (cellDate: Date) => {
    const current = activeRange
    if (!current?.from || (current.from && current.to)) {
      commitRange({ from: cellDate, to: undefined }, false)
      return
    }
    const ordered: DateRange =
      cellDate < current.from
        ? { from: cellDate, to: current.from }
        : { from: current.from, to: cellDate }
    commitRange(ordered, !confirmRequired)
  }

  const handleDayRangeSelect = (nextRange: DateRange | undefined, triggerDate?: Date) => {
    if (!triggerDate) {
      commitRange(nextRange, false)
      return
    }
    const fromBase = draft?.from ?? selected?.from
    const toBase = draft?.to ?? selected?.to
    // First click in an empty or completed range begins a fresh range without auto-completing from === to.
    if (!activeRange?.from || (activeRange.from && activeRange.to)) {
      const from = preserveDayTime(triggerDate, fromBase, !!timeOptions, timeZone)
      commitRange({ from, to: undefined }, false)
      return
    }
    const isEarlier = dayOrderKey(triggerDate, timeZone) < dayOrderKey(activeRange.from, timeZone)
    const ordered: DateRange = isEarlier
      ? {
          from: preserveDayTime(triggerDate, fromBase, !!timeOptions, timeZone),
          to: preserveDayTime(activeRange.from, toBase, !!timeOptions, timeZone),
        }
      : {
          from: activeRange.from,
          to: preserveDayTime(triggerDate, toBase, !!timeOptions, timeZone),
        }
    commitRange(ordered, !confirmRequired)
  }

  const canConfirm = Boolean(
    activeRange && (activeRange.from || allowEmpty[0]) && (activeRange.to || allowEmpty[1]),
  )

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <PickerTrigger
          accessibleText={accessibleText}
          label={label}
          hasValue={Boolean(selected?.from || selected?.to)}
          allowClear={allowClear}
          disabled={disabled}
          readOnly={readOnly}
          size={size}
          status={status}
          className={cn('min-w-60', className)}
          onClear={() => {
            setSelected(undefined)
            setDraft(undefined)
          }}
        >
          {selected?.from || tuplePlaceholder ? (
            <span className="flex min-w-0 flex-1 items-center gap-1.5 truncate">
              <span className={cn('truncate', !fromText && 'text-muted-foreground')}>
                {fromText || tuplePlaceholder?.[0] || 'Start'}
              </span>
              <span className="shrink-0 text-muted-foreground">{separator}</span>
              <span className={cn('truncate', !toText && 'text-muted-foreground')}>
                {toText || tuplePlaceholder?.[1] || 'End'}
              </span>
            </span>
          ) : (
            <span className="truncate text-muted-foreground">{placeholder}</span>
          )}
        </PickerTrigger>
      </PopoverTrigger>
      <PopoverContent className="w-auto max-w-[95vw] overflow-auto p-0" align="start">
        <div className="flex flex-col">
          <div className="flex">
            {presets.length > 0 && (
              <PresetsPanel
                presets={presets}
                onHover={(val) => setHoveredDate(val?.to ?? val?.from)}
                onSelect={(val) => {
                  if (val.from) onMonthChange(val.from)
                  commitRange(val, true)
                }}
              />
            )}
            {rangeDrill ? (
              <PeriodGridPanel
                mode={rangeDrill.mode}
                viewDate={addMonths(month, rangeDrill.paneIndex)}
                range={activeRange}
                hovered={hoveredDate}
                locale={resolvedLocale}
                minDate={minDate}
                maxDate={maxDate}
                disabledDate={disabledDate}
                onViewDateChange={(nextView) =>
                  onMonthChange(rangeDrill.paneIndex === 1 ? addMonths(nextView, -1) : nextView)
                }
                onHoverDate={setHoveredDate}
                onDrillUp={() =>
                  setRangeDrill((prev) =>
                    prev ? { ...prev, mode: 'year', returnTo: 'month' } : null,
                  )
                }
                onSelectDate={(cellDate) => {
                  const paneDate = addMonths(month, rangeDrill.paneIndex)
                  const target =
                    rangeDrill.mode === 'year'
                      ? new Date(cellDate.getFullYear(), paneDate.getMonth(), 1)
                      : new Date(cellDate.getFullYear(), cellDate.getMonth(), 1)
                  onMonthChange(rangeDrill.paneIndex === 1 ? addMonths(target, -1) : target)
                  if (
                    rangeDrill.mode === 'year' &&
                    rangeDrill.returnTo === 'month' &&
                    picker !== 'month'
                  ) {
                    setRangeDrill({
                      mode: 'month',
                      paneIndex: rangeDrill.paneIndex,
                      returnTo: picker,
                    })
                    return
                  }
                  setRangeDrill(null)
                }}
              />
            ) : picker === 'month' || picker === 'quarter' || picker === 'year' ? (
              <PeriodGridPanel
                mode={picker}
                viewDate={month}
                range={activeRange}
                hovered={hoveredDate}
                locale={resolvedLocale}
                minDate={minDate}
                maxDate={maxDate}
                disabledDate={disabledDate}
                onViewDateChange={onMonthChange}
                onDrillUp={
                  picker === 'month' || picker === 'quarter'
                    ? () => setRangeDrill({ mode: 'year', paneIndex: 0, returnTo: picker })
                    : undefined
                }
                onHoverDate={setHoveredDate}
                onSelectDate={handlePeriodSelect}
              />
            ) : (
              <CalendarCaptionContext.Provider
                value={{
                  locale: resolvedLocale,
                  onSelectMonth: (paneIndex) =>
                    setRangeDrill({ mode: 'month', paneIndex, returnTo: picker }),
                  onSelectYear: (paneIndex) =>
                    setRangeDrill({ mode: 'year', paneIndex, returnTo: picker }),
                }}
              >
                <Calendar
                  mode="range"
                  numberOfMonths={2}
                  locale={getDateLocale(resolvedLocale)}
                  timeZone={timeZone}
                  showWeekNumber={picker === 'week'}
                  selected={activeRange}
                  month={month}
                  onMonthChange={onMonthChange}
                  components={CALENDAR_CAPTION_COMPONENTS}
                  onSelect={handleDayRangeSelect}
                  disabled={[
                    ...(minDate ? [{ before: minDate }] : []),
                    ...(maxDate ? [{ after: maxDate }] : []),
                    ...(disabledDate ? [disabledDate] : []),
                  ]}
                  autoFocus
                />
              </CalendarCaptionContext.Provider>
            )}
            {timeOptions && picker === 'date' && !rangeDrill && (
              <div className="flex flex-col border-s">
                <div className="flex gap-1 border-b p-1.5">
                  <Button
                    type="button"
                    size="xs"
                    variant={timeEndpoint === 'from' ? 'secondary' : 'ghost'}
                    onClick={() => setTimeEndpoint('from')}
                  >
                    Start
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    variant={timeEndpoint === 'to' ? 'secondary' : 'ghost'}
                    onClick={() => setTimeEndpoint('to')}
                  >
                    End
                  </Button>
                </div>
                <TimeColumnPanel
                  value={
                    (timeEndpoint === 'from' ? activeRange?.from : activeRange?.to) ?? new Date()
                  }
                  timeZone={timeZone}
                  options={timeOptions}
                  onChange={(nextDate) => {
                    const base = activeRange ?? { from: undefined, to: undefined }
                    const updated: DateRange =
                      timeEndpoint === 'from'
                        ? { from: nextDate, to: base.to }
                        : { from: base.from ?? nextDate, to: nextDate }
                    commitRange(updated, false)
                  }}
                />
              </div>
            )}
          </div>
          <div className="flex items-center justify-between gap-2 border-t px-3 py-2 text-xs">
            <span className="text-muted-foreground">
              {activeRange?.from
                ? formatRangeDisplay(
                    activeRange,
                    picker,
                    resolvedLocale,
                    timeZone,
                    showTime,
                    customFormat,
                  ).combined
                : 'Select start and end'}
            </span>
            <div className="flex items-center gap-1.5">
              {allowClear && (activeRange?.from || activeRange?.to) && (
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  onClick={() => {
                    setSelected(undefined)
                    setDraft(undefined)
                  }}
                >
                  Clear
                </Button>
              )}
              {confirmRequired && (
                <Button
                  type="button"
                  size="xs"
                  disabled={!canConfirm}
                  onClick={() => {
                    setSelected(draft)
                    setOpen(false)
                  }}
                >
                  OK
                </Button>
              )}
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}

export interface MultiDatePickerProps {
  value?: Date[]
  defaultValue?: Date[]
  onValueChange?: (dates: Date[]) => void
  presets?: DatePickerPreset<Date[]>[]
  allowClear?: boolean
  disabled?: boolean
  readOnly?: boolean
  placeholder?: string
  label?: string
  maxTagCount?: number
  status?: DatePickerStatus
  size?: DatePickerSize
  minDate?: Date
  maxDate?: Date
  disabledDate?: (date: Date) => boolean
  locale?: string
  timeZone?: string
  className?: string
}

/**
 * Multi-date selector with removable tag chips, presets, clear control, and controllable state.
 */
export function MultiDatePicker({
  value,
  defaultValue = [],
  onValueChange,
  presets = [],
  allowClear = true,
  disabled,
  readOnly,
  placeholder = 'Choose multiple dates',
  label,
  maxTagCount = 2,
  status,
  size = 'default',
  minDate,
  maxDate,
  disabledDate,
  locale,
  timeZone,
  className,
}: MultiDatePickerProps) {
  const [selected, setSelected] = usePickerState<Date[]>({
    value,
    defaultValue,
    onChange: onValueChange,
  })
  const [open, setOpen] = React.useState(false)
  const [panelView, setPanelView] = React.useState<'date' | 'month' | 'year'>('date')
  const [yearReturnView, setYearReturnView] = React.useState<'date' | 'month'>('date')
  const config = useUIConfig()
  const resolvedLocale = locale ?? config.locale
  const {
    month,
    onMonthChange,
    onOpenChange: syncMonth,
  } = usePickerMonth(selected[0], 1, minDate, maxDate)

  const accessibleText = selected.length ? `${selected.length} dates selected` : placeholder
  const visibleTags = selected.slice(0, maxTagCount)
  const hiddenCount = Math.max(0, selected.length - maxTagCount)

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        if (disabled || (readOnly && nextOpen)) return
        setOpen(nextOpen)
        if (nextOpen) setPanelView('date')
        syncMonth(nextOpen)
      }}
    >
      <PopoverTrigger asChild>
        <PickerTrigger
          accessibleText={accessibleText}
          label={label}
          hasValue={selected.length > 0}
          allowClear={allowClear}
          disabled={disabled}
          readOnly={readOnly}
          size={size}
          status={status}
          className={className}
          onClear={() => setSelected([])}
        >
          {selected.length ? (
            <span className="flex min-w-0 flex-wrap items-center gap-1">
              {visibleTags.map((d) => (
                <span
                  key={+d}
                  className="inline-flex items-center rounded bg-secondary px-1.5 py-0.5 text-xs text-secondary-foreground"
                >
                  {new Intl.DateTimeFormat(resolvedLocale, {
                    month: 'short',
                    day: 'numeric',
                    timeZone,
                  }).format(d)}
                </span>
              ))}
              {hiddenCount > 0 && (
                <span className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
                  +{hiddenCount}
                </span>
              )}
            </span>
          ) : (
            <span className="truncate text-muted-foreground">{placeholder}</span>
          )}
        </PickerTrigger>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <div className="flex flex-col">
          <div className="flex">
            {presets.length > 0 && (
              <PresetsPanel
                presets={presets}
                onSelect={(dates) => {
                  setSelected(dates)
                  if (dates[0]) onMonthChange(dates[0])
                }}
              />
            )}
            {panelView === 'month' || panelView === 'year' ? (
              <PeriodGridPanel
                mode={panelView}
                viewDate={month}
                locale={resolvedLocale}
                minDate={minDate}
                maxDate={maxDate}
                disabledDate={disabledDate}
                onViewDateChange={onMonthChange}
                onDrillUp={() => {
                  setYearReturnView('month')
                  setPanelView('year')
                }}
                onSelectDate={(cellDate) => {
                  if (panelView === 'year') {
                    onMonthChange(new Date(cellDate.getFullYear(), month.getMonth(), 1))
                    setPanelView(yearReturnView)
                    return
                  }
                  onMonthChange(new Date(cellDate.getFullYear(), cellDate.getMonth(), 1))
                  setPanelView('date')
                }}
              />
            ) : (
              <CalendarCaptionContext.Provider
                value={{
                  locale: resolvedLocale,
                  onSelectMonth: () => setPanelView('month'),
                  onSelectYear: () => {
                    setYearReturnView('date')
                    setPanelView('year')
                  },
                }}
              >
                <Calendar
                  mode="multiple"
                  locale={getDateLocale(resolvedLocale)}
                  timeZone={timeZone}
                  selected={selected}
                  month={month}
                  onMonthChange={onMonthChange}
                  components={CALENDAR_CAPTION_COMPONENTS}
                  onSelect={(dates) => setSelected(dates ?? [])}
                  disabled={[
                    ...(minDate ? [{ before: minDate }] : []),
                    ...(maxDate ? [{ after: maxDate }] : []),
                    ...(disabledDate ? [disabledDate] : []),
                  ]}
                  autoFocus
                />
              </CalendarCaptionContext.Provider>
            )}
          </div>
          <div className="flex items-center justify-between border-t px-3 py-2 text-xs">
            <span className="text-muted-foreground">{selected.length} selected</span>
            <div className="flex gap-1.5">
              {allowClear && selected.length > 0 && (
                <Button type="button" size="xs" variant="ghost" onClick={() => setSelected([])}>
                  Clear
                </Button>
              )}
              <Button type="button" size="xs" onClick={() => setOpen(false)}>
                Done
              </Button>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}

export function DateTimePicker({
  value,
  defaultValue,
  onValueChange,
  disabled,
  readOnly,
  timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone,
  label = 'Date and time',
  placeholder = 'Select date & time',
  min,
  max,
  locale,
  allowClear = true,
  status,
  size,
  presets,
}: {
  value?: Date
  defaultValue?: Date
  onValueChange?: (value: Date | undefined) => void
  disabled?: boolean
  readOnly?: boolean
  timeZone?: string
  label?: string
  placeholder?: string
  min?: Date
  max?: Date
  locale?: string
  allowClear?: boolean
  status?: DatePickerStatus
  size?: DatePickerSize
  presets?: DatePickerPreset<Date>[]
}) {
  return (
    <DatePicker
      value={value}
      defaultValue={defaultValue}
      onValueChange={onValueChange}
      showTime
      disabled={disabled}
      readOnly={readOnly}
      timeZone={timeZone}
      label={label}
      placeholder={placeholder}
      minDate={min}
      maxDate={max}
      locale={locale}
      allowClear={allowClear}
      status={status}
      size={size}
      presets={presets}
    />
  )
}

/**
 * Edits start and end date-times through a unified dual-calendar and time-column popover, updating the trigger label with the selected range.
 */
export function DateTimeRangePicker({
  value,
  defaultValue,
  onValueChange,
  label,
  placeholder = 'Choose date-time range',
  ...props
}: {
  value?: DateRange
  defaultValue?: DateRange
  onValueChange?: (value: DateRange | undefined) => void
  disabled?: boolean
  readOnly?: boolean
  timeZone?: string
  locale?: string
  label?: string
  placeholder?: string | [string, string]
  allowClear?: boolean
  status?: DatePickerStatus
  size?: DatePickerSize
  presets?: DatePickerPreset<DateRange>[]
}) {
  return (
    <DateRangePicker
      {...props}
      value={value}
      defaultValue={defaultValue}
      onValueChange={onValueChange}
      showTime
      label={label}
      placeholder={placeholder}
    />
  )
}

export function MonthPicker({
  value,
  defaultValue = '',
  onValueChange,
  disabled,
  readOnly,
  placeholder = 'Select month',
  allowClear = true,
  status,
  size,
  locale,
}: {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  disabled?: boolean
  readOnly?: boolean
  placeholder?: string
  allowClear?: boolean
  status?: DatePickerStatus
  size?: DatePickerSize
  locale?: string
}) {
  const [current, setCurrent] = usePickerState({
    value,
    defaultValue,
    onChange: onValueChange,
  })
  const parsed = React.useMemo(() => {
    if (!/^\d{4}-\d{2}$/.test(current)) return undefined
    const d = parseDate(`${current}-01`, 'yyyy-MM-dd', new Date())
    return isValid(d) ? d : undefined
  }, [current])
  return (
    <DatePicker
      picker="month"
      value={parsed}
      onValueChange={(next) => setCurrent(next ? formatDate(next, 'yyyy-MM') : '')}
      disabled={disabled}
      readOnly={readOnly}
      placeholder={placeholder}
      allowClear={allowClear}
      status={status}
      size={size}
      locale={locale}
    />
  )
}

export function WeekPicker({
  value,
  defaultValue = '',
  onValueChange,
  disabled,
  readOnly,
  placeholder = 'Select week',
  allowClear = true,
  status,
  size,
  locale,
}: {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  disabled?: boolean
  readOnly?: boolean
  placeholder?: string
  allowClear?: boolean
  status?: DatePickerStatus
  size?: DatePickerSize
  locale?: string
}) {
  const [current, setCurrent] = usePickerState({
    value,
    defaultValue,
    onChange: onValueChange,
  })
  const parsed = React.useMemo(() => {
    const match = current.match(/^(\d{4})-W(\d{2})$/)
    if (!match) return undefined
    const jan4 = new Date(Number(match[1]), 0, 4)
    const week1 = startOfWeek(jan4, { weekStartsOn: 1 })
    const d = new Date(+week1 + (Number(match[2]) - 1) * 7 * 86400000)
    return isValid(d) ? d : undefined
  }, [current])
  return (
    <DatePicker
      picker="week"
      value={parsed}
      onValueChange={(next) =>
        setCurrent(
          next ? `${getISOWeekYear(next)}-W${String(getISOWeek(next)).padStart(2, '0')}` : '',
        )
      }
      disabled={disabled}
      readOnly={readOnly}
      placeholder={placeholder}
      allowClear={allowClear}
      status={status}
      size={size}
      locale={locale}
    />
  )
}

export function YearPicker({
  value,
  defaultValue,
  onValueChange,
  min = 1900,
  max = 2100,
  disabled,
  readOnly,
  allowClear = true,
  status,
  size,
  placeholder = 'Select year',
  label,
  locale,
  className,
}: {
  value?: number
  defaultValue?: number
  onValueChange?: (value: number) => void
  min?: number
  max?: number
  disabled?: boolean
  readOnly?: boolean
  allowClear?: boolean
  status?: DatePickerStatus
  size?: DatePickerSize
  placeholder?: string
  label?: string
  locale?: string
  className?: string
}) {
  const [selected, setSelected] = usePickerState<number | undefined>({
    value,
    defaultValue,
    onChange: (next) => {
      if (next !== undefined) onValueChange?.(next)
    },
  })
  const parsed = React.useMemo(
    () =>
      selected !== undefined && Number.isInteger(selected) ? new Date(selected, 0, 1) : undefined,
    [selected],
  )
  return (
    <DatePicker
      picker="year"
      value={parsed}
      onValueChange={(next) => setSelected(next ? next.getFullYear() : undefined)}
      minDate={new Date(min, 0, 1)}
      maxDate={new Date(max, 11, 31)}
      disabled={disabled}
      readOnly={readOnly}
      allowClear={allowClear}
      status={status}
      size={size}
      placeholder={placeholder}
      label={label}
      locale={locale}
      className={className}
    />
  )
}

export function QuarterPicker({
  value,
  defaultValue = '',
  onValueChange,
  disabled,
  readOnly,
  placeholder = 'Choose a quarter',
  allowClear = true,
  status,
  size,
  locale,
}: {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  disabled?: boolean
  readOnly?: boolean
  placeholder?: string
  allowClear?: boolean
  status?: DatePickerStatus
  size?: DatePickerSize
  locale?: string
}) {
  const [current, setCurrent] = usePickerState({
    value,
    defaultValue,
    onChange: onValueChange,
  })
  const [year, setYear] = React.useState(() => {
    const m = current.match(/^(\d{4})-Q([1-4])$/)
    return m ? Number(m[1]) : new Date().getFullYear()
  })

  const parsed = React.useMemo(() => {
    const full = current.match(/^(\d{4})-Q([1-4])$/)
    if (full) return new Date(Number(full[1]), (Number(full[2]) - 1) * 3, 1)
    const short = current.match(/^Q([1-4])$/)
    if (short) return new Date(year, (Number(short[1]) - 1) * 3, 1)
    return undefined
  }, [current, year])

  return (
    <DatePicker
      picker="quarter"
      value={parsed}
      onValueChange={(next) => {
        if (!next) {
          setCurrent('')
          return
        }
        setYear(next.getFullYear())
        setCurrent(`Q${getQuarter(next)}`)
      }}
      format={(d) => `Quarter ${getQuarter(d)} (${d.getFullYear()})`}
      disabled={disabled}
      readOnly={readOnly}
      placeholder={placeholder}
      allowClear={allowClear}
      status={status}
      size={size}
      locale={locale}
    />
  )
}

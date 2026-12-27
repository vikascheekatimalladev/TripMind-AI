import { useId, useRef, useState } from 'react'
import { CalendarDays, ChevronDown } from 'lucide-react'
import { dateRange, maxStart, maxTripDays, minStart, shift, tripDates } from '../ai/options'
import './fields.css'

export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: readonly T[]
  onChange: (x: T) => void
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  )
}

const displayDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

export function Dates({
  durationLabel = 'Trip duration',
  start = '',
  days,
  change,
}: {
  durationLabel?: string
  start?: string
  days: number
  change: (dates: ReturnType<typeof tripDates>) => void
}) {
  const id = useId()
  const durationSelect = useRef<HTMLSelectElement>(null)
  const { end } = tripDates(start, days)
  // Allow incomplete keyboard entry without committing an invalid itinerary.
  const [draft, setDraft] = useState<{ field: string; value: string }>()
  const update = (date: string, duration: number) => {
    setDraft(undefined)
    change(tripDates(date, duration))
  }

  function openPicker(input: HTMLInputElement) {
    try {
      input.showPicker?.()
    } catch {
      // Some Safari versions and embedded pages only allow the native tap action.
    }
  }

  return (
    <>
      <label>
        {durationLabel}
        <span className="trip-duration">
          <CalendarDays size={17} aria-hidden />
          <select
            ref={durationSelect}
            value={days}
            onChange={(e) => update(start, +e.target.value)}
          >
            {Array.from({ length: maxTripDays }, (_, i) => (
              <option value={i + 1} key={i}>
                {i + 1} day{i ? 's' : ''} · {i} night{i === 1 ? '' : 's'}
              </option>
            ))}
          </select>
          <ChevronDown size={17} aria-hidden />
        </span>
      </label>
      {(['start', 'end'] as const).map((field) => {
        const isStart = field === 'start'
        const inputId = id + field
        const value = isStart ? start : end
        const invalid = draft?.field === field
        return (
          <div key={field} className="min-w-0">
            <div className="flex items-center justify-between">
              <label htmlFor={inputId}>{isStart ? 'Start date · optional' : 'End date'}</label>
              {!isStart && (start || draft) && (
                <button
                  type="button"
                  className="clear-dates"
                  onClick={() => {
                    update('', days)
                    durationSelect.current?.focus()
                  }}
                >
                  Clear dates
                </button>
              )}
            </div>
            <div className="trip-date">
              <input
                id={inputId}
                type="date"
                disabled={!isStart && !start}
                min={isStart ? minStart : start}
                max={isStart ? maxStart : start ? shift(start, maxTripDays - 1) : undefined}
                value={invalid ? draft.value : (value ?? '')}
                aria-invalid={invalid}
                aria-describedby={inputId + '-hint'}
                onClick={(e) => openPicker(e.currentTarget)}
                onKeyDown={(e) => {
                  if (e.key === ' ' && typeof e.currentTarget.showPicker === 'function') {
                    e.preventDefault()
                    openPicker(e.currentTarget)
                  }
                }}
                onChange={({ currentTarget: input }) => {
                  if (!input.validity.valid) {
                    setDraft({ field, value: input.value })
                  } else if (!input.value || isStart) {
                    update(input.value, days)
                  } else {
                    update(start, dateRange(start, input.value))
                  }
                }}
              />
              <span aria-hidden="true">
                {value ? displayDate.format(new Date(value + 'T00:00:00Z')) : 'Select date'}
                <CalendarDays size={17} />
              </span>
            </div>
            <span
              id={inputId + '-hint'}
              className={invalid ? 'text-sm muted' : 'sr-only'}
              role="status"
            >
              {isStart
                ? invalid
                  ? 'Enter a valid date between 1900 and 9998.'
                  : 'Optional. Sets the end date from your trip duration.'
                : start
                  ? invalid
                    ? 'Choose the start date or up to six days later.'
                    : 'Up to seven days including the start date.'
                  : 'Select a start date first.'}
            </span>
          </div>
        )
      })}
    </>
  )
}

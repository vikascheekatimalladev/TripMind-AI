import { shift, dayMs } from '../ai/options'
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
export function Dates({
  start = '',
  days,
  change,
}: {
  start?: string
  days: number
  change: (start: string, days: number) => void
}) {
  const offset = Number.isInteger(days) && days >= 1 && days <= 7 ? days - 1 : 0
  return (
    <>
      <label>
        Start date · optional
        <input
          type="date"
          min="1900-01-01"
          max="9998-12-31"
          value={start}
          onChange={(e) => change(e.target.value, offset + 1)}
        />
      </label>
      <label>
        End date
        <input
          type="date"
          disabled={!start}
          min={start}
          max={start ? shift(start, 6) : ''}
          value={start ? shift(start, offset) : ''}
          onChange={(e) => {
            if (e.target.value && e.target.validity.valid)
              change(start, 1 + (Date.parse(e.target.value) - Date.parse(start)) / dayMs)
          }}
        />
      </label>
    </>
  )
}

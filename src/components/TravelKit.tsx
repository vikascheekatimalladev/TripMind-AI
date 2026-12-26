import { useEffect, useRef, useState } from 'react'
import { CloudSun, Backpack } from 'lucide-react'
import { forecastDates, forecast, packingList, suggestions, type Forecast } from '../ai/travel'
import type { Trip } from '../ai/planner'
import type { Tools } from './Editor'
function Weather({ trip }: { trip: Trip }) {
  const dates = forecastDates(trip)
  const [rows, set] = useState<Forecast[]>([]),
    [message, status] = useState('')
  const controller = useRef<AbortController | null>(null)
  useEffect(() => () => controller.current?.abort(), [])
  async function load() {
    status('Checking…')
    const c = new AbortController()
    controller.current = c
    const timer = setTimeout(() => c.abort(), 10000)
    try {
      set(await forecast(trip, dates, c.signal))
      status('')
    } catch {
      status('Forecast unavailable. Try again later.')
    } finally {
      clearTimeout(timer)
    }
  }
  return (
    <section className="panel space-y-3 text-sm">
      <h3 className="flex gap-2 items-center">
        <CloudSun className="accent" size={20} />
        Weather outlook
      </h3>
      {!trip.settings.start ? (
        <p className="muted">Add dates in Edit to check the forecast.</p>
      ) : !dates.length ? (
        <p className="muted">Your dates are outside the 16-day forecast window.</p>
      ) : (
        <>
          <p className="muted">
            Check conditions near your starting point.
            {dates.length < trip.days.length
              ? ' Only part of the trip is in the forecast window.'
              : ''}
          </p>
          {rows.map((row) => {
            const { indoor, places } = suggestions(trip, row)
            return (
              <div className="line-top" key={row.date}>
                <strong>
                  {row.date} · {row.min}–{row.max} °C
                </strong>
                <p>
                  {row.rain === null
                    ? 'Rain probability unavailable'
                    : row.rain + '% peak rain probability'}
                </p>
                <p className="muted">
                  {indoor ? 'Consider an indoor stop' : 'Outdoor ideas'}
                  {places.length
                    ? ' · ' + places.join(' or ')
                    : ' · no unused matches in this catalogue.'}
                </p>
              </div>
            )
          })}
          <button className="btn" disabled={message === 'Checking…'} onClick={load}>
            {rows.length ? 'Refresh forecast' : 'Get forecast'}
          </button>
          {message && <p role="status">{message}</p>}
          <p className="muted text-xs">
            Forecasts by{' '}
            <a className="accent" href="https://open-meteo.com/" target="_blank" rel="noreferrer">
              Open-Meteo
            </a>{' '}
            · CC BY 4.0. Ideas use estimated venue types. Use Edit stops to check a swap.
          </p>
        </>
      )}
    </section>
  )
}
export default function TravelKit({ trip, update }: Tools) {
  const packing = trip.packing ?? { custom: [], checked: [] }
  const { custom, checked } = packing
  const items = [...new Set([...packingList(trip), ...custom])]
  function toggle(item: string) {
    update({
      ...trip,
      packing: {
        custom,
        checked: checked.includes(item) ? checked.filter((x) => x !== item) : checked.concat(item),
      },
    })
  }
  return (
    <>
      <Weather trip={trip} />
      <section className="panel text-sm space-y-3">
        <h3 className="flex gap-2 items-center">
          <Backpack className="accent" size={20} />
          Packing list
        </h3>
        <p className="muted">
          {items.filter((x) => checked.includes(x)).length} / {items.length} packed · Based on this
          trip
        </p>
        {items.map((item) => (
          <div className="flex justify-between gap-2" key={item}>
            <label className="flex items-center gap-2 !font-normal">
              <input
                type="checkbox"
                checked={checked.includes(item)}
                onChange={() => toggle(item)}
              />
              {item}
            </label>
            {custom.includes(item) && (
              <button
                className="accent"
                onClick={() =>
                  update({
                    ...trip,
                    packing: {
                      custom: custom.filter((x) => x !== item),
                      checked: checked.filter((x) => x !== item),
                    },
                  })
                }
              >
                Remove
              </button>
            )}
          </div>
        ))}
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            const item = String(new FormData(e.currentTarget).get('item')).trim()
            if (item && !items.includes(item)) {
              update({ ...trip, packing: { custom: custom.concat(item), checked } })
              e.currentTarget.reset()
            }
          }}
        >
          <input
            className="!mt-0"
            name="item"
            placeholder="Custom item"
            aria-label="Custom item"
            maxLength={90}
            required
          />
          <button className="btn">Add</button>
        </form>
      </section>
    </>
  )
}

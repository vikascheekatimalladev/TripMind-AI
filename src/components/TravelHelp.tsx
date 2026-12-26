import { useMemo, useState } from 'react'
import { ArrowUpRight, MapPin, Utensils, Bus, Phone, Lightbulb, Compass } from 'lucide-react'
import guide from '../data/guide.json'
import { cities, destinations, type City } from '../ai/graph'
import { count, transferCost } from '../ai/options'
import {
  chooseStay,
  changeBase,
  limits,
  neighbourhoods,
  stayOptions,
  types,
  type Stay,
} from '../ai/stays'
import type { Trip } from '../ai/planner'
import { mapPoint, mapsSearch, stayLinks, travelLinks } from '../ai/links'
import { money } from '../common'
import type { Tools } from './Editor'

function Links({ links }: { links: string[][] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {links.map(([label, href]) => (
        <a
          className="btn compact"
          key={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
        >
          {label}
          <ArrowUpRight size={14} />
        </a>
      ))}
    </div>
  )
}
function SearchDetails({ text }: { text: string }) {
  const [result, set] = useState('')
  return (
    <div className="text-xs space-y-2">
      <p className="muted select-text">{text}</p>
      <button
        className="accent font-semibold"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text)
            set('Copied')
          } catch {
            set('Select the text above to copy manually.')
          }
        }}
      >
        Copy search details
      </button>{' '}
      <span role="status">{result}</span>
    </div>
  )
}
function dates(t: Trip) {
  const p = t.settings
  return p.start ? p.start + ' → ' + p.end : 'Dates flexible'
}
function Guide({ trip }: { trip: Trip }) {
  const city = trip.settings.city,
    d = guide[city]
  return (
    <section className="space-y-5">
      <h2>{city} travel guide</h2>
      <div className="grid md:grid-cols-2 gap-4">
        <article className="panel space-y-3">
          <h3>
            <Bus />
            Local transport
          </h3>
          <p>{d.routes}</p>
          <p className="text-sm muted">
            Confirm routes, fares and availability with local operators.
          </p>
        </article>
        <article className="panel space-y-3">
          <h3>
            <Utensils />
            Food &amp; dining
          </h3>
          <p>
            Try {d.food}. Look around {d.dining}.
          </p>
          <Links
            links={d.dining
              .split(' and ')
              .map((n) => [n, mapsSearch('Restaurants in ' + n + ', ' + city + ', India')])}
          />
        </article>
        <article className="panel space-y-3">
          <h3>
            <Lightbulb />
            Before you go
          </h3>
          <p>{d.tip}</p>
          <Links
            links={[
              [
                d.site.includes('incredibleindia')
                  ? 'Incredible India'
                  : 'Official visitor information',
                d.site,
              ],
            ]}
          />
        </article>
        <article className="panel space-y-3">
          <h3>
            <Phone />
            Emergency assistance
          </h3>
          <p>
            In India, call{' '}
            <a className="accent font-bold" href="tel:112">
              112
            </a>{' '}
            for emergency police, fire or medical assistance.
          </p>
          <Links
            links={[['Emergency information', 'https://www.incredibleindia.gov.in/en/emergency']]}
          />
        </article>
      </div>
      <section className="panel">
        <h3>
          <MapPin />
          Accommodation areas
        </h3>
        <p className="muted text-sm mt-2">
          Approximate reference pins. Confirm your property address before travel.
        </p>
        <div className="mt-4">
          <Links links={d.areas.map((a) => [a.name, mapPoint(a)])} />
        </div>
      </section>
    </section>
  )
}
function GettingThere({ trip, update }: Tools) {
  const p = trip.settings
  const [origin, set] = useState<City | ''>(p.origin ?? '')
  const [fare, input] = useState(String(p.roundTrip ?? ''))
  const [notice, say] = useState('')
  const next = {
    origin: origin || undefined,
    roundTrip: fare === '' ? undefined : Number(fare),
    rates: { ...p.rates },
  }
  if (origin !== (p.origin ?? '')) delete next.rates.transfer
  const amount = transferCost({ ...p, ...next })
  const remaining = p.budget - trip.spent + transferCost(p) - amount
  return (
    <section className="grid md:grid-cols-2 gap-5">
      <form
        className="panel space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          try {
            const result = changeBase(trip, next)
            update(result)
            say('Travel allowance updated.')
          } catch (err) {
            say((err as Error).message)
          }
        }}
      >
        <h2>Getting there</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <label>
            Departure city
            <select
              value={origin}
              onChange={(e) => {
                set(e.target.value as City | '')
                say('')
              }}
            >
              <option value="">Local trip only</option>
              {cities.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Destination
            <input readOnly value={p.city} />
          </label>
        </div>
        <p className="text-sm muted">
          {dates(trip)} · {count(p)} travelling. Change dates or destination in Edit.
        </p>
        <label>
          Actual round-trip cost · whole group (₹)
          <input
            type="number"
            min={0}
            max={10000000}
            value={fare}
            onChange={(e) => {
              input(e.target.value)
              say('')
            }}
            placeholder="Leave blank to use the estimate"
          />
        </label>
        <p className="text-sm muted">
          This group total replaces the intercity allowance. Local rides stay separate. Record
          payments separately in Trip expenses.
        </p>
        <strong className="block">
          {money(amount)} {fare ? 'entered' : 'estimated'} · {money(remaining)} remaining
        </strong>
        {remaining < 0 && (
          <p className="notice">
            Over budget by {money(-remaining)}. Adjust the trip before applying.
          </p>
        )}
        <button className="btn primary" disabled={remaining < 0}>
          Apply travel costs
        </button>
        {notice && <p role="status">{notice}</p>}
      </form>
      <article className="panel space-y-4">
        <h3>
          <Compass />
          Plan the journey
        </h3>
        <SearchDetails
          text={[
            (origin || 'Departure city') + ' → ' + p.city,
            dates(trip),
            count(p) + ' travelling',
          ].join(' · ')}
        />
        <Links links={travelLinks(origin, p.city)} />
        <p className="muted text-sm">
          Choose your origin to open driving directions. Enter the route, dates and passengers on
          the rail, bus and flight sites. Check nearby stations or airports for places without
          direct service.
        </p>
        <p className="muted text-sm">
          Intercity journey time is excluded. The default round-trip estimate uses ₹4 per
          straight-line kilometre per traveller unless you set a custom rate. No live fares or
          timetables are provided.
        </p>
      </article>
    </section>
  )
}
type Apply = (build: () => Trip, message: string) => void
function Booked({ trip, apply, allocation }: { trip: Trip; apply: Apply; allocation: number }) {
  const p = trip.settings
  const [name, setName] = useState(p.lodging?.name ?? '')
  const [lat, setLat] = useState(String(p.lodging?.lat ?? ''))
  const [lon, setLon] = useState(String(p.lodging?.lon ?? ''))
  const [cost, setCost] = useState(String(p.stayTotal ?? ''))
  const [error, warn] = useState('')
  const override = cost === '' ? undefined : Number(cost)
  const haveLocation = !!(name || lat || lon)
  return (
    <details className="panel">
      <summary>Enter a booked hotel or actual price</summary>
      <form
        className="space-y-4 mt-4"
        onSubmit={(e) => {
          e.preventDefault()
          try {
            const lodging = haveLocation
              ? { name: name.trim(), lat: Number(lat), lon: Number(lon) }
              : undefined
            const next = changeBase(trip, { lodging, stayTotal: override, allocation })
            apply(() => next, 'Hotel and totals updated.')
            warn('')
          } catch (err) {
            warn((err as Error).message)
          }
        }}
      >
        <p className="muted text-sm">
          Use decimal coordinates from the property’s map pin. Clear all location fields for the
          original base. Leave the price empty to use the estimated rate.
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label>
            Hotel or area name
            <input
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required={haveLocation}
            />
          </label>
          <label>
            Latitude
            <input
              type="number"
              min={-90}
              max={90}
              step="any"
              value={lat}
              required={haveLocation}
              onChange={(e) => setLat(e.target.value)}
            />
          </label>
          <label>
            Longitude
            <input
              type="number"
              min={-180}
              max={180}
              step="any"
              value={lon}
              required={haveLocation}
              onChange={(e) => setLon(e.target.value)}
            />
          </label>
          {p.days > 1 && (
            <label>
              Actual stay total (₹)
              <input
                type="number"
                min={0}
                max={10000000}
                value={cost}
                onChange={(e) => {
                  setCost(e.target.value)
                  warn('')
                }}
              />
            </label>
          )}
        </div>
        <p className="muted text-sm">
          Include all rooms, nights and taxes. This changes the plan. Log payments separately in
          Trip expenses.
        </p>
        {override !== undefined && override > allocation && (
          <p className="notice">
            This exceeds your stay allocation by {money(override - allocation)}. It can only be
            applied if the entire trip still fits.
          </p>
        )}
        {override !== undefined && override > limits(trip).available && (
          <p className="notice">
            At the current base this would exceed your trip budget by{' '}
            {money(override - limits(trip).available)}. New routes are checked before saving.
          </p>
        )}
        <button className="btn primary">Apply hotel details</button>
        {error && (
          <p className="notice" role="alert">
            {error}
          </p>
        )}
      </form>
    </details>
  )
}
const rowId = (r: Stay) => r.type.name + '-' + r.area.name
function StayCard({
  trip,
  row,
  apply,
  allocation,
  toggle,
  checked,
  full,
}: {
  trip: Trip
  row: Stay
  apply: Apply
  allocation: number
  toggle: () => void
  checked: boolean
  full: boolean
}) {
  const p = trip.settings
  const unit = row.perBed ? 'bed' : 'room'
  const saved =
    p.lodging?.name === row.area.name &&
    p.rates?.room === row.nightly &&
    !!p.perBed === row.perBed &&
    p.stayTotal === undefined
  return (
    <article className="panel flex flex-col gap-3 text-sm">
      <div className="flex items-center justify-between gap-3">
        <span className="accent font-semibold">
          {row.error ? 'Check schedule' : row.fits ? row.score + '/100 fit' : 'Outside budget'}
        </span>
        <label className="flex gap-2 items-center">
          <input
            type="checkbox"
            aria-label={'Compare ' + row.type.name + ' in ' + row.area.name}
            checked={checked}
            disabled={full && !checked}
            onChange={toggle}
          />
          Compare
        </label>
      </div>
      <div>
        <h3>{row.type.name}</h3>
        <a
          href={mapPoint(row.area)}
          target="_blank"
          rel="noopener noreferrer"
          className="accent inline-flex items-center gap-1 mt-1"
        >
          <MapPin size={14} />
          {row.area.name}
          <ArrowUpRight size={14} />
        </a>
      </div>
      <div className="rate-box">
        <strong>
          {money(row.low)} – {money(row.high)}
        </strong>{' '}
        / {unit} / night
        <p className="mt-1">
          {money(row.total)} estimated · {row.units} {unit}
          {row.units > 1 ? 's' : ''} × {p.days - 1} nights
        </p>
      </div>
      <p>
        {row.type.for} · {row.type.plus}. {row.type.minus}.
      </p>
      <p className="muted">
        {row.comfort ? 'Matches your accommodation preference. ' : ''}
        {row.group ? 'Suits your group. ' : ''}
        {row.interest.length ? 'Nearby interests include ' + row.interest.join(', ') + '. ' : ''}On
        average {row.mean.toFixed(1)} km straight-line to your stops, including {row.nearby[0].name}{' '}
        at {row.nearby[0].km.toFixed(1)} km.
      </p>
      {row.error ? (
        <p className="notice">{row.error}</p>
      ) : (
        <p>
          {money(row.local)} in local rides · {money(row.balance)} remaining
        </p>
      )}
      <details>
        <summary>Score &amp; location details</summary>
        <p className="muted mt-2">
          {Object.entries(row.parts)
            .map(([k, v]) => k + ' +' + v)
            .join(' · ')}
          . Approximate reference point at {row.area.anchor}. Local options include{' '}
          {guide[p.city].routes.toLowerCase()}. Confirm last-mile access.
        </p>
      </details>
      <div className="mt-auto space-y-3">
        <button
          className="btn primary w-full"
          disabled={!row.fits || saved || p.stayTotal !== undefined}
          onClick={() =>
            apply(
              () => chooseStay(trip, row, allocation),
              'Daily routes and stay estimate updated.',
            )
          }
        >
          {saved
            ? 'Current estimate'
            : p.stayTotal !== undefined
              ? 'Booked price in use'
              : 'Use area & estimate'}
        </button>
        <details>
          <summary>Search stays externally ↗</summary>
          <div className="space-y-3 mt-3">
            <SearchDetails
              text={[
                row.type.name,
                row.area.name,
                p.city,
                dates(trip),
                count(p) + ' travelling',
                row.units + ' ' + unit + '(s)',
              ].join(' · ')}
            />
            <Links links={stayLinks(p, row.area.name, row.perBed)} />
          </div>
        </details>
      </div>
    </article>
  )
}
function Stays({ trip, update }: Tools) {
  const p = trip.settings
  const [budget, set] = useState(String(p.allocation ?? trip.costs.Stay))
  const [limit, nightly] = useState('')
  const [kind, filter] = useState('')
  const [area, region] = useState('')
  const [compare, pick] = useState<string[]>([])
  const [notice, say] = useState('')
  const [more, expand] = useState(false)
  const allocation = Math.max(0, Math.min(10000000, Math.floor(+budget)))
  const { rooms, nights, available, roomMax, bedMax } = limits(trip, allocation)
  const areas = useMemo(() => neighbourhoods(trip), [trip])
  const rows = useMemo(() => stayOptions(trip, allocation, areas), [trip, allocation, areas])
  const matches = rows.filter(
    (r) =>
      (!kind || r.type.name === kind) &&
      (!limit || r.nightly <= +limit) &&
      (!area || r.area.name === area),
  )
  // Show one top feasible option per area before repeating a location.
  const leads = matches.filter(
    (r, i) => r.fits && matches.findIndex((x) => x.area.name === r.area.name) === i,
  )
  const preview = [...leads, ...matches.filter((r) => !leads.includes(r))].slice(0, 3)
  const compared = rows.filter((r) => compare.includes(rowId(r)))
  const apply: Apply = (build, message) => {
    try {
      const result = build()
      update(result)
      say(message + ' New total ' + money(result.spent) + '.')
    } catch (e) {
      say((e as Error).message)
    }
  }
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap justify-between gap-3">
        <div>
          <h2>Recommended stays</h2>
          <p className="muted mt-2 text-sm">
            {p.city} · {dates(trip)} · {count(p)} travelling · {nights} nights
          </p>
        </div>
        <div className="text-sm">
          <strong>
            Daily base · {p.lodging?.name ?? destinations[p.city].starts[p.base].name}
          </strong>
          <p>
            {p.stayTotal !== undefined ? 'Booked' : 'Planned'} stay · {money(trip.costs.Stay)}
          </p>
        </div>
      </div>
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      <Booked
        key={JSON.stringify([p.lodging, p.stayTotal])}
        trip={trip}
        apply={apply}
        allocation={allocation}
      />
      {!nights ? (
        <p className="notice">
          This is a day trip. No overnight stay is needed. You can still use a hotel as your daily
          base.
        </p>
      ) : (
        <>
          <div className="panel space-y-4">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <label>
                Stay allocation · group (₹)
                <input
                  type="number"
                  min={0}
                  max={10000000}
                  value={budget}
                  onChange={(e) => set(e.target.value)}
                />
              </label>
              <label>
                Nightly cap per room or bed (₹)
                <input
                  type="number"
                  min={0}
                  placeholder="Any rate"
                  value={limit}
                  onChange={(e) => nightly(e.target.value)}
                />
              </label>
              <label>
                Accommodation type
                <select value={kind} onChange={(e) => filter(e.target.value)}>
                  <option value="">All types</option>
                  {types.map((x) => (
                    <option key={x.name}>{x.name}</option>
                  ))}
                </select>
              </label>
              <label>
                Neighbourhood
                <select value={area} onChange={(e) => region(e.target.value)}>
                  <option value="">All areas</option>
                  {areas.map((a) => (
                    <option key={a.area.name}>{a.area.name}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="rate-box flex flex-wrap justify-between items-center gap-3 text-sm">
              <div>
                <p>
                  Max per night · {rooms} {rooms === 1 ? 'room' : 'rooms'} · {money(available)}{' '}
                  available after other costs
                </p>
                <strong>
                  {money(roomMax)} / room or {money(bedMax)} / hostel bed
                </strong>
              </div>
              <button
                className="btn"
                disabled={allocation === p.allocation}
                onClick={() =>
                  apply(() => ({ ...trip, settings: { ...p, allocation } }), 'Stay allocation set.')
                }
              >
                Set allocation
              </button>
            </div>
            {allocation > available && (
              <p className="notice">Your allocation is limited by the remaining trip budget.</p>
            )}
            {p.stayTotal !== undefined && (
              <p className="notice">
                A booked price takes priority. To use an estimate, clear the actual stay total in
                hotel details first.
              </p>
            )}
            {p.access && (
              <p className="notice">
                Step-free access is unverified. Confirm entrances, lifts, bathrooms and transfers
                directly before booking. Accessibility is excluded from the score.
              </p>
            )}
            <p className="muted text-sm">
              Simulated ranges, with no live inventory. Totals use the midpoint. A stay estimate
              updates both the base and nightly rate. Booking.com receives city, available dates,
              adult count and room count. Confirm ages, rooms, prices and dates on the provider’s
              site. Maps uses the selected area. If a site blocks a link, copy the search details
              into its app.
            </p>
            <details>
              <summary>Change just the daily base</summary>
              <p className="muted text-sm mt-2">
                Each area uses a reference pin. The app checks travel from that pin with A* and
                Uniform Cost Search while keeping all visits. These are simulated paths.
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                {areas.map((a) => (
                  <button
                    className="btn compact"
                    key={a.area.name}
                    onClick={() =>
                      apply(
                        () => changeBase(trip, { lodging: a.lodging }),
                        'Base updated. Stay cost retained.',
                      )
                    }
                  >
                    {a.area.name}
                  </button>
                ))}
                <button
                  className="btn compact"
                  onClick={() =>
                    apply(() => changeBase(trip, { lodging: undefined }), 'Original base restored.')
                  }
                >
                  Original base
                </button>
              </div>
            </details>
          </div>
          {compared.length > 0 && (
            <div className="panel">
              <h3>Compare stays · {compared.length}/3</h3>
              <div className="grid sm:grid-cols-3 gap-4 mt-4 text-sm">
                {compared.map((r) => (
                  <div key={rowId(r)}>
                    <strong>
                      {r.type.name} · {r.area.name}
                    </strong>
                    <p>
                      {money(r.total)} stay · {r.error || money(r.local) + ' local rides'} ·{' '}
                      {r.mean.toFixed(1)} km average
                    </p>
                    <button
                      className="accent mt-2"
                      onClick={() => pick(compare.filter((id) => id !== rowId(r)))}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          {!matches.some((r) => r.fits) && (
            <p className="notice">
              {!matches.length
                ? 'No options match these filters. Try another area, type or rate.'
                : 'No estimate fits this allocation and schedule. Increase the allocation, change your stops or try a different area.'}
            </p>
          )}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(more ? matches : preview).map((r) => {
              const id = rowId(r),
                checked = compare.includes(id)
              return (
                <StayCard
                  key={id}
                  trip={trip}
                  row={r}
                  apply={apply}
                  allocation={allocation}
                  checked={checked}
                  full={compare.length === 3}
                  toggle={() => pick(checked ? compare.filter((x) => x !== id) : [...compare, id])}
                />
              )
            })}
          </div>
          {matches.length > 3 && (
            <button className="btn mx-auto" onClick={() => expand(!more)}>
              {more ? 'Show top three' : 'Show all ' + matches.length + ' options'}
            </button>
          )}
        </>
      )}
    </section>
  )
}
export default function TravelHelp({ page, ...props }: Tools & { page: string }) {
  return (
    <div className="travel-help">
      {page === 'Recommended stays' ? (
        <Stays {...props} />
      ) : page === 'Getting there' ? (
        <GettingThere {...props} />
      ) : (
        <Guide trip={props.trip} />
      )}
    </div>
  )
}

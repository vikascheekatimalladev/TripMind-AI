import { Choice, Dates } from '../components/Fields'
import {
  unitCount,
  shift,
  rates,
  count,
  modes,
  rooms,
  transport,
  diets,
  transferCost,
} from '../ai/options'
import { useState } from 'react'
import {
  Leaf,
  Landmark,
  Utensils,
  Palmtree,
  ShoppingBag,
  Mountain,
  Telescope,
  Church,
  Sparkles,
  MapPin,
  Check,
  IndianRupee,
  CalendarDays,
  Info,
} from 'lucide-react'
import { cities, destinations, type City } from '../ai/graph'
import { paces, interestsFor, fixedCosts, type Preferences } from '../ai/planner'
import { defaults, money, photo, type Generate } from '../common'
const icons: Record<string, typeof Leaf> = {
  Nature: Leaf,
  Food: Utensils,
  Heritage: Landmark,
  Beaches: Palmtree,
  Shopping: ShoppingBag,
  Adventure: Mountain,
  Culture: Telescope,
  Spirituality: Church,
}
export default function Planner({
  initial,
  generate,
  editing,
}: {
  editing?: boolean
  initial: Preferences
  generate: Generate
}) {
  const [p, set] = useState(initial)
  const update = (values: Partial<Preferences>) => set({ ...p, ...values })
  const { starts, attractions } = destinations[p.city]
  const cost = rates(p),
    n = count(p)
  const { Meals, Stay } = fixedCosts(p)
  const changeCity = (city: City) => {
    const interests = p.interests.filter((t) => interestsFor(city).includes(t))
    update({
      city,
      base: 0,
      must: [],
      exclude: [],
      rates: undefined,
      lodging: undefined,
      stayTotal: undefined,
      roundTrip: undefined,
      perBed: undefined,
      allocation: undefined,
      interests: interests.length ? interests : defaults(city).interests,
    })
  }
  return (
    <div className="wrap page">
      <h1>Plan your trip</h1>
      <p className="muted mt-2 mb-7">
        Build a day-by-day itinerary. Unsure where to go?{' '}
        <a className="accent font-semibold" href="#find">
          Find my destination →
        </a>
      </p>
      <div className="grid lg:grid-cols-[1.75fr_1fr] items-start gap-6">
        <form
          className="panel space-y-7"
          onSubmit={(e) => {
            e.preventDefault()
            generate(p)
          }}
        >
          <div className="grid sm:grid-cols-2 gap-5">
            <label>
              Destination
              <select value={p.city} onChange={(e) => changeCity(e.target.value as City)}>
                {cities.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              Starting location
              <select
                value={p.lodging ? -1 : p.base}
                onChange={(e) => update({ base: +e.target.value, lodging: undefined })}
              >
                {p.lodging && (
                  <option value={-1} disabled>
                    {p.lodging.name}
                  </option>
                )}
                {starts.map((s, i) => (
                  <option value={i} key={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Total budget (INR) · whole group
              <div className="relative">
                <IndianRupee size={17} className="field-icon" />
                <input
                  required
                  type="number"
                  min={1}
                  max={10000000}
                  value={p.budget || ''}
                  onChange={(e) => update({ budget: +e.target.value })}
                />
              </div>
            </label>
            <label>
              Trip duration
              <div className="relative">
                <CalendarDays size={17} className="field-icon" />
                <select
                  className="indent-icon"
                  value={p.days}
                  onChange={(e) =>
                    update({
                      days: +e.target.value,
                      end: p.start ? shift(p.start, +e.target.value - 1) : undefined,
                    })
                  }
                >
                  {Array.from({ length: 7 }, (_, i) => (
                    <option value={i + 1} key={i}>
                      {i + 1} day{i ? 's' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </label>
            <Dates
              start={p.start}
              days={p.days}
              change={(start, days) =>
                update({ start, days, end: start ? shift(start, days - 1) : undefined })
              }
            />
            <Choice
              label="Group type"
              options={modes}
              value={p.group ?? 'Solo'}
              onChange={(group) =>
                update({
                  group,
                  travellers:
                    group === 'Solo' ? 1 : group === 'Couple' ? 2 : Math.max(2, n === 1 ? 4 : n),
                })
              }
            />
            <label>
              Travellers
              <input
                required
                min={1}
                max={20}
                type="number"
                value={n || ''}
                onChange={(e) => {
                  const travellers = +e.target.value
                  update({
                    travellers,
                    group:
                      travellers <= 1
                        ? 'Solo'
                        : travellers === 2 &&
                            (!p.group || p.group === 'Solo' || p.group === 'Couple')
                          ? 'Couple'
                          : p.group === 'Family'
                            ? 'Family'
                            : 'Friends',
                  })
                }}
              />
            </label>
            <Choice
              label="Accommodation"
              options={Object.keys(rooms) as (keyof typeof rooms)[]}
              value={p.stay ?? 'Standard'}
              onChange={(stay) => {
                const custom = { ...p.rates }
                delete custom.room
                update({ stay, rates: custom, stayTotal: undefined, perBed: undefined })
              }}
            />
            <Choice
              label="Local transport"
              options={Object.keys(transport) as (keyof typeof transport)[]}
              value={p.transport ?? 'Local cab'}
              onChange={(transport) => {
                const custom = { ...p.rates }
                delete custom.km
                update({ transport, rates: custom })
              }}
            />
            <label>
              Starting city · optional
              <select
                value={p.origin ?? ''}
                onChange={(e) => {
                  const custom = { ...p.rates }
                  delete custom.transfer
                  update({
                    origin: (e.target.value || undefined) as City | undefined,
                    rates: custom,
                    roundTrip: undefined,
                  })
                }}
              >
                <option value="">Local costs only</option>
                {cities.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <Choice
              label="Dietary preference"
              options={diets}
              value={p.diet ?? diets[0]}
              onChange={(diet) => update({ diet })}
            />
          </div>
          <label className="flex gap-2 items-center">
            <input
              type="checkbox"
              checked={!!p.access}
              onChange={(e) => update({ access: e.target.checked })}
            />
            I need step-free access
          </label>
          <p className="text-sm muted">
            Diet and access preferences add reminders only. Step-free routes, menus, opening hours
            and transport availability are unverified. Confirm directly before travel.
          </p>
          <fieldset>
            <legend>
              Travel interests <span className="muted font-normal"> · Select one or more</span>
            </legend>
            <div className="flex flex-wrap gap-2.5 mt-3">
              {interestsFor(p.city).map((tag) => {
                const active = p.interests.includes(tag),
                  Icon = icons[tag]
                return (
                  <button
                    key={tag}
                    type="button"
                    className="option"
                    aria-pressed={active}
                    onClick={() =>
                      update({
                        interests: active
                          ? p.interests.filter((t) => t !== tag)
                          : [...p.interests, tag],
                      })
                    }
                  >
                    <Icon size={16} />
                    {tag}
                    {active && <Check size={15} />}
                  </button>
                )
              })}
            </div>
          </fieldset>
          <fieldset>
            <legend>Travel pace</legend>
            <div className="grid sm:grid-cols-3 gap-2 mt-3">
              {Object.entries(paces).map(([name, pace]) => (
                <button
                  className="option flex-col"
                  type="button"
                  aria-pressed={p.pace === name}
                  onClick={() => update({ pace: name as Preferences['pace'] })}
                  key={name}
                >
                  {name}
                  <span className="text-xs font-normal">
                    Up to {pace.minutes / 60}h · {pace.limit} stops/day
                  </span>
                </button>
              ))}
            </div>
          </fieldset>
          <details className="line-top">
            <summary>
              Must-visit &amp; excluded stops · {p.must?.length ?? 0} required,{' '}
              {p.exclude?.length ?? 0} excluded
            </summary>
            <p className="muted text-sm my-3">
              Required stops stay locked until you unlock them. Exclusions prevent visits but a
              simulated path may pass through.
            </p>
            {attractions.map((a, i) => {
              const id = i + 1
              return (
                <label className="flex items-center justify-between gap-3 py-1" key={a.name}>
                  {a.name}
                  <select
                    className="compact !w-32 shrink-0"
                    value={
                      p.must?.includes(id)
                        ? 'Must visit'
                        : p.exclude?.includes(id)
                          ? 'Exclude'
                          : 'Flexible'
                    }
                    onChange={(e) => {
                      const must = p.must?.filter((x) => x !== id) ?? [],
                        exclude = p.exclude?.filter((x) => x !== id) ?? []
                      if (e.target.value === 'Must visit') must.push(id)
                      if (e.target.value === 'Exclude') exclude.push(id)
                      update({ must, exclude })
                    }}
                  >
                    <option>Flexible</option>
                    <option>Must visit</option>
                    <option>Exclude</option>
                  </select>
                </label>
              )
            })}
          </details>
          {!p.interests.length && <p role="alert">Choose at least one interest to continue.</p>}
          {editing && (
            <p className="notice">
              {p.city === initial.city
                ? 'Generating again replaces this schedule. Use Edit stops on the itinerary to preserve manual choices.'
                : 'Changing the destination creates a separate draft.'}
            </p>
          )}
          <button className="btn primary w-full" disabled={!p.interests.length}>
            <Sparkles size={18} />
            Generate itinerary
          </button>
        </form>
        <aside className="panel overflow-hidden !p-0">
          <div className="relative">
            <img src={photo(p.city)} alt="" loading="lazy" className="w-full h-48 object-cover" />
            <h2 className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-black/70 to-transparent p-5 pt-10 text-white flex items-center gap-2">
              <MapPin />
              {p.city}
            </h2>
          </div>
          <div className="p-6 space-y-4 text-sm">
            <h3>Estimated essentials</h3>
            {(p.stayTotal !== undefined || p.roundTrip !== undefined) && (
              <p className="notice">
                Booked group totals are retained when dates or group size change. Review them in the
                itinerary.
              </p>
            )}
            <p>Budget per traveller · {money(p.budget / Math.max(n, 1))}</p>
            <p className="flex justify-between">
              Return fares <strong>{money(transferCost(p))}</strong>
            </p>
            <p className="flex justify-between">
              Meals · {money(cost.meal)}/day each <strong>{money(Meals)}</strong>
            </p>
            <p className="flex justify-between">
              Stay · {unitCount(p)} {p.perBed ? 'bed(s)' : 'room(s)'} <strong>{money(Stay)}</strong>
            </p>
            <p className="flex justify-between line-top">
              For local travel &amp; entry{' '}
              <strong className="accent">
                {money(Math.max(0, p.budget - Stay - Meals - transferCost(p)))}
              </strong>
            </p>
            <p className="muted flex gap-2">
              <Info size={17} className="shrink-0 mt-0.5" />
              Estimates for {n} {n === 1 ? 'traveller' : 'travellers'}. Each day starts at 9 AM and
              returns to your starting point. Intercity time is excluded. The optional return fare
              uses ₹4 per straight-line kilometre per person, both ways combined.
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}

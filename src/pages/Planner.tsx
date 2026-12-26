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
}: {
  initial: Preferences
  generate: Generate
}) {
  const [p, set] = useState(initial)
  const update = (values: Partial<Preferences>) => set({ ...p, ...values })
  const { starts, stay } = destinations[p.city]
  const { Meals, Stay } = fixedCosts(p)
  const changeCity = (city: City) => {
    const interests = p.interests.filter((t) => interestsFor(city).includes(t))
    update({ city, base: 0, interests: interests.length ? interests : defaults(city).interests })
  }
  return (
    <div className="wrap page">
      <h1>Plan your trip</h1>
      <p className="muted mt-2 mb-7">
        Tell us how you like to travel. We’ll put together a day-by-day itinerary.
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
              <select value={p.base} onChange={(e) => update({ base: +e.target.value })}>
                {starts.map((s, i) => (
                  <option value={i} key={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Total budget (INR)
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
                  onChange={(e) => update({ days: +e.target.value })}
                >
                  {Array.from({ length: 7 }, (_, i) => (
                    <option value={i + 1} key={i}>
                      {i + 1} day{i ? 's' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </label>
          </div>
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
          {!p.interests.length && <p role="alert">Choose at least one interest to continue.</p>}
          <button className="btn primary w-full" disabled={!p.interests.length}>
            <Sparkles size={18} />
            Generate itinerary
          </button>
        </form>
        <aside className="panel overflow-hidden !p-0">
          <div className="relative">
            <img src={photo(p.city)} alt="" className="w-full h-48 object-cover" />
            <h2 className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-black/70 to-transparent p-5 pt-10 text-white flex items-center gap-2">
              <MapPin />
              {p.city}
            </h2>
          </div>
          <div className="p-6 space-y-4 text-sm">
            <h3>Estimated essentials</h3>
            <p className="flex justify-between">
              Meals · ₹350/day <strong>{money(Meals)}</strong>
            </p>
            <p className="flex justify-between">
              Stay · {money(stay)}/night <strong>{money(Stay)}</strong>
            </p>
            <p className="flex justify-between line-top">
              For travel &amp; entry{' '}
              <strong className="accent">{money(Math.max(0, p.budget - Stay - Meals))}</strong>
            </p>
            <p className="muted flex gap-2">
              <Info size={17} className="shrink-0 mt-0.5" />
              Estimates for one traveller. Each day starts at 9 AM and returns to your starting
              point. Travel to the destination is excluded.
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}

import { useMemo, useState } from 'react'
import { ArrowUpRight, Compass, Sparkles, Search } from 'lucide-react'
import { cities, destinations, type City } from '../ai/graph'
import { paces, type Preferences } from '../ai/planner'
import { climates, recommend, tags, type Query } from '../ai/recommend'
import { modes } from '../ai/options'
import { money, photo } from '../common'
import { Choice, Dates } from '../components/Fields'
const regions = ['All regions', ...new Set(cities.map((c) => destinations[c].zone))]
const kinds = ['All categories', ...new Set(cities.map((c) => destinations[c].kind))]
const initial: Query = {
  budget: 10000,
  days: 3,
  group: 'Solo',
  origin: 'Hyderabad',
  interests: ['Nature', 'Heritage'],
  climate: 'Any',
  pace: 'Balanced',
}
export default function Explore({
  find,
  choose,
}: {
  find: boolean
  choose: (p: Preferences) => void
}) {
  const [query, set] = useState(initial)
  const [active, apply] = useState(initial)
  const [name, search] = useState(''),
    [region, zone] = useState(regions[0]),
    [kind, filter] = useState(kinds[0]),
    [tag, interest] = useState('All interests'),
    [limit, budget] = useState('')
  const patch = (p: Partial<Query>) => set({ ...query, ...p })
  const [selected, pick] = useState<City[]>([])
  function toggle(c: City) {
    pick(selected.includes(c) ? selected.filter((x) => x !== c) : [...selected, c])
  }
  const results = useMemo(() => recommend(active), [active])
  const comparison = results.filter((r) => selected.includes(r.city))
  const shown = results.filter((r) => {
    if (find) return true
    const d = destinations[r.city]
    return (
      [r.city, d.region, ...d.attractions.map((a) => a.name)]
        .join(' ')
        .toLowerCase()
        .includes(name.trim().toLowerCase()) &&
      (!limit || r.estimate - r.transfer <= +limit) &&
      (region === regions[0] || region === d.zone) &&
      (kind === kinds[0] || kind === d.kind) &&
      (tag === 'All interests' || d.attractions.some((a) => a.tags.includes(tag)))
    )
  })
  if (!find) shown.sort((a, b) => a.city.localeCompare(b.city))
  return (
    <div className="wrap page">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <p className="accent font-semibold text-sm mb-2">India · {cities.length} destinations</p>
          <h1>{find ? 'Find my destination' : 'Explore destinations'}</h1>
        </div>
        <a className="btn primary" href={find ? '#explore' : '#find'}>
          {find ? <Compass size={18} /> : <Sparkles size={18} />}
          {find ? 'Browse destinations' : 'Find my destination'}
        </a>
      </div>
      {find ? (
        <form
          className="panel space-y-5"
          onSubmit={(e) => {
            e.preventDefault()
            apply(query)
            document.querySelector('#matches')?.scrollIntoView({ behavior: 'smooth' })
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label>
              Budget per person (₹)
              <input
                required
                type="number"
                min={1}
                max={500000}
                value={query.budget || ''}
                onChange={(e) => patch({ budget: +e.target.value })}
              />
            </label>
            <label>
              Travel days
              <input
                required
                type="number"
                min={1}
                max={7}
                value={query.days || ''}
                onChange={(e) => patch({ days: +e.target.value })}
              />
            </label>
            <Dates
              days={query.days || 1}
              start={query.start}
              change={(start, days) => patch({ start, days })}
            />
            <Choice
              label="Starting city"
              options={cities}
              value={query.origin}
              onChange={(origin) => patch({ origin })}
            />
            <Choice
              label="Preferred climate"
              options={climates}
              value={query.climate}
              onChange={(climate) => patch({ climate })}
            />
            <Choice
              label="Group type"
              options={modes}
              value={query.group}
              onChange={(group) => patch({ group })}
            />
            <Choice
              label="Travel pace"
              options={Object.keys(paces) as Preferences['pace'][]}
              value={query.pace}
              onChange={(pace) => patch({ pace })}
            />
          </div>
          <fieldset>
            <legend>Travel interests · choose at least one</legend>
            <div className="flex flex-wrap gap-2 mt-2">
              {tags.map((t) => (
                <button
                  className="option"
                  key={t}
                  type="button"
                  aria-pressed={query.interests.includes(t)}
                  onClick={() =>
                    patch({
                      interests: query.interests.includes(t)
                        ? query.interests.filter((x) => x !== t)
                        : query.interests.concat(t),
                    })
                  }
                >
                  {t}
                </button>
              ))}
            </div>
          </fieldset>
          <p className="muted text-sm">
            Budget and activities each contribute 30 points, climate and trip length 15 each, group
            suitability 10. Climate is a seasonal rule. Family and friends assume four travellers.
            Estimates include a simulated return fare from your city, excluding travel time.
          </p>
          <button disabled={!query.interests.length} className="btn primary">
            Rank destinations <ArrowUpRight size={16} />
          </button>
        </form>
      ) : (
        <div className="panel grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr_1fr]">
          <label>
            Search
            <div className="relative">
              <Search className="field-icon" size={17} />
              <input
                className="indent-icon"
                type="search"
                placeholder="Place or attraction"
                value={name}
                onChange={(e) => search(e.target.value)}
              />
            </div>
          </label>
          <Choice label="Region" options={regions} value={region} onChange={zone} />
          <Choice label="Category" options={kinds} value={kind} onChange={filter} />
          <Choice
            label="Interest"
            options={['All interests', ...tags]}
            value={tag}
            onChange={interest}
          />
          <label>
            Max local cost (₹)
            <input
              type="number"
              min={0}
              placeholder="Any budget"
              value={limit}
              onChange={(e) => budget(e.target.value)}
            />
          </label>
        </div>
      )}
      <div id="matches" className="flex flex-wrap items-center justify-between gap-3 my-6">
        <h2>{find ? 'Your matches' : shown.length + ' places'}</h2>
        <span className="muted text-sm">
          {find
            ? active.days + ' days · ' + active.group + ' · ' + money(active.budget) + ' each'
            : 'Estimated local cost · 3 days · 1 traveller'}
        </span>
      </div>
      {selected.length > 0 && (
        <div className="panel mb-6">
          <div className="flex flex-wrap items-center gap-2 justify-between mb-4">
            <h3>Compare destinations · {selected.length}/3</h3>
            <button className="accent text-sm" onClick={() => pick([])}>
              Clear comparison
            </button>
          </div>
          <p className="muted text-sm mb-4">
            Scores for {active.interests.join(' + ')} · {active.days} days from {active.origin} ·{' '}
            {money(active.budget)} each including estimated return fares.{' '}
            {!find && (
              <a href="#find" className="accent">
                Customize in Find my destination
              </a>
            )}
          </p>
          <div className="grid md:grid-cols-3 gap-4">
            {comparison.map((r) => {
              const cheapest = Math.min(...comparison.map((v) => v.estimate))
              return (
                <section key={r.city} className="line-top text-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <h3>
                      {r.city} · {r.score}%
                    </h3>
                    <button className="accent" onClick={() => toggle(r.city)}>
                      Remove
                    </button>
                  </div>
                  <strong className="accent">
                    {money(r.estimate)} each · {r.stops} stops
                  </strong>
                  <p>{r.categories.join(' · ')}</p>
                  <p>
                    Matches {r.hits.join(', ') || 'none of your selected activities'}. {r.climate}{' '}
                    climate.
                  </p>
                  <p className="muted">
                    {comparison.length === 1
                      ? 'Select another place below.'
                      : r.estimate === cheapest
                        ? 'Lowest estimated cost.'
                        : money(r.estimate - cheapest) +
                          ' more than the least expensive choice.'}{' '}
                    {r.missing.length
                      ? 'No scheduled ' + r.missing.join(', ') + ' stops.'
                      : 'Covers all preferred interests.'}{' '}
                    {r.estimate > active.budget ? 'Above budget.' : ''}
                  </p>
                </section>
              )
            })}
          </div>
        </div>
      )}
      {selected.length > 0 && (
        <button
          className="compare-jump"
          onClick={() => {
            document.getElementById('matches')?.scrollIntoView({ behavior: 'smooth' })
          }}
        >
          Compare selected ({selected.length}/3) ↑
        </button>
      )}
      {!shown.length && (
        <p className="notice">No places match. Try a higher budget or fewer filters.</p>
      )}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 items-start">
        {shown.map((r) => {
          const d = destinations[r.city]
          return (
            <article key={r.city} className="panel !p-0 overflow-hidden">
              <div className="relative">
                <img
                  loading="lazy"
                  className="h-48 w-full object-cover"
                  src={photo(r.city)}
                  alt=""
                />
                {find && <strong className="match-badge">{r.score}% match</strong>}
              </div>
              <div className="p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2>{r.city}</h2>
                  <strong className="accent">{money(r.estimate - (find ? 0 : r.transfer))}</strong>
                </div>
                <p className="muted text-sm">
                  {d.region} · {d.kind} · {find ? r.climate : d.climate}
                </p>
                {find ? (
                  <>
                    <p className="text-sm">
                      {r.hits.length
                        ? 'Matches ' + r.hits.join(' and ')
                        : 'No direct interest match'}{' '}
                      across {r.stops} planned stops.{' '}
                      {r.estimate > active.budget
                        ? money(r.estimate - active.budget) + ' over budget for this sample.'
                        : 'Within budget.'}{' '}
                      {r.missing.length ? 'Missing ' + r.missing.join(', ') + '.' : ''}
                    </p>
                    <details>
                      <summary>Why this score?</summary>
                      <p className="muted text-sm mt-2">
                        {Object.entries(r.components)
                          .map(([k, v]) => k + ' +' + v)
                          .join(' · ')}
                        . Return fare allowance {money(r.transfer)} per person. Sample based on a
                        full itinerary before budget cuts. Group points reward the share of stops
                        associated with your travel mode. Duration points reward filling available
                        stop slots.
                      </p>
                    </details>
                  </>
                ) : null}
                <details>
                  <summary>{d.attractions.length} attractions</summary>
                  <ul className="text-sm">
                    {d.attractions.map((a) => (
                      <li className="line-top mt-3" key={a.name}>
                        <strong>{a.name}</strong>
                        <p className="muted">{a.description}</p>
                        {a.minutes} min · {money(a.fee)} est. entry · {a.tags.join(' / ')}
                        <div>
                          {a.source ? (
                            <a href={a.source} className="accent" target="_blank" rel="noreferrer">
                              Wikivoyage pin ↗
                            </a>
                          ) : (
                            'Approximate pin'
                          )}{' '}
                          · Access {a.access.toLowerCase()}
                        </div>
                      </li>
                    ))}
                  </ul>
                </details>
                <button
                  aria-pressed={selected.includes(r.city)}
                  disabled={selected.length >= 3 && !selected.includes(r.city)}
                  className="option w-full"
                  onClick={() => toggle(r.city)}
                >
                  {selected.includes(r.city) ? 'Remove from comparison' : 'Compare ' + r.city}
                </button>
                {find ? (
                  <button className="btn primary w-full" onClick={() => choose(r.p)}>
                    Plan {r.city} <ArrowUpRight size={16} />
                  </button>
                ) : (
                  <a href={'#plan/' + r.city} className="btn w-full">
                    Plan {r.city} <ArrowUpRight size={16} />
                  </a>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}

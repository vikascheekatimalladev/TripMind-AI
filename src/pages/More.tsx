import { cities, destinations } from '../ai/graph'
import { exportTrip, restore } from '../ai/storage'
import { newId } from '../ai/planner'
import { useState } from 'react'
import { ArrowRight, Bookmark, Trash2 } from 'lucide-react'
import type { Trip } from '../ai/planner'
import { photo, money } from '../common'
export function Saved({
  trips,
  add,
  update,
  remove,
  view,
}: {
  trips: Trip[]
  add: (t: Trip) => boolean
  update: (t: Trip) => void
  remove: (id: string) => void
  view: (trip: Trip) => void
}) {
  const [notice, message] = useState('')
  const [confirm, ask] = useState('')
  return (
    <div className="wrap page">
      <h1>Saved trips</h1>
      <p className="muted mt-2 mb-8 max-w-2xl">
        Saved trips stay in this browser on this site. If the other edition uses a different domain
        or port, choose Export JSON here, then Import JSON in Saved Trips there.
      </p>
      <label className="btn w-fit cursor-pointer mb-5 focus-within:outline">
        Import JSON
        <input
          type="file"
          accept=".json,application/json"
          className="sr-only"
          onChange={async (e) => {
            const file = e.target.files?.[0]
            if (!file) return
            e.target.value = ''
            try {
              if (file.size > 2000000) throw Error()
              message(
                add(restore(JSON.parse(await file.text()), true))
                  ? 'Imported a copy. Routes and estimates were recalculated.'
                  : 'Unable to store a copy.',
              )
            } catch {
              message('Invalid or incompatible trip file. Choose a TripMind JSON file up to 2 MB.')
            }
          }}
        />
      </label>
      {notice && (
        <p className="notice mb-4" role="status">
          {notice}
        </p>
      )}
      {!trips.length ? (
        <div className="panel text-center !py-16">
          <Bookmark size={38} className="mx-auto accent mb-5" />
          <h2>No saved trips yet</h2>
          <p className="muted mt-2 mb-6">
            Generate an itinerary and choose “Save trip” to keep it here.
          </p>
          <a className="btn primary" href="#plan">
            Start Planning <ArrowRight size={17} />
          </a>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {trips.map((t) => (
            <article key={t.id} className="panel !p-0 overflow-hidden">
              <img
                loading="lazy"
                src={photo(t.settings.city)}
                alt=""
                className="w-full h-44 object-cover"
              />
              <div className="p-5">
                <h3>{t.title || t.settings.city}</h3>
                <p className="text-sm muted">
                  {t.settings.city} · {t.settings.travellers ?? 1} traveller(s) {t.settings.start}
                </p>
                <p className="text-sm mt-2">
                  {t.days.length} day{t.days.length === 1 ? '' : 's'} · {t.settings.pace} ·{' '}
                  {money(t.spent)}
                </p>
                <p className="muted text-sm mt-2">{t.settings.interests.join(' · ')}</p>
                <div className="flex flex-wrap gap-2 items-center mt-6">
                  {confirm === t.id ? (
                    <>
                      <span className="text-sm">Delete trip?</span>
                      <button className="btn" onClick={() => ask('')}>
                        Cancel
                      </button>
                      <button
                        className="btn !text-red-500"
                        onClick={() => {
                          remove(t.id)
                          ask('')
                        }}
                      >
                        Delete
                      </button>
                    </>
                  ) : (
                    <>
                      <button className="btn primary" onClick={() => view(t)}>
                        View itinerary <ArrowRight size={16} />
                      </button>
                      <button
                        className="btn ml-auto"
                        aria-label={'Delete ' + t.settings.city}
                        onClick={() => ask(t.id)}
                      >
                        <Trash2 size={17} />
                      </button>
                    </>
                  )}
                </div>
                <div className="flex gap-3 flex-wrap line-top mt-4 accent font-semibold text-sm">
                  <button
                    onClick={() => {
                      const title = prompt('Trip name', t.title || t.settings.city)?.trim()
                      if (title) update({ ...t, title: title.slice(0, 90) })
                    }}
                  >
                    Rename
                  </button>
                  <button
                    onClick={() =>
                      add({
                        ...t,
                        id: newId(),
                        title: ((t.title || t.settings.city) + ' copy').slice(0, 100),
                      })
                    }
                  >
                    Duplicate
                  </button>
                  <a href={'#edit/' + t.id}>Edit</a>
                  <button onClick={() => exportTrip(t)}>Export JSON</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

const topics = [
  [
    'The problem',
    'A list of popular places can leave a traveller with too much driving, missed visits or an unexpected bill. TripMind AI builds a schedule for a group around a local starting point, selected interests, a daily time limit and a total budget.',
  ],
  [
    'Knowledge representation',
    `Local JSON describes ${cities.length} destinations, ${cities.reduce((s, c) => s + destinations[c].attractions.length, 0)} attractions and ${cities.reduce((s, c) => s + destinations[c].starts.length, 0)} starting points. Each graph uses a base and local attractions as nodes. Neighbouring locations have undirected edges weighted in kilometres. The simulated roads are 1.25 times great-circle distance, rounded up to 0.01 km.`,
  ],
  [
    'Matching destinations',
    'A weighted heuristic compares sample costs, matched interests, expected climate, available days and group preferences. Compatibility is a score out of 100.',
  ],
  [
    'Search algorithms',
    'Uniform Cost Search chooses the smallest distance travelled so far. A* adds the great-circle distance still to go. The triangle inequality and the road multiplier make this a consistent lower bound. Both find a shortest route between specified endpoints.',
  ],
  [
    'Planning under constraints',
    'A state holds the day, current location, visited set, elapsed minutes and money spent. The planner ranks possible next visits by interest matches, travel time, cost and visit length. It checks the trip budget and the daily time limit, including the journey back. This greedy order can miss a better overall combination.',
  ],
  [
    'System architecture',
    'The React interface collects preferences. TypeScript modules build the graph, search it and schedule visits. SVG displays the network and Recharts displays expenses. LocalStorage keeps saved trips in this browser. Planning runs locally. Optional maps and forecasts use OpenStreetMap and Open-Meteo.',
  ],
  [
    'Estimates and limitations',
    'The five cover illustrations are AI-generated. The additional photographs are credited in the footer. Coordinates, travel times, fees, accommodation and access charges are approximate or simulated. Routes ignore live traffic, exact roads, opening hours and seasonal closures. Check local details before travelling.',
  ],
  [
    'Future scope',
    'Use verified road and transit data, add opening hours and rest breaks, and compare the greedy schedule with a global itinerary optimizer.',
  ],
]
export function About() {
  return (
    <div className="wrap page !max-w-3xl">
      <p className="accent font-semibold mb-2">Fundamentals of Artificial Intelligence</p>
      <h1>About TripMind AI</h1>
      <p className="muted mt-3 mb-8">Intelligent Travel Planning and Route Optimization System</p>
      <article className="panel space-y-7">
        {topics.map(([heading, text]) => (
          <section key={heading}>
            <h3>{heading}</h3>
            <p className="muted mt-2">{text}</p>
          </section>
        ))}
        <a className="btn primary" href="#compare">
          Compare algorithms <ArrowRight size={16} />
        </a>
      </article>
    </div>
  )
}

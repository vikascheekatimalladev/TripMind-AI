import { lazy, Suspense, useMemo } from 'react'
import { Editor, type Tools } from '../components/Editor'
import { exportTrip } from '../ai/storage'
import Expenses from '../components/Expenses'
import { mapPoint } from '../ai/links'
const TravelHelp = lazy(() => import('../components/TravelHelp'))
const TravelKit = lazy(() => import('../components/TravelKit'))
const GeoMap = lazy(() => import('../components/GeoMap'))
import { ticket, count, shift } from '../ai/options'
import { useState } from 'react'
import { PieChart, Pie, Tooltip, ResponsiveContainer } from 'recharts'
import {
  Bookmark,
  RefreshCw,
  Car,
  GitCompareArrows,
  Check,
  Pencil,
  Printer,
  Route,
  Clock,
  Wallet,
  Coins,
  MapPin,
  Plane,
} from 'lucide-react'
import { destinations, makeGraph } from '../ai/graph'
import type { Trip, Leg } from '../ai/planner'
import { Network } from '../components/Network'
import { TripPrint } from '../components/TripPrint'
import { clock, money, duration, selectionReason, type Generate } from '../common'
const colors = ['#0c9984', '#5376c6', '#ed9e50', '#b084ce']
function Budget({ trip }: { trip: Trip }) {
  const data = Object.entries(trip.costs).map(([name, value], i) => ({
    name,
    value,
    fill: colors[i],
  }))
  return (
    <div className="panel">
      <h3>Budget breakdown</h3>
      <div className="relative h-48 my-3">
        <div className="absolute inset-0 flex flex-col items-center justify-center text-sm pointer-events-none">
          <strong className="text-lg">{money(trip.spent)}</strong>Estimated
        </div>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={63}
              outerRadius={88}
              stroke="var(--paper)"
              paddingAngle={2}
            />
            <Tooltip formatter={(v) => money(Number(v))} contentStyle={{ borderRadius: 10 }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      {data.map(({ name, value, fill }) => (
        <div key={name} className="flex items-center gap-2 text-sm mt-3">
          <i className="swatch" style={{ background: fill }} />
          {name}
          <strong className="ml-auto">{money(value)}</strong>
        </div>
      ))}
      <p className="line-top mt-4 muted text-sm">
        Total budget · {money(trip.settings.budget)}
        <br />
        Transport includes local access costs. All times, distances and prices are estimates.
      </p>
    </div>
  )
}

export default function Dashboard({
  trip,
  update,
  saved,
  save,
  generate,
}: {
  trip: Trip
  update: Tools['update']
  saved: boolean
  save: () => void
  generate: Generate
}) {
  const [stamping, stamp] = useState(false)
  const [page, open] = useState('Itinerary')
  const [index, setIndex] = useState(0)
  const [segment, inspect] = useState(-1)
  const { city, base, budget, pace, interests } = trip.settings
  const { attractions } = destinations[city]
  const [geo, show] = useState(false)
  const change = (next: Trip) => {
    inspect(-1)
    update(next)
  }
  const graph = useMemo(
    () => makeGraph(city, base, trip.settings.lodging),
    [city, base, trip.settings.lodging],
  )
  const day = trip.days[index]
  const path = useMemo(() => {
    const legs = [...day.visits.map((v) => v.leg), day.back]
    return segment < 0 ? [0, ...legs.flatMap((l) => l.path.slice(1))] : legs[segment].path
  }, [day, segment])
  const legRow = (l: Leg, i: number) => (
    <button
      className="leg"
      aria-pressed={segment === i}
      onClick={() => {
        inspect(segment === i ? -1 : i)
        document.getElementById('route')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
      }}
    >
      <Car size={16} />
      {l.km.toFixed(1)} km · {duration(l.minutes)} · {money(l.fare)}{' '}
      <span>{segment === i ? 'Full route' : 'Show leg'}</span>
    </button>
  )
  return (
    <>
      <TripPrint trip={trip} />
      <div className="wrap page">
        <div className="flex justify-between flex-wrap items-center gap-4">
          <div>
            <p className="accent font-semibold text-sm mb-2">
              {trip.days.length} day{trip.days.length === 1 ? '' : 's'} · {pace} pace
            </p>
            <h1>{trip.title || city + ' itinerary'}</h1>
            <p className="muted mt-2">
              {city} · {count(trip.settings)}{' '}
              {count(trip.settings) === 1 ? 'traveller' : 'travellers'}{' '}
              {trip.settings.start && ' · ' + trip.settings.start + ' – ' + trip.settings.end}
            </p>
            <p className="mt-2 muted">{interests.join(' · ')}</p>
          </div>
          <div className="relative flex gap-2 flex-wrap">
            {saved && stamping && (
              <div className="passport" role="status" onAnimationEnd={() => stamp(false)}>
                <Plane size={20} />
                <strong>Trip saved</strong>
                <span>{city} · IN</span>
              </div>
            )}
            <button className="btn" onClick={() => exportTrip(trip)}>
              Export JSON
            </button>
            <a className="btn" href={'#edit/' + trip.id}>
              <Pencil size={16} />
              Edit
            </a>
            <button className="btn" onClick={() => generate(trip.settings, trip.variant + 1, trip)}>
              <RefreshCw size={16} />
              Regenerate
            </button>
            <button
              className="btn"
              onClick={() => window.print()}
              title="Choose Save as PDF in the print dialog"
            >
              <Printer size={16} /> Print / PDF
            </button>
            <button
              className="btn primary"
              onClick={() => {
                stamp(true)
                save()
              }}
              disabled={saved}
            >
              {saved ? <Check size={17} /> : <Bookmark size={17} />}
              {saved ? 'Saved' : 'Save trip'}
            </button>
          </div>
        </div>
        <p className="text-sm muted mt-4">
          {saved
            ? 'Changes save automatically in this browser.'
            : 'Save this trip to keep changes after refresh.'}{' '}
          {trip.settings.diet &&
            trip.settings.diet !== 'No preference' &&
            ' · ' + trip.settings.diet}{' '}
          {trip.settings.access && ' · Verify step-free access at each stop.'}
        </p>
        {trip.warning && <p className="notice mt-5">{trip.warning}</p>}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 my-6">
          {[
            [Route, 'Travel distance', trip.km.toFixed(1) + ' km'],
            [Clock, 'Travel time', duration(trip.travelMinutes)],
            [Wallet, 'Est. expenses', money(trip.spent)],
            [Coins, 'Remaining', money(budget - trip.spent)],
          ].map(([Icon, title, value]) => (
            <div className="panel stat" key={String(title)}>
              <Icon size={21} className="accent" />
              <div>
                <span className="muted text-sm">{String(title)}</span>
                <h3>{String(value)}</h3>
              </div>
            </div>
          ))}
        </div>
        <div role="group" aria-label="Itinerary tools" className="trip-tools">
          {['Itinerary', 'Recommended stays', 'Getting there', 'Local guide'].map((name) => (
            <button key={name} aria-pressed={page === name} onClick={() => open(name)}>
              {name}
            </button>
          ))}
        </div>
        {page !== 'Itinerary' ? (
          <Suspense fallback={<p role="status">Loading travel tools…</p>}>
            <TravelHelp page={page} trip={trip} update={change} />
          </Suspense>
        ) : (
          <div className="grid lg:grid-cols-[1.55fr_1fr] gap-6 items-start">
            <section className="panel">
              <div className="flex flex-wrap gap-2 mb-5">
                {trip.days.map((_, i) => (
                  <button
                    key={i}
                    className="option"
                    aria-pressed={i === index}
                    onClick={() => {
                      setIndex(i)
                      inspect(-1)
                    }}
                  >
                    Day {i + 1}
                  </button>
                ))}
              </div>
              {trip.settings.start && (
                <p className="mb-3 accent">{shift(trip.settings.start, index)}</p>
              )}
              <Editor key={index} trip={trip} update={change} index={index} />
              {!day.visits.length ? (
                <p className="muted">
                  Free day. Adjust your budget or pace to try fitting in more visits.
                </p>
              ) : (
                <>
                  <p className="muted text-sm mb-6">
                    {day.visits.length} stops · {duration(day.minutes)} including travel ·{' '}
                    {money(day.expense)} travel &amp; entry
                  </p>
                  <p className="flex items-center gap-2 font-semibold text-sm">
                    <MapPin size={17} className="accent" />
                    9:00 AM · {graph.points[0].name}
                  </p>
                  {day.visits.map(({ node, arrival, departure, leg }, i) => {
                    const a = attractions[node - 1]
                    return (
                      <div key={node}>
                        {legRow(leg, i)}
                        <div className="flex items-start gap-3">
                          <span className="number">{i + 1}</span>
                          <div>
                            <p className="text-sm font-semibold accent">
                              {clock(arrival)} – {clock(departure)}
                            </p>
                            <h3 className="mt-1">{a.name}</h3>
                            <p className="muted text-sm mt-1">{a.description}</p>
                            <a
                              className="inline-flex gap-1 items-center text-sm font-semibold accent mt-2"
                              href={mapPoint(a)}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <MapPin size={14} />
                              Open in Google Maps
                            </a>
                            <p className="text-sm mt-2">
                              <strong className="accent">Why this stop? </strong>
                              {trip.settings.must?.includes(node) && 'Locked must-visit. '}
                              {selectionReason(trip.settings, a, leg)}
                            </p>
                            <p className="text-sm mt-2">
                              {a.category} · {duration(a.minutes)} ·{' '}
                              {money(ticket(trip.settings, a.fee)) + ' est. group entry'}
                            </p>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                  {legRow(day.back, day.visits.length)}
                  <p className="flex items-center gap-2 font-semibold text-sm">
                    <MapPin size={17} className="accent" />
                    {clock(day.minutes)} · Return to {graph.points[0].name}
                  </p>
                </>
              )}
            </section>
            <aside className="space-y-6 min-w-0">
              {day.visits.length > 0 && (
                <div className="panel" id="route">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <h3>Day {index + 1} route</h3>
                    {segment >= 0 && (
                      <button className="accent text-sm font-semibold" onClick={() => inspect(-1)}>
                        Full route
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2 mb-4">
                    <button className="option" aria-pressed={!geo} onClick={() => show(false)}>
                      AI graph
                    </button>
                    <button className="option" aria-pressed={geo} onClick={() => show(true)}>
                      Geographic map
                    </button>
                  </div>
                  {geo ? (
                    <Suspense fallback={<p>Loading map…</p>}>
                      <GeoMap key={index} trip={trip} graph={graph} path={path} index={index} />
                    </Suspense>
                  ) : (
                    <Network
                      key={index + '-' + segment}
                      graph={graph}
                      path={path}
                      start={path[0]}
                      stops={day.visits.map((v) => v.node)}
                    />
                  )}
                  <p className="muted text-sm mt-4">
                    {path.map((n) => graph.points[n].name).join(' → ')}
                  </p>
                  <p className="text-xs muted mt-2">
                    Simulated paths · S = base · Numbers = visits · Graph dots = other nodes
                  </p>
                  <a
                    href={
                      '#compare/' +
                      trip.id +
                      '/' +
                      path[0] +
                      '/' +
                      (segment < 0 ? day.visits[0].node : path.at(-1))
                    }
                    className="btn w-full mt-5"
                  >
                    <GitCompareArrows size={18} />
                    Compare {segment < 0 ? 'first' : 'this'} leg
                  </a>
                </div>
              )}
              <Budget trip={trip} />
              <Expenses trip={trip} update={update} />
              <Suspense fallback={null}>
                <TravelKit trip={trip} update={update} />
              </Suspense>
            </aside>
          </div>
        )}
      </div>
    </>
  )
}

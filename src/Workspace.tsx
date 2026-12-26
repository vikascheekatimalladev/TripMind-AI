import { lazy, Suspense, useState, useEffect, type Dispatch, type SetStateAction } from 'react'
import { LoaderCircle, X } from 'lucide-react'
import { key, readTrips } from './ai/storage'
import { plan, type Trip, type Preferences } from './ai/planner'
import { cities, destinations, type City } from './ai/graph'
import { defaults, type Generate } from './common'
import Planner from './pages/Planner'
import { About, Saved } from './pages/More'
const Comparison = lazy(() => import('./pages/Comparison'))
const Explore = lazy(() => import('./pages/Explore'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
type Drafts = Record<string, Trip>
export default function Workspace({
  hash,
  drafts,
  setDrafts,
}: {
  hash: string
  drafts: Drafts
  setDrafts: Dispatch<SetStateAction<Drafts>>
}) {
  const [suggestion, suggest] = useState<Preferences>()
  const [initial] = useState(readTrips)
  const [trips, setTrips] = useState(initial.trips)

  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [page = 'home', arg, from, to] = (hash.slice(1) || 'home').split('/')
  useEffect(() => setError(''), [hash])
  const persist = (next: Trip[]) => {
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setTrips(next)
      setDrafts((old) =>
        Object.fromEntries(Object.entries(old).filter(([id]) => !next.some((t) => t.id === id))),
      )
      setError('')
      return true
    } catch {
      setError('Unable to save changes. Check browser storage space and permissions.')
      return false
    }
  }
  const view = (t: Trip) => {
    location.hash = 'trip/' + t.id
  }
  const generate: Generate = (p, variant = 0, previous) => {
    setBusy(true)
    setError('')
    const origin = location.hash
    window.setTimeout(() => {
      try {
        if (location.hash !== origin) return
        let t = plan(p, variant)
        if (page === 'edit' && current && current.settings.city === p.city) {
          if (current.actual?.some((e) => e.person > (p.travellers ?? 1)))
            throw Error('Reassign recorded expenses before reducing the group.')
          t = {
            ...t,
            id: current.id,
            title: current.title,
            packing: current.packing,
            actual: current.actual,
          }
          if (update(t)) view(t)
          return
        }
        if (previous) t = { ...t, packing: previous.packing, actual: previous.actual }
        if (previous && JSON.stringify(t.days) === JSON.stringify(previous.days)) {
          setError(
            'This search found the same schedule. Try editing the pace, interests or budget for more options.',
          )
        } else {
          setDrafts((old) => ({ ...old, [t.id]: t }))
          view(t)
        }
      } catch (e) {
        setError(
          e instanceof Error
            ? e.message
            : 'Could not generate this itinerary. Try different preferences.',
        )
      } finally {
        setBusy(false)
      }
    }, 450)
  }
  const current =
    trips.find((t) => t.id === arg) ?? (Object.hasOwn(drafts, arg) ? drafts[arg] : undefined)
  const compareLeg =
    current &&
    Number.isInteger(+from) &&
    Number.isInteger(+to) &&
    +from >= 0 &&
    +from <= destinations[current.settings.city].attractions.length &&
    +to >= 0 &&
    +to <= destinations[current.settings.city].attractions.length &&
    +from !== +to
  const city = cities.includes(arg as City) ? (arg as City) : 'Goa'
  const loader = (
    <div className="loading" role="status">
      <LoaderCircle className="animate-spin" size={28} />
      Planning your route…
    </div>
  )
  function update(t: Trip) {
    if (trips.some((item) => item.id === t.id))
      return persist(trips.map((item) => (item.id === t.id ? t : item)))
    setDrafts((old) => ({ ...old, [t.id]: t }))
    return true
  }
  return (
    <>
      {busy && loader}
      {error && (
        <div className="toast" role="alert">
          {error}
          <button onClick={() => setError('')} aria-label="Dismiss">
            <X size={19} />
          </button>
        </div>
      )}
      <Suspense key={hash} fallback={loader}>
        {page === 'explore' || page === 'find' ? (
          <Explore
            find={page === 'find'}
            choose={(p) => {
              suggest(p)
              location.hash = 'plan/' + p.city + '/match'
            }}
          />
        ) : page === 'plan' || page === 'edit' ? (
          <Planner
            editing={page === 'edit' && !!current}
            initial={
              page === 'edit' && current
                ? current.settings
                : from === 'match' && suggestion?.city === city
                  ? suggestion
                  : defaults(city)
            }
            generate={generate}
          />
        ) : page === 'trip' && current ? (
          <Dashboard
            trip={current}
            update={update}
            generate={generate}
            saved={trips.some((t) => t.id === current.id)}
            save={() => persist([current, ...trips])}
          />
        ) : page === 'saved' || page === 'trip' ? (
          <>
            {page === 'trip' && (
              <div className="wrap notice mt-6">
                This trip is no longer available. Save your itinerary to keep it after refreshing.
              </div>
            )}
            {initial.problem && <p className="notice wrap mt-4">{initial.problem}</p>}
            <Saved
              trips={trips}
              add={(t) => persist([t, ...trips])}
              update={update}
              view={view}
              remove={(id) => persist(trips.filter((t) => t.id !== id))}
            />
          </>
        ) : page === 'compare' ? (
          <Comparison
            city={compareLeg ? current.settings.city : 'Hyderabad'}
            lodging={compareLeg ? current.settings.lodging : undefined}
            base={compareLeg ? current.settings.base : 0}
            from={compareLeg ? +from : 0}
            to={compareLeg ? +to : 9}
          />
        ) : (
          <About />
        )}
      </Suspense>
    </>
  )
}

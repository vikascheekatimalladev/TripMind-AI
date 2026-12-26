import { lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion, MotionConfig } from 'framer-motion'
import { Bookmark, Menu, Moon, Sun, X, LoaderCircle } from 'lucide-react'
import { cities, destinations, type City } from './ai/graph'
import { plan, validate, paces, type Leg, type Trip } from './ai/planner'
import { defaults, type Generate } from './common'
import './style.css'
import Planner from './pages/Planner'
import Comparison from './pages/Comparison'
import { About, Saved } from './pages/More'
import '@fontsource-variable/inter'
import '@fontsource-variable/plus-jakarta-sans'
const Home = lazy(() => import('./pages/Home'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const key = 'tripmind.trips.v1'
function readTrips() {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (!Array.isArray(value)) throw Error()
    const trips: Trip[] = value.filter((t: Trip) => {
      try {
        validate(t.settings)
        const limit = paces[t.settings.pace]
        const count = destinations[t.settings.city].attractions.length
        const validNode = (n: number) => Number.isInteger(n) && n >= 0 && n <= count
        const validLeg = (l: Leg) =>
          Array.isArray(l.path) &&
          l.path.length > 0 &&
          l.path.every(validNode) &&
          [l.km, l.minutes, l.fare].every(Number.isFinite)
        const costs = Object.values(t.costs)
        return (
          typeof t.id === 'string' &&
          t.id.length > 0 &&
          typeof t.warning === 'string' &&
          costs.length === 4 &&
          costs.every(Number.isFinite) &&
          costs.reduce((sum, n) => sum + n, 0) === t.spent &&
          t.spent <= t.settings.budget &&
          Number.isFinite(t.km) &&
          Number.isFinite(t.travelMinutes) &&
          Number.isSafeInteger(t.variant) &&
          t.variant >= 0 &&
          t.days.length === t.settings.days &&
          t.days.every(
            (day) =>
              validLeg(day.back) &&
              Number.isFinite(day.expense) &&
              day.minutes <= limit.minutes &&
              day.visits.length <= limit.limit &&
              day.visits.every(
                (v) =>
                  validLeg(v.leg) &&
                  validNode(v.node) &&
                  v.node !== 0 &&
                  Number.isInteger(v.arrival) &&
                  Number.isInteger(v.departure),
              ),
          )
        )
      } catch {
        return false
      }
    })
    return {
      trips,
      problem: trips.length !== value.length ? 'Some saved trips could not be read.' : '',
    }
  } catch {
    return { trips: [], problem: 'Saved trips could not be loaded. Check your browser storage.' }
  }
}
function Brand() {
  return (
    <a href="#home" className="brand">
      <img src="/mark.svg" alt="" width="34" height="38" />
      <span>
        TripMind <b>AI</b>
      </span>
    </a>
  )
}
const links = [
  ['home', 'Home'],
  ['plan', 'Trip Planner'],
  ['compare', 'AI Comparison'],
  ['about', 'About'],
]
function App() {
  const [initial] = useState(readTrips)
  const [trips, setTrips] = useState(initial.trips)
  const [drafts, setDrafts] = useState<Record<string, Trip>>({})
  const [error, setError] = useState(initial.problem)
  const [busy, setBusy] = useState(false)
  const [menu, showMenu] = useState(false)
  const [hash, change] = useState(location.hash)
  const [page = 'home', arg, from, to] = (hash.slice(1) || 'home').split('/')
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem('tripmind.theme') === 'dark'
    } catch {
      return false
    }
  })
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    try {
      localStorage.setItem('tripmind.theme', dark ? 'dark' : 'light')
    } catch {
      /* Theme still works in memory. */
    }
  }, [dark])
  useEffect(() => {
    function navigate() {
      change(location.hash)
      showMenu(false)
      setError('')
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  const persist = (next: Trip[]) => {
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setTrips(next)
      setDrafts((old) =>
        Object.fromEntries(Object.entries(old).filter(([id]) => !next.some((t) => t.id === id))),
      )
      setError('')
    } catch {
      setError('Unable to save changes. Check browser storage space and permissions.')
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
        const t = plan(p, variant)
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
  const active = ['edit', 'trip'].includes(page) ? 'plan' : page
  const loader = (
    <div className="loading" role="status">
      <LoaderCircle className="animate-spin" size={28} />
      Planning your route…
    </div>
  )
  return (
    <MotionConfig reducedMotion="user">
      <header className={active === 'home' ? 'story-header' : undefined}>
        <div
          className="wrap topbar"
          onClick={(e) => {
            const link = (e.target as Element).closest('a')
            if (link) showMenu(false)
            if (link?.hash === '#home' && active === 'home') {
              e.preventDefault()
              window.scrollTo(0, 0)
            }
          }}
        >
          <Brand />
          <nav className={menu ? 'open' : ''}>
            {links.map(([id, name]) => (
              <a href={'#' + id} aria-current={active === id ? 'page' : undefined} key={id}>
                {name}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2 sm:gap-5">
            <button
              className="theme"
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun size={21} /> : <Moon size={21} />}
            </button>
            <a
              href="#saved"
              className="saved-link"
              aria-current={page === 'saved' ? 'page' : undefined}
              aria-label="Saved Trips"
            >
              <Bookmark size={18} />
              <span className="hidden sm:block">Saved Trips</span>
            </a>
            <button
              className="navtoggle"
              aria-label="Navigation"
              aria-expanded={menu}
              onClick={() => showMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      {busy && loader}
      {error && (
        <div className="toast" role="alert">
          {error}
          <button onClick={() => setError('')} aria-label="Dismiss">
            <X size={19} />
          </button>
        </div>
      )}
      <motion.main
        key={hash}
        initial={active === 'home' ? false : { opacity: 0.3, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
      >
        <Suspense
          fallback={
            active === 'home' ? (
              <div className="travel-loader" role="status">
                <img src="/mark.svg" alt="" width="46" />
                TripMind AI
              </div>
            ) : (
              loader
            )
          }
        >
          {page === 'plan' || page === 'edit' ? (
            <Planner
              initial={page === 'edit' && current ? current.settings : defaults(city)}
              generate={generate}
            />
          ) : page === 'trip' && current ? (
            <Dashboard
              trip={current}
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
              <Saved
                trips={trips}
                view={view}
                remove={(id) => persist(trips.filter((t) => t.id !== id))}
              />
            </>
          ) : page === 'compare' ? (
            <Comparison
              city={compareLeg ? current.settings.city : 'Hyderabad'}
              base={compareLeg ? current.settings.base : 0}
              from={compareLeg ? +from : 0}
              to={compareLeg ? +to : 9}
            />
          ) : page === 'about' ? (
            <About />
          ) : (
            <Home />
          )}
        </Suspense>
      </motion.main>
      <footer className={active === 'home' ? 'story-footer' : undefined}>
        <div className="wrap flex justify-between items-center flex-wrap gap-3">
          <Brand />
          <a href="/images/postcards/credits.txt" target="_blank" rel="noreferrer">
            Photo credits
          </a>
          <a href="#about">Educational simulation · Costs and routes are estimates</a>
        </div>
      </footer>
    </MotionConfig>
  )
}
createRoot(document.getElementById('root')!).render(<App />)

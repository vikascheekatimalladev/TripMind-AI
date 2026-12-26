import { lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion, MotionConfig } from 'framer-motion'
import { Bookmark, Menu, Moon, Sun, X, LoaderCircle } from 'lucide-react'
import type { Trip } from './ai/planner'
import { editionUrl } from './edition'
import './style.css'

const otherEdition = editionUrl(import.meta.env.VITE_LITE_URL, new URL(location.href), 'Lite')
const Workspace = lazy(() => import('./Workspace'))
import '@fontsource-variable/inter'
import '@fontsource-variable/plus-jakarta-sans'
const Home = lazy(() => import('./pages/Home'))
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
  ['explore', 'Explore'],
  ['plan', 'Trip Planner'],
  ['compare', 'AI Comparison'],
  ['about', 'About'],
]
function App() {
  const [drafts, setDrafts] = useState<Record<string, Trip>>({})
  const [menu, showMenu] = useState(false)
  const [hash, change] = useState(location.hash)
  const [page = 'home'] = (hash.slice(1) || 'home').split('/')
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

      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  const active = ['edit', 'trip'].includes(page) ? 'plan' : page === 'find' ? 'explore' : page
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
      <motion.main
        key={page === 'home' ? 'home' : 'workspace'}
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
          {page === 'home' ? (
            <Home />
          ) : (
            <Workspace hash={hash} drafts={drafts} setDrafts={setDrafts} />
          )}
        </Suspense>
      </motion.main>
      <footer className={active === 'home' ? 'story-footer' : undefined}>
        <div className="wrap flex justify-between items-center flex-wrap gap-3">
          <Brand />
          {otherEdition && (
            <a href={otherEdition} target="_blank" rel="noopener noreferrer">
              Switch to Lite Edition
            </a>
          )}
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

import { useState } from 'react'
import { ArrowRight, ArrowUpRight, Compass, MapPin, Search } from 'lucide-react'
import type { City } from '../ai/graph'
import './home.css'

declare const __DIRECTORY__: {
  city: City
  region: string
  kind: string
  attractions: string[]
}[]
const directory = __DIRECTORY__

export default function Home() {
  const [search, setSearch] = useState('')
  const query = search.trim().toLowerCase()
  const matches = directory.filter(({ city, region, kind, attractions }) =>
    [city, region, kind, ...attractions].some((term) => term.toLowerCase().includes(query)),
  )

  return (
    <div className="wrap lite-home">
      <section className="lite-hero">
        <picture>
          <source media="(max-width: 650px)" srcSet="/images/hampi-960.webp" />
          <img
            src="/images/hampi-1920.webp"
            srcSet="/images/hampi-960.webp 960w, /images/hampi-1920.webp 1920w"
            sizes="(max-width: 1450px) 90vw, 1280px"
            width="1920"
            height="960"
            alt="Virupaksha Temple rising above the ruins of Hampi"
            fetchPriority="high"
          />
        </picture>
        <h1>
          Explore India,
          <br />
          <span>your way.</span>
        </h1>
        <p>Build a day-by-day itinerary around your interests, pace and budget.</p>
        <div className="hero-actions">
          <a className="btn primary" href="#plan">
            Start Planning <ArrowRight size={18} />
          </a>
          <a className="btn" href="#find">
            <Compass size={18} /> Find My Destination
          </a>
        </div>
        <a className="hero-location" href="#plan/Hampi">
          <MapPin size={15} /> Hampi, Karnataka
        </a>
      </section>

      <section aria-labelledby="directory-title">
        <div className="directory-bar">
          <h2 id="directory-title">Explore destinations</h2>
          <label className="relative">
            <span className="sr-only">Search destinations, regions or attractions</span>
            <Search size={18} className="field-icon" />
            <input
              type="search"
              placeholder="Search cities or attractions"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
        </div>
        <p className="sr-only" role="status">
          {matches.length} of {directory.length} destinations
        </p>
        {matches.length === 0 ? (
          <div className="text-center py-12">
            <h3>No destinations found</h3>
            <p className="muted mt-2 mb-5">Try a city, region or attraction.</p>
            <button className="btn mx-auto" onClick={() => setSearch('')}>
              Show all {directory.length} destinations
            </button>
          </div>
        ) : (
          <div className="directory-grid">
            {matches.map(({ city, region, attractions }) => (
              <a className="destination-tile" key={city} href={'#plan/' + city}>
                <img
                  src={'/images/thumbs/' + city.toLowerCase() + '.webp'}
                  loading="lazy"
                  decoding="async"
                  alt=""
                  width="480"
                  height="320"
                />
                <div>
                  <h3>{city}</h3>
                  <p>
                    {region}
                    <span>{attractions.length} attractions</span>
                  </p>
                </div>
                <ArrowUpRight className="tile-arrow" size={21} />
              </a>
            ))}
          </div>
        )}
        <a className="btn w-fit mx-auto mt-8" href="#explore">
          Filter and compare destinations <ArrowRight size={17} />
        </a>
      </section>
    </div>
  )
}

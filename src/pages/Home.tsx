import { useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  MapPin,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  CirclePlay,
  Route,
  Wallet,
  SlidersHorizontal,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { cities, destinations, type City } from '../ai/graph'
import { photo } from '../common'

const slides: City[] = ['Goa', ...cities.filter((c) => c !== 'Goa')]
const steps = [
  {
    icon: SlidersHorizontal,
    title: 'Set your preferences',
    text: 'Choose a destination, daily starting point, budget, pace and interests.',
  },
  {
    icon: Route,
    title: 'Find a route',
    text: 'TripMind ranks attractions and uses A* search to find short routes between stops.',
  },
  {
    icon: Wallet,
    title: 'Review your trip',
    text: 'Check daily schedules and estimated costs, then save your favourite plan on this device.',
  },
]
export default function Home() {
  const [index, setIndex] = useState(0)
  const city = slides[index]
  const change = (delta: number) => setIndex((index + delta + slides.length) % slides.length)
  return (
    <>
      <section className="hero relative isolate overflow-hidden text-white">
        <motion.img
          src={photo(city)}
          key={city}
          alt=""
          initial={{ opacity: 0.6, scale: 1.03 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.65 }}
          className="absolute inset-0 w-full h-full object-cover -z-20"
          style={{ objectPosition: city === 'Goa' ? '65% center' : 'center 45%' }}
        />
        <div className="hero-shade absolute inset-0 -z-10" />
        <div className="wrap relative flex flex-col justify-center h-full">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="hero-copy"
          >
            <div className="hero-tag">
              <Sparkles size={16} /> AI-powered travel planner
            </div>
            <h1>
              Plan smarter.
              <br />
              <span>Travel better.</span>
            </h1>
            <p>
              Build personalized itineraries, optimize your routes, and stay within budget with
              AI-powered trip planning.
            </p>
            <div className="flex gap-3 sm:gap-4 flex-wrap">
              <a href={'#plan/' + city} className="btn primary">
                Start Planning <ArrowRight size={20} />
              </a>
              <a
                href="#how-it-works"
                className="btn glass"
                onClick={(e) => {
                  e.preventDefault()
                  document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })
                }}
              >
                <CirclePlay size={20} />
                How it works
              </a>
            </div>
          </motion.div>
          <div className="hero-foot">
            <div className="flex items-center gap-2" aria-label="Featured destinations">
              {slides.map((c, i) => (
                <button
                  className="dot"
                  key={c}
                  aria-pressed={index === i}
                  aria-label={'Show ' + c}
                  onClick={() => setIndex(i)}
                />
              ))}
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <a href={'#plan/' + city} className="location">
                <MapPin size={17} />
                {destinations[city].attractions[0].name}, {city}
              </a>
              <button
                className="circle"
                aria-label="Previous destination"
                onClick={() => change(-1)}
              >
                <ChevronLeft size={20} />
              </button>
              <button className="circle" aria-label="Next destination" onClick={() => change(1)}>
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
        </div>
      </section>
      <section className="wrap explore">
        <h2>Explore destinations</h2>
        <p className="muted mt-2">Choose a destination to start planning your trip.</p>
        <div className="dest-grid mt-6">
          {cities.map((c) => (
            <a href={'#plan/' + c} className="destination group" key={c}>
              <img
                src={photo(c)}
                alt=""
                className="absolute size-full object-cover transition-transform duration-500 group-hover:scale-105"
                style={{ objectPosition: c === 'Goa' ? '76% center' : 'center' }}
              />
              <span className="circle absolute right-3 top-3">
                <ArrowUpRight size={18} />
              </span>
              <div className="absolute bottom-0 p-4 lg:p-5">
                <h3>{c}</h3>
                <span className="flex gap-1.5 items-center mt-1 text-sm">
                  <MapPin size={14} />
                  {destinations[c].attractions.length} attractions
                </span>
              </div>
            </a>
          ))}
        </div>
      </section>
      <section id="how-it-works" className="soft py-14">
        <div className="wrap">
          <h2>How it works</h2>
          <div className="grid md:grid-cols-3 gap-7 my-8">
            {steps.map(({ title, text, icon: Icon }) => (
              <div key={title}>
                <Icon className="accent mb-4" size={28} />
                <h3>{title}</h3>
                <p className="muted mt-2 max-w-sm">{text}</p>
              </div>
            ))}
          </div>
          <a href="#plan" className="btn primary">
            Start Planning <ArrowRight size={18} />
          </a>
        </div>
      </section>
    </>
  )
}

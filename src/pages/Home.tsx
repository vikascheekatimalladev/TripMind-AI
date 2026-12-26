import { useLayoutEffect, useRef, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  ArrowDown,
  ArrowUpRight,
  ArrowRight,
  Globe2,
  MoveRight,
  MapPin,
} from 'lucide-react'
import { collection, collections, totalCities, totalAttractions } from '../story/cards'
import { animateStory, type StoryControls } from '../story/animate'
import '../story/story.css'

const chapters = [
  'Introduction',
  'Destination orbit',
  'Photo mosaic',
  'Destination explorer',
  'Final landscape',
]
const number = (n: number) => String(n).padStart(2, '0')

export default function Home() {
  const root = useRef<HTMLDivElement>(null)
  const controls = useRef<StoryControls | null>(null)
  const [active, choose] = useState(0)
  const [group, browse] = useState(0)
  const { cards, stories } = collection(group)
  const switchGroup = (delta: number) =>
    browse((g) => (g + delta + collections.length) % collections.length)
  const { city, count, text } = stories[active]
  const touched = useRef(false)
  useLayoutEffect(() => {
    const story = animateStory(root.current!)
    controls.current = story
    return () => {
      story.destroy()
      controls.current = null
    }
  }, [])
  const select = (i: number) => {
    if (i !== active) {
      controls.current?.select(i)
      choose(i)
    }
  }
  const jump = (index: number, keyboard: boolean) => controls.current?.jump(index, keyboard)
  const plan = '#plan/' + city
  return (
    <div className="journey" ref={root}>
      <div className="stage" data-scene="0" aria-label="Explore India with TripMind AI">
        <div className="cosmos" aria-hidden="true">
          <div className="glow" />
          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
            {[-19, 16].map((angle, i) => (
              <g key={i} transform={'rotate(' + angle + ' 720 450)'}>
                <ellipse cx="720" cy="450" rx={i ? 690 : 815} ry={i ? 290 : 240} />
                <circle cx={i ? 720 : 1535} cy={i ? 160 : 450} r="3" />
              </g>
            ))}
            {Array.from({ length: 110 }, (_, i) => (
              <circle
                key={i}
                cx={(i * 797) % 1440}
                cy={(i * i * 37 + 61 * i) % 900}
                r={i % 5 === 0 ? 1.35 : 0.85}
                opacity={0.16 + (i % 6) * 0.09}
              />
            ))}
          </svg>
        </div>
        <div className="sky" aria-hidden="true">
          {cards.map(({ src, city }, i) => (
            <a key={i} className="postcard" href={'#plan/' + city} tabIndex={-1} data-city={city}>
              <img
                src={src}
                alt=""
                draggable={false}
                decoding="async"
                fetchPriority={i < 5 ? 'high' : 'auto'}
              />
            </a>
          ))}
        </div>
        <div className="landscape-shade" />
        <div className="scene intro">
          <p className="kicker">
            <i /> Intelligent travel planning <i />
          </p>
          <h1>
            TRIPMIND <em>AI</em>
          </h1>
          <p className="lead">Personalized itineraries. Optimized routes.</p>
          <a className="action" href="#plan">
            Start Planning <ArrowUpRight size={20} />
          </a>
        </div>
        <div className="scene orbit-type" inert>
          <p className="kicker">Explore India · {totalAttractions} attractions</p>
          <h2>
            {totalCities} destinations. <em>Endless adventures.</em>
          </h2>
        </div>
        <div className="scene mosaic-type" inert>
          <h2>
            Every <br />
            destination.
            <br />
            <em>
              Another <br />
              story.
            </em>
          </h2>
          <p className="lead">
            Discover new places, create intelligent itineraries and explore more with every journey.
          </p>
          <button className="action" onClick={(e) => jump(3, e.detail === 0)}>
            Explore Destinations <ArrowRight size={19} />
          </button>
        </div>
        <section className="scene explorer" inert aria-label="Destination explorer">
          <div className="city-list">
            <div className="collection-bar">
              <div className="collection-picker">
                <button aria-label="Previous collection" onClick={() => switchGroup(-1)}>
                  <ChevronLeft size={17} />
                </button>
                <span aria-live="polite">{collections[group].name}</span>
                <button aria-label="Next collection" onClick={() => switchGroup(1)}>
                  <ChevronRight size={17} />
                </button>
              </div>
              <a className="all-places" href="#explore">
                Explore all {totalCities} destinations <ArrowUpRight size={15} />
              </a>
            </div>
            <div
              className="city-links"
              onKeyDown={(e) => {
                if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return
                e.preventDefault()
                const next =
                  e.key === 'Home'
                    ? 0
                    : e.key === 'End'
                      ? stories.length - 1
                      : (active + (e.key === 'ArrowUp' ? -1 : 1) + stories.length) % stories.length
                e.currentTarget.querySelectorAll('a')[next].focus({ preventScroll: true })
              }}
            >
              <span
                className="pointer-arrow"
                style={{ transform: 'translateY(' + active * 100 + '%)' }}
              >
                <MoveRight />
              </span>
              {stories.map(({ city }, i) => (
                <a
                  key={city}
                  className="city-link"
                  href={'#plan/' + city}
                  aria-current={active === i ? 'true' : undefined}
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse') select(i)
                  }}
                  onPointerDown={(e) => {
                    touched.current = e.pointerType !== 'mouse' && active !== i
                  }}
                  onFocus={() => select(i)}
                  onClick={(e) => {
                    if (e.detail && touched.current) {
                      e.preventDefault()
                      select(i)
                    }
                    touched.current = false
                  }}
                >
                  {city}
                </a>
              ))}
            </div>
          </div>
          <div className="city-info" aria-live="polite">
            <p className="kicker">
              <MapPin size={15} /> <span aria-hidden="true">{city}</span>
              <span className="sr-only">{city}</span> · {count} attractions
            </p>
            <p className="lead">{text}</p>
            <a href={plan} className="plan-city">
              Plan {city} <ArrowUpRight size={18} />
            </a>
          </div>
        </section>
        <div className="scene ending" inert>
          <p className="kicker">
            <MapPin size={16} />
            {city}, India
          </p>
          <h2>
            Your next adventure
            <br />
            <em>starts here.</em>
          </h2>
          <a className="action" href={plan}>
            Start Planning <ArrowUpRight size={20} />
          </a>
        </div>
        <div className="story-foot">
          <button
            className="jump"
            onClick={(e) => jump(controls.current?.scene === 3 ? 0 : 3, e.detail === 0)}
          >
            <Globe2 size={17} />
            <span>Destinations</span>
          </button>
          <button
            aria-label="Scroll to explore"
            className="scroll-cue"
            onClick={(e) =>
              jump(((controls.current?.scene ?? 0) + 1) % chapters.length, e.detail === 0)
            }
          >
            <span>Scroll to explore</span>
            <ArrowDown size={16} />
          </button>
          <div className="chapter-nav" role="group" aria-label="Jump to scene">
            <span>{number(1)}</span>
            <div className="track">
              <div className="progress" />
              {chapters.map((name, i) => (
                <button
                  key={name}
                  title={name}
                  aria-label={name}
                  aria-current={i === 0 ? 'step' : undefined}
                  onClick={(e) => jump(i, e.detail === 0)}
                />
              ))}
            </div>
            <span>{number(chapters.length)}</span>
          </div>
        </div>
        <div className="postcard-cursor" aria-hidden="true">
          <span />
          <ArrowUpRight size={16} />
        </div>
      </div>
    </div>
  )
}

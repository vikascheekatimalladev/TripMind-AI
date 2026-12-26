import { useEffect, useMemo, useState } from 'react'
import { Play, Pause, RotateCcw, StepForward, RefreshCw } from 'lucide-react'
import { cities, makeGraph, type City, type Point, type Graph } from '../ai/graph'
import { benchmark, benchmarkRuns, type Method } from '../ai/search'
import { Network } from '../components/Network'

function Result({
  method,
  result,
  frame,
  graph,
  start,
  goal,
}: {
  method: Method
  result: ReturnType<typeof benchmark>
  frame: number
  graph: Graph
  start: number
  goal: number
}) {
  const steps = result.steps.slice(0, frame),
    current = steps.at(-1)
  const done = steps.length === result.steps.length
  return (
    <article className="panel">
      <h3>{method === 'A*' ? 'A* Search' : 'Uniform Cost Search'}</h3>
      <p className="muted text-sm my-3">
        {method === 'A*'
          ? 'Expands the lowest g + h. The estimate h is the straight-line distance to the goal.'
          : 'Expands the lowest g, the distance travelled so far. It uses no estimate of the distance remaining.'}
      </p>
      <div className="grid grid-cols-2 gap-3 my-5">
        {Object.entries({
          'Execution time': result.ms.toFixed(5) + ' ms',
          'Nodes explored': result.steps.length,
          'Path cost': result.path.length ? result.cost.toFixed(2) + ' km' : 'Unreachable',
          'Total distance': result.path.length ? result.km.toFixed(2) + ' km' : 'Unavailable',
        }).map(([k, v]) => (
          <div className="soft rounded-xl p-3" key={k}>
            <div className="muted text-xs mb-1">{k}</div>
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      <Network
        graph={graph}
        steps={steps}
        path={done ? result.path : []}
        start={start}
        goal={goal}
        key={start + '-' + goal + '-' + graph.points[0].name + '-' + frame}
      />
      <div className="line-top mt-4 text-sm space-y-2">
        <p>
          <strong>Explored</strong> · {steps.map((s) => s.node).join(' → ') || 'Ready'}
        </p>
        {current && (
          <p>
            Node {current.node} · g = {current.g.toFixed(2)} km
            {method === 'A*' &&
              ' · h = ' +
                current.h.toFixed(2) +
                ' km · f = ' +
                (current.g + current.h).toFixed(2) +
                ' km'}
          </p>
        )}
        <p>
          <strong>Final route</strong>
        </p>
        <p className="accent font-semibold">
          {result.path.map((i) => graph.points[i].name).join(' → ') ||
            'No route connects these locations.'}
        </p>
      </div>
    </article>
  )
}
export default function Comparison({
  city,
  lodging,
  base,
  from,
  to,
}: {
  city: City
  lodging?: Point
  base: number
  from: number
  to: number
}) {
  const [place, setPlace] = useState(city)
  const [start, setStart] = useState(from)
  const [goal, setGoal] = useState(to)
  const [run, setRun] = useState(0)
  const graph = useMemo(
    () => makeGraph(place, place === city ? base : 0, place === city ? lodging : undefined),
    [place, city, base, lodging],
  )
  const [a, u] = useMemo(
    () => [benchmark(graph, start, goal, 'A*'), benchmark(graph, start, goal, 'UCS')],
    [graph, start, goal, run],
  )
  const end = Math.max(a.steps.length, u.steps.length)
  const [frame, setFrame] = useState(Infinity)
  const [playing, play] = useState(false)
  const reset = () => {
    play(false)
    setFrame(Infinity)
  }
  useEffect(() => {
    if (!playing) return
    if (frame >= end) {
      play(false)
      return
    }
    const timer = setTimeout(() => setFrame(frame + 1), 750)
    return () => clearTimeout(timer)
  }, [frame, end, playing])
  return (
    <div className="wrap page">
      <h1>AI comparison</h1>
      <p className="muted mt-2 mb-7">
        Compare two shortest-path searches on the same simulated road network.
      </p>
      <div className="panel mb-6 space-y-5">
        <div className="grid sm:grid-cols-3 gap-4">
          <label>
            Destination
            <select
              value={place}
              onChange={(e) => {
                reset()
                setPlace(e.target.value as City)
                setStart(0)
                setGoal(1)
              }}
            >
              {cities.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            From
            <select
              value={start}
              onChange={(e) => {
                reset()
                setStart(+e.target.value)
              }}
            >
              {graph.points.map((p, i) => (
                <option key={i} value={i} disabled={goal === i}>
                  {i} · {p.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            To
            <select
              value={goal}
              onChange={(e) => {
                reset()
                setGoal(+e.target.value)
              }}
            >
              {graph.points.map((p, i) => (
                <option key={i} value={i} disabled={start === i}>
                  {i} · {p.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div id="replay" className="flex flex-wrap gap-2 items-center scroll-mt-4">
          <button
            className="btn primary"
            onClick={() => {
              if (frame >= end) setFrame(0)
              if (!playing)
                document.getElementById('replay')?.scrollIntoView({ behavior: 'smooth' })
              play(!playing)
            }}
          >
            {playing ? <Pause size={16} /> : <Play size={16} />}
            {playing ? 'Pause' : frame >= end ? 'Visualize search' : 'Resume'}
          </button>
          <button
            className="btn"
            onClick={() => {
              play(false)
              setFrame(frame >= end ? 1 : frame + 1)
            }}
          >
            <StepForward size={17} />
            Step
          </button>
          <button
            className="btn"
            aria-label="Reset animation"
            onClick={() => {
              play(false)
              setFrame(0)
            }}
          >
            <RotateCcw size={17} />
          </button>
          <span className="muted text-sm mx-2">
            {Math.min(frame, end)} / {end}
          </span>
          <button
            className="btn sm:ml-auto"
            onClick={() => {
              reset()
              setRun(run + 1)
            }}
          >
            <RefreshCw size={16} />
            Run again
          </button>
        </div>
        <div className="flex gap-x-5 gap-y-2 flex-wrap text-sm muted">
          {Object.entries({
            Current: '#ef9240',
            Frontier: '#aa85da',
            Explored: '#587bc1',
            'Final path': '#0c9984',
          }).map(([k, v]) => (
            <span key={k} className="flex gap-2 items-center">
              <i className="swatch" style={{ background: v }} />
              {k}
            </span>
          ))}
        </div>
      </div>
      <div className="grid md:grid-cols-2 gap-6">
        <Result method="A*" result={a} {...{ frame, graph, start, goal }} />
        <Result method="UCS" result={u} {...{ frame, graph, start, goal }} />
      </div>
      <p className="muted text-sm mt-6">
        Time is the browser’s mean per search over {benchmarkRuns.toLocaleString('en-IN')} runs and
        varies by device and workload. Explored nodes include the goal. Each edge costs its distance
        in kilometres, so optimal path cost and total distance coincide.
      </p>
    </div>
  )
}

import { useState } from 'react'
import type { Graph } from '../ai/graph'
import type { Step } from '../ai/search'

// Spread close markers apart for a schematic view. Costs always use the original coordinates.
function layout(graph: Graph) {
  const scale = (values: number[], size: number) => {
    const min = Math.min(...values),
      max = Math.max(...values)
    return values.map((v) => 24 + ((v - min) / (max - min || 1)) * size)
  }
  const xs = scale(
    graph.points.map((p) => p.lon),
    392,
  )
  const ys = scale(
    graph.points.map((p) => -p.lat),
    222,
  )
  const pos = xs.map((x, i) => ({ x, y: ys[i] }))
  for (let pass = 0; pass < 60; pass++)
    for (const [i, a] of pos.entries())
      for (const b of pos.slice(i + 1)) {
        const dx = a.x - b.x || 0.1,
          dy = a.y - b.y || 0.1
        const d = Math.hypot(dx, dy)
        if (d >= 52) continue
        const push = (52 - d) / 2 / d
        a.x = Math.min(416, Math.max(24, a.x + dx * push))
        a.y = Math.min(246, Math.max(24, a.y + dy * push))
        b.x = Math.min(416, Math.max(24, b.x - dx * push))
        b.y = Math.min(246, Math.max(24, b.y - dy * push))
      }
  return pos
}
type Props = {
  graph: Graph
  path: number[]
  steps?: Step[]
  stops?: number[]
  goal?: number
  start?: number
}
export function Network({ graph, path, steps = [], stops = [], start = 0, goal }: Props) {
  const [selected, select] = useState<number | null>(null)
  const pos = layout(graph)
  const current = steps.at(-1)
  const active = selected ?? current?.node ?? start
  const label = (i: number) =>
    stops.length ? (i === 0 ? 'S' : stops.includes(i) ? stops.indexOf(i) + 1 : '·') : i
  const color = (i: number) =>
    path.includes(i)
      ? '#0c9984'
      : current?.node === i
        ? '#ef9240'
        : steps.some((s) => s.node === i)
          ? '#587bc1'
          : current?.frontier.includes(i)
            ? '#aa85da'
            : 'var(--paper)'
  return (
    <div>
      <svg className="network" viewBox="0 0 440 270" aria-label="Interactive route graph">
        {graph.edges.map((edges, i) =>
          [...edges].map(
            ([j, km]) =>
              j > i && (
                <line
                  key={i + '-' + j}
                  x1={pos[i].x}
                  y1={pos[i].y}
                  x2={pos[j].x}
                  y2={pos[j].y}
                  stroke="var(--edge)"
                  strokeWidth="2"
                >
                  <title>{km.toFixed(2)} km</title>
                </line>
              ),
          ),
        )}
        {path.length > 1 && (
          <polyline
            points={path.map((i) => pos[i].x + ',' + pos[i].y).join(' ')}
            fill="none"
            stroke="#0c9984"
            strokeWidth="5"
            strokeLinejoin="round"
          />
        )}
        {pos.map(({ x, y }, i) => (
          <g
            key={i}
            tabIndex={0}
            role="button"
            aria-label={'Inspect ' + graph.points[i].name}
            transform={'translate(' + x + ' ' + y + ')'}
            onClick={() => select(i)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                select(i)
              }
            }}
          >
            <title>{graph.points[i].name}</title>
            {active === i && <circle r="21" stroke="var(--ink)" strokeWidth="1.4" fill="none" />}
            {current?.node === i && !path.length && (
              <circle className="exploring" r="17" stroke="#ef9240" strokeWidth="2" fill="none" />
            )}
            <circle
              r="16"
              stroke={i === start || i === goal ? 'var(--teal)' : 'var(--edge)'}
              strokeWidth="2"
              fill={color(i)}
            />
            <text
              textAnchor="middle"
              y="5"
              fontWeight="700"
              fontSize="14"
              fill={color(i) === 'var(--paper)' ? 'var(--ink)' : 'white'}
            >
              {label(i)}
            </text>
          </g>
        ))}
      </svg>
      <div className="text-sm mt-3">
        <strong>
          {label(active)} · {graph.points[active].name}
        </strong>
        {selected !== null && (
          <p className="text-xs mt-2 leading-relaxed">
            Direct links in km ·{' '}
            {[...graph.edges[active]]
              .map(
                ([id, cost]) =>
                  (stops.length ? graph.points[id].name : 'Node ' + id) +
                  ' (' +
                  cost.toFixed(2) +
                  ')',
              )
              .join(' · ')}
          </p>
        )}
        <p className="muted mt-1 text-xs">
          Select a node to inspect it. Simulated network, not to scale.
        </p>
      </div>
    </div>
  )
}

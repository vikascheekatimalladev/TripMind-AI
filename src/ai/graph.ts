import data from '../data/destinations.json' with { type: 'json' }

export type City = keyof typeof data
export const cities = Object.keys(data) as City[]
export const destinations = data
export type Point = { name: string; lat: number; lon: number }
export type Attraction = (typeof data)[City]['attractions'][number]
export type Graph = { points: Point[]; edges: Map<number, number>[] }

// Great-circle distance in km. This is also a lower bound on every road.
export function distance(a: Point, b: Point) {
  const rad = Math.PI / 180
  const h =
    Math.sin(((a.lat - b.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((a.lon - b.lon) * rad) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)))
}

// Node 0 is the base. Attraction i has node ID i+1.
export function makeGraph(city: City, base = 0, lodging?: Point): Graph {
  const { starts, attractions } = data[city]
  const points: Point[] = [lodging ?? starts[base], ...attractions]
  const edges = points.map(() => new Map<number, number>())
  const connect = (a: number, b: number) => {
    const km = Math.ceil(distance(points[a], points[b]) * 1.25 * 100) / 100
    edges[a].set(b, km)
    edges[b].set(a, km)
  }
  // Connect the three nearest neighbours of each location.
  points.forEach((p, i) => {
    const others = points.map((q, j) => ({ j, d: distance(p, q) })).filter((x) => x.j !== i)
    others
      .sort((a, b) => a.d - b.d)
      .slice(0, 3)
      .forEach(({ j }) => connect(i, j))
  })
  // Bridge any isolated clusters using the closest pair across the cut.
  const reached = new Set([0])
  while (reached.size < points.length) {
    for (const i of reached) for (const j of edges[i].keys()) reached.add(j)
    if (reached.size === points.length) break
    let best = Infinity,
      from = 0,
      to = 0
    for (const i of reached)
      points.forEach((p, j) => {
        const d = distance(points[i], p)
        if (!reached.has(j) && d < best) {
          best = d
          from = i
          to = j
        }
      })
    connect(from, to)
  }
  return { points, edges }
}

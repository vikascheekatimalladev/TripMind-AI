import { distance, type Graph } from './graph.ts'

export type Method = 'A*' | 'UCS'
export type Step = { node: number; g: number; h: number; frontier: number[] }
export type SearchResult = { path: number[]; cost: number; steps: Step[] }

// Both algorithms relax edges in the same way. Only their priorities differ.
export function search(graph: Graph, start: number, goal: number, method: Method): SearchResult {
  const { points, edges } = graph
  if (!Number.isInteger(start) || !Number.isInteger(goal) || !points[start] || !points[goal])
    throw new Error('Unknown endpoint')
  if (method !== 'A*' && method !== 'UCS') throw new Error('Unknown search method')
  const g = points.map(() => Infinity)
  const h = points.map((p) => (method === 'A*' ? distance(p, points[goal]) : 0))
  const parent = points.map(() => -1)
  const open = new Set([start])
  const closed = new Set<number>()
  const steps: Step[] = []
  g[start] = 0
  while (open.size) {
    // Linear minimum selection keeps the frontier simple on 11 nodes.
    let current = -1,
      minimum = Infinity
    for (const node of open) {
      const priority = g[node] + h[node]
      if (priority < minimum) {
        minimum = priority
        current = node
      }
    }
    open.delete(current)
    closed.add(current)
    if (current !== goal) {
      for (const [next, km] of edges[current]) {
        const candidate = g[current] + km
        if (!closed.has(next) && candidate < g[next]) {
          g[next] = candidate
          parent[next] = current
          open.add(next)
        }
      }
    }
    steps.push({ node: current, g: g[current], h: h[current], frontier: [...open] })
    if (current === goal) {
      const path: number[] = []
      for (let n = goal; n !== -1; n = parent[n]) path.unshift(n)
      return { path, cost: g[goal], steps }
    }
  }
  return { path: [], cost: Infinity, steps }
}

// Batch short searches so timer precision has less influence.
export const benchmarkRuns = 1000
export function benchmark(graph: Graph, start: number, goal: number, method: Method) {
  const result = search(graph, start, goal, method)
  const t = performance.now()
  for (let i = 0; i < benchmarkRuns; i++) search(graph, start, goal, method)
  const elapsed = performance.now() - t
  const km = !result.path.length
    ? Infinity
    : result.path.slice(1).reduce((sum, id, i) => sum + graph.edges[result.path[i]].get(id)!, 0)
  return { ...result, ms: elapsed / benchmarkRuns, km }
}

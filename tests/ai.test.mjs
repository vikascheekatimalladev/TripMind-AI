import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cities, destinations, distance, makeGraph } from '../src/ai/graph.ts'
import { search, benchmark, benchmarkRuns } from '../src/ai/search.ts'
import { plan, paces, interestsFor } from '../src/ai/planner.ts'

import { selectionReason } from '../src/common.ts'

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' != ' + b)
for (const city of cities) {
  test(city + ' — dataset and all-pairs A* and UCS vs Floyd–Warshall', () => {
    const { starts, attractions } = destinations[city]
    assert.ok(attractions.length >= 10)
    for (const a of attractions)
      assert.ok(
        a.name &&
          a.description &&
          a.tags.includes(a.category) &&
          a.minutes > 0 &&
          a.travelCost >= 0 &&
          a.fee >= 0,
      )
    for (const base of starts.keys()) {
      const graph = makeGraph(city, base)
      const { points, edges } = graph
      const ids = points.map((_, i) => i)
      const d = ids.map((i) => ids.map((j) => (i === j ? 0 : (edges[i].get(j) ?? Infinity))))
      for (const k of ids)
        for (const i of ids) for (const j of ids) d[i][j] = Math.min(d[i][j], d[i][k] + d[k][j])
      for (const i of ids)
        for (const j of ids) {
          const h = distance(points[i], points[j])
          assert.ok(h >= 0 && h <= d[i][j] + 1e-8)
          if (i === j) assert.equal(h, 0)
          for (const [next, km] of edges[i]) {
            assert.equal(edges[next].get(i), km)
            assert.ok(km > 0 && h <= km + distance(points[next], points[j]) + 1e-8)
          }
          for (const method of ['A*', 'UCS']) {
            const { path, cost, steps } = search(graph, i, j, method)
            close(cost, d[i][j])
            for (const [index, step] of steps.entries()) {
              close(step.g, d[i][step.node])
              close(step.h, method === 'UCS' ? 0 : distance(points[step.node], points[j]))
              assert.ok(!step.frontier.includes(step.node))
              if (index > 0) {
                const last = steps[index - 1]
                assert.ok(last.frontier.includes(step.node))
                assert.ok(last.g + last.h <= step.g + step.h + 1e-8)
              }
            }
            close(
              cost,
              path.slice(1).reduce((sum, v, n) => sum + edges[path[n]].get(v), 0),
            )
            assert.equal(path[0], i)
            assert.equal(path.at(-1), j)
            assert.equal(steps.at(-1).node, j)
            assert.equal(new Set(steps.map((s) => s.node)).size, steps.length)
          }
        }
    }
  })
  test(city + ' — timetable, costs and boundaries for 1,008 combinations', () => {
    const { starts, attractions, stay } = destinations[city]
    const tags = interestsFor(city)
    let accepted = 0,
      rejected = 0
    for (const base of starts.keys()) {
      const graph = makeGraph(city, base)
      for (const pace of Object.keys(paces)) {
        // Independently price the cheapest round trip using UCS.
        const prices = attractions.map((a, i) => {
          const km = search(graph, 0, i + 1, 'UCS').cost
          const duration = 2 * ride(km) + a.minutes
          return duration > paces[pace].minutes ? Infinity : 2 * fare(km) + a.travelCost + a.fee
        })
        for (let days = 1; days <= 7; days++) {
          const minimum = 350 * days + stay * (days - 1) + Math.min(...prices)
          const profiles = [
            [tags[(days - 1) % tags.length]],
            [tags[days % tags.length]],
            ['Heritage', 'Nature'],
            tags,
          ]
          for (const [i, interests] of profiles.entries()) {
            const p = { city, base, pace, days, interests }
            assert.throws(() => plan({ ...p, budget: minimum - 1 }), /Allow at least/)
            rejected++
            for (const budget of [minimum, minimum + 1000, minimum + 20000]) {
              const trip = plan({ ...p, budget }, i % 3)
              checkTrip(trip, graph)
              if (budget === minimum) assert.equal(trip.spent, budget)
              accepted++
            }
          }
        }
      }
    }
    assert.equal(accepted, 756)
    assert.equal(rejected, 252)
  })
}

// The small tolerance removes floating-point noise at exact integer boundaries.
const ride = (km) => (km === 0 ? 0 : Math.ceil((km * 60) / 24 - 1e-9) + 5)
const fare = (km) => Math.ceil(km * 12 - 1e-9)
function checkTrip(trip, graph) {
  const { city, budget, pace, days } = trip.settings
  const { attractions, stay } = destinations[city]
  const costs = { Meals: 350 * days, Stay: stay * (days - 1), Entry: 0, Transport: 0 }
  const seen = new Set()
  let km = 0,
    travel = 0
  assert.equal(trip.days.length, days)
  for (const day of trip.days) {
    let minutes = 0,
      node = 0,
      expense = 0
    assert.ok(day.visits.length <= paces[pace].limit)
    function move(leg) {
      assert.equal(leg.path[0], node)
      const distance = leg.path
        .slice(1)
        .reduce((n, id, i) => n + graph.edges[leg.path[i]].get(id), 0)
      node = leg.path.at(-1)
      const cost = fare(distance) + (node ? attractions[node - 1].travelCost : 0)
      close(leg.km, distance)
      assert.equal(leg.fare, cost)
      assert.equal(leg.minutes, ride(distance))
      minutes += ride(distance)
      expense += cost
      km += distance
      travel += ride(distance)
      costs.Transport += cost
    }
    for (const v of day.visits) {
      move(v.leg)
      assert.equal(node, v.node)
      assert.ok(!seen.has(node))
      seen.add(node)
      const a = attractions[node - 1]
      assert.equal(v.arrival, minutes)
      minutes += a.minutes
      assert.equal(v.departure, minutes)
      expense += a.fee
      costs.Entry += a.fee
    }
    move(day.back)
    assert.equal(node, 0)
    assert.equal(day.minutes, minutes)
    assert.ok(minutes <= paces[pace].minutes)
    assert.equal(day.expense, expense)
  }
  assert.ok(seen.size > 0)
  assert.deepEqual(trip.costs, costs)
  assert.equal(
    Object.values(costs).reduce((a, b) => a + b),
    trip.spent,
  )
  assert.ok(trip.spent <= budget)
  close(km, trip.km)
  assert.equal(travel, trip.travelMinutes)
}
const sample = {
  city: 'Hyderabad',
  days: 1,
  base: 0,
  pace: 'Balanced',
  interests: ['Spirituality'],
  budget: 5000,
}
test('preferences and regeneration affect real choices', () => {
  const first = (p) => plan(p).days[0].visits[0].node
  assert.equal(destinations.Hyderabad.attractions[first(sample) - 1].name, 'Birla Mandir')
  const p = { ...sample, interests: ['Heritage'] }
  assert.notEqual(first(p), first(sample))
  assert.notEqual(first(p), plan(p, 1).days[0].visits[0].node)
})
test('invalid settings, insufficient funds and partial schedules', () => {
  for (const value of [
    { days: 0 },
    { budget: -1 },
    { budget: 0 },
    { budget: Infinity },
    { budget: 1e8 },
    { budget: 1234.5 },
    { budget: '1000' },
    { base: -1 },
    { base: 0.5 },
    { interests: null },
    { interests: ['Beaches'] },
    { interests: 'Nature' },
    { days: 2.5 },
    { days: 8 },
    { budget: NaN },
    { budget: 100 },
    { interests: [] },
    { city: 'Unknown' },
    { base: 10 },
    { pace: 'Fast' },
  ])
    assert.throws(() => plan({ ...sample, ...value }))
  const trip = plan({ ...sample, days: 2, budget: 2050 })
  assert.ok(trip.warning && trip.days[1].visits.length === 0)
})
test('disconnected goal', () => {
  const graph = makeGraph('Goa')
  graph.edges[0].clear()
  for (const method of ['A*', 'UCS']) {
    const result = benchmark(graph, 0, 1, method)
    assert.equal(result.cost, Infinity)
    assert.equal(result.km, Infinity)
    assert.deepEqual(result.path, [])
    assert.equal(result.steps.length, 1)
    assert.throws(() => search(graph, -1, 0, method), /Unknown endpoint/)
    assert.throws(() => search(graph, 1, 99, method), /Unknown endpoint/)
  }
  assert.throws(() => plan({ ...sample, city: 'Goa' }, 0, graph), /return route/)
})
test('a distant attraction is excluded when even the direct outing exceeds the relaxed window', () => {
  const settings = {
    ...sample,
    city: 'Visakhapatnam',
    pace: 'Relaxed',
    interests: ['Adventure'],
    budget: 100000,
    days: 7,
  }
  const graph = makeGraph(settings.city)
  const caves = graph.points.findIndex((p) => p.name === 'Borra Caves')
  const route = search(graph, 0, caves, 'A*')
  const minimumMinutes =
    2 * (Math.ceil((route.cost * 60) / 24) + 5) +
    destinations[settings.city].attractions[caves - 1].minutes
  assert.ok(minimumMinutes > paces.Relaxed.minutes)
  assert.ok(!plan(settings).days.some((day) => day.visits.some((v) => v.node === caves)))
})

test('the daily limit includes the return and excludes unreachable attractions', () => {
  const graph = makeGraph('Hyderabad')
  graph.edges.forEach((e) => e.clear())
  function singleRoad(km) {
    graph.edges[0].set(1, km)
    graph.edges[1].set(0, km)
  }
  const p = { ...sample, pace: 'Relaxed' }
  singleRoad(46)
  const day = plan(p, 0, graph).days[0]
  assert.deepEqual(
    day.visits.map((v) => v.node),
    [1],
  )
  assert.equal(day.minutes, 300)
  singleRoad(46.01)
  assert.throws(() => plan(p, 0, graph), /time limit/)
  singleRoad(88.80000000000001)
  assert.equal(plan({ ...sample, pace: 'Adventurous' }, 0, graph).travelMinutes, 454)
  graph.edges[1].clear()
  assert.throws(() => plan(sample, 0, graph), /return route/)
})

test('distance uses kilometres and each search uses its own priority', () => {
  const points = [0, -0.01, 0.02, 0.04].map((lon, i) => ({ lon, lat: 0, name: String(i) }))
  close(distance(points[0], points[3]), (6371 * Math.PI * 0.04) / 180)
  // Node 1 is cheaper to reach but lies away from the goal.
  const edges = [
    new Map([
      [1, 1.2],
      [2, 2.4],
      [3, 6],
    ]),
    new Map([[0, 1.2]]),
    new Map([
      [0, 2.4],
      [3, 2.4],
    ]),
    new Map([
      [0, 6],
      [2, 2.4],
    ]),
  ]
  const graph = { points, edges }
  for (const method of ['A*', 'UCS']) {
    const r = search(graph, 0, 3, method)
    assert.deepEqual(
      r.steps.map((s) => s.node),
      method === 'A*' ? [0, 2, 3] : [0, 1, 2, 3],
    )
    assert.deepEqual(r.path, [0, 2, 3])
    close(r.cost, 4.8)
  }
})

test('benchmarks execute every run and reflect new edge weights', () => {
  const graph = makeGraph('Hyderabad')
  const goal = graph.edges[0].keys().next().value
  for (const method of ['A*', 'UCS']) {
    const start = graph.edges[0]
    let scans = 0
    start[Symbol.iterator] = function () {
      scans++
      return this.entries()
    }
    const t = performance.now()
    const result = benchmark(graph, 0, goal, method)
    const elapsed = performance.now() - t
    assert.equal(scans, benchmarkRuns + 1)
    assert.ok(result.ms > 0 && result.ms * benchmarkRuns <= elapsed + 1e-8)
    assert.deepEqual(result.path, [0, goal])
    assert.deepEqual(result.steps, search(graph, 0, goal, method).steps)
    close(result.cost, start.get(goal))
    close(result.km, result.cost)
    start.set(goal, result.cost + 0.01)
    close(benchmark(graph, 0, goal, method).km, result.km + 0.01)
  }
})

test('selection reasons use matched tags, actual time and cost, and identify extras', () => {
  const a = destinations.Hyderabad.attractions[0]
  const leg = { minutes: 15, fare: 80 }
  const match = selectionReason({ ...sample, interests: ['Culture', 'Heritage', 'Nature'] }, a, leg)
  assert.match(match, /heritage and culture/)
  assert.doesNotMatch(match, /nature/)
  assert.match(match, /1h 15m/)
  assert.match(match, /₹105/)
  assert.match(selectionReason(sample, a, leg), /extra stop.*balanced pace/i)
})

import { dateRange } from '../src/ai/options.ts'
import { forecastDates, packingList } from '../src/ai/travel.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { cities, destinations, makeGraph } from '../src/ai/graph.ts'
import { plan, orderOf, recalculate, optimize, paces } from '../src/ai/planner.ts'
import { recommend } from '../src/ai/recommend.ts'
import { accounts } from '../src/ai/expenses.ts'
import { restore } from '../src/ai/storage.ts'
import { search } from '../src/ai/search.ts'
const p = {
  city: 'Jaipur',
  base: 0,
  budget: 30000,
  interests: ['Heritage', 'Nature'],
  pace: 'Balanced',
  days: 3,
}
const q = { ...p, origin: 'Mumbai', climate: 'Cool', group: 'Solo' }
test('25 destinations with local covers, valid positions and individual group schedules', () => {
  assert.equal(cities.length, 25)
  for (const city of cities) {
    const d = destinations[city]
    assert.equal(d.starts.length, 3)
    assert.ok(existsSync('public/images/' + city.toLowerCase() + '.webp'))
    assert.equal(new Set(d.attractions.map((a) => a.name)).size, 10)
    for (const a of [...d.attractions, ...d.starts])
      assert.ok(a.lat > 7 && a.lat < 36 && a.lon > 70 && a.lon < 94)
    for (const a of d.attractions) assert.ok(a.access && typeof a.indoor === 'boolean')
    const t = plan({ ...p, city, group: 'Family', travellers: 4 })
    assert.deepEqual(recalculate(t).days, t.days)
    assert.ok(t.spent <= p.budget)
  }
})
test('scores sum to components, respond to budget, climate, group and starting city', () => {
  const list = recommend(q)
  assert.equal(list.length, 25)
  for (const [i, r] of list.entries()) {
    assert.ok(r.score >= 0 && r.score <= 100 && (!i || list[i - 1].score >= r.score))
    assert.equal(
      r.score,
      Object.values(r.components).reduce((a, b) => a + b),
    )
  }
  const row = (extra) => recommend({ ...q, ...extra }).find((r) => r.city === 'Mumbai')
  assert.equal(row({}).transfer, 0)
  assert.ok(row({ origin: 'Delhi' }).transfer > 0)
  assert.ok(row({ budget: 100 }).score < row({}).score)
  assert.ok(row({ climate: 'Tropical' }).score > row({}).score)
  assert.equal(row({ group: 'Family' }).p.travellers, 4)
  assert.throws(() => recommend({ ...q, budget: -1 }))
  assert.throws(() => recommend({ ...q, interests: [] }))
})
test('shared costs, room counts, vehicle counts, per-person allocation and actual spending', () => {
  const solo = plan(p),
    trio = recalculate(solo, orderOf(solo), { ...p, travellers: 3, group: 'Friends' })
  assert.equal(trio.costs.Meals, solo.costs.Meals * 3)
  assert.equal(trio.costs.Entry, solo.costs.Entry * 3)
  assert.equal(trio.costs.Transport, solo.costs.Transport)
  assert.equal(trio.costs.Stay, solo.costs.Stay * 2)
  const five = recalculate(trio, orderOf(trio), { ...trio.settings, travellers: 5, budget: 90000 })
  assert.equal(five.costs.Transport, solo.costs.Transport * 2)
  const totals = accounts({
    ...trio,
    actual: [
      { person: 0, amount: 100 },
      { person: 1, amount: 25 },
    ],
  })
  assert.equal(totals.paid, 125)
  assert.equal(totals.remaining, 29875)
  assert.deepEqual(
    totals.people.map((x) => x.actual),
    [58.34, 33.33, 33.33],
  )
  assert.throws(
    () => recalculate(trio, orderOf(trio), { ...trio.settings, rates: { room: 400000 } }),
    /budget/,
  )
})
test('edits rebuild every leg, retain required stops and reject invalid changes', () => {
  const t = plan({ ...p, must: [1, 3], exclude: [2] })
  const order = orderOf(t)
  assert.ok(order.flat().includes(1) && order.flat().includes(3) && !order.flat().includes(2))
  const changed = recalculate(
    t,
    order.map((d) => d.toReversed()),
  )
  const graph = makeGraph(p.city)
  for (const day of changed.days) {
    let prev = 0
    for (const v of day.visits) {
      assert.deepEqual(v.leg.path, search(graph, prev, v.node, 'A*').path)
      prev = v.node
    }
    assert.ok(day.minutes <= paces[p.pace].minutes)
  }
  assert.ok(optimize(changed).km <= changed.km + 1e-7)
  assert.throws(
    () =>
      recalculate(
        t,
        order.map((d) => d.filter((x) => x !== 1)),
      ),
    /Unlock/,
  )
  assert.throws(() => recalculate(t, [[1, 3, 4, 5], [], []]), /limit/)
  assert.throws(() => recalculate(t, [[1, 2, 3], [], []]), /available/)
  assert.throws(() => recalculate(t, [[1, 3], [3], []]), /repeats/)
  assert.throws(() => plan({ ...p, must: [1], exclude: [1] }))
  assert.throws(() => plan({ ...p, budget: 10, must: [5] }))
  assert.throws(() => plan({ ...p, days: 2, start: '2027-02-28', end: '2027-02-29' }))
  assert.throws(() => plan({ ...p, travellers: 3, group: 'Solo' }))
})
test('legacy trip hydration, JSON import repricing and input rejection', () => {
  const t = plan(p)
  assert.deepEqual(restore(t).days, t.days)
  const imported = restore({ ...t, spent: 0 }, true)
  assert.equal(imported.spent, t.spent)
  assert.notEqual(imported.id, t.id)
  assert.throws(() => restore({ ...t, actual: [{ amount: -1 }] }))
  assert.throws(() => restore({ ...t, days: [] }))
})

test('forecast dates use inclusive boundaries, overlap and leap days', () => {
  const dated = { ...p, start: '2028-02-28', end: '2028-03-01' }
  assert.equal(dateRange(dated.start, dated.end), 3)
  const t = plan(dated)
  assert.deepEqual(forecastDates(t, '2028-02-29'), ['2028-02-29', '2028-03-01'])
  assert.deepEqual(forecastDates(t, '2028-02-13'), ['2028-02-28'])
  assert.deepEqual(forecastDates(t, '2028-03-02'), [])
  assert.deepEqual(forecastDates(plan(p), '2028-02-28'), [])
  assert.throws(() => dateRange('2027-02-29', '2027-03-01'))
})
test('packing follows destination and personal needs and persists with spending', () => {
  const t = plan({ ...p, city: 'Ladakh', diet: 'Vegan', access: true })
  const items = packingList(t)
  assert.ok(items.some((x) => x.includes('Warm layers')))
  assert.ok(items.some((x) => x.includes('dietary')))
  assert.ok(items.some((x) => x.includes('step-free')))
  t.packing = { checked: ['Phone charger'], custom: ['Ear plugs'] }
  t.actual = [{ category: 'Entry', amount: 90, person: 0, note: 'Museum' }]
  const restored = restore(JSON.parse(JSON.stringify(t)))
  assert.deepEqual(restored.packing, t.packing)
  assert.deepEqual(restored.actual, t.actual)
})
test('all valid stop edits include the new return and revised stay, meal and ticket costs', () => {
  const t = plan(p)
  const simple = recalculate(t, [[1], [2], []])
  const moved = recalculate(simple, [[], [2], [1]])
  assert.equal(moved.days[0].minutes, 0)
  assert.equal(moved.days[2].back.path.at(-1), 0)
  const changed = recalculate(moved, [[3], [2], [1]], {
    ...p,
    rates: { room: 900, meal: 200, km: 9, entry: 50, transfer: 500 },
  })
  assert.equal(changed.costs.Meals, 600)
  assert.equal(changed.costs.Stay, 1800)
  assert.equal(
    changed.costs.Entry,
    destinations.Jaipur.attractions.slice(0, 3).reduce((sum, a) => sum + Math.round(a.fee / 2), 0),
  )
  assert.equal(
    changed.spent,
    changed.days.reduce((sum, d) => sum + d.expense, 2900),
  )
  assert.throws(() => recalculate(t, [[1], [2], [3]], { ...p, budget: 500 }), /budget/)
  assert.throws(() => recalculate(t, [[1], [2], [3]], { ...p, rates: { km: -1 } }))
})
test('a manual long outing fails even on an otherwise empty day', () => {
  const t = plan({ ...p, city: 'Visakhapatnam', pace: 'Relaxed' })
  const cave = destinations.Visakhapatnam.attractions.findIndex((a) => a.name.includes('Borra')) + 1
  assert.throws(() => recalculate(t, [[cave], [], []]), /daily time/)
})

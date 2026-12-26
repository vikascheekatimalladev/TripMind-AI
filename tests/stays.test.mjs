import assert from 'node:assert/strict'
import test from 'node:test'
import guide from '../src/data/guide.json' with { type: 'json' }
import { cities, destinations, makeGraph } from '../src/ai/graph.ts'
import { orderOf, plan, recalculate, optimize } from '../src/ai/planner.ts'
import { shift } from '../src/ai/options.ts'
import { defaults } from '../src/common.ts'
import {
  limits,
  stayOptions,
  changeBase,
  chooseStay,
  types,
  neighbourhoods,
} from '../src/ai/stays.ts'
import { search } from '../src/ai/search.ts'
import { restore } from '../src/ai/storage.ts'
import { mapPoint, stayLinks, travelLinks } from '../src/ai/links.ts'

function sample(city = 'Hyderabad', days = 3, travellers = 1, group = 'Solo', budget = 10000) {
  const start = '2027-04-12'
  return plan({
    ...defaults(city),
    start,
    end: shift(start, days - 1),
    days,
    group,
    travellers,
    budget,
  })
}
for (const args of [
  ['Hyderabad', 3, 1, 'Solo', 10000],
  ['Goa', 5, 4, 'Friends', 50000],
  ['Munnar', 3, 2, 'Couple', 20000],
  ['Jaipur', 3, 4, 'Family', 35000],
]) {
  test(args[0] + ' — shared costs, stay ranking and application', () => {
    const t = sample(...args)
    const [, days, n] = args
    const allowance = t.costs.Stay
    const { rooms, nights, roomMax, bedMax } = limits(t, allowance)
    assert.equal(nights, days - 1)
    assert.equal(rooms, Math.ceil(n / 2))
    assert.equal(roomMax, Math.floor(allowance / rooms / nights))
    assert.equal(bedMax, Math.floor(allowance / n / nights))
    const candidates = stayOptions(t, allowance)
    assert.ok(candidates[0].fits)
    for (const r of candidates) {
      assert.equal(r.total, nights * r.nightly * (r.perBed ? n : rooms))
      assert.ok(r.low <= r.nightly && r.nightly <= r.high)
      assert.equal(
        r.score,
        Object.values(r.parts).reduce((x, y) => x + y),
      )
      if (!r.fits) continue
      const result = chooseStay(t, r, allowance)
      assert.deepEqual(orderOf(t), orderOf(result))
      assert.equal(result.costs.Stay, r.total)
      assert.equal(result.costs.Transport, r.local)
      assert.equal(result.settings.budget - result.spent, r.balance)
      assert.ok(result.spent <= t.settings.budget)
      assert.deepEqual(restore(result).days, result.days)
    }
  })
}
test('all area coordinates have a catalogue anchor, valid fares and links for all cities', () => {
  assert.deepEqual(Object.keys(guide), cities)
  const found = new Set()
  for (const city of cities) {
    const t = sample(city, 3, 1, 'Solo', 30000)
    const d = guide[city],
      anchors = destinations[city]
    assert.ok(d.areas.length >= 3 && d.routes && d.dining && d.tip && d.food)
    assert.ok(d.site.startsWith('https://'))
    for (const a of d.areas) {
      assert.ok(
        [...anchors.starts, ...anchors.attractions].some(
          (ref) => ref.name === a.anchor && ref.lat === a.lat && ref.lon === a.lon,
        ),
      )
      assert.equal(new URL(mapPoint(a)).searchParams.get('query'), a.lat + ',' + a.lon)
    }
    const options = stayOptions(t, t.costs.Stay)
    assert.ok(options.length > 0)
    options.forEach((r) => found.add(r.type.name))
    assert.ok(neighbourhoods(t).every((a) => a.error || a.local >= 0))
  }
  assert.deepEqual(found, new Set(types.map((x) => x.name)))
})
test('no stay on a day trip, insufficient allocations, maximum available and invalid totals', () => {
  const day = sample('Goa', 1)
  assert.deepEqual(stayOptions(day, 0), [])
  assert.equal(limits(day).roomMax, 0)
  const t = sample()
  const low = stayOptions(t, 1)
  assert.ok(low.every((r) => !r.fits))
  assert.throws(() => chooseStay(t, low[0], 1))
  assert.equal(limits(t, 50000).cap, t.settings.budget - t.spent + t.costs.Stay)
  const booked = changeBase(t, { stayTotal: 3000, allocation: 2400 })
  assert.equal(booked.costs.Stay, 3000)
  assert.equal(booked.spent, t.spent + 3000 - t.costs.Stay)
  assert.throws(() => changeBase(t, { stayTotal: 10001 }), /budget/)
  for (const amount of [-1, 1.3, NaN, Infinity, '100'])
    assert.throws(() => changeBase(t, { roundTrip: amount }))
  assert.throws(() => changeBase(booked, { allocation: -100 }))
  assert.equal(t.costs.Stay, 2400)
})
test('manual coordinates reprice all days and agree with UCS after save, edits and optimization', () => {
  const t = sample()
  const lodging = { name: 'User selection', lat: 17.399, lon: 78.477 }
  const changed = changeBase(t, { lodging, stayTotal: 3000, origin: 'Bengaluru', roundTrip: 1351 })
  assert.notEqual(t.km, changed.km)
  assert.notEqual(t.travelMinutes, changed.travelMinutes)
  assert.notEqual(t.costs.Transport, changed.costs.Transport - 1351)
  assert.notEqual(t.days[0].visits[0].arrival, changed.days[0].visits[0].arrival)
  assert.equal(
    changed.spent,
    changed.days.reduce((s, d) => s + d.expense, 3000 + 1351 + changed.costs.Meals),
  )
  const network = makeGraph('Hyderabad', 0, lodging)
  for (const result of [
    changed,
    optimize(changed),
    recalculate(changed),
    restore(JSON.parse(JSON.stringify(changed))),
  ]) {
    assert.deepEqual(result.settings.lodging, lodging)
    for (const d of result.days) {
      assert.equal(d.visits[0].leg.path[0], 0)
      assert.equal(d.back.path.at(-1), 0)
      for (const leg of [...d.visits.map((v) => v.leg), d.back]) {
        const { cost } = search(network, leg.path[0], leg.path.at(-1), 'UCS')
        assert.ok(Math.abs(cost - leg.km) < 1e-8)
      }
    }
  }
  assert.equal(changeBase(changed, { lodging: undefined }).km, t.km)
  for (const bad of [
    { lat: 0, lon: 0 },
    { lat: NaN },
    { lon: Infinity },
    { name: '' },
    { lat: '17.4' },
  ])
    assert.throws(() => changeBase(t, { lodging: { ...lodging, ...bad } }))
})
test('links use HTTPS, destination slugs and only supported fields', () => {
  for (const city of cities) {
    const { settings: p } = sample(city, 3, 3, 'Friends', 50000)
    const links = Object.fromEntries(stayLinks(p, guide[city].areas[0].name, true))
    assert.equal(Object.keys(links).length, 6)
    assert.ok(Object.values(links).every((u) => new URL(u).protocol === 'https:'))
    const b = new URL(links['Booking.com'])
    assert.equal(b.searchParams.get('checkin'), p.start)
    assert.equal(b.searchParams.get('checkout'), p.end)
    assert.equal(b.searchParams.get('group_adults'), '3')
    assert.equal(b.searchParams.get('no_rooms'), '2')
    assert.ok(b.searchParams.get('ss').includes(city))
    for (const name of ['Goibibo', 'MakeMyTrip', 'Agoda', 'Hostelworld'])
      assert.equal(new URL(links[name]).search, '')
    assert.equal(new URL(links['Google Maps']).searchParams.get('api'), '1')
    const undated = Object.fromEntries(stayLinks(defaults(city), 'a & b'))
    assert.ok(!undated.Hostelworld && !undated['Booking.com'].includes('checkin'))
    assert.ok(new URL(undated['Google Maps']).searchParams.get('query').includes('a & b'))
  }
  const road = new URL(Object.fromEntries(travelLinks('Delhi', 'Jaipur'))['Driving directions'])
  assert.equal(road.searchParams.get('origin'), 'Delhi, India')
  assert.equal(road.searchParams.get('destination'), 'Jaipur, India')
  assert.equal(road.searchParams.get('travelmode'), 'driving')
})
test('weekend and preference rules respond to inputs, hostel units and exact group travel totals', () => {
  const t = sample('Goa', 3, 4, 'Friends', 50000)
  const weekend = plan({ ...t.settings, start: '2027-04-16', end: '2027-04-18' })
  const weekday = stayOptions(t, 20000)
  assert.ok(
    stayOptions(weekend, 20000).find((r) => r.perBed).nightly >
      weekday.find((r) => r.perBed).nightly,
  )
  const premium = stayOptions(plan({ ...t.settings, stay: 'Premium' }), 20000)
  assert.ok(
    premium.find((r) => r.type.name === 'Premium hotel').parts.Preference >
      weekday.find((r) => r.type.name === 'Premium hotel').parts.Preference,
  )
  const fare = changeBase(t, { roundTrip: 1235 })
  assert.equal(fare.spent, t.spent + 1235)
  assert.equal(restore(fare).spent, fare.spent)
})

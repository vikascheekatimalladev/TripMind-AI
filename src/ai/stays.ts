import guide from '../data/guide.json' with { type: 'json' }
import { destinations, distance, makeGraph, type Point, type City } from './graph.ts'
import { search } from './search.ts'
import { orderOf, recalculate, type Trip, type Preferences } from './planner.ts'
import { count, shift, transferCost, unitCount } from './options.ts'

// Relative to the city's simulated two-person room. Hostels use a price per bed.
export const types = [
  {
    name: 'Backpacker hostel',
    factor: 0.34,
    tier: 'Budget',
    for: 'Solo, Friends',
    plus: 'Low cost for one person',
    minus: 'Shared sleeping space and facilities',
  },
  {
    name: 'Budget hotel',
    factor: 0.68,
    tier: 'Budget',
    for: 'Solo, Friends, Couple',
    plus: 'A private room at a lower rate',
    minus: 'Fewer amenities to expect',
  },
  {
    name: 'Guesthouse',
    factor: 0.77,
    tier: 'Budget',
    for: 'Solo, Couple, Family',
    plus: 'Small property and personal service',
    minus: 'Reception hours can be limited',
  },
  {
    name: 'Homestay',
    factor: 0.92,
    tier: 'Standard',
    for: 'Family, Couple',
    plus: 'A chance to experience local life',
    minus: 'House rules and shared areas vary',
  },
  {
    name: 'Mid-range hotel',
    factor: 1.12,
    tier: 'Standard',
    for: 'Solo, Couple, Family, Friends',
    plus: 'Balances privacy and comfort',
    minus: 'Extras may raise the bill',
  },
  {
    name: 'Premium hotel',
    factor: 1.94,
    tier: 'Premium',
    for: 'Couple, Family',
    plus: 'More room for on-site services',
    minus: 'Higher nightly cost',
  },
  {
    name: 'Resort',
    factor: 2.35,
    tier: 'Premium',
    for: 'Family, Couple, Friends',
    plus: 'Time for recreation between outings',
    minus: 'May require longer transfers',
  },
]
const profiles = {
  hub: { factor: 0.86, types: [0, 1, 2, 4], tags: ['Shopping', 'Food'] },
  local: { factor: 0.92, types: [0, 1, 2, 3, 4], tags: ['Food', 'Culture'] },
  urban: { factor: 1.14, types: [0, 1, 2, 4, 5], tags: ['Shopping', 'Culture', 'Food'] },
  heritage: { factor: 1.07, types: [0, 2, 3, 4, 5], tags: ['Heritage', 'Spirituality', 'Culture'] },
  retreat: { factor: 1.17, types: [2, 3, 4, 5, 6], tags: ['Nature', 'Adventure', 'Beaches'] },
}
// Additional leisure search areas where a resort-style stay is worth investigating.
const leisure: Partial<Record<City, string>> = {
  Goa: 'Margao',
  Kochi: 'Fort Kochi',
  Pondicherry: 'South Boulevard',
  Jaipur: 'Badi Chaupar',
  Udaipur: 'Chandpole',
  Visakhapatnam: 'MVP Colony',
}
export function limits(trip: Trip, allocation = trip.settings.allocation ?? trip.costs.Stay) {
  const p = trip.settings,
    nights = p.days - 1,
    rooms = Math.ceil(count(p) / 2)
  const available = Math.max(0, p.budget - trip.spent + trip.costs.Stay)
  const cap = Math.max(0, Math.min(allocation, available))
  return {
    available,
    cap,
    nights,
    rooms,
    roomMax: nights ? Math.floor(cap / (nights * rooms)) : 0,
    bedMax: nights ? Math.floor(cap / (nights * count(p))) : 0,
  }
}

export function changeBase(trip: Trip, changes: Partial<Preferences>) {
  const settings = { ...trip.settings, ...changes }
  const next = recalculate(trip, orderOf(trip), settings)
  // Verify every recomputed A* leg against UCS on the same hotel graph.
  if (changes.lodging !== trip.settings.lodging) {
    const graph = makeGraph(settings.city, settings.base, settings.lodging)
    for (const day of next.days) {
      for (const leg of [...day.visits.map((v) => v.leg), day.back]) {
        const cost = search(graph, leg.path[0], leg.path.at(-1)!, 'UCS').cost
        if (Math.abs(leg.km - cost) > 0.00001)
          throw Error('Route verification failed. Existing trip kept.')
      }
    }
  }
  return next
}
export function neighbourhoods(trip: Trip) {
  const p = trip.settings
  const planned = orderOf(trip)
    .flat()
    .map((i) => destinations[p.city].attractions[i - 1])
  return guide[p.city].areas.map((area) => {
    const profile = profiles[area.kind as keyof typeof profiles]
    const lodging: Point = { name: area.name, lat: area.lat, lon: area.lon }
    const nearby = planned
      .map((a) => ({ name: a.name, km: distance(a, lodging) }))
      .sort((a, b) => a.km - b.km)
    const mean = nearby.reduce((s, a) => s + a.km, 0) / nearby.length
    const units = [...profile.types]
    if (leisure[p.city] === area.name) units.push(6)
    const interest = profile.tags.filter((t) => p.interests.includes(t))
    let local = 0,
      error = ''
    try {
      // Reprice fixed visits before room selection. Preserve daily limits.
      const trial = recalculate(trip, orderOf(trip), {
        ...p,
        lodging,
        budget: 10000000,
        stayTotal: 0,
      })
      local = trial.costs.Transport - transferCost(p)
    } catch (e) {
      error = (e as Error).message
    }
    return { area, lodging, nearby, mean, profile, units, interest, local, error }
  })
}
export function stayOptions(trip: Trip, allocation: number, areas = neighbourhoods(trip)) {
  const p = trip.settings,
    { nights, cap } = limits(trip, allocation)
  if (!nights) return []
  const weekend = p.start
    ? Array.from({ length: nights }, (_, i) => new Date(shift(p.start!, i)).getUTCDay()).filter(
        (day) => day === 5 || day === 6,
      ).length
    : 0
  const bestFare = Math.min(...areas.filter((a) => !a.error).map((a) => a.local))
  const rows = areas.flatMap((a) =>
    a.units.map((i) => {
      const type = types[i],
        perBed = i === 0,
        units = unitCount({ ...p, perBed })
      const nightly = Math.round(
        destinations[p.city].stay * type.factor * a.profile.factor * (1 + (0.1 * weekend) / nights),
      )
      const total = nightly * nights * units
      const balance =
        p.budget - trip.costs.Meals - trip.costs.Entry - transferCost(p) - a.local - total
      const comfort = type.tier === (p.stay ?? 'Standard')
      const group = type.for.includes(p.group ?? 'Solo')
      const parts = {
        Proximity: Math.round(30 / (1 + a.mean / 5)),
        Rides: a.error ? 0 : Math.round((20 * (bestFare + 1)) / (a.local + 1)),
        Budget: Math.round(total <= cap ? 25 - (5 * total) / cap : (20 * cap) / total),
        Preference: (comfort ? 10 : 0) + (group ? 10 : 0) + (a.interest.length ? 5 : 0),
      }
      const score = Object.values(parts).reduce((s, n) => s + n, 0)
      const fits = !a.error && total <= cap && balance >= 0
      return {
        ...a,
        type,
        perBed,
        units,
        nightly,
        low: Math.floor(nightly * 0.8),
        high: Math.ceil(nightly * 1.2),
        total,
        balance,
        parts,
        score,
        fits,
        comfort,
        group,
      }
    }),
  )
  return rows.sort(
    (a, b) =>
      Number(b.fits) - Number(a.fits) ||
      Number(!!a.error) - Number(!!b.error) ||
      b.score - a.score ||
      a.total - b.total,
  )
}
export type Stay = ReturnType<typeof stayOptions>[number]
export function chooseStay(t: Trip, row: Stay, allocation: number) {
  if (!row.fits || row.total > limits(t, allocation).cap)
    throw Error('Choose an option within your stay allowance.')
  if (t.settings.stayTotal !== undefined)
    throw Error('Clear the booked total before applying an estimate.')
  return changeBase(t, {
    lodging: row.lodging,
    perBed: row.perBed,
    allocation,
    rates: { ...t.settings.rates, room: row.nightly },
  })
}

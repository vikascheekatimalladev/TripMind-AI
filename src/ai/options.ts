import { cities, destinations, distance, type City } from './graph.ts'
import type { Preferences } from './planner.ts'
export const modes = ['Solo', 'Couple', 'Family', 'Friends'] as const
export const rooms = { Budget: 0.7, Standard: 1, Premium: 2 }
export const transport = { 'Local cab': 12, 'Public transit': 4, 'Private car': 18 }
export const diets = ['No preference', 'Vegetarian', 'Vegan', 'Jain', 'Other dietary needs']
export type Rates = { meal: number; room: number; km: number; entry: number; transfer: number }
export type Options = {
  travellers?: number
  group?: (typeof modes)[number]
  stay?: keyof typeof rooms
  transport?: keyof typeof transport
  start?: string
  end?: string
  must?: number[]
  exclude?: number[]
  diet?: string
  access?: boolean
  origin?: City
  rates?: Partial<Rates>
}
export const count = (p: Options) => p.travellers ?? 1
export const dayMs = 86400000
export function shift(date: string, days: number) {
  return new Date(Date.parse(date) + days * dayMs).toISOString().slice(0, 10)
}
export function dateRange(start: string, end: string) {
  if (
    ![start, end].every(
      (d) => /^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(Date.parse(d)) && shift(d, 0) === d,
    )
  )
    throw Error('Select valid dates.')
  const days = 1 + (Date.parse(end) - Date.parse(start)) / dayMs
  if (days < 1 || days > 7)
    throw Error('End date must be within seven days including the start date.')
  return days
}
export function validateOptions(p: Preferences) {
  if (
    (p.start !== undefined && typeof p.start !== 'string') ||
    (p.end !== undefined && typeof p.end !== 'string')
  )
    throw Error('Invalid dates.')
  if (p.start || p.end) {
    if (dateRange(p.start ?? '', p.end ?? '') !== p.days)
      throw Error('Dates must match trip duration.')
  }
  const n = count(p)
  if (
    p.travellers === null ||
    !Number.isInteger(n) ||
    n < 1 ||
    n > 20 ||
    (p.group !== undefined &&
      (!modes.includes(p.group) ||
        (p.group === 'Solo' ? n !== 1 : p.group === 'Couple' ? n !== 2 : n < 2)))
  )
    throw Error('Choose a matching group and 1–20 travellers.')
  if (
    (p.stay !== undefined && (typeof p.stay !== 'string' || !Object.hasOwn(rooms, p.stay))) ||
    (p.transport !== undefined &&
      (typeof p.transport !== 'string' || !Object.hasOwn(transport, p.transport))) ||
    (p.diet !== undefined && !diets.includes(p.diet)) ||
    (p.origin !== undefined && !cities.includes(p.origin)) ||
    (p.access !== undefined && typeof p.access !== 'boolean')
  )
    throw Error('Invalid travel preferences.')
  const seen = new Set<number>()
  for (const list of [p.must, p.exclude]) {
    if (list === undefined) continue
    if (!Array.isArray(list)) throw Error('Invalid stop list.')
    for (const id of list) {
      if (!Number.isInteger(id) || !destinations[p.city].attractions[id - 1] || seen.has(id))
        throw Error('Check must-visit and excluded stops for conflicts.')
      seen.add(id)
    }
  }
  if (
    p.rates !== undefined &&
    (!p.rates ||
      typeof p.rates !== 'object' ||
      Array.isArray(p.rates) ||
      Object.entries(p.rates).some(
        ([k, v]) =>
          !['meal', 'room', 'km', 'entry', 'transfer'].includes(k) ||
          !Number.isInteger(v) ||
          v < 0 ||
          v > 1000000,
      ))
  )
    throw Error('Use non-negative whole numbers up to 10,00,000 for rates.')
}
export function rates(p: Preferences): Rates {
  const transfer = p.origin
    ? Math.round(distance(destinations[p.origin].starts[0], destinations[p.city].starts[0]) * 4)
    : 0
  return {
    meal: 350,
    room: Math.round(destinations[p.city].stay * rooms[p.stay ?? 'Standard']),
    km: transport[p.transport ?? 'Local cab'],
    entry: 100,
    transfer,
    ...p.rates,
  }
}
export const vehicles = (p: Preferences) =>
  p.transport === 'Public transit' ? count(p) : Math.ceil(count(p) / 4)
export const ticket = (p: Preferences, fee: number) =>
  Math.round((fee * rates(p).entry) / 100) * count(p)
export const transferCost = (p: Preferences) => rates(p).transfer * count(p)
export const fixedCosts = (p: Preferences) => ({
  Meals: rates(p).meal * count(p) * p.days,
  Stay: rates(p).room * Math.ceil(count(p) / 2) * (p.days - 1),
})

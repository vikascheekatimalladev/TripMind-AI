import { cities, destinations, distance, type City, type Point } from './graph.ts'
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
  lodging?: Point
  stayTotal?: number
  roundTrip?: number
  perBed?: boolean
  allocation?: number
}
export const count = (p: Options) => p.travellers ?? 1
const dayMs = 86400000
export const maxTripDays = 7
export const minStart = '1900-01-01'
// Leave room for the last six days within a four-digit year.
export const maxStart = '9998-12-31'
function checkStart(start: string) {
  if (start < minStart || start > maxStart) throw Error('Select valid dates.')
}

// Treat calendar dates as UTC midnights, independent of the device time zone and DST.
function midnight(date: string) {
  const ms = Date.parse(date + 'T00:00:00Z')
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(ms) ||
    new Date(ms).toISOString().slice(0, 10) !== date
  )
    throw Error('Select valid dates.')
  return ms
}
export function shift(date: string, days: number) {
  const result = new Date(midnight(date) + days * dayMs).toISOString()
  if (result.startsWith('+') || result.startsWith('-')) throw Error('Select valid dates.')
  return result.slice(0, 10)
}
export function dateRange(start: string, end: string) {
  checkStart(start)
  const days = 1 + (midnight(end) - midnight(start)) / dayMs
  if (days < 1 || days > maxTripDays)
    throw Error('End date must be within seven days including the start date.')
  return days
}
export function tripDates(start: string | undefined, days: number) {
  if (!Number.isInteger(days) || days < 1 || days > maxTripDays)
    throw Error('Choose a trip of 1 to 7 days.')
  if (start) checkStart(start)
  return { start: start || undefined, days, end: start ? shift(start, days - 1) : undefined }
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
  for (const amount of [p.stayTotal, p.roundTrip, p.allocation]) {
    if (amount !== undefined && (!Number.isSafeInteger(amount) || amount < 0 || amount > 10000000))
      throw Error('Enter a whole group cost between ₹0 and ₹1,00,00,000.')
  }
  if (p.perBed !== undefined && typeof p.perBed !== 'boolean')
    throw Error('Invalid accommodation unit.')
  if (p.lodging !== undefined) {
    const h = p.lodging
    if (
      !h ||
      typeof h.name !== 'string' ||
      !h.name.trim() ||
      h.name.length > 100 ||
      !Number.isFinite(h.lat) ||
      !Number.isFinite(h.lon) ||
      Math.abs(h.lat) > 90 ||
      Math.abs(h.lon) > 180
    )
      throw Error('Enter a name and valid decimal coordinates.')
    if (!destinations[p.city].starts.some((a) => distance(a, h) <= 100))
      throw Error(
        'The hotel must be within 100 km of a local starting point. Check the coordinates.',
      )
  }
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
export const unitCount = (p: Options) => (p.perBed ? count(p) : Math.ceil(count(p) / 2))
export const transferCost = (p: Preferences) => p.roundTrip ?? rates(p).transfer * count(p)
export const fixedCosts = (p: Preferences) => ({
  Meals: rates(p).meal * count(p) * p.days,
  Stay: p.days === 1 ? 0 : (p.stayTotal ?? rates(p).room * unitCount(p) * (p.days - 1)),
})

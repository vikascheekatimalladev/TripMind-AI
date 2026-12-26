import { ticket } from './ai/options.ts'
import { type City, type Attraction } from './ai/graph.ts'
import { matchingInterests, type Preferences, type Trip, type Leg } from './ai/planner.ts'
export const photo = (city: City) => '/images/' + city.toLowerCase() + '.webp'
export const money = (n: number) => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 2 })
export const duration = (n: number) =>
  [Math.floor(n / 60) ? Math.floor(n / 60) + 'h' : '', n % 60 ? (n % 60) + 'm' : '']
    .join(' ')
    .trim() || '0m'
export function clock(mins: number) {
  const hour = 9 + Math.floor(mins / 60)
  return (hour % 12 || 12) + ':' + String(mins % 60).padStart(2, '0') + (hour < 12 ? ' AM' : ' PM')
}
export const defaults = (city: City): Preferences => ({
  city,
  base: 0,
  days: 3,
  budget: 10000,
  pace: 'Balanced',
  interests: ['Nature', 'Heritage'],
})
export type Generate = (p: Preferences, variant?: number, previous?: Trip) => void

const list = new Intl.ListFormat('en-IN')
export function selectionReason(p: Preferences, attraction: Attraction, leg: Leg) {
  const tags = matchingInterests(attraction, p)
  const match = tags.length
    ? 'Matches your interest in ' + list.format(tags).toLowerCase() + '.'
    : 'An extra stop outside your interests that fits your ' + p.pace.toLowerCase() + ' pace.'
  return (
    match +
    ' Allow ' +
    duration(leg.minutes + attraction.minutes) +
    ' and ' +
    money(leg.fare + ticket(p, attraction.fee)) +
    ' including the ride here.'
  )
}

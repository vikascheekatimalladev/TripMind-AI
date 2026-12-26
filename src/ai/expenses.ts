import type { Trip } from './planner.ts'
import { count } from './options.ts'
export const categories = ['Meals', 'Stay', 'Transport', 'Entry'] as const
// A shared bill is split to the paise. Allocate the rounding remainder once.
export function split(amount: number, n: number, index: number) {
  const paise = amount * 100
  return (Math.floor(paise / n) + (index < paise % n ? 1 : 0)) / 100
}
export function accounts(trip: Trip) {
  const n = count(trip.settings),
    actual = trip.actual ?? []
  const paid = actual.reduce((sum, e) => sum + e.amount, 0)
  const people = Array.from({ length: n }, (_, i) => ({
    planned: split(trip.spent, n, i),
    actual: actual.reduce(
      (sum, e) => sum + (!e.person ? split(e.amount, n, i) : e.person === i + 1 ? e.amount : 0),
      0,
    ),
  }))
  return { people, paid, remaining: trip.settings.budget - paid }
}

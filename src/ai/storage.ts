import { newId, orderOf, recalculate, validate, type Trip } from './planner.ts'
import { count } from './options.ts'
export const key = 'tripmind.trips.v1'
const text = (x: unknown) => typeof x === 'string' && x.length <= 160
// Imported totals, paths, IDs and schedules are untrusted. Rebuild from ordered node IDs.
export function restore(t: Trip, copy = false): Trip {
  validate(t.settings)
  if (
    !Array.isArray(t.days) ||
    t.days.length !== t.settings.days ||
    !Number.isSafeInteger(t.variant) ||
    t.variant < 0 ||
    (!copy && (typeof t.id !== 'string' || !/^[a-zA-Z0-9-]{1,100}$/.test(t.id))) ||
    (t.title !== undefined && !text(t.title)) ||
    (t.actual !== undefined &&
      (!Array.isArray(t.actual) ||
        t.actual.some(
          (e) =>
            !['Meals', 'Stay', 'Transport', 'Entry'].includes(e.category) ||
            !text(e.note) ||
            !Number.isInteger(e.amount) ||
            e.amount < 1 ||
            e.amount > 10000000 ||
            !Number.isInteger(e.person) ||
            e.person < 0 ||
            e.person > count(t.settings),
        ))) ||
    (t.packing !== undefined &&
      ![t.packing.custom, t.packing.checked].every(
        (list) => Array.isArray(list) && list.every(text),
      ))
  )
    throw Error('Invalid trip file.')
  if (t.days.some((d) => !Array.isArray(d.visits) || d.visits.length > 5))
    throw Error('Invalid daily schedule.')
  const order = orderOf(t)
  return recalculate(
    {
      id: copy ? newId() : t.id,
      title: t.title,
      settings: t.settings,
      days: [],
      variant: t.variant,
      packing: t.packing,
      actual: t.actual,
      warning: '',
      spent: 0,
      travelMinutes: 0,
      km: 0,
      costs: { Transport: 0, Stay: 0, Entry: 0, Meals: 0 },
    },
    order,
  )
}
export function readTrips() {
  const trips: Trip[] = []
  let problem = ''
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (!Array.isArray(data)) throw Error()
    for (const item of data)
      try {
        trips.push(restore(item))
      } catch {
        problem = 'Some saved trips could not be loaded.'
      }
  } catch {
    problem = 'Unable to read saved trips.'
  }
  return { trips, problem }
}
export function exportTrip(t: Trip) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(t, null, 2)], { type: 'application/json' }))
  a.download = 'TripMind-' + t.settings.city + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

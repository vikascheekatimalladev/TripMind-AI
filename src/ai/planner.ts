import { cities, destinations, makeGraph, type Attraction, type City, type Graph } from './graph.ts'
import { search } from './search.ts'

export const paces = {
  Relaxed: { minutes: 300, limit: 2 },
  Balanced: { minutes: 420, limit: 3 },
  Adventurous: { minutes: 600, limit: 5 },
}
export type Preferences = {
  city: City
  base: number
  budget: number
  days: number
  interests: string[]
  pace: keyof typeof paces
}
export type Leg = { path: number[]; km: number; minutes: number; fare: number }
export type Visit = { node: number; leg: Leg; arrival: number; departure: number }
export type Day = { visits: Visit[]; back: Leg; minutes: number; expense: number }
export type Trip = {
  id: string
  settings: Preferences
  variant: number
  days: Day[]
  km: number
  travelMinutes: number
  costs: { Meals: number; Stay: number; Transport: number; Entry: number }
  spent: number
  warning: string
}
export const interestsFor = (city: City) =>
  [...new Set(destinations[city].attractions.flatMap((a) => a.tags))].sort()
export const matchingInterests = (a: Attraction, p: Preferences) =>
  a.tags.filter((tag) => p.interests.includes(tag))
export const fixedCosts = (p: Preferences) => ({
  Meals: 350 * p.days,
  Stay: destinations[p.city].stay * (p.days - 1),
})

export function validate(p: Preferences) {
  if (!cities.includes(p.city) || !Number.isInteger(p.base) || !destinations[p.city].starts[p.base])
    throw Error('Choose a destination and a starting point.')
  if (!Number.isInteger(p.budget) || p.budget < 1 || p.budget > 10000000)
    throw Error('Enter a budget of ₹1 to ₹1,00,00,000 in whole rupees.')
  if (!Number.isInteger(p.days) || p.days < 1 || p.days > 7)
    throw Error('Choose a trip of 1 to 7 days.')
  if (typeof p.pace !== 'string' || !Object.hasOwn(paces, p.pace))
    throw Error('Choose a travel pace.')
  if (
    !Array.isArray(p.interests) ||
    !p.interests.length ||
    p.interests.some((t) => !interestsFor(p.city).includes(t))
  )
    throw Error('Select at least one available interest.')
}

export function plan(p: Preferences, variant = 0, network?: Graph): Trip {
  validate(p)
  if (!Number.isSafeInteger(variant) || variant < 0) throw Error('Invalid regeneration number.')
  const graph = network ?? makeGraph(p.city, p.base)
  const attractions = destinations[p.city].attractions
  const pace = paces[p.pace]
  const costs = { ...fixedCosts(p), Transport: 0, Entry: 0 }
  const fixed = costs.Meals + costs.Stay
  const cache = new Map<string, Leg>()
  function route(from: number, to: number) {
    const key = from + '-' + to
    const cached = cache.get(key)
    if (cached) return cached
    const { path, cost } = search(graph, from, to, 'A*')
    // Edges are measured to 0.01 km. Convert to integer metres before rounding
    // time and fare, so e.g. 88.80000000000001 km cannot add an extra minute.
    const metres = Math.round(cost * 1000)
    const leg = {
      path,
      km: metres / 1000,
      minutes: metres ? Math.ceil(metres / 400) + 5 : 0,
      fare: Math.ceil((metres * 12) / 1000) + (to ? attractions[to - 1].travelCost : 0),
    }
    cache.set(key, leg)
    return leg
  }
  const options = attractions
    .map((a, i) => {
      const node = i + 1,
        out = route(0, node),
        back = route(node, 0)
      const matches = matchingInterests(a, p).length
      return {
        a,
        node,
        back,
        matches,
        solo: out.fare + a.fee + back.fare,
        soloTime: out.minutes + a.minutes + back.minutes,
      }
    })
    .filter((x) => Number.isFinite(x.soloTime))
  if (!options.length)
    throw Error('No attraction has a return route. Choose another starting point.')
  const feasible = options.filter((x) => x.soloTime <= pace.minutes)
  if (!feasible.length)
    throw Error('No visit fits the daily time limit. Try a closer starting point or a faster pace.')
  const minimum = fixed + Math.min(...feasible.map((x) => x.solo))
  if (p.budget < minimum)
    throw Error(
      'Allow at least ₹' +
        minimum.toLocaleString('en-IN') +
        ' for meals, stay and one return outing, or shorten the trip.',
    )
  const visited = new Set<number>()
  const days: Day[] = []
  let km = 0,
    travelMinutes = 0,
    spent = fixed
  function pay(leg: Leg, fee = 0) {
    costs.Transport += leg.fare
    costs.Entry += fee
    spent += leg.fare + fee
    km += leg.km
    travelMinutes += leg.minutes
  }
  for (let day = 0; day < p.days; day++) {
    const visits: Visit[] = []
    const before = spent
    let current = 0,
      minutes = 0
    const left = p.days - day - 1
    const limit = Math.min(pace.limit, Math.ceil((options.length - visited.size) / (left + 1)))
    while (visits.length < limit) {
      // State = (day, current node, visited, elapsed minutes, money spent).
      // Each successor must still allow a return to base.
      const choices = options
        .filter((x) => !visited.has(x.node))
        .map((x) => {
          const leg = route(current, x.node)
          const end = minutes + leg.minutes + x.a.minutes
          const expense = leg.fare + x.a.fee + x.back.fare
          // Prefer to keep one independently affordable outing per future day.
          const reserve = feasible
            .filter((y) => y.node !== x.node && !visited.has(y.node))
            .map((y) => y.solo)
            .sort((a, b) => a - b)
            .slice(0, left)
            .reduce((a, b) => a + b, 0)
          const score = x.matches * 50 - leg.minutes * 0.45 - expense / 50 - x.a.minutes / 20
          return { ...x, leg, end, expense, reserve, score }
        })
        .filter((x) => x.end + x.back.minutes <= pace.minutes && spent + x.expense <= p.budget)
        .sort((a, b) => b.score - a.score)
      const preferred = choices.filter((x) => spent + x.expense + x.reserve <= p.budget)
      const pool = preferred.length > 0 || visits.length > 0 ? preferred : choices
      if (!pool.length) break
      // Regeneration rotates the first stop among the strongest matching alternatives.
      const alternatives = pool.filter((x) => x.matches >= pool[0].matches).slice(0, 3)
      const next = visits.length ? pool[0] : alternatives[variant % alternatives.length]
      visits.push({
        node: next.node,
        leg: next.leg,
        arrival: minutes + next.leg.minutes,
        departure: next.end,
      })
      pay(next.leg, next.a.fee)
      current = next.node
      minutes = next.end
      visited.add(current)
    }
    const back = route(current, 0)
    pay(back)
    days.push({ visits, back, minutes: minutes + back.minutes, expense: spent - before })
  }
  const messages = []
  if (days.some((d) => !d.visits.length))
    messages.push(
      'Some days are free because the remaining outings exceed your budget or daily time limit.',
    )
  if (!options.some((x) => visited.has(x.node) && x.matches))
    messages.push(
      'The selected stops fit your time and budget, but none match your interests. Try another starting point or pace.',
    )
  return {
    id: crypto.randomUUID?.() ?? Date.now().toString(36),
    settings: p,
    variant,
    days,
    km,
    travelMinutes,
    costs,
    spent,
    warning: messages.join(' '),
  }
}

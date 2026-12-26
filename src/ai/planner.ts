import {
  fixedCosts,
  rates,
  vehicles,
  ticket,
  transferCost,
  validateOptions,
  type Options,
} from './options.ts'
export { fixedCosts }
import { cities, destinations, makeGraph, type Attraction, type City, type Graph } from './graph.ts'
import { search } from './search.ts'

export const paces = {
  Relaxed: { minutes: 300, limit: 2 },
  Balanced: { minutes: 420, limit: 3 },
  Adventurous: { minutes: 600, limit: 5 },
}
export type Preferences = Options & {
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
  title?: string
  actual?: { category: keyof Trip['costs']; amount: number; note: string; person: number }[]
  packing?: { custom: string[]; checked: string[] }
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
  validateOptions(p)
}

function makeRouter(p: Preferences, graph: Graph) {
  const perKm = rates(p).km,
    units = vehicles(p)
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
      fare:
        units *
        (Math.ceil((metres * perKm) / 1000) +
          (to ? destinations[p.city].attractions[to - 1].travelCost : 0)),
    }
    cache.set(key, leg)
    return leg
  }
  return route
}
export function plan(p: Preferences, variant = 0, network?: Graph): Trip {
  validate(p)
  if (!Number.isSafeInteger(variant) || variant < 0) throw Error('Invalid regeneration number.')
  const graph = network ?? makeGraph(p.city, p.base, p.lodging)
  const attractions = destinations[p.city].attractions
  const pace = paces[p.pace]
  const costs = { ...fixedCosts(p), Transport: transferCost(p), Entry: 0 }
  const fixed = costs.Meals + costs.Stay + costs.Transport
  const route = makeRouter(p, graph)
  if (p.must?.length) return insertPlan(p, variant, route)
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
        solo: out.fare + ticket(p, a.fee) + back.fare,
        soloTime: out.minutes + a.minutes + back.minutes,
      }
    })
    .filter((x) => !p.exclude?.includes(x.node) && Number.isFinite(x.soloTime))
  if (!options.length)
    throw Error('No available attraction has a return route. Choose another starting point.')
  const feasible = options.filter((x) => x.soloTime <= pace.minutes)
  if (!feasible.length)
    throw Error('No visit fits the daily time limit. Try a closer starting point or a faster pace.')
  const minimum = fixed + Math.min(...feasible.map((x) => x.solo))
  if (p.budget < minimum)
    throw Error(
      'Allow at least ₹' +
        minimum.toLocaleString('en-IN') +
        ' for essentials, selected transfers and one return outing, or shorten the trip.',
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
          const expense = leg.fare + ticket(p, x.a.fee) + x.back.fare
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
      pay(next.leg, ticket(p, next.a.fee))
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
      'Some days are free. There are no more available stops within your current constraints.',
    )
  if (!options.some((x) => visited.has(x.node) && x.matches))
    messages.push(
      'The selected stops fit your time and budget, but none match your interests. Try another starting point or pace.',
    )
  return {
    id: newId(),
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
export const newId = () =>
  globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2)
export const orderOf = (t: Trip) => t.days.map((d) => d.visits.map((v) => v.node))
type Router = ReturnType<typeof makeRouter>
function schedule(p: Preferences, order: number[][], route: Router) {
  const pace = paces[p.pace]
  const costs = { ...fixedCosts(p), Transport: transferCost(p), Entry: 0 }
  let km = 0,
    travelMinutes = 0
  const days = order.map((nodes, index) => {
    if (nodes.length > pace.limit)
      throw Error('Day ' + (index + 1) + ' exceeds the stop limit for this pace.')
    let minutes = 0,
      expense = 0,
      from = 0
    function ride(node: number) {
      const leg = route(from, node)
      if (!Number.isFinite(leg.km)) throw Error('No return route is available.')
      from = node
      minutes += leg.minutes
      travelMinutes += leg.minutes
      km += leg.km
      costs.Transport += leg.fare
      expense += leg.fare
      return leg
    }
    const visits = nodes.map((node) => {
      const a = destinations[p.city].attractions[node - 1]
      const leg = ride(node),
        arrival = minutes,
        fee = ticket(p, a.fee)
      minutes += a.minutes
      expense += fee
      costs.Entry += fee
      return { node, leg, arrival, departure: minutes }
    })
    const back = ride(0)
    if (minutes > pace.minutes)
      throw Error('Day ' + (index + 1) + ' exceeds the daily time limit including the return.')
    return { visits, back, minutes, expense }
  })
  const spent = Object.values(costs).reduce((a, b) => a + b, 0)
  if (spent > p.budget)
    throw Error(
      'This change exceeds the group budget by ₹' +
        (spent - p.budget).toLocaleString('en-IN') +
        '.',
    )
  return {
    costs,
    spent,
    km,
    travelMinutes,
    days,
    warning: days.some((d) => !d.visits.length)
      ? 'Free days have no scheduled stops. Meals and accommodation remain included.'
      : '',
  }
}
export function recalculate(t: Trip, order = orderOf(t), p = t.settings): Trip {
  validate(p)
  const ids = order.flat()
  if (
    order.length !== p.days ||
    !ids.length ||
    ids.some(
      (n) =>
        !Number.isInteger(n) || !destinations[p.city].attractions[n - 1] || p.exclude?.includes(n),
    ) ||
    new Set(ids).size !== ids.length
  )
    throw Error('Choose at least one available stop with no repeats.')
  if (p.must?.some((id) => !ids.includes(id)))
    throw Error('Unlock this must-visit stop before removing it.')
  return {
    ...t,
    settings: p,
    ...schedule(p, order, makeRouter(p, makeGraph(p.city, p.base, p.lodging))),
  }
}
// Seed the hardest required stops first. Test every insertion against complete return trips.
function insertPlan(p: Preferences, variant: number, route: Router): Trip {
  const order: number[][] = Array.from({ length: p.days }, () => [])
  const items = destinations[p.city].attractions.map((a, i) => ({
    id: i + 1,
    length: a.minutes + route(0, i + 1).minutes * 2,
    match: matchingInterests(a, p).length,
  }))
  const required = items.filter((x) => p.must?.includes(x.id)).sort((a, b) => b.length - a.length)
  const extra = items
    .filter((x) => !p.must?.includes(x.id) && !p.exclude?.includes(x.id))
    .sort((a, b) => b.match - a.match || ((a.id + variant) % 10) - ((b.id + variant) % 10))
  for (const { id } of [...required, ...extra]) {
    let best = Infinity,
      target = -1,
      slot = 0
    order.forEach((day, d) => {
      for (let i = 0; i <= day.length; i++) {
        day.splice(i, 0, id)
        try {
          const candidate = schedule(p, order, route)
          const score = candidate.spent + candidate.travelMinutes * 2 + day.length * 150
          if (score < best) {
            best = score
            target = d
            slot = i
          }
        } catch {
          /* infeasible insertion */
        }
        day.splice(i, 1)
      }
    })
    if (target >= 0) order[target].splice(slot, 0, id)
    else if (p.must?.includes(id))
      throw Error(
        'Could not fit ' +
          destinations[p.city].attractions[id - 1].name +
          ' within time and budget. Adjust the pace, days or required stops.',
      )
  }
  return { id: newId(), settings: p, variant, ...schedule(p, order, route) }
}
// A day has at most five stops. Exhaustive permutations are inexpensive here.
export function optimize(t: Trip) {
  let best = t
  const order = orderOf(t)
  const route = makeRouter(
    t.settings,
    makeGraph(t.settings.city, t.settings.base, t.settings.lodging),
  )
  order.forEach((day, d) => {
    function permute(i: number) {
      if (i === day.length) {
        try {
          const proposal = schedule(t.settings, order, route)
          if (proposal.km < best.km - 1e-7) best = { ...best, ...proposal }
        } catch {
          /* rounding can push a shorter permutation over the time limit */
        }
        return
      }
      for (let j = i; j < day.length; j++) {
        ;[day[i], day[j]] = [day[j], day[i]]
        permute(i + 1)
        ;[day[i], day[j]] = [day[j], day[i]]
      }
    }
    permute(0)
    order[d] = best.days[d].visits.map((v) => v.node)
  })
  return best
}

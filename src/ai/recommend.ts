import { cities, destinations } from './graph.ts'
import { plan, interestsFor, paces, type Preferences } from './planner.ts'
import { count, dateRange, shift, transferCost, type Options } from './options.ts'

export type Query = Pick<Preferences, 'budget' | 'days' | 'interests' | 'pace'> &
  Required<Pick<Options, 'origin' | 'group'>> & { climate: string; start?: string }
export const tags = [...new Set(cities.flatMap(interestsFor))].sort()
export const climates = ['Any', 'Cold', 'Cool', 'Warm', 'Hot', 'Tropical']
const affinity = {
  Family: ['Culture', 'Nature', 'Heritage'],
  Solo: ['Culture', 'Spirituality', 'Food'],
  Couple: ['Nature', 'Beaches', 'Heritage'],
  Friends: ['Adventure', 'Food', 'Shopping', 'Beaches'],
}
export function recommend(q: Query) {
  if (
    !Number.isInteger(q.days) ||
    q.days < 1 ||
    q.days > 7 ||
    !Number.isInteger(q.budget) ||
    q.budget < 1 ||
    q.budget > 500000 ||
    !q.interests.length ||
    q.interests.some((x) => !tags.includes(x)) ||
    !climates.includes(q.climate) ||
    !Object.hasOwn(affinity, q.group) ||
    !cities.includes(q.origin)
  )
    throw Error('Check budget, city and interests.')
  if (q.start) dateRange(q.start, q.start)
  return cities
    .map((city) => {
      const dest = destinations[city]
      const available = interestsFor(city)
      const matches = q.interests.filter((t) => available.includes(t))
      const travellers = { Solo: 1, Couple: 2, Family: 4, Friends: 4 }[q.group]
      const p: Preferences = {
        city,
        base: 0,
        group: q.group,
        origin: q.origin,
        travellers,
        days: q.days,
        budget: q.budget * travellers,
        pace: q.pace,
        interests: matches.length ? matches : available,
        start: q.start,
        end: q.start ? shift(q.start, q.days - 1) : undefined,
      }
      // Price an unconstrained reference schedule before applying the user's ceiling.
      const sample = plan({ ...p, budget: 10000000 })
      const estimate = Math.ceil(sample.spent / count(p))
      const transfer = transferCost(p) / travellers
      const month = q.start ? new Date(q.start).getUTCMonth() + 1 : 0
      const climate =
        month && [11, 12, 1, 2].includes(month) && dest.zone === 'North'
          ? dest.kind === 'Hills'
            ? 'Cold'
            : 'Cool'
          : dest.climate
      const stops = sample.days.flatMap((day) =>
        day.visits.map((v) => dest.attractions[v.node - 1]),
      )
      const hits = q.interests.filter((t) => stops.some((a) => a.tags.includes(t)))
      const components = {
        Budget: Math.round(30 * Math.min(1, (q.budget / estimate) ** 2)),
        Interests: Math.round((30 * hits.length) / q.interests.length),
        Climate:
          q.climate === 'Any' || climate === q.climate
            ? 15
            : Math.abs(climates.indexOf(climate) - climates.indexOf(q.climate)) === 1
              ? 7
              : 0,
        Duration: Math.round((15 * stops.length) / Math.min(10, q.days * paces[q.pace].limit)),
        Group: Math.round(
          (10 * stops.filter((a) => a.tags.some((t) => affinity[q.group].includes(t))).length) /
            stops.length,
        ),
      }
      const score = Object.values(components).reduce((s, n) => s + n, 0)
      const missing = q.interests.filter((t) => !hits.includes(t))
      return {
        city,
        p,
        estimate,
        transfer,
        climate,
        components,
        score,
        hits,
        missing,
        stops: stops.length,
        categories: [...new Set(dest.attractions.map((a) => a.category))],
      }
    })
    .sort((a, b) => b.score - a.score || a.estimate - b.estimate)
}

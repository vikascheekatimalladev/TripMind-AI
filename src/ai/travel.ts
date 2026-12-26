import { destinations } from './graph.ts'
import type { Trip } from './planner.ts'
import { shift } from './options.ts'
export function packingList(t: Trip) {
  const p = t.settings,
    city = destinations[p.city]
  const tags = new Set(
    t.days.flatMap((d) => d.visits.flatMap((v) => city.attractions[v.node - 1].tags)),
  )
  const items = [
    'ID and booking confirmations',
    'Phone charger',
    'Water bottle',
    p.days + ' day' + (p.days > 1 ? 's' : '') + ' of clothing',
  ]
  if (p.days > 1) items.push('Toiletries and sleepwear')
  if (city.kind === 'Hills' || city.climate === 'Cold')
    items.push('Warm layers and windproof jacket')
  if (city.climate === 'Hot' || city.climate === 'Tropical') items.push('Sun hat and sunscreen')
  if (city.zone === 'Northeast' || city.climate === 'Tropical') items.push('Light rain jacket')
  if (p.city === 'Ladakh') items.push('Area permits where required')
  if (tags.has('Adventure') || p.pace === 'Adventurous') items.push('Trail shoes and day pack')
  if (tags.has('Beaches')) items.push('Beach towel and sandals')
  if (tags.has('Spirituality')) items.push('Modest clothing for sacred sites')
  if (p.diet && p.diet !== 'No preference')
    items.push('Suitable snacks and dietary requirements card')
  if (p.group === 'Family') items.push('Family contact details')
  if (p.access) items.push('Written step-free access confirmations')
  return items
}
export type Forecast = { date: string; min: number; max: number; rain: number | null }
export function forecastDates(
  t: Trip,
  today = new Date(Date.now() + 19800000).toISOString().slice(0, 10),
) {
  const start = t.settings.start
  if (!start) return []
  return t.days.map((_, i) => shift(start, i)).filter((d) => d >= today && d <= shift(today, 15))
}
export async function forecast(trip: Trip, dates: string[], signal: AbortSignal) {
  const { city, base } = trip.settings
  const { lat, lon } = trip.settings.lodging ?? destinations[city].starts[base]
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    timezone: 'Asia/Kolkata',
    daily: 'temperature_2m_min,temperature_2m_max,precipitation_probability_max',
    start_date: dates[0],
    end_date: dates[dates.length - 1],
  })
  const res = await fetch('https://api.open-meteo.com/v1/forecast?' + params, { signal })
  if (!res.ok) throw Error('Unavailable')
  const { daily } = await res.json()
  const rows: Forecast[] = []
  for (const date of dates) {
    const i = daily.time.indexOf(date)
    if (i < 0) continue
    const min = daily.temperature_2m_min[i],
      max = daily.temperature_2m_max[i],
      rain = daily.precipitation_probability_max?.[i]
    if (Number.isFinite(min) && Number.isFinite(max))
      rows.push({ date, min, max, rain: Number.isFinite(rain) ? rain : null })
  }
  if (!rows.length) throw Error('Missing data')
  return rows
}
export function suggestions(t: Trip, row: Forecast) {
  const indoor = row.max >= 35 || (row.rain !== null && row.rain >= 50)
  const p = t.settings
  const unused = destinations[p.city].attractions.filter(
    (a, i) =>
      a.indoor === indoor &&
      !p.exclude?.includes(i + 1) &&
      !t.days.some((d) => d.visits.some((v) => v.node === i + 1)),
  )
  return { indoor, places: unused.slice(0, 2).map((a) => a.name) }
}

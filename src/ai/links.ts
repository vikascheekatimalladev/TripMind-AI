import type { City, Point } from './graph.ts'
import type { Preferences } from './planner.ts'
import { count } from './options.ts'
const slug = (city: City) =>
  (({ Bengaluru: 'bangalore', Mysuru: 'mysore', Ladakh: 'leh' }) as Partial<Record<City, string>>)[
    city
  ] ?? city.toLowerCase()
const location = (city: City) => (city === 'Ladakh' ? 'Leh, Ladakh' : city)
export function mapsSearch(query: string) {
  return 'https://www.google.com/maps/search/?' + new URLSearchParams({ api: '1', query })
}
export const mapPoint = (point: Point) => mapsSearch(point.lat + ',' + point.lon)
export function stayLinks(p: Preferences, area: string, hostel = false) {
  const city = slug(p.city)
  const mm = city === 'kochi' ? 'cochin' : city === 'vijayawada' ? 'vijaywada' : city
  const agoda = city === 'delhi' ? 'new-delhi-and-ncr' : city
  const params = new URLSearchParams({
    ss: location(p.city) + ', India',
    group_adults: String(count(p)),
    no_rooms: String(Math.ceil(count(p) / 2)),
  })
  if (p.start && p.end && p.days > 1) {
    params.set('checkin', p.start)
    params.set('checkout', p.end)
  }
  return [
    ['MakeMyTrip', 'https://www.makemytrip.com/hotels/' + mm + '-hotels.html'],
    ['Booking.com', 'https://www.booking.com/searchresults.html?' + params],
    ['Agoda', 'https://www.agoda.com/city/' + agoda + '-in.html'],
    ['Goibibo', 'https://www.goibibo.com/hotels/hotels-in-' + city + '-ct/'],
    ...(hostel
      ? [
          [
            'Hostelworld',
            'https://www.hostelworld.com/hostels/asia/india/' +
              (city === 'kochi' ? 'cochin' : city) +
              '/',
          ],
        ]
      : []),
    [
      'Google Maps',
      mapsSearch(
        (hostel ? 'Hostels' : 'Hotels') + ' near ' + area + ', ' + location(p.city) + ', India',
      ),
    ],
  ]
}
export function travelLinks(origin: string, city: City) {
  const params = new URLSearchParams({
    api: '1',
    origin: (origin.trim() === 'Ladakh' ? 'Leh, Ladakh' : origin.trim()) + ', India',
    destination: location(city) + ', India',
    travelmode: 'driving',
  })
  return [
    ['IRCTC trains', 'https://www.irctc.co.in/nget/train-search'],
    ['redBus', 'https://www.redbus.in/'],
    ['MakeMyTrip flights', 'https://www.makemytrip.com/flights/'],
    ['MakeMyTrip buses', 'https://www.makemytrip.com/bus-tickets/'],
    ...(origin.trim()
      ? [['Driving directions', 'https://www.google.com/maps/dir/?' + params]]
      : []),
  ]
}

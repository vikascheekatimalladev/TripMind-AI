import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { destinations, type Graph } from '../ai/graph'
import type { Trip } from '../ai/planner'
export default function GeoMap({
  graph,
  path,
  trip,
  index,
}: {
  graph: Graph
  path: number[]
  trip: Trip
  index: number
}) {
  const host = useRef<HTMLDivElement>(null)
  const [missing, fail] = useState(false)
  useEffect(() => {
    const node = host.current!
    const map = L.map(node, { scrollWheelZoom: false })
    const coord = (i: number): L.LatLngTuple => [graph.points[i].lat, graph.points[i].lon]
    const route = path.map(coord)
    map.fitBounds(L.latLngBounds(route), { padding: [30, 30], maxZoom: 16 })
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map)
    tiles.on('tileerror', () => fail(true))
    L.polyline(route, { color: '#007965', weight: 4, dashArray: '7 6' }).addTo(map)
    const stops = [0, ...trip.days[index].visits.map((v) => v.node)]
    stops.forEach((id, i) => {
      if (!path.includes(id)) return
      const info = document.createElement('div'),
        a = destinations[trip.settings.city].attractions[id - 1]
      info.textContent =
        graph.points[id].name +
        (a
          ? ' · ' + a.description + ' ' + (a.source ? 'Pin from Wikivoyage.' : 'Approximate pin.')
          : ' · Daily base')
      L.marker(coord(id), {
        title: graph.points[id].name,
        icon: L.divIcon({ className: 'map-pin', html: String(i || 'S'), iconSize: [27, 27] }),
      })
        .addTo(map)
        .bindPopup(info)
    })
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(node)
    return () => {
      observer.disconnect()
      map.remove()
    }
  }, [graph, path, index, trip])
  return (
    <>
      <div ref={host} className="h-80 relative z-0 rounded-xl" aria-label="Attraction map" />
      {missing && (
        <p className="notice">
          Some map tiles are unavailable. Switch to the offline graph for the full route.
        </p>
      )}
      <p className="text-xs muted mt-2">
        Approximate pins. Dashed links are simulated connections, unsuitable for navigation. S marks
        the base.
      </p>
    </>
  )
}

import { ticket, count, shift } from '../ai/options'
import type { Trip } from '../ai/planner'
import { destinations } from '../ai/graph'
import { clock, duration, money, selectionReason } from '../common'

// The browser prints all days, independently of the selected dashboard tab or theme.
export function TripPrint({ trip }: { trip: Trip }) {
  const { city, base, pace, budget, interests } = trip.settings
  const { starts, attractions } = destinations[city]
  return (
    <article className="trip-print">
      <div className="brand">
        <img src="/mark.svg" width="24" alt="" />
        TripMind AI
      </div>
      <h1>{trip.title || city + ' itinerary'}</h1>
      <p className="muted mt-2">
        {city} · {count(trip.settings)} traveller(s){' '}
        {trip.settings.start && ' · ' + trip.settings.start + ' – ' + trip.settings.end}
      </p>
      <p>
        {trip.days.length} {trip.days.length === 1 ? 'day' : 'days'} · {pace} pace ·{' '}
        {interests.join(' · ')}
      </p>
      <p>
        Base · {trip.settings.lodging?.name ?? starts[base].name} &nbsp; | &nbsp; Travel ·{' '}
        {trip.km.toFixed(1)} km in {duration(trip.travelMinutes)}
      </p>
      <div className="print-totals">
        <strong>
          Budget {money(budget)} &nbsp; · &nbsp; Estimated spend {money(trip.spent)} &nbsp; · &nbsp;
          Remaining {money(budget - trip.spent)}
        </strong>
        <p>
          {Object.entries(trip.costs)
            .map(([key, value]) => key + ' ' + money(value))
            .join('   ·   ')}
        </p>
      </div>
      <p>
        {trip.settings.diet} {trip.settings.access && ' · Confirm step-free access.'} · Recorded
        expenses ₹{trip.actual?.reduce((s, e) => s + e.amount, 0) ?? 0}
      </p>
      {trip.warning && <p>{trip.warning}</p>}
      {trip.days.map((day, i) => (
        <section key={i}>
          <h2>
            Day {i + 1} {trip.settings.start && shift(trip.settings.start, i)}{' '}
            <span>
              {day.visits.length
                ? duration(day.minutes) +
                  ' including travel · ' +
                  money(day.expense) +
                  ' travel and entry'
                : 'Free day'}
            </span>
          </h2>
          {day.visits.length > 0 && (
            <>
              <p>9:00 AM · Depart from {trip.settings.lodging?.name ?? starts[base].name}</p>
              {day.visits.map(({ node, arrival, departure, leg }) => {
                const a = attractions[node - 1]
                return (
                  <div className="print-stop" key={node}>
                    <div>
                      <strong>
                        {clock(arrival)} – {clock(departure)}
                      </strong>
                      <p>Travel · {leg.km.toFixed(1)} km</p>
                      <p>
                        {duration(leg.minutes)} · {money(leg.fare)}
                      </p>
                    </div>
                    <div>
                      <h3>
                        {a.name}{' '}
                        <span>
                          {' '}
                          · {duration(a.minutes)} ·{' '}
                          {money(ticket(trip.settings, a.fee)) + ' est. group entry'}
                        </span>
                      </h3>
                      <p>{selectionReason(trip.settings, a, leg)}</p>
                    </div>
                  </div>
                )
              })}
              <p>
                {clock(day.minutes)} · Return to {trip.settings.lodging?.name ?? starts[base].name}{' '}
                · {day.back.km.toFixed(1)} km · {duration(day.back.minutes)} ·{' '}
                {money(day.back.fare)}
              </p>
            </>
          )}
        </section>
      ))}
      <p className="print-note">
        Simulated routes and estimated costs for the group. Intercity time excluded. Check local
        prices and opening times before travelling.
      </p>
    </article>
  )
}

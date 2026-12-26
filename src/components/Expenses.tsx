import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { count, rates, transferCost, unitCount, type Rates } from '../ai/options'
import { accounts, categories } from '../ai/expenses'
import { orderOf, recalculate } from '../ai/planner'
import { money } from '../common'
import type { Tools } from './Editor'
const labels = {
  meal: 'Meals / person / day (₹)',
  room: 'Room / night (₹)',
  km: 'Ride rate / km (₹)',
  entry: 'Entry fee multiplier (%)',
  transfer: 'Return fare / person (₹)',
}
export default function Expenses({ trip, update }: Tools) {
  const p = trip.settings,
    n = count(p),
    actual = trip.actual ?? [],
    { people, paid, remaining } = accounts(trip)
  const [error, warn] = useState('')
  return (
    <div className="panel text-sm space-y-4">
      <h3>Trip expenses</h3>
      <p className="muted">
        {n} {n === 1 ? 'traveller' : 'travellers'} ·{' '}
        {p.days === 1
          ? 'Day trip'
          : unitCount(p) + (p.perBed ? ' beds per night' : ' rooms per night')}{' '}
        · {p.transport ?? 'Local cab'} · {money(transferCost(p))} in return fares
      </p>
      <div className="expense-grid">
        <strong>Group</strong>
        <strong>Planned</strong>
        <strong>Actual</strong>
        {categories.map((k) => (
          <div key={k} className="contents">
            <span>{k}</span>
            <span>{money(trip.costs[k])}</span>
            <span>
              {money(actual.filter((e) => e.category === k).reduce((s, e) => s + e.amount, 0))}
            </span>
          </div>
        ))}
        <strong>Total</strong>
        <strong>{money(trip.spent)}</strong>
        <strong>{money(paid)}</strong>
        {people.map((row, i) => (
          <div key={i} className="contents">
            <span>Person {i + 1}</span>
            <span>{money(row.planned)}</span>
            <span>{money(row.actual)}</span>
          </div>
        ))}
      </div>
      <p className={remaining < 0 ? 'notice' : 'accent'}>
        {money(remaining)} left after actual spending · {money(Math.abs(paid - trip.spent))}{' '}
        {paid > trip.spent ? 'above' : 'below'} plan
      </p>
      <details>
        <summary>Edit estimates</summary>
        <form
          className="space-y-3 mt-3"
          key={JSON.stringify(p.rates)}
          onSubmit={(e) => {
            e.preventDefault()
            const next = {
              ...p.rates,
              ...Object.fromEntries(
                [...new FormData(e.currentTarget)].map(([k, v]) => [k, Number(v)]),
              ),
            }
            try {
              update(recalculate(trip, orderOf(trip), { ...p, rates: next }))
              warn('Estimates updated.')
            } catch (e) {
              warn((e as Error).message)
            }
          }}
        >
          {(Object.keys(labels) as (keyof Rates)[])
            .filter(
              (k) =>
                !(
                  (k === 'room' && p.stayTotal !== undefined) ||
                  (k === 'transfer' && p.roundTrip !== undefined)
                ),
            )
            .map((k) => (
              <label key={k}>
                {k === 'room' && p.perBed ? 'Bed / night (₹)' : labels[k]}
                <input
                  type="number"
                  min={0}
                  max={1000000}
                  name={k}
                  defaultValue={rates(p)[k]}
                  required
                />
              </label>
            ))}
          <p className="muted">
            Booked totals can be changed in Recommended stays and Getting there. The ride rate
            applies per vehicle or transit passenger. Per-stop access costs still apply.
          </p>
          <button className="btn">Update estimates</button>
          {error && (
            <p role="status" className="notice">
              {error}
            </p>
          )}
        </form>
      </details>
      <details>
        <summary>Record actual spending ({actual.length})</summary>
        <form
          className="space-y-3 my-3"
          onSubmit={(e) => {
            e.preventDefault()
            const f = new FormData(e.currentTarget)
            update({
              ...trip,
              actual: [
                ...actual,
                {
                  amount: Number(f.get('amount')),
                  category: f.get('category') as (typeof categories)[number],
                  note: String(f.get('note')).trim(),
                  person: Number(f.get('person')),
                },
              ],
            })
            e.currentTarget.reset()
          }}
        >
          <label>
            Category
            <select name="category">
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Amount (₹)
            <input required name="amount" type="number" min={1} max={10000000} />
          </label>
          <label>
            For
            <select name="person">
              <option value="0">Everyone · split evenly</option>
              {people.map((_, i) => (
                <option value={i + 1} key={i}>
                  Person {i + 1}
                </option>
              ))}
            </select>
          </label>
          <label>
            Note
            <input name="note" maxLength={100} placeholder="e.g. Lunch" />
          </label>
          <button className="btn primary">Add expense</button>
        </form>
        {actual.map((e, i) => (
          <div className="line-top flex justify-between gap-2 mb-2" key={i}>
            <span>
              {e.category} · {e.person ? 'Person ' + e.person : 'Shared'} · {e.note}{' '}
              {money(e.amount)}
            </span>
            <button
              aria-label={'Delete expense ' + (i + 1)}
              onClick={() => update({ ...trip, actual: actual.filter((_, j) => i !== j) })}
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </details>
    </div>
  )
}

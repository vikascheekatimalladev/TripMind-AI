import { useState } from 'react'
import { ArrowDown, ArrowUp, GripVertical, Lock, LockOpen, Trash2, Route } from 'lucide-react'
import { destinations } from '../ai/graph'
import { optimize, orderOf, recalculate, type Trip } from '../ai/planner'
export type Tools = { trip: Trip; update: (next: Trip) => void }
export function Editor({ trip, update, index }: Tools & { index: number }) {
  const p = trip.settings,
    order = orderOf(trip),
    day = order[index],
    must = p.must ?? []
  const attractions = destinations[p.city].attractions
  const ids = attractions
    .map((_, i) => i + 1)
    .filter((id) => !order.flat().includes(id) && !p.exclude?.includes(id))
  const [message, set] = useState<{ text: string }>({ text: '' })
  function apply(change: () => Trip) {
    try {
      const next = change()
      update(next)
      set({
        text:
          next === trip
            ? 'Each day already has a shortest feasible order.'
            : 'Updated routes, costs and schedules.',
      })
    } catch (e) {
      set({ text: (e as Error).message })
    }
  }
  function move(i: number, j: number) {
    if (!Number.isInteger(i) || i < 0 || i >= day.length || j === i) return
    day.splice(j, 0, ...day.splice(i, 1))
    apply(() => recalculate(trip, order))
  }
  const options = ids.map((id) => (
    <option value={id} key={id}>
      {attractions[id - 1].name}
    </option>
  ))
  return (
    <details className="edit-stops mb-5">
      <summary>Edit stops · Day {index + 1}</summary>
      <p className="muted text-sm my-3">
        Drag to reorder or use the arrows. Locks require a visit but allow changes to its time or
        day.
      </p>
      {day.map((id, i) => {
        const locked = must.includes(id),
          name = attractions[id - 1].name
        return (
          <div
            className="line-top mb-3"
            key={id}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              const from = e.dataTransfer.getData('application/x-tripmind')
              if (from) move(+from, i)
            }}
          >
            <div className="flex items-center gap-2 flex-wrap text-sm">
              <strong
                draggable
                onDragStart={(e) => e.dataTransfer.setData('application/x-tripmind', String(i))}
                className="flex items-center cursor-grab gap-1 mr-auto"
              >
                <GripVertical size={16} />
                {name}
              </strong>
              <button title="Move up" disabled={!i} onClick={() => move(i, i - 1)}>
                <ArrowUp size={17} />
              </button>
              <button
                title="Move down"
                disabled={i === day.length - 1}
                onClick={() => move(i, i + 1)}
              >
                <ArrowDown size={17} />
              </button>
              <button
                className="accent"
                title={locked ? 'Unlock' : 'Lock'}
                onClick={() =>
                  apply(() =>
                    recalculate(trip, order, {
                      ...p,
                      must: locked ? must.filter((n) => n !== id) : must.concat(id),
                    }),
                  )
                }
              >
                {locked ? <Lock size={17} /> : <LockOpen size={17} />}
              </button>
              <button
                title="Remove"
                disabled={locked}
                onClick={() => {
                  day.splice(i, 1)
                  apply(() => recalculate(trip, order))
                }}
              >
                <Trash2 size={17} />
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-2 mt-2">
              {order.length > 1 && (
                <select
                  className="compact"
                  aria-label={'Move ' + name}
                  value=""
                  onChange={(e) => {
                    order[+e.target.value].push(...day.splice(i, 1))
                    apply(() => recalculate(trip, order))
                  }}
                >
                  <option value="" disabled>
                    Move to day…
                  </option>
                  {order.map(
                    (_, d) =>
                      d !== index && (
                        <option value={d} key={d}>
                          Day {d + 1}
                        </option>
                      ),
                  )}
                </select>
              )}
              {!locked && ids.length > 0 && (
                <select
                  aria-label={'Replace ' + name}
                  className="compact"
                  value=""
                  onChange={(e) => {
                    day[i] = +e.target.value
                    apply(() => recalculate(trip, order))
                  }}
                >
                  <option value="" disabled>
                    Replace with…
                  </option>
                  {options}
                </select>
              )}
            </div>
          </div>
        )
      })}
      {ids.length > 0 && (
        <select
          aria-label="Add attraction"
          value=""
          onChange={(e) => {
            day.push(+e.target.value)
            apply(() => recalculate(trip, order))
          }}
        >
          <option value="" disabled>
            Add attraction…
          </option>
          {options}
        </select>
      )}
      <button className="btn mt-3" onClick={() => apply(() => optimize(trip))}>
        <Route size={16} />
        Reoptimize all days
      </button>
      {message.text && (
        <p role="status" className="notice text-sm mt-3">
          {message.text}
        </p>
      )}
    </details>
  )
}

import assert from 'node:assert/strict'
import test from 'node:test'
import { dateRange, fixedCosts, shift, tripDates, validateOptions } from '../src/ai/options.ts'

test('December 27–29 is three days with two nights of accommodation', () => {
  const dates = tripDates('2026-12-27', 3)
  assert.equal(dates.end, '2026-12-29')
  assert.equal(dateRange(dates.start, dates.end), 3)
  assert.equal(fixedCosts({ ...dates, city: 'Goa', rates: { room: 900 } }).Stay, 1800)
})

test('every duration round-trips across year, leap day and DST boundaries', () => {
  for (const start of ['2026-12-27', '2028-02-28', '2026-03-07', '2026-10-31']) {
    for (let days = 1; days <= 7; days++) {
      const dates = tripDates(start, days)
      assert.equal(dateRange(start, dates.end), days)
      assert.equal(shift(dates.end, 1 - days), start)
      validateOptions(dates)
    }
  }
  assert.equal(tripDates('2028-02-28', 2).end, '2028-02-29')
  assert.equal(tripDates('2026-12-27', 7).end, '2027-01-02')
})

test('editing the end date keeps the start, clearing dates keeps duration', () => {
  const start = '2026-12-27'
  const days = dateRange(start, start)
  assert.deepEqual(tripDates(start, days), { start, days: 1, end: start })
  for (const empty of ['', undefined]) {
    assert.deepEqual(tripDates(empty, 5), { start: undefined, end: undefined, days: 5 })
  }
})

test('rejects reversed, oversized, incomplete, malformed and mismatched trips', () => {
  const start = '2026-12-27'
  for (const end of ['2026-12-26', '2027-01-03', '', '2026-12-27T12:00:00Z']) {
    assert.throws(() => dateRange(start, end))
  }
  for (const days of [0, 8, 1.5, NaN]) assert.throws(() => tripDates(start, days))
  for (const date of [
    '2026-02-29',
    '2026-04-31',
    '2026-13-01',
    '2026-1-01',
    '9999-12-31',
    '1899-12-31',
  ]) {
    assert.throws(() => tripDates(date, 2))
  }
  assert.equal(tripDates('9998-12-31', 7).end, '9999-01-06')
  assert.throws(() => validateOptions({ start, days: 3 }))
  assert.throws(() => validateOptions({ start, end: '2026-12-29', days: 2 }))
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { editionUrl } from '../src/edition.ts'

test('edition links use public HTTP(S) addresses without forwarding trip data', () => {
  const current = new URL('https://planner.example/?private=1#trip/abc')
  const target = 'https://lite.example/travel/'
  assert.equal(editionUrl(' ' + target + ' ', current, 'Lite'), target)
  for (const url of [undefined, '', 'invalid', 'javascript:alert(1)', 'https://me:secret@host.test/'])
    assert.equal(editionUrl(url, current, 'Lite'), undefined)
})

test('local switches pair development and preview ports and omit the current path', () => {
  for (const [from, to, target] of [
    [5173, 5174, 'Lite'],
    [5174, 5173, 'Cinematic'],
    [4173, 4174, 'Lite'],
    [4174, 4173, 'Cinematic'],
  ]) {
    const current = new URL('http://127.0.0.1:' + from + '/#trip/abc')
    assert.equal(editionUrl('', current, target), 'http://127.0.0.1:' + to + '/')
  }
})

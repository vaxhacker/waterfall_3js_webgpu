import assert from 'node:assert/strict'
import { test } from 'node:test'
import { catalog, deviceStories, findDevices, indexDevices } from './midi/workstation.mjs'

// The Waterfall Co. catalog is prose, and nobody notices when a device has
// none. These are the house rules at the top of device-stories.ts.

/** Waterfall Avenue and DRUMWELT are on other branches. Their stories came first.
 * Take a key off this list once the catalog has it. */
const onTheWay = ['strip:Avenue', 'chain:legowelt']
/** Tags that say how a device is wired, not what it sounds like or does. */
const wiring = new Set(['generator', 'gated'])

const words = text => text.trim().split(/\s+/)
/** The first four words, without case or punctuation. */
const opening = text => words(text.toLowerCase().replaceAll(/[^\p{L}\p{N}\s]/gu, '')).slice(0, 4).join(' ')

test('every device has a story of its own, and every story a device', () => {
  const rows = catalog()
  const keys = new Set(rows.map(row => row.key))
  assert.deepEqual(rows.filter(row => !row.story).map(row => row.key), [], 'write these in device-stories.ts')
  for (const { key, story } of rows) assert.equal(story, deviceStories[key], key)
  assert.deepEqual(Object.keys(deviceStories).filter(key => !keys.has(key) && !onTheWay.includes(key)), [], 'no such device')

  const openings = new Map()
  for (const [key, story] of Object.entries(deviceStories)) {
    // Long enough to be a story, short enough to stand beside its picture.
    const { length } = words(story)
    assert.ok(length >= 25 && length <= 65, `${key} has ${length} words`)
    assert.ok(!story.includes('!'), key + ' raises its voice')
    const start = opening(story)
    assert.equal(openings.get(start), undefined, `${key} opens with "${start}" too`)
    openings.set(start, key)
  }
})

test('every device has two tags that say what it is good for', () => {
  const thin = catalog().filter(({ tags }) => tags.filter(tag => !wiring.has(tag)).length < 2)
  assert.deepEqual(thin.map(row => row.key), [], 'add tags in device-tags.ts')
})

test('the search does not read the stories', () => {
  // Words that only the stories use. People look for a sound, not for an aunt.
  const index = indexDevices(catalog())
  const told = Object.values(deviceStories).join(' ')
  for (const query of ['grandmother', 'pancakes', 'theodolite']) {
    assert.ok(told.includes(query), query + ' is in no story any more. Pick another word for this test.')
    const { rows } = findDevices(index, { query, tags: new Set(), place: 'all' }, { favorites: new Set(), recent: [] })
    assert.deepEqual(rows.map(row => row.key), [], query)
  }
})

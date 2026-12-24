// Every setting is taken once, spread over every transition and every moment of it.
// ROUNDS=45 node --test tests/drivers-sweep.test.mjs takes each one at each moment of each transition.
// The tour must play on, keep what it was given, and have all of its own values again two stops later.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { launch, load, trial } from './driven-app.mjs'

const { ROUNDS = '1', FROM = '0' } = process.env
const m = await load()
const { controls, choices, switches, defaults } = m
const windows = new Set(m.appearanceKeys)
/** What goes along into the next scene of a blend. */
const lasts = (key) => windows.has(key) || (key in controls && m.assignable(key))
// These bring others along, or belong to the person and not to the tour.
const apart = new Set(['theme', 'liquid', 'path', 'riverLinked', 'worksEnabled', 'fire', 'audioLevel', 'quality', 'hdr', 'size', ...m.macroKeys])
const keys = [...Object.keys(controls), ...Object.keys(choices), ...Object.keys(switches)].filter((key) => !apart.has(key) && key in defaults)

function other(key, now) {
  if (key in choices) return choices[key][1].find((option) => option !== now)
  if (key in switches) return !now
  const [, min, max] = controls[key]
  return now > (min + max) / 2 ? min : max
}
const modes = ['Match', 'Cut', 'Fade', 'Bitshift', 'Ring mod', 'Iris', 'Wipe', 'Soft morph', 'Cascade morph']
// Seconds into a tour whose stops last 1 s with 2 s on either side of the middle.
const moments = { 'the hold': 0.5, 'the first frame': 1.05, 'just before the middle': 2.9, 'just after the middle': 3.05, 'the last frame': 4.95 }

test('every setting can be taken at any moment of any transition', () => {
  const runs = modes.flatMap((mode) => Object.entries(moments).map(([name, seconds]) => ({ mode, name, seconds })))
  const size = Math.ceil(keys.length / runs.length), wrong = []
  for (let round = Number(FROM); round < Number(FROM) + Number(ROUNDS); round++) runs.forEach(({ mode, name, seconds }, i) => {
    const part = (i + round) % runs.length, mine = keys.slice(part * size, (part + 1) * size)
    const app = launch(m, { tour: trial(m, { mode, hold: 1, out: mode === 'Cut' ? 0 : 2, back: mode === 'Cut' ? 0 : 2 }) })
    app.run(mode === 'Cut' ? Math.min(seconds, 0.5) : seconds)
    const patch = Object.fromEntries(mine.map((key) => [key, other(key, app.base[key])])), { tour, track: { active } } = app
    app.tune(patch)
    const at = `${mode}, ${name}`
    if (app.tour !== tour || app.track.active !== active) {
      wrong.push(`${at}: the tour did not play on`)
      return
    }
    for (const key of mine) if (app.base[key] !== patch[key]) wrong.push(`${at}: ${key} was set to ${patch[key]} and is ${app.base[key]}`)
    app.run(0.05)
    // On the last frame the next scene arrives.
    if (app.tour === tour) for (const key of mine)
      if ((name !== 'the last frame' || lasts(key)) && app.base[key] !== patch[key]) wrong.push(`${at}: ${key} left ${patch[key]} for ${app.base[key]} by itself`)
    for (let n = 0; n < 400 && !(app.tour?.position === 2 && !app.track.active); n++) app.run(0.05)
    const { settings } = app.tour.current
    for (const key of mine) if (app.base[key] !== settings[key]) wrong.push(`${at}: two stops later ${key} is ${app.base[key]}, not ${settings[key]}`)
  })
  assert.deepEqual(wrong.slice(0, 40), [], `${wrong.length} faults in ${keys.length} settings`)
})

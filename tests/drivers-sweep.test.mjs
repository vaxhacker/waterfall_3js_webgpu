// Every setting is taken once, spread over every transition and every moment of it.
// ROUNDS=45 node --test tests/drivers-sweep.test.mjs takes each one at each moment of each transition.
// The tour must play on, keep what it was given, and have all of its own values again two stops later.
// What brings other settings along is tried by itself, beside a second app that gets the same tour and nothing else.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { launch, load, trial } from './driven-app.mjs'

const { ROUNDS = '1', FROM = '0' } = process.env
const m = await load()
const { controls, choices, switches, defaults, slides: { goesAlong: lasts } } = m
// These bring others along, see below, or belong to the person and not to the tour.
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

const another = (key, now, i) => { const rest = choices[key][1].filter((option) => option !== now); return rest[i % rest.length] }
const bringing = {
  'a liquid': (app, i) => app.tune({ liquid: another('liquid', app.base.liquid, i) }),
  'a liquid with its values': (app) => app.tune(m.withLiquid('Sand')),
  'a ready-made syrup': (app) => app.tune({ ...m.withLiquid('Maple syrup'), temperature: 4, viscosity: 3200, syrupResistance: 40 }),
  'a camera path': (app, i) => app.tune({ path: another('path', app.base.path, i) }),
  'a ready-made shot': (app) => app.tune({ path: 'Dolly', drift: 0.25, push: 0.31, intro: 0, breath: 0 }),
  'a river let go': (app) => app.tune({ riverLinked: false }),
  Home: (app) => { app.click(); app.shell.home(); app.update() },
  'a theme': (app, i) => app.tune({ theme: another('theme', app.base.theme, i) }),
}

// Probed: water as thick as magma in the next scene, for as long as it lasted.
test('what comes with a choice stays in the scene of the choice, and a theme goes on in its own colors', async () => {
  const twin = await load(process.cwd(), 'twin'), wrong = []
  const { lfoClock, ...rest } = defaults
  const river = { riverEnabled: true, riverLinked: true }
  let n = Number(FROM), changed = 0
  for (let round = 0; round < Number(ROUNDS); round++)
    for (const mode of ['Soft morph', 'Cascade morph', 'Match', 'Fade']) for (const [name, seconds] of Object.entries(moments).slice(1, 3)) for (const [what, choose] of Object.entries(bringing)) {
      const [app, other] = [m, twin].map((copy) => launch(copy, { tour: trial(copy, { mode, hold: 1, more: river }) }))
      const both = (count) => { for (let i = 0; i < count; i++) { app.frame(); other.frame() } }
      both(Math.round(seconds / 0.05))
      const before = app.base, at = `${what} in a ${mode}, ${name}`
      choose(app, n++)
      if (Object.keys(rest).some((key) => app.base[key] !== before[key])) changed++
      for (let i = 0; i < 200 && !(app.tour?.position === 1 && !app.track.active); i++) both(1)
      if (app.tour?.position !== 1 || other.tour.position !== 1) { wrong.push(`${at}: the tour did not play on`); continue }
      const kept = what === 'a theme' && mode !== 'Fade' ? m.palette(another('theme', before.theme, n - 1)) : {}
      for (const key of Object.keys(rest)) {
        const due = key in kept ? kept[key] : other.base[key]
        if (JSON.stringify(app.base[key]) !== JSON.stringify(due)) wrong.push(`${at}: ${key} is ${JSON.stringify(app.base[key])?.slice(0, 60)} in the next scene, not ${JSON.stringify(due)?.slice(0, 60)}`)
      }
    }
  assert.deepEqual(wrong.slice(0, 40), [], `${wrong.length} faults`)
  assert.ok(changed > 40, `${changed} of these changed the scene they were made in`)
})

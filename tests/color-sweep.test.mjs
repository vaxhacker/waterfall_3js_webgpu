import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './src/sim/color-sweep'
      export * from './src/sim/sweep-players'
      export { liveSettings } from './src/sim/modulation'
      export { Sidechain } from './src/sim/sidechain'
      export { Simulation } from './src/sim/dynamics'
      export { defaults, preset, presets } from './src/sim/settings'
      export { compactTour, cueSettings, parseTour, tourEntry, tours } from './src/sim/tours'
      export { validateSettings } from './src/sim/config'
      export { kotoPitch } from './src/sim/sankyoku-rhythm'
      export { mixKey } from './src/sim/mixer'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.webp': 'dataurl' },
  platform: 'node',
  bundle: true,
  format: 'esm',
  write: false,
  target: 'es2022',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const { colorLane, sweepSettings: { defaults: sweep } } = m
const red = [220, 40, 30], yellow = [240, 210, 40], green = [40, 170, 60], blue = [40, 90, 220], black = [4, 4, 5], white = [240, 240, 240]

/** A picture of upright stripes. */
function striped(...stripes) {
  const pixels = new Uint8Array(4 * m.mosaicWidth * m.mosaicHeight)
  for (let i = 0; i < pixels.length; i += 4) {
    const x = (i / 4) % m.mosaicWidth
    pixels.set([...stripes[Math.floor(x / m.mosaicWidth * stripes.length)], 255], i)
  }
  return pixels
}
function seeing(...stripes) {
  const picture = new m.PictureColors()
  picture.receive(striped(...stripes))
  return picture
}

test('the line crosses the picture in time with the music', () => {
  assert.deepEqual([0, 8, 16, 24, 32].map((tick) => m.sweepPosition(sweep, tick)), [0, .25, .5, .75, 0])
  assert.deepEqual([0, 8, 31.5].map((tick) => m.sweepPosition({ ...sweep, sweepPath: 'Right to left' }, tick)), [1, .75, 1 - 31.5 / 32])
  assert.deepEqual([8, 32, 40, 64].map((tick) => m.sweepPosition({ ...sweep, sweepPath: 'There and back' }, tick)), [.25, 1, .75, 0])
})

test('nothing sounds before a picture arrives', () => {
  for (const id of Object.values(colorLane)) assert.equal(m.colorSignal(sweep, 4, id, new m.PictureColors()), 0)
  for (const id of Object.values(colorLane)) assert.equal(m.colorSignal(sweep, 4, id), 0)
})

test('light, strength and warmth follow the color under the line', () => {
  const picture = seeing(black, white, red, blue)
  const at = (id, stripe) => m.colorSignal(sweep, 32 * (stripe + .5) / 4, id, picture)
  assert.ok(at(colorLane.light, 0) < .02)
  assert.ok(at(colorLane.light, 1) > .95)
  assert.ok(at(colorLane.strength, 1) < .05 && at(colorLane.strength, 2) > .9)
  assert.ok(at(colorLane.warmth, 2) > .8 && at(colorLane.warmth, 3) < .2)
})

test('each new color strikes once, a flat one rests, and the dark is silent', () => {
  const strikes = (...stripes) => {
    const picture = seeing(...stripes), found = []
    let quiet = true
    for (let tick = 0; tick < 32; tick += .05) {
      const value = m.colorSignal(sweep, tick, colorLane.change, picture)
      if (quiet && value > .03) found.push(Math.floor(tick / 2))
      quiet = value <= .01 || (quiet && value <= .03)
    }
    return found
  }
  assert.deepEqual(strikes(red, yellow, green, blue), [0, 4, 8, 12])
  // One note in a pass still says where the line begins.
  assert.deepEqual(strikes(green), [0])
  assert.deepEqual(strikes(black), [])
})

test('a wheel gives every color its note, and brighter ones the upper octave', () => {
  const tone = (rgb) => seeing(rgb).at(sweep, .5)
  const notes = (wheel) => [red, yellow, green, blue].map((rgb) => m.noteOf(wheel, tone(rgb)) % 12)
  assert.deepEqual(notes('Rainbow'), [0, 2, 4, 7])
  assert.deepEqual(notes('Scriabin'), [0, 2, 9, 6])
  assert.deepEqual(notes('Five tones'), [7, 0, 4, 4])
  assert.ok(m.noteOf('Rainbow', tone(yellow)) >= 12 && m.noteOf('Rainbow', tone([60, 20, 18])) < 12)
  for (const wheel of m.sweepWheels)
    for (let i = 0; i < 4096; i++) {
      const note = m.noteOf(wheel, tone([(i & 15) * 17, (i >> 4 & 15) * 17, (i >> 8) * 17]))
      assert.ok(Number.isInteger(note) && note >= 0 && note < m.octaves)
    }
})

test('a step keeps its color, even when the picture changes under it', () => {
  const picture = seeing(red)
  const before = picture.beat(sweep, 4)
  picture.receive(striped(blue))
  assert.equal(picture.beat(sweep, 5).note, before.note)
  assert.notEqual(picture.beat(sweep, 6).note, before.note)
})

test('the picture is only read while something follows it', () => {
  assert.equal(m.presets.filter((_, i) => m.followsColor(m.preset(i))).length, 0)
  const s = { ...m.defaults, ...m.choosePlayer(m.defaults, 'steel') }
  assert.ok(m.followsColor(s))
  assert.ok(!m.followsColor({ ...s, ...m.choosePlayer(s, undefined) }))
})

test('an instrument takes its notes from the colors and gives everything back', () => {
  const start = m.preset(0)
  for (const { id, level, links, wake } of m.sweepPlayers) {
    const s = { ...start, ...m.choosePlayer(start, id) }
    assert.equal(m.playerOf(s).id, id)
    assert.ok(s[level] > 0)
    assert.deepEqual(m.validateSettings(JSON.parse(JSON.stringify(s))).chainLanes, s.chainLanes)
    const off = { ...s, ...m.choosePlayer(s, undefined) }
    assert.equal(m.playerOf(off), undefined)
    for (const { to } of links) assert.equal(off.routes[to] ?? 0, start.routes[to] ?? 0)
    if (!start[level]) for (const key in start) if (typeof start[key] === 'number') assert.equal(off[key], key in wake && key !== level ? m.defaults[key] : start[key], key)
  }
})

test('Off also clears up after a link that was taken away by hand', () => {
  const s = { ...m.defaults, ...m.choosePlayer(m.defaults, 'steel') }
  const { audioSteelNote: _, ...routes } = s.routes
  const cut = { ...s, routes }
  assert.ok(!m.followsColor({ ...cut, ...m.choosePlayer(cut, undefined) }))
})

test('a picture setting cannot follow the colors of the picture', () => {
  const s = { ...m.defaults, routes: { exposure: 16 }, chainLanes: { exposure: colorLane.light }, routeAmounts: { exposure: { 16: 1 } } }
  const chain = new m.Sidechain(() => undefined)
  chain.picture.receive(striped(white))
  assert.equal(m.liveSettings(s, new m.Simulation(), chain).exposure, s.exposure)
  assert.ok(!m.followsColor(s))
})

test('a slow line strikes in every color of a soft rainbow', () => {
  const hue = (h) => [0, 8, 4].map((n) => { const k = (n + h / 30) % 12; return Math.round(255 * (.5 - .4 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))) })
  const picture = seeing(...Array.from({ length: 64 }, (_, i) => hue(270 * i / 63)))
  for (const sweepBars of [1, 2, 4, 8]) {
    const s = { ...sweep, sweepBars }, crossed = new Set(), heard = new Set()
    for (let step = 0; step < 8 * sweepBars; step++) {
      const { hit, tone } = picture.beat(s, 2 * step)
      const { name } = m.spokeOf('Rainbow', tone)
      crossed.add(name)
      if (hit) heard.add(name)
    }
    assert.deepEqual(heard, crossed, `${sweepBars} bars`)
    // Eight steps in one bar can pass over a narrow color.
    assert.ok(crossed.size >= (sweepBars > 1 ? 5 : 4), `${sweepBars} bars`)
  }
})

test('a link that somebody made to the same dial stays theirs', () => {
  const own = { ...m.defaults, audioSteel: 40, routes: { audioSteelMallet: 16 | 2 }, chainLanes: { audioSteelMallet: 1 }, routeAmounts: { audioSteelMallet: { 16: .7, 2: .3 } } }
  const s = { ...own, ...m.choosePlayer(own, 'steel') }
  assert.equal(s.chainLanes.audioSteelMallet, 1)
  assert.equal(s.audioSteel, 40)
  const off = { ...s, ...m.choosePlayer(s, undefined) }
  assert.deepEqual([off.routes.audioSteelMallet, off.routeAmounts.audioSteelMallet, off.audioSteel], [18, { 16: .7, 2: .3 }, 40])
})

test('the note and the strike arrive at the dials', () => {
  const s = { ...m.defaults, ...m.choosePlayer(m.defaults, 'steel') }
  const sim = new m.Simulation(), chain = new m.Sidechain(() => undefined)
  chain.picture.receive(striped(blue))
  const live = m.liveSettings(s, sim, chain)
  assert.equal(Math.round(live.audioSteelNote), chain.picture.beat(s, 0).note)
  assert.ok(live.audioSteelStrike > 50)
})

test('the wheel names what the koto really plays', () => {
  const s = { ...m.defaults, ...m.choosePlayer(m.defaults, 'koto') }
  const strings = m.wheels.Rainbow.spokes.map(({ note }) => note).map((note) => m.pitchOf(s, note))
  assert.deepEqual(strings, [1, 2, 3, 4, 5].map((string) => m.kotoPitch(s.audioRoot, s.audioSankyokuTuning, string)))
})

test('the color wheel tour goes once round the keys and plays every stop from its colors', () => {
  const tour = m.tours.find(({ name }) => name === 'Once Around the Color Wheel')
  assert.equal(tour.cues.length, 12)
  assert.equal(new Set(tour.cues.map(({ scene }) => scene)).size, 12)
  const settings = tour.cues.map((cue) => m.cueSettings(cue, m.defaults))
  const key = (hz) => ((Math.round(12 * Math.log2(hz / 130.81)) % 12) + 12) % 12
  assert.deepEqual(settings.map(({ audioRoot }) => key(audioRoot)), Array.from({ length: 12 }, (_, i) => 7 * i % 12))
  for (const s of settings) {
    assert.ok(m.playerOf(s))
    assert.equal(s[m.mixKey('Falls', 'Mute')], 0)
    assert.equal(s[m.mixKey('Synth', 'Mute')], 1)
  }
  const again = m.parseTour(JSON.stringify(m.tourEntry(tour)))
  assert.deepEqual(again.cues.map((cue) => m.playerOf(cue.settings).id), settings.map((s) => m.playerOf(s).id))
})

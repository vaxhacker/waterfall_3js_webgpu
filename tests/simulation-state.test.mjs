import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

// Everything that a running scene remembers has to start anew with the next
// one, go along into a photo, and go into a file unless there is a reason not
// to. These tests look at the fields of a real simulation, so a new one that is
// forgotten somewhere fails here instead of getting lost quietly.
const { outputFiles } = await build({
  stdin: {
    contents: `
      export { Vector3 } from 'three'
      export { shareURL, readShare } from './src/simulation/scenes/sharing/share'
      export { sceneJSON, restoreScene } from './src/simulation/scenes/sharing/config'
      export { defaults, presets } from './src/simulation/settings/settings'
      export { CameraRig } from './src/simulation/camera/camera'
      export { Simulation } from './src/simulation/core/dynamics'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary' },
  bundle: true,
  target: 'es2022',
  write: false,
  platform: 'node',
  format: 'esm',
})
const m = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)
const { Simulation, Vector3 } = m

/** Fields that are neither a part nor emptied and copied, and why. */
const exceptions = {
  savedParts: 'the list itself',
  parts: 'the list itself',
  rings: 'the numbers of the wakes again',
  shed: 'a function',
  paused: 'a photo runs on while the scene stands still, and a new scene starts in the same way',
  terrain: 'comes from outside and is only read',
  waterInput: 'comes from outside, and a photo makes no sound',
  ventData: 'worked out from the clock before each picture',
  floor: 'has room to calculate in, so only what a file holds of it is compared',
}
/** What a file leaves out, and why. */
const notInFiles = {
  swell: 'the waves of a scene that is opened start anew',
  motes: 'and so do its particles in the air',
  paces: 'the speeds come from settings and a new visit starts with no phase offsets',
  boils: 'vent phases also start with the scene clock',
  patterns: 'coverage and strikes come from GPU measurements of this particular surface',
  surges: 'over after a few seconds, like drops in the air',
  riverWakes: 'over after a few seconds',
  impacts: 'on their way to the solver, whose waves are not saved either',
  pourAt: 'somebody is holding the button',
  roofAge: 'the crews on the roof start over',
  roofShift: 'the crews on the roof start over',
}
/** What a link leaves out, because it would get too long. */
const onlyInFiles = ['skips', 'skipSchedule', 'quench', 'drumFires', 'wakes', 'bodies', 'hearth']

const everything = {
  ...m.defaults,
  region: 'Power station',
  roofWorkers: 2,
  roofInterval: 30,
  riverEnabled: true,
  dyeEnabled: true,
  dyeDose: 1,
  dyeFeed: 'Continuous',
  weather: 'Rain',
  fire: true,
  barrelCount: 4,
  barrelFlame: 1,
  oreForge: 1,
  tideWheel: 1.5,
  tideDrive: 8,
  orbCount: 5,
  orbContact: 1,
  orbDrip: 3,
  autoSkip: true,
  skipInterval: 0.5,
  pourLocked: true,
  surgePattern: '0:30',
  mossKind: 'Cushion',
  mossSpeed: 2,
}
const scenes = {
  'with a reservoir': { ...everything, worksEnabled: true, fallDirection: 1 },
  'with a hard floor': { ...everything, hardFloor: true, checkerBall: 0.5 },
}

/** A scene in which as much as possible has happened. */
function busy(s) {
  const sim = new Simulation()
  sim.roofAge = 29.5
  const pool = new Vector3(1, 0, 5)
  const forward = new Vector3(0, 0, 1)
  for (let i = 0; i < 10; i++) sim.advance(0.031, s)
  sim.splash(pool.clone(), s)
  sim.riverWakes.hit(new Vector3(0, 6.4, -2), sim.time, 1)
  sim.drumFires.steam(new Vector3(2, 1, 6), 0.6)
  sim.quench.water(s, 0.2)
  sim.beginPour(pool.clone(), s)
  sim.sendSurge(0.2, 1, s)
  sim.skip(new Vector3(0, 0, 1), forward, s)
  sim.float(new Vector3(2, 0, 7), { ...s, ball: 'Rubber duck' }, forward)
  sim.hearth.toss(s, 'Pool')
  for (let i = 0; i < 20; i++) sim.advance(0.031, s)
  sim.patterns.measure(sim.patterns.revision, 0.4, 3, 0)
  sim.skips ||= 3
  return sim
}
const file = (sim, s) => JSON.parse(m.sceneJSON(s, new m.CameraRig(), sim, 0)).physics

const fresh = new Simulation()
const parts = new Set(Object.values(fresh.parts))
/** The fields that Simulation itself has to look after. */
const loose = Object.keys(fresh).filter((name) => !parts.has(fresh[name]) && !(name in exceptions))

test('everything a simulation holds is emptied and goes along into a photo', () => {
  const unchanged = new Set([...loose, ...Object.keys(fresh.parts)])
  for (const [title, s] of Object.entries(scenes)) {
    const sim = busy(s)
    const photo = sim.forkForPhoto()
    for (const name of loose) {
      if (!same(sim[name], fresh[name])) unchanged.delete(name)
      assert.deepEqual(photo[name], sim[name], `forkForPhoto() forgets ${name}, ${title}`)
    }
    for (const name of Object.keys(fresh.parts)) {
      if (!same(sim.parts[name], fresh.parts[name])) unchanged.delete(name)
      if (!(name in sim.savedParts)) assert.deepEqual(photo.parts[name], sim.parts[name], name)
    }
    // A part may keep to itself what only the live picture needs, so what a
    // file holds of both is compared.
    const before = file(sim, s)
    assert.deepEqual(file(photo, s), before, title)
    for (let i = 0; i < 20; i++) photo.advance(0.05, s)
    assert.deepEqual(file(sim, s), before, `the photo changes the scene ${title}`)

    sim.clear()
    for (const name of loose)
      assert.deepEqual(sim[name], fresh[name], `clear() forgets ${name}, ${title}`)
    assert.deepEqual(file(sim, s), file(new Simulation(), s), title)
  }
  assert.deepEqual(
    [...unchanged],
    [],
    'add these to the parts of Simulation, or let something happen to them here',
  )
})

test('a file keeps everything that has no reason to stay behind, and opens the same', () => {
  const lost = new Set(
    [...loose, ...Object.keys(fresh.parts)].filter((name) => !(name in notInFiles)),
  )
  for (const [title, s] of Object.entries(scenes)) {
    const sim = busy(s)
    sim.paused = true
    const before = file(sim, s)
    const opened = busy(s)
    opened.restore(opened.read(before, s), s)
    assert.deepEqual(file(opened, s), before, title)

    for (const name of lost) {
      const back = !same(sim[name], fresh[name]) && same(opened[name], sim[name])
      if (name in fresh.parts ? before[name] != null : back) lost.delete(name)
    }
  }
  assert.deepEqual(
    [...lost],
    [],
    'add these to snapshot, read and restore of Simulation, or say here why not',
  )
})

test('a part is put back after the ones it was given', () => {
  const order = Object.values(fresh.savedParts)
  for (const [i, part] of order.entries())
    for (const given of Object.values(part))
      assert.ok(!order.includes(given) || order.indexOf(given) < i)
})

test('files keep the order of their entries', () => {
  const s = scenes['with a hard floor']
  const old = (
    'time speed signalTime remainder riverTravel transit headworks floor dye airMotion floodMemory ' +
    'mossGrowth forge paused skips skipSchedule quench sphereImpacts dripPhase drumFires wakes bodies hearth'
  ).split(' ')
  const names = Object.keys(new Simulation().snapshot(s))
  assert.deepEqual(names.slice(0, old.length), old)
})

test('a file with one wrong value changes nothing', () => {
  for (const s of Object.values(scenes)) {
    const sim = busy(s)
    const camera = new m.CameraRig()
    const text = m.sceneJSON(s, camera, sim, 0)
    const { physics } = JSON.parse(text)
    for (const name of Object.keys(physics)) {
      const wrong = JSON.stringify({
        ...JSON.parse(text),
        physics: { ...physics, [name]: 'nonsense' },
      })
      assert.throws(() => m.restoreScene(wrong, camera, sim), name)
      assert.equal(m.sceneJSON(s, camera, sim, 0), text, name)
    }
  }
})

test('a link keeps all that a file does, apart from what is too long for it', async () => {
  for (const s of Object.values(scenes)) {
    const camera = new m.CameraRig()
    const text = m.sceneJSON(s, camera, busy(s), 0)
    const url = await m.shareURL(text, 'https://example.org/')
    const { physics } = JSON.parse(await m.readShare(new URL(url).hash))
    for (const [name, value] of Object.entries(JSON.parse(text).physics))
      if (!onlyInFiles.includes(name))
        assert.deepEqual(physics[name], value, `add ${name} to links in share.ts`)
  }
})

function same(a, b) {
  try {
    assert.deepEqual(a, b)
    return true
  } catch {
    return false
  }
}

test('a photo keeps the current pattern reading and an old GPU result cannot reach the next scene', () => {
  const sim = busy(everything)
  const revision = sim.patterns.revision
  const photo = sim.forkForPhoto()
  assert.equal(photo.patterns.coverage, 0.4)
  assert.equal(photo.patterns.takeStrike(), 1)
  assert.equal(sim.patterns.takeStrike(), 1, 'the live sound still has its own strike')
  sim.clear()
  sim.patterns.measure(revision, 0.9, 4, 0)
  assert.equal(sim.patterns.coverage, 0)
  assert.equal(sim.patterns.takeStrike(), 0)
  assert.equal(photo.patterns.coverage, 0.4)
  sim.patterns.measure(sim.patterns.revision, 0.6, 3, 0)
  assert.equal(sim.patterns.takeStrike(), 1)
})

test('pattern and vent clocks keep their phase in a photo and restart on a file load', () => {
  const live = busy(everything)
  const changed = {
    ...everything,
    breeze: everything.breeze + 1,
    temperature: everything.boilingPoint + 15,
    freeze: 0,
  }
  live.advance(0.04, changed)
  const photo = live.forkForPhoto()
  const saved = file(live, changed)
  const opened = new Simulation()
  opened.restore(opened.read(saved, changed), changed)
  for (const key of ['paces', 'boils']) {
    assert.notEqual(photo[key], live[key])
    assert.ok(
      Object.values(live[key].apart(changed, live.time)).some((offset) => offset !== 0),
      key,
    )
    assert.deepEqual(photo[key].apart(changed, live.time), live[key].apart(changed, live.time))
    assert.ok(!(key in saved))
    assert.deepEqual(opened[key], new Simulation()[key])
  }
  const phase = live.paces.apart(changed, live.time)
  photo.advance(0.04, everything)
  assert.deepEqual(live.paces.apart(changed, live.time), phase)
})

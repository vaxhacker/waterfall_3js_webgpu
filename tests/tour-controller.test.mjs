// Tours and morphs with a lab and a shell made of plain objects.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { TourController } from './src/ui/tour-controller'
      export { SceneOwners } from './src/ui/scene-owners'
      export { Steering } from './src/ui/steering'
      export { landscapes } from './src/gpu/cache'
      export { preset, presets } from './src/sim/settings'
    `,
  },
  plugins: [
    {
      name: 'no graphics card, no windows',
      setup(b) {
        b.onLoad({ filter: /gpu\/cache\.ts$/ }, () => ({
          contents: `export const landscapes = { request() {}, requestBeside() {}, prefetch() {}, shaders() {} }`,
        }))
        b.onLoad({ filter: /ui\/tours\.ts$/ }, () => ({
          contents: `export const keepFollow = () => {}, withKeptFollow = (tour) => tour`,
        }))
      },
    },
  ],
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
  target: 'es2022',
})
const { TourController, SceneOwners, Steering, landscapes, preset, presets } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

const morph = { mode: 'Soft morph', out: 0.5, in: 0.5 }
const stops = (...scenes) =>
  scenes.map((index) => ({ scene: presets[index].name, hold: 1, ...morph }))
const trip = (name, ...scenes) => ({ name, loop: false, cues: stops(...scenes) })

function start({ calm = false } = {}) {
  const did = []
  const lab = {
    ready: true,
    crossfader: undefined,
    index: 0,
    settings: preset(0),
    ownLevel: 40,
    chain: { mode: '', accent: undefined },
    sim: { paused: false, signalTime: 0 },
    camera: {},
    audio: { enabled: false, cancelTransition() {}, transition() {}, jump() {}, retarget() {} },
    stage: {
      preparing: false,
      prepare() {},
      transition() {},
      cancel: () => did.push('cancel'),
      retarget() {},
      lacking() {},
      outgrown: () => false,
      renderer: { matches: () => true },
      camera: { frame() {}, advance() {} },
      sim: { mossGrowth: { clear() {} } },
    },
    holdVolume() {},
    freeVolume() {},
    invalidate() {},
    follow() {},
    clear: () => did.push(`cut to ${lab.index}`),
    settle: () => lab.settings,
  }
  const shell = {
    lab,
    canvas: { style: {}, focus() {} },
    calm: { matches: calm },
    interrupted: false,
    hiddenUI: true,
    get edited() {
      return { moving: tours.player ? 'tour' : tours.destination !== null ? 'morph' : undefined }
    },
    owners: new SceneOwners(lab, () => tours.shared),
    mix: { blended: false, end() {}, advance: () => did.push('mix') },
    windows: { front: 'explorer', set: (id, open) => did.push(`${id} ${open}`) },
    probe: { end: () => did.push('end probe') },
    edits: {
      look: () => did.push('a step'),
      arrived: () => did.push('arrived'),
      duringTour: () => did.push('a step in the tour'),
    },
    achievements: {
      did: (deed) => did.push(deed),
      progress: { collect() {} },
      returned() {},
      toured() {},
    },
    drivers: { above: () => undefined },
    glides: { lasting: false, stay: () => did.push('the glide goes on'), stop() {} },
    noteEdit: () => (shell.owners.current.edited = true),
    updates: 0,
    requestUpdate: () => shell.updates++,
    updateLayout: () => shell.updates++,
    load: (index) => did.push(`load ${index}`),
    pause: () => (lab.sim.paused = !lab.sim.paused),
    stopLoupe() {},
    menu() {},
    hint: (message) => did.push(`“${message}”`),
  }
  const tours = new TourController(shell)
  /** Let the time run, and tell which scenes were on screen. */
  const run = (seconds) => {
    const seen = [lab.index]
    for (let t = 0; t < seconds; t += 0.05) {
      tours.advance(0.05)
      if (seen.at(-1) !== lab.index) seen.push(lab.index)
    }
    return seen
  }
  return { tours, lab, shell, run, news: () => did.splice(0) }
}

test('a tour flows in, goes from stop to stop and ends', () => {
  const { tours, run, news } = start()
  tours.play(trip('Three scenes', 4, 7, 9))
  assert.deepEqual(run(15), [0, 4, 7, 9])
  assert.equal(tours.player, null)
  assert.ok(news().includes('tour-end'))
})

test('a tour from a link cuts to its first scene, and a show clears the picture', () => {
  const { tours, lab, shell, news } = start()
  tours.open({ ...trip('Theirs', 4, 7), shared: true })
  assert.deepEqual([lab.index, tours.presenting, shell.owners.fromOthers], [4, false, true])
  tours.open({ ...trip('A show', 4, 7), openMacros: true }, true)
  assert.equal(tours.presenting, true)
  const heard = news()
  assert.ok(heard.includes('end probe') && !heard.includes('macros true'))
  tours.stop()
  assert.deepEqual([tours.player, tours.presenting, shell.owners.fromOthers], [null, false, false])

  // Opened while paused, its macros wait until the time runs again.
  const detail = {
    tour: { ...trip('Mine', 4, 7), openMacros: true },
    index: 0,
    offset: 0,
    paused: true,
  }
  tours.playFromMarker({ detail })
  assert.ok(!news().includes('macros true'))
  tours.resumed()
  assert.equal(shell.windows.front, 'macros')
  tours.resumed()
  assert.equal(news().filter((what) => what === 'macros true').length, 1)
})

test('Next passes over stops, and Previous takes a press back', () => {
  const { tours, lab, run } = start()
  tours.open(trip('Five scenes', 1, 2, 3, 4, 5))
  tours.step(1)
  tours.step(1)
  tours.step(1)
  assert.deepEqual(run(2.4), [1, 2, 4])

  tours.jumpTo(0)
  tours.step(1)
  tours.step(1)
  tours.step(-1)
  assert.deepEqual(run(1.2), [1, 2])
  lab.sim.paused = true
  tours.step(1)
  assert.equal(lab.index, 3, 'while paused it cuts')
})

test('a morph goes to one scene, and the arrows look ahead from there', () => {
  const { tours, lab, shell, run, news } = start()
  tours.stepScene(1)
  assert.deepEqual(news(), ['load 1'], 'nothing moves yet')
  tours.morphTo(5, { ...morph, hold: 0 })
  run(0.3)
  assert.ok(tours.track.active)
  tours.stepScene(1)
  assert.deepEqual(run(3), [0, 5, 6])
  assert.equal(tours.destination, null)

  // A step of the history arrives with what it was when it loaded.
  const settings = { ...preset(8), flow: 12 }
  tours.morphInto({ index: 8, settings, loaded: preset(8), shared: true, edited: true })
  assert.equal(shell.owners.fromOthers, true)
  run(3)
  assert.ok(news().includes('arrived'))
  assert.deepEqual([lab.index, lab.settings.flow], [8, 12])
  assert.deepEqual(shell.owners.single, { shared: true, edited: true })
  assert.equal(shell.owners.loaded.known(shell.owners.single).flow, preset(8).flow)
})

test('nothing moves while it loads, waits or stands behind a menu', () => {
  const { tours, lab, shell, run } = start()
  const { request } = landscapes
  let building = true
  landscapes.request = () => () => building
  tours.play(trip('Cold', 4, 7))
  landscapes.request = request
  assert.deepEqual(run(3), [0])
  building = false
  shell.interrupted = true
  assert.deepEqual(run(3), [0])
  shell.interrupted = false
  lab.sim.paused = true
  assert.deepEqual(run(3), [0])
  lab.sim.paused = false
  assert.deepEqual(run(2), [0, 4])
})

test('a session goes on where it was', () => {
  const { tours, run } = start()
  const tour = trip('Three scenes', 4, 7, 9)
  tours.open(tour)
  run(2.4)
  tours.hold()
  const state = structuredClone(tours.snapshot())
  assert.deepEqual([state.position, state.held, state.entering], [1, true, false])

  const later = start()
  assert.throws(() => later.tours.restore(tour, state), /Unavailable cue/)
  assert.equal(later.tours.player, null, 'another scene is on screen')
  later.lab.index = 7
  later.tours.restore(tour, state)
  assert.deepEqual([later.tours.player.position, later.tours.player.held], [1, true])
  assert.deepEqual(later.tours.snapshot(), state)
})

test('less motion was asked for', () => {
  assert.equal(start({ calm: true }).tours.options.mode, 'Cut')
  assert.notEqual(start().tours.options.mode, 'Cut')
})

test('a tour plays on when someone changes a setting, and its next scene takes that back', () => {
  const { tours, lab, shell, run, news } = start()
  tours.open(trip('Three scenes', 4, 7, 9))
  const steering = new Steering(lab, shell.owners, () => !!tours.player)
  const holds = () => {
    lab.sim.paused = true
    const held = steering.holds()
    lab.sim.paused = false
    return held
  }
  assert.equal(holds(), true)
  news()
  tours.edit({ ...lab.settings, flow: 12, drift: 1.1 }, { flow: 12 })
  assert.deepEqual(news(), ['a step in the tour'])
  assert.deepEqual([tours.player.position, lab.settings.flow], [0, 12])
  assert.equal(holds(), false, 'they chose how the camera moves here')
  run(2.4)
  assert.deepEqual([lab.index, lab.settings.flow], [7, preset(7).flow])
  assert.equal(holds(), true)

  // A glide is stronger than the tour, and outlasts it.
  shell.glides.lasting = true
  tours.stop()
  assert.ok(news().includes('the glide goes on'))
})

test('a cut takes along what someone holds', () => {
  const { tours, lab, shell } = start()
  tours.open(trip('Two scenes', 4, 7))
  lab.settings = { ...lab.settings, flow: 12 }
  shell.drivers.above = () => new Map([['flow', { valueIn: () => 12, before: () => 12 }]])
  tours.jumpTo(1)
  const { single, loaded } = shell.owners
  assert.deepEqual([lab.index, lab.settings.flow, single.edited], [7, 12, true])
  assert.equal(loaded.known(single).flow, preset(7).flow, 'Reset knows the scene as it was made')
})

test('a blend waits for the rock that someone changed', () => {
  const { tours, lab, shell, run } = start()
  let stopped
  shell.glides.stop = (keys) => (stopped = keys)
  tours.open(trip('Two scenes', 4, 7))
  lab.stage.renderer.matches = () => false
  tours.edit({ ...lab.settings, seed: 5 }, { seed: 5 })
  let building = true
  lab.stage.lacking = () => (building ? () => building : undefined)
  assert.deepEqual(run(3), [4])
  assert.equal(tours.track.active, false)
  assert.ok(stopped.length && !stopped.includes('flow'), 'a glide of rock would hold it up')
  building = false
  assert.deepEqual(run(1.5), [4, 7])
  assert.equal(shell.owners.newRock, false)
})

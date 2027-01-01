import assert from 'node:assert/strict'
import { regressionScene } from './fixtures/scene.mjs'
import { test } from 'node:test'
import { build } from 'esbuild'
import { Vector3 } from 'three'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { CameraRig } from './packages/waterfall-core/src/sim/camera'
      export { airState, riverFlow } from './packages/waterfall-core/src/sim/environment'
      export { PIT } from './packages/waterfall-core/src/sim/hearth'
      export { jetSection } from './packages/waterfall-core/src/sim/nappe'
      export { framingKeys } from './packages/waterfall-core/src/sim/framing'
      export { formerScene } from './packages/waterfall-core/src/sim/config'
      export { preset } from './packages/waterfall-core/src/sim/settings'
      export { assignable, modulate } from './packages/waterfall-core/src/sim/modulation'
      export { sceneIndex, tours, cueSettings } from './packages/waterfall-core/src/sim/tours'
      export { transitionDuration } from './packages/waterfall-core/src/sim/transition'
      export { morph } from './packages/waterfall-core/src/sim/slides'
      export { fieldKey } from './packages/waterfall-core/src/gpu/field'
      export { prepare } from './packages/waterfall-core/src/gpu/preparation'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  target: 'es2022',
  write: false,
  loader: { '.bin': 'binary' },
  platform: 'node',
  format: 'esm',
})
const {
  CameraRig,
  PIT,
  airState,
  jetSection,
  modulate,
  riverFlow,
  framingKeys,
  preset,
  formerScene,
  assignable,
  sceneIndex,
  tours,
  cueSettings,
  transitionDuration,
  morph,
  fieldKey,
  prepare,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

const scene = (name) => preset(sceneIndex(name))

test('an authored starting view leaves manual movement free and zero restores automatic framing', () => {
  const rig = new CameraRig()
  const s = scene('Victoria Falls')
  rig.frame(s)
  assert.deepEqual(rig.target.toArray(), [s.frameX, s.frameY, s.frameZ])
  assert.equal(rig.radius, s.frameRadius)
  const yaw = rig.yaw
  rig.rotate(24, 0)
  rig.zoom(-50)
  rig.update(16 / 9, s.fov, 0, s)
  assert.notEqual(rig.yaw, yaw)
  assert.ok(rig.radius < s.frameRadius)
  rig.frame(s)
  assert.equal(rig.yaw, yaw)
  rig.frame({ ...s, frameRadius: 0 })
  const auto = new CameraRig()
  auto.frame({ ...preset(0), frameRadius: 0, region: s.region })
  assert.deepEqual(rig.target.toArray(), auto.target.toArray())
  assert.equal(rig.radius, auto.radius)
})

test('the crane over The Gilded Shoal leaves headroom for the lip on the second pass', () => {
  const s = preset(sceneIndex('The Gilded Shoal'))
  const rig = new CameraRig()
  const crest = new Vector3(-0.72, 6.48, -3.26)
  const keys = new Set()
  rig.frame(s)
  // The first breath cycle does not coincide with the peak of the crane.
  // The highest frame used to be clipped at about 55.5 seconds.
  for (let frame = 0; frame <= 1200; frame++) {
    const live = airState(modulate(s, frame / 20), frame / 20)
    rig.advance(frame ? 1 / 20 : 0, live, keys)
    rig.update(16 / 9, live.fov, 0, live)
    const y = crest.clone().applyMatrix4(rig.vp).y
    assert.ok(y > 0.46 && y < 0.96, 'Crest at ' + y + ' after ' + frame / 20 + ' s')
  }
})

test('location shots keep the crest and plunge in view throughout the path', () => {
  for (const [tourName, duration] of [
    ['Twenty falls', 240],
    ['Impossible atlas', 120],
  ]) {
    const { cues } = tours.find((tour) => tour.name === tourName)
    const total = cues.reduce((sum, cue) => sum + cue.hold + transitionDuration(cue), 0)
    assert.ok(Math.abs(total - duration) < 1e-6)
    assert.ok(new Set(cues.map((c) => c.settings.path)).size >= 3)
    for (const cue of cues) {
      const base = scene(cue.scene)
      const directed = cueSettings(cue, { ...base, audioLevel: 27 })
      assert.equal(directed.audioLevel, 27)
      assert.equal(fieldKey(base), fieldKey(directed))
      for (const s of [base, directed]) {
        // Nominal center line of the sheet in falls.wgsl. Multnomah
        // crosses a second shelf before the lower plunge reaches the pool.
        const flight = (1.48 + 0.75 * Math.sqrt(riverFlow(s) / 10.5)) * s.reach
        const distance =
          s.waterfallShape === 'Multnomah' ? 3.02 : flight * (1 - 0.48 * Math.sqrt(s.freeze / 100))
        const crest = new Vector3(-0.72, 6.48, -3.26)
        const landing = new Vector3(-0.53 + 0.38 * s.wind, 0, -3.26 + distance)
        const rig = new CameraRig()
        rig.frame(s)
        for (const time of [0, 4, 8, 12, 16, 24, 32, 48]) {
          rig.advance(time - rig.arrival, s, new Set())
          for (const aspect of [16 / 9, 1, 9 / 16]) {
            rig.update(aspect, s.fov, aspect > 1 ? 0.2 : 0, s)
            for (const point of [crest, landing]) {
              const p = point.clone().applyMatrix4(rig.vp)
              assert.ok(
                Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && p.z > 0 && p.z < 1,
                `${cue.scene}, aspect ${aspect}, time ${time}: ${p.toArray()}`,
              )
            }
          }
        }
      }
    }
  }
})

test('directed presets and their tour cuts keep the lip, landing and hearth in frame', () => {
  const names = [
    'Lantern Hollow',
    'Sunken Keep',
    'Through the Ferns',
    'Rain in Stillness',
    'Temple of Tides',
    'Scarlet Flyway',
    'Night Watch',
    'Near and Far',
    'Bonus Lagoon',
    'Memory Card Sea',
    'Tithe of Gold',
    'A Fire in the Snow',
    'Furnace of Stars',
    'Lotus Engine',
    'Rainforest A.M.',
    'At Grass Height',
    'Sandstone Oasis',
    'Camp at Blue Hour',
    'Copper Mine',
    'Motor Oil Mirage',
    'Last Raster',
    'Valles Marineris',
    'Moth Light',
    'Fernwater Falls',
    'The Crimson Oath',
    'Turbine House',
    'The Gilded Shoal',
    'Liberty After Rain',
    'Cathedral of Ash',
    'The Night Watchman',
    'Plitvice Lakes',
    'The Lake Keeps Minutes',
    'The Levee Burns',
    'Red at a Distance',
    'Burning through the Glass',
    'Parallax at Dam Seven',
    'Bees in the Amp',
    'Clear Return',
    'Hot Master',
  ]
  // A docked window can offset a wide view by up to 0.24.
  const layouts = [
    [16 / 9, 0],
    [16 / 9, 0.24],
    [4 / 3, 0],
    [4 / 3, 0.24],
    [1, 0],
    [9 / 16, 0],
  ]
  const rig = new CameraRig()
  const keys = new Set()
  const crest = new Vector3(-0.72, 6.48, -3.26)
  function check(name, s, duration) {
    rig.frame(s)
    // Tilt runs at 0.6 times the drift rate. Five pans complete three tilts.
    const drift = s.path === 'Drift'
    const span = duration ?? Math.max(30, (drift ? 10 : 2) * Math.PI / s.drift + s.settle)
    const samples = drift ? 80 : 24
    const times = [s.settle / 2, s.settle]
    for (let i = 0; i <= samples; i++) times.push((i * span) / samples)
    for (const time of times.sort((a, b) => a - b)) {
      if (time > span) break
      const live = airState(modulate(s, time), time)
      rig.advance(time - rig.arrival, live, keys)
      // Nominal center line in falls.wgsl. Still review covers occlusion and spray.
      const landing = new Vector3(
        crest.x + 0.19 + 0.38 * live.wind,
        0,
        crest.z + jetSection(live, 1).distance,
      )
      for (const [aspect, offset] of layouts) {
        rig.update(aspect, live.fov, offset, live)
        for (const point of live.fire ? [crest, landing, PIT] : [crest, landing]) {
          const p = point.clone().applyMatrix4(rig.vp)
          assert.ok(
            Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && p.z > 0 && p.z < 1,
            `${name}, ${time}s, aspect ${aspect}, offset ${offset}, ${point.toArray()} → ${p.toArray()}`,
          )
        }
      }
    }
  }
  for (const name of names) check(name, regressionScene({ preset, presetIndex: sceneIndex, formerScene }, name))
  for (const tour of tours) {
    for (const cue of tour.cues) {
      if (cue.settings && names.includes(cue.scene))
        check(`${tour.name} · ${cue.scene}`, cue.settings, cue.hold + transitionDuration(cue))
    }
  }
})

test('terrain seeds are stable, cacheable and discrete across morphs', () => {
  const a = scene('Rhine Falls')
  const b = scene('Yosemite Falls')
  const alternate = { ...a, terrainSeed: a.terrainSeed + 1 }
  assert.notEqual(fieldKey(a), fieldKey(alternate))
  assert.notEqual(fieldKey(a), fieldKey({ ...a, bed: 'Marble' }))
  assert.notEqual(fieldKey(a), fieldKey({ ...a, waterfallShape: 'Veil' }))
  assert.equal(fieldKey({ ...a, terrainSeed: 0 }), fieldKey({ ...a, terrainSeed: 0, bed: 'Marble' }))
  assert.equal(fieldKey(a), fieldKey({ ...a, framePitch: 25, mineralHeight: 2, sprayLight: 0.8 }))
  const mid = morph(a, b, 0.8, true)
  for (const key of ['terrainSeed', ...framingKeys]) {
    assert.equal(assignable(key), false)
    assert.equal(mid[key], a[key])
  }
  const sample = (s) => {
    const { field, terrain } = prepare(s, true)
    return { terrain, instances: field.values }
  }
  const first = sample(a),
    repeat = sample(a),
    other = sample(alternate)
  assert.deepEqual(first.terrain.heights, repeat.terrain.heights)
  assert.deepEqual(first.instances, repeat.instances)
  assert.notDeepEqual(first.terrain.heights, other.terrain.heights)
  assert.notDeepEqual(first.instances, other.instances)
  assert.ok(first.terrain.at(-0.72, -1.32) > 3, 'the Rhine stack reaches the falling jets')
  assert.ok(first.terrain.at(-0.72, 1.2) < 0, 'the outlet downstream of the stack stays open')
})

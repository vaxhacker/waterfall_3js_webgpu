import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { Vector3 } from 'three'
import { curtainMask, curtainPaths, curtainRegions } from './curtain-region.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { CameraRig } from './packages/waterfall-core/src/sim/camera'
      export { defaults, presets, preset } from './packages/waterfall-core/src/sim/settings'
    `,
    resolveDir: process.cwd(),
  },
  platform: 'node', format: 'esm', target: 'es2022', bundle: true, write: false,
})
const { CameraRig, defaults, presets, preset } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

const width = 480, height = 270
function camera(s) {
  const rig = new CameraRig()
  rig.frame(s)
  rig.update(width / height, s.fov, 0, s)
  return rig
}
const plain = { ...defaults, riverEnabled: false, sideJets: 0, flow: 10.5, pulse: 0, fallFlutter: 0, freeze: 0 }

for (const name of ['Hidden Sanctuary', 'Carmine Returns']) {
  test(`${name} keeps the rendered sill in the main search region on replay`, () => {
    const index = presets.findIndex(p => p.name === name)
    assert.ok(index >= 0)
    const s = preset(index), rig = camera(s)
    const archived = { vp: { elements: Array.from(rig.vp.elements) } }
    const { regions, reason } = curtainRegions(s, archived, width, height)
    assert.equal(reason, null)
    const main = regions[0]
    assert.equal(main.slot, 0)
    assert.ok(main.lipVisible)
    assert.ok(main.down.y > .7)
    const p = new Vector3(-.72, 6.48, -3.26).project(rig.camera)
    assert.ok(Math.abs(main.lip.x - width * (.5 + .5 * p.x)) < 5)
    assert.ok(Math.abs(main.lip.y - height * (.5 - .5 * p.y)) < 5)
    const mask = curtainMask(main, width, height)
    assert.ok(mask.includes(1))
    assert.equal(mask[0], 0)
    assert.deepEqual(curtainRegions(s, rig, width, height).regions[0].lip, main.lip)
  })
}

test('camera roll rotates the search direction, including an inverted view', () => {
  for (const [roll, inverted, axis] of [[0, false, 'y'], [90, false, 'x'], [0, true, 'y']]) {
    const s = { ...plain, roll, inverted }
    const { regions: [main] } = curtainRegions(s, camera(s), width, height)
    assert.ok(Math.abs(main.down[axis]) > .95)
    if (axis === 'y') assert.equal(main.down.y < 0, inverted)
  }
})

test('dry, carried, separate and shared outlets stay distinct', () => {
  const rig = camera(plain)
  const find = (patch, sim) => curtainRegions({ ...plain, ...patch }, rig, width, height, sim)
  const dry = { flow: 0, fallDelay: 1 }
  assert.equal(find(dry).reason, 'no-flow')
  assert.equal(find(dry, { transit: { seconds: 1, cycles: 1, profile: Array(16).fill(10.5) } }).regions.length, 1)
  assert.deepEqual(find({ sideJets: 1 }).regions.map(r => r.slot), [0, 1, 2, 3, 4])
  assert.equal(find({ sideJets: 1, riverEnabled: true }).regions.length, 1)
})

test('near-plane crossings and cropped views stay bounded, and a view facing away is empty', () => {
  const rig = camera(plain)
  const view = (z, yaw) => {
    rig.update(width / height, 65, 0, plain, undefined, undefined,
      { x: -.72, y: 3.1, z, yaw, pitch: 0, roll: .1, fov: 65 })
    return curtainRegions(plain, rig, width, height)
  }
  assert.equal(view(8, Math.PI).reason, 'out-of-view')
  for (const z of [0, -1.5]) {
    const { regions: [region] } = view(z, 0)
    assert.ok(region && !region.lipVisible)
    for (const polygon of region.polygons) for (const { x, y } of polygon) {
      assert.ok(x >= 0 && x <= width && y >= 0 && y <= height)
    }
    assert.ok(curtainMask(region, width, height).includes(1))
  }
})

test('rasterising disconnected geometry leaves the gap untouched', () => {
  const triangle = x => [{ x, y: 0 }, { x: x + 3, y: 0 }, { x, y: 3 }]
  const mask = curtainMask({ polygons: [triangle(0), triangle(6)] }, 9, 3)
  assert.equal(mask.length, 27)
  assert.deepEqual([...mask.slice(0, 9)], [1, 1, 0, 0, 0, 0, 1, 1, 0])
})

test('rising water shortens the drop, while the spring keeps its own lip', () => {
  const s = { ...plain, sideJets: 1, floodEnabled: true, floodPulse: 0, floodBase: 0 }
  const rig = camera(s)
  const low = curtainRegions(s, rig, width, height).regions
  const high = curtainRegions({ ...s, floodBase: 1.3 }, rig, width, height).regions
  assert.ok(low[4].lip.y > low[0].lip.y + 20)
  for (const { slot, impact, lip } of high) {
    assert.deepEqual(lip, low[slot].lip)
    assert.ok(impact.y < low[slot].impact.y)
  }
})

test('a warped scene and its film bars move and clip the same projected sheet', () => {
  const s = { ...plain, space: 'Vortex', warp: 1, bars: true, frameRadius: 6, frameY: 3 }
  const rig = camera(s)
  const [region] = curtainRegions(s, rig, width, height).regions
  const [flat] = curtainRegions({ ...s, warp: 0 }, rig, width, height).regions
  assert.ok(Math.abs(region.lip.x - flat.lip.x) > 10)
  assert.ok(region.y0 >= Math.floor(height * .106) && region.y1 <= Math.ceil(height * .894))
  assert.ok(!region.lipVisible)
  assert.ok(curtainMask(region, width, height).includes(1))
})

test('a straight flight or a synthetic bounding box adds no curved searches', () => {
  const [region] = curtainRegions(plain, camera(plain), width, height).regions
  assert.deepEqual(curtainPaths(region), [])
  assert.deepEqual(curtainPaths({}), [])
})

for (const name of ['Voices Under Deansgate', 'The Sky Is in the Pool', 'Lunar Falls']) {
  test(`${name} has search paths through the projected waist without changing its mask`, () => {
    const index = presets.findIndex(p => p.name === name)
    assert.ok(index >= 0)
    const s = preset(index)
    const [region] = curtainRegions(s, camera(s), width, height).regions
    const before = curtainMask(region, width, height)
    const bounds = [region.x0, region.y0, region.x1, region.y1]
    const paths = curtainPaths(region)
    assert.ok(paths.length > 10 && paths.length < 240)
    const { x0, y0, x1, y1 } = region
    assert.deepEqual([x0, y0, x1, y1], bounds)
    assert.deepEqual(curtainMask(region, width, height), before)
    let covered = 0
    for (const path of paths) {
      assert.ok(path instanceof Int32Array)
      assert.equal(path.length, y1 - y0)
      let wet = 0
      for (const [v, u] of path.entries()) {
        assert.ok(u >= -1 && u < x1 - x0)
        if (u >= 0) wet += before[(y0 + v) * width + x0 + u]
      }
      if (wet >= path.length * .75) covered++
    }
    assert.ok(covered >= 5, 'multiple lanes stay in water through the descent')
  })
}

test('hourglass paths converge and spread in the detector frame at every quarter turn', () => {
  for (const roll of [0, 90, 180, 270]) {
    const s = { ...plain, roll, waterfallShape: 'Hourglass' }
    const [region] = curtainRegions(s, camera(s), width, height).regions
    const paths = curtainPaths(region)
    assert.ok(paths.length > 10)
    const turned = Math.abs(region.down.x) > Math.abs(region.down.y)
    const drop = turned ? region.x1 - region.x0 : region.y1 - region.y0
    const lane = x => paths[Math.floor(x * paths.length)]
    const span = v => Math.abs(lane(.2)[Math.floor(v * drop)] - lane(.8)[Math.floor(v * drop)])
    assert.ok(span(.1) > 2 * span(.45), 'converges at waist')
    assert.ok(span(.85) > 2 * span(.45), 'spreads beyond waist')
  }
})

test('eight designed ribbons retain seven interior openings in the projected sheet', () => {
  const s = { ...plain, fallStrength: 100, fallBands: 8, fallGap: 0 }
  const { regions: [main] } = curtainRegions(s, camera(s), width, height)
  assert.equal(main.divided, true)
  const pixels = curtainMask(main, width, height)
  let most = 0
  for (let y = main.y0; y < main.y1; y++) {
    let count = 0
    for (let x = main.x0; x < main.x1; x++) {
      const i = y * width + x
      if (pixels[i] && (x === main.x0 || !pixels[i - 1])) count++
    }
    most = Math.max(most, count)
  }
  assert.equal(most, 8)
})

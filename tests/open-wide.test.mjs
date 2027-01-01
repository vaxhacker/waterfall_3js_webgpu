import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { faceCarved, faceGroups, faceLooks, firstFace, openWideIdle, openWideKeys } from './packages/waterfall-core/src/ui/open-wide-settings'
      export { faceHandles, leversOf, pulled, pullHandle } from './packages/waterfall-core/src/ui/face-pull'
      export { toothShapes, lowerFangs, rowHalf } from './packages/waterfall-core/src/ui/tooth-shapes'
      export { shadeAt, shadePoint } from './packages/waterfall-core/src/ui/shade-fan'
      export { tintOf } from './packages/waterfall-core/src/ui/tint-of'
      export { farthestTurn, faceParts, facePlace, faceTop } from './packages/waterfall-core/src/gpu/face-view'
      export { faceMesh, faceShape, faceStride } from './packages/waterfall-core/src/gpu/face-mesh'
      export { mask, maskRecipes } from './packages/waterfall-core/src/sim/mask'
      export { controls, defaults } from './packages/waterfall-core/src/sim/settings'
      export { otherLocations, settingLocations } from './packages/waterfall-core/src/ui/setting-locations'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
// This module may share a worker with tests that distinguish elements from plain objects.
const browserGlobals = () => [globalThis.HTMLElement, globalThis.customElements]
const before = browserGlobals()
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)
const after = browserGlobals()
const { controls, defaults, openWideKeys } = m
const carved = { ...defaults, maskScale: 1.5 }

test('OPEN WIDE geometry leaves the worker’s browser globals alone', () => {
  assert.deepEqual(after, before)
})

test('OPEN WIDE holds every setting of the mask once', () => {
  const world = Object.entries(m.settingLocations).filter(([path]) => path.startsWith('World › Spillway mask')).flatMap(([, keys]) => keys.split(' ')).sort()
  assert.equal(world.length, 27)
  assert.deepEqual([...openWideKeys].sort(), world)
  assert.deepEqual(Object.keys(m.otherLocations).filter(key => m.otherLocations[key].includes('Apps › OPEN WIDE')).sort(), world)
})

test('the looks are the carvings of Explorer, whole and within range', () => {
  assert.deepEqual(Object.keys(m.faceLooks), Object.keys(m.maskRecipes))
  for (const [name, look] of Object.entries(m.faceLooks)) {
    assert.deepEqual(Object.keys(look).sort(), [...openWideKeys].sort(), name)
    for (const [key, value] of Object.entries(look)) assert.ok(value >= controls[key][1] && value <= controls[key][2], `${name} ${key}`)
    assert.deepEqual({ ...look, ...m.maskRecipes[name] }, look, name)
  }
})

test('a slider rests only while it would change nothing', () => {
  const idle = patch => openWideKeys.filter(key => m.openWideIdle(key, { ...carved, wetness: 50, ...patch })).sort()
  assert.deepEqual(idle({ maskScale: 0 }), openWideKeys.filter(key => key !== 'maskScale').sort())
  assert.ok(m.faceCarved({ ...defaults, routes: { maskScale: 1 } }), 'automation can raise it')
  assert.deepEqual(idle({ maskJaw: 1, maskRibs: 2, maskPop: 1, maskFangs: 9 }), [])
  assert.deepEqual(idle({ maskJaw: 0, maskRibs: 2, maskPop: 1, maskFangs: 9 }), ['maskTusks'])
  assert.deepEqual(idle({ maskJaw: 1, maskRibs: 0, maskPop: 1, maskFangs: 0 }), ['maskBite', 'maskDrips', 'maskRibSpan'])
  assert.deepEqual(idle({ maskJaw: 1, maskRibs: 1, maskPop: 0, maskGlow: 0, maskPhosphor: 0, maskFangs: 9 }), ['maskIris', 'maskLook'])
  assert.deepEqual(idle({ maskJaw: 1, maskRibs: 0, maskPop: 1, maskFangs: 9, maskRegalia: 1 }), ['maskPhosphor', 'maskRibSpan', 'maskSutures'])
  assert.deepEqual(idle({ maskJaw: 1, maskRibs: 1, maskPop: 1, maskFangs: 9, wetness: 0 }), ['maskDrips'])
})

test('every handle stays in the picture, whatever the face and however it turns', () => {
  const ends = key => [controls[key][1], defaults[key], controls[key][2]], aspect = 508 / 560
  const shapes = m.faceShape.flatMap(key => ends(key).map(value => ({ ...carved, [key]: value })))
  shapes.push(...[1, 2].map(end => ({ ...carved, ...Object.fromEntries(m.faceShape.map(key => [key, controls[key][end]])) })))
  for (const s of shapes) for (const turn of [-m.farthestTurn, 0, .3, m.farthestTurn]) {
    const look = { turn, top: m.faceTop(s) }
    for (const [part, place] of Object.entries(m.faceParts(s))) {
      const { x, y } = m.facePlace(place, look, aspect)
      assert.ok(x > .02 && x < .98 && y > .02 && y < .98, `${part} at ${x.toFixed(2)}, ${y.toFixed(2)} with turn ${turn}`)
    }
  }
})

test('a handle follows the hand', () => {
  const look = { turn: .3, top: m.faceTop(carved) }, wide = 508, high = 560
  for (const handle of m.faceHandles) {
    const levers = m.leversOf(handle, carved, look, wide, high)
    assert.deepEqual(m.pullHandle(handle, carved, levers, 0, 0), Object.fromEntries(Object.keys(handle.moves).map(key => [key, carved[key]])), handle.name)
    for (const lever of levers) assert.ok(Math.hypot(...lever) > 0 && lever.every(Number.isFinite), handle.name)
    // A long drag ends at the limits and never beyond them.
    for (const [across, down] of [[4000, 0], [-4000, 0], [0, 4000], [0, -4000]])
      for (const [key, value] of Object.entries(m.pullHandle(handle, carved, levers, across, down)))
        assert.ok(value >= controls[key][1] && value <= controls[key][2], `${handle.name} ${key}`)
  }
  const jaw = m.faceHandles.find(({ part }) => part === 'jaw'), pull = (across, down) => m.pullHandle(jaw, carved, m.leversOf(jaw, carved, look, wide, high), across, down)
  assert.ok(pull(0, 60).maskJaw > .3, 'down opens the mouth')
  assert.ok(pull(40, 0).maskWidth > carved.maskWidth, 'outward widens it')
  const crown = m.faceHandles.find(({ part }) => part === 'crown')
  assert.ok(m.pullHandle(crown, carved, m.leversOf(crown, carved, look, wide, high), 0, -40).maskCrane > carved.maskCrane, 'up raises the brow')
  const gaze = m.faceHandles.find(({ part }) => part === 'gaze')
  const eyes = m.pullHandle(gaze, carved, m.leversOf(gaze, carved, look, wide, high), 0, 40)
  assert.ok(eyes.maskPop > carved.maskPop, 'down pulls the eyes out')
  assert.equal(eyes.maskLook, carved.maskLook, 'and leaves their aim alone')
  // Two levers that nearly agree share the way, so neither runs off.
  assert.deepEqual(m.pulled([[0, 10], [.1, 10]], 0, 10).map(n => n.toFixed(2)), ['1.00', '1.00'])
  assert.deepEqual(m.pulled([], 5, 5), [])
})

test('the chart has every tooth, whole and in a row', () => {
  for (const maskFangs of [0, 1, 2, 9, 19]) for (const maskOdd of [0, 1.5]) for (const maskBite of [.1, 1.6]) {
    const teeth = m.toothShapes({ ...carved, maskFangs, maskOdd, maskBite })
    assert.equal(teeth.length, maskFangs)
    for (const [i, { path, middle, tip }] of teeth.entries()) {
      assert.ok(!/NaN|undefined|Infinity/.test(path))
      assert.ok(Math.abs(middle) < m.rowHalf && tip <= 0)
      if (i) assert.ok(middle > teeth[i - 1].middle)
    }
  }
  const tip = maskBite => Math.min(...m.toothShapes({ ...carved, maskFangs: 9, maskBite }).map(tooth => tooth.tip))
  assert.ok(tip(1.2) < tip(.4) - .2, 'a deeper overbite is longer')
  const lower = (maskJaw, maskTusks) => m.lowerFangs({ ...carved, maskJaw, maskTusks })
  assert.ok(lower(1, 1.5) && !/NaN/.test(lower(1, 1.5)))
  assert.equal(lower(0, 1) + lower(1, 0), '', 'no lower teeth without a jaw or without length, as on the face')
})

test('the fan of shades gives back what it shows', () => {
  for (const hue of [0, 39, 181, 360]) for (const saturation of [0, .29, 1]) {
    const { x, y } = m.shadePoint({ hue, saturation }), back = m.shadeAt(x, y)
    assert.ok(Math.abs(back.hue - hue) <= 1 && Math.abs(back.saturation - saturation) <= .01, `${hue} ${saturation}`)
  }
  assert.deepEqual(m.shadeAt(-500, 0), { hue: 0, saturation: 1 })
  assert.deepEqual(m.shadeAt(0, 0).saturation, 0)
  assert.equal(m.tintOf(120, 0), 'rgb(255 255 255)')
  const [red, green, blue] = m.tintOf(0, 1).match(/\d+/g).map(Number)
  assert.ok(red > 250 && green < 160 && blue < 160)
})

test('the mesh of the window is the face alone, with its ribs at the end', () => {
  const plain = m.faceMesh({ ...carved, maskRibs: 0 }), corners = plain.face
  assert.equal(plain.ribs, 0)
  assert.equal(plain.corners.length, corners * m.faceStride)
  assert.equal(corners % 3, 0)
  assert.ok(plain.corners.every(Number.isFinite))
  const first = plain.corners.slice()
  // Its place and size in the scene leave it alone, and so does a scene without a face.
  assert.deepEqual(m.faceMesh({ ...carved, maskRibs: 0, maskScale: 0, maskX: 5, maskY: 12, maskZ: -4 }).corners.slice(), first)
  const boned = m.faceMesh({ ...carved, maskRibs: 3 })
  assert.equal(boned.face, corners)
  assert.ok(boned.ribs > 0 && boned.ribs % 3 === 0)
  assert.ok(corners + m.faceMesh({ ...carved, maskRibs: 5, maskFangs: 19, maskJaw: 1.5, maskRegalia: 1 }).ribs < 40_000 * 3, 'light enough for a drag')
})

test('a handle keeps to its settings with every look and every number of teeth', () => {
  const faces = [...Object.values(m.faceLooks).filter((look) => look.maskScale !== 0), ...Array.from({ length: 20 }, (_, maskFangs) => ({ maskFangs }))]
  for (const face of faces) for (const turn of [0, .3]) {
    const s = { ...carved, ...face }, look = { turn, top: m.faceTop(s) }
    for (const handle of m.faceHandles) for (const [across, down] of [[1, 0], [0, 1]]) {
      for (const [key, value] of Object.entries(m.pullHandle(handle, s, m.leversOf(handle, s, look, 508, 560), across, down))) {
        const [, low, high] = controls[key]
        assert.ok(Math.abs(value - s[key]) <= .08 * (high - low), `${handle.part} ${key} ${s[key]} to ${value}`)
      }
    }
  }
})

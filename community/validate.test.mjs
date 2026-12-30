import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deflateSync } from 'node:zlib'
import { validateBody } from './validate.mjs'

const encode = raw => '#scene=1.' + deflateSync(raw).toString('base64url')
const scene = (patch = {}, view = {}) => [
  'River Glass', { $mix: 1, ...patch },
  { target: [0, 1, 0], yaw: 0, pitch: 0.2, radius: 5, auto: false, clock: 0, ...view },
  0, 0, 0, false,
]
const validate = data => validateBody(encode(JSON.stringify(data)))
const reject = data => assert.rejects(validate(data), /^Error: Invalid public scene$/)

test('accept compact scenes, camera options and anonymous macro assignments', async () => {
  await validate(scene())
  const macroMap = Array.from({ length: 8 }, (_, i) => ({ label: 'Macro ' + (i + 1), targets: [] }))
  macroMap[0].targets.push({ key: 'exposure', low: 0.9, high: 1.2, home: 1, at: 50, curve: 1 })
  const data = scene({ macroMap }, {
    manualLens: { roll: 0.1, fov: 60 }, arrival: 1e6, lookYaw: 2 * Math.PI,
    dive: { progress: 0.5, phase: 0, age: 1, touched: false },
  })
  await validate(data)
  for (const override of [{ label: 'Private' }, { section: 'Private' }, { targets: [{}] }, { targets: null }]) {
    const slots = [{ ...macroMap[0], ...override }, ...macroMap.slice(1)]
    await reject(scene({ macroMap: slots }))
  }
  await reject(scene({ macroMap: macroMap.slice(1) }))
})

test('reject malformed or private data without reflecting it in errors', async () => {
  for (const patch of [
    { $mix: 2 }, { routerBank: 'private' }, { macroLibrary: {} }, { nested: [{ device_id: 'private' }] },
    { nested: { macroMap: [] } }, { ['__proto__']: {} }, { receipt: 'private' },
    { note: 'see https://example.test' }, { note: 'private@example.test' },
  ]) await reject(scene(patch))
  for (const view of [
    { target: [0, 1, 1e7] }, { manualLens: { fov: 180 } }, { lookPitch: Math.PI }, { clock: 1e7 },
    { dive: {} }, { extra: 'private' },
  ]) await reject(scene({}, view))
  const duplicate = JSON.stringify(scene()).replace('"$mix":1', '"$mix":{"author":"private"},"$mix":1')
  await assert.rejects(validateBody(encode(duplicate)), /^Error: Invalid public scene$/)
})

test('validate optional physics slots and checker placement among debris', async () => {
  const data = scene()
  const body = { p: [0, 1, 0], v: [0, 0, 0], age: 1, radius: 0.1, angle: 0, skips: 0 }
  const checker = { ...body, kind: 'Checkerball', drive: { x: 0, z: 0, phase: 0, compression: 0 } }
  const feed = { fraction: 0.5, sequence: 1, checkerIndex: 1 }
  const piece = { ...body, kind: 'Crate', debris: 'Logs' }
  data[8] = { seconds: 0, cycles: 0, profile: Array(16).fill(1) }
  data[9] = Array(20).fill(0)
  data[10] = 1 / 120
  data[11] = [checker, null]
  data[21] = feed
  data[22] = [piece]
  await validate(data)
  const wakes = { cursor: 1, rings: Array(32).fill(0) }
  const floating = data.slice()
  floating[11] = null
  floating[21] = { fraction: 0, sequence: 1, wakes }
  await validate(floating)
  for (const [i, value] of [
    [3, 1e7], [4, -1], [5, 1e9], [7, {}], [8, {}], [9, [0]], [10, 1], [11, null], [11, [{}, null]],
    [12, [{}]], [13, []], [14, false], [15, 2], [16, -1], [17, [0]], [18, {}], [19, ['private']],
    [20, -101], [21, { ...feed, fraction: 1 }], [21, { ...feed, checkerIndex: 2 }],
    [21, { ...feed, wakes }], [22, [checker]], [22, [{ ...piece, v: [] }]], [22, Array(49).fill(piece)], [23, null],
  ]) {
    const bad = data.slice()
    bad[i] = value
    await reject(bad)
  }
  await reject([...scene(), null])
})

test('enforce fragment, UTF-8, decompressed byte and nesting limits', async () => {
  const valid = encode(JSON.stringify(scene()))
  const nested = Array.from({ length: 40 }).reduce(value => [value], 0)
  for (const fragment of [
    valid.replace('#scene=1.', '#tour=1.'), valid + '&from=1.26.0', '#scene=1.' + 'a'.repeat(32768),
    encode(Uint8Array.of(0xff)), encode('{'), encode(JSON.stringify(scene({ content: '水'.repeat(23000) }))),
  ]) await assert.rejects(validateBody(fragment), /^Error: Invalid public scene$/)
  await reject(scene({ nested }))
})

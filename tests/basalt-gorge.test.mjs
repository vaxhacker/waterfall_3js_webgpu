import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { nativeGpu } from './native-gpu.mjs'
import { shaderProof } from './shader-proof.mjs'
import { withParts } from './wgsl-parts.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { prepare } from './packages/waterfall-core/src/gpu/preparation'
      export { fieldKey, bedKey } from './packages/waterfall-core/src/gpu/field'
      export { gorgeBank } from './packages/waterfall-core/src/ui/basalt-gorge'
      export { settingLocations } from './packages/waterfall-core/src/ui/setting-locations'
      export { assignable } from './packages/waterfall-core/src/sim/destinations'
      export { pipelinePlan } from './packages/waterfall-core/src/gpu/pipelines'
      export { ShaderSource } from './packages/waterfall-core/src/gpu/shader-source'
      export { courseFiles } from './packages/waterfall-core/src/gpu/gorge-water'
      export { gorgeForm, gorgeSlab, landingZ, leaning, lowerDrop, lowerLipZ, upperLevel } from './packages/waterfall-core/src/sim/basalt-gorge'
      export { coursePoint, lowerPace } from './packages/waterfall-core/src/sim/gorge-flow'
      export { gorgeIcicles } from './packages/waterfall-core/src/sim/gorge-ice'
      export { gorgeBridgePlace, gorgeTreePlaces, gorgeWetness } from './packages/waterfall-core/src/sim/gorge-places'
      export { besideFalls } from './packages/waterfall-core/src/sim/side-springs'
      export { slideBlocked } from './packages/waterfall-core/src/sim/rock-slide'
      export { rockBlocked } from './packages/waterfall-core/src/sim/placed-rocks'
      export { canStrikeRock } from './packages/waterfall-core/src/sim/rock-contact'
      export { landingShape } from './packages/waterfall-core/src/sim/whitewater'
      export { designerUniforms } from './packages/waterfall-core/src/sim/designer'
      export { waterMark } from './packages/waterfall-core/src/sim/shot'
      export { presets, preset } from './packages/waterfall-core/src/sim/settings'
      export { multnomahViews } from './packages/waterfall-core/src/sim/multnomah-views'
      export { tours, cueSettings } from './packages/waterfall-core/src/sim/tours'
      export { restorePatch, presetPatch, validateSettings, randomScene } from './packages/waterfall-core/src/sim/config'
      export { shuffleDefaults } from './packages/waterfall-core/src/sim/random'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text', '.webp': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const scene = m.preset(m.presets.findIndex(({ name }) => name === 'Multnomah Falls'))
const land = m.prepare(scene), form = m.gorgeForm(scene), flow = Math.sqrt(scene.flow / 10.5)

/** The stone nearest to the viewer at each place across and up, every 2 cm, or
 * with `above` the highest one across and back: what is drawn (0.25) or what
 * stops the water and thrown things (0). */
function fronts(wanted, above = false) {
  const { vertices: v, solidCount } = land, map = new Map(), [up, way] = above ? [2, 1] : [1, 2]
  const [low, high] = above ? [-4.5, 4.5] : [-1, 6.6]
  for (let i = 0; i < solidCount * 8; i += 24) {
    if (v[i + 6] !== wanted) continue
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = [0, 8, 16].flatMap((k) => [v[i + k], v[i + k + up], v[i + k + way]])
    if (Math.min(ax, bx, cx) > 1.2 || Math.max(ax, bx, cx) < -2.4 || Math.min(ay, by, cy) > high || Math.max(ay, by, cy) < low) continue
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
    if (Math.abs(area) < 1e-9) continue
    const right = Math.min(1.2, Math.max(ax, bx, cx)) * 50, end = Math.min(high, Math.max(ay, by, cy)) * 50
    for (let x = Math.ceil(Math.max(-2.4, Math.min(ax, bx, cx)) * 50); x <= right; x++) for (let y = Math.ceil(Math.max(low, Math.min(ay, by, cy)) * 50); y <= end; y++) {
      const b = ((x / 50 - ax) * (cy - ay) - (y / 50 - ay) * (cx - ax)) / area, c = ((bx - ax) * (y / 50 - ay) - (by - ay) * (x / 50 - ax)) / area
      if (b < -1e-6 || c < -1e-6 || b + c > 1 + 1e-6) continue
      const key = x + '/' + y, z = az + b * (bz - az) + c * (cz - az)
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(z)
    }
  }
  return (x, y, before = Infinity) => Math.max(-Infinity, ...(map.get(Math.round(x * 50) + '/' + Math.round(y * 50)) ?? []).filter((z) => z < before))
}
const drawn = fronts(0.25), solid = fronts(0)

test('the scene stands in its own land, and the four scenes with the old shape keep theirs', () => {
  assert.equal(scene.region, 'Basalt gorge')
  const old = m.presets.map((_, i) => m.preset(i)).filter((s) => s.waterfallShape === 'Multnomah')
  assert.ok(old.length >= 3)
  for (const s of old) assert.notEqual(s.region, 'Basalt gorge')
})

test('both falls keep the proportions of the photographs', () => {
  const upper = m.coursePoint(scene, 0, 0, 0, flow), foot = m.coursePoint(scene, 0, 0, 1, flow), lip = m.coursePoint(scene, 1, 0, 0, flow), landing = m.coursePoint(scene, 1, 0, 1, flow)
  assert.ok(Math.abs((upper.y - foot.y) / lip.y - 2.87) < 0.05)
  assert.ok(upper.half < 0.12 && foot.half > 0.35, 'a thread that opens into a skirt')
  assert.ok(lip.z - foot.z > 4, 'a pool lies between them')
  assert.ok(Math.abs(landing.y) < 1e-9)
})

test('the upper water hangs free and then lies on the slabs', () => {
  for (let t = 0; t <= 1; t += 0.02) for (const x of [-0.4, -0.2, 0, 0.2, 0.4]) {
    const p = m.coursePoint(scene, 0, x, t, flow), stone = drawn(p.x, p.y, -1.2)
    if (p.y > 6.3) continue
    const over = p.z - stone
    assert.ok(over > -0.02, `${(-over).toFixed(2)} m inside the rock at ${p.x.toFixed(2)}, ${p.y.toFixed(2)}`)
    if (p.y < 3.9 && p.y > 1.9) assert.ok(over < 0.16, `${over.toFixed(2)} m of air behind the water at ${p.x.toFixed(2)}, ${p.y.toFixed(2)}`)
  }
})

test('the lower water leaves through the gap and touches neither shoulder', () => {
  for (const feed of [flow, Math.sqrt(13.5 / 10.5), 2]) for (let t = 0.05; t <= 1; t += 0.05) for (const x of [-0.5, -0.25, 0, 0.25, 0.5]) {
    const p = m.coursePoint(scene, 1, x, t, feed), stone = drawn(p.x, p.y)
    if (p.y > 1.5) continue
    assert.ok(p.z > stone, `rock ${(stone - p.z).toFixed(2)} m in front of the water at ${p.x.toFixed(2)}, ${p.y.toFixed(2)}`)
    assert.ok(p.z - stone < 0.5, `the wall stands ${(p.z - stone).toFixed(2)} m behind the water at ${p.y.toFixed(2)}`)
  }
})

test('what stops a thrown thing lies close behind what is drawn', () => {
  for (let x = -2; x <= 0.9; x += 0.1) for (let y = 0.1; y <= 0.9; y += 0.1) {
    // The gravel of the near shore stands in front of both.
    const seen = drawn(x, y), core = solid(x, y, seen + 0.4)
    assert.ok(core < seen + 0.01, `hidden stone in sight at ${x.toFixed(1)}, ${y.toFixed(1)}`)
    // It never hangs over, so under a belly of rock it stands as far back as its foot.
    assert.ok(seen - core < 0.45, `${(seen - core).toFixed(2)} m of air in the rock at ${x.toFixed(1)}, ${y.toFixed(1)}`)
  }
})

// The shader leaves the hidden stone out. Drops that lie on it must not hang in front of the rock.
test('the hidden stone stays inside the rock, seen from the front or from above', () => {
  const top = fronts(0.25, true), core = fronts(0, true), through = []
  for (let x = -2.3; x <= 1.1; x += 0.06) {
    for (let y = 0.1; y <= 6.3; y += 0.06) through.push(solid(x, y, drawn(x, y) + 0.5) - drawn(x, y))
    for (let z = -2.4; z <= 2.2; z += 0.06) through.push(core(x, z) - top(x, z))
  }
  const seen = through.filter((d) => d > 0.005), far = Math.max(...through)
  assert.ok(seen.length < 0.01 * through.length && far < 0.15, `${seen.length} of ${through.length} places, up to ${far.toFixed(2)} m`)
})

test('no triangle is half of one sheet and half of another', () => {
  const { vertices: v, solidCount } = land
  for (let i = 0; i < solidCount * 8; i += 24) {
    if (v[i + 6] !== 0.25) continue
    const [a, b, c] = [7, 15, 23].map((k) => Math.floor(2 * v[i + k]))
    assert.ok(a === b && b === c && (a === 1 || a === 2), `${a}, ${b}, ${c}`)
    // The length of a normal says how open to the sky the stone is.
    const open = Math.hypot(v[i + 3], v[i + 4], v[i + 5])
    assert.ok(open > 0.24 && open < 1.11, `${open}`)
  }
})

test('icicles hang from the stone, beside the falls and only in winter', () => {
  const winter = { ...scene, freeze: 45, iceSeeps: 0.7 }, icicles = m.gorgeIcicles(winter, 0.45)
  assert.deepEqual(m.gorgeIcicles({ ...winter, iceSeeps: 0 }, 0.45), [])
  assert.deepEqual(m.gorgeIcicles(winter, 0), [])
  assert.ok(icicles.length > 60 && icicles.length < 1500, `${icicles.length}`)
  for (const { x, y, z, length, radius } of icicles) {
    assert.ok(y - length > -0.1 && length < 0.6 && radius < 0.04)
    assert.ok(Math.abs(x - m.leaning(z) + 0.74) > 0.12)
    // A root inside the rock is out of sight, but none may start in the air.
    const off = y < 1.6 ? z - drawn(x, y) : 0
    assert.ok(off < 0.15 && off > -0.25, `${off.toFixed(2)} m from the stone at ${x.toFixed(2)}, ${y.toFixed(2)}`)
  }
})

test('the shore of the pool lies where the rock is drawn', () => {
  for (let x = -1.6; x <= 0.9; x += 0.1) {
    let z = 4.6
    while (z > 1 && land.terrain.at(x, z) < 0) z -= 0.02
    assert.ok(Math.abs(z - drawn(x, 0.04)) < 0.24, `${(z - drawn(x, 0.04)).toFixed(2)} m apart at ${x.toFixed(1)}`)
  }
})

test('the falls land where every other falls do', () => {
  const [half, , , step, ax, az, , reach] = m.landingShape(scene, m.designerUniforms(scene)), mark = m.waterMark(scene, 'Impact')
  assert.ok(half < 0.35 && reach > 0 && ax === 1 && az === 0)
  assert.ok(Math.abs(-3.14 + 3.02 * step - m.landingZ) < 1e-9)
  const landing = m.coursePoint(scene, 1, 0, 1, flow)
  assert.ok(Math.hypot(mark.x - landing.x, mark.z - landing.z) < 0.15)
})

test('the bridge spans the gap, and its ends stand on the shoulders', () => {
  const b = m.gorgeBridgePlace(scene)
  assert.ok(b.crown < b.middle.y && b.spring < b.crown && b.open < b.half && b.half < b.length / 2)
  for (const end of b.ends) assert.ok(Math.abs(end.y - b.middle.y) < 0.2, `an end hangs ${(b.middle.y - end.y).toFixed(2)} m over the rock`)
  for (let x = -b.open + 0.08; x < b.open - 0.08; x += 0.05) {
    const arch = b.crown - (b.crown - b.spring) * (x / b.open) ** 2
    assert.ok(form.top(b.middle.x + x, b.middle.z) < arch, `rock in the arch at ${x.toFixed(2)}`)
  }
})

test('trees stand on the ground, and none in the water', () => {
  const { shoulders, rim } = m.gorgeTreePlaces(scene)
  assert.ok(rim.length > 60 && shoulders.length > 6)
  for (const { x, y, z, height } of [...shoulders, ...rim]) {
    assert.ok(Math.abs(y - form.top(x, z)) < 0.05, `${y.toFixed(2)} and ${form.top(x, z).toFixed(2)} at ${x.toFixed(2)}, ${z.toFixed(2)}`)
    assert.ok(height > 0.7 && height < 3)
    assert.ok(Math.abs(x - m.leaning(z) + 0.72) > 0.2, `in the stream at ${x.toFixed(2)}, ${z.toFixed(2)}`)
  }
  assert.ok(m.gorgeWetness(form, { x: -0.6, y: 3, z: -2.7 }) > 0.8 && m.gorgeWetness(form, { x: 2, y: 6, z: -2 }) < 0.05)
})

test('nothing else shapes or strikes these falls', () => {
  assert.equal(m.besideFalls({ ...scene, sideJets: 1 }), 0)
  assert.match(m.slideBlocked({ ...scene, slideRun: 4 }), /Basalt gorge/)
  assert.match(m.rockBlocked(scene), /Basalt gorge/)
  assert.equal(m.canStrikeRock({ ...scene, rockSpray: 1 }), false)
  for (const waterfallShape of ['Natural', 'Horseshoe', 'Victoria', 'Multnomah', 'Latourell']) {
    const shape = m.designerUniforms({ ...scene, waterfallShape })
    assert.equal(shape[0], 1)
    assert.deepEqual(shape.slice(12), [0, 0, 0, 0])
  }
})

test('random scenes stay out of the gorge', () => {
  for (let i = 0; i < 60; i++) {
    const { index, settings } = m.randomScene(m.preset(0), { ...m.shuffleDefaults, wild: i % 2 > 0, seed: `gorge ${i}` })
    if (m.preset(index).region !== 'Basalt gorge') assert.notEqual(settings.region, 'Basalt gorge')
  }
})

test('the shaders carry the path that the tables give', async () => {
  const falls = await readFile('packages/waterfall-core/src/gpu/falls.wgsl', 'utf8')
  const device = { createShaderModule: (spec) => spec }
  const build = (sources) => new m.ShaderSource(device, 'gorge', ...m.courseFiles(sources))
  assert.throws(() => build(['fn other(){}']).module('fallsFS'), /has no fallsFS/)
  const text = m.courseFiles([falls]).join('\n')
  const linked = build([falls]).module('fallsVS', 'fallsFS', 'waterSpray', 'materialSpray').code
  assert.equal(linked.match(/@vertex fn fallsVS\(/g).length, 1)
  assert.match(linked, /fn courseJet\(/)
  assert.match(linked, /fn courseWater\(/)
  assert.equal(linked.match(/course=dropCourse\(i\);/g).length, 2)
  // Read the place of the water out of the shader and set it beside the other one.
  const number = (name) => Number(text.match(new RegExp(`const ${name}=([-\\d.]+);`))[1])
  const table = (name) => [...text.match(new RegExp(`const ${name}=.*`))[0].matchAll(/vec\df\(([^)]*)\)/g)].map(([, row]) => row.split(',').map(Number))
  const upper = table('UPPER_FALL'), lower = table('LOWER_FALL')
  assert.equal(upper.length, number('UPPER_STEPS') + 1)
  assert.equal(lower.length, number('LOWER_STEPS') + 1)
  const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t), at = (rows, u) => {
    const i = Math.min(rows.length - 2, Math.floor(u * (rows.length - 1)))
    return mix(rows[i], rows[i + 1], u * (rows.length - 1) - i)
  }
  const requested = (0.13 + 0.87 * flow) / number('PLANNED_FEED') * (0.2 + 0.8 * scene.lip / number('PLANNED_LIP'))
  const extra = Math.max(0, requested - 1)
  const wide = (Math.min(1, requested) + extra / (1 + 8 * extra)) / number('SOFT_EDGE')
  const lean = (z) => number('LEAN') * (z + 3.26)
  for (let t = 0; t <= 1; t += 0.05) for (const x of [-0.5, 0, 0.3]) {
    const level = number('UPPER_LEVEL'), y = 6.48 - (6.48 - level) * t * t
    const [middle, width, stone] = at(upper, (6.48 - y) / (6.48 - number('UPPER_FOOT'))), z = Math.max(-3.26 + 0.26 * t * Math.sqrt((6.48 - level) / 2.33), stone)
    const p = m.coursePoint(scene, 0, x, t, flow)
    assert.ok(Math.hypot(p.x - (middle + lean(z) + x * width * wide), p.y - y, p.z - z) < 1e-3)
    const [left, right] = at(lower, t * t), front = number('LOWER_LIP') + number('THROW') * t, q = m.coursePoint(scene, 1, x, t, flow)
    assert.ok(Math.hypot(q.x - (-0.64 + lean(front) + 2 * x * wide * (x < 0 ? left : right)), q.y - number('LOWER_DROP') * (1 - t * t), q.z - front) < 1e-3)
  }
})

test('the browser compiles the stone, its snow and its ice', { skip: !process.env.CASCADE_DAWN }, async () => {
  // Only the compiler runs. Nothing is drawn, so no graphics card is asked.
  const { gpu, globals } = nativeGpu(['backend=null'])
  Object.assign(globalThis, globals)
  const device = await (await gpu.requestAdapter()).requestDevice(), errors = [], sizes = []
  device.addEventListener('uncapturederror', (e) => errors.push(e.error.message.slice(0, 1200)))
  const make = device.createShaderModule.bind(device)
  device.createShaderModule = (spec) => {
    if (spec.code.includes('fn gorgeStone(')) sizes.push(spec.code.length)
    return make(spec)
  }
  const library = m.pipelinePlan(device, 'bgra8unorm').now()
  for (const own of [['gorge'], ['gorge', 'objects']]) for (const pass of ['rocks', 'floodRocks']) library.bank(pass, own)
  await device.queue.onSubmittedWorkDone()
  await new Promise((done) => setTimeout(done, 1000))
  assert.deepEqual([...new Set(errors)], [])
  assert.ok(sizes.length > 1 && Math.max(...sizes) < 225_000, sizes.join())
  device.destroy()
})


test('the new scene, old edited links and saved close-ups keep their respective cameras', () => {
  const i = m.presets.findIndex(p => p.name === 'Multnomah Falls')
  assert.equal(i, 86)
  const old = m.restorePatch(i, { mist: 46 }, assert.fail)
  assert.deepEqual([old.region, old.waterfallShape, old.fov, old.mist], ['Cedar ravine', 'Multnomah', 38, 46])
  assert.deepEqual([old.lichen, old.realCoarsen, old.realGaps, old.realClumps], [0, 0, 0, 0])
  assert.deepEqual([old.textureScale, old.wetness, old.mossCover, old.mossScale, old.mossHue, old.mossPile], [1, 89, 1, 1, 90, .65])
  assert.deepEqual([old.tintStoneHue, old.tintStoneSaturation, old.tintStoneLightness, old.tintStoneAmount], [28, 35, 54, 0])
  assert.deepEqual([old.surfaceColor, old.surfaceContrast, old.surfaceFinish, old.keyHue, old.relief, old.microDetail], [1, 1, 0, 34, 1, 1])
  assert.deepEqual([old.zoneStoneSaturation, old.zoneStoneBrightness, old.zonePlantsSaturation, old.zonePlantsBrightness, old.zonePoolBrightness], [0, 0, 0, 0, 0])
  assert.deepEqual([old.leafGold, old.leafTransmission, old.tintWaterAmount, old.tintWaterLightness], [.22, .82, 0, 46])
  assert.deepEqual([old.zonePlantsShift, old.zonePoolSaturation, old.zoneSheetBrightness], [0, 0, 0])
  const grade = { vibrance: 119, haze: .47, zonePlantsShift: 9, zonePoolSaturation: 24, zoneSheetBrightness: .36 }
  for (const { patch } of Object.values(m.multnomahViews)) {
    const edited = { ...scene, ...grade, weather: 'Rain', mist: 51, flow: 6.7, ...patch }
    for (const [key, value] of Object.entries(grade)) assert.equal(edited[key], value, key)
    assert.equal(edited.weather, 'Rain')
    assert.equal(edited.mist, 51)
    assert.equal(edited.flow, 6.7)
    assert.equal(edited.region, 'Basalt gorge')
    assert.deepEqual(m.validateSettings(edited), edited)
    assert.deepEqual(m.restorePatch(i, m.presetPatch(i, edited), assert.fail), edited)
  }
})

test('Crossing Multnomah Creek follows the upper water to the bridge and ends in winter', () => {
  const { cues } = m.tours.find(t => t.name === 'Crossing Multnomah Creek')
  const stops = cues.map(c => m.cueSettings(c, scene))
  assert.equal(stops.length, 8)
  assert.ok(stops.every(s => s.region === 'Basalt gorge'))
  assert.ok(stops[1].frameY > stops[2].frameY)
  assert.ok(stops[4].frameRadius < 1)
  assert.ok(stops[6].frameY < stops[2].frameY)
  assert.ok(stops.at(-1).frost > 0)
})

test('any landscape can choose a Basalt gorge recipe and save its own crossing', () => {
  const base = m.preset(0)
  const { fields, recipes } = m.gorgeBank
  // The panel leads with the selector. The location collector visits sliders before selects.
  const [selector, ...sliders] = fields
  assert.equal(selector, 'bridgeModel')
  assert.deepEqual(m.settingLocations['World › Basalt gorge'].split(' '), [...sliders, selector])
  for (const key of fields) if (key !== 'bridgeModel') assert.equal(m.assignable(key), false, key)
  for (const { patch } of recipes) {
    const next = { ...base, ...m.gorgeBank.base, ...patch }
    assert.equal(next.region, 'Basalt gorge')
    assert.deepEqual(m.validateSettings(next), next)
    assert.deepEqual(m.restorePatch(0, m.presetPatch(0, next), assert.fail), next)
    assert.equal(m.fieldKey({ ...next, region: base.region }), m.fieldKey(base))
  }
})

test('the ground follows the bridge, while thinning plants leaves the bed alone', () => {
  for (const change of [{ bridgeModel: 'None' }, { bridgeRing: 80 }, { bridgeSeat: 1.2 }, { bridgeRise: 115 }, { bridgeBays: 3 }]) {
    assert.notEqual(m.fieldKey({ ...scene, ...change }), m.fieldKey(scene))
  }
  const bare = { ...scene, bridgeModel: 'None' }
  assert.equal(m.fieldKey(bare), m.fieldKey({ ...bare, bridgeRise: 119 }))
  for (const change of [{ ledgeCover: 0 }, { ledgeScale: 1.1 }]) {
    assert.notEqual(m.fieldKey({ ...scene, ...change }), m.fieldKey(scene))
    assert.equal(m.bedKey({ ...scene, ...change }), m.bedKey(scene))
  }
})

test('gorge photo grain stays anchored and filters within its tile as the camera recedes',
  { skip: !process.env.CASCADE_DAWN }, async () => {
    const { gpu, globals } = nativeGpu()
    const { GPUTextureUsage, GPUBufferUsage, GPUMapMode } = globals
    const device = await (await gpu.requestAdapter()).requestDevice()
    try {
      // The first tile is a horizontal ramp at every mip. The three green
      // neighbours make any sampling across the mirrored edges visible.
      const atlas = device.createTexture({
        size: [64, 64], format: 'rgba8unorm', mipLevelCount: 4,
        usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING,
      })
      for (let mipLevel = 0; mipLevel < 4; mipLevel++) {
        const n = 64 >> mipLevel, bytes = new Uint8Array(n * n * 4)
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
          const ramp = Math.round(255 * (x + 0.5) / (n / 2))
          bytes.set(x < n / 2 && y < n / 2 ? [ramp, 0, 0, 255] : [0, 255, 0, 255], 4 * (y * n + x))
        }
        device.queue.writeTexture({ texture: atlas, mipLevel }, bytes, { bytesPerRow: n * 4 }, [n, n])
      }
      const sampler = device.createSampler({
        minFilter: 'linear', magFilter: 'linear', mipmapFilter: 'linear', addressModeU: 'repeat', addressModeV: 'repeat',
      })
      const code = await withParts(`
        @group(0) @binding(0) var geologyMap:texture_2d<f32>;
        @group(0) @binding(1) var linear:sampler;
        @group(0) @binding(2) var<storage,read_write> result:array<vec4f>;
        @compute @workgroup_size(1) fn compare(@builtin(global_invocation_id) id:vec3u){
          let lod=f32(id.x)/8.;
          let inset=exp2(lod)/32.;
          let a=gorgePatch(vec2f(.69,.3),vec2f(0.),lod,inset);
          let b=gorgePatch(vec2f(0.),vec2f(0.),lod,inset);
          let c=gorgePatch(vec2f(1.),vec2f(0.),lod,inset);
          let d=gorgePatch(vec2f(-.69,-.3),vec2f(0.),lod,inset);
          result[id.x]=vec4f(a.r,b.g,c.g,d.r);
        }`, 'basalt-gorge')
      const pipeline = await device.createComputePipelineAsync({
        layout: 'auto', compute: { module: device.createShaderModule({ code }), entryPoint: 'compare' },
      })
      const count = 25, size = count * 16
      const result = device.createBuffer({ size, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC })
      const copy = device.createBuffer({ size, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
      const resources = [atlas.createView(), sampler, { buffer: result }]
      const commands = device.createCommandEncoder()
      const pass = commands.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0), entries: resources.map((resource, binding) => ({ binding, resource })),
      }))
      pass.dispatchWorkgroups(count)
      pass.end()
      commands.copyBufferToBuffer(result, 0, copy, 0, size)
      device.queue.submit([commands.finish()])
      await copy.mapAsync(GPUMapMode.READ)
      const values = new Float32Array(copy.getMappedRange())
      for (let i = 0; i < count; i++) {
        const [red, high, low, reflected] = values.subarray(4 * i, 4 * i + 4)
        assert.ok(Math.abs(red - 0.31) < 0.006 && Math.abs(reflected - 0.31) < 0.006, 'grain moved at mip ' + i / 8)
        assert.equal(high + low, 0, 'tile bled at mip ' + i / 8)
      }
      copy.unmap()
    } finally {
      device.destroy()
    }
  })

test('Fine detail adjusts gorge and bridge grain independently of Surface relief and fades with distance',
  { skip: !process.env.CASCADE_DAWN }, async () => {
    // Give both materials fixed photo samples and a slope. Hold weather, light
    // and the mesh still so a change can only come from the two dials.
    const code = await withParts(`
      var<private> g: Globals;
      fn noise(p: vec2f) -> f32 { return .5; }
      fn gorgeTex(p: vec3f) -> vec3f { return vec3f(.5); }
      fn gorgeSample(p: vec3f, n: vec3f, tile: vec2f, scale: f32, pixel: f32) -> vec3f { return vec3f(.54); }
      fn gorgeRelief(p: vec3f, n: vec3f, tile: vec2f, scale: f32, pixel: f32, rgb: vec3f) -> vec3f {
        return vec3f(.2, 0., 0.);
      }
      fn mineral(p: vec3f, face: vec3f, pixel: f32, base: vec3f) -> vec3f { return base; }
      fn mineralNormal(p: vec3f, face: vec3f, n: vec3f, pixel: f32, wet: f32) -> vec3f { return n; }
      fn unmelted(p: vec3f) -> f32 { return 0.; }
      @group(0) @binding(0) var<storage, read_write> out: array<vec4f>;
      @compute @workgroup_size(32) fn proof(@builtin(global_invocation_id) i: vec3u) {
        if (i.x >= 4u) { return; }
        g.geometry.w = -1.;
        g.style.x = select(4., FANTASY, i.y == 2u);
        g.finishDetail.x = select(1., 0., i.x == 2u);
        g.finishDetail.y = array<f32, 4>(0., 1., 1., 2.)[i.x];
        let pixel = select(.0001, .02, i.y == 1u);
        let n = vec3f(0., 0., 1.);
        let point = vec3f(.1, .28, .2);
        let rock = gorgeStone(point, point, .3, n, .1, pixel);
        let concrete = bridgeConcrete(BRIDGE + vec3f(.1, .04, .068), n, .5, .5, .1, pixel, false);
        out[i.y * 4u + i.x] = vec4f(rock.base.r, rock.normal.x, concrete.base.r, concrete.normal.x);
      }`, 'common', 'growth', 'basalt-gorge', 'benson-bridge')
    const data = await shaderProof(process.env.CASCADE_DAWN, code, 4, 3)
    assert.ok(data.every(Number.isFinite))
    for (const offset of [0, 32]) {
      for (const channel of [0, 2]) {
        const i = offset + channel
        assert.notEqual(data[i], data[i + 4], 'grain reacts to Fine detail')
        assert.notEqual(data[i + 4], data[i + 12], 'grain responds above 1×')
        assert.equal(data[i + 4], data[i + 8], 'Surface relief leaves grain unchanged')
        assert.notEqual(data[i + 5], data[i + 9], 'Surface relief tilts the normal')
        assert.equal(data[i + 1], data[i + 9], 'zeroing either dial removes the fine slope')
      }
    }
    for (let i = 20; i < 32; i++) assert.equal(data[i], data[i - 4], 'distant detail has faded')
  })

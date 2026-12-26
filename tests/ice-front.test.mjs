import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  // A monitor in this process can remove its temporary WebGPU flags
  // between loading the bundle and drawing. Keep this device's flags local.
  define: { GPUBufferUsage: JSON.stringify({ MAP_READ: 1, COPY_SRC: 4, COPY_DST: 8, INDEX: 16, VERTEX: 32, UNIFORM: 64, STORAGE: 128 }) },
  stdin: {
    contents: `export * from './src/simulation/water/ice/ice-front'
      export { frontPasses, IceFrontDraw, wallIndices } from './src/renderer/water/ice/ice-front'
      export { foothills, hillRows } from './src/renderer/land/terrain/foothills'
      export { fieldKey } from './src/renderer/land/terrain/field'
      export { defaults, preset, presets } from './src/simulation/settings/settings'
      export { liveSettings } from './src/simulation/modulation/modulation'`,
    resolveDir: process.cwd(),
  },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm', loader: { '.wgsl': 'text', '.bin': 'binary' },
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const cold = { ...m.defaults, frontHeight: 260 }
const front = [0, .4, .92], wide = m.frontRoom.columns
const column = (shape, i) => shape.columns.subarray(8 * i, 8 * i + 8)
const fall = (shape, k) => shape.falls.subarray(8 * k, 8 * k + 8)

test('the ice front starts off, and off it leaves every scene and its land alone', () => {
  assert.deepEqual(Object.keys(m.iceFront.defaults), ['frontHeight', 'frontDistance', 'frontFalls', 'frontFlow', 'frontJagged', 'frontMist'])
  assert.ok(!m.hasIceFront(m.defaults))
  for (const [i, { name }] of m.presets.entries()) {
    const s = m.preset(i)
    assert.ok(!m.hasIceFront(s), name)
    assert.ok(!m.fieldKey(s).includes('ice front'), name)
  }
  assert.ok(m.fieldKey(cold).includes('ice front'))
  // How high or far it stands is no reason to build the land again.
  assert.equal(m.fieldKey(cold), m.fieldKey({ ...cold, frontHeight: 90, frontDistance: 300, frontFalls: 3 }))
})

test('with the ice the land is an island, and it ends under the sea on every side', () => {
  const plain = m.foothills(m.defaults), shore = m.foothills(cold)
  for (let i = 0; i < 48; i++) {
    const angle = 2 * Math.PI * i / 48, last = shore(angle, m.hillRows - 1)
    assert.ok(last[1] < m.seaLevel - .5, `${last}`)
    // The pool keeps its own banks.
    for (let j = 0; j < 5; j++) assert.deepEqual(shore(angle, j), plain(angle, j))
    for (let j = 5; j < m.hillRows; j++) assert.ok(shore(angle, j)[1] < 9)
  }
})

test('the wall runs from horizon to horizon without a gap', () => {
  for (const s of [cold, { ...cold, frontHeight: 1 }, { ...cold, frontHeight: 800, frontDistance: 80, frontFalls: 160, frontFlow: 3, frontJagged: 1 }, { ...cold, frontDistance: 4000, horizonTurn: 140 }])
    for (const count of [360, wide]) {
      const shape = m.iceFrontShape(s, front, count), turn = s.horizonTurn * Math.PI / 180
      assert.ok(shape.columns.every(Number.isFinite) && shape.falls.every(Number.isFinite) && shape.bergs.every(Number.isFinite))
      let before = -Infinity
      const bearing = (i) => {
        const [x, z] = column(shape, i), ahead = -(z * Math.cos(turn) - x * Math.sin(turn))
        assert.ok(ahead > .4 * s.frontDistance, `${ahead} m`)
        return Math.atan((x * Math.cos(turn) + z * Math.sin(turn)) / ahead) * 180 / Math.PI
      }
      assert.ok(bearing(0) < -60 && bearing(count - 1) > 60, `${bearing(0)} to ${bearing(count - 1)}`)
      // It looks lower and lower to both sides, and is lost in the air where it stops.
      const high = (i) => column(shape, i)[5] / Math.hypot(column(shape, i)[0], column(shape, i)[1]), half = count >> 1
      for (const [end, side] of [[0, -1], [count - 1, 1]]) {
        const edge = half + side * Math.round(count * .33)
        assert.ok(high(edge) < .55 * high(half) && high(end) < .05 * high(half), `${high(half)} ${high(edge)} ${high(end)}`)
      }
      for (let i = 0; i < count; i++) {
        const [, , nx, nz, along, edge] = column(shape, i)
        assert.ok(along > before)
        before = along
        assert.ok(Math.abs(Math.hypot(nx, nz) - 1) < 1e-3)
        assert.ok(edge > .3 * s.frontHeight && edge < 1.4 * s.frontHeight, `${edge} of ${s.frontHeight}`)
      }
    }
})

test('no two far falls are alike, and they stand in groups', () => {
  const shape = m.iceFrontShape(cold, front, wide), falls = Array.from({ length: shape.fallCount }, (_, k) => fall(shape, k))
  assert.equal(falls.length, 48)
  const widths = falls.map((f) => f[2]).sort((a, b) => a - b), at = falls.map((f) => f[0]).sort((a, b) => a - b)
  assert.ok(widths.at(-1) > 5 * widths[0], `${widths[0]} to ${widths.at(-1)} m`)
  const gaps = at.slice(1).map((v, i) => v - at[i]), mean = gaps.reduce((a, b) => a + b) / gaps.length
  const uneven = Math.sqrt(gaps.reduce((a, b) => a + (b - mean) ** 2, 0) / gaps.length) / mean
  assert.ok(uneven > .6, `gaps vary by ${uneven}`)
  // They leave the edge at different heights and at their own time.
  assert.ok(new Set(falls.map((f) => f[3].toFixed(3))).size === falls.length)
  for (const f of falls) assert.ok(f[1] <= column(shape, Math.round(f[0]))[5] + 60)
})

test('more falls join the ones that are there, and one grows out of nothing', () => {
  const some = m.iceFrontShape({ ...cold, frontFalls: 12 }, front, wide), more = m.iceFrontShape({ ...cold, frontFalls: 12.5 }, front, wide)
  assert.deepEqual([some.fallCount, more.fallCount], [12, 13])
  for (let k = 0; k < 12; k++) assert.ok(Math.abs(fall(some, k)[0] - fall(more, k)[0]) < 1e-6 && fall(some, k)[2] === fall(more, k)[2])
  const grown = m.iceFrontShape({ ...cold, frontFalls: 13 }, front, wide)
  assert.ok(Math.abs(fall(more, 12)[2] - .5 * fall(grown, 12)[2]) < 1e-4)
  assert.equal(m.iceFrontShape({ ...cold, frontFlow: 0 }, front, wide).fallCount, 0)
})

test('the shader finds the column behind a place the way the wall was laid out', async () => {
  const code = await readFile('src/renderer/water/ice/ice-front.wgsl', 'utf8'), shape = m.iceFrontShape(cold, front, wide), lead = m.frontLead(cold)
  assert.match(code, /bend=1\.\+\.75\*\(pow\(\(x-lead\)\*\(x-lead\)\+\.16,\.4\)-pow\(lead\*lead\+\.16,\.4\)\)/)
  assert.equal(Number(/atan\(x\/bend\)\/([\d.]+)\+/.exec(code)[1]), m.frontReach)
  for (const i of [3, 200, 480, 700, 950]) {
    const x = column(shape, i)[0] / cold.frontDistance
    assert.ok(Math.abs((Math.atan(x / m.frontBend(x, lead)) / m.frontReach + 1) / 2 * (wide - 1) - i) < .01)
  }
})

test('capes throw long shadows when the sun is low, and none reaches the edge at noon', () => {
  const lit = (sun) => {
    const shape = m.iceFrontShape(cold, sun, wide)
    let open = 0
    for (let i = 0; i < wide; i++) if (column(shape, i)[6] < .5 * column(shape, i)[5]) open++
    return open / wide
  }
  const noon = lit([0, .95, .31]), low = lit([.99, .07, .1]), behind = lit([0, .2, -.98])
  assert.ok(noon > .97 && low < noon && low > .02 && behind < .1, `${noon} ${low} ${behind}`)
  assert.equal(lit([.9, -.1, .4]), 0)
})

test('the shader has room for all of it and falls with gravity', async () => {
  const code = await readFile('src/renderer/water/ice/ice-front.wgsl', 'utf8')
  const room = Object.fromEntries([...code.matchAll(/(\w+):array<vec4f,(\d+)>/g)].map(([, name, n]) => [name, Number(n)]))
  for (const key of ['columns', 'falls', 'bergs']) assert.equal(room[key] * 4, m.frontRoom[key] * m.frontStride[key], key)
  assert.match(/fn frontFlight[\s\S]*?\n}/.exec(code)[0], /g\.physics\.x/)
  const head = /struct IceFront \{([\s\S]*?)columns:/.exec(code)[1].match(/:vec4f,/g).length
  let size = 0
  const createBuffer = (spec) => {
    size = spec.size
    return { destroy() {} }
  }
  new m.IceFrontDraw({ createBuffer, createBindGroup: () => ({}), queue: {} }, {})
  assert.equal(size, 16 * (head + room.columns + room.falls + room.bergs))
  assert.ok(size <= 65536)
})

test('off costs nothing, and a still sun writes only the clock', () => {
  const wrote = []
  const device = {
    createBuffer: ({ label }) => ({ label, destroy() {} }), createBindGroup: () => ({}),
    queue: { writeBuffer: ({ label }, _, data, start = 0, count = data.length) => wrote.push([label, count - start]) },
  }
  const draw = new m.IceFrontDraw(device, {}), calls = []
  const pass = { setPipeline: (p) => calls.push(p), setBindGroup() {}, setIndexBuffer() {}, draw() {}, drawIndexed() {} }
  const paint = () => {
    draw.drawSolid(pass, () => 'ice', () => 'berg', () => 'sea')
    draw.drawWater(pass, () => 'fall', () => 'mist')
    return calls.splice(0).join()
  }
  draw.update(m.defaults, front, 1, 2)
  assert.deepEqual([wrote.length, paint()], [0, ''])
  draw.update(cold, front, 1, 2)
  assert.equal(paint(), 'ice,berg,sea,fall,mist')
  wrote.length = 0
  draw.update(cold, front, 2, 2)
  assert.deepEqual(wrote, [['Ice front', 20]])
  draw.update({ ...cold, frontFalls: 0, frontMist: 0 }, front, 3, 2)
  assert.equal(paint(), 'ice,berg,sea')
})

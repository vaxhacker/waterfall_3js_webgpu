import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { nativeGpu } from './native-gpu.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { inBlocks } from './src/simulation/core/long-clock'
      export { CascadeTransit } from './src/simulation/water/falls/cascade'
      export { fallTime } from './src/simulation/water/falls/nappe'
      export { preset } from './src/simulation/settings/settings'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
  loader: { '.bin': 'binary', '.wgsl': 'text' },
})
const { inBlocks } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const folder = 'src/renderer/'
const shaders = Object.fromEntries(await Promise.all((await readdir(folder)).filter((name) => name.endsWith('.wgsl'))
  .map(async (name) => [name, (await readFile(folder + name, 'utf8')).replace(/\/\/[^\n]*/g, '')])))
const day = 86400

test('a clock falls into whole blocks and the rest, and nothing changes in the first block', () => {
  for (const clock of [0, .25, 511.9, -3.5, -511.9]) assert.deepEqual(inBlocks(clock).map((part) => part + 0), [clock, 0])
  for (const clock of [512, 6e5 + 1 / 60, 3e7 + .123, -6e5 - .7]) {
    const [over, blocks] = inBlocks(clock)
    assert.ok(Number.isInteger(blocks) && Math.abs(over) < 512)
    assert.equal(over + 512 * blocks, clock)
  }
})

// The clocks of the falls grow for as long as a scene is open. Read on their
// own they jump with every block, and the water with them.
const clocks = /\bg\.(?:cascadePhase|fallPace)\.(?:[xyrg]\w*|\w+[xyrg])\b|\bg\.(?:cascadePhase|fallPace|fallBlocks)\b(?!\.)|\bg\.fallBlocks\b|\bg\.metalClock\b(?!\.y\b)/g
const parts = /(?<!\bv)\.(?:over|marks|blocks)\b/g
const readers = ['fallFlight', 'beadFlight', 'fallSeconds', 'slideSeconds', 'flowPulse', 'sceneAhead', 'releaseSeconds', 'releaseLane', 'foldClock', 'waterSeconds', 'splashClock', 'splashFlight', 'beadSeconds', 'clockScaled', 'clockMixed']
const body = (text, name) => {
  const start = text.indexOf(`fn ${name}(`)
  assert.ok(start >= 0, name)
  let depth = 0, end = text.indexOf('{', start)
  do { depth += { '{': 1, '}': -1 }[text[end++]] ?? 0 } while (depth)
  return text.slice(start, end)
}
const strays = (name, text) => {
  let rest = text
  const allowed = { 'common.wgsl': readers, 'falls.wgsl': ['fallWidth'] }[name] ?? []
  for (const reader of allowed) rest = rest.replace(body(text, reader), '')
  return [...rest.matchAll(clocks), ...(name === 'fall-clock.wgsl' ? [] : rest.matchAll(parts))]
    .map(({ 0: read, index }) => `${name}: ${rest.slice(rest.lastIndexOf('\n', index) + 1).split('\n')[0].trim()} (${read})`)
}

test('every shader reads the clocks of the falls through the functions that keep them exact', () => {
  assert.deepEqual(Object.entries(shaders).flatMap(([name, text]) => strays(name, text)), [])
})

test('that check finds a shader that reads them on its own', () => {
  for (const line of ['let a=t-g.cascadePhase.y;', 'let a=g.cascadePhase.xy;', 'let a=g.cascadePhase;', 'let a=g.fallPace.x*2.;', 'let a=g.metalClock.x;',
    'let a=fallFlight(t).over*3.;', 'let a=g.fallBlocks.y;', 'let a=g.fallPace.yz;'])
    assert.equal(strays('mist.wgsl', `fn a(){${line}}`).length, 1, line)
  for (const line of ['let a=g.cascadePhase.z;', 'let a=g.cascadePhase.w*g.fallPace.zw;', 'let a=g.metalClock.y;'])
    assert.equal(strays('mist.wgsl', `fn a(){${line}}`).length, 0, line)
})

test('all patterns of the water on a slide come round with its clock', () => {
  const [, seconds] = /fn slideSeconds\(\)->f32\{return ([^;]*);\}/.exec(shaders['common.wgsl']), read = new Function('g', 'round', `return ${seconds}`)
  for (const time of [0, 3, 255.9, 256.1, 2560.5, 2815.9, 2816.1, 7 * day, 7 * day + 700, -7 * day]) {
    const [over, blocks] = inBlocks(time), now = read({ cascadePhase: { x: over }, fallBlocks: { x: blocks } }, Math.round)
    assert.ok(Math.abs(now) < 3073 && Number.isInteger(Math.round((time - now) * 1e6) / 5120e6), `${time}: ${now}`)
  }
  const slide = shaders['slide-water.wgsl'], paces = Array.from(slide.matchAll(/(?<![\w.])(?:w\*(\d*\.\d*)|(\d*\.\d*)\*w\b)/g), ([, after, before]) => Number(after ?? before))
  assert.equal(paces.length, slide.match(/(?<![\w.])w\*|\*w\b/g).length)
  for (const pace of paces) assert.ok(Math.abs(10 * pace - Math.round(10 * pace)) < 1e-9, `${pace} does not come round`)
  assert.equal(slide.match(/slideSeconds\(\)/g).length, 1)
})

test('the water over a placed rock moves by its clock in blocks', () => {
  // The seconds as one number may only count the flights of a drop.
  for (const [name, left] of [['rock-water.wgsl', ['let flown=floor(weightTime()/period+start-turn+.5)']], ['rock-spray.wgsl', []]])
    assert.deepEqual(Array.from(shaders[name].matchAll(/[^;]*(?:\bg\.eye\.w\b|\bweightTime\(\))[^;]*/g), ([line]) => line.trim()), left, name)
})

// The real functions on the real graphics processor, against double precision.
const answers = async (rows) => {
  const { gpu, globals } = nativeGpu()
  Object.assign(globalThis, globals)
  const device = await (await gpu.requestAdapter()).requestDevice()
  try {
    const input = new Float32Array(rows.flat())
    const make = (size, usage) => device.createBuffer({ size, usage })
    const source = make(input.byteLength, GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST)
    const result = make(rows.length * 4, GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC)
    const read = make(rows.length * 4, GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST)
    device.queue.writeBuffer(source, 0, input)
    const module = device.createShaderModule({ code: `${shaders['fall-clock.wgsl']}
      @group(0) @binding(0) var<storage,read> rows:array<vec4f>;
      @group(0) @binding(1) var<storage,read_write> result:array<f32>;
      @compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id:vec3u){
        if(id.x>=arrayLength(&rows)){return;}
        let r=rows[id.x]; // over, blocks, marks, period
        result[id.x]=clockWithin(clockPaced(Fallen(r.x,1.,r.y),r.z),r.w);
      }` })
    const pipeline = device.createComputePipeline({ layout: 'auto', compute: { module, entryPoint: 'main' } })
    const entries = [source, result].map((buffer, binding) => ({ binding, resource: { buffer } }))
    const encoder = device.createCommandEncoder(), pass = encoder.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(0, device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries }))
    pass.dispatchWorkgroups(Math.ceil(rows.length / 64))
    pass.end()
    encoder.copyBufferToBuffer(result, 0, read, 0, rows.length * 4)
    device.queue.submit([encoder.finish()])
    await read.mapAsync(GPUMapMode.READ)
    return Array.from(new Float32Array(read.getMappedRange()))
  } finally {
    device.destroy()
  }
}
/** The shortest way from one stand to the other in a pattern that comes round. */
const apart = (a, b, period) => { const d = (a - b) / period; return Math.abs(d - Math.round(d)) * period }

test('a pattern moves evenly after a day, a week and a year', { skip: !process.env.CASCADE_DAWN }, async () => {
  const { fround } = Math
  // Marks in one flight as the falls have them, from the broad columns to the finest grain.
  const marks = [.23, 1.94, 5.12, 2.0532 * 4.62 * 2.11, 13, 60.48, 111].map(fround), step = 1 / 60 / 1.17
  for (const [age, within] of [[0, .001], [day, .001], [7 * day, .001], [365 * day, .001]])
    for (const period of [512, fround(6.2831853), 1]) {
      const at = age / 1.17, rows = marks.flatMap((k) => Array.from({ length: 121 }, (_, i) => [...inBlocks(at + i * step), k, period]))
      const got = await answers(rows)
      marks.forEach((k, m) => {
        for (let i = 1; i <= 120; i++) {
          const moved = apart(got[m * 121 + i], got[m * 121 + i - 1] + k * step, period)
          assert.ok(moved < within * Math.max(1, k), `${age / day} days, ${k} marks, period ${period}: ${moved} off`)
        }
      })
    }
})

test('the end of a block does not show', { skip: !process.env.CASCADE_DAWN }, async () => {
  const { fround } = Math, step = 1 / 60
  const marks = [.23, 5.12, 13, 111, -6.3].map(fround)
  for (const direction of [1, -1]) for (const block of [1, 2, 150, 1010]) for (const period of [512, fround(6.2831853), 1]) {
    const end = direction * 512 * block, ends = [-.5, .5].map((k) => inBlocks(end + k * step))
    assert.equal(Math.abs(ends[1][1] - ends[0][1]), 1)
    const got = await answers(marks.flatMap((k) => ends.map((clock) => [...clock, k, period])))
    marks.forEach((k, m) => {
      const jump = apart(got[2 * m + 1], got[2 * m] + k * step, period)
      // A few hundredths of a cell of the noise, and a third of a degree of a turn.
      assert.ok(jump < .035 * period / 512 + 5e-5 * Math.abs(k), `block ${block}, ${k} marks, period ${period}: ${jump} off`)
    })
  }
})

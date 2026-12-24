import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { inBlocks } from './src/sim/long-clock'
      export { LayerClocks, waterLayers } from './src/sim/layer-clocks'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
  loader: { '.bin': 'binary', '.wgsl': 'text' },
})
const { inBlocks, LayerClocks, waterLayers } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const folder = 'src/gpu/'
const shaders = Object.fromEntries(await Promise.all((await readdir(folder)).filter((name) => name.endsWith('.wgsl'))
  .map(async (name) => [name, (await readFile(folder + name, 'utf8')).replace(/\/\/[^\n]*/g, '')])))
const scene = (name, patch) => ({ ...m.preset(m.presets.findIndex((p) => p.name === name)), ...patch })
const plain = m.preset(0), day = 86400
const clocksAt = (age) => ({ flights: age / 1.17, seconds: age, beads: age / 1.17 - 40, splash: age / 1.08, lip: age, scene: age })

/** The same sums that the shader does with those numbers, in double precision. */
const places = (layers, shifts, clocks) => {
  const over = {}, whole = {}
  Object.entries(layers).forEach(([name, { rates, by, within, up }], i) => {
    const sign = up ? 1 : -1
    const start = within ? by * over[within] : Object.entries(rates).reduce((sum, [clock, rate]) => sum + sign * rate * inBlocks(clocks[clock])[0], 0)
    over[name] = start + shifts[2 * i]
    whole[name] = 512 * shifts[2 * i + 1]
  })
  return Object.fromEntries(Object.keys(layers).map((name) => [name, over[name] + whole[name]]))
}

test('while no setting moves, a layer is where its clock is, and nothing is added in the first blocks', () => {
  for (const s of [plain, scene('Mirror Test'), { ...plain, liquidMix: 40 }]) for (const age of [0, 400, 7 * day]) {
    const sums = new LayerClocks(), layers = waterLayers(s, true)
    for (const later of [0, 1 / 60, 900]) {
      const clocks = clocksAt(age + later), shifts = sums.follow(layers, clocks), at = places(layers, shifts, clocks)
      if (age + later < 440) assert.ok(shifts.every((shift) => shift === 0))
      for (const [name, { rates, up }] of Object.entries(layers)) {
        const place = Object.entries(rates).reduce((sum, [clock, rate]) => sum + rate * clocks[clock], 0)
        assert.ok(Math.abs(at[name] - (up ? place : -place)) < 1e-6 * Math.max(1, Math.abs(place) / 1e5), `${name} after ${age} s: ${at[name]}, not ${up ? place : -place}`)
      }
    }
  }
})

const moves = { fallScale: .3, cellScale: .4, frothSize: .5, syrupBubble: 2, magmaPlate: 30, sandGrain: .4, viscosity: 40, liquidMix: 60,
  syrupCoils: .7, travel: .6, eddies: .4, current: .3, foamDrift: .5 }

test('a layer moves on at its new pace from where it is, whatever the age of the scene', () => {
  for (const photoreal of [true, false]) for (const [key, by] of Object.entries(moves)) {
    const paths = [30, 7 * day].map((age) => {
      const sums = new LayerClocks(), path = []
      for (let k = 0; k <= 90; k++) {
        const s = { ...plain, liquidB: 'Honey', [key]: plain[key] + by * Math.min(1, Math.max(0, k - 20) / 40) }
        const clocks = clocksAt(age + k / 60), layers = waterLayers(s, photoreal)
        path.push({ layers, clocks, at: places(layers, sums.follow(layers, clocks), clocks) })
      }
      return path
    })
    for (const path of paths) for (let k = 1; k < path.length; k++) {
      const { layers, clocks, at } = path[k], before = path[k - 1]
      for (const [name, { rates, up }] of Object.entries(layers)) {
        const step = Object.entries(rates).reduce((sum, [clock, rate]) => sum + rate * (clocks[clock] - before.clocks[clock]), 0)
        assert.ok(Math.abs(at[name] - before.at[name] - (up ? step : -step)) < 1e-6, `${name}, ${key}, picture ${k}: ${at[name] - before.at[name]}, not ${step}`)
      }
    }
  }
})

test('a copy for a photo goes its own way', () => {
  const sums = new LayerClocks(), at = (s, age, one = sums) => one.follow(waterLayers(s, true), clocksAt(age))
  at(plain, day)
  const copy = sums.fork(), wide = { ...plain, fallScale: plain.fallScale + .4 }
  const own = at(wide, day + 1, copy)
  assert.deepEqual(at(wide, day + 1), own)
  at(plain, day + 2, copy)
  assert.deepEqual(at(wide, day + 1), own)
})

/** Every place in the shaders where a layer gets its pace: its name, and the pace as text with the names in it worked out. */
const paced = Object.entries(shaders).flatMap(([file, text]) => Array.from(text.matchAll(/(?<!fn )\b(?:clockScaled|layerScaled)\(/g), ({ 0: call, index }) => {
  let depth = 0, end = index + call.length - 1
  const parts = ['']
  do {
    const c = text[end++]
    depth += { '(': 1, ')': -1 }[c] ?? 0
    if (c === ',' && depth === 1) parts.push('')
    else parts[parts.length - 1] += c
  } while (depth)
  const before = text.slice(Math.max(0, text.lastIndexOf('\nfn ', index), text.lastIndexOf('@fragment fn ', index)), index)
  const grown = (code, deep = 0) => code.replace(/(?<![.\w])([a-z]\w*)\b(?!\()/gi, (word) => {
    const given = deep < 6 && Array.from(before.matchAll(new RegExp(`(?:let|var) ${word}=([^;]*);`, 'g'))).at(-1)
    return given ? `(${grown(given[1], deep + 1)})` : word
  })
  return { file, name: parts.at(-1).replace(')', '').trim(), pace: grown(parts.at(-2)) }
})).filter(({ name }) => /^[A-Z_]+$/.test(name))
const own = (name) => name.toLowerCase().replace(/_(\w)/g, (_, c) => c.toUpperCase())

test('the shaders know the layers by the same numbers', () => {
  const numbers = Object.fromEntries(Array.from(shaders['common.wgsl'].matchAll(/const ([A-Z_]+)=(\d+)u;/g), ([, name, n]) => [own(name), Number(n)]))
  assert.deepEqual(numbers, Object.fromEntries(Object.keys(waterLayers(plain, true)).map((name, i) => [name, i])))
  assert.deepEqual([...new Set(paced.map(({ name }) => own(name)))].sort(), Object.keys(numbers).filter((name) => name !== 'mesh' && name !== 'sheet').sort())
})

test('the sums and the shaders run each layer at the same pace', () => {
  const other = Object.fromEntries(Object.entries(moves).map(([key, by]) => [key, plain[key] + by]))
  for (const patch of [plain, { ...plain, ...other }, scene('Mirror Test'), scene('Mirror Test', { fallScale: .35, viscosity: 300 })]) {
    const { renderer, device, output, maps, rig, sim, s } = setup({ ...patch, quality: 'Low' })
    try {
      renderer.render(output, rig, sim, s, 0)
      const data = device.log.uniforms.find((u) => u.length === globalsLength)
      const g = new Proxy({}, { get: (_, name) => Object.fromEntries(readGlobal(data, name).slice(0, 4).map((v, i) => ['xyzw'[i], v])) })
      const layers = waterLayers(s, /hotorealistic/.test(s.look))
      for (const { file, name, pace } of paced) {
        const { by, rates, within } = layers[own(name)]
        // The pool's own pace is not a factor on a layer before it.
        const wanted = within || name !== 'POOL' ? by : Object.values(rates).reduce((sum, rate) => sum + rate, 0) / (1 + .61 * g.sugar.w)
        const got = new Function('g', 'max', 'sqrt', 'vec2f', `return ${pace}`)(g, Math.max, Math.sqrt, (x, y) => ({ x, y }))
        assert.ok(Math.abs(got - wanted) < 1e-6 * Math.max(1, Math.abs(wanted)), `${file}, ${name}: ${pace} is ${got} and not ${wanted}`)
      }
    } finally {
      renderer.destroy(); maps.destroy(); output.destroy()
    }
  }
})

import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { inBlocks } from './src/sim/long-clock'
      export { LayerClocks, patternRound, poolPatterns, sheetPatterns, waterLayers } from './src/sim/layer-clocks'
      export { envelope, pulsePlaces } from './src/sim/cascade'
      export { SwellClock, swellTurns } from './src/sim/ripples'
      export { PaceClocks, patternPace } from './src/sim/pace-clocks'
      export { gustAtOrigin } from './src/sim/weather-input'
      export { modulate } from './src/sim/modulation'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
  loader: { '.bin': 'binary', '.wgsl': 'text' },
})
const { envelope, gustAtOrigin, inBlocks, LayerClocks, modulate, PaceClocks, patternPace, patternRound, poolPatterns, pulsePlaces, sheetPatterns, SwellClock, swellTurns, waterLayers } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const folder = 'src/gpu/'
const shaders = Object.fromEntries(await Promise.all((await readdir(folder)).filter((name) => name.endsWith('.wgsl'))
  .map(async (name) => [name, (await readFile(folder + name, 'utf8')).replace(/\/\/[^\n]*/g, '')])))
const scene = (name, patch) => ({ ...m.preset(m.presets.findIndex((p) => p.name === name)), ...patch })
const plain = m.preset(0), day = 86400
const clocksAt = (age) => ({ flights: age / 1.17, seconds: age, beads: age / 1.17 - 40, splash: age / 1.08, lip: age, scene: age })

/** The same sums that the shader does with those numbers, in double precision. */
const places = (layers, shifts, clocks) => {
  const over = {}, whole = {}
  Object.entries(layers.shader).forEach(([name, { rates, by, within, up }], i) => {
    const sign = up ? 1 : -1
    const start = within ? by * over[within] : Object.entries(rates).reduce((sum, [clock, rate]) => sum + sign * rate * inBlocks(clocks[clock])[0], 0)
    over[name] = start + shifts[2 * i]
    whole[name] = 512 * shifts[2 * i + 1]
  })
  return Object.fromEntries(Object.keys(layers.shader).map((name) => [name, over[name] + whole[name]]))
}
/** How far a pattern should be, in its cells: down the sheet, so less what has gone by. */
const gone = (layers, name, clocks) => {
  const [layer, cells] = sheetPatterns[name]
  return -cells * Object.entries(layers.pixels[layer]).reduce((sum, [clock, rate]) => sum + rate * clocks[clock], 0)
}
const names = Object.keys(sheetPatterns)
/** The shortest way round. */
const round = (place) => place - patternRound * Math.round(place / patternRound)

test('while no setting moves, a layer is where its clock is, and nothing is added in the first blocks', () => {
  for (const s of [plain, scene('Mirror Test'), { ...plain, liquidMix: 40 }]) for (const age of [0, 400, 7 * day]) {
    const sums = new LayerClocks(), layers = waterLayers(s, true)
    for (const later of [0, 1 / 60, 900]) {
      const clocks = clocksAt(age + later), { shifts, places: come } = sums.follow(layers, clocks), at = places(layers, shifts, clocks)
      if (age + later < 440) assert.ok(shifts.every((shift) => shift === 0))
      if (age + later < 440) names.forEach((name, i) => { assert.ok(Math.abs(come[i] - gone(layers, name, clocks)) < 1e-9 || Math.abs(gone(layers, name, clocks)) > patternRound / 2, name) })
      names.forEach((name, i) => { assert.ok(Math.abs(round(come[i] - gone(layers, name, clocks))) < 1e-5, `${name} after ${age} s`) })
      for (const [name, { rates, up }] of Object.entries(layers.shader)) {
        const place = Object.entries(rates).reduce((sum, [clock, rate]) => sum + rate * clocks[clock], 0)
        assert.ok(Math.abs(at[name] - (up ? place : -place)) < 1e-6 * Math.max(1, Math.abs(place) / 1e5), `${name} after ${age} s: ${at[name]}, not ${up ? place : -place}`)
      }
    }
  }
})

const moves = { fallScale: .3, cellScale: .4, frothSize: .5, syrupBubble: 2, magmaPlate: 30, sandGrain: .4, viscosity: 40, liquidMix: 60,
  syrupCoils: .7, travel: .6, eddies: .4, current: .3, foamDrift: .5 }

// These clocks read individual settings. Keep a distinct frame for every
// step, including the previous ripple spacing, without copying the full scene.
const stepped = (key, by, k) => Object.assign(m.draftFrame(plain), {
  [key]: plain[key] + by * Math.min(1, Math.max(0, k - 20) / 40),
})

test('a layer moves on at its new pace from where it is, whatever the age of the scene', () => {
  for (const photoreal of [true, false]) for (const [key, by] of Object.entries(moves)) {
    const paths = [30, 7 * day].map((age) => {
      const sums = new LayerClocks(), path = []
      for (let k = 0; k <= 90; k++) {
        const s = stepped(key, by, k)
        s.liquidB = 'Honey'
        const clocks = clocksAt(age + k / 60), layers = waterLayers(s, photoreal)
        if (k === 40) assert.deepEqual(layers, waterLayers({ ...plain, liquidB: 'Honey', [key]: plain[key] + by / 2 }, photoreal))
        const { shifts, places: come, pool } = sums.follow(layers, clocks)
        path.push({ layers, clocks, come, pool, at: places(layers, shifts, clocks) })
      }
      return path
    })
    for (const path of paths) for (let k = 1; k < path.length; k++) {
      const { layers, clocks, at, come, pool } = path[k], before = path[k - 1]
      const [water, current] = ['pool', 'current'].map((name) => Object.entries(layers.pixels[name]).reduce((sum, [clock, rate]) => sum + rate * (clocks[clock] - before.clocks[clock]), 0))
      Object.values(poolPatterns).flat().forEach(([across, down], i) => {
        const step = across * water + down * current
        assert.ok(Math.abs(round(pool[i] - before.pool[i] - step)) < 1e-5, `pool ${i}, ${key}, picture ${k}: ${round(pool[i] - before.pool[i])}, not ${step}`)
      })
      names.forEach((name, i) => {
        const step = gone(layers, name, clocks) - gone(layers, name, before.clocks)
        assert.ok(Math.abs(round(come[i] - before.come[i] - step)) < 1e-5, `${name}, ${key}, picture ${k}: ${round(come[i] - before.come[i])}, not ${step}`)
      })
      for (const [name, { rates, up }] of Object.entries(layers.shader)) {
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

/** The text of a call from its name on, and its arguments. */
const calls = (text, pattern) => Array.from(text.matchAll(pattern), ({ 0: call, index }) => {
  let depth = 0, end = index + call.length - 1
  const parts = ['']
  do {
    const c = text[end++]
    depth += { '(': 1, ')': -1 }[c] ?? 0
    if (c === ',' && depth === 1) parts.push('')
    else parts[parts.length - 1] += c
  } while (depth)
  return { index, end, parts: [parts[0].slice(1), ...parts.slice(1, -1), parts.at(-1).slice(0, -1)] }
})
const constants = (from, to) => {
  const text = shaders['common.wgsl'], part = text.slice(text.indexOf(`const ${from}=`), text.indexOf(`fn ${to}(`))
  return Object.fromEntries(Array.from(part.matchAll(/const ([A-Z_]+)=(\d+)u;/g), ([, name, n]) => [own(name), Number(n)]))
}
const inOrder = (record) => Object.fromEntries(Object.keys(record).map((name, i) => [name, i]))

test('the shaders know the layers and the patterns by the same numbers', () => {
  const layers = constants('MESH', 'clockScaled')
  assert.deepEqual(layers, inOrder(waterLayers(plain, true).shader))
  assert.deepEqual([...new Set(paced.map(({ name }) => own(name)))].sort(), Object.keys(layers).filter((name) => name !== 'mesh' && name !== 'sheet').sort())
  assert.deepEqual(constants('SWIRL', 'carried'), inOrder(sheetPatterns))
  // Shaders that share these files must not give one of the names another number.
  const everywhere = Object.values(shaders).join('\n')
  for (const [, name] of shaders['common.wgsl'].slice(shaders['common.wgsl'].indexOf('const MESH='), shaders['common.wgsl'].indexOf('fn carried(')).matchAll(/const ([A-Z_]+)=\d+u;/g))
    assert.equal(everywhere.match(new RegExp(`const ${name}\\b`, 'g')).length, 1, name)
})

/** Across a sheet no clock runs. So the place down it alone, for a sheet that has come
 * this far from the lip, with all the warps of the noise at rest. */
const down = (code, before, lane, g, marks) => {
  const places = new Set(['uv', 'warpUV', 'packet', 'face', 'packetUV', 'comb', 'track', 'trace', 'along', 'size', 'at'])
  const only = (part) => {
    const [vector] = calls(part, /\bvec2f\(/g)
    return vector ? only(`${part.slice(0, vector.index)}(${vector.parts.at(-1)})${part.slice(vector.end)}`) : part.replace(/\b([a-zA-Z_]\w*)\.\w+/g, (all, name) => (name === 'g' ? all : places.has(name) ? name : '0'))
  }
  const grown = (part, deep = 0) => only(part).replace(/(?<![.\w])([a-zA-Z_]\w*)\b(?!\()/g, (name) => {
    const given = places.has(name) && deep < 8 && Array.from(before.matchAll(new RegExp(`let ${name}=([^;]*);`, 'g'))).at(-1)
    return given ? `(${grown(given[1], deep + 1)})` : name
  })
  // The sheet hands its place on to the cataract. What a name else stands for is a warp.
  const known = {
    phaseTime: lane, lane, phase: lane, run: lane, uv: 1.74 * lane, large: 28 * marks, small: 2.1 * 28 * marks,
    g, max: Math.max, sqrt: Math.sqrt, exp2: (x) => 2 ** x, realOctave: () => 1,
  }
  return new Function('known', `with(known){return ${grown(code)}}`)(new Proxy(known, { has: () => true, get: (_, name) => (name === Symbol.unscopables ? undefined : name in known ? known[name] : 0) }))
}

test('the patterns come down the sheet as fast as the shaders draw them there', () => {
  for (const patch of [plain, { ...plain, fallScale: 1.37, cellScale: 1.8, frothSize: .7 }, { ...plain, fallScale: .3, realHeight: 190, realClumpSize: .7 }]) {
    const { renderer, device, output, maps, rig, sim, s } = setup({ ...patch, quality: 'Low' })
    try {
      renderer.render(output, rig, sim, s, 0)
      const data = device.log.uniforms.find((u) => u.length === globalsLength)
      const g = new Proxy({}, { get: (_, name) => Object.fromEntries(readGlobal(data, name).slice(0, 4).map((v, i) => ['xyzw'[i], v])) })
      const { pixels } = waterLayers(s, true), marks = pixels.marks.flights, total = (rates) => Object.values(rates).reduce((sum, rate) => sum + rate), seen = new Set()
      for (const [file, text] of Object.entries(shaders)) for (const { index, parts: [code, name] } of calls(text, /(?<!fn )\bcarried\(/g)) {
        const [layer, cells] = sheetPatterns[own(name)], before = text.slice(Math.max(0, text.lastIndexOf('\nfn ', index)), index)
        // The shader's own unit is a unit of the sheet, or a flight.
        const wanted = cells * total(pixels[layer]) / (pixels[layer].flights ? 1 : total(pixels.sheet))
        const got = down(code, before, 1, g, marks) - down(code, before, 0, g, marks)
        assert.ok(Math.abs(got - wanted) < 2e-5 * wanted, `${file}, ${name}: ${got}, not ${wanted}`)
        seen.add(own(name))
      }
      assert.deepEqual([...seen].sort(), [...names].sort())
    } finally {
      renderer.destroy(); maps.destroy(); output.destroy()
    }
  }
})

test('the sums and the shaders run each layer at the same pace', () => {
  const other = Object.fromEntries(Object.entries(moves).map(([key, by]) => [key, plain[key] + by]))
  for (const patch of [plain, { ...plain, ...other }, scene('Mirror Test'), scene('Mirror Test', { fallScale: .35, viscosity: 300 })]) {
    const { renderer, device, output, maps, rig, sim, s } = setup({ ...patch, quality: 'Low' })
    try {
      renderer.render(output, rig, sim, s, 0)
      const data = device.log.uniforms.find((u) => u.length === globalsLength)
      const g = new Proxy({}, { get: (_, name) => Object.fromEntries(readGlobal(data, name).slice(0, 4).map((v, i) => ['xyzw'[i], v])) })
      const layers = waterLayers(s, /hotorealistic/.test(s.look)).shader
      for (const { file, name, pace } of paced) {
        const { by: wanted } = layers[own(name)]
        const got = new Function('g', 'max', 'sqrt', 'vec2f', `return ${pace}`)(g, Math.max, Math.sqrt, (x, y) => ({ x, y }))
        assert.ok(Math.abs(got - wanted) < 1e-6 * Math.max(1, Math.abs(wanted)), `${file}, ${name}: ${pace} is ${got} and not ${wanted}`)
      }
    } finally {
      renderer.destroy(); maps.destroy(); output.destroy()
    }
  }
})

test('each clock comes to the shaders as what is over its whole blocks, and those blocks', () => {
  const readers = Array.from(shaders['common.wgsl'].matchAll(/fn (\w+)\((\w+):f32\)->Fallen\{return Fallen\(([^,]*),1\.,([^,)]*)\);\}/g))
  assert.deepEqual(readers.map(([, name]) => name).sort(), ['beadFlight', 'beadSeconds', 'fallFlight', 'fallSeconds', 'sceneSeconds', 'splashClock', 'splashFlight', 'waterSeconds', 'weightSeconds'])
  const { renderer, device, output, maps, rig, sim, s } = setup({ quality: 'Low' })
  try {
    const at = [7 * day, 7 * day + 1].map((time) => {
      sim.time = time
      sim.transit.advance(s, time === 7 * day ? time : 1, 6, 1.2, time)
      renderer.render(output, rig, sim, s, 0)
      const data = device.log.uniforms.findLast((u) => u.length === globalsLength)
      const g = new Proxy({}, { get: (_, name) => Object.fromEntries(readGlobal(data, name).map((v, i) => ['xyzw'[i], v])) })
      return Object.fromEntries(readers.map(([, name, by, over, blocks]) => {
        const read = (text) => new Function('g', by, `return ${text}`)(g, 0)
        assert.ok(Math.abs(read(over)) <= 512, `${name} hands over ${read(over)}`)
        return [name, read(over) + 512 * read(blocks)]
      }))
    })
    assert.ok(Math.abs(at[1].sceneSeconds - 7 * day - 1 - sim.remainder) < 1e-3)
    // The seconds of the falls, which stand still at times, against those of the scene.
    const data = device.log.uniforms.findLast((u) => u.length === globalsLength), [seconds] = readGlobal(data, 'cascadePhase'), [blocks] = readGlobal(data, 'fallBlocks')
    const [, , over, whole] = readGlobal(data, 'metalBlocks'), [, ahead] = /fn sceneAhead\(\)->f32\{return ([^;]*);/.exec(shaders['common.wgsl'])
    const g = { metalBlocks: { z: over, w: whole }, cascadePhase: { x: seconds }, fallBlocks: { x: blocks } }
    assert.ok(Math.abs(new Function('g', `return ${ahead}`)(g) - at[1].sceneSeconds + at[1].fallSeconds) < 1e-3)
    for (const [name, clock] of Object.entries(at[1])) assert.ok(Math.abs(Math.abs(clock - at[0][name]) - .9) < .45, `${name} goes on by ${clock - at[0][name]} in a second`)
  } finally {
    renderer.destroy(); maps.destroy(); output.destroy()
  }
})

test('the river sends its pulses at the same times, whatever the age of the scene', () => {
  const start = shaders['common.wgsl'].indexOf('fn riverPulse('), text = shaders['common.wgsl'].slice(shaders['common.wgsl'].indexOf('{', start) + 1, shaders['common.wgsl'].indexOf('\n}', start))
  const pulse = new Function('g', 't', 'fract', 'min', 'mix', 'smoothstep', 'sin', 'abs', 'floor', text.replace(/\blet\b/g, 'const').replace(/\blength\b/g, 'whole'))
  const maths = [(x) => x - Math.floor(x), Math.min, (a, b, u) => a + (b - a) * u, (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u) }, Math.sin, Math.abs, Math.floor]
  const s = { ...plain, pulse: 70, attack: .7, hold: 1.1, decay: .93, sputter: 60, sputterHz: 1.37, sputterDrift: 50, sputterDuty: 45 }
  const vector = (...v) => Object.fromEntries(v.map((part, i) => ['xyzw'[i], part]))
  for (const age of [3, 700, 7 * day, -7 * day]) for (let k = 0; k < 60; k++) {
    const time = age + k / 13, g = { timing: vector(s.attack, s.hold, s.decay, s.pulse / 100), valve: vector(s.sputter / 100, s.sputterHz, s.sputterDuty / 100, s.sputterDrift / 100), pulsePlaces: vector(...pulsePlaces(s, time)) }
    const drawn = pulse(g, inBlocks(time)[0], ...maths)
    assert.ok(Math.abs(drawn - envelope(time, s)) < 1e-6, `after ${time} s: ${drawn}, not ${envelope(time, s)}`)
  }
})

test('the patterns of the pool go as far as the shader draws them there', () => {
  const s = { ...plain, travel: 1.3, eddies: .8, current: .4 }
  for (const age of [100, 7 * day]) {
    const clocks = clocksAt(age), layers = waterLayers(s, true), { pool } = new LayerClocks().follow(layers, clocks)
    const [water, current] = ['pool', 'current'].map((name) => Object.entries(layers.pixels[name]).reduce((sum, [clock, rate]) => sum + rate * clocks[clock], 0))
    // The water at rest that has come here now, in quarters of a metre.
    const from = [.33 * water, -current]
    const cells = { wrinkles: from, crossWrinkles: [1.3 * from[1] + .7 * water, 1.3 * from[0] + .7 * water], churn: from.map((v) => 1.3 * v), bubbling: from.map((v) => 5.3 * v), rafts: from.map((v) => 2.57 * v), foamCells: from.map((v) => 6.5 * v), glints: [-1.8 * water, -1.8 * water] }
    assert.deepEqual(Object.keys(cells), Object.keys(poolPatterns))
    Object.values(cells).flat().forEach((place, i) => { assert.ok(Math.abs(round(pool[i] - place)) < 1e-5, `${Object.keys(cells)[i >> 1]} after ${age} s`) })
    assert.ok(Math.abs(pool[14] - (.5 * water) % 1) < 1e-6)
  }
  const text = shaders['waterline.wgsl'] + shaders['pool.wgsl'], used = calls(text, /(?<!fn )\bonCurrent\(/g).map(({ parts }) => parts)
  const names = Array.from(text.slice(0, text.indexOf('fn onCurrent(')).matchAll(/const ([A-Z_]+)=(\d)u;/g), ([, name, n]) => [own(name), Number(n)])
  assert.deepEqual(Object.fromEntries(names), inOrder(poolPatterns))
  const scale = { wrinkles: 'at', crossWrinkles: 'at.yx*1.3', churn: 'q*1.3+micro*2.', bubbling: 'q*5.3+turbulence*3.', rafts: 'q*2.57+micro*.85', foamCells: 'q*6.5+curl', glints: 'p.xz*37.' }
  // Rare materials scale the wrinkles, which start from q too.
  for (const [place, name] of used) assert.equal(place.replace(/\bq[01]\b/, 'q').replace(/^q$/, 'at'), scale[own(name)])
  assert.deepEqual([...new Set(used.map(([, name]) => own(name)))].sort(), Object.keys(poolPatterns).sort())
})

/** The shortest way from one angle to the other. */
const turned = (from, to) => (((to - from) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI

test('spiral foam keeps its angle across speed and radius edits, reversal and freezing', () => {
  const sums = new LayerClocks()
  const s = { ...plain, viscosity: 0, fluidity: 1, freeze: 0, whirlRadius: 1, whirlSpeed: 2 }
  const at = (time) => sums.follow(waterLayers(s, true), clocksAt(7 * day + time)).places[31]
  const start = at(0)
  s.whirlSpeed = -3
  s.whirlRadius = .75
  assert.ok(Math.abs(turned(start, at(0))) < 1e-6)
  const next = at(.25)
  assert.ok(Math.abs(turned(start, next) + .38) < 1e-6)
  s.freeze = 100
  assert.ok(Math.abs(turned(next, at(30))) < 1e-6)
})

test('the ring of waves around the foot goes on from where it is, whatever the age of the scene', () => {
  const body = /fn plungeRing\(delta:vec2f,feed:f32\)->f32\{[^}]*return ([^;]*);/.exec(shaders['waterline.wgsl'])[1]
  const phase = new Function('impact', 'g', `return ${/sin\((impact[^)]*)\)/.exec(body)[1]}`)
  const at = (s, pool) => phase(1.3, { wakeSize: { w: s.rippleBands }, poolPlaces: { 3: { w: pool[15] } } })
  const pace = (s) => 6.5 * s.travel * s.rippleRate / s.rippleBands
  for (const [key, by] of Object.entries({ rippleRate: .7, travel: .6, rippleBands: .8 })) for (const age of [30, 300, 7 * day, -7 * day]) {
    const sums = new LayerClocks()
    let before
    for (let k = 0; k <= 90; k++) {
      const s = stepped(key, by, k)
      const now = at(s, sums.follow(waterLayers(s, true), clocksAt(age + k / 60)).pool)
      if (k <= 20) assert.ok(Math.abs(turned(now, 1.3 * 8 / s.rippleBands - (age + k / 60) * pace(s))) < 1e-5, 'nothing is added while no setting moves')
      // Another spacing moves the crests that are there, but only by the distance itself.
      if (before) {
        const step = turned(before.now, now), wanted = 1.3 * 8 * (1 / s.rippleBands - 1 / before.s.rippleBands) - pace(s) / 60
        assert.ok(Math.abs(step - wanted) < 1e-5, `${key} after ${age} s, picture ${k}: ${step}, not ${wanted}`)
      }
      before = { now, s }
    }
  }
  const { renderer, device, output, maps, rig, sim, s } = setup({ quality: 'Low', rippleRate: 1.4, travel: 1.2 })
  try {
    sim.time = 7 * day
    renderer.render(output, rig, sim, s, 0)
    const drawn = readGlobal(device.log.uniforms.find((u) => u.length === globalsLength), 'poolPlaces')[15]
    assert.ok(Math.abs(turned(drawn, 7 * day * pace(s))) < 1e-3, `${drawn}`)
  } finally {
    renderer.destroy(); maps.destroy(); output.destroy()
  }
})

test('a syrup cord and the dye that comes down it coil together while Turns moves', () => {
  assert.match(shaders['common.wgsl'], /let coil=clockAngle\(clockScaled\(fallFlight\(0\.\),g\.coiling\.y,COILS\),-2\.\*PI,seed\)\+31\.\*\(1\.-t\);/)
  for (const age of [30, 7 * day]) {
    const views = [0, 1, 2].map(() => setup({ ...scene('Ribbon Candy, Still Warm'), quality: 'Low' })), { rig, sim, s } = views[0]
    try {
      const { coils: n } = constants('MESH', 'clockScaled')
      // The same sum as in syrupBend(), at the foot.
      const cord = (from, now, { renderer, device, output } = views[0]) => {
        renderer.render(output, rig, from, now, 0)
        const data = device.log.uniforms.findLast((u) => u.length === globalsLength), one = (name, i) => readGlobal(data, name)[i]
        return -2 * Math.PI * (-one('cascadePhase', 1) * one('coiling', 1) + one('layerShifts', 2 * n)) - .72
      }
      const dye = (from, now) => m.dyeCurrent(now, from.transit, from.time).landing()[7]
      const together = (from, now, when, view) => {
        const apart = turned(dye(from, now), cord(from, now, view))
        assert.ok(Math.abs(apart) < 2e-3, `${apart} rad apart ${when}, after ${age} s`)
      }
      sim.time = age
      const usual = s.syrupCoils
      let before
      for (let k = 0; k <= 80; k++) {
        s.syrupCoils = usual + .5 * Math.min(1, Math.max(0, k - 10) / 60)
        sim.tick(s)
        together(sim, s, `in step ${k}`)
        const now = dye(sim, s), step = 2 * Math.PI * s.syrupCoils * s.fallDirection * m.STEP / m.airTime(s)
        if (before !== undefined) assert.ok(Math.abs(turned(before, now) - step) < 5e-3, `the coils go on by ${turned(before, now)} in step ${k}, not ${step}`)
        before = now
      }
      // A slider that moves between two steps, as while the scene is paused.
      const still = dye(sim, s), wide = { ...s, syrupCoils: s.syrupCoils + .3 }
      together(sim, wide, 'with a new setting before the next step')
      assert.ok(Math.abs(turned(still, dye(sim, wide))) < 1e-6)
      const text = m.sceneJSON(s, rig, sim, 0)
      const copies = (from, now) => {
        const opened = new m.Simulation(), photo = from.forkForPhoto(), { settings } = m.restoreScene(m.sceneJSON(now, rig, from, 0), new m.CameraRig(), opened)
        // Each in a picture of its own, which has not seen Turns move.
        for (const [each, view] of [[opened, views[1]], [photo, views[2]]]) {
          assert.ok(Math.abs(turned(dye(from, now), dye(each, settings))) < 1e-6, 'a copy has the same coils')
          together(each, settings, 'in a copy', view)
          for (let k = 0; k < 5; k++) each.tick(settings)
          together(each, settings, 'in a copy that went on', view)
        }
      }
      copies(sim, s)
      copies(sim, wide)
      // Turns moves for the first time while the scene is paused.
      const fresh = new m.Simulation(), first = { ...s, syrupCoils: usual }
      fresh.time = age
      for (let k = 0; k < 5; k++) fresh.tick(first)
      assert.equal(JSON.parse(m.sceneJSON(first, rig, fresh, 0)).physics.transit.coils, undefined, 'a file has them only if Turns has moved')
      copies(fresh, wide)
      // Dye laid before its time ends where the cord is.
      assert.ok(sim.dye.prime({ ...s, dyeLead: 2 }, sim.time, undefined, true, sim.transit.coilLead(s)))
      const filled = turned(dye(sim, s), sim.dye.landing[7])
      assert.ok(Math.abs(filled) < 2e-3, `dye that fills the pool ends ${filled} rad from the cord`)
      for (const coils of [[1], 'long', [3, 1], [0, null]]) {
        const data = JSON.parse(text)
        data.physics.transit.coils = coils
        assert.throws(() => m.restoreScene(JSON.stringify(data), new m.CameraRig(), new m.Simulation()))
      }
    } finally {
      for (const { renderer, output, maps } of views) { renderer.destroy(); maps.destroy(); output.destroy() }
    }
  }
})

test('the long waves of the pool go on from where they are, whatever the age of the scene', () => {
  for (const [key, by] of Object.entries({ travel: .6, fluidity: .3, gravity: 4, waveK: 1.2, pi: .4 })) for (const age of [0, 30, 7 * day]) {
    const clock = new SwellClock(), dt = 1 / 120
    let time = age, before
    for (let k = 0; k <= 90; k++, time += dt) {
      const s = stepped(key, by, k)
      if (k <= 20) assert.deepEqual(clock.turns(s, time), swellTurns(s, time), 'nothing is added while no setting moves')
      clock.follow(s, time)
      const now = clock.turns(s, time), pace = swellTurns(s, dt)
      if (before) now.forEach((turn, i) => {
        const step = turned(before[i], turn)
        // The pace itself moves a little within the step.
        assert.ok(Math.abs(step - pace[i]) < 1e-3, `${key} after ${age} s, wave ${i}, step ${k}: ${step}, not ${pace[i]}`)
      })
      before = now
    }
    assert.ok(clock.turns(plain, time + 9).every((turn, i) => turn === swellTurns(plain, time + 9)[i]), 'another time starts them anew')
  }
})

test('the pool in the picture and the pool that things float on have the same waves', () => {
  const calls = Array.from(shaders['common.wgsl'].matchAll(/\*swell\(p,vec2f\([^)]*\),[^,]*,g\.swellTurns\.(\w)\)/g), ([, wave]) => wave)
  assert.deepEqual(calls, ['x', 'y', 'z', 'w'])
  const { renderer, device, output, maps, rig, sim, s } = setup({ quality: 'Low', ripple: 60, floodDepth: 0, whirlSpeed: 0, hardFloor: false })
  try {
    sim.time = 7 * day
    const heights = []
    for (let k = 0; k < 40; k++) {
      sim.tick(s)
      if (k >= 10 && k < 30) s.travel += .01
      heights.push(sim.poolLevel(s, 1.2, 2.3))
    }
    const jump = Math.max(...heights.slice(1).map((height, i) => Math.abs(height - heights[i])))
    assert.ok(jump < .004, `the surface jumps by ${jump} m`)
    renderer.render(output, rig, sim, s, 0)
    const data = device.log.uniforms.find((u) => u.length === globalsLength)
    const wanted = sim.swell.turns(s, sim.time + sim.remainder)
    assert.ok(readGlobal(data, 'swellTurns').every((turn, i) => Math.abs(turn - wanted[i]) < 1e-6))
    assert.notDeepEqual(wanted, swellTurns(s, sim.time + sim.remainder))
  } finally {
    renderer.destroy(); maps.destroy(); output.destroy()
  }
})

/** What sets the pace of each pattern in pace-clocks.ts, and how far it moves here. */
const paces = {
  sway: { breeze: .4, pi: .5 }, gusts: { breeze: .4, pi: .5, gustPeriod: 3 },
  arms: { whirlSpeed: 3, whirlRadius: .6, freeze: 40, fluidity: .3, viscosity: 40 },
  glow: { capGlow: 1.2 }, demo: { demoRate: .7 }, marbling: { mixSpeed: .5 }, bends: { rate: .3, pi: .5 }, drips: { iceDrip: .4 },
  dance: { shroomTempo: .8 }, drift: { capDrift: 4 }, cycle: { capCycle: -3 }, band: { glowTravel: 75 },
}

test('a pattern goes on at its new pace from where it is, whatever the age of the scene', () => {
  assert.deepEqual(Object.keys(patternPace(plain)), Object.keys(paces))
  const swirling = { ...plain, whirlSpeed: 4 }
  for (const [name, by] of Object.entries(paces)) for (const [key, far] of Object.entries(by)) for (const age of [0, 30, 7 * day]) {
    const clock = new PaceClocks(patternPace), dt = 1 / 120
    let time = age, before
    for (let k = 0; k <= 90; k++, time += dt) {
      const s = Object.assign(Object.create(swirling), { [key]: swirling[key] + far * Math.min(1, Math.max(0, k - 20) / 40) }), pace = patternPace(s)[name]
      if (k <= 20) assert.equal(clock.apart(s, time)[name], 0, 'nothing is added while no setting moves')
      clock.follow(s, time)
      const now = pace * time + clock.apart(s, time)[name]
      if (before !== undefined) assert.ok(Math.abs(now - before - pace * dt) < 1e-3 * dt * Math.max(1, Math.abs(pace)) + 2e-9 * Math.abs(now) + Math.abs(far) * dt / 20,
        `${name} with ${key} after ${age} s, step ${k}: ${now - before}, not ${pace * dt}`)
      before = now
    }
    assert.equal(clock.apart(swirling, time + 9)[name], 0, 'another time starts them anew')
  }
})

test('editing mushroom motion and reversing a glow wave keep the paused picture in place', () => {
  const s = { ...plain, shroomTempo: 1.2, capDrift: 4, capCycle: -3, glowTravel: -80 }
  const edited = { ...s, shroomTempo: 2, capDrift: -2, capCycle: 0, glowTravel: 80 }
  const clock = new PaceClocks(patternPace), time = 650
  clock.follow(s, time)
  const shifts = clock.apart(edited, time)
  for (const name of ['dance', 'drift', 'cycle', 'band']) {
    const before = patternPace(s)[name] * time
    const after = patternPace(edited)[name] * time + shifts[name]
    assert.ok(Math.abs(after - before) < 1e-9, name)
    assert.notEqual(shifts[name], 0)
  }
  assert.deepEqual(clock.fork().apart(edited, time), shifts)
})

/** How fast patterns go in twenty seconds of a scene, against their slowest and their fastest pace. */
const steady = (name, ...patterns) => {
  const s = scene(name), dt = 1 / 4
  for (const age of [5, 600, 3600]) {
    const clock = new PaceClocks(patternPace, 1), pace = [], place = []
    for (let k = 0; k <= 80; k++) {
      const time = age + k * dt, live = modulate(s, time)
      clock.follow(live, time)
      const now = patternPace(live), apart = clock.apart(live, time)
      pace.push(now)
      place.push(Object.fromEntries(patterns.map((pattern) => [pattern, now[pattern] * time + apart[pattern]])))
    }
    for (const pattern of patterns) {
      const own = pace.map((now) => now[pattern]), low = Math.min(...own), high = Math.max(...own)
      const seen = place.slice(1).map((now, k) => (now[pattern] - place[k][pattern]) / dt)
      assert.ok(high > low, `${name} has nothing that moves the pace of ${pattern}`)
      assert.ok(Math.min(...seen) > low - 1e-3 && Math.max(...seen) < high + 1e-3,
        `${name}, ${pattern} after ${age} s: ${Math.min(...seen)} to ${Math.max(...seen)}, not ${low} to ${high}`)
    }
  }
}

test('plants in a scene with an oscillator on Sway speed sway after an hour as they did at first', () => {
  for (const name of ['Macaws Hold Court', 'A Quorum of Frogs', 'The Grid Came Back Green', 'A Thousand Green Tomorrows', 'Parhelion Survey, 1973', 'The Field Without Us', 'The Kingfisher Road'])
    steady(name, 'sway', 'gusts')
})

test('the foam arms of a whirlpool with an oscillator on Swirl speed turn at their pace', () => {
  for (const name of ['Broken Orbit Club', 'Porcelain Eddy', 'Overtime at the Outfall']) steady(name, 'arms')
})

test('glowing mushrooms, picture effects, marbling, bent space and drips keep the pace that an oscillator gives them', () => {
  for (const [name, pattern] of [['The Spores Have Clocks', 'glow'], ['Prism Tide', 'demo'], ['Folded Halo', 'bends'], ['Through the Other Side', 'marbling'],
    ['The Lake Keeps Minutes', 'drips'], ['A Signal in the Sleet', 'drips']]) steady(name, pattern)
})

test('the picture, the wind sensor and a scene that opens paused have the same gusts', () => {
  const { renderer, device, output, maps, rig, sim, s } = setup({ quality: 'Low', foliage: true, wind: 3, gust: .8 })
  try {
    sim.time = 3600
    const winds = []
    for (let k = 0; k < 40; k++) {
      sim.tick(s)
      if (k >= 10 && k < 30) s.breeze += .01
      winds.push(gustAtOrigin(s, sim.time, sim.paces.apart(s, sim.time).gusts))
    }
    const jump = Math.max(...winds.slice(1).map((wind, i) => Math.abs(wind - winds[i])))
    assert.ok(jump < .01, `the wind jumps by ${jump}`)
    renderer.render(output, rig, sim, s, 0)
    const wanted = sim.paces.apart(s, sim.time + sim.remainder), data = device.log.uniforms.find((u) => u.length === globalsLength)
    assert.ok(wanted.sway < -500)
    assert.deepEqual([...readGlobal(data, 'paceShifts')], Object.values(wanted).map(Math.fround))
    // A photo goes on from the same place, and a new scene starts anew.
    assert.deepEqual(sim.forkForPhoto().paces.apart(s, sim.time), sim.paces.apart(s, sim.time))
    const old = new m.Simulation()
    old.time = 600.3
    old.paused = true
    const opened = new m.Simulation(), { settings } = m.restoreScene(m.sceneJSON(s, rig, old, 0), new m.CameraRig(), opened)
    const at = (breeze) => { const now = { ...settings, breeze }; return patternPace(now).sway * opened.time + opened.paces.apart(now, opened.time).sway }
    assert.equal(opened.paces.apart(settings, opened.time).sway, 0, 'it opens as it was saved')
    assert.ok(Math.abs(at(settings.breeze + .01) - at(settings.breeze)) < 1e-9, 'a slider moved in the pause leaves the plants where they are')
    sim.clear()
    assert.equal(sim.paces.apart(s, 0).sway, 0)
  } finally {
    renderer.destroy(); maps.destroy(); output.destroy()
  }
})

test('the bubbles over hot springs and lava vents rise at their pace, in a blend and under an oscillator', () => {
  const away = (from, to) => (time) => m.morph(scene(from), scene(to), Math.min(.999, (time - 600) / 1.5), false)
  const warm = scene('Warm Earth at Station Four')
  for (const [name, at] of [['Yellowstone', away('Yellowstone · Sky Vent', 'Antarctica · The Black Lead')],
    ['Steam in the Cedars', away('Steam in the Cedars', 'Rainforest A.M.')], ['Warm Earth', (time) => modulate(warm, time)]]) {
    const sim = new m.Simulation(), pace = [], seen = []
    sim.time = 600
    for (let k = 0, before; k < 180; k++) {
      const s = at(sim.time)
      sim.tick(s)
      // The first bubble, from 0 when it forms to 1 when it bursts.
      const now = sim.ventData[3]
      if (k) seen.push((now - before + 1) % 1)
      pace.push(m.boiling(s).frequency)
      before = now
    }
    assert.ok(Math.max(...pace) > 1.05 * Math.min(...pace), `${name} has nothing that moves the pace`)
    assert.ok(Math.max(...seen) < 1.13 * Math.max(...pace) / 120 + 1e-5,
      `${name}: a bubble comes ${(120 * Math.max(...seen)).toFixed(2)} times a second, not ${(1.12 * Math.max(...pace)).toFixed(2)}`)
  }
})

test('the picture, a photo and a scene that opens paused have the bubbles where they were', () => {
  const { renderer, output, maps, rig, sim, s } = setup({ quality: 'Low', temperature: 127, ventCount: 12 })
  try {
    sim.time = 3600
    const bubble = () => sim.ventData[3]
    for (let k = 0; k < 20; k++) {
      sim.tick(s)
      if (k >= 10) s.boilRate += .01
    }
    const before = bubble()
    s.boilRate += .01
    renderer.render(output, rig, sim, s, 0)
    assert.ok(Math.abs(bubble() - before) < 1e-6, `a slider moves the bubble from ${before} to ${bubble()}`)
    assert.deepEqual(sim.forkForPhoto().boils.apart(s, sim.time), sim.boils.apart(s, sim.time))
    const old = new m.Simulation()
    old.time = 600.3
    old.paused = true
    const opened = new m.Simulation(), { settings } = m.restoreScene(m.sceneJSON(s, rig, old, 0), new m.CameraRig(), opened)
    const at = (boilRate) => { const now = { ...settings, boilRate }; return m.boiling(now).frequency * opened.time + opened.boils.apart(now, opened.time).vents }
    assert.equal(opened.boils.apart(settings, opened.time).vents, 0, 'it opens as it was saved')
    assert.ok(Math.abs(at(settings.boilRate + .01) - at(settings.boilRate)) < 1e-9, 'a slider moved in the pause leaves the bubbles where they are')
    sim.clear()
    assert.equal(sim.boils.apart(s, 0).vents, 0)
  } finally {
    renderer.destroy(); maps.destroy(); output.destroy()
  }
})

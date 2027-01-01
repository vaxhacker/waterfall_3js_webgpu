import assert from 'node:assert/strict'
import { regressionScene } from './fixtures/scene.mjs'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { presetIndex, formerScene } from './packages/waterfall-core/src/sim/config'
      export * from './packages/waterfall-core/src/sim/math-figures'
      export { defaults, presets, preset } from './packages/waterfall-core/src/sim/settings'
      export { poolDisplacement } from './packages/waterfall-core/src/sim/ripples'
      export { equations, swellAt, topics } from './packages/waterfall-core/src/sim/equations'
      export { CascadeTransit } from './packages/waterfall-core/src/sim/cascade'
      export { airTime, fallTime, LIP, slopeSection } from './packages/waterfall-core/src/sim/nappe'
      export { slideCourse } from './packages/waterfall-core/src/sim/slide-flow'
      export { PaceClocks } from './packages/waterfall-core/src/sim/pace-clocks'
      export { mathFigures, splashPace } from './packages/waterfall-core/src/ui/math-figures'
      export { PlotPen, roundTicks } from './packages/waterfall-core/src/ui/plot-pen'
      export { ReadingHistory } from './packages/waterfall-core/src/ui/reading-trace'
    `,
    resolveDir: process.cwd(),
  },
  target: 'es2022', bundle: true, write: false, platform: 'node', format: 'esm',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const close = (a, b, epsilon = 1e-9) => assert.ok(Math.abs(a - b) <= epsilon, `${a} vs ${b}`)

/** A canvas that only checks what it is given. */
function sheet(log) {
  const gradient = { addColorStop: (at, color) => { assert.ok(at >= 0 && at <= 1); assert.doesNotMatch(String(color), /NaN|undefined/) } }
  return new Proxy({}, {
    get: (own, key) => own[key] ?? ((...args) => {
      for (const a of args) if (typeof a === 'number') assert.ok(Number.isFinite(a), `${String(key)}(${args})`)
      if (key === 'fillText') log.push(args[0])
      if (key === 'measureText') return { width: 6 * args[0].length }
      if (key === 'createImageData') return { data: new Uint8ClampedArray(4 * args[0] * args[1]) }
      return /^create/.test(String(key)) ? gradient : undefined
    }),
    set: (own, key, value) => { assert.doesNotMatch(String(value), /NaN|undefined/, String(key)); own[key] = value; return true },
  })
}

test('The drawn swells add up to the pool and ocean the simulation uses', () => {
  const surf = { ...m.preset(0), region: 'Lake cliff', oceanSwell: .33, freeze: 60 }
  assert.equal(m.swellTerms(surf, 0).length, 7)
  for (const base of [0, 3, 17].map(index => ({ ...m.preset(index), freeze: index })).concat(surf)) {
    const s = { ...base, phase: 0.7, chaos: 1.2, pi: 3 }
    for (const [x, z, t] of [[0, 0, 0], [2.5, 0, 9.1], [-4, 3, 31]]) {
      const drawn = m.swellSum(m.swellTerms(s, t, x, z))
      close(drawn, m.poolDisplacement({ ...s, floodDepth: 0 }, t, x, z, new Float32Array(), 0))
      close(drawn, m.swellField(s, t)(x, z))
      if (!z) close(drawn, m.swellAt(x, t, s))
    }
  }
})
test('Glow peaks where Wien says, and clear liquid passes all light at no depth', () => {
  for (const kelvin of [1100, 1750, 3200]) {
    const peak = m.wienPeak(kelvin), top = m.planck(peak, kelvin)
    assert.ok(top > m.planck(peak * 0.98, kelvin) && top > m.planck(peak * 1.02, kelvin))
  }
  assert.deepEqual(m.transmission(m.defaults, 0), [1, 1, 1])
  const readings = m.equations(m.defaults, 0).Optics.filter((row) => row.label.endsWith('transmission at 1 m'))
  assert.deepEqual(readings.map((row) => row.value / 100).map((v) => v.toFixed(9)), m.transmission(m.defaults, 1).map((v) => v.toFixed(9)))
})
test('A dropped cork comes to rest at the surface, and steel goes under', () => {
  const cork = m.dropPath({ ...m.defaults, ball: 'Cork', dropHeight: 2 }, 20)
  close(cork[0], 2)
  assert.ok(Math.abs(cork.at(-1)) < m.defaults.radius && Math.abs(cork.at(-1) - cork.at(-60)) < 0.01)
  assert.ok(m.dropPath({ ...m.defaults, ball: 'Steel' }, 6).at(-1) < -1)
})
test('Escape counts use the same step as the drawn path', () => {
  const shape = { orbitFold: 0.1, orbitCubic: 0.2, orbitConjugate: 0.1 }
  let checked = 0
  for (const cx of [-1.9, -1.4, 0.5, 0.8, 1.2, 1.5]) for (const cy of [0.4, 0.7, 1]) {
    let at = [0, 0], count = 0
    while (Math.hypot(...at) <= 8 && count < 60) { at = m.orbitStep(shape, ...at, cx, cy); count++ }
    const smooth = m.escapeCount(shape, 0, 0, cx, cy, 60)
    if (Math.hypot(...at) <= 8) { assert.equal(smooth, -1); continue }
    close(smooth, count - Math.log2(Math.log2(Math.hypot(...at))), 1e-6)
    checked++
  }
  assert.ok(checked > 5)
  assert.equal(m.escapeCount({ orbitFold: 0, orbitCubic: 0, orbitConjugate: 0 }, 0, 0, 0, 0, 60), -1)
})
test('Every topic has figures, and they draw finite marks in scenes of every kind', (t) => {
  // Gone again before anything else runs: Lit, loaded later by another test in
  // this process, would take it for a page.
  const page = globalThis.document
  globalThis.document = { createElement: () => ({ getContext: () => sheet([]) }) }
  t.after(() => { if (page) globalThis.document = page; else delete globalThis.document })
  for (const topic of ['Overview', ...m.topics]) assert.ok(m.mathFigures[topic].length >= 2, topic)
  const figures = [...new Set(Object.values(m.mathFigures).flat())]
  assert.equal(new Set(figures.map((f) => f.id)).size, figures.length)
  const escapes = new Set(['julia', 'map'])
  const ends = [{ freeze: 100 }, { gust: 0, lightning: 0, wingbeat: 0 }, { swell: 0, ripple: 0 }, { shutter: 0, dropBias: 0.2 }]
  const scenes = [...m.presets.map((_, i) => m.preset(i)), ...ends.map((patch) => ({ ...m.defaults, ...patch }))]
  scenes.forEach((s, i) => {
    if (i % 8 && i < m.presets.length) return
    for (const figure of figures) {
      // The two fractals take their time, so a few scenes stand for all.
      if (escapes.has(figure.id) && i % 96) continue
      const frame = { s, base: s, t: 7.31, signal: 7.31 }
      if (!(figure.when?.(frame) ?? true)) continue
      const log = []
      try {
        assert.doesNotMatch(figure.note(frame), /NaN|undefined|Infinity/)
        for (const pointer of [undefined, { x: 150, y: 60 }])
          figure.draw(new m.PlotPen(sheet(log), 320, figure.height ?? 132, '#62eed8', pointer), frame)
        assert.doesNotMatch(log.join(' '), /NaN|undefined|Infinity/)
      } catch (error) {
        error.message = `${figure.id} in scene ${i}: ${error.message}`
        throw error
      }
    }
  })
})
test('Dragging a figure stays inside the range of its setting', () => {
  const frame = { s: m.defaults, base: m.defaults, t: 0, signal: 0 }, size = { x: 320, y: 200 }
  const find = (id) => Object.values(m.mathFigures).flat().find((f) => f.id === id)
  for (const x of [-900, 0, 160, 320, 900]) {
    const { phase } = find('pool').drag({ x, y: 0 }, size, { x: 160, y: 0 }, frame)
    assert.ok(Math.abs(phase) <= 3.14)
    const { warmth } = find('planck').drag({ x, y: 0 }, size, { x: 160, y: 0 }, frame)
    assert.ok(warmth >= 1100 && warmth <= 3200)
    const { juliaX, juliaY } = find('map').drag({ x, y: x }, size, { x: 0, y: 0 }, frame)
    assert.ok(Math.abs(juliaX) <= 1.6 && Math.abs(juliaY) <= 1.2)
  }
  assert.equal(find('pool').drag({ x: 160, y: 0 }, size, { x: 160, y: 0 }, frame).phase, m.defaults.phase)
  assert.equal(find('planck').drag({ x: 160, y: 0 }, size, { x: 160, y: 0 }, frame).warmth, m.defaults.warmth)
})
test('Ticks are round and inside the axis', () => {
  assert.deepEqual(m.roundTicks({ from: 0, to: 12 }, 4), [0, 5, 10])
  assert.deepEqual(m.roundTicks({ from: 0.01, to: 1000, log: true }, 3), [0.01, 1, 100])
})
test('A reading keeps its recent past until the clock jumps back', () => {
  const past = new m.ReadingHistory(3)
  for (const t of [1, 2, 2, 3, 4]) past.add(t, [['a', t]])
  assert.deepEqual(past.of('a'), [2, 3, 4])
  past.add(1, [['a', 9]])
  assert.deepEqual(past.of('a'), [9])
  assert.deepEqual(past.of('b'), [])
})
test('The drops in the figures of the falls go on from where they are while gravity moves', () => {
  for (const [id, count, wraps] of [['fall', 36, 60], ['speeds', 1, 6]]) {
    const figure = m.mathFigures.Waterfall.find((f) => f.id === id), splash = new m.PaceClocks(m.splashPace, 1), transit = new m.CascadeTransit()
    let last, jumps = 0
    for (let k = 0; k < 60; k++) {
      const s = { ...m.defaults, gravity: 9.81 + Math.sin(k / 10) }, t = 600 + k / 60
      transit.advance(s, 1 / 60, 1, m.fallTime(s), t)
      splash.follow(s, t)
      const pen = new m.PlotPen(sheet([]), 320, figure.height ?? 132, '#62eed8'), dots = []
      pen.disc = (point) => dots.push(point)
      figure.draw(pen, { s, base: s, t, signal: t, flights: transit.flights(s, t), ...splash.apart(s, t) })
      assert.ok(dots.length >= count)
      jumps += dots.filter((p, i) => last && Math.hypot(p.x - last[i].x, p.y - last[i].y) > 16).length
      last = dots
    }
    assert.ok(jumps <= wraps, `${id}: ${jumps} jumps, and only a drop that starts again may jump`)
  }
})
test('Falls that suggest a greater height take their real time in the figures', () => {
  const s = { ...m.defaults, realHeight: 64, realPace: 1 }
  const [fall] = m.mathFigures.Waterfall
  const real = m.equations(s, 0).Waterfall.find(({ label }) => label === 'True fall time').value
  assert.ok(real > m.equations(s, 0).Waterfall.find(({ label }) => label === 'Flight time').value)
  const note = fall.note({ s, base: s, t: 0, signal: 0 })
  assert.ok(note.includes(`in ${real.toFixed(2)} s`), note)
})
test('The sky shows only the bodies that the scene has', () => {
  const sky = m.mathFigures.Lighting.find(({ id }) => id === 'sky')
  const bodies = (patch) => {
    const s = { ...m.defaults, orreryEnabled: false, sunBPower: 0, sunCPower: 0, ...patch }, log = []
    sky.draw(new m.PlotPen(sheet(log), 320, sky.height, '#62eed8'), { s, base: s, t: 0, signal: 0 })
    return ['Sun', 'Moon', 'Planet'].filter((name) => log.includes(name)).join()
  }
  assert.equal(bodies({ moon: 0, planet: 0 }), 'Sun')
  assert.equal(bodies({ moon: 2, planet: 0 }), 'Sun,Moon')
  assert.equal(bodies({ moon: 0, planet: 5 }), 'Sun,Planet')
  assert.equal(bodies({ orreryEnabled: true, moon: 3, planet: 3, orreryMoonRadius: 0, orreryPlanetRadius: 0 }), 'Sun')
  assert.equal(bodies({ orreryEnabled: true, moon: 0, planet: 0, orreryMoonRadius: 1, orreryPlanetRadius: 1 }), 'Sun,Moon,Planet')
})
test('Wave lengths follow the π of the scene', () => {
  const figure = m.mathFigures.Waves.find(({ id }) => id === 'speed')
  const lengths = ['π = 4', 'Strange Attractor', 'Folded Halo', m.presets[0].name].map((name) => {
    const s = { ...regressionScene(m, name), chaos: 0 }, length = m.swellLength(s, s.waveK)
    // One length along its way, the main swell has turned once.
    const size = Math.hypot(0.48, 0.88), turn = (far) => m.swellTerms(s, 2, (far * 0.48) / size, (far * 0.88) / size)[0].angle
    close((turn(length) - turn(0)) / size, 2 * Math.PI, 1e-9)
    close(m.equations(s, 0).Waves.find(({ label }) => label === 'Wavelength before distortion').value, length)
    const words = length.toFixed(2) + ' m'
    assert.ok(figure.note({ s, base: s, t: 0, signal: 0 }).includes(words))
    return words
  })
  assert.deepEqual(lengths.slice(0, 3), ['1.94 m', '1.33 m', '2.10 m'])
  const flat = { ...m.defaults, pi: 0 }
  assert.equal(figure.when({ s: flat }), false)
  assert.ok(m.equations(flat, 0).Waves.every(({ value }) => Number.isFinite(value)))
})
test('Drops of one size need no chart of their sizes', () => {
  const figure = m.mathFigures.Waterfall.find(({ id }) => id === 'drops')
  assert.equal(figure.when({ s: { ...m.defaults, dropMin: 10, dropMax: 10 } }), false)
  assert.equal(figure.when({ s: m.defaults }), true)
})
test('Falls on a rock slope show the rock, and no number of a free fall', () => {
  const scene = (name) => m.preset(m.presets.findIndex((p) => p.name === name)), find = (list, id) => list.find((f) => f.id === id)
  const thrown = ['Throw', 'Impact speed', 'Impact core', 'Estimated air', 'Flight time', 'Vertical speed at impact', 'Spray apex above pool', 'Return flight']
  for (const name of ['Chapel Falls', 'Sable Falls', 'Mosquito Falls']) {
    const s = { ...scene(name), pulse: 0 }, frame = { s, base: s, t: 0, signal: 0 }, rows = m.equations(s, 0).Waterfall
    const labels = rows.map(({ label }) => label), value = (label) => rows.find((row) => row.label === label)?.value
    for (const label of thrown) assert.ok(!labels.includes(label), `${name}: ${label}`)
    const foot = m.slopeSection(s)(0, 1)
    // All the water together, solved for the time a free fall takes on Earth without any drag.
    close(value('Speed at the pool'), m.slideCourse(s).speed * Math.sqrt(2 * m.LIP / 9.81) / m.fallTime(s))
    close(value('Time down the rock'), m.airTime(s))
    const { Waterfall } = m.mathFigures, fall = find(Waterfall, 'fall'), shown = Waterfall.filter((f) => f.when?.(frame) ?? true).map(({ id }) => id)
    assert.ok(!shown.includes('speeds') && !shown.includes('depth') && shown.length >= 2, shown.join())
    assert.ok(fall.note(frame).endsWith(`ending ${foot.out.toFixed(2)} m out`), fall.note(frame))
    const log = []
    fall.draw(new m.PlotPen(sheet(log), 320, fall.height, '#62eed8'), frame)
    for (const u of [.35, .65, .95]) assert.ok(log.includes(`${m.slopeSection(s)(0, u).speed.toFixed(1)} m/s`), log.join(' | '))
    assert.ok(!log.some((word) => /spray/.test(word)), log.join(' | '))
    // The dots of Re and We stand on one ruler of powers of ten. We follows the speed.
    const dots = (scene) => {
      const c = sheet([]), at = []
      c.arc = (x) => at.push(x)
      find(Waterfall, 'forces').draw(new m.PlotPen(c, 320, 142, '#62eed8'), { ...frame, s: scene, base: scene })
      return [at[0], at[2]]
    }
    const free = { ...s, slideRun: 0 }, of = (label) => m.equations(free, 0).Waterfall.find((row) => row.label === label).value
    const [re, we] = dots(free), ten = (re - we) / Math.log10(of('Sheet Reynolds') / of('Sheet Weber'))
    close((we - dots(s)[1]) / ten, Math.log10(of('Impact speed') / value('Speed at the pool')), 1e-6)
  }
  const mosquito = m.equations({ ...scene('Mosquito Falls'), pulse: 0 }, 0).Waterfall.find(({ label }) => label === 'Speed at the pool').value
  assert.ok(mosquito > 5 && mosquito < 7, `most of it falls the last metres: ${mosquito}`)
  const labels = m.equations(m.defaults, 0).Waterfall.map(({ label }) => label)
  assert.ok(thrown.every((label) => labels.includes(label)))
  assert.ok(!labels.includes('Speed at the pool') && !labels.includes('Time down the rock'))
})

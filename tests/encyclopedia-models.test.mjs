import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * as falling from './packages/waterfall-core/src/encyclopedia/models/falling'
      export * as channel from './packages/waterfall-core/src/encyclopedia/models/channel'
      export { miniature } from './packages/waterfall-core/src/encyclopedia/models/miniature'
      export * as waterfall from './packages/waterfall-core/src/encyclopedia/models/waterfall'
      export { exampleFor } from './packages/waterfall-core/src/encyclopedia/waterfall-example'
      export * as pools from './packages/waterfall-core/src/encyclopedia/models/pool'
      export * as sunlight from './packages/waterfall-core/src/encyclopedia/models/sunlight'
      export * as bow from './packages/waterfall-core/src/encyclopedia/models/bow'
      export * as columns from './packages/waterfall-core/src/encyclopedia/models/columns'
      export * as power from './packages/waterfall-core/src/encyclopedia/models/power'
      export * as retreat from './packages/waterfall-core/src/encyclopedia/models/retreat'
      export * as year from './packages/waterfall-core/src/encyclopedia/models/year'
      export { entryOf, falls } from './packages/waterfall-core/src/encyclopedia/index'
      export { preset, presets, defaults } from './packages/waterfall-core/src/sim/settings'
      export { iceThickness } from './packages/waterfall-core/src/sim/environment'
      export { sprayAngle, sprayDispersion } from './packages/waterfall-core/src/sim/water-light'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  target: 'es2022',
  platform: 'node',
  format: 'esm',
  write: false,
})
const { miniature, waterfall, exampleFor, sunlight, falling, channel, pools, bow, columns, power, retreat, year, entryOf, falls, preset, presets, defaults, iceThickness, sprayAngle, sprayDispersion } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

/** Within a share of the expected value, 1% unless a source is rougher. */
const near = (value, expected, share = 0.01, what = '') =>
  assert.ok(Math.abs(value - expected) <= Math.abs(expected) * share, `${what} ${value} is not near ${expected}`)
const deep = (id) => entryOf(id).technical.flatMap(({ text }) => text).join(' ')

test('the pool reflection obeys equal angles and unpolarized Fresnel reflectance', () => {
  const { across, grainHeight, mirrorPath, fresnel } = sunlight
  near(fresnel(0), .02037)
  near(fresnel(Math.PI / 3), .0597)
  near(fresnel(4 * Math.PI / 9), .348)
  near(fresnel(Math.PI / 2), 1)
  for (const height of [.3, 1.55, 1.65, 2.5]) {
    const { hit, direct, reflected } = mirrorPath(height)
    near(hit / height, (across - hit) / grainHeight, 1e-9)
    near(reflected, Math.hypot(height, hit) + Math.hypot(grainHeight, across - hit), 1e-9)
    assert.ok(direct < reflected)
  }
  assert.ok(mirrorPath(.3).fraction > mirrorPath(2.5).fraction)
})

test('haze transmits in series and forward scattering depends on viewing direction', () => {
  const { haze } = sunlight
  for (const g of [0, .55, .85]) {
    for (const angle of [0, 25, 90, 180]) {
      const clear = haze(10, 0, g, angle)
      assert.equal(clear.light, 0)
      assert.equal(clear.through, 1)
      if (!g) assert.equal(clear.phase, 1)
      const half = haze(5, .1, g, angle)
      const full = haze(10, .1, g, angle)
      near(full.through, half.through ** 2, 1e-9)
      near(full.light, half.light * (1 + half.through), 1e-9)
    }
  }
  assert.ok(haze(10, .1, .55, 0).light > haze(10, .1, .55, 180).light)
})

test('drops fall as fast as drops were measured to fall', () => {
  // Gunn and Kinzer (1949), diameter in millimeters and speed in m/s.
  for (const [size, speed] of [[1, 4.03], [2, 6.49], [3, 8.06], [4, 8.83], [5, 9.09]]) near(falling.terminalSpeed(size), speed, 0.02, `${size} mm`)
  near(falling.freeSpeed(51), 31.6)
  near(falling.freeTime(51), 3.22)
  for (const size of [0.5, 3, 6, 40]) for (const height of [1, 51, 807]) {
    const speed = falling.fallSpeed(height, size)
    assert.ok(speed < falling.freeSpeed(height) && speed <= falling.terminalSpeed(size), 'air only slows a drop')
    assert.ok(falling.fallTime(height, size) > falling.freeTime(height))
    near(falling.fallenAfter(falling.fallTime(height, size), size), height, 1e-6, 'time and height agree')
  }
  // A clump and the largest drop meet at the same speed.
  near(falling.terminalSpeed(6.0001), falling.terminalSpeed(6), 1e-3)
  near(falling.clumpDrag, 0.75, 0.01, 'the drag the article prints')
  near(falling.warming(100), 0.234)
})

test('a river passes the edge at the depths hydraulics gives', () => {
  for (const flow of [0.5, 3.6, 13]) {
    const depth = channel.criticalDepth(flow)
    near(channel.froude(flow / depth, depth), 1, 1e-9, 'Froude number')
    near(channel.brinkDepth(flow) / depth, 0.715, 1e-9)
    assert.ok(channel.froude(channel.brinkSpeed(flow), channel.brinkDepth(flow)) > 1, 'the river outruns its waves at the lip')
  }
  near(channel.discharge(40, 1.5, 2), 120)
  near(channel.reach(3, 51), 9.67)
  near(channel.cubeEdge(2400), 13.39)
})

test('a sheet of water keeps its speed for a while, then loses it with depth', () => {
  const { entry, thickness, core, bed, stone } = pools.pool(51, 3.8, 32)
  near(entry, 31.6)
  near(thickness, 3.8 / 31.6)
  near(core, 5.2 * thickness, 1e-9)
  assert.equal(pools.jetSpeed(core * 0.5, thickness, entry), entry)
  near(pools.jetSpeed(core * 4, thickness, entry), entry / 2, 1e-9)
  assert.ok(bed < entry && stone > 0)
  // The depth at which the bed goes still is the one that gives that stone.
  near(pools.stoneMoved(pools.jetSpeed(pools.restingDepth(51, 3.8, 1), thickness, entry)), 1, 1e-6)
  assert.ok(pools.pool(51, 7, 32).stone > stone, 'more water digs deeper')
})

test('the bow stands where rainbows stand', () => {
  const [red, , , , , violet] = bow.spectrum
  near(bow.bowRadius(red.index, 1), 42.3, 0.005)
  near(bow.bowRadius(violet.index, 1), 40.6, 0.01)
  near(bow.bowRadius(red.index, 2), 50.6, 0.01)
  assert.ok(bow.bowRadius(violet.index, 2) > bow.bowRadius(red.index, 2), 'the second bow has its colors the other way round')
  // No ray comes back outside the main bow, or inside the second.
  for (let offset = 0; offset < 1; offset += 0.005) {
    assert.ok(bow.returnAngle(offset, red.index, 1) <= bow.bowRadius(red.index, 1) + 1e-9)
    assert.ok(bow.returnAngle(offset, red.index, 2) >= bow.bowRadius(red.index, 2) - 1e-9)
  }
  assert.ok(bow.bowTop(50) < 0 && bow.bowTop(20) > 22, 'a high sun puts the bow below eye level')
  // The article says the simulator reaches the same angles by itself.
  const angles = (settings) => sprayDispersion(settings).map((shift) => (sprayAngle(settings, shift, 1) * 180) / Math.PI)
  for (const angle of angles({ ...defaults, liquid: 'Water', bowRadius: 1 })) near(angle, 42, 0.02, 'water')
  for (const angle of angles(preset(presets.findIndex(({ name }) => name === 'Saffron Moon')))) near(angle, 49, 0.04, 'methane')
})

test('basalt columns follow the speed of their cracks', () => {
  near(columns.columnWidth(10) / columns.columnWidth(20), 2, 1e-9)
  // Goehring and others: 0.3 ± 0.2 times the diffusivity.
  near(columns.columnWidth(10), (0.3 * 6.5e-7 * 365.25 * 86400) / 10, 1e-9)
  near(columns.yearsThrough(30, 5), 6)
})

test('power agrees with the plants that turn it into current', () => {
  const [churchill, niagara] = power.plants
  near(power.megawatts(churchill.flow, churchill.head, 0.9), 3830, 0.005)
  assert.match(deep('hydropower'), /3,830 MW/)
  near(power.megawatts(niagara.flow, niagara.head, 0.9), 4700, 0.005)
  near(power.megawatts(1968, churchill.head, 0.9), churchill.rated, 0.005)
  assert.deepEqual([10, 100, 900].map(power.turbineFor), ['Kaplan', 'Francis', 'Pelton'])
})

test('the gorge is cut from the escarpment to the fall of today', () => {
  const { gorge, gorgeLength, retreatRate, breakingOverhang, bendingStress, cliffAt } = retreat
  assert.equal(gorgeLength(gorge[0].age), 0)
  near(gorgeLength(0), 11000)
  let last = -1
  for (let age = 12500; age >= 0; age -= 100) {
    const cut = gorgeLength(age)
    assert.ok(cut > last && retreatRate(age) > 0, `${age} years ago`)
    last = cut
  }
  near(retreatRate(100), 6000 / 4500)
  near(bendingStress(breakingOverhang(30, 2), 30), 2, 1e-9, 'the beam breaks at its strength')
  assert.ok(breakingOverhang(30, 1) > retreat.niagara.greatestNotch, 'rock as weak as this would still stand over today’s notch')
  for (const account of ['beam', 'blocks']) for (let cut = 0; cut < 120; cut += 0.7) {
    const cliff = cliffAt(cut, 30, 1, account)
    assert.ok(cliff.overhang >= 0, `${account} ${cut}: the cap stands behind its own notch`)
    const deepest = cliff.notch - Math.min(...cliff.courses)
    assert.ok(deepest <= (account === 'beam' ? cliff.bite : retreat.niagara.greatestNotch), `${account} ${cut}: a notch of ${deepest} m`)
    assert.ok(cliff.phase >= 0 && cliff.phase < 1)
    assert.deepEqual(cliffAt(cut, 30, 1, account), cliff, 'time can run either way')
  }
})

test('a year at the gauges adds up to the river', () => {
  for (const river of year.rivers) {
    assert.equal(river.months.length, 12)
    near(river.months.reduce((sum, _, month) => sum + year.share(river, month), 0), 1200, 1e-9)
  }
  const [rhine, merced, niagara] = year.rivers
  // The gauge office gives its own mean. The power article rests on an older
  // one for Niagara, from years with lower lakes.
  near(year.yearMean(rhine), entryOf('rhine').flow, 0.005)
  near(year.yearMean(niagara), power.plants[1].flow, 0.06)
  assert.ok(Math.max(...merced.months) / Math.min(...merced.months) > 30, 'a snow river all but stops')
  assert.ok(Math.max(...niagara.months) / Math.min(...niagara.months) < 1.1, 'a lake river does not')
})

test('what the articles say of the set is what the simulator does', () => {
  const scene = (name) => preset(presets.findIndex((entry) => entry.name === name))
  const [river, cathedral] = [scene('The River Stops'), scene('Ice Cathedral')]
  assert.ok(iceThickness(river, 0) < iceThickness(river, 10) && iceThickness(river, 10) < iceThickness(river, 28), 'the ice grows as you watch')
  assert.ok(iceThickness(cathedral, 0) > 0.1, 'frozen from the start')
  assert.equal(iceThickness(cathedral, 3600), iceThickness(cathedral, 0), 'it stays as it is')
})

test('heights, times and light that an article gives for its scene are the ones the scene has', () => {
  const scene = (name) => preset(presets.findIndex((entry) => entry.name === name))
  let checked = 0
  for (const { id, scenes, text, height } of falls) {
    if (!scenes?.length) continue
    const words = text.flatMap((section) => section.text).filter((part) => part.includes(`(scene:${scenes[0]})`)).join(' ')
    if (!/6\.5 m/.test(words)) continue
    checked++
    const { realHeight, realPace } = scene(scenes[0])
    const [, said] = words.match(/as long to land as it would from (?:the real height|(\d+) m)/) ?? []
    // A scene that falls as slowly as the real place has to say so, and no other may.
    assert.equal(/as long to land/.test(words), realPace > 0, `${id}: the time of the fall`)
    if (said) assert.equal(Number(said), realHeight, `${id}: the height that the time belongs to`)
    else if (realPace) assert.ok(realHeight >= [height].flat()[0] && realHeight <= [height].flat().at(-1), `${id}: ${realHeight} m is not the real height`)
  }
  assert.ok(checked >= 6, `${checked} articles checked`)
  const sun = entryOf('skogafoss').text.flatMap((section) => section.text).join(' ').match(/sun\]\(control:elevation\) (\d+) degrees up/)
  assert.equal(Number(sun[1]), scene('Skógafoss').elevation)
  const { realHeight, realSurges } = scene('Skógafoss')
  assert.match(entryOf('surges').text.at(-1).text.join(' '), new RegExp(`at ${realHeight} m`))
  assert.equal(realSurges, 1)
})

test('waterfall calculator solves forward and inverse surveys with the same sheet', () => {
  const { calculate, channelExample, section } = waterfall
  const r = calculate(channelExample)
  near(r.start.critical, 0.475, 0.001)
  near(r.start.b, 0.340, 0.002)
  near(r.start.speed, 3.02, 0.001)
  near(r.end.x, 3.45, 0.001)
  near(r.power, 0.251136, 1e-12)
  near(calculate({ ...channelExample, method: 'brink', depth: r.start.b }).start.flow, 4, 1e-12)
  for (const angle of [0, 12, 45, 78, 89]) {
    const data = { ...channelExample, height: 51, method: 'jet', speed: 8, angle }
    const a = calculate(data)
    const inverse = calculate({ ...data, method: 'landing', throw: a.end.x })
    near(inverse.start.speed, 8, 1e-11)
    near(a.end.speed ** 2, 8 ** 2 + 2 * 9.81 * 51, 1e-12)
    for (let i = 0; i <= 100; i++) {
      const p = section(a.start, i * 0.51)
      near(p.thickness * p.speed * data.width, data.flow, 1e-12)
      near(a.start.uy * p.t + 9.81 * p.t ** 2 / 2, p.drop, 1e-12)
    }
  }
})

test('the tabletop fall matches river Froude number, relative reach and shelf clearance at every scale', () => {
  const { river, model } = miniature(25, 5)
  assert.equal(river.flow, 25)
  assert.equal(model.flow, 0.008)
  assert.equal(model.height, 0.4)
  assert.equal(model.shelf, 0.24)
  assert.equal(model.speed, 1)
  near(model.time, 0.286, 0.002)
  near(model.landing, 0.286, 0.002)
  assert.match(deep('model-scale'), /8 liters each second/)
  for (let n = 10; n <= 50; n++) {
    for (const speed of [2, 4.2, 4.3, 5, 7.5]) {
      const { river: full, model: bench } = miniature(n, speed)
      near(bench.waveRatio, full.waveRatio, 1e-12)
      near(bench.landing * n, full.landing, 1e-12)
      near(bench.time * Math.sqrt(n), full.time, 1e-12)
      near(bench.flow * n ** 2.5, full.flow, 1e-12)
      assert.equal(bench.landing > bench.shelf, speed > 4.2)
    }
  }
})

test('three Modeling worksheets reproduce the quantities in their articles', () => {
  const example = id => exampleFor(entryOf(id)).survey
  const slope = example('launch-angle')
  const flat = waterfall.calculate({ ...slope, angle: 0 })
  const tilted = waterfall.calculate(slope)
  assert.equal(slope.method, 'landing')
  assert.equal(tilted.start.speed.toFixed(2), '3.51')
  assert.equal(flat.start.speed.toFixed(2), '3.20')
  near(flat.end.x, tilted.end.x, 1e-12)
  const halfway = ({ start, end }) => start.uy * end.t / 2 + falling.gravity * end.t ** 2 / 8
  near(halfway(tilted) - halfway(flat), 0.335, 0.001)
  assert.match(deep('launch-angle'), /3\.51 m\/s/)
  const air = waterfall.calculate(example('air-fraction'))
  assert.equal(air.envelope.toFixed(3), '0.221')
  assert.equal(air.end.speed.toFixed(2), '11.61')
  assert.match(deep('air-fraction'), /0\.221 m/)
  const lab = waterfall.calculate(example('checking-models'))
  near(lab.start.reynolds, 96000, 1e-12)
  assert.equal(lab.end.x.toFixed(2), '1.02')
  assert.equal(waterfall.calculate({ ...example('checking-models'), angle: 15 }).end.x.toFixed(2), '0.86')
  assert.match(deep('checking-models'), /96,000/)
})

test('the five rectangular jet runs in Carrillo et al. (2021), table 1, reproduce the release scales', () => {
  // One meter of width. The paper gives rounded q and V and uses its own fluid properties.
  for (const [flow, speed, re, we] of [
    [0.024, 1.40, 24021, 464], [0.036, 1.60, 35561, 789], [0.048, 1.78, 47148, 1162],
    [0.072, 2.07, 70721, 2029], [0.096, 2.25, 94202, 2940],
  ]) {
    const result = waterfall.calculate({ ...waterfall.cases.lab.survey, flow, speed })
    near(result.start.reynolds, re, 0.02)
    near(result.start.weber, we, 0.02)
  }
})

test('air fraction changes the envelope alone and flow bounds rerun the free brink', () => {
  const { calculate, channelExample } = waterfall
  const a = calculate(channelExample)
  const b = calculate({ ...channelExample, air: 60 })
  near(b.envelope, a.end.thickness * 2.5, 1e-12)
  assert.deepEqual(a.end, b.end)
  near(a.low.power, 0.9 * a.power, 1e-12)
  near(a.high.end.x, a.end.x * Math.cbrt(1.1), 1e-12)
  near(a.normalForce, 4000 * a.end.vy, 1e-12)
  near(a.center, a.end.speed * Math.sqrt(a.core / channelExample.pool), 1e-12)
  near(a.droplet.t, falling.fallTime(6.4, 3), 1e-12)
  assert.ok(a.droplet.t > a.end.t && a.droplet.speed < a.end.vy)
})

test('incomplete, impossible and out-of-domain waterfall measurements do not return numbers', () => {
  const { calculate, channelExample } = waterfall
  for (const bad of [
    { height: NaN }, { width: 0 }, { diameter: 0 }, { flow: Infinity }, { spread: -1 }, { air: 100 },
    { method: 'brink', depth: 0 }, { method: 'jet', angle: 90 }, { method: 'landing', angle: 80, throw: 20 },
    { height: 0.01 }, { width: 0.02 },
  ]) assert.throws(() => calculate({ ...channelExample, ...bad }), RangeError)
  assert.deepEqual(calculate({ ...channelExample, speed: NaN }), calculate(channelExample))
})

test('book examples use only a single drop, or explicitly state the Horseshoe assumptions', () => {
  assert.equal(exampleFor(entryOf('denmark-strait')), undefined)
  assert.equal(exampleFor(entryOf('dry-falls')), undefined)
  assert.equal(exampleFor(entryOf('mocona')), undefined)
  assert.equal(exampleFor(entryOf('kegon')), undefined)
  assert.equal(exampleFor(entryOf('yosemite')).survey.height, 435.864, '1,430 feet in meters without a rounding tail')
  assert.equal(exampleFor(entryOf('thinning-sheet')), waterfall.cases.lab)
  assert.equal(exampleFor(entryOf('brink')), waterfall.cases.channel)
  for (const fall of falls) {
    const example = exampleFor(fall)
    if (!example) continue
    assert.ok(waterfall.calculate(example.survey).end.t > 0)
  }
})

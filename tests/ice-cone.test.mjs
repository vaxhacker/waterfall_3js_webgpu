import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { nativeGpu } from './native-gpu.mjs'
import { withParts } from './wgsl-parts.mjs'

const { outputFiles } = await build({
  // A monitor in this process can remove its temporary WebGPU flags
  // between loading the bundle and drawing. Keep this device's flags local.
  define: { GPUBufferUsage: JSON.stringify({ MAP_READ: 1, COPY_SRC: 4, COPY_DST: 8, INDEX: 16, VERTEX: 32, UNIFORM: 64, STORAGE: 128 }) },
  stdin: {
    contents: `export * from './src/simulation/water/ice/ice-cone'
      export * from './src/simulation/water/ice/ice-shape'
      export { IceConeDraw, icicleIndices, packIcicles, shellIndices } from './src/renderer/water/ice/ice-cone'
      export { morph, pairedMorph } from './src/simulation/tours/transitions/slides'
      export { applyAir, iceThickness } from './src/simulation/core/environment'
      export { controls, defaults, draftFrame, copySettings, keepBlend } from './src/simulation/settings/settings'
      export { liveSettings } from './src/simulation/modulation/modulation'
      export { cliffEdges, slideEdges } from './src/simulation/water/ice/ice-ledges'
      export { cliffForm } from './src/simulation/land/lake-cliff/lake-cliff'
      export { prepare } from './src/renderer/land/terrain/preparation'
      export { RockSlide } from './src/renderer/land/rock-slide/rock-slide'
      export { PondLayout } from './src/renderer/water/pool/pond'
      export { filmGrain } from './src/simulation/camera/lens/optics'
      export { slideFront } from './src/simulation/land/rock-slide/rock-slide'
      export { rockOut } from './src/simulation/land/rocks/rock-profile'`,
    resolveDir: process.cwd(),
  },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm', loader: { '.wgsl': 'text', '.bin': 'binary' },
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const cold = { ...m.defaults, freeze: 40, airTemp: -10, frost: 80, iceGlaze: .9, sideJets: 0, iceColumn: 1, iceCone: .8, iceSeeps: .7 }
const path = m.waterPath(cold, 0)
/** All of the icicles but how far each drop has come. That goes on from where it was. */
const hung = (icicles) => icicles.filter((_, i) => i % 16 < 15)
/** The ice as the graphics card gets it. */
function drawn(land = {}) {
  const now = { frame: [], icicles: [], built: 0 }
  const device = {
    createBuffer: ({ label }) => ({ label, destroy() {} }),
    createBindGroup: () => ({}),
    queue: { writeBuffer({ label }, at, data) {
      if (label === 'Ice') now.frame = [...data]
      if (label !== 'Icicles') return
      // The drops come last, and are told again while their pace moves.
      if (at) now.icicles.splice(at / 4, data.length, ...data)
      else { now.icicles = [...data]; now.built++ }
    } },
  }
  const ice = new m.IceConeDraw(device, {})
  const pass = { setPipeline() {}, setBindGroup() {}, setVertexBuffer() {}, setIndexBuffer() {}, drawIndexed: (_, many) => { now.shown = many ?? now.shown } }
  now.show = (s, time = 0) => {
    ice.update(m.liveSettings(s, { time, signalTime: time }), land, 0, 1, time)
    now.shown = 0
    ice.draw(pass, () => 1, () => 2, () => 3)
    return now
  }
  now.thin = (pond) => ice.thin(pond)
  now.restart = () => ice.restart()
  now.ground = () => ice.ground
  /** Center and depth of the falls at the foot, and what has not melted. */
  now.foot = () => now.frame.slice(32 + 12 * 8, 32 + 12 * 8 + 5)
  now.left = () => now.frame[28]
  return now
}
// A wall whose upper beds hang over, as Terrain keeps it: the highest stone at a depth of z - y.
const wall = (x, d) => {
  for (let y = 6; y > -2; y -= .02) if (d + y < (y > 3 ? -2.3 : y > 1.6 ? -2.9 : -3.3) + .05 * Math.sin(3 * x)) return y
  return -2
}
const ice = (age, detail) => [...m.columnIcicles(cold, path, age, detail), ...m.seepIcicles(cold, wall, path, 0, age, detail)]

test('every mesh is closed, and all its faces turn the same way', () => {
  const icicles = [[7, 14], [11, 28], [14, 40]].map(([sides, rings]) => [m.icicleIndices(sides, rings), 1 + sides * rings])
  const shells = [[104, 56], [224, 120]].map(([around, down]) => [m.shellIndices(around, down), around * down - 1])
  for (const [list, last] of [...icicles, ...shells]) {
    const edges = new Set()
    assert.equal(list.reduce((a, b) => Math.max(a, b)), last)
    for (let i = 0; i < list.length; i += 3)
      for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
        const key = `${list[i + a]}>${list[i + b]}`
        assert.ok(!edges.has(key), `${key} twice`)
        edges.add(key)
      }
    for (const key of edges) assert.ok(edges.has(key.split('>').reverse().join('>')), `${key} is open`)
  }
})

test('cold only adds ice', () => {
  const key = (i) => `${i.seed} ${i.turn}`
  let last = new Map(), ground = m.frozenGround(cold, path, 0)
  for (let age = 0; age <= 1.0001; age += .05) {
    const now = new Map(ice(age).map((i) => [key(i), i]))
    for (const [k, was] of last) {
      const is = now.get(k)
      assert.ok(is, `an icicle went missing at ${age}`)
      assert.ok(is.length >= was.length - 1e-9 && is.radius >= was.radius - 1e-9 && is.growth >= was.growth, `${k} shrank at ${age}`)
    }
    const next = m.frozenGround(cold, path, age)
    assert.ok(next.height >= ground.height && next.radius >= ground.radius && next.cover >= ground.cover)
    last = now
    ground = next
  }
  assert.ok(last.size > 40)
  assert.ok(ground.height > 3)
})

test('the column closes with cold, opens again with warmth, and the front closes last', () => {
  const at = (age) => new Map(m.columnShell(cold, path, age).pillars.map((p) => [p.at, p]))
  let last = at(0)
  assert.equal(last.size, 0)
  for (let age = .05; age <= 1.0001; age += .05) {
    const now = at(age)
    for (const [k, was] of last) {
      const is = now.get(k)
      assert.ok(is && is.reach >= was.reach && is.half >= was.half && is.out >= was.out, `a pillar shrank at ${age}`)
    }
    last = now
  }
  assert.equal(last.size, m.pillarCount)
  assert.ok(at(.3).size < m.pillarCount, 'gaps stay open early on')
  assert.ok([...last.values()].every((p) => Object.values(p).every(Number.isFinite)))
  assert.deepEqual(m.columnShell(JSON.parse(JSON.stringify(cold)), path, .7), m.columnShell(cold, path, .7))
  assert.deepEqual(m.columnShell({ ...cold, iceColumn: 0 }, path, 1).pillars, [])
  assert.equal(m.iceShelter({ ...m.defaults, freeze: 100 }), 0, 'other scenes keep their light')
})

test('the ice clock drives it in both directions', () => {
  const age = (s, t) => m.iceAge(m.applyAir(m.draftFrame(s), t))
  const freezing = { ...cold, iceHours: 1, iceGrowth: .5 }, thawing = { ...cold, freeze: 90, airTemp: 8, iceHours: 1, iceGrowth: .5 }
  for (let t = 0; t < 20; t++) {
    assert.ok(age(freezing, t + 1) >= age(freezing, t))
    assert.ok(age(thawing, t + 1) <= age(thawing, t))
  }
  assert.ok(age(freezing, 20) > age(freezing, 0) && age(thawing, 20) < age(thawing, 0))
  assert.ok(Math.abs(age(freezing, 7) - 5 * m.iceThickness(freezing, 7)) < 1e-9, 'the same clock, not a second one')
})

test('the water inside stays liquid, and reading a frame twice changes nothing', () => {
  const frame = m.applyAir(m.draftFrame(cold), 3)
  assert.equal(frame.freeze, 0)
  assert.ok(Math.abs(m.iceAge(frame) - .4) < 1e-9)
  assert.ok(Math.abs(m.iceAge(m.applyAir(frame, 3)) - .4) < 1e-9)
  assert.ok(Math.abs(m.iceAge(m.copySettings(frame)) - .4) < 1e-9)
  assert.equal(cold.freeze, 40)
})

test('ice calms the pool, once, and warmth gives its waves back', () => {
  const waves = (freeze, s = cold) => m.applyAir(m.draftFrame({ ...s, freeze }), 0)
  assert.equal(waves(0).ripple, cold.ripple)
  assert.ok(waves(50).ripple < cold.ripple && waves(95).ripple < waves(50).ripple)
  const frame = waves(60), once = frame.ripple
  assert.equal(m.applyAir(frame, 0).ripple, once)
  assert.equal(m.applyAir(m.copySettings(frame), 0).ripple, once)
  frame.freeze = 0
  m.thawFrame(frame)
  assert.equal(frame.ripple, cold.ripple)
  const open = { iceColumn: 0, iceCone: 0 }
  assert.equal(waves(95, { ...cold, ...open }).ripple, cold.ripple, 'scenes without a cone keep their waves')
})

test('a saved scene gives the same ice every time', () => {
  const again = JSON.parse(JSON.stringify(cold))
  assert.deepEqual(m.packIcicles(ice(.7)), m.packIcicles([
    ...m.columnIcicles(again, m.waterPath(again, 0), .7), ...m.seepIcicles(again, wall, m.waterPath(again, 0), 0, .7)]))
  assert.ok(ice(1).every((i) => Object.values(i).flat().every(Number.isFinite)))
})

test('the ice stands where its water falls, whichever way the winter came', () => {
  for (const wide of [{ lip: 1.2, reach: 1.6, flow: 9 }, { lip: 1.7, reach: 1.1, flow: 14 }]) {
    const far = { ...cold, ...wide }, fresh = drawn().show({ ...far, freeze: 90 }), slid = drawn()
    for (let freeze = 0; freeze <= 90; freeze += 5) slid.show({ ...far, freeze })
    assert.deepEqual(slid.frame, fresh.frame)
    assert.deepEqual(hung(slid.icicles), hung(fresh.icicles))
    const water = m.applyAir(m.draftFrame({ ...far, freeze: 90 }), 0), path = m.waterPath(water, 0, water.freeze)
    const [left, , right, , middle] = fresh.foot()
    for (const [is, was] of [[left, path(-.5, 1).x], [right, path(.5, 1).x], [middle, path(0, 1).z]]) assert.ok(Math.abs(is - was) < .02, `${is} ${was}`)
  }
  // A cone alone leaves the falls to freeze, and they land closer to the rock.
  const alone = { ...cold, iceColumn: 0, reach: 1.6, freeze: 80 }
  assert.ok(Math.abs(drawn().show(alone).foot()[4] - m.waterPath(alone, 0, 80)(0, 1).z) < .03)
})

test('a pulse and a sputter shut the water off and leave the ice where it is', () => {
  const plain = m.pathTable(path)
  for (const valve of [{ pulse: 100 }, { sputter: 100 }, { sputter: 100, sputterHz: 1.6, sputterDuty: 42 }]) assert.deepEqual(m.pathTable(m.waterPath({ ...cold, ...valve }, 0)), plain, JSON.stringify(valve))
})

test('an edit moves the ice with the water and the rock, as if the scene had just been opened', () => {
  const column = { ...cold, freeze: 90, iceSeeps: 0 }, seeps = { ...cold, freeze: 90, iceColumn: 0, iceCone: 0, iceSeeps: 1, iceDrip: 0 }
  const ledges = { ...seeps, slideRun: 3.2, slideCut: .5, lip: .4 }, shore = { ...seeps, region: 'Lake cliff', riverEnabled: true }
  for (const [name, from, to] of [
    ['a slide comes', column, { ...column, slideRun: 4 }], ['a longer slide', { ...column, slideRun: 2 }, { ...column, slideRun: 6 }],
    ['a hard floor', { ...column, slideRun: 4 }, { ...column, slideRun: 4, hardFloor: true }],
    ['heavier air', { ...column, wind: 1 }, { ...column, wind: 1, gasPressure: 60 }],
    ['wider falls on a slide', ledges, { ...ledges, lip: 1.6 }], ['narrower falls on a slide', { ...ledges, lip: 1.6 }, ledges],
    // With a river the land keeps no raster of its rock.
    ['another shore', shore, { ...shore, cliffShore: 100 }], ['no lake', shore, { ...shore, region: cold.region }],
  ]) {
    const edited = drawn(), fresh = drawn().show(to)
    edited.show(from)
    edited.show(to)
    assert.deepEqual(edited.frame, fresh.frame, name)
    assert.equal(edited.shown, fresh.shown, name)
    const now = hung(edited.icicles)
    assert.ok(!fresh.icicles.length || hung(fresh.icicles).every((n, i) => n === now[i]), name)
  }
})

test('ice comes back after it was switched off', () => {
  const now = drawn(), all = now.show(cold).shown
  assert.ok(all > 20)
  assert.equal(now.show({ ...cold, iceColumn: 0, iceCone: 0, iceSeeps: 0 }).shown, 0)
  assert.equal(now.show(cold).shown, all)
})

test('nothing pops in: every piece of ice begins as nothing', () => {
  const bulk = (list) => new Map(list.map((i) => [`${i.seed} ${i.turn}`, i.length * i.radius]))
  const compare = (steps, make, name, most = .004) => {
    let last = make(0)
    for (let i = 1; i <= steps; i++) {
      const now = make(i / steps)
      for (const [k, is] of now) {
        assert.ok(last.has(k) || is < .0005, `${name} ${i / steps}: ${k} was there at once, ${is}`)
        assert.ok(is - (last.get(k) ?? 0) < most, `${name} ${i / steps}: ${k} grew by ${is - (last.get(k) ?? 0)}`)
      }
      last = now
    }
  }
  compare(400, (age) => bulk(ice(age)), 'age')
  const shore = { ...cold, region: 'Lake cliff', cliffBelly: -100 }, edges = m.cliffEdges(shore)
  for (const [name, rock] of [['rock icicles', wall], ['icicles of a lake cliff', edges]]) {
    const slim = { ...cold, lip: .3 }, beside = m.waterPath(slim, 0)
    assert.ok(m.seepIcicles(slim, rock, beside, 0, .9).length > 20, `${name}: there are none`)
    compare(200, (iceSeeps) => bulk(m.seepIcicles({ ...slim, iceSeeps }, rock, beside, 0, .9)), name, .008)
    compare(400, (age) => bulk(m.seepIcicles(slim, rock, beside, 0, age)), name)
  }
  const pillars = (age) => new Map(m.columnShell(cold, path, age).pillars.map((p) => [p.at, p.reach * p.out]))
  compare(400, pillars, 'pillars', .02)
  let brow = 0
  for (let age = 0; age <= 1; age += .0025) {
    const next = m.columnShell(cold, path, age).brow
    assert.ok(next >= brow && next - brow < .03)
    brow = next
  }
  assert.equal(brow, 1)
})

test('in a morph ice is built once, and melts before its water leaves it', () => {
  const winter = { ...cold, freeze: 88, lip: 1.7 }, spring = { ...m.defaults, lip: .4, flow: 4, reach: 2 }
  const own = drawn().show(winter).foot(), steps = 60
  for (const stagger of [false, true]) {
    const out = drawn(), into = drawn(), other = drawn(), pair = m.pairedMorph(winter, spring), back = m.pairedMorph(spring, winter)
    let water = m.liveSettings(winter, { time: 0, signalTime: 0 }).freeze
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, blend = m.morph(winter, spring, t, stagger, .36)
      if (t === 1) break
      out.show(blend)
      other.show(pair.at(t, stagger, .36)[0])
      into.show(back.at(t, stagger, .36)[1])
      const live = m.liveSettings(blend, { time: 0, signalTime: 0 }), moved = Math.abs(blend.lip - winter.lip) / (winter.lip - spring.lip)
      for (const now of [out, other]) if (now.left() > 0) {
        assert.deepEqual(now.foot(), own, 'the ice stays where it grew')
        assert.ok(moved < .2, `ice beside the falls at ${t}`)
      }
      const near = Math.abs(back.at(t, stagger, .36)[1].lip - winter.lip) / (winter.lip - spring.lip)
      if (near > .2) assert.equal(into.shown, 0, `ice before its falls at ${t}`)
      assert.ok(Math.abs(live.freeze - water) < 6, 'the water never freezes on the way')
      water = live.freeze
    }
    assert.equal(out.left(), 0)
    assert.ok(out.built === 1 && other.built === 1 && into.built <= 2, [out.built, other.built, into.built].join())
    assert.ok(into.show(winter).shown > 20)
  }
  // Two scenes with the same falls and the same ice keep it all the way.
  const dusk = { ...winter, sunlight: 2, exposure: .7 }, same = drawn()
  for (let i = 0; i < 20; i++) assert.equal(same.show(m.morph(winter, dusk, i / 20, false)).left(), 1)
  assert.equal(same.built, 1)
  // A blend that is kept grows its own.
  const kept = m.keepBlend(m.morph(winter, spring, .5, false))
  assert.equal(drawn().show(kept).left(), 1)
})

test('a drop from an icicle goes on from where it is when its pace moves, whatever the age of the scene', async () => {
  // The sum that the shader does with the numbers it gets, the share of the seed rounded as there.
  const text = await readFile('src/renderer/water/ice/ice-cone.wgsl', 'utf8')
  const sum = text.slice(text.indexOf('let rate=ice.skin.w'), text.indexOf('let since=')).replace(/\blet\b/g, 'const').replace('fract(s.form.z*7.31)', 'share(s.form.z)').replace(/\w+Seconds\(/, 'seconds(')
  const place = new Function('share', 'ice', 's', 'mix', 'max', 'fract', 'sqrt', 'seconds', 'clockRounds', `${sum} return [t/(hang+fall),1./(hang+fall)]`)
  const drops = ({ icicles, frame }, time) => new Map(Array.from({ length: icicles.length / 16 }, (_, k) => icicles.slice(16 * k, 16 * k + 16)).filter((d) => d[13] === 1).map((d) => [d[10],
    place((seed) => Math.fround(seed * Math.fround(7.31)) % 1, { skin: { x: frame[16], w: frame[19] } }, { form: { z: d[10] }, root: { w: d[3] * frame[28] }, more: { w: d[15] } },
      (a, b, f) => a + (b - a) * f, Math.max, (n) => n - Math.floor(n), Math.sqrt, (by) => time + by, (at, length) => at / length)]))
  const winter = { ...cold, freeze: 90 }, spring = { ...m.defaults, lip: .4, flow: 4, reach: 2 }, dt = 1 / 60
  for (const [name, at] of [
    ['one notch', (k) => ({ ...winter, iceDrip: k < 60 ? .48 : .49 })],
    ['an oscillator', (k) => ({ ...winter, iceDrip: .5 + .4 * Math.sin(k / 20) })],
    ['milder air', (k) => ({ ...winter, airTemp: -10 + k / 6 })],
    ['a blend', (k) => m.morph(winter, { ...spring, iceDrip: 1.6, airTemp: 5 }, Math.max(1e-4, k / 120), false)],
  ]) for (const age of [5, 3600]) {
    const now = drawn()
    let before
    for (let k = 0; k < 120; k++) {
      const time = age + k * dt, seen = drops(now.show(at(k), time), time)
      if (!k) assert.ok(seen.size > 20 && now.icicles.every((n, i) => i % 16 < 15 || !n), 'nothing is added while no setting moves')
      if (now.left()) for (const [seed, [round, pace]] of seen) if (before?.has(seed)) {
        const gone = round - before.get(seed)[0], step = gone - Math.round(gone)
        assert.ok(Math.abs(step - pace * dt) < 3e-4, `${name} after ${age} s, picture ${k}: a drop moves by ${step.toFixed(4)} rounds, not ${(pace * dt).toFixed(4)}`)
      }
      before = seen
    }
  }
})

test('a scene that starts over hangs its drops as a new one does', () => {
  const winter = { ...cold, freeze: 90 }, still = drawn().show({ ...winter, iceDrip: .9 }, 0).icicles, now = drawn()
  for (let k = 0; k < 60; k++) now.show({ ...winter, iceDrip: .5 + .4 * k / 59 }, 5 + k / 60)
  assert.notDeepEqual(now.icicles, still, 'moving the pace has moved the drops')
  now.restart()
  assert.deepEqual(now.show({ ...winter, iceDrip: .9 }, 0).icicles, still)
})

test('lava and liquid metal keep all ice away', () => {
  for (const liquid of ['Magma', 'Liquid metal']) {
    const hot = { ...cold, freeze: 90, liquid }, now = drawn().show(hot)
    assert.ok(m.iceBlocked(hot) && !m.hasIceCone(hot) && !now.shown)
    const plain = { ...hot, iceColumn: 0, iceCone: 0, iceSeeps: 0 }, live = (s) => m.liveSettings(s, { time: 2, signalTime: 2 })
    assert.equal(live(hot).freeze, live(plain).freeze)
    assert.equal(live(hot).ripple, live(plain).ripple)
    assert.equal(m.iceShelter(live(hot)), 0)
    // It melts away as they are mixed in.
    let last = 2
    for (const liquidMix of [0, 5, 10, 15, 20, 25]) {
      const age = m.iceShown(live({ ...cold, liquidB: liquid, liquidMix })).freeze / 100
      if (liquidMix < 25) assert.ok(age < last)
      last = age
    }
  }
  assert.equal(m.iceBlocked(cold), undefined)
})

test('low quality leaves small icicles out and moves none', () => {
  const place = (i) => [i.x, i.y, i.z, i.length, i.radius].join()
  const all = new Set(ice(.8, 1).map(place)), few = ice(.8, .45)
  assert.ok(few.length < .75 * all.size && few.every((i) => all.has(place(i))))
})

test('drops fall from real tips and stay few', () => {
  const list = ice(.8), drops = m.drips(list, 0)
  assert.ok(drops.length > 20 && drops.length <= 48)
  for (const d of drops) {
    assert.ok(list.some((i) => Math.abs(i.y - i.length - d.y) < 1e-9 && Math.abs(i.x + i.drift[0] - d.x) < 1e-9))
    assert.ok(d.y > .3 && Math.abs(d.length - d.y) < 1e-9 && d.drop === 1)
  }
})

test('it starts off, and scenes that have ice today keep it', () => {
  assert.deepEqual(Object.keys(m.iceCone.defaults), ['iceColumn', 'iceCone', 'iceConeWidth', 'iceSeeps'])
  assert.ok(!m.hasIceCone(m.defaults))
  const today = { ...m.defaults, freeze: 60, airTemp: -8, iceHours: 2, iceGrowth: .3 }
  for (const t of [0, 5, 40]) assert.ok(Math.abs(m.applyAir(m.draftFrame(today), t).freeze - 500 * m.iceThickness(today, t)) < 1e-9)
  assert.deepEqual(m.columnIcicles(today, path, 1), [])
  assert.deepEqual(m.seepIcicles(today, wall, path, 0, 1), [])
  const ground = m.frozenGround(today, path, 1)
  assert.ok(!ground.height && !ground.cover)
  assert.ok(!m.frozenGround({ ...today, iceSeeps: 1 }, path, 1).cover, 'rock icicles leave the pool alone')
})

test('icicles of a lake cliff hang from its edges, clear of the falls', () => {
  const shore = { ...cold, region: 'Lake cliff', cliffBelly: -100 }, form = m.cliffForm(shore)
  const list = m.seepIcicles(shore, m.cliffEdges(shore), m.waterPath(shore, 0), 0, 1)
  assert.ok(list.length > 60)
  const along = Array.from({ length: 1300 }, (_, i) => (i - 650) * .02)
  for (const { x, y, z, length } of list) {
    assert.ok(y - length > 0 && y > 2.3 && y < 5.9)
    // Its root lies in the rock that reaches over it, and it hangs in the open.
    const from = (h, at) => {
      const p = form.spot(at), out = form.out(at, h)
      return Math.hypot(x - p.x - p.nx * out, z - p.z - p.nz * out)
    }
    const near = along.reduce((a, b) => (from(y + .03, b) < from(y + .03, a) ? b : a)), p = form.spot(near)
    const out = (x - p.x) * p.nx + (z - p.z) * p.nz
    assert.ok(from(y + .03, near) < .3, `nothing holds the icicle at ${x} ${y}`)
    for (const d of [.2, .4]) assert.ok(form.out(near, y - d) < out + .1, `the icicle at ${x} ${y} is inside the rock`)
  }
  assert.deepEqual(m.cliffEdges({ ...shore, cliffBelly: 100, cliffCap: 0, cliffLedges: 0 }).filter((e) => e.free < .5), [])
})

test('a slide keeps the icicles beside its rock, and only those', () => {
  const device = { createBuffer: () => ({ destroy() {} }), queue: { writeBuffer() {} } }
  for (const region of [m.defaults.region, 'Lake cliff']) {
    const s = { ...cold, freeze: 90, iceSeeps: 1, lip: .4, flow: 3, region, slideRun: 3.2, iceColumn: 0, iceCone: 0, iceDrip: 0 }
    const land = m.prepare(s).terrain, ground = new m.RockSlide(device, s).ground(land), rock = m.slideFront(s)
    assert.equal(ground.face, undefined)
    assert.equal(ground.behind, land.face)
    const now = drawn(ground), many = now.show(s).shown
    assert.ok(many > 0, `${region}: the slide took them all`)
    assert.ok(now.show({ ...s, slideRun: 0 }).shown > many)
    // Its own ledges carry some once they are undercut. A plain slope has no edge.
    const cut = { ...s, slideCut: .5 }, ledges = m.slideEdges(m.slideFront(cut))
    assert.deepEqual(m.slideEdges(rock), [])
    assert.ok(ledges.length > 20 && m.seepIcicles(cut, ledges, m.waterPath(cut, 0), 0, 1).length > 5)
    now.show(s)
    for (let k = 0; k < many; k++) {
      const [x, y, z, length] = now.icicles.slice(k * now.icicles.length / many, k * now.icicles.length / many + 4)
      if (Math.abs(x - rock.x) >= rock.half || length < 0) continue
      for (let d = 0; d < length; d += .1) assert.ok(m.rockOut(rock, x, y - d) < z + .16, `${region}: the icicle at ${x} ${y} is in the rock at ${d}`)
    }
  }
})

test('no plant of the pond sticks out of the snow on it', () => {
  const s = { ...cold, freeze: 85, iceCone: .6, lilyPads: 48, lilyBlooms: 10, frogs: 6, frogHops: 2 }
  const { terrain } = m.prepare(s), pond = new m.PondLayout(), now = drawn()
  const plants = (bed) => Array.from({ length: 58 }, (_, i) => [...bed.slice(24 + 4 * i, 27 + 4 * i)])
  const bed = pond.uniforms(s, terrain, 9), before = [...bed], whole = plants(bed)
  assert.ok(whole.filter(([, , r]) => r > 0).length > 30)
  now.show({ ...s, iceColumn: 0, iceCone: 0 })
  assert.equal(now.thin(bed), bed, 'rock icicles alone leave the pond as it is')
  now.show(s)
  const thin = now.thin(bed), ground = now.ground()
  assert.deepEqual([...bed], before, 'the bed itself comes back in spring')
  for (const freeze of [55, 60, 65, 70, 85]) {
    now.show({ ...s, freeze })
    const ice = now.ground()
    for (const [x, z, r] of whole) for (let k = 1, open = r * m.openShare(ice, x, z, r); open && k <= 3; k++) for (let a = 0; a < 6.28; a += .2)
      assert.ok(m.iceGap(ice, x + open * k / 3 * Math.cos(a), z + open * k / 3 * Math.sin(a)) > 0, `the plant at ${x} ${z} is in the ice at ${freeze}`)
  }
  // A frog never jumps to a leaf that is gone, and never sits on the last scrap of one.
  for (let i = 0; i < 12; i++) assert.ok(!plants(thin)[i][2] || plants(thin)[i][2] >= .6 * whole[i][2])
  for (let i = 0; i < 6; i++) if (!plants(thin)[6 + i][2]) assert.deepEqual([thin[256 + 4 * i], thin[258 + 4 * i]], [0, 0])
  // Leaves shrink as the ice closes, and none is gone at a stroke.
  let last = whole.map(() => 1)
  for (let cover = 0; cover <= 1; cover += .0002) {
    const share = whole.map(([x, z, r]) => (r ? m.openShare({ ...ground, cover }, x, z, r) : 0))
    for (const [i, n] of share.entries()) assert.ok(cover === 0 || (n <= last[i] + 1e-9 && last[i] - n < .1), `plant ${i} jumps at ${cover}`)
    last = share
  }
})

test('the pool knows the ice that floats on it by its mark', async () => {
  const [pool, floe] = await Promise.all(['water/pool/pool', 'water/ice/ice-cone'].map((name) => readFile(`src/renderer/${name}.wgsl`, 'utf8')))
  const mark = pool.match(/const FLOE=(\d+\.);/)?.[1]
  assert.ok(mark && floe.slice(floe.indexOf('fn iceGroundFS')).includes(`atmospheric(p,color),${mark})`))
})

test('plants and ice agree on where the banks are', { skip: !process.env.CASCADE_DAWN }, async () => {
  const { gpu, globals } = nativeGpu(), many = 64 * 90
  Object.assign(globalThis, globals)
  const device = await (await gpu.requestAdapter()).requestDevice(), errors = []
  device.addEventListener('uncapturederror', (e) => errors.push(e.error.message))
  try {
    // Only the shape of the ground, on a pool whose shore is far away.
    const code = await withParts(`struct Globals{pool:vec4f} const g=Globals(vec4f(90.,0.,0.,0.));
      @group(0) @binding(1) var grain:texture_2d<f32>; @group(0) @binding(2) var linear:sampler;
      @group(0) @binding(3) var<storage,read_write> edges:array<f32>;
      @compute @workgroup_size(64) fn check(@builtin(global_invocation_id) id:vec3u){
        edges[id.x]=frozenGround(vec2f(f32(id.x%90u)*.13-6.,f32(id.x/90u)*.17)).edge;
      }`, '../src/renderer/core/common.wgsl', '../src/renderer/water/ice/ice-cone.wgsl')
    const pipeline = await device.createComputePipelineAsync({ layout: 'auto', compute: { module: device.createShaderModule({ code }), entryPoint: 'check' } })
    const grain = device.createTexture({ size: [512, 512], format: 'rgba8unorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST })
    device.queue.writeTexture({ texture: grain }, m.filmGrain(), { bytesPerRow: 2048 }, [512, 512])
    const edges = device.createBuffer({ size: 4 * many, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC })
    const back = device.createBuffer({ size: 4 * many, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST })
    for (const change of [{ freeze: 50 }, { freeze: 60, iceCone: .6 }, { freeze: 70, iceColumn: 0 }, { freeze: 70, iceCone: 0 }, { freeze: 95 }]) {
      const shown = drawn(), data = new Float32Array(shown.show({ ...cold, ...change }).frame), ground = shown.ground()
      const frame = device.createBuffer({ size: data.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
      device.queue.writeBuffer(frame, 0, data)
      const work = device.createCommandEncoder(), pass = work.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [
        { binding: 1, resource: grain.createView() }, { binding: 3, resource: { buffer: edges } },
        { binding: 2, resource: device.createSampler({ addressModeU: 'repeat', addressModeV: 'repeat', minFilter: 'linear', magFilter: 'linear' }) },
      ] }))
      pass.setBindGroup(1, device.createBindGroup({ layout: pipeline.getBindGroupLayout(1), entries: [{ binding: 0, resource: { buffer: frame } }] }))
      pass.dispatchWorkgroups(many / 64)
      pass.end()
      work.copyBufferToBuffer(edges, 0, back, 0, 4 * many)
      device.queue.submit([work.finish()])
      await back.mapAsync(GPUMapMode.READ)
      const drawnEdges = new Float32Array(back.getMappedRange()).slice()
      back.unmap()
      let iced = 0, open = 0
      for (const [i, edge] of drawnEdges.entries()) {
        const x = i % 90 * .13 - 6, z = Math.floor(i / 90) * .17, gap = m.iceGap(ground, x, z)
        if (Math.abs(gap) < .025) continue
        assert.equal(gap > 0, edge < -1, `${JSON.stringify(change)} at ${x} ${z}: ${gap} and ${edge}`)
        if (gap > 0) open++
        else iced++
      }
      assert.ok(iced > 50 && open > 50, `${JSON.stringify(change)}: ${iced} in the ice, ${open} in the water`)
    }
    assert.deepEqual(errors, [])
  } finally {
    device.destroy()
  }
})

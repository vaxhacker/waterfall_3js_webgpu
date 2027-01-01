import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { readShader } from './wgsl-parts.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './packages/waterfall-core/src/sim/rock-profile'
      export * from './packages/waterfall-core/src/sim/rock-slide'
      export * from './packages/waterfall-core/src/sim/slide-flow'
      export {waterMark, curtainMark} from './packages/waterfall-core/src/sim/shot'
      export {cliffForm} from './packages/waterfall-core/src/sim/lake-cliff'
      export {slideMesh} from './packages/waterfall-core/src/gpu/rock-slide'
      export {tallTime} from './packages/waterfall-core/src/sim/nappe'
      export {landingShape,primaryOnly} from './packages/waterfall-core/src/sim/whitewater'
      export {canStrikeRock} from './packages/waterfall-core/src/sim/rock-contact'
      export {rockBlocked,rocksPlaced} from './packages/waterfall-core/src/sim/placed-rocks'
      export {designSurface} from './packages/waterfall-core/src/sim/designer-flow'
      export {waterfallPrograms} from './packages/waterfall-core/src/ui/designer-programs'
      export {defaults} from './packages/waterfall-core/src/sim/settings'
      export {assignable,liveSettings} from './packages/waterfall-core/src/sim/modulation'
      export {morph,pairedMorph} from './packages/waterfall-core/src/sim/slides'
      export {SlideDrag} from './packages/waterfall-core/src/sim/slide-drag'
      export {SlideLevels} from './packages/waterfall-core/src/sim/slide-levels'
      export {fieldKey,populate,fieldScans} from './packages/waterfall-core/src/gpu/field'
      export {Terrain} from './packages/waterfall-core/src/sim/terrain'
      export {preset,presets} from './packages/waterfall-core/src/sim/settings'
      export {laterDefaults} from './packages/waterfall-core/src/sim/later-settings'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  loader: { '.wgsl': 'text', '.bin': 'binary', '.css': 'text' },
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const { defaults, slideLanes, rockVectors, lanesAt } = m
const falls = Object.fromEntries(['Sable steps', 'Bridalveil fan', 'Chapel slide', 'Mosquito steps']
  .map((name) => [name, { ...defaults, ...m.waterfallPrograms[name] }]))
const courses = Object.fromEntries(['Granite slide', 'Split gorge']
  .map(name => [name, { ...defaults, ...m.waterfallPrograms[name] }]))
// A thickness below zero marks a lane with a gap beside it.
const lane = (flow, row, i) => flow.data.subarray(lanesAt + 8 * (row * slideLanes + i), lanesAt + 8 * (row * slideLanes + i) + 8)

test('without a rock slope the falls keep their time, their landing and their side streams', () => {
  assert.equal(defaults.slideRun, 0)
  assert.equal(m.laterDefaults.slideRun, 0)
  for (const patch of [{}, { slideSteps: 5, slideCut: 1, slideGather: -1 }]) {
    const s = { ...defaults, ...patch }
    assert.equal(m.tallTime(s), 1)
    assert.equal(m.slideShape(s), '')
    assert.deepEqual(m.landingShape(s), m.landingShape(defaults))
    assert.equal(m.primaryOnly(s), m.primaryOnly(defaults))
  }
})

test('worlds and falls without a rock face keep falling free, and the slide leaves no rock spray behind', () => {
  const s = { ...falls['Sable steps'], rockSpray: 1 }
  assert.ok(m.slides(s))
  assert.ok(!m.canStrikeRock(s))
  assert.ok(!m.rocksPlaced({ ...s, rocks: 'AAA' }) && m.rockBlocked(s).endsWith('.'))
  for (const patch of [{ space: 'Orbit' }, { riverEnabled: true }, { hardFloor: true }, { waterfallShape: 'Horseshoe' }, { region: 'Power station' }]) {
    assert.ok(!m.slides({ ...s, ...patch }))
    assert.ok(m.slideBlocked({ ...s, ...patch }).endsWith('.'))
  }
})

test('a morph and a modulator leave the rock standing, and two rocks are each solved once', () => {
  for (const key of m.slideKeys) assert.ok(!m.assignable(key), key)
  const free = { ...defaults, lip: .5, flow: 4 }, steps = { ...falls['Sable steps'], flow: 9 }, low = falls['Mosquito steps']
  for (const [from, to] of [[free, steps], [steps, free], [steps, low]]) {
    const pair = m.pairedMorph(from, to), own = [m.slideShape(from), m.slideShape(to)]
    for (let t = .05; t < 1; t += .1) {
      const decks = pair.at(t, false, .36)
      assert.deepEqual(decks.map(m.slideShape), own)
      assert.equal(m.slideShape(m.morph(from, to, t, true)), own[0])
      // Everything else moves, and so does the width of falls without a rock.
      assert.ok(decks.every((s) => s.flow > Math.min(from.flow, to.flow) && s.flow < Math.max(from.flow, to.flow)))
      if (!own[0]) assert.ok(decks[0].lip > from.lip && decks[0].lip < to.lip)
    }
  }
  assert.equal(m.slideCourse(steps), m.slideCourse(steps))
  const [a, b] = [m.slideCourse(steps), m.slideCourse(low)]
  assert.ok(a !== b && a === m.slideCourse(steps) && b === m.slideCourse(low))
  const swing = { routes: { lip: 1 }, depthA: 100, rateA: .25 }
  const widths = (base) => new Set([.2, .7, 1.1, 1.9].map((signalTime) => m.liveSettings({ ...base, ...swing }, { signalTime, time: signalTime }).lip))
  assert.ok(widths(defaults).size > 1, 'the modulator moves free falls')
  assert.deepEqual([...widths(steps)], [steps.lip])
})

test('a drag builds the rock a few times a second and ends on the last one, and any other scene comes at once', () => {
  const drag = new m.SlideDrag(), base = falls['Sable steps']
  assert.equal(drag.next(base, 0), base)
  let built = new Set([m.slideShape(base)]), last = base, frames = 0
  for (let i = 1; i <= 120; i++) {
    last = { ...last, slideRun: 3.2 + .02 * i, flow: 5 + .05 * i, lip: .95 + .002 * i }
    drag.edit(last)
    // The windows ask between frames and may not bring a new rock.
    assert.ok(built.has(m.slideShape(drag.view(last))))
    const drawn = drag.next(last, 1 + i / 60)
    if (!built.has(m.slideShape(drawn))) built.add(m.slideShape(drawn))
    else frames++
    assert.equal(drawn.flow, last.flow, 'everything else follows at once')
  }
  assert.ok(built.size >= 6 && built.size <= 9, `${built.size} rocks in two seconds`)
  assert.ok(frames > 100)
  // The hand rests, and the last value stands within a moment.
  assert.equal(drag.next(last, 3.35), last)
  assert.equal(drag.view(last), last)
  // One step after a rest needs no wait.
  const step = { ...last, slideSteps: 4 }
  drag.edit(step)
  assert.equal(drag.next(step, 9), step)
  // A preset, another land and a free fall come at once, even within a drag.
  const other = { ...falls['Chapel slide'] }
  assert.equal(drag.next(other, 9.01), other)
  for (const patch of [{ terrainSeed: 9, slideRun: 4 }, { slideRun: 0 }, { riverEnabled: true, slideRun: 4 }]) {
    const next = { ...other, ...patch }
    drag.edit(next)
    assert.equal(drag.next(next, 9.02), next)
    drag.next(other, 9.02)
  }
})

test('only the released rock skips the wait, even across edits before a draw', () => {
  const base = falls['Sable steps']
  for (const key of [...m.slideKeys, 'lip']) {
    const drag = new m.SlideDrag()
    drag.next(base, 1)
    const changed = { ...base, [key]: base[key] + (key === 'slideSteps' ? 1 : .05) }
    drag.edit(changed)
    const drawn = drag.next(changed, 1.01)
    assert.equal(drawn[key], base[key], key)
    drag.release(changed, key)
    const lighter = { ...changed, exposure: changed.exposure + 1 }
    drag.edit(lighter)
    assert.equal(drag.next(lighter, 1.02), lighter, key)

    drag.edit(base)
    drag.release(base, key)
    const newer = { ...base, slideRun: base.slideRun + .1 }
    drag.edit(newer)
    drag.release(base, key)
    assert.equal(m.slideShape(drag.next(newer, 1.03)), m.slideShape(lighter), key)
    assert.equal(drag.next(newer, 1.34), newer, key)
  }
})

test('the land knows of the slide: stones at its foot lie in the pool, and other land stays as it is', () => {
  const free = m.preset(m.presets.findIndex((p) => p.name === 'Emerald Falls')), slid = { ...free, slideRun: 3.4 }
  assert.notEqual(m.fieldKey(free), m.fieldKey(slid))
  assert.equal(m.fieldKey(slid), m.fieldKey({ ...slid, slideRun: 5, slideSteps: 2, slideGather: 1 }), 'a drag never builds the land again')
  assert.equal(m.fieldKey(free), m.fieldKey({ ...free, slideSteps: 6 }))
  // The least share of a boulder beside the foot that stands in the water, and
  // how far the lowest stone over the pool hangs clear of it.
  const stones = (s) => {
    const { draws, values } = m.populate(s, new m.Terrain(new Float32Array(0), 0, s.basin, s.depth)), { meshes, vertices } = m.fieldScans(), found = []
    for (const { first, instances, start } of draws) {
      const mesh = meshes.find((one) => one.start === start), id = meshes.indexOf(mesh)
      if (id < 1 || id > 4) continue
      for (let i = first; i < first + instances; i++) {
        const row = values.subarray(i * 16 + 4, i * 16 + 8), x = values[i * 16 + 3], z = values[i * 16 + 11]
        let low = Infinity, high = -Infinity
        for (let v = mesh.base; v < mesh.base + mesh.count; v++) {
          const y = row[0] * vertices[v * 8] + row[1] * vertices[v * 8 + 1] + row[2] * vertices[v * 8 + 2] + row[3]
          low = Math.min(low, y), high = Math.max(high, y)
        }
        found.push({ x, z, low, high, tilt: Math.hypot(row[0], row[2]) / Math.hypot(...row.subarray(0, 3)) })
      }
    }
    return found
  }
  const before = stones(free), after = stones(slid)
  assert.equal(before.length, after.length)
  const moved = after.filter((stone, i) => stone.low !== before[i].low || stone.tilt !== before[i].tilt)
  assert.ok(moved.length >= 2 && moved.length < .3 * after.length, `${moved.length} of ${after.length} stones settle`)
  for (const { low, high, tilt } of moved) {
    assert.ok(-low >= .33 * (high - low), `a stone from ${low} to ${high} stands in the water`)
    assert.ok(tilt < .2, `and lies flat: ${tilt}`)
  }
})

test('water stays on the stone or in front of it, never turns back, and its lanes never cross', () => {
  for (const [name, s] of Object.entries({ ...falls, ...courses })) for (const feed of [1, 10.5, 24]) {
    const flow = new m.SlideFlow(m.slideFront(s))
    flow.solve(feed)
    assert.ok(flow.rows > 60 && flow.rows <= m.maxRows, name)
    let aloft = 0
    for (let r = 0; r < flow.rows; r++) for (let i = 0; i < slideLanes; i++) {
      const [x, y, lift, time, speed, deep, white] = lane(flow, r, i)
      assert.ok([x, y, lift, time, speed, deep, white].every(Number.isFinite), `${name} ${r} ${i}`)
      assert.ok(lift >= 0 && speed > 0 && speed < 12 && deep !== 0 && white >= 0 && white <= 1, `${name} ${r} ${i}`)
      if (i) assert.ok(x > lane(flow, r, i - 1)[0], `${name}: lanes ${i - 1} and ${i} cross in row ${r}`)
      if (r) {
        const above = lane(flow, r - 1, i)
        assert.ok(y <= above[1] + .02 && time > above[3], `${name} ${r} ${i}`)
      }
      aloft += lift > .02
    }
    assert.ok(aloft < .75 * flow.rows * slideLanes, `${name}: most of the water runs on stone`)
  }
})

test('water in the air hangs evenly between its lanes over a deep hollow', () => {
  for (const [slideSteps, slideRun] of [[4, 3], [3, 1.6], [6, 4]]) {
    const p = m.slideFront({ ...defaults, slideRun, slideSteps, slideLedge: .6, slideRound: .3, slideCut: 1, slideGather: .1, lip: 1.3 }), flow = new m.SlideFlow(p)
    for (const feed of [4, 10.5]) {
      flow.solve(feed)
      let worst = 0, aloft = 0
      for (let r = 0; r < flow.rows; r++) for (let i = 1; i < slideLanes - 1; i++) {
        const near = [i - 1, i, i + 1].map((k) => lane(flow, r, k))
        if (near.some(([, , off, , , deep]) => off < .05 || deep < 0)) continue
        const [a, z, b] = near.map(([x, y, off]) => m.rockOut(p, x, y) + off)
        worst = Math.max(worst, Math.abs(z - (a + b) / 2))
        aloft++
      }
      assert.ok(aloft > 300 && worst < .1, `${slideSteps} steps at ${feed}: ${worst.toFixed(3)} m off, ${aloft} places`)
    }
  }
})

test('water slows on ledges, lands below them, and takes longer than through the air', () => {
  const s = falls['Sable steps'], p = m.slideFront(s), flow = new m.SlideFlow(p)
  flow.solve(10.5)
  const speeds = (test_) => {
    const all = []
    for (let r = 4; r < flow.rows - 1; r++) for (let i = 8; i < 41; i++) {
      const [x, y, lift, , speed] = lane(flow, r, i)
      if (y > .2 && lift < .01 && test_(m.rockFacing(p, x, y)[1])) all.push(speed)
    }
    return all.reduce((a, b) => a + b, 0) / all.length
  }
  assert.ok(speeds((up) => up > .9) < .75 * speeds((up) => up < .3))
  assert.ok(flow.data[9] > slideLanes / 2, 'landings')
  assert.ok(m.tallTime(s) > 1.5 && m.tallTime(s) < 4)
  // The clock starts where the water turns over the lip, not back on its bed.
  let lip = 1
  while (lane(flow, lip, 24)[3] < 0) lip++
  const [x, y, , time] = lane(flow, lip, 24)
  assert.ok(lip > 5 && time < .02 && y > p.top - .6 && m.rockOut(p, x, y) > p.z - .5, `row ${lip}, ${y} m up`)
  assert.ok(m.slideBlow(s) > .15 && m.slideBlow(s) < .85, `strikes the pool with ${m.slideBlow(s)} of a free fall`)
  assert.equal(m.slideBlow({ ...s, slideRun: 0 }), 1)
  const slow = new m.SlideFlow(p)
  slow.solve(1)
  assert.ok(slow.seconds > flow.seconds, 'a thin film is slower')
})

test('strands glide when an LFO moves the flow, and the lanes are solved a few times only', () => {
  for (const [name, s] of Object.entries(falls)) {
    const p = m.slideFront(s), flow = new m.SlideFlow(p), stone = m.slideMesh(p).vertices, levels = new m.SlideLevels(flow, stone)
    // Depth 50 on Flow at .12 Hz, as a hand would set it.
    const live = (t) => Math.max(0, Math.min(24, 7.2 + 12 * Math.sin(2 * Math.PI * .12 * t)))
    const places = () => Float32Array.from({ length: flow.rows * slideLanes }, (_, k) => levels.data[lanesAt + 8 * k])
    let last, fastest = 0, busiest = 0
    const solved = []
    for (let i = 0; i <= 600; i++) {
      levels.follow(live(i / 60), i / 60)
      const now = places()
      solved.push(levels.solved)
      if (last) for (let k = 0; k < now.length; k++) fastest = Math.max(fastest, 60 * Math.abs(now[k] - last[k]))
      busiest = Math.max(busiest, levels.solved - (solved[i - 60] ?? 2))
      last = now
    }
    assert.ok(fastest < 9, `${name}: a strand moves aside at ${fastest} m a second`)
    assert.ok(busiest <= 4 && levels.solved <= 11, `${name}: ${busiest} solutions in a second, ${levels.solved} in all`)
  }
})

test('the water of a scene depends on its flow and not on what came before, and a paused scene follows a hand', () => {
  const p = m.slideFront(falls['Sable steps']), stone = m.slideMesh(p).vertices
  const fresh = (flow) => { const levels = new m.SlideLevels(new m.SlideFlow(p), stone); levels.follow(flow, 5); return levels }
  const one = fresh(3)
  assert.equal(one.follow(3, 5), false)
  assert.equal(one.follow(14, 5), true, 'paused')
  assert.deepEqual(one.data, fresh(14).data)
  // While time runs, the water needs a moment to find its other way.
  one.follow(3, 5.02)
  assert.notDeepEqual(one.data, fresh(3).data)
  assert.equal(one.follow(3, 5.02), false, 'and a pause keeps the picture')
  for (let t = 5.04; t < 8; t += .02) one.follow(3, t)
  assert.deepEqual(one.data, fresh(3).data)
  one.follow(14, 2)
  assert.deepEqual(one.data, fresh(14).data, 'a seek')
  // Between two levels the water still lies on the stone, and lands somewhere.
  const { data } = one, rows = data[0]
  for (let r = 2; r < rows; r++) for (let i = 0; i < slideLanes; i++) {
    const [x, y, off, time] = lane({ data }, r, i)
    assert.ok(off >= 0 && time > lane({ data }, r - 1, i)[3])
    if (i) assert.ok(x > lane({ data }, r, i - 1)[0])
    assert.ok(Number.isFinite(y))
  }
  assert.ok(data[9] > slideLanes)
})

test('water parts at the stone in the front, and little of it stays a thread where much spreads', () => {
  const s = { ...defaults, slideRun: 3.4, slideSteps: 3, slideLedge: .6, slideGather: .35, lip: 1.25 }
  const p = m.slideFront(s), flow = new m.SlideFlow(p), at = p.x + p.boss.across
  flow.solve(10.5)
  let row = 0
  while (lane(flow, row, 24)[1] > p.boss.y) row++
  const parted = Array.from({ length: slideLanes - 1 }, (_, i) => i).filter((i) => lane(flow, row, i)[5] < 0)
  assert.ok(parted.some((i) => lane(flow, row, i)[0] < at && lane(flow, row, i + 1)[0] > at), 'the gap stands at the stone')
  const heights = p.steps.map((step, i) => step.y - (p.steps[i + 1]?.y ?? 0))
  assert.ok(Math.max(...heights) > 1.3 * Math.min(...heights), 'no two steps alike')
  const fan = m.slideFront(falls['Bridalveil fan']), wide = (feed) => {
    const run = new m.SlideFlow(fan)
    run.solve(feed)
    return run.foot.half
  }
  assert.ok(wide(11) > 1.5 * wide(1), `${wide(11)} and ${wide(1)}`)
})

test('the collision bed reads the slide vertex buffer without repacking its positions', () => {
  const s = falls['Sable steps']
  const { vertices, indices } = m.slideMesh(m.slideFront(s))
  const packed = new Float32Array(vertices.length / 8 * 3)
  for (let i = 0, k = 0; i < vertices.length; i += 8, k += 3)
    packed.set(vertices.subarray(i, i + 3), k)
  const bed = () => new m.Terrain(new Float32Array(), 0, s.basin, s.depth, true)
  const before = bed(), after = bed()
  before.addIndexed(packed, indices, 0, 0, indices.length)
  after.addIndexed(vertices, indices, 0, 0, indices.length, 8)
  for (const key of ['heights', 'face', 'footing']) assert.deepEqual(after[key], before[key], key)
})

test('the pool, the drawing of the falls and the mesh agree about where the water arrives', () => {
  for (const [name, s] of Object.entries(falls)) {
    const { x, z, half } = m.slideCourse(s), shape = m.landingShape(s)
    assert.ok(Math.abs(x + .53) < .35 + .12 * half, `${name} arrives at x ${x}`)
    assert.ok(Math.abs(-3.14 + 3.02 * shape[3] - z) < .05 && shape[0] === half && shape[7] === 0, name)
    const surface = m.designSurface({ ...s, pulse: 0 }, 0), foot = surface.filament(0)(surface.station(1))
    assert.ok(Math.abs(foot.z - 3.26 - z) < .7 && foot.y > 6.2, `${name}: ${foot.z - 3.26} and ${z}`)
    const { vertices, indices } = m.slideMesh(m.slideFront(s))
    assert.ok(indices.length / 3 <= 60000, name)
    for (let k = 0; k < vertices.length; k += 8 * 97)
      assert.ok(Math.abs(Math.hypot(vertices[k + 3], vertices[k + 4], vertices[k + 5]) - 1) < 1e-3, name)
  }
})

test('the shader reads the table where the processor writes it', async () => {
  const source = readShader('slide-water')
  assert.match(source, new RegExp(`const SLIDE_LANES=${slideLanes}u;`))
  assert.match(source, new RegExp(`const SLIDE_ROWS=${m.maxRows}u;`))
  const stone = await readFile('packages/waterfall-core/src/gpu/rock-slide.ts', 'utf8'), [, fine, more] = source.match(/const SLIDE_FINE=(\d+)u;[\s\S]*const SLIDE_MORE=(\d+)u;/)
  assert.ok(stone.includes(`const columns = ${fine} * (slideLanes - 1) + 1 + 2 * ${more}\n`), 'both count the same columns')
  assert.equal(4 + rockVectors, 25)
  assert.equal(m.slideFloats, 4 * (25 + 2 * slideLanes * m.maxRows + 4 * slideLanes))
})

test('only the stone under the slide gets its wetness from the stream', async () => {
  const { everyModule } = await import('./shader-modules.mjs')
  const stone = [...everyModule().made].filter(({ fragment }) => fragment?.entryPoint === 'rockFS')
  assert.ok(stone.some(({ vertex }) => vertex.entryPoint === 'slideStoneVS'))
  assert.ok(stone.some(({ vertex }) => vertex.entryPoint === 'rockVS'))
  for (const { vertex, fragment, label } of stone) {
    const slide = vertex.entryPoint === 'slideStoneVS'
    const code = fragment.module.code
    assert.equal(code.match(/fn bankWater\(/g)?.length, 1, label)
    assert.equal(code.includes('fn slideDamp('), slide, label)
    assert.equal(code.includes('max(damp,.92*soaked)'), slide, label)
    assert.equal(code.includes('max(damp,cap.x*.81)'), !slide, label)
    assert.equal(code.includes('.95*soaked'), slide, label)
    assert.match(code, /moss\*\(0.83-\.6\*soaked\)/, label)
    assert.match(code, /schlick\(0.04\+\.07\*soaked,/, label)
  }
})

test('only the water in the mix splashes white where it lands', () => {
  const s = { ...defaults, slideRun: 3, spray: 100, freeze: 0, liquid: 'Water', liquidB: 'Honey', liquidMix: 0 }
  assert.equal(m.slideDrops(s, 2), 6500)
  for (const liquid of ['Magma', 'Honey', 'Mud', 'Liquid metal']) assert.equal(m.slideDrops({ ...s, liquid }, 2), 0, liquid)
  const mixed = m.slideDrops({ ...s, liquidMix: 50 }, 2)
  assert.ok(mixed > 2000 && mixed < 4500, `${mixed}`)
  assert.equal(m.slideDrops({ ...s, spray: 0 }, 2) + m.slideDrops({ ...s, freeze: 100 }, 2), 0)
})

test('old scenes keep their course, and the cliff and shot targets follow a lowered lip', () => {
  for (const [key, value] of Object.entries(m.courseDials.defaults)) assert.equal(m.laterDefaults[key], value)
  assert.equal(m.customCourse(falls['Sable steps']), false)
  const s = { ...courses['Granite slide'], region: 'Lake cliff' }
  const p = m.slideFront(s), path = m.slidePath(s)
  assert.equal(p.top, 2.52)
  assert.equal(p.run, 8)
  assert.ok(Math.abs(m.cliffForm(s).top(p.x, -3.26) - p.top - .01) < 1e-6)
  assert.ok(path(0, 0).y > 2.3)
  assert.ok(path(0, 1).y < .1)
  for (const across of [-.65, 0, .6]) {
    const hit = m.waterMark(s, 'Impact', across)
    const mid = m.curtainMark(s, across, hit, 3.17)
    for (const [mark, t] of [[m.waterMark(s, 'Lip', across), 0], [mid, .5], [hit, 1]]) {
      const point = path(across / 2, t)
      assert.deepEqual(mark.toArray(), [point.x, point.y + .045, point.z])
    }
  }
})

test('a split brink leads around the middle shelf to a single deep last step', () => {
  const s = { ...courses['Split gorge'], slideFinish: 1 }
  const p = m.slideFront(s), straight = m.slideFront({ ...s, slideBend: 0 })
  assert.equal(p.boss.across, 0)
  assert.ok(Math.abs(p.steps[1].middle - straight.steps[1].middle - s.slideBend) < 1e-6)
  assert.equal(p.steps[2].middle, straight.steps[2].middle)
  assert.ok(Math.abs(p.steps[2].y - p.top * .75) < 1e-6)
  const flow = m.slideCourse(s).flow
  const gap = r => Math.min(...Array.from({ length: slideLanes }, (_, i) => Math.abs(lane(flow, r, i)[0] - p.x)))
  const rows = Array.from({ length: flow.rows }, (_, i) => i)
  assert.ok(rows.some(r => lane(flow, r, 0)[1] > p.steps[1].y && gap(r) > .18), 'open at the lip')
  assert.ok(gap(flow.rows - 1) < .1, 'closed at the pool')
})

test('the lowest, most divided slide fits the lane table and keeps a positive travel time', () => {
  for (const slideSteps of [1, 3, 7]) {
    const s = { ...courses['Split gorge'], slideDrop: 1.5, slideSteps, slideRun: 8, slideFinish: 1, slideBend: 1.5 }
    const flow = m.slideCourse(s).flow
    assert.ok(flow.seconds > 0 && flow.rows <= m.maxRows)
    assert.ok(flow.data.every(Number.isFinite))
  }
})

test('a bend without a middle shelf leaves the stone and framing alone', () => {
  for (const slideSteps of [1, 2]) {
    const s = { ...falls['Sable steps'], slideSteps }
    const idle = { ...s, slideBend: 1.5, slideFinish: slideSteps === 1 ? .8 : 0 }
    assert.equal(m.customCourse(idle), false)
    assert.deepEqual(m.slideFront(idle), m.slideFront(s))
  }
})

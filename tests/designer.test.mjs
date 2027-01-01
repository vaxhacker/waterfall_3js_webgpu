import { designerWorker } from '../build/designer-worker.mjs'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  define: await designerWorker(),
  stdin: {
    contents: `
      export * from './packages/waterfall-core/src/ui/designer-programs'
      export {designSurface} from './packages/waterfall-core/src/sim/designer-flow'
      export {riverFlow} from './packages/waterfall-core/src/sim/discharge'
      export {transportWeight} from './packages/waterfall-core/src/sim/transit-tube'
      export {filaments} from './packages/waterfall-core/src/ui/designer-filaments'
      export {designerFrame,drawDesigner} from './packages/waterfall-core/src/ui/designer-glass'
      export {projectSheet} from './packages/waterfall-core/src/ui/designer-sheet'
      export {DesignerRaster} from './packages/waterfall-core/src/ui/designer-raster'
      export {bindWorks} from './packages/waterfall-core/src/sim/headworks'
      export {projection,home,orbit,zoomAt,fit} from './packages/waterfall-core/src/ui/designer-view'
      export {defaults,controls,preset,presets} from './packages/waterfall-core/src/sim/settings'
      export {cascadeDefaults,envelope} from './packages/waterfall-core/src/sim/cascade'
      export {designerDefaults,waterfallShapes} from './packages/waterfall-core/src/sim/designer'
      export {LIP,fallTime,jetSection} from './packages/waterfall-core/src/sim/nappe'
      export {nozzle} from './packages/waterfall-core/src/sim/nozzle'
      export {lipSettings, lipSites} from './packages/waterfall-core/src/sim/lip-rapids'
      export * from './packages/waterfall-core/src/sim/lip-plan'
      export {smartLipPlan} from './packages/waterfall-core/src/sim/lip-placement'
      export {lipCut} from './packages/waterfall-core/src/sim/lip-cut'
      export {riverPoint} from './packages/waterfall-core/src/sim/channel'
      export {rockSlide, courseDials, slideFront, slides} from './packages/waterfall-core/src/sim/rock-slide'
      export {slideCourse,slidePath} from './packages/waterfall-core/src/sim/slide-flow'
      export {measurements} from './packages/waterfall-core/src/ui/designer-survey'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  target: 'es2022',
  write: false,
  platform: 'node',
  format: 'esm',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const { defaults, designSurface, LIP, waterfallPrograms, nozzlePrograms, home } = m
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, [a, b].join(' vs '))

test('Rock explains what prevents steps and follows the same supply and slope as the falls', () => {
  const carmine = m.preset(m.presets.findIndex(scene => scene.name === 'Carmine Returns'))
  const saved = { ...carmine, slideRun: 3, slideSteps: 5 }
  assert.equal(m.slides(saved), false)
  for (const key of m.designerBanks.Rock) {
    assert.match(m.designerIdle(key, saved, 1, 0), /Upstream river is on.*Direct feed/)
  }
  const direct = { ...saved, riverEnabled: false }
  assert.equal(m.slides(direct), true)
  assert.equal(m.slideFront(direct).steps.length, 5)
  for (const key of m.designerBanks.Rock) assert.equal(m.rockIdle(key, direct), '')
  const free = { ...direct, slideRun: 0 }
  assert.equal(m.rockIdle('slideRun', free), '')
  assert.match(m.rockIdle('slideSteps', free), /Raise Slope/)
  assert.match(m.rockIdle('slideLedge', { ...direct, slideSteps: 1 }), /Steps to 2/)
  assert.match(m.rockBlock({ ...saved, hardFloor: true }), /Hard floor/)
  assert.match(m.rockBlock({ ...direct, waterfallShape: 'Victoria' }), /Victoria/)
  assert.match(m.rockBlock({ ...direct, resortEnabled: true, resortReplace: 1 }), /Riveria/)
  assert.match(m.rockBlock({ ...direct, hallBypass: false, hallBays: 2, hallCut: 2 }), /Liminal/)
})

test('each designer field appears once, with complete, reproducible presets of exactly its own scope', () => {
  const keys = Object.keys({ ...m.designerDefaults, ...m.cascadeDefaults, ...m.nozzle.defaults, ...m.rockSlide.defaults, ...m.courseDials.defaults, ...m.lipSettings.defaults, ...m.lipDesignSettings.defaults }).concat(
    'flow',
    'lip',
    'reach',
    'breakup',
    'pulse',
    'attack',
    'hold',
    'decay',
  )
  assert.deepEqual([...m.designerKeys].sort(), keys.sort())
  assert.equal(keys.length, new Set(m.designerKeys).size)
  for (const [programs, scope] of [
    [nozzlePrograms, Object.keys(m.nozzle.defaults)],
    [waterfallPrograms, keys],
  ]) {
    const patches = new Set()
    for (const [name, patch] of Object.entries(programs)) {
      assert.deepEqual(Object.keys(patch).sort(), scope.sort(), name)
      for (const [key, value] of Object.entries(patch)) {
        if (key === 'waterfallShape') assert.ok(m.waterfallShapes.includes(value))
        else if (key === 'lipPlan') assert.equal(value, '')
        else {
          const [, min, max, step] = m.controls[key]
          assert.ok(value >= min && value <= max, `${name} / ${key}`)
          close((value - min) / step, Math.round((value - min) / step))
        }
      }
      patches.add(JSON.stringify(patch))
    }
    assert.equal(patches.size, Object.keys(programs).length)
  }
})

test('Lip rocks rise from the bed, follow the curved inlet and leave a clear chute', () => {
  assert.equal(defaults.lipRocks, 0)
  const s = { ...defaults, ...waterfallPrograms['Rocky rapids'], riverEnabled: false }
  assert.deepEqual(m.lipSites({ ...s, ...waterfallPrograms.Natural }), [])
  const stones = m.lipSites(s)
  assert.equal(stones.length, 6)
  assert.ok(stones.some(({ top }) => top < 0), 'a submerged cut breaks up the approach')
  assert.equal(designSurface(s, 0).stones.length, stones.filter(({ top }) => top > 0).length)
  assert.ok(stones.some(({ deep, d }) => deep > d), 'the nose projects over the drop')
  assert.ok(stones.every(({ u, lane, d }) => Math.abs(u) + lane < .5 && (d > .6 || Math.abs(u) > lane)))
  assert.ok(m.lipSites({ ...s, lipRocks: 1 }).every(({ top }) => top < 0), 'submerged at first')
  for (const patch of [{ region: 'Power station' }, { slideRun: 3 }, { cityBasin: 1 }, { pattern: 'Spiral' }]) {
    const state = { ...s, ...patch }
    assert.ok(m.designerIdle('lipRocks', state, 1, 0))
    assert.deepEqual(m.lipSites(state), [])
  }
  for (const waterfallShape of ['Natural', 'Horseshoe', 'Victoria']) {
    for (const lip of [.2, 1.7]) {
      const river = { ...s, waterfallShape, lip, riverEnabled: true, riverLength: 4, meander: 2, riverWidth: 1 }
      const sites = m.lipSites(river)
      assert.equal(sites.length, stones.length)
      assert.deepEqual(m.lipSites({ ...river, freeze: 100, fallDirection: -1, flow: 0, rapids: 0 }), sites)
      for (const site of sites) {
        const p = m.riverPoint(river, site.d, site.u)
        close(p.x, site.x)
        close(p.z, site.z)
        assert.ok(site.lane > 0 && site.lane <= .16 && Math.abs(site.u) + site.lane < .5 && site.wide > 0 && site.deep > 0)
      }
    }
  }
})

test('lip plans stay inside the banks, leave a chute and turn the same cuts as the wireframe', () => {
  const plan = m.readLipPlan('')
  const state = { ...defaults, ...waterfallPrograms['Rocky rapids'], riverEnabled: false }
  assert.equal(defaults.lipFoam, 100)
  assert.ok(m.designerIdle('lipFoam', { ...state, lipRocks: 0 }, 1, 0))
  const idle = patch => m.designerIdle('lipFoam', { ...state, ...patch }, 1, 0)
  assert.equal(idle({ lipFoam: 0 }), '')
  assert.equal(idle({ foam: 0 }), 'Foam 0%')
  assert.equal(idle({ riverEnabled: true, riverLinked: false, riverVelocity: -2, riverFoam: 0 }), 'River foam 0%')
  assert.equal(idle({ riverEnabled: true, riverLinked: true, riverFoam: 0 }), '')
  assert.equal(idle({ liquid: 'Oil' }), 'No water')
  assert.equal(idle({ freeze: 94 }), 'Frozen')
  assert.equal(idle({ fallDirection: 0 }), 'No flow')
  assert.equal(idle({ lipPlan: m.writeLipPlan(plan.map(r => ({ ...r, height: 0 }))) }), 'No raised rocks')
  for (const [name, rocks] of Object.entries(m.lipLayouts)) {
    const lipPlan = m.writeLipPlan(rocks)
    assert.deepEqual(m.readLipPlan(lipPlan), rocks)
    assert.equal(m.lipName(lipPlan), name)
    assert.ok(m.lipGap(rocks) >= 110)
    const sites = m.lipSites({ ...state, lipPlan })
    assert.deepEqual(m.lipSites({ ...state, lipPlan, lipFoam: 0 }), sites)
    for (const rock of sites) {
      const cut = m.lipCut(rock)
      assert.ok([...cut.rim, cut.peak].flat().every(n => Math.abs(n) <= 1))
    }
  }
  const stones = m.lipSites(state)
  assert.ok(stones[0].wide > 1.6 * stones[0].deep)
  assert.equal(stones.filter(s => s.top > .2).length, 2)
  const move = (i, patch) => m.adjustLip(plan, i, patch)
  const edge = m.readLipPlan(move(2, { across: -1000, back: 500, width: 160 }))[2]
  assert.equal(edge.across, -335)
  assert.equal(edge.back, m.maxBack)
  assert.equal(m.readLipPlan(move(2, { back: -4 }))[2].back, 0)
  assert.equal(m.lipSites({ ...state, lipPlan: move(2, { height: 0 }) }).length, 5)
  assert.notDeepEqual(designSurface(state, 0).stones, designSurface({ ...state, lipPlan: move(0, { yaw: 90 }) }, 0).stones)
  const wall = plan.map((r, i) => ({ ...r, back: 15, width: 88, across: 160 * i - 400 }))
  assert.equal(m.adjustLip(wall, 0, {}), undefined)
  for (const bad of [null, 1, 'bad', '1'.repeat(61), m.writeLipPlan(wall), '!' + move(2, { yaw: 1 }).slice(1),
    m.writeLipPlan([{ ...plan[0], height: 121 }, ...plan.slice(1)])]) assert.throws(() => m.readLipPlan(bad))
})

test('placement shading matches the editor at the banks and either side of the brink depth', () => {
  const wall = m.readLipPlan('').map((r, i) => ({ ...r, back: i === 2 ? 90 : 15, width: 88, across: 160 * i - 400 }))
  const lowered = wall.map((r, i) => i === 2 ? { ...r, height: 0 } : r)
  assert.ok(m.lipPlacement(wall, 2).blocked)
  for (const plan of [...Object.values(m.lipLayouts), wall, lowered]) {
    for (const i of plan.keys()) {
      const { limit, blocked } = m.lipPlacement(plan, i)
      for (const back of [60, 61]) for (let across = -limit - 1; across <= limit + 1; across++) {
        const text = m.adjustLip(plan, i, { across, back })
        const allowed = Math.abs(across) <= limit && !(back <= m.brinkDepth && blocked && across >= blocked.first && across <= blocked.last)
        assert.equal(allowed, text !== undefined && m.readLipPlan(text)[i].across === across)
      }
    }
  }
})

test('Smart placement fits the inlet once and leaves an editable passage at the brink', () => {
  const state = { ...defaults, ...waterfallPrograms['Rocky rapids'], riverEnabled: true, riverLinked: true, riverLength: 6 }
  const chosen = m.smartLipPlan(state)
  assert.equal(m.smartLipPlan({ ...state, lipPlan: chosen, lipRocks: 0, lipFoam: 0 }), chosen)
  for (const patch of [{ lip: .6 }, { riverWidth: 1 }, { flow: 4 }, { fallDirection: -1 }, { meander: -1 }]) {
    assert.notEqual(m.smartLipPlan({ ...state, ...patch }), chosen, JSON.stringify(patch))
  }
  const unlinked = { ...state, riverLinked: false, riverVelocity: 2 }
  assert.equal(m.smartLipPlan({ ...unlinked, flow: 0 }), m.smartLipPlan(unlinked))
  assert.notEqual(m.smartLipPlan({ ...unlinked, riverVelocity: 6 }), m.smartLipPlan(unlinked))
  const direct = { ...state, riverEnabled: false }
  assert.notEqual(m.smartLipPlan({ ...direct, flow: 2 }), m.smartLipPlan(direct))
  assert.equal(m.smartLipPlan({ ...direct, riverWidth: 1, meander: -1 }), m.smartLipPlan(direct))
  for (const waterfallShape of ['Natural', 'Horseshoe', 'Victoria']) {
    for (const lip of [.2, .5, 1, 1.7]) for (const riverWidth of [1, 8]) for (const meander of [-3, 0, 3]) {
      for (const flow of [0, 12, 24]) for (const fallDirection of [-1, 1]) {
        const s = { ...state, waterfallShape, lip, riverWidth, meander, flow, fallDirection }
        const text = m.smartLipPlan(s)
        const plan = m.readLipPlan(text)
        assert.equal(plan.length, 6)
        assert.ok(m.lipGap(plan) >= 200)
        assert.equal(m.writeLipPlan(plan), text)
        assert.ok(m.lipSites({ ...s, lipPlan: text }).every(r => r.wide > 0 && Math.abs(r.u) + r.lane < .5))
        assert.notEqual(m.adjustLip(plan, 0, { back: 46 }), text)
      }
    }
  }
})

test('designer uses the shared nappe and preserves delayed, signed flow and the live phase', () => {
  const s = { ...defaults, ...waterfallPrograms['Glass helix'], pulse: 80, sputter: 35, fallDirection: -1.2 }
  const transit = { seconds: -3.05, cycles: -1.6, profile: Float32Array.from({ length: 16 }, (_, i) => i) }
  const surface = designSurface(s, 123, transit)
  const t = 0.75
  close(
    surface.feed(t),
    (s.flow + (15 * t - s.flow) * s.fallDelay) * m.envelope(transit.seconds - t * surface.flight, s),
  )
  close(surface.cycles, transit.cycles)
  assert.deepEqual(surface.landing, m.jetSection(s, 1))
  assert.deepEqual(surface.lip, m.jetSection(s, 0))
  const dry = designSurface({ ...s, flow: 0 }, 1)
  assert.equal(dry.filament(0.1)(dry.station(0.5)).cover, 0)
  assert.ok(designSurface({ ...s, flow: 0 }, 1, transit).feed(1) > 0)
  assert.deepEqual(
    designSurface({ ...s, fallDirection: 0 }, 1).station(0.5),
    designSurface({ ...s, fallDirection: 0 }, 10).station(0.5),
  )
})

test('wireframe tracks designed widths, focus, clear length, gaps and the stepped descent', () => {
  const base = { ...defaults, pulse: 0, breakup: 0, wind: 0 }
  const plain = designSurface(base, 0)
  const at = (surface, x, h) => surface.filament(x)(surface.station(Math.sqrt(h)))
  const width = (s, h) => at(s, 0.5, h).x - at(s, -0.5, h).x
  close(width(plain, 0), plain.lip.width)
  const pinched = designSurface({ ...base, fallFocus: 60, fallWaist: 0.3, fallFlare: 1.5 }, 0)
  close(width(pinched, 0.6), 0.3 * width(plain, 0.6))
  close(width(pinched, 1), 1.5 * width(plain, 1))
  close(
    width(designSurface({ ...base, waterfallShape: 'Horseshoe' }, 0), 0),
    plain.lip.width + 7.4 * (Math.sin(1.365) - 0.875 + 0.55),
  )
  const split = designSurface({ ...base, waterfallShape: 'Split fan' }, 0)
  assert.equal(at(split, 0, 1).cover, 0)
  assert.equal(at(split, 0.25, 1).cover, 1)
  const glass = designSurface({ ...base, ...nozzlePrograms['Optical glass'] }, 0)
  assert.equal(glass.station(0.9).clear, 1)
  const tier = designSurface({ ...base, waterfallShape: 'Multnomah' }, 0)
  assert.ok(at(tier, 0, 0.36).y > LIP * 0.7)
  close(at(tier, 0, 1).z, 3.02)
})

test('a single Victoria ribbon closes the four slots without narrowing the crest', () => {
  const base = { ...defaults, waterfallShape: 'Victoria', fallStrength: 100, pulse: 0 }
  const automatic = designSurface({ ...base, fallBands: 0 }, 0)
  const sheet = designSurface({ ...base, fallBands: 1 }, 0)
  const point = (surface, x, t) => surface.filament(x)(surface.station(t))
  for (const x of [-0.5, 0.5]) close(point(sheet, x, 0).x, point(automatic, x, 0).x)
  for (const x of [-0.29, -0.087, 0.125, 0.337]) {
    for (const t of [0.3, 0.65, 1]) {
      assert.equal(point(automatic, x, t).cover, 0)
      assert.equal(point(sheet, x, t).cover, 1)
    }
  }
})

test('side streams never bend in mid-air: they fall straight down, or spread with the sheet they joined', () => {
  const base = { ...defaults, breakup: 0, fallFlutter: 0, laminarRipple: 0, wind: 0, freeze: 0 }
  for (const slot of [1, 2, 3, 4]) {
    const path = (patch) => {
      const surface = designSurface({ ...base, ...patch }, 0), middle = surface.filament(0, slot)
      return (t) => middle(surface.station(t)).x - 0.19 * t * t
    }
    // Gathering moves the outlet. Below the lip the stream only takes part in the flare.
    const free = path({})(0), veil = path({ waterfallShape: 'Veil' })
    close(veil(0), free * (1 - 0.43))
    for (const t of [0.2, 0.4, 0.6, 0.8, 1]) assert.ok(Math.abs(veil(t)) >= Math.abs(veil(0)) - 1e-8, `slot ${slot} at ${t}`)
    // By itself it falls straight down, whatever waist and flare the main sheet has.
    const waist = path({ fallWaist: 0.4, fallFlare: 1.3 })
    for (const t of [0, 0.25, 0.5, 0.75, 1]) close(waist(t), free)
  }
})

test('local camera zoom retains its pointer anchor, and Fit frames the selected fall from any side', () => {
  const x = 146,
    y = 97,
    w = 550,
    h = 280
  const c = m.orbit(home, 85, -20)
  const before = m.projection(w, h, c)
  const after = m.projection(w, h, m.zoomAt(c, 1.8, x / w, y / h))
  close((x - before.cx) / before.scale, (x - after.cx) / after.scale)
  close((y - before.cy) / before.scale, (y - after.cy) / after.scale)
  for (const program of Object.values(waterfallPrograms)) {
    const surface = designSurface({ ...defaults, ...program }, 0.7)
    for (const pose of [home, c, m.orbit(c, 110, 85)]) {
      const camera = m.fit(surface, w, h, pose)
      const view = m.projection(w, h, camera)
      for (const point of surface.stones.flat(2)) {
        const p = view.project(point)
        assert.ok(p.x > 0 && p.x < w && p.y > 0 && p.y < h, 'rock crown')
      }
      for (let i = 0; i <= 8; i++) {
        const trace = surface.filament(i / 8 - 0.5)
        for (let r = 0; r <= 18; r++) {
          const p = view.project(trace(surface.station(r / 18)))
          assert.ok(p.x > 0 && p.x < w && p.y > 0 && p.y < h, program.waterfallShape)
        }
      }
    }
  }
})

test('the Designer skips only identical physical frames, including mutable transit and headworks', () => {
  const settings = { ...defaults, worksEnabled: true, fallDirection: 1 }
  const gate = { active: true, release: 7 }
  m.bindWorks(settings, gate)
  const transit = { cycles: 1, seconds: 2, profile: new Float32Array(16).fill(7) }
  const view = { ...home }
  const frame = (time = 1, probe, bank = 'Shape') =>
    m.designerFrame(settings, bank, 640, 324, view, time, transit, probe)
  const initial = frame()
  assert.deepEqual(frame(2), initial, 'the scene clock cannot move a suspended strip')
  settings.audioBeat++
  assert.deepEqual(frame(), initial, 'unrelated automation')
  for (const [source, key] of [
    [settings, 'hallCut'], [settings, 'resortReplace'],
    [transit.profile, 8], [transit, 'seconds'], [transit, 'cycles'], [gate, 'release'],
    [view, 'yaw'], [view, 'zoom'], [settings, 'fluidity'], [settings, 'wind'], [settings, 'gasPressure'],
    [settings, 'fallTwist'], [settings, 'lipRocks'], [settings, 'jetAir'], [settings, 'jetLaunch'], [settings, 'jetDrag'],
  ]) {
    const before = source[key]
    source[key]++
    assert.notDeepEqual(frame(), initial, String(key))
    source[key] = before
  }
  settings.resortEnabled = !settings.resortEnabled
  assert.notDeepEqual(frame(), initial, 'switching the pool changes the lip')
  settings.resortEnabled = !settings.resortEnabled
  assert.notDeepEqual(frame(1, { x: 4, y: 9 }), initial)
  assert.notDeepEqual(frame(1, undefined, 'Spray'), initial)
  const fallback = (time) => m.designerFrame(settings, 'Shape', 640, 324, view, time)
  assert.notDeepEqual(fallback(1), fallback(2))
  settings.fallDirection = 0
  assert.deepEqual(fallback(1), fallback(2))
})

test('playback sends physical inputs only and projects the same water as the immediate view', () => {
  for (const patch of [
    ...Object.values(waterfallPrograms),
    { sideJets: 1, jetSpray: 20, riverEnabled: false },
    { lipRocks: 92, riverEnabled: true },
    { lipRocks: 92, riverEnabled: false, resortEnabled: true, resortReplace: 0 },
    { lipRocks: 92, riverEnabled: false, resortEnabled: true, resortReplace: 1 },
    { lipRocks: 92, riverEnabled: false, hallBypass: false, hallBays: 2, hallCut: 2 },
    { worksEnabled: true, fallDirection: 1, fallDelay: .17, slideRun: 4 },
    { riverEnabled: true, riverLinked: true, riverDepth: 1, riverWidth: 7, riverSpeed: 1.6, flow: 2 },
    { riverEnabled: true, riverLinked: true, flow: 0, fallDelay: 1 },
    { liquid: 'Maple syrup', mixDoseC: 25, liquidC: 'Water', mixDoseD: 40, syrupHeat: 36 },
  ]) {
    const s = Object.assign(Object.create(defaults), patch)
    const gate = { active: true, release: 4.89 }
    m.bindWorks(s, gate)
    for (const width of [345, 640]) {
      const transit = width === 345 ? { seconds: 1.8, cycles: 2, profile: new Float32Array(16).fill(9), private: 42 } : undefined
      const pointer = { x: width / 2, y: 100 }
      const camera = { ...home }
      let job
      m.drawDesigner({ canvas: {} }, s, 'Spray', width, 230, camera, 3, transit, pointer, {
        submit(input) { job = structuredClone(input); return true },
      })
      assert.equal(job.settings.routes, undefined)
      assert.equal(job.settings.audioBeat, undefined)
      assert.equal(job.transit?.private, undefined)
      assert.equal(job.points, undefined)
      assert.equal(m.riverFlow(job.settings), m.riverFlow(s))
      assert.equal(m.transportWeight(job.settings), m.transportWeight(s))
      if (s.worksEnabled) assert.equal(job.settings.flow, gate.release)
      const expected = m.projectSheet(designSurface(s, 3, transit), m.projection(width, 230, camera), pointer)
      // Keep reading the captured frame even after the main thread advances.
      camera.yaw += 20
      pointer.y += 4
      transit?.profile.fill(2)
      const inputs = new Proxy(job.settings, { get(data, key) {
        if (!(key in data)) throw Error('Missing physical input ' + String(key))
        return data[key]
      } })
      const surface = designSurface(inputs, job.time, job.transit)
      const actual = m.projectSheet(surface, m.projection(job.width, job.height, job.camera), job.pointer)
      assert.deepEqual(actual.probe, expected.probe)
      assert.deepEqual(actual.sheet.points, expected.sheet.points)
      assert.deepEqual(actual.sheet.rows, expected.sheet.rows)
    }
  }
})

test('a raster worker coalesces playback, releases stale frames and retires on errors or disconnect', () => {
  const workers = []
  const calls = []
  class Worker {
    constructor() {
      workers.push(this)
    }
    postMessage(data) {
      assert.equal(data.job.time, 3)
      assert.equal(data.sheet, undefined)
      assert.equal(data.width, 120)
      assert.equal(data.height, 90)
    }
    send() {
      this.onmessage({ data: { image: { close: () => calls.push('closed') }, probing: false } })
    }
    terminate() {
      calls.push('terminated')
    }
  }
  class OffscreenCanvas {
    transferToImageBitmap() {}
  }
  const previous = new Map(['window', 'Worker', 'OffscreenCanvas'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]))
  const raster = new m.DesignerRaster(() => calls.push('retry'))
  const submit = () => raster.submit({ time: 3 }, { width: 120, height: 90 }, () => calls.push('show'))
  try {
    Object.assign(globalThis, { window: globalThis, Worker, OffscreenCanvas })
    const blocked = new m.DesignerRaster(() => calls.push('unexpected retry'))
    globalThis.Worker = class {
      constructor() {
        throw new DOMException('Worker blocked by policy', 'SecurityError')
      }
    }
    try {
      const job = { time: 3 }
      assert.equal(blocked.submit(job, { width: 120, height: 90 }, () => {}), false)
      assert.equal(job.time, 3, 'synchronous fallback keeps its input')
      assert.equal(blocked.available, false, 'do not retry worker startup every frame')
    } finally {
      blocked.close()
      globalThis.Worker = Worker
    }
    assert.equal(submit(), true)
    assert.equal(raster.defer(() => calls.push('old')), true)
    assert.equal(raster.defer(() => calls.push('latest')), true)
    workers[0].send()
    assert.deepEqual(calls.splice(0), ['show', 'latest', 'closed'])
    assert.equal(submit(), true)
    assert.equal(raster.cancel(), true, 'keyboard, drag or other direct input')
    workers[0].send()
    assert.deepEqual(calls.splice(0), ['closed'])
    assert.equal(submit(), true)
    assert.equal(workers.length, 1)
    raster.close()
    assert.equal(submit(), true, 'reopened')
    workers[0].send()
    assert.deepEqual(calls.splice(0), ['terminated', 'closed'])
    workers[1].onerror({ preventDefault() {} })
    assert.deepEqual(calls.splice(0), ['terminated', 'retry'])
    assert.equal(submit(), false, 'stay on the synchronous renderer')
    assert.equal(workers.length, 2)
  } finally {
    raster.close()
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else delete globalThis[key]
    }
  }
})

test('filaments keep the illuminated core, soft beams, gaps and clipped joins at backing resolution', () => {
  const canvas = { width: 140, height: 120 }
  let allocations = 0
  const output = new Uint8ClampedArray(canvas.width * canvas.height * 4)
  const ctx = {
    canvas,
    createImageData(w, h) {
      allocations++
      return { data: new Uint8ClampedArray(w * h * 4) }
    },
    putImageData({ data }, x, y, left, top, width, height) {
      assert.equal(x, 0)
      assert.equal(y, 0)
      assert.ok(left >= 0 && top >= 0 && left + width <= canvas.width && top + height <= canvas.height)
      for (let row = top; row < top + height; ++row) {
        const start = (row * canvas.width + left) * 4
        output.set(data.subarray(start, start + 4 * width), start)
      }
    },
  }
  const render = (...lines) => {
    output.fill(0)
    const layer = m.filaments(ctx, 70, 60, 1)
    for (const [group, x, y, ...points] of lines) {
      const line = layer.group(group)
      line.moveTo(x, y)
      for (let i = 0; i < points.length; i += 2) line.lineTo(points[i], points[i + 1])
      line.end()
    }
    layer.paint(ctx)
  }
  const alpha = (x, y) => output[4 * (y * canvas.width + x) + 3]
  // Coordinates at pixel centres put the centreline on column 40.
  const wire = [1, 20.25, 5.25, 20.25, 55.25]
  render(wire)
  const centre = alpha(40, 62)
  assert.ok(centre > 100 && centre > alpha(42, 62))
  assert.ok(alpha(42, 62) > alpha(48, 62) && alpha(48, 62) > 0)
  assert.equal(alpha(53, 62), 0)
  render(wire, wire)
  assert.equal(alpha(40, 62), centre, 'one stroke per group, including intersections')
  render(wire, [0, -300, 31.25, 500, 31.25])
  assert.ok(alpha(40, 62) > centre)
  assert.ok(alpha(0, 62) > 0 && alpha(139, 62) > 0)
  render([2, 20.25, 15.25, 20.25, 3.25], [2, 20.25, 55.25, 20.25, 42.25])
  assert.equal(alpha(40, 62), 0, 'a new frame clears the old intersection inside a gap')
  assert.ok(alpha(40, 30) > 0 && alpha(40, 87) > 0)
  render([1, 32.25, 31.25, 20.25, 31.25, 20.25, 10.25])
  assert.equal(alpha(40, 62), centre, 'horizontal to vertical reversal stays joined')
  assert.equal(allocations, 1, 'reuse the same image across frames')
  canvas.width = 120
  render([1, -200, -200, -10, -10])
  assert.ok(output.every(n => n === 0))
  assert.equal(allocations, 2, 'resize the backing store with the view')
})

test('the numbers beside a slope are those of the water on the rock, with a dash for what only a free fall has', (t) => {
  const { Path2D } = globalThis
  globalThis.Path2D = class { moveTo() {} lineTo() {} }
  t.after(() => { if (Path2D) globalThis.Path2D = Path2D; else delete globalThis.Path2D })
  const read = (s, probe) => {
    const words = [], ctx = new Proxy({}, {
      get: (own, key) => own[key] ?? ((...args) => {
        if (key === 'fillText') words.push(args[0])
        return key === 'measureText' ? { width: 6 * args[0].length } : { addColorStop() {} }
      }),
      set: (own, key, value) => { own[key] = value; return true },
    })
    m.measurements(ctx, s, m.projection(620, 420, home), home, designSurface(s, 0), probe)
    return Object.fromEntries(['THROW', 'SPEED', 'CORE', 'AIR', 'DROP'].map((label) => [label, words[words.indexOf(label) + 1]]))
  }
  const low = { ...defaults, ...waterfallPrograms['Granite slide'] }
  assert.equal(read(low).DROP, '2.52 m')
  assert.equal(read({ ...defaults, ...waterfallPrograms['Split gorge'] }).DROP, '6.43 m')
  assert.ok(parseFloat(read(low, { lane: 0, t: .5, slot: 0, distance: 0 }).DROP) < 2.52)
  for (const name of ['Sable steps', 'Chapel slide']) {
    const s = { ...defaults, pulse: 0, ...waterfallPrograms[name] }, path = m.slidePath(s)
    // The path is solved for the time a free fall takes on Earth without any drag.
    const pace = Math.sqrt(2 * m.LIP / 9.81) / m.fallTime(s)
    for (const probe of [undefined, { lane: .2, t: .5, slot: 0, distance: 0 }]) {
      const { x, z, speed } = path(probe?.lane ?? 0, probe?.t ?? 1), shown = read(s, probe)
      assert.ok(Number.isFinite(x + speed) && speed > .5)
      assert.deepEqual([shown.CORE, shown.AIR], ['—', '—'], name)
      if (!probe) assert.equal(shown.THROW, `${(z + 3.26).toFixed(2)} m`, name)
      // The strand under the pointer, and all the water together without one.
      assert.equal(shown.SPEED, `${(pace * (probe ? speed : m.slideCourse(s).speed)).toFixed(1)} m/s`, name)
    }
    assert.ok(parseFloat(read({ ...s, gravity: 2 }).SPEED) < .6 * parseFloat(read(s).SPEED), 'less gravity, slower water')
  }
  const free = { ...defaults, pulse: 0 }, { distance, speed, depth, voidFraction } = m.jetSection(free, 1)
  assert.deepEqual(read(free), { DROP: '6.40 m', THROW: `${distance.toFixed(2)} m`, SPEED: `${speed.toFixed(1)} m/s`,
    CORE: `${Math.round(1000 * depth)} mm`, AIR: `${(100 * voidFraction).toFixed(1)}%` })
})

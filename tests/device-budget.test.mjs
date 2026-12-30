import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    export * from './src/sim/device-budget'
    export * from './src/sim/loading-policy'
    export { sceneSize } from './src/sim/scene-size'
    export * from './src/sim/auto-fit'
    export {resolution, sizes, preset, presets, copySettings} from './src/sim/settings'
    export {renderSettings} from './src/sim/modulation'
    export {Simulation} from './src/sim/dynamics'
    export {ResolutionGovernor} from './src/sim/performance'
    export {Crossfader} from './src/sim/crossfader'
    export {FramePacer} from './src/sim/frame-pacing'
  `,
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false,
})
const {
  DeviceBudget,
  loadingPlan,
  loadingChoice,
  saveLoadingChoice,
  AutoFit,
  fitSteps,
  startStep,
  sceneSize,
  profileName,
  readFitHint,
  saveFitHint,
  loadLimits,
  deviceLimitsKey,
  frameCaps,
  deviceProfiles,
  maxEdges,
  unrestricted,
  validateLimits,
  loadHalfReflections,
  saveHalfReflections,
  reflectionsKey,
  frameSize,
  laptopStart,
  sizes,
  resolution,
  preset,
  presets,
  copySettings,
  renderSettings,
  Simulation,
  ResolutionGovernor,
  Crossfader,
  FramePacer,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

test('device ceiling constrains every preset and both A/B endpoints without editing or sharing the original scene', () => {
  const d = new DeviceBudget()
  for (let i = 0; i < presets.length; i++) {
    const s = { ...preset(i), size: '16K', quality: 'Ultra', hdr: true, trace: true, ao: true, shadows: true }
    const pair = new Crossfader({ index: i, settings: s })
    pair.seek(((i % 4) + 0.5) / 4)
    const { settings, target } = pair.frame()
    d.limits = deviceProfiles.Battery
    for (const source of [s, settings, target]) {
      const current = d.render(source)
      assert.equal(current.quality, 'Low')
      assert.equal(current.hdr || current.ao || current.shadows || current.trace, false)
      assert.equal(d.render(source), current)
      assert.equal(source.quality, 'Ultra')
      assert.equal(source.hdr, true)
      assert.equal(source.size, '16K')
      assert.equal(current.flow, source.flow)
    }
    d.limits = unrestricted
    assert.equal(d.render(s), s)
  }
})

test('every fixed size, Retina, rotated, ultrawide and Auto respect device and adapter limits', () => {
  for (const [width, height] of [
    [1512, 982],
    [1920, 1080],
    [3440, 1440],
    [420, 900],
    [4096, 4096],
    [7680, 1440],
  ]) {
    for (const size of sizes)
      for (const edge of maxEdges)
        for (const quality of ['Low', 'High', 'Ultra']) {
          for (const dpr of [1, 1.25, 2, 3]) {
            const frame = frameSize({ size, quality }, width, height, dpr, 8192, 0.75, edge)
            assert.ok(Math.max(frame.width, frame.height) <= Math.min(edge || Infinity, 8192))
            assert.ok(Math.abs(frame.width * height - frame.height * width) <= (width + height) * 0.5)
            if (size !== 'Auto')
              assert.deepEqual(frame, resolution(size, width, height, Math.min(edge || Infinity, 8192)))
          }
        }
  }
  assert.equal(frameSize({ size: 'Auto', quality: 'High' }, 2000, 1200, 3, 8192, 0.75, 1280).width, 960)
  assert.equal(frameSize({ size: 'Auto', quality: 'Ultra' }, 500, 250, 1, 8192, 1, 1920).width, 500)
  assert.equal(frameSize({ size: 'Auto', quality: 'Low' }, 2500, 1250, 2, 8192, 1, 0).width, 1100)
})

test('frame ceilings track uneven refresh, never accumulate sleep debt and stop the governor chasing 60 at 24', () => {
  const d = new DeviceBudget()
  for (const hz of [60, 75, 90, 120, 144, 165, 240]) {
    for (const fps of frameCaps) {
      d.limits = { ...unrestricted, fps }
      let count = 0
      for (let t = 0; t < hz * 12; t++) if (d.allow((1000 * t) / hz)) count++
      assert.ok(Math.abs(count - 12 * Math.min(hz, fps || Infinity)) <= 1, JSON.stringify({ count, hz, fps }))
      assert.equal(d.allow(90000), true)
      assert.equal(d.allow(90000.1), !fps)
      assert.equal(d.allow(12), true)
    }
  }
  const g = new ResolutionGovernor()
  g.target = 60
  g.cap = 24
  for (let i = 0; i < 30; i++) assert.equal(g.sample(24), 1)
  for (let i = 0; i < 30; i++) g.sample(13)
  assert.equal(g.scale, 0.6)
})

test('work beside the scene can only raise the resolution', () => {
  const g = new ResolutionGovernor()
  g.configure(60, 0)
  g.enter(1)
  const beside = (fps) => g.sample(fps, false, true, false, true)
  for (let i = 0; i < 40; i++) assert.equal(beside(20), 1)
  assert.equal(g.calm, 0)
  for (let i = 0; i < 2; i++) g.sample(30)
  assert.equal(g.scale, 0.9)
  for (let i = 0; i < 8; i++) beside(60)
  assert.equal(g.scale, 1)
  assert.equal(g.calm, 8)
  g.enter(2)
  assert.equal(g.calm, 0)
  // A slow processor leaves the GPU idle. The picture stays, but the scene is not calm.
  for (let i = 0; i < 6; i++) assert.equal(g.sample(30, false, true, true), 1)
  assert.equal(g.calm, 0)
})

test('the resolution settles when full size is just too slow, and a new scene starts afresh', () => {
  const g = new ResolutionGovernor()
  g.configure(60, 0)
  // Each sample is 400 ms. This scene holds 60 at 90% and 50 at full size.
  const heavy = () => g.sample(g.scale > 0.95 ? 50 : 60)
  const light = () => g.sample(60)
  const play = (samples, sample) => {
    let changes = 0
    for (let i = 0; i < samples; i++) {
      const { scale } = g
      if (sample() !== scale) changes++
    }
    return changes
  }
  play(600, heavy)
  const changes = play(150, heavy)
  assert.ok(changes <= 4, `${changes} size changes a minute`)
  // The same scene gets lighter. Once a raise holds, the next one comes as soon as ever.
  play(128, light)
  assert.equal(g.scale, 1)
  play(10, light)
  for (let i = 0; i < 4; i++) g.sample(30)
  assert.equal(g.scale, 0.8)
  play(16, light)
  assert.equal(g.scale, 1)
  // Neither does another scene pay for this one.
  play(600, heavy)
  g.enter(1)
  play(8, light)
  assert.equal(g.scale, 1)
})

test('light startup only tightens limits, invalid device data and storage denial fall back safely', () => {
  assert.deepEqual(laptopStart(unrestricted), deviceProfiles.Laptop)
  const lean = { ...deviceProfiles.Battery, edge: 640 }
  assert.deepEqual(laptopStart(lean), lean)
  assert.equal(validateLimits({ fps: 30, target: 120 }).target, 30)
  assert.equal(validateLimits(null), unrestricted)
  assert.deepEqual(
    validateLimits({ edge: -1, fps: 1, quality: 'Minimum', target: Infinity, trace: 0, hdr: 'true' }),
    unrestricted,
  )
  const d = new DeviceBudget()
  d.limits = deviceProfiles.Balanced
  const lower = { ...preset(0), quality: 'Low', trace: false, ao: false, shadows: false, hdr: false }
  assert.equal(d.render(lower), lower)
})

// Drive the real timing state machine deterministically. Neither the test
// runner's load nor its display refresh rate enter these traces.
function exerciseFit(software = false, initial) {
  const fit = new AutoFit(software, initial)
  const events = []
  let now = 0
  return {
    fit,
    events,
    draw(seconds, rate, gpu = 0, scale = 1) {
      for (let frame = 0; frame < Math.round(seconds * rate); frame++) {
        now += 1000 / rate
        const result = fit.sample(now, gpu, scale)
        if (result) events.push({ result, at: now, level: fit.level })
      }
    },
    stop(duration) {
      fit.suspend()
      now += duration * 1e3
    },
    delay(duration) {
      now += duration * 1e3
    },
  }
}

test('Auto fit promotes a sustained fast scene, with or without GPU timestamps', () => {
  for (const rate of [60, 90, 120, 144, 240]) {
    for (const ms of [3.2, 0]) {
      const { fit, events, draw } = exerciseFit()
      assert.equal(fit.limits.edge, 1920)
      assert.equal(fit.limits.renderScale, 100)
      assert.equal(fit.limits.hdr, true)
      draw(18, rate, ms)
      assert.equal(fit.limits.edge, 3840)
      assert.equal(fit.limits.quality, 'Ultra')
      assert.deepEqual(
        events.map((e) => e.result),
        ['resize', 'resize', 'remember'],
      )
      assert.equal(fit.fps, rate)
      assert.equal(fit.phase, 'Following')
      assert.equal(fit.useGovernor, true)
    }
  }
  const { fit, draw } = exerciseFit()
  draw(16, 60, 15)
  assert.equal(fit.level, startStep, 'do not spend a near-full GPU frame twice')
  draw(12, 60, 4, 0.7)
  assert.equal(fit.level, startStep, 'do not fight an active resolution cut')
})

test('Auto fit recovers from sustained 10 FPS pressure and holds the lower tier instead of pumping', () => {
  for (const rate of [2, 10, 14]) {
    const { fit, draw, events } = exerciseFit()
    draw(12, rate, 99)
    assert.equal(fit.level, 0)
    assert.ok(events[0].at < 4000)
    draw(25, 60, 4)
    assert.equal(fit.level, 0)
    draw(46, 60, 4)
    assert.ok(fit.level > 0)
  }
  for (const rate of [24, 30, 40, 45]) {
    const { fit, draw, events } = exerciseFit()
    draw(250, rate)
    assert.ok(fit.limits.target <= rate * 1.25)
    assert.equal(
      events.filter((e) => e.result === 'resize' && e.at > 10_000).length,
      0,
      'stable at ' + rate + ' Hz',
    )
  }
})

test('slow starts get a cheaper mesh promptly and a pair of compiles never demotes a high-end GPU', () => {
  for (const rate of [1, 2, 5, 9, 13]) {
    const { events, draw } = exerciseFit()
    draw(12, rate)
    assert.ok(events.length)
    assert.ok(events[0].level <= 2)
    assert.ok(events[0].at <= Math.max(1000, 4000 / rate + 0.001), 'slow start at ' + rate)
  }
  const { fit, draw, delay, events } = exerciseFit()
  draw(10, 120, 3)
  assert.equal(fit.level, 7)
  const count = events.length
  delay(0.34)
  draw(1 / 120, 120)
  delay(0.29)
  draw(3, 120, 3)
  assert.equal(fit.level, 7)
  assert.equal(count, events.length)
  const boundary = exerciseFit(false, 3)
  boundary.draw(100, 24)
  assert.equal(boundary.fit.level, 3, 'an exact 24 Hz trace does not drift across the 80% boundary')
})

test('Auto fit rescues a sudden overload on a GPU that was idle until then', () => {
  // The pacer discards a measurement of 180 ms or more, so its GPU time stays low here.
  for (const heavy of [60, 200, 800]) {
    const pacer = new FramePacer()
    const fit = new AutoFit(false, 6)
    const queue = []
    let free = 0
    let drawn = 0
    for (let now = 0; now < 22_000; now += 1000 / 60) {
      while (queue[0]?.at <= now) {
        const { id, at, ms } = queue.shift()
        pacer.complete(id, at)
        if (id % 12 === 0) pacer.measure(ms)
      }
      if (!pacer.allow(now)) continue
      fit.sample(now, pacer.gpuMs, 1, pacer.idle(fit.limits.target))
      const ms = now > 10_000 ? heavy : 4
      free = Math.max(free, now) + ms
      queue.push({ id: pacer.submit(now), at: free, ms })
      if (now < 10_000) drawn++
    }
    assert.ok(drawn > 590)
    assert.ok(fit.level <= 2, `${heavy} ms a frame stays at level ${fit.level}`)
  }
})

test('Auto fit ignores compiler hitches, previews, recording, pauses and interrupted scene entries', () => {
  const { fit, draw, stop, delay, events } = exerciseFit()
  for (let i = 0; i < 125; i++) {
    draw(0.5, 10)
    stop(i % 2 ? 1 : 600)
  }
  assert.equal(events.length, 0)
  draw(1, 60)
  delay(2.5)
  draw(0.5, 60)
  assert.equal(fit.level, startStep)
  fit.sample(-100)
  fit.sample(NaN)
  fit.sample(Infinity)
  draw(7, 60, 14)
  assert.equal(fit.level, startStep)
  assert.equal(fit.phase, 'Following')
  stop(1500)
  draw(0.5, 5, 15)
  assert.equal(fit.level, startStep)
})

test('Auto fit keeps tuning local and explicit Unrestricted overrides automatic selection', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const data = new Map()
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k) => data.get(k) ?? null,
        setItem: (k, v) => data.set(k, v),
      },
    })
    assert.equal(readFitHint(), undefined)
    assert.equal(loadLimits(), undefined)
    const now = 1780000000000
    for (let i = 0; i < fitSteps.length; i++) {
      assert.ok(saveFitHint(i, now))
      assert.equal(readFitHint(now + 10), i)
      assert.equal(readFitHint(now - 10), undefined)
      assert.equal(readFitHint(now + 8 * 86400_000), undefined)
      assert.equal(new AutoFit(false, i).level, i)
      const { fit, draw } = exerciseFit(true, i)
      draw(25, 120)
      assert.ok(fit.limits.edge <= 960)
      assert.equal(fit.limits.trace, false)
    }
    assert.equal(data.size, 1)
    assert.deepEqual(Object.keys(JSON.parse([...data.values()][0])).sort(), ['at', 'step'])
    data.set(deviceLimitsKey, JSON.stringify(unrestricted))
    assert.deepEqual(loadLimits(), unrestricted)
    for (const source of ['', '{}', 'null', '"invalid"', '[]', '{"edge":17}', 'undefined']) {
      data.set(deviceLimitsKey, source)
      assert.equal(loadLimits(), undefined)
    }
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('storage blocked')
      },
    })
    assert.equal(loadLimits(), undefined)
    assert.equal(readFitHint(), undefined)
    assert.equal(saveFitHint(1), false)
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  }
})

test('half reflections are off until chosen, and limits, Auto fit and scenes never carry the choice', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const data = new Map()
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k) => data.get(k) ?? null,
        setItem: (k, v) => data.set(k, v),
        removeItem: (k) => data.delete(k),
      },
    })
    const budget = new DeviceBudget()
    assert.equal(budget.halfReflections, false)
    for (const value of [undefined, '', 'true', 'full', '{}']) {
      if (value !== undefined) data.set(reflectionsKey, value)
      assert.equal(loadHalfReflections(), false)
    }
    assert.ok(saveHalfReflections(true))
    assert.equal(loadHalfReflections(), true)
    budget.halfReflections = true
    const scene = { ...preset(0), quality: 'Ultra' }
    for (const limits of [...fitSteps, ...Object.values(deviceProfiles), laptopStart(unrestricted)]) {
      budget.limits = limits
      assert.equal(budget.halfReflections, true)
      assert.ok(!Object.keys(budget.limits).some((key) => /reflections/i.test(key)))
      assert.deepEqual(Object.keys(budget.render(scene)), Object.keys(scene))
    }
    assert.equal(profileName(unrestricted), 'Unrestricted')
    assert.ok(saveHalfReflections(false))
    assert.equal(data.size, 0)
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('storage blocked')
      },
    })
    assert.equal(loadHalfReflections(), false)
    assert.equal(saveHalfReflections(true), false)
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  }
})

test('a limited device stores only its own changes on a modulated, frozen, mixed or gated frame', () => {
  const budget = new DeviceBudget(), sim = new Simulation(), base = preset(0)
  budget.limits = deviceProfiles.Laptop
  for (const patch of [
    { routes: { flow: 1 }, routeAmounts: { flow: { 1: 20 } } },
    { iceHours: 3 },
    { liquidMix: 40, liquidB: 'Methane' },
    { worksEnabled: true },
  ]) {
    const frame = renderSettings({ ...base, ...patch }, sim), out = budget.render(frame)
    assert.ok(Object.keys(out).length < 200, Object.keys(patch)[0] + ' copied the whole scene')
    const { quality, hdr, trace, ao, shadows } = budget.limits
    assert.deepEqual(copySettings(out), { ...copySettings(frame), quality, hdr: frame.hdr && hdr,
      trace: frame.trace && trace, ao: frame.ao && ao, shadows: frame.shadows && shadows })
    assert.equal(budget.render(frame), out)
  }
})

test('Ultra light and Detail 30 reduce only display work, including on a Retina display', () => {
  for (const [mode, name, edge, target, width, height] of [
    ['ultra', 'Ultra light', 640, 24, 429, 241],
    ['detail', 'Detail 30', 1920, 30, 1286, 724],
  ]) {
    const limits = laptopStart(unrestricted, mode)
    assert.deepEqual(limits, deviceProfiles[name])
    assert.equal(profileName(limits), name)
    assert.equal(limits.target, target)
    assert.equal(limits.fps, target)
    const output = frameSize({quality: limits.quality, size:'Auto'}, 1920, 1080, 2, 8192, 1, limits.edge)
    assert.equal(output.width, edge)
    assert.deepEqual(sceneSize(output.width, output.height, limits.renderScale), { width, height })
    assert.deepEqual(laptopStart({...deviceProfiles['Ultra light'], renderScale: 50}, mode),
      {...deviceProfiles['Ultra light'], renderScale: 50})
    for (const entry of Object.values(deviceProfiles)) {
      const x = laptopStart(entry, mode)
      assert.ok(x.edge <= (entry.edge || Infinity))
      assert.ok(x.renderScale <= entry.renderScale)
      assert.ok(x.fps <= (entry.fps || Infinity))
      assert.ok(x.target <= (entry.target || Infinity))
      for(const field of ['hdr', 'trace', 'ao', 'shadows']) assert.ok(!x[field] || entry[field])
    }
  }
  assert.equal(profileName({...unrestricted, sharpness: 18}), 'Custom')
  assert.equal(profileName(laptopStart(unrestricted, 'garbage')), 'Laptop')
})

test('Auto starts at native High, keeps detailed water at 30, then rescues sustained slow frames', () => {
  for (const ms of [0, 26]) {
    const { fit, events, draw } = exerciseFit()
    assert.deepEqual(fit.limits, { ...unrestricted, quality: 'High', edge: 1920, target: 60 })
    draw(12, 30, ms)
    assert.equal(fit.limits.quality, 'High')
    assert.equal(fit.limits.shadows, true)
    assert.equal(fit.limits.trace, false)
    assert.equal(fit.limits.renderScale, 67)
    assert.equal(fit.limits.target, 30)
    draw(15, 30, ms)
    assert.equal(events.filter(e=>e.result==='resize').length,2)
    draw(12, 10, 98)
    assert.equal(fit.level, 0)
    assert.equal(fit.limits.renderScale, 67)
    assert.equal(fit.limits.edge, 640)
    assert.equal(fit.limits.shadows, false)
  }
})

test('Auto fit honors proven capability and known fast GPUs without bypassing rescue or handheld limits', () => {
  for (const label of ['NVIDIA GeForce RTX 4090', 'RTX 5080', 'AMD Radeon RX 7900 XTX']) {
    const fit = new AutoFit(false, undefined, false, label)
    assert.equal(fit.limits.edge, 3840, label)
    assert.equal(fit.limits.quality, 'Ultra')
    for (let now = 0; now < 20_000; now += 100) fit.sample(now, 95)
    assert.ok(fit.limits.edge <= 960)
    assert.equal(new AutoFit(false, 1, false, label).limits.edge, 2560)
    assert.equal(new AutoFit(true, 7, false, label).limits.edge, 960)
    assert.equal(new AutoFit(false, 7, true, label).limits.edge, 1920)
  }
  assert.equal(new AutoFit(false, undefined, false, 'nvidia ada').limits.edge, 2560)
  for (const label of ['NVIDIA GeForce RTX 4090 Laptop GPU', 'Intel Integrated', '']) {
    assert.equal(new AutoFit(false, undefined, false, label).limits.edge, 1920)
    assert.equal(new AutoFit(false, 7, false, label).limits.edge, 3840)
    assert.equal(new AutoFit(false, 0, false, label).limits.edge, 640)
  }
})

test('live ray budgets shed work under pressure and recover slowly without changing the physics or profile', () => {
  const d = new DeviceBudget()
  const s = preset(0)
  const { rays } = d
  assert.equal(rays.mode, 'Auto')
  assert.equal(d.rayTarget, 60)
  const tick = (fps, gpu, n = 1, active = true) => {
    for (let i = 0; i < n; ++i) rays.sample(fps, gpu, d.rayTarget, active)
    return rays.level
  }
  assert.equal(tick(32, 23), 2)
  assert.equal(tick(20, 38, 10, false), 2)
  assert.equal(tick(42, 0, 2), 1)
  assert.equal(tick(60, 20, 2), 0)
  assert.equal(rays.scale, .6, "disabling intersections under pressure must not enlarge the mirror")
  assert.equal(tick(60, 9, 5), 0)
  assert.equal(tick(60, 9), 1)
  assert.equal(rays.scale, .6)
  assert.equal(tick(60, 9, 6), 2)
  assert.equal(rays.scale, .75)
  assert.equal(tick(60, 9, 6), 2)
  assert.equal(rays.scale, 1)
  assert.equal(tick(60, 9, 6), 3)
  assert.equal(tick(53, 17, 2), 3)
  assert.equal(rays.scale, .75)
  for (const [mode, level] of [['Ultra', 3], ['High', 2], ['Off', 0]]) {
    rays.mode = mode
    assert.equal(tick(33, 30, 15), level)
    assert.equal(tick(60, 4, 15), level)
    assert.equal(d.render(s), s)
  }
  d.limits = deviceProfiles.Laptop
  assert.equal(d.rayTarget, 30)
  assert.equal(d.render(s).trace, false)
  d.limits = { ...unrestricted, fps: 24 }
  assert.equal(d.rayTarget, 24)
})

test('the water ray preference survives profiles and rejects unknown storage values', (t) => {
  const values = new Map()
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  })
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (key) => values.get(key),
    setItem: (key, value) => values.set(key, value),
  } })
  const d = new DeviceBudget()
  d.rays.select('Ultra')
  d.limits = deviceProfiles.Battery
  assert.equal(d.rays.level, 3)
  const fresh = new DeviceBudget()
  fresh.rays.load()
  assert.equal(fresh.rays.mode, 'Ultra')
  values.set('cascade.water-rays.v1', 'invalid')
  fresh.rays.load()
  assert.equal(fresh.rays.mode, 'Auto')
  Object.defineProperty(globalThis, 'localStorage', { get() { throw Error('denied') } })
  fresh.rays.select('Off')
  assert.equal(fresh.rays.saved, false)
  assert.equal(fresh.rays.level, 0)
})

test('only an approaching automatic Ultra survey gives an early hint, without advancing the upgrade', () => {
  const { rays } = new DeviceBudget()
  const sample = (eligible = true) => {
    rays.sample(60, 4, 60, eligible)
    return [rays.approachingUltra, rays.level]
  }
  assert.deepEqual(sample(), [false, 2])
  assert.deepEqual(sample(), [false, 2])
  assert.deepEqual(sample(false), [false, 2])
  for (let n = 1; n <= 6; n++) assert.deepEqual(sample(), [n === 3, n < 6 ? 2 : 3])
  for (let n = 1; n <= 6; n++) assert.deepEqual(sample(), [false, 3])
  rays.reset()
  rays.sample(49, 16, 60, true)
  rays.sample(49, 16, 60, true)
  assert.equal(rays.scale, 0.75)
  for (let n = 1; n <= 6; n++) assert.deepEqual(sample(), [false, 2])
  rays.mode = 'High'
  for (let n = 1; n <= 6; n++) assert.deepEqual(sample(), [false, 2])
})

test('slow display updates alone do not discard rays while the GPU is idle', () => {
  const { rays } = new DeviceBudget()
  const tick = (windows, gpuMs, idle) => {
    for (let i = 0; i < windows; i++) rays.sample(43, gpuMs, 60, true, idle)
    return rays.level
  }
  assert.equal(tick(8, 4, true), 2)
  assert.equal(rays.scale, 1)
  assert.equal(tick(2, 4, false), 1, 'a congested queue still throttles')
  assert.equal(tick(2, 20, true), 0, 'a high GPU cost overrides stale idle state')
  assert.equal(tick(5, 5, true), 0)
  assert.equal(tick(1, 5, true), 1)
  assert.equal(tick(8, 5, true), 1, 'only Economy returns until the display catches up')
  assert.equal(tick(2, 0, true), 0, 'without GPU measurements the frame rate still governs')
})

test('loading views respect the edge cap and leave quick switches alone', () => {
  assert.equal(loadingPlan('Full only', 0, true), undefined)
  assert.equal(loadingPlan('Full only', 1920, false), undefined)
  assert.deepEqual(loadingPlan('Auto', 0, true), { delay: 0, edge: 1024, fps: 24 })
  assert.deepEqual(loadingPlan('Auto', 1920, false), { delay: 350, edge: 1024, fps: 24 })
  assert.deepEqual(loadingPlan('Auto', 540, false), { delay: 350, edge: 540, fps: 15 })
  assert.deepEqual(loadingPlan('Light', 1920, false), { delay: 350, edge: 640, fps: 15 })
})

test('the temporary loading preference is independent of the saved Auto fit hint', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const stored = new Map([['cascade.fit.v2', 'unchanged']])
  try {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
      getItem: key => stored.get(key), setItem: (key, value) => stored.set(key, value),
    } })
    assert.equal(loadingChoice(), 'Auto')
    saveLoadingChoice('Light')
    assert.equal(loadingChoice(), 'Light')
    assert.equal(stored.get('cascade.fit.v2'), 'unchanged')
    stored.set('cascade.loading.v1', 'obsolete')
    assert.equal(loadingChoice(), 'Auto')
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: () => { throw Error('private') } })
    saveLoadingChoice('Light')
    assert.equal(loadingChoice(), 'Auto')
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  }
})

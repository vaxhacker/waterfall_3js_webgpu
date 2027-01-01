import assert from 'node:assert/strict'
import { test } from 'node:test'
import { m, setup } from './gpu-commands.mjs'

const rain = m.presets.findIndex((item) => item.name === 'Rain on the Desktop')
const MiB = 1024 * 1024

// Exercise actual command recording against the accounting device. These are
// triangle, upload and allocation counts. They cannot predict GPU durations.
test('the hidden A/B endpoint warms once while paused and both cameras survive a reversal', async () => {
  const { s, rig, sim, renderer, device, maps, output } = setup(m.preset(rain))
  const stage = new m.Stage()
  stage.sim = sim
  stage.camera = rig
  stage.attach(renderer)
  const compile = device.createRenderPipeline
  const asynchronous = []
  const synchronous = []
  device.createRenderPipeline = (descriptor) => {
    synchronous.push(descriptor.vertex.entryPoint)
    return compile(descriptor)
  }
  device.createRenderPipelineAsync = async (descriptor) => {
    asynchronous.push(descriptor.vertex.entryPoint)
    return compile(descriptor)
  }
  const upload = device.queue.writeBuffer
  const chunks = []
  device.queue.writeBuffer = (buf, start, data, offset, count) => {
    if (buf.size > 10 * MiB && (buf.usage & GPUBufferUsage.VERTEX))
      chunks.push({ start, bytes: count * data.BYTES_PER_ELEMENT, size: buf.size })
    upload(buf, start, data, offset, count)
  }
  try {
    sim.paused = true
    const mix = new m.Crossfader({ index: rain, settings: s }, rain)
    const frame = (position) => {
      mix.seek(position)
      const shot = mix.frame()
      const side = shot.incoming ? shot.settings : shot.target
      Object.assign(side, { toasters: 2, toastSlices: 3 })
      return shot
    }
    const request = m.landscapes.request
    let pending = true
    try {
      m.landscapes.request = () => () => pending
      stage.scrub(frame(0))
      mix.follow(0.8)
      assert.ok(stage.waitingForPartner && mix.moving)
      assert.equal(mix.dial, 0.8)
      assert.equal(mix.position, 0)
      assert.equal(stage.arriving, null)
      pending = false
      assert.equal(stage.waitingForPartner, false)
    } finally {
      m.landscapes.request = request
    }
    for (let i = 0; i < 80; i++) stage.warmHidden()
    await Promise.resolve()
    const other = stage.arriving
    assert.ok(other)
    const second = other.camera
    assert.equal(sim.time, 0)
    assert.equal(other.sim.time, 0)
    assert.equal(device.log.draws.length, 0)
    assert.equal(asynchronous.filter((key) => key === 'breakfastVS').length, 1)
    assert.equal(asynchronous.includes('birdVS'), false)
    assert.ok(chunks.length > 1)
    let offset = 0
    for (const chunk of chunks) {
      assert.equal(chunk.start, offset)
      assert.ok(chunk.bytes <= Math.max(1 * MiB, 4 * Math.ceil(chunk.size / 64)))
      offset += chunk.bytes
    }
    assert.equal(offset, chunks[0].size)
    const uploads = chunks.length
    let live
    for (const position of [0.2, 0.8, 0.3, 0.5, 0.7]) {
      const shot = frame(position)
      stage.scrub(shot)
      assert.equal(stage.camera, shot.incoming ? second : rig)
      assert.equal(stage.arriving.camera, shot.incoming ? rig : second)
      stage.camera.update(output.width / output.height, shot.settings.fov, 0, shot.settings)
      stage.draw(output, shot.settings, 0, 1 / 60, 0)
      live ??= device.log.live
      assert.equal(device.log.live, live, 'crossing center must not reallocate the targets')
      assert.equal(stage.sim.time, 0)
      assert.equal(stage.arriving.sim.time, 0)
    }
    assert.ok(device.log.draws.some(([key]) => key === 'breakfastVS'))
    assert.equal(chunks.length, uploads)
    assert.equal(synchronous.includes('breakfastVS'), false)
    stage.cancel()
    assert.ok(device.log.live < live)
  } finally {
    stage.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('each view keeps exactly the visible hemp runs without rebuilding the bank', () => {
  const { s, rig, sim, renderer, device, maps, output } = setup({
    // A warped view submits all fixed stone, isolating the hemp thresholds.
    ...m.preset(rain), quality: 'High', shadows: true, reflection: 100, model: 'Physical', pattern: 'Helix',
  })
  try {
    const stone = renderer.stone
    const { vertices, solidCount, withoutHemp } = m.landscapes.read(s)
    // Derive runs from the uploaded materials independently of the root table.
    const counts = (hemp) => {
      const level = Math.fround(hemp / 100)
      const expected = []
      let first = 0
      for (let i = solidCount; i < vertices.length / 8; i++) {
        const kind = vertices[i * 8 + 6]
        if (Math.floor(kind) !== 10 || kind - 10 < level) continue
        if (first < i) expected.push([first, i - first])
        first = i + 1
      }
      if (first < vertices.length / 8) expected.push([first, vertices.length / 8 - first])
      device.log.draws.length = 0
      renderer.render(output, rig, sim, { ...s, hemp }, 0)
      const runs = (name) => device.log.draws.filter(([key]) => key === name)
        .map(([, , count, , start = 0]) => [start, count])
      assert.deepEqual(runs('shadowVS'), expected)
      // Solid depth, then material and foliage, for the reflection and the main view.
      const view = [[0, solidCount], ...expected]
      assert.deepEqual(runs('rockVS'), [...view, ...view])
      assert.equal(renderer.stone, stone)
      return expected.reduce((n, [, count]) => n + count, 0)
    }
    assert.equal(counts(0), withoutHemp)
    counts(1)
    const partial = counts(50)
    assert.ok(partial > withoutHemp && partial < vertices.length / 8)
    assert.equal(counts(100), vertices.length / 8)
    assert.equal(counts(0), withoutHemp)
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('cutting to a smaller landscape reuses storage and switching foliage preserves the collision bed', () => {
  const { s, sim, renderer, device, maps, output } = setup(m.preset(rain))
  const terrain = sim.terrain
  const stone = renderer.stone
  const writes = []
  const write = device.queue.writeBuffer
  device.queue.writeBuffer = (buffer, start, data, ...rest) => {
    if (buffer === stone) writes.push([start, data.byteLength])
    write(buffer, start, data, ...rest)
  }
  try {
    const off = { ...s, foliage: false }
    renderer.syncTerrain(off, sim)
    assert.equal(sim.terrain, terrain)
    assert.equal(renderer.stone, stone)
    assert.ok(renderer.matches(off) && renderer.matches(s))
    assert.deepEqual(writes, [])
    const smaller = { ...off, terrainSeed: s.terrainSeed + 1 }
    renderer.syncTerrain(smaller, sim)
    assert.notEqual(sim.terrain, terrain)
    assert.equal(sim.terrain, renderer.terrain)
    assert.equal(renderer.stone, stone)
    assert.ok(stone.usage & GPUBufferUsage.COPY_DST)
    assert.equal(writes.length, 1)
    assert.equal(writes[0][0], 0)
    assert.ok(writes[0][1] < stone.size)
    assert.equal(renderer.matches({ ...smaller, foliage: true }), false)
    renderer.syncTerrain(s, sim)
    assert.equal(renderer.stone, stone)
    assert.deepEqual(writes[1], [0, stone.size])
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

// Hold every background compile until the test lets it finish or fail.
function gated(device) {
  const compile = device.createRenderPipeline
  const drawn = [], jobs = []
  // The curtain, its glints and variants for rocks share the fallsFS label.
  const name = d => [d.fragment?.entryPoint ?? d.vertex.entryPoint, d.label, d.vertex.module.label,
    d.depthStencil?.depthWriteEnabled, JSON.stringify(d.fragment?.constants)].join(' ')
  device.createRenderPipeline = (d) => {
    drawn.push(name(d))
    return compile(d)
  }
  device.createRenderPipelineAsync = (d) => new Promise((resolve, reject) => {
    jobs.push({ name: name(d), finish: () => resolve(compile(d)), fail: () => reject(Error('Lost')) })
  })
  return { drawn, jobs }
}
const settled = async (promise) => {
  await new Promise(setImmediate)
  return await Promise.race([promise.then(() => true), new Promise(setImmediate).then(() => false)])
}

test('a cut waits for its own new effects and then draws without building one', async () => {
  // Two rock falls, their spray and lightning, then a campfire.
  const rock = m.preset(4), fire = m.preset(2)
  const alone = setup(m.preset(0))
  const needed = gated(alone.device).jobs
  alone.renderer.prefetch(fire)
  alone.renderer.destroy()
  const shared = needed.map((job) => job.name)
  const { rig, sim, renderer, device, maps, output } = setup(m.preset(0))
  const { drawn, jobs } = gated(device)
  try {
    const first = renderer.prefetch(rock)
    assert.ok(first && jobs.length >= 4)
    const own = jobs.filter((job) => !shared.includes(job.name))
    assert.ok(own.length >= 4)
    // A second scene does not wait for the one passed by.
    const second = renderer.prefetch(fire)
    assert.equal(await settled(second), false)
    for (const job of jobs) if (shared.includes(job.name)) job.finish()
    assert.equal(await settled(second), true)
    assert.equal(await settled(first), false)
    // Going back joins the work already begun.
    const total = jobs.length
    const back = renderer.prefetch(rock)
    assert.equal(jobs.length, total)
    for (const job of own.slice(1)) job.finish()
    assert.equal(await settled(back), false)
    own[0].finish()
    assert.equal(await settled(back), true)
    assert.equal(renderer.prefetch(rock), undefined)
    rig.frame(rock)
    renderer.render(output, rig, sim, rock, 0)
    assert.deepEqual(drawn, [])
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
})

test('an effect that fails to compile ends the wait and is built as it is drawn', async () => {
  const { rig, sim, renderer, device, maps, output } = setup(m.preset(0))
  const { drawn, jobs } = gated(device)
  const rock = m.preset(4)
  try {
    const effects = renderer.prefetch(rock)
    // Reject a pass this frame necessarily uses. An early sheet can be a
    // fallback for rock contact that the finished landscape rules out.
    const weather = jobs.find(job => job.name.startsWith('weatherFS '))
    assert.ok(weather)
    for (const job of jobs) {
      if (job === weather) job.fail()
      else job.finish()
    }
    assert.equal(await settled(effects), true)
    rig.frame(rock)
    renderer.render(output, rig, sim, rock, 0)
    assert.deepEqual(drawn, [weather.name])
    // After a device loss every compile fails.
    const lost = renderer.prefetch(m.preset(2))
    for (const job of jobs) job.fail()
    assert.equal(await settled(lost), true)
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
})

test('while a scene plays, the effects of another compile one at a time', async () => {
  const { rig, sim, renderer, device, maps, output } = setup(m.preset(0))
  const { drawn, jobs } = gated(device)
  const rock = m.preset(4)
  try {
    let count = 0
    for (let job = renderer.compileAhead(rock); job; job = renderer.compileAhead(rock)) {
      assert.equal(jobs.length, ++count)
      assert.equal(await settled(job), false)
      jobs.at(-1).finish()
      assert.equal(await settled(job), true)
    }
    assert.ok(count >= 4)
    assert.equal(renderer.prefetch(rock), undefined)
    rig.frame(rock)
    renderer.render(output, rig, sim, rock, 0)
    assert.deepEqual(drawn, [])
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
})

test('a pick joins the effect being prepared, starts the rest at once and repeats one that failed', async () => {
  const { renderer, device, maps, output } = setup(m.preset(0))
  const { jobs } = gated(device)
  const rock = m.preset(4)
  try {
    const refused = renderer.compileAhead(rock)
    jobs[0].fail()
    assert.equal(await settled(refused), true)
    renderer.compileAhead(rock)
    assert.equal(jobs.length, 2)
    assert.notEqual(jobs[1].name, jobs[0].name)
    const picked = renderer.prefetch(rock)
    const names = jobs.map((job) => job.name)
    assert.equal(names.filter((name) => name === jobs[0].name).length, 2)
    assert.equal(names.filter((name) => name === jobs[1].name).length, 1)
    for (const job of jobs.slice(2)) job.finish()
    assert.equal(await settled(picked), false)
    jobs[1].finish()
    assert.equal(await settled(picked), true)
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
})

test('an effect switched on meanwhile waits for its own passes, not for the one being prepared', async () => {
  const { renderer, device, maps, output } = setup(m.preset(0))
  const { jobs } = gated(device)
  try {
    const own = renderer.compile(m.preset(0))
    for (const job of jobs.splice(0)) job.finish()
    assert.equal(await settled(own), true)
    renderer.compileAhead(m.preset(4))
    assert.equal(jobs.length, 1)
    for (const prepare of ['prepareFire', 'prepareFlood', 'compile']) {
      const from = jobs.length
      const on = renderer[prepare](prepare === 'compile' ? { ...m.preset(0), fire: true } : m.preset(0))
      assert.ok(jobs.length > from, prepare)
      assert.equal(await settled(on), false, prepare)
      for (const job of jobs.slice(from)) job.finish()
      assert.equal(await settled(on), true, prepare)
    }
    // A look that needs the same pass joins it.
    const same = renderer.compile(m.preset(4))
    for (const job of jobs.slice(1)) job.finish()
    assert.equal(await settled(same), false)
    jobs[0].finish()
    assert.equal(await settled(same), true)
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
})

test('the filters of a mirror take a turn of their own', async () => {
  const { renderer, device, maps, output } = setup(m.preset(0))
  const { jobs } = gated(device)
  const mirror = { ...m.preset(0), orbCount: 3, orbLocal: 1 }
  try {
    const names = []
    for (let job = renderer.compileAhead(mirror); job; job = renderer.compileAhead(mirror)) {
      const turn = jobs.splice(0)
      assert.ok(turn.length, 'a turn starts something')
      names.push(turn.map((step) => step.name.split(' ')[0]).join('+'))
      assert.equal(await settled(job), false)
      for (const step of turn) step.finish()
      assert.equal(await settled(job), true)
    }
    assert.ok(names.includes('recordFace+filterFace'), names.join(', '))
    assert.equal(names.filter((name) => name.includes('+')).length, 1, names.join(', '))
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
})

test('phones take turns, so a cut there waits for no effect', async () => {
  const { device } = setup()
  const maps = device.createTexture({ size: [1024, 1024], format: 'rgba8unorm' })
  const renderer = (await m.Renderer.prepare(device, 'bgra8unorm', true))(maps, m.preset(0))
  try {
    assert.equal(renderer.prefetch(m.preset(4)), undefined)
    assert.equal(renderer.compileAhead(m.preset(25)), undefined)
  } finally {
    renderer.destroy()
    maps.destroy()
  }
})

test('a morph that stops over a lake cliff keeps its rock until the worker has cut the new one', () => {
  const dry = { ...m.preset(0), quality: 'Low', spray: 0, foliage: false }
  const lake = { ...dry, region: 'Lake cliff', cliffTrees: 0, lip: .4, reach: 1.2 }, free = { ...dry, lip: 1.1 }
  const { landscapes } = m, { read, request } = landscapes
  for (const [from, to] of [[lake, free], [lake, { ...lake, lip: .8 }], [free, { ...dry, lip: .5 }]]) {
    const cut = from === lake, scene = setup(from), { renderer, sim } = scene
    let built = 0, busy = true
    landscapes.read = (...given) => { built++; return read.apply(landscapes, given) }
    landscapes.request = () => () => busy
    const parts = { ready: true, renderer, rock: new m.SlideDrag(), onStats() {}, settings: from, waitingForScene: undefined, capture: undefined, following: undefined, dirty: false }
    const running = () => Object.create(m.Lab.prototype, Object.fromEntries(Object.entries(parts).map(([key, value]) => [key, { value, writable: true }])))
    const draw = (lab) => { const shown = lab.settingsToDraw(); renderer.syncTerrain(shown, sim); return shown }
    const blend = () => m.pairedMorph(from, to).at(.3, false, .36)[0]
    try {
      // Stop, and then an edit while the land is still on its way.
      const lab = running()
      lab.settings = blend()
      draw(lab)
      assert.equal(lab.settle(), lab.settings, 'the blend itself becomes the scene')
      assert.notEqual(lab.settings.lip, from.lip)
      const shown = draw(lab), before = lab.settings
      assert.equal(shown === lab.settings, !cut)
      assert.equal(shown.lip, lab.settings.lip, 'the water stays as it was')
      lab.settings = { ...before, flow: 9 }
      lab.follow(before)
      draw(lab)
      // A control that moves during the morph.
      const moved = running(), base = blend()
      moved.settings = base
      draw(moved)
      moved.settle()
      moved.settings = { ...base, flow: 9 }
      moved.follow(base)
      draw(moved)
      // The blend of a mix, captured on its own side.
      const mix = new m.Crossfader({ index: 0, settings: from }, 0), mixed = running()
      Object.assign(mix.slot('B'), { settings: to })
      mix.seek(.3)
      mixed.settings = mix.frame().settings
      draw(mixed)
      mix.capture('A')
      const last = mixed.settings
      mixed.settings = mix.frame().settings
      assert.equal(mixed.settings.lip, last.lip)
      assert.equal(renderer.matches(mixed.settings), !cut)
      mixed.follow(last)
      draw(mixed)
      // The fader moves on before the land has come, and changes sides.
      mixed.stage = { scrub() {}, replan() {} }
      for (const position of [.1, .25]) {
        mix.seek(position)
        mixed.fade(mix.frame())
        assert.equal(draw(mixed) === mixed.settings, !cut)
      }
      mixed.stage = { scrub() { mixed.renderer = {} }, replan() {} }
      mixed.fade(mix.frame())
      assert.equal(mixed.following?.edited === mixed.settings, false, 'the far side does not wait for this land')
      mixed.renderer = renderer
      if (cut) mixed.following.edited = mixed.settings
      assert.equal(built, 0, 'no land is built in a frame')
      busy = false
      landscapes.request = () => undefined
      assert.equal(draw(mixed), mixed.settings)
      assert.equal(built, cut ? 1 : 0, 'then it comes in once')
      assert.ok(renderer.matches(mixed.settings))
    } finally {
      Object.assign(landscapes, { read, request })
      renderer.destroy()
      scene.output.destroy()
      scene.maps.destroy()
    }
  }
})

test('a cut prepares only the splash passes the incoming scene can start on its own', async () => {
  const cases = [
    [{}, []],
    [{ checkerBall: 1 }, ['solidFS']],
    [{ temperature: 140 }, ['lensFS']],
    [{ checkerBall: 1, temperature: 140 }, ['lensFS', 'solidFS']],
    [{ autoSkip: true }, ['crownFS', 'lensFS', 'solidFS']],
  ]
  for (const [patch, expected] of cases) {
    const { renderer, device, maps, output, s } = setup()
    try {
      const passes = new Set()
      const compile = device.createRenderPipelineAsync
      device.createRenderPipelineAsync = descriptor => {
        const name = descriptor.fragment?.entryPoint
        if (['solidFS', 'crownFS', 'lensFS'].includes(name)) passes.add(name)
        return compile(descriptor)
      }
      const next = {
        ...s,
        autoSkip: false,
        checkerBall: 0,
        temperature: 20,
        boilingPoint: 100,
        freeze: 0,
        ...patch,
      }
      renderer.prefetch(next, false)
      assert.equal(passes.size, 0, 'material-only prefetch')
      await renderer.prefetch(next, 'cut')
      assert.deepEqual([...passes].sort(), expected, JSON.stringify(patch))
    } finally {
      renderer.destroy()
      maps.destroy()
      output.destroy()
    }
  }
})

test('a pick starts the rock contact passes alongside the terrain and reuses them on arrival', async () => {
  for (const name of ['Zebra, Very Close', 'Through the Spokes']) {
    const s = m.preset(m.presets.findIndex(item => item.name === name))
    const { renderer, device, rig, sim, maps, output } = setup(m.preset(0))
    const { jobs, drawn } = gated(device)
    try {
      assert.equal(m.landscapes.terrain(s), undefined, name)
      const cut = renderer.prefetch(s, 'cut')
      const count = jobs.length
      const spray = jobs.find(job => job.name.startsWith('particleFS'))
      assert.ok(spray, name)
      for (const job of jobs) if (job !== spray) job.finish()
      assert.equal(await settled(cut), true, 'a possible strike must not hold an unobstructed cut')
      m.landscapes.read(s)
      const landing = renderer.prepareLand(s)
      assert.equal(await settled(landing), false, 'the confirmed strike joins its earlier job')
      spray.finish()
      await landing
      assert.equal(jobs.length, count, name)
      renderer.clear()
      rig.frame(s)
      renderer.render(output, rig, sim, s, 0)
      assert.deepEqual(drawn, [], name)
    } finally {
      renderer.destroy()
      maps.destroy()
      output.destroy()
    }
  }
})

test('a direct cut prepares only the incoming water, including when its rocks arrive later', async () => {
  for (const name of ['The Red Comes Back', 'Miners Falls']) {
    const index = m.presets.findIndex(item => item.name === name)
    assert.ok(index >= 0, name)
    const s = m.preset(index)
    const { renderer, device, rig, sim, maps, output } = setup(m.preset(0))
    try {
      renderer.waterLook.sheet = 'Real'
      const falls = [], drawn = []
      const compile = device.createRenderPipelineAsync
      device.createRenderPipelineAsync = d => {
        if (d.fragment?.entryPoint === 'fallsFS') falls.push(d.fragment.constants)
        return compile(d)
      }
      await renderer.prefetch(s, 'cut')
      m.landscapes.read(s)
      await renderer.prepareLand(s)
      assert.ok(falls.length > 0, name)
      for (const pass of falls) {
        if (s.stainSilt) assert.equal(pass.stainedWater, 1)
        else assert.equal(pass.realFalls, 0)
      }
      const sync = device.createRenderPipeline
      device.createRenderPipeline = d => {
        if (d.fragment?.entryPoint === 'fallsFS') drawn.push(d.label)
        return sync(d)
      }
      renderer.clear()
      rig.frame(s)
      renderer.render(output, rig, sim, s, 0)
      assert.deepEqual(drawn, [], name)
    } finally {
      renderer.destroy()
      maps.destroy()
      output.destroy()
    }
  }
})

test('gallery cards prepare only the miniature and draw its incoming water without synchronous compilation', async (t) => {
  for (const [key, value] of Object.entries({ window: { setTimeout }, matchMedia: () => ({ matches: false }) })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    t.after(() => old ? Object.defineProperty(globalThis, key, old) : delete globalThis[key])
  }
  const lab = new m.Lab()
  const { renderer, device, maps, output } = setup(m.preset(0))
  lab.stage.attach(renderer)
  Object.assign(lab, { device, maps, format: output.format })
  const asyncPasses = [], syncPasses = []
  const build = device.createRenderPipelineAsync, draw = device.createRenderPipeline
  device.createRenderPipelineAsync = spec => {
    asyncPasses.push(spec.fragment)
    return build(spec)
  }
  device.createRenderPipeline = spec => {
    syncPasses.push(spec.label)
    return draw(spec)
  }
  // Keep the real command path through submission. Only pixel readback needs a browser.
  const read = new Blob(['picture']), picture = lab.drawPicture
  lab.drawPicture = (...args) => {
    const job = picture(...args)
    lab.stills.read = async () => read
    return job
  }
  try {
    for (const name of ['Jade Monsoon', 'Miners Falls', 'Jade Monsoon']) {
      const index = m.presets.findIndex(preset => preset.name === name)
      assert.ok(index >= 0)
      asyncPasses.length = 0
      assert.equal(await lab.drawFinishedPicture(index, new AbortController().signal), read)
      assert.deepEqual(syncPasses, [], name)
      for (const pass of asyncPasses) {
        assert.ok(!['bambooRimFS', 'bambooWispFS', 'rainContactFS'].includes(pass?.entryPoint), pass?.entryPoint)
        if (name === 'Miners Falls' && pass?.entryPoint === 'fallsFS') assert.equal(pass.constants.stainedWater, 1)
      }
    }
    assert.equal(asyncPasses.length, 0, 'the first card is still warm')
  } finally {
    lab.stills?.dispose()
    lab.miniatures.dispose()
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})

test('the loading mesh follows the selected watercourse without altering the scene', () => {
  const s = m.preset(0)
  const copy = m.copySettings(s)
  const first = m.loadingWater(s)
  assert.ok(first.length > 9 * 8 && first.every(Number.isFinite))
  assert.deepEqual(first, m.loadingWater(copy))
  assert.notDeepEqual(first, m.loadingWater({ ...copy, lip: s.lip * 0.68 }))
  assert.deepEqual(s, copy)
})

test('loading uses a separate pipeline once per device even across rapid switches', async () => {
  const jobs = []
  const device = {
    createShaderModule: ({ code }) => ({ code }),
    createRenderPipelineAsync: async spec => {
      jobs.push(spec)
      return { label: spec.label }
    },
  }
  const first = m.loadingPipeline(device, 'bgra8unorm')
  assert.equal(first, m.loadingPipeline(device, 'bgra8unorm'))
  assert.equal((await first).label, 'Loading landscape')
  assert.equal(jobs.length, 1)
  const other = { ...device, createRenderPipelineAsync: () => Promise.reject(Error('preview unavailable')) }
  assert.equal(await m.loadingPipeline(other, 'bgra8unorm'), undefined)
  assert.equal(await m.loadingPipeline(device, 'bgra8unorm'), await first)
})

test('a pending loading view never creates land, claims a shader or changes cache order', () => {
  const s = m.preset(0)
  const cache = new m.LandscapeCache()
  cache.shaders = () => assert.fail('the preview asked for a full shader')
  const pending = cache.lookup(s)
  assert.equal(pending(), undefined)
  const land = cache.read(s)
  assert.equal(pending(), land)
  assert.equal(cache.lookup(m.copySettings(s))(), land)
  cache.dispose()
  assert.equal(pending(), undefined)
})

test('an older GPU completion cannot dismiss a newer scene preview', async () => {
  const closed = []
  const older = { close: () => assert.fail('the old view is no longer owned') }
  const current = { close: finished => { closed.push(finished) } }
  const fences = []
  const device = { queue: { onSubmittedWorkDone: () => new Promise(resolve => fences.push(resolve)) } }
  const lab = Object.assign(Object.create(m.Lab.prototype), {
    device, ready: true, loadingView: older,
    pacer: { submit: () => 0, complete() {} },
    graphics: { completed() {} },
  })
  lab.submitted(device, 0, undefined, older)
  lab.loadingView = current
  lab.submitted(device, 1, undefined, current)
  lab.submitted(device, 2, undefined, current)
  fences[0]()
  await Promise.resolve()
  assert.equal(lab.loadingView, current)
  assert.deepEqual(closed, [])
  fences[1]()
  fences[2]()
  await Promise.resolve()
  assert.equal(lab.loadingView, undefined)
  assert.deepEqual(closed, [true])
})

test('only the current Quick renderer earns a completed playback frame', async () => {
  const frames = []
  const fences = []
  const device = { queue: { onSubmittedWorkDone: () => new Promise(resolve => fences.push(resolve)) } }
  const make = name => ({ quick: true, refineFrame: () => frames.push(name) })
  const old = make('old'), current = make('current')
  const lab = Object.assign(Object.create(m.Lab.prototype), {
    device, ready: true, stage: { renderer: old },
    pacer: { submit: () => 0, complete() {} },
    graphics: { completed() {} },
  })
  Object.defineProperty(lab, 'measuringFrame', { value: false })
  const submit = renderer => lab.submitted(device, 0, undefined, undefined, undefined, renderer)
  submit(old)
  lab.stage.renderer = current
  submit()
  submit(current)
  for (const finish of fences) finish()
  await Promise.resolve()
  assert.deepEqual(frames, ['current'])
})

test('choosing a different material before the first full frame waits for its own pipelines', async () => {
  const scene = m.preset(0)
  const calls = []
  let finish
  const compiling = new Promise(resolve => { finish = resolve })
  const renderer = {
    matches: () => true,
    prefetch: (s, mode) => {
      calls.push([s, mode])
      return compiling
    },
  }
  const lab = Object.assign(Object.create(m.Lab.prototype), {
    ready: false, stage: { renderer, single: true },
    budget: { render: s => s }, audio: { prepareField() {} }, resetProbe() {},
    loadingView: { close: () => { calls.push('retired') } },
    showLoadingView: (s, opening) => calls.push([s, opening]),
  })
  lab.prepareSwitch(scene, true)
  assert.deepEqual(calls, ['retired', [scene, 'cut'], [scene, true]])
  assert.equal(lab.waitingForScene(), true)
  finish()
  await compiling
  assert.equal(lab.waitingForScene(), false)
})

test('a cut with Full only still waits for the newest material during startup', async () => {
  const calls = [], finish = []
  const renderer = {
    matches: () => true,
    prefetch: (scene, mode) => {
      calls.push([scene, mode])
      return new Promise(resolve => finish.push(resolve))
    },
  }
  const lab = Object.assign(Object.create(m.Lab.prototype), {
    ready: false, stage: { renderer, single: true }, pacer: { software: false },
    budget: { render: s => s }, audio: { prepareField() {} }, resetProbe() {},
    // Full only never installs a loading view.
    showLoadingView() {},
  })
  const first = m.preset(0), next = m.preset(1)
  // A renderer handle alone does not mean that startup has attached it.
  lab.prepareSwitch(first, true)
  assert.deepEqual(calls, [])
  lab.awaitingFirstFrame = true
  lab.prepareSwitch(first, true)
  lab.prepareSwitch(next, true)
  assert.deepEqual(calls, [[first, 'cut'], [next, 'cut']])
  finish[0]()
  await Promise.resolve()
  assert.equal(lab.waitingForScene(), true)
  finish[1]()
  await Promise.resolve()
  assert.equal(lab.waitingForScene(), false)
})

test('Program blackout blocks a cold cut and cancels a visible or fading loading view', t => {
  const stage = { renderer: {}, single: true, blackout: 0, liveBlackout: 0 }
  const programFade = { black: false, toggle() { this.black = !this.black } }
  const lab = Object.assign(Object.create(m.Lab.prototype), {
    ready: true, stage, programFade, pacer: { software: false }, canvas: {}, device: {},
    budget: { limits: { edge: 0 } }, audio: { prepareField() {} }, resetProbe() {},
    sceneWait: () => () => true,
  })
  const started = t.mock.method(m.LoadingView.prototype, 'start', () => false)
  const cut = () => lab.prepareSwitch(m.preset(0), true)
  cut()
  assert.equal(started.mock.callCount(), 1)
  const closed = []
  lab.loadingView = { close: done => { closed.push(done) } }
  lab.toggleProgramFade(0)
  assert.deepEqual(closed, [false])
  cut()
  stage.liveBlackout = 1
  cut()
  lab.toggleProgramFade(1000)
  stage.liveBlackout = .5
  cut()
  stage.liveBlackout = 0
  stage.blackout = .5
  cut()
  assert.equal(started.mock.callCount(), 1)
  stage.blackout = 0
  cut()
  assert.equal(started.mock.callCount(), 2)

  let cancelled = 0
  const fade = { cancel() { cancelled++ } }
  lab.loadingView = { close: done => done && fade }
  lab.stopLoadingView(true)
  assert.equal(cancelled, 0)
  lab.toggleProgramFade(2000)
  assert.equal(cancelled, 1)
  assert.equal(lab.loadingFade, undefined)
})

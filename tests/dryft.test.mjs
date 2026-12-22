import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './src/sim/mote-air'
      export * from './src/sim/mote-layers'
      export { moteCounts, moteControls, moteDefaults, moteRecipes, sinceDousing } from './src/sim/motes'
      export { controls, defaults, preset } from './src/sim/settings'
      export { Simulation } from './src/sim/dynamics'
      export { CameraRig } from './src/sim/camera'
      export { applyPatch } from './src/sim/recipe'
      export { sceneJSON, restoreScene, validateSettings } from './src/sim/config'
      export { shareURL, readShare } from './src/sim/share'
      export { assignable, editMapping, liveSettings } from './src/sim/modulation'
      export { macros, makeTarget } from './src/sim/macros'
      export { ChamberAir, mistClimb, mistTravel, stride } from './src/ui/dryft-air'
      export { instruments, instrumentFor } from './src/ui/instrument-catalog'
      export { settingLocations, otherLocations } from './src/ui/setting-locations'
    `,
    resolveDir: process.cwd(),
  },
  target: 'es2022',
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  plugins: [litStyles],
  loader: { '.bin': 'binary', '.wgsl': 'text' },
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const { applyPatch, defaults, moteLayers, moteKeys, Simulation } = m

const quiet = applyPatch(defaults, { fogOpacity: .5, mistOpacity: .4, wind: 0 })
function run(sim, s, seconds) {
  for (let t = 0; t < seconds; t += .1) sim.advance(.1, s)
}
/** Rows as the instrument reads them: one air, fed by a running scene. */
function bench(settings, sim = new Simulation()) {
  const scene = { settings, live: settings }
  const air = new m.ChamberAir(() => ({ ...scene, seconds: sim.time, quench: sim.quench, transit: sim.transit }))
  return {
    sim, air,
    set(patch) { scene.settings = scene.live = applyPatch(scene.settings, patch) },
    get settings() { return scene.settings },
    advance(seconds) { run(sim, scene.live, seconds) },
    read() { return Object.fromEntries(air.readings().map(row => [row.id, row])) },
  }
}

test('DRYFT owns every particle setting once and leaves other sources alone', () => {
  assert.deepEqual([...moteKeys].sort(), Object.keys(m.moteControls).sort())
  assert.equal(new Set(moteKeys).size, moteKeys.length)
  for (const key of moteKeys) {
    assert.equal(m.instrumentFor(key), 'dryft', key)
    const paths = Object.entries(m.settingLocations).filter(([, keys]) => keys.split(' ').includes(key)).map(([path]) => path)
    assert.deepEqual(paths, ['Apps › DRYFT'], key)
    assert.equal(m.otherLocations[key], undefined, key)
    assert.ok(m.layerFor(key) || m.airKeys.includes(key), key)
  }
  for (const key of ['spray', 'cityExhaust', 'cityFog', 'smoke', 'steam', 'wind', 'fire']) {
    assert.ok(key in defaults, key)
    assert.ok(!moteKeys.includes(key), key)
  }
  // Both kinds of ash share a flake. The selected one keeps its controls.
  assert.equal(m.layerFor('ashSize', 'fireAsh').id, 'fireAsh')
  assert.equal(m.layerFor('ashSize', 'fog').id, 'ash')
  assert.equal(m.layerFor('fireAsh', 'ash').id, 'fireAsh')
})

test('stopping the falls clears the mist and leaves the fog where it was', () => {
  const b = bench(applyPatch(quiet, { groundFog: 80, impactMist: 120, flow: 30, surge: 0, flutter: 0 }))
  b.advance(6)
  let rows = b.read()
  assert.equal(rows.fog.live, 80)
  assert.equal(rows.fog.state, 'live')
  assert.ok(rows.mist.live > 60 && rows.mist.live <= 120, String(rows.mist.live))
  assert.ok(m.moteCounts(b.settings, b.sim).includes(120))
  const wisps = [...b.air.particles('fog')]
  assert.equal(wisps.length, 80 * m.stride)
  b.set({ flow: 0 })
  rows = b.read()
  assert.deepEqual([rows.mist.configured, rows.mist.live, rows.mist.cause, rows.mist.field], [120, 0, 'falls stopped', 'flow'])
  assert.equal(b.air.particles('mist').length, 0)
  assert.equal(rows.fog.live, 80)
  assert.deepEqual([...b.air.particles('fog')], wisps)
  assert.deepEqual(b.air.sources, { falls: false, fire: false })
  b.set({ flow: 30, freeze: 100 })
  assert.deepEqual([b.read().mist.cause, b.read().mist.field, b.read().fog.live], ['falls frozen', 'freeze', 80])
  b.set({ freeze: 0, mistOpacity: 0 })
  assert.equal(b.read().mist.field, 'mistOpacity')
})

test('dousing fades campfire ash and embers while falling ash carries on', () => {
  const b = bench(applyPatch(quiet, { fire: true, ash: 400, fireAsh: 200, cinders: 200, groundFog: 40 }))
  b.advance(10)
  const before = b.read(), stored = JSON.stringify(b.settings)
  assert.equal(before.ash.live, 400)
  assert.ok(before.fireAsh.live > 100, String(before.fireAsh.live))
  assert.ok(before.embers.live > 100)
  b.sim.quench.douse(b.settings)
  assert.ok(b.sim.quench.out)
  b.advance(1.2)
  const during = b.read()
  assert.equal(during.ash.live, 400)
  assert.equal(during.fireAsh.state, 'fading')
  assert.equal(during.fireAsh.cause, 'fire doused')
  assert.ok(during.fireAsh.live < before.fireAsh.live)
  b.advance(30)
  const after = b.read()
  assert.deepEqual([after.ash.live, after.ash.state, after.fog.live], [400, 'live', 40])
  assert.deepEqual([after.fireAsh.live, after.fireAsh.state], [0, 'blocked'])
  assert.equal(after.embers.live, 0)
  assert.equal(after.fireAsh.configured, 200)
  assert.equal(JSON.stringify(b.settings), stored)
  assert.ok(m.moteCounts(b.settings, b.sim).includes(400))
  b.set({ fire: false })
  assert.equal(b.read().embers.cause, 'fire off')
})

test('one layer edits nothing else, and a hidden or closed layer says which it is', () => {
  const all = Object.fromEntries(moteLayers.map(({ amount }) => [amount, 50]))
  for (const { amount, keys } of moteLayers) {
    const s = applyPatch(quiet, { ...all, fire: true })
    const next = applyPatch(s, { [amount]: 0, [keys[0]]: m.controls[keys[0]][2] })
    const changed = Object.keys(s).filter(key => JSON.stringify(s[key]) !== JSON.stringify(next[key]))
    assert.deepEqual(changed.sort(), [amount, keys[0]].sort())
  }
  const b = bench(applyPatch(quiet, { groundFog: 40, fogOpacity: 0 }))
  assert.deepEqual([b.read().fog.live, b.read().fog.cause, b.read().fog.field], [0, 'opacity zero', 'fogOpacity'])
  b.set({ groundFog: 0 })
  assert.equal(b.read().fog.state, 'closed')
  // Counts match the instances the renderer is asked to draw.
  const full = bench(applyPatch(quiet, { ...all, fire: true, flow: 30 }))
  full.advance(8)
  const asked = m.moteCounts(full.settings, full.sim)
  m.families.forEach((id, i) => {
    assert.ok(full.read()[id].live <= asked[i], id)
    assert.ok(full.air.particles(id).every(Number.isFinite), id)
  })
})

test('fog stays inside its bank and mist starts at the landing', () => {
  const b = bench(applyPatch(quiet, { groundFog: 200, impactMist: 200, fogX: 3, fogZ: 6, fogRadius: 2, moteWind: 0, moteTurbulence: 0, mistFan: 0, flow: 30 }))
  b.advance(5)
  b.read()
  const at = (family, axis) => [...b.air.particles(family)].filter((_, i) => i % m.stride === axis)
  const mean = list => list.reduce((sum, n) => sum + n, 0) / list.length
  assert.ok(Math.abs(mean(at('fog', 0)) - 3) < .6)
  assert.ok(Math.abs(mean(at('fog', 2)) - 6) < .6)
  assert.ok(at('fog', 0).every(x => Math.abs(x - 3) < 3.2))
  const { x, half } = b.air.site
  const wide = at('mist', 0).filter(value => Math.abs(value - x) > half + 1.2)
  assert.ok(wide.length < .1 * at('mist', 0).length, String(wide.length))
  const { width, height } = b.air.plume()
  assert.ok(Math.abs(width - 2 * half) < 1e-9 && height > .08)
})

test('particle settings survive files, links, macros and all four LFOs', async () => {
  const patch = { groundFog: 93, fogX: -3.4, fogZ: 7.2, impactMist: 141, mistRise: 2.35, ash: 210, fireAsh: 66, moteWind: 1.4, glitterHue: 212 }
  let s = applyPatch(m.preset(2), patch)
  const bank = m.macros(s).map(({ label, targets }) => ({ label, targets: targets.filter(({ key }) => !moteKeys.includes(key)) }))
  bank[0] = { label: 'Bank', targets: [{ ...m.makeTarget(s, 'macro1', 'groundFog'), low: 0, high: 180 }, m.makeTarget(s, 'macro1', 'mistRise')] }
  s = applyPatch(s, { macroMap: bank })
  for (const [i, key] of ['fogX', 'fogOpacity', 'mistFan', 'ash'].entries()) {
    assert.ok(m.assignable(key))
    s = applyPatch(s, { routes: { ...s.routes, [key]: 1 << i } })
  }
  for (const key of moteKeys) assert.ok(m.assignable(key), key)
  const sim = new Simulation(), camera = new m.CameraRig()
  const json = m.sceneJSON(s, camera, sim, 2)
  const file = m.restoreScene(json, camera, new Simulation()).settings
  const url = await m.shareURL(json, 'https://example.test/')
  const linked = m.restoreScene(await m.readShare(new URL(url).hash), new m.CameraRig(), new Simulation()).settings
  for (const restored of [file, linked]) {
    for (const key of moteKeys) assert.equal(restored[key], s[key], key)
    assert.deepEqual(restored.routes, s.routes)
    assert.deepEqual(restored.macroMap, s.macroMap)
    assert.equal(applyPatch(restored, { macro1: 100 }).groundFog, 180)
    assert.equal(applyPatch(restored, { macro1: 0 }).groundFog, 0)
  }
  // An LFO moves what plays. The authored bank and its amount stay put.
  run(sim, s, 2.3)
  const live = m.liveSettings(s, sim)
  assert.notEqual(live.fogX, s.fogX)
  assert.equal(s.fogX, -3.4)
  const air = new m.ChamberAir(() => ({ settings: s, live, seconds: sim.time, quench: sim.quench }))
  assert.equal(air.readings().find(row => row.id === 'ash').configured, 210)
  assert.equal(m.sceneJSON(s, camera, new Simulation(), 2), json)
})

test('a new scene is unchanged by the instrument', () => {
  const s = m.preset(0), before = JSON.stringify(s)
  bench(s).read()
  assert.equal(JSON.stringify(s), before)
})

// The renderer reports no counts, so DRYFT repeats its placement on the CPU.
// Compare that with the shader itself on a native WebGPU module:
// CASCADE_DAWN=.cache/dawn.node node --test tests/dryft.test.mjs
if (process.env.CASCADE_DAWN) {
  test('the chamber places and counts particles as the shader does', async () => {
    const { createRequire } = await import('node:module')
    const { resolve } = await import('node:path')
    const { globalsLength, setup } = await import('./gpu-commands.mjs')
    const { create, globals } = createRequire(import.meta.url)(resolve(process.env.CASCADE_DAWN))
    const { GPUBufferUsage: B, GPUTextureUsage: T, GPUMapMode: MapMode } = globals
    const gpu = create([])
    const device = await (await gpu.requestAdapter()).requestDevice()
    const amounts = Object.fromEntries(moteLayers.map(({ amount }) => [amount, Math.min(200, m.controls[amount][2])]))
    const { renderer, output, rig, device: audit, s: base } = setup({ ...amounts, foliage: false, fire: true })
    try {
      // The vertex entry up to the camera: position, size and opacity.
      const source = renderer.p.motes.vertex.module.code
      const from = source.indexOf('@vertex fn moteVS('), cut = source.indexOf('  if(family!=8u){p+=fanVelocity', from)
      const end = source.indexOf('@fragment fn moteFS', cut)
      assert.ok(from > 0 && cut > from && end > cut)
      const code = `${source.slice(0, from)}
        fn moteProbe(i:u32)->array<vec4f,2>{${source.slice(source.indexOf('{', from) + 1, cut)}
          return array<vec4f,2>(vec4f(p,alpha),vec4f(size,detail,0.));
        }
        @group(0) @binding(10) var<storage,read_write> points:array<vec4f>;
        @compute @workgroup_size(50) fn probe(@builtin(global_invocation_id) id:vec3u){
          let found=moteProbe(id.y*4096u+id.x);
          let at=2u*(id.y*200u+id.x);
          points[at]=found[0];
          points[at+1u]=found[1];
        }
        ${source.slice(end)}`
      const pipeline = await device.createComputePipelineAsync({
        layout: 'auto', compute: { module: device.createShaderModule({ code }), entryPoint: 'probe' },
      })
      const bytes = 8 * 200 * 32
      const uniforms = device.createBuffer({ size: globalsLength * 4, usage: B.UNIFORM | B.COPY_DST })
      const points = device.createBuffer({ size: bytes, usage: B.STORAGE | B.COPY_SRC })
      const back = device.createBuffer({ size: bytes, usage: B.MAP_READ | B.COPY_DST })
      const grain = device.createTexture({ size: [1, 1], format: 'rgba8unorm', usage: T.TEXTURE_BINDING | T.COPY_DST })
      const all = {
        0: { buffer: uniforms }, 1: grain.createView(), 2: device.createSampler(), 10: { buffer: points },
        13: { buffer: device.createBuffer({ size: 16, usage: B.STORAGE }) },
      }
      let group
      for (const keys of [[0, 10], [0, 1, 2, 10], [0, 1, 2, 10, 13]]) {
        device.pushErrorScope('validation')
        const next = device.createBindGroup({
          layout: pipeline.getBindGroupLayout(0), entries: keys.map(binding => ({ binding, resource: all[binding] })),
        })
        if (!await device.popErrorScope()) { group = next; break }
      }
      assert.ok(group, 'bindings used by the placement')
      const layerOf = id => moteLayers.find(layer => layer.id === id)
      const report = []
      for (const [name, patch, seconds, doused] of [
        ['still air', { wind: 0, surge: 0 }, 9],
        ['wind and eddies', { wind: 1.4, moteTurbulence: 1.8, moteSeed: 77, mistTwist: 1.5, emberBurst: 1.5, flow: 12 }, 14],
        ['split falls', { sideJets: 1, waterfallShape: 'Horseshoe', flow: 24, wind: -.8 }, 11],
        ['just doused', { wind: .3 }, 12, 1],
      ]) {
        const s = m.validateSettings({ ...base, ...patch }), sim = new Simulation()
        run(sim, s, seconds)
        if (doused) { sim.quench.douse(s); run(sim, s, doused) }
        audit.log.uniforms.length = 0
        renderer.render(output, rig, sim, s, 0)
        device.queue.writeBuffer(uniforms, 0, audit.log.uniforms.find(u => u.length === globalsLength))
        const cmd = device.createCommandEncoder(), pass = cmd.beginComputePass()
        pass.setPipeline(pipeline)
        pass.setBindGroup(0, group)
        pass.dispatchWorkgroups(4, 8)
        pass.end()
        cmd.copyBufferToBuffer(points, 0, back, 0, bytes)
        device.queue.submit([cmd.finish()])
        await back.mapAsync(MapMode.READ)
        const seen = new Float32Array(back.getMappedRange()).slice()
        back.unmap()
        const air = new m.ChamberAir(() => ({ settings: s, live: s, seconds: sim.time, quench: sim.quench, transit: sim.transit }))
        const rows = Object.fromEntries(air.readings().map(row => [row.id, row]))
        const motes = new m.MoteAir()
        const end = air.surface.station(1)
        motes.update(s, sim.quench, sim.time, (lane, across, age) => {
          const p = air.surface.filament(across, lane)(end)
          return { x: p.x - .72, z: p.z - 3.26, cover: p.cover, flow: Math.sqrt(air.surface.feed(1, age) / 10.5) }
        })
        m.families.forEach((id, k) => {
          const miss = [], fade = [], wide = []
          let count = 0
          for (let i = 0; i < 200; i++) {
            const [x, y, z, alpha, w] = seen.subarray(8 * (k * 200 + i), 8 * (k * 200 + i) + 5)
            const mote = motes.place(id, i)
            if (i < s[layerOf(id).amount] && alpha >= .0001) count++
            if (alpha < .0001 && mote.alpha < .0001) continue
            miss.push(Math.hypot(mote.x - x, mote.y - y, mote.z - z))
            fade.push(Math.abs(mote.alpha - alpha))
            // Specks and streaks are drawn at their core, without a halo or tail.
            if (!['flies', 'glitter', 'embers'].includes(id)) wide.push(Math.abs(mote.w - w))
          }
          const mid = list => list.sort((a, b) => a - b)[Math.floor(.9 * list.length)] ?? 0
          report.push({ name, id, count, live: rows[id].live, miss: mid(miss), fade: mid(fade), wide: mid(wide) })
        })
      }
      // Nine particles in ten. Drivers may round the hash differently. Mist
      // starts on the drawn sheet, whose edge flutters a little.
      for (const { name, id, count, live, miss, fade, wide } of report) {
        const where = `${name}, ${id}: ${count} drawn, ${live} read, ${miss.toFixed(3)} m, opacity ${fade.toFixed(3)}`
        assert.ok(miss < (id === 'mist' ? .9 : .06), where)
        assert.ok(fade < .06 && wide < .02, where)
        assert.ok(Math.abs(count - live) <= 3, where)
      }
    } finally {
      device.destroy()
    }
  })
}

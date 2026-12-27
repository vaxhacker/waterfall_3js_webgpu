import assert from 'node:assert/strict'
import { test } from 'node:test'
import { globalsLength, m, setup, readGlobal, globalSpan } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

// The opening scene has its own pool grade. Use the legacy neutral grade
// for comparisons that require the original, unprocessed image.
const base = { ...m.preset(0), ...m.gradeDefaults }
const close = (a, b, eps = 0.0001) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`)
const patch = {
  zoneSkyBlend: 0,
  zonePoolEq: 31.35,
  zoneSprayPalette: 72.7,
  zoneSheetShift: -41.7,
  eq1Center: 355.35,
  eq1Width: 23,
  eq1Shift: 47,
  eq1Solo: true,
  eq4Bypass: true,
  neutralCut: 9.4,
  gradeWet: 70.6,
  gradeInvert: true,
  ...m.paletteFrom(m.paletteLooks['Rose ice']),
  paletteAmount: 38.7,
  paletteAxis: 'Speed',
  paletteReverse: true,
}
test('Color settings restore exactly and missing entries from legacy scenes are neutral', async () => {
  const before = { ...base }
  for (const key of m.gradeKeys) delete before[key]
  assert.deepEqual(m.validateSettings(before), base)
  assert.equal(m.gradeUniforms(base)[0], 0)
  const tinted = m.validateSettings({ ...before, zonePoolSaturation: 12 })
  assert.equal(tinted.zonePoolSaturation, 12)
  assert.equal(m.gradeUniforms(tinted)[0], 1)
  for (const [key, dial] of Object.entries(m.gradeControls)) {
    const [, min, max, step] = dial
    assert.ok(m.assignable(key) && m.canMap(key), key)
    assert.equal(m.controls[key], dial)
    assert.ok(m.gradeAdvice[key]?.length > 25, key)
    if (key === 'paletteSteps' || key === 'palettePitch') assert.equal(step, 1, key)
    else assert.ok(step > 0 && step < 1, key)
    assert.equal(m.validateSettings({ ...base, [key]: max })[key], max)
    for (const value of [min - 0.01, max + 0.01, NaN])
      assert.throws(() => m.validateSettings({ ...base, [key]: value }), key)
  }
  assert.throws(() => m.validateSettings({ ...base, paletteAxis: 'Luma?' }))
  assert.throws(() => m.validateSettings({ ...base, eq2Solo: 1 }))
  const edited = m.validateSettings({
    ...base,
    ...patch,
    routes: { eq1Shift: 1, paletteAmount: 16 },
    routeAmounts: { paletteAmount: { 16: -0.27 } },
  })
  const rig = new m.CameraRig()
  const sim = new m.Simulation()
  rig.frame(edited)
  const scene = m.sceneJSON(edited, rig, sim, 0)
  assert.deepEqual(m.restoreScene(scene, rig, sim).settings, edited)
  const link = new URL(await m.shareURL(scene, 'https://example.com/'))
  assert.deepEqual(m.restoreScene(await m.readShare(link.hash), rig, sim).settings, edited)
  const tour = { name: 'Color loop', loop: true, cues: [{ ...m.cue(m.presets[0].name), settings: edited }] }
  const share = new URL(await m.tourURL(tour))
  assert.deepEqual((await m.readTour(share.hash)).cues[0].settings, edited)
  for (const key of Object.keys(patch))
    assert.ok(m.sceneRecipe(edited).includes(key) || edited[key] === m.defaults[key], key)
})

test('Color masks, band overlap and sorted palette stops share one editor model', () => {
  const s = { ...base, eq1Center: 359, eq1Width: 80, eq1Feather: 100 }
  close(m.bandWeight(s, 1, 359), 1)
  close(m.bandWeight(s, 1, 19), 0.5)
  close(m.bandWeight(s, 1, 339), 0.5)
  close(m.bandWeight(s, 1, 39), 0)
  assert.ok(m.bandWeight({ ...s, eq1Q: 4 }, 1, 19) < 0.5)
  close(m.bandWeight({ ...s, eq1Feather: 0 }, 1, 38.99), 1)
  assert.equal(m.probeHue('#957', 8), 330)
  assert.equal(m.probeHue('#247fea', 90), undefined)
  assert.equal(m.probeHue('#888888', 0), undefined)
  assert.equal(m.probeHue('#00ffff', 8), 180)
  assert.equal(m.paletteFrom(['#abc', 'orange', '#bbb', '#ccc', '#ddd']), undefined)
  for (const colors of Object.values(m.paletteLooks)) {
    const look = m.validateSettings({ ...base, ...m.paletteFrom(colors) })
    assert.deepEqual(
      m.stops.map((i) => m.paletteHex(look, i)),
      colors,
    )
  }
  for (const bank of [m.maskLooks, m.bandLooks]) {
    for (const recipe of Object.values(bank)) m.validateSettings({ ...base, ...recipe })
  }
  const duo = { ...s, ...m.readPalette('#000, #fff') }
  assert.deepEqual(m.sortedStops(duo), [1, 5])
  assert.deepEqual(
    m
      .gradeUniforms(duo)
      .slice(-20)
      .filter((_, i) => i % 4 === 3),
    [0, 1, 1, 1, 1],
  )
  const trio = { ...duo, ...m.readPalette('#000 15%, #abc 42.7%, #fff') }
  assert.deepEqual(m.sortedStops(trio), [1, 3, 5])
  assert.equal(trio.palette3Position, 42.7)
  assert.equal(m.readPalette('#aaa'), undefined)
  assert.equal(m.readPalette('#aaa, #bbb 101%'), undefined)
  const text = m.writePalette({ ...trio, paletteReverse: true })
  assert.equal(text, '#ffffff 0%, #aabbcc 57.3%, #000000 85%')
  assert.equal(m.writePalette({ ...s, ...m.readPalette(text) }), text)
  for (let mask = 0; mask < 16; mask++) {
    const ramp = {
      ...trio,
      palette2Omit: !!(mask & 1),
      palette3Omit: !!(mask & 2),
      palette4Omit: !!(mask & 4),
      paletteReverse: !!(mask & 8),
      palette1Position: 53.29,
      palette2Position: 11.276,
      palette5Position: 0.0000000001,
    }
    const visible = m.writePalette(ramp)
    assert.equal(m.writePalette({ ...s, ...m.readPalette(visible) }), visible)
  }
  const swapped = { ...s, palette1Position: 75, palette5Position: 23 }
  assert.deepEqual(m.sortedStops(swapped), [2, 5, 3, 4, 1])
  assert.deepEqual(
    m
      .gradeUniforms(swapped)
      .slice(-20)
      .filter((_, i) => i % 4 === 3),
    [0.23, 0.23, 0.5, 0.74, 0.75],
  )
  for (const zone of m.zones) {
    const p = m.zonePatch('Palette', zone)
    assert.equal(
      Object.values(p).reduce((a, b) => a + b, 0),
      100,
    )
    assert.equal(p['zone' + zone + 'Palette'], 100)
  }
  const active = { ...s, eq1Shift: 25 }
  const on = (p) => m.gradeUniforms({ ...active, ...p })[0]
  assert.equal(on({}), 1)
  for (const values of [
    { eq1Amount: 0 },
    { eq1Bypass: true },
    { gradeBypass: true },
    { gradeMix: 0 },
    { eqMix: 0 },
    { eq2Solo: true },
    m.zonePatch('Eq', 'none'),
    m.zonePatch('Blend', 'none'),
  ]) {
    assert.equal(on(values), 0)
  }
  assert.equal(m.gradeUniforms(active, { kind: 'original' })[0], 0)
  assert.equal(m.gradeUniforms(base, { kind: 'zone', zone: 'Props' })[0], 1)
})

test('Color hues wrap while signed shifts morph continuously, and routes and macros keep fractional values', () => {
  const a = { ...base, eq4Center: 358, eq4Shift: -179, zoneSkyShift: 177, palette3Hue: 359 }
  const b = { ...base, eq4Center: 2, eq4Shift: 179, zoneSkyShift: -177, palette3Hue: 1 }
  for (const s of [m.morph(a, b, 0.5, false), ...m.pairedMorph(a, b).at(0.5, false, 0.36)]) {
    close(s.eq4Center, 0)
    close(s.eq4Shift, 0)
    close(s.zoneSkyShift, 0)
    close(s.palette3Hue, 0)
  }
  const mod = m.modulate(
    { ...a, routes: { zonePoolEq: 16, eq4Brightness: 1 }, depthA: 13.25, phaseA: 90 },
    0,
    -0.1345,
  )
  close(mod.zonePoolEq, 86.55)
  close(mod.eq4Brightness, 0.795)
  const macroMap = m
    .macros(base)
    .map((macro, i) =>
      i ? { ...macro, targets: [] } : { ...macro, targets: [m.makeTarget(base, 'macro1', 'eq1Shift')] },
    )
  const moved = m.applyPatch({ ...base, macroMap }, { macro1: 71.83 })
  const manual = m.applyPatch(moved, { eq1Shift: 12.836 })
  const pivot = manual.macroMap[0].targets[0]
  close(pivot.at, 71.83)
  close(m.targetValue(pivot, pivot.at), manual.eq1Shift)
})

test('The grade leaves draw count, render targets, HDR tags and mirror offsets alone. Only a requested scope dispatches.', async () => {
  const { renderer, rig, sim, s, device, output, maps } = setup({ ...m.gradeDefaults, reflection: 100, shadows: false })
  const { log } = device
  const draw = (state = s) => {
    log.draws.length = log.uniforms.length = log.dispatches.length = 0
    renderer.render(output, rig, sim, state, 0)
    return log.uniforms.find((u) => u.length === globalsLength)
  }
  try {
    assert.ok(globalsLength <= m.frameRoom)
    draw()
    const frame = draw()
    const count = log.live
    const calls = log.draws.slice()
    const dispatches = log.dispatches.slice()
    assert.equal(readGlobal(frame, 'gradeMaster')[0], 0)
    const active = draw({ ...s, ...patch })
    assert.equal(readGlobal(active, 'gradeMaster')[0], 1)
    assert.equal(readGlobal(active, 'gradeMaster')[3], 1)
    const drive = readGlobal(active, 'gradeDrive')
    assert.equal(drive[0], 0)
    close(drive[4 * m.zones.indexOf('Pool') + 1], 0.3135)
    close(drive[4 * m.zones.indexOf('Spray') + 2], 0.727 * 0.387)
    assert.deepEqual(log.draws, calls)
    assert.deepEqual(log.dispatches, dispatches)
    assert.equal(log.live, count)
    assert.equal(log.uniforms.filter((u) => u.length === globalsLength).length, 2)
    assert.deepEqual(
      readGlobal(active, 'photoUV').map((n) => n || 0),
      [1, 1, 0, 0],
    )
    assert.equal(m.gradeUniforms(s).length, 49 * 4)
    const first = await renderer.readColorScope()
    assert.equal(log.live, count + 2)
    assert.deepEqual(log.dispatches.at(-1), ['readScope', 24, 14])
    assert.equal(await renderer.readColorScope(), first, 'paused frame reuses sample')
    renderer.gradePreview = { kind: 'mask' }
    const preview = draw()
    assert.equal(readGlobal(preview, 'gradeMode')[0], 1)
    assert.equal(await renderer.readColorScope(), undefined, 'a false-color preview never enters the meter')
    renderer.gradePreview = undefined
    renderer.releaseTargets()
    assert.equal(await renderer.readColorScope(), undefined)
    draw()
    assert.notEqual(await renderer.readColorScope(), first)
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
  assert.equal(log.live, 0)
})

test('A/B shares fractional Color dials, preserves each source choice and keeps masks out of 4K prints', () => {
  const { renderer, rig, sim, s, device, output, maps } = setup({
    ...m.gradeDefaults,
    hdr: true,
    exposure: -0.8,
    highlights: 3,
    shadows: false,
    reflection: 0,
  })
  const stage = new m.Stage()
  stage.camera = rig
  stage.sim = sim
  stage.attach(renderer)
  const mix = new m.Crossfader({ index: 0, settings: s }, 0)
  mix.seek(1)
  mix.edit({ ...s, ...patch, exposure: 1.3 })
  const plan = m.photoPlan(3840, 2160, { edge: 3840, samples: 1, budget: 'Normal' })
  const film = { plan, offset: m.photoSample(plan, 2, 0), detail: 'Current' }
  const target = device.createTexture({ size: [plan.passWidth, plan.passHeight], format: 'rgba16float' })
  const readFrames = () => device.log.uniforms.filter((u) => u.length === globalsLength)
  try {
    for (const amount of [0, 0.4, 0.7, 1]) {
      mix.seek(amount)
      const frame = mix.frame()
      stage.scrub(frame)
      stage.renderer.gradePreview = undefined
      device.log.uniforms.length = 0
      stage.draw(target, frame.settings, 0, 0, 0)
      const live = readFrames()
      const expected = stage.blending ? [frame.settings, frame.target] : [frame.settings]
      assert.equal(live.length, expected.length)
      const modes = (frames) => frames.map((u) => readGlobal(u, 'gradeMode')[2]).sort()
      assert.deepEqual(modes(live), expected.map((state) => m.paletteAxes.indexOf(state.paletteAxis)).sort())
      for (const u of live) {
        assert.deepEqual(readGlobal(u, 'flags').slice(2), [1, 3])
        close(readGlobal(u, 'sun')[3], m.lensExposure(frame.settings))
        close(
          readGlobal(u, 'gradeDrive')[2],
          (frame.settings.zoneSkyPalette * frame.settings.paletteAmount) / 10000,
        )
        assert.equal(readGlobal(u, 'gradeMaster')[0], +(amount > 0))
      }
      stage.renderer.gradePreview = { kind: 'zone', zone: 'Sheet' }
      device.log.uniforms.length = 0
      stage.draw(target, frame.settings, 0, 0, 0, 1, undefined, film)
      const print = readFrames()
      assert.deepEqual(modes(print), modes(live))
      for (const u of print) {
        assert.equal(readGlobal(u, 'gradeMode')[0], 0)
        assert.equal(readGlobal(u, 'flags')[2], 0)
        assert.equal(readGlobal(u, 'gradeMaster')[0], +(amount > 0))
        close(readGlobal(u, 'sun')[3], m.lensExposure(frame.settings))
        assert.deepEqual(readGlobal(u, 'screen').slice(0, 2), [3840, 2160])
        assert.deepEqual(readGlobal(u, 'sampling').slice(0, 2), [0.5, 1])
      }
      stage.renderer.gradePreview = undefined
      const restored = m.Crossfader.restore(mix.serialize())
      assert.equal(restored.position, amount)
      assert.equal(restored.slot('A').settings.paletteAmount, 0)
      assert.equal(restored.slot('B').settings.paletteAmount, patch.paletteAmount)
      assert.equal(restored.slot('B').settings.paletteAxis, 'Speed')
    }
  } finally {
    stage.destroy()
    target.destroy()
    maps.destroy()
    output.destroy()
  }
  assert.equal(device.log.live, 0)
})

// Optional native validation uses the assembled renderer shader and its
// actual Globals upload. No extra package is needed for ordinary tests.
if (process.env.CASCADE_DAWN) {
  test('WebGPU preserves HDR and tags at bypass and grades angular, zone and material ranges at the source', async () => {
    const { gpu, globals } = nativeGpu()
    const { GPUBufferUsage: B, GPUTextureUsage: T, GPUMapMode: MapMode } = globals
    const adapter = await gpu.requestAdapter()
    const device = await adapter.requestDevice()
    const { renderer, output, rig, sim, s, device: audit, maps } = setup({ shadows: false, reflection: 0 })
    const samples = [
      [[4.125, 0.0625, -0.25, 103], 'Z_SKY', 24, 0, 0],
      [[1, 0, 0, 1.25], 'Z_STONE', 2, 0.8, 0],
      [[0.375, 0.375, 0.375, 1], 'Z_POOL', 0, 1, 0.2],
      [[1, 0, 0, 0.32], 'Z_SHEET', 3, 1, 8],
      [[1, 0, 0, 0.73], 'Z_SPRAY', 1, 1, 4],
      [[0, 1, 0, 22], 'Z_PLANTS', 9, 0.25, 0],
      [[0, 0, 1, 44], 'Z_PROPS', 0, 1, 0],
      [[0, 0, 0, 0], 'Z_PROPS', 0, 0, 0],
    ]
    try {
      const calls = samples
        .map(
          ([rgb, zone, h, w, v], i) =>
            `points[${i}]=gradeSample(vec4f(${rgb.join(',')}),${zone},${h},${w},${v},vec2f(7.,16.)).color;`,
        )
        .join('\n')
      const code = `
        @group(0) @binding(19) var<storage,read_write> points:array<vec4f>;
        @compute @workgroup_size(1) fn checkColor(){
          ${calls}
          points[8]=vec4f(gradePalette(.5),gradeMask(3.,1.,8.));
          points[9]=gradeSample(vec4f(65504.,-65504.,.25,4.5),Z_STONE,3.,1.,8.,vec2f(1.,2.)).color;
          points[10]=windSample(vec3f(.38,2.17,-.67),.82,2.4);
          points[11]=vec4f(postGate(1.,1.,8.),postGate(1.,1.,.3),postGate(2.,1.,1.5),postGate(2.,.1,5.));
          points[12]=gradeSample(vec4f(.1,.2,.3,.621),Z_SPRAY,2.,1.,1.5,vec2f(.25,.16)).matte;
          if(g.inkScreen.x>0.){
            for(var i=0u;i<256u;i++) {
              let pixel=vec2f(f32(i%16u),f32(i/16u))+.5;
              points[10u+i]=vec4f(gradeInkPair(f32(i)),gradeThreshold(pixel));
              points[266u+i]=vec4f(gradeInk(f32(i)/255.,pixel),0.);
            }
          }
        }`
      // Each pipeline holds only the code it uses. Leaves have the wind, spheres the props zone.
      const { leafEdges, sphere } = renderer.p
      const module = new m.ShaderSource(
        device, 'Color check', leafEdges.fragment.module.code, sphere.fragment.module.code, code,
      ).module('checkColor')
      const pipeline = await device.createComputePipelineAsync({
        layout: 'auto',
        compute: { module, entryPoint: 'checkColor' },
      })
      const size = 16 * (samples.length + 2 + 512)
      const uniforms = device.createBuffer({ size: globalsLength * 4, usage: B.UNIFORM | B.COPY_DST })
      const out = device.createBuffer({ size, usage: B.STORAGE | B.COPY_SRC })
      const result = device.createBuffer({ size, usage: B.COPY_DST | B.MAP_READ })
      const partner = device.createTexture({
        size: [1, 1],
        format: 'rgba16float',
        usage: T.TEXTURE_BINDING | T.COPY_DST,
      })
      device.queue.writeTexture(
        { texture: partner },
        new Uint16Array([0x3800, 0x3c00, 0x4000, 0]),
        {},
        [1, 1],
      )
      const group = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: uniforms } },
          { binding: 2, resource: device.createSampler({ minFilter: 'linear', magFilter: 'linear' }) },
          { binding: 10, resource: partner.createView() },
          { binding: 19, resource: { buffer: out } },
        ],
      })
      const values = async (edits, preview, subpass) => {
        audit.log.uniforms.length = 0
        renderer.gradePreview = preview
        renderer.render(output, rig, sim, { ...s, ...edits }, 0)
        const data = audit.log.uniforms.find((u) => u.length === globalsLength)
        if (typeof subpass === 'number') {
          globalSpan(data, 'eye')[3] = subpass
          globalSpan(data, 'breeze').set([1.21, 0.7, 0.64, 2.26])
          globalSpan(data, 'cycle')[0] = 0.84
          globalSpan(data, 'forest')[3] = 1.73
          globalSpan(data, 'physics')[1] = 0.72
          globalSpan(data, 'flex').set([1.2, 0.67])
        } else if (subpass === 'B') {
          globalSpan(data, 'reveal').set([2, 1, 0, 0])
          // A single faucet. Only the falling sheet borrows the partner's light.
          globalSpan(data, 'revealWeights').fill(0)
          globalSpan(data, 'revealWeights')[4] = 1
        } else if (subpass) {
          // Scatter a 16x16 pass to one of four 32x32 residue classes.
          const [u, v] = subpass
          for (const [key, nums] of [
            ['screen', [32, 32]],
            ['sampling', [0.5]],
            ['photoUV', [1, 1, (0.5 - u) / 32, (0.5 - v) / 32]],
          ]) {
            const loc = globalSpan(data, key)
            loc.set(nums)
          }
        }
        device.queue.writeBuffer(uniforms, 0, data)
        const cmd = device.createCommandEncoder()
        const pass = cmd.beginComputePass()
        pass.setPipeline(pipeline)
        pass.setBindGroup(0, group)
        pass.dispatchWorkgroups(1)
        pass.end()
        cmd.copyBufferToBuffer(out, 0, result, 0, size)
        device.queue.submit([cmd.finish()])
        await result.mapAsync(MapMode.READ)
        const pixels = new Float32Array(result.getMappedRange()).slice()
        result.unmap()
        assert.ok(pixels.every(Number.isFinite))
        for (const [i, [rgba]] of samples.entries()) assert.equal(pixels[i * 4 + 3], Math.fround(rgba[3]))
        return Array.from(
          { length: edits.paletteIndexed ? size / 16 : typeof subpass === 'number' ? 13 : 10 },
          (_, i) => Array.from(pixels.slice(i * 4, i * 4 + 4)),
        )
      }
      // The post mask follows each material once before translucent blending.
      // Compare the canopy's analytic speed with a symmetric finite difference.
      const patch = {
        bloom: 42,
        maskBloom: 75,
        gradeDry: 60,
        gradeWetSoft: 15,
        gradeSlow: 2,
        gradeSpeedSoft: 1,
      }
      for (const t of [0, 0.35, 2.21, 7.4, 11.55]) {
        const h = 0.001
        const before = (await values(patch, undefined, t - h))[10]
        const current = await values(patch, undefined, t)
        const after = (await values(patch, undefined, t + h))[10]
        const speed = Math.hypot(...[0, 1, 2].map((i) => (after[i] - before[i]) / (2 * h)))
        assert.ok(Math.abs(speed - current[10][3]) < 0.0015, t + ' ' + speed + ' ' + current[10][3])
        assert.deepEqual(current[11], [1, 0, 0.5, 0])
        assert.deepEqual(current[12], [0.5, 0, 0, Math.fround(0.621)])
      }
      assert.deepEqual((await values({ ...patch, gradeInvert: true }, undefined, 1))[11], [0, 1, 0.5, 1])
      assert.deepEqual((await values({ ...patch, maskBloom: 0 }, undefined, 1))[11], [1, 1, 1, 1])
      for (const paletteWeave of m.inkWeaves) {
        const indexed = {
          ...s,
          ...m.paintStudies[2].patch,
          paletteWeave,
          paletteDither: 0,
          palettePitch: 1,
          paletteStartB: 77,
          paletteEndB: 28,
          palettePhaseA: 92.5,
          palettePhaseB: 73.9,
          palettePhaseC: 25.5,
          paletteSteps: 256,
          paletteSlew: 98,
          paletteFoldC: true,
        }
        const pixels = await values(indexed)
        const ranges = m.inkRanges(indexed, renderer.inkTurns)
        const codes = m.inkStrip(indexed, renderer.inkTurns)
        const threshold = (pixels, x, y) => pixels[10 + y * 16 + x][3]
        const srgb = (v) => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))
        for (let i = 0; i < 256; i++) {
          const pair = m.inkPair(ranges, i)
          for (let j = 0; j < 3; j++) close(pixels[i + 10][j], pair[j])
          const swatch = codes[i]
          // float32 uniforms versus double-precision stops may straddle
          // rounding at the final 8-bit display code.
          for (let j = 0; j < 3; j++) {
            const expected = (swatch >> ((2 - j) * 8)) & 255
            assert.ok(Math.abs(srgb(pixels[266 + i][j]) - expected) <= 1, paletteWeave + ' ' + i + '/' + j)
          }
          assert.ok(pixels[10 + i][3] > 0 && pixels[10 + i][3] < 1)
        }
        if (paletteWeave === 'Bayer') assert.equal(new Set(pixels.slice(10, 266).map((v) => v[3])).size, 16)
        for (const ox of [0, 1])
          for (const oy of [0, 1]) {
            const part = await values(indexed, undefined, [ox, oy])
            for (let y = 0; y < 8; y++)
              for (let x = 0; x < 8; x++) {
                close(threshold(part, x, y), threshold(pixels, x * 2 + ox, y * 2 + oy))
              }
          }
      }
      const original = samples.map(([rgba]) => rgba.map(Math.fround))
      for (const settings of [
        {},
        { ...patch, gradeBypass: true },
        { ...patch, gradeMix: 0 },
        { ...patch, ...m.zonePatch('Blend', 'none') },
      ]) {
        assert.deepEqual((await values(settings)).slice(0, 8), original)
      }
      assert.deepEqual((await values(patch, { kind: 'original' })).slice(0, 8), original)
      const joined = await values({}, undefined, 'B')
      assert.deepEqual(joined[3], [0.5, 1, 2, original[3][3]])
      assert.deepEqual(joined[2], original[2])

      assert.deepEqual((await values({ zoneStoneBrightness: 3 }))[9], [65504, -65504, 2, 4.5])
      const black = { ...m.readPalette('#000, #000'), paletteAmount: 100 }
      const noDetail = await values({ ...black, paletteDetail: 0 })
      assert.deepEqual(noDetail[1].slice(0, 3), [0, 0, 0])
      const fullDetail = await values({ ...black, paletteDetail: 100 })
      for (const v of fullDetail[1].slice(0, 3)) close(v, 0.2126)
      const reds = { eq1Center: 0, eq1Saturation: -100 }
      const mono = await values(reds)
      for (const v of mono[1].slice(0, 3)) close(v, 0.2126)
      assert.deepEqual(mono[5], original[5])
      assert.deepEqual(mono[2], original[2], 'zero chroma never enters the red band')
      // The CPU response trace and shader must agree across the red seam.
      for (const [center, width, q, feather] of [
        [342, 60, 2, 90],
        [19, 50, 0.1, 53],
        [359.7, 2, 8, 100],
        [1.1, 2, 4, 0],
      ]) {
        const ramp = {
          eq1Center: center,
          eq1Width: width,
          eq1Q: q,
          eq1Feather: feather,
          eq1Brightness: 1,
        }
        const sample = await values(ramp)
        close(sample[1][0], 2 ** m.bandWeight(ramp, 1, 0), 0.00025)
      }
      const tinted = await values({ neutralTint: 100, neutralHue: 120 })
      close(tinted[2][1], 0.375 / 0.7152)
      const overlap = await values({ eq1Center: 0, eq2Center: 0, eq2Shift: 60, eq1Shift: 60 })
      close(overlap[1][1], 0.2126 / 0.7152)
      const inspect = { kind: 'band', band: 1 }
      const activeMask = await values(reds, inspect)
      const held = await values({ ...reds, zoneStoneEq: 0 }, inspect)
      assert.ok(activeMask[1][0] > 1 && held[1][0] < 0.1)
      assert.deepEqual(activeMask[3], held[3])
      const half = await values({ ...reds, zoneStoneEq: 50 })
      assert.ok(half[1][0] > mono[1][0] && half[1][0] < 1)
      const mix = await values({ ...reds, gradeMix: 50, zoneStoneBlend: 50 })
      close(mix[1][0], 0.75 + 0.25 * 0.2126)
      const fast = await values({ ...reds, gradeSlow: 5, gradeSpeedSoft: 2, gradeDry: 80, gradeFloor: 1 })
      assert.deepEqual(fast[1], original[1])
      close(fast[3][0], 0.2126)
      close(fast[4][0], 0.5 * (1 + 0.2126))
      close(fast[8][3], 1)
      const inverse = await values({ ...reds, gradeSlow: 5, gradeInvert: true })
      assert.deepEqual(inverse[3], original[3])
      close(inverse[8][3], 0)
      const gradient = await values({
        ...m.palettePatch(4, '#f00'),
        palette4Position: 50,
        paletteDetail: 0,
        paletteAmount: 100,
        paletteAxis: 'Speed',
        gradeFast: 16,
        zoneSkyBlend: 0,
      })
      assert.deepEqual(gradient[0], original[0])
      assert.deepEqual(gradient[8].slice(0, 3), [1, 0, 0])
      assert.deepEqual(gradient[3].slice(0, 3), [1, 0, 0])

      // A 50% red/green ramp must land at half linear energy in both
      // channels, matching sRGB #BCBC00 on the editor's preview strip.
      const duo = await values(m.readPalette('#f00, #0f0'))
      close(duo[8][0], 0.5)
      close(duo[8][1], 0.5)
      close(duo[8][2], 0)
      const primaries = await values({
        ...m.readPalette('#f00 0%, #0f0 33.333333%, #00f 66.666667%, #f00 100%'),
        paletteAmount: 100,
        paletteAxis: 'Hue',
        paletteDetail: 0,
      })
      for (const id of [1, 5, 6]) for (const i of [0, 1, 2]) close(primaries[id][i], original[id][i])
      // Feather covers the first half metre above a surface. The next
      // tagged water layer shares its hue but lies outside the window.
      const gate = await values({ ...reds, gradeCeiling: 1.5, gradeHeightSoft: 1 })
      close(gate[1][0], (1 + 0.2126) * 0.5)
      close(gate[4][0], 0.2126)
      assert.deepEqual(gate[3], original[3])
      const exclude = await values({ ...reds, gradeDry: 90, gradeWetSoft: 10 })
      // This sample sits on the edge of the feather, where rounding may leave a trace.
      for (const i of [0, 1, 2, 3]) close(exclude[1][i], original[1][i], 1e-6)
      close(exclude[3][0], 0.2126)
      partner.destroy()
      const saved = { GPUBufferUsage: globalThis.GPUBufferUsage, GPUMapMode: globalThis.GPUMapMode }
      Object.assign(globalThis, { GPUBufferUsage: B, GPUMapMode: MapMode })
      const scope = new m.ColorScope(device)
      try {
        const image = device.createTexture({
          size: [2, 1],
          format: 'rgba16float',
          usage: T.TEXTURE_BINDING | T.COPY_DST,
        })
        device.queue.writeTexture(
          { texture: image },
          new Uint16Array([0x4000, 0, 0, 0, 0x3800, 0x3800, 0x3800, 0]),
          {},
          [2, 1],
        )
        const reading = await scope.read(image, 8)
        assert.equal(reading.samples, 192 * 112)
        close(reading.neutrals, 0.5)
        close(reading.highlights, 0.5)
        assert.equal(reading.hues[0], reading.samples / 2)
        assert.equal(
          reading.light.reduce((a, b) => a + b),
          reading.samples,
        )
        // Both scene luminances (.425 and .5) land in the same bucket.
        // Their peak-normalized linear average (.75,.25,.25) fills empty bins.
        assert.deepEqual(reading.swatches, Array(5).fill('#e18989'))
        scope.invalidate()
        device.queue.writeTexture(
          { texture: image },
          new Uint16Array([0x4400, 0, 0, 0, 0x3800, 0x3800, 0x3800, 0]),
          {},
          [2, 1],
        )
        const split = await scope.read(image, 8)
        assert.ok(split.swatches.includes('#ff0000'))
        assert.ok(split.swatches.includes('#bcbcbc'))
        image.destroy()
      } finally {
        scope.destroy()
        Object.assign(globalThis, saved)
      }
    } finally {
      renderer.destroy()
      output.destroy()
      maps.destroy()
      device.destroy()
    }
  })
}

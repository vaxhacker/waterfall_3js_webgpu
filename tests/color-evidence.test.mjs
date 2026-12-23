// CASCADE_DAWN=... CASCADE_COLOR_EVIDENCE=.cache/color.json node --test tests/color-evidence.test.mjs
// A setting can reach the uniform buffer yet have no effect on light.
// Change exactly one key at a time and read both scene and printed RGB.
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { Color, SRGBColorSpace } from 'three'
import { globalsLength, m, setup } from './gpu-commands.mjs'

const tintKeys = Object.keys(m.defaults).filter((key) => key.startsWith('tint'))
const keys = [...m.gradeKeys, ...tintKeys]
const neutral = Object.fromEntries(keys.map((key) => [key, m.defaults[key]]))
const bypass = { gradeBypass: true }
const noGrade = { gradeMix: 0 }
const noEQ = { eqMix: 0 }
const noPalette = { paletteAmount: 0 }
const palette = { paletteAmount: 100 }
const sheet = { zoneSheetBrightness: -2 }
const band = { eq1Brightness: 2 }

// The active context supplies a signal for multipliers, a cutoff for a
// feather, or an enabled stage for its controls. The blocker, when present,
// must make the same edit completely inert. Neither may set the key itself.
function cases() {
  const rows = []
  function add(key, value, context = {}, blocker = bypass) {
    rows.push({ key, value, context, blocker })
  }
  add('gradeMix', 0, band)
  add('gradeBypass', true, band, noGrade)
  add('eqMix', 0, band, noGrade)
  add('neutralCut', 43, { neutralTint: 85 }, noEQ)
  add('neutralHue', 9, { neutralTint: 80 }, noEQ)
  add('neutralBrightness', -2, {}, noEQ)
  add('neutralTint', 80, {}, noEQ)
  for (const [low, high, soft, floor, ceiling, feather] of [
    ['gradeFloor', 'gradeCeiling', 'gradeHeightSoft', 4, 1, 5],
    ['gradeDry', 'gradeWet', 'gradeWetSoft', 80, 40, 45],
    ['gradeSlow', 'gradeFast', 'gradeSpeedSoft', 5, 2, 9],
  ]) {
    add(low, floor, palette, noGrade)
    add(high, ceiling, palette, noGrade)
    add(soft, feather, { ...palette, [low]: floor }, noGrade)
  }
  add('gradeInvert', true, { ...palette, gradeSlow: 5 }, noGrade)
  for (const zone of m.zones) {
    const prefix = `zone${zone}`
    const blocked = { [`${prefix}Crayon`]: 0 }
    const painted = { [`${prefix}Crayon`]: 80 }
    add(`${prefix}Blend`, 0, palette, noGrade)
    add(`${prefix}Eq`, 0, band, noEQ)
    add(`${prefix}Palette`, 0, palette, noPalette)
    add(`${prefix}Brightness`, -2, {}, null)
    add(`${prefix}Saturation`, -100, {}, null)
    add(`${prefix}Shift`, 120, {}, null)
    add(`${prefix}Crayon`, 80, {}, null)
    add(`${prefix}CrayonHue`, 14, painted, blocked)
    add(`${prefix}CrayonSaturation`, 0, painted, blocked)
    add(`${prefix}CrayonLightness`, 19, painted, blocked)
  }
  for (const i of m.bands) {
    const prefix = `eq${i}`
    const active = { [`${prefix}Brightness`]: 2 }
    const blocked = { [`${prefix}Bypass`]: true }
    add(`${prefix}Shift`, 120, {}, blocked)
    add(`${prefix}Brightness`, 2, {}, blocked)
    add(`${prefix}Saturation`, -100, {}, blocked)
    add(`${prefix}Vibrance`, -100, {}, blocked)
    add(`${prefix}Center`, (neutral[`${prefix}Center`] + 120) % 360, active, blocked)
    add(`${prefix}Width`, 210, active, blocked)
    add(`${prefix}Q`, 7, active, blocked)
    add(`${prefix}Feather`, 15, active, blocked)
    add(`${prefix}Amount`, 0, active, blocked)
    add(`${prefix}Bypass`, true, active, noEQ)
    const other = i === 1 ? 5 : 1
    add(`${prefix}Solo`, true, { ...active, [`eq${other}Brightness`]: -2 }, noEQ)
  }
  add('paletteAmount', 100, {}, m.zonePatch('Palette', 'none'))
  add('paletteContrast', 3, palette, noPalette)
  add('palettePivot', 26, palette, noPalette)
  add('paletteDetail', 0, palette, noPalette)
  add('paletteNeutral', 0, palette, noPalette)
  add('paletteAxis', 'Wetness', palette, noPalette)
  add('paletteReverse', true, palette, noPalette)
  for (const i of m.stops) {
    const prefix = `palette${i}`
    const interior = i !== 1 && i !== 5
    const active = { ...palette, paletteDetail: 0 }
    const blocked = interior ? { [`${prefix}Omit`]: true } : noPalette
    if (interior) add(`${prefix}Omit`, true, active, noPalette)
    add(`${prefix}Position`, neutral[`${prefix}Position`] + (i <= 3 ? 19 : -19), active, blocked)
    add(`${prefix}Hue`, (neutral[`${prefix}Hue`] + 120) % 360, active, blocked)
    add(`${prefix}Saturation`, 0, active, blocked)
    add(`${prefix}Lightness`, i <= 3 ? 85 : 15, active, blocked)
  }
  const indexed = { ...palette, paletteIndexed: 100 }
  const flat = { paletteIndexed: 0 }
  const ink = { ...indexed, paletteSteps: 8, palettePhaseA: 37 }
  add('paletteIndexed', 100, { ...palette, paletteSteps: 8 }, noPalette)
  add('paletteSteps', 8, indexed, flat)
  add('paletteSync', true, ink, flat)
  add('paletteWeave', 'Stipple', ink, flat)
  add('palettePitch', 5, ink, flat)
  add('paletteDither', 0, ink, flat)
  add('paletteSlew', 0, ink, flat)
  for (const lane of m.inkLanes) {
    // B and C have coincident endpoints at rest. Open the lane under test
    // and leave every other lane inactive so precedence cannot mask it.
    const active = {
      ...indexed,
      paletteStartA: 0,
      paletteEndA: 0,
      [`paletteStart${lane}`]: 7,
      [`paletteEnd${lane}`]: 92,
      [`palettePhase${lane}`]: 31,
    }
    for (const [field, value] of Object.entries({ Start: 49, End: 53, Speed: -0.47, Phase: 60, Fold: true })) {
      const key = `palette${field}${lane}`
      const context = { ...active }
      delete context[key]
      // At default, C starts at 100% and B ends at 0%. Their opposite
      // endpoint still yields a different interval once the edit is made.
      add(key, value, context, flat)
    }
  }
  add('toneMix', 100)
  for (const key of m.printKeys) {
    if (key !== 'toneMix') add(key, m.gradeControls[key][2], { toneMix: 100 }, { toneMix: 0 })
  }
  for (const amount of tintKeys.filter((key) => key.endsWith('Amount'))) {
    const prefix = amount.slice(0, -'Amount'.length)
    const active = { [amount]: 80 }
    const blocked = { [amount]: 0 }
    add(amount, 80, {}, null) // Tints survive Color bypass by design.
    add(`${prefix}Hue`, (neutral[`${prefix}Hue`] + 145) % 360, active, blocked)
    add(`${prefix}Saturation`, 0, active, blocked)
    add(`${prefix}Lightness`, 12, active, blocked)
  }
  return rows
}

const trials = cases()
test('Each Color setting has one isolated, valid RGB experiment', () => {
  assert.deepEqual(trials.map((row) => row.key).sort(), [...keys].sort())
  for (const { key, value, context, blocker } of trials) {
    assert.ok(!Object.hasOwn(context, key) && !Object.hasOwn(blocker ?? {}, key), key)
    assert.notEqual(value, neutral[key], key)
    const state = m.validateSettings({ ...m.defaults, ...context, [key]: value })
    assert.equal(state[key], value, key)
  }
})

// Use the same color chart in every zone to distinguish a spatial leak
// from a narrow hue band. Vary wetness, altitude and local speed separately.
function makeChart() {
  const colors = [0, 0.003, 0.018, 0.05, 0.18, 0.5, 0.95, 3, 25].map((v) => [v, v, v])
  colors.push([0.2, 0.17, 0.19], [0.29, 0.23, 0.17], [0.65, 0.87, 0.96], [1, 0, 0], [0, 1, 0], [0, 0, 1])
  for (let h = 0; h < 24; h++) {
    const rgb = new Color().setHSL(h / 24, 0.64, 0.56, SRGBColorSpace).toArray()
    for (const gain of [0.055, 0.35, 1, 6]) colors.push(rgb.map((v) => v * gain))
  }
  const rows = []
  for (const z of m.zones.keys()) {
    for (const [i, rgb] of colors.entries()) {
      // Include both coverage and opaque object tags in alpha.
      rows.push(...rgb, i % 2 ? 0.375 : 103, [-8, 0, 2, 6.5, 24][i % 5], (i % 7) / 6, (i % 11) * 1.5, z)
    }
  }
  return { data: new Float32Array(rows), perZone: colors.length, count: rows.length / 8 }
}

// finish() owns the print stage, but the renderer trims material grading
// from its shader. Include a graded material pass, then let the production
// compiler select just the declarations the measurement needs from both.
function colorProbe(device, pipelines) {
  const code = pipelines.output.fragment.module.code
  const start = code.search(/c\s*\*=\s*g\.film\.y/)
  const end = code.search(/c\s*=\s*paper\.base\s*;/)
  assert.ok(start >= 0 && end > start, 'Update the Color probe to match the print stage of finish()')
  const probe = `
    struct Swatch { light:vec4f, properties:vec4f }
    @group(0) @binding(18) var<storage,read> chart:array<Swatch>;
    @group(0) @binding(19) var<storage,read_write> samples:array<Swatch>;
    @compute @workgroup_size(64)
    fn measureColor(@builtin(global_invocation_id) id:vec3u) {
      let i=id.x;
      if (i>=arrayLength(&chart)) {return;}
      let point=chart[i];
      let props=point.properties;
      let zone=u32(props.w);
      let pixel=vec2f(f32(i%32u),f32(i/32u))+.5;
      // One representative source per material. Props here is fire emission.
      var source=g.waterGrade;
      switch zone {
        case Z_SKY:{source=g.skyTintGrade;}
        case Z_STONE:{source=g.stoneGrade;}
        case Z_PLANTS:{source=g.plantGrade;}
        case Z_PROPS:{source=g.fireGrade;}
        default:{}
      }
      let input=vec4f(gradeTarget(point.light.rgb,source),point.light.a);
      let scene=gradeSample(input,zone,props.x,props.y,props.z,pixel).color;
      var c=scene.rgb;
      ${code.slice(start, end)}
      samples[i]=Swatch(scene,vec4f(paper.base,1.));
    }`
  return new m.ShaderSource(device, 'Color measurements', pipelines.flame.fragment.module.code, code, probe)
    .module('measureColor')
}

test('The Color probe includes material grading and print even when pipelines are trimmed', () => {
  const { renderer, device, output, maps } = setup()
  try {
    const { code } = colorProbe(device, renderer.p)
    for (const name of ['Z_SKY', 'Z_STONE', 'Z_PLANTS', 'Z_PROPS', 'gradeTarget', 'gradeSample', 'developPrint']) {
      assert.equal(code.match(new RegExp(`(?:const|fn)\\s+${name}\\b`, 'g'))?.length, 1, name)
    }
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
})

async function instrument(device, globals, chart, fixture) {
  const { GPUBufferUsage: B, GPUTextureUsage: T, GPUMapMode } = globals
  const { s, renderer, output, rig, sim, device: audit } = fixture
  const module = colorProbe(device, renderer.p)
  const info = await module.getCompilationInfo()
  assert.deepEqual(
    info.messages.filter((message) => message.type === 'error').map((message) => message.message),
    [],
  )
  const pipeline = await device.createComputePipelineAsync({
    layout: 'auto',
    compute: { module, entryPoint: 'measureColor' },
  })
  const size = chart.data.byteLength
  const uniforms = device.createBuffer({ size: globalsLength * 4, usage: B.UNIFORM | B.COPY_DST })
  const inputs = device.createBuffer({ size, usage: B.STORAGE | B.COPY_DST })
  const results = device.createBuffer({ size, usage: B.STORAGE | B.COPY_SRC })
  const readback = device.createBuffer({ size, usage: B.COPY_DST | B.MAP_READ })
  const partner = device.createTexture({ size: [1, 1], format: 'rgba16float', usage: T.TEXTURE_BINDING })
  const group = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [
      { binding: 0, resource: { buffer: uniforms } },
      { binding: 2, resource: device.createSampler({ minFilter: 'linear', magFilter: 'linear' }) },
      { binding: 10, resource: partner.createView() },
      { binding: 18, resource: { buffer: inputs } },
      { binding: 19, resource: { buffer: results } },
    ],
  })
  device.queue.writeBuffer(inputs, 0, chart.data)
  const cache = new Map()
  return async (patch = {}) => {
    const id = JSON.stringify(patch)
    if (cache.has(id)) return cache.get(id)
    // Rewind the integration clock for each independent experiment. Without
    // this step, rate and beat sync affect only the *next* moving frame.
    renderer.optics.reset()
    sim.time = 0.613
    audit.log.uniforms.length = 0
    renderer.render(output, rig, sim, { ...s, ...patch }, 0)
    const frame = audit.log.uniforms.find((u) => u.length === globalsLength)
    device.queue.writeBuffer(uniforms, 0, frame)
    const encoder = device.createCommandEncoder()
    const pass = encoder.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(0, group)
    pass.dispatchWorkgroups(Math.ceil(chart.count / 64))
    pass.end()
    encoder.copyBufferToBuffer(results, 0, readback, 0, size)
    device.queue.submit([encoder.finish()])
    await readback.mapAsync(GPUMapMode.READ)
    const pixels = new Float32Array(readback.getMappedRange()).slice()
    readback.unmap()
    assert.ok(pixels.every(Number.isFinite), id)
    for (let i = 0; i < pixels.length; i += 8) {
      assert.equal(pixels[i + 3], chart.data[i + 3], `Material tag or alpha changed in ${id}`)
      assert.equal(pixels[i + 7], 1, `Missing result in ${id}`)
    }
    cache.set(id, pixels)
    return pixels
  }
}

function difference(chart, a, b) {
  const code = (x) => Math.round(255 * Math.max(0, Math.min(1, x)))
  let changed = 0
  let strong = 0
  let peak = 0
  let scenePeak = 0
  let printPeak = 0
  let sum = 0
  const zones = new Set()
  for (let i = 0; i < a.length; i += 8) {
    let distance = 0
    for (let j = i; j < i + 3; j++) {
      scenePeak = Math.max(scenePeak, Math.abs(b[j] - a[j]))
      printPeak = Math.max(printPeak, Math.abs(b[j + 4] - a[j + 4]))
      const delta = Math.abs(code(b[j + 4]) - code(a[j + 4]))
      distance = Math.max(distance, delta)
      sum += delta
    }
    if (distance > 0) {
      changed++
      zones.add(m.zones[Math.floor(i / (8 * chart.perZone))])
    }
    if (distance >= 8) strong++
    peak = Math.max(peak, distance)
  }
  return {
    changed,
    strong,
    peak,
    mean: +(sum / (3 * chart.count)).toFixed(4),
    scenePeak,
    printPeak,
    zones: [...zones],
  }
}

// A fully weighted absolute route replaces the edited value. A routed
// macro keeps its captured endpoint when the edited pivot moves.
async function mappingEvidence(chart, render, base) {
  const key = 'zoneSheetBrightness'
  const route = (target, min, max) =>
    m.editMapping(base, { key: target, bit: 16, amount: 1, range: { min, max, curve: 1, scale: 1 } })
  const direct = m.validateSettings({ ...base, ...route(key, -2, 2) })
  const macroMap = m.macros(base).map((slot, index) => ({
    ...slot,
    targets: index ? [] : [m.makeTarget(base, 'macro1', key, 0.25)],
  }))
  const master = m.validateSettings({ ...base, macroMap, ...route('macro1', 0, 100) })
  const edit = async (s, signal) => {
    const next = m.retune(s, m.applyPatch(s, sheet), 0, signal)
    const [before, after] = [s, next].map((state) => m.modulate(state, 0, signal)[key])
    const rgb = difference(chart, await render({ [key]: before }), await render({ [key]: after }))
    return { signal, before, after, rgb }
  }
  const mapped = {
    manual: await edit(base, 0.5),
    absolute: await edit(direct, 0.5),
    macroEnd: await edit(master, 1),
    macroCenter: await edit(master, 0.5),
  }
  assert.ok(mapped.manual.rgb.strong > 0)
  assert.equal(mapped.absolute.rgb.changed, 0)
  assert.equal(mapped.macroEnd.rgb.changed, 0)
  assert.deepEqual(mapped.macroCenter.rgb, mapped.manual.rgb)
  return mapped
}

function gpuTest(name, check) {
  const skip = process.env.CASCADE_DAWN
    ? false
    : 'Set CASCADE_DAWN to a local Dawn binding for RGB measurements'
  test(name, { skip }, async (t) => {
    const { create, globals } = createRequire(import.meta.url)(resolve(process.env.CASCADE_DAWN))
    const gpu = create([])
    const adapter = await gpu.requestAdapter()
    assert.ok(adapter, 'Dawn could not find a WebGPU adapter')
    const device = await adapter.requestDevice()
    const errors = []
    device.addEventListener('uncapturederror', ({ error }) => errors.push(error.message))
    const fixture = setup({ ...neutral, shadows: false, reflection: 0, hdr: false, tempo: 120 })
    try {
      await check({ t, adapter, device, fixture, globals })
      assert.deepEqual(errors, [])
    } finally {
      fixture.renderer.destroy()
      fixture.output.destroy()
      fixture.maps.destroy()
      device.destroy()
    }
  })
}

// The two depth-writing props use custom fragment results. When a spatial
// effect follows the mask the fourth output must be present on both paths.
// A missing output invalidates the entire frame including unrelated edits.
gpuTest('Follow mask compiles with both fire and suspended lenses', async ({ device, fixture }) => {
  const p = fixture.renderer.p
  const failures = []
  for (const subject of [p.flame, p.sphere]) {
    const spec = p.shaped(subject)
    assert.equal(spec.fragment.targets[3].format, 'r8unorm')
    const module = device.createShaderModule({ code: spec.fragment.module.code })
    try {
      await device.createRenderPipelineAsync({
        label: spec.label,
        layout: 'auto',
        vertex: { ...spec.vertex, module },
        fragment: { ...spec.fragment, module },
        depthStencil: spec.depthStencil,
      })
    } catch (error) {
      failures.push({ stage: spec.fragment.entryPoint, message: error.message })
    }
  }
  assert.deepEqual(failures, [])
})

gpuTest(
  'The rendering shader changes RGB for every enabled Color setting and isolates inactive edits',
  async ({ t, adapter, device, fixture, globals }) => {
    const chart = makeChart()
    const render = await instrument(device, globals, chart, fixture)
    const compare = async (base, patch) =>
      difference(chart, await render(base), await render({ ...base, ...patch }))
    const controls = {}
    for (const row of trials) {
      const { key, value, context, blocker } = row
      const patch = { [key]: value }
      const idle = await compare({}, patch)
      const active = await compare(context, patch)
      const blocked = blocker && (await compare({ ...context, ...blocker }, patch))
      controls[key] = { value, context, blocker, idle, active, blocked }
    }
    const idle = trials.filter(({ key }) => !controls[key].idle.changed)
    const silent = trials.filter(({ key }) => !controls[key].active.strong)
    const leaked = trials.filter(
      ({ key }) => controls[key].blocked?.printPeak || controls[key].blocked?.scenePeak,
    )
    const summary = {
      total: trials.length,
      changedAlone: trials.length - idle.length,
      changedInContext: trials.length - silent.length,
      blockedEdits: trials.filter((row) => row.blocker).length,
      leaked: leaked.length,
    }
    t.diagnostic(JSON.stringify(summary))
    const mapped = await mappingEvidence(chart, render, fixture.s)
    const path = process.env.CASCADE_COLOR_EVIDENCE
    if (path)
      await writeFile(
        path,
        `${JSON.stringify(
          {
            adapter: adapter.info.description,
            samples: chart.count,
            samplesPerZone: chart.perZone,
            summary,
            mapped,
            controls,
          },
          null,
          2,
        )}\n`,
      )
    assert.deepEqual(
      silent.map((row) => row.key),
      [],
      'No RGB channel changed by at least 8 of 255 in the active context',
    )
    assert.deepEqual(
      leaked.map((row) => row.key),
      [],
      'An inactive setting changed scene or printed RGB',
    )
    for (const { key, context } of trials) {
      const { active, idle } = controls[key]
      assert.equal(!!idle.changed, !Object.keys(context).length, `${key} standalone effect changed`)
      const zone = m.zones.find((z) => key.startsWith(`zone${z}`))
      if (zone) assert.deepEqual(active.zones, [zone], `${key} leaked to another material`)
      if (m.isPrintKey(key)) assert.equal(active.scenePeak, 0, `${key} modified the pre-film meter`)
    }
    // A saved full-range inversion, zero send, and master bypass must
    // never suppress a new local edit. Verify RGB on each material.
    for (const zone of m.zones) {
      const limit = { gradeInvert: true, gradeMix: 0, gradeBypass: true, [`zone${zone}Blend`]: 0 }
      for (const base of [limit, { ...palette, paletteDetail: 0 }]) {
        for (const patch of [{ [`zone${zone}Crayon`]: 80 }, { [`zone${zone}Brightness`]: -2 }]) {
          const delta = await compare(base, patch)
          assert.deepEqual(delta.zones, [zone])
          assert.ok(delta.strong > 0)
        }
      }
    }
    const inverted = { gradeInvert: true }
    assert.equal((await compare(inverted, band)).changed, 0)
    assert.ok((await compare(inverted, { toneMix: 100 })).changed > 0)
    assert.ok((await compare(bypass, { tintShadowsAmount: 80 })).changed > 0)
  },
)

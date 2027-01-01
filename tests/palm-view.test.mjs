import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { nativeGpu } from './native-gpu.mjs'
import { withParts } from './wgsl-parts.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { findGround, growPalms, standPalms } from './packages/waterfall-core/src/gpu/palm-sites'
      export { palmForms } from './packages/waterfall-core/src/gpu/palm-kinds'
      export { prepare } from './packages/waterfall-core/src/gpu/preparation'
      export { rootedPatches } from './packages/waterfall-core/src/gpu/planting'
      export { bendSpace } from './packages/waterfall-core/src/sim/bent-space'
      export { CameraRig } from './packages/waterfall-core/src/sim/camera'
      export { distortions, spaces } from './packages/waterfall-core/src/sim/setting-options'
      export { openFalls } from './packages/waterfall-core/src/sim/rock-seat'
      export { inPicture } from './packages/waterfall-core/src/sim/scene-crop'
      export { defaults, draftFrame, preset, presets } from './packages/waterfall-core/src/sim/settings'
      export { palmLooks } from './packages/waterfall-core/src/ui/frondz-settings'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { findGround, growPalms, standPalms, palmForms, prepare, rootedPatches, bendSpace, CameraRig, distortions, spaces, openFalls, inPicture,
  defaults, draftFrame, preset, presets, palmLooks } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

/** The share of the falls behind the crowns when a scene opens, along the path
 * of the water that the boulders use, and with the lens of the scene. */
function hidden(s, palms, falls) {
  // Both cameras read the same motionless frame. Setting up this view
  // should not need two more full copies of the scene for every look.
  const still = Object.assign(draftFrame(s), { intro: 0, breath: 0 })
  return [16 / 9, 9 / 19.5].map((aspect) => {
    const rig = new CameraRig(), { camera } = rig
    rig.frame(s)
    rig.update(aspect, s.fov, 0, still)
    camera.updateMatrixWorld()
    const seen = (place) => {
      const at = inPicture(camera, ...place)
      return at && { x: (2 * at.x - 1) * aspect, y: 1 - 2 * at.y, far: camera.position.distanceTo({ x: place[0], y: place[1], z: place[2] }) }
    }
    const crowns = palms.flatMap(({ kind, x, y, z, lean, height }) => {
      const wide = .62 * palmForms[kind].frond * s.palmReach * s.palmHeight
      const at = seen(bendSpace(s, [x + lean[0] * height, y + height + .1 * wide, z + lean[1] * height]))
      return at ? { ...at, wide: camera.projectionMatrix.elements[5] * wide / at.far } : []
    })
    const water = falls.map(seen).filter((at) => at && Math.abs(at.x) < aspect && Math.abs(at.y) < 1)
    return water.filter((at) => crowns.some((crown) => crown.far < at.far && Math.hypot(at.x - crown.x, (at.y - crown.y) / .75) < crown.wide)).length / (water.length || 1)
  })
}
const parts = 4, looks = Object.entries(palmLooks)
for (let part = 0; part < parts; part++) test(`no look hides the falls of a scene that opens, part ${part + 1} of ${parts}`, () => {
  const scratch = new Float32Array(19 * 1024 * 1024)
  let found = 0, kept = 0, pairs = 0, over = 0
  for (let i = part; i < presets.length; i += parts) {
    // From under the water the falls are only a glow, and no palm could hide them.
    const scene = preset(i)
    if (scene.diveEnabled && scene.diveHeight < 0) continue
    scene.foliage = false
    const { terrain } = prepare(scene, false, scratch), roots = new Float32Array(32 * 4), path = openFalls(scene)
    const falls = Array.from({ length: 11 }, (_, k) => .045 + .6435 * k).flatMap((y) => path(y).map(({ x, z }) => bendSpace(scene, [x, y, z])))
    rootedPatches(scene, terrain, roots)
    for (const [look, patch] of looks) {
      // Keep a fresh authored scene for each look. A frame here would
      // make fallsSight use the original palm species and mix instead.
      const s = Object.assign(preset(i), { foliage: false }, patch)
      const ground = findGround(s, terrain, roots), stands = standPalms(s, terrain, roots), told = `${presets[i].name} · ${look}`
      const [wide, upright] = hidden(s, growPalms(s, stands), falls)
      assert.ok(Math.max(wide, upright) < .27, `${told}: ${wide} wide, ${upright} upright`)
      pairs++
      if (Math.max(wide, upright) > .2) over++
      assert.ok(stands.every((stand, k) => !stand || JSON.stringify(stand) === JSON.stringify(ground[k])), `${told}: a palm may go, and none moves`)
      found += ground.filter(Boolean).length
      kept += stands.filter(Boolean).length
    }
  }
  assert.ok(over <= .015 * pairs, `${over} of ${pairs} pictures hide more than a fifth`)
  assert.ok(kept > .96 * found, `${kept} of ${found} palms stay`)
})

/** Each way a scene can bend space. */
const bends = [...distortions.map((pattern) => ({ pattern })), ...spaces.map((space) => ({ space }))].map((bend) => (
  { ...defaults, pattern: 'None', space: 'Gorge', amplitude: 1.3, frequency: 1.7, folds: 5, warp: .8, pi: 3.4, ...bend }))
const places = Array.from({ length: 40 }, (_, i) => [((i * 7.31) % 13) - 6.5, (i * 1.93) % 7, ((i * 5.17) % 14) - 7])
test('a bent space keeps the shape it has on a real device', () => {
  const place = [1.7, 2.4, -2.1], shown = {
    Helix: [1.892, 2.4, 1.929], Breathing: [1.901, 2.684, -2.348], Lissajous: [.457, 2.404, -2.48], Kaleidoscope: [1.632, 1.138, -2.015],
    'Ripple tunnel': [1.7, 2.93, -2.1], Origami: [1.7, 2.05, -2.1],
    'Klein bottle': [2.298, 1.836, -2.1], Vortex: [2.135, 2.4, -1.656], 'Möbius strip': [2.464, 1.606, -1.318], Saddle: [1.7, 2.345, -2.1],
  }
  for (const s of bends) assert.deepEqual(bendSpace(s, place).map((value) => Math.round(1000 * value) / 1000), shown[s.pattern] ?? shown[s.space] ?? place)
})
test('a bent space is the one the shader draws', { skip: !process.env.CASCADE_DAWN, timeout: 60000 }, async () => {
  const { globalsLength, setup } = await import('./gpu-commands.mjs')
  // A fold at the waterline depends on the tide, ice and all four liquids.
  // Use the renderer's own uniform block so these inputs travel together.
  const origami = bends.find(s => s.pattern === 'Origami')
  assert.ok(origami)
  const cases = [
    ...bends,
    { ...origami, liquid: 'Magma' },
    { ...origami, liquid: 'Water', liquidB: 'Magma', liquidMix: 35, freeze: 40 },
    { ...origami, liquid: 'Water', liquidC: 'Magma', mixDoseC: 85 },
  ]
  const frames = cases.map(bend => {
    const { renderer, rig, sim, s, device, maps, output } = setup(bend)
    try {
      renderer.render(output, rig, sim, s, 0)
      const frame = device.log.uniforms.find(u => u.length === globalsLength)
      assert.ok(frame)
      return frame
    } finally {
      renderer.destroy()
      output.destroy()
      maps.destroy()
    }
  })

  // Bind each camera once, exactly as in a real frame. This avoids copying
  // the whole Globals struct into private memory for every point. Only
  // positions travel back to the CPU.
  const code = await withParts(`
    @group(0) @binding(5) var<storage, read_write> points: array<vec4f>;

    @compute @workgroup_size(64)
    fn main(@builtin(global_invocation_id) id: vec3u) {
      if (id.x < arrayLength(&points)) {
        points[id.x] = vec4f(warp(points[id.x].xyz), 1.);
      }
    }`, 'common')
  const { gpu, globals } = nativeGpu()
  const { GPUBufferUsage: B, GPUMapMode } = globals
  const device = await (await gpu.requestAdapter()).requestDevice()
  try {
    const module = device.createShaderModule({ code })
    const pipeline = await device.createComputePipelineAsync({ layout: 'auto', compute: { module } })
    const layout = pipeline.getBindGroupLayout(0)
    const upload = (data, usage) => {
      const buffer = device.createBuffer({ size: data.byteLength, usage, mappedAtCreation: true })
      new Float32Array(buffer.getMappedRange()).set(data)
      buffer.unmap()
      return buffer
    }
    const input = new Float32Array(places.flatMap(place => [...place, 1]))
    const size = input.byteLength
    const result = device.createBuffer({ size: cases.length * size, usage: B.MAP_READ | B.COPY_DST })
    const commands = device.createCommandEncoder()
    const pass = commands.beginComputePass()
    pass.setPipeline(pipeline)
    const rows = []
    for (const frame of frames) {
      const scene = upload(frame, B.UNIFORM)
      const points = upload(input, B.STORAGE | B.COPY_SRC)
      const group = device.createBindGroup({
        layout,
        entries: [
          { binding: 0, resource: { buffer: scene } },
          { binding: 5, resource: { buffer: points } },
        ],
      })
      pass.setBindGroup(0, group)
      pass.dispatchWorkgroups(Math.ceil(places.length / 64))
      rows.push(points)
    }
    pass.end()
    for (const [i, row] of rows.entries()) commands.copyBufferToBuffer(row, 0, result, i * size, size)
    device.queue.submit([commands.finish()])
    await result.mapAsync(GPUMapMode.READ)
    const shown = new Float32Array(result.getMappedRange())
    for (const [i, s] of cases.entries()) {
      for (const [k, place] of places.entries()) {
        const start = 4 * (i * places.length + k)
        const at = shown.subarray(start, start + 3)
        const ours = bendSpace(s, place)
        assert.ok(ours.every((value, axis) => Math.abs(value - at[axis]) < 2e-3),
          `${s.pattern} ${s.space} at ${place}: CPU ${ours}, GPU ${at}`)
      }
    }
    result.unmap()
  } finally {
    device.destroy()
  }
})

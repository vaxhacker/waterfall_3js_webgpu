import { build } from 'esbuild'
import assert from 'node:assert/strict'
// Exercise the renderer command path without a browser or a fake shading result.
const { outputFiles } = await build({
  stdin: {
    contents: [
      'renderer/core/stage',
      'renderer/tours/tour-scrub',
      'renderer/capture/photo/photo',
      'simulation/land/rock-slide/slide-levels',
      'lab',
      'simulation/land/rocks/placed-rocks',
      'simulation/land/rocks/rock-shapes',
      'simulation/land/rock-slide/rock-slide',
      'simulation/land/rock-slide/slide-drag',
      'simulation/capture/photo/photo',
      'simulation/capture/photo/photo-png',
      'simulation/capture/photo/photo-proof',
      'simulation/capture/png',
      'renderer/core/reconstruction',
      'simulation/performance/device-budget',
      'simulation/performance/geometry-detail',
      'renderer/performance/scan-detail',
      'renderer/land/rocks/placed-rocks',
      'simulation/camera/scene-size',
      'simulation/performance/auto-fit',
      'simulation/performance/texture-budget',
      'simulation/performance/frame-pacing',
      'renderer/shell/first-device',
      'renderer/shell/mobile-start',
      'renderer/shell/first-device',
      'renderer/land/terrain/preparation',
      'simulation/land/land-parts',
      'renderer/core/materials',
      'renderer/land/reliefs',
      'simulation/land/reliefs',
      'simulation/buildings/ruins/relics',
      'simulation/tours/built-in/meridian',
      'simulation/land/terrain/terrain',
      'renderer/buildings/ruins/relics',
      'interface/buildings/ruins/relics',
      'renderer/objects/solid-instances',
      'renderer/land/terrain/cache',
      'renderer/land/terrain/bank-visibility',
      'renderer/land/terrain/bank-lightmap',
      'renderer/land/terrain/field',
      'renderer/buildings/altar/altar',
      'simulation/buildings/altar/altar',
      'simulation/buildings/altar/altar-glyphs',
      'simulation/land/terrain/terrain',
      'renderer/water/pool/solver',
      'renderer/water/patterns/wet-patterns',
      'simulation/water/patterns/wet-patterns',
      'simulation/water/patterns/wet-studies',
      'simulation/instruments/grains/grain-studies',
      'simulation/plants/branches/branches',
      'simulation/plants/branches/branch-music',
      'simulation/modulation/scene-signals',
      'simulation/sound/sequencer',
      'simulation/modulation/sidechain/sidechain',
      'renderer/objects/props',
      'renderer/buildings/palace',
      'simulation/buildings/palace',
      'interface/buildings/palace',
      'renderer/land/terrain/landscape',
      'simulation/land/terrain/terrain',
      'simulation/tours/tours',
      'simulation/tours/next-tour',
      'simulation/tours/tour-intro',
      'simulation/modulation/music/music-tour',
      'simulation/scenes/random-scene',
      'simulation/tours/transitions/flashes',
      'simulation/tours/built-in/macro-sessions',
      'simulation/modulation/macros/macro-dials',
      'simulation/sound/mixer/effect-chains',
      'simulation/water/falls/nozzle',
      'simulation/air/weather/regional-weather',
      'simulation/air/weather/forecast-cycle',
      'simulation/air/air-motion',
      'simulation/air/weather/weather-input',
      'simulation/modulation/macros/macros',
      'simulation/modulation/macros/macro-presets',
      'renderer/core/renderer',
      'renderer/light/light-grid',
      'renderer/core/vertex-layouts',
      'renderer/core/pipelines',
      'renderer/core/globals',
      'renderer/core/globals-packing',
      'renderer/core/globals-writers',
      'renderer/core/shader-source',
      'renderer/camera/probe/probe',
      'simulation/settings/settings',
      'simulation/scenes/collections',
      'simulation/core/dynamics',
      'simulation/water/droplets/drop-profile',
      'simulation/water/decompression',
      'simulation/water/falls/nappe',
      'simulation/objects/hard-floor',
      'simulation/camera/camera',
      'simulation/scenes/crossfader/crossfader',
      'simulation/tours/transitions/slides',
      'simulation/tours/transitions/transition',
      'simulation/scenes/sharing/config',
      'simulation/core/environment',
      'simulation/performance/performance',
      'simulation/light/neon',
      'simulation/picture/bash/bash-programs',
      'simulation/picture/demo/post-programs',
      'interface/picture/demo/post-study',
      'interface/picture/demo/orbit-raster',
      'simulation/water/water-light',
      'simulation/sky/sun/suns',
      'simulation/sky/veil',
      'interface/sky/sun/suns',
      'simulation/sky/orrery/orrery',
      'simulation/sky/orrery/sky-edit',
      'simulation/sky/orrery/orrery-programs',
      'simulation/water/ripples/ripples',
      'simulation/water/flood/flood-memory',
      'simulation/water/headworks/headworks',
      'simulation/water/headworks/headworks-design',
      'simulation/water/inflow',
      'simulation/water/falls/transit-tube',
      'simulation/water/liquids/liquid-mix',
      'simulation/water/liquids/material-studio',
      'simulation/water/falls/cascade',
      'renderer/sky/static-sky',
      'interface/apps/instrument-catalog',
      'simulation/light/beams/ballast',
      'simulation/light/beams/beam-meter',
      'simulation/sky/moon/moonlight',
      'simulation/camera/scene-crop',
      'interface/sky/moon/moon-optics',
      'interface/sky/moon/moon-guides',
      'interface/controls/press-drag',
      'interface/sky/moon/lunar-disc',
      'simulation/light/beams/color-temperature',
      'simulation/light/beams/lighting',
      'simulation/camera/lens/optics',
      'simulation/picture/color/paint-cycle',
      'simulation/instruments/drums/break-score',
      'simulation/modulation/scene-signals',
      'simulation/picture/color/paint-strip',
      'simulation/picture/color/print-curve',
      'simulation/water/designer/designer',
      'simulation/water/designer/lip-plan',
      'renderer/water/river/lip-rapids',
      'simulation/picture/color/paint-studies',
      'simulation/buildings/halls/liminal',
      'interface/light/beams/lighting',
      'simulation/water/stability',
      'simulation/picture/zones',
      'simulation/picture/zone-effects',
      'simulation/picture/color/color-recipes',
      'renderer/picture/color/color-scope',
      'interface/water/stability',
      'simulation/water/spheres/liquid-forms',
      'simulation/water/droplets/drips',
      'renderer/water/pool/local-reflection',
      'renderer/land/relief',
      'simulation/water/spheres/suspended',
      'simulation/water/spheres/sphere-contacts',
      'simulation/water/river/channel',
      'simulation/water/dye/dye',
      'simulation/water/dye/dye-current',
      'simulation/water/dye/dye-flow',
      'simulation/water/dye/dye-eddies',
      'simulation/modulation/sidechain/sidechain',
      'renderer/water/dye/dye-atlas',
      'interface/water/spheres/suspended',
      'simulation/water/whitewater/whitewater',
      'simulation/fire/thermal',
      'simulation/water/tension/tension',
      'interface/water/tension/tension-model',
      'simulation/camera/lens/lens',
      'simulation/camera/close-focus',
      'simulation/scenes/sharing/share',
      'simulation/math/equations',
      'simulation/settings/recipe',
      'simulation/modulation/modulation',
      'interface/water/water-light',
    ]
      .map((k) => 'export * from "./src/' + k + '"')
      .concat("import { DataUtils } from 'three'; export const halfToFloat = DataUtils.fromHalfFloat")
      .join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  loader: { '.bin': 'binary', '.wgsl': 'text', '.webp': 'empty' },
  write: false,
})
export const m = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)
for (const name of ['GPUBufferUsage', 'GPUTextureUsage', 'GPUShaderStage', 'GPUMapMode']) {
  const items = {}
  globalThis[name] = new Proxy(items, { get: (target, k) => (target[k] ??= 1 << Object.keys(target).length) })
}
export const { globalsLength } = m
// A list of the wrong length would shift or blank the numbers behind it.
const { copy } = m.Slot.prototype
m.Slot.prototype.copy = function (values) {
  const { name, size } = this
  if (values.length !== size) assert.fail(`${name} gets ${values.length} numbers for ${size} places`)
  copy.call(this, values)
}
export function readGlobal(data, field) {
  return Array.from(globalSpan(data, field))
}
export function globalSpan(data, field) {
  assert.equal(data.length, globalsLength, 'wrong GPU structure')
  const found = m.globalFields.find(({ name }) => name === field)
  assert.ok(found, 'Missing global ' + field)
  return data.subarray(found.at, found.at + found.size)
}
const noop = () => {}
function resource(spec) {
  const object = {
    ...spec,
    disposed: false,
    destroy() {
      this.disposed = true
    },
    use() {
      assert.equal(this.disposed, false)
    },
  }
  return object
}
export function deviceForAudit(onDraw) {
  const log = { draws: [], uniforms: [], samples: [], dispatches: [], waveCopies: [], copies: [], live: 0, peak: 0 }
  const pipeline = (spec) => ({
    ...spec,
    getBindGroupLayout: (i) => spec.layout?.bindGroupLayouts?.[i] ?? {},
  })
  const pass = () => {
    let current
    const draw = (...args) => {
      onDraw?.(current, ...args)
      log.draws.push([current.vertex.entryPoint, current.fragment?.entryPoint, ...args])
    }
    return {
      setPipeline(p) {
        current = p
      },
      setBindGroup(id, group) {
        for (const { resource: r } of group.entries) (r.texture ?? r.buffer)?.use()
      },
      setVertexBuffer: (id, buf) => buf.use(),
      setIndexBuffer: (buf) => buf.use(),
      draw,
      drawIndexed: draw,
      setViewport: noop,
      drawIndirect: draw,
      dispatchWorkgroups(...args) {
        log.dispatches.push([current.compute.entryPoint, ...args])
      },
      end: noop,
    }
  }
  const create = (r) => {
    const p = resource(r)
    log.peak = Math.max(log.peak, ++log.live)
    const del = p.destroy
    p.destroy = function () {
      if (!this.disposed) log.live--
      del.call(this)
    }
    return p
  }
  return {
    log,
    features: new Set(),
    createBindGroupLayout: (p) => p,
    createShaderModule: (p) => p,
    createPipelineLayout: (p) => p,
    createRenderPipeline: pipeline,
    createRenderPipelineAsync: async (spec) => pipeline(spec),
    createComputePipeline: pipeline,
    createBindGroup: (p) => p,
    createSampler: (p) => p,
    createTexture(spec) {
      return create({
        ...spec,
        width: spec.size[0],
        height: spec.size[1],
        createView(opts) {
          this.use()
          return { texture: this, opts }
        },
      })
    },
    createBuffer(spec) {
      return create({
        ...spec,
        unmap: noop,
        mapAsync: async () => {},
        getMappedRange() {
          this.use()
          return new ArrayBuffer(spec.size)
        },
      })
    },
    createCommandEncoder() {
      return {
        beginRenderPass: pass,
        beginComputePass: pass,
        copyTextureToTexture: noop,
        copyBufferToTexture({ buffer }, { texture, origin = [0, 0] }, size) {
          buffer.use()
          texture.use()
          assert.ok(origin[0] + size[0] <= texture.width && origin[1] + size[1] <= texture.height, 'copy outside the texture')
        },
        copyBufferToBuffer(from, start, to, offset, bytes) {
          from.use()
          to.use()
          log.waveCopies.push({from, start, to, offset, bytes})
        },
        clearBuffer: noop,
        copyTextureToBuffer: (source) => log.copies.push(source.origin),
        finish: noop,
      }
    },
    queue: {
      writeTexture: noop,
      submit: noop,
      onSubmittedWorkDone: async () => {},
      writeBuffer(buf, start, source, off = 0, count) {
        const data = ArrayBuffer.isView(source) ? source : new Uint8Array(source)
        count ??= data.length - off
        buf.use()
        assert.ok(start + count * data.BYTES_PER_ELEMENT <= buf.size, 'buffer overflow')
        if (buf.usage & GPUBufferUsage.UNIFORM) {
          const u = data.slice(off, off + count)
          assert.equal(
            u.every(Number.isFinite),
            true,
            'invalid #' + u.findIndex((x) => !Number.isFinite(x)) + '/' + count,
          )
          if (buf.size === 4 * m.globalsRoom) assert.equal(count, globalsLength)
          log.uniforms.push(u)
        }
        if (buf.size === 20) log.samples.push(Array.from(data))
      },
    },
  }
}
/** An object of the scene by its id in renderer/core/scene-objects.ts, and what it owns. */
export const objectSlot = (renderer, id) => renderer.objects.slots.find(({ kind }) => kind.id === id)
export const standing = (renderer, id) => objectSlot(renderer, id).owned
export function setup(base = {}) {
  const s = m.validateSettings({ ...m.preset(0), ...base })
  const device = deviceForAudit()
  const maps = device.createTexture({ size: [1024, 1024], format: 'rgba8unorm' })
  const output = device.createTexture({ size: [3840, 2160], format: 'bgra8unorm' })
  const rig = new m.CameraRig()
  rig.frame(s)
  rig.update(output.width / output.height, s.fov, 0, s)
  const sim = new m.Simulation()
  const renderer = new m.Renderer(device, output.format, maps, s)
  sim.terrain = renderer.terrain
  return { s, device, maps, output, rig, sim, renderer }
}

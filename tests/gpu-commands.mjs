import { build } from 'esbuild'
import assert from 'node:assert/strict'
import fs from 'node:fs'
// Exercise the renderer command path without a browser or a fake shading result.
const { outputFiles } = await build({
  stdin: {
    contents: [
      'gpu/stage',
      'controls/devices',
      'gpu/tour-scrub',
      'gpu/photo',
      'sim/video-rack',
      'sim/video-router',
      'sim/video-tape',
      'sim/picture-devices',
      'sim/replay-flow',
      'gpu/video-memory',
      'sim/slide-levels',
      'lab',
      'sim/placed-rocks',
      'sim/rock-shapes',
      'sim/rock-slide',
      'sim/slide-drag',
      'sim/photo',
      'sim/photo-png',
      'sim/photo-proof',
      'sim/png',
      'gpu/reconstruction',
      'sim/device-budget',
      'sim/geometry-detail',
      'sim/cinematic-shots',
      'gpu/scan-detail',
      'gpu/placed-rocks',
      'sim/scene-size',
      'sim/auto-fit',
      'sim/texture-budget',
      'sim/frame-pacing',
      'gpu/first-device',
      'gpu/mobile-start',
      'gpu/first-device',
      'gpu/preparation',
      'sim/land-parts',
      'gpu/materials',
      'gpu/reliefs',
      'sim/reliefs',
      'sim/relics',
      'sim/meridian',
      'sim/terrain',
      'gpu/relics',
      'ui/relics',
      'gpu/solid-instances',
      'gpu/cache',
      'gpu/loading-view',
      'gpu/loading-pipeline',
      'gpu/bank-visibility',
      'gpu/bank-lightmap',
      'gpu/field',
      'gpu/altar',
      'sim/altar',
      'sim/monolith',
      'sim/altar-glyphs',
      'sim/terrain',
      'gpu/solver',
      'gpu/wet-patterns',
      'sim/wet-patterns',
      'sim/wet-studies',
      'sim/grain-studies',
      'sim/branches',
      'sim/branch-music',
      'sim/scene-signals',
      'sim/sequencer',
      'sim/sidechain',
      'gpu/props',
      'gpu/palace',
      'sim/palace',
      'ui/palace',
      'gpu/landscape',
      'sim/terrain',
      'sim/tours',
      'sim/shot',
      'sim/next-tour',
      'sim/tour-intro',
      'sim/music-tour',
      'sim/random-scene',
      'sim/flashes',
      'sim/macro-sessions',
      'sim/macro-dials',
      'sim/effect-chains',
      'sim/nozzle',
      'sim/regional-weather',
      'sim/forecast-cycle',
      'sim/air-motion',
      'sim/weather-input',
      'sim/macros',
      'sim/macro-presets',
      'gpu/renderer',
      'gpu/coverage',
      'gpu/render-quality',
      'gpu/render-targets',
      'gpu/scene-attachments',
      'gpu/bank-draw',
      'gpu/part-passes',
      'gpu/light-grid',
      'gpu/mist',
      'gpu/moss-coat',
      'gpu/moss-strands',
      'gpu/moss-plan',
      'gpu/lava-fire',
      'gpu/tree-root-draw',
      'gpu/timer',
      'gpu/vertex-layouts',
      'gpu/frame/globals',
      'gpu/frame/writer',
      'gpu/pipelines',
      'gpu/shader-source',
      'gpu/probe',
      'gpu/pixel-probe',
      'sim/settings',
      'sim/collections',
      'sim/dynamics',
      'sim/stone',
      'sim/debris-design',
      'sim/debris',
      'sim/debris-presets',
      'sim/drop-profile',
      'sim/decompression',
      'sim/nappe',
      'sim/hard-floor',
      'sim/underwater',
      'sim/underwater-looks',
      'sim/layer-clocks',
      'sim/camera',
      'sim/dive-audio',
      'controls/navigation',
      'sim/crossfader',
      'sim/slides',
      'sim/transition',
      'sim/config',
      'sim/environment',
      'sim/performance',
      'sim/neon',
      'sim/bash-programs',
      'sim/post-programs',
      'ui/post-study',
      'ui/orbit-raster',
      'sim/water-light',
      'sim/suns',
      'sim/veil',
      'ui/suns',
      'sim/orrery',
      'sim/sky-edit',
      'sim/orrery-programs',
      'sim/ripples',
      'sim/flood-memory',
      'sim/headworks',
      'sim/headworks-design',
      'sim/inflow',
      'sim/transit-tube',
      'sim/liquid-mix',
      'sim/material-studio',
      'sim/cascade',
      'gpu/static-sky',
      'ui/instrument-catalog',
      'ui/instrument-entry',
      'sim/ballast',
      'sim/beam-meter',
      'sim/moonlight',
      'sim/scene-crop',
      'ui/moon-optics',
      'ui/moon-guides',
      'ui/press-drag',
      'ui/lunar-disc',
      'sim/color-temperature',
      'sim/lighting',
      'sim/optics',
      'sim/paint-cycle',
      'sim/break-score',
      'sim/scene-signals',
      'sim/paint-strip',
      'sim/print-curve',
      'sim/designer',
      'sim/lip-plan',
      'gpu/lip-rapids',
      'sim/paint-studies',
      'sim/liminal',
      'ui/lighting',
      'sim/stability',
      'sim/zones',
      'sim/zone-effects',
      'sim/color-recipes',
      'gpu/color-scope',
      'ui/stability',
      'sim/liquid-forms',
      'sim/drips',
      'gpu/local-reflection',
      'gpu/relief',
      'sim/suspended',
      'sim/sphere-contacts',
      'sim/channel',
      'sim/dye',
      'sim/waterway',
      'sim/scene-frame',
      'sim/dye-current',
      'sim/dye-flow',
      'sim/dye-eddies',
      'sim/sidechain',
      'gpu/dye-atlas',
      'ui/suspended',
      'sim/whitewater',
      'sim/thermal',
      'sim/tension',
      'ui/tension-model',
      'sim/lens',
      'sim/close-focus',
      'sim/share',
      'sim/equations',
      'sim/recipe',
      'sim/modulation',
      'ui/water-light',
    ]
      .map((k) => 'export * from "./src/' + k + '"')
      .concat("export {initialPattern as videoPattern, target as sequencerTarget} from './src/sim/px24'")
      .concat("import { DataUtils } from 'three'; export const halfToFloat = DataUtils.fromHalfFloat")
      .join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  // A material import is a distinct URL string in the browser. Stand in for
  // each with its path, as in the native gallery, without embedding the image.
  plugins: [{
    name: 'material-paths',
    setup(builder) {
      builder.onLoad({ filter: /[.]webp$/ }, ({ path }) => ({ contents: path, loader: 'text' }))
    },
  }],
  write: false,
})
export const m = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)
for (const name of ['GPUBufferUsage', 'GPUTextureUsage', 'GPUShaderStage', 'GPUMapMode']) {
  const items = {}
  globalThis[name] = new Proxy(items, { get: (target, k) => (target[k] ??= 1 << Object.keys(target).length) })
}
const wgsl = fs
  .readFileSync('src/gpu/common.wgsl', 'utf-8')
  .split(/\bstruct\s+Globals\s*\{/)[1]
  .split('}')[0]
  .replace(/\/\/[^\n]*/g, '')
const fields = Array.from(wgsl.matchAll(/(\w+):\s*(mat4x4f|vec4f|array<vec4f,\s*(\d+)>)/g))
// Deliberately independent of the build generator so we can verify every
// offset used by the renderer, window cameras and local reflections.
const spans = new Map()
let end = 0
for (const [, name, type, count] of fields) {
  const start = end
  end += count ? Number(count) * 4 : type === 'mat4x4f' ? 16 : 4
  spans.set(name, { start, end })
}
export const globalsLength = end
export function readGlobal(data, field) {
  return Array.from(globalSpan(data, field))
}
export function globalSpan(data, field) {
  assert.equal(data.length, globalsLength, 'wrong GPU structure')
  const span = spans.get(field)
  assert.ok(span, 'Missing global ' + field)
  return data.subarray(span.start, span.end)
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
    limits: { minUniformBufferOffsetAlignment: 256 },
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
        beginRenderPass({ colorAttachments, depthStencilAttachment }) {
          for (const color of colorAttachments) color?.view.texture?.use()
          depthStencilAttachment?.view.texture?.use()
          return pass()
        },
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
          if (buf.size === 4 * m.frameRoom) assert.equal(count, globalsLength)
          log.uniforms.push(u)
        }
        if (buf.size === 20) log.samples.push(Array.from(data))
      },
    },
  }
}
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

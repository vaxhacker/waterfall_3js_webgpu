import { loadCommands } from './gpu-command-bundle.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
// Exercise the renderer command path without a browser or a fake shading result.
export const m = await loadCommands()
for (const name of ['GPUBufferUsage', 'GPUTextureUsage', 'GPUShaderStage', 'GPUMapMode']) {
  const items = {}
  globalThis[name] = new Proxy(items, { get: (target, k) => (target[k] ??= 1 << Object.keys(target).length) })
}
const wgsl = fs
  .readFileSync('packages/waterfall-core/src/gpu/common.wgsl', 'utf-8')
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
        // Buffer.slice aliases its input. Use ordinary byte views for byte sources.
        const data = Buffer.isBuffer(source) || source instanceof DataView
          ? new Uint8Array(source.buffer, source.byteOffset, source.byteLength)
          : ArrayBuffer.isView(source) ? source : new Uint8Array(source)
        count ??= data.length - off
        buf.use()
        // Source offsets count elements, destination offsets count bytes.
        assert.ok(Number.isInteger(off) && off >= 0 && Number.isInteger(count) && count >= 0 &&
          off + count <= data.length, 'invalid source range')
        assert.ok(Number.isInteger(start) && start >= 0 && start + count * data.BYTES_PER_ELEMENT <= buf.size, 'buffer overflow')
        if (buf.usage & GPUBufferUsage.UNIFORM) {
          const u = data.slice(off, off + count)
          for (let i = 0; i < u.length; i++)
            if (!Number.isFinite(u[i])) assert.fail('invalid #' + i + '/' + count)
          if (buf.size === 4 * m.frameRoom) assert.equal(count, globalsLength)
          log.uniforms.push(u)
        }
        if (buf.size === 20) log.samples.push(Array.from(data.subarray(off, off + count)))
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

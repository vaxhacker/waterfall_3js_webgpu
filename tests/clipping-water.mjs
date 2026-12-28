// Diagnostic only. Lay the production triangles flat in (lane, time), keeping
// their 3D positions and coverage. A camera depth test would hide the very
// part of a stream we want to find. Never read back a frame during play.
import assert from 'node:assert/strict'
import { compactShader } from '../build/shader-text.mjs'
import { shaderFunction } from './wgsl-parts.mjs'
import { globalsLength, m, readGlobal } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

function edit(code, expression, replacement) {
  if (!expression.test(code)) throw Error('Missing clipping probe input ' + expression)
  return code.replace(expression, replacement)
}

export function clippingShader(source, slide) {
  // The driver accepts optional trailing commas and arbitrary line wrapping.
  // Limit each substitution to the production function we are measuring.
  let code = compactShader(source).replaceAll(',)', ')')
  function instrument(name, change) {
    const original = shaderFunction(code, name)
    code = code.replace(original, () => change(original))
  }
  // Keep the rendered position, including the whole-world warp. Exclude
  // embedded feeders. Stop after the opacity calculation, before lighting.
  // Compare to the displaced resting surface under each vertex. World
  // height zero can be above the falling liquid at the bottom of a fold.
  code += `
    struct Audit { @location(0) water:vec4f, @location(1) level:f32 }
    fn localPool(p:vec3f)->f32{return warp(vec3f(p.x,poolStage(),p.z)).y;}
  `
  if (slide) {
    // Keep the local position for coverage, and interpolate the warped
    // vertices separately. Warping cell centres would miss sharp creases.
    code = edit(code, /struct SlideWater\{/, 'struct SlideWater { @location(5) placed:vec4f,')
    instrument('slideVS', fn => {
      const vertex = edit(fn, /@vertex fn slideVS\([^{}]+\)->SlideWater/, 'fn water(id:u32)->SlideWater')
      return edit(vertex, /return SlideWater\(clip/, 'return SlideWater(vec4f(warp(p),localPool(p)),clip')
    })
    instrument('slideFS', () => '')
    instrument('slideLook', fn => {
      const fragment = edit(fn, /fn slideLook\([^{}]+\)->ZonePixel/, '@fragment fn auditFS(v:SlideWater)->Audit')
      return edit(fragment, /(let cover=smoothstep\(\.08,\.42,amount\);)[\s\S]*$/,
        '$1 return Audit(vec4f(v.placed.xyz,cover),v.placed.w);}')
    })
  } else {
    code = edit(code, /struct Ribbon\{/, 'struct Ribbon { @location(8) poolY:f32,')
    // The entry point selects a course. Keep its instance arithmetic intact
    // and measure the positions where the shared sheet builds the vertices.
    instrument('fallsVS', fn => {
      let entry = edit(fn, /@vertex fn fallsVS\(/, 'fn water(')
      entry = edit(entry, /@builtin\(vertex_index\)\s*/, '')
      return edit(entry, /@builtin\(instance_index\)\s*/, '')
    })
    instrument('courseSheet', fn => {
      let vertex = edit(fn, /return Ribbon\(vec4f/, 'return Ribbon(0.,vec4f')
      vertex = edit(vertex, /return Ribbon\(clip\(water\)/, 'return Ribbon(localPool(surface),clip(water)')
      return edit(vertex, /return Ribbon\(clip\(p\)/, 'return Ribbon(localPool(sheet.p),clip(p)')
    })
    instrument('fallsFS', fn => {
      let fragment = edit(fn, /@fragment fn fallsFS\(r:Ribbon\)->ZonePixel/, '@fragment fn auditFS(r:Ribbon)->Audit')
      fragment = edit(fragment, /var body:FallsBody;[\s\S]*?body=fallingSheet/,
        'if(feeder||r.coords.z<.24){discard;} let body=fallingSheet')
      return edit(fragment, /}\s*var color=body.color;[\s\S]*$/, 'return Audit(vec4f(r.world,body.alpha),r.poolY);}')
    })
    instrument('sheetUnbroken', fn => edit(fn, /(if\(alpha<\.024(?:&&!\(twoCourses&&photoWater\))?\)\{\s*discard;\s*\})[\s\S]*$/,
      '$1 return FallsBody(vec3f(0.),alpha,0.,false,0.,1.,0.,0.);}'))
  }
  return code + `
    @vertex fn auditVS(@builtin(vertex_index) id:u32,@builtin(instance_index) instance:u32)->${slide ? 'SlideWater' : 'Ribbon'}{
      var point=water(${slide ? 'id' : 'id,instance'});
      let grid=${slide ? 'vec2f(f32(SLIDE_COLUMNS)-1.,floorField[0].x-1.)' : 'vec2f(g.detail.y)'};
      let span=u32(grid.x)+1u;
      let uv=vec2f(f32(id%span),f32(id/span))/grid;
      point.pos=vec4f(uv*vec2f(2.,-2.)+vec2f(-1.,1.),0.,1.);
      return point;
    }`
}

// Mirror only the storage that the falls read. Keep partial writes and
// switches between land, slides and a dry floor exactly as the renderer
// issues them. Looking at the most recently allocated rock can be stale.
export function contactField(device) {
  const fields = new WeakMap()
  const labels = new Set(['Water on the rock', 'Rock under the falls', 'Floor elevation, water depth and momentum'])
  const write = device.queue.writeBuffer
  device.queue.writeBuffer = (buffer, start, source, offset = 0, count) => {
    write(buffer, start, source, offset, count)
    if (!labels.has(buffer.label)) return
    const field = fields.get(buffer) ?? new Uint8Array(buffer.size)
    const part = source.subarray(offset, count == null ? undefined : offset + count)
    field.set(new Uint8Array(part.buffer, part.byteOffset, part.byteLength), start)
    fields.set(buffer, field)
  }
  return renderer => {
    if (renderer.contact === renderer.bed) return
    const buffer = renderer.contact
    assert.ok(labels.has(buffer.label), 'Unknown contact field ' + buffer.label)
    // An allocated field with no active impacts may have no writes yet.
    return fields.get(buffer) ?? new Uint8Array(buffer.size)
  }
}

export async function waterProbe() {
  const { gpu, globals } = nativeGpu()
  const { GPUBufferUsage: B, GPUTextureUsage: T, GPUMapMode } = globals
  const adapter = await gpu.requestAdapter()
  assert.ok(adapter, 'No WebGPU adapter')
  const device = await adapter.requestDevice()
  const errors = []
  device.addEventListener('uncapturederror', ({ error }) => errors.push(error.message))
  const buffer = (size, usage) => device.createBuffer({ size, usage: usage | B.COPY_DST })
  const uniform = buffer(globalsLength * 4, B.UNIFORM)
  const field = buffer(512 * 1024, B.STORAGE)
  const grain = device.createTexture({ size: [512, 512], format: 'rgba8unorm', usage: T.TEXTURE_BINDING | T.COPY_DST })
  device.queue.writeTexture({ texture: grain }, m.filmGrain(), { bytesPerRow: 2048 }, [512, 512])
  const sampler = device.createSampler({ addressModeU: 'repeat', addressModeV: 'repeat', minFilter: 'linear', magFilter: 'linear' })
  const pipelines = new Map()
  const format = 'rgba32float'
  async function compile({ vertex, fragment }, slide) {
    const key = vertex.module.code + JSON.stringify([vertex.constants, fragment.constants])
    if (pipelines.has(key)) return pipelines.get(key)
    const module = device.createShaderModule({ code: clippingShader(vertex.module.code, slide) })
    const info = await module.getCompilationInfo()
    assert.deepEqual(info.messages.filter(e => e.type === 'error').map(e => e.lineNum + ' ' + e.message), [])
    const pipeline = await device.createRenderPipelineAsync({
      layout: 'auto', vertex: { module, entryPoint: 'auditVS', constants: vertex.constants },
      fragment: { module, entryPoint: 'auditFS', constants: fragment.constants, targets: [{ format }, { format: 'r32float' }] },
    })
    const group = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [
      { binding: 0, resource: { buffer: uniform } }, { binding: 1, resource: grain.createView() },
      { binding: 2, resource: sampler }, { binding: 13, resource: { buffer: field } },
    ] })
    const result = { pipeline, group }
    pipelines.set(key, result)
    return result
  }
  const terrain = new Map()
  async function displace(input, pipeline) {
    const points = buffer(input.byteLength, B.STORAGE | B.COPY_SRC)
    const read = buffer(input.byteLength, B.MAP_READ)
    try {
      device.queue.writeBuffer(points, 0, input)
      const encoder = device.createCommandEncoder()
      const pass = encoder.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [
        { binding: 0, resource: { buffer: uniform } }, { binding: 15, resource: { buffer: points } },
      ] }))
      pass.dispatchWorkgroups(Math.ceil(input.length / (8 * 64)))
      pass.end()
      encoder.copyBufferToBuffer(points, 0, read, 0, input.byteLength)
      device.queue.submit([encoder.finish()])
      await read.mapAsync(GPUMapMode.READ)
      assert.deepEqual(errors, [])
      const placed = new Float32Array(read.getMappedRange()).slice()
      read.unmap()
      assert.ok(placed.every(Number.isFinite), 'Non-finite solid geometry')
      return placed
    } finally {
      points.destroy()
      read.destroy()
    }
  }
  return {
    async place(input, frame, source) {
      if (!input.length) return input
      assert.ok(source?.includes('fn displace('), 'Missing rock vertex shader')
      let pipeline = terrain.get(source)
      if (!pipeline) {
        const module = device.createShaderModule({ code: `${source}
@group(0) @binding(15) var<storage,read_write> auditPoints:array<vec4f>;
@compute @workgroup_size(64) fn placeSolids(@builtin(global_invocation_id) id:vec3u) {
  let k=2u*id.x;
  if(k>=arrayLength(&auditPoints)){return;}
  let a=auditPoints[k];
  let b=auditPoints[k+1u];
  var speed=0.;
  let p=displace(Geometry(a.xyz,vec3f(a.w,b.xy),b.zw),&speed);
  auditPoints[k]=vec4f(p,a.w);
}` })
        const info = await module.getCompilationInfo()
        assert.deepEqual(info.messages.filter(e => e.type === 'error').map(e => e.message), [])
        pipeline = await device.createComputePipelineAsync({
          layout: 'auto', compute: { module, entryPoint: 'placeSolids' },
        })
        terrain.set(source, pipeline)
      }
      device.queue.writeBuffer(uniform, 0, frame)
      // Bound staging memory and stay below dispatch and binding limits.
      const chunk = 8 * 524288
      for (let i = 0; i < input.length; i += chunk)
        input.set(await displace(input.subarray(i, i + chunk), pipeline), i)
      return input
    },
    async read({ spec, indexCount }, frame, rock) {
      const slide = spec.vertex.entryPoint === 'slideVS'
      const { pipeline, group } = await compile(spec, slide)
      const grid = readGlobal(frame, 'detail')[1]
      const rows = slide ? new Float32Array(rock.buffer, rock.byteOffset, 1)[0] - 1 : grid
      const cols = indexCount / (6 * rows)
      assert.ok(Number.isInteger(cols) && cols > 0 && (slide || cols === grid))
      const streams = slide || readGlobal(frame, 'plunging')[2] > 0 ? 1 : 5
      const width = cols, height = rows * streams, stride = Math.ceil(width / 64) * 64
      const out = device.createTexture({ size: [width, height], format, usage: T.RENDER_ATTACHMENT | T.COPY_SRC })
      const pool = device.createTexture({ size: [width, height], format: 'r32float', usage: T.RENDER_ATTACHMENT | T.COPY_SRC })
      const pixels = stride * height
      const read = buffer(pixels * 20, B.MAP_READ)
      const indices = new Uint32Array(cols * rows * 6)
      for (let y = 0, k = 0; y < rows; y++) for (let x = 0; x < cols; x++, k += 6) {
        const a = y * (cols + 1) + x, b = a + cols + 1
        indices.set([a, a + 1, b, a + 1, b + 1, b], k)
      }
      const index = buffer(indices.byteLength, B.INDEX)
      try {
        device.queue.writeBuffer(index, 0, indices)
        device.queue.writeBuffer(uniform, 0, frame)
        assert.ok(!rock || rock.byteLength <= field.size)
        if (rock) device.queue.writeBuffer(field, 0, rock)
        const encoder = device.createCommandEncoder()
        const pass = encoder.beginRenderPass({ colorAttachments: [out, pool].map(texture => ({
          view: texture.createView(), loadOp: 'clear', storeOp: 'store',
        })) })
        pass.setPipeline(pipeline)
        pass.setBindGroup(0, group)
        pass.setIndexBuffer(index, 'uint32')
        for (let i = 0; i < streams; i++) {
          pass.setViewport(0, i * rows, width, rows, 0, 1)
          pass.drawIndexed(indices.length, 1, 0, 0, i)
        }
        pass.end()
        encoder.copyTextureToBuffer({ texture: out }, { buffer: read, bytesPerRow: stride * 16 }, [width, height])
        encoder.copyTextureToBuffer({ texture: pool }, { buffer: read, offset: pixels * 16, bytesPerRow: stride * 4 }, [width, height])
        device.queue.submit([encoder.finish()])
        await read.mapAsync(GPUMapMode.READ)
        assert.deepEqual(errors, [])
        const data = new Float32Array(read.getMappedRange()).slice()
        read.unmap()
        assert.ok(data.every(Number.isFinite), 'Non-finite water geometry')
        return { data: data.subarray(0, 4 * pixels), levels: data.subarray(4 * pixels), cols, rows, streams, stride }
      } finally {
        for (const item of [index, read, out, pool]) item.destroy()
      }
    },
    async close() {
      await device.queue.onSubmittedWorkDone()
      for (const item of [uniform, field, grain]) item.destroy()
      device.destroy()
      await device.lost
      assert.deepEqual(errors, [])
    },
  }
}

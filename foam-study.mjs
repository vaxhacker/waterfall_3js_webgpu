import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deviceForAudit, globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

if (process.env.CASCADE_DAWN)
  test('affine flow compared to a 6 by 6 subpixel reference', async () => {
    const { gpu, globals } = nativeGpu()
    const { GPUBufferUsage: B, GPUTextureUsage: T, GPUMapMode: mode } = globals
    const device = await (await gpu.requestAdapter()).requestDevice()
    const { renderer, output, rig, device: audit, maps, s, sim } = setup({ foliage: false })
    try {
      const resolution = 128
      const bytes = resolution ** 2 * 48
      const code = `${renderer.p.pool.vertex.module.code}
        @group(0) @binding(10) var<storage,read_write> result:array<vec4f>;
        @compute @workgroup_size(8,8) fn checkFilms(@builtin(global_invocation_id) id:vec3u){
          let i=3u*(id.x+${resolution}u*id.y);
          let p=vec3f(.0078*f32(id.x),0.,.0078*f32(id.y));
          let eye=normalize(vec3f(.46,.89,-.27));
          let size=g.crt.y;
          let dx=vec4f(size,0.,0.,size*4.);
          let dy=vec4f(0.,size,0.,0.);
          let speed=vec2f(.04,-.01);
          let initial=foamDetail(p,eye,vec3f(0.,1.,0.),vec2f(.081,-.032),speed,size,vec4f(0.),vec4f(0.),.58,1.,.84,0.,0.);
          let filtered=foamDetail(p,eye,vec3f(0.,1.,0.),vec2f(.081,-.032),speed,size,dx,dy,.58,1.,.84,0.,0.);
          var exact=vec4f(0.);
          for(var j=0;j<6;j++){for(var k=0;k<6;k++){
            let step=(vec2f(f32(j),f32(k))+.5)/6.-.5;
            let local=step.x*dx+step.y*dy;
            let q=p+vec3f(local.x,0.,local.y);
            let fine=foamDetail(q,eye,vec3f(0.,1.,0.),vec2f(.081,-.032),speed+local.zw,size/6.,vec4f(0.),vec4f(0.),.58,1.,.84,0.,0.);
            exact+=vec4f(fine.cover,fine.scattering,fine.rim,fine.gleam)/36.;
          }}
          result[i]=vec4f(initial.cover,initial.scattering,initial.rim,initial.gleam);
          result[i+1u]=vec4f(filtered.cover,filtered.scattering,filtered.rim,filtered.gleam);
          result[i+2u]=exact;
        }
      `
      const pipeline = await device.createComputePipelineAsync({
        layout: 'auto',
        compute: { module: device.createShaderModule({ code }), entryPoint: 'checkFilms' },
      })
      const uniform = device.createBuffer({ size: globalsLength * 4, usage: B.UNIFORM | B.COPY_DST })
      const result = device.createBuffer({ size: bytes, usage: B.STORAGE | B.COPY_SRC })
      const read = device.createBuffer({ size: bytes, usage: B.MAP_READ | B.COPY_DST })
      const grain = device.createTexture({
        size: [512, 512],
        format: 'rgba8unorm',
        usage: T.TEXTURE_BINDING | T.COPY_DST,
      })
      let seed = 5
      const noise = Uint8Array.from(
        { length: 512 * 512 * 4 },
        () => {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
          return seed >>> 24
        },
      )
      device.queue.writeTexture({ texture: grain }, noise, { bytesPerRow: 512 * 4 }, [512, 512])
      const group = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: uniform } },
          { binding: 1, resource: grain.createView() },
          {
            binding: 2,
            resource: device.createSampler({
              minFilter: 'linear',
              magFilter: 'linear',
              addressModeU: 'repeat',
              addressModeV: 'repeat',
            }),
          },
          { binding: 10, resource: { buffer: result } },
        ],
      })
      const run = async (patch = {}, seconds = 0.31) => {
        sim.time = seconds
        audit.log.uniforms.length = 0
        renderer.render(
          output,
          rig,
          sim,
          { ...s, crtWidth: 0.58, foamCell: 19, foamFilm: 1, depth: 3, ...patch },
          0,
        )
        device.queue.writeBuffer(
          uniform,
          0,
          audit.log.uniforms.find((u) => u.length === globalsLength),
        )
        const cmd = device.createCommandEncoder()
        const pass = cmd.beginComputePass()
        pass.setPipeline(pipeline)
        pass.setBindGroup(0, group)
        pass.dispatchWorkgroups(resolution / 8, resolution / 8)
        pass.end()
        cmd.copyBufferToBuffer(result, 0, read, 0, bytes)
        device.queue.submit([cmd.finish()])
        await read.mapAsync(mode.READ)
        const all = new Float32Array(read.getMappedRange().slice(0))
        read.unmap()
        assert.ok(all.every(Number.isFinite))
        return all
      }
      for (const width of [0.001,0.002,0.003,0.004,0.005,0.006,0.008]) {
        const before = [0,0,0,0], after=[0,0,0,0]
        const n = resolution**2*8
        for(let frame=0;frame<8;frame++){
          const a=await run({crtWidth:width},(frame+.5)/8/1.1)
          for(let i=0;i<a.length;i+=12)for(let k=0;k<4;k++){
            before[k]+=(a[i+k]-a[i+8+k])**2
            after[k]+=(a[i+4+k]-a[i+8+k])**2
          }
        }
        const rms = v=>v.map(x=>+Math.sqrt(x/n).toFixed(7))
        console.log(JSON.stringify({width,n,before:rms(before),after:rms(after)}))
      }
    } finally {
      renderer.destroy()
      maps.destroy()
      output.destroy()
      device.destroy()
    }
  })


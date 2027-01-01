import { readFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'

// Exercise the production color transform on a GPU even without an HDR
// compositor. Compare absolute luminance after decoding extended sRGB.
export async function checkDisplay(page) {
  const post = await readFile('packages/waterfall-core/src/gpu/post.wgsl', 'utf8')
  // The lens and objective functions after plateShift rely on scene uniforms.
  const first = post.indexOf('fn outputSRGB(')
  const end = post.indexOf('fn magnifiedUV(')
  assert.ok(first >= 0 && end > post.indexOf('fn plateShift(') && end > first)
  const shader = post.slice(first, end)
  const ramps = await page.evaluate(async (source) => {
    const adapter = await navigator.gpu.requestAdapter()
    const device = await adapter.requestDevice()
    const buffer = device.createBuffer({
      size: (2048 + 3) * 16,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC,
    })
    const read = device.createBuffer({
      size: buffer.size,
      usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
    })
    const code =
      source +
      `
      @group(0) @binding(0) var<storage,read_write> ramp:array<vec4f>;
      @compute @workgroup_size(64)
      fn test(@builtin(global_invocation_id) index:vec3u) {
        let i=index.x%512u;
        let range=array<f32,4>(1.,1.25,2.,5.)[index.x/512u];
        let energy=select(f32(i)/128.,exp2(f32(i-384u)/12.)*3.,i>=384u);
        let p=printRange(energy*vec3f(1.,.25,0.),range);
        ramp[index.x]=vec4f(p.base+p.specular,p.base.r);
        if(index.x==0u){
          ramp[2048]=vec4f(plateShift(vec3f(25.,800.,32.),.5),0.);
          ramp[2049]=vec4f(plateShift(vec3f(.1,.9,.04),1.),0.);
          ramp[2050]=vec4f(plateShift(vec3f(.4),.4),0.);
        }
      }`
    const pipeline = await device.createComputePipelineAsync({
      layout: 'auto',
      compute: { module: device.createShaderModule({ code }), entryPoint: 'test' },
    })
    const encoder = device.createCommandEncoder()
    const pass = encoder.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(
      0,
      device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: { buffer } }],
      }),
    )
    pass.dispatchWorkgroups(32)
    pass.end()
    encoder.copyBufferToBuffer(buffer, 0, read, 0, buffer.size)
    device.queue.submit([encoder.finish()])
    await read.mapAsync(GPUMapMode.READ)
    const result = Array.from(new Float32Array(read.getMappedRange()))
    read.unmap()
    device.destroy()
    return result
  }, shader)
  const decode = (x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)
  for (const [row, headroom] of [1, 1.25, 2, 5].entries()) {
    let last = 0
    for (let i = 0; i < 512; i++) {
      const j = (row * 512 + i) * 4
      const [r, g, b, base] = ramps.slice(j, j + 4)
      const energy = decode(r)
      assert.ok(energy >= last - 0.00004 && energy <= headroom + 0.0001)
      assert.ok(g <= r + 0.000001 && b === 0)
      if (i <= 128 || row === 0) assert.equal(r, base)
      last = energy
    }
    assert.ok(Math.abs(last - headroom) < 0.0001)
  }
  const [solar, ink, neutral] = [2048, 2049, 2050].map((i) => ramps.slice(i * 4, i * 4 + 3))
  assert.ok(
    solar.every((x) => Math.abs(x) < 1e-6),
    'The sun and a white sky cannot create colored ink',
  )
  assert.ok(ink[0] > 0.2 && ink[1] < 0 && ink[2] < 0, 'An ink edge still splits into opposing red and cyan')
  assert.ok(neutral.every((x) => Math.abs(x) < 1e-6))
  console.log('WebGPU display ramp verified at 1×, 1.25×, 2× and 5× linear reference white')
}

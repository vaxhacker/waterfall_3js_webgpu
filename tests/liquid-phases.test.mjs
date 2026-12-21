import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

const recipe = {
  ...m.withLiquid('Water'), liquidB:'Honey', liquidMix:25, mixBias:1,
  liquidC:'Oil', mixDoseC:60, liquidD:'Liquid metal', mixDoseD:90,
}
const near = (actual,expected) => assert.ok(Math.abs(actual-expected)<1e-5, `${actual} ≠ ${expected}`)
const material = name => [...m.liquids[name].tint,Object.keys(m.liquids).indexOf(name)].map(Math.fround)

function render(fixture,patch) {
  const {renderer,output,rig,sim,device,s} = fixture
  device.log.uniforms.length = 0
  const settings = m.liveSettings({...s,...patch},sim)
  renderer.render(output,rig,sim,settings,0)
  return device.log.uniforms.filter(data => data.length === globalsLength)
}
function release({renderer,output,maps,device}) {
  renderer.destroy()
  output.destroy()
  maps.destroy()
  assert.equal(device.log.live,0)
}

test('Liquid Love keeps the A/B uniforms and uploads both doses to the camera and mirror views', () => {
  const fixture = setup({...m.preset(m.sceneIndex('Clear Over the Lip')),quality:'High',sheetLocal:.7,reflection:80})
  try {
    const frames = render(fixture,recipe)
    assert.ok(frames.length >= 8)
    for (const frame of frames) {
      assert.equal(readGlobal(frame,'scene')[3],0)
      assert.deepEqual(readGlobal(frame,'ingredient'),material('Honey'))
      near(readGlobal(frame,'blend')[0],.4)
      assert.deepEqual(readGlobal(frame,'ingredientC'),material('Oil'))
      assert.deepEqual(readGlobal(frame,'ingredientD'),material('Liquid metal'))
      assert.deepEqual(readGlobal(frame,'dose'),[.24,.16,.24,.36].map(Math.fround))
    }
    for (const frame of render(fixture,{...recipe,mixDoseC:0,mixDoseD:0})) {
      for (const key of ['ingredientC','ingredientD','dose']) assert.deepEqual(readGlobal(frame,key),[0,0,0,0])
    }
  } finally { release(fixture) }
})

if (process.env.CASCADE_DAWN) test('Dawn evaluates four local materials, light transmission and volume shares on the rendered noise field', async () => {
  const { create,globals } = createRequire(import.meta.url)(resolve(process.env.CASCADE_DAWN))
  const gpu = create([])
  const adapter = await gpu.requestAdapter()
  const device = await adapter.requestDevice()
  const fixture = setup()
  const count = 1024, stride = 20
  const { GPUBufferUsage:B, GPUMapMode:M, GPUTextureUsage:T } = globals
  try {
    // Exercise the exact Cascade helpers, packed frame and application grain.
    const module = device.createShaderModule({
      code: `${fixture.renderer.p.curtain.vertex.module.code}
      @group(0) @binding(22) var<storage,read_write> result:array<vec4f>;
      @compute @workgroup_size(64) fn inspectMix(@builtin(global_invocation_id) id:vec3u) {
        let index=id.x*5u;
        let p=stirred(vec2f(f32(id.x%32u)*.35,f32(id.x/32u)*.59));
        let w=p.weights;
        result[index]=w;
        result[index+1u]=vec4f(phaseTint(w),phaseTransmission(w));
        result[index+2u]=vec4f(phaseShare(0.,w),syrupWeight(w),phaseShare(3.,w),phaseShare(2.,w));
        result[index+3u]=vec4f(pouredTint(),p.seam);
        var tint=vec3f(0.);
        for(var i=0;i<phaseCount(w);i++){
          if(w[i]>0.){tint+=phaseMaterial(i).rgb*w[i];}
        }
        result[index+4u]=vec4f(tint,ingredientShare(2.));
      }`,
    })
    const pipeline = await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'inspectMix'}})
    const size = stride*4*count
    const uniform = device.createBuffer({size:globalsLength*4,usage:B.UNIFORM|B.COPY_DST})
    const storage = device.createBuffer({size,usage:B.STORAGE|B.COPY_SRC})
    const read = device.createBuffer({size,usage:B.MAP_READ|B.COPY_DST})
    const grain = device.createTexture({size:[512,512],format:'rgba8unorm',usage:T.TEXTURE_BINDING|T.COPY_DST})
    device.queue.writeTexture({texture:grain},m.filmGrain(),{bytesPerRow:2048},[512,512])
    const sampler = device.createSampler({minFilter:'linear',magFilter:'linear',addressModeU:'repeat',addressModeV:'repeat'})
    const group = device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[
      {binding:0,resource:{buffer:uniform}}, {binding:1,resource:grain.createView()},
      {binding:2,resource:sampler}, {binding:22,resource:{buffer:storage}},
    ]})
    async function sample(patch) {
      const [frame] = render(fixture,{...recipe,mixPattern:0,...patch})
      device.queue.writeBuffer(uniform,0,frame)
      const command = device.createCommandEncoder()
      const pass = command.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0,group)
      pass.dispatchWorkgroups(count/64)
      pass.end()
      command.copyBufferToBuffer(storage,0,read,0,size)
      device.queue.submit([command.finish()])
      await read.mapAsync(M.READ)
      const data = new Float32Array(read.getMappedRange().slice(0))
      read.unmap()
      assert.ok(data.every(Number.isFinite))
      return data
    }
    const base = await sample({mixDoseC:0,mixDoseD:0,mixPattern:.8})
    const other = await sample({mixDoseC:0,mixDoseD:0,mixPattern:.8,liquidC:'Magma',liquidD:'Plasma'})
    assert.deepEqual(base,other)
    const pure = await sample({liquidB:'Water',liquidC:'Water',liquidD:'Water',mixPattern:1})
    const equal = await sample({liquidC:'Water',liquidD:'Honey',mixPattern:.9})
    for (let i=0;i<pure.length;i+=stride) {
      assert.equal(pure[i],1)
      assert.equal(pure[i+15],0,'matching ingredients must not form a foam boundary')
      near(equal[i]+equal[i+1],1)
      assert.equal(equal[i+2]+equal[i+3],0,'matching ingredients must shade only once')
    }
    // The primary ID is preserved for a dosed scene even when the
    // 100 mL base is entirely B. A zero-share inlet cannot tint it.
    const bOnly = await sample({liquidMix:100,mixPattern:.8})
    const bWithUnusedA = await sample({liquidMix:100,mixPattern:.8,...m.withLiquid('Magma')})
    assert.deepEqual(bOnly,bWithUnusedA)
    const names=['Water','Honey','Oil','Liquid metal']
    const color = (w,k) => names.reduce((sum,name,i)=>sum+w[i]*m.liquids[name].tint[k],0)
    for (const [patch,shares] of [
      [{},[.24,.16,.24,.36]],
      [{mixDoseC:0,mixDoseD:100},[.3,.2,0,.5]],
      [{mixDoseC:100,mixDoseD:0},[.3,.2,.5,0]],
      [{liquidMix:100,mixDoseC:200,mixDoseD:200},[0,.2,.4,.4]],
      [{liquidMix:0,mixDoseC:200,mixDoseD:200},[.2,0,.4,.4]],
    ]) {
      const data = await sample(patch)
      for (let k=0;k<4;k++) near(data[k],shares[k])
    }
    const data = await sample({mixPattern:1,mixBoundary:.04})
    const high=[0,0,0,0]
    for (let j=0;j<count;j++) {
      const row=data.subarray(j*stride,j*stride+stride)
      const [a,b,c,d]=row
      near(a+b+c+d,1)
      for (let k=0;k<4;k++) {
        assert.ok(row[k]>=0 && row[k]<=1)
        near(row[8+k],row[k])
        high[k]=Math.max(high[k],row[k])
      }
      for (let k=0;k<3;k++) {
        near(row[4+k],color(row,k))
        near(row[12+k],color([.24,.16,.24,.36],k))
        near(row[16+k],color(row,k))
      }
      near(row[7],a+.64*b+.19*c)
      near(row[19],.36)
    }
    assert.ok(high.every(x=>x>.8),JSON.stringify(high))
  } finally {
    release(fixture)
    device.destroy()
  }
})

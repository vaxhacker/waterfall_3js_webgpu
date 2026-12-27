import assert from 'node:assert/strict'
import {nativeGpu} from './base/tests/native-gpu.mjs'
import {withParts} from './final/tests/wgsl-parts.mjs'
const {gpu, globals:{GPUBufferUsage:B,GPUTextureUsage:T,GPUMapMode:M}}=nativeGpu(['backend=vulkan'])
const d=await (await gpu.requestAdapter()).requestDevice()
const code=await withParts(`
@group(0) @binding(0) var opaque:texture_2d<f32>;
@group(0) @binding(1) var<storage,read_write> data:array<u32>;
@compute @workgroup_size(8) fn checkEdge(@builtin(global_invocation_id) id:vec3u){
 let u=array<vec2f,8>(vec2f(0.,0.),vec2f(.25,.25),vec2f(.75,.25),vec2f(1.,.25),vec2f(.25,.75),vec2f(.25,1.),vec2f(.75,.75),vec2f(1.,1.));
 data[id.x]=u32(floe(u[id.x]));
}`,'pool')
try{
 const pipe=await d.createComputePipelineAsync({layout:'auto',compute:{module:d.createShaderModule({code}),entryPoint:'checkEdge'}})
 const opaque=d.createTexture({size:[2,2],format:'rgba16float',usage:T.COPY_DST|T.TEXTURE_BINDING})
 const out=d.createBuffer({size:32,usage:B.STORAGE|B.COPY_SRC})
 const values=d.createBuffer({size:32,usage:B.MAP_READ|B.COPY_DST})
 const group=d.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[{binding:0,resource:opaque.createView()},{binding:1,resource:{buffer:out}}]})
 for(const ice of [0,1,2,3]){
  let texels=new Float16Array(16)
  for(let k=0;k<4;k++)texels[k*4+3]=k===ice?117:91
  d.queue.writeTexture({texture:opaque},new Uint8Array(texels.buffer),{bytesPerRow:16},[2,2])
  const e=d.createCommandEncoder(),p=e.beginComputePass()
  p.setPipeline(pipe);p.setBindGroup(0,group);p.dispatchWorkgroups(1);p.end()
  e.copyBufferToBuffer(out,0,values,0,32);d.queue.submit([e.finish()])
  await values.mapAsync(M.READ)
  const seen=Array.from(new Uint32Array(values.getMappedRange()));values.unmap()
  assert.deepEqual(seen,[0,0,1,1,2,2,3,3].map(n=>Number(n===ice)))
  console.log('PASS texel',ice,'at',seen)
 }
} finally {d.destroy()}

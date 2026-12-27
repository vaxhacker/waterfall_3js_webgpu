import {readFileSync} from 'node:fs'
import { shaderProof } from './base/tests/shader-proof.mjs'
import assert from 'node:assert/strict'
const read = dir => readFileSync(dir+'/src/gpu/pool.wgsl','utf8')
const fragment = dir => {
 const s=read(dir)
 return s.slice(s.indexOf('\n',s.indexOf('}',s.indexOf('fn floe('))),s.indexOf('// Sparse, unequal'))
}
const reference = fragment('base').replace('fn trace(', 'fn sequential(')
const test=async dir=>{
 const code=`
 struct G { eye:vec4f, pool:vec4f, fx:vec4f }
 var<private> g:G;
 var<private> seed:u32;
 fn project(p:vec3f)->vec2f{return .5+p.xy/p.z;}
 fn point(uv:vec2f,z:f32)->vec3f{return vec3f((uv-.5)*z,z);}
 fn column(uv:vec2f)->u32{return u32(clamp(uv.x,0.,1.)*853.)+u32(clamp(uv.y,0.,1.)*512.)*17347u;}
 fn random(x:u32)->f32{
   var v=x*2654435761u+seed;
   v=(v^(v>>16u))*0x7feb352du;
   v=(v^(v>>15u))*0x846ca68bu;
   return f32(v^(v>>16u))*(1./4294967296.);
 }
 fn readDepth(uv:vec2f)->f32{
   let t=random(column(uv));
   if(seed%4u==0u){return .2+20.*t;}
   if(seed%4u==1u){return 5.+.35*sin(44.*uv.x)+.9*uv.y;}
   if(seed%4u==2u){return select(7.,1.5,t<.1);}
   return 35.;
 }
 fn floe(uv:vec2f)->bool{return random(513u+column(uv))<.2;}
 ${reference}
 ${fragment(dir)}
 @group(0) @binding(0) var<storage,read_write> result:array<vec4f>;
 @compute @workgroup_size(32) fn proof(@builtin(global_invocation_id) id:vec3u){
   seed=(id.y*1024u+id.x)*131u;
   g.fx.w=1.+f32(id.y%4u);
   g.pool.z=3.*random(41u);
   let start=.3+random(11u)*4.;
   let origin=start*vec3f(random(12u)-.5,random(13u)-.5,1.);
   let dir=normalize(vec3f(2.*random(15u)-1.,2.*random(16u)-1.,.3+random(19u)));
   let budget=.4+.6*random(29u);
   let a=sequential(origin,dir,.8,budget);
   let b=trace(origin,dir,.8,budget);
   result[id.y*1024u+id.x]=vec4f(abs(a-b),a.z);
 }`
 const data=await shaderProof(process.env.CASCADE_DAWN,code,1024,256)
 let n=0,max=0,flags=0,hits=0
 for(let i=0;i<data.length;i+=4){
  hits+=data[i+3]
  if(data[i+2]!==0)flags++
  if(data[i]!==0||data[i+1]!==0||data[i+2]!==0)n++
  max=Math.max(max,data[i],data[i+1])
 }
 console.log(JSON.stringify({dir,rays:data.length/4,hits,mismatches:n,flags,max}))
 assert.equal(n,0)
}
for (const dir of process.argv.slice(2)) await test(dir)

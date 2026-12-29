import { requestGraphics } from '@waterfallsim/studio/graphics/first-device'
import { ResourceGroup } from '@waterfallsim/studio/graphics/resources'
import type { Layout, Lens } from '@sorcerersimulator/sdk/projection'

/** One ray per fragment. Solid plans and material texels are shared with the CPU path. */
export const dungeonShader = `
struct Frame {
  camera:vec4f, screen:vec4f, map:vec4f, tint:vec4f, fire:vec4f,
}
@group(0) @binding(0) var<uniform> f:Frame;
@group(0) @binding(1) var<storage,read> grid:array<u32>;
@group(0) @binding(2) var atlas:texture_2d_array<f32>;
@vertex fn vertex(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
  return vec4f(vec2f(f32(i&1u),f32(i>>1u))*4.-1.,0.,1.);
}
fn tile(p:vec2i)->u32{
  if(any(p<vec2i(0))||any(p>=vec2i(f.map.xy))){return 1u;}
  return grid[p.y*i32(f.map.x)+p.x];
}
fn material(uv:vec2f,layer:i32)->vec3f{
  return textureLoad(atlas,vec2i(fract(uv)*128.),layer,0).rgb;
}
@fragment fn fragment(@builtin(position) pixel:vec4f)->@location(0) vec4f{
  let origin=f.camera.xy;
  let aim=f.camera.zw;
  let ray=aim+vec2f(-aim.y,aim.x)*((pixel.x-f.screen.x*.5)/f.screen.z);
  let slope=(pixel.y-f.screen.w)/f.screen.z;
  let ceiling=slope<0.;
  var dist=select(.54,.72,ceiling)/max(.00001,abs(slope));
  var p=vec2i(floor(origin));
  let step=select(vec2i(-1),vec2i(1),ray>=vec2f(0));
  let delta=1./max(vec2f(.000001),abs(ray));
  var ends=delta*select(fract(origin),1.-fract(origin),ray>=vec2f(0));
  var hit=0u;
  var side=false;
  for(var i=0;i<65;i++){
    side=ends.y<ends.x;
    let t=min(ends.x,ends.y);
    if(t>=dist){break;}
    if(side){p.y+=step.y;ends.y+=delta.y;}else{p.x+=step.x;ends.x+=delta.x;}
    hit=tile(p);
    if(hit>0u){dist=t;break;}
  }
  let point=origin+dist*ray;
  var shade=1.;
  var tex=vec3f(0.);
  var lamp=0.;
  if(hit!=0u){
    let uv=vec2f(fract(select(point.y,point.x,side)),(.72+slope*dist)/1.26);
    tex=material(uv,select(0,i32(hit),hit>=2u));
    let pillar=abs(uv.x-.5);
    if(hit==1u&&pillar>.426){
      tex=material(vec2f(uv.x*2.,uv.y*.52),0)*(.75+sin(44.*(pillar-.426))*.55);
      if(uv.y<.18||uv.y>.84){tex*=1.32;}
    }
    shade=select(.88,1.12,side)*(.5+.5*smoothstep(0.,.18,min(uv.y,1.-uv.y)));
    let diff=(uv-vec2f(.5,.425))*vec2f(1.,1.25);
    lamp=.43/(1.+14.*dot(diff,diff));
  }else{
    tex=material(point,select(1,0,ceiling));
    shade=select(.87,.36,ceiling);
    let sides=fract(point);
    let edge=min(sides,1.-sides);
    if(!ceiling){
      let gloss=pow(max(0.,1.-abs(sides.x-.5)*2.),3.);
      shade+=.22*gloss;
      lamp=.29*pow(1.-min(edge.x,edge.y),4.);
    }
  }
  let attenuation=1./(1.+dist*.19+dist*dist*.042);
  let fog=vec3f(.047,.096,.135)*f.tint.rgb;
  let pulse=.94+.04*sin(f.map.w*7.)+.03*cos(f.map.w*11.);
  var light=f.tint.rgb*(.92+dist*.14)+f.fire.rgb*(lamp*2.2*pulse+.26/(1.+dist));
  let film=tex*shade*light*1.47*f.map.z;
  let uv=pixel.xy/f.screen.xy-.5;
  let vignette=1.-dot(uv,uv)*1.13;
  return vec4f(mix(fog,film,attenuation)*vignette,1.);
}`
export interface DungeonGPU {
  draw(l: Layout, c: Lens, seconds: number): void
  destroy(): void
}
export async function createGPU(
  canvas: HTMLCanvasElement,
  textures: Uint8ClampedArray[],
  failed: (reason: string) => void,
): Promise<DungeonGPU> {
  const { device } = await requestGraphics()
  const group = new ResourceGroup()
  let disposed = false
  function destroy() {
    if (disposed) return
    disposed = true
    group.destroy()
    device.destroy()
  }
  try {
    const ctx = canvas.getContext('webgpu')
    if (!ctx) throw Error('Cannot create canvas context')
    const format = navigator.gpu.getPreferredCanvasFormat()
    ctx.configure({ device, format, alphaMode: 'opaque' })
    device.addEventListener('uncapturederror', e => {
      if (!disposed) failed(e.error.message)
    })
    void device.lost.then(info => {
      if (!disposed) failed(info.message || 'Device lost')
    })
    const module = device.createShaderModule({ code: dungeonShader, label: 'Salt Cloister' })
    const pipeline = await device.createRenderPipelineAsync({
      layout: 'auto',
      vertex: { module, entryPoint: 'vertex' },
      fragment: { module, entryPoint: 'fragment', targets: [{ format }] },
    })
    const frame = group.upload(device, 'Camera', new Float32Array(20), GPUBufferUsage.UNIFORM)
    const grid = group.upload(device, 'Floor', new Uint32Array(961), GPUBufferUsage.STORAGE)
    const texture = group.add(
      device.createTexture({
        size: [128, 128, 4],
        format: 'rgba8unorm',
        usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING,
      }),
    )
    textures.forEach((data, i) => {
      device.queue.writeTexture(
        { texture, origin: [0, 0, i] },
        new Uint8Array(data),
        { bytesPerRow: 512 },
        [128, 128, 1],
      )
    })
    const bindings = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: frame } },
        { binding: 1, resource: { buffer: grid } },
        { binding: 2, resource: texture.createView({ dimension: '2d-array' }) },
      ],
    })
    let previous: Layout | undefined
    return {
      destroy,
      draw(l, c, t) {
        if (previous !== l) {
          device.queue.writeBuffer(grid, 0, l.grid)
          previous = l
        }
        device.queue.writeBuffer(
          frame,
          0,
          new Float32Array([
            c.x,
            c.y,
            c.dx,
            c.dy,
            c.width,
            c.height,
            c.focal,
            c.horizon,
            l.width,
            l.height,
            l.light,
            t,
            ...l.tint,
            0,
            ...l.fire,
            0,
          ]),
        )
        const encoder = device.createCommandEncoder()
        const pass = encoder.beginRenderPass({
          colorAttachments: [
            { view: ctx.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store' },
          ],
        })
        pass.setPipeline(pipeline)
        pass.setBindGroup(0, bindings)
        pass.draw(3)
        pass.end()
        device.queue.submit([encoder.finish()])
      },
    }
  } catch (e) {
    destroy()
    throw e
  }
}

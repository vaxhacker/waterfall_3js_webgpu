var R=`// One temporary pass. The ground comes from the landscape worker. Two curved
// surfaces follow the brink and the landing of the selected watercourse.
struct View {
  vp: mat4x4f,
  eye: vec4f,
  sun: vec4f,
  tint: vec4f,
  impact: vec4f,
  detail: vec4f, // Pool, stone, finishing light. The sheet always draws in full.
}

@group(0) @binding(0) var<uniform> view: View;

struct Point {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) tags: vec2f,
  @location(3) @interpolate(flat) surface: u32,
}

@vertex
fn bank(
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) tags: vec2f,
  @builtin(instance_index) surface: u32,
) -> Point {
  var world = p;
  if (surface == 2u) {
    let t = view.eye.w;
    world.z += tags.y * (.043 * sin(tags.x * 37. + t * 3.2) + .018 * sin(tags.x * 85. - t));
  }
  var pos = view.vp * vec4f(world, 1.);
  if (surface == 3u) {
    pos = vec4f(p.xy, .999999, 1.);
  }
  return Point(pos, world, n, tags, surface);
}

fn grain(p: vec2f) -> f32 {
  let q = fract(p * vec2f(.1031, .11369));
  let v = q + dot(q, q.yx + vec2f(19.19));
  return fract(v.x * v.y);
}

fn noise(p: vec2f) -> f32 {
  let f = fract(p);
  let w = f * f * (3. - 2. * f);
  let i = floor(p);
  return
    mix(
      mix(grain(i), grain(i + vec2f(1., 0.)), w.x),
      mix(grain(i + vec2f(0., 1.)), grain(i + vec2f(1.)), w.x),
      w.y,
    );
}

@fragment
fn shade(v: Point) -> @location(0) vec4f {
  let t = view.eye.w;
  let light = view.sun.xyz;
  let day = view.sun.w;
  let sky = mix(vec3f(.11, .19, .25), vec3f(.67, .83, .87), day);
  if (v.surface == 3u) {
    let glow = max(0., 1. - length(v.p.xy - vec2f(.44, .78)));
    return vec4f(sky * (1. - .16 * v.p.y) + vec3f(.42, .31, .16) * day * glow * glow, 1.);
  }
  let p = v.p;
  let toEye = normalize(view.eye.xyz - p);
  let haze = smoothstep(4., 45., distance(p, view.eye.xyz)) * mix(.65, .85, view.detail.z);
  let water = mix(vec3f(.055, .21, .24), view.tint.rgb, .34);
  var rgb: vec3f;
  if (v.surface == 2u) {
    // The second coordinate is flight time. Equal intervals cover more
    // height as the sheet accelerates on the way down.
    let u = v.tags.x;
    let f = v.tags.y;
    let along = f - t * .87;
    let lane = u * 78. + .9 * sin(u * 18. + f * 2.) + .22 * sin(t + u * 35.);
    let jet = noise(vec2f(lane * .23, along * 2.));
    let lines = noise(vec2f(lane, along * 7.)) + noise(vec2f(lane * 3.7, along * 12.)) * .52;
    if (abs(u) + .09 * (1. - jet) + .035 * f * lines > 1.) {
      discard;
    }
    // Break the straight, uniformly lit curtain into shaded folds.
    let fold = noise(vec2f(lane * .08 + .7 * f, along * 1.4));
    let foam = clamp(.04 + lines * .39 + .34 * jet + .34 * fold + .16 * f, 0., 1.);
    rgb = mix(water, vec3f(.93, .98, .99), foam) * (.48 + .52 * day);
    rgb *= .73 + .22 * fold + .16 * u;
  } else if (v.surface == 1u) {
    let relative = p.xz - view.impact.xz;
    let radius = length(relative * vec2f(.53, 1.));
    // Keep irregular ripples from the first frame. Straight rings stand
    // out when the water is seen from low down.
    let surge = noise(p.xz * 2. + vec2f(0., -t));
    var jitter = .5;
    let wave = select(0., sin(radius * 17. - t * 8. + surge * 3.), view.impact.w > 0.);
    if (view.detail.x > 0.) {
      jitter = mix(.5, noise(p.xz * vec2f(5., 31.) + vec2f(.5 * t, wave)), view.detail.x);
    }
    let fresnel = pow(1. - abs(toEye.y), 3.);
    let reflected = sky * (.52 + .3 * surge + .18 * jitter);
    rgb = mix(water * (.6 + .4 * day), reflected, .1 + .7 * fresnel);
    rgb += vec3f(.11, .17, .17) * pow(jitter, 3.) * view.detail.z + mix(.012, .025, view.detail.x) * wave;
    let foam = (1. - smoothstep(.85, 3., radius + .32 * wave + .65 * surge)) * view.impact.w;
    let trail = 1. - smoothstep(.3, 3.2, abs(relative.x + jitter - .5));
    rgb += sky * trail * (.06 + .34 * jitter * jitter) * view.impact.w;
    rgb = mix(rgb, vec3f(.78, .92, .93), foam * (.4 + .6 * jitter) * mix(.42, 1., view.detail.x));
  } else {
    let n = v.n / max(.001, length(v.n));
    let facing = clamp(.32 + .68 * dot(n, light), 0., 1.);
    let q = p.xz + vec2f(.65, .58) * p.y;
    // The fine octaves contribute .19 on average, even before we sample them.
    let rock = noise(q * 1.7) * .62;
    var mottling = rock + .19;
    if (view.detail.y > 0.) {
      let fine = rock + noise(q * 8.) * .27 + .11 * noise(q * 48.);
      mottling = mix(mottling, fine, view.detail.y);
    }
    let foliage = smoothstep(.49, .76, mottling + .32 * n.y);
    let stone = mix(vec3f(.18, .2, .21), vec3f(.5, .46, .4), mottling);
    var base = mix(stone, vec3f(.25, .39, .21), foliage);
    if (v.tags.x >= 4. && v.tags.x < 11.) {
      base = mix(vec3f(.08, .2, .16), vec3f(.32, .52, .26), mottling);
    }
    let rim = pow(1. - min(1., abs(dot(n, toEye))), 3.);
    rgb = base * (.46 + (.38 + .75 * day) * facing) + sky * rim * .10 * view.detail.z;
    rgb *= mix(.56, 1., smoothstep(.0, 1.4, p.y)) * (.48 + .94 * mottling);
  }
  // Distance from the camera ray to the landing. Veil both sides of
  // the waterline so the sheet meets spray instead of a hard seam.
  let delta = view.impact.xyz - p;
  let spray = delta - toEye * clamp(dot(delta, toEye), 0., distance(p, view.eye.xyz));
  let mist = view.impact.w * (1. - smoothstep(.15, 2.6, length(spray * vec3f(.54, 1.3, 1.))));
  let air = mix(rgb, sky, haze * .65);
  return vec4f(mix(air, sky + .21 * day, mist * .58), 1.);
}
`;var j={arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"},{shaderLocation:2,offset:24,format:"float32x2"}]},ue={arrayStride:64,stepMode:"instance",attributes:Array.from({length:4},(e,t)=>({shaderLocation:3+t,format:"float32x4",offset:16*t}))};var F=new WeakMap;function I(e,t){let a=F.get(e);return a||(a=Y(e,t).catch(()=>{}),F.set(e,a)),a}async function Y(e,t){let a="Loading landscape",r=e.createShaderModule({label:a,code:R});return e.createRenderPipelineAsync({label:a,layout:"auto",vertex:{module:r,entryPoint:"bank",buffers:[j]},fragment:{module:r,entryPoint:"shade",targets:[{format:t}]},depthStencil:{format:"depth24plus",depthWriteEnabled:!0,depthCompare:"less"}})}function V(e,t){let a=e.getContext("2d",{alpha:!1});if(!a)throw Error("The screen could not be opened.");let r,o,p=0;return{destroy(){r?.destroy(),o?.destroy()},getCurrentTexture(){let{width:n,height:i}=e;return r?.width===n&&r.height===i||(r?.destroy(),o?.destroy(),r=t.createTexture({size:[n,i],format:"rgba8unorm",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC}),p=Math.ceil(n/64)*256,o=t.createBuffer({size:p*i,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})),r},copy(n){n.copyTextureToBuffer({texture:r},{buffer:o,bytesPerRow:p},[r.width,r.height])},async present(){await o.mapAsync(GPUMapMode.READ);try{let n=new Uint8ClampedArray(o.getMappedRange());a.putImageData(new ImageData(n,p/4,r.height),0,0)}finally{o.unmap()}}}}function K(e){let t=e[16],a=Math.max(.2,e[17]),r=e[18],o=t-e[0],p=a-e[1],n=r-e[2],i=Math.hypot(o,p,n),c=Math.hypot(o,n);if(!c||!Number.isFinite(i))throw Error("Invalid opening camera.");let P=o/i,g=p/i,b=n/i,h=n/c,f=-o/c,y=g*f,U=c/i,k=-g*h,s=1/Math.tan(e[3]*Math.PI/360),w=.07,v=160,d=v/(w-v),l=-(t*P+a*g+r*b);return e[17]=a,e.set([0,s*y,d*P,-P,0,s*U,d*g,-g,0,s*k,d*b,-b,0,-s*(t*y+a*U+r*k),d*(l+w),-l]),m=>{e[0]=s*h/m,e[8]=s*f/m,e[12]=-s*(t*h+r*f)/m}}async function $(e){let t=/Linux/.test(navigator.userAgent)&&/Firefox\//.test(navigator.userAgent),a=t?"rgba8unorm":navigator.gpu.getPreferredCanvasFormat();return{copy:t,format:a,pipeline:await I(e,a)}}async function Pe(e,t,a,r,o,p){r.throwIfAborted();let[n,i,c,P]=new Uint32Array(a,0,4);if(P!==1||!n||n%8||!i||i%3||!c||c<72||c%24||(40+n+i+c)*4!==a.byteLength)throw Error("Incomplete opening landscape.");let{copy:g,format:b,pipeline:h}=await $(t);if(r.throwIfAborted(),!h)throw Error("Cannot prepare the opening landscape.");let f=g?V(e,t):void 0,y=f?void 0:e.getContext("webgpu"),U=f??y;if(!U)throw Error("Opening surface unavailable.");let k=[],s,w=0;function v(){r.removeEventListener("abort",v),cancelAnimationFrame(w),s?.destroy();for(let l of k)l.destroy();y?.unconfigure(),f?.destroy()}function d(l,m){let G=t.createBuffer({size:l.byteLength,usage:m|GPUBufferUsage.COPY_DST});return k.push(G),t.queue.writeBuffer(G,0,l),G}r.addEventListener("abort",v,{once:!0});try{y?.configure({device:t,format:b,alphaMode:"opaque"});let l=d(new Float32Array(a,160,n),GPUBufferUsage.VERTEX),m=d(new Uint32Array(a,160+n*4,i),GPUBufferUsage.INDEX),G=d(new Float32Array(a,160+(n+i)*4,c),GPUBufferUsage.VERTEX),x=new Float32Array(a,16,36).slice(),W=K(x),H=x[19],q=d(x,GPUBufferUsage.UNIFORM),N=t.createBindGroup({layout:h.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:q}}]}),D=matchMedia("(prefers-reduced-motion: reduce)"),A=0,B=0,O=0,C=T=>{r.aborted||z(T).catch(M=>{r.aborted||(p(),console.warn("The opening preview stopped drawing.",M))})},z=async T=>{let M=Math.min(1,1280/Math.max(innerWidth,innerHeight,1)),S=Math.max(1,Math.round(innerWidth*M)),L=Math.max(1,Math.round(innerHeight*M));if(!s||S!==e.width||L!==e.height)s?.destroy(),e.width=S,e.height=L,W(S/L),s=t.createTexture({size:[S,L],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT});else if(document.hidden||D.matches||T-O<30){w=requestAnimationFrame(C);return}A&&!D.matches&&(B+=Math.min(.1,Math.max(0,T-O)/1e3)),O=T,x[19]=B*H,t.queue.writeBuffer(q,0,x);let E=t.createCommandEncoder(),u=E.beginRenderPass({colorAttachments:[{view:U.getCurrentTexture().createView(),clearValue:[.1,.2,.25,1],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:s.createView(),depthLoadOp:"clear",depthClearValue:1,depthStoreOp:"discard"}});u.setPipeline(h),u.setBindGroup(0,N),u.setVertexBuffer(0,l),u.setIndexBuffer(m,"uint32"),u.drawIndexed(i),u.setVertexBuffer(0,G),u.draw(6,1,3,1),u.draw(c/8-9,1,9,2),u.draw(3,1,0,3),u.end(),f?.copy(E),t.queue.submit([E.finish()]),await(f?f.present():t.queue.onSubmittedWorkDone()),r.throwIfAborted(),e.dataset.time=String(x[19]),e.dataset.frame=String(++A),A===2&&(e.hidden=!1),A===4&&o(),w=requestAnimationFrame(C)};await z(performance.now())}catch(l){throw r.aborted||v(),l}}export{$ as compileOpening,Pe as openingPlayer};

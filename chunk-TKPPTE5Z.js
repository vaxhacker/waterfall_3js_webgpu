import{a as Re}from"./chunk-JT7J2QL2.js";import{f as Ce}from"./chunk-E2V5ZL7X.js";var Rl=[2048,1024,512];function Ae(l,e,a,r){let i=Math.min(l,e);return a&&i>0&&(i<=600||!r&&i<=1024)}function Al(l,e,a=!1){return a?l?1024:2048:e?.edge&&e.edge<=960?512:e?.quality==="Low"?1024:e?.quality==="Ultra"&&!e.edge?2048:l?1024:2048}function $(l=globalThis.navigator){if(!l)return!1;let{platform:e,userAgent:a,maxTouchPoints:r}=l;return/iPhone|iPad|iPod/i.test(a)||r>1&&(/^Mac/.test(e)||/Macintosh/i.test(a))}var B="waterfallsim.graphics-opening",$t=5*6e4,Q=class{constructor(e){this.store=e}store;token="";begin(e=Date.now()){try{let a=Number(this.store.getItem(B));return this.mark(e),a>0&&e>=a&&e-a<$t}catch{return!1}}mark(e=Date.now()){this.token=String(e);try{this.store.setItem(B,this.token)}catch{}}complete(){try{this.store.getItem(B)===this.token&&this.store.removeItem(B)}catch{}}};function Dl(){try{return new Q(sessionStorage)}catch{return}}async function ea(l=$()){let e=navigator.gpu;if(l){if(!e?.requestAdapter)throw Error("WebGPU is unavailable. Open the HTTPS site in Safari on iOS or iPadOS 26 or later.");let i=await e.requestAdapter();if(!i)throw Error("WebGPU did not provide a graphics device. Close other graphics tabs and try again.");return{adapter:i,device:await i.requestDevice()}}let a=await e?.requestAdapter({powerPreference:"high-performance"});if(!a)throw new Error("WebGPU is unavailable. Enable hardware acceleration in a WebGPU browser and open this page over HTTPS or localhost.");let r=await a.requestDevice({requiredFeatures:a.features.has("timestamp-query")?["timestamp-query"]:[],requiredLimits:{maxTextureDimension2D:Math.min(16384,a.limits.maxTextureDimension2D)}});return{adapter:a,device:r}}function Wl(){let l=globalThis.waterfallOpening;if(!l?.graphics)return ea();let e=l.graphics;return delete l.graphics,e}function Ol(){let l=globalThis.waterfallOpening,e=l?.terrain;return e&&delete l.terrain,e}function ta({info:l}){let e=l?.description||[l?.vendor,l?.architecture].filter(Boolean).join(" ");return!!l?.isFallbackAdapter||/llvmpipe|swiftshader|software rasterizer/i.test(e)}var aa=()=>$()||Ae(screen.width,screen.height,matchMedia("(pointer: coarse)").matches,matchMedia("(hover: hover)").matches);function Ml(l){let e=globalThis.waterfallOpening;!e?.graphics||aa()||(e.pipelines=e.graphics.then(({adapter:a,device:r})=>ta(a)?void 0:l(r),()=>{}))}function El(){let l=globalThis.waterfallOpening,e=l?.pipelines;return e&&delete l.pipelines,e}var ee=(l,e)=>`vec2f(${l.toFixed(7)},${e.toFixed(7)})`,la=Ce.map((l,e)=>{let{lines:a,rings:r}=Re[l],i=c=>`d=min(d,${c});`;return`case ${e}: {
    ${r.slice(1).map(([c,o,m])=>i(`abs(length(p-${ee(c,o)})-${m})`)).join(`
`)}
    ${a.map(([c,o])=>i(`altarLine(p-${ee(...c)},${ee(o[0]-c[0],o[1]-c[1])})`)).join(`
`)}
  }`}),Ie=`
fn altarLine(q:vec2f,line:vec2f)->f32{
  return length(q-line*sat(dot(q,line)/dot(line,line)));
}

fn altarDistance(p:vec2f)->f32{
  var d=abs(length(p)-.432);
  switch i32(g.altarCut.x) {
    ${la.join(`
`)}
    default: {}
  }
  return d;
}
`;var te=`// Parallax from the stored radial distance. Refine the intersection
// with the range sphere twice. On silhouettes fall back toward the
// uncorrected local ray to keep remote scenery continuous.
struct LocalHit { color:vec3f, offset:vec3f }
fn localHit(world:texture_cube<f32>,offset:vec3f,rayDirection:vec3f,rough:f32,cone:f32)->LocalHit{
  let tangent=offset-rayDirection*dot(offset,rayDirection);
  let footprint=f32(textureDimensions(world).x)*max(.51*cone,.27*rough*rough);
  let level=clamp(log2(max(1.,footprint)),0.,5.);
  var direction=rayDirection;
  var hit=textureSampleLevel(world,linear,direction,level);
  for(var i=0u;i<2u;i++){
    // Offset perpendicular to the ray divided by distance is sin(theta).
    let lateral=tangent*hit.a;
    let scale=dot(lateral,lateral);
    let trust=1.-smoothstep(.45,1.2,scale);
    let corrected=rayDirection*sqrt(max(.03,1.-scale))+lateral;
    direction=normalize(mix(rayDirection,corrected,trust));
    hit=textureSampleLevel(world,linear,direction,level);
  }
  return LocalHit(hit.rgb,direction/max(.00001,hit.a));
}

fn reflectedScene(world:texture_cube<f32>,offset:vec3f,rayDirection:vec3f,rough:f32,cone:f32)->vec3f{
  return localHit(world,offset,rayDirection,rough,cone).color;
}
`;var De=`// Instanced liquid lenses over the finished waterfall and pool.
// Center + equatorial radius, polar radius + dye + phase + volume radius,
// optional partner + blend length.
struct Globule {
  ball:vec4f,
  form:vec4f,
  link:vec4f, // neighbour, blend length, impulse age, reserved
  strike:vec4f, // outward normal at impact, strength
}
struct Suspension {
  liquid:vec4f, // index, mirror, absorption, inherited material
  hue:vec4f, // hue, spread, amount, emission
  finish:vec4f, // roughness, ripple, light, image distance
  film:vec4f, // dispersion, strength, thickness, quality
  counts:vec4f,
  profile:vec4f,
  rotation:vec4f,
  mesh:vec4f,
  glints:vec4f,
  probe:vec4f,
  drops:array<Globule,240>,
}
@group(1) @binding(0) var imageBehind:texture_2d<f32>;
@group(1) @binding(1) var<uniform> groupLens:Suspension;
@group(1) @binding(2) var localWorld:texture_cube<f32>;

struct OrbWindow {
  @builtin(position) clip:vec4f,
  @location(0) uv:vec2f,
  @location(1) @interpolate(flat) index:u32,
  @location(2) point:vec3f,
  @location(3) slope:vec3f,
}
struct OrbPixel {
  @location(0) color:vec4f,
  @builtin(frag_depth) depth:f32,
  @location(1) dry:vec4f,
  @location(2) wet:vec4f,
  @location(3) matte:vec4f,
}
fn orbScale(d:Globule)->vec3f { return vec3f(d.ball.w,d.form.x,d.ball.w); }
fn orbBound(d:Globule)->f32 {return max(d.ball.w,d.form.x);}
fn orbFlip()->vec3f {return vec3f(1.,1.-2.*g.detail.z,1.);}
fn partner(d:Globule)->Globule{return groupLens.drops[u32(max(0.,d.link.x-1.))];}

// The first N forms use a mesh. A half-turn shifts the closing section
// by exactly half its sample count. Evaluate that column at u=0 to share
// bit-identical positions and normals with the opening edge.
fn ribbonRotate(point:vec3f)->vec3f {
  let a=groupLens.rotation;
  let d=point.y*a.y+point.z*a.x;
  return vec3f(point.x*a.z+d*a.w,point.y*a.x-point.z*a.y,d*a.z-point.x*a.w);
}
fn ribbonVertex(id:u32,index:u32,d:Globule)->OrbWindow{
  let loc=id%6u;
  let steps=u32(groupLens.mesh.x);
  let sides=u32(groupLens.mesh.y);
  let col=(id/6u)/sides+select(0u,1u,loc==1u||loc==4u||loc==5u);
  let row=(id/6u)%sides+select(0u,1u,loc==2u||loc==3u||loc==5u);
  let twist=groupLens.counts.w;
  let shift=select(0u,sides/2u,col==steps&&(u32(abs(twist)*2.)&1u)!=0u);
  let u=f32(col%steps)*(2.*PI)/f32(steps);
  let v=f32((row+shift)%sides)*(2.*PI)/f32(sides);
  let widths=groupLens.profile.xy;
  let xy=widths*vec2f(cos(v),sin(v));
  let gxy=xy/(widths*widths);
  let alpha=groupLens.profile.z+twist*u;
  let c=cos(alpha);
  let s=sin(alpha);
  let radial=vec3f(cos(u),0.,sin(u));
  let axis=vec3f(0.,1.,0.);
  let radius=groupLens.profile.w+xy.x*c-xy.y*s;
  let gradient=radial*(gxy.x*c-gxy.y*s)+axis*(gxy.x*s+gxy.y*c)
              +vec3f(-radial.z,0.,radial.x)*(twist*(gxy.x*xy.y-gxy.y*xy.x)/radius);
  let normal=normalize(ribbonRotate(gradient)/orbScale(d));
  let p=d.ball.xyz+orbScale(d)*ribbonRotate(radial*radius+axis*(xy.x*s+xy.y*c));
  return OrbWindow(g.vp*vec4f(scenePoint(p),1.),vec2f(0.),index,p,normal);
}


@vertex fn sphereVS(@builtin(vertex_index) id:u32, @builtin(instance_index) index:u32)->OrbWindow {
  let d=groupLens.drops[index];
  if(index<u32(groupLens.counts.z)){return ribbonVertex(id,index,d);}
  let empty=OrbWindow(vec4f(-2.,-2.,0.,1.),vec2f(0.),index,vec3f(0.),vec3f(0.));
  if(d.link.x<0.){return empty;}
  var c=d.ball.xyz;
  var r=orbBound(d);
  if(d.link.x>0.){
    let b=partner(d);
    let offset=b.ball.xyz-c;
    let lengthAB=max(1e-6,length(offset));
    let bound=max(max(r,orbBound(b)),.5*(lengthAB+r+orbBound(b)));
    c+=offset*sat((bound-r)/lengthAB);
    r=bound+.55*d.link.y;
  }
  // Bound the full 3-D cluster in homogeneous clip space. Intersecting
  // the near plane promotes only that cluster to a full-screen quad.
  let q=g.vp*vec4f(scenePoint(c),1.);
  if(q.w+r<=.07){return empty;}
  var lo=vec2f(-1.);
  var hi=vec2f(1.);
  if(q.w>r+.07){
    let range=r*vec2f(length(vec3f(g.vp[0].x,g.vp[1].x,g.vp[2].x)),
                       length(vec3f(g.vp[0].y,g.vp[1].y,g.vp[2].y)));
    let left=q.xy-range;
    let right=q.xy+range;
    lo=max(lo,min(left/(q.w+r),left/(q.w-r)));
    hi=min(hi,max(right/(q.w+r),right/(q.w-r)));
    if(any(lo>=hi)){return empty;}
  }
  let unit=vec2f(select(0.,1.,id==1u||id==4u||id==5u),select(0.,1.,id==2u||id==3u||id==5u));
  let ndc=mix(lo,hi,unit);
  return OrbWindow(vec4f(ndc,0.,1.),ndc*vec2f(.5,-.5)+.5,index,vec3f(0.),vec3f(0.));
}

// Solve both intersections in the local metric. Projection to the line's
// closest point avoids cancellation for millimetre beads far from the eye.
fn sphereChord(origin:vec3f,dir:vec3f,center:vec3f,axes:vec3f)->vec2f {
  let u=(origin-center)/axes;
  let v=dir/axes;
  let a=dot(v,v);
  let midpoint=-dot(u,v)/a;
  let closest=u+v*midpoint;
  let residual=1.-dot(closest,closest);
  if(residual<=0.){return vec2f(1e6,-1e6);}
  let halfChord=sqrt(residual/a);
  return vec2f(midpoint-halfChord,midpoint+halfChord);
}
fn ellipsoidNormal(p:vec3f,d:Globule)->vec3f{
  let scale=orbScale(d);
  return normalize((p-d.ball.xyz)/(scale*scale));
}
fn orbDistance(p:vec3f,d:Globule)->f32 {
  return (length((p-d.ball.xyz)/orbScale(d))-1.)*min(d.form.x,d.ball.w);
}
// A bounded polynomial smooth minimum makes the neck differentiable.
// Distance and gradient use the same blend, including unequal radii.
fn fused(p:vec3f,a:Globule,b:Globule)->vec2f{
  let sa=orbDistance(p,a);
  let sb=orbDistance(p,b);
  let k=max(.00001,a.link.y);
  let weight=sat(.5+.5*(sa-sb)/k);
  return vec2f(mix(sa,sb,weight)-k*weight*(1.-weight),weight);
}
fn pairGradient(p:vec3f,a:Globule)->vec3f{
  let scale=orbScale(a);
  let delta=(p-a.ball.xyz)/scale;
  return delta/max(length(delta),.000001)/scale*min(a.form.x,a.ball.w);
}
// Restrict tracing to a joined pair. All isolated lenses use just the
// analytic entry and exit. The bracket limits work even on grazing rays.
fn pairFirst(origin:vec3f, dir:vec3f, a:Globule, b:Globule, lower:f32)->f32{
  let ae=orbScale(a)*(1.+.251*a.link.y/min(a.ball.w,a.form.x));
  let be=orbScale(b)*(1.+.251*a.link.y/min(b.ball.w,b.form.x));
  let ta=sphereChord(origin,dir,a.ball.xyz,ae);
  let tb=sphereChord(origin,dir,b.ball.xyz,be);
  let stop=max(ta.y,tb.y);
  var t=max(lower,min(ta.x,tb.x));
  if(t>stop){return -1.;}
  let tolerance=max(.000015,.00033*min(a.form.w,b.form.w));
  let limit=select(26u,44u,groupLens.film.w>=2.);
  for(var i=0u;i<limit;i++){
    let d=fused(origin+dir*t,a,b).x;
    if(d<tolerance){return t;}
    t+=d;
    if(t>stop){break;}
  }
  let ta0=sphereChord(origin,dir,a.ball.xyz,orbScale(a)).x;
  let tb0=sphereChord(origin,dir,b.ball.xyz,orbScale(b)).x;
  let t0=min(ta0,tb0);
  if(t0>=lower && t0<1e5){return t0;}
  return -1.;
}

// The reflected ray can cross many sky texels in one pixel, especially on
// a small bead. Measure angles in direction space, across the longitude seam.
fn orbCone(dir:vec3f)->f32{
  let dx=dpdx(dir);
  let dy=dpdy(dir);
  return min(.35,g.sampling.x*sqrt(.5*(dot(dx,dx)+dot(dy,dy))));
}
fn orbSky(dir:vec3f,rough:f32,cone:f32)->vec3f{
  let texels=cone*f32(textureDimensions(radianceMap).y)/PI;
  return environment(dir,max(rough,log2(max(1.,texels))/7.));
}
// Limit each axis separately. Adjacent rays can leave through different
// interfaces at a critical angle; never average across the whole scene.
fn orbAxis(step:vec2f)->vec2f{
  let span=max(.001,length(step));
  return step*(.25*clamp(span-1.,0.,5.)/span);
}
fn orbTap(uv:vec2f,halfTexel:vec2f)->vec3f{
  return textureSampleLevel(imageBehind,linear,clamp(uv,halfTexel,1.-halfTexel),0.).rgb;
}
// The back buffer has no mip chain. Integrate a locally minified image
// with four bilinear samples aligned to the projected refraction footprint.
fn orbView(p:vec3f,dir:vec3f,rough:f32)->vec3f{
  let cone=orbCone(dir);
  let skyColor=orbSky(dir,rough,cone);
  if(g.detail.z>0.){
    // A below-water view through glass cannot read the main camera's
    // unfinished image. Its exit ray sees the same world, even off screen.
    if(groupLens.probe.w<=0.){return skyColor;}
    let light=reflectedScene(localWorld,p-groupLens.probe.xyz,dir,rough,cone);
    return mix(skyColor,light,groupLens.probe.w);
  }
  let pr=g.vp*vec4f(p+dir*groupLens.finish.w,1.);
  let uv=pr.xy/max(.07,pr.w)*vec2f(.5,-.5)+.5;
  let size=vec2f(textureDimensions(imageBehind));
  let dx=orbAxis(dpdx(uv)*size*g.sampling.x)/size;
  let dy=orbAxis(dpdy(uv)*size*g.sampling.x)/size;
  let edge=min(uv,1.-uv);
  let weight=smoothstep(0.,.068,min(edge.x,edge.y));
  if(pr.w<=.07 || weight==0.){return skyColor;}
  let halfTexel=.5/size;
  if(groupLens.film.w<2. || (all(dx==vec2f(0.)) && all(dy==vec2f(0.)))){
    return mix(skyColor,orbTap(uv,halfTexel),weight);
  }
  let sample=.25*(orbTap(uv+dx+dy,halfTexel)+orbTap(uv-dx-dy,halfTexel)
                 +orbTap(uv+dx-dy,halfTexel)+orbTap(uv-dx+dy,halfTexel));
  return mix(skyColor,sample,weight);
}

// Trace the refracted ray through an ellipsoid. TIR at the far boundary
// redirects the ray for one internal bounce before the environment fallback.
struct OrbExit {origin:vec3f,direction:vec3f,path:f32,gain:f32}
fn orbRay(p:vec3f,dir:vec3f,n:vec3f,eta:f32,a:Globule,ribbon:bool)->OrbExit{
  let inner=refract(dir,n,1./eta);
  if(ribbon){
    let thickness=2.*groupLens.profile.y*a.form.w/max(.12,abs(dot(inner,n)));
    return OrbExit(p+inner*thickness,normalize(mix(dir,inner,.52)),thickness,1.);
  }
  let b=partner(a);
  var lengthA=sphereChord(p,inner,a.ball.xyz,orbScale(a)).y;
  var lengthB=-1.;
  if(a.link.x>0.){
    let interval=sphereChord(p,inner,b.ball.xyz,orbScale(b));
    if(lengthA<0.||interval.x<=lengthA+a.link.y*.5){lengthB=interval.y;}
  }
  var lens=a;
  if(lengthB>lengthA){lens=b;}
  var path=max(lengthA,lengthB);
  // A ray on the bridge alone can miss both undeformed surfaces.
  if(path<=0.){path=max(.00001,a.link.y*.5);}
  var exit=p+inner*path;
  var outward=ellipsoidNormal(exit,lens);
  if(a.link.x>0.){
    let v=fused(exit,a,b);
    let blended=mix(pairGradient(exit,a),pairGradient(exit,b),v.y);
    if(dot(blended,inner)>.22) {
      exit-=inner*clamp(v.x/dot(blended,inner),-.49*a.link.y,.49*a.link.y);
      outward=normalize(blended);
    }
  }
  var outgoing=refract(inner,-outward,eta);
  var weight=1.;
  if(dot(outgoing,outgoing)<.1){
    let bounce=reflect(inner,outward);
    let hop=max(.00001,sphereChord(exit,bounce,lens.ball.xyz,orbScale(lens)).y);
    path+=hop;
    exit+=bounce*hop;
    outward=ellipsoidNormal(exit,lens);
    outgoing=refract(bounce,-outward,eta);
    if(dot(outgoing,outgoing)<.1){outgoing=reflect(dir,n);weight=.38;}
  }
  return OrbExit(exit,outgoing,path,weight);
}
// Keep derivative-based filtering outside the shape-dependent branch.
fn orbTransmit(p:vec3f,dir:vec3f,n:vec3f,eta:f32,a:Globule,coat:vec3f,ribbon:bool)->vec3f{
  let hit=orbRay(p,dir,n,eta,a,ribbon);
  let clarity=exp(-groupLens.liquid.z*hit.path*(1.04-coat));
  let background=orbView(hit.origin,hit.direction,groupLens.finish.x);
  return hit.gain*mix(.088*coat,background,clarity);
}

// Follow one more ray analytically. The terminating material only reads
// the existing, form-free surroundings cube. Neither the live color target
// nor a previous frame can leak into a reflection.
struct ReturnHit { t:f32, index:u32, n:vec3f, coverage:f32 }

fn ribbonLocal(v:vec3f)->vec3f{
  let a=groupLens.rotation;
  let d=v.x*a.w+v.z*a.z;
  return vec3f(v.x*a.z-v.z*a.w,v.y*a.x+d*a.y,d*a.x-v.y*a.y);
}

// Same elliptical cross section and twist as ribbonVertex and RibbonProfile.
// The outer ellipsoid only bounds the search. A ray through the hole misses.
fn ribbonReturn(p:vec3f,dir:vec3f,index:u32,start:f32,stop:f32)->ReturnHit{
  let a=groupLens.drops[index];
  let axes=orbScale(a);
  let o=ribbonLocal((p-a.ball.xyz)/axes);
  let v=ribbonLocal(dir/axes);
  let scale=inverseSqrt(dot(v,v));
  let widths=groupLens.profile.xy;
  let twist=groupLens.counts.w;
  var t=start;
  for(var step=0u;step<18u;step++){
    if(t>=stop){break;}
    let q=o+t*v;
    let r=max(.00001,length(q.xz));
    let offset=vec2f(r-groupLens.profile.w,q.y);
    let tube=length(offset)-widths.x;
    if(tube>.02){
      t+=tube*scale;
      continue;
    }
    let u=atan2(q.z,q.x);
    let angle=groupLens.profile.z+twist*u;
    let c=cos(angle);
    let s=sin(angle);
    let uv=vec2f(dot(offset,vec2f(c,s)),dot(offset,vec2f(-s,c)));
    let grad=uv/(widths*widths);
    let norm=sqrt(max(0.,dot(uv,grad)));
    let tangent=twist*(grad.x*uv.y-grad.y*uv.x)/r;
    let radial=grad.x*c-grad.y*s;
    let slope=vec3f((q.x*radial-q.z*tangent)/r,grad.x*s+grad.y*c,(q.z*radial+q.x*tangent)/r);
    let gap=max(tube,(norm-1.)*norm/max(.00001,length(slope)));
    if(gap<min(.0016,.12*widths.y)){
      if(dot(slope,slope)<1e-12){break;}
      let n=normalize(ribbonRotate(slope)/axes);
      if(dot(n,dir)<0.){return ReturnHit(t,index,n,smoothstep(0.,.12,-dot(n,dir)));}
      break;
    }
    t+=gap*scale;
  }
  return ReturnHit(1e6,index,vec3f(0.),0.);
}

// Bound the lookup even in a scene with hundreds of drops. Primary forms
// come before satellites and beads. Include the source body in the pool.
fn nearbyForms(p:vec3f,dir:vec3f,owner:u32,water:bool,limit:f32,cone:f32)->ReturnHit{
  var hit=ReturnHit(limit,0u,vec3f(0.),0.);
  let quality=groupLens.film.w;
  let count=min(u32(groupLens.counts.x),select(5u,select(12u,20u,quality>=3.),quality>=2.));
  let partnerIndex=groupLens.drops[owner].link.x;
  let ribbons=u32(groupLens.counts.z);
  // Keep one possible second strip in addition to the body itself.
  // Even dozens of bands then cost at most two narrow-phase traces.
  var bandStart=limit;
  var bandEnd=0.;
  var bandIndex=0u;
  for(var i=0u;i<=count;i++){
    let index=select(i,owner,i==count);
    if(index==owner && i!=count){continue;}
    let band=index<ribbons;
    if(!water && ((!band && index==owner) || f32(index)+1.==partnerIndex)){continue;}
    let a=groupLens.drops[index];
    let interval=sphereChord(p,dir,a.ball.xyz,orbScale(a));
    if(interval.y<.0001 || interval.x>=hit.t){continue;}
    if(band && index!=owner){
      if(interval.x<bandStart){
        bandStart=interval.x;
        bandEnd=interval.y;
        bandIndex=index;
      }
    }else if(band){
      let start=max(interval.x,select(.035*a.form.w,.0001,water));
      let other=ribbonReturn(p,dir,index,start,min(interval.y,hit.t));
      if(other.t<hit.t){hit=other;}
    }else if(interval.x>.0001){
      let n=ellipsoidNormal(p+interval.x*dir,a);
      let area=smoothstep(0.,1.,a.form.w/max(.00001,cone*interval.x));
      hit=ReturnHit(interval.x,index,n,area*smoothstep(0.,.21,-dot(dir,n)));
    }
  }
  if(bandStart<hit.t){
    let other=ribbonReturn(p,dir,bandIndex,max(.0001,bandStart),min(bandEnd,hit.t));
    if(other.t<hit.t){hit=other;}
  }
  return hit;
}

fn returnedLight(p:vec3f,dir:vec3f,hit:ReturnHit,rough:f32,cone:f32)->vec3f{
  let a=groupLens.drops[hit.index];
  let location=p+dir*hit.t;
  let rayDirection=reflect(dir,hit.n);
  let spread=clamp(cone*(1.+hit.t/max(.04,a.form.w))+.48*rough*rough,.008,.36);
  let level=clamp(log2(max(1.,f32(textureDimensions(localWorld).x)*spread*.51)),0.,5.);
  let local=textureSampleLevel(localWorld,linear,rayDirection,level).rgb;
  let lamps=fixtureReflection(location,rayDirection,max(rough,spread));
  let metal=groupLens.liquid.y;
  let eta=groupLens.liquid.x;
  let f0=(eta-1.)/(eta+1.);
  let mu=sat(-dot(dir,hit.n));
  let spec=mix(schlick(f0*f0,mu),metalPower(mu),metal);
  let hue=groupLens.hue.x+groupLens.hue.y*a.form.y;
  let pigment=.5+.5*cos(2.*PI*hue+vec3f(0.,-2.0944,2.0944));
  let dye=mix(vec3f(1.),pigment,groupLens.hue.z);
  let coating=mix(vec3f(1.),sqrt(dye),.81*metal);
  var result=(local+lamps)*coating*spec*groupLens.finish.z;
  if(metal<1.){
    let inside=refract(dir,hit.n,1./eta);
    let background=textureSampleLevel(localWorld,linear,inside,level).rgb;
    let transmission=exp(-2.*groupLens.liquid.z*a.form.w*(1.04-dye));
    result+=background*transmission*(1.-metal)*(1.-spec);
  }
  return result+groupLens.hue.w*pigment*(.34+.88*(1.-mu)*(1.-mu));
}

fn localMirror(p:vec3f,dir:vec3f,rough:f32,cone:f32,owner:u32)->vec3f{
  let fallback=orbSky(dir,rough,cone);
  if(groupLens.probe.w<=0.){return fallback;}
  let center=groupLens.probe.xyz;
  let scene=localHit(localWorld,p-center,dir,rough,cone);
  // Very rough surfaces integrate a whole hemisphere, so individual
  // nearby silhouettes lose definition in favor of the filtered capture.
  let resolved=1.-smoothstep(.29,.74,rough);
  if(resolved<=0.){return mix(fallback,scene.color,groupLens.probe.w);}
  let stop=max(.001,dot(center+scene.offset-p,dir));
  var light=scene.color;
  let footprint=max(cone,.36*rough*rough);
  let peer=nearbyForms(p,dir,owner,false,stop,footprint);
  if(peer.coverage>0.){
    light=mix(light,returnedLight(p,dir,peer,rough,footprint),peer.coverage);
  }else if(dir.y<-.025 && g.waves.w*g.surface.w>0.){
    // Use the captured surface's depth to reject banks behind or in front
    // of the water. The pool then sees the real forms, including this one.
    let height=center.y+scene.offset.y;
    let water=1.-smoothstep(.10,.36,abs(height-poolStage()));
    if(water>0. && p.y>height){
      let at=p+dir*((height-p.y)/dir.y);
      let wave=poolSwell(at.xz);
      let normal=normalize(vec3f(-wave.y,1.,-wave.z));
      let bounce=reflect(dir,normal);
      let spread=max(.016,footprint);
      let back=localHit(localWorld,at-center,bounce,max(rough,.10),spread);
      let reflected=nearbyForms(at,bounce,owner,true,max(.001,dot(center+back.offset-at,bounce)),spread);
      var incident=back.color;
      if(reflected.coverage>0.){
        incident=mix(incident,returnedLight(at,bounce,reflected,rough,spread),reflected.coverage);
      }
      let mu=sat(-dot(dir,normal));
      let reflectance=mix(.075+schlick(.021,mu),metalPower(mu),ingredientShare(2.));
      let strength=sat(reflectance*g.waves.w*g.surface.w)*water;
      light=mix(light,incident,strength);
    }
  }
  return mix(fallback,mix(scene.color,light,resolved),groupLens.probe.w);
}

@fragment fn sphereFS(v:OrbWindow)->OrbPixel{
  let a=groupLens.drops[v.index];
  let flip=orbFlip();
  let eye=scenePoint(g.eye.xyz);
  let ribbon=v.index<u32(groupLens.counts.z);
  let dir=select(ray(v.uv)*flip,normalize(v.point-eye),ribbon);
  let b=partner(a);
  let span=sphereChord(eye,dir,a.ball.xyz,orbScale(a));
  var distanceTo=span.x;
  var interior=false;
  if(ribbon){
    distanceTo=distance(v.point,eye);
  }else if(a.link.x>0.){
    distanceTo=pairFirst(eye,dir,a,b,.0001);
  }else if(distanceTo<.07){
    distanceTo=span.y;
    interior=true;
  }
  if(distanceTo<=0.||distanceTo>1e5){discard;}
  let p=select(eye+dir*distanceTo,v.point,ribbon);
  let point=g.vp*vec4f(scenePoint(p),1.);
  if(point.w<=.07||point.z>point.w||point.z<0.||p.y<poolStage()-.002){discard;}
  var n=normalize(select(ellipsoidNormal(p,a),v.slope,ribbon));
  var form=a.form;
  var impact=a.strike;
  var age=a.link.z;
  if(a.link.x>0.){
    let weight=fused(p,a,b).y;
    n=normalize(mix(pairGradient(p,a),pairGradient(p,b),weight));
    form=mix(form,b.form,weight);
    if(weight>.5){impact=b.strike; age=b.link.z;}
  }
  if(interior || dot(n,dir)>0.){n=-n;}
  let ripple=groupLens.finish.y;
  var rough=groupLens.finish.x;
  let t=form.z+g.eye.w;
  let delta=sin(n.yzx*13.+n.zxy*7.+t*1.4+2.*sin(n.xyz*4.2-.72*t));
  let wave=delta+.36*sin(n.zxy*30.-n*21.-t*2.17+delta);
  let view=-dir;
  let incidence=sat(dot(n,view));
  n=normalize(n+(wave-n*dot(wave,n))*ripple*smoothstep(.04,.48,incidence));
  if(groupLens.mesh.z>0.){
    // Advect two bands in local metres. Attenuate unresolved ripples
    // and transfer their variance to the specular lobe instead of
    // sparkling randomly when the camera or the subject moves.
    let q=(p-a.ball.xyz)*(2.*PI/groupLens.mesh.w);
    let footprint=max(length(dpdx(q)),length(dpdy(q)))*g.sampling.x;
    let power=groupLens.mesh.z;
    let envelope=1.-smoothstep(1.,4.6,footprint);
    let phase=2.*PI*groupLens.glints.x*g.eye.w+form.z;
    let streak=cos(q*.76+q.zxy*.56+phase+delta*.42)+.34*sin(q.zxy*1.34-q.yzx*.78-phase*1.7);
    n=normalize(n+(streak-n*dot(streak,n))*(.037*power*envelope*smoothstep(.06,.46,incidence)));
    rough=sqrt(rough*rough+.019*power*power*(1.-envelope));
  }
  if(impact.w>.0001){
    // Geodesic distance to the strike on the unit ellipsoid. Propagate a
    // short damped packet, then a much softer return from the far pole.
    let arc=acos(clamp(dot(impact.xyz,n),-1.,1.));
    let velocity=clamp(4.1*inverseSqrt(max(.08,form.w)),2.9,10.);
    let d=arc-age*velocity;
    let reflected=6.283185-arc-age*velocity;
    let packet=sin(d*18.)*exp(-5.8*d*d)-.28*sin(reflected*15.)*exp(-3.6*reflected*reflected);
    let slope=impact.xyz-n*dot(impact.xyz,n);
    n=normalize(n+slope*clamp(impact.w,0.,2.)*.41*packet*smoothstep(.025,.24,incidence));
  }
  let mu=sat(dot(n,view));
  let h=groupLens.hue.x+groupLens.hue.y*form.y;
  let pigment=.5+.5*cos(2.*PI*h+vec3f(0.,-2.0944,2.0944));
  let poured=pouredTint();
  let dye=mix(mix(vec3f(1.),pigment,groupLens.hue.z),clamp(poured,vec3f(.008),vec3f(1.)),groupLens.liquid.w);
  let eta=groupLens.liquid.x;
  let metal=groupLens.liquid.y;
  let intensity=groupLens.finish.z;
  let specDirection=reflect(dir,n);
  let visibility=shadow(p);
  let f0=(eta-1.)/(eta+1.);
  let fresnel=schlick(f0*f0,mu);
  let spec=mix(fresnel,metalPower(mu),metal);
  let r=vec3f(1.)+groupLens.film.y*cos(4.*PI*1.36*groupLens.film.z*
       (1.+.047*delta.x+.023*delta.z)*sqrt(.46+.54*mu*mu)/vec3f(650.,535.,451.));
  let cone=orbCone(specDirection);
  // GGX takes the square root of the lobe width; the lamps use it directly.
  let gloss=max(rough,sqrt(.22*cone));
  let lampWidth=sqrt(rough*rough+.25*cone*cone);
  let light=ggx(n,view,max(.052,gloss),mix(f0*f0,.62,metal))*visibility;
  let local=localMirror(p,specDirection,rough,cone,v.index);
  let environmentLight=local+fixtureReflection(p,specDirection,lampWidth);
  let reflected=intensity*(r*environmentLight*spec+min(vec3f(17.),lightColor()*light));
  var color=reflected*mix(vec3f(1.),sqrt(dye),.81*metal);
  if(metal<1.){
    var through=orbTransmit(p,dir,n,eta,a,dye,ribbon);
    if(groupLens.film.x>.00001 && g.detail.z==0.){
      let spread=groupLens.film.x;
      let red=orbTransmit(p,dir,n,max(1.,eta-.39*spread),a,dye,ribbon);
      let blue=orbTransmit(p,dir,n,eta+.61*spread,a,dye,ribbon);
      through=vec3f(red.r,through.g,blue.b);
    }
    color+=through*(1.-fresnel)*(1.-metal);
  }
  let grazing=pow(1.-mu,2.);
  let fill=.085*rig(p,n,view,dye,rough);
  color+=fill*(1.-metal)+groupLens.hue.w*pigment*(.34+.88*grazing);
  color+=intensity*groupLens.film.y*r*skyTint()*(.021+.16*grazing);
  let surface=atmospheric(p,gradeTarget(max(color,vec3f(0.)),g.waterGrade));
  let sample=gradeSample(vec4f(surface,select(103.,110.,ribbon)),Z_PROPS,p.y,1.,0.,v.clip.xy);
  var output=sample.color;
  // The compact mirror stores only forms over transparent black. Preserve
  // the distance in alpha to let a nearer bank hide their reflection.
  if(g.detail.z>0. && g.sampling.w< -1.){output.a=distanceTo;}
  return OrbPixel(output,point.z/point.w,sample.dry,sample.wet,sample.matte);
}
`;var Ge=`// Five-row, three-column bitmap type set. A single integer stores one glyph.
// Leave a full column of negative space so adjacent characters stay distinct.
fn terminalLetter(symbol:u32,st:vec2f,softness:f32)->f32{
  let cells=array<u32,50>(
    0x7b6fu,0x2a97u,0x73e7u,0x73cfu,0x5bc9u,0x79cfu,0x79efu,0x7292u,0x7befu,0x7bcfu,
    0x0410u,0x0010u,0x0080u,0x01c0u,0x05d0u,0x71c7u,0x5f7du,0x2ebau,0x5555u,0x550au,
    0x1324u,0x4849u,0x1511u,0x4454u,0x5f6fu,0x6dadu,0x3923u,0x6b6eu,0x79a7u,0x69ffu,
    0x3febu,0x5f6du,0x2feau,0x126bu,0x5dadu,0x4927u,0x5fedu,0x7b6du,0x2b6au,0x6ba4u,
    0x356bu,0x6badu,0x39ceu,0x7492u,0x5b6fu,0x5b6au,0x5bfdu,0x5aadu,0x5a92u,0x72a7u
  );
  let cell=st*vec2f(4.,6.)-.5;
  if(any(cell<vec2f(0.))||any(cell>=vec2f(3.,5.))){return 0.;}
  let bit=14u-u32(cell.y)*3u-u32(cell.x);
  let activeDot=f32((cells[symbol%50u]>>bit)&1u);
  let edge=abs(fract(cell)-.5);
  return activeDot*(1.-smoothstep(.345,.51+softness,max(edge.x,edge.y)));
}
fn terminalInk(value:f32)->vec3f {
  let ink=.52+.48*cos(value+vec3f(0.,-2.094395,2.094395));
  return ink*ink;
}
fn digitalSky(coord:vec2f,rough:f32)->vec3f{
  let base=vec3f(.001,.004,.009);
  let t=g.eye.w;
  let scroll=t*g.code.y;
  let wall=g.horizon.x==14.;
  var color=base;
  for(var j=0;j<i32(g.terminal.w);j++){
    let f=f32(j);
    let density=g.code.z*(1.+.5*f);
    let rows=2.*density;
    let columns=round(3.1*rows);
    let drift=g.scanline.x*(coord.y-.5)*.44+.009*g.scanline.y*sin(coord.y*17.+scroll*.43+f);
    let x=fract(coord.x+drift+.148*f)*columns;
    let lane=floor(x);
    let seed=hash(lane+21.18*f);
    if(seed>g.terminal.x){continue;}
    let clock=(.72+seed*.77)*scroll;
    let y=coord.y*rows+hash(lane+110.)*68.-select(clock*.42,scroll*.7,wall);
    let id=lane+floor(y)*421.+27.*f;
    let advance=floor(t*g.terminal.z*(.25+.75*hash(id+31.)));
    let random=hash(id+advance*31.);
    var text=u32(random*50.);
    let span=9.+32.*seed;
    let distance=fract((clock*7.1+seed*321.-floor(y))/span)*span;
    var strength=exp(-distance/(.1+g.code.w*span*.36));
    let head=1.-smoothstep(.15,1.2,distance);
    if(wall){
      let band=fbm(vec2f(lane*.04,floor(y)*.086)+scroll*vec2f(.043,-.028));
      let pulse=.5+.5*sin(band*21.+scroll*.82);
      text=select(10u+u32(random*14.),24u+u32(random*26.),pulse>.41);
      strength=.085+1.1*pulse*pulse;
    }
    let pixel=clamp(rows*2./g.screen.y+rough*6.+g.skyGrade.z*.19,0.,1.);
    let mark=terminalLetter(text,fract(vec2f(x,y)),pixel);
    let lum=mix(mark,.23,smoothstep(.14,1.,pixel));
    let halo=exp(-7.*dot(fract(vec2f(x,y))-.5,fract(vec2f(x,y))-.5));
    let tint=terminalInk(g.code.x+g.scanline.w*6.283*(seed-.5));
    let wave=1.+g.scanline.z*cos(31.*coord.y-2.26*scroll);
    color+=g.terminal.y*wave*strength*(lum+.108*halo)*mix(tint,vec3f(.9,1.,.98),head*select(.88,.13,wall))/(1.+1.32*f);
  }
  return color;
}
`;var Be=`// Three fish on each circuit. A tapered spine carries the paired fins and
// the caudal fan. Model length, turn rate and roll vary between shoals.
struct Swimmer {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) shape:vec3f,
  @location(2) @interpolate(flat) detail:vec3f,
}
@vertex fn shoalVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Swimmer{
  let lane=f32(i/3u);
  let key=lane*3.47+1.52;
  let seed=hash(key);
  let fish=hash(f32(i)*4.56+.21);
  let kind=lane%3.;
  let size=g.tank.y*(.89+.33*fish)*sqrt(g.tank.x);
  let t=g.eye.w*g.enamel.w*g.school.w;
  let theta=seed*.31+.44+lane*.63+f32(i%3u)*2.0944+t*(.41+.22*seed)*g.reef.w;
  let turn=select(-1.,1.,hash(key+.65)>.5);
  let side=cos(theta)*turn;
  let arc=sin(theta);
  let reach=vec2f(3.14+.84*hash(key+1.),.62+.22*hash(key+2.))*g.diving.y;
  let depth=g.diving.w+((lane+.5)/g.tank.z-.5)*5.63*g.diving.y;
  let wave=.117*sin(3.*theta+fish)+.059*sin(t*1.7+fish);
  let y=min(-.088-size*.34, wave-g.diving.z*(.84+.67*seed));
  let center=vec3f(-.54+reach.x*side,y,depth+reach.y*arc);
  let forward=normalize(vec3f(-reach.x*arc*turn,.21*cos(3.*theta+fish),reach.y*cos(theta)));
  let lateral=normalize(vec3f(forward.z,0.,-forward.x));
  let up=cross(forward,lateral);
  let phase=t*g.reef.z*(9.8+4.61*fish)+6.28*fish;
  let bank=.43*turn+.21*sin(theta*2.+fish);
  let bodyRows=20u;
  let vertex=deskCorner(id);
  let row=id/120u;
  let u=(f32(id/6u%20u)+vertex.x)/20.;
  let part=select(0u,1u+(row-bodyRows)/3u,row>=bodyRows);
  let v=select((f32(row)+vertex.y)/20.,(f32((row-bodyRows)%3u)+vertex.y)/3.,part>0u);
  let angle=2.*PI*u;
  let tall=select(.225,.303,kind==1.);
  let shape=pow(max(0.,sin(PI*v)),.68)*(.43+.93*v);
  let girth=shape+.104*(1.-v);
  var q=vec3f(.123*girth*sin(angle),tall*girth*cos(angle),.974*(v-.5));
  var uv=vec3f(v,q.y/tall,sin(angle));
  if(part>0u) {
    let along=u*2.-1.;
    if(part==1u){
      // Forked tail with flexible trailing tips and striped fin rays.
      let radius=.035+v*(.2+.044*fish);
      q=vec3f(0.,along*radius,-.436-v*(.218+.12*along*along));
    }else if(part<=3u){
      let sign=select(-1.,1.,part==2u);
      let base=.25*(1.-u)-.34*u;
      let crest=pow(max(0.,sin(PI*u)),.66);
      let wing=select(.049,.118,part==2u);
      let alongBody=(base+.487)/.974;
      let back=pow(max(0.,sin(PI*alongBody)),.68)*(.43+.93*alongBody);
      let ridge=back*tall*(.68+.37*v)+wing*crest*v;
      q=vec3f(.015*v*sin(phase*.42+u*4.),sign*ridge,base-.093*v);
    }else{
      let sign=select(-1.,1.,part==4u);
      q=vec3f(sign*(.085+v*(.174+.027*sin(phase))),-.037-.065*v,.087+along*.061-v*(.155+.03*along));
    }
    uv=vec3f(u,v,q.z);
  }
  q.x+=.169*sin(phase+4.8*q.z)*pow(sat(.42-q.z),2.);
  let xy=turnDish(bank)*q.xy;
  let p=warp(center+size*(lateral*xy.x+up*xy.y+forward*q.z));
  let tint=g.oscillo.x+g.oscillo.y*6.283*(seed-.5)+.28*(fish-.5);
  return Swimmer(clip(p),p,uv,vec3f(f32(part),tint,kind));
}
@fragment fn shoalFS(v:Swimmer)->ZonePixel{
  let view=normalize(g.eye.xyz-v.p);
  let norm=normalize(cross(dpdx(v.p),dpdy(v.p))+1e-10);
  let n=norm*sign(dot(norm,view));
  let x=v.shape.x;
  let y=v.shape.y;
  let fin=v.detail.x>0.;
  let kind=v.detail.z;
  let pigment=terminalInk(v.detail.y);
  let gold=vec3f(1.11,.49,.024);
  let pearl=vec3f(1.04,.96,.84);
  let dark=vec3f(.012,.022,.038);
  let chroma=.008+pigment*1.12;
  var albedo=chroma;
  let eyes=length(vec2f(x-.815,.235*y-.061));
  let footprint=clamp(fwidth(eyes)*g.sampling.x,.001,.025);
  if(fin){
    let ray=.8+.2*cos(x*45.);
    let edge=smoothstep(.71,.86,y);
    albedo=mix(chroma,gold,.39+.58*edge)*ray*(.67+.33*y);
    albedo=mix(albedo,dark,.75*exp(-abs(y-.715)*22.));
  }else{
    let streak=x+.081*y*y+.043*y;
    let gill=.69-.056*cos(2.21*y);
    if(kind==0.){
      // White saddle bands on a dark margin.
      let saddle=min(abs(streak-.32),abs(streak-.65));
      albedo=mix(albedo,dark,1.-smoothstep(.083,.113,saddle));
      albedo=mix(albedo,pearl,1.-smoothstep(.053,.078,saddle));
    }else if(kind==1.){
      let bars=cos(20.*streak+2.);
      albedo=mix(mix(chroma,pearl,.49),dark,smoothstep(.44,.73,bars));
      albedo=mix(albedo,gold,smoothstep(.65,.98,y));
    }else{
      let ribbon=abs(.24*y-.02-.032*sin(6.*x));
      albedo=mix(albedo,dark,1.-smoothstep(.048,.08,ribbon));
      albedo=mix(albedo,gold,1.-smoothstep(.007,.032,ribbon));
    }
    let scales=sin(108.*x+1.9*cos(y*26.))*cos(y*22.);
    albedo*=1.+.06*scales-.58*exp(-abs(gill-x)*104.);
    albedo=mix(albedo,pearl,.57*(1.-smoothstep(-.93,-.43,y)));
    albedo=mix(albedo,gold,1.-smoothstep(.051-footprint,.051+footprint,eyes));
    albedo=mix(albedo,dark,1.-smoothstep(.038-footprint,.038+footprint,eyes));
    albedo+=2.95*exp(-172.*length(vec2f(x-.828,.23*y-.074)));
  }
  let sheen=pow(sat(dot(n,normalize(view+vec3f(-.43,.93,.1)))),24.);
  let rim=pow(1.-sat(dot(n,view)),2.);
  let key=vec3f(1.,.96,.92)*(.12+.86*sat(n.y*.89+.24*n.z));
  let patterns=.5+.5*sin(9.51*v.p.x+1.38*sin(v.p.z*11.76+g.eye.w));
  let light=key+lightColor()*.074*sat(dot(g.sun.xyz,n))+.35*g.reef.y+.17*patterns;
  let shine=select(.51,.15,fin);
  return gradeSample(vec4f(albedo*light+shine*(.31*rim+.51*sheen),47.),
    Z_PROPS,v.p.y,1.,0.,v.pos.xy);
}

// Air beads rise on one swaying plume per circuit. All surfaces remain
// below the water, so the pool pass handles distortion and absorption.
@vertex fn aeratorVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Swimmer{
  let lane=f32(i/18u);
  let key=f32(i)*7.81;
  let radius=.038*g.tank.y*(.39+hash(key+3.));
  let strain=bubbleStrain(radius,.12);
  let drag=1.+.39*sqrt(g.thermal.w*inverseSqrt(max(1.e-11,g.thermal.z*radius)));
  let buoyancy=sqrt(abs(g.physics.x)/9.81);
  let rise=g.enamel.w*(.34+.29*hash(key+2.))*buoyancy/drag;
  let age=fract(hash(key)+g.eye.w*rise);
  let q=deskCorner(id)*2.-1.;
  let r=radius*smoothstep(0.,.17,age);
  let axis=vec2f(-.53,g.diving.w)+(vec2f(hash(lane+4.21),hash(lane+9.49))-.5)*5.94*g.diving.y;
  let drift=vec2f(sin(key+6.*age),cos(key+4.*age))*(.13+.18*age);
  let surface=floatingSurface(axis+drift);
  let top=surface.x-.006;
  let y=top+(age-1.)*min(g.pool.z,1.7);
  let p=warp(vec3f(axis.x+drift.x,y,axis.y+drift.y));
  let position=clip(p);
  let squash=1.-strain*(.43+.108*sin(age*17.+key));
  let offset=q*r*vec2f(g.screen.y/g.screen.x*inverseSqrt(squash),squash)*2.39;
  let rate=abs(rise);
  let tangent=vec2f(6.*cos(key+6.*age),-4.*sin(key+4.*age))*(.13+.18*age);
  let speed=rate*length(vec3f(tangent,1.7));
  return Swimmer(vec4f(position.xy+offset,position.zw),p,vec3f(q,age),vec3f(speed,0.,0.));
}
@fragment fn aeratorFS(v:Swimmer)->ZonePixel{
  let q=v.shape.xy;
  let rim=length(q);
  let shine=exp(-9.*abs(.69-rim))+.9*exp(-6.*distance(q,vec2f(-.39,.31)));
  let alpha=sat(g.tank.x*g.tank.w*shine)*(1.-smoothstep(.86,1.,rim))*(1.-smoothstep(.954,1.,v.shape.z));
  return gradeSample(vec4f(.81,1.74,2.31,alpha),
    Z_SPRAY,v.p.y,1.,v.detail.x,v.pos.xy);
}
`;var Ve=`fn deskCorner(id:u32)->vec2f{
  return array<vec2f,6>(vec2f(0.,0.),vec2f(0.,1.),vec2f(1.,1.),vec2f(0.,0.),vec2f(1.,1.),vec2f(1.,0.))[id%6u];
}
// Rows of buildings stand behind the lip. Floor, crown, mast and aircraft
// lamp share a mesh. Only the office windows change as the clock advances.
struct Skyline {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) facade:vec2f,
  @location(2) @interpolate(flat) info:vec4f,
}
@vertex fn skylineVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Skyline{
  let key=f32(i)*7.57;
  let row=f32(i/22u);
  let side=select(-1.,1.,i%2u==1u);
  let column=f32(i%22u/2u);
  let center=BRINK.x+side*(3.34+2.18*column+.85*row)*g.saver.z;
  let z=-5.91-3.1*row+1.81*(hash(key+11.)-.5);
  let lift=4.31+1.51*row+(3.72+row)*hash(key+1.);
  let width=1.43+.94*hash(key+2.);
  let part=id/36u;
  let face=id/6u%6u;
  let orient=f32(face%2u)*2.-1.;
  let uv=deskCorner(id);
  let panel=uv*2.-1.;
  var q=vec3f(panel.x,panel.y,orient);
  if(face>=2u){q=select(q.zyx,q.xzy,face>=4u);}
  let mast=select(.145,1.36,hash(key+4.)>.61);
  let local=array<vec4f,4>(
    vec4f(.5*width,.5*lift,.99,.5*lift),
    vec4f(.34*width,.38,.75,lift+.38),
    vec4f(.031,.5*mast,.031,lift+.76+.5*mast),
    vec4f(.046,.054,.046,lift+.76+mast))[part];
  let point=q*local.xyz*vec3f(g.saver.z,1.,1.)+vec3f(center,local.w,z);
  let p=warp(point);
  let cells=uv*vec2f(round(4.41*width),round(4.1*lift));
  return Skyline(clip(p),p,cells,vec4f(f32(part),f32(face),key,row));
}
@fragment fn skylineFS(v:Skyline)->ZonePixel{
  let part=v.info.x;
  let key=v.info.z;
  let time=g.eye.w*g.enamel.w;
  let phase=hash(key+.72);
  var lit=vec3f(.012,.021,.054)*(.47+.48*phase);
  let power=g.desktop.z/(1.-.91*g.desktop.x);
  let aa=clamp(fwidth(v.facade)*g.sampling.x*.5,vec2f(.011),vec2f(.5));
  if(part==0.&&v.info.y<4.){
    let s=v.facade;
    let cell=floor(s);
    let id=dot(cell,vec2f(1.,101.))+key*67.;
    let t=time*.36+23.*hash(id+14.);
    let prev=hash(id+floor(t));
    let next=hash(id+floor(t)+1.);
    let lamp=mix(prev,next,smoothstep(.81,.98,fract(t)));
    let floorPower=hash(key+cell.y*1.73);
    let on=smoothstep(.52,.74,lamp)*(.39+.67*floorPower);
    let edge=abs(fract(s)-.5);
    let bounds=vec2f(.337,.221);
    let pane=1.-smoothstep(bounds-aa,bounds+aa,edge);
    let warm=vec3f(1.64,.78,.24);
    let cool=vec3f(.21,.67,1.42);
    let ink=mix(warm,cool,smoothstep(.37,.67,phase+.26*(hash(id+1.)-.5)));
    let shade=select(1.,.52,v.info.y>1.);
    lit+=ink*(.021+power*on)*pane.x*pane.y*shade;
    lit+=ink*.015*on;
  }
  if(part==1.&&v.info.y<4.){
    let strip=exp(-7.*abs(v.facade.y-3.));
    lit+=power*terminalInk(g.oscillo.x+phase*g.oscillo.y*2.1)*(.017+.52*strip);
  }
  if(part==3.){lit+=power*vec3f(4.17,.098,.023)*smoothstep(.23,.76,sin(time*6.7+key));}
  let fog=.31*v.info.w;
  return gradeSample(vec4f(atmospheric(v.p,mix(lit,vec3f(.051,.065,.12),fog)),102.),
    Z_STONE,v.p.y,gradeRain(v.p.y),0.,v.pos.xy);
}
`;var We=`// Transforms are evaluated once per vertex in both the primary and mirror views.
struct ArchiveVertex{
 @builtin(position) pos:vec4f,
 @location(0) p:vec3f,@location(1) n:vec3f,
 @location(2) @interpolate(flat) kind:vec3f,
 @location(3) tri:vec3f,
 @location(4) local:vec3f,
}
@vertex fn archiveVS(@location(0) point:vec3f,@location(1) normal:vec3f,@location(2) fields:vec2f,
 @builtin(vertex_index) id:u32,@builtin(instance_index) index:u32)->ArchiveVertex{
 let group=fields.y;
 let channel=floor(group/10.);
 var p=point;
 var n=normal;
 var heading=g.webMotion.w;
 var origin=vec3f(g.webShrine.x,0.,g.webShrine.y);
 var scale=g.webShrine.z;
 var tag=96.;
 if(channel==0.){
   if(group>0.){
     origin=webOrb();
     scale*=g.webShrine.w;
     heading+=select(webSpin(),-.63*webSpin(),group==2.);
   }
 }else if(channel==1.){
   tag=97.;
   origin=vec3f(g.webMill.x,0.,g.webMill.y);
   scale=g.webMill.z;
   if(group==11.){
     if(fields.x==12.||fields.x==13.){
       let sailUV=sailFrame(point.xy);
       let fraction=(sailUV.y-.72)/2.2;
       let width=.5+.057*fraction;
       let u=sat((sailUV.x/width-.04)/.94);
       let direction=select(vec2f(sign(p.y),0.),vec2f(0.,-sign(p.x)),abs(p.x)>abs(p.y));
       let pressure=.61+.17*sin(fraction*4.9-1.5*g.eye.w)+.22*dot(webRotor()*direction,vec2f(.6,.8));
       let cover=g.sail.y;
       let xx=width*(.04+.94*cover*u);
       p=vec3f(p.xy+direction*(xx-sailUV.x),
               xx*(.26-.24*fraction)+.028+sin(PI*u)*cover*.151*pressure*g.sail.z);
       if(cover<.001){scale=0.;}
     }
     let spin=webRotor();
     let tilt=webShaft();
     p=vec3f(spin*p.xy,p.z);
     n=vec3f(spin*n.xy,n.z);
     p=vec3f(p.x,tilt*p.yz)+MILL_HUB;
     n=vec3f(n.x,tilt*n.yz);
   }else if(group==12.){
     let path=webTurn(PI*.25)*p.xz;
     let along=webTurn(-PI*.25)*vec2f(path.x,dockReach(path.y));
     p=vec3f(along.x,p.y,along.y);
   }
 }else if(channel==2.){
   tag=98.;
   let craft=webShip(f32(index));
   origin=craft.origin;
   heading=craft.angle;
   let bank=webTurn(.24*sin(3.*heading+.46)+.13);
   p=vec3f(bank*p.xy,p.z);
   n=vec3f(bank*n.xy,n.z);
   scale=craft.size;
 }else if(group<49.){
   tag=99.;
   let step=f32(index/2u);
   origin=vec3f(select(-1.,1.,index%2u>0u)*g.webCity.y-.52,0.,g.webCity.w+step*g.webInk.w);
   heading=.14*step+g.webMotion.w;
   scale=g.webCity.z;
   let floors=round(g.webCity.x);
   if(group==41.){
     p.y+=.19+.683*floors;
   }else if(group>floors+30.){
     scale=0.;
   }
 }else{
   tag=100.;
   heading+=webSpin();
   origin=webStudy();
   scale=g.webStudy.y;
 }
 let yaw=webTurn(heading);
 let center=vec3f(yaw*p.xz,p.y).xzy;
 let surface=vec3f(yaw*n.xz,n.y).xzy;
 let world=warp(origin+center*scale);
 let corner=array<vec3f,3>(vec3f(1.,0.,0.),vec3f(0.,1.,0.),vec3f(0.,0.,1.))[id%3u];
 return ArchiveVertex(clip(world),world,surface,vec3f(fields.x,tag,group),corner,point);
}

// A cylindrical bond follows the local masonry. Wrapping the angular
// coordinate an integer number of times keeps both sides of the seam
// aligned. Fade mortar below one pixel without smoothing the silhouette.
fn towerFinish(base:vec3f,p:vec3f,px:f32)->vec3f{
 let angle=atan2(p.z,p.x);
 let courses=vec2f(23.*angle/(2.*PI),p.y*11.);
 let row=floor(courses.y);
 let bond=vec2f(courses.x+.5*row,courses.y);
 let cell=fract(bond);
 let sep=abs(cell-.5);
 let footprint=clamp(4.9*px,.015,.5);
 let mortar=smoothstep(.441-footprint,.485+footprint,max(sep.x,sep.y));
 let joint=smoothstep(.32,.49,sep.y)*(.5-cell.y);
 let variation=hash(floor(bond.x)+row*113.);
 let distress=noise(vec2f(p.x-p.z,p.y*.76)*6.1);
 let clay=mix(vec3f(.144,.033,.012),vec3f(.392,.112,.052),variation);
 let brick=mix(clay,vec3f(.44,.30,.23),.68*mortar);
 let finish=mix(brick*(1.+joint*.4),vec3f(.258,.085,.041),smoothstep(.24,.52,footprint));
 let loss=g.mill.x*(.39+.64*distress+.54*(1.-smoothstep(.52,2.4,p.y)));
 let paint=smoothstep(.07,.78,loss);
 let wash=base*mix(vec3f(.86,.94,.99),vec3f(.56,.52,.53),distress*g.mill.y);
 return mix(wash,finish,paint);
}

fn millSurface(ink:f32,group:f32,p:vec3f,original:vec3f,px:f32)->vec3f{
 let t=g.mill.y;
 var color=original;
 if(ink==10.&&length(p.xz)<1.01&&p.y<3.12){
   color=towerFinish(color,p,px);
 }else if(group==13.&&ink==11.){
   let copper=vec3f(.029,.1,.106);
   let streak=noise(11.*vec2f(p.x-.58*p.z,p.y*.33));
   let seams=abs(fract(p.y*19.)-.5);
   let seam=(1.-smoothstep(.019,.098,px))*smoothstep(.33,.5,seams);
   color=mix(vec3f(.21,.052,.021),copper,sat(g.mill.z+.4*streak-.2))*(1.-.41*seam);
 }else if(ink==12.||ink==13.){
   let blade=sailFrame(p.xy);
   let pitch=blade.y/.22;
   let x=blade.x/(.5+.057*(blade.y-.72)/2.2);
   let hems=max(abs(fract(pitch-.72/.22)-.5),abs(fract((x-.04)*3./.94)-.5));
   let fade=1.-smoothstep(.026,.13,px);
   let light=.88+.12*cos(6.283*pitch-1.66);
   let stamped=checkerTint(g.sail.w);
   color=select(vec3f(.78,.663,.495),stamped*.48,ink==13.);
   color*=light*(1.-.33*smoothstep(.376,.5,hems)*fade);
   color*=1.-.34*t*noise(blade*13.);
 }else if(group==11.&&ink==11.){
   color=checkerTint(g.sail.w)*.41;
 }else if(ink==9.||ink==16.||ink==18.){
   let grain=noise(vec2f((p.x+p.z)*41.,p.y*4.)+4.*noise(p.xy*3.1));
   color*=.92+t*(grain-.5)*.76*(1.-smoothstep(.027,.08,px));
 }else if(group==14.||ink==1.||ink==15.||ink==2.){
   let grain=fbm(vec2f(p.x+p.z,p.y)*20.);
   let damp=1.-smoothstep(.01,.26,p.y+.082*grain);
   color=mix(color,vec3f(.105,.14,.064),.47*damp*t);
   color*=.63+.54*grain;
 }
 return color;
}

@fragment fn archiveFS(v:ArchiveVertex)->ZonePixel{
 let view=normalize(scenePoint(g.eye.xyz)-v.p);
 let head=normalize(v.n);
 let plane=cross(dpdx(v.p),dpdy(v.p));
 let flat=plane*inverseSqrt(max(1e-14,dot(plane,plane)));
 var n=normalize(mix(head,select(-flat,flat,dot(head,flat)>0.),select(.23,g.workstation.x,modelView()))+vec3f(0.,1e-7,0.));
 let hue=checkerTint(g.webInk.x);
 let ink=v.kind.x;
 let canvas=ink==12.||ink==13.;
 if(canvas){
   // Cloth has a moving camber. Use the deformed surface for both
   // directions of incident light, including the reflected pass.
   n=select(-flat,flat,dot(flat,view)>0.);
 }
 let width=max(length(dpdx(v.local)),length(dpdy(v.local)))*g.sampling.x;
 var pigment=array<vec3f,19>(
   vec3f(0.),vec3f(.38,.42,.56),vec3f(.036,.032,.059),vec3f(.78,.395,.078),
   vec3f(.016,.092,.75),hue*.09,hue*.045,vec3f(.91,.012,.021),vec3f(.34,.41,.51),
   vec3f(.087,.031,.014),vec3f(.84,.69,.50),vec3f(.56,.068,.028),vec3f(1.,.90,.69),
   vec3f(.68,.093,.028),vec3f(.017,.036,.152),vec3f(.09,.11,.154),vec3f(.42,.276,.151),vec3f(.034,.21,.19),vec3f(.326,.159,.057)
 )[u32(ink)];
 if(v.kind.y==97.){
   pigment=millSurface(ink,v.kind.z,v.local,pigment,width);
 }
 let polished=ink==3.||ink==4.||ink==7.||ink==8.||ink==14.;
 let shine=select(.21,1.,polished);
 let gloss=g.webInk.z*shine;
 let rough=.53-.41*gloss;
 let light=shadow(v.p+n*.02)*lightColor();
 var lit=pigment*(skyTint()*.43+light*sat(dot(n,g.sun.xyz))*.51);
 lit+=gloss*(light*ggx(n,view,rough,.16)+environment(reflect(-view,n),rough)*schlick(.11,sat(dot(n,view))));
 lit+=rig(v.p,n,view,pigment,rough)+fireLight(v.p,n,view,pigment,rough);
 let bary=v.tri/max(fwidth(v.tri)*g.sampling.x,vec3f(1e-5));
 let d=sat(dot(view,n));
 if(modelView()){
   lit=mix(lit,pigment*(.13+g.workstation.y*d*.81+.72*sat(dot(n,g.sun.xyz)))+
     shine*1.8*g.webInk.z*g.workstation.z*pow(sat(2.*d*d-1.),g.workstation.w),g.wire.w);
   let line=min(bary.x,min(bary.y,bary.z));
   lit=mix(lit,.72+.71*cos(g.wire.z+vec3f(0.,-2.0944,2.0944)),g.wire.x*(1.-smoothstep(0.,g.wire.y,line)));
 }
 if(v.kind.z==0.){
   let y=v.local.y;
   let edge=length(v.local.xz);
   // Recess the gallery under the roof, then let the orb fill it.
   let eave=.71+.29*smoothstep(3.47,3.72,y);
   let pier=1.-.35*exp(-8.*abs(y-.49))-.22*exp(-9.*abs(y-2.44));
   lit*=eave*pier;
   if(ink==3.){lit+=vec3f(.17,.078,.009)*smoothstep(1.41,1.84,edge);}
 }
 if(v.kind.y==97. && v.kind.z!=11.){
   let y=v.local.y;
   lit*=.59+.41*smoothstep(-.06,.33,y);
   lit*=1.-.43*exp(-8.*abs(y-1.03))-.37*exp(-7.*abs(y-3.07));
   if(g.detail.w>0.){
     let q=(v.p-vec3f(g.webMill.x,0.,g.webMill.y))/max(.001,g.webMill.z);
     lit*=1.-.41*webSailShadow(q)*sat(g.sun.y*2.);
   }
   let wet=g.mill.y*(1.-smoothstep(-.02,.18,y));
   lit+=wet*environment(reflect(-view,n),.33)*schlick(.057,d)*.58;
   if(ink==6.){lit*=.08;}

 }
 if(canvas){
   let back=sat(dot(-n,g.sun.xyz))*.38;
   lit=lit*.79+pigment*(.08+back);
 }
 if(g.webShrine.z>0.&&g.webShrine.w>0.){
   let delta=(webOrb()-v.p)/g.webShrine.z;
   let lamp=g.webMotion.x*g.webShrine.w;
   let facing=dot(n,normalize(delta+vec3f(.0001)));
   let inside=v.kind.z==0.&&v.local.y<3.57;
   let incidence=select(sat(facing),sat(.24+facing),inside);
   let reflectance=select(.42,1.27,ink==1.||ink==17.);
   lit+=hue*lamp*incidence*reflectance/(.52+dot(delta,delta));
 }
 if(ink==5.){
    let lens=pow(sat(dot(head,view)),8.);
    let fire=pow(sat(dot(head,view)),26.);
    let stripe=.5+.5*cos(13.*v.local.y+3.*v.local.x-4.*v.local.z);
    let corona=.14+.24*d*d+.39*lens+.071*stripe;
    lit+=g.webMotion.x*(hue*corona+vec3f(.25*fire+.07*stripe*lens));
 }
 if(ink==6.){
   let height=v.kind.z-31.;
   let bank=.45+.29*smoothstep(-1.,1.,sin(3.4*height+1.1));
   lit+=hue*g.webInk.y*select(1.,bank,v.kind.y==99.);
 }
 if(v.kind.y==98.){
   let distance=length(g.eye.xyz-v.p);
   let spill=.43*sat(-n.y)*exp(-2.1*length(v.local.xz));
   lit=(lit+hue*spill*g.webInk.y)*(1.-.46*smoothstep(14.,23.,distance));
 }
 if(g.detail.z>0.&&v.p.y<poolStage()){discard;}
 return gradeSample(vec4f(atmospheric(v.p,lit),v.kind.y),
   select(Z_STONE,Z_PROPS,v.kind.y==98.||v.kind.y==100.),v.p.y,gradeRain(v.p.y),0.,v.pos.xy);
}
`;var ae=`// The mirror and pool use the same clock, scale and transforms as the models.
const MILL_HUB=vec3f(0.,3.58,1.1);
fn webTurn(a:f32)->mat2x2f{
 return mat2x2f(cos(a),sin(a),-sin(a),cos(a));
}
fn webShaft()->mat2x2f{return webTurn(-.13);}
fn webRotor()->mat2x2f{return webTurn(2.*PI*g.webMotion.z+g.sail.x);}
fn sailFrame(xy:vec2f)->vec2f{
 let uv=select(xy,vec2f(-xy.y,xy.x),abs(xy.x)>abs(xy.y));
 return vec2f(uv.x*sign(uv.y),abs(uv.y));
}
fn dockReach(z:f32)->f32{return 1.4+(z-1.4)*g.mill.w;}
fn webSpin()->f32{return 2.*PI*g.eye.w*g.webMotion.y;}
fn webOrb()->vec3f{
 let height=1.94+.46*max(0.,g.webShrine.w-.47)+.062*sin(2.*webSpin());
 return vec3f(g.webShrine.x,g.webShrine.z*height,g.webShrine.y);
}
fn webStudy()->vec3f{return vec3f(-.72,g.webStudy.z,g.webStudy.w);}
struct WebCraft { origin:vec3f,angle:f32,size:f32 }
fn webShip(i:f32)->WebCraft{
 let phi=2.*PI*(i+.09)/max(1.,round(g.webOrbit.x));
 let a=2.*PI*g.eye.w*g.webOrbit.z+phi;
 let center=vec3f(g.webOrbit.y*cos(a)-.72,g.webOrbit.w+.73*sin(phi*2.+a),-1.+.74*g.webOrbit.y*sin(a));
 return WebCraft(center,a,g.webStudy.x*(.78+.22*cos(3.*phi)));
}

// The broad pools of light interpolate over the simulation mesh. Even a
// full formation costs one sum per grid point, independent of output size.
fn webBeacons(p:vec3f)->f32{
 var amount=0.;
 if(g.webOrbit.x>0.&&g.webInk.y>0.){
   for(var i=0u;i<u32(clamp(round(g.webOrbit.x),0.,24.));i++){
     let ship=webShip(f32(i));
     let ray=ship.origin-p;
     let area=ship.size*ship.size;
     let beam=sat(ray.y*max(0.,ray.y)/(.1+dot(ray,ray)));
     amount+=area*beam*beam/(area+dot(ray,ray));
   }
 }
 return .51*g.webInk.y*amount;
}

// Trace the light back to the tilted rotor plane. Fold four sail
// quadrants onto the same cambered cloth outline.
fn webSailShadow(q:vec3f)->f32{
 let yaw=webTurn(-g.webMotion.w);
 let center=vec3f(yaw*q.xz,q.y).xzy-MILL_HUB;
 let light=vec3f(yaw*g.sun.xz,g.sun.y).xzy;
 let tilt=transpose(webShaft());
 let pos=vec3f(center.x,tilt*center.yz);
 let ray=vec3f(light.x,tilt*light.yz);
 if(abs(ray.z)<.035||pos.z*ray.z>=0.){return 0.;}
 let t=-pos.z/ray.z;
 let xy=transpose(webRotor())*(pos.xy+t*ray.xy);
 let blade=sailFrame(xy);
 let width=.5+.057*sat((blade.y-.72)/2.2);
 let aperture=max(.01,.94*width*g.sail.y);
 let start=.04*width;
 let edge=abs(blade-vec2f(start+.5*aperture,2.04))-vec2f(.5*aperture,.88);
 let penumbra=.032+.016*t;
 let cloth=(1.-smoothstep(-penumbra,penumbra,max(edge.x,edge.y)))*sat(4.*g.sail.y);
 let spar=max(abs(blade.x+.031)-.071,blade.y-2.95);
 return max(cloth,1.-smoothstep(-penumbra,penumbra,spar));
}

// Position, orientation and lighting share a centerline. Stack extra
// receivers on the cabinet below, keeping a single pier under each column.
struct Receiver{origin:vec3f,yaw:f32,row:f32}
fn crtReceiver(i:f32)->Receiver{
 let cols=max(1.,min(g.crt.x,g.crtBank.y));
 let row=floor(i/cols);
 let halfSpan=(cols-1.)*.5;
 let column=i-row*cols-halfSpan;
 let u=column/max(.5,halfSpan);
 let angle=g.crtBank.w*u;
 // Increase pitch at a bend so adjacent cases always clear one another.
 let pitch=g.crt.y*(1.+g.crtBank.z+.4*abs(g.crtBank.w)/max(.5,halfSpan));
 let seat=pitch*vec2f(column,.5*column*tan(angle));
 let xz=g.crt.zw+webTurn(g.crtBank.x)*seat;
 let lift=max(.05,g.crtStand.x+g.crtStand.y*(1.-u*u));
 let y=lift+row*.797*g.crt.y;
 return Receiver(vec3f(xz.x,y,xz.y),g.crtBank.x+angle,row);
}
fn receiverInk(i:f32)->vec3f{
 return terminalInk(g.oscillo.x+g.crtVideo.w*i);
}

// Soft projected shadows and contact shading. They follow settings and
// moving geometry without needing to re-render the terrain shadow map.
fn webPool(p:vec3f,n:vec3f,view:vec3f,beacons:f32,inputColor:vec3f)->vec3f{
 let sun=g.sun.xz/max(.2,g.sun.y);
 let hue=checkerTint(g.webInk.x);
 var shade=0.;
 var glow=beacons;
 let daylight=sat(g.droplet.w);
 if(g.webMill.z>0.){
   let q=(p.xz-g.webMill.xy)/g.webMill.z;
   let t=sat(-dot(q,sun)/max(.001,3.87*dot(sun,sun)));
   let r=mix(1.,.65,t);
   let tower=1.-smoothstep(.73*r,1.28*r,length(q+sun*3.87*t));
   let base=1.-smoothstep(1.16,1.96,length(q));
   let dock=abs(webTurn(.25*PI-g.webMotion.w)*q-vec2f(0.,dockReach(2.41)))-vec2f(.38,1.16*g.mill.w);
   let deck=1.-smoothstep(-.06,.24,max(dock.x,dock.y));
   let sails=webSailShadow(vec3f(q.x,p.y/g.webMill.z,q.y));
   shade=max(shade,max(.58*max(base,deck),daylight*max(.42*tower,.37*sails)));
 }
 if(g.webShrine.z>0.){
   let s=g.webShrine.z;
   let q=(p.xz-g.webShrine.xy)/s;
   let base=1.-smoothstep(1.72,2.38,length(q));
   let roof=1.-smoothstep(1.48,2.22,length(q+3.75*sun));
   shade=max(shade,.63*max(base,.53*roof*daylight));
   let ray=(webOrb()-p)/s;
   let shine=pow(sat(dot(reflect(-view,n),normalize(ray+vec3f(.0001)))),26.);
   glow+=g.webMotion.x*g.webShrine.w*(.54+2.7*shine)/(1.+dot(ray,ray));
 }
 if(g.webStudy.y>0.){
   let span=webTurn(g.webMotion.w+webSpin())*vec2f(.91*g.webStudy.y,0.);
   let q=p.xz-webStudy().xz;
   let center=q+sun*(g.webStudy.z-p.y);
   let contact=min(length(q-span),length(q+span));
   let box=abs(webTurn(-g.webMotion.w-webSpin()+.31)*(center-span));
   let dist=min(max(box.x,box.y),length(center+span));
   let width=.72*g.webStudy.y;
   let softness=.19+.13*g.webStudy.z;
   let drop=1.-smoothstep(.74*width,width+softness,dist);
   let ambient=exp(-.54*g.webStudy.z-contact*contact/max(.0001,2.*width*width));
   shade=max(shade,(.5*drop*daylight+.49*ambient)*smoothstep(0.,.21,width));
 }
 if(g.webMill.w>0.){
   let row=clamp(round((p.z-g.webCity.w)/g.webInk.w),0.,max(0.,round(g.webMill.w)-1.));
   let side=select(-1.,1.,p.x>=-.52);
   let center=vec2f(side*g.webCity.y-.52,g.webCity.w+row*g.webInk.w);
   let q=abs(webTurn(-.14*row-g.webMotion.w)*(p.xz-center))/g.webCity.z;
   shade=max(shade,.65*(1.-smoothstep(.66,1.23,max(q.x,q.y))));
 }
 var bounce=vec3f(0.);
 if(g.crt.x>0.){
   let size=g.crt.y;
   for(var j=0u;j<u32(g.crt.x);j++){
     let i=f32(j);
     let tv=crtReceiver(i);
     let local=webTurn(-tv.yaw)*(p.xz-tv.origin.xz)/size;
     let face=abs(local)-vec2f(.41,.3);
     let relative=(tv.origin.y-p.y)/size+.44;
     let footprint=abs(local+webTurn(-tv.yaw)*sun*relative)-vec2f(.5,.35);
     let sh=1.-smoothstep(-.04,.19+.18*relative,max(footprint.x,footprint.y));
     let foot=(1.-smoothstep(.0,.24,max(face.x,face.y)))*select(1.,0.,tv.row>0.);
     shade=max(shade,.62*max(foot,daylight*.53*sh));
     let power=g.crtVideo.z*(.041+.092*mix(g.hyper.x*g.crtVideo.x,1.,g.crtScope.x));
     let r2=dot(local,local)+relative*relative;
     bounce+=receiverInk(i)*power*sat(local.y-.29)*max(.12,n.y)/(1.+2.*r2);
   }
 }
 return inputColor*(1.-sat(shade)*g.detail.w*(1.-g.ambient.y))+hue*glow+bounce;
}
`;var Oe=`@vertex fn checkerVS(@builtin(vertex_index) id:u32)->Breakfast{
 let ij=vec2f(f32(id/6u%64u),f32(id/384u));
 let uv=(ij+array<vec2f,6>(vec2f(0.),vec2f(0.,1.),vec2f(1.),vec2f(0.),vec2f(1.),vec2f(1.,0.))[id%6u])/vec2f(64.,32.);
 let a=2.*PI*uv.x+g.checkInk.w;
 let b=PI*(uv.y-.5);
 let point=vec3f(cos(a)*cos(b),sin(b),sin(a)*cos(b));
 let axis=vec3f(turnDish(g.checkInk.z)*point.xy,point.z);
 let stretch=vec3f(inverseSqrt(g.checkArc.x),g.checkArc.x,inverseSqrt(g.checkArc.x));
 let world=warp(g.checkBall.xyz+axis*stretch*g.checkBall.w);
 return Breakfast(clip(world),world,axis/stretch,vec3f(uv,63.),point);
}
@fragment fn checkerFS(v:Breakfast)->ZonePixel{
 if(g.detail.z>0.&&v.p.y<poolStage()){discard;}
 let n=normalize(v.n);
 let eye=normalize(scenePoint(g.eye.xyz)-v.p);
 let cell=v.kind.xy*g.checkInk.y*vec2f(1.,.5);
 let parity=checkerValue(cell);
 let red=mix(vec3f(.015),checkerTint(g.checkInk.x),.87);
 let base=mix(red,vec3f(.96,.964,1.),parity);
 let l=shadow(v.p+n*.02);
 let sun=lightColor()*l;
 let lit=base*(.22+.26*skyTint()+sun*.68*sat(dot(n,g.sun.xyz)));
 let gloss=g.checkArc.z;
 let rough=.52-.42*gloss;
 let shine=environment(reflect(-eye,n),rough)*schlick(.052,sat(dot(eye,n)));
 let color=lit+gloss*(sun*ggx(n,eye,rough,.062)+shine)+rig(v.p,n,eye,base,rough)+fireLight(v.p,n,eye,base,rough);
 return gradeSample(vec4f(atmospheric(v.p,color),63.),
   Z_PROPS,v.p.y,gradeRain(v.p.y),0.,v.pos.xy);
}
`;var Me=`struct Breakfast {
 @builtin(position) pos:vec4f,@location(0) p:vec3f,@location(1) n:vec3f,
 @location(2) @interpolate(flat) kind:vec3f,@location(3) local:vec3f,
}
fn turnDish(angle:f32)->mat2x2f{
 let v=vec2f(cos(angle),sin(angle));
 return mat2x2f(v,vec2f(-v.y,v.x));
}
@vertex fn breakfastVS(@location(0) point:vec3f,@location(1) norm:vec3f,@location(2) part:vec2f,@builtin(instance_index) i:u32)->Breakfast{
 let loose=part.y==3.;
 let k=(f32(i)+g.enamel.z)*1.761+select(.12,123.,loose);
 let speed=g.eye.w*g.flight.y;
 let z=4.28+(hash(k+6.)-.5)*5.*g.bread.y;
 let start=mix(hash(k+9.),fract(.381966*f32(i)+.021*g.enamel.z+select(0.,.26,loose)),g.saver.w);
 let u=fract(start+speed*mix(.063+.057*hash(k),.093+.016*hash(k),g.saver.w));
 let x=17.*(.5-u);
 let a=g.eye.w*2.*PI*g.flight.z+6.28*hash(k+1.);
 let y=3.2+5.2*(hash(k+11.)-.5)+(.5-u)*4.9*g.bread.x+.105*sin(a);
 // Stagger left/right pairs on four arcs. With full tunnel flight the
 // first and last frames of a lap shrink inside their own lane.
 let lane=select(-1.,1.,i%2u==1u);
 let tier=f32(i/2u%4u);
 let angle=-.51+tier*.506+.12*sin(u*PI*2.+k)+select(0.,.18,loose);
 let radius=3.42+.94*u+.28*hash(k+8.);
 let arc=vec3f(
   -.72+lane*(.84+radius*cos(angle)*.93),
   3.5+radius*sin(angle)+.41*u*g.bread.x+.136*sin(a),
   -.26+u*(5.24+4.68*g.bread.y));
 let center=mix(vec3f(x,max(.65,y),z),arc,g.saver.w);
 var p=point;
 var n=norm;
 if(abs(part.y)==1.){
   let flap=turnDish(part.y*(.096+.48*sin(a-.6*abs(point.x))));
   let hinge=vec2f(.397*part.y,.1);
   let b=hinge+flap*((p.xy-hinge)*vec2f(g.flight.w,1.));
   p=vec3f(b,p.z);
   n=vec3f(flap*n.xy,n.z);
 }
 if(part.y==2.){
   let t=fract(speed*.46+hash(k+23.));
   p.y+=g.bread.z*.565*max(0.,1.-pow(abs(t-.34)/.34,2.));
 }
 let roll=turnDish(select(.113*sin(a)+.19*g.bread.x+g.saver.w*lane*.18,k+speed*.81,loose));
 let heading=mix(-.47+.27*sin(k+speed),-.41*lane+.17*cos(k+u*6.28),g.saver.w);
 let yaw=turnDish(select(heading,k+.59*speed,loose));
 let pitch=turnDish(.27+.09*sin(a));
 p=vec3f(roll*p.xy,p.z);n=vec3f(roll*n.xy,n.z);
 p=vec3f(p.x,pitch*p.yz);n=vec3f(n.x,pitch*n.yz);
 p=vec3f(yaw*p.xz,p.y).xzy;n=vec3f(yaw*n.xz,n.y).xzy;
 let edge=min(u,1.-u);
 let scale=g.flight.x*(.78+.34*hash(k+3.))*smoothstep(0.,.113,edge);
 let world=warp(center+scale*p);
 return Breakfast(clip(world),world,n,vec3f(part.x,hash(k+5.),select(61.,62.,loose)),point);
}
@fragment fn breakfastFS(v:Breakfast)->ZonePixel{
 if(g.detail.z>0. && v.p.y<poolStage()){discard;}
 let n=normalize(v.n);
 let eye=normalize(scenePoint(g.eye.xyz)-v.p);
 let h=g.enamel.x+(v.kind.y-.5)*1.2;
 let coat=.027+.74*terminalInk(h);
 var c=coat;
 let kind=v.kind.x;
 if(kind==1.){c=vec3f(.96,.48,.108);}
 if(kind==2.){c=vec3f(.015,.009,.028);}
 if(kind==3.){c=vec3f(3.47,.43,.034);}
 if(kind==4. || kind==5.){c=mix(vec3f(1.,.94,.75),coat,select(.03,.27,kind==4.)+.34*max(0.,abs(v.local.x)-.8));}
 if(kind>=6.){
   let crust=vec3f(.35,.083,.012);
   let pore=noise(v.local.xy*91.+v.kind.y);
   c=mix(vec3f(1.,.79,.37),crust,g.bread.w*(.55+.41*pore))*(.72+.48*pore);
   if(kind==6.){c=crust*(1.34-g.bread.w);}
   if(kind==8.){c=vec3f(1.9,1.36,.18);}
 }
 let gloss=select(select(.087,g.enamel.y,kind<2.),.02,kind>=6.);
 let edge=pow(1.-sat(dot(n,eye)),3.);
 let shine=pow(sat(dot(n,normalize(eye+vec3f(.45,.81,.32)))),66.);
 let r=reflect(-eye,n);
 let env=environment(r,.37-.29*gloss);
 let studio=.33+.71*sat(dot(n,normalize(vec3f(-.36,.84,.56))));
 let bar=.9*exp(-21.*abs(r.y-.13*r.x-.53))+.46*exp(-18.*abs(r.y-.19*r.x+.49));
 let light=c*studio+(.094+env+bar)*gloss*(.31+.61*edge)+shine*(gloss*6.+.07)+.16*edge;
 return gradeSample(vec4f(light+fireLight(v.p,n,eye,c,.28),v.kind.z),
   Z_PROPS,v.p.y,0.,0.,v.pos.xy);
}
`;var Ee=`// A common, divergence-free current for particles at nearby positions. Each
// component depends only on the two transverse coordinates.
fn moteEddy(p:vec3f,t:f32)->vec3f {
  return g.moteAir.y*(sin(p.yzx*1.63+t*vec3f(.61,.4,.33))+
                       .43*cos(p.zxy*3.63-t*vec3f(.76,.51,.83)));
}

// Integrate linear drag on a fragment in the hot updraft. The air turns
// toward the prevailing wind while vertical speed approaches settling speed.
fn cinderPath(age:f32,r:vec4f,ash:bool)->vec3f {
  let k=g.plume.y*(.69+.6*r.z);
  let free=(1.-exp(-k*age))/k;
  let dragTime=age-free;
  let lift=g.emberFlow.y*sqrt(g.physics.x*g.fire.y)*(.48+.96*r.y);
  let sink=select(.42,g.ashFlow.y,ash)*sqrt(g.physics.x/9.81)*(.6+.65*r.z);
  let height=lift*free-sink*dragTime;
  let radius=g.combustion.x*sqrt(r.z)+g.emberFlow.z*free*(.35+1.2*r.x);
  let turn=r.x*2.*PI+g.emberFlow.w*(free+.33*dragTime)*(.56+.88*r.y);
  let along=vec2f(cos(turn),sin(turn))*radius;
  let p=g.pit.xyz+vec3f(along.x+g.fireFlow.x*g.moteAir.z*dragTime,.12+height,along.y);
  return p+.21*moteEddy(p,g.eye.w)*free;
}

// Use the same parametric landing site as the falling sheet, including the
// curved rim, split curtains, altered width and two-stage plunge.
fn mistLanding(lane:u32,x:f32,flow:f32)->vec3f {
  let s=stream(lane);
  let span=s.y*g.cascade.y*(.13+.87*flow)*1.25;
  let reach=(1.48+.75*flow)*g.cascade.z*mix(1.,.52,sqrt(g.ice.x));
  let p=vec3f(s.x+span*x+.19+.38*g.jetFlight.x,.08,s.w+reach);
  return siteFlight(sculptFall(p,s,x,1.,span),x,1.,flow);
}

@vertex fn moteVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Particle {
  let family=i/4096u;
  let index=i%4096u;
  let k=f32(i)*.37439+g.moteAir.x*4.719;
  let r=vec4f(hash(k+1.42),hash(k+8.72),hash(k+3.04),hash(k+9.19));
  let t=g.eye.w;
  let wind=g.physics.y*g.moteAir.z;
  let phase=r.x*2.*PI;
  var p=vec3f(0.);
  var size=vec2f(0.);
  var alpha=1.;
  var spin=0.;
  var detail=r.z;
  // Track the carrier motion in world units. Small-scale eddies, camera
  // warps and changes in billboard size do not drive the speed mask.
  var motion=0.;
  if(family==0u){
    // A finite bank continually sheds and reforms low strands. The envelope
    // is local even in a strong wind and motion stops at zero evolution.
    let clock=t*g.fogFlow.z;
    let age=fract(r.w+clock*(.042+.054*r.z));
    let radius=sqrt(r.y)*g.fogSite.z;
    let center=g.fogSite.xy+radius*vec2f(cos(phase),sin(phase));
    let drift=(age-.5)*g.fogSite.z*tanh(wind);
    motion=abs(g.fogFlow.z*(.042+.054*r.z)*g.fogSite.z*tanh(wind));
    p=vec3f(center.x+drift,g.fogSite.w*(.62+.7*r.z),center.y);
    let roll=moteEddy(p*.73,clock);
    p+=vec3f(.39,g.fogFlow.y*.27,.32)*roll;
    size=g.fogFlow.xy*(.76+.59*r.z);
    spin=.105*roll.y;
    detail=clock;
    alpha=g.fogFlow.w*.44*sin(PI*age);
  } else if(family==1u){
    let lifetime=g.mistFlow.z*(.68+.62*r.w);
    let u=fract(r.x+t/lifetime);
    let age=u*lifetime;
    let lane=select(0u,index%5u,r.w<.34*g.entrain.w && g.plunging.z==0.);
    // Mist follows the last parcel reaching the pool after a gate shuts.
    let impact=select(g.fluid.x,g.discharge[3].w,g.glitter.w>0.);
    let flow=sqrt(impact*flowPulse(t-age-g.physics.z)/10.5);
    let x=r.y-.5;
    let chute=g.skyPort.x>0.&&g.cityDrain.x*g.cityDrain.w>0.&&(impact<=0.||index%3u!=2u);
    let drain=g.cityBuild.w>0.&&g.cityDrain.x*g.cityDrain.w>0.&&(impact<=0.||index%2u==0u);
    var origin=mistLanding(lane,x,flow);
    if(chute){
      let side=select(-1.,1.,index%2u==1u&&g.cityDrain.x>1.);
      origin=vec3f(-.72+side*drainLanding()+1.48*g.cityDrain.y*x,.07,-.27);
    }
    if(drain){
      // Share the existing impact budget among active discharges. Pick
      // the same numbered row as outfallVS, including an unpaired pipe.
      let jet=select(index/2u,index,impact<=0.)%max(1u,u32(g.cityDrain.x));
      let side=select(-1.,1.,jet%2u==1u);
      origin=vec3f(-.72+side*drainLanding()+.58*g.cityDrain.y*x,.04,-.27+2.18*f32(jet/2u));
    }
    let travel=log(1.+1.2*age)/1.2;
    let fan=g.mistFlow.y*travel;
    let heading=(r.z-.5)*3.5+g.mistFlow.w*travel;
    let lift=g.mistFlow.x*travel*(.52+.82*r.w)*sqrt(g.physics.x/9.81);
    p=origin+vec3f(fan*sin(heading)+wind*(age-travel),lift,fan*cos(heading));
    p+=.18*travel*moteEddy(p,t);
    let rate=1./(1.+1.2*age);
    let crosswind=wind*(1.-rate);
    let dx=rate*(g.mistFlow.y*sin(heading)+fan*cos(heading)*g.mistFlow.w);
    let dz=rate*(g.mistFlow.y*cos(heading)-fan*sin(heading)*g.mistFlow.w);
    let dy=rate*g.mistFlow.x*(.52+.82*r.w)*sqrt(g.physics.x/9.81);
    motion=length(vec3f(dx+crosswind,dy,dz));
    size=g.mistShape.x*(.31+1.48*u)*(.69+.67*r.z)*vec2f(1.,g.mistShape.y);
    spin=.42*g.mistFlow.w*travel;
    detail=t;
    alpha=g.mistShape.w*.49*sin(PI*u)*min(1.,flow)*(1.-g.ice.x)*ribbonCoverage(x,1.,r.xyz);
    if(lane>0u){alpha*=1.-g.fallShape.x*g.fallPath.w;}
    if(chute){alpha=g.mistShape.w*.64*sin(PI*u)*sat(g.cityDrain.w)*(1.-g.ice.x);}
    if(drain){
      let energy=sat(.26*g.cityDrain.w*sqrt(g.cityDrain.z)+.13);
      p=mix(origin,p,.24+.36*energy);
      motion*=.24+.36*energy;
      size*=.32+.49*energy;
      alpha=g.mistShape.w*.74*sin(PI*u)*sat(g.cityDrain.w)*energy*(1.-g.ice.x);
    }
  } else if(family==2u||family==3u){
    let ash=family==2u;
    let settle=select(g.pollenFlow.y,g.ashFlow.y,ash)*sqrt(g.physics.x/9.81);
    let u=fract(r.y+t*settle*(.61+.8*r.w)/9.);
    let across=fract(r.x+t*wind*(.76+.41*r.z)/18.);
    p=vec3f(18.*(across-.5),9.*(1.-u),14.*r.z-4.);
    motion=length(vec2f(wind*(.76+.41*r.z),settle*(.61+.8*r.w)));
    p+=moteEddy(p*.6,t)*vec3f(.44,.25,.49);
    let flutter=t*g.ashFlow.z*(1.7+4.6*r.z)+phase;
    if(ash){
      p.x+=.16*g.ashFlow.z*sin(flutter);
      spin=flutter;
    }
    let radius=select(g.pollenFlow.x*1.76,g.ashFlow.x,ash)*(.53+.97*r.w);
    size=radius*vec2f(1.,select(1.,.23+.77*abs(sin(flutter*.67)),ash));
    alpha=smoothstep(0.,.08,u)*(1.-smoothstep(.92,1.,u))*smoothstep(0.,.06,min(across,1.-across));
  } else if(family==4u||family==5u){
    let ash=family==4u;
    let life=g.emberFlow.x*(.68+.66*r.z);
    let u=fract(r.w+t/life);
    let age=u*life;
    p=cinderPath(age,r,ash);
    let after=g.moteAir.w;
    // Birth times precede the last dousing for the remaining wisps only.
    // Older embers follow their paths until cool instead of disappearing.
    let alive=select(g.smoke.w,select(0.,1.,age>=after),after>=0.);
    let burst=pow(.5+.5*cos(2.*PI*g.emberLight.w*(t-age)),5.);
    alpha=alive*smoothstep(0.,.07,u)*(1.-smoothstep(.63,1.,u))*smoothstep(.0,.16,p.y);
    alpha*=select(.37+1.13*burst,1.,g.emberLight.w==0.);
    if(ash){
      spin=phase+t*g.ashFlow.z*(1.4+3.*r.y);
      size=g.ashFlow.x*(.45+r.y)*vec2f(1.,.2+.8*abs(cos(spin)));
    }else{
      let next=cinderPath(age+.014,r,false);
      motion=distance(p,next)/.014;
      let a=clip(warp(p));
      let b=clip(warp(next));
      let delta=(b.xy/max(.01,b.w)-a.xy/max(.01,a.w))*g.screen.xy;
      spin=atan2(-delta.x,delta.y+.00001)+radians(g.flags.y)+g.lens.w*PI;
      let radius=g.emberLight.x*(.67+.76*r.z);
      let tail=min(12.*radius,distance(p,next)*g.emberLight.y);
      size=vec2f(2.25*radius,2.25*radius+tail);
      detail=(1.-u)*(.72+.28*r.x);
    }
  } else if(family==9u){
    // Stack mouths move with the gatehouse, never with the camera.
    let side=select(-1.,1.,index%2u==1u);
    let lifetime=3.1+1.45*r.w;
    let u=fract(r.x+t/lifetime);
    let age=u*lifetime;
    let start=vec3f(-.72+side*(g.cityPlan.w+.37),8.68+g.cityBuild.w+.48*side,-4.41);
    let rise=log(1.+age*1.6)*2.38;
    let jet=vec3f(wind*(age-.42*rise),rise,.16*age);
    let rate=3.808/(1.+age*1.6);
    motion=length(vec3f(wind*(1.-.42*rate),rate,.16));
    let spread=.12+.44*u;
    p=start+jet+vec3f(sin(phase),0.,cos(phase))*spread;
    p+=moteEddy(p,t)*(.046+.46*u);
    spin=.52*age+phase;
    size=vec2f(1.42,.92)*(.36+1.72*u)*(.81+.45*r.z);
    alpha=.29*smoothstep(0.,.1,u)*(1.-smoothstep(.19,1.,u));
    detail=t*.65+age;
  } else if(family==8u){
    // Birth is evaluated once along each trajectory. Closing the valve
    // leaves all puffs already in flight to disperse instead of blinking.
    let life=g.fogPulse.x*(.77+.46*r.z);
    let u=fract(r.w+t/life);
    let age=life*u;
    let pulse=fract((t-age)*g.fogPulse.z);
    let valve=select(1.-smoothstep(g.fogPulse.w*.85,g.fogPulse.w,pulse),1.,g.fogPulse.z==0.||g.fogPulse.w>=1.);
    let drive=(1.-exp(-.61*age))/.61;
    let spread=age*g.fanCone.z;
    let across=normalize(vec3f(g.fogAxis.z,0.,-g.fogAxis.x));
    let side=cos(phase)*across+sin(phase)*cross(g.fogAxis.xyz,across);
    let start=g.fogNozzle.xyz;
    let jet=g.fogAxis.xyz*(g.fogNozzle.w*drive*(.74+.51*r.y));
    p=start+jet+side*spread*sqrt(r.y);
    let rate=exp(-.61*age);
    let exit=g.fogAxis.xyz*(g.fogNozzle.w*rate*(.74+.51*r.y));
    motion=length(exit+side*g.fanCone.z*sqrt(r.y)+vec3f(wind*(1.-rate),g.fogAxis.w,0.));
    p+=vec3f(wind*(age-drive),age*g.fogAxis.w,0.)+.23*drive*moteEddy(p,t);
    p+=fanVelocity(start+.5*jet)*min(.51,.25*(age-drive));
    p.y=.036+abs(p.y);
    let scale=g.fanCone.w*(.16+1.45*sqrt(u))*(.69+.73*r.z);
    size=vec2f(1.31,.94)*scale;
    alpha=g.fogPulse.y*valve*smoothstep(.0,.08,u)*(1.-smoothstep(.36,1.,u));
    spin=(r.y-.5)*3.1+.36*age;
    detail=age+t*.17;
  } else if(family==7u){
    let height=g.sparkle.w;
    let radius=sqrt(r.z)*g.sparkle.z;
    let speed=g.foil.y*sqrt(g.physics.x/9.81)*(.7+.6*r.w);
    let age=fract(r.y+t*speed/height);
    motion=abs(speed);
    let wave=t*.58+phase;
    p=vec3f(-.48+radius*cos(phase),height*(1.-age),g.glitter.z+radius*sin(phase));
    p+=g.glitter.y*(vec3f(.28*sin(wave)+tanh(wind)*age,.16*cos(2.3*wave),.26*cos(wave))+.21*moteEddy(p,t));
    alpha=smoothstep(.0,.06,age)*(1.-smoothstep(.92,1.,age));
    spin=phase+t*2.*PI*g.foil.z*(.41+.86*r.w);
    size=vec2f(.57+.43*abs(cos(spin)),1.)*(g.foil.x*3.7*(.62+.68*r.y));
    detail=r.w;
  } else {
    // Persistent swarms share a slowly moving center while the members
    // beat their wings, dodge and pulse on independent shorter cycles.
    let group=f32(index%13u)+g.moteAir.x;
    let clock=t*g.flyFlow.y;
    let center=vec3f(hash(group+5.4)*9.-4.5,.54+2.18*hash(group),7.*hash(group+.71));
    let leader=center+.42*moteEddy(center,clock)+vec3f(.6*tanh(wind)*sin(clock*.61),0.,0.);
    let beat=clock*(.95+1.27*r.w);
    motion=abs(g.flyFlow.y*(.95+1.27*r.w)*(.4+.84*r.y));
    p=leader+vec3f(sin(phase+beat),.52*sin(13.*r.z+beat*1.24),cos(beat*.93+13.*r.y))*(.4+.84*r.y);
    p+=.11*sin(phase+beat*vec3f(4.2,5.1,3.7));
    p.y=.15+abs(p.y);
    let blink=cos(phase+2.*PI*g.flyFlow.w*t*(.85+.31*r.z));
    detail=select(.03+.97*pow(sat(.48+.52*blink),4.),1.,g.flyFlow.w==0.);
    size=vec2f(g.flyFlow.x*(.74+.52*r.w)*5.);
    spin=.53*sin(phase+beat);
  }
  if(family!=8u){p+=fanVelocity(p)*(.045+.037*r.y);}
  let world=warp(p);
  let d=distance(world,g.eye.xyz);
  alpha*=smoothstep(.38,1.46,d)*(1.-smoothstep(25.,62.,d));
  if(alpha<.0001){size=vec2f(0.);}
  var out=billboard(id,world,size,f32(family),alpha,spin);
  out.attrs.z=detail;
  out.speed=motion;
  return out;
}

@fragment fn moteFS(v:Particle)->ZonePixel {
  let uv=v.uv;
  let r=dot(uv,uv);
  if(r>=1.||v.attrs.y<.0001){discard;}
  let family=u32(v.attrs.x+.5);
  let detail=v.attrs.z;
  var alpha=v.attrs.y;
  var color=vec3f(0.);
  if(family<=1u||family==8u||family==9u){
    let fog=family==0u;
    let q=uv*2.7+v.world.xz*1.32;
    let clock=detail*select(.72,.22,fog);
    let fold=vec2f(noise(q+clock),noise(q.yx-clock+17.1))-.5;
    let field=fbm(q*1.86+g.moteAir.y*fold+vec2f(.33,-1.)*clock);
    let feather=.25*select(g.mistShape.z,1.25,fog);
    let edge=smoothstep(-feather,feather,field-.42-.37*r);
    let tau=alpha*(1.-r)*(1.-r)*edge;
    let phase=pow(sat(dot(normalize(v.world-g.eye.xyz),g.sun.xyz)),7.);
    let rim=g.fire.x*glowColor(g.fire.z)*exp(-.97*distance(v.world,g.pit.xyz));
    color=skyTint()*.51+vec3f(.29,.34,.38)+lightColor()*(.032+.125*phase)+rim;
    if(family==9u){
      let hue=select(g.cityGlow.x,g.cityGlow.y,v.world.x>-.72);
      let light=exp(-max(.0,v.world.y-8.64-g.cityBuild.w)*.85);
      color=.31*color+.16*cityColor(hue)*g.cityGlow.z*light+.023*lightColor();
    }
    if(family==8u){
      let tint=pigment(g.jetTint.x*2.*PI);
      color=(color+g.jetTint.z*(.27+.66*field))*mix(vec3f(1.),tint,g.jetTint.y);
    }
    alpha=1.-exp(-tau);
  } else if(family==2u||family==4u){
    let fray=noise(uv*5.+detail*14.);
    let edge=abs(uv.x)+.28*uv.y+.26*sin(5.*uv.y+detail*7.);
    alpha*=1.-smoothstep(.42,.87,max(r,edge)+.23*fray);
    let ash=g.ashFlow.w*(.24+.76*detail)*(.54+.46*fray);
    color=vec3f(.027)+ash*(skyTint()*.62+lightColor()*.106);
    color+=glowColor(g.fire.z)*g.fire.x*.89*exp(-1.12*distance(v.world,g.pit.xyz));
  } else if(family==3u){
    let tint=.55+.45*cos(2.*PI*(g.pollenFlow.w+vec3f(0.,-.333,.333)));
    let phase=pow(sat(dot(normalize(v.world-g.eye.xyz),g.sun.xyz)),6.);
    let glint=.61+.39*cos(g.eye.w*1.31+detail*16.);
    color=tint*(.42+g.pollenFlow.z*glint*(1.4+phase*2.));
    alpha*=.92*exp(-6.*r)+.16*(1.-r);
  } else if(family==5u){
    let core=exp(-9.*r);
    let kelvin=mix(820.,1.28*g.fire.z,detail);
    color=gradeTarget(glowColor(kelvin)*g.emberLight.z*(1.4+6.1*core),g.fireGrade);
    alpha*=(.24+.76*detail)*(.82*core+.43*(1.-r)*(1.-r));
  } else if(family==7u){
    let hue=g.foil.w+g.sparkle.x*(detail-.5);
    let tint=.56+.44*cos(2.*PI*(hue+vec3f(0.,-.333,.333)));
    let cycle=2.*PI*(detail+g.eye.w*g.foil.z*(.41+.86*detail));
    let view=normalize(g.eye.xyz-v.world);
    let glitterNormal=normalize(vec3f(cos(cycle),sin(cycle*1.36),sin(cycle)));
    let flash=pow(abs(dot(glitterNormal,normalize(view+g.sun.xyz))),14.);
    let glow=pow(sat(.5+.5*sin(cycle+9.*detail)),16.);
    let energy=(.24+flash*4.+glow*.49)*g.sparkle.y;
    let shape=1.-smoothstep(.042,.11,r);
    let spikes=exp(-abs(uv.x*uv.y)*120.)*(1.-r)*g.glitter.x;
    alpha*=sat(shape+.45*exp(-6.*r)+spikes*glow);
    color=tint*energy*(.41+skyTint()*.51+lightColor()*.45)+vec3f(flash+.18*glow)*energy;
  } else {
    let pulse=detail*g.flyFlow.z;
    let body=1.-smoothstep(.007,.031,dot(uv,uv*vec2f(1.55,.46)));
    let wing=vec2f(abs(uv.x)-.2,uv.y-.062*sin(g.eye.w*54.+v.world.x));
    let wings=.59*exp(-dot(wing,wing*vec2f(42.,260.)));
    let halo=pulse*(.74*exp(-4.7*r)+.24*(1.-r));
    color=vec3f(.036,.031,.019)+wings*.48+vec3f(.66,1.,.072)*(halo+body*pulse*3.);
    alpha*=body+wings+halo;
  }
  let mist=family==1u || family==8u;
  let zone=select(select(Z_PROPS,Z_SKY,family==0u||family==9u),Z_SPRAY,mist);
  return gradeSample(vec4f(color,sat(alpha)),zone,v.world.y,select(0.,1.,mist),v.speed,v.pos.xy);
}
`;var Ue=`fn pondTurn(a:f32)->mat2x2f{
  return mat2x2f(vec2f(cos(a),-sin(a)),vec2f(sin(a),cos(a)));
}

fn pondGrid(index:u32,columns:u32,rows:u32)->vec2f{
  return vec2f(f32(index/(rows+1u))/f32(columns),f32(index%(rows+1u))/f32(rows));
}

fn pondView(p:vec3f)->vec3f{
  return normalize(g.eye.xyz*vec3f(1.,1.-2.*g.detail.z,1.)-p);
}

fn pondLight(p:vec3f,normal:vec3f,paint:vec3f,rough:f32,ao:f32,transmit:f32)->vec3f{
  return pondLightAt(p,normal,paint,rough,ao,transmit,normalize(g.eye.xyz-p));
}

fn pondLightAt(p:vec3f,normal:vec3f,paint:vec3f,rough:f32,ao:f32,transmit:f32,v:vec3f)->vec3f{
  let n=normal*select(-1.,1.,dot(normal,v)>=0.);
  let facing=dot(n,g.sun.xyz);
  let mu=sat(dot(n,v));
  let day=lightColor()*shadow(p+n*.004);
  let bounce=vec3f(.158,.164,.134)*(.76+.24*n.y);
  let hemi=skyTint()*(.31+.15*n.y)*(.33+.67*g.ambient.x)+bounce*.87;
  let scatter=.31*max(.0,facing)+transmit*(.12+.22*max(0.,-facing));
  let light=paint*(hemi+day*scatter)+rig(p,n,v,paint,rough)+fireLight(p,n,v,paint,rough);
  let sky=environment(reflect(-v,n),rough);
  let shine=sky*schlick(.025,mu)*(.83-.53*rough)+day*ggx(n,v,rough,.029)*.57;
  return light*ao+shine*sqrt(ao);
}

// A frog depresses the middle of its leaf. The same displacement under
// the toes prevents them from skimming above a bent pad after a landing.
fn padLoad(i:u32)->vec2f{
  if(i>=12u||i%6u>=u32(g.pondLife.z)){return vec2f(0.);}
  let leap=g.pondLeaps[i%6u];
  let weight=select(1.-leap.x,leap.x,i>=6u)*(1.-smoothstep(.0,.068,abs(leap.z)));
  let pulse=max(0.,leap.w*select(1.,-1.,i>=6u));
  return vec2f(weight,pulse*pulse*sin((1.-pulse)*19.));
}

fn padLevel(r:f32,radius:f32,load:vec2f)->f32{
  let weight=load.x*(.012+.036*load.y);
  return .0046+radius*(.019+.014*smoothstep(.05,.36,r)-weight*(1.-.95*r));
}

// Use the same leaf shape for the blade and its rider's feet. Curl is
// negligible in the center and rises as the sixth power toward the edge.
fn padRotation(phase:f32)->f32{
  return phase*13.+.048*sin(1.17*g.eye.w+phase);
}

fn padExtent(phase:f32)->vec2f{
  return vec2f(.92+.09*sin(phase*4.),1.+.04*cos(phase*7.));
}

fn padSize(theta:f32,phase:f32)->f32{
  return 1.+.027*sin(theta*3.+phase)+.026*cos(theta*5.-phase)+.009*sin(theta*11.+phase*4.);
}

fn padGap(seed:f32,r:f32)->f32{
  return .016+(.028+.16*seed)*r+.213*pow(r,14.);
}

fn padBend(theta:f32,phase:f32,tuck:f32,r:f32)->f32{
  let ridges=.54*sin(theta*3.+phase)+.36*sin(theta*5.-phase)+.1*sin(12.*theta);
  let curl=g.pondLeaf.y*(.48+.52*sin(17.*phase)*sin(17.*phase));
  return curl*(.057+.051*ridges+.083*tuck)*pow(r,6.);
}

struct Pad {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) normal:vec3f,
  @location(2) local:vec4f, // flat leaf coords, radius, polar angle
  @location(3) info:vec4f, // seed, orientation, side wall, frog weight
  @location(4) cargo:vec4f, // frog coordinates, sunlit displacement
}

@vertex fn padVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Pad{
  let root=g.pondSites[i];
  let rows=6u+3u*u32(g.pondFlower.w);
  let u=f32(id/(rows+1u))/g.pondFrog.w;
  let j=id%(rows+1u);
  // A cosine distribution adds rings at the tightest turn of the lobes.
  let r=sin(.5*PI*min(1.,f32(j)/f32(rows-1u)));
  let edge=select(0.,1.,j==rows);
  let seed=root.w;
  let phase=seed*2.*PI;
  let rotation=padRotation(phase);
  let turn=pondTurn(rotation);
  // The sinus reaches nearly to the petiole. Flare both lobes outwards
  // where the blade rounds the ends of the cleft.
  let gap=padGap(seed,r);
  let theta=(2.*u-1.)*(PI-gap);
  let radial=vec2f(sin(theta),cos(theta));
  let size=padSize(theta,phase);
  let tuck=smoothstep(2.45,PI,abs(theta));
  let extent=padExtent(phase);
  var local=vec2f(0.,-.154)+r*(radial*size*extent+vec2f(0.,.157+.157*tuck));
  let world=turn*local;
  let xz=root.xy+world*root.z;
  let swell=floatingSurface(xz);
  let bend=padBend(theta,phase,tuck,r);
  let load=padLoad(i);
  let y=padLevel(r,root.z,load)+root.z*(bend-.011*edge);
  let p=warp(vec3f(xz.x,swell.x+y,xz.y));
  let slope=swell.yz+turn*radial*(6.*bend/max(.01,r)+.05*(1.-r));
  let n=normalize(vec3f(-slope.x,1.,-slope.y));
  let wall=vec3f(world.x,.18,world.y);
  let norm=normalize(mix(n,wall,edge));
  var frog=vec4f(0.);
  if(load.x>0.){
    let trip=g.pondLeaps[i%6u];
    let home=g.pondSites[i%6u];
    let away=g.pondSites[i%6u+6u];
    let toLocal=pondTurn(-trip.y);
    let rider=mix(home.xy,away.xy,trip.x)-root.xy;
    let fromBody=toLocal*(world*root.z-rider)/frogLength(home.w);
    let offset=toLocal*g.sun.xz*.161/max(.44,g.sun.y);
    frog=vec4f(fromBody,fromBody+offset);
  }
  var pos=clip(p);
  if(root.z<=0.){pos=vec4f(2.,2.,2.,1.);}
  return Pad(pos,p,norm,vec4f(local,r,theta),vec4f(seed,rotation,edge,load.x),frog);
}

fn veinWidth(distance:f32,width:f32,pixel:f32)->f32{
  return (1.-smoothstep(max(0.,width-pixel),width+pixel,abs(distance)))*min(1.,width/pixel);
}

// A bead's footprint darkens the wax. Its spherical cap reflects the sky
// and places a narrow caustic on the light-facing side of the footprint.
fn padDew(q:vec2f,pixel:f32,seed:f32)->vec4f{
  let f=q*5.64+seed*73.;
  let cell=floor(f);
  let pattern=textureSampleLevel(grain,linear,(cell+.5)/512.,0.);
  let radius=.048+.145*pattern.z*pattern.z;
  let d=(fract(f)-.28-.44*pattern.xy)/radius;
  let r=length(d);
  let pitch=pixel*5.64/radius;
  let keep=smoothstep(.0,.15,g.pondLeaf.w-pattern.w)*(1.-smoothstep(.45,2.,pitch));
  let mask=(1.-smoothstep(1.-pitch,1.+pitch,r))*keep;
  return vec4f(d,mask,keep*exp(-2.3*dot(d-vec2f(.14,.48),d-vec2f(.14,.48))));
}

// At macro distances the free tips shade the pad independently. Each
// short segment runs from a knuckle to the flattened end of the digit.
fn toeShadow(d:vec2f,base:f32,tip:vec2f)->f32{
  let q=d-vec2f(base,0.);
  let v=q-tip*clamp(dot(q,tip)/dot(tip,tip),.0,.95);
  return dot(v,v);
}

fn frogFeet(p:vec2f)->f32{
  var distance2=1.;
  if(p.y>.214&&p.y<.47&&p.x>.13&&p.x<.50){
    let d=p-vec2f(.302,.255);
    distance2=min(min(toeShadow(d,-.0275,vec2f(-.085,.065)),toeShadow(d,-.009,vec2f(-.025,.144))),
                  min(toeShadow(d,.009,vec2f(.077,.16)),toeShadow(d,.0275,vec2f(.121,.046))));
  }else if(p.y>-.22&&p.y<.049&&p.x>.3&&p.x<.63){
    let d=p-vec2f(.418,-.17);
    distance2=min(toeShadow(d,-.0275,vec2f(-.04,.096)),
                  min(min(toeShadow(d,-.014,vec2f(-.004,.145)),toeShadow(d,.0,vec2f(.065,.178))),
                      min(toeShadow(d,.014,vec2f(.151,.144)),toeShadow(d,.0275,vec2f(.129,.028)))));
  }
  return 1.-smoothstep(.000046,.00094,distance2);
}

@fragment fn padFS(v:Pad)->ZonePixel{
  let q=v.local.xy;
  let r=v.local.z;
  let a=v.local.w;
  let seed=v.info.x;
  let view=normalize(g.eye.xyz-v.p);
  let turn=pondTurn(v.info.y);
  let px=max(.0002,max(length(dpdx(q)),length(dpdy(q)))*g.sampling.x*.69);
  let fine=1.-smoothstep(.015,.079,px);
  let age=g.pondLeaf.z*(.36+.93*hash(seed*63.+5.));
  let oldLeaf=smoothstep(.26,.8,age);
  let grainCoord=q+37.*seed;
  let marble=fbm(grainCoord*5.1);
  let marks=noise(grainCoord*18.);
  let speck=mix(.5,noise(grainCoord*51.),fine);
  let rust=smoothstep(.78,.93,.32*marks+.22*speck+.41*marble+.19*age+.075*oldLeaf);
  let edge=1.-r;
  let bite=smoothstep(.6,.92,marks*.6+marble*.4)*oldLeaf;
  if(edge<.036*bite||rust*age>1.03){discard;}
  // Main veins fan out from the petiole. Smaller veins diverge toward
  // neighbouring ribs and dissolve under the projected pixel footprint.
  let count=10.+floor(5.*seed);
  let lane=a*count/(2.*PI)+.063*sin(4.*r+3.*a)+.11*(marble-.5);
  let gap=fract(lane+.5)-.5;
  let arc=6.2832*r/count;
  let major=veinWidth(gap*arc,.003+.006*(1.-r),px);
  let curve=abs(gap)*1.91-.69*gap*gap;
  let spread=.069*sin(5.*a+18.*r)+.11*(marble-.5);
  let rate=8.3+.9*sin(2.*a+19.*seed);
  let limb=rate*r-curve+spread;
  let twig=fract(limb+.5)-.5;
  let fork=veinWidth(twig/rate,.0033,px)*(1.-smoothstep(.29,.54,abs(gap)));
  let cells=veinWidth((fract(2.*limb+.55*gap+spread)-.5)/(2.*rate),.0017,px);
  let split=(fork+cells*.39)*smoothstep(.12,.38,r);
  let base=.76+.44*marble+.16*(marks-.5)+.11*(speck-.5);
  let tint=g.pondLeaf.x+.61*(seed-.5)+.35*(marble-.5)-.24*oldLeaf;
  let pigment=pondHue(tint);
  let lightness=(.105+.093*hash(seed*78.4))*(.82+.15*r+.28*r*r);
  var paint=base*(vec3f(.033,.028,.019)+pigment*lightness);
  let amber=oldLeaf*smoothstep(.86,1.16,r+.15*marks);
  paint=mix(paint,vec3f(.29,.091,.014)*base,sat(rust*.8+amber));
  paint+=vec3f(.111,.128,.027)*(major*(1.-.5*r)+.46*split+.39*exp(-r*23.));
  let rim=veinWidth(edge,.007+.004*age,px);
  paint+=vec3f(.17,.156,.026)*rim;
  let defect=1.-smoothstep(.1,.75,v.info.z);
  paint=mix(vec3f(.217,.087,.026),paint,defect);
  let carrier=turn*vec2f(cos(a),-sin(a));
  let slope3=(.065*sin(lane*2.*PI)+.092*major*sign(gap))*(1.-smoothstep(.03,.15,px));
  let rippled=carrier*slope3+turn*vec2f(marks-.5,speck-.5)*.085*fine;
  var n=normalize(v.normal+vec3f(rippled.x,0.,rippled.y));
  var rough=.33+.079*marble+.12*age+.23*(1.-fine);
  let bead=padDew(q,px,seed);
  let cover=bead.z*smoothstep(.012,.15,edge);
  let cap=turn*bead.xy;
  n=normalize(mix(n,vec3f(cap.x,sqrt(max(.04,1.-dot(cap,cap))),cap.y),cover));
  rough=mix(rough,.116,cover);
  paint*=1.-.34*bead.w-.17*cover;
  var ao=1.;
  if(v.info.w>0.){
    // Occlusion stays under both haunches, wrists and the webbed feet.
    // Only the broader cast shadow follows the azimuth of the sun.
    let frog=vec2f(abs(v.cargo.x),v.cargo.y);
    let chest=length(frog*vec2f(3.43,2.01));
    let thigh=length((frog-vec2f(.249,-.22))*vec2f(5.98,3.62));
    let arm=length((frog-vec2f(.309,.246))*vec2f(11.2,5.91));
    let foot=length((frog-vec2f(.409,-.194))*vec2f(10.6,4.45));
    let torso=1.-smoothstep(.48,1.38,min(chest,thigh));
    let feet=1.-smoothstep(.36,1.34,min(arm,foot));
    var digits=0.;
    if(px<.026){digits=frogFeet(frog)*(1.-smoothstep(.009,.026,px));}
    let thrown=1.-smoothstep(.64,1.34,length(v.cargo.zw*vec2f(2.89,1.87)));
    ao-=v.info.w*(max(.59*torso,.56*feet)+.21*thrown*smoothstep(.0,.27,g.sun.y));
    ao*=1.-.348*v.info.w*digits;
  }
  let lit=pondLight(v.p,n,paint,rough,ao,.055)+ao*cover*(skyTint()*.09+paint*.33);
  let glint=cover*pow(sat(dot(n,normalize(view+vec3f(-.48,.84,.23)))),47.);
  let color=gradeTarget(lit+skyTint()*glint*ao,g.plantGrade);
  return gradeSample(vec4f(atmospheric(v.p,color),38.),Z_PLANTS,v.p.y,1.,0.,v.pos.xy);
}

struct Blossom {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) norm:vec3f,
  @location(2) uv:vec2f,
  @location(3) @interpolate(flat) petal:vec3f, // whorl, individual seed, opening
}

// Three overlapping whorls, a crown of stamens and a short submerged stalk.
@vertex fn blossomVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Blossom{
  let root=g.pondSites[48u+i];
  let water=floatingSurface(root.xy);
  let seed=root.w;
  let late=hash(seed*14.1);
  let open=sat((g.pondFlower.z-.69*pow(late,4.))*(1.09+.11*seed));
  let tilt=water.yz*.42+.032*sin(g.eye.w*1.9+seed*2.*PI)*vec2f(1.,.47);
  let up=normalize(vec3f(-tilt.x,1.,-tilt.y));
  let xx=normalize(vec3f(1.,tilt.x,0.));
  let zz=cross(xx,up);
  let stalk=.076+.17*seed;
  let base=vec3f(root.x,water.x,root.y)+stalk*root.z*up;
  let detail=u32(g.pondFlower.w);
  let columns=4u+2u*detail;
  let rows=6u+4u*detail;
  let petal=(columns+1u)*(rows+1u);
  let stamenSize=(4u+detail)*(3u+detail);
  let pollen=24u*petal;
  let stem=pollen+24u*stamenSize;
  var q=vec3f(0.);
  var normal=up;
  var uv=vec2f(0.);
  var kind=0.;
  var variety=seed;
  if(id<pollen){
    let leaf=id/petal;
    uv=pondGrid(id%petal,columns,rows);
    let across=uv.x*2.-1.;
    let t=uv.y;
    kind=select(select(0.,1.,leaf>=9u),2.,leaf>=17u);
    let layer=.5*kind;
    variety=hash(seed*87.6+f32(leaf)*6.1);
    let count=9.-kind;
    let a=2.*PI*f32(leaf)/count+kind*2.39996+seed*27.+.12*(variety-.5);
    let out=xx*cos(a)+zz*sin(a);
    let side=-xx*sin(a)+zz*cos(a);
    let reach=(.92-.28*layer)*(.95+.14*variety);
    let elev=mix(1.42+.06*layer,.14+.68*layer,open)+.17*(variety-.5);
    let curve=(.31+.23*variety)*reach;
    let width=(.279-.091*layer)*pow(max(0.,sin(PI*t)),.68+.12*variety)*(.81+.28*t);
    let twist=(variety-.47)*.47*t;
    let lip=width*across*(.38*across+twist);
    // Start nearly vertical at the receptacle, then splay and recurve.
    let l=t*reach;
    let recurve=(.037+.09*variety)*open;
    let fold=curve*t*(1.-t)+lip-recurve*t*t*t*t;
    let radial=.093+l*cos(elev)-fold*sin(elev);
    let y=.081*layer+l*sin(elev)+fold*cos(elev);
    let slope=elev+atan((curve*(1.-2.*t)-4.*recurve*t*t*t)/reach);
    let blade=out*radial+up*y+side*(width*across+.16*(variety-.5)*t*t);
    let flat=normalize(up*cos(slope)-out*sin(slope)-side*(.76*across+twist));
    // Closed petals wrap a spindle without passing through its centre.
    // The outer sepals peel away ahead of the inner layers.
    let bell=pow(max(0.,sin(PI*t)),.77);
    let budRadius=.021+.067*(1.-t)+(.168-.073*layer)*bell;
    let budWidth=(.103-.034*layer)*bell;
    let bud=up*(.063*layer+(.849-.246*layer)*t)+
      out*(budRadius-.21*budWidth*across*across)+side*(budWidth*across);
    let curved=normalize(out+side*(.46*across)+up*(.112-.67*cos(PI*t)));
    let peel=smoothstep(.026+.083*layer,.41+.14*layer,open);
    q=mix(bud,blade,peel);
    normal=normalize(mix(curved,flat,peel));
  }else if(id<stem){
    kind=3.;
    let stamen=(id-pollen)/stamenSize;
    uv=pondGrid((id-pollen)%stamenSize,3u+detail,2u+detail);
    let t=uv.y;
    let ring=f32(stamen/12u);
    let a=2.*PI*f32(stamen)/12.+seed*36.+ring*.2618;
    let phi=uv.x*2.*PI;
    let out=xx*cos(a)+zz*sin(a);
    let side=-xx*sin(a)+zz*cos(a);
    variety=hash(f32(stamen)+seed);
    normal=normalize(out*cos(phi)+side*sin(phi)+up*(2.*t-1.));
    q=out*(.097+open*(.083*ring+.084*t))+up*t*(.31-.086*ring+.091*variety);
    q+=normal*(.017+.022*sin(PI*t));
  }else{
    let index=id-stem;
    let stalkEnd=13u*3u;
    uv=select(pondGrid(index-stalkEnd,12u,4u),pondGrid(index,12u,2u),index<stalkEnd);
    let a=uv.x*PI*2.;
    let out=xx*cos(a)+zz*sin(a);
    if(index<stalkEnd){
      kind=4.;
      normal=out;
      let tail=1.-uv.y;
      q=normal*(.044-.023*tail)+up*(-1.47*tail)+xx*(.27*tail*tail);
    }else{
      kind=5.;
      let lat=(uv.y-.5)*PI;
      normal=out*cos(lat)+up*sin(lat);
      q=normal*.166+up*.056;
    }
  }
  let p=warp(base+root.z*q);
  var pos=clip(p);
  if(root.z<=0.){pos=vec4f(2.,2.,2.,1.);}
  return Blossom(pos,p,normal,uv,vec3f(kind,variety,open));
}

@fragment fn blossomFS(v:Blossom)->ZonePixel{
  let n=normalize(v.norm);
  let a=2.*v.uv.x-1.;
  let t=v.uv.y;
  let kind=v.petal.x;
  let seed=v.petal.y;
  let px=max(.0001,fwidth(a)*g.sampling.x);
  var color=vec3f(.94,.49,.035);
  var occlusion=.93;
  var trans=.09;
  if(kind<=2.){
    let layer=.5*kind;
    let blush=g.pondFlower.y;
    let edge=smoothstep(.56,1.,abs(a));
    let rose=pondHue(g.pondFlower.x+.19*(seed-.5));
    let yellow=vec3f(.98,.61,.134);
    let vein=pow(sat(.5+.5*cos((11.+3.*seed)*a*PI+1.7*t)),4.)*(1.-smoothstep(.034,.15,px));
    let stripe=.022*vein+.029*exp(-abs(a)*16.);
    let gradient=(.31+.73*t+.19*edge+.34*(seed-.5)-.29*layer);
    color=mix(vec3f(.94,.903,.832),rose+.041,sat(blush*gradient-stripe));
    color=mix(yellow,color,smoothstep(0.,.48,t));
    // Veins scatter light and a gold center warms the inner throat.
    color+=vec3f(.93,.39,.041)*exp(-3.*t)*(.26+.42*layer);
    occlusion=.44+.56*smoothstep(0.,.81,t);
    color*=.69+.21*seed+.11*edge+.026*vein;
    trans=.34;
    if(kind==0.){
      let sepals=(1.-v.petal.z)*(1.-smoothstep(.21,.97,t));
      color=mix(color,vec3f(.074,.166,.026),sepals*.87);
    }
  }else if(kind==3.){
    color=mix(vec3f(.58,.134,.002),vec3f(1.,.73,.033),t)*(.71+.43*seed);
    occlusion=.54+.46*t;
    trans=.28;
  }else if(kind==4.){
    color=vec3f(.094,.179,.036)*(.74+.26*t);
  }else{
    let grain=noise(v.uv*47.);
    // The receptacle below a closed bud is green. Pollen covers the
    // upper face, which only becomes visible as the whorls open.
    let pollen=vec3f(.91,.367,.009)*(.64+.59*grain);
    color=mix(vec3f(.087,.148,.024),pollen,smoothstep(.49,.72,t));
  }
  let lit=pondLight(v.p,n,color,.48,occlusion,trans);
  return gradeSample(vec4f(atmospheric(v.p,gradeTarget(lit,g.plantGrade)),39.),Z_PLANTS,v.p.y,1.,0.,v.pos.xy);
}
`;var Ne=`struct Frog {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) norm:vec3f,
  @location(2) local:vec3f,
  @location(3) skin:vec3f,
  @location(4) @interpolate(flat) info:vec4f, // part, seed, blink, flight speed
  @location(5) immersion:f32,
}

// Rotate the shaft and its normals together. Accumulating rotations at
// knee, heel and wrist keeps the lengths fixed through the launch.
fn frogBend(p:vec3f,pitch:f32,yaw:f32)->vec3f{
  let xz=pondTurn(yaw)*p.xz;
  return vec3f(xz.x,pondTurn(pitch)*vec2f(p.y,xz.y));
}

// Estimate the radial coordinate of a toe on the asymmetric blade. The
// outer toes can trail in the water when the pad is smaller than a frog.
fn frogFloor(offset:vec2f,leaf:vec4f,loaded:vec2f)->f32{
  let near=length(offset)/leaf.z;
  if(near>1.14){return 0.;}
  let phase=leaf.w*2.*PI;
  let d=pondTurn(-padRotation(phase))*offset/leaf.z;
  let extent=padExtent(phase);
  let polar=(d+vec2f(0.,.154))/extent;
  let guess=polar-vec2f(0.,.157*near/extent.y);
  if(near<.33&&guess.y>0.){return padLevel(length(guess),leaf.z,loaded);}
  let theta=atan2(guess.x,guess.y);
  let tuck=smoothstep(2.45,PI,abs(theta));
  let size=padSize(theta,phase);
  // Solve the shifted ellipse for r. The leaf's center drifts by k*r
  // in its long direction as the two lobes widen around the cleft.
  let p=polar/size;
  let k=.157*(1.+tuck)/(extent.y*size);
  let a=1.-k*k;
  let radius=(sqrt(a*p.x*p.x+p.y*p.y)-p.y*k)/a;
  let r=min(1.,radius);
  let floor=padLevel(r,leaf.z,loaded)+leaf.z*padBend(theta,phase,tuck,r);
  let cleft=PI-abs(theta)-padGap(leaf.w,r);
  return floor*smoothstep(-.056,.042,cleft)*(1.-smoothstep(.986,1.071,radius));
}

const eyeAxis=normalize(vec3f(.74,.202,.65));
const eyeRight=normalize(cross(vec3f(0.,1.,0.),eyeAxis));
const eyeUp=cross(eyeAxis,eyeRight);

@vertex fn frogVS(@location(0) point:vec3f,@location(1) normal:vec3f,@location(2) ink:vec2f,
                  @builtin(instance_index) i:u32)->Frog{
  let leap=g.pondLeaps[i];
  let home=g.pondSites[i];
  let away=g.pondSites[i+6u];
  let seed=home.w;
  let body=frogLength(seed);
  let origin=mix(home.xy,away.xy,leap.x);
  let radius=mix(home.z,away.z,leap.x);
  let swell=floatingSurface(origin);
  let t=g.eye.w;
  let side=sign(point.x);
  let part=ink.x;
  let perched=mix(select(0.,1.,i<u32(g.pondLife.x)),select(0.,1.,i+6u<u32(g.pondLife.x)),leap.x);
  let returning=leap.z<0.||(leap.z==0.&&leap.x>.5);
  let travel=select(leap.x,1.-leap.x,returning);
  let distance=length(away.xy-home.xy);
  let flight=4.*travel*(1.-travel);
  let stride=min(1.,.614*distance/body);
  let afloat=(1.-perched)*(1.-flight);
  let stroke=afloat*(.55+.28*sin(2.7*t+seed*7.+side));
  // Meet the blade with the palms first. Hold the reach through the
  // wrap from flight to the signed landing pulse, then fold the elbows.
  let recover=smoothstep(.836,.996,abs(leap.w));
  let braceFront=smoothstep(.68,.938,travel)+recover;
  let reach=smoothstep(.21,.69,travel)*(1.-.28*smoothstep(.84,1.,travel))+.72*recover;
  let stretch=stride*smoothstep(.0,.305,travel)*(1.-smoothstep(.51,.98,travel))+.091*stroke;
  let land=max(.0,abs(leap.w)-.771);
  let impact=sin(land*PI/.229);
  // The body sinks as the frog turns toward its landing site. Keep this
  // anticipation out of the turn after a landing, marked by leap.w.
  let still=(seed-.5)*2.06;
  let facing=select(still,1.15-still,returning);
  let brace=smoothstep(.09,.85,abs(leap.y-facing))*(1.-smoothstep(.0,.127,travel))*(1.-smoothstep(.0,.14,abs(leap.w)));
  let breath=t*(8.1+2.7*seed)+2.*PI*seed+.29*sin(t*1.37);
  let pulse=(.5+.5*sin(breath))*(.5+.5*smoothstep(-.86,.24,sin(t*1.55+seed)));
  let inflate=g.pondFrog.z*pulse*(1.-flight);
  let blinkClock=fract(t/(3.46+1.94*seed)+seed*.9);
  let blink=max(1.-smoothstep(.002,.023,abs(blinkClock-.55)),.38*flight+.37*impact);
  var q=point;
  var axisNormal=normal;
  var skin=normal;
  var swivel=0.;
  if(part==0.){
    // The throat pulses independently of the quieter rib movement.
    let pouch=exp(-39.*(q.z-.258)*(q.z-.258))*(1.-smoothstep(.105,.24,q.y));
    q.y-=.038*pouch*inflate;
    q.z+=.023*pouch*inflate;
    q.x*=1.+(.016*(1.-smoothstep(.03,.197,q.z))+.114*pouch)*inflate;
  }
  if(part<=2.){
    // Turning the head leaves the hips and palms stationary.
    let look=(.079*sin(1.24*t+seed*18.)+.026*sin(t*3.73+seed*4.))*(1.-flight)*(1.-brace);
    swivel=look*smoothstep(-.157,.15,q.z);
    q=frogBend(q,0.,swivel);
    axisNormal=frogBend(normal,0.,swivel);
    if(part>0.){
      q-=blink*vec3f(side*.007,.009+.36*max(0.,q.y-.377),.006);
    }
  }
  if(part>=3.&&part<=6.&&stretch>0.){
    let hip=vec3f(.126*side,.157,-.337);
    let knee=vec3f(.303*side,.124,-.048);
    let heel=vec3f(.327*side,.055,-.488);
    let thigh=(.101-1.08*(1.-stretch))*stretch;
    let shin=-.153*stretch+.195*stroke;
    let toe=.152*stretch+.207*stroke;
    let sweep=2.535*side*stretch;
    if(part==3.){
      // Straighten the belly of the thigh without moving either pivot.
      let shaft=knee-hip;
      let u=sat(dot(point-hip,shaft)/dot(shaft,shaft));
      let flex=4.*u*(1.-u)*stretch;
      var relaxed=mix(point-hip,shaft*u,.157*flex);
      relaxed.y-=.032*flex;
      q=hip+frogBend(relaxed,thigh,sweep);
      axisNormal=frogBend(normal,thigh,sweep);
    }else{
      let joint=hip+frogBend(knee-hip,thigh,sweep);
      if(part==4.){
        q=joint+frogBend(point-knee,shin,0.);
        axisNormal=frogBend(normal,shin,0.);
      }else{
        let pivot=joint+frogBend(heel-knee,shin,0.);
        let trail=2.79*side*stretch;
        var foot=point-heel;
        // Gather the web behind the kicked leg without moving the ankle.
        if(part==6.){foot.x-=.32*stretch*(point.x-.418*side);}
        q=pivot+frogBend(foot,toe,trail);
        axisNormal=frogBend(normal,toe,trail);
      }
    }
  }
  if(part>=7.&&(flight>0.||afloat>0.||recover>0.)){
    let arm=vec3f(.185*side,.178,.113);
    let elbow=vec3f(.324*side,.163,.051);
    let swing=-.315*reach;
    let extend=side*(-1.48*reach+.381*stroke);
    let wrist=mix(.477*reach,.14*reach-.126,braceFront)-.3*stroke;
    if(part==7.){
      q=arm+frogBend(point-arm,swing,extend);
      axisNormal=frogBend(normal,swing,extend);
    }else{
      let hinge=arm+frogBend(elbow-arm,swing,extend);
      q=hinge+frogBend(point-elbow,wrist,-.147*side*reach);
      axisNormal=frogBend(normal,wrist,-.147*side*reach);
    }
  }
  let turn=pondTurn(leap.y);
  let slope=transpose(turn)*swell.yz;
  let roll=atan(clamp(slope.x,-.61,.61))*(1.-flight);
  let pitch=atan(clamp(slope.y,-.61,.61)*cos(roll))*(1.-flight)+.217*stride*sin(2.*PI*travel)+.043*afloat-.089*braceFront;
  let up=vec3f(-sin(roll)*cos(pitch),cos(roll)*cos(pitch),-sin(pitch));
  let axis=vec3f(cos(roll),sin(roll),0.);
  let rot=mat3x3f(axis,up,cross(axis,up));
  q.y-=(.071*impact+.032*brace)*smoothstep(.017,.218,q.y);
  let local=rot*q;
  let xz=origin+turn*local.xz*body;
  let loaded=mix(padLoad(i),padLoad(i+6u),leap.x);
  let base=mix(-.293*body,padLevel(.19,radius,loaded),perched);
  var y=swell.x+base+abs(leap.z)+body*local.y;
  // Only the near-ground portions of the limb need the extra wave lookup.
  let forward=select(0.,braceFront,part>=8.);
  let contact=(1.-smoothstep(.025,.084,q.y))*perched*(1.-smoothstep(.0,.024+.03*forward,abs(leap.z)));
  if(part>=4.&&contact>0.){
    let leaf=select(home,away,leap.x>.5);
    if(leaf.z>.001){
      let floor=floatingSurface(xz).x+frogFloor(xz-leaf.xy,leaf,padLoad(select(i,i+6u,leap.x>.5)));
      let sole=select(mix(q.y,point.y,forward),point.y,part==9.)-.0025;
      let support=floor+body*sole;
      y=mix(y,support,contact);
      if(part==9.){y=max(y,support);}
    }
  }
  let p=warp(vec3f(xz.x,y,xz.y));
  // Carry the local ray through the clear dome to the iris. The skin
  // normal varying is otherwise unused for the two eye caps.
  if(part==2.){
    let view=pondView(p);
    let ray=transpose(turn)*view.xz;
    let localRay=frogBend(transpose(rot)*vec3f(ray.x,view.y,ray.y),0.,-swivel)*vec3f(side,1.,1.);
    skin=vec3f(dot(localRay,eyeRight),dot(localRay,eyeUp),dot(localRay,eyeAxis));
  }
  let norm=rot*axisNormal;
  let face=turn*norm.xz;
  var pos=clip(p);
  if(home.z<=0.){pos=vec4f(2.,2.,2.,1.);}
  let speed=flight*sqrt(g.physics.x*distance);
  let depth=perched+(base+abs(leap.z))/body+local.y-dot(local.xz,slope);
  return Frog(pos,p,vec3f(face.x,norm.y,face.y),point,skin,vec4f(part+ink.y,seed,blink,speed),depth);
}

// The same local frame as the modeled corneal dome. The iris is set
// behind the clear surface so a highlight can travel across the pupil.
fn frogEyePlane(q:vec3f)->vec3f{
  let d=q-vec3f(.187,.386,.283);
  let uv=vec2f(dot(d,eyeRight),dot(d,eyeUp))/vec2f(.072,.054);
  return vec3f(uv.x,(uv.y-.047*uv.x)/max(.25,1.-.203*uv.x*uv.x),dot(d,eyeAxis));
}

fn frogEye(socket:vec3f,ray:vec3f,blink:f32,px:f32,skin:vec3f)->vec4f{
  let bend=clamp((socket.z-.01)/.026,0.,1.);
  let uv=socket.xy-ray.xy*vec2f(.157,.196)*bend/(.91+.31*sat(ray.z));
  let r=length(uv);
  let edge=clamp(px*8.,.023,.54);
  let p=uv/max(.03,r);
  let rays=noise(p*14.+2.*r);
  let pepper=noise(uv*19.);
  let fire=.27*rays+.57*pepper+.16*noise(p*39.+3.*r);
  let amber=mix(vec3f(.109,.033,.007),vec3f(.968,.595,.124),smoothstep(.22,.67,fire));
  let rim=1.-smoothstep(.76-edge,.947+edge,r);
  let band=length((uv-vec2f(0.,.025))*vec2f(.733,1.28));
  let aperture=.446+.079*(1.-smoothstep(.0,2.,lightColor().g));
  let pupil=1.-smoothstep(aperture-edge,aperture+edge,band);
  let black=vec3f(.001,.0018,.0019);
  let copper=amber*(.67-.23*uv.y)*(1.-.87*smoothstep(.69,.87,fire));
  let spokes=noise(p*57.+uv*4.)-.5;
  let gold=copper*(1.+.67*spokes*(1.-smoothstep(.002,.008,px)));
  let ring=smoothstep(.633,.813,r)*(1.-smoothstep(.837,.931,r));
  let tuft=(1.-smoothstep(.0,.095+edge,abs(band-aperture-.072)))*rays;
  let iris=mix(black,gold+(ring+.79*tuft)*vec3f(.184,.092,.024),rim*(1.-pupil));
  // A translucent lower membrane sweeps up as the eye retracts.
  let line=socket.y+1.09-2.24*blink-.107*socket.x*socket.x;
  let cover=1.-smoothstep(-edge,edge,line);
  let veil=skin*.47+vec3f(.075,.102,.056)*(.84+.3*pepper);
  let lid=mix(veil,skin,smoothstep(.68,.97,blink));
  let seam=1.-smoothstep(.0,.047+edge,abs(line));
  let membrane=mix(iris,lid,cover*(.68+.3*blink));
  return vec4f(membrane*(1.-.63*seam),1.-cover*.84);
}

// Blend adjacent noise slices in body space. The pattern crosses joints
// and follows the skin as it moves, without mirroring the left side.
fn frogMottle(q:vec3f)->vec4f{
  let layer=vec2f(23.,47.);
  let uv=(q.xy+layer*floor(q.z))/512.;
  let a=textureSampleLevel(grain,linear,uv,0.);
  let b=textureSampleLevel(grain,linear,uv+layer/512.,0.);
  return mix(a,b,smoothstep(0.,1.,fract(q.z)));
}

@fragment fn frogFS(v:Frog)->ZonePixel{
  let q=vec3f(abs(v.local.x),v.local.yz);
  let part=v.info.x;
  let seed=v.info.y;
  let n=normalize(v.norm);
  let skin=normalize(v.skin);
  let view=pondView(v.p);
  let px=max(.0001,max(length(dpdx(v.local)),length(dpdy(v.local)))*g.sampling.x);
  let resolved=1.-smoothstep(.014,.059,px);
  let uv=v.local.xzy+seed*40.;
  // Resolve fine scales only in close views. The gradual cutoff also
  // keeps each marking from shimmering as the animal moves away.
  let medium=1.-smoothstep(.007,.032,px);
  let detail=1.-smoothstep(.0025,.011,px);
  var blot=vec4f(.5);
  var scatter=vec4f(.5);
  var micro=vec4f(.5);
  if(resolved>0.){blot=mix(blot,frogMottle(uv*12.7),resolved);}
  if(medium>0.){scatter=mix(scatter,frogMottle(uv*46.3),medium);}
  if(detail>0.){micro=mix(micro,frogMottle(uv*161.),detail);}
  let spot=blot.x;
  let fleck=scatter.y;
  let grain=micro.x;
  let pigment=pondHue(g.pondFrog.y+.51*(seed-.62)+.43*(blot.z-.5));
  let green=vec3f(.107,.088,.036)+(.107+.084*seed)*pigment;
  let gold=vec3f(.424,.336,.104);
  let ink=vec3f(.038,.024,.011);
  var paint=green*(.53+.76*spot+.37*(fleck-.5)+.5*(grain-.5));
  var rough=.191+.176*grain+.088*(1.-resolved);
  var ao=.63+.37*smoothstep(.004,.226,q.y);
  var glass=0.;
  let stain=.67*spot+.16*fleck+.12*blot.w+.05*grain;
  let freckles=smoothstep(.674,.816,.72*fleck+.28*grain);
  let mask=smoothstep(.591,.683,stain);
  let edge=smoothstep(.534,.604,stain)*(1.-mask);
  let liver=mix(vec3f(.092,.046,.018),ink,smoothstep(.58,.766,stain));
  paint=mix(paint,gold,.32*edge);
  paint=mix(paint,liver,.88*mask);
  paint=mix(paint,gold,.57*freckles);
  let pepper=1.-smoothstep(.18,.317,.62*grain+.38*fleck);
  paint*=1.-.71*pepper;
  if(part<=2.){
    let jaw=.224+.068*q.z+.048*q.z*q.z+.021*exp(-142.*(q.z-.127)*(q.z-.127))
      -.006*exp(-91.*(q.z-.338)*(q.z-.338));
    let line=q.y-jaw+.0028*sin(27.*q.z)+.0013*cos(46.*q.x);
    let face=smoothstep(.036,.118,q.z);
    let throat=1.-smoothstep(-.047,.028,q.y-.153+(.5-fleck)*.063);
    let chin=1.-smoothstep(-.013-px,.009+px,line+.006*(fleck-.5));
    let jawSpeckle=smoothstep(.586,.752,.51*spot+.34*fleck+.15*grain);
    let cream=vec3f(.593,.506,.293)*(.711+.38*fleck+.18*grain);
    let belly=mix(cream,vec3f(.127,.094,.039),.69*jawSpeckle);
    let underside=mix(throat,chin,face);
    paint=mix(paint,belly,underside);
    rough=mix(rough,.51,underside);
    ao*=1.-.28*underside*(1.-smoothstep(.044,.231,q.y));
    // A dark band continues through the eye from the nostril to the shoulder.
    let band=.246+.126*exp(-35.*(q.z-.258)*(q.z-.258));
    let temple=smoothstep(.1,.194,q.x)*smoothstep(-.216,.112,q.z)*(1.-smoothstep(.414,.486,q.z));
    let bar=temple*(1.-smoothstep(.028,.063,abs(q.y-band+.021*(fleck-.5))));
    paint=mix(paint,ink,.79*bar);
    paint=mix(paint,gold,.58*bar*freckles);
    if(part==0.){
      // Slightly ragged light folds flank the back, narrowing at the rump.
      let ridge=q.x-.164+.86*pow(max(0.,-.042-q.z),1.77)+.019*(fleck-.5);
      let dorsal=smoothstep(.09,.59,skin.y)*smoothstep(-.334,-.155,q.z)*(1.-smoothstep(.062,.248,q.z));
      paint=mix(paint,ink,.61*dorsal*veinWidth(ridge-.018,.017,px));
      paint=mix(paint,gold*(.68+.64*fleck),.54*dorsal*veinWidth(ridge,.009,px));
      paint=mix(paint,gold,.36*dorsal*veinWidth(q.x,.004,px));
      // Pale jaw, a narrow lip seam, and dark flecks along the lower jaw.
      let lip=veinWidth(line-.007-.011*(fleck-.5),.008+.006*(spot-.45),px);
      let marks=smoothstep(.545,.678,.55*blot.w+.28*fleck+.17*grain);
      paint=mix(paint,mix(cream,gold,.7),face*lip*(.59-.46*marks));
      paint=mix(paint,ink,.85*face*veinWidth(line,.0026,px));
      let edgeLight=face*veinWidth(line-.005,.003,px);
      rough-=.13*edgeLight;
      ao*=1.-.24*face*veinWidth(line+.004,.006,px);
      paint=mix(paint,ink,.69*face*veinWidth(line+.014,.016,px)*marks);
      let nostril=length((q.xz-vec2f(.096,.448))*vec2f(.93,1.42));
      let nose=smoothstep(.262,.314,q.y);
      paint=mix(paint,gold,.235*nose*veinWidth(nostril-.014,.005,px));
      paint=mix(paint,ink*.31,nose*veinWidth(nostril,.011,px));
      // Tympanum sits behind and below the eye, above the upper arm.
      let drum=(q.zy-vec2f(.114,.292))*vec2f(1.06,.99);
      let ear=length(drum)+.005*(fleck-.5);
      let disc=1.-smoothstep(.033,.058,ear);
      let bronze=mix(vec3f(.084,.055,.025),vec3f(.163,.119,.063),smoothstep(.0,.036,ear));
      paint=mix(paint,bronze*(.81+.46*fleck-5.1*drum.y),.83*disc);
      rough=mix(rough,.364,disc);
      paint=mix(paint,ink*.71,.49*veinWidth(ear-.044,.003,px));
      paint=mix(paint,gold,.19*veinWidth(ear-.053,.005,px));
      let recess=length((q-vec3f(.169,.378,.258))/vec3f(.102,.093,.117));
      let shoulder=length((q-vec3f(.222,.163,.064))/vec3f(.117,.114,.164));
      ao*=(.69+.31*smoothstep(.88,1.42,recess))*(.62+.38*smoothstep(.63,1.43,shoulder));
    }else{
      let socket=frogEyePlane(q);
      if(part==1.){
        let r=length(socket.xy);
        let arch=smoothstep(-.61,.63,socket.y);
        paint=mix(paint,ink,.71*(1.-smoothstep(1.06,1.38,r)));
        paint=mix(paint,gold,(.05+.15*fleck+.16*arch)*veinWidth(r-1.12,.04,12.*px));
      }else{
        let eye=frogEye(socket,skin,v.info.z,px,paint);
        paint=eye.rgb;
        glass=eye.w;
        rough=mix(rough,.114,glass);
      }
    }
  }else{
    let crease=q.z*39.+q.x*18.+q.y*11.+1.91*(spot-.5)+1.31*(fleck-.5);
    let stripe=smoothstep(.22,.71,cos(crease))*resolved;
    paint=mix(paint,ink,.51*stripe);
    paint=mix(paint,vec3f(.59,.453,.182),.46*(1.-smoothstep(.012,.166,q.y)));
    let inner=1.-smoothstep(.173,.31,q.x);
    ao*=1.-.49*inner*(1.-smoothstep(.02,.92,v.info.w));
    if((part>=6.&&part<7.)||part==9.){
      let palm=select(vec2f(.418,-.17),vec2f(.302,.255),part==9.);
      let pad=smoothstep(.041,.145,length(q.xz-palm));
      paint=mix(paint,vec3f(.491,.311,.113)*(.75+.56*fleck),.21+.46*pad);
      if(part==6.5){paint*=vec3f(.86,.68,.44);}
      rough=.363-.115*pad;
    }
  }
  // The surface gradient of each raised granule stays locked to the
  // underlying pigment as a limb rotates. Fade it below pixel resolution.
  let height=g.pondFrog.x*(.0025*smoothstep(.47,.83,scatter.w)+.0011*grain);
  let dx=dpdx(v.p);
  let dy=dpdy(v.p);
  let a=cross(dy,n);
  let b=cross(n,dx);
  let det=dot(a,dx);
  let relief=sign(det)*(a*dpdx(height)+b*dpdy(height))/max(abs(det),1e-12);
  let pores=.091*(scatter.xyz-.5)+.287*(micro.xyz-.5);
  let bump=pores-relief*(.361/max(.361,length(relief)));
  let moist=normalize(n+(1.-glass)*bump);
  // Light penetrates the throat, finger pads and fine interdigital web.
  let thin=select(.088,select(.25,.57,part==6.5),(part>=6.&&part<7.)||part==9.);
  let throat=select(.0,.12*(1.-smoothstep(.16,.236,q.y))*smoothstep(.04,.14,q.z),part==0.);
  let lit=pondLightAt(v.p,moist,paint,rough,ao,thin+throat,view);
  let gleam=pow(sat(dot(n,normalize(view+vec3f(-.44,.64,.25)))),91.+157.*resolved);
  let sheen=pow(sat(dot(moist,normalize(view+vec3f(.26,.91,.14)))),68.);
  let bounce=(1.-glass)*vec3f(.008,.009,.004)*ao*(.51+.39*g.ambient.x);
  var color=lit+bounce+gleam*glass*(skyTint()+.31*lightColor())+skyTint()*sheen*(.082+.25*glass)*ao;
  color+=skyTint()*.038*glass*smoothstep(.29,.78,reflect(-view,n).y);
  // The underwater leg already contributes through refraction. Keep
  // it out of the reflected camera when the frog swims.
  if(g.detail.z>0.&&v.immersion<0.){discard;}
  if(v.immersion<.04){
    let submerged=1.-smoothstep(-.076,.002,v.immersion);
    let film=veinWidth(v.immersion-.003,.0032,px);
    color*=mix(vec3f(1.),vec3f(.57,.67,.64),submerged);
    color+=skyTint()*film*(.025+.057*grain);
  }
  return gradeSample(vec4f(atmospheric(v.p,color),48.),Z_PROPS,v.p.y,1.,v.info.w,v.pos.xy);
}
`;var F=`// The moving pool and floating props share the same analytic wake height.
fn plungeRing(delta:vec2f,feed:f32,t:f32)->f32{
  let impact=length(delta*vec2f(1.17,g.impactAxis.z));
  return g.wakeSize.x*(1.-g.ice.x)*sin((impact*8.-t*g.waves.y*6.5*g.wakeSize.y)/g.wakeSize.w)*exp(-impact*0.65/g.wakeSize.z)*feed*.009*sat(abs(g.cascadePhase.z)*5.);
}
// A frog presses a trough behind an expanding crest. Both pool vertices
// and the floating leaf sample the height and its analytic xz gradient.
// Keep the pulse broad enough for the current water grid. It never uses
// a pour or tap slot and has no history to reconstruct after a seek.
fn frogLanding(d:vec2f,body:f32,pulse:f32,pad:bool)->vec3f{
  let age=(1.-pulse)*1.08;
  let speed=(.835+.8*body)*sqrt(g.physics.x/9.81);
  let radius=speed*age;
  let width=max(.184+.25*body,1.68*g.pool.x/g.detail.x);
  let core=.001296;
  let r2=dot(d,d)+core;
  if(r2>=(radius+width)*(radius+width)){return vec3f(0.);}
  let r=sqrt(r2);
  let u=(r-radius)/width;
  let bell=max(0.,1.-u*u);
  // Differentiate -0.5 * |d|^2 * bell^4 radially and divide by
  // |d|. The annulus displaces zero net volume on an open surface.
  // A rounded 36 mm core keeps its normal finite at the impact site.
  let strength=select(.101,.079,pad)*body*smoothstep(0.,.061,age)*pulse*pulse/(1.+4.*radius/width);
  let v=dot(d,d)/(r*width);
  let height=bell*(4.*v*u-bell);
  let slope=4.*(bell*(v+u*(3.+core/r2))-6.*v*u*u)/(r*width);
  return vec3f(height,slope*d)*(strength*bell*bell);
}
fn impactWakes(coord:vec2f,t:f32)->vec3f{
  var wake=vec3f(0.);
  for(var j=0;j<8;j++){
    let hit=g.rings[j];
    let age=t-hit.z;
    let tail=age/g.wakeSize.z;
    if(age>=0.&&tail<2.6&&hit.w>0.){
      let d=(coord-hit.xy-vec2f(0.,g.wakeWave.y*age))*vec2f(1./g.wakeWave.z,1.);
      let radius=max(.001,length(d));
      var path=radius-age*sqrt(g.physics.x*.64)*g.wakeSize.y;
      if(abs(g.wakeFx.x)>.0001){path+=g.wakeFx.x*.24*sin(3.*atan2(d.y,d.x+.00001)-age*4.)*min(1.,radius);}
      let k=19./g.wakeSize.w;
      let phase=k*path;
      let echo=.46*g.wakeWave.w;
      let magnitude=.068*g.wakeSize.x*sqrt(hit.w)*exp(-path*path*3.4*g.wakeWave.x-tail*1.8)*(1.-smoothstep(2.25,2.6,tail))*(1.-g.ice.x);
      let height=sin(phase)+echo*sin(phase*.53-2.*age);
      let slopeAt=k*(cos(phase)+.53*echo*cos(phase*.53-2.*age))-6.8*g.wakeWave.x*path*height;
      wake+=vec3f(height,slopeAt*d*vec2f(1./g.wakeWave.z,1.)/radius)*magnitude;
    }
  }
  if(g.pondLife.z>0.){
    for(var i=0u;i<u32(g.pondLife.z);i++){
      let pulse=g.pondLeaps[i].w;
      if(pulse==0.){continue;}
      let site=select(i,i+6u,pulse<0.);
      let root=g.pondSites[site];
      let body=frogLength(g.pondSites[i].w);
      wake+=frogLanding(coord-root.xy,body,abs(pulse),site<u32(g.pondLife.x))*(1.-g.ice.x);
    }
  }
  return wake;
}

fn pondHue(angle:f32)->vec3f{
  let bands=abs(fract(angle/(PI*2.)+vec3f(0.,.666667,.333333))*6.-3.);
  let rgb=clamp(bands-1.,vec3f(0.),vec3f(1.));
  return rgb*rgb;
}

// Per-individual size is shared by the mesh, pad shadow and meniscus.
fn frogLength(seed:f32)->f32{
  return g.pondFrog.x*(.91+.19*hash(35.*seed));
}
`;var V=`// The active wave buffer also supplies the rock wet line. Read its four
// neighbouring vertices once per sample and match the diagonal in gridIndices.
@group(0) @binding(6) var<storage,read> surfaceWaves:array<vec4f>;

fn floatingSurface(xz:vec2f)->vec3f{
  let cell=g.detail.x/g.pool.x;
  let q=clamp((xz-vec2f(0.,g.pool.y))*cell+.5*g.detail.x,vec2f(0.),vec2f(g.detail.x-1.001));
  let n=u32(g.detail.x);
  var at=u32(q.y)*n+u32(q.x);
  var f=fract(q);
  let other=f.x+f.y>1.;
  if(other){at+=n+1u; f=1.-f;}
  let ii=select(at+1u,at-1u,other);
  let jj=select(at+n,at-n,other);
  let a=surfaceWaves[at];
  let b=surfaceWaves[ii];
  let c=surfaceWaves[jj];
  let dx=b.x-a.x;
  let dz=c.x-a.x;
  let wave=vec3f(a.x+dx*f.x+dz*f.y,vec2f(dx,dz)*cell*select(1.,-1.,other));
  let t=g.eye.w;
  let feed=arrivalFlow(1.)*flowPulse(g.cascadePhase.x-g.physics.z);
  let delta=landing(xz,g.jetFlight.x,sqrt(feed/10.5),g.ice.x,g.impactSpan,g.impactAxis);
  let ring=plungeRing(delta,feed,t);
  let scale=g.waves.x*(1.-g.crystal.w*smoothstep(.35,.96,g.ice.x));
  let foam=max(0.,a.z+(b.z-a.z)*f.x+(c.z-a.z)*f.y);
  let lift=g.bubbleBody.z*g.bubbleSkin.x*openWater()*g.fx.y*foam*(.23+.77*foamLiquid(a.w));
  let longWave=poolSwell(xz)+impactWakes(xz,t)+wave;
  let level=longWave*scale+whirlSurface(xz)+vec3f(scale*ring+lift,0.,0.);
  if(g.checkTone.y>0.){
    let floor=floorSample(xz);
    let ease=smoothstep(.0,.21,floor.y);
    let rise=clamp(ease*level.x,-.45*floor.y,.45*floor.y);
    return vec3f(floor.x+floor.y+rise,floorGradient(xz,1.)+ease*level.yz);
  }
  return level;
}

// Negative foam marks exposed terrain. Conserved films also have a dry
// front within open cells, so check the water column there as well.
fn floatingWet(xz:vec2f)->bool{
  let uv=(xz-vec2f(0.,g.pool.y))/g.pool.x+.5;
  if(any(uv<vec2f(0.))||any(uv>=vec2f(1.))){return false;}
  let n=u32(g.detail.x);
  let cell=min(vec2u(round(uv*g.detail.x)),vec2u(n-1u));
  if(surfaceWaves[cell.y*n+cell.x].z<0.){return false;}
  return g.checkTone.y<=0.||floorSample(xz).y>=.0001;
}
`;var _e=`// Water curls around the blade and darkens in its penumbra. Only resolve
// the outline of the closest pad. The wide pass uses squared distances.
fn pondContact(p:vec2f,pixel:f32)->vec4f{
  var result=vec4f(0.);
  if(p.y<.7||p.y>12.){return result;}
  var best=vec4f(0.);
  var near=2.;
  for(var i=0u;i<u32(g.pondLife.x);i++){
    let pad=g.pondSites[i];
    let d=p-pad.xy;
    let rr=pad.z*pad.z;
    let distance2=dot(d,d);
    if(distance2<near*rr){
      near=distance2/rr;
      best=pad;
    }
  }
  if(best.z>0.){
    let phase=best.w*2.*PI;
    let rotation=phase*13.+.048*sin(1.17*g.eye.w+phase);
    let axis=vec2f(sin(rotation),cos(rotation));
    let d=(p-best.xy)/best.z;
    let uv=vec2f(dot(d,vec2f(axis.y,-axis.x)),dot(d,axis));
    let a=atan2(uv.x,uv.y+.154);
    let fold=smoothstep(2.45,PI,abs(a));
    let extent=vec2f(.92+.09*sin(phase*4.),1.+.04*cos(phase*7.));
    let radius=1.+.027*sin(a*3.+phase)+.026*cos(a*5.-phase)+.009*sin(a*11.+phase*4.);
    let distance=length((uv-vec2f(0.,.157*fold))/extent)-radius;
    let aa=min(.17,pixel/best.z);
    let rim=1.-smoothstep(.019,.153+aa,abs(distance));
    let shade=1.-smoothstep(-.06,.266+aa,distance);
    let outward=d/max(.01,length(d));
    let fringe=.078*rim*(1.-smoothstep(.006,.043,pixel));
    result=vec4f(outward*fringe,.42*shade,rim);
  }
  for(var i=0u;i<u32(g.pondLife.y);i++){
    let flower=g.pondSites[48u+i];
    let d=p-flower.xy+flower.z*.34*g.sun.xz;
    let radius=flower.z*(.77+.36*g.pondFlower.z);
    if(radius>0.){
      result.z=max(result.z,.49*(1.-smoothstep(.05,1.3,dot(d,d)/(radius*radius))));
    }
  }
  // The landing itself is in impactWakes. Only unsupported frogs
  // need the fine meniscus pass, starting with the first missing leaf.
  for(var i=u32(max(0.,g.pondLife.x-6.));i<u32(g.pondLife.z);i++){
    let trip=g.pondLeaps[i];
    // Without a supporting leaf the head parts the floating film.
    // A small wave from the throat runs through the meniscus.
    if(abs(trip.z)<.056){
      let site=mix(g.pondSites[i],g.pondSites[i+6u],trip.x);
      let afloat=select(trip.x,1.,i>=u32(g.pondLife.x));
      let delta=p-site.xy;
      let body=g.pondFrog.x;
      if(site.z>0.&&afloat>0.&&dot(delta,delta)<body*body*2.89){
        let forward=vec2f(sin(trip.y),cos(trip.y));
        let seed=g.pondSites[i].w;
        let d=vec2f(dot(delta,vec2f(forward.y,-forward.x)),dot(delta,forward))/frogLength(seed);
        let r=length((d-vec2f(0.,.059))*vec2f(1.77,.957));
        let strength=afloat*(1.-smoothstep(0.,.056,abs(trip.z)));
        let waterline=strength*(1.-smoothstep(.32,.654,r));
        let lip=1.-smoothstep(.0,.102,abs(r-.419));
        let wave=sin(19.*r-(8.1+2.7*seed)*g.eye.w-2.*PI*seed)*exp(-2.7*r)*g.pondFrog.z;
        let bend=strength*(.115*lip+.15*wave*(1.-smoothstep(.88,1.52,r)));
        let offset=delta*bend/max(.001,length(delta));
        result=vec4f(result.xy+offset,max(result.z,.42*waterline),max(result.w,4.8*waterline));
      }
    }
  }
  return result;
}

// A frond carries one smaller daughter. Filter the two ellipses before
// they disappear under a pixel, then use their average area in the raft.
fn duckweedPair(xz:vec2f,pixel:f32)->vec3f{
  let cell=g.pondFilm.w*1.73;
  let pitch=pixel/cell;
  let mean=vec3f(.246,1.,0.);
  if(pitch>.58){return mean;}
  // Jitter each center by almost a full cell. Test all four candidates
  // that can cover this point, including leaves across lattice edges.
  let q=xz/cell;
  let aa=max(.045,1.94*pitch);
  var best=vec3f(0.,1.,0.);
  for(var i=0u;i<4u;i++){
    let index=floor(q)+vec2f(f32(i&1u),f32(i>>1u));
    let pattern=textureSampleLevel(grain,linear,(index+.5)/512.,0.);
    let d=q-index-.96*(pattern.xy-.5);
    if(dot(d,d)>.36){continue;}
    let angle=pattern.z*PI*2.;
    let turn=mat2x2f(vec2f(cos(angle),-sin(angle)),vec2f(sin(angle),cos(angle)));
    let local=turn*d/(.73+.43*pattern.w);
    let a=(local-vec2f(.119,0.))*vec2f(3.71,4.7);
    let b=(local+vec2f(.209,.068))*vec2f(5.3,6.1);
    let da=length(a);
    let db=length(b);
    let r=min(da,db);
    let shape=1.-smoothstep(1.-aa,1.+aa,r);
    if(shape<=best.x){continue;}
    let midrib=exp(-18.*abs(a.y))*(1.-smoothstep(.3,.9,da));
    let tilt=dot(turn*g.sun.xz,select(b,a,da<db));
    let volume=1.24-.39*pattern.x+.21*tilt-.15*r+.41*midrib;
    let edge=exp(-36.*(r-1.)*(r-1.));
    best=vec3f(shape,volume,edge);
  }
  return mix(best,mean,smoothstep(.083,.58,pitch));
}

fn pondLayer(under:ZonePixel,p:vec3f,n:vec3f,pixel:f32,falloff:f32,
             light:f32,speed:f32,screen:vec2f)->ZonePixel{
  let xz=p.xz;
  let coverage=max(g.pondFilm.x,g.pondFilm.y);
  let offset=(xz-g.pondBed.xy)*vec2f(.214,.305)/g.pondBed.z;
  let extent=dot(offset,offset);
  if(extent>2.5||p.z<1.18||falloff<=.01){return under;}
  let t=g.eye.w*g.pondBed.w;
  let phase=vec2f(.052*sin(.35*t+xz.y),.074*cos(.26*t+xz.x));
  let origin=xz+g.pondLife.w*.137+phase;
  let curl=vec2f(fbm(origin*1.47),fbm(origin.yx*1.86+39.5))-.5;
  let q=origin+curl*.51;
  // Independent scales keep a transparent edge of scattered leaves and
  // narrow, curling strands outside the dense interior of each colony.
  let field=fbm(q*2.13);
  let cover=1.-smoothstep(.15,2.4,extent);
  let density=field+.19*(cover-.68)+.13*curl.y;
  if(density+.36*coverage<.459){return under;}
  let close=1.-smoothstep(.007,.061,pixel);
  let strand=fbm(q*vec2f(8.4,21.6));
  let fine=mix(.5,noise(q*161.),close);
  let flow=sin(218.*q.y+38.*strand+4.1*sin(14.*q.x));
  let threads=.52*strand+.34*fine+.14*(.5+.5*flow*close);
  let layer=density+.31*(threads-.5);
  var algae=0.;
  var leaves=vec3f(0.);
  if(g.pondFilm.x>0.){
    let threshold=.88-.397*g.pondFilm.x;
    algae=smoothstep(threshold-.073,threshold+.132,layer)*smoothstep(.0,.12,g.pondFilm.x);
  }
  if(g.pondFilm.y>0.){
    let fringe=smoothstep(.657,.814,density+.241*g.pondFilm.y+.31*(strand-.5));
    let broad=smoothstep(.73,.92,density+.216*g.pondFilm.y);
    let rafts=fringe*smoothstep(.0,.15,g.pondFilm.y);
    if(rafts>.003){
      let pair=duckweedPair(origin,pixel);
      var layer2=vec3f(0.);
      if(broad>.02){
        let turbid=mat2x2f(vec2f(.93,.83),vec2f(-.83,.93))*origin;
        layer2=duckweedPair(turbid,pixel*1.24);
      }
      let overlap=broad*layer2.x*(1.-pair.x);
      leaves=vec3f(rafts*(pair.x+overlap),mix(pair.yz,layer2.yz,overlap/max(.001,pair.x+overlap)));
    }
  }
  let alpha=sat(leaves.x+algae*(1.-leaves.x))*falloff*cover*smoothstep(1.18,2.12,p.z);
  if(alpha<.004){return under;}
  let weed=vec3f(.052,.043,.011)+(.074+.129*threads)*pondHue(g.pondFilm.z-.206+.41*curl.x);
  let duck=vec3f(.087,.073,.016)+(.22+.114*strand)*pondHue(g.pondFilm.z+.473*curl.y+.154);
  let base=mix(weed*(.39+.94*threads),duck*leaves.y,leaves.x/max(.001,leaves.x+algae*(1.-leaves.x)));
  let shine=.029*leaves.z+.14*smoothstep(.63,.87,threads);
  let lit=base*(skyTint()*.5*g.ambient.x+vec3f(.078,.069,.033)+lightColor()*.27*light*sat(n.y*g.sun.y))+
    skyTint()*shine+rig(p,n,normalize(g.eye.xyz-p),base,.43);
  let plant=gradeSample(vec4f(atmospheric(p,gradeTarget(lit,g.plantGrade)),40.),Z_PLANTS,p.y,1.,speed,screen);
  let tag=select(under.color.w,40.,alpha>.5);
  return ZonePixel(vec4f(mix(under.color.rgb,plant.color.rgb,alpha),tag),
    mix(under.dry,plant.dry,alpha),mix(under.wet,plant.wet,alpha),mix(under.matte,plant.matte,alpha));
}
`;var He=`// The opaque pass supplies depth and color to both refraction and the projected
// caustic map. Rows 0..11 form a body. The last six sweep fins or tentacles.
@vertex fn marineVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Flora{
 let uv=(vec2f(f32(id/6u%16u),f32(id/96u))+corner(id))/vec2f(16.,12.);
 let u=uv.x;
 let v=min(1.,uv.y);
 let part=id/1152u;
 let a=2.*PI*u;
 let k=f32(i)*4.71+.81;
 let r=hash(k);
 let time=g.eye.w*g.school.w;
 let kind=select(select(0.,1.,f32(i)>=g.school.x),2.,f32(i)>=g.school.x+g.school.y);
 let scale=g.diving.x*(.77+.46*r);
 let speed=select(.39+.23*r,.15+.04*r,kind==2.);
 let t=hash(k+13.)*2.*PI+time*speed*g.reef.w;
 let center=vec3f(-.53,g.diving.z*(-.84-.54*hash(k+3.)),g.diving.w);
 let path=vec3f(.77+1.59*hash(k+2.),0.,1.24+1.11*hash(k+4.))*g.diving.y;
 var p=center+path*vec3f(cos(t),0.,sin(t));
 p.y=min(-.16, p.y+.085*sin(t*3.+k));
 let forward=normalize(path*vec3f(-sin(t),0.,cos(t)));
 let side=vec3f(forward.z,0.,-forward.x);
 let up=vec3f(0.,1.,0.);
 let beat=g.reef.z*time;
 let angle=beat*(6.3+3.*r)+k;
 var q=vec3f(0.);
 let extra=(uv.y-1.)*2.;
 let signed=2.*u-1.;
 if(kind==0.){
   let taper=pow(max(.0,sin(PI*v)),.67)*(.62+.68*v);
   q=vec3f(.076*sin(a)*taper,.143*cos(a)*taper,.72*(v-.5));
   if(part>0u){
    let fin=id/192u-6u;
    let h=(f32(id/96u%2u)+corner(id).y)*.5;
    if(fin==0u){
      q=vec3f(0.,signed*(.022+.14*h),-.32-h*(.086+.12*abs(signed)));
    }else{
      let sign=select(-1.,1.,fin==1u);
      q=vec3f(sign*(.048+h*.127),-.02+.04*h*sin(angle),.097-.17*h+signed*(.076-.043*h));
    }
   }
   q.x+=.127*sin(angle+4.*q.z)*pow(sat(.45-q.z),2.);
 }else if(kind==1.){
   let wing=abs(signed);
   let taper=pow(max(0.,1.-wing),.51);
   let arc=sin(beat*2.62+k-2.2*wing);
   q=vec3f(1.12*signed,.07*sin(v*PI)+.38*wing*wing*arc+.039*cos(PI*signed)*v,.89*(v-.42)*taper-.21*wing);
   if(part>0u){q=vec3f(.014*cos(a)+.096*extra*sin(beat*3.-extra*4.+k),.014*sin(a)+.045*extra,-.36-.84*extra);}
 }else{
   let pulse=sin(2.6*beat+k);
   let radius=.328*(1.+.14*pulse)*sin(v*1.81);
   q=vec3f(cos(a)*radius,.27*(1.-.18*pulse)*cos(v*1.81)+.021*sin(8.*a)*v,sin(a)*radius);
   if(part>0u){
     let strand=f32(id/6u%16u)*2.*PI/16.;
     let wobble=.135*extra*sin(beat*1.86-5.*extra+strand);
     let width=(corner(id).x-.5)*(.03-.021*extra);
     let ring=.318*(1.+.14*pulse)-.14*extra;
     q=vec3f(cos(strand)*ring+wobble+width,-.048-extra*(.63+.34*cos(strand*5.)),sin(strand)*ring-.14*extra+width);
   }
 }
 p.y=min(p.y,-.02-scale*select(.17,.36,kind>0.));
 p=warp(p+scale*(side*q.x+up*q.y+forward*q.z));
 return Flora(clip(p),p,uv,vec3f(kind,r,f32(part)));
}
@fragment fn marineFS(v:Flora)->ZonePixel{
 let view=normalize(g.eye.xyz-v.p);
 let n=normalize(cross(dpdx(v.p),dpdy(v.p))+vec3f(1e-10));
 let edge=1.-abs(dot(n,view));
 let uv=v.uv;
 let u=uv.x;
 let t=uv.y;
 let hue=g.reef.x+.85*(v.info.y-.5);
 let tint=pigment(hue);
 let rim=pow(max(.0,edge),2.);
 var paint=tint;
 var light=vec3f(0.);
 if(v.info.x==0.){
   let stripes=smoothstep(.31,.64,cos(22.*t+.36*cos(6.28*u)));
   let eye=distance(vec2f(abs(u-.5),t),vec2f(.276,.804));
   paint=mix(tint,pigment(hue+2.54),stripes*.81)*(.76+.23*cos(u*6.283));
   paint=mix(vec3f(.006),paint,smoothstep(.031,.044,eye));
   light=paint*(.28+.41*rim+.17*stripes)+vec3f(1.)*exp(-abs(eye-.044)*205.);
 }else if(v.info.x==1.){
   let spots=smoothstep(.8,.93,noise(uv*vec2f(48.,24.)));
   let stripes=exp(-abs(t-.85+.32*abs(u-.5))*26.);
   paint=mix(vec3f(.016,.04,.085),vec3f(.22,.44,.55),.88*stripes+.88*spots);
   light=tint*(.09+.74*stripes+spots+rim);
 }else{
   let ribs=pow(abs(cos(u*25.133)),10.);
   paint=tint*.43;
   light=tint*(.16+.43*ribs+.88*rim+.95*exp(-abs(t-1.)*56.));
 }
 let lit=paint*.68*(skyTint()*.38+lightColor()*(.19+.75*abs(dot(n,g.sun.xyz))*shadow(v.p)));
 return gradeSample(vec4f(atmospheric(v.p,lit+light*g.reef.y),44.+v.info.x),
   Z_PROPS,v.p.y,1.,0.,v.pos.xy);
}
`;var le="rgba8unorm",Ze=class{constructor(e,a,r,i=!1){this.width=a;this.height=r;let c=(o,m="rgba8unorm")=>e.createTexture({label:o,format:m,size:[a,r],usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_SRC});this.dry=c("Sky, stone, vegetation"),this.wet=c("Pool, falls, spray"),i&&(this.matte=c("Height, moisture and motion","r8unorm"))}width;height;dry;wet;matte;destroy(){this.dry.destroy(),this.wet.destroy(),this.matte?.destroy()}},ci=l=>l,W=class{constructor(e){this.device=e}device;descriptors=new WeakMap;variants=new WeakMap;mattes=new WeakMap;pending=[new WeakSet,new WeakSet];queued=new Set;turn;takeTurns(){this.turn??=Promise.resolve()}inTurn(e){if(!this.turn)return e();let a=this.turn.then(e);return this.turn=a.catch(()=>{}),a}compile(e){let a=this.inTurn(()=>this.device.createRenderPipelineAsync(e));return this.queue(a),a}queue(e){let a=e.catch(()=>{}).finally(()=>this.queued.delete(a));this.queued.add(a)}async settled(){for(;this.queued.size;)await Promise.all(this.queued)}remember(e,a){return this.descriptors.set(e,a),e}create(e){return this.remember(this.device.createRenderPipeline(e),e)}masked=e=>this.target(e,!1);shaped=e=>this.target(e,!0);warm(e,a){let r=a?this.mattes:this.variants,i=this.pending[+a];r.has(e)||i.has(e)||(i.add(e),this.compile(this.descriptor(e,a)).then(c=>{i.delete(e),r.has(e)||r.set(e,c)},()=>i.delete(e)))}target(e,a){let r=a?this.mattes:this.variants,i=r.get(e);if(i)return i;let c=this.device.createRenderPipeline(this.descriptor(e,a));return r.set(e,c),c}descriptor(e,a){let r=this.descriptors.get(e),i=r?.fragment;if(!r||!i)throw new Error("Missing coverage pipeline");let[c]=i.targets;if(!c)throw new Error("Missing radiance attachment");let o=c.blend?.color.dstFactor==="one"?{format:le,writeMask:0}:c.blend?{format:le,blend:{color:c.blend.color,alpha:{srcFactor:"one",dstFactor:"zero"}}}:{format:le},m=[c,o,o];return a&&m.push({...o,format:"r8unorm"}),{...r,label:`${r.label} \xB7 zones${a?" and mask":""}`,fragment:{...i,targets:m}}}};var Ke=`// Scene-linear Rec.709 light. The EQ, Probe and live scope use the same
// hue circle as the sRGB picker. Normalize HDR by its peak instead of
// clipping channels independently. Leave magnitude in the luminance.
fn gradeLuma(rgb:vec3f)->f32{
  return dot(rgb,vec3f(.2126,.7152,.0722));
}
fn gradeHSV(source:vec3f)->vec3f{
  let peak=max(max(source.r,source.g),source.b);
  let rgb=max(vec3f(0.),source)/max(1.,peak);
  let c=select(1.055*pow(rgb,vec3f(1./2.4))-.055,12.92*rgb,rgb<=vec3f(.0031308));
  let hi=max(max(c.r,c.g),c.b);
  let lo=min(min(c.r,c.g),c.b);
  let delta=hi-lo;
  if(delta<.000001){return vec3f(0.,0.,hi);}
  var angle=4.+(c.r-c.g)/delta;
  if(c.g==hi){angle=2.+(c.b-c.r)/delta;}
  if(c.r==hi){angle=(c.g-c.b)/delta;}
  return vec3f(fract(angle/6.),delta/hi,hi);
}
`;var Ye=`// A grade belongs to the fragment that supplies the light. Leave the
// source alpha (coverage, material ID or foam hint) to its existing pass.
const Z_SKY=0u;
const Z_STONE=1u;
const Z_PLANTS=2u;
const Z_POOL=3u;
const Z_SHEET=4u;
const Z_SPRAY=5u;
const Z_PROPS=6u;

fn gradeRGB(hue:f32,chroma:f32,peak:f32,luma:f32)->vec3f{
  let ramp=abs(6.*fract(hue+vec3f(0.,2./3.,1./3.))-3.);
  let c=peak*mix(vec3f(1.),clamp(ramp-1.,vec3f(0.),vec3f(1.)),sat(chroma));
  let rgb=select(pow((c+.055)/1.055,vec3f(2.4)),c/12.92,c<=vec3f(.04045));
  return rgb*(luma/max(.0000001,gradeLuma(rgb)));
}

// Angular response with a flat top, feathered edges and variable Q.
// CPU bandWeight uses the same curve for the editable display.
fn gradeWeight(hue:f32,band:vec4f)->f32{
  let distance=abs(fract(hue-band.x+.5)-.5);
  let w=smoothstep(0.,band.z,1.-distance*band.y);
  return w/(w+(1.-w)*band.w);
}

fn gradeGate(signal:f32,span:vec4f)->f32{
  let outside=max(span.x-signal,signal-span.y);
  return 1.-smoothstep(0.,span.z,outside);
}
fn gradeMask(height:f32,wet:f32,speed:f32)->f32{
  let h=gradeGate(clamp(height,-8.,24.),g.gradeRange[0]);
  let w=gradeGate(sat(wet),g.gradeRange[1]);
  let v=gradeGate(clamp(speed,0.,30.),g.gradeRange[2]);
  return select(h*w*v,1.-h*w*v,g.gradeNeutral.w>0.);
}
fn gradeAxis(signal:f32,span:vec4f)->f32{
  return sat((signal-span.x)/max(.00001,span.y-span.x));
}

// Stops are sorted, preserving the original stop numbers in the editor.
// Coincident stops form an intentional hard cut. The right stop wins.
fn gradePalette(t:f32)->vec3f{
  var a=g.gradeStops[0];
  for(var i=1u;i<5u;i++){
    let b=g.gradeStops[i];
    if(t<b.w){return mix(a.rgb,b.rgb,sat((t-a.w)/max(.000001,b.w-a.w)));}
    a=b;
  }
  return a.rgb;
}
fn gradeRain(height:f32)->f32{
  return g.fx.x*max(g.weather.z,1.-smoothstep(.08,1.94,height));
}

// The fader is applied at each light source, before alpha compositing.
// A shaded sheet and the rock behind it have independent amounts. Camera
// frames, film subpasses and the smaller partner target share the same UVs.
fn zoneStrength(zone:u32,h:f32,wet:f32,speed:f32)->f32{
  if(g.detail.z>0.){return 0.;}
  var w=g.revealWeights[zone/4u][zone%4u];
  if(g.revealOptics.y>0.){w*=mix(1.,gradeMask(h,wet,speed),g.revealOptics.y);}
  return w;
}
fn windowUV(pixel:vec2f)->vec2f{
  return pixel*g.photoUV.xy/(g.sampling.x*g.screen.xy);
}
// Resolve dither in film coordinates. Each Photo subpass writes one
// residue class of the full image, including the view's sub-pixel shift.
fn gradeThreshold(pixel:vec2f)->f32{
  let film=(windowUV(pixel)-g.photoUV.zw)/g.photoUV.xy;
  let p=vec2u(floor(max(film*g.screen.xy,vec2f(0.))/g.inkScreen.w));
  switch u32(g.inkStyle.x){
    case 1u:{return .25+.5*f32((p.x^p.y)&1u);}
    case 2u:{return (.5+f32((p.x+p.y)&7u))*.125;}
    case 3u:{
      // A small stable integer hash. No temporal cycling of the specks.
      var n=p.x*2654435761u+p.y*2246822519u;
      n=(n^(n>>16u))*3266489917u;
      return (f32((n^(n>>13u))&4095u)+.5)/4096.;
    }
    default:{
      // 4x4 Bayer rank, most significant bit at the shortest period.
      let v=p.x^p.y;
      let rank=((v&1u)<<3u)|((p.y&1u)<<2u)|(v&2u)|((p.y&2u)>>1u);
      return (f32(rank)+.5)*.0625;
    }
  }
}
fn gradeInkPair(index:f32)->vec3f{
  for(var n=3u;n>0u;n--){
    let r=g.inkRanges[n-1u];
    if(r.y<=r.x || index<r.x || index>r.y){continue;}
    let j=index+r.z;
    let a=select(j,j-(r.y-r.x+1.),j>r.y);
    return vec3f(a,select(a+1.,r.x,a==r.y),r.w);
  }
  return vec3f(index,index,0.);
}
fn gradeInk(q:f32,pixel:vec2f)->vec3f{
  if(g.inkScreen.x<=0.){return gradePalette(q);}
  let last=g.inkScreen.y;
  var cutoff=.5;
  if(g.inkScreen.z>0.){cutoff=mix(cutoff,gradeThreshold(pixel),g.inkScreen.z);}
  let pair=gradeInkPair(min(last,floor(q*last+cutoff)));
  var c=gradePalette(pair.x/last);
  if(pair.z>0.){c=mix(c,gradePalette(pair.y/last),pair.z);}
  if(g.inkScreen.x<1.){c=mix(gradePalette(q),c,g.inkScreen.x);}
  return c;
}
fn partnerTap(q:vec2f)->vec3f{
  let halfTexel=.5/vec2f(textureDimensions(worldB));
  return textureSampleLevel(worldB,linear,clamp(q,halfTexel,1.-halfTexel),0.).rgb;
}
fn partnerLight(center:vec2f,exit:vec2f)->vec3f{
  // Ease back to the unrefracted ray at the image boundary. Never
  // wrap to the other side or stretch the last row across the glass.
  let d=clamp(exit-center,vec2f(-.29),vec2f(.29))*g.reveal.z;
  let trial=center+d;
  let edge=min(trial,1.-trial);
  let q=center+d*smoothstep(0.,.045,min(edge.x,edge.y));
  var rgb=partnerTap(q);
  if(g.reveal.w>0.){
    let lens=g.reveal.w*vec2f(g.screen.y/g.screen.x,1.);
    var sum=rgb*2.;
    for(var i=0;i<10;i++){
      let angle=f32(i)*2.39996323;
      sum+=partnerTap(q+vec2f(cos(angle),sin(angle))*lens*sqrt(.1*(f32(i)+.5)));
    }
    rgb=sum/12.;
  }
  return clamp(rgb*g.reveal.y,vec3f(0.),vec3f(8192.));
}
fn pathGain(trans:vec3f)->vec3f{
  // pow(0,0) and flushing denormals differ between adapters.
  if(g.revealOptics.x==0.){return vec3f(1.);}
  return pow(max(vec3f(1e-7),trans),vec3f(g.revealOptics.x));
}
fn bringLight(color:vec3f,zone:u32,h:f32,wet:f32,speed:f32,pixel:vec2f)->vec3f{
  if(g.reveal.x!=2.){return color;}
  let weight=zoneStrength(zone,h,wet,speed);
  if(weight==0.){return color;}
  let uv=windowUV(pixel);
  return mix(color,partnerLight(uv,uv),weight);
}
fn gradeLayer(color:vec3f,zone:u32,height:f32,wet:f32,speed:f32,pixel:vec2f)->vec3f{
  return gradeCoverage(color,zone,height,wet,speed,pixel,1.);
}
fn gradeCoverage(color:vec3f,zone:u32,height:f32,wet:f32,speed:f32,pixel:vec2f,coverage:f32)->vec3f{
  let rgb=bringLight(color,zone,height,wet,speed,pixel);
  // The mirror is an input to the pool. Grade the visible pool once.
  // A neutral grade or bypass returns even negative and HDR values intact.
  if(g.gradeMaster.x==0. || g.detail.z>0.){return rgb;}
  let drive=g.gradeDrive[zone];
  let mode=u32(g.gradeMode.x);
  if(mode==0u && drive.w==0.){return rgb;}
  var c=rgb;
  if(mode>0u || (drive.x>0. && (drive.y>0. || drive.z>0.))){
    c=sharedGrade(rgb,zone,height,wet,speed,pixel,coverage);
  }
  if(mode>0u){return c;}

  // Material paint is a separate finish. Shared grading, legacy limits
  // and dye coverage cannot block edits or recolor a different surface.
  let wax=g.gradeCrayon[zone];
  if(wax.a>0.){
    let light=max(0.,gradeLuma(c));
    let shade=(.02+.96*light)/mix(.38,gradeLuma(wax.rgb),.56);
    c=mix(c,wax.rgb*shade,wax.a);
  }
  let finish=g.gradeZone[zone];
  if(any(finish.xy!=vec2f(0.))){
    let local=gradeHSV(c);
    c=gradeRGB(local.x+finish.x,local.y*(1.+finish.y),local.z,max(0.,gradeLuma(c)));
  }
  if(finish.w!=0.){c*=exp2(finish.w);}
  if(all(c==rgb)){return rgb;}
  return clamp(c,vec3f(-65504.),vec3f(65504.));
}

fn sharedGrade(rgb:vec3f,zone:u32,height:f32,wet:f32,speed:f32,pixel:vec2f,coverage:f32)->vec3f{
  let mode=u32(g.gradeMode.x);
  let drive=g.gradeDrive[zone];
  let weight=coverage*gradeMask(height,wet,speed);
  if(mode==0u && weight==0.){return rgb;}
  let hsv=gradeHSV(rgb);
  let chroma=smoothstep(.5*g.gradeMaster.z,g.gradeMaster.z,hsv.y);
  if(mode>0u){
    var mask=weight*drive.x;
    switch mode {
      case 2u:{mask*=drive.y;}
      case 3u:{mask*=drive.z*mix(g.gradeMap.w,1.,chroma);}
      case 4u:{mask*=drive.y*(1.-chroma);}
      case 5u:{mask*=drive.y*chroma*gradeWeight(hsv.x,g.gradeBand[0]);}
      case 6u:{mask=select(0.,1.,zone==u32(g.gradeMode.y));}
      default:{}
    }
    let stripe=select(1.,.79,fract((pixel.x+pixel.y)/14.)<.16);
    let base=vec3f(.019,.017,.039)*(.7+.3*sat(gradeLuma(rgb)));
    return mix(base,stripe*vec3f(1.85,.87,.16),sat(mask));
  }

  // Every band sees the original hue. Adding the responses first removes
  // any dependence on the display order and needs only one conversion.
  var tone=vec4f(0.);
  if(drive.y*chroma>0.){
    for(var i=0u;i<u32(g.gradeMaster.w);i++){
      tone+=drive.y*chroma*gradeWeight(hsv.x,g.gradeBand[i])*g.gradeTone[i];
    }
  }
  let neutral=drive.y*(1.-chroma);
  let tint=neutral*g.gradeNeutral.y;
  let ev=tone.w+neutral*g.gradeNeutral.z;
  var c=rgb;
  if(any(tone.xyz!=vec3f(0.)) || tint>0.){
    let luma=max(0.,gradeLuma(rgb));
    let satGain=1.+tone.y+tone.z*(1.-hsv.y);
    c=gradeRGB(hsv.x+tone.x,hsv.y*satGain,hsv.z,luma);
    if(tint>0.){c=mix(c,gradeRGB(g.gradeNeutral.x,1.,hsv.z,luma),tint);}
  }
  if(ev!=0.){c*=exp2(clamp(ev,-6.,6.));}
  let paletteMix=drive.z*mix(g.gradeMap.w,1.,chroma);
  if(paletteMix>0.){
    let luma=max(0.,gradeLuma(c));
    var axis=luma/(luma+.18);
    switch u32(g.gradeMode.z) {
      case 1u:{axis=gradeHSV(c).x;}
      case 2u:{axis=gradeAxis(height,g.gradeRange[0]);}
      case 3u:{axis=gradeAxis(wet,g.gradeRange[1]);}
      case 4u:{axis=gradeAxis(speed,g.gradeRange[2]);}
      default:{}
    }
    let t=sat(.5+(axis-g.gradeMap.y)*g.gradeMap.x);
    let color=gradeInk(select(t,1.-t,g.gradeMode.w>0.),pixel);
    // A black swatch has no hue to preserve. Fade its chroma toward
    // neutral near zero so full light retention still preserves shading.
    let y=gradeLuma(color);
    let matched=(color+max(0.,.0001-y))*(luma/max(.0001,y));
    c=mix(c,mix(color,matched,g.gradeMap.z),paletteMix);
  }
  // Avoid even a rounding error when a pixel lies between active bands.
  if(all(c==rgb)){return rgb;}
  return clamp(mix(rgb,c,g.gradeMaster.y*drive.x*weight),vec3f(-65504.),vec3f(65504.));
}

// Locations 1 and 2 are optional attachments. Never repurpose alpha
// from location 0, which also stores object IDs and the roller foam hint.
struct ZonePixel {
  @location(0) color:vec4f,
  @location(1) dry:vec4f,
  @location(2) wet:vec4f,
  @location(3) matte:vec4f,
}
// The mask stores only R. Fragment alpha still drives source-over coverage
// on foliage, spray, glass and the aerated edge of a falling sheet.
fn postGate(height:f32,wet:f32,speed:f32)->f32{
  if(g.coverage.y==0.){return 1.;}
  return gradeMask(height,wet,speed);
}
fn zonePixel(value:vec4f,zone:u32)->ZonePixel{
  let a=sat(value.w);
  let dry=select(vec3f(0.),vec3f(1.),vec3u(zone)==vec3u(Z_SKY,Z_STONE,Z_PLANTS));
  let wet=select(vec3f(0.),vec3f(1.),vec3u(zone)==vec3u(Z_POOL,Z_SHEET,Z_SPRAY));
  return ZonePixel(value,vec4f(dry,a),vec4f(wet,a),vec4f(1.,0.,0.,a));
}
fn gradeSample(value:vec4f,zone:u32,height:f32,wet:f32,speed:f32,pixel:vec2f)->ZonePixel{
  var result=zonePixel(vec4f(gradeLayer(value.rgb,zone,height,wet,speed,pixel),value.a),zone);
  result.matte.r=postGate(height,wet,speed);
  return result;
}
`;var ka=/\/\/[^\n]*|\/\*[\s\S]*?\*\//g,za=/^\s*(?:@\w+(?:\([^)]*\))?\s*)*(?:fn|struct|const|override|alias|var(?:<[^>]*>)?)\s+(\w+)/,Xe=new Map;function Sa(l){return{text:l,name:za.exec(l)?.[1],uses:new Set(l.match(/[A-Za-z_]\w*/g))}}function Pa(l){let e=Xe.get(l);if(e)return e;let a=l.replace(ka," "),r=[],i=0,c=0;for(let{0:o,index:m}of a.matchAll(/[{}()[\];]/g))o==="{"||o==="("||o==="["?i++:o!==";"&&i--,!(i||o!=="}"&&o!==";")&&(r.push(Sa(a.slice(c,m+1))),c=m+1);if(i||a.slice(c).trim())throw Error("Incomplete shader file");return Xe.set(l,r),r}var O=class{constructor(e,a,...r){this.device=e;this.label=a;this.files=r}device;label;modules=new Map;files;module(...e){let a=e.join(),r=this.modules.get(a);return r||(r=this.device.createShaderModule({label:this.label,code:this.reach(e)}),this.modules.set(a,r)),r}reach(e){let a=this.files.flatMap(Pa),r=new Map(a.map(o=>[o.name,o])),i=new Set,c=o=>{if(!(!o||i.has(o))){i.add(o);for(let m of o.uses)c(r.get(m))}};for(let o of e){if(!r.has(o))throw Error(`${this.label} has no ${o}`);c(r.get(o))}for(let o of a)o.name||c(o);return a.filter(o=>i.has(o)).map(({text:o})=>o).join("")}};var M="rgba16float",ie="depth32float",z={arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"},{shaderLocation:2,offset:24,format:"float32x2"}]},re={arrayStride:64,stepMode:"instance",attributes:Array.from({length:4},(l,e)=>({shaderLocation:3+e,format:"float32x4",offset:16*e}))};var se=`@group(0) @binding(12) var dyeMap: texture_2d<f32>;

// The left third is the unrolled river and jet. Flight time has the same
// interpolation as the mesh, even at the shared release row. The remaining
// square covers the pool in world XZ. Keep the bilinear taps inside each.
fn dyeSample(uv:vec2f,pool:bool)->vec4f {
  let pixel = .5 / vec2f(textureDimensions(dyeMap));
  let start = select(0., 1./3., pool);
  let end = select(1./3., 1., pool);
  let p = vec2f(mix(start,end,uv.x),uv.y);
  return textureSampleLevel(dyeMap,linear,clamp(p,vec2f(start,0.)+pixel,vec2f(end,1.)-pixel),0.);
}

// Smooth each component of the repeatable random texture before bending
// the finer filaments. All octave frequencies are integers so the three
// signed travel clocks can wrap without a seam.
fn dyeNoise(p:vec2f)->vec4f {
  let t = fract(p);
  let q = floor(p) + .5 + t*t*(3.-2.*t);
  return textureSampleLevel(grain,linear,q/512.,0.)-.5;
}
fn dyeEddy(p:vec2f,detail:f32)->vec4f {
  let a = dyeNoise(p);
  let b = dyeNoise(2.*p+2.47*a.yx+31.);
  let c = dyeNoise(5.*p+4.13*a.wz+2.11*b.xy-17.);
  return a+.51*b+(.09+.15*detail)*c;
}

// The material lines carry the path, concentration and large folds.
// Resolve finer eddies in metres, moving with each part of the stream.
// Pin the source and carry its upstream phase over the lip.
fn dyeStain(track:vec2f,pool:bool,span:f32)->vec4f {
  let distance = select(vec2f(g.dyeScale.y,g.channel.x+g.dyeB.w),vec2f(g.dyeA.w),pool);
  let at = select(vec2f(track.x*g.dyeScale.y,track.y+g.channel.x),track+vec2f(0.,12.),pool);
  let uv = vec2f(.5,0.) + at/distance;
  let detail = 1.-smoothstep(.012,.097,span);
  let stir = g.dyeTravel.w*min(1.,1.63*g.dyeScale.z);
  if(stir<.001){return dyeSample(uv,pool);}
  var curl = vec4f(0.);
  var scale = vec2f(0.);
  if(pool){
    let p = 1.37*track+vec2f(0.,-g.dyeTravel.z);
    curl = dyeEddy(p,detail);
    scale = vec2f(.47+.21*min(2.,g.raft.y));
  }else{
    let turn = smoothstep(0.,1.35,track.y);
    if(turn<1.){
      curl = dyeEddy(vec2f(2.8*at.x,2.*(track.y-g.dyeTravel.x)),detail);
    }
    if(turn>0.){
      let jet = dyeEddy(vec2f(5.7*at.x,track.y-g.dyeTravel.y),detail);
      curl = mix(curl,jet,turn);
    }
    let lifted = smoothstep(.015,.58,abs(track.y+g.dyeScale.x));
    let turbulence = min(1.6,mix(g.upstream.x,g.fallMotion.y,turn));
    scale = mix(vec2f(.38,.34),vec2f(.21,.64),turn)*lifted*turbulence;
  }
  let drift = stir*scale/distance;
  let here = uv+drift*curl.xy;
  let core = dyeSample(here,pool);
  let wisp = dyeSample(here+.64*drift*curl.zw,pool);
  return mix(core,wisp,.15+.27*g.dyeScale.w);
}

// RGB carries three independent concentrations. Alpha is their first
// moment in source phase. Both survive folding and mixing. The vein print
// follows contours of that field and softens below a pixel.
fn dyeLayer(base:vec3f,zone:u32,p:vec3f,wet:f32,speed:f32,pixel:vec2f,track:vec2f,span:f32,pool:bool)->vec3f {
  if(g.dyeC.w==0.){
    return gradeLayer(atmospheric(p,base),zone,p.y,wet,speed,pixel);
  }
  let sample = dyeStain(track,pool,span);
  let mass = dot(sample.rgb,vec3f(1.));
  let cover = 1.-exp(-2.48*mass);
  let paper = g.dye.w;
  var body = mix(base,vec3f(.89,.808,.67),paper);
  if(cover>.0001&&g.dye.x>0.){
    let ratio = sample.rgb/mass;
    let colors = mat3x3f(g.dyeA.rgb,g.dyeB.rgb,g.dyeC.rgb);
    let concentrate = ratio*ratio/dot(ratio,ratio);
    var ink = colors*mix(ratio,concentrate,.62*g.dye.y);
    let detail = 1.-smoothstep(.006,.056,span);
    let veins = detail*g.dye.y;
    if(veins>0.){
      let turns = 2.15*log2(1.+2.41*mass)+.83*ratio.y+1.39*ratio.z+.79*sample.w/mass;
      let phase = 2.*PI*turns;
      let wave = cos(phase);
      let line = smoothstep(.79,.997,wave);
      let white = smoothstep(.77,1.,-wave);
      let accent = colors*concentrate.yzx;
      ink = mix(ink,accent,.71*veins*line);
      ink = mix(ink,vec3f(1.,.89,.72),veins*white*.55);
      ink *= 1.-.49*veins*smoothstep(.49,.99,sin(phase));
    }
    // Stain the body of the water. Intense reflected highlights pass
    // through a transparent stain but disappear under the matte paper.
    let light = .43+.91*sqrt(clamp(gradeLuma(base),0.,2.));
    let glint = .39*max(base-.54,vec3f(0.));
    let lit = mix(ink*light+glint,ink,paper);
    body = mix(body,lit,cover*g.dye.x);
  }
  if(paper>0. && span<.012){
    let fibre = select(vec2f(track.x*g.dyeScale.y,track.y),track,pool);
    body *= 1.+.12*paper*(noise(fibre*166.)-.5)*(1.-smoothstep(.002,.012,span));
  }
  let mask = mix(1.,select(cover,1.-cover,g.dye.z<0.),abs(g.dye.z));
  return gradeCoverage(atmospheric(p,body),zone,p.y,wet,speed,pixel,mask);
}
`;var Je=`struct Globals {
  vp: mat4x4f,
  inv: mat4x4f,
  light: mat4x4f,
  eye: vec4f,       // xyz, seconds
  sun: vec4f,       // direction, exposure
  fluid: vec4f,     // flow, log viscosity, surface tension, IOR
  waves: vec4f,     // ripple, travel, normal strength, reflections
  tint: vec4f,      // scattering, absorption
  scene: vec4f,     // material, sky, topology, liquid
  optics: vec4f,    // vibrance, bloom, shafts, mist
  physics: vec4f,   // gravity, wind, flight time, warp
  detail: vec4f,    // tessellation, noise, reflected camera, shadows
  fx: vec4f,        // wetness, foam, spray, refraction trace
  post: vec4f,      // AA, AO, debug, quality
  screen: vec4f,    // width, height, sun uv
  style:vec4f,      // mode, grain, map scale, region
  cascade:vec4f,    // fluidity, lip width, reach, breakup
  timing:vec4f,     // attack, sustain, decay, depth
  droplet:vec4f,    // size, stretch, variation, daylight
  ice:vec4f,        // fraction, icicles, frost, transmission
  storm:vec4f,      // type, rate, slant, speed
  weather:vec4f,    // size, fluff, surface water, leaves
  forest:vec4f,     // shrubs, grass, hemp, sway
  grove:vec4f,      // height, spread, autumn, vegetation
  math:vec4f,       // k, phase, harmonics, modulation
  fire:vec4f,       // power, height, temperature, flicker
  smoke:vec4f,      // sparks, smoke, steam, enabled
  stick:vec4f,      // tip xyz, temperature
  steam:vec4f,      // origin xyz, density
  lens:vec4f,       // focus, iris, bars, inversion
  pit:vec4f,        // origin xyz, stick visible
  flags:vec4f, // floating, roll, extended display, headroom
  breeze:vec4f,
  flex:vec4f,
  leaves:vec4f,
  cycle:vec4f,
  pattern:vec4f,
  filterFx:vec4f,
  pool:vec4f,
  surface:vec4f,
  river:vec4f,
  aim:vec4f,
  flock:vec4f,
  birds:vec4f,
  spray:vec4f,
  fractal:vec4f,
  rings:array<vec4f,8>,
  planet:vec4f,moon:vec4f,orbit:vec4f,celestial:vec4f,air:vec4f,
  bolt:vec4f,arcs:vec4f,flash:vec4f,
  film:vec4f,emulsion:vec4f,damage:vec4f,signal:vec4f,
  game:vec4f, // raster lines, vertex snap, worn gold, low haze
  canopy:vec4f,leaf:vec4f,
  thermal:vec4f, // superheat, rise speed, surface tension/density, kinematic viscosity
  vents:array<vec4f,48>,
  wild:vec4f, alien:vec4f, inlet:vec4f, channel:vec4f, // length, rapids, sill draft, backwater
  demo:vec4f, globe:vec4f, lensKit:vec4f, iris:vec4f, frost:vec4f,
  combustion:vec4f, plume:vec4f, horizon:vec4f,
  hydraulic:vec4f, resin:vec4f,
  drops:vec4f,
  paint:vec4f,ambient:vec4f,bounce:vec4f,lamps:array<vec4f,9>,lampWhite:array<vec4f,3>,lampAxis:array<vec4f,3>,
  nocturne:vec4f,
  upstream:vec4f, // turbulence, chop, foam, integrated travel in metres
  roots:array<vec4f,32>,
  materials:vec4f,
  finishDetail:vec4f,
  masonry:vec4f,
  skyGrade:vec4f,
  julia:vec4f,
  skipping:vec4f,
  streamBed:vec4f,
  trunk:vec4f, crown:vec4f, frond:vec4f, leafColor:vec4f,
  transition:vec4f,
  fallShape:vec4f,fallRibbons:vec4f,fallPath:vec4f,fallSite:vec4f,
  outline:vec4f,press:vec4f,dots:vec4f,paper:vec4f,
  cartridge:vec4f,video:vec4f,guild:vec4f,realm:vec4f,
  beat:vec4f,spectrum:vec4f,finish:vec4f,folio:vec4f,vellum:vec4f,
  focusRays:vec4f,expose:vec4f,trail:vec4f,timeLens:vec4f,lensTrim:vec4f,
  waterGrade:vec4f,stoneGrade:vec4f,plantGrade:vec4f,skyTintGrade:vec4f,
  fireGrade:vec4f,darkGrade:vec4f,midGrade:vec4f,brightGrade:vec4f,
  caps:vec4f,mycelium:vec4f,school:vec4f,diving:vec4f,reef:vec4f,
  wakeSize:vec4f,wakeWave:vec4f,wakeFx:vec4f,quench:vec4f,vapor:vec4f,condensate:vec4f,halo:vec4f,iceLight:vec4f,flare:vec4f,ghosts:vec4f,galaxy:vec4f,slick:vec4f,oilSkin:vec4f,
  emberFlow:vec4f,emberLight:vec4f,ashFlow:vec4f,pollenFlow:vec4f,flyFlow:vec4f,moteAir:vec4f,fogFlow:vec4f,fogSite:vec4f,mistFlow:vec4f,mistShape:vec4f,
  foil:vec4f, sparkle:vec4f, glitter:vec4f, // glitter.w selects metered mist arrivals
  flight:vec4f,bread:vec4f,enamel:vec4f,desktop:vec4f,saver:vec4f,
  code:vec4f,terminal:vec4f,scanline:vec4f,
  tunnel:vec4f,ribbons:vec4f,tank:vec4f,oscillo:vec4f,
  crystal:vec4f,
  passage:vec4f,
  ranges:vec4f, ridge:vec4f, whitewater:vec4f, minerals:vec4f, living:vec4f,
  riverWakes:array<vec4f,8>,
  whirl:vec4f, // centre, core radius, signed speed
  funnel:vec4f, // depression, inward pull, foam strength, arms
  sand:vec4f, // grain scale, moisture, glints, wind ripple relief
  ingredient:vec4f, // second tint and material id
  blend:vec4f, // ratio, marbling, width, curl
  marbling:vec4f, // stretch, travel, boundary, bubbles
  cascadePhase:vec4f, // integrated seconds, cycles, signed speed, lower spread
  fallMotion:vec4f, // discharge delay and flutter
  discharge:array<vec4f,4>,
  striae:vec4f,entrain:vec4f,plunging:vec4f,impactSpan:vec4f,impactAxis:vec4f,
  lunarDisc:vec4f,lunarLight:vec4f,lunarFace:vec4f,
  veilSky:vec4f,veilFold:vec4f,veilLight:vec4f,
  shardField:vec4f,shardShape:vec4f,shardOrbit:vec4f,shardLight:vec4f,
  season:vec4f,carpet:vec4f,lichens:vec4f,spores:vec4f,
  hypha:vec4f,climb:vec4f,ivy:vec4f,support:vec4f,
  shoots:array<vec4f,64>, // two pairs of growth stage and water supply per vector
  beams:vec4f, // mist density, light reach, forward scatter, turbulence
  lensLight:vec4f, // local flare gain, streak width and length, glare
  coating:vec4f, // tint amount, hue, aperture facets, prism ring
  fireBed:vec4f,fireFlow:vec4f,fireHeat:vec4f,fireLamp:vec4f,fireTrail:vec4f,
  wheelHub:vec4f, // pivot xyz, radius scale
  isleSkiff:vec4f, // centre xz, scale, heading
  isleTurn:vec4f, // axle yaw, reserved, drive speed, reserved
  isleSignal:vec4f, // lamp hue, power, verdigris, reserved
  forgeGear:vec4f, // wheel phase, hammer tilt, age of impact, spark seed
  forgeFrame:vec4f, // hinge xy, furnace sine and cosine
  forgeDie:vec4f,forgeBase:vec4f, // world origins and independent scales
  forgeHeat:vec4f, // fire, blast, tap, gallery
  forgeFeed:vec4f, // race, sparks, throw, billet heat
  forgeMouth:vec4f, // firebox opening, scale
  stationLight:vec4f, // lit fraction, kelvin, variation, spill
  stationGlass:vec4f, // room depth, haze, reflections, bar width
  stationYard:vec4f, // gate lamps, kelvin, beacons, weathering
  stationSite:vec4f, // centre, wing offset, stack rim, bridge height
  stationHalls:array<vec4f,3>, // pitch, sill, crown, facade plane
  gateLamps:array<vec4f,3>, // mirrored x offset, height, depth, size
  roofShift:vec4f, // workers, interval, crossing time, shift index
  cityPlan:vec4f,cityBuild:vec4f,cityGlow:vec4f,cityLight:vec4f,cityAir:vec4f,cityCloud:vec4f,
  cityDrain:vec4f,cityHeat:vec4f,cityFuel:vec4f,citySteel:vec4f,barrels:array<vec4f,6>,
  steamJets:array<vec4f,16>,
  sludge:vec4f,fluorescence:vec4f,
  hall:vec4f,ceramic:vec4f,glaze:vec4f,tubes:vec4f,ballast:vec4f,
  tubeBody:vec4f,tubeSpread:vec4f,hallAir:vec4f,circuits:array<vec4f,24>,
  machinePlan:vec4f,machineSkin:vec4f,machineLight:vec4f,machineDrive:vec4f,
  stars:array<vec4f,6>, // axis/power, color/radius, corona/local spill/distant spill/daylight
  parhelia:array<vec4f,3>, // RGB azimuth offsets in radians and source elevation
  bowStars:array<vec4f,2>, // companion bow axes after arc pan and tilt, visible spill
  mono:vec4f,monoCurve:vec4f,monoColor:vec4f,engrave:vec4f,engraver:vec4f,cut:vec4f,plates:vec4f,offsetInk:vec4f,glowInk:vec4f,inkBreak:vec4f,diagram:vec4f,engraved:vec4f,
  carving:vec4f, // bone hue and saturation, iris hue and radiance
  maskOrigin:vec4f, // mouth position, jaw width
  fossil:vec4f, // brow height, asymmetry, seam depth and brightness
  maskShape:vec4f, // orbital scale, drip size, jaw length, upper tooth count
  patina:vec4f, // engraving, age, overall scale, headdress
  fangTips:array<vec4f,4>, // world position, height of the pool or bank below
  cel:vec4f,celLine:vec4f,celFilm:vec4f,celBack:vec4f,celEdge:vec4f,celResponse:vec4f,
  ega:vec4f,adventure:vec4f,brush:vec4f,knife:vec4f,canvas:vec4f,workstation:vec4f,wire:vec4f,vrSky:vec4f,modeler:vec4f,
  syrup:vec4f,coiling:vec4f,sugar:vec4f,
  brinkLight:vec4f,breakup:vec4f,breakupFlow:vec4f,raft:vec4f,rebound:vec4f,
  bubbleFeed:vec4f,bubbleCell:vec4f,bubbleRaft:vec4f,bubbleLight:vec4f,bubbleBody:vec4f,bubbleSkin:vec4f,
  bubbleDetail:vec4f, // size sorting, small bubbles, film width, ripple slope
  fir:vec4f,cone:vec4f,needles:vec4f,
  fanSource:vec4f,fanAxis:vec4f,fanCone:vec4f,fogNozzle:vec4f,fogAxis:vec4f,fogPulse:vec4f,jetTint:vec4f,
  orbitMap:vec4f,orbitFrame:vec4f,orbitTrap:vec4f,orbitGrade:vec4f,
  checkBall:vec4f,checkInk:vec4f,checkArc:vec4f,checkGrid:vec4f,checkTone:vec4f,
  millStock:vec4f,patinaWear:vec4f,millCoat:vec4f,millRelief:vec4f,
  webShrine:vec4f,webMotion:vec4f,webMill:vec4f,webCity:vec4f,webOrbit:vec4f,webStudy:vec4f,webInk:vec4f,
  sail:vec4f, mill:vec4f, // offset, cloth, billow, dye / brick, wear, patina, jetty
  stormTravel:vec4f,gasPhase:vec4f,sparkPhase:array<vec4f,2>,
  hyper:vec4f, projection4:vec4f, soap:vec4f, lensFilm:vec4f, plasma:vec4f, contours:vec4f,
  crt:vec4f,crtBank:vec4f,crtStand:vec4f,crtVideo:vec4f,crtRaster:vec4f,crtScope:vec4f,
  worldLight:vec4f,worldAir:vec4f,worldCloud:vec4f,worldStorm:vec4f,worldRings:vec4f,worldHaze:vec4f,
  worldShape:vec4f, // polar flattening, Sun latitude, Earth lights, moon clearance
  jetSection:vec4f,jetEdge:vec4f,jetAir:vec4f,jetSpray:vec4f,
  skyPort:vec4f, // front wall z, lift progress
  scatterBody:vec4f, // multiple scatter, cell width, threads, transmitted edge
  bowOne:vec4f,bowTwo:vec4f, // cos(radius) per band, intensity
  bowTrim:vec4f, // angular width, moon gain, metal strands, roll
  quicksilver:vec4f, // extinction, roughness, reflection, contraction
  prismSource:vec4f, // direction to light, volumetric spray
  prismCenter:vec4f, // plume center and billow contrast
  prismExtent:vec4f, // reciprocal radii and drift
  prismAir:vec4f, // Alexander band, inner light, secondary width, rainfall
  prismWave:vec4f, // fringe amount, Airy scale, dispersion loss, fog
  prismColor:vec4f, // saturation, hue, polarization and filter angle
  metalFoot:vec4f, // terminal flare, meniscus height, collar width, wave transfer
  closeFocus:vec4f, // active, sharp half-depth, pupil clipping, reserved
  sphereCast:vec4f, // gain, mirrored fraction, caster count, IOR
  sphereCenters:array<vec4f,4>, // center and resting radius
  syrupCells:vec4f, // peak air radius, size bias, microbubbles, reflections
  wetPattern:vec4f, // mix, reciprocal tile width, moisture threshold, height
  wetMask:vec4f, // rock and masonry masks, contour blend, emission
  wetPigments:vec4f, // core and edge hue, reciprocal tile side, relief in m
  gradeMaster:vec4f, // active, mix, neutral threshold, active band count
  gradeNeutral:vec4f, // hue, tint, brightness, invert mask
  gradeMode:vec4f, // inspection, zone index, palette axis, reverse palette
  gradeMap:vec4f, // contrast, midpoint, retain light, neutral influence
  gradeRange:array<vec4f,3>, // height, wetness, speed
  gradeBand:array<vec4f,8>, // center, inverse half-width, feather, Q
  gradeTone:array<vec4f,8>, // hue, saturation, vibrance, exposure
  gradeDrive:array<vec4f,7>, // blend, EQ, palette, enabled
  gradeZone:array<vec4f,7>, // material trim, same units as gradeTone
  gradeCrayon:array<vec4f,7>, // material crayon in linear RGB, strength
  gradeStops:array<vec4f,5>, // linear RGB, sorted position
  printCurve:vec4f, // mix, middle gray, slope per stop, shadow bend
  printColor:vec4f, // highlight bend, black floor, bleach start and rate
  inkScreen:vec4f, // amount, last index, dither, spacing in output pixels
  inkStyle:vec4f, // weave
  inkRanges:array<vec4f,3>, // first, last, integer shift, crossfade
  reveal:vec4f, // 1 transmitted light, 2 material blend, exposure, bend, diffusion
  revealOptics:vec4f, // absorption multiplier, Color mask mix
  revealWeights:array<vec4f,2>, // per zone reveal after the fader
  coverage:vec4f, // spatial effect bitset
  sends:array<vec4f,14>, // 7 sends per effect, packed 4 + 3
  dye:vec4f, // opacity, vein strength, signed grade mask, matte paper
  dyeA:vec4f, dyeB:vec4f, dyeC:vec4f, // pigment RGB, basin, jet length, enabled
  dyeTravel:vec4f, // river metres, jet metres, pool drift, fine eddies
  dyeScale:vec4f, // source station, lip width, nozzle width and mixing
  fallNotches:vec4f, // uneven spacing, pattern phase, fray, thin threads
  rockLand:array<vec4f,3>, // pool xz, intercepted fraction and delayed impulse
  rockTrace:array<vec4f,90>, // 3 upper jets x 5 lanes x 6 points
  runoff:array<vec4f,4>, // delayed discharge beyond the first flight
  hemp:vec4f, // leaflet width (0 for Classic), flowers, sheen, fiber contrast
  hempTone:vec4f, // RGB leaf tint and plum in bract folds
  dropShape:vec4f, // base ellipsoid length, taper, waist and lateral bend
  dropWave:vec4f, // oscillation amplitude, angular frequency, profile enabled, spare
  orrery:vec4f, // solar radius (0 for manual sky), power, daylight, pool tide
  planetSun:vec4f, // incident light at planet, planet behind solar disc
  moonSun:vec4f, // incident light at Moon, apparent host radius
  sheetMirror:vec4f, // world position of the capture and local mixing factor
  sheetFinish:vec4f, // reflected roughness, ripple strength, foam diffusion and gain
  lampWater:vec4f, // transmission amount, optical density, forward bias, moving caustics
  neon:vec4f, neonHue:vec4f, neonInk:vec4f, neonFlow:vec4f, neonRange:vec4f, neonSun:vec4f, neonPalm:vec4f,
  bash:vec4f, // strip height, block scale, video bits and XOR mask
  syncFault:vec4f, // playback timebase and delayed scan lines
  jetFlight:vec4f, // effective crosswind, freeze onset, growth per flight and ice at impact
  airOptics:vec4f, // total and warm vapour fractions, fusion/evaporation heat ratio, sun halo
  airLens:vec4f, // angle, phase speed, cell diameter, boundary in film space
  pondLife:vec4f, // pads, flowers, frogs, seed
  pondBed:vec4f, // center xz, spread, drift speed
  pondLeaf:vec4f, // hue, curl, weathering, water beads
  pondFlower:vec4f, // petal hue, blush, opening, tessellation level
  pondFilm:vec4f, // algae, duckweed, hue, leaf width
  pondFrog:vec4f, // body length, hue, breathing, leaf arcs
  pondSites:array<vec4f,58>, // xz, radius, individual seed
  pondLeaps:array<vec4f,6>, // position, azimuth, signed height, landing pulse
  palace:vec4f, // patina, lancet glow, ivory, tower height
  hat:vec4f, // eddy centre xz, brim radius, turn
  hatFelt:vec4f, // cloth hue, moonstone light, drift, reserved
  resort:vec4f, // half width (zero when off), shallow end Z, deep depth, floor rise
  resortTile:vec4f, // pitch, grout, polish, concrete
  resortGlaze:vec4f, // ceramic RGB, iron stains
  resortTrim:vec4f, // accent RGB, height of waterline band
  resortLines:vec4f, // lane count, depth marks, coping height and width
  resortLamps:vec4f, // lamp radiance RGB, pairs
  resortWater:vec4f, // volume RGB, amount
  resortShape:vec4f, // corner radius, lamp pitch, bezel radius, slope length per metre
  flood:vec4f, // level above tide, wet sheen strength, moss depth, enabled
  highWater:array<vec4f,18>, // exposed and sheltered pairs, from -0.24 m in 6 cm bands
  dive:vec4f, // active, local water level, signed depth below surface, immersion
  diveGlass:vec4f, // residual film, seconds above water, entrained air, dry time
  clearJet:vec4f, valve:vec4f, nozzle:vec4f, jetCone:vec4f,
  relic:vec4f, // turquoise, amber, patina, burnished edges
  museum:vec4f, // carving strength, wet patina, raking light, ready layers
  altarCut:vec4f, // engraving, line width, seal scale and pulse depth
  altarFinish:vec4f, // hue in turns, edge light, gold leaf and stone index
  lensPlane:vec4f, // optical centre and squared distance scale in full-film coordinates
  lensCurve:vec4f, // inverse bend, border fit, corner falloff (EV), graduated ND (EV)
  filterGlass:vec4f, // linear RGB transmission and polarizer strength
  filterAxis:vec4f, // world-space polarizer axis or graduated plate equation
  caldera:vec4f, // cooling distance, fissure width, inverse plate scale and heat pulse
  moonRays:vec4f, // inverse width, softness and reach of the shafts, light past obstacles
  moonAir:vec4f, // light in mist, glow, ice ring, specular reflection
  moonTone:vec4f, // RGB multiplier on moonlight
  photoUV:vec4f, // film UV to pass UV, scale then bias
  sampling:vec4f, // output pixel pitch, samples, foliage pass, mirror mode (scene 0, fixed 1, screen -1, screen + forms -2)
  stability:vec4f, // spray, leaf edges, wet glints, contact shadows
  ingredientC:vec4f, ingredientD:vec4f, // added liquid RGB and material ID
  dose:vec4f, // final A, B, C and D shares, or all zero on the original A/B path
}
@group(0) @binding(0) var<uniform> g: Globals;
@group(0) @binding(1) var grain: texture_2d<f32>;
@group(0) @binding(2) var linear: sampler;
@group(0) @binding(3) var shadowDepth: texture_depth_2d;
@group(0) @binding(4) var shadowFilter: sampler_comparison;
@group(0) @binding(13) var<storage,read> floorField:array<vec4f>;
// (elevation, depth, unit-width discharge X and Z). Interpolate the
// same cell-centred field sampled for collisions by HardFloor.sample.
fn floorSample(p:vec2f)->vec4f {
  let n=i32(g.checkTone.y);
  let uv=(p-vec2f(0.,g.pool.y))/g.pool.x+.5;
  let q=clamp(uv*f32(n)-.5,vec2f(0.),vec2f(f32(n-1)));
  let cell=min(vec2i(q),vec2i(n-2));
  let index=cell.y*n+cell.x;
  let f=q-vec2f(cell);
  let a=mix(floorField[index],floorField[index+1],f.x);
  let b=mix(floorField[index+n],floorField[index+n+1],f.x);
  return mix(a,b,f.y);
}
fn floorLevel(p:vec2f)->f32 {
  let cell=floorSample(p);
  return cell.x+cell.y;
}
fn floorGradient(p:vec2f,water:f32)->vec2f {
  let dx=g.pool.x/g.checkTone.y;
  let d=vec2f(dx*.5,0.);
  let plane=vec2f(1.,water);
  let x=floorSample(p+d).xy-floorSample(p-d).xy;
  let z=floorSample(p+d.yx).xy-floorSample(p-d.yx).xy;
  return vec2f(dot(x,plane),dot(z,plane))/dx;
}
const PI = 3.14159265;
const CONSOLE = 5.;
const FANTASY = 6.;
const N64 = 9.;
const GUILD = 10.;
const PULSE = 11.;
const CARTOON = 13.;
const ANIME = 14.;
const OILS = 15.;
const VRML = 16.;
// Radius-based Bond and Weber numbers compare gravity and relative
// motion to surface pressure. Viscous resistance opposes the deformation.
// Saturating the fourth root keeps the display stable across six orders
// of magnitude of liquid viscosity. This is a shape closure, not CFD.
fn bubbleStrain(radius:f32,relative:f32)->f32{
  let r=max(1.e-5,radius);
  let sigma=max(1.e-9,g.thermal.z);
  let forcing=r*(abs(g.physics.x)*r+relative*relative)/sigma;
  let oh=g.thermal.w*inverseSqrt(sigma*r);
  let root=sqrt(sqrt(forcing));
  return root/(root+2.54+1.65*sqrt(oh));
}

fn syrupPhase(id:f32)->f32{return select(0.,1.,id==1.||id==15.||id==16.);}
// Green optical depth per reference cell. The red and blue bands
// approximate amber pigments. Maple transmission is independent of drag.
fn syrupTransmission(id:f32,path:f32)->vec3f{
  let maple=-log(max(.01,g.fallMotion.z));
  let depth=select(select(.19,.41,id==15.),maple/2.45,id==16.);
  return exp(-path*g.tint.w*depth*vec3f(.29,1.,3.94));
}
fn syrupPigment(id:f32,pigment:vec3f)->vec3f{
  if(id!=16.){return pigment;}
  let light=g.fallMotion.z;
  return vec3f(.045+light*1.14,.005+.54*light*light,.001+.043*light*light*light);
}
fn syrupLane(pitch:f32,travel:f32)->f32{
  let drift=g.syrup.w*(.142*sin(7.2*travel+1.9*pitch)+.061*sin(16.1*travel-2.7*pitch));
  return fract(.5+pitch+drift+.25*(1.+cos(PI*g.syrup.z)))-.5;
}
// Orbit grows near contact. Use the signed integrated flight phase for
// both the strand and the pool, avoiding a jump as temperature changes.
fn syrupBend(t:f32,seed:f32)->vec2f{
  let wave=sin((t-g.cascadePhase.y)*8.21+seed);
  let coil=2.*PI*g.coiling.y*g.cascadePhase.y+seed+31.*(1.-t);
  let radius=g.coiling.x*(.064+.19*(1.-g.syrup.x))*smoothstep(.86,.99,t);
  return g.sugar.w*(vec2f(.21,.12)*g.syrup.w*wave*t+radius*vec2f(cos(coil),sin(coil)));
}
fn isEffluent(id:f32)->bool{return id==13.||id==14.;}
const POLYGON = 17.;
fn modelView()->bool{return g.style.x==VRML||g.style.x==POLYGON;}
fn raster()->vec2f {
  let height=min(g.screen.y,g.game.x);
  return round(g.screen.xy*(height/g.screen.y));
}
fn lensDistance(uv:vec2f)->f32{
 return length((uv-g.timeLens.xy)*vec2f(g.screen.x/g.screen.y,1.))/max(g.timeLens.z,.00001);
}
fn lensMask(uv:vec2f)->f32{
 return 1.-smoothstep(1.-g.timeLens.w,1.,lensDistance(uv));
}
fn sat(x:f32)->f32 { return clamp(x,0.,1.); }
// Share the long waves with the wet stone shader. The first component
// is displacement, so the compiler can drop the slopes on the rock pass.
fn swell(p:vec2f,d:vec2f,f:f32,s:f32)->vec3f {
  let modulation=dot(p,d.yx)*1.8+g.eye.w*0.72;
  let angle=f*dot(p,d)-g.eye.w*g.waves.y*g.cascade.x*s*sqrt(g.physics.x*f)+g.math.y+g.math.w*sin(modulation);
  let derivative=f*d+g.math.w*1.8*cos(modulation)*d.yx;
  return vec3f(sin(angle*g.cycle.x),cos(angle*g.cycle.x)*derivative*g.cycle.x);
}
// Free surface and its analytic world-space slopes. The same surface is
// used at the wet line on stone, through the caustic pass and at contacts.
fn poolStage()->f32{return g.orrery.w+g.flood.x;}
// Directions only flip Y. Points and the reflected eye also translate
// by twice the moving plane height. The ordinary pass stays in world space.
fn scenePoint(p:vec3f)->vec3f{
  return vec3f(p.x,p.y*(1.-2.*g.detail.z)+2.*g.detail.z*poolStage(),p.z);
}
fn mirrorEye()->vec3f{
  return vec3f(g.eye.x,2.*poolStage()-g.eye.y,g.eye.z);
}
fn whirlSurface(p:vec2f)->vec3f{
  // This offset also reaches the wet shoreline and floating props.
  if(g.whirl.w==0.){return vec3f(poolStage(),0.,0.);}
  let q=(p-g.whirl.xy)/g.whirl.z;
  let h=g.funnel.x*exp(-dot(q,q));
  return vec3f(poolStage()-h,2.*h*q/g.whirl.z);
}
fn poolSwell(p:vec2f)->vec3f {
  let a=0.043*swell(p,vec2f(0.48,0.88),g.math.x,0.74)
        +0.022*swell(p,vec2f(-0.87,0.49),3.65,0.95)
        +0.018*g.math.z*swell(p,vec2f(0.48,0.88),2.*g.math.x,1.04)
        +0.012*swell(p,vec2f(-0.36,0.93),7.8,0.78);
  return a*g.surface.z/(1.+g.fluid.y*.61);
}
fn openWater()->f32 {
  return ingredientShare(0.)*(1.-smoothstep(.04,.94,g.ice.x));
}
// Liquid methane also makes a bow. Keep this optical fraction separate
// from the water-specific foam, spray force and ice simulation.
fn bowFluid()->f32 {
  return (ingredientShare(0.)+ingredientShare(9.))*(1.-smoothstep(.04,.94,g.ice.x));
}
fn hash(x:f32)->f32 {
  var p=fract(vec3f(x)*vec3f(0.1031,0.1030,0.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
fn noise(p:vec2f)->f32 {
  return textureSampleLevel(grain,linear,p/512.,0.).r;
}
fn fbm(p:vec2f)->f32 {
  return 0.51*noise(p)+0.26*noise(p*2.07)+0.14*noise(p*4.19)+0.065*noise(p*8.32)+0.025*noise(p*16.4);
}
// A common plant clock keeps roots, fronds and contact shadows in phase.
// Scatter changes the start, while the last shoot still finishes at 100%.
fn plantProgress(p:vec3f,seed:f32)->f32{
  if(g.season.x>=1.){return 1.;}
  if(g.season.x<=0.){return 0.;}
  let width=min(.89,.62*g.season.y+.61*abs(g.season.z));
  let edge=smoothstep(.4,14.,length(p.xz-vec2f(0.,2.)));
  let phase=select(1.-edge,edge,g.season.z>=0.);
  let weight=g.season.y+abs(g.season.z);
  let lag=width*(g.season.y*hash(seed)+abs(g.season.z)*phase)/max(.0001,weight);
  return smoothstep(lag,lag+1.-width,g.season.x);
}
fn skyTint()->vec3f {
  var tint=vec3f(0.65,0.9,1.0);
  if (g.scene.y==1.) {tint=vec3f(0.92,0.73,0.66);}
  if (g.scene.y==2.) {tint=vec3f(0.21,0.4,0.75);}
  if (g.scene.y==3.) {tint=vec3f(0.66,0.24,0.99);}
  if(g.orrery.x>0.){
    let twilight=smoothstep(-.18,.09,g.sun.y);
    tint*=mix(vec3f(.025,.05,.12),vec3f(1.),twilight*(.075+.925*g.orrery.z));
  }
  return canopyTint(tint);
}
fn solarColor()->vec3f {
  if(g.orrery.x>0.&&g.scene.y==0.){return mix(vec3f(6.,1.94,.46),vec3f(6.4,5.43,3.67),smoothstep(-.05,.28,g.sun.y));}
  if (g.scene.y==1.) {return vec3f(6.,2.3,0.7);}
  if (g.scene.y==2.) {return vec3f(0.68,1.24,2.2);}
  if (g.scene.y==3.) {return vec3f(1.9,0.65,3.75);}
  return vec3f(6.4,5.43,3.67);
}
fn boltTint()->vec3f{return mix(vec3f(1.,.65,.41),vec3f(.39,.63,1.),g.arcs.z);}
fn lightColor()->vec3f {
  return solarColor()*g.droplet.w+boltTint()*g.flash.x*(.83+1.75*g.flash.w);
}
fn satelliteTint(body:vec4f)->vec3f{
 let warm=body.w==0.||body.w==2.||(body.w>=6.&&body.w<=10.);
 return select(vec3f(.53,.74,1.),vec3f(1.,.65,.37),warm);
}
fn moonTint()->vec3f{return satelliteTint(g.moon)*g.moonTone.rgb;}
fn satelliteLight(body:vec4f,tint:vec3f,power:f32,glint:f32,n:vec3f,v:vec3f,c:vec3f,rough:f32)->vec3f{
 if(power==0.){return vec3f(0.);}
 let d=vec3f(sin(body.y)*cos(body.z),sin(body.z),-cos(body.y)*cos(body.z));
 return tint*power*(c*sat(dot(n,d))+pow(sat(dot(n,normalize(v+d))),mix(118.,6.,rough))*((1.-rough)*glint));
}
// A finite orange source at the hearth and a smaller, hotter source at
// the die. Evaluate the same emitters on stone, metal and the water plane.
fn forgeSpill(p:vec3f,n:vec3f,v:vec3f,c:vec3f,rough:f32)->vec3f{
  var sum=vec3f(0.);
  for(var i=0;i<2;i++){
    let die=i==1;
    let source=select(g.forgeMouth,g.forgeDie,die);
    let size=source.w;
    if(size<=0.){continue;}
    let d=(warp(source.xyz)-p)/size;
    let d2=max(.001,dot(d,d));
    if(d2>32.){continue;}
    let r=select(.58,.28,die);
    let power=select(9.3*g.forgeHeat.x,1.71*g.forgeFeed.w,die);
    let l=d*inverseSqrt(d2);
    let half=normalize(l+v+vec3f(.0,.00001,.0));
    let spread=sat(rough+r*.29*inverseSqrt(d2));
    let gloss=pow(sat(dot(n,half)),mix(151.,5.,spread));
    let spec=(1.-rough)*gloss*(.19+.63*pow(1.-sat(dot(v,n)),4.));
    let hot=mix(vec3f(1.,.114,.012),vec3f(1.,.323,.049),sat(power*.079));
    let falloff=power*(1.-smoothstep(12.,32.,d2))/(r*r+d2);
    sum+=hot*falloff*(c*(.077+sat(dot(n,l)))+spec);
  }
  return sum;
}
// Closest point of a luminous strip to a target. At length zero
// all consumers reduce to the original point source exactly.
fn lampVector(id:u32,p:vec3f)->vec3f{
 let center=g.lamps[id*3u].xyz-p;
 let axis=g.lampAxis[id].xyz;
 return center-axis*clamp(dot(center,axis)/max(1e-8,dot(axis,axis)),-1.,1.);
}
fn rig(p:vec3f,n:vec3f,v:vec3f,c:vec3f,rough:f32)->vec3f{
 var light=c*vec3f(.41,.57,1.)*g.ambient.w*(.6+.4*n.y);
 light+=satelliteLight(g.moon,moonTint(),g.bounce.x,g.moonAir.w,n,v,c,rough)+satelliteLight(g.planet,satelliteTint(g.planet),g.bounce.y,1.,n,v,c,rough);
 light+=shardSpill(p,n,v,c,rough);
 light+=foundrySpill(p,n,v,c,rough);
 light+=hallSpill(p,n,v,c,rough);
 light+=companionSpill(n,v,c,rough);
 light+=machineSpill(p,n,v,c,rough);
 if(g.forgeBase.w>0.){light+=forgeSpill(p,n,v,c,rough);}
 if(g.lamps[0].w+g.lamps[3].w+g.lamps[6].w<=0.){return light;}
 for(var j=0u;j<3u;j++){
   let src=g.lamps[j*3u];
   if(src.w<=0.){continue;}
   let aim=g.lamps[j*3u+1u];
   let style=g.lamps[j*3u+2u];
   let diff=lampVector(j,p);
   let d2=max(.0001,dot(diff,diff));
   let l=diff*inverseSqrt(d2);
   let cone=select(smoothstep(aim.w,aim.w+(1.-aim.w)*style.w,dot(aim.xyz,-l)),1.,aim.w<-.99999);
   let tint=g.lampWhite[j].rgb;
   let spec=pow(sat(dot(n,normalize(l+v))),mix(172.,4.,sat(rough+style.z*.32*inverseSqrt(d2))));
   let fres=.045+.955*pow(1.-sat(dot(n,v)),5.);
   let diffuse=sat(dot(n,l));
   light+=tint*cone*src.w/(d2+style.z*style.z)*(c*(.045+diffuse)+(.15+fres)*spec*(1.-rough));
 }
 return light;
}
fn strike(p:vec3f,n:vec3f,v:vec3f,c:vec3f)->vec3f{
 if(g.flash.x<.001){return vec3f(0.);}
 let delta=vec3f(g.arcs.x,clamp(p.y+.8,.4,9.),.5-p.y*.44)-p;
 let h=normalize(delta);
 return g.flash.x*boltTint()*(c*(.17+sat(dot(n,h)))+.62*pow(sat(dot(n,normalize(h+v))),48.))*19./(1.46+dot(delta,delta));
}
fn slickFilm(thickness:f32,cosine:f32)->vec3f{
 // Snell's law gives the two-pass optical path through the film. Only
 // the air \u2192 oil interface reverses phase for a film on water.
 let optical=2.*thickness*sqrt(max(0.,g.fluid.w*g.fluid.w+cosine*cosine-1.));
 let phase=2.*PI*optical/vec3f(640.,545.,453.);
 // Average over finite sensor bands with a Gaussian coherence envelope.
 // Fringes fade toward neutral at high orders and grazing angles.
 let sigma=phase*vec3f(.055,.048,.043);
 return .5-.5*cos(phase)*exp(-.5*sigma*sigma)*smoothstep(.02,.28,cosine);
}
fn arrivalFlow(travel:f32)->f32{
  let u=sat(travel)*15.;
  let i=u32(u);
  let j=min(15u,i+1u);
  let flow=mix(g.discharge[i/4u][i%4u],g.discharge[j/4u][j%4u],fract(u));
  return mix(g.fluid.x,flow,g.fallMotion.x);
}
// Velocity of a material point on the ballistic sheet. Reuse at the pool
// seam so a speed mask doesn't cut off just above the foam.
fn sheetSpeed(travel:f32,height:f32)->f32{
  let span=(1.48+.75*sqrt(max(0.,arrivalFlow(travel))/10.5))*g.cascade.z;
  return length(vec2f(span,2.*height*travel))*abs(g.cascadePhase.z)/g.physics.z;
}

fn flowPulse(t:f32)->f32{
  let length=g.timing.x+g.timing.y+g.timing.z;
  let u=fract(t/length)*length;
  let k=min(u/g.timing.x,(length-u)/g.timing.z);
  let pulse=mix(1.,smoothstep(0.,1.,k),g.timing.w);
  if(g.valve.x<=0.){return pulse;}
  // Symmetric about zero. Delay a cohort at its departure time, including
  // the negative time convention used by the falling sheet.
  let x=t*g.valve.y;
  let a=x+g.valve.w*(.183*sin(1.17*x)+.136*sin(3.09*x));
  let duty=g.valve.z;
  let edge=min(.046,.48*min(duty,1.-duty));
  return pulse*(1.-g.valve.x*smoothstep(-edge,edge,abs(a-floor(a+.5))-.5*duty));
}
// Wien approximation at 650, 550 and 450 nm, normalized to red.
// Keeping radiance separate lets the camera meter the incandescent core.
fn glowColor(kelvin:f32)->vec3f {
  let inv=1./max(500.,kelvin);
  return vec3f(1.,2.30544*exp(-4024.55*inv),6.28788*exp(-9837.79*inv));
}
// A dry inner ring and softened snow line follow the surviving fire.
fn unmelted(p:vec3f)->f32 {
 if(g.smoke.w<=0.){return 1.;}
 let r=length(p-warp(g.pit.xyz));
 let width=.76+.16*g.fire.y+.34*g.combustion.x;
 return mix(1.,smoothstep(.45*width,1.39*width,r),g.smoke.w);
}
fn flicker()->f32 {
  let clock=g.gasPhase.y;
  let pulse=.114*sin(clock*4.21)+.066*sin(clock*8.73+1.2);
  let fuel=.29*(noise(vec2f(clock*4.7,17.))-.5);
  return 1.+g.fire.w*(pulse+fuel);
}
// Local crosswind and buoyant rise compete. The same bounded shear is
// used by the volume, the surface lights and the CPU water hit test.
fn fireBend(h:f32)->f32 {
  let speed=g.combustion.y*sqrt(g.physics.x*h);
  return .72*h*tanh(.85*g.fireFlow.x/max(.45,speed));
}
// Linear-light tinting keeps the original detail and dynamic range.
fn gradeTarget(c:vec3f,grade:vec4f)->vec3f{
 if(grade.w<=0.){return c;}
 let light=dot(c,vec3f(.2126,.7152,.0722));
 let painted=grade.rgb*(.018+light*2.4)+c*.07;
 return mix(c,painted,grade.w);
}
fn fireLight(p:vec3f,n:vec3f,view:vec3f,albedo:vec3f,rough:f32)->vec3f {
  if(g.fire.x==0. && g.stick.w<.01){return vec3f(0.);}
  let h=g.fire.y*max(.03,g.smoke.w);
  let speed=g.combustion.y*sqrt(g.physics.x*h);
  let lean=fireBend(h);
  let radius=g.fireLamp.y;
  let clock=g.gasPhase.x;
  let pulse=flicker();
  let gas=glowColor(g.fire.z*(1.+.38*g.fireHeat.x-.56*g.fireHeat.y));
  let chroma=mix(gas,vec3f(.12,.42,1.),.92*smoothstep(1.,6.,g.fireHeat.z));
  let coal=glowColor(g.fireLamp.w);
  // Two finite-radius emitters sample the hot bed and the rising gases.
  // The hand-held stick is an independent emitter even away from the pit.
  var result=vec3f(0.);
  for(var i=0;i<3;i++){
    let stick=i==2;
    if((stick&&g.stick.w<.01)||(!stick&&g.fire.x==0.)){continue;}
    let top=i==1;
    let lift=select(.16,.56,top);
    let wander=g.combustion.x*g.combustion.z*lift;
    let shift=vec3f(lean*lift+.29*wander*sin(clock*3.1),h*lift*pulse,.31*wander*cos(clock*4.45));
    let lamp=select(g.pit.xyz+shift,g.stick.xyz+vec3f(0.,.09*g.stick.w,0.),stick);
    let d=warp(lamp)-p;
    let distance2=max(1e-6,dot(d,d));
    let dir=d*inverseSqrt(distance2);
    let area=select(radius,.16,stick);
    let weight=select(g.fireLamp.z,1.-g.fireLamp.z,top);
    let flux=select(g.fire.x*weight*6.5,g.stick.w*g.stick.w*.31,stick);
    let falloff=flux*pulse/(distance2+area*area);
    let halfDir=normalize(dir+view+vec3f(0.,.00001,0.));
    let nl=sat(dot(n,dir));
    let spread=sat(rough+area*.28*inverseSqrt(distance2));
    let spec=pow(sat(dot(n,halfDir)),mix(147.,4.,spread));
    let fresnel=.045+.955*pow(1.-sat(dot(view,halfDir)),5.);
    let reflection=(1.-rough)*spec*(.28+2.1*fresnel)*(.32+.68*nl);
    let light=select(coal,chroma,top||stick);
    result+=light*falloff*(albedo*(.072+nl)+reflection);
  }
  return gradeTarget(result,g.fireGrade);
}
fn guildPaint(c:vec3f,p:vec3f,plant:bool)->vec3f{
 let moss=smoothstep(.001,.042,c.g-c.r);
 var paint=c*mix(vec3f(1.),vec3f(.88,.4+.74*g.guild.z,.7),moss);
 if(!plant){
   let seam=abs(noise(p.xz*2.+p.y*2.7)-.45);
   paint+=vec3f(.31,.155,.032)*g.guild.w*(1.-smoothstep(.01,.055,seam))*(1.-moss);
 }
 return paint;
}
fn waterPaint(source:vec3f)->vec3f{
 let c=gradeTarget(source,g.waterGrade);
 if(g.style.x!=GUILD){return c;}
 let value=dot(c,vec3f(.21,.72,.07));
 let azure=mix(vec3f(.018,.18,.23),vec3f(.69,1.,.91),sat(value));
 return mix(c,azure*(.42+value),g.realm.z);
}
fn atmospheric(p:vec3f,inputColor:vec3f)->vec3f {
  var c=inputColor;
  if(g.style.x==PULSE){
    let a=p.xz+vec2f(.72,1.03);
    let time=g.eye.w*g.beat.x*2.*PI;
    let phase=(length(a)+p.y*.74)*2.*PI/g.beat.y-time+
      g.spectrum.w*atan2(a.y,a.x)+g.beat.z*sin(1.7*p.x+p.z*1.19+time*.6+p.y);
    let crest=.5+.5*cos(phase);
    let rgb=.5+.5*cos(g.spectrum.x+g.spectrum.y*(3.4*crest+1.5*sin(phase*.5))+vec3f(0.,-2.094,2.094));
    let lightness=dot(c,vec3f(.21,.72,.07));
    c=mix(c,rgb*(.06+lightness*1.6)+c*.2+rgb*g.beat.w*pow(crest,7.),g.spectrum.z);
  }
  if(any(g.finish.xyz!=vec3f(0.,1.,1.))){
    let n=vec3f(.57735027);
    let axis=n*dot(n,c);
    c=axis+g.finish.y*((c-axis)*cos(g.finish.x)+cross(n,c)*sin(g.finish.x));
    c=.18*pow(max(c,vec3f(0.))/.18,vec3f(g.finish.z));
  }
  let v=p-g.eye.xyz;
  let d=length(v);
  if(g.hall.x>0.&&g.ballast.z>0.){
    let fluorescent=g.hallAir.rgb;
    let glass=fluorescent*(.095+g.tubes.x*.124)*g.tubeSpread.w+skyTint()*.079;
    c=mix(c,glass,1.-exp(-g.ballast.z*max(0.,d-3.4)*.083));
  }
  let forward=pow(sat(dot(normalize(v),g.sun.xyz)),5.);
  let haze=skyTint()*0.46+lightColor()*(forward*0.092+0.004);
  let density=(0.002+0.010*g.optics.w+select(0.,g.storm.y*0.021,g.storm.x==6.))*(1.+0.95*forward);
  let fog=1.-exp(-max(0.,d-7.)*density*g.air.w);
  if(g.style.x==GUILD||g.style.x==N64){
    let fogGain=select(g.video.x,g.realm.y,g.style.x==GUILD);
    let farHaze=mix(vec3f(.23,.36,.51),haze,.53);
    return mix(c,farHaze,1.-exp(-fogGain*.029*max(0.,d-8.)-fog*.67));
  }
  if(g.style.x==FANTASY){
    let bank=exp(-max(0.,p.y-.25)*.46);
    let mist=1.-exp(-g.game.w*(bank*.024+.009)*max(0.,d-3.));
    let scatter=mix(vec3f(.105,.149,.158),vec3f(.82,.48,.12),forward*.9);
    return mix(mix(c,haze,fog*.53),scatter,mist);
  }
  return mix(c,haze,fog);
}
@group(0) @binding(8) var milkyWay:texture_2d<f32>;
@group(0) @binding(7) var rockMaps:texture_2d_array<f32>;
fn material(uv:vec2f,id:i32,lod:f32)->vec4f{
 let ready=(u32(g.materials.x)&(1u<<u32(id)))!=0u;
 let level=max(lod,select(3.,0.,ready))-f32(12u-textureNumLevels(rockMaps));
 if(g.style.x==N64&&id<10){
   // Two triangles per texel cell. Sample just the three corners surrounding the point.
   let grid=g.cartridge.x;
   let cell=uv*grid-.5;
   let f=fract(cell);
   let upper=f.x+f.y>1.;
   let weights=select(f,1.-f,upper);
   let stride=select(1.,-1.,upper)/grid;
   let origin=(floor(cell)+select(.5,1.5,upper))/grid;
   let mip=max(level,log2(f32(textureDimensions(rockMaps).x)/grid));
   let a=textureSampleLevel(rockMaps,linear,origin,id,mip);
   let b=textureSampleLevel(rockMaps,linear,origin+vec2f(stride,0.),id,mip);
   let c=textureSampleLevel(rockMaps,linear,origin+vec2f(0.,stride),id,mip);
   let nearest=select(select(a,b,weights.x>.5),c,weights.y>.5);
   return mix(nearest,a+(b-a)*weights.x+(c-a)*weights.y,g.cartridge.y);
 }
 return textureSampleLevel(rockMaps,linear,uv,id,max(level,0.));
}
fn ridges(pos:vec2f)->f32{
  if(g.fractal.x<.001){return .5;}
  var p=pos*g.fractal.y+g.eye.w*g.fractal.z;
  var amp=.54;
  var sum=0.;
  for(var i=0;i<i32(g.fractal.w);i++){
    let r=1.-abs(2.*noise(p)-1.);
    sum+=amp*r*r;
    p=mat2x2f(1.65,1.25,-1.25,1.65)*p+vec2f(r*1.1,8.1);
    amp*=.49;
  }
  return sum;
}
// Lava travels in material coordinates. Keep the thermal gradient in
// channel space so the plates darken as they pass the cooling front.
fn meltPulse(run:f32)->f32{
  return g.caldera.w*sin(1.93*g.eye.w-6.1*run);
}
fn meltRadiance(heat:f32)->vec3f{
  let h=sat(heat);
  return g.river.z*vec3f(4.8*pow(h,3.1),1.2*pow(h,6.7),.105*pow(h,13.));
}
fn lavaBead(seed:f32, rim:f32, run:f32)->vec3f{
  let cool=smoothstep(-.38,.27,run-g.caldera.x);
  let core=.86+.18*fract(59.4*seed)-.25*cool*g.river.w+.15*meltPulse(run);
  return meltRadiance(core-.39*rim*g.river.w)+vec3f(.046,.017,.012);
}
fn lavaSkin(material:vec2f,run:f32,pixel:f32)->vec3f{
  let scale=g.caldera.z;
  let p=material*scale;
  // Large folds travel with the lava. Shearing the plate coordinates
  // breaks up the repeated pentagons without another Voronoi pass.
  let curl=vec2f(fbm(p*1.11),fbm(p*.89+5.33))-.5;
  let flow=vec2f(noise(p*.53+7.4),noise(p*.41-32.1))-.5;
  let q=p+1.41*curl+.87*flow;
  let cell=floor(q);
  let at=fract(q);
  // The nearest two cells define a moving raft and the incandescent
  // edge it shares with its neighbour. Integer seeds keep plates stable.
  var nearPair=vec2f(9.);
  var raft=0.;
  for(var j=-1;j<=1;j++){
    for(var i=-1;i<=1;i++){
      let offset=vec2f(f32(i),f32(j));
      let id=dot(cell+offset,vec2f(1.,211.));
      let site=offset+.15+.7*vec2f(hash(id),hash(id+85.75));
      let d=dot(site-at,site-at);
      if(d<nearPair.x){
        nearPair=vec2f(d,nearPair.x);
        raft=hash(id+19.3);
      }else{
        nearPair.y=min(nearPair.y,d);
      }
    }
  }
  let dist=sqrt(nearPair.y)-sqrt(nearPair.x);
  let aa=clamp(pixel*scale,.008,.25);
  let fine=mix(fbm(p*12.+curl*2.),.5,smoothstep(.008,.14,aa));
  let grain=noise(q*4.14+curl*1.24);
  let pulse=meltPulse(run);
  // Older plates turn into basalt while younger skins still transmit
  // light. Cooling proceeds unevenly across the surface of each raft.
  let cooled=smoothstep(-.23,.14,run-g.caldera.x+.31*curl.y+.27*flow.x-.115*pulse);
  let thickness=g.river.w*(.16+1.03*cooled)*(.86+.74*(raft-.5)+1.18*curl.x+.89*flow.x);
  let skin=smoothstep(.018,.61,thickness-.087*pulse);
  // A stretched seam glows unevenly. A closed one welds back together.
  let opening=.57+.77*flow.y+.98*curl.y+.46*(grain-.5)+.21*pulse;
  let width=.004+.195*g.caldera.y*g.caldera.y*max(.08,opening*1.72);
  let seam=1.-smoothstep(width-aa,width+aa,dist);
  let glow=exp(-dist*(9.2+6.*grain));
  let liquid=sat(.806+.27*curl.y+.43*(fine-.5)+.24*flow.y+.2*pulse);
  let scaleGlow=smoothstep(.06,.84,opening);
  let blister=smoothstep(.55,.8,grain+.13*flow.y+.4*(fine-.5))*smoothstep(.58,.91,raft);
  let fissure=sat(.035+.16*grain+.07*pulse+.26*blister+(.73*seam+.36*glow)*(.34+.72*scaleGlow));
  let heat=mix(liquid,fissure,skin);
  let stone=vec3f(.043,.035,.038)*(.14+fine*1.26)*(.48+.95*raft)*skin;
  let resolved=stone+meltRadiance(heat);
  // Integrate tiny joints into their local glow in a distant shot.
  let average=mix(meltRadiance(liquid),vec3f(.031,.024,.022)+meltRadiance(.52)*(.16+.78*g.caldera.y),skin);
  return mix(resolved,average,smoothstep(.125,.4,pixel*scale));
}
// The sky planet's molten ground has its own coordinate system.
fn magma(p:vec2f)->vec3f{
  let drift=p+1.35*vec2f(fbm(p*2.41),fbm(p*1.61+5.7));
  let coarse=fbm(drift*1.54);
  let seams=abs(coarse-.48)*4.8;
  let hot=1.-smoothstep(.02,.2+.69*(1.-g.river.w),seams);
  let fine=fbm(drift*23.);
  let cracks=1.-smoothstep(.002,.028,abs(fbm(drift*6.)-.52));
  let heat=sat(hot*.94+cracks*.37+fine*.19+(1.-g.river.w)*.37);
  let crust=vec3f(.028,.019,.017)*(.26+fine*1.27);
  return crust+g.river.z*vec3f(6.2*pow(heat,2.7),1.48*pow(heat,5.6),.096*pow(heat,12.));
}
fn angles(dir:vec3f)->vec2f{
 return vec2f(.5+atan2(dir.x,-dir.z)/(2.*PI),.5-asin(clamp(dir.y,-1.,1.))/PI);
}
// Approximate thin two-sided leaf transmission with a broad back-facing
// lobe and a narrower forward lobe. Absorbed blue light warms the edge.
fn leafGlint(n:vec3f,eye:vec3f)->vec3f {
  let angle=sat(dot(-eye,g.sun.xyz));
  let lobe=mix(pow(angle,13.),pow(angle,2.),g.ridge.w);
  let transmission=.21*sat(dot(-n,g.sun.xyz))+.37*lobe;
  return g.ridge.z*transmission*vec3f(1.,.91,.52);
}
fn sky(dir:vec3f)->vec3f {return environment(dir,0.);}
// Shade the full sky once for a filtered, linear-light reflection
// pyramid. Direct views retain native-resolution discs and star fields.
@group(0) @binding(9) var radianceMap:texture_2d<f32>;
@group(0) @binding(10) var worldB:texture_2d<f32>;
fn environment(dir:vec3f,rough:f32)->vec3f{
 let level=clamp(rough*7.,0.,f32(textureNumLevels(radianceMap)-1u));
 let uv=angles(dir);
 let limit=.5*exp2(ceil(level))/f32(textureDimensions(radianceMap).y);
 return textureSampleLevel(radianceMap,linear,vec2f(uv.x,clamp(uv.y,limit,1.-limit)),level).rgb;
}
fn shadow(p:vec3f) -> f32 {
  if (g.detail.w==0.) {return 1.;}
  let q=g.light*vec4f(p,1.);
  let uv=q.xy*vec2f(0.5,-0.5)+0.5;
  if(q.z<=0.||q.z>=1.||any(uv<vec2f(0.))||any(uv>vec2f(1.))){return 1.;}
  // A separable tent tracks the fractional light texel as the receiver
  // moves. Four hardware comparison taps integrate sixteen texel weights.
  // The 90 m light depth range means even 0.00065 can detach a shadow
  // by almost six centimetres. The caster already includes slope bias.
  let px=1./f32(textureDimensions(shadowDepth).x);
  let t=g.stability.w;
  let f=fract(uv/px-.5);
  let w=3.-2.*f;
  let a=mix(vec2f(-.85),-(1.-f)/w-f,t);
  let b=mix(vec2f(.85),1.+f/(4.-w)-f,t);
  let weights=mix(vec2f(.5),w*.25,t);
  let r=px*g.finishDetail.z;
  let z=q.z-mix(.00065,.00015,t);
  let l0=textureSampleCompareLevel(shadowDepth,shadowFilter,uv+r*a,z);
  let r0=textureSampleCompareLevel(shadowDepth,shadowFilter,uv+r*vec2f(b.x,a.y),z);
  let l1=textureSampleCompareLevel(shadowDepth,shadowFilter,uv+r*vec2f(a.x,b.y),z);
  let r1=textureSampleCompareLevel(shadowDepth,shadowFilter,uv+r*b,z);
  let amount=mix(mix(r1,l1,weights.x),mix(r0,l0,weights.x),weights.y);
  let border=min(uv,1.-uv);
  let coverage=smoothstep(.001,.054,min(border.x,border.y));
  return mix(1.,amount,(1.-g.ambient.y)*coverage);
}
fn warp(source:vec3f)->vec3f {
  var pos=source;
  let mode=g.pattern.x;
  let t=g.eye.w*g.cycle.z*2.*PI*g.cycle.x;
  let radius=length(source.xz);
  let strength=g.cycle.w*(1.-smoothstep(5.,12.,radius));
  if(mode>0.&&strength>0.){
    let f=g.pattern.y*g.cycle.x;
    if(mode==1.){
      let a=(pos.y*.22*f+sin(t+pos.y)*.51)*strength*(1.-smoothstep(2.5,5.3,radius));
      pos=vec3f(pos.x*cos(a)-pos.z*sin(a),pos.y,pos.x*sin(a)+pos.z*cos(a));
    }else if(mode==2.){
      pos*=1.+strength*.21*sin(t+pos.y*f*.61);
    }else if(mode==3.){
      pos+=vec3f(sin(t*2.+pos.y*f),.21*sin(pos.x*f+t),cos(t*g.cycle.y+pos.y*f))*strength;
    }else if(mode==4.){
      let a=atan2(source.z,source.x);
      pos.y+=strength*sin(a*g.cycle.y+t)*sin(radius*f);
      pos*=1.+.12*strength*cos(a*g.cycle.y+t);
    }else if(mode==5.){
      pos.y+=sin(radius*2.7*f+t)*strength*.54;
    }else{
      pos.y+=strength*(abs(fract((pos.x+pos.z)*f*.53+t*.06)-.5)-.25)*1.92;
    }
  }
  if(g.scene.z<2.){return pos;}
  let twist=g.scene.z==3.;
  let k=g.physics.w*(1.-smoothstep(4.,11.,length(pos.xz)));
  if(g.scene.z==5.){return pos+vec3f(0.,(pos.x*pos.x-pos.z*pos.z)*0.045*k,0.);}
  if(g.scene.z==4.){
    let b=sin(pos.z*0.54+g.eye.w*0.4)*0.52*k;
    return vec3f(pos.x*cos(b)-pos.y*sin(b),pos.y*cos(b)+pos.x*sin(b),pos.z+sin(pos.x*0.8)*k);
  }
  let a=select(sin(pos.z*0.47+g.eye.w*0.26)*0.42*k,k*pos.y*0.12*(1.-smoothstep(3.,6.,radius)),twist);
  let sc=vec2f(sin(a),cos(a));
  if(twist){return vec3f(pos.x*sc.y-pos.z*sc.x,pos.y,pos.z*sc.y+pos.x*sc.x);}
  return vec3f(pos.x*sc.y-pos.y*sc.x,pos.y*sc.y+pos.x*sc.x,pos.z);
}
fn clip(p:vec3f)->vec4f {
  let q=g.vp*vec4f(scenePoint(p),1.);
  if(modelView() && g.modeler.w>0.&&q.w>.001){
    let fine=vec2f(g.screen.x/g.screen.y,1.)*160.;
    let snapped=round(q.xy*fine/q.w)*q.w/fine;
    return vec4f(mix(q.xy,snapped,g.modeler.w),q.zw);
  }
  if(g.style.x==CONSOLE && q.w>.001){
    let grid=raster()*.5;
    let ndc=q.xy/q.w;
    return vec4f(mix(ndc,round(ndc*grid)/grid,g.game.y)*q.w,q.zw);
  }
  return q;
}
fn ray(uv:vec2f)->vec3f {
  let t=g.inv*vec4f(uv*vec2f(2.,-2.)+vec2f(-1.,1.),0.98,1.);
  return normalize(t.xyz/t.w-g.eye.xyz);
}
fn project(pos:vec3f)->vec2f {
  let t=g.vp*vec4f(pos,1.);
  return t.xy/t.w*vec2f(0.5,-0.5)+0.5;
}
fn schlick(f0:f32,c:f32)->f32 {return f0+(1.-f0)*pow(1.-sat(c),5.);}
fn ggx(n:vec3f,v:vec3f,rough:f32,f0:f32)->f32 {
  let h=normalize(v+g.sun.xyz);
  let nl=sat(dot(n,g.sun.xyz));
  let nv=sat(dot(n,v));
  let nh=sat(dot(n,h));
  let a2=pow(rough,4.);
  let d=nh*nh*(a2-1.)+1.;
  let k=pow(rough+1.,2.)/8.;
  let vis=0.25/((nl*(1.-k)+k)*(nv*(1.-k)+k));
  return min(20.,schlick(f0,dot(v,h))*vis*a2*nl/(PI*d*d));
}
struct Quad {
  @builtin(position) pos:vec4f,
  @location(0) uv:vec2f,
}
@vertex fn quad(@builtin(vertex_index) id:u32)->Quad {
  let p=vec2f(f32((id<<1u)&2u),f32(id&2u));
  return Quad(vec4f(p*2.-1.,0.999999,1.),vec2f(p.x,1.-p.y));
}

// The optical layers share the flow solver. Keep A/B-only frames on the
// original interpolation path, including pure and identical endpoints.
fn dosed()->bool {
 return g.dose.z+g.dose.w>0.;
}
fn batchShares()->vec4f {
 if(dosed()){return g.dose;}
 return vec4f(1.-g.blend.x,g.blend.x,0.,0.);
}
fn phaseShare(id:f32,w:vec4f)->f32 {
 let a=select(0.,1.,g.scene.w==id);
 let b=select(0.,1.,g.ingredient.w==id);
 if(!dosed()){return mix(a,b,w.y);}
 let c=select(0.,1.,g.ingredientC.w==id);
 let d=select(0.,1.,g.ingredientD.w==id);
 return dot(w,vec4f(a,b,c,d));
}
fn ingredientShare(id:f32)->f32 {
 return phaseShare(id,batchShares());
}
fn phaseTint(w:vec4f)->vec3f {
 if(!dosed()){return mix(g.tint.rgb,g.ingredient.rgb,w.y);}
 return g.tint.rgb*w.x+g.ingredient.rgb*w.y+g.ingredientC.rgb*w.z+g.ingredientD.rgb*w.w;
}
fn pouredTint()->vec3f {
 return phaseTint(batchShares());
}
// Secondary lighting and spray historically followed the primary finish.
// Dosed scenes retain A even at 100% B, so use the complete batch there.
fn finishTint()->vec3f {
 if(!dosed()){return g.tint.rgb;}
 return phaseTint(g.dose);
}
fn finishShare(id:f32)->f32 {
 if(!dosed()){return select(0.,1.,g.scene.w==id);}
 return phaseShare(id,g.dose);
}
fn phaseCount(w:vec4f)->i32 {
 if(w.w>0.){return 4;}
 if(w.z>0.){return 3;}
 return select(1,2,w.y>0.);
}
fn phaseMaterial(i:i32)->vec4f {
 if(i<2){return select(vec4f(g.tint.rgb,g.scene.w),g.ingredient,i==1);}
 return select(g.ingredientC,g.ingredientD,i==3);
}
fn syrupWeight(w:vec4f)->f32 {
 let a=syrupPhase(g.scene.w);
 let b=syrupPhase(g.ingredient.w);
 if(!dosed()){return mix(a,b,w.y);}
 return dot(w,vec4f(a,b,syrupPhase(g.ingredientC.w),syrupPhase(g.ingredientD.w)));
}
fn syrupTint(w:vec4f)->vec3f {
 let a=syrupPigment(g.scene.w,g.tint.rgb);
 let b=syrupPigment(g.ingredient.w,g.ingredient.rgb);
 if(!dosed()){return mix(a,b,w.y);}
 return a*w.x+b*w.y+syrupPigment(g.ingredientC.w,g.ingredientC.rgb)*w.z+
    syrupPigment(g.ingredientD.w,g.ingredientD.rgb)*w.w;
}
fn syrupFilter(path:f32)->vec3f {
 let a=syrupTransmission(g.scene.w,path);
 let b=syrupTransmission(g.ingredient.w,path);
 if(!dosed()){return mix(a,b,g.blend.x);}
 return a*g.dose.x+b*g.dose.y+syrupTransmission(g.ingredientC.w,path)*g.dose.z+
    syrupTransmission(g.ingredientD.w,path)*g.dose.w;
}

struct Phases {
 weights:vec4f,
 seam:f32,
}
// A repeated material occupies a single optical layer. In particular,
// water coverage and evaporation must be applied only once to the sheet.
fn mergePhases(shares:vec4f)->vec4f {
 var w=shares;
 if(g.scene.w==g.ingredient.w){w.x+=w.y;w.y=0.;}
 if(g.ingredientC.w==g.scene.w){w.x+=w.z;w.z=0.;}
 else if(g.ingredientC.w==g.ingredient.w){w.y+=w.z;w.z=0.;}
 if(g.ingredientD.w==g.scene.w){w.x+=w.w;w.w=0.;}
 else if(g.ingredientD.w==g.ingredient.w){w.y+=w.w;w.w=0.;}
 else if(g.ingredientD.w==g.ingredientC.w){w.z+=w.w;w.w=0.;}
 return w;
}
fn phaseEdge(w:f32,f:f32)->f32 {
 let edge=w+2.32*(.49-f)*4.*w*(1.-w);
 let separate=smoothstep(.5-g.marbling.z,.5+g.marbling.z,edge);
 return mix(w,separate,g.blend.y);
}
// The same eddies displace all three boundaries. C enters the 100 mL
// base first, then D is measured against that larger volume. This leaves
// the A:B proportion intact and keeps every patch a convex combination.
fn stirred(st:vec2f)->Phases {
 let w=g.blend.x;
 let extra=dosed();
 let pure=g.scene.w==g.ingredient.w||w<=0.||w>=1.;
 if(pure){
   if(!extra){return Phases(vec4f(1.,0.,0.,0.),0.);}
   let id=select(g.scene.w,g.ingredient.w,w>=1.);
   if((g.dose.z==0.||g.ingredientC.w==id)&&(g.dose.w==0.||g.ingredientD.w==id)){
     return Phases(select(vec4f(1.,0.,0.,0.),vec4f(0.,1.,0.,0.),w>=1.),0.);
   }
 }
 if(g.blend.y==0.){
   if(extra){return Phases(mergePhases(g.dose),0.);}
   return Phases(vec4f(1.-w,w,0.,0.),0.);
 }
 let t=g.eye.w*g.marbling.y;
 let u=(st-vec2f(0.,t*.43))/vec2f(g.blend.z,g.blend.z*g.marbling.x);
 let twist=vec2f(fbm(u*.78+t*.058),fbm(u*.71-t*.041+71.))-.5;
 let p=u+twist*g.blend.w*2.06;
 var b=select(w,0.,g.scene.w==g.ingredient.w);
 if(!pure){b=phaseEdge(w,fbm(p));}
 let join=4.*b*(1.-b);
 if(!extra){return Phases(vec4f(1.-b,b,0.,0.),join);}
 var c=0.;
 var d=0.;
 if(g.dose.z>0.){c=phaseEdge(g.dose.z/(1.-g.dose.w),fbm(p+vec2f(87.,19.)/16.));}
 if(g.dose.w>0.){d=phaseEdge(g.dose.w,fbm(p+vec2f(-44.,72.)/16.));}
 let base=(1.-c)*(1.-d);
 let shares=vec4f((1.-b)*base,b*base,c*(1.-d),d);
 return Phases(mergePhases(shares),max(join,4.*max(c*(1.-c),d*(1.-d))));
}
fn mixtureFoam(phases:Phases,a:f32)->vec3f {
 return skyTint()*g.marbling.w*g.blend.y*phases.seam*smoothstep(.59,.89,a);
}

// Add a suspended layer without losing the grazing reflection of the
// surrounding pool. edge = fine aeration on the curtain, scum on the pool.
fn contaminated(id:f32, tint:vec3f, base:vec3f, coarse:f32, fine:f32, edge:f32)->vec3f{
  let foam=sat(edge*g.sludge.x);
  if(id==13.){
    let settled=tint*(.18+.67*coarse+.36*fine);
    let raft=vec3f(.362,.284,.133)*(.52+.53*fine);
    return mix(mix(base,settled,g.sludge.w*.92),raft,foam);
  }
  let pulse=1.-g.fluorescence.z*(.5-.5*cos(g.eye.w*2.*PI*g.fluorescence.w));
  let fleck=g.fluorescence.y*(1.-smoothstep(.014,.091,abs(fine*.45+coarse*.55-.61)));
  let acid=tint*(.13+.33*coarse+.14*fine)+vec3f(.061,.17,.014)*foam;
  return mix(base,acid,.79)+(tint*.76+vec3f(.067,.018,.002))*pulse*g.fluorescence.x*
    (.17+.38*coarse+fleck*(.21+.89*foam));
}

// Each effluent has its own scattering and luminescence model.
fn phaseEffluent(w:vec4f,base:vec3f,coarse:f32,fine:f32,edge:f32)->vec3f {
 if(!isEffluent(g.scene.w)&&!isEffluent(g.ingredient.w)&&
    !isEffluent(g.ingredientC.w)&&!isEffluent(g.ingredientD.w)){return base;}
 if(!dosed()){
   let a=select(base,contaminated(g.scene.w,g.tint.rgb,base,coarse,fine,edge),isEffluent(g.scene.w));
   let b=select(base,contaminated(g.ingredient.w,g.ingredient.rgb,base,coarse,fine,edge),isEffluent(g.ingredient.w));
   return mix(a,b,w.y);
 }
 var result=base;
 for(var i=0;i<phaseCount(w);i++){
    let m=phaseMaterial(i);
    if(w[i]>0.&&isEffluent(m.w)){
      result+=w[i]*(contaminated(m.w,m.rgb,base,coarse,fine,edge)-base);
    }
 }
 return result;
}

// Analytic box filter for a unit checker. Integration over a pixel footprint
// fades both the horizon and the sphere's poles without stochastic shimmer.
fn checkerIntegral(x:vec2f)->vec2f{
 return 1.-abs(2.*fract(x*.5)-1.);
}
fn checkerValue(q:vec2f)->f32{
 let size=max(fwidth(q)*g.sampling.x,vec2f(.0001));
 let a=(checkerIntegral(q+.5*size)-checkerIntegral(q-.5*size))/size;
 return .5+.5*a.x*a.y;
}
fn checkerTint(h:f32)->vec3f{
 return clamp(3.*abs(2.*fract(h+vec3f(0.,.666667,.333333))-1.)-1.,vec3f(0.),vec3f(1.));
}
fn checkerBoard(p:vec2f)->vec3f{
  let angle=g.checkGrid.z;
  let rot=mat2x2f(cos(angle),sin(angle),-sin(angle),cos(angle));
  let coord=rot*(p+vec2f(0.,-g.eye.w*g.checkGrid.w))/g.checkGrid.x;
  let tile=checkerValue(coord);
  let ink=checkerTint(g.checkGrid.y)*.23+vec3f(.013);
  return mix(ink,vec3f(.81,.87,.96),mix(.5,tile,g.checkTone.x));
}
fn checkerShadow(p:vec2f)->f32{
  let center=g.checkBall.xz-g.checkBall.y*g.sun.xz/max(.48,g.sun.y);
  let offset=p-mix(g.checkBall.xz,center,.31);
  let radius=g.checkBall.w*(.89+.28*g.checkArc.y);
  return 1.-.72*exp(-dot(offset,offset)/(radius*radius)-.55*g.checkArc.y);
}

// Nearest pair, shared by the ceramic wall and the refracting water.
// Lighting stays constant-cost when the length or fixture count changes.
fn resortLampDelta(p:vec3f)->vec3f{
  let run=g.resort.y+3.26;
  let start=g.resortShape.x;
  let spacing=g.resortShape.y;
  let slot=clamp(floor((p.z+3.26-start)/spacing),0.,g.resortLamps.w-1.);
  let z=start+(slot+.5)*spacing;
  let depth=g.resort.z-g.resort.w*z/run;
  return vec3f(g.resort.x-abs(p.x+.72),p.y+min(.42,depth*.51),p.z+3.26-z);
}
`;var Qe=`// Thin emissive strokes in material coordinates. The unit interval is
// the period. Integrate a stroke over a pixel at the centre, fade dense
// subpixel cells into their mean coverage, then add a broader glow.
fn wireStroke(cycle:f32, pitch:f32, width:f32)->f32 {
  let px=max(1e-5,abs(pitch));
  let d=abs(fract(cycle+.5)-.5)/px;
  let r=.5*g.neonInk.y*width;
  let stroke=sat(min(2.*r,r+.5-d));
  let glow=g.neonInk.z*(.43*exp(-max(0.,d-r)*.8)+.12*exp(-d*.24));
  let envelope=1.-smoothstep(.24,.83,px);
  return mix(.06,stroke+glow,envelope);
}

fn phosphor(hue:f32)->vec3f{
  let ink=checkerTint(hue);
  return .015+ink*ink;
}

fn luminous(base:vec3f,ink:vec3f,line:f32,cover:f32)->vec3f{
  let dark=mix(base,vec3f(.006,.002,.023)+ink*.008,g.neonInk.w);
  let core=.116*pow(sat(line),4.);
  return mix(base,dark+(ink+core)*g.neonInk.x*line,cover);
}

fn neonFalls(base:vec3f,x:f32,travel:f32,t:f32,layer:f32,pixel:vec2f)->vec3f{
  let lane=(x+.5)*g.neonFlow.x;
  let id=floor(lane+.5);
  let seed=fract(id*.61803399+.13);
  let thickness=mix(.66,1.29,seed);
  let long=wireStroke(lane,pixel.x*g.neonFlow.x,thickness);
  let phase=travel*3.75;
  let crest=fract(-phase*.72+seed*7.);
  let tail=pow(1.-crest,3.)*smoothstep(0.,max(.028,pixel.y*3.6),crest);
  let pulse=mix(.98,.22+tail*3.96,g.neonFlow.y);
  let cross=wireStroke(phase,pixel.y*3.75,.73);
  let ink=mix(phosphor(g.neonHue.z),phosphor(g.neonHue.w),smoothstep(.1,.99,t));
  // Rear volume skins remain dark so they don't duplicate the front lines.
  let trace=(long*pulse+cross*g.neonFlow.z*(1.-.68*sat(long)))*select(1.,.16,layer>.1);
  return luminous(base,ink,trace,g.neon.z);
}

fn neonBanks(base:vec3f,p:vec3f,pixel:f32)->vec3f{
  let q=p/g.neonFlow.w;
  let px=pixel/g.neonFlow.w;
  let contour=wireStroke(q.y,px,.86);
  let bars=max(wireStroke(q.x*.5,px*.5,.64),wireStroke(q.z*.5,px*.5,.64));
  let ink=mix(phosphor(g.neonHue.x),phosphor(g.neonHue.y),smoothstep(.3,8.,p.y));
  return luminous(base,ink,max(contour,bars*.36)*.63,g.neon.y);
}

fn neonPool(base:vec3f,p:vec3f,pixel:f32)->vec3f{
  let uv=(p.xz+vec2f(.15,.77)*p.y)/(1.54*g.neonFlow.w);
  let pitch=pixel/(1.54*g.neonFlow.w);
  let grid=max(wireStroke(uv.x,pitch,.75),wireStroke(uv.y,pitch,.8));
  let ink=mix(phosphor(g.neonHue.x),phosphor(g.neonHue.z),.42+.22*sin(uv.y));
  return luminous(base,ink,grid*.51,g.neon.w);
}

// Periodic piecewise linear mountain range. Sampling vertex heights in
// turns gives the same silhouette at both ends of the panorama. Rows
// converge near the foot. The radial spokes lean into each valley.
fn summit(column:f32,count:f32)->f32{
  let a=column*(6.28318530718/count);
  let fold=.5-.5*cos(g.neonRange.y*a);
  return .32+.57*fold+.11*sin(19.*a+1.8)+.08*sin(43.*a-1.6)+.053*cos(87.*a);
}
fn neonSky(base:vec3f,dir:vec3f)->vec3f {
  let angle=atan2(dir.x,-dir.z);
  let elevation=asin(clamp(dir.y,-1.,1.));
  let aa=max(.00017,.96/g.screen.y);
  var color=base;
  if(g.neonSun.x>0.){
    let radius=g.neonSun.y;
    let distance=acos(clamp(dot(dir,g.sun.xyz),-1.,1.))/radius;
    let relative=(elevation-asin(clamp(g.sun.y,-1.,1.)))/radius;
    let edge=aa/radius;
    let disc=1.-smoothstep(1.-edge,1.+edge,distance);
    let y=sat(.5*relative+.5);
    let sun=mix(phosphor(g.neonHue.y),phosphor(g.neonSun.w),sqrt(y));
    let cut=abs(fract(y*g.neonSun.z)-.5);
    let gap=.42*pow(1.-y,2.4);
    let lines=1.-smoothstep(.5-gap-edge*g.neonSun.z,.5-gap+edge*g.neonSun.z,cut);
    let halo=exp(-max(0.,distance-1.)*3.);
    let glow=sun*(.48+.2*g.neonInk.z)*halo+sun*.127*exp(-distance*.88);
    color+=glow*g.neonSun.x;
    color=mix(color,sun*mix(1.23,3.,y)+.04,g.neonSun.x*disc*lines);
  }
  if(g.neon.x<=0.){return color;}
  let count=g.neonRange.y*14.;
  let u=((angle+g.horizon.y)/6.28318530718+g.eye.w*g.neonRange.w)*count;
  let low=floor(u);
  let h0=summit(low,count);
  let h1=summit(low+1.,count);
  let height=mix(h0,h1,fract(u))*g.neonRange.x;
  let py=elevation+g.horizon.z*PI;
  let vertical=py+.093;
  let peak=height+.093;
  let slope=(h1-h0)*g.neonRange.x*count/6.28318530718;
  let pitch=aa*sqrt(1.+slope*slope);
  let mask=1.-smoothstep(height-pitch,height+pitch,py);
  if(mask<=0.){return color;}
  let y=sat(vertical/peak);
  let rows=g.neonRange.z;
  let row=(.88*vertical+.12*vertical*y)/peak*rows;
  let rowPixel=(aa+.84*y*pitch)*rows/peak;
  let band=wireStroke(row,rowPixel,.89);
  let edge=exp(-abs(py-height)/pitch/max(.4,g.neonInk.y));
  let spoke=wireStroke(u,aa*count/6.28318530718,.74);
  let diagonals=wireStroke(u+row,aa*count/6.28318530718+rowPixel,.52);
  let ink=mix(phosphor(g.neonHue.x),phosphor(g.neonHue.y),y*y);
  let line=max(max(band,.72*spoke),.27*diagonals)*smoothstep(-.11,.03,py);
  return luminous(color,ink,line*.58+.76*edge,g.neon.x*mask);
}
`;var $e=`// Ice crosses triangulated banks and captured meshes. All fields live in
// metres. Interpolate adjacent slices of the shared noise atlas to avoid
// pulling a 2-D photograph into vertical streaks on a sloping shelf.
struct Glacier {
  base:vec3f,
  rough:f32,
  normal:vec3f,
  snow:f32,
}
fn glacialBed()->bool {
  return g.scene.x==1. && (g.style.x==3. || g.style.x==4.);
}

fn iceVolume(p:vec3f)->vec3f {
  let stride=vec2f(61.,37.);
  let uv=p.xy+stride*floor(p.z);
  let a=textureSampleLevel(grain,linear,uv/512.,0.).rgb;
  let b=textureSampleLevel(grain,linear,(uv+stride)/512.,0.).rgb;
  return mix(a,b,smoothstep(0.,1.,fract(p.z)));
}

// A thinner seam covers less of the pixel as distance increases. Keep its
// integrated brightness bounded instead of widening it to a solid white line.
fn iceLine(d:f32,halfWidth:f32,spread:f32)->f32 {
  let width=halfWidth+spread;
  return (1.-smoothstep(0.,width,abs(d)))*halfWidth/width;
}

fn glacierSurface(p:vec3f, largeNormal:vec3f, footprint:f32)->Glacier {
  let axis=normalize(largeNormal);
  let scale=g.style.z/max(.25,g.crystal.x);
  let q=p*scale;
  let pixel=scale*footprint;
  let basin=iceVolume(q*.78+vec3f(.37,9.14,2.85))-.5;
  let grain3=iceVolume(q*3.25+.84*basin)-.5;
  let chips=(iceVolume(q*12.5+grain3)-.5)*(1.-smoothstep(.013,.072,pixel));
  let relief=(iceVolume(p*64.*g.style.z)-.5)*(1.-smoothstep(.002,.017,footprint*g.style.z));
  // Bring back the granular texture of exposed, weathered ice. Project
  // a single grayscale relief at the same physical scale on both meshes.
  // The original stone hue and scan UV seams must not tint the material.
  let tileScale=.64*g.style.z;
  let lod=log2(max(.0001,2048.*footprint*tileScale));
  var w=axis*axis;
  w/=max(.001,dot(w,vec3f(1.)));
  let tile=p*vec3f(tileScale,-tileScale,tileScale);
  let rock=triplanar(tile,w,0,lod);
  let highpass=dot(rock,vec3f(.24,.65,.11))-.31;
  let fleck=g.finishDetail.y*(.14*chips.z+.2*relief.z+.84*highpass);

  // One field forms fracture planes. A slower field compresses layers
  // vertically, so strata continue across the lip and its abutments.
  let compression=dot(q,vec3f(.063,.84,.12))+.29*basin.y+.044*grain3.x;
  let seam=iceLine(fract(compression)-.5,.033,.95*pixel);
  let fault=basin.x+.18*grain3.y+.051*chips.x;
  let fine=iceLine(fault,.012,.68*pixel);
  let fracture=sat((fine+.44*seam)*g.crystal.y);
  let milk=sat(.39+.63*basin.z+.27*grain3.z+fleck);
  let bubbles=sat(g.frost.y*(.21+1.1*milk)+.68*fracture);
  // Crystal depth affects warm wavelengths first. Drip speed and icicle
  // radius are properties of the hanging columns, not of the bank.
  let thickness=.7-.55*basin.z-.38*grain3.z-.17*axis.y;
  let through=exp(-vec3f(2.44,.95,.41)*g.crystal.z*max(.1,thickness));
  let clear=vec3f(.012,.066,.098)+vec3f(.36,.47,.51)*through;
  let ice=mix(clear,vec3f(.63,.79,.86),bubbles*.81);
  let ledge=axis.y+.31*basin.z+.3*grain3.y+.14*chips.z;
  let snow=unmelted(p)*g.ice.z*smoothstep(.42,.96,ledge+.27*g.ice.z)*smoothstep(-.02,.28,p.y);
  let detail=clamp(1.+.41*grain3.x+.23*basin.y+fleck,.48,1.58);
  let color=mix(ice,vec3f(.78,.87,.95),snow)*detail;
  let ripple=.31*grain3+.23*chips+.24*g.finishDetail.y*relief;
  let tangential=ripple-axis*dot(ripple,axis);
  let n=normalize(axis+g.finishDetail.x*tangential*(1.-.55*snow));
  return Glacier(color,mix(.14+.21*bubbles+.18*fracture,.73,snow),n,snow);
}

// Match the scattered light, glints and environment term on both mesh
// families. Normal-incidence ice reflectance uses n = 1.31.
fn iceLight(albedo:vec3f,n:vec3f,view:vec3f,shade:f32,rough:f32,wet:f32,snow:f32)->vec3f {
  let mu=sat(dot(view,n));
  let l=sat(dot(n,g.sun.xyz));
  let bounce=skyTint()*g.ambient.x*(.27+.19*n.y)+vec3f(.02,.043,.061);
  let scattered=lightColor()*vec3f(.7,.83,.9)*(.08+.12*sat(n.y+.24))*g.ice.w;
  let diffuse=bounce+lightColor()*shade*(.45*l+.087)+scattered;
  let gloss=lightColor()*ggx(n,view,rough,.018)*shade*.54;
  let ray=reflect(-view,n);
  let reflection=environment(ray,rough)*schlick(.018,mu)*(.22+.52*wet)*sat(ray.y+.32);
  return albedo*diffuse+(gloss+reflection)*(1.-.81*snow);
}
`;var et=`// Attach a shoot to the support used by the terrain, shadow and mirror passes.
// The material fraction is constant across a shoot, the join across a leaf.
fn creeperPoint(v:Geometry,kind:f32,speed:ptr<function,f32>)->vec3f {
  let priority=fract(v.kind.x);
  let hanging=v.kind.y>=4.;
  let building=(u32(v.kind.y)&2u)!=0u;
  let reach=select(g.hypha.w,g.climb.x,hanging)*select(g.support.y,g.support.x,building);
  let joint=fract(v.kind.y);
  if(priority>reach || (kind==15. && hash(priority*532.+joint*327.)>g.ivy.y)){
    return vec3f(0.,-80.,0.);
  }
  let stage=min(g.climb.y,plantProgress(v.n,priority*782.));
  let growth=smoothstep(max(0.,joint-.065),joint,stage);
  let opening=smoothstep(joint,min(1.,joint+.05),stage);
  let extent=select(growth,g.climb.z*opening,kind>=14.);
  if(extent==0.){return vec3f(0.,-80.,0.);}
  let offset=(v.p-v.n)*extent;
  var p=v.n+offset;
  if(kind>=14.&&g.climb.w>0.){
    // Flex the tip about the petiole, leaving the root on the same triangle.
    let bend=windSample(v.n,sat(length(offset)*5.),priority*6.);
    p+=bend.xyz*g.climb.w*.21;
    *speed=bend.w*g.climb.w*.21;
  }
  return warp(p);
}
fn leafPigment(angle:f32)->vec3f{
  let hue=.5+.5*cos(angle+vec3f(0.,-2.0944,2.0944));
  return hue*hue;
}
// Detailed hemp shares the original root, material and 32-byte stride.
// Flower offsets shrink around each branch tip before the wind bends it.
fn bractOffset(code:u32)->vec3f{
  let packed=vec3u(code>>14u,code>>7u,code)&vec3u(127u);
  return (vec3f(packed)-vec3f(64.,35.,64.))/vec3f(288.,240.,288.);
}
fn hempAxis(code:u32)->vec2f{
  let turn=f32((code>>10u)&63u)*PI/32.;
  return vec2f(cos(turn),sin(turn));
}

// Sample adjacent, offset slices of the grain atlas in object space so
// that the markings wrap around the flower even on an edge-on fold.
fn bractGrain(p:vec3f)->f32{
  let cell=floor(p);
  let f=fract(p);
  let q=f*f*(3.-2.*f);
  let stride=vec2f(113.,67.);
  let uv=cell.xy+stride*cell.z+q.xy+.5;
  return mix(noise(uv),noise(uv+stride),q.z);
}
// Fine pale grains converge to a broad, rough sheen with distance.
fn flowerPigment(part:f32,fine:f32,blotch:f32,span:f32,photo:bool)->vec4f{
  let ripe=smoothstep(.14,.93,g.hemp.y);
  let sage=vec3f(.087,.198,.042)*g.hempTone.rgb;
  if(part==2.){
    let gold=mix(vec3f(.64,.44,.19),vec3f(.56,.129,.017),ripe);
    let copper=mix(sage,gold,sat(g.hemp.w*.91));
    return vec4f(copper*(.85+g.hemp.w*.61*(fine-.32)),0.);
  }
  let leaf=part==3.;
  let pearl=1.-smoothstep(.0007,.0038,span);
  let crystals=mix(.115,smoothstep(.59,.83,fine),pearl);
  let pale=g.hemp.z*(.25+.75*ripe)*select(1.,.22,leaf);
  let resin=sat(pale*(.065+.41*crystals+.097*smoothstep(.48,.91,blotch)));
  let purple=sat(g.hempTone.w*1.47)*ripe*(1.-smoothstep(.26,.59,blotch));
  let pigment=mix(sage,vec3f(.128,.019,.132),purple);
  let base=select(pigment,sage*.76,leaf)*(.17+1.03*blotch+.59*fine);
  let color=mix(base,vec3f(.49,.58,.455),resin*select(.39,1.,photo));
  return vec4f(color,select(0.,resin,photo));
}
// Each site's pair of limits also clocks its sensor. Stem vertices store
// the corresponding point on the preceding ring. A blade waits until that
// ring has arrived, then unfolds about its petiole.
fn shootPoint(v:Geometry,kind:f32,speed:ptr<function,f32>)->vec3f{
  let site=u32(fract(v.kind.x)*128.);
  let pair=g.shoots[site>>1u];
  let limits=select(pair.xy,pair.zw,(site&1u)!=0u);
  let code=u32(v.kind.y);
  let age=limits.x-f32(code&31u);
  let gate=f32((code>>5u)&63u);
  let phase=select(age,min(age,limits.y-gate),gate>0.);
  if(phase<=0.){return vec3f(0.,-80.,0.);}
  if(kind==20.||kind==23.){return warp(mix(v.n,v.p,smoothstep(0.,1.,phase)));}
  let seed=dot(v.n,vec3f(413.,57.,729.));
  let flower=kind==22.;
  if(phase<=1. || (flower && hash(seed)>=g.ivy.y)){return vec3f(0.,-80.,0.);}
  let opening=smoothstep(select(1.,1.23,flower),1.89,phase);
  let arm=(v.p-v.n)*opening*select(g.climb.z,sqrt(g.climb.z),flower);
  let lengthM=length(arm);
  var p=v.n+arm;
  if(g.climb.w>0.){
    let wave=windSample(v.n,sat(lengthM*4.5),hash(seed)*6.28)*g.climb.w*.34;
    let tip=min(1.,.46*lengthM/max(.0001,length(wave.xyz)));
    *speed=wave.w*tip;
    p+=wave.xyz*tip;
  }
  p.y-=.58*lengthM*lengthM*(sqrt(g.physics.x/9.81)-1.);
  return warp(p);
}
fn shootUV(code:u32)->vec2f{
  return vec2f(f32((code>>11u)&63u)/63.,f32(code>>17u)/127.);
}
fn shootNormal(uv:vec2f)->vec3f{
  let xy=uv*2.-1.;
  let z=1.-abs(xy.x)-abs(xy.y);
  return normalize(vec3f(xy-sign(xy)*max(0.,-z),z));
}
// Long fissures follow the stem, even when its tangent turns beside a
// crack in the rock. Suppress fine fibers before they reach a pixel.
fn barkPigment(n:vec3f,t:vec3f,fine:f32,wet:f32,px:f32,root:bool)->vec3f{
  let light=vec3f(.251,.153,.079);
  let dark=vec3f(.043,.021,.009);
  let age=t.x*.76+t.y;
  let across=dot(n,vec3f(.78,.48,-.63))*6.9;
  let uv=vec2f(across+t.y+.31*sin(age*1.3),age);
  let grain=noise(uv);
  let ribs=vec3f(.092,.067,.047)*smoothstep(.27,.76,grain);
  var wood=mix(dark,light,sat(.24+.33*fine+.12*cos(t.y)))+ribs;
  let amount=1.-smoothstep(.003,.024,px);
  if(g.post.w>0. && amount>0.){
    let fibers=noise(uv*vec2f(4.8,1.36)+grain*.72);
    let seam=1.-smoothstep(.035,.134,abs(grain-.46));
    let split=smoothstep(.37,.58,noise(uv*.58))*seam;
    wood*=1.+amount*(.58*(fibers-.5)-.65*split);
    let damp=smoothstep(.53,.84,noise(uv*.29)*.69+.39*fine+.12*fibers)*wet;
    wood=mix(wood,vec3f(.031,.054,.013)*(.5+fibers),amount*.67*damp);
  }
  let young=mix(vec3f(.043,.06,.012),vec3f(.154,.177,.046),grain);
  return select(young,wood,root)*(1.-.36*wet);
}
// Veins and the edge of a petal live in the leaf's own coordinates. Fade
// detail as it approaches a pixel instead of letting it crawl in the wind.
fn bladePigment(uv:vec3f,flower:bool,px:f32)->vec3f{
  let t=uv.x;
  let w=abs(2.*uv.y-1.);
  let seed=uv.z-.5;
  let hue=select(g.ivy.x,g.ivy.z,flower);
  let pigment=leafPigment(hue+seed*.59+.16*t);
  let visible=1.-smoothstep(.001,.016,px);
  if(flower){
    let pollen=mix(vec3f(1.,.63,.079),vec3f(.61,.18,.018),smoothstep(.23,.38,t));
    let silk=sin(w*(23.-9.*t)+seed*4.)*.32+cos(w*12.+t)*.68;
    let petal=(.056+pigment*.81+.16*smoothstep(.42,.98,t))*(1.+silk*.13*visible);
    let throat=sin(35.*w+seed*3.-.68*t)*.095*(1.-smoothstep(.39,.8,t));
    let head=mix(pollen,petal,smoothstep(.31,.53,t))*(1.-.13*w+visible*throat);
    return mix(vec3f(.087,.16,.03),head,smoothstep(.08,.17,t));
  }
  let fresh=vec3f(.096,.081,.018)*sat(.43+seed+.4*t);
  var blade=(vec3f(.014,.017,.012)+.16*pigment+fresh)*(.62+.47*t+.13*w);
  if(visible>0.){
    let mid=(1.-smoothstep(.009,.041+px*6.,w))*(1.-.72*t);
    let rim=smoothstep(.87,.99,w);
    if(g.post.w==0.){
      blade+=visible*(mid+.29*rim)*(blade*.63+vec3f(.056,.043,.009));
      return mix(vec3f(.094,.138,.014),blade,smoothstep(.12,.24,t));
    }
    let spot=uv.xy*vec2f(15.,11.)+vec2f(seed*38.,seed*19.);
    let fleck=noise(spot);
    let stain=noise(spot*.34+.64*fleck);
    let phase=(t-.167*w-.048*w*w)*(7.+3.*seed)+.22*fleck+.18*sign(uv.y-.5);
    let side=(1.-smoothstep(.009,.047+px*5.,abs(fract(phase)-.5)))*(1.-.58*w);
    let twig=abs(fract(9.5*w+.08*fleck+.84*abs(fract(phase)-.5))-.5);
    let fine=(1.-smoothstep(.017,.085+px*5.,twig))*(1.-smoothstep(.0007,.004,px));
    let network=sat(mid+.48*side+.33*rim+.21*fine);
    let scar=smoothstep(.75,.92,fleck)*smoothstep(.35,.9,stain);
    blade*=1.+visible*(.39*(fleck-.5)+.34*(stain-.5));
    blade+=visible*network*(blade*.66+vec3f(.056,.043,.009));
    blade=mix(blade,vec3f(.115,.066,.019),scar*visible*.86);
  }
  return mix(vec3f(.094,.138,.014),blade,smoothstep(.12,.24,t));
}
// A pale midrib feeds the smaller oblique veins of a fan leaf. Rushes
// and bamboo have parallel veins. Remove each set of marks independently
// as the pixel footprint grows, retaining the lighter tip and edges.
fn bankPigment(uv:vec3f,kind:i32,px:vec2f,fine:f32,blotch:f32)->vec3f {
  let t=uv.x;
  let w=abs(uv.y);
  let seed=uv.z;
  if(seed<0.){
    let joint=(1.-smoothstep(.0,.05+px.x,min(t,1.-t)))*(1.-smoothstep(.06,.26,px.x));
    let wood=select(vec3f(.138,.207,.035),vec3f(.093,.144,.042),kind==11);
    let grain=(1.-smoothstep(.06,.28,px.y))*(.39*(fine-.5)+.25*(blotch-.5));
    return mix(wood,vec3f(.29,.26,.079),joint*.71)*(.98+grain);
  }
  let young=sat(.4+((seed-.8)*1.74+.72*(hash(round(seed*32768.))-.5))*g.living.z+.29*(blotch-.5));
  let warmth=smoothstep(.21,1.,t);
  var base=mix(vec3f(.023,.142,.038),vec3f(.144,.272,.041),young);
  if(kind==8){
    base=mix(vec3f(.088,.193,.036),vec3f(.215,.314,.073),young);
    base=mix(base,vec3f(.45,.261,.076),g.grove.z);
  }
  if(kind==9){base=vec3f(.54,.392,.163);}
  if(kind==11){base*=vec3f(.64,.93,1.29);}
  let resolved=1.-smoothstep(.15,.93,px.y);
  let rib=(1.-smoothstep(.012,.087+px.y*.48,w))*(1.-.71*t);
  let margin=smoothstep(.73,.98,w);
  let fan=kind==10;
  let phase=select(4.7*w+.08*blotch,(t-.09*w-.03*w*w)*10.+.12*blotch+.17*sign(uv.y),fan);
  let period=select(px.y*4.7,px.x*10.+1.5*px.y,fan);
  let side=(1.-smoothstep(.012,.072+period*.24,abs(fract(phase)-.5)))*(1.-smoothstep(.13,.65,period));
  let detail=resolved*(.39*(fine-.5)+.28*(blotch-.5)+.12*margin);
  let fibers=resolved*(.74*rib+.25*side+.17*margin);
  return base*(.81+.26*warmth+detail)+fibers*(base*.58+vec3f(.085,.078,.015));
}
struct Colonies {
  base:vec3f,
  normal:vec3f,
  rough:f32,
  glow:vec3f,
}
fn colonize(p:vec3f,n:vec3f,v:vec3f,wet:f32,footprint:f32,prop:bool,c:vec3f,rough:f32)->Colonies{
  var layer=Colonies(c,n,rough,vec3f(0.));
  let extra=select(max(0.,g.carpet.x-1.),g.carpet.x,prop);
  let cover=select(1.,g.lichens.w,prop);
  if(cover<=0. || g.season.x<=0. || extra+g.lichens.x+g.spores.x+g.spores.w==0.){return layer;}
  let uv=p.xy+vec2f(.53,.74)*p.z+vec2f(.4*p.y,-.13*p.x);
  let moisture=mix(.55,sat(.13+wet+.42*n.y-.18*dot(g.sun.xyz,n)),g.season.w);
  // Turbulent, regularly scoured spillways do not carry a continuous carpet.
  let underFall=smoothstep(1.55,3.15,abs(p.x))+smoothstep(5.92,6.64,p.y)+smoothstep(.85,3.1,abs(p.z+3.4));
  let sheltered=mix(.065,1.,sat(underFall));
  let coat=cover*sheltered*smoothstep(-.14,.32,p.y)*plantProgress(p,2.38);
  let clump=fbm(uv/g.carpet.y);
  let grit=textureSampleLevel(grain,linear,uv*.123,0.).rgb;
  let small=1.-smoothstep(.004,.054,footprint);
  let rim=pow(1.-sat(dot(n,v)),3.);
  if(extra>0.){
    let cushion=coat*sat(extra*3.)*smoothstep(.72,.94,clump+.44*moisture+.19*n.y+.16*(grit.z-.5)+.36*(extra-.45));
    let pile=small*g.carpet.w;
    let velvet=vec3f(.024,.028,.008)+leafPigment(g.carpet.z)*(.115+.087*clump);
    layer.base=mix(layer.base,velvet*(.68+.36*clump+pile*(.76*(grit.y-.5)+rim*.73)),cushion);
    layer.normal=normalize(n+(grit-.5)*.74*pile*cushion);
    layer.rough=mix(rough,.84,cushion);
  }
  if(g.lichens.x>0.){
    let cell=uv/g.lichens.y;
    let stripe=fbm(cell+vec2f(clump,-clump)*2.);
    let cut=stripe+.19*clump+.083*(grit.x-.5)*small+.41*g.lichens.x-.92;
    let aa=.016+min(.19,footprint*.38/g.lichens.y);
    let cap=coat*smoothstep(-aa,aa,cut)*sat(g.lichens.x*4.);
    let chalk=1.-smoothstep(.0,aa+.024,abs(cut));
    let pigment=leafPigment(g.lichens.z)*.35+.027;
    layer.base=mix(layer.base,pigment*(.51+.41*stripe+.36*small*(grit.g-.5))+.11*chalk,cap);
    layer.rough=mix(layer.rough,.89,cap);
  }
  if(g.spores.x>0.){
    let spores=fbm(uv*5.43-clump*.85)+.31*moisture+.22*small*(grit.r-.5);
    let stain=coat*smoothstep(.89,1.1,spores+.47*g.spores.x)*sat(4.*g.spores.x);
    let fuzz=g.spores.z*(.085*rim+.052*small*grit.y);
    layer.base=mix(layer.base,layer.base*.12+(.027+fuzz)*leafPigment(g.spores.y),stain);
    layer.rough=mix(layer.rough,.73,stain);
  }
  if(g.spores.w>0.){
    let field=uv/g.hypha.x;
    let warp=field+vec2f(clump,.5*noise(field*.44))*1.86;
    let branch=abs(fbm(warp)-.5);
    let filaments=abs(noise(warp*3.6)+.48*branch-.58);
    let band=clamp(footprint/g.hypha.x,.001,.22);
    let vein=(1.-smoothstep(.002,.017+band,branch))*.017/(.017+band);
    let fiber=(1.-smoothstep(.006,.043+band*2.,filaments))*(1.-smoothstep(.022,.113,branch))*.043/(.043+band*2.);
    let mycelium=coat*sat(3.*g.spores.w)*sat(vein+.8*fiber)*smoothstep(.45,.7,clump+.14*moisture+.56*(g.spores.w-.59));
    let glow=leafPigment(g.hypha.z);
    layer.base=mix(layer.base,vec3f(.38,.32,.23)+glow*.23,mycelium);
    layer.glow=glow*g.hypha.y*mycelium*(.28+.46*grit.z);
  }
  return layer;
}

// Sample in world space in both the rock and scan passes. The field is
// shared with the reflection. Surface moisture still gates each fragment.
@group(0) @binding(11) var wetField:texture_2d<f32>;
struct WetCoat {
  base:vec3f,
  rough:f32,
  glow:vec3f,
  height:f32,
}
fn wetCoat(p:vec3f,face:vec3f,wet:f32,footprint:f32,wall:bool,broad:f32,fine:f32,c:vec3f,rough:f32)->WetCoat{
  var coat=WetCoat(c,rough,vec3f(0.),0.);
  let mask=select(g.wetMask.x,g.wetMask.y,wall);
  let floor=max(0.,g.wetPattern.z-.12);
  let damp=smoothstep(floor,min(1.,g.wetPattern.z+.12),wet);
  let edge=.06+.08*g.wetPattern.w;
  let level=smoothstep(-.28,.1,p.y)*(1.-smoothstep(g.wetPattern.w-edge,g.wetPattern.w+edge,p.y));
  let span=footprint*g.wetPattern.y/g.wetPigments.z;
  let strength=mask*g.wetPattern.x*damp*level*(1.-smoothstep(2.,5.,span));
  if(strength<=0.){return coat;}

  // Cross-fade projections on convex faces. Vary the film slightly with
  // the underlying rock to leave the cells lodged in its pits.
  let q=(p+vec3f(.058*(broad-.5),.024*(fine-.5),0.))*g.wetPattern.y;
  let w=face*face;
  let weights=w*w/(dot(w,w)+.000001);
  let a=textureSampleLevel(wetField,linear,q.zy+vec2f(.19,.61),0.).yz;
  let b=textureSampleLevel(wetField,linear,q.xz+vec2f(.5,.5+1.7*g.wetPattern.y),0.).yz;
  let d=textureSampleLevel(wetField,linear,q.xy+vec2f(.5,.17),0.).yz;
  let cells=weights.x*a+weights.y*b+weights.z*d;

  let v=cells.x;
  let aa=.008+min(.09,span*.038);
  let fill=smoothstep(.09-aa,.16+aa,v);
  let rim=(1.-smoothstep(.003,.042+aa,abs(v-.162)))*.056/(.048+aa);
  let vein=(1.-smoothstep(.002,.024+aa,abs(v-.314)))*.04/(.032+aa);
  let contours=sat(rim+vein+.08*fill);
  let opacity=strength*mix(fill,contours,g.wetMask.z);
  let ink=mix(leafPigment(g.wetPigments.x),leafPigment(g.wetPigments.y),sat(rim+.17*vein));
  let texture=.5+.6*fine+.28*broad;
  coat.base=mix(c,c*.16+(ink*.38+.017)*texture,opacity);
  coat.rough=mix(rough,.23+.14*rim,opacity);
  coat.glow=ink*opacity*g.wetMask.w*texture*(.23+.25*rim+.5*cells.y);
  coat.height=g.wetPigments.w*opacity*smoothstep(.03,.38,v)*(1.-smoothstep(.9,3.,span));
  return coat;
}

// Recover the surface gradient from the same filtered height in both
// camera passes. Evaluate all derivatives before masking out a dry pixel.
// Bound the slope across silhouettes, tiny triangles and grazing angles.
fn wetNormal(p:vec3f,n:vec3f,h:f32)->vec3f{
  let dx=dpdx(p);
  let dy=dpdy(p);
  let slope=vec2f(dpdx(h),dpdy(h));
  if(h<=0.){return n;}
  let x=cross(dy,n);
  let y=cross(n,dx);
  let det=dot(dx,x);
  let gradient=x*slope.x+y*slope.y;
  let scale=max(max(abs(det),length(gradient)*3.),1e-9);
  return normalize(n-gradient*(sign(det)/scale));
}
`;var tt=`// Two array layers prevent the scanned blade from mixing into the
// tileable bract relief at coarse mips. g.living.w gates availability.
@group(1) @binding(15) var fanMaps:texture_2d_array<f32>;

fn fanLocal(code:u32)->vec3f{
  let t=f32(code>>18u)/24.;
  let side=f32((code>>16u)&3u)-1.;
  // The same envelope as bankBlades. Interpolate physical width, rather
  // than stretching a vein all the way across a triangular end section.
  let w=min(1.,.092*(1.-t)+1.07*sin(PI*t));
  let seed=hash(f32(code&64543u)*.827);
  return vec3f(t,side*w,seed);
}

// The short leaves between bracts store one station bit in each of
// the Y and Z offsets. The X parity is the side of the midrib.
fn sugarLocal(code:u32)->vec3f{
  let t=((code>>6u)&2u)+(code&1u);
  let edge=select(-1.,1.,(code&16384u)!=0u);
  return vec3f(f32(t)/3.,select(edge,0.,t==0u||t==3u),2.37);
}

fn fanUV(leaf:vec3f,lod:f32)->vec2f{
  let mirror=select(-1.,1.,leaf.z>=.5);
  let u=leaf.x+.29*(fract(leaf.z)-.5)*leaf.x*(1.-leaf.x);
  let pad=exp2(lod)*vec2f(.5/1024.,.5/256.);
  return clamp(vec2f(u,.5+.5*mirror*leaf.y),pad,1.-pad);
}

fn fanLod(dx:vec2f,dy:vec2f,pixel:f32)->f32{
  let extent=vec2f(1024.,128.);
  let footprint=max(length(dx*extent),length(dy*extent))*pixel;
  return clamp(log2(max(.001,footprint))-.26,0.,7.);
}

fn fanThreshold(lod:f32)->f32{
  // Keep the thin tips as their coverage is averaged into background.
  return .47-.29*smoothstep(4.3,7.,lod);
}

fn fanNormal(code:u32,t:f32)->vec3f{
  let arm=hempAxis(code);
  let bow=.6+.32*arm.x*arm.y;
  let slope=(f32(code&31u)-16.)/15.+bow*(1.-2.*t);
  let roll=dot(arm,vec2f(.38,-.23))*t/g.hemp.x;
  let tilt=(arm*slope+vec2f(-arm.y,arm.x)*roll)*g.grove.x/g.grove.y;
  return normalize(vec3f(-tilt.x,1.,-tilt.y));
}

struct FanSurface {
  n:vec3f,
  pigment:vec3f,
  rough:f32,
  translucence:f32,
}

fn fanSurface(leaf:vec3f,scan:vec4f,normal:vec3f,across:vec3f,face:vec3f,view:vec3f,wet:f32,lod:f32)->FanSurface{
  let t=leaf.x;
  let w=leaf.y;
  let mirror=select(-1.,1.,leaf.z>=.5);
  let skyward=select(-face,face,dot(normal,face)>0.);
  let blade=normalize(mix(normal,skyward,.16));
  let along=cross(blade,across);
  let thickness=.024+.022*(1.-t);
  let softness=min(.26,exp2(lod)/210.);
  let rib=(1.-smoothstep(.004,thickness+softness,abs(w)))*thickness/(thickness+.47*softness);
  let vein=max(rib,smoothstep(.55,.91,scan.x));
  let fold=clamp(w*7.,-1.,1.)*(.21+.16*fract(leaf.z))*(1.-.56*t*t);
  let ripple=(scan.yz-.5)*vec2f(1.24,1.36);
  let wax=normalize(blade+across*(fold+mirror*ripple.y)+along*ripple.x);
  let above=dot(wax,view)>0.;
  let n=select(-wax,wax,above);
  let fresh=sat(.31+.22*t+(fract(leaf.z)-.5)*g.living.z*1.69);
  var pigment=mix(vec3f(.012,.091,.021),vec3f(.119,.244,.025),fresh);
  let filtered=smoothstep(3.,6.,lod);
  let juice=(1.+(scan.x-.48)*1.93+.29*vein)*(.71+.29*smoothstep(.012,.34,t));
  pigment*=juice*(1.+.17*t+.23*abs(w));
  pigment+=vec3f(.119,.096,.019)*vein;
  pigment*=.96+.047*sin(t*17.+11.*fract(leaf.z));
  pigment*=select(vec3f(1.22,1.14,1.32),vec3f(1.),above);
  let rough=.48-.21*wet+.12*filtered+.08*vein;
  // The thin tissue between ribs and the serrated margins transmit
  // more sunlight. Keep the pale central vein dense when backlit.
  let tissue=(1.13-.83*vein)*(.68+.49*t+.23*abs(w));
  return FanSurface(n,pigment,rough,tissue);
}

// Depth-only pass with the leaf sheet in the regular scan texture slot.
// Other vertices in this batch, including flower hairs, remain opaque.
struct HempLight {
  @builtin(position) pos:vec4f,
  @location(0) leaf:vec3f,
}
@vertex fn hempSun(v:Geometry)->HempLight {
  var ignore=0.;
  var leaf=vec3f(0.,0.,-1.);
  if(floor(v.kind.x)==10.){
    let code=u32(v.kind.y);
    if(code<8388608u && ((code>>16u)&3u)!=3u){leaf=fanLocal(code);}
    if((code>>21u)==7u){leaf=sugarLocal(code);}
  }
  return HempLight(g.light*vec4f(displace(v,&ignore),1.),leaf);
}
@fragment fn fanCutout(v:HempLight){
  let lod=fanLod(dpdx(v.leaf.xy),dpdy(v.leaf.xy),1.);
  if(v.leaf.z>=0.){
    let coverage=textureSampleLevel(rockMaps,linear,fanUV(v.leaf,lod),0,lod).a;
    if(coverage<fanThreshold(lod)){discard;}
  }
}

// Project in the original shoot space. Blend over a rounded normal
// biased toward each fold to keep the fine threads continuous.
// Keep the coarsest mode to a single tap on the dominant projection.
fn bractTile(p:vec3f,sheet:vec3f,pixel:f32)->vec3f{
  let weights=sheet*sheet;
  let w=weights/max(dot(weights,vec3f(1.)),1.e-24);
  let footprint=pixel/(.25+.75*g.hemp.y);
  let lod=clamp(log2(max(.01,2370.*footprint))-.32,0.,8.);
  let uv=vec2f(2.47,9.88);
  if(g.post.w==0.){
    let side=select(p.xy,p.zy,w.x>w.z);
    let coords=select(side,p.xz,w.y>max(w.x,w.z));
    return textureSampleLevel(fanMaps,linear,coords*uv,1,lod).rgb;
  }
  let x=textureSampleLevel(fanMaps,linear,p.zy*uv,1,lod).rgb;
  let y=textureSampleLevel(fanMaps,linear,p.xz*uv,1,lod).rgb;
  let z=textureSampleLevel(fanMaps,linear,p.xy*uv,1,lod).rgb;
  let relief=x*w.x+y*w.y+z*w.z;
  // The same tiny round heads gradually integrate into a satin bloom
  // as soon as their diameter approaches the pixel footprint.
  let visible=1.-smoothstep(.00046,.0028,footprint);
  if(visible==0.||g.hemp.z==0.){return relief;}
  let pearls=smoothstep(.61,.91,bractGrain(p*1140.));
  return vec3f(relief.rg,mix(relief.b,.65*relief.b+.46*pearls,visible));
}

fn bloomPigment(skin:vec3f,variation:f32)->vec4f{
  let ripe=smoothstep(.11,.95,g.hemp.y);
  let dark=vec3f(.027,.072,.013)*g.hempTone.rgb;
  let light=vec3f(.145,.286,.049)*g.hempTone.rgb;
  let violet=sat(1.51*g.hempTone.w*ripe)*(1.-smoothstep(.37,.77,variation));
  let purple=mix(vec3f(.042,.009,.051),vec3f(.23,.062,.208),skin.r);
  let bract=mix(mix(dark,light,skin.r),purple,violet);
  let gold=mix(vec3f(.64,.53,.28),vec3f(1.,.23,.015),ripe);
  let silk=mix(bract,gold,sat(g.hemp.w*1.45*skin.g));
  let dew=g.hemp.z*(.31+.69*ripe);
  let resin=sat(dew*(.013+.041*skin.r+skin.b*(.36+.72*skin.b)));
  let flesh=mix(silk,vec3f(.76,.82,.68),resin);
  return vec4f(flesh*(.66+.52*skin.r+.21*variation),resin);
}
`;var at=`// Mangroves and palm roots. See tree-roots.ts for the packed vertex:
// v.n is the foot of the tree, kind.x its part and number with the bark
// coordinates under the binary point, kind.y a code.
struct Rooted {
  @builtin(position) pos:vec4f,
  @location(0) world:vec3f,
  @location(1) normal:vec3f,
  @location(2) local:vec3f,
  @location(3) uv:vec3f,
  @location(4) @interpolate(flat) id:u32,
  @location(5) motion:f32,
}
// The palm trunk of floraVS, a little thicker so that it covers the plain
// one. v.p holds an angle, the place along the trunk and the extra radius.
fn trunkPoint(v:Geometry,tree:u32)->vec3f{
  let root=g.roots[tree];
  let seed=13.71*f32(tree)+.7;
  let h=(2.8+1.7*hash(seed))*g.wild.y;
  let time=g.eye.w*g.frond.w;
  let gust=(sin(time*1.85+seed)+.47*sin(4.3*time+root.z))*g.forest.w*g.frond.z;
  let t=v.p.y;
  let radius=g.trunk.x*(.146*(1.-g.trunk.y*t)+.084*exp(-12.*t))*(1.025+.054*g.trunk.w)+v.p.z;
  var p=root.xyz+vec3f(-root.w*h*g.wild.z*(t-.65*g.trunk.z*t*(1.-t))+.07*gust*t*t,h*t,.31*sin(4.*t+seed)*t);
  p+=vec3f(cos(v.p.x),0.,sin(v.p.x))*radius;
  return p+fanVelocity(p)*.0106*t;
}
fn treePoint(v:Geometry,speed:ptr<function,f32>)->vec3f{
  let id=u32(v.kind.x);
  let tree=f32(id&63u);
  let code=u32(v.kind.y);
  let flex=f32(code&63u)/63.;
  // Palm roots grow in with their own trunk, seeded as in floraVS.
  let grown=plantProgress(v.n,13.71*tree+.7);
  if(grown<=0.){return vec3f(0.,-80.,0.);}
  var p=v.p;
  if((id>>6u)==3u){p=trunkPoint(v,id&63u);}
  p=v.n+(p-v.n)*grown;
  if(flex>0.){
    let sample=windSample(p,flex,tree*1.7);
    p+=sample.xyz;
    *speed=sample.w;
  }
  return warp(p);
}
@vertex fn treeSun(v:Geometry)->@builtin(position) vec4f{var ignore=0.;return g.light*vec4f(treePoint(v,&ignore),1.);}
@vertex fn treeVS(v:Geometry)->Rooted{
  var speed=0.;
  let p=treePoint(v,&speed);
  let code=u32(v.kind.y);
  let id=u32(v.kind.x);
  let normal=shootNormal(vec2f(f32((code>>12u)&63u),f32(code>>18u))/63.);
  let aux=(code>>6u)&63u;
  let bark=u32(fract(v.kind.x)*65536.+.5);
  var uv=vec3f(f32(aux)/63.,f32(bark&63u)/63.,f32(bark>>6u)*.004);
  var local=v.p-v.n;
  if((id>>6u)==1u){uv=vec3f(f32(aux&15u)/15.,f32(aux>>4u)-1.,fract(v.kind.x));}
  if((id>>6u)==3u){
    uv=vec3f(f32(aux)/63.,v.p.x/(2.*PI),v.p.y*(2.8+1.7*hash(13.71*f32(id&63u)+.7))*g.wild.y);
    local=p-v.n;
  }
  return Rooted(clip(p),p,normal,local,uv,id,speed);
}
// Value noise around a tube. The last stretch fades into the next turn, so
// the bark closes on itself.
fn ringNoise(a:f32,turns:f32,y:f32)->f32{
  let n=noise(vec2f(a*turns,y));
  if(a<.86){return n;}
  return mix(n,noise(vec2f((a-1.)*turns,y)),smoothstep(.86,1.,a));
}
struct Bark{height:f32,crack:f32,flake:f32,pore:f32}
// Fissures open along the wood where stretched noise runs low. Three scales
// break their edges, so no crack is a drawn line.
fn fissure(a:f32,turns:f32,y:f32,width:f32)->f32{
  let n=.62*ringNoise(a,turns,y)+.25*ringNoise(a,turns*2.3,y*3.1+7.)+.13*ringNoise(a,turns*4.9,y*9.7+3.);
  return 1.-smoothstep(width-.1,width+.05,n);
}
// Mangrove bark: thin plates that lift and break off, long fissures, short
// cross cracks and scattered corky pores.
fn mangroveBark(a:f32,s:f32,seed:f32)->Bark{
  let y=s+seed*3.7;
  let bend=ringNoise(a,5.,y*9.)-.5;
  let fine=.55*ringNoise(a,33.,y*170.)+.45*ringNoise(a,71.,y*390.);
  let scale=.5*ringNoise(a,7.,y*21.+1.7*bend)+.28*ringNoise(a,17.,y*52.+3.)+.22*fine;
  let layer=scale*5.4;
  let flake=(floor(layer)+smoothstep(0.,.3,fract(layer)))/5.4;
  let long=fissure(a,19.,y*7.+1.4*bend,.36);
  let cross1=fissure(a,4.,y*64.+2.*bend,.31);
  let crack=max(long,.75*cross1);
  let q=vec2f(a*11.,y*31.+.5*bend);
  let id=vec2f(floor(q.x)%11.,floor(q.y));
  let dice=hash(id.x*7.13+id.y*1.37+3.);
  let size=.5+.5*fract(dice*23.);
  let d=(fract(q)-vec2f(.3+.4*fract(dice*11.),.3+.4*fract(dice*7.)))/(vec2f(.27,.12)*size);
  let pore=(1.-smoothstep(.2,1.1,length(d)+.7*(fine-.5)))*smoothstep(.66,.74,dice);
  return Bark(.62*flake+.46*(fine-.5)+.12-.6*crack+.26*pore,crack,flake,pore);
}
// Palm trunk: worn leaf scars, split fibers and weathered checks.
fn trunkBark(a:f32,s:f32,seed:f32,foot:f32)->Bark{
  let y=s+seed*2.3;
  let wave=ringNoise(a,4.,y*3.)-.5;
  let rag=ringNoise(a,37.,y*19.)-.5;
  let phase=y*10.3+.5*wave+.13*rag+.5*(noise(vec2f(y*4.,seed*31.))-.5);
  let ring=fract(phase);
  // Each scar stands proud at its lower edge and wears away above it.
  let worn=.35+.65*smoothstep(.25,.7,ringNoise(a,6.,y*8.+50.));
  let scar=(1.-foot)*worn*(smoothstep(.0,.16,ring)*(1.-.8*smoothstep(.16,1.,ring))-.4);
  let fiber=.42*ringNoise(a,53.,y*7.+3.*wave)+.33*ringNoise(a,121.,y*19.)+.25*ringNoise(a,83.,y*140.);
  let check=fissure(a,31.,y*3.4+wave,.35);
  let chip=fissure(a,12.,y*39.+rag,.29);
  let groove=(1.-foot)*worn*(1.-smoothstep(.0,.13,ring+.1*rag));
  return Bark(.6*scar+.75*(fiber-.5)+.45-.5*check-.25*chip,max(.8*max(check,.6*chip),.62*groove),fiber,chip);
}
fn strandBark(a:f32,s:f32,seed:f32)->Bark{
  let fiber=ringNoise(a,9.,s*17.+seed*5.);
  let knot=smoothstep(.62,.8,ringNoise(a,2.,s*46.+seed));
  return Bark(.6*fiber+.4*knot,1.-smoothstep(.0,.3,fiber),fiber,knot);
}
fn barkAt(part:u32,uv:vec3f,a:f32,s:f32,seed:f32)->Bark{
  if(part==0u){return mangroveBark(a,s,seed);}
  if(part==3u){return trunkBark(a,s,seed,uv.x);}
  return strandBark(a,s,seed);
}
@fragment fn treeFS(v:Rooted)->ZonePixel{
  let p=v.world;
  let part=v.id>>6u;
  let dx=dpdx(p);
  let dy=dpdy(p);
  let da=vec2f(dpdx(v.uv.y),dpdy(v.uv.y));
  let ds=vec2f(dpdx(v.uv.z),dpdy(v.uv.z));
  let sheet=cross(dx,dy);
  let footprint=max(length(dx),length(dy))*g.sampling.x;
  // The shorter pixel edge is the same on every side of a tube, so the
  // bark does not change strength where two flat sides meet.
  let fine=min(length(dx),length(dy))*g.sampling.x;
  if(g.detail.z>0. && p.y<poolStage()){discard;}
  let view=normalize(scenePoint(g.eye.xyz)-p);
  let facet=sheet*inverseSqrt(max(1e-20,dot(sheet,sheet)));
  let face=select(facet,-facet,dot(facet,view)<0.);
  let leaf=part==1u;
  var n=normalize(v.normal);
  let above=dot(n,face)>0.;
  let moisture=waterField(p.xz);
  let rain=g.fx.x*max(g.weather.z*.83,.8*moisture.w*(1.-smoothstep(.4,2.2,p.y)));
  var wet=rain;
  var color=vec3f(0.);
  var rough=.8;
  var film=0.;
  var shade=1.;
  var gloss=.42;
  let height=p.y-poolStage();
  if(leaf){
    n=select(-n,n,above);
    let t=v.uv.x;
    let w=abs(v.uv.y);
    let seed=v.uv.z;
    let clear=1.-smoothstep(.002,.016,footprint);
    let young=sat(.25+.75*seed+.3*(noise(p.xz*2.1+v.uv.z*9.)-.5));
    color=mix(vec3f(.018,.066,.014),vec3f(.098,.182,.024),young);
    // A leaf about to drop turns yellow. One in eight is enough.
    color=mix(color,vec3f(.42,.31,.035),step(.8,seed)*.62);
    let rib=(1.-smoothstep(.03,.16,w))*(1.-.6*t);
    color*=1.+clear*(.55*rib+.12*w)-.12*(1.-t);
    color=select(color*vec3f(1.35,1.24,1.05)+vec3f(.012,.014,.004),color,above);
    rough=.34-.12*wet;
    shade=mix(.62,1.,sat(.35+.65*t));
  }else{
    let seed=f32(v.id&63u)*.37;
    let a=v.uv.y;
    let s=v.uv.z;
    let reach=select(vec2f(.0022,.012),vec2f(.003,.017),part==3u);
    let clear=(1.-smoothstep(reach.x,reach.y,fine))*smoothstep(.0,.3,dot(n,view));
    let bark=barkAt(part,v.uv,a,s,seed);
    if(clear>.01){
      // Tilt the normal by the slope of the bark, measured along the
      // tube's own coordinates.
      let r1=cross(dy,n);
      let r2=cross(n,dx);
      let det=dot(dx,r1);
      let scale=sign(det)/max(1e-12,abs(det));
      let toA=(r1*da.x+r2*da.y)*scale;
      let toS=(r1*ds.x+r2*ds.y)*scale;
      let ha=barkAt(part,v.uv,a+.005,s,seed).height-bark.height;
      let hs=barkAt(part,v.uv,a,s+.0014,seed).height-bark.height;
      let depth=select(select(.0021,.0011,part==2u),.0052,part==3u);
      var tilt=depth*(toA*ha/.005+toS*hs/.0014);
      tilt*=min(1.,1.5/max(1e-4,length(tilt)));
      n=normalize(n-clear*tilt);
    }
    let blotch=noise(p.xz*5.3+p.y*3.1+seed*9.);
    let patchy=noise(vec2f(p.x+p.z,p.y)*13.+seed*17.);
    let relief=mix(.5,bark.height,clear);
    if(part==0u){
      // Weathered grey plates over a red-brown inner bark.
      let old=mix(vec3f(.142,.112,.086),vec3f(.31,.274,.23),sat(.15+.9*relief+.5*(blotch-.5)));
      let fresh=vec3f(.205,.098,.055);
      color=mix(old,fresh*(.7+.6*patchy),clear*.42*(1.-smoothstep(.2,.42,bark.flake)));
      color=mix(color,fresh,.3*v.uv.x);
      color=mix(color,vec3f(.4,.35,.275),clear*.4*bark.pore);
      color*=1.-.6*clear*bark.crack;
      // Pale crustose lichen on the dry wood.
      color=mix(color,vec3f(.3,.325,.265),.42*smoothstep(.66,.8,patchy)*smoothstep(.35,.7,height));
    }else if(part==3u){
      let warm=mix(vec3f(.135,.086,.046),vec3f(.29,.198,.112),sat(.1+.8*relief+.6*(blotch-.4)));
      color=mix(warm,vec3f(.22,.2,.17),.4*smoothstep(.5,.75,patchy));
      color*=1.-.56*clear*bark.crack;
      color=mix(color,color*vec3f(.86,.72,.62),v.uv.x);
    }else{
      // Palm roots start as dull straw and redden toward the living tip.
      color=mix(vec3f(.118,.075,.043),vec3f(.225,.152,.09),relief);
      color=mix(color,vec3f(.2,.079,.043),.65*smoothstep(.35,.95,v.uv.x));
      color*=1.-.4*clear*bark.crack;
    }
    shade=mix(1.,.58+.62*sat(relief),clear);
    // Moss settles on upper sides and in the cracks, thickest near the water.
    let damp=1.-smoothstep(.1,select(.75,1.1,part==3u),height+.35*(blotch-.5));
    let moss=select(1.,.35,part==2u)*sat(damp*(.45+.6*n.y)+.25*clear*bark.crack*damp)*smoothstep(.3,.58,.6*patchy+.4*blotch);
    color=mix(color,mix(vec3f(.036,.058,.012),vec3f(.115,.15,.034),sat(relief+.4*(patchy-.5))),.82*moss);
    let grain=patchy;
    let fiber=mix(.5,bark.flake,clear);
    // Three bands meet at the water: a fresh film that rides the waves,
    // a dark tide mark above it, and a green coat of algae underneath.
    let wave=moisture.x*g.waves.x;
    let wick=.045+.09*blotch+.03*fiber+.05*sat(moisture.y*.5)*g.waves.x;
    let liquid=openWater();
    film=g.fx.x*liquid*(1.-smoothstep(wick,wick+.045+2.*footprint,height-wave));
    let tide=liquid*(1.-smoothstep(.13+.13*blotch,.3+.17*grain,height));
    color=mix(color,color*vec3f(.53,.51,.43),.8*tide);
    let coat=liquid*(1.-smoothstep(-.03,.12+.1*blotch,height))*smoothstep(.22,.7,.6*blotch+.55*grain);
    color=mix(color,vec3f(.034,.055,.016)*(.7+.8*fiber),.72*coat);
    wet=max(max(wet,film),.35*tide*g.fx.x);
    color*=1.-.27*film;
    // Wet bark glints on its ridges. Dry bark hardly shines at all.
    rough=mix(.96,.34,sat(wet));
    gloss=mix(.1,.2+.4*sat(relief),sat(wet))*(1.-.8*moss);
    // Clear shallow water throws moving light on the wood.
    if(height<0.){
      let flow=p.xz*3.+g.eye.w*.39;
      let caustic=abs(fbm(flow)+fbm(flow.yx*1.2-g.eye.w*.6)-1.);
      color*=1.+g.river.y*2.6*exp(-caustic*30.);
    }
  }
  if(g.style.x==FANTASY){color=patina(color,p,n,true);}
  if(g.style.x==GUILD){n=normalize(mix(n,face,g.guild.x));color=guildPaint(color,p,true);}
  let snow=unmelted(p)*g.ice.z*smoothstep(.45,.9,n.y+.2*noise(p.xz*9.))*smoothstep(-.01,.2,height);
  color=mix(color,vec3f(.79,.89,1.),snow);
  rough=clamp(rough+g.finish.w,.06,1.);
  let variance=(dot(dpdx(n),dpdx(n))+dot(dpdy(n),dpdy(n)))*g.sampling.x*g.sampling.x;
  rough=sqrt(rough*rough+min(.12,variance*.14));
  let l=shadow(p+n*mix(.019,.006,g.stability.w));
  let rim=pow(1.-sat(dot(n,view)),3.);
  let sky=select(g.ambient.x*skyTint()*(.22+.17*n.y)+vec3f(.011,.026,.028),skyTint()*(.3+.16*n.y),leaf);
  let sun=sat(dot(n,g.sun.xyz));
  var lit=color*shade*(sky+lightColor()*l*.36*sun)+rim*skyTint()*.012*shade;
  lit+=lightColor()*l*ggx(n,view,rough,.04)*gloss;
  if(leaf){
    // Thin leaves pass some light on to those behind them.
    let through=mix(.22,1.,l);
    lit+=color*lightColor()*through*(leafGlint(n,view)+.07*sat(-dot(n,g.sun.xyz)))*(1.-snow);
  }else{
    let bounce=max(0.,dot(n,normalize(vec3f(-.4,.9,.2))));
    lit+=color*shade*lightColor()*bounce*.09;
    let dir=reflect(-view,n);
    lit+=environment(dir,rough)*max(0.,dir.y+.3)*schlick(.04,sat(dot(view,n)))*gloss*sat(wet);
  }
  if(g.style.w==2.){lit*=.34;}
  if(finishShare(5.)>0.){lit+=lavaBounce(p,n,view,color,rough)*finishShare(5.);}
  if(g.style.w==12.){lit+=sluiceLight(p,n,view,color,rough,false);}
  lit+=rig(p,n,view,color,rough)+strike(p,n,view,color)+fireLight(p,n,view,color,rough);
  if(part==3u && g.neonPalm.x>0.){
    // The same silhouette and cross lines as the plain palm trunk.
    let t=v.uv.z/max(.1,(2.8+1.7*hash(13.71*f32(v.id&63u)+.7))*g.wild.y);
    let width=g.neonPalm.w;
    let thread=wireStroke(t*g.frond.y,length(ds)*g.frond.y/3.6,.5*width)*g.neonPalm.z;
    let line=sat(1.4-3.9*abs(dot(v.normal,view))/width)+.32*thread;
    lit=luminous(lit,phosphor(g.neonPalm.y),.62*sat(line),g.neonPalm.x);
  }
  if(modelView()){lit=modelSurface(p,n,view,color,lit,vec3f(1.));}
  return gradeSample(vec4f(atmospheric(p,gradeTarget(lit,g.plantGrade)),select(113.,114.,leaf)),
    Z_PLANTS,p.y,wet,v.motion,v.pos.xy);
}
`;var lt=`// Three terrain rings beyond the near geometry. Project the ray onto each
// cylinder in world space so a moving camera separates the layers and the
// reflected pass sees the same horizon. The input is a unit direction.
struct DistantSample { rgb:vec3f, sky:f32, gate:f32 }
fn distantTerrain(dir:vec3f,background:vec3f,pixel:vec2f)->DistantSample {
  var gate=postGate(24.,0.,0.);
  let style=g.ranges.x;
  if(style<.5 || dir.y>.87){return DistantSample(background,1.,gate);}
  let h=max(.001,length(dir.xz));
  let ground=dir.xz/h;
  let eye=scenePoint(g.eye.xyz);
  let rot=vec2f(cos(g.ridge.y),sin(g.ridge.y));
  let turn=mat2x2f(rot,vec2f(-rot.y,rot.x));
  let sun=normalize(g.sun.xz+vec2f(.0001));
  let light=lightColor();
  let haze=skyTint();
  let sunward=pow(sat(dot(ground,sun)),5.);
  let edge=clamp(1.55/g.screen.y,.0004,.006);
  var view=background;
  var sky=1.;
  for(var layer=2;layer>=0;layer--){
    let f=f32(layer);
    let radius=(46.+f*(50.+42.*f))*g.ranges.w;
    let distance=max(8.,radius-dot(eye.xz,ground));
    let bearing=turn*normalize(eye.xz+ground*distance+vec2f(.001));
    let x=vec2f(19.+f*38.,128.+f*19.)+bearing*(3.86+f*.7);
    let y=(eye.y-2.)/distance+dir.y/h;
    let slopeScale=g.ridge.x;
    let ridge=noise(x);
    let ridge2=noise(x*2.16+.84);
    let rib=noise(x*6.51+2.1);
    let crag=noise(x*18.+2.42);
    let grain=noise(x*56.3);
    let erosion=((rib-.5)*.083+(crag-.5)*.024+(grain-.5)*.009)*slopeScale;
    let valley=1.-smoothstep(.24,.76,ridge);
    var top=.11+.34*ridge+.09*ridge2+erosion;
    var albedo=vec3f(.095,.163,.091);
    switch i32(style) {
      case 1:{
        top=.09+.21*ridge+.055*ridge2+erosion*.5+.011*noise(x*170.);
        albedo=vec3f(.037,.105,.055);
      }
      case 2:{
        top=.15+.45*(1.-abs(ridge*2.-1.))+.21*ridge2+erosion;
        albedo=vec3f(.132,.156,.165);
      }
      case 3:{
        let plateau=smoothstep(.32,.61,ridge+.11*(ridge2-.5));
        top=.068+.13*smoothstep(.11,.31,ridge)+.29*plateau+.032*ridge2+erosion*.51;
        albedo=vec3f(.42,.143,.066);
      }
      case 4:{
        top=.052+.23*ridge+.045*ridge2+erosion*.09;
        albedo=vec3f(.68,.38,.146);
      }
      case 5:{
        top=.08+.52*sqrt(smoothstep(.44,.92,.74*ridge+.52*ridge2))+.07*rib+erosion;
        albedo=vec3f(.065,.144,.079);
      }
      default:{
        top=.21+.48*(1.-abs(2.*ridge-1.))+.22*ridge2+erosion*1.22;
        albedo=vec3f(.26,.31,.35);
      }
    }
    let height=g.ranges.y*select(.354,.49,style==1.||style==4.);
    top=(top-.067+.056*f)*height;
    let coverage=1.-smoothstep(top-edge,top+edge,y);
    if(coverage<=0.){continue;}
    let delta=top-y;
    let lightSide=dot(vec2f(-ground.y,ground.x),sun);
    // Follow the aspect of a slope down from the skyline. Project a
    // 2-D face at this bearing so fine detail also changes with elevation.
    let local=mat2x2f(bearing,vec2f(-bearing.y,bearing.x));
    let cut=x+local*vec2f(y*5.8,.85*y+.31*delta);
    let facets=noise(cut*3.53+f);
    let slope=cut*6.84+vec2f(.68,1.2)*facets;
    let bands=noise(slope);
    let edgeLight=noise(slope+local*vec2f(.13,.34));
    let cracks=noise(slope*3.22+bands*.52);
    let weather=noise(slope*7.61+vec2f(cracks,facets));
    let sunMask=sat(.48+(bands-edgeLight)*lightSide*2.73+.59*(facets-.5)+.53*(cracks-.5)-1.17*delta);
    if(style==3.){
      let strata=sin(174.*y+ridge*3.1+.8*bands);
      albedo*=.89+.14*strata+.07*sin(53.*y);
    }
    if(style==6.||style==2.){
      let cap=smoothstep(.31,.52,y/height+.12*facets+.19*(cracks-.5)-.62*delta);
      albedo=mix(albedo,vec3f(.79,.84,.91),cap*select(.36,1.,style==6.));
    }
    let details=clamp(.46+.19*facets+.28*bands+.34*cracks+.24*weather-.14*valley,.28,1.38);
    let groundLight=albedo*details*(haze*g.ambient.x*.58+light*(.021+.24*sunMask));
    let thickness=.14+.26*f+.64*sat(delta*2.3);
    let mist=1.-exp(-g.ranges.z*thickness*sqrt(g.ranges.w));
    let scattering=haze*.46+light*(.016+.052*sunward);
    let stone=gradeLayer(mix(groundLight,scattering,mist),Z_STONE,2.+y*distance,0.,0.,pixel);
    view=mix(view,stone,coverage);
    sky*=1.-coverage;
    gate=mix(gate,postGate(2.+y*distance,0.,0.),coverage);
  }
  return DistantSample(view,sky,gate);
}

// A porous mineral crust follows the last waterline and exposed fracture
// planes. Sample in world space so camera motion never slides the coating.
fn evaporite(p:vec3f,n:vec3f,eye:vec3f,pixel:f32)->vec4f {
  if(g.minerals.x<=0. || p.y<-.18 || p.y>g.minerals.z+.7){return vec4f(0.);}
  let uv=vec2f(p.x+.69*p.z,p.y-.32*p.z)/g.minerals.y;
  let fracture=fbm(uv*2.71);
  let line=p.y-g.minerals.z+.5*(fracture-.5);
  let crust=exp(-abs(line)*4.3)+.61*smoothstep(.2,.87,fracture);
  let coverage=g.minerals.x*smoothstep(-.18,.06,p.y)*(1.-smoothstep(.0,.55,line))*sat(crust*(.83+.34*n.y));
  let facets=noise(uv*167.);
  let resolved=1.-smoothstep(.0015,.017,pixel/g.minerals.y);
  let glint=pow(sat(dot(n,normalize(g.sun.xyz+eye))),19.)*smoothstep(.73,.95,facets);
  let salt=vec3f(.79,.75,.63)*(.58+.5*fracture+resolved*.24*(facets-.5));
  return vec4f(salt+glint*resolved*g.minerals.w,coverage);
}
`;var it=`// The off-camera image is a filtered radiance capture. Its alpha holds
// inverse distance. Follow the smooth lip first, then distort the reflected
// ray along moving filaments. Air pockets broaden and finally erase it.
@group(1) @binding(1) var sheetWorld:texture_cube<f32>;

fn sheetReflection(p:vec3f,skyRay:vec3f,wrinkle:vec3f,rough:f32,foam:f32,footprint:f32,fallback:vec3f)->vec3f {
  if(g.sheetMirror.w<=0. || g.detail.z>0.){return fallback;}
  let scatter=sat(foam*g.sheetFinish.z);
  let weight=g.sheetMirror.w*(1.-scatter)*(1.-.76*scatter);
  if(weight<.0005){return fallback;}
  let bend=(g.sheetFinish.y-1.)*(1.-smoothstep(.06,.58,footprint));
  let direction=normalize(skyRay+bend*wrinkle);
  let blur=sat(rough+.58*g.sheetFinish.x+.4*scatter);
  let cone=min(.23,.063*footprint+.021*scatter);
  let local=reflectedScene(sheetWorld,p-g.sheetMirror.xyz,direction,blur,cone);
  return mix(fallback,local*g.sheetFinish.w,weight);
}

// Coherent moving folds in a normalized falling coordinate. The normal
// acceleration stretches them into long streaks near the bottom. Displace
// before space warping so the reflected sheet follows the original.
fn currentFold(u:f32,t:f32,progress:f32,layer:f32,seed:f32)->vec3f{
 let xy=vec2f((u+seed)*4.13,progress*5.36+layer*1.76)/g.breakupFlow.w;
 let bulge=noise(xy+vec2f(0.,1.73))-.5;
 let trough=noise(vec2f(xy.y,xy.x)*vec2f(1.24,2.79)+2.4*bulge)-.5;
 let roll=sin(6.28*(xy.x*.29+bulge*.28)+xy.y*1.3)*.43;
 let toe=smoothstep(.25,.95,t);
 let choppy=(g.breakup.y*bulge+g.breakupFlow.x*roll*.47)*toe;
 let edge=(.7+1.81*abs(u))*trough*toe*g.breakup.z;
 let brink=g.brinkLight.x*(1.-smoothstep(.08,.36,t));
 let up=mix(.18*trough,.41*bulge,.42);
 return vec3f(.18*choppy+.21*edge,up*brink+.16*choppy,.37*choppy+.27*edge+.21*brink*trough);
}

// Snell refraction of the image behind the clear head. Distance through
// the sheet is bounded near grazing angles, then Beer attenuation takes
// over. Fade near the viewport edges where the off-screen scene is unknown.
fn transmittedSheet(p:vec3f,v:vec3f,n:vec3f,thickness:f32,fallback:vec3f,pigment:vec3f)->vec3f {
 if(g.brinkLight.z<=0.||g.detail.z>0.){return fallback;}
 let rayIn=refract(-v,select(n,-n,dot(n,v)<0.),1./max(1.001,g.fluid.w));
 let distance=thickness/max(.26,abs(dot(n,rayIn)));
 let screen=project(p+rayIn*distance*g.brinkLight.z);
 let edge=min(screen,1.-screen);
 let inside=smoothstep(.001,.029,min(edge.x,edge.y));
 let bg=textureSampleLevel(backdrop,linear,clamp(screen,vec2f(.001),vec2f(.999)),0.).rgb;
 let absorption=exp(-distance*g.tint.w*max(vec3f(.02),1.06-pigment));
 return mix(fallback,bg*absorption+pigment*(1.-absorption),inside);
}

// Liquid distance in metres and the fraction of background surviving
// bubble scattering. The surface film contributes even on a short chord.
// Extinction per metre is calibrated to the rendered sheet. Hand the
// clear path to the plume when the impact fan opens.
fn corePath(down:f32,chord:f32,voids:f32,air:f32,entrained:f32,lane:f32)->vec2f{
 let distance=chord*(1.-.55*voids);
 let extinction=1.06*air+2.38*entrained+13.7*voids;
 let gas=(.26*air+chord*extinction)*(.17+1.91*lane);
 return vec2f(distance,exp(-gas)*(1.-smoothstep(.73,.93,down)));
}

struct Cataract {color:vec3f,coverage:f32}
fn cataract(v:Ribbon,view:vec3f,old:vec3f,uv:vec2f,footprint:f32,visibility:f32,
            scattered:f32,clump:f32,air:f32,entrained:f32,section:vec2f,
            faceNormal:vec3f,speed:f32,thickness:f32,discharge:f32,pigment:vec3f)->Cataract{
 let down=v.coords.z;
 let upper=1.-smoothstep(.01,.64,down);
 let falling=smoothstep(.24,.93,down);
 let spray=g.cascade.w*min(1.3,g.fallMotion.y)*(1.-g.ice.x);
 let face=vec2f(uv.x*.51,uv.y*3.84)/g.breakupFlow.w;
 let turbulence=flowNoise(face+vec2f(clump,2.31*clump))-.5;
 let twist=g.breakupFlow.x*turbulence*(.34+1.73*down);
 let pocket=flowNoise(face*vec2f(.86,1.54)+vec2f(twist,twist*.57));
 let filament=thread((face+vec2f(twist,pocket*.33))*vec2f(11.36,2.41),footprint*4.83);
 let granules=thread((face+pocket*.53)*vec2f(26.,12.),footprint*14.);
 let bulge=.52*pocket+.28*filament+.2*clump;
 let flume=(bulge-.5)*g.breakup.y;
 let profile=(.43-filament)*g.breakup.w+.36*flume;
 // A rippling, cylindrical face follows the bend of the ballistic arc.
 let side=(filament-.5)*.67+(clump-.5)*.51+twist*.47;
 let normal=normalize(vec3f(side,.16+upper*upper+.28*turbulence, .39+down+.24*upper*bulge));
 // A low-frequency normal from the projected geometry rotates around a
 // curved or twisted brink. Fade tiny unresolved lobes into roughness.
 let geom=faceNormal*inverseSqrt(max(1e-16,dot(faceNormal,faceNormal)));
 let facet=select(-geom,geom,dot(geom,normal)>0.);
 let mip=smoothstep(.045,.54,footprint);
 let n=normalize(normal+facet*g.jetEdge.w*(.36+.63*upper)+
   vec3f(granules-.5,.23*(filament-.5),0.)*.43*(1.-mip));
 let f0=pow((g.fluid.w-1.)/(g.fluid.w+1.),2.);
 let fres=schlick(f0,sat(abs(dot(n,view))));
 let glint=ggx(n,view,.089+.21*entrained+.12*mip,f0)*lightColor()*visibility;
 let ray=reflect(-view,n);
 let roughness=.092+.27*entrained;
 let wrinkle=vec3f(side,.2*(filament-.5),.17*turbulence)*(.78+.16*falling);
 let bubbles=sat((.7*air+.49*entrained+.3*section.y)*(.34+.66*falling));
 var reflected=sheetReflection(v.world,ray,wrinkle,roughness,bubbles,footprint,environment(ray,roughness));
 if(g.sheetMirror.w>0. && g.detail.z==0.){
    let rimLight=fixtureReflection(v.world,ray,roughness+.23*g.sheetFinish.x);
    reflected+=rimLight*g.sheetMirror.w*(1.-bubbles*g.sheetFinish.z);
 }
 let film=max(.17,1.26+1.18*flume-down*.96);
 let core=min(.68,section.x)*(.39+.67*bulge);
 let nominal=mix(g.breakup.x*film,core*g.breakup.x/.118,g.jetSection.w);
 // A resolved main jet has two interfaces. Its optical depth follows
 // their separation, discounting part of the expanded bubble envelope.
 // Small discharges and films on the rocks retain the thin-film model.
 let volume=smoothstep(2.,6.,discharge)*smoothstep(.03,.22,thickness);
 let bulk=volume*openWater()*sat(1.6*g.jetSection.w)*(1.-clearJetAt(down));
 let resolved=select(0.,bulk,v.source.x<.5&&g.reveal.x!=1.);
 let chord=sectionChord(v.coords.x)*thickness*sqrt(g.breakup.x/.118);
 // Coarse pockets are carried into the impact fan. Smaller folds shear
 // along the lane clock, so the same roll acquires fine white threads.
 let phase=(v.coords.y+g.cascadePhase.x)/g.physics.z-g.cascadePhase.y;
 let ridge=waterRidge(v.source.y,phase);
 var run=.5;
 if(resolved>0.){
   let size=max(.62,sqrt(g.breakupFlow.w));
   let comb=vec2f(v.source.y*14.6*g.striae.x,phase*3.18)/size;
   let curl=vec2f(.72*ridge.y+.39*twist+.11*clump,.41*ridge.x+.13*pocket);
   run=thread(comb+curl,footprint*3.1/size);
 }
 let pockets=.55*(v.tongue-.5)+.32*ridge.x+.71*(run-.5)+.13*(filament-.5);
 let lane=smoothstep(-.24,.24,pockets*g.entrain.y*(1.-.78*mip));
 let optics=corePath(down,chord*(.89+.28*bulge),section.y,air,entrained,lane);
 // Only the two faces of the water volume enclose this full path.
 let sheet=select(0.,resolved,v.layer<.5);
 let d=mix(nominal,optics.x,sheet);
 let base=mix(pigment*skyTint()*.28,old,.49);
 var color=old;
 let clearFilm=upper*g.brinkLight.y*(1.04-air*.75);
 let strength=sat(mix(clearFilm,g.brinkLight.y*optics.y,sheet));
 if(upper>.001 || (sheet>0.&&strength>.005)){
    let clear=transmittedSheet(v.world,view,n,d,base,pigment);
    color=mix(color,mix(clear,reflected,fres),strength);
 }
 // Expose only clear paths through the sheet. The reflection and
 // aerated filaments still belong to this water, even at full reveal.
 if(g.reveal.x==1.){
    let w=zoneStrength(Z_SHEET,v.world.y,1.,speed)*(1.-.87*air);
    if(w>0.){
      let normal=select(n,-n,dot(n,view)<0.);
      let inRay=refract(-view,normal,1./max(1.001,g.fluid.w));
      let span=d/max(.26,abs(dot(normal,inRay)));
      let hit=project(v.world+inRay*span);
      let clear=partnerLight(windowUV(v.pos.xy),hit);
      let body=exp(-span*g.revealOptics.x*g.tint.w*max(vec3f(.02),1.06-pigment));
      color=mix(color,mix(mix(pigment,clear,body),reflected,fres),w);
    }
 }
 color+=g.brinkLight.w*(.65*min(glint,vec3f(1.18))+.4*fres*reflected)*(.22+upper*.78);
 let path=smoothstep(.19,.79,bulge);
 let airLight=lightColor()*pow(sat(dot(-view,g.sun.xyz)),6.)*visibility;
 let rim=g.breakupFlow.z*(.08+down*.15)*path*(1.-air*.77);
 color+=rim*(airLight+.34*skyTint())*g.whitewater.x;
 let fold=clamp(1.+(1.68*flume-.72*profile+.41*g.breakup.w*(granules-.5))*(.51+falling),.28,1.61);
 let hollow=g.breakupFlow.y*(1.-smoothstep(.19,.51,pocket))*.63;
 color*=max(.18,fold*(1.-hollow));
 // Transport the pale air cells in the same material coordinates as
 // the underlying strands. Their optical coverage is a volume estimate.
 let cells=thread(face*vec2f(18.5,9.7)+vec2f(3.4*twist,4.6*pocket),footprint*7.);
 let silver=smoothstep(.32,.78,cells+.24*(filament-.5));
 let cloud=section.y*g.jetAir.y*(.24+.72*falling)*(1.-.6*mip);
 color*=max(.31,1.+(silver-.46)*.91*cloud);
 let fringe=smoothstep(.27,.49,abs(v.coords.x));
 let escape=sat((.29+fringe)*section.y*1.89);
 let sheen=.55*escape+.39*smoothstep(.35,.8,filament);
 color+=g.jetAir.x*sheen*visibility*(.12+.88*entrained)*
   (airLight*.119+skyTint()*.125)*(.5+silver);
 // Multiscattering in an aerated film. The optical path shortens at the
 // tips and near the edges. Keep the thin paths bright in transmission
 // and let diffuse skylight fill thick troughs without erasing the crest.
 let density=g.scatterBody.x*sat(.16+entrained*.58+section.y*1.24);
 let shear=vec2f(twist,pocket+.43*turbulence);
 let packetUV=(face+shear)*vec2f(2.9,2.13)/g.scatterBody.y;
 let eddy=thread(packetUV+vec2f(.48*filament,.3*clump),footprint*1.9/g.scatterBody.y);
 let billow=smoothstep(.18,.81,.59*eddy+.21*filament+.20*bulge);
 let cosine=max(.36,abs(dot(n,view)));
 let depth=clamp(d*(.65+.73*pocket)*(1.-.64*fringe)/cosine,.001,.92);
 let start=smoothstep(.025,.48,down+.1*(bulge-.5));
 // Air-rich lanes scatter light sooner. Adjacent clear lanes retain
 // the colour of the transmitting core through the steeper descent.
 let body=resolved*(lane-.5)*sat(g.whitewater.z*g.fx.y);
 let tau=depth*density*(1.36+6.82*section.y+4.1*entrained)*(.56+.8*billow)*start*g.whitewater.y*(1.+1.57*body);
 let opaque=1.-exp(-tau);
 let absorption=exp(-depth*g.tint.w*max(vec3f(.04),1.14-pigment));
 let albedo=mix(pigment,vec3f(.91,.98,1.),sat(.09+(.06+.46*air+.93*entrained+.56*body)*g.whitewater.z));
 let occluded=.49+.27*billow+.19*bulge+.13*sat(dot(n,g.sun.xyz))+(.19+.32*falling)*body;
 let diffuse=albedo*(skyTint()*(.72+.12*silver)+scattered*lightColor()*(.021+.073*billow));
 let radiant=diffuse*occluded*mix(vec3f(1.),absorption,.39);
 let fill=(1.-.48*mip)*.72;
 color=mix(color,radiant,opaque*fill);
 // The longest air seams descend with the moving material coordinate.
 // Split the foot into uneven lobes before it disappears into the pool.
 let seam=smoothstep(.58,.96,down+.173*(billow-.5)+.17*(eddy-.5)+.16*body);
 let veil=sat(g.bubbleSkin.y*g.bubbleSkin.x*openWater()*g.bubbleFeed.x*g.fx.y);
 let pearl=smoothstep(.26,.83,.41*pocket+.34*filament+.26*eddy+.073*granules);
 let rimFoam=.12+.66*pearl+.22*billow;
 let froth=(skyTint()*(.56+.27*silver)+scattered*.063*lightColor())*
     (.41+.58*rimFoam+.13*entrained)*g.bubbleLight.z;
 color=mix(color,froth,veil*seam*rimFoam*(1.-.51*mip));
 // The resolved core reuses the filtered thread that placed the air.
 // Crossfade the two samples only where the volume becomes a thin film.
 // Blending UVs here would make a pulse slide sideways across the jet.
 let needleUV=vec2f(face.x+twist*.43+.11*eddy,face.y+.18*pocket)*vec2f(28.6,1.38);
 var micro=run;
 if(resolved<1.){micro=mix(thread(needleUV,footprint*9.23),run,resolved);}
 let boundary=smoothstep(.55,.93,micro)*(.23+.77*silver);
 let threadsLight=g.scatterBody.z*start*(.32+.68*billow)*(1.-mip)*boundary;
 let diffuseEdge=.044*lightColor()*scattered+.46*skyTint();
 color+=threadsLight*diffuseEdge*(.47+entrained)*g.whitewater.x;
 let through=sat(dot(-view,g.sun.xyz));
 let direct=scattered*(.041*pow(through,2.)+.59*pow(through,11.));
 let thin=(.19+.72*fringe+.26*escape+.26*(1.-billow))*exp(-2.74*depth);
 color+=g.scatterBody.w*direct*thin*(.4+.6*silver)*absorption*lightColor()*g.whitewater.x;
 // A crest carries thicker aerated water, while the hollow alongside
 // it retains the colour of the clear core. Let the sun pick out the
 // rolled face on the side facing the light.
 let roll=sat(g.breakup.y*spray*(.73+.27*section.y));
 let weight=roll*start*(1.-smoothstep(.86,1.,down));
 let relief=.98*ridge.x+.31*ridge.z+.32*(filament-.5)+.26*(clump-.5);
 let recess=g.breakupFlow.y*(1.-smoothstep(-.44,.04,relief));
 let edgeLight=smoothstep(.04,.42,relief)*(.79+.38*scattered+.47*g.sun.x*ridge.y);
 let veilShade=mix(vec3f(1.),vec3f(.25,.46,.52),sat(.78*recess));
 color*=mix(vec3f(1.),veilShade*(.93+.47*edgeLight+.36*ridge.z),weight);
 color+=weight*edgeLight*g.jetAir.y*(.22+.76*silver)*(.27*skyTint()+scattered*.04*lightColor());
 // On the near side of a roll, fine entrained air rides just under
 // the clear film. Integrate it out as the strands approach pixel size.
 let detail=1.-smoothstep(.036,.15,footprint);
 if(detail>0.){
   let track=vec2f(v.source.y,phase)*vec2f(42.*g.striae.x,61.);
   let trace=track+vec2f(1.94*ridge.y+.58*turbulence,1.71*ridge.z+.87*pocket);
   let bead=textureSampleLevel(grain,linear,trace/512.,0.).rg;
   let braid=textureSampleLevel(grain,linear,(trace*vec2f(2.28,3.14)+bead*1.46)/512.,0.).rg;
   let filmGrain=mix(bead,braid,.49*detail);
   let wet=detail*sat(g.breakup.w*g.jetAir.y)*(1.-g.ice.x)*(.29+.71*start);
   let rimlet=smoothstep(.59,.91,filmGrain.x+.13*(filament-.5));
   color*=1.+wet*(.56*filmGrain.y+.32*filmGrain.x-.49);
   color+=wet*rimlet*(.71+.62*silver)*(.64*skyTint()+scattered*.09*lightColor())*g.whitewater.x;
 }
 let tear=g.jetEdge.z*(.15+.85*escape)*(.36+.64*falling)*(1.-.56*mip);
 let holes=smoothstep(.17,.6,.48*pocket+.34*filament+.18*cells+.02);
 let threads=mix(1.,holes,sat(tear*(.3+fringe+v.layer*.18)));
 let rip=smoothstep(.18,.52,bulge+.35*(granules-.5));
 let coverage=mix(1.,rip,sat((.24+fringe)*falling*g.breakup.z*spray));
 let lace=sat(g.jetEdge.z*spray)*smoothstep(.15,.71,down)*fringe;
 let broken=smoothstep(-.3,.23,relief+.41*(cells-.5));
 return Cataract(color,coverage*threads*mix(1.,.08+.92*broken,lace));
}

// Round ribbons contract into separate ligaments. A travelling capillary
// perturbation modulates both the projected radius and the surface slope.
// Filter the silhouette where less than a strand fits inside each pixel.
fn silverSection(across:f32,t:f32,phase:f32)->vec4f{
 let at=mix(phase,1.18*(min(1.,t)-g.cascadePhase.y),smoothstep(.82,1.,t));
 return silverAt(across,t,at);
}
fn silverAt(across:f32,t:f32,at:f32)->vec4f{
 let pull=g.quicksilver.w*sqrt(sat(g.fluid.z/485.))*smoothstep(.012,.8,t*g.physics.z);
 let profile=silverWidth(across,at,g.bowTrim.z,g.bowTrim.w,pull);
 let height=g.jetSection.y*(1.-min(t*t,1.));
 let connect=1.-smoothstep(.0,.31,height);
 let bell=connect*connect*g.metalFoot.x*min(.65,.4*profile.y+.14)*min(1.,pull*2.);
 return vec4f(profile.x,min(max(1.,profile.y),profile.y+bell),profile.zw);
}
fn silverCord(r:Ribbon,phase:f32,pixel:f32)->vec3f{
 let section=silverSection(r.coords.x,r.coords.z,phase);
 let x=section.x;
 let radius=section.y;
 let pull=section.z;
 let pulse=section.w;
 let extent=1.-smoothstep(radius-.027-pixel,radius+.027+pixel,abs(x));
 let exposed=mix(extent,sat(radius),smoothstep(.26,.74,pixel));
 let side=clamp(x/radius,-.995,.995);
 let shoulder=mix(.31*sin(3.14159*x),side,sat(1.17*pull));
 let coarse=1.-smoothstep(.2,.76,pixel);
 return vec3f(shoulder*coarse,.38*pull*cos(pulse)*coarse,exposed);
}
fn liquidMetal(r:Ribbon,cord:vec3f,v:vec3f,geom:vec3f,visibility:f32,pixel:f32,clump:f32,swirl:f32)->vec3f{
 let t=r.coords.z;
 let base=normalize(vec3f(0.,1.3,7.*t));
 let facet=geom*inverseSqrt(max(1e-16,dot(geom,geom)));
 let strength=mix(.19,.48,smoothstep(.0,.34,pixel));
 let axis=normalize(base+strength*select(-facet,facet,dot(facet,base)>0.));
 let right=normalize(vec3f(.0001,0.,0.)+cross(vec3f(0.,axis.z,-axis.y),axis));
 let roll=g.bowTrim.w*(1.-.65*pixel);
 let direction=axis*sqrt(max(.034,1.-cord.x*cord.x))+right*(cord.x+roll*(clump-.5));
 let forward=cross(right,axis);
 // The surface normal turns upward as the expanding sheet meets
 // the raised collar. The light now travels across the join.
 let bend=g.metalFoot.x*(1.-smoothstep(.0,.27,r.world.y));
 let n=normalize(direction+forward*(cord.y+.86*roll*(swirl-.5))+vec3f(0.,1.25*bend,0.));
 let ray=reflect(-v,n);
 let rough=min(.8,g.quicksilver.y+.18*pixel);
 let radiance=environment(ray,rough);
 var incident=radiance*(.48+.65*smoothstep(-.44,.02,ray.y));
 if(g.detail.z<=0.&&g.brinkLight.z>0.){
   // The camera image supplies local stone and bank reflections only
   // for rays which actually turn back into the visible landscape.
   let screen=project(r.world+ray*min(2.38,.62*distance(r.world,g.eye.xyz)));
   let edge=min(screen,1.-screen);
   let surface=textureSampleLevel(backdrop,linear,clamp(screen,vec2f(.003),vec2f(.997)),0.).rgb;
   let visible=smoothstep(-.26,.35,dot(ray,-v))*smoothstep(.0,.076,min(edge.x,edge.y));
   incident=mix(incident,surface,visible*(1.-rough)*.91);
 }
 let rolling=right*(clump-.5)+forward*(swirl-.5);
 incident=sheetReflection(r.world,ray,.67*rolling,rough,0.,pixel,incident);
 return silverLight(n,v,rough,incident+fixtureReflection(r.world,ray,rough),visibility);
}

// Subpixel air. The detailed lens below fades as its footprint grows.
// For U uniform on [0,1], E[U^k] = 1/(k+1). Integrate the same radius
// distribution for the mean projected area of a cell. The transition uses
// the area-weighted radius E[r\xB3]/E[r\xB2] so the largest lenses resolve first.
fn airCoverage(pixel:f32,air:f32,bias:f32,fine:f32)->f32{
  let a=.22;
  let b=.78;
  let m1=1./(1.+bias);
  let m2=1./(1.+2.*bias);
  let m3=1./(1.+3.*bias);
  let area=a*a+2.*a*b*m1+b*b*m2;
  let cube=a*a*a+3.*a*b*(a*m1+b*m2)+b*b*b*m3;
  let size=pixel*area/(.268*cube);
  let one=3.14159265*.268*.268*area*(.86*air+.04)*min(1.,air*5.5);
  let large=one*smoothstep(.47,2.3,size);
  let small=one*fine*smoothstep(.47,2.3,size*3.43);
  return large+(1.-large)*small;
}

// Gas inside a denser liquid acts as a diverging lens. The critical
// angle separates the central window from a band of total reflection.
// Evaluate its projected shape in the carried, stretching fluid frame.
// The environment is a filtered probe at infinity, not a second scene pass.
fn trappedGas(base:vec3f,v:vec3f,face:vec3f,through:vec3f,uv:vec2f,pixel:f32,amount:f32)->vec3f{
 let cell=vec2i(floor(uv))&vec2i(511);
 let seed=textureLoad(grain,cell,0);
 let density=hash(f32(cell.x)+521.*f32(cell.y)+251.);
 let chance=min(1.,g.sugar.y*.86+.04);
 let gate=smoothstep(1.-chance-.06,1.-chance+.06,density);
 if(gate<.001){return base;}
 let radius=.268*mix(.22,1.,pow(seed.z,g.syrupCells.y));
 let offset=fract(uv)-.5-(seed.xy-.5)*(.88-2.*radius);
 let r=length(offset);
 let aa=max(.002,pixel*.47);
 if(r>radius+aa){return base;}
 let mask=1.-smoothstep(radius-aa,radius+aa,r);
 let weight=sat(amount*gate*mask*min(1.,g.sugar.y*5.5)*(1.-smoothstep(.47,2.3,pixel/radius)));
 let coord=offset/radius;
 let r2=dot(coord,coord);
 let mu=sqrt(max(.0001,1.-r2));
 let tilt=normalize(vec3f(1.,.01,0.)-v*v.x);
 let vertical=cross(v,tilt);
 let n=normalize(mu*v+coord.x*tilt+coord.y*vertical);
 let ray=reflect(-v,n);
 let wander=ray+.39*face;
 let lod=sat(.059+.33*pixel/radius);
 let sky=environment(normalize(wander),lod);
 let crit=radius/g.fluid.w;
 let fir=smoothstep(crit-aa,crit+aa,r);
 let neck=1.-smoothstep(.0,.034*radius+aa,abs(r-crit));
 let rim=1.-smoothstep(.0,.085*radius+aa,abs(r-.93*radius));
 let tint=mix(vec3f(1.,.71,.22),sqrt(max(vec3f(0.),through)),.64);
 let bounce=sat(dot(g.sun.xyz,ray));
 let glint=pow(bounce,mix(286.,37.,lod));
 let band=exp(-29.*pow(abs(dot(ray,vec3f(0.,.96,.28))-.71),2.));
 let inner=mix(base*(.64+.27*mu),through,.31*sat(.46+coord.y));
 let side=base*(.15+.35*sat(ray.y))+.047*tint;
 let luster=sky*(.14+.87*fir)+lightColor()*(.9*glint+.14*band);
 let lit=g.syrupCells.w*(luster*tint+(.19*neck+.59*rim)*tint*(.54+.46*sat(.5-coord.y)));
 return mix(base,mix(inner,side,fir)+lit,weight);
}
`;var rt=`// Evaluate the two light cones in a finite, depth-limited volume. A ray
// through a scaled Gaussian is another Gaussian. A logistic CDF closely
// approximates its integral between the lens and the first visible surface.
// Path length through the cloud, and the distance to its middle.
fn mistSpan(dir:vec3f,stop:f32)->vec2f {
  let v=dir*g.prismExtent.xyz;
  let q=(g.eye.xyz-g.prismCenter.xyz)*g.prismExtent.xyz;
  let rate=max(.001,length(v));
  let t=-dot(q,v)/(rate*rate);
  let d=q+t*v;
  let end=1./(1.+exp(-1.7*rate*(stop-t)));
  let start=1./(1.+exp(1.7*rate*t));
  return vec2f(max(0.,end-start)*exp(-.5*dot(d,d)),t);
}
fn airborneSpray()->f32 {return g.optics.w*.74+g.fx.z*.55*sqrt(max(.0,g.fluid.x)/10.5);}
fn mistBillow(p:vec3f)->f32 {
  if(g.prismCenter.w<=.001){return 1.;}
  let wind=g.eye.w*g.prismExtent.w;
  let samplePoint=p.xy+.38*p.zy+wind*vec2f(-1.,.15);
  let billow=fbm(samplePoint*.46+.08*vec2f(wind,0.));
  let flecks=noise(samplePoint*3.2-vec2f(0.,wind*.83));
  return mix(1.,smoothstep(.25,.73,billow+.19*(flecks-.5))*1.48,g.prismCenter.w);
}
// The same cloud lit by the Moon, for the shafts in post.wgsl.
fn moonMist(uv:vec2f)->f32 {
  if(g.moonAir.x<=0.){return 0.;}
  let screenUV=passUV(uv);
  let dir=ray(screenUV);
  let surface=g.inv*vec4f(screenUV*vec2f(2.,-2.)+vec2f(-1.,1.),sampleZ(uv),1.);
  let stop=distance(surface.xyz/surface.w,g.eye.xyz);
  let span=mistSpan(dir,stop);
  let amount=span.x*airborneSpray();
  if(amount<.001){return 0.;}
  let p=g.eye.xyz+dir*clamp(span.y,.04,stop*.9);
  return g.moonAir.x*(1.-exp(-1.6*amount*mistBillow(p)))*smoothstep(-.18,.22,p.y);
}
fn prismColumn(dir:vec3f,stop:f32)->vec2f {
  let span=mistSpan(dir,stop);
  let path=span.x;
  let spray=airborneSpray();
  let rain=g.prismAir.w*(1.-exp(-.16*stop));
  if(path*spray+rain<.001){return vec2f(0.);}
  let p=g.eye.xyz+dir*clamp(span.y,.04,stop*.9);
  let density=mistBillow(p);
  let occlusion=.27+.73*shadow(p);
  let mist=path*spray*bowFluid()*density;
  // Only the primary owns the shadow map. A companion can illuminate
  // the same droplets from the other side of a ridge.
  let coverage=mist*vec2f(occlusion,1.)+rain*(.58+.42*density);
  // Near the front pool the opaque depth is the bed. Prevent an arc from
  // shining up through the water in grazing views.
  let air=smoothstep(-.18,.22,p.y);
  return (1.-exp(-coverage*g.prismSource.w))*air;
}

// Seven samples interpolate between the red, green and violet caustics.
// The waves are a filtered approximation to interference, not a Mie solve.
fn prismSpectrum(theta:f32,centers:vec3f,order:f32,width:f32,pixel:f32)->vec3f {
  const dyes=array<vec3f,7>(
    vec3f(.96,.006,.001),vec3f(.92,.26,.002),vec3f(.79,.78,.006),
    vec3f(.065,.94,.048),vec3f(.008,.57,.87),vec3f(.048,.086,.95),vec3f(.36,.015,.79));
  var bands=vec3f(0.);
  let pitch=max(.0003,g.prismWave.y);
  let scatter=g.prismWave.z;
  let rings=g.prismWave.x*select(.23,1.,order>0.);
  for(var i=0;i<7;i++){
    let a=f32(i)/3.;
    let curve=mix(centers.x,centers.y,min(1.,a));
    let center=mix(curve,centers.z,max(0.,a-1.));
    let d=(center-theta)*order;
    var intensity=exp(-.5*d*d/(width*width));
    if(rings>0. && d>0.){
      let period=pitch*(1.11-.113*a);
      let u=d/period;
      let root=sqrt(u);
      let taper=exp(-u*(.38+1.52*scatter));
      // Filter both harmonics of ((1 + cos phase)/2)^2 towards
      // their mean as each crosses the pixel Nyquist frequency.
      let cycles=1.5*root*pixel/period;
      let cosine=cos(2.*PI*u*root);
      let crest=.375+.5*cosine*(1.-smoothstep(.23,.52,cycles))+
          .125*(2.*cosine*cosine-1.)*(1.-smoothstep(.23,.52,2.*cycles));
      intensity+=rings*crest*taper*smoothstep(.28,.87,u)*(1.-smoothstep(4.,7.,u));
    }
    bands+=dyes[i]*intensity;
  }
  // Equal-energy white when dispersion is zero.
  let color=bands/vec3f(3.151,2.657,2.667);
  return select(color,vec3f(luma(color)),abs(centers.x-centers.z)<.000001);
}

fn prismPair(view:vec3f,axis:vec3f,tint:vec3f,strength:f32,pixel:f32)->vec4f {
  let mu=clamp(dot(view,axis),-1.,1.);
  let primary=g.bowOne.xyz;
  let secondary=g.bowTwo.xyz;
  let hasOne=all(abs(primary)<=vec3f(1.));
  let hasTwo=g.bowTwo.w>0.&&all(abs(secondary)<=vec3f(1.));
  if((!hasOne&&!hasTwo)||strength<=.0001){return vec4f(0.);}
  let theta=acos(mu);
  let one=acos(clamp(primary,vec3f(-1.),vec3f(1.)));
  let two=acos(clamp(secondary,vec3f(-1.),vec3f(1.)));
  let fog=g.prismWave.w;
  let w=g.bowTrim.x+.023*fog*fog;
  let gap=two.x-one.x;
  // Limit work away from the two angular caustics.
  let support=max(g.prismWave.y*7.,4.*w);
  var bands=vec3f(0.);
  if(hasOne && abs(theta-one.y)<support+abs(one.x-one.z)){
    bands+=prismSpectrum(theta,one,1.,w,pixel);
  }
  let broad=w*g.prismAir.z;
  if(hasTwo && abs(theta-two.y)<max(support,4.*broad)+abs(two.x-two.z)){
    bands+=g.bowTwo.w*prismSpectrum(theta,two,-1.,broad,pixel);
  }
  let hue=g.prismColor.y;
  let n=vec3f(.57735027);
  let shifted=bands*cos(hue)+cross(n,bands)*sin(hue)+n*dot(n,bands)*(1.-cos(hue));
  let output=max(vec3f(0.),mix(vec3f(luma(bands)),shifted,g.prismColor.x*(1.-fog)));
  var polar=1.;
  if(g.prismColor.z>0.){
    let right=normalize(vec3f(axis.z+.00001,.00001,-axis.x));
    let filtered=cos(g.prismColor.w)*right+sin(g.prismColor.w)*cross(axis,right);
    let tangent=cross(axis,view);
    let component=dot(filtered,tangent);
    polar=mix(1.,component*component/max(.0001,dot(tangent,tangent)),g.prismColor.z);
  }
  var dark=0.;
  if(hasOne&&hasTwo&&gap>.0001){
    let edge=min(gap*.49,max(w*2.,.004));
    let band=smoothstep(one.x,one.x+edge,theta)*(1.-smoothstep(two.x-edge,two.x,theta));
    dark=g.prismAir.x*band*smoothstep(0.,.33,g.bowTwo.w);
  }
  let inside=select(0.,(1.-smoothstep(one.y-w,one.y+w,theta))*.045*g.prismAir.y,hasOne);
  return vec4f((output*polar+vec3f(inside))*strength*tint,dark*smoothstep(0.,.62,strength));
}

fn companionPrisms(view:vec3f,pixel:f32)->vec4f {
  var colors=vec4f(0.);
  for(var i=0u;i<2u;i++){
    let source=g.bowStars[i];
    if(source.w<=0.){continue;}
    colors+=prismPair(view,source.xyz,g.stars[3u*i+1u].rgb,source.w,pixel);
  }
  return colors;
}

fn mistPrism(c:vec3f,uv:vec2f)->vec3f{
  if(g.prismSource.w<=0.||g.bowOne.w<=0.){return c;}
  let power=g.droplet.w*smoothstep(0.,.115,g.sun.y);
  let lunar=select(0.,g.bounce.x*g.bowTrim.y*.72,g.moon.z>0.);
  let companions=g.bowStars[0].w+g.bowStars[1].w;
  if(max(power,lunar)<=.0001&&companions<=.0001){return c;}
  let screenUV=passUV(uv);
  let dir=ray(screenUV);
  let surface=g.inv*vec4f(screenUV*vec2f(2.,-2.)+vec2f(-1.,1.),sampleZ(uv),1.);
  let stop=distance(surface.xyz/surface.w,g.eye.xyz);
  let column=prismColumn(dir,stop);
  let weight=select(column.x,column.y,companions>.0001);
  if(weight<.0001){return c;}
  let pixel=length(ray(passUV(uv+vec2f(0.,1./g.screen.y)))-dir);
  let tint=mix(vec3f(1.),solarColor()/5.4,.39);
  var colors=prismPair(-dir,g.prismSource.xyz,tint,power,pixel);
  if(lunar>.0001){
    let moon=vec3f(sin(g.moon.y)*cos(g.moon.z),sin(g.moon.z),-cos(g.moon.y)*cos(g.moon.z));
    colors+=prismPair(-dir,moon,vec3f(.58,.79,1.)*g.moonTone.rgb,lunar,pixel);
  }
  if(companions>.0001){
    colors=colors*(column.x/weight)+companionPrisms(-dir,pixel);
  }
  let shade=1.-min(.64,weight*colors.w*sat(g.bowOne.w)*.64);
  let spectral=gradeLayer(colors.rgb,Z_SPRAY,g.prismCenter.y,1.,0.,uv*g.screen.xy);
  return c*shade+spectral*(weight*g.bowOne.w*.54);
}
`;var oe=`// One pulse and transverse coordinate for the fall, the wet surface and
// the wave stencil. No frame clocks here. A reversed flight retraces the
// same path and a stopped one holds its contact point exactly.
fn silverDrift(position:f32,phase:f32,wobble:f32)->f32{
  return (.098*sin(phase*9.4+position*.86)+.047*sin(position*2.43-phase*6.3))*wobble;
}
fn silverWidth(across:f32,phase:f32,cords:f32,wobble:f32,pull:f32)->vec4f{
  let position=(across+.5)*cords;
  let lane=position+silverDrift(position,phase,wobble);
  var h=fract(vec3f(floor(lane)+.37)*vec3f(.1031,.1030,.0973));
  h+=dot(h,h.yzx+33.33);
  let seed=fract((h.x+h.y)*h.z);
  let pulse=6.283185*(phase*(4.7+3.74*seed)+seed);
  let wave=.24*sin(pulse)+.17*(seed-.5)+.11*sin(15.24*phase+seed*9.);
  return vec4f(2.*fract(lane)-1.,max(.035,1.12-pull*(.71+wave)),pull,pulse);
}

// Signed distance to the centre of the nearest thread, expressed in
// metres in the local frame of the impact. xy is the horizontal vector,
// z the cap radius and w the portion resolvable on this mesh.
fn silverFoot(delta:vec2f,radius:f32,depth:f32,cell:f32,phase:f32,section:vec4f)->vec4f{
  let width=max(.006,2.*(radius-.11));
  let pitch=width/section.x;
  let x=delta.x*radius;
  let sample=silverWidth(x/width,phase,section.x,section.y,section.z);
  let cross=delta.y*depth;
  let center=.5*pitch*sample.x;
  // Small jets merge into a low continuous lip when there is no room
  // for two slopes per side. Never alias sub-cell needles into the mesh.
  let resolved=smoothstep(2.35,5.2,pitch/cell);
  let r=clamp(.34*pitch*sample.y+.047,.07,.28)*section.w;
  let src=vec2f(center,cross);
  let footprint=sqrt(r*r+1.65*cell*cell);
  let fraction=1.-smoothstep(.34,.5,abs(x)/width);
  let edges=1.-smoothstep(.74,1.,abs(sample.x));
  return vec4f(src,footprint,resolved*edges*fraction);
}
`;var E=`// Conductor Fresnel from the complex IOR. The material uses one measured
// wavelength as a neutral approximation. Both polarizations tend to 1
// at grazing incidence. There is no transmitted bed under pure metal.
fn metalPower(cosine:f32)->f32 {
 let c=sat(abs(cosine));
 let sin2=1.-c*c;
 let eta=g.fluid.w;
 let k=g.quicksilver.x;
 let u=eta*eta-k*k-sin2;
 let ab=sqrt(u*u+4.*eta*eta*k*k);
 let x=2.*c*sqrt(max(0.,(ab+u)*.5));
 let y=ab+c*c;
 let z=c*c*ab+sin2*sin2;
 return sat(.5*(y-x)/(y+x)*(1.+(z-x*sin2)/(z+x*sin2)));
}
fn silverLight(n:vec3f,v:vec3f,rough:f32,radiance:vec3f,visibility:f32)->vec3f{
 let surf=select(-n,n,dot(n,v)>0.);
 let f=metalPower(dot(surf,v));
 let lit=ggx(surf,v,max(.056,rough),metalPower(1.))*lightColor()*visibility;
 return g.quicksilver.z*(radiance*f+min(vec3f(14.),lit));
}
fn silverBead(n:vec3f,v:vec3f,visibility:f32)->vec3f{
 let rough=g.quicksilver.y;
 return silverLight(n,v,rough,environment(reflect(-v,n),rough),visibility);
}

// The bow is evaluated on individual airborne droplets. A reflected
// light cone intersects the eye only along a narrow band. cos(a+d) \u2248
// cos(a) \u2212 sin(a) d avoids acos for each sampled fragment.
fn bowLobe(mu:f32,axis:vec3f)->vec3f {
 let width=g.bowTrim.x*sqrt(max(vec3f(.001),1.-axis*axis));
 let d=(mu-axis)/width;
 return exp(-.5*d*d);
}
fn bowPair(mu:f32)->vec3f{
 let one=bowLobe(mu,g.bowOne.xyz);
 let d=(mu-g.bowTwo.xyz)/(g.prismAir.z*g.bowTrim.x*sqrt(max(vec3f(.001),1.-g.bowTwo.xyz*g.bowTwo.xyz)));
 let two=exp(-.5*d*d);
 return one+g.bowTwo.w*two;
}
fn spraySpectrum(view:vec3f,visibility:f32)->vec3f{
 let gain=g.bowOne.w*bowFluid();
 if(gain<=.0001){return vec3f(0.);}
 let sun=solarColor()*g.droplet.w*visibility*smoothstep(0.,.1,g.sun.y);
 var l=sun*bowPair(dot(view,g.prismSource.xyz))*.42;
 if(g.bowStars[0].w+g.bowStars[1].w>0.){
   for(var i=0u;i<2u;i++){
     let source=g.bowStars[i];
     if(source.w<=0.){continue;}
     l+=1.68*g.stars[3u*i+1u].rgb*source.w*bowPair(dot(view,source.xyz));
   }
 }
 if(g.bowTrim.y>0.&&g.bounce.x>0.&&g.moon.z>0.){
   let moon=vec3f(sin(g.moon.y)*cos(g.moon.z),sin(g.moon.z),-cos(g.moon.y)*cos(g.moon.z));
   let arc=bowPair(dot(view,moon));
   // Preserve a faint color separation in low light.
   let tint=mix(vec3f(dot(arc,vec3f(.21,.71,.08))),arc,.52);
   l+=tint*vec3f(.69,.81,1.)*g.moonTone.rgb*g.bounce.x*g.bowTrim.y;
 }
 return l*gain;
}

// A sphere of radius r subtends sin\xB2(a) = r\xB2 / distance\xB2. Approximate its
// filtered solid angle at the mirror direction and conserve its energy as
// the material roughens. Use the actual lamp positions, cones and colors.
fn fixtureReflection(p:vec3f,ray:vec3f,rough:f32)->vec3f{
 var sum=vec3f(0.);
 for(var j=0u;j<3u;j++){
   let src=g.lamps[j*3u];
   if(src.w<=0.){continue;}
   let aim=g.lamps[j*3u+1u];
   let style=g.lamps[j*3u+2u];
   let diff=lampVector(j,p);
   let d2=max(.0001,dot(diff,diff));
   let l=diff*inverseSqrt(d2);
   let cone=select(smoothstep(aim.w,aim.w+(1.-aim.w)*style.w,dot(aim.xyz,-l)),1.,aim.w<-.99999);
   let tint=g.lampWhite[j].rgb;
   let r2=style.z*style.z;
   let sigma2=sat(r2/d2)+rough*rough*.93;
   let energy=min(32.,src.w/max(.0001,d2*sigma2));
   let halfWidth=.5*sigma2;
   let response=1.-smoothstep(.42*halfWidth,1.46*halfWidth,1.-dot(ray,l));
   sum+=tint*cone*energy*response;
 }
 return sum;
}

// The lamps illuminate the water volume independently of the visible
// fixture, lens flare and aerial mist. Use the same liquid index as
// fallsFS, including spatially stirred blends. Mercury is opaque.
fn beamTransmission(liquid:f32)->f32{
  if(liquid==0.||liquid==7.||liquid==9.){return 1.;}
  if(liquid==1.||liquid==16.){return .64;}
  if(liquid==3.||liquid==6.||liquid==15.){return .19;}
  if(liquid==10.||liquid==13.||liquid==14.){return .11;}
  return 0.;
}

fn phaseTransmission(w:vec4f)->f32{
  let a=beamTransmission(g.scene.w);
  let b=beamTransmission(g.ingredient.w);
  if(!dosed()){return mix(a,b,w.y);}
  return dot(w,vec4f(a,b,beamTransmission(g.ingredientC.w),beamTransmission(g.ingredientD.w)));
}

fn backlitCurtain(p:vec3f,view:vec3f,air:f32,depth:f32,clump:f32,strands:f32,pixel:f32,pigment:vec3f)->vec3f{
  let focus=g.lampWater.z;
  let contrast=g.lampWater.w*(1.-smoothstep(.04,.72,pixel));
  let fold=max(.23,1.+contrast*((clump-.5)*1.25+(strands-.5)*1.15));
  let span=clamp(depth*fold,.016,.76);
  let tau=g.lampWater.y*(.93+6.28*air)*span;
  let scattered=(1.-exp(-tau))*exp(-.53*tau);
  let tint=exp(-span*g.tint.w*max(vec3f(.018),1.08-pigment));
  var sum=vec3f(0.);
  for(var j=0u;j<3u;j++){
    let src=g.lamps[j*3u];
    if(src.w<=0.){continue;}
    let aim=g.lamps[j*3u+1u];
    let trim=g.lamps[j*3u+2u];
    let diff=lampVector(j,p);
    let d2=max(.0001,dot(diff,diff));
    let incoming=-diff*inverseSqrt(d2);
    let through=dot(incoming,view);
    if(through<=0.){continue;}
    let aperture=select(smoothstep(aim.w,aim.w+(1.-aim.w)*trim.w,dot(aim.xyz,incoming)),1.,aim.w<-.99999);
    // Henyey\u2013Greenstein forward lobe. The finite source radius
    // broadens the phase function near the water and caps irradiance.
    let range=d2+trim.z*trim.z;
    let g0=focus*sqrt(d2/range);
    let phase=(1.-g0*g0)/(12.56637*pow(max(.01,1.+g0*g0-2.*g0*through),1.5));
    sum+=g.lampWhite[j].rgb*(src.w*aperture/range)*phase*smoothstep(0.,.36,through);
  }
  return g.lampWater.x*sum*scattered*tint*fold;
}
`;var st=`// Rectangular jet section at normalized time of flight, shared by the
// refracting crest and the airborne spray. Width here is the projected
// width at the lip. A dense sheet narrows as speed rises. Entrained air
// adds optical area without inventing discharge. Match sim/nappe.ts.
fn waterSection(t:f32,discharge:f32)->vec2f{
  let reach=g.impactAxis.w*(1.48+.75*sqrt(discharge/10.5));
  let speed=length(vec2f(reach,2.*g.jetSection.y*t))/g.physics.z;
  let core=discharge/(g.jetSection.x*speed);
  let spread=2.*g.jetSection.z*g.jetSection.y*t*t;
  return vec2f(core,select(0.,spread/max(.000001,core+spread),discharge>0.));
}

// A single bilinear comparison suits beads smaller than one shadow texel.
// A billow evaluates the same test across its face, so it can pass through
// a shaft of sunlight without its entire silhouette flashing on and off.
fn sprayLight(p:vec3f)->f32{
  if(g.detail.w==0.){return 1.;}
  let q=g.light*vec4f(p,1.);
  let uv=q.xy*vec2f(.5,-.5)+.5;
  let edge=min(uv,1.-uv);
  if(q.z<=0.||q.z>=1.||min(edge.x,edge.y)<=0.){return 1.;}
  let s=textureSampleCompareLevel(shadowDepth,shadowFilter,uv,q.z-.001);
  return mix(1.,s,(1.-g.ambient.y)*smoothstep(.001,.054,min(edge.x,edge.y)));
}

// Direct glints still see the sharp shadow. Bubbles intercept light
// from a volume around the point, so use a wider receiver for diffuse
// scattering. Four single samples keep the cost to one extra tent filter.
// World-space offsets stay pinned through camera motion and shutter samples.
fn sheetIrradiance(p:vec3f,sharp:f32,depth:f32,gas:f32,phase:f32)->f32{
  let weight=sat(g.jetAir.x*(.32+.9*gas))*smoothstep(.01,.19,depth+.1*gas);
  if(g.detail.w==0.||weight<.01){return sharp;}
  let r=(.045+.41*gas+.23*depth)*(.83+.34*phase);
  let a=vec3f(.78,.28,.18)*r;
  let b=vec3f(-.34,.91,.14)*r;
  let wide=.25*(sprayLight(p+a)+sprayLight(p-a)+sprayLight(p+b)+sprayLight(p-b));
  // An aerated path admits fill from open sky even in the wall's umbra.
  let diffuse=mix(.22*sharp+.78*wide,.61,.45*gas);
  return mix(sharp,diffuse,weight);
}

// Broad forward scattering from a dense cloud, with a narrower lobe for
// light transmitted through individual drops. Clamp the forward cosine
// before the inverse power so looking directly into the sun stays finite.
fn sprayScatter(cosine:f32)->vec2f{
  let q=1.-clamp(cosine,-1.,1.);
  let d=vec2f(.16+1.2*q,.04+1.6*q);
  return vec2f(.064,.008)*inverseSqrt(d)/d;
}

fn photoSheet()->bool {return g.style.x==3.||g.style.x==4.;}

// At the waterline the two banks pinch the flow. Follow the same profile
// on both sides of the release row, including when the source is the short
// feeder inside the rock. Distances are in metres, time in flight cycles.
fn sillCurrent(x:f32,u:f32,d:f32,lane:f32,t:f32)->vec3f{
  // A short feeder needs a deeper tuck behind the lip stone. Release
  // it over a longer arc so the margin keeps falling as it clears.
  let tuck=select(0.,openWater(),photoSheet()&&g.channel.x<=0.);
  let weight=(1.-smoothstep(.05,1.32,d))*(1.-smoothstep(.028,.15+.16*tuck,t))*smoothstep(0.,.35,g.fluid.x);
  if(weight<=0.){return vec3f(0.);}
  let bank=smoothstep(.345-.047*tuck,.5,abs(u));
  let bed=sillProfile(x);
  let cut=bed.x;
  let phase=lane-g.cascadePhase.y;
  let surge=noise(vec2f(2.7*x+.47*cut,phase*5.12))-.5;
  let rib=g.jetEdge.x*cut;
  let wave=g.brinkLight.x*g.fallMotion.y*surge;
  let roll=weight*openWater();
  // Divert the head down the two flanks of a tooth. The bounded gradient
  // keeps the mapping ordered even at the maximum lip channel setting.
  let pressure=smoothstep(-.39,-.11,lane)*(1.-smoothstep(-.075,.09,lane));
  let side=-.021*bed.y*g.jetEdge.x*pressure;
  // A rising bank turns the edge inward. Sink the very last strip into
  // the stone, even on flat (non-volumetric) sheets.
  let edge=bank*(1.+.36*cut)*(roll+weight*g.sugar.w*(1.-g.ice.x));
  let moving=vec3f(side+.047*wave,(.054+.047*pressure)*rib+.078*wave,.091*rib+.042*wave);
  return moving*roll-edge*vec3f(0.,.155+.142*tuck,.107);
}

// Carry the roughness of the bed into the moving sheet. Use the integrated
// cycle clock when gravity or fluidity is being modulated.
fn crestPath(across:f32,t:f32,lane:f32,layer:f32,seed:f32)->vec3f{
  let width=across+seed*1.91;
  let cut=noise(vec2f(width*2.37,seed*6.64))-.5;
  let streamwise=lane-g.cascadePhase.y;
  let bulb=noise(vec2f(2.83*width+cut,streamwise*6.48+layer*.31))-.5;
  let scale=g.jetEdge.x*smoothstep(0.,.12,t);
  let lift=(1.-smoothstep(.02,.43,t))*scale;
  let rib=cut+.36*bulb;
  return vec3f(.047*lift*bulb, .093*lift*rib,
    .117*lift*rib+t*g.jetEdge.y*(.42*cut+.29*bulb));
}

// A broad pressure ridge with a narrower crest. In flight coordinates
// the same parcel stretches vertically as it accelerates. Both interfaces
// must move together, and their shading follows the same relief.
fn waterRidge(x:f32,phase:f32)->vec3f{
  let q=vec2f(1.51*x,5.26*phase)/max(.57,g.breakupFlow.w);
  let p=floor(q)+.5+smoothstep(vec2f(0.),vec2f(1.),fract(q));
  let roll=textureSampleLevel(grain,linear,p/512.,0.).rg-.5;
  let curl=q*vec2f(2.47,1.94)+1.49*vec2f(roll.y,-roll.x);
  let split=textureSampleLevel(grain,linear,curl/512.,0.).rg-.5;
  return vec3f(.69*roll+.31*split,split.x);
}

// Air drag is linear over the short life of one spray particle. Solve
// displacement by integrating dv/dt = \u2212g \u2212 \u03B2v, with the ballistic limit
// handled explicitly to avoid cancellation at very small \u03B2.
fn flightIntegral(beta:f32,time:f32)->vec2f{
  let x=beta*time;
  if(x<.25){
    // In f32 (time-travel)/beta loses precision twice for small x.
    // Evaluate the gravity term first, then derive travel from it.
    let loss=.5-x*(1./6.-x*(1./24.-x*(1./120.-x/720.)));
    return vec2f(time*(1.-x*loss),time*time*loss);
  }
  let travel=(1.-exp(-x))/beta;
  return vec2f(travel,(time-travel)/beta);
}

// Return an arc ending on the surface. Start with the no-drag time,
// then refine the positive root of y(t)=0, away from the launch root.
fn sprayDuration(speed:f32,beta:f32)->f32{
  let free=2.*speed/g.physics.x;
  let x=beta*free;
  if(x<.045){return free*(1.-x/6.+x*x/18.);}
  var t=free*(.5+.5/(1.+.28*x));
  for(var i=0;i<2;i++){
    let motion=flightIntegral(beta,t);
    let y=speed*motion.x-g.physics.x*motion.y;
    let v=speed*exp(-beta*t)-g.physics.x*motion.x;
    t=clamp(t+y/max(.00001,-v),.5*free,free);
  }
  return t;
}

// Convert hydraulic core depth to an inward distance. A smooth saturation
// near the head keeps low-gravity, high-Q scenes inside the stone outlet.
// The air envelope increases the apparent section below the turn.
fn fallingDepth(t:f32,section:vec2f,feed:f32)->f32{
  let wet=smoothstep(.0,.76,feed);
  let depth=section.x;
  let reference=.32/(1.+t*1.5);
  let water=mix(reference,.65*depth/(.56+depth),g.jetSection.w);
  let shell=.12*t*t*section.y;
  let trim=clamp(sqrt(g.breakup.x/.118),.34,1.7);
  return min(.94,(.048+water+shell)*trim*g.jetSpray.y)*wet;
}

// The two interfaces meet at the margins. Use the same chord when
// measuring the optical path through the contracted sheet.
fn sectionChord(x:f32)->f32{
  let radius=smoothstep(.32,.5,abs(x));
  return sqrt(max(0.,1.-radius*radius));
}

// At the brink the free surface faces up. As the vertical speed grows,
// rotate the cross-section with the tangent of the falling stream. Taper
// the very last strip to a common seam at both sides of the volume.
fn depthOffset(t:f32,x:f32,feed:f32,back:bool,throwDistance:f32)->vec3f{
  let section=waterSection(t,feed);
  let h=fallingDepth(t,section,feed);
  let chord=sectionChord(x);
  let outward=normalize(vec3f(0.,max(.01,throwDistance),2.*g.jetSection.y*t));
  let raise=.23*smoothstep(.12,.72,t);
  // At release the top skin must start on channelSurface, independently
  // of bulk. The underside enters the rock and the two edges still meet.
  // Without this return, the first free row could drop by half a section.
  let shoulder=.5*(1.-chord)*(1.-smoothstep(0.,.15,t));
  let position=raise-.5+select(.5,-.5,back)*chord+shoulder;
  return h*outward*position;
}

fn impactTongue(across:f32,cycle:f32,flow:f32)->vec2f{
  let span=mix(.13+.87*flow,1.,g.ice.x)*(.94+g.cascadePhase.w)*mix(1.,min(2.5,g.fallShape.y),g.fallShape.x);
  return plungeTongue(across*span,cycle);
}

// Layer-specific lobes just above the pool. Bigger fingers throw out
// farther. New lobes arrive with the moving sheet, independent of frame rate.
fn impactFan(x:f32,across:f32,cycle:f32,t:f32,layer:f32,flow:f32,tongue:vec2f)->vec3f{
  let power=plungePower(flow);
  // Bend the arriving water in the last metre. Starting the full fan
  // high above the pool folds adjacent strips across one another.
  let wet=openWater();
  let head=mix(smoothstep(.926-.104*tongue.x,1.006,t),smoothstep(.961-.045*tongue.x,1.,t),wet);
  let energy=g.jetSpray.z*head*power;
  let outer=smoothstep(.15,.5,abs(x));
  let lateral=outer*sign(x);
  var side=mix(.24*tongue.y+lateral*(.05+.26*tongue.x),.045*tongue.y+lateral*(.11+.14*tongue.x),wet);
  if(g.fallRibbons.y>0.){
    // Flare about each ribbon's own centre. Bound lateral travel by
    // the spacing so a narrow pleat cannot fold across its neighbours.
    let band=g.fallRibbons.x;
    let phase=2.*PI*(x+.5)*band;
    let flare=min(.135,.27*g.impactSpan.x/band)*sat(2.*g.fallShape.x*g.fallRibbons.y);
    side-=flare*sin(phase)*(.44+.94*tongue.x);
  }
  let axis=g.impactAxis.xy;
  let downstream=vec2f(-axis.y,axis.x);
  // Land in the hollow of plungeSurface, just behind the raised roller.
  let thrust=plungeThrow(tongue,power)*mix(1.,.78,wet);
  let spread=axis*side*energy+downstream*head*thrust;
  // Both skins of the core stay together below the surface. The outer
  // filaments curl back up independently as they meet the displaced pool.
  var lift=.12*energy*tongue.y;
  if(layer>.5){
    let spray=noise(vec2f(across*6.41+layer*4.,cycle*8.27));
    let turn=energy*smoothstep(.907,.996,t)*(1.-smoothstep(.996,1.046,t));
    lift+=turn*(spray-.3)*.85;
  }
  return vec3f(spread.x,lift,spread.y);
}
`;var ot=`// One fitted, unmirrored museum photograph per fragment. The tonal gradient
// approximates a small change of normal, not a measured depth map.
const RELIEF_SETTING=6.+2./256.;
const RELIEF=6.+3./256.;
@group(1) @binding(14) var reliefMaps:texture_2d_array<f32>;
fn reliefTone(uv:vec2f,layer:i32,lod:f32)->f32 {
  let rgb=textureSampleLevel(reliefMaps,linear,uv,layer,lod).rgb;
  return dot(rgb,vec3f(.24,.66,.10));
}

fn reliefFinish(local:vec3f,layer:i32,face:vec3f,down:vec3f,span:f32,
                wet:f32,fine:f32,blotch:f32)->FoundrySurface {
  let side=f32(textureDimensions(reliefMaps).x);
  let pitch=max(.001,span*side*g.sampling.x);
  let lod=clamp(log2(pitch),0.,3.2);
  let uv=local.xy;
  let chip=smoothstep(.54,.82,.61*fine+.39*blotch);
  let rim=smoothstep(.0,.84,local.z-.28*g.masonry.y*chip);
  let amount=g.museum.x*rim*(1.-smoothstep(8.,24.,pitch));
  let rgb=textureSampleLevel(reliefMaps,linear,uv,layer,lod).rgb;
  let value=dot(rgb,vec3f(.24,.66,.10));
  let mean=reliefTone(uv,layer,min(lod+2.1,3.8));
  // Remove some of the low-frequency studio shading. Keep the visible
  // traces of color without painting a guessed reconstruction.
  let limestone=mix(vec3f(.29,.213,.14),vec3f(.62,.548,.418),blotch);
  let mineral=clamp(rgb*(.66+.24/max(.23,mean)),vec3f(.09),vec3f(1.));
  let grain=mix(.87,1.06,fine);
  let stain=g.museum.y*sat(.56*chip+.8*(mean-value)+.49*(1.-rim)+.29*wet);
  let egypt=layer==3;
  let stone=select(vec3f(1.),vec3f(1.14,1.06,1.22),layer==4);
  let tint=select(stone,vec3f(1.09,.88,.61),egypt);
  var color=mix(limestone, mineral*mineral*tint,amount);
  let occlusion=select(.74+.26*rim,.4+.6*rim,egypt);
  color*=grain*occlusion*(1.-.39*wet);
  color=mix(color,color*mix(vec3f(.44,.364,.21),vec3f(.19,.39,.27),wet),stain);
  let v=down*inverseSqrt(max(1e-36,dot(down,down)));
  let u=cross(face,v);
  let stepUV=exp2(lod)/side;
  var slope=vec2f(0.);
  if(amount>.01){
    // Preview and Low only need two extra taps. Use the symmetric kernel
    // on a close view to avoid shifting the highlight by half a texel.
    let dx=vec2f(stepUV,0.);
    let dy=dx.yx;
    let right=reliefTone(uv+dx,layer,lod);
    let bottom=reliefTone(uv+dy,layer,lod);
    slope=vec2f(value-right,value-bottom)*1.45;
    if(g.post.w>0.){
      slope=vec2f(reliefTone(uv-dx,layer,lod)-right,reliefTone(uv-dy,layer,lod)-bottom);
    }
  }
  let gain=amount*1.72*(1.-smoothstep(1.6,4.,lod));
  let n=normalize(face+gain*(slope.x*u+slope.y*v));
  let rough=clamp(.68+.08*stain-.37*wet+.24*(mean-value),.21,.89);
  let grazing=normalize(.32*face-.85*u-.42*v);
  let light=select(vec3f(1.,.81,.62),vec3f(.84,.54,.29),egypt);
  let intensity=select(1.,3.1,layer==1);
  let lamp=g.museum.z*amount*intensity*light*(.09+sat(dot(n,grazing)));
  return FoundrySurface(color,n,rough,0.,color*lamp);
}

// The existing seamless rock maps supply mineral variation and pores.
// Sample the dominant plane, including the undersides of the lintels.
fn dressedStone(p:vec3f,face:vec3f,n:vec3f,color:vec3f,pixel:f32,amount:f32,
                picture:bool,bank:bool,wet:f32)->FoundrySurface {
  let flat=abs(face.y)>.76;
  let u=select(vec3f(1.,0.,0.),vec3f(0.,0.,1.),abs(face.x)>abs(face.z)&&!flat);
  let v=select(vec3f(0.,1.,0.),vec3f(0.,0.,1.),flat);
  let q=vec2f(dot(p,u),-dot(p,v))*.81;
  let lod=max(0.,log2(max(.0001,pixel*1659.)));
  let stone=material(q,0,lod).rgb;
  let spot=dot(stone,vec3f(.43,.36,.21))-.39;
  let sand=textureSampleLevel(grain,linear,q*1.03,0.).r-.5;
  let teeth=sand*(1.-smoothstep(.001,.005,pixel));
  let strength=amount*select(1.,.31,picture);
  var c=color;
  if(bank&&!picture){
    let desert=g.style.w==11.;
    let site=select(vec3f(.74,.655,.54),vec3f(.56,.372,.204),desert);
    c=mix(color,site*(1.-.41*wet),strength*select(.6,.41,desert));
  }
  c*=max(.31,1.+strength*(1.39*spot+.4*teeth));
  var normal=n;
  if(g.post.w>0.){
    let bump=material(q,1,lod).xy*2.-1.;
    normal=normalize(n+strength*.37*(u*bump.x+v*bump.y));
  }
  return FoundrySurface(c,normal,.74,0.,vec3f(0.));
}
`;var nt=`// The near shaft and the tilt hammer are stored in world coordinates,
// including in the CPU terrain mesh. Transform points and normals through
// the same wheel frame as the buckets, in all three camera passes.
fn forgeMotion(v:vec3f,code:f32,point:bool)->vec3f{
  let hub=g.wheelHub;
  let yaw=g.isleTurn.x;
  let a=g.forgeGear.x;
  let axle=select(vec3f(0.),hub.xyz,point);
  let size=select(1.,max(.001,hub.w),point);
  let q=(v-axle)/size;
  let xz=isleTurn(q.xz,-yaw);
  var xy=vec2f(xz.x,q.y);
  if(code==6.+17./256.){
    xy=isleTurn(xy,-a);
  }else{
    let center=select(vec2f(0.),g.forgeFrame.xy,point);
    xy=center+isleTurn(xy-center,g.forgeGear.y);
  }
  let bearing=isleTurn(vec2f(xy.x,xz.y),yaw);
  return axle+size*vec3f(bearing.x,xy.y,bearing.y);
}

// Fractional IDs keep terrace finishes in the ordinary stone draw. Reuse
// its grain, wetness, normals and footprint in both camera passes.
fn terraceFinish(p:vec3f,face:vec3f,bump:vec3f,kind:vec2f,fine:f32,blotch:f32,wet:f32,footprint:f32)->FoundrySurface {
  let id=i32(round((kind.x-6.)*256.));
  let wear=g.masonry.y;
  let grit=.45*blotch+.55*fine;
  let pits=wear*smoothstep(.61,.805,grit);
  let lime=mix(vec3f(.26,.194,.127),vec3f(.68,.607,.466),smoothstep(.18,.76,grit));
  var stone=lime;
  var n=normalize(mix(face,bump,.21+.24*pits));
  var metal=0.;
  var rough=.78-.4*wet;
  var glow=vec3f(0.);
  if(id==4 || id==9){
    // Stagger the bed joints. Vary header lengths one course at a
    // time so adjacent blocks share a single worn, bevelled seam.
    let flat=abs(face.y)>.74;
    let u=select(vec3f(1.,0.,0.),vec3f(0.,0.,1.),abs(face.x)>abs(face.z)&&!flat);
    let v=select(vec3f(0.,1.,0.),vec3f(0.,0.,1.),flat);
    let size=g.masonry.x*select(1.,1.36,id==9);
    let tile=vec2f(dot(u,p),dot(v,p))/(size*vec2f(.82,.37))+wear*(fine-.5)*vec2f(.069,.146);
    let row=floor(tile.y);
    let block=vec2f(tile.x*(.86+.33*hash(row+74.))+.5*row+.17*hash(row),tile.y);
    let tone=hash(dot(floor(block),vec2f(8.87,71.3)));
    let edge=fract(block)-.5;
    let seam=(.5-abs(edge))*vec2f(.82,.37);
    let bond=min(seam.x,seam.y);
    let aa=clamp(.5*footprint/size,.002,.065);
    let width=.006+wear*(.014*blotch+.024*pits);
    let coverage=1.-smoothstep(.034,.19,footprint/size);
    let joint=1.-smoothstep(width-aa,width+aa,bond);
    let slope=select(v*sign(edge.y),u*sign(edge.x),seam.x<seam.y);
    let bevel=coverage*(1.-smoothstep(width,width+.018+aa,bond))*(1.-.77*joint);
    n=normalize(n+bevel*(slope-face*dot(slope,face))*.67);
    let mortar=select(.69,.82,id==9);
    if(id==9){stone=mix(vec3f(.043,.046,.056),vec3f(.18,.145,.11),grit);}
    stone*=(.78+.41*tone)*(1.-mortar*joint*coverage-.27*bevel);
  }else if(id==5){
    // A fine-grained monolith for faces and hands. Keep the broad
    // chisel planes visible even in cool, raking moonlight.
    let gritUV=vec2f(p.x+.3*p.y+.81*p.z,p.y-.18*p.x+.56*p.z);
    let crystal=noise(gritUV*91.+blotch);
    let grain=1.-smoothstep(.008,.036,footprint);
    stone=mix(vec3f(.486,.402,.289),lime,.59)*(1.+(crystal-.5)*grain*.38);
    rough=.655-.34*wet;
    n=normalize(mix(face,bump,.114+.19*pits));
  }else if(id==6){
    stone=vec3f(.806,.736,.566);
    rough=.31;
  }else if(id==7){
    let jitter=vec2f(noise(p.xz*16.+g.eye.w*.91),noise(p.zx*14.-g.eye.w*.73))-.5;
    n=normalize(face+vec3f(jitter.x,0.,jitter.y)*.16);
    stone=vec3f(.024,.118,.125);
    rough=.102;
    metal=.36;
  }else if(id==8 || id==12 || id==16){
    let oxide=select(vec3f(.527,.052,.023),vec3f(.008,.24,.187),id==12);
    let paint=select(oxide,vec3f(.71,.326,.033),id==16);
    let loss=wear*smoothstep(.45,.765,.76*fine+.39*blotch);
    stone=mix(lime,paint,g.masonry.w*(1.-loss));
    rough-=.074;
  }else if(id==10 || id==11 || id==17 || id==18){
    let rust=wear*smoothstep(.55,.74,grit);
    let grain=mix(vec3f(.055,.063,.077),vec3f(.138,.147,.161),grit);
    let temper=select(grain,grain*1.82,id==18||id==17);
    let iron=mix(temper,vec3f(.256,.075,.012),rust);
    stone=select(iron,mix(vec3f(.49,.218,.058),vec3f(.014,.106,.093),rust),id==11);
    rough=.41-.14*wet+.22*rust;
    n=normalize(mix(face,bump,.107+.16*rust));
    metal=.81-.56*rust;
  }else if(id==13 || id==19){
    let grain=noise(vec2f(dot(p.xz,vec2f(.67,.49)),p.y*24.+fine));
    stone=mix(vec3f(.052,.018,.007),vec3f(.276,.108,.037),grain);
  }else if(id==14){
    let embers=noise(vec2f(p.x*4.+p.z*3.,p.y*5.-g.eye.w*.61)+fine);
    let core=smoothstep(.18,.9,embers+.18*blotch);
    glow=g.forgeHeat.x*mix(vec3f(2.6,.044,.001),vec3f(12.6,2.09,.071),core*core);
    stone=vec3f(.096,.019,.004);
  }else if(id==15){
    // Kind.y falls from one at the grate to zero at the crown. The
    // updraft and the narrower tongues share a stable bed of coals.
    let f=(p-warp(g.forgeBase.xyz))/g.forgeBase.w;
    let x=dot(f.xz,vec2f(g.forgeFrame.w,-g.forgeFrame.z));
    let flow=vec2f(x,f.y*.57-g.eye.w*1.14);
    let curl=fbm(flow*3.1);
    let fire=fbm(flow*vec2f(8.5,3.2)+curl*3.97);
    let heat=smoothstep(.13,1.02,kind.y+.63*fire+.62*curl+.18*g.forgeHeat.y-.68-.25*x*x);
    glow=g.forgeHeat.x*heat*mix(vec3f(2.7,.047,.003),vec3f(24.,6.25,.29),heat*heat*heat);
    stone=vec3f(.054,.017,.008);
  }else if(id==20){
    stone=vec3f(.024,.025,.02);
  }else if(id==21){
    let d=distance(p,warp(g.forgeDie.xyz))/max(.001,g.forgeDie.w);
    let skin=fbm(p.xy*21.+vec2f(0.,.26*g.eye.w));
    let heat=smoothstep(.07,.85,1.21-2.46*d+.49*(skin-.5));
    glow=g.forgeFeed.w*mix(vec3f(.72,.009,.001),vec3f(13.,2.17,.091),heat);
    stone=vec3f(.061,.026,.019);
  }else if(id==22){
    let lit=.23+.73*noise(p.xy*vec2f(4.,1.3)-vec2f(0.,g.eye.w*.73));
    glow=g.forgeHeat.w*lit*vec3f(3.89,.521,.013);
    stone=vec3f(.013,.02,.026);
  }else if(id==23){
    let eddy=fbm(p.xz*7.+g.eye.w*.77+fine*1.83);
    glow=g.forgeHeat.x*vec3f(14.2,2.88,.117)*(.51+1.2*eddy);
    stone=vec3f(.092,.032,.016);
  }else if(id==25){
    stone=mix(vec3f(.043,.042,.047),vec3f(.196,.177,.133),grit);
    rough=.59-.32*wet;
  }else if(id==26){
    // Raised rims polish first. In the tide band, green salts collect in pits.
    let gold=g.relic.w*step(.7,kind.y);
    let age=1.42*g.relic.z+.27*wet*(1.-smoothstep(.06,1.62,p.y))-.21*gold;
    let oxide=smoothstep(.78,1.29,age+.61*grit)*smoothstep(0.,.18,g.relic.z);
    let brass=mix(vec3f(.45,.179,.049),vec3f(.95,.596,.161),gold);
    stone=mix(brass,vec3f(.023,.252,.183)*(.69+.88*grit),oxide);
    rough=.32-.14*gold+.31*oxide-.056*wet;
    n=normalize(mix(face,bump,.067+.18*oxide));
    metal=.88-.61*oxide;
  }else if(id==27){
    let amber=kind.y>.7;
    stone=select(vec3f(.008,.205,.223),vec3f(.64,.142,.013),amber);
    glow=select(g.relic.x*vec3f(.019,2.13,1.77),g.relic.y*vec3f(4.9,1.13,.109),amber);
    let facet=abs(dot(face,normalize(g.eye.xyz-p)));
    glow*=(.69+.44*grit)*(.49+.51*facet);
    rough=.147;
    n=face;
  }
  let tide=wet*wear*(1.-smoothstep(.06,.8+.69*blotch,p.y));
  stone=mix(stone,stone*vec3f(.43,.68,.53),tide);
  var finish=stone*(1.-.38*wet)*(1.-.44*pits);
  if(g.style.x==7.){finish=floor(finish*13.+.5)/13.;}
  return FoundrySurface(finish,n,rough,metal,glow);
}
`;var ct=`struct FoundrySurface {
  base:vec3f,
  normal:vec3f,
  rough:f32,
  metalness:f32,
  glow:vec3f,
}
fn cityColor(hue:f32)->vec3f {
  let c=clamp(abs(fract(hue/(2.*PI)+vec3f(0.,2./3.,1./3.))*6.-3.)-1.,vec3f(0.),vec3f(1.));
  return .007+.993*c*c;
}
fn drumPulse(seed:f32)->f32 {
  let t=g.eye.w*5.+seed*17.3;
  return 1.+g.cityFuel.z*(.073*sin(t)+.052*sin(t*2.71)+.21*(noise(vec2f(t*.89,31.))-.5));
}
fn yardLight(delta:vec3f,n:vec3f,v:vec3f,c:vec3f,rough:f32,spread:f32)->vec3f {
  let d2=max(.0001,dot(delta,delta));
  let l=delta*inverseSqrt(d2);
  let h=normalize(v+l+vec3f(.00001));
  let spec=pow(sat(dot(n,h)),mix(138.,4.,rough));
  let diffuse=sat(dot(n,l));
  return (c*(.09+.82*diffuse)+(.13+schlick(.04,dot(v,n)))*spec*(1.-rough))/(d2+spread*spread);
}
// The radius shrinks by conservation of flow while a jet accelerates.
// Use the same speed for the dynamic mesh and the foam under its tip.
fn drainSpeed()->f32{
  let dt=sqrt(2.*(g.cityDrain.z+.28)/g.physics.x);
  return min((g.cityPlan.w-.93)/dt,.42+1.37*g.cityDrain.w);
}
fn drainLanding()->f32{
  return g.cityPlan.w-.53-drainSpeed()*sqrt(2.*g.cityDrain.z/g.physics.x);
}
fn drainCore()->f32{
  let u=drainSpeed();
  let impact=length(vec2f(u,sqrt(2.*g.cityDrain.z*g.physics.x)));
  return .435*g.cityDrain.y*sqrt(u/impact)*min(1.,sqrt(g.cityDrain.w));
}
// xy = slope, z = aeration, w = dark trough. The solver supplies the
// longer waves. Resolve the short, broken capillary front at pixel scale.
fn drainRing(p:vec2f,px:f32)->vec4f{
  let row=max(0.,round((p.y+.27)/2.18));
  let side=step(-.72,p.x);
  let delta=p-vec2f(-.72+(2.*side-1.)*drainLanding(),2.18*row-.27);
  let d=length(delta);
  if(row*2.+side>=g.cityDrain.x||d>1.09){return vec4f(0.);}
  let r=d-drainCore();
  let flow=delta/max(.001,d);
  let drift=g.eye.w*(1.-g.ice.x);
  let fizz=fbm(delta*18.-drift*flow*2.8);
  let radial=r+.069*(fizz-.5);
  let phase=radial*29.-drift*9.3+1.36*side;
  let mask=(1.-smoothstep(.46,1.086,d))*sat(g.cityDrain.w*1.74)*(1.-g.ice.x);
  let wave=cos(phase)*mask*(1.-smoothstep(.042,.13,px));
  let crown=1.-smoothstep(.0,.34,abs(radial-.057));
  let bubbles=smoothstep(.32,.76,fizz+.15*wave);
  let air=crown*mask*(.13+.87*bubbles);
  let trough=(1.-smoothstep(.044,.57,abs(radial-.27)))*(.62-.37*wave);
  return vec4f(flow*wave*(.081+.14*crown),air,mask*trough);
}
fn drainFroth(p:vec3f,n:vec3f)->vec3f{
  let t=sqrt(2.*g.cityDrain.z/g.physics.x);
  let u=drainSpeed();
  let extent=drainLanding();
  let row=max(0.,round((p.z+.27)/2.18));
  let side=step(-.72,p.x);
  let offset=vec2f(abs(p.x+.72)-extent,p.z+.27-row*2.18);
  if(2.*row+side>=g.cityDrain.x||dot(offset,offset)>1.53){return vec3f(0.);}
  let speed=length(vec2f(u,g.physics.x*t));
  let width=.435*g.cityDrain.y*sqrt(u/speed)*min(1.,sqrt(g.cityDrain.w));
  let core=max(.071,width);
  let radial=length(offset);
  let drift=g.eye.w*1.27;
  let flow=offset/max(.001,radial);
  let spray=fbm(offset*15.-drift*flow*2.8);
  let radius=radial+core*(spray-.5);
  let ring=.55+.45*sin(37.*radius-drift*12.);
  let front=1.-smoothstep(.53*core,3.*core+.25,radius);
  let wave=ring*(1.-smoothstep(core,.82+core,radius));
  let bubbles=smoothstep(.32,.68,spray+.13*ring);
  let air=(front+.29*wave)*(.13+.87*bubbles);
  let tint=pouredTint();
  let foam=.38*skyTint()+.34*tint+.074*lightColor()+.127;
  let low=1.-smoothstep(.11,.41,abs(p.y));
  return foam*air*sat(g.cityDrain.w*1.8)*low*sat(n.y*2.);
}
fn foundrySpill(p:vec3f,n:vec3f,v:vec3f,c:vec3f,rough:f32)->vec3f {
  var result=vec3f(0.);
  if(g.cityHeat.x>0.&&g.cityHeat.z*g.cityHeat.w>0.){
    let hot=glowColor(g.cityFuel.x);
    let size=g.cityHeat.y;
    // Empty and extinguished slots carry zero fuel. A fixed bound avoids
    // a driver stall with divergent control flow on some software adapters.
    for(var i=0u;i<6u;i++){
      let drum=g.barrels[i];
      if(drum.w>0.){
      let height=.92*size+.26*g.cityHeat.z*drum.w;
      let light=warp(drum.xyz+vec3f(.06*g.physics.y,height,0.));
      let weight=drumPulse(f32(i))*drum.w*size*size;
      result+=hot*weight*g.cityHeat.w*8.7*yardLight(light-p,n,v,c,rough,.52*size);
      }
    }
  }
  if(g.cityDrain.x*g.cityDrain.w>0.){
    if(g.cityBuild.w==0.&&abs(p.y)<.41&&n.y>0.){result+=drainFroth(p,n)*(1.-g.ice.x);}
    // A glowing liquid is a line source along the spillway. At each
    // elevation integrate the nearest point on the moving stream.
    let dye=ingredientShare(14.);
    let gate=g.cityBuild.w>0.;
    if(dye>0.&&p.y>select(0.,-.36,gate)&&p.y<g.cityDrain.z+2.){
      let i=clamp(round((p.z+.27)/2.18),0.,floor((g.cityDrain.x-1.)*.5));
      let side=select(-1.,1.,p.x>-.72&&i*2.+1.<g.cityDrain.x);
      let y=clamp(p.y,0.,g.cityDrain.z);
      let travel=drainSpeed()*sqrt(2.*(g.cityDrain.z-y)/g.physics.x);
      let origin=vec3f(-.72+side*(g.cityPlan.w-.53-travel),y,i*2.18-.27);
      let dyeLight=vec3f(.24,1.,.034)*g.cityDrain.y*dye*sat(g.cityDrain.w);
      let attenuation=select(1.,smoothstep(-.36,.42,p.y)*(.18+.38*g.fluorescence.x),gate);
      result+=dyeLight*g.cityLight.z*1.93*attenuation*yardLight(origin-p,n,v,c,rough,.97);
    }
  }
  let signs=g.cityBuild.z;
  if(g.cityBuild.w>0.&&p.z<.6&&p.y>2.&&p.y<10.){
    // Recessed work lamps skim the wet face of the crest. Keep the
    // centre neutral and let the side lights tint its outside shoulders.
    let source=vec3f(clamp(p.x,-2.84,1.4),6.58+g.cityBuild.w,-3.04);
    let tint=cityColor(select(g.cityGlow.x,g.cityGlow.y,p.x>-.72));
    let lamp=mix(vec3f(.48,.76,1.),tint,sat(abs(p.x+.72)*.26));
    result+=lamp*g.cityGlow.z*g.cityLight.z*yardLight(source-p,n,v,c,rough,.88);
  }
  if(g.cityGlow.z*g.cityLight.z>0.&&(g.cityPlan.z>0.||signs>0.)){
    // Integrate each strip at the nearest point on its length. Long
    // reflections then slide along the quay rather than following the eye.
    for(var j=0;j<2;j++){
      let side=f32(j)*2.-1.;
      let neon=cityColor(select(g.cityGlow.x,g.cityGlow.y,j==1));
      let t=g.eye.w*g.cityGlow.w;
      let wave=.83+.17*sin(t*2.31+side+p.z*1.3);
      let wall=-.72+side*g.cityPlan.w;
      var flux=vec3f(0.);
      if(g.cityPlan.z>0.){
        let low=vec3f(wall-side*.11,.42,clamp(p.z,-2.,7.));
        let high=vec3f(-.72+side*select(3.23,2.56,g.cityBuild.w>0.),clamp(p.y,1.5,5.7),-2.);
        flux=1.9*yardLight(low-p,n,v,c,rough,.86)+3.4*yardLight(high-p,n,v,c,rough,1.13);
      }
      if(signs>f32(j)){
        let y=select(4.85+sin(f32(j)*2.73)*1.4,5.17+sin(f32(j)*2.73)*.95,g.cityBuild.w>0.);
        let x=select(wall,wall-side*.504,g.cityBuild.w>0.);
        let delta=vec3f(x,clamp(p.y,y-1.4,y+1.4),select(-.82,.94,g.cityBuild.w>0.))-p;
        flux+=4.2*yardLight(delta,n,v,c,rough,1.07);
      }
      result+=flux*neon*g.cityLight.z*g.cityGlow.z*wave;
    }
  }
  return result;
}
fn cityCloudBank(dir:vec3f)->vec2f {
  let a=asin(clamp(dir.y,-1.,1.));
  let rise=g.cityCloud.y-a;
  let drift=vec2f(g.eye.w*.032*g.cityCloud.z,0.);
  let lateral=dir.xz+dir.y*vec2f(.27,1.4);
  let p=lateral*6.17/g.cityCloud.w+drift;
  let billow=fbm(p+fbm(p*.64+drift*.7));
  let edge=fbm(p*4.21+billow*2.39+drift*.37);
  let shadow=fbm(p*2.18+vec2f(.16,-.33)+edge*.8);
  let height=rise+.35*(billow-.47)+.14*(edge-.49);
  let cover=smoothstep(-.096,.078,height)*g.cityCloud.x;
  let shade=.32+.52*billow+.72*edge-.51*shadow+.53*exp(-abs(height)*11.);
  return vec2f(1.-exp(-1.52*cover),shade);
}
fn foundryClouds(dir:vec3f,rough:f32,color:vec3f)->vec3f {
  var result=color;
  let city=g.cityPlan.x+g.cityPlan.z+g.cityBuild.z;
  if(city>0.&&g.cityAir.x>0.){
    let fog=cityColor(g.cityAir.y)*.19+.009;
    let fogHeight=exp(-abs(.22-dir.y)*3.2);
    result+=fog*g.cityAir.x*fogHeight;
  }
  if(g.cityCloud.x<=0.||rough>.42){return result;}
  let cloud=cityCloudBank(dir);
  if(g.skyPort.x>0.){
    let far=skyTint()*.43+lightColor()*.163;
    let veil=mix(result,far*cloud.y,.76*cloud.x);
    let eye=scenePoint(g.eye.xyz);
    return mix(skyClouds(eye,dir,150.,veil),result,smoothstep(.19,.42,rough));
  }
  let sun=pow(sat(dot(dir,g.sun.xyz)),4.);
  let tint=mix(skyTint(),cityColor(g.cityAir.y),.16);
  let scatter=tint*.51+lightColor()*(.075+.19*sun);
  return mix(result,scatter*cloud.y,cloud.x*(1.-smoothstep(.19,.42,rough)));
}

// The cylinder is .92 m tall at unit scale. The same unscaled material
// frame is used on landing stages and on a freely moving oil drum.
fn drumMetal(local:vec3f,n:vec3f,wet:f32,px:f32,burn:f32,part:i32)->FoundrySurface{
  let side=local.xz;
  let y=local.y;
  let detail=1.-smoothstep(.015,.056,px);
  let pos=vec2f(atan2(side.x,side.y+.000001)*.32,y);
  let mottling=fbm(pos*11.6);
  let grit=noise(pos*188.);
  let coarse=fbm(pos*vec2f(38.,7.)+mottling*2.);
  let decay=g.citySteel.x;
  let rim=smoothstep(.71,.92,y)+1.-smoothstep(.01,.17,y);
  let damage=smoothstep(.51,.73,.61*mottling+.39*grit+.23*rim+.69*(decay-.56));
  let stripe=1.-smoothstep(.046,.053,abs(abs(y-.46)-.166));
  let tilt=.8*pos.x-y;
  let bars=smoothstep(.44,.51,fract(tilt*9.));
  let orange=vec3f(.52,.117,.026);
  let enamel=mix(orange,vec3f(.71,.62,.31)*(.12+.88*bars),stripe*.92);
  var base=enamel;
  var metal=.54;
  var rough=.37;
  let fuel=burn*g.cityHeat.w*smoothstep(0.,.18,g.cityHeat.z);
  var glow=vec3f(0.);
  if(part==0){
    // A faded safety diamond wraps with the curved shell.
    let signPos=vec2f(fract(.5+pos.x/.67)-.5,y-.46)*vec2f(.67,1.);
    let diamond=abs(signPos.x)+abs(signPos.y);
    let border=1.-smoothstep(.103,.11,diamond);
    let icon=1.-smoothstep(.04,.049,length((signPos+vec2f(.0,.016))*vec2f(1.6,1.)));
    base=mix(base,vec3f(.68,.58,.42),border*detail);
    base=mix(base,vec3f(.022,.016,.011),icon*detail);
  }else if(part==1){
    base=vec3f(.18,.194,.195);
    metal=.88;
    rough=.24;
  }else{
    base=vec3f(.014,.011,.01);
    metal=.19;
    rough=.68;
    glow=glowColor(g.cityFuel.x)*fuel*(.48+grit)*select(.44,2.8,part==3);
  }
  let oxide=mix(vec3f(.062,.021,.007),vec3f(.36,.092,.016),grit);
  if(part<2){
    base=mix(base,oxide,damage);
    rough+=damage*.32;
    base*=.56+.34*coarse+.16*grit;
    base*=1.-g.citySteel.z*(.23*rim+.4*coarse);
    glow+=glowColor(g.cityFuel.x)*fuel*smoothstep(.81,.92,y)*.17;
  }
  let radial=normalize(vec3f(side.x,.00001,side.y));
  let smoothNormal=select(n,mix(n,radial,.69),part<2&&abs(n.y)<.2);
  let bump=vec3f(grit-.5,.36-mottling,coarse-.5)*detail*.21*(.18+damage);
  return FoundrySurface(base,normalize(smoothNormal+bump),max(.12,rough-.17*wet),metal,glow);
}

// A random floor plan, venetian blinds and a shallow view-dependent
// interior. At distance the mullions and slats integrate into the glass.
fn cityWindow(q:vec2f,view:vec2f,glass:i32,px:f32)->vec4f {
  let pitch=select(vec2f(.34,.43),vec2f(.62,.52),glass==41||glass==42);
  let st=q/pitch;
  let id=floor(st);
  let r=dot(id,vec2f(71.4,135.81))+f32(glass)*3.17;
  let light=hash(r+.45);
  let occupied=1.-smoothstep(g.cityLight.x-.008,g.cityLight.x+.008,light+.009);
  let uv=fract(st)-.5;
  let aa=clamp(px*1.34,.004,.17);
  let resolved=1.-smoothstep(.093,.34,px);
  let shutter=.86+.41*hash(floor(id.y*1.08)+.12);
  let border=max(abs(uv.x),abs(uv.y)*1.37*shutter);
  let opening=mix(.54,1.-smoothstep(.397-aa,.41+aa,border),resolved);
  let back=uv+view*.18;
  let reveal=1.-smoothstep(.28,.49,max(abs(back.x),abs(back.y)));
  let slats=mix(.77,.69+.31*sin(back.y*57.),resolved*(1.-smoothstep(.016,.06,px)));
  let curtain=smoothstep(.11,.19,back.x+hash(r+3.7));
  let tint=hash(r+.71);
  let warm=vec3f(1.,.42,.173);
  let cool=vec3f(.26,.66,1.);
  let lamp=mix(warm,cool,smoothstep(.31,.78,tint));
  let accent=cityColor(select(g.cityGlow.x,g.cityGlow.y,hash(id.y*1.79)>.5));
  let lum=mix(lamp,accent,.88*step(.81,tint));
  let block=hash(dot(floor(id/vec2f(4.,2.)),vec2f(5.91,6.73)));
  let intensity=occupied*g.cityLight.y*(.15+1.35*hash(r+9.5))*(.37+.74*block);
  let glow=lum*opening*intensity*slats*(.16+.84*reveal)*(.38+.62*curtain);
  return vec4f(glow,opening);
}
// Real floors with narrow mullions and groups of adjoining rooms. A
// shadowed spandrel and occasional lowered blinds separate the storeys.
fn districtGlass(q:vec2f,view:vec2f,finish:i32,px:f32)->vec4f{
  let st=q/select(vec2f(.637,2.82),vec2f(.831,2.59),finish==41||finish==42);
  let id=floor(st);
  let storey=floor(st.y);
  let cell=fract(st)-.5;
  let block=hash(dot(vec2f(floor(id.x*.214),storey),vec2f(31.4,92.1))+f32(finish));
  let pane=hash(dot(id,vec2f(77.,24.3))+f32(finish));
  let aa=clamp(px*.53,.021,.2);
  let vertical=1.-smoothstep(.413-aa,.414+aa,abs(cell.x));
  let mullion=mix(vertical,.81,smoothstep(.19,.47,px));
  let drop=mix(.28,.091,step(.77,block));
  let sill=1.-smoothstep(drop-aa*.43,drop+aa*.43,abs(cell.y-.05));
  let window=sill*mullion;
  let rear=abs(fract(st.x*.272+view.x*.324)-.5);
  let parallax=.36+.64*(1.-smoothstep(.31,.48,rear));
  let desk=smoothstep(.066,.17,cell.y+view.y*.21)*(.33+pane);
  let hue=cityColor(select(g.cityGlow.x,g.cityGlow.y,hash(storey+1.71)>.5));
  let temperature=mix(vec3f(1.,.496,.214),vec3f(.279,.628,1.),step(.48,hash(block*42.)));
  let bulb=mix(temperature,hue,.72*step(.72,hash(114.*block)));
  let room=step(.017+.58*block+.4*pane,g.cityLight.x);
  let glow=bulb*room*window*(.14+.98*pane)*parallax*(.47+desk)*g.cityLight.y;
  return vec4f(glow,window);
}
fn cityPanel(p:vec3f,px:f32)->vec3f{
  let side=select(-1.,1.,p.x>-.72);
  let locks=g.cityBuild.w>0.;
  let row=clamp(round(select((p.z+.86)/2.24,(p.z-.944)/2.18,locks)),0.,3.);
  let index=2.*row+step(0.,side);
  let y=4.85+sin(index*2.73)*1.4+row*.51;
  let center=vec2f(-.72+side*(g.cityPlan.w+.23+.2*(row%2.)),y);
  var q=(p.xy-center)/vec2f(.41+.14*(index%3.),1.34+.45*(index%2.));
  if(locks){
    let at=vec2f(-.72+side*(g.cityPlan.w-.504-.089*(row%2.)),5.17+sin(index*2.73)*.95+.58*row);
    q=(p.xy-at)/vec2f(.378+.083*(index%3.),1.196+.183*(index%2.));
  }
  let clock=g.eye.w*g.cityGlow.w;
  let border=1.-smoothstep(.89,.94,max(abs(q.x),abs(q.y)));
  let a=cityColor(select(g.cityGlow.x,g.cityGlow.y,side<0.));
  let b=cityColor(select(g.cityGlow.y,g.cityGlow.x,side<0.));
  let screen=sat(.47+.41*sin(clock+q.y+index));
  let scan=.79+.21*sin(q.y*177.+clock*.87)*(1.-smoothstep(.005,.022,px));
  let delta=.016+min(.06,px*1.08);
  var ink=0.;
  if(index%3.<1.){
    // Cascading chevrons and diagonal exclusion stripes.
    let v=abs(fract(q.y*2.26+clock*.53-.52*abs(q.x))- .5);
    ink=(1.-smoothstep(.09,.09+delta,v))*(1.-smoothstep(.61,.68,abs(q.x)));
    ink+=.58*step(.71,abs(q.x))*step(.47,fract(q.y*14.-q.x*2.));
  }else if(index%3.<2.){
    // An oscilloscope trace and drifting level meters.
    let v=abs(q.x-.49*sin(q.y*12.+clock)*cos(q.y*8.-clock*.41));
    let grid=floor((q.y+.77)*18.);
    let bar=.31+.48*hash(grid+18.);
    ink=1.-smoothstep(.043,.07+delta,v);
    ink+=step(abs(q.x),bar)*.43*step(.33,fract(q.y*18.));
  }else{
    // A column of offset, broken circles.
    let uv=vec2f(q.x,fract(q.y*1.82+.5)*2.-1.);
    let arc=abs(length(uv)-.57);
    let bearing=dot(uv,vec2f(cos(clock),sin(clock)));
    ink=(1.-smoothstep(.083,.083+delta,arc))*smoothstep(-.44,-.35,bearing);
    ink+=1.-smoothstep(.17,.21,length(uv));
  }
  return g.cityGlow.z*border*scan*(.083*b+a*ink*(.78+.52*screen));
}
fn foundryFinish(local:vec3f,p:vec3f,n:vec3f,v:vec3f,finish:i32,wet:f32,px:f32)->FoundrySurface{
  // The ground district and the sky port are mutually exclusive. Keep
  // the port's guide lights and pool tiles on their own finish path.
  if(g.cityBuild.w>0.&&(finish==96||finish==97)){
    let yellow=finish==96;
    let coat=select(vec3f(.71,.82,.84),vec3f(.95,.36,.014),yellow);
    let shine=select(.51+.62*abs(dot(n,v)),.21,yellow);
    return FoundrySurface(coat,n,.52-.17*wet,.03,coat*shine);
  }
  if(finish>=92||(finish>=56&&finish<64)){return portSurface(local,p,n,v,finish,wet,px);}
  if(finish>=64){
    let i=(finish-64)/4;
    let drum=g.barrels[i];
    return drumMetal((local-drum.xyz)/g.cityHeat.y,n,wet,px/g.cityHeat.y,drum.w,(finish-64)%4);
  }
  let side=abs(n.x)>abs(n.z);
  let wall=vec2f(select(local.x,local.z,side),local.y);
  let q=select(wall,local.xz,abs(n.y)>.79);
  let close=1.-smoothstep(.023,.113,px);
  let t=g.eye.w*g.cityGlow.w;
  let grain=noise(q*123.);
  let stains=fbm(q*vec2f(7.,1.2));
  let rust=fbm(q*8.+stains*1.43);
  let A=cityColor(g.cityGlow.x);
  let B=cityColor(g.cityGlow.y);
  let clock=.89+.11*sin(q.x*1.41+q.y*.68+t*2.7);
  var base=vec3f(.053,.07,.082);
  var metallic=.64;
  var rough=.36;
  var glow=vec3f(0.);
  var bump=vec3f(grain-.5,.4-stains,rust-.46)*close*.12;
  let f=finish;
  if(f==32||f==33){
    let tile=fract(q/vec2f(1.59,.81));
    let line=max(abs(tile.x-.5),abs(tile.y-.5));
    let seam=smoothstep(.477,.497,line);
    let stud=smoothstep(.02,.038,length(abs(tile-.5)-vec2f(.418,.36)));
    let tileTone=hash(dot(floor(q/vec2f(1.59,.81)),vec2f(7.4,37.2)));
    let brick=mix(vec3f(.128,.151,.16),vec3f(.225,.22,.19),tileTone);
    let scale=.71+.62*rust+.22*grain;
    let clean=1.-(.52*seam+.51*(1.-stud))*close;
    let damp=smoothstep(.34,.72,stains-.09*grain)*g.citySteel.y;
    base=brick*scale*clean*(1.-.71*damp);
    if(f==33){base=mix(base,vec3f(.045,.057,.064),.53);}
    rough=.72-.21*damp;
    metallic=.06;
    bump*=1.+1.8*g.citySteel.y;
  }else if(f==34||f==53){
    let grid=fract(q*vec2f(14.,12.));
    let bar=select(max(grid.x,grid.y),grid.y,f==53);
    base*=mix(.52,smoothstep(.5,.78,bar),close);
    glow+=A*g.cityGlow.z*.051*(1.-grid.y)*select(.22,1.,f==53);
  }else if(f>=40&&f<=43){
    let parallax=vec2f(select(v.x,v.z,side),v.y);
    var room=vec4f(0.);
    if(g.cityBuild.w>0.&&local.z< -15.){
      room=districtGlass(q,parallax,f,px);
    }else{
      let pitch=select(1.,1.74,g.cityBuild.w>0.);
      room=cityWindow(q/pitch,parallax,f,px/pitch);
    }
    base=mix(vec3f(.057,.064,.083),vec3f(.009,.024,.043),room.w);
    rough=.37-.23*room.w;
    metallic=.23;
    if(abs(n.y)<.61){glow=room.rgb;}
    bump*=.12;
  }else if(f==49||f==50){
    glow=cityPanel(local,px);
    base=vec3f(.026,.016,.04);
    rough=.16;
  }else if((f>=44&&f<=48)||f==52||f==55){
    var color=select(A,B,f==45);
    if(f==46||f==47||f==48){color=select(vec3f(1.,.42,.078),vec3f(1.,.024,.007),f==48);}
    if(f==52){color=mix(vec3f(.57,.82,1.),A,.44);}
    if(f==55){color=mix(A,B,sat(.5+.5*sin(t+p.x*1.4)));}
    let blink=smoothstep(.44,.93,sin(t*2.7+p.x*.62+p.z*.19));
    let gain=select(clock,.21+.96*blink,f==47||f==48);
    glow=gain*color*select(g.cityGlow.z,g.cityLight.w,f==48);
    if(f==46){glow*=.64;}
    if(f==44||f==45){
      let u=abs(n.x)>.5;
      let tile=select(q.x,local.z,u)*1.32+q.y*.14;
      let power=hash(floor(tile)+floor(q.y*.97)*2.31);
      let dim=smoothstep(.01,.08,abs(fract(tile)-.5));
      glow*=(.31+.54*power)*(.31+.69*dim);
    }
    rough=.15;
  }else if(f==39||f==54){
    base=vec3f(.007,.008,.011);
    rough=.72;
  }else{
    if(f==36){base=vec3f(.165,.087,.052);}
    if(f==37){base=vec3f(.37,.42,.46);rough=.18;metallic=.87;}
    if(f==38){
      let band=fract(q.x*3.7+q.y*3.4);
      base=mix(vec3f(.024,.017,.012),vec3f(.68,.33,.035),smoothstep(.47,.52,band));
    }
    let oxide=smoothstep(.46,.69,rust+.22*(grain-.5)+.63*(g.citySteel.x-.59));
    base=mix(base,vec3f(.28,.081,.013)*(.53+stains),oxide);
    rough+=oxide*.4;
    metallic*=1.-.61*oxide;
  }
  let oily=wet*g.citySteel.w;
  base*=1.-.64*g.citySteel.z*smoothstep(.17,.84,stains);
  base*=1.-.28*oily;
  rough=max(.1,rough-.22*oily);
  let dist=distance(p,g.eye.xyz);
  let fog=1.-exp(-max(0.,dist-12.)*g.cityAir.x*select(.028,.014,g.cityBuild.w>0.));
  let air=.015+.19*cityColor(g.cityAir.y);
  glow=mix(glow,air*.83,fog);
  if(g.skyPort.x>0.&&p.z< -12.){
    let eye=scenePoint(g.eye.xyz);
    glow=skyClouds(eye,-v,distance(eye,p),glow);
  }else if(g.cityCloud.x>0.&&p.z< -8.){
    let eye=scenePoint(g.eye.xyz);
    let cloud=cityCloudBank(normalize(p-eye));
    let alpha=cloud.x*smoothstep(8.,27.,-p.z);
    glow=mix(glow,(skyTint()*.54+.13*lightColor())*cloud.y,alpha);
    base*=1.-alpha;
  }
  return FoundrySurface(base,normalize(n+bump),rough,metallic,glow);
}

// Each oil fire samples a shallow volume attached to the open end of
// the drum. A dropped drum and a fixed drum can use the same entry point.
struct DrumPatch {
  @builtin(position) pos:vec4f,
  @location(0) st:vec2f,
  @location(1) @interpolate(flat) info:vec4f,
  @location(2) height:f32,
}
fn drumPatch(id:u32,mouth:vec3f,scale:f32,burn:f32,seed:f32)->DrumPatch{
  let uv=array<vec2f,6>(vec2f(-1.,0.),vec2f(1.,0.),vec2f(1.,1.),
    vec2f(-1.,0.),vec2f(1.,1.),vec2f(-1.,1.))[id];
  let eye=scenePoint(g.eye.xyz);
  let right=normalize(cross(vec3f(0.,1.,0.),eye-mouth)+vec3f(.00001,0.,0.));
  let height=max(.04,g.cityHeat.z*burn);
  let y=uv.y*(height*2.36+scale*.13)-scale*.13;
  let z=uv.x*(.59*scale+.22*height);
  let p=mouth+z*right+vec3f(.082*g.physics.y*max(0.,y),y,0.);
  return DrumPatch(clip(p),vec2f(z/scale,y/height),vec4f(scale,burn,seed,height),p.y);
}
fn drumFlame(v:DrumPatch)->vec4f {
  if(v.info.y<=0.||g.cityHeat.w*g.cityHeat.z<=0.){discard;}
  let st=v.st;
  let seed=v.info.z;
  let burn=v.info.y;
  let phase=g.eye.w*sqrt(g.physics.x/max(.19,v.info.w))*.61;
  let fuel=g.cityFuel.z;
  let wavering=sin(phase*4.3+seed-st.y*5.4)*.043+sin(phase*2.34+seed*7.-st.y*1.79)*.101;
  let x=st.x-st.y*fuel*wavering;
  let uv=vec2f(x*3.1+seed*2.57,st.y*2.44-phase);
  let gust=fbm(uv*.82+3.7);
  let pulse=drumPulse(seed);
  let w=clamp(st.y,0.,1.);
  let tint=glowColor(g.cityFuel.x);
  var sum=vec3f(0.);
  var alpha=0.;
  for(var j=0;j<5;j++){
    let z=f32(j)*.11-.22;
    let swirl=fbm(uv*vec2f(1.78,1.26)+vec2f(z*2.,3.1*z)+gust);
    let shape=fuel*(.43*(swirl-.5)+.26*(gust-.5));
    let radius=.244*burn*(1.-w*.93)*pulse;
    let r=length(vec2f(x+shape*(.68+w),z));
    // A gust curls the whole plume. Finer cellular gaps admit cool air
    // and divide the flame into separate, fast-moving tongues.
    let eddy=fbm(vec2f(x*14.+shape*4.+seed,st.y*3.71-phase*2.31)+gust+z*.6);
    let split=fuel*(.36+.42*w)*(.37*(eddy-.49)+.24*(swirl-.49));
    let density=radius-r+shape*(.57+.96*w)+split;
    let plume=1.-smoothstep(.17,.38,abs(x));
    let amount=plume*smoothstep(-.023,.084,density)*(1.-smoothstep(.28,1.23,st.y));
    let temp=g.cityFuel.x*(.56+.19*(1.-w)+.54*sat(density*6.)+.37*(eddy-.5));
    let flame=glowColor(temp)*(.31+4.3*amount*amount)*g.cityHeat.w*pulse;
    sum+=flame*amount*(1.-alpha);
    alpha+=amount*(1.-alpha);
  }
  let soot=fbm(uv*.81+gust*1.36);
  let smoke=smoothstep(.32,.84,soot)*exp(-x*x*6.)*smoothstep(.17,.74,st.y);
  let smokeA=sat(smoke*g.cityFuel.y*.69);
  sum+=(1.-alpha)*smokeA*(vec3f(.042,.046,.059)+.067*tint);
  alpha+=smokeA*(1.-alpha);
  var sparks=0.;
  for(var k=0;k<8;k++){
    let i=seed*21.3+f32(k);
    let y=fract(hash(i)+phase*(.12+.28*hash(i+72.)));
    let dx=.58*(hash(i+1.8)-.5)+.084*sin(13.*y+seed+f32(k));
    let q=(st-vec2f(dx,.14+1.94*y))*vec2f(1.,.53);
    sparks+=exp(-dot(q,q)*5120.)*(1.-y);
  }
  let shine=(.043*exp(-dot(st,st)*3.27)+sparks*g.cityFuel.w)*burn;
  sum+=tint*shine*g.cityHeat.w*2.4;
  alpha=sat(alpha+shine);
  let extent=.59+.22*v.info.w/v.info.x;
  let fade=(1.-smoothstep(1.44,2.27,st.y))*(1.-smoothstep(extent*.75,extent,abs(st.x)));
  return vec4f(sum/max(.001,alpha),alpha*fade*burn);
}
@vertex fn barrelVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->DrumPatch {
  let drum=g.barrels[i];
  let size=g.cityHeat.y;
  let mouth=warp(drum.xyz+vec3f(0.,.92*size,0.));
  return drumPatch(id,mouth,size,drum.w,f32(i));
}
@fragment fn barrelFS(v:DrumPatch)->ZonePixel{
  return gradeSample(drumFlame(v),Z_PROPS,v.height,0.,0.,v.pos.xy);
}

// Constant discharge through a free jet. As gravity increases the speed,
// shrinking the radius by sqrt(u0/u) preserves the flow of liquid.
struct Jet {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) normal:vec3f,
  @location(2) st:vec2f,
}
// Redistribute the last four rows of the outlet mesh into short ballistic
// sheets of spray. The base follows the jet contraction at the waterline.
fn drainSplash(s:f32,t:f32,side:f32,z:f32)->Jet{
  let a=2.*PI*s;
  let spoke=vec3f(cos(a),0.,sin(a));
  let churn=fbm(spoke.xz*2.31+vec2f(z,g.eye.w*6.7+side));
  let energy=sat(g.cityDrain.w)*sat(g.fx.z*1.97)*(1.-g.ice.x);
  let rise=clamp(.09+.048*g.cityDrain.z,.1,.45)*energy*(.4+churn);
  let radius=.76*drainCore()+t*(.17+.53*rise+.23*churn);
  let center=vec3f(-.72+side*(drainLanding()-.24*t*rise),4.*rise*t*(1.-t)-.047,z);
  let p=warp(center+spoke*radius);
  return Jet(clip(p),p,spoke,vec2f(s+2.,t));
}
@vertex fn outfallVS(@builtin(vertex_index) id:u32,@builtin(instance_index) index:u32)->Jet {
  let q=array<vec2f,6>(vec2f(0.,0.),vec2f(1.,0.),vec2f(1.,1.),
    vec2f(0.,0.),vec2f(1.,1.),vec2f(0.,1.))[id%6u];
  let step=id/6u;
  var st=(vec2f(f32(step%12u),f32(step/12u))+q)/vec2f(12.,24.);
  if(g.skyPort.x>0.&&index<2u){return portJet(st,index);}
  let side=select(-1.,1.,index%2u==1u);
  let outlet=vec3f(-.72+side*(g.cityPlan.w-.53),g.cityDrain.z,-.27+f32(index/2u)*2.18);
  if(g.cityBuild.w>0.){
    if(step/12u>=20u){return drainSplash(st.x,(f32(step/12u-20u)+q.y)*.25,side,outlet.z);}
    st.y*=1.2;
  }
  let dt=sqrt(2.*(outlet.y+.28)/g.physics.x);
  let time=st.y*dt;
  let speed=drainSpeed();
  let velocity=vec3f(-side*speed,-g.physics.x*time,0.);
  let center=outlet+vec3f(-side*speed*time,-g.physics.x*time*time*.5,0.);
  let a=st.x*2.*PI;
  let radial=normalize(vec3f(side*velocity.y,speed,0.))*cos(a)+vec3f(0.,0.,sin(a));
  let drift=(time-g.eye.w*(1.-g.ice.x))*2.+f32(index);
  let crest=sin(5.*a+drift*13.)*.052+cos(3.*a-drift*21.)*.087;
  let width=.435*g.cityDrain.y*min(1.,sqrt(g.cityDrain.w));
  let radius=width*sqrt(speed/length(velocity))*(1.+st.y*crest);
  let p=warp(center+radius*radial);
  return Jet(clip(p),p,radial,vec2f(st.x,drift));
}
@fragment fn outfallFS(v:Jet)->ZonePixel{
  let speed=length(vec2f(drainSpeed(),sqrt(2.*g.physics.x*max(0.,g.cityDrain.z-v.p.y))));
  let splash=v.st.x>1.&&g.skyPort.x==0.;
  return gradeSample(outfallColor(v),select(Z_SHEET,Z_SPRAY,splash),v.p.y,1.,speed,v.pos.xy);
}
fn outfallColor(v:Jet)->vec4f{
  if(g.cityDrain.w<=0.||(g.detail.z>0.&&v.p.y<poolStage())){discard;}
  if(g.skyPort.x>0.&&v.st.x>1.){return portJetColor(v);}
  let eye=scenePoint(g.eye.xyz);
  let view=normalize(eye-v.p);
  if(g.cityBuild.w>0.){
    let pigment=pouredTint();
    let poison=ingredientShare(14.);
    if(v.st.x>1.){
      let t=v.st.y;
      let air=sat(g.cityDrain.w*1.6)*sat(1.87*g.fx.z)*(1.-g.ice.x);
      let phase=t-g.eye.w*2.42;
      let froth=fbm(v.normal.xz*13.4+vec2f(phase*2.73,phase*3.11));
      let holes=fbm(v.p.xz*26.+vec2f(phase*5.18,froth*1.72));
      let lace=(froth*.62+holes*.38)*air-.18*t;
      if(lace<.41){discard;}
      let tint=pigment*(.68+poison*g.fluorescence.x*.41);
      let white=(skyTint()*.68+.43)*(.55+.93*holes);
      let color=mix(tint,white,sat(g.fx.y*1.53+froth-.48));
      return vec4f(atmospheric(v.p,waterPaint(color)),.78+.19*lace);
    }
    let drop=sat(1.-v.p.y/g.cityDrain.z);
    // A periodic cross section removes the texture seam at the back
    // of the cylinder. Fine strands stretch with the ballistic path.
    let angle=2.*PI*v.st.x;
    let clock=v.st.y;
    let strands=vec2f(cos(angle),sin(angle))*8.2;
    let spine=fbm(strands+vec2f(0.,clock*1.13));
    let chip=fbm(strands*2.47+vec2f(clock*3.17,clock*6.32)+spine*2.78);
    let churn=fbm(strands*1.18+vec2f(spine,clock)*3.22);
    let n=normalize(v.normal+vec3f(spine-.5,chip-.5,churn-.5)*(.24+.59*drop));
    let fresnel=schlick(.026,abs(dot(n,view)));
    let accent=cityColor(select(g.cityGlow.x,g.cityGlow.y,v.p.x>-.72));
    let back=mix(skyTint(),accent*g.cityGlow.z,.26);
    let bubbles=smoothstep(.51,.75,.38*churn+.49*chip+.13*spine)*(.35+.65*drop);
    let glow=poison*g.fluorescence.x*(.19+.92*spine+.27*chip);
    let body=pigment*(.126+.43*spine+glow);
    let spec=pow(sat(dot(n,normalize(view+g.sun.xyz))),42.);
    let rim=back*(.063+.69*fresnel)+lightColor()*(.037+.73*spec);
    let froth=(.51*skyTint()+.23)*bubbles;
    let clear=mix(body+rim+froth,skyTint()*.64+rim,g.ice.x);
    let color=clear+rig(v.p,n,view,pigment,.148)+fireLight(v.p,n,view,pigment,.148);
    return vec4f(atmospheric(v.p,waterPaint(color)),.66+.22*churn+.11*fresnel);
  }
  let st=v.st*vec2f(23.,2.83);
  let thread=fbm(st*vec2f(2.73,.38));
  let spray=fbm(st*vec2f(1.59,.94)+thread*1.8);
  let air=fbm(st+fbm(st*.84));
  let n=normalize(v.normal+vec3f(air-.5,thread-.5,spray-.5)*.58);
  let fresnel=schlick(.023,sat(dot(n,view)));
  let spec=pow(sat(dot(n,normalize(view+g.sun.xyz))),52.);
  let base=pouredTint();
  let froth=(skyTint()+.28)*smoothstep(.52,.86,.59*air+.41*spray);
  let glint=lightColor()*(.02+.71*spec)+(.52*skyTint()+.19)*fresnel;
  let toxic=ingredientShare(14.);
  let density=.23+.47*thread+.51*toxic;
  let light=mix(base*density+glint+froth*.71,.72*skyTint()+glint,g.ice.x);
  let color=light+rig(v.p,n,view,base,.17)+fireLight(v.p,n,view,base,.17);
  return vec4f(atmospheric(v.p,waterPaint(color)),.69+.28*spray);
}
`;var ft=`// Drifting banks between the basin and the skyline. Intersect the viewing
// ray with three world-space layers so a nearer island can occlude the bank
// while its neighbour across the gap disappears into it. The directional
// cloud sea above the horizon still follows Cloud deck altitude.
fn skyClouds(eye:vec3f,dir:vec3f,reach:f32,background:vec3f)->vec3f{
  if(g.cityCloud.x<=0.||dir.y>.46||reach<10.){return background;}
  let sun=pow(sat(dot(dir,g.sun.xyz)),4.);
  let wind=g.eye.w*g.cityCloud.z;
  let dusk=select(0.,1.,g.scene.y==1.);
  let tint=cityColor(g.cityAir.y);
  let cold=mix(vec3f(.048,.102,.248),vec3f(.123,.089,.172),dusk)+.11*tint;
  let warm=skyTint()*.46+(.098+.16*sun)*lightColor();
  var color=background;
  for(var i=0;i<3;i++){
    // Intersect nested cylindrical banks centred on the quay. Heights
    // stay in world metres and the two cameras share each bank.
    let k=f32(i);
    let radius=79.-k*(31.-k*1.7);
    let unit=dir.xz/max(.001,length(dir.xz));
    let b=dot(eye.xz,unit);
    let disc=b*b-dot(eye.xz,eye.xz)+radius*radius;
    if(disc<=0.){continue;}
    let t=(-b+sqrt(disc))/max(.001,length(dir.xz));
    let range=smoothstep(t-4.,t+3.,reach)*smoothstep(3.,15.,t);
    if(range<=0.){continue;}
    let p=eye+dir*t;
    let scale=g.cityCloud.w*(14.-k*2.2);
    let arc=abs(atan2(-p.z,p.x+.0001))*radius+.22*p.z;
    let uv=(vec2f(arc,p.y)+vec2f(.24*wind,23.*k))/scale;
    let billow=fbm(uv*.85+.17);
    let q=uv*2.36+billow*1.47+vec2f(.005*wind,.173*k);
    let tuft=fbm(q);
    let curl=fbm(q*3.96+1.63*tuft);
    let grain=fbm(q*11.2+curl*1.27);
    let height=1.41-1.43*k+g.cityCloud.y*22.+(billow-.41)*26.+(tuft-.5)*8.+(curl-.5)*2.74;
    let cap=smoothstep(-1.2,1.1,height-p.y+.69*(grain-.5));
    let cover=cap*smoothstep(.26,.45,billow+.15*tuft+.06*curl-.056*k);
    let rim=exp(-.41*abs(height-p.y));
    let density=.56*billow+.29*tuft+.11*curl+.04*grain;
    let lightward=fbm(q+vec2f(g.sun.x*.54,.51));
    let light=smoothstep(.26,.85,density+.39*(tuft-lightward)+.09*(grain-.5));
    let shade=mix(.31,1.,smoothstep(-.91,-.05,dir.y))*(1.-.17*k);
    let silver=rim*(.24+.42*sun)*(.61+.56*grain);
    let scatter=mix(cold,warm,sat(.12+light*.89))*shade+silver*warm;
    color=mix(color,scatter,range*(1.-exp(-1.74*g.cityCloud.x*cover)));
  }
  return color;
}

fn portSurface(local:vec3f,p:vec3f,n:vec3f,v:vec3f,f:i32,wet:f32,px:f32)->FoundrySurface{
  let eye=scenePoint(g.eye.xyz);
  let district=smoothstep(12.,29.,-p.z);
  let side=abs(n.x)>abs(n.z);
  let point=select(local,p,f==95);
  let wall=vec2f(select(point.x,point.z,side),point.y);
  let q=select(wall,point.xz,abs(n.y)>.72);
  let seed=fbm(q*.83);
  let stain=fbm(q*vec2f(6.,1.7)+seed);
  let grit=noise(q*93.);
  let fine=1.-smoothstep(.033,.151,px);
  let weather=.82+.34*seed+.12*stain+.091*grit;
  let wear=g.citySteel.y*smoothstep(.33,.77,stain+.23*grit);
  let oxidised=vec3f(.037,.214,.201);
  let gold=vec3f(.68,.227,.069);
  let pale=vec3f(.61,.617,.526);
  let blue=vec3f(.016,.054,.113);
  let red=vec3f(.64,.031,.009);
  let warm=vec3f(1.,.53,.177);
  var albedo=pale;
  var metal=.11;
  var rough=.44;
  var emission=vec3f(0.);
  var normal=n;
  if(f==57||f==95||f==93||f==60) {
    albedo=select(gold,oxidised,f==60);
    let seam=smoothstep(.43,.48,abs(fract(q.x*2.24)-.5));
    albedo*=1.-.25*seam*fine;
    let rust=smoothstep(.47,.72,stain+.56*(g.citySteel.x-.36));
    albedo=mix(albedo,select(oxidised,gold,f==60),rust);
    metal=.66;
    rough=.24+.31*rust;
  } else if(f==58||f==97||f==94){
    albedo=blue;
    let tile=abs(fract(q*vec2f(.78,1.51))-.5);
    let joint=smoothstep(.473,.499,max(tile.x,tile.y));
    albedo*=1.-fine*joint*.49;
    if(f==97){
      albedo=mix(vec3f(.055,.243,.26),vec3f(.102,.438,.42),stain);
      albedo*=1.-.58*smoothstep(.47,.5,max(tile.x,tile.y));
    }
    rough=.38;
  } else if(f==59||f==92){
    albedo=red;
    if(f==92){
      albedo=vec3f(.62,.245,.045)*(.55+.46*smoothstep(.01,.18,fract(q.x*6.4)));
    }
    rough=.3;
  } else if(f==61||f==99) {
    let room=q*vec2f(1.42,1.08);
    let cell=floor(room);
    let fade=1.-smoothstep(.097,.32,px);
    let uv=abs(fract(room)-.5);
    let opening=1.-smoothstep(.37,.44,max(uv.x,uv.y*1.43));
    let block=hash(dot(floor(cell/vec2f(3.,1.)),vec2f(57.4,17.31))+.12);
    let tenant=hash(dot(cell,vec2f(32.17,23.57)));
    // Adjacent rooms share a landing. Vary the shutters independently.
    let occupied=1.-smoothstep(g.cityLight.x-.008,g.cityLight.x+.008,.66*block+.34*tenant+.009);
    let light=mix(warm,vec3f(.29,.68,.93),step(.72,tenant));
    let glass=mix(.55,opening,fade);
    let color=select(blue,pale*.64,f==99);
    albedo=mix(color,vec3f(.019,.074,.104),glass);
    rough=.27-.136*glass;
    metal=.23;
    let slat=.73+.27*cos(39.*q.y);
    let shade=mix(1.,slat,fine)*(.34+.66*smoothstep(.11,.73,fract(room.x)+tenant*.38));
    emission=light*glass*occupied*g.cityLight.y*(.23+1.26*tenant)*shade;
  } else if(f==62) {
    let clock=g.eye.w*(1.-g.ice.x);
    let speed=select(g.fluid.x*.13,g.cityDrain.w,g.cityDrain.x>0.);
    // Lines of current turn out from the centre of the crescent before
    // crossing a straight sill. The sheltered berth has almost no drift.
    let toward=1.-smoothstep(-6.,-3.8,p.z);
    let distance=abs(p.x+.72);
    let path=q.y+distance*toward*.36;
    let x=mix(distance*.67-.49*toward*q.y,distance,1.-toward);
    let uv=vec2f(x,path-clock*speed);
    let ripple=fbm(uv*vec2f(3.6,1.4));
    let crest=fbm(uv*vec2f(13.,6.)+ripple*1.83);
    normal=normalize(vec3f(.26*(crest-.51),1.,.37*(ripple-.52)));
    let tint=pouredTint();
    albedo=tint*.62;
    emission=(.14*tint+vec3f(.01,.067,.075))*(.56+.87*crest);
    let release=smoothstep(-4.53,-2.29,p.z);
    let foam=smoothstep(.63-.16*release,.81,.71*crest+.29*ripple);
    emission+=skyTint()*(.61+.52*release)*foam*sat(speed);
    rough=.14;
    metal=.39;
  } else if(f==96||f==63){
    emission=warm*g.cityLight.y*1.3;
    if(f==96){emission=cityColor(g.cityGlow.x)*g.cityGlow.z;}
  } else if(f==98) {
    let cells=fract(q*vec2f(17.,11.));
    albedo=oxidised*(.42+.91*max(cells.x,cells.y));
    let weep=smoothstep(.85,.99,fract(q.y*.71+g.eye.w*.79+stain));
    emission=skyTint()*weep*.24;
  }
  let damp=wet*g.citySteel.w;
  rough=max(.1,rough-.086*damp);
  albedo*=weather*(1.-.36*wear-.16*damp);
  albedo*=1.-g.citySteel.z*(.37*stain+.24*seed);
  // Soft sky fill on the shaded side. Pass the same near wisps through
  // the visible and reflected skyline, including self-lit rooms.
  let air=1.-exp(-max(0.,distance(eye,p)-18.)*g.cityAir.x*.038);
  let skyLight=.22*skyTint()+.036*lightColor();
  emission+=albedo*(.13+.056*n.y)*skyTint();
  emission=mix(emission,skyLight,air);
  albedo*=1.-.78*air;
  if(district>0.){
    emission=skyClouds(eye,-v,distance(eye,p),emission);
  }
  return FoundrySurface(albedo,normal,rough,metal,emission);
}

// The first two outlets on a floating basin are open chutes. Keep the
// transverse velocity of the drain model. Their forward speed carries
// them from the sill z=-2.32 to the same z=-.27 solver contacts.
fn portJet(st:vec2f,index:u32)->Jet{
  let side=select(-1.,1.,index==1u);
  let h=g.cityDrain.z;
  let g0=g.physics.x;
  let dt=sqrt(2.*(h+.28)/g0);
  let t=dt*st.y;
  let speed=drainSpeed();
  let forward=2.05/sqrt(2.*h/g0);
  let velocity=vec3f(-side*speed,-g0*t,forward);
  let center=vec3f(-.72+side*(g.cityPlan.w-.53-speed*t),h-.5*g0*t*t,-2.32+forward*t);
  // A reduced flow contracts below the sill, keeping the upper edge
  // flush with the reservoir as the live flow control changes.
  let width=g.cityDrain.y*mix(1.,min(1.,sqrt(g.cityDrain.w)),smoothstep(0.,.18,st.y));
  let drift=t-g.eye.w*(1.-g.ice.x);
  let x=st.x*2.-1.;
  let turbulence=sin(13.*x+drift*11.)+.52*sin(9.*x-drift*14.);
  let n=normalize(vec3f(.18*side*st.y,forward,g0*t));
  let compression=length(velocity.xz)/length(velocity);
  let along=vec3f(1.,0.,.13*side*st.y);
  let spread=.84*width*x*(1.-.13*sin(st.y*PI)+.06*st.y*turbulence);
  let path=(.2*width*compression+.143*turbulence*st.y)*smoothstep(-.02,.62,center.y);
  let p=warp(center+along*spread+n*path);
  return Jet(clip(p),p,n,vec2f(2.+st.x,drift));
}
fn portJetColor(j:Jet)->vec4f{
  let eye=scenePoint(g.eye.xyz);
  let view=normalize(eye-j.p);
  let fall=sat(1.-j.p.y/g.cityDrain.z);
  let drift=j.st.y*4.63;
  let lobe=fbm(vec2f(6.7*j.st.x,drift*.82));
  let across=(j.st.x-2.)*8.3+fall*1.71*(lobe-.5);
  let uv=vec2f(across,drift);
  let stripe=fbm(uv*vec2f(2.04,.63));
  let tuft=fbm(uv*vec2f(4.,1.73)+stripe);
  let speck=fbm(uv*vec2f(8.2,4.6)+tuft*1.1);
  let air=.14*stripe+.47*tuft+.17*speck+.22*lobe;
  let height=sat(1.-j.p.y/g.cityDrain.z);
  let froth=smoothstep(.39,.71,air+.13*height);
  let water=pouredTint();
  let n=normalize(j.normal+vec3f(stripe-.51,tuft-.48,speck-.51)*1.32);
  let reflection=environment(reflect(-view,n),.12);
  let fresnel=schlick(.032,dot(n,view));
  let scatter=skyTint()*(.87+.74*stripe)+.15*lightColor()+.21;
  let hue=mix(.47*water+.17*skyTint(),scatter,froth);
  let color=mix(hue,reflection,sat(.07+.61*fresnel))+lightColor()*.48*pow(sat(dot(n,normalize(view+g.sun.xyz))),48.);
  let edge=smoothstep(.32,.49,abs(fract(j.st.x+.0001)-.5));
  let alpha=sat(.78+.24*tuft-.48*edge*(1.-lobe)-.57*(1.-tuft)*height*height);
  return vec4f(atmospheric(j.p,waterPaint(color)),alpha);
}

// A decaying tongue of bubbles turns towards the intake downstream of
// either landing. Keep clear water between the two spillways.
fn portCurrent(p:vec2f,impact:vec2f,feed:f32)->f32{
  let t=g.eye.w*(1.-g.ice.x);
  let span=g.skyPort.x;
  let run=sat((p.y+.8)/span);
  var x=p.x+.72-run*run*(g.cityPlan.w+.31);
  var power=sat(feed*.15);
  var lane=abs(x)/max(.1,g.jetSection.x*.5);
  var along=impact.y;
  if(g.cityDrain.x>0.){
    let offset=drainLanding();
    x=abs(p.x+.72)-offset;
    along=p.y+.27;
    lane=abs(x-.4*run)/max(.23,.97*g.cityDrain.y);
    power=sat(g.cityDrain.w);
    if(p.x>-.72&&g.cityDrain.x<2.){power=0.;}
  }
  if(lane>1.9||along< -1.6){return 0.;}
  let cell=vec2f(x*3.3,along*2.18-t*2.61);
  let ripple=fbm(cell);
  let streak=fbm(cell*2.23+ripple*1.37);
  let edge=lane+.51*(ripple-.5);
  let width=1.-smoothstep(.41,1.24,edge);
  let wake=exp(-.43*abs(along-.24))*(1.-smoothstep(.27,1.4,-along));
  let raft=smoothstep(.37,.69,.41*ripple+.59*streak);
  return sat(power*width*wake*(.41+.98*raft));
}
`;var dt=`// Inlaid marks use the same linear bed depth as the contact mesh. Small
// enamel plates fade to their average once individual digits disappear.
fn resortDigit(uv:vec2f,index:u32)->f32{
  if(any(uv<vec2f(0.))||any(uv>=vec2f(3.,5.))){return 0.;}
  let bits=array<u32,10>(31599u,29850u,29671u,31207u,18925u,31183u,31695u,18727u,31727u,31215u);
  return f32((bits[min(index,9u)]>>(u32(uv.x)+3u*u32(uv.y)))&1u);
}
fn resortPlate(p:vec3f,px:f32)->vec2f{
  let run=g.resort.y+3.26;
  let straight=run-2.*g.resortShape.x;
  let repeat=straight/max(1.,round(straight/3.4));
  let station=g.resortShape.x+(floor((p.z+3.26-g.resortShape.x)/repeat)+.5)*repeat;
  let scale=min(.034,g.resortLines.w*.12);
  let at=(station-p.z-3.26)*sign(p.x+.72);
  let across=abs(p.x+.72)-g.resort.x-min(.18,g.resortLines.w*.48);
  let edge=max(abs(at)-scale*6.1,abs(across)-scale*3.75);
  let plate=g.resortLines.y*(1.-smoothstep(-px,px,edge));
  if(plate<=0.){return vec2f(0.);}
  let reading=u32(round(10.*(g.resort.z-g.resort.w*station/run)));
  let uv=vec2f(at,across)/scale+vec2f(4.5,2.5);
  let dotMark=select(0.,1.,abs(uv.x-4.5)<.55&&abs(uv.y-4.5)<.55);
  let ink=dotMark+resortDigit(uv,reading/10u)+resortDigit(uv-vec2f(6.,0.),reading%10u);
  return vec2f(plate,mix(ink,.25,smoothstep(.38,.92,px/scale)));
}

// Shallow refracted light on the wet lining. Distort the ridges with
// the same analytic wave slopes used by the water and its shoreline.
// The separate focused-light pass adds its own spectral highlights.
fn poolLight(p:vec3f,px:f32)->f32{
  let amount=g.river.y*openWater()*(1.-smoothstep(.045,.22,px));
  if(amount<=0.){return 1.;}
  let bed=p.xz+p.y*(.36*g.sun.xz+vec2f(.14,.17));
  let flow=poolSwell(bed).yz;
  let q=bed*6.3+flow*(2.1-.42*p.y);
  let curl=sin(q.yx*.81+sin(q*.41));
  let trace=abs(sin(q+curl*1.34)+.6*curl.yx);
  let d=min(trace.x,trace.y);
  let w=.092+min(.44,px*4.2);
  let beam=(1.-smoothstep(.0,w,d))*(.092/w);
  let attenuation=smoothstep(.0,.26,-p.y)/(1.+p.y*p.y*.068);
  return 1.+amount*attenuation*(beam*.79-.047);
}

fn resortMaterial(p:vec3f,n:vec3f,v:vec3f,finish:i32,footprint:f32)->FoundrySurface{
  let px=max(.0003,footprint);
  let span=g.resort.y+3.26;
  let abscissa=p.x+.72;
  let run=p.z+3.26;
  let inside=abs(abscissa)<=g.resort.x+.001&&run>=0.&&run<=span;
  let side=abs(n.x)>abs(n.z);
  let slope=finish==114&&n.y>.01&&n.z<0.;
  let upper=abs(n.y)>.79||slope;
  var u=select(vec3f(1.,0.,0.),vec3f(0.,0.,1.),side&&!upper);
  var b=select(vec3f(0.,1.,0.),vec3f(0.,0.,1.),upper);
  var uv=vec2f(dot(p,u),dot(p,b));
  let radius=g.resortShape.x;
  // Lay courses in metres along the sloping bed and around each fillet.
  if(slope){
    b=vec3f(0.,-n.z,n.y);
    uv=vec2f(abscissa,run*g.resortShape.w);
  }else if(finish==114&&!upper&&inside){
    let turn=radius-min(run,span-run);
    let across=radius+abs(abscissa)-g.resort.x;
    if(turn>0.&&across>0.&&abs(n.x*n.z)>.001){
      let along=radius*atan2(turn,across);
      uv.x=select(radius-along,span-radius+along,run>span*.5);
      u=vec3f(n.z,0.,-n.x)*sign(abscissa);
    }else if(side){uv.x=run;}
  }
  let cement=g.resortTile.w;
  let wear=g.resortGlaze.w;
  let trim=g.resortTrim.rgb;
  let seal=g.resortTile.z;
  let rim=g.resortLines.z;
  var normal=n;
  var glow=vec3f(0.);
  var pigment=vec3f(.48);
  var rough=.62;
  var metal=.02;
  let grit=noise(uv*vec2f(112.,57.));
  let streak=noise(uv*vec2f(5.83,1.37));
  var stain=wear*(.27+.57*streak);
  if(finish>=117 || (finish==116&&p.y>rim+.13&&p.z> -3.25)){
    if(finish==117){
      // Tubular steel catches a narrow sky highlight even in the shade.
      let r=reflect(-v,n);
      let shine=.21+.65*smoothstep(-.17,.08,r.y)+.37*smoothstep(.6,.8,r.y);
      pigment=vec3f(.49,.58,.62)*shine;
      metal=.91;
      rough=.125;
      glow=pigment*(.055+.32*pow(sat(1.-abs(dot(v,n))),3.));
    }else if(finish==118){
      let groove=fract(uv*vec2f(9.2,21.));
      let fade=1.-smoothstep(.009,.055,px);
      let rib=min(abs(groove.x-.5)*.76,abs(groove.y-.5));
      let raised=1.-smoothstep(.028,.136,rib);
      let grid=mix(.37,raised,fade);
      pigment=vec3f(.172,.21,.236)*(.078+grid*(.78+.36*grit));
      normal=normalize(n+b*fade*raised*sign(groove.y-.5)*.41);
      metal=.83;
      rough=.38;
    }else{
      let cloth=p.y>rim+.11&&p.z> -3.25&&length(n.xz)<.997;
      normal=select(n,-n,cloth&&dot(v,n)<0.);
      pigment=select(vec3f(.96,.91,.78),trim,finish==119);
      glow=pigment*select(.052,.22,cloth);
      rough=select(.262,.726,cloth);
      stain*=select(.71,.13,cloth);
    }
  }else{
    let deck=finish==116;
    let lip=finish==115;
    let pitch=select(g.resortTile.x,max(.55,2.*g.resortTile.x),deck);
    var tiled=uv/pitch;
    if(lip){
      let across=abs(abscissa)-g.resort.x+radius;
      let nearEnd=run-span+radius;
      var distance=run;
      if(nearEnd>0.){
        let offset=span-radius;
        distance=offset+radius*1.5707963-across;
        if(across>0.){distance=offset+radius*atan2(nearEnd,across);}
      }else if(run<radius&&across>0.){
        distance=radius*(1.-atan2(radius-run,across));
      }
      tiled=vec2f(.5,distance/.67);
    }
    let cell=fract(tiled)-.5;
    let d=.5-abs(cell);
    let width=clamp(px/select(pitch,.67,lip),.002,1.);
    let joint=select(.5*g.resortTile.y,.008,lip);
    let fade=1.-smoothstep(.127,.54,width);
    // Integrate a narrow mortar seam across a pixel. A subpixel joint
    // cannot darken half a tile just because it passes through its centre.
    let gap=clamp((joint+.5*width-d)/width,vec2f(0.),vec2f(min(1.,2.*joint/width)));
    let cover=1.-mix(vec2f(2.*joint),gap,fade);
    let fill=select(cover.x*cover.y,cover.y,lip);
    let edge=sign(cell)*(1.-smoothstep(vec2f(joint),vec2f(joint+.045),d))*fade*min(1.,.058/width);
    normal=normalize(n+.17*(u*edge.x+b*edge.y));
    let tile=noise(floor(tiled)*3.714);
    let variation=.91+.18*mix(.5,tile,fade);
    let sand=vec3f(.342,.326,.287)*(.73+.31*streak+.22*grit)*variation;
    let porcelain=select(g.resortGlaze.rgb,vec3f(.806,.704,.561),deck||lip)*variation;
    var glaze=porcelain*select(.74,.96,lip);
    if(finish==114&&inside){
      if(!upper&&g.resortTrim.w>0.){
        let distance=abs(p.y+.021)-g.resortTrim.w*.5;
        let band=1.-smoothstep(-px,px,distance);
        let keyline=1.-smoothstep(.012-px,.012+px,abs(distance-.042));
        glaze=mix(glaze,trim*.72,max(band,keyline*.85));
      }
      let lanes=g.resortLines.x;
      if(lanes>0.&&((upper&&p.y<0.)||!side)){
        let period=2.*g.resort.x/lanes;
        let along=abs(fract(abscissa/period+lanes*.5)-.5)*period;
        let toEnd=select(abs(p.y+.64),min(run,span-run)-min(1.51,span*.17),upper);
        let stem=max(along-min(.117,period*.127),select(-p.y-1.57,-toEnd,upper));
        let crossbar=max(along-min(.52,period*.366),abs(toEnd)-.101);
        let ink=1.-smoothstep(-px,px,min(stem,crossbar));
        glaze=mix(glaze,trim*.16,ink);
      }
      if(g.resortLamps.w>0.){
        let delta=resortLampDelta(p);
        let d2=dot(delta,delta);
        let warmth=.097/(.19+d2);
        glow=g.resortLamps.rgb*glaze*warmth;
        if(side&&!upper){
          let r=g.resortShape.z;
          let distance=sqrt(d2);
          let bezel=1.-smoothstep(r-px,r+px,distance);
          let lens=1.-smoothstep(.71*r-px,.71*r+px,distance);
          let rimLight=1.-smoothstep(.044*r,.11*r+px,abs(distance-.83*r));
          glaze=mix(glaze,vec3f(.108,.139,.144)+.54*rimLight,bezel);
          glow+=g.resortLamps.rgb*(lens*3.48+bezel*.029);
        }
      }
    }
    let grout=vec3f(.126,.135,.127)*(.68+.31*streak);
    pigment=mix(grout,mix(glaze,sand,cement),fill);
    if(finish==114&&inside&&p.y<0.){
      let light=poolLight(p,px);
      pigment*=light;
      glow*=mix(1.,light,.41);
    }
    if(lip&&upper&&run>radius&&run<span-radius&&g.resortLines.y>0.){
      let plate=resortPlate(p,px);
      pigment=mix(pigment,mix(vec3f(.92,.93,.88),vec3f(.012,.035,.044),plate.y),plate.x);
    }
    let wetline=1.-smoothstep(0.,.42,abs(p.y));
    stain*=.24+.86*wetline+.54*(1.-fill)+.25*cement;
    rough=mix(.72,.128,seal*fill*(1.-.85*cement));
    metal=.07*seal*fill;
  }
  if(wear>0.){
    let oxide=smoothstep(.14,.81,stain*(.46+streak+.43*grit));
    let iron=vec3f(.34,.072,.022)*(.48+.84*grit);
    pigment=mix(pigment,iron,oxide);
    rough=mix(rough,.79,oxide);
    metal*=1.-oxide;
  }
  return FoundrySurface(pigment,normal,rough,metal,glow);
}
`;var pt=`// A shared envelope of aged copper and local stone. Filter the two
// scales of ornament against the pixel footprint in primary and mirror.
fn palaceFinish(p:vec3f,n:vec3f,view:vec3f,finish:i32,wet:f32,px:f32)->FoundrySurface{
  let fine=1.-smoothstep(.024,.13,px);
  let q=vec2f(select(p.z,p.x,abs(n.z)>abs(n.x)),p.y)+p.zx*.037;
  let stain=noise(q*1.39)+.41*noise(q*vec2f(8.3,1.3));
  let flecks=noise(q*43.)-.5;
  let roughness=vec3f(flecks,noise(q*61.)-.5,noise(q*37.)-.5);
  let normal=normalize(n+.07*fine*roughness);
  let gold=vec3f(.91,.48,.113);
  let lamp=vec3f(1.,.422,.102)*g.palace.y;
  if(finish==244){
    let heat=.58+.5*noise(vec2f(floor(p.x*1.04)+3.5*floor(p.z),floor(p.y*.51)));
    let lead=.43*fine*(1.-smoothstep(.0,.074,abs(fract(p.y*3.74)-.5)));
    let glass=mix(lamp,vec3f(.23,.76,.89)*g.palace.y,smoothstep(.52,1.28,noise(q*.61)+.5*noise(q*4.7)));
    return FoundrySurface(gold*.22,n,.23,.14,glass*heat*(.89+.18*stain-lead));
  }
  if(finish==242||finish==246){
    let rubbed=mix(gold*.39,gold,sat(1.18*stain+.45*flecks));
    let sheen=select(.055,.32,finish==246)+.07*pow(1.-sat(dot(view,n)),2.);
    return FoundrySurface(rubbed,normal,.26,.68,rubbed*sheen);
  }
  if(finish==243){
    let sheet=vec2f(q.x*3.8,q.y*4.3);
    let seam=abs(fract(sheet+vec2f(.5*floor(sheet.y),0.))-.5);
    let lock=smoothstep(.41,.49,max(seam.x,seam.y))*fine;
    let moss=clamp(1.47*g.palace.x+.31*stain-.35,0.,1.);
    let red=mix(vec3f(.144,.031,.012),vec3f(.38,.14,.045),sat(stain));
    let aged=mix(vec3f(.012,.068,.103),vec3f(.044,.311,.267),sat(stain));
    let panel=mix(red,aged,moss)*(1.03-.46*lock+.17*fine*flecks);
    return FoundrySurface(panel,normal,.31-.11*wet,.46,vec3f(0.));
  }
  let stone=mix(vec3f(.067,.088,.146),vec3f(.63,.526,.398),g.palace.z);
  let course=floor(p.y*3.86);
  let block=vec2f(q.x*1.74+course*.5,p.y*3.86);
  let edge=abs(fract(block)-.5);
  let grout=smoothstep(.437,.5,max(edge.x,edge.y))*fine;
  let joints=noise(floor(block)*12.47);
  let k=select(select(1.,.29,finish==241),.045,finish==245);
  let limestone=stone*k*(.635+.29*stain+.24*joints+.17*fine*flecks-.39*grout)*(1.-.33*wet);
  return FoundrySurface(limestone,normal,.68-.32*wet,.035,vec3f(0.));
}
`;var gt=`struct WizardHat {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) normal:vec3f,
  @location(2) local:vec3f,
  @location(3) @interpolate(flat) ink:f32,
  @location(4) wet:f32,
}

@vertex fn wizardHatVS(@location(0) point:vec3f,@location(1) normal:vec3f,@location(2) ink:vec2f)->WizardHat{
  let centre=g.hat.xy;
  let size=g.hat.z;
  let water=floatingSurface(centre);
  let turn=pondTurn(g.hat.w);
  let axis=turn*point.xz;
  let tilt=clamp(water.yz,vec2f(-.115),vec2f(.115));
  // A rigid crown takes the local mean slope. Only the loose edge
  // follows the short waves. Hold the brim just in contact with the film.
  let up=normalize(vec3f(-tilt.x,1.,-tilt.y));
  let east=normalize(vec3f(1.,tilt.x,0.));
  let basis=mat3x3f(east,up,cross(east,up));
  let centre3=vec3f(centre.x,water.x,centre.y);
  var p=centre3+size*(basis*vec3f(axis.x,point.y,axis.y));
  var immersion=p.y-water.x;
  if(ink.y>0.){
    let local=floatingSurface(p.xz).x;
    let softness=smoothstep(.52,.94,length(point.xz));
    p.y=mix(p.y,local+size*point.y,.69*softness);
    immersion=p.y-local;
  }
  let rotated=turn*normal.xz;
  let n=basis*vec3f(rotated.x,normal.y,rotated.y);
  var pos=clip(p);
  if(size<=0. || !floatingWet(centre)){pos=vec4f(2.,2.,2.,1.);}
  return WizardHat(pos,p,n,point,ink.x,immersion);
}

@fragment fn wizardHatFS(v:WizardHat)->ZonePixel{
  let px=max(length(dpdx(v.local)),length(dpdy(v.local)))*g.sampling.x;
  if(g.detail.z>0. && v.p.y<poolStage()){discard;}
  let eye=scenePoint(g.eye.xyz);
  let view=normalize(eye-v.p);
  let n=normalize(v.normal);
  let fresnel=pow(1.-sat(dot(n,view)),3.);
  let surface=v.local.xy+v.local.z*vec2f(-.67,.35);
  let grain=noise(surface*233.)-.5;
  let woven=1.-smoothstep(.0035,.013,px);
  let dye=cityColor(g.hatFelt.x);
  let velvet=vec3f(.062,.037,.104)+.155*dye;
  let gem=vec3f(.145,.92,.87)*g.hatFelt.y;
  let wet=1.-smoothstep(-.014,.108,v.wet);
  let nap=noise(surface*58.);
  let fine=.76+.26*noise(surface*16.)+.21*nap+.43*grain*woven;
  var paint=velvet*fine;
  var metal=0.;
  var light=vec3f(0.);
  var rough=.76-.38*wet;
  if(v.ink==2.){
    paint=vec3f(.091,.024,.011)*fine;
    let stitch=abs(v.local.y-.216-.022*sin(atan2(v.local.x,v.local.z)-.28));
    let thread=abs(stitch-.067);
    let dash=cos(atan2(v.local.x,v.local.z)*83.);
    paint+=vec3f(.23,.127,.053)*(1.-smoothstep(.001,.004+px,thread))*
      smoothstep(-.31,.13,dash)*(1.-smoothstep(.003,.014,px));
    rough=.48;
  }else if(v.ink==3.){
    paint=vec3f(.94,.473,.084)*fine;
    rough=.246;
    metal=1.;
  }else if(v.ink==4.){
    paint=vec3f(.016,.31,.247);
    rough=.154;
    let core=pow(sat(dot(n,view)),6.);
    light=gem*(.17+.71*core+.22*nap)+vec3f(.37,.51,.54)*core*core;
  }else if(v.ink==5.){paint*=.27;}
  if(v.ink==1. && v.local.y>.363 && v.local.y<1.11){
    // Gold-thread points sewn into the taper. Filter the rays before
    // they fall below a pixel in long shots.
    let row=select(0.,1.,v.local.y>.714);
    let k=atan2(v.local.x,v.local.z);
    let key=k/(2.*PI)*(9.-row*3.)+.46*row;
    let u=fract(key+.5)-.5;
    let offset=hash(floor(key+.5)*77.+13.);
    let y=v.local.y-.49-row*.36-.134*offset;
    let q=abs(vec2f(u*mix(.25,.2,row),y));
    let ray=min(q.x+2.6*q.y,q.y+2.6*q.x);
    let radius=.063-.023*row;
    let thread=1.-smoothstep(radius-.004-px,radius+.003+px,ray);
    let trim=(.97-.58*row)*thread*(1.-smoothstep(.011,.047,px));
    metal=trim;
    paint=mix(paint,vec3f(.84,.46,.091),trim);
    light+=vec3f(.124,.068,.017)*trim;
    rough-=.3*trim;
  }
  let delta=v.local-vec3f(0.,.215,.51);
  light+=gem*(.0021/(.014+dot(delta,delta)))*(.62+sat(-dot(n,delta)));
  paint*=1.-.42*wet;
  let sky=skyTint();
  let direct=lightColor()*shadow(v.p+.006*n);
  let day=direct*(.07+.48*sat(dot(n,g.sun.xyz)));
  var lit=paint*(day+.21+g.ambient.x*sky*(.34+.16*n.y));
  lit+=direct*ggx(n,view,rough,mix(.025,.37,metal))*.56;
  lit+=environment(reflect(-view,n),rough)*(.033+.26*metal+.22*fresnel)*mix(vec3f(1.),paint,metal);
  if(v.ink==1.){
    let crease=1.-smoothstep(.012,.041,abs(v.local.y-.105));
    lit=lit*(1.-crease*.32)+fresnel*(.38*velvet+.048*sky);
  }
  lit+=rig(v.p,n,view,paint,rough)+fireLight(v.p,n,view,paint,rough)+light;
  lit*=.68+.32*smoothstep(-.043,.067,v.wet);
  return gradeSample(vec4f(atmospheric(v.p,lit),112.),Z_PROPS,v.p.y,wet,g.hatFelt.z*.31,v.pos.xy);
}
`;var ht=`// Light and geometry use the same cell centers. The brightest contribution
// follows the nearest point on the tube, not a point at its center.
fn hallTint(angle:f32,purity:f32)->vec3f{
 let dye=.5+.5*cos(angle+vec3f(0.,-2.0944,2.0944));
 return mix(vec3f(1.),dye*dye,purity);
}
fn tubeCircuit(p:vec3f)->vec4f{
 let row=clamp(floor((p.z+3.26)/g.hall.z),0.,max(0.,g.hall.x-1.));
 return g.circuits[2u*u32(row)+select(0u,1u,p.x>-.72)];
}
// Clip both light vectors to the luminous part of the tube. Diffuse
// energy uses the closest point to the surface, glossy energy uses the
// point nearest the reflected ray, which gives a streak in wet tile.
fn tubeSpill(row:f32,side:u32,p:vec3f,n:vec3f,ray:vec3f,c:vec3f,rough:f32)->vec3f{
 let color=g.circuits[u32(row)*2u+side].rgb;
 let signX=select(-1.,1.,side>0u);
 let zc=(row+.5)*g.hall.z-3.26;
 let offset=vec3f(-.72+(g.hall.y-g.tubeSpread.z)*signX,g.hall.w-.752,zc)-p;
 let end=g.hall.z*.24;
 let nearest=offset-vec3f(0.,0.,clamp(offset.z,-end,end));
 let dist2=dot(nearest,nearest);
 let l=nearest*inverseSqrt(max(.001,dist2));
 let bounce=(.23+.37*sat(n.y))*g.tubeBody.y;
 let diffuse=c*(1.32*sat(dot(n,l))+bounce);
 let t=max(0.,dot(offset.xy,ray.xy)/max(1e-5,dot(ray.xy,ray.xy)));
 let brightest=offset+vec3f(0.,0.,clamp(ray.z*t-offset.z,-end,end));
 let r=brightest*inverseSqrt(max(.001,dot(brightest,brightest)));
 let blur=sat(.66*rough+.26*g.tubeSpread.x);
 let highlight=pow(sat(dot(ray,r)),mix(139.,6.,blur))*(1.-rough);
 let distance2=dist2/(g.tubeBody.z*g.tubeBody.z);
 return color*(diffuse+.81*g.tubeBody.w*highlight)*6.4/(distance2+.72+3.6*g.tubeSpread.x);
}
fn tubeRow(row:f32,p:vec3f,n:vec3f,ray:vec3f,c:vec3f,rough:f32)->vec3f{
 let right=smoothstep(-.72-g.hall.y,-.72+g.hall.y,p.x);
 let leftLight=tubeSpill(row,0u,p,n,ray,c,rough);
 let rightLight=tubeSpill(row,1u,p,n,ray,c,rough);
 return mix(leftLight,rightLight,right)+g.tubeSpread.y*.26*mix(rightLight,leftLight,right);
}
fn hallSpill(p:vec3f,n:vec3f,v:vec3f,c:vec3f,rough:f32)->vec3f{
 if(g.hall.x<.5||g.tubes.x==0.){return vec3f(0.);}
 let row=clamp((p.z+3.26)/g.hall.z-.5,0.,g.hall.x-1.);
 let ray=reflect(-v,n);
 let a=tubeRow(floor(row),p,n,ray,c,rough);
 let b=tubeRow(ceil(row),p,n,ray,c,rough);
 let soft=.059+.441*g.tubeSpread.y;
 let blend=smoothstep(.5-soft,.5+soft,fract(row));
 return g.tubes.x*mix(a,b,blend);
}
fn hallMaterial(p:vec3f,n:vec3f,v:vec3f,finish:i32,px:f32)->FoundrySurface{
 let tint=hallTint(g.ceramic.z,g.ceramic.w);
 let current=tubeCircuit(p);
 let bulb=current.rgb;
 let dry=1.-smoothstep(.0,.54,p.y);
 if(finish==104){
   let ends=abs(fract((p.z+3.26)/g.hall.z)-.5)/.24;
   let wear=smoothstep(.62,1.01,ends)*g.tubeBody.x;
   let filaments=smoothstep(.76,.98,ends)*current.w;
   let filament=vec3f(1.,.177,.024)*filaments;
   let emission=bulb*(1.-.87*wear)*4.71+1.24*filament;
   return FoundrySurface(vec3f(.29-.18*wear),n,.23,.2,emission*g.tubes.x);
 }
 if(finish==105){
    let side=select(-1.,1.,p.x>-.72);
    let dx=side*(p.x+.72)-(g.hall.y-1.12);
    let dy=p.y-g.hall.w+1.24;
    let line=abs(dy)<.032&&abs(dx)<.39;
    let arrow=abs(abs(dy)-.37+dx)<.047&&dx>.224;
    let color=select(vec3f(.003,.22,.106),vec3f(.79,.98,.89),line||arrow);
    return FoundrySurface(color,n,.19,.1,color*g.ballast.w);
 }
 if(finish==102||finish==103){
    return FoundrySurface(select(vec3f(.18,.214,.208),vec3f(.041,.047,.04),finish==103),n,.195,.82,vec3f(0.));
 }
 if(finish==110||finish==111){
    let level=select(.84,1.86,finish==110)*g.tubes.x;
    return FoundrySurface(vec3f(.29),n,.21,.13,bulb*level);
 }
 if(finish==112){
    let veins=noise(vec2f(dot(p.xy,vec2f(19.,31.)),p.z*.92));
    return FoundrySurface(tint*vec3f(.37,.162,.052)*(.67+.42*veins),n,.33,.06,vec3f(0.));
 }
 if(finish==113){
    let brush=.76+.25*noise(p.xy*vec2f(2.,73.));
    let glow=bulb*g.tubes.x*.024*pow(1.-sat(dot(n,v)),2.);
    return FoundrySurface(tint*brush*.029,n,.34,.46,glow);
 }
 let side=abs(n.x)>abs(n.z);
 let floorFace=abs(n.y)>.84;
 let u=select(select(vec3f(1.,0.,0.),vec3f(0.,0.,1.),side),vec3f(1.,0.,0.),floorFace);
 let b=select(vec3f(0.,1.,0.),vec3f(0.,0.,1.),floorFace);
 let uv=vec2f(dot(p,u),dot(p,b));
 let pitch=select(g.ceramic.x,1.16,finish==101);
 let point=uv/pitch;
 let local=fract(point)-.5;
 let delta=.5-abs(local);
 let width=clamp(px/pitch,.002,.85);
 let edge=min(delta.x,delta.y);
 let aa=1.-smoothstep(.13,.44,width);
 let mortar=select(g.ceramic.y,.009,finish==101);
 let face=mix(1.-2.*mortar,smoothstep(mortar*.5-width*.52,mortar*.5+width*.52,edge),aa);
 let line=exp(-abs(delta-mortar*.66)*39.)*aa;
 let bevel=sign(local)*line*.19;
 let tileSeed=noise(floor(point)*2.61);
 let wear=fbm(uv*vec2f(4.3,1.6));
 let dirt=g.glaze.x*sat(.27+dry*.7+.4*wear-.44*face);
 let grain=aa*noise(uv*108.);
 let stripe=1.-smoothstep(.41,.56,abs(floor(point.y)-floor((1.43+g.glaze.w)/pitch)));
 let band=select(stripe*g.glaze.z,0.,floorFace||finish==101);
 let porcelain=tint*(.71-.35*band)*(.85+.19*tileSeed+.048*grain);
 var color=mix(vec3f(.164,.166,.135),porcelain,face);
 if(finish==101){color=vec3f(.32,.34,.31)*(.5+.32*wear+.17*face+.15*tileSeed);}
 if(finish==107){color=tint*.26;}
 if(finish==106){color=vec3f(.76,.49,.094);}
 // A fluted dark ceramic backing reads through the transparent upper
 // sheet. Reduce the grooves to their mean as they become subpixel.
 if(finish==108){
    let streak=noise(uv*vec2f(12.,.57));
    let groove=cos(uv.x*53.)*(1.-smoothstep(.015,.084,px));
    color*=.107+.065*groove+.084*streak;
 }
 if(finish==109){color*=.38;}
 color*=1.-dirt*vec3f(.61,.54,.74);
 let norm=normalize(n+u*bevel.x+b*bevel.y);
 let gloss=g.glaze.y*face*(1.-.41*dirt);
 let rough=select(mix(.61,.132,gloss),.68,finish==101);
 let graz=schlick(.04,sat(dot(v,norm)));
 var sheen=bulb*g.tubes.x*gloss*(.068+.13*graz);
 if(finish==108){
   let wash=exp(-abs(p.y-6.128)*3.32);
   sheen=bulb*g.tubes.x*gloss*(.008+.11*wash+.015*graz);
 }
 if(finish==109){
   let bay=fract((-p.z-3.26)/g.hall.z);
   let wash=exp(-abs(bay-.36)*g.hall.z*1.64)*smoothstep(.17,3.,p.y-g.glaze.w);
   sheen=bulb*g.tubes.x*color*(.064+1.87*wash);
 }
 return FoundrySurface(color,norm,rough,.085*gloss,sheen);
}
`;var ut=`// The tool rotates about a real pin. Sparks are short streaks at successive
// ages along ballistic paths. Their initial Y encodes time along the streak.
// displace() runs this same function in shadow, camera and reflection passes.
fn machineMotion(local:vec3f,finish:f32,normal:bool)->vec3f{
  let cycles=g.eye.w*g.machineDrive.w;
  if(finish<170.){
    let a=.34*sin(cycles*2.*PI);
    let pivot=select(g.machineDrive.xyz,vec3f(0.),normal);
    let q=local-pivot;
    return pivot+vec3f(q.x*cos(a)-q.y*sin(a),q.y*cos(a)+q.x*sin(a),q.z);
  }
  let src=g.machinePlan;
  let side=sign(local.x+.72);
  let seed=round(fract(finish)*256.)+49.*side;
  let age=fract(6.*cycles+seed*.618034);
  let t=max(0.,.67*age+local.y-src.y);
  let speed=vec3f(7.7*(hash(seed)-.5),.92+hash(seed+19.)*3.12,4.4*(hash(seed+218.)-.4));
  let path=speed*t-vec3f(0.,.5*g.physics.x*t*t,0.);
  return vec3f(local.x,src.y,local.z)+path;
}

// The inspection lamps pulse together. Welding adds a shorter, cool arc
// flicker. Both affect the surface of the pool as well as the workpiece.
fn machineRadiance()->vec3f{
  let phase=g.eye.w*2.*PI*g.machineLight.w;
  let level=g.machineLight.y*(.84+.16*cos(phase));
  return cityColor(g.machineLight.x)*level;
}
fn weldRadiance()->vec3f{
  let cycle=2.*PI*g.eye.w*g.machineDrive.w;
  let arc=.85+.10*sin(13.*cycle)+.05*sin(27.*cycle);
  return vec3f(.42,.79,1.)*arc*g.machineLight.y;
}
fn machineSpill(p:vec3f,n:vec3f,v:vec3f,c:vec3f,rough:f32)->vec3f{
  if(g.machineLight.y*g.machineLight.z<=0.||g.machinePlan.w<0.){return vec3f(0.);}
  let plan=g.machinePlan;
  let pos=vec3f(-.72-plan.x,plan.yz);
  let welding=plan.w>=2.;
  let width=select(.67,.45,welding);
  var light=yardLight(warp(pos)-p,n,v,c,rough,width);
  if(plan.w==1.||plan.w==3.){
    light+=yardLight(warp(pos+vec3f(2.*plan.x,0.,0.))-p,n,v,c,rough,width);
  }
  let color=select(machineRadiance(),weldRadiance(),welding);
  return light*color*g.machineLight.z*6.3;
}
fn machineFinish(local:vec3f,p:vec3f,n:vec3f,v:vec3f,finish:i32,wet:f32,px:f32)->FoundrySurface{
  let paint=cityColor(g.machineSkin.x);
  let oil=g.machineSkin.z;
  let q=local.xy+vec2f(.62,-.27)*local.z;
  let detail=1.-smoothstep(.019,.076,px);
  let grain=noise(q*96.);
  let stain=noise(q*vec2f(6.1,1.7));
  let rust=noise(q*13.+stain);
  let corrosion=smoothstep(.58,.82,.45*rust+.33*grain+.22*stain+.71*(g.machineSkin.y-.52));
  let ridge=sin(51.*(q.x+.42*q.y)+stain*3.);
  let grooves=detail*g.machineSkin.w;
  let bump=vec3f(grain-.5,rust-.5,stain-.5)*detail;
  let rim=1.-sat(dot(n,v));
  var f=finish;
  if(f<140){
    // Vary film thickness across the shell to break up grazing reflections.
    let bands=sin(56.*q.y+2.8*stain);
    var base=vec3f(.145,.167,.173)+.059*paint;
    if(f==121||f==125){base=vec3f(.007,.008,.011);}
    if(f==122){base=vec3f(.031,.038,.041);}
    if(f==123){base=vec3f(.41,.39,.341)+.125*paint;}
    if(f==126){base=vec3f(.16,.108,.067)+.17*paint;}
    let relief=select(.42*ridge,bands,f==121||f==126)*grooves;
    let etch=select(.08,.47,f==121);
    base*=.74+.43*stain+.18*grain+etch*relief;
    base=mix(base,vec3f(.124,.064,.03),.52*corrosion);
    let normal=normalize(n+bump*.091+vec3f(.113,.061,.027)*relief);
    let film=.69+.31*cos(13.*rim+5.*stain+vec3f(.1,2.1,4.2));
    let reflected=reflect(-v,normal);
    let streak=pow(sat(.98*reflected.y-.17*reflected.x),8.);
    var emission=oil*film*(.073*rim*rim+streak*(.09+.31*rim));
    if(f==124){emission+=machineRadiance()*3.41;}
    if(f==125){emission+=machineRadiance()*.39*rim;}
    if(f==127){
      let beat=.5+.5*cos(1.34*local.z+.94*local.y-g.eye.w*2.*PI*g.machineLight.w);
      emission+=machineRadiance()*(.28+3.5*beat*beat*beat);
    }
    let rough=.35+.13*corrosion-.153*oil-.06*wet;
    return FoundrySurface(base,normal,rough,.78,emission);
  }
  if(f==163){return FoundrySurface(vec3f(.9),n,.35,.12,42.*weldRadiance());}
  if(f==170){
    let heat=smoothstep(.05,1.13,p.y);
    let hot=vec3f(1.,.12+.25*heat,.014*heat)*g.machineLight.y*heat*16.;
    return FoundrySurface(vec3f(.02),n,.62,.02,hot);
  }
  // Reuse the workshop finishes on the swinging forearm and its tool.
  if(f>=164&&f<170){f=array<i32,6>(140,141,142,144,145,143)[f-164];}
  var base=vec3f(.058,.074,.082);
  var glow=vec3f(0.);
  var rough=.39;
  var metal=.57;
  let uv=select(select(local.xy,local.zy,abs(n.x)>abs(n.z)),local.xz,abs(n.y)>.81);
  if(f==141){base=.64*paint+.044;}
  if(f==142){base=vec3f(.39,.428,.47);rough=.23;}
  if(f==143){base=vec3f(.008,.011,.013)*(.84+.36*grooves*ridge);metal=.09;rough=.61;}
  if(f==144){
    let stripe=smoothstep(-.07,.07,sin(dot(uv,vec2f(17.,-14.))));
    base=mix(vec3f(.011,.009,.005),vec3f(.83,.49,.032),mix(.5,stripe,detail));
  }
  if(f==145){glow=machineRadiance()*5.27;}
  if(f==146){glow=g.machineLight.y*vec3f(2.79,.037,.006);}
  if(f==147){base=vec3f(.71,.674,.543);}
  if(f==148){base*=.63+.42*grooves*sin(36.*uv.y);}
  if(f==149){base=vec3f(.021,.052,.076);rough=.15;glow=machineRadiance()*.28;}
  if(f==150){base=vec3f(.69,.034,.008);}
  if(f==151){base*=.72+.31*grooves*sin(54.*uv.x);}
  if(f==152){base=vec3f(.91,.138,.017);rough=.57;metal=.08;}
  if(f==153){base=vec3f(.016,.036,.044);rough=.16;}
  if(f==154){base=.49*paint+vec3f(.1,.104,.097);}
  if(f==155){base=vec3f(.33,.34,.31);rough=.78;metal=.04;}
  if(f==156){base=vec3f(.44,.179,.052);metal=.79;}
  if(f==157){glow=g.machineLight.y*vec3f(1.91,3.23,2.99);}
  if(f==158){
    let cell=floor(uv*vec2f(.95,1.37));
    let power=hash(dot(cell,vec2f(37.,59.)));
    base=vec3f(.012,.021,.03);rough=.17;
    glow=vec3f(.51,.81,.79)*select(.03,.23+.56*power,power>.43)*g.machineLight.y;
  }
  if(f==159){base=vec3f(.45,.048,.019);}
  if(f==160){glow=g.machineLight.y*vec3f(.043,2.3,.98);}
  if(f==161){base=vec3f(.119,.145,.16);}
  if(f==162){base=vec3f(.68,.675,.59);}
  let wall=f==154||f==155||f==159||f==161||f==162;
  // Rolled plates have staggered seams and rivets. Concrete uses the same
  // grid for formwork with recessed tie holes. Integrate the thin lines as
  // they pass below the pixel footprint instead of letting them sparkle.
  var edge=0.;
  if(wall){
    let joint=uv/vec2f(2.73,1.37);
    let grid=joint+vec2f(fract(floor(joint.y)*.5),0.);
    let tile=floor(grid);
    let d=(.5-abs(fract(grid)-.5))*vec2f(2.73,1.37);
    let inset=min(d.x,d.y);
    let blur=clamp(px,.005,.12);
    let line=1.-smoothstep(.0,.015+blur,inset);
    let peg=1.-smoothstep(.018,.035+blur,length(d-.097));
    let hard=1.-smoothstep(.045,.19,px);
    base*=.87+.21*hash(dot(tile,vec2f(31.8,47.19)));
    base*=1.-hard*(.71*line+select(-.53,.79,f==155)*peg);
    edge=1.-smoothstep(.01,.14,inset);
  }
  let drip=noise(uv*vec2f(20.,1.39)+.21*stain);
  let tide=1.-smoothstep(.01,.63,local.y+.17*(rust-.5));
  let age=g.machineSkin.y;
  let bloom=smoothstep(.58,.77,.48*drip+.17*rust+.18*stain+.17*grain+age*(.69+.29*edge+.18*tide)-.36);
  let chip=max(corrosion,bloom);
  let varnished=f==142||f==143||f==149||f==152||f==153||f==158;
  let chipped=select(chip,.12*corrosion,varnished);
  let oxide=select(vec3f(.228,.071,.021),vec3f(.157,.144,.108),f==155);
  base=mix(base,oxide*(.39+stain),chipped);
  base*=(.54+.39*stain+.24*grain+.09*drip)*(1.-.54*tide);
  let film=oil*sat(.27+wet+.2*rust);
  let normal=normalize(n+bump*(.071+.23*chipped));
  return FoundrySurface(base,normal,min(.97,rough+.26*chipped-.09*film),metal*(1.-.62*chipped),glow);
}
`;var vt=`// The photosphere clips at the horizon and behind nearer bodies per
// pixel. Spill includes the CPU's visible fraction of the stellar disc.
fn companionSky(dir:vec3f)->vec3f {
 var sum=vec3f(0.);
 if(g.stars[0].w+g.stars[3].w==0.){return sum;}
 for(var i=0u;i<6u;i+=3u){
    let light=g.stars[i];
    if(light.w==0.){continue;}
    let tint=g.stars[i+1u];
    let radius=2.*sin(.5*tint.w);
    let r=length(dir-light.xyz)/radius;
    let aa=max(.006,1.36/(g.screen.y*radius));
    let limb=.41+.59*sqrt(sat(1.-r*r));
    let sun=limb*4.65*(1.-smoothstep(1.-aa,1.+aa,r));
    let halo=g.stars[i+2u].x;
    let corona=halo*(1.26*exp(-max(0.,r-1.)*3.1)+.61*exp(-r/(1.+halo*.94)));
    let edge=max(.00001,1./g.screen.y);
    sum+=tint.rgb*light.w*(sun+corona*g.stars[i+2u].w)*smoothstep(-edge,edge,dir.y);
 }
 return sum;
}
fn companionSpill(n:vec3f,v:vec3f,c:vec3f,rough:f32)->vec3f{
 var sum=vec3f(0.);
 if(g.stars[0].w+g.stars[3].w==0.){return sum;}
 for(var i=0u;i<6u;i+=3u){
    let light=g.stars[i];
    if(light.w==0.){continue;}
    let tint=g.stars[i+1u];
    let power=g.stars[i+2u].y;
    let nl=sat(dot(n,light.xyz));
    let spread=max(.026,rough*rough+tint.w*.63);
    let highlight=sat(dot(reflect(-v,n),light.xyz));
    let spec=(1.-rough)*pow(highlight,clamp(2./(spread*spread),2.,2048.))*.48/(.15+spread);
    sum+=power*tint.rgb*(c*.87*nl+vec3f(spec));
 }
 return sum;
}

// Randomly oriented crystals make a ring at fixed angular distance.
// Horizontal plates concentrate two rays at the source's elevation.
// Their deviation is in azimuth, not great-circle distance from the sun.
fn iceRing(theta:f32,width:f32,gain:f32)->vec3f {
  let band=(theta-g.halo.z-iceSpread())/width;
  return .108*gain*exp(-1.8*band*band);
}
fn iceSpread()->vec3f {return vec3f(-.0053,0.,.0079)*g.iceLight.x;}
fn icePath(dir:vec3f,axis:vec3f,radius:f32,plate:vec4f,rough:f32)->vec3f {
  let blur=g.halo.w+rough*.24;
  let width=sqrt(blur*blur+.36*radius*radius);
  let theta=acos(clamp(dot(dir,axis),-1.,1.));
  let spread=iceSpread();
  var light=iceRing(theta,width,g.halo.y);
  if(g.iceLight.w>0.){
    let outer=(theta-.80285-2.8*spread)/(width*1.25);
    light+=.056*g.iceLight.w*exp(-outer*outer);
  }
  if(g.halo.x+g.iceLight.z>0.){
    let height=asin(clamp(dir.y,-1.,1.))-plate.w;
    let horizontal=length(axis.xz);
    let cosAz=dot(dir.xz,axis.xz)/max(.000001,horizontal*length(dir.xz));
    let az=acos(clamp(cosAz,-1.,1.));
    light+=.38*g.iceLight.z*exp(-az*65.-abs(height)*6.);
    if(g.halo.x>0.){
      let vertical=height/length(vec2f(g.iceLight.y,radius*.65));
      let across=(az-plate.xyz)*horizontal;
      let dx=across/width;
      // A sharp red inner edge and a dimmer tail away from the source.
      // Ease to zero at the 120\xB0 limit of the refracted ray.
      let core=exp(-dx*dx*1.85);
      let tail=.17*exp(-abs(across)*11.)*smoothstep(vec3f(0.),vec3f(1.2),dx);
      let transmission=1.-smoothstep(vec3f(1.35),vec3f(2.094395),plate.xyz);
      light+=g.halo.x*transmission*exp(-vertical*vertical)*(core+tail);
    }
  }
  // Conserve the horizontal integral as roughness or a larger disc
  // spreads the highlight. Reflections also lose contrast with roughness.
  return light*(g.halo.w/width)/(1.+rough*23.);
}

fn iceOptics(dir:vec3f,rough:f32)->vec3f {
  var light=vec3f(0.);
  if(g.droplet.w>0.){
    let radius=select(.0212*g.ambient.z,g.orrery.x,g.orrery.x>0.);
    let horizon=select(smoothstep(-radius,radius,g.sun.y),1.,g.orrery.x>0.);
    light+=solarColor()*g.droplet.w*horizon*icePath(dir,g.sun.xyz,radius,g.parhelia[0],rough);
  }
  for(var j=0u;j<2u;j++){
    let i=3u*j;
    let spill=g.stars[i+2u].y;
    if(spill<=0.){continue;}
    let tint=g.stars[i+1u];
    light+=tint.rgb*spill*4.*icePath(dir,g.stars[i].xyz,tint.w,g.parhelia[j+1u],rough);
  }
  return light*smoothstep(-.021,.007,dir.y);
}

// Moonlight scattered in front of the sky: the glow of thin cloud around
// the disc, with its rusty outer edge, and the ring from ice crystals.
fn lunarAir(dir:vec3f,rough:f32)->vec3f {
  let theta=acos(clamp(dot(dir,globeAxis(g.moon)),-1.,1.));
  var light=vec3f(0.);
  if(g.moonAir.y>0.){
    let gap=max(0.,theta-g.moon.x);
    let blur=1.+rough*3.;
    let edge=(gap-.052)/.02;
    let veil=.6*exp(-gap*31./blur)+.16*exp(-gap*7.5/blur)+vec3f(.1,.045,.012)*exp(-edge*edge);
    // Leave most of the contrast on the face of the disc.
    light+=1.9*g.moonAir.y*veil*mix(.16,1.,smoothstep(.82,1.04,theta/max(.0001,g.moon.x)));
  }
  if(g.moonAir.z>0.){
    let blur=g.halo.w+rough*.24;
    let width=sqrt(blur*blur+.36*g.moon.x*g.moon.x);
    light+=6.5*iceRing(theta,width,g.moonAir.z)*(g.halo.w/width)/(1.+rough*23.);
  }
  return moonTint()*light*smoothstep(-.021,.007,dir.y);
}
`;var mt=`// Specialize finish() only when a drawing look is selected. Keep texture
// reads at explicit LOD so they remain safe inside divergent pixel branches.
override drawing:bool=false;
fn inkWheel(h:f32)->vec3f{return .5+.5*cos(h+vec3f(0.,-2.094395,2.094395));}
fn turnHue(c:vec3f,a:f32)->vec3f{
  let d=vec3f(.57735027);
  return c*cos(a)+cross(d,c)*sin(a)+d*dot(d,c)*(1.-cos(a));
}
fn adventureGrid()->vec2f{
  return round(g.ega.x*vec2f(g.screen.x/g.screen.y*g.ega.y,1.));
}
fn drawingCoordinates(uv:vec2f)->vec2f{
  if(g.style.x==12.){
    let grid=adventureGrid();
    return (floor(uv*grid)+.5)/grid;
  }
  if(g.style.x>=CARTOON&&g.style.x<=ANIME){
    let frame=floor(g.eye.w*g.celFilm.x);
    let registration=vec2f(hash(frame+89.),hash(frame+6.))-.5;
    return uv+(registration*g.celLine.w+vec2f(g.celFilm.z,0.))/g.screen.xy;
  }
  return uv;
}
fn silhouette(uv:vec2f,px:vec2f)->vec2f{
  let x=vec2f(px.x,0.);
  let y=vec2f(0.,px.y);
  let d=vec2f(sampleZ(uv+x)-sampleZ(uv-x),sampleZ(uv+y)-sampleZ(uv-y));
  return d/max(.00018,1.-sampleZ(uv));
}
const EGA_COLORS=array<vec3f,16>(
 vec3f(0.),vec3f(0.,0.,2.),vec3f(0.,2.,0.),vec3f(0.,2.,2.),
 vec3f(2.,0.,0.),vec3f(2.,0.,2.),vec3f(2.,1.,0.),vec3f(2.),
 vec3f(1.),vec3f(1.,1.,3.),vec3f(1.,3.,1.),vec3f(1.,3.,3.),
 vec3f(3.,1.,1.),vec3f(3.,1.,3.),vec3f(3.,3.,1.),vec3f(3.)
);
const DITHER_GRID=array<f32,16>(0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
// The closest solid color is one endpoint. Instead of simply finding the
// second nearest entry, find the best short line segment to the source.
fn adventure(c:vec3f,uv:vec2f)->vec3f{
 let grid=adventureGrid();
 let i=vec2u(floor(uv*grid));
 let edge=smoothstep(.13,.48,length(silhouette(uv,1./grid)));
 let sky=smoothstep(.994,1.,sampleZ(uv));
 let stipple=(f32(i.y%2u)-.5)*g.adventure.y*sky*.24;
 let paint=satColor((turnHue(c,g.adventure.z)-.45)*g.adventure.w+.45+stipple)*3.*(1.-edge*g.adventure.x);
 var best=1e6;
 var start=EGA_COLORS[0];
 let weight=vec3f(.94,1.24,.84);
 for(var j=0u;j<16u;j++){
   let err=(paint-EGA_COLORS[j])*weight;
   let d=dot(err,err);
   if(d<best){start=EGA_COLORS[j];best=d;}
 }
 var other=start;
 var t=0.;
 let offset=(paint-start)*weight;
 for(var j=0u;j<16u;j++){
   let v=(EGA_COLORS[j]-start)*weight;
   let k=clamp(dot(offset,v)/max(.001,dot(v,v)),0.,.5);
   let err=offset-k*v;
   let score=dot(err,err)+.025*k*dot(v,v);
   if(score<best){best=score;other=EGA_COLORS[j];t=k;}
 }
 let threshold=(DITHER_GRID[(i.x%4u)+4u*(i.y%4u)]+.5)/16.;
 return mix(paint,select(start,other,t*g.ega.w>threshold),g.ega.z)/3.;
}
fn celPaint(c:vec3f,uv:vec2f,point:vec2f)->vec3f{
 let digital=g.celResponse.x;
 let saturday=g.style.x==CARTOON;
 let gauge=max(1.,g.screen.y/1080.);
 let px=vec2f(g.celLine.y*gauge)/g.screen.xy;
 let cell=point/gauge;
 let key=uv-vec2f(g.celFilm.z/g.screen.x,0.);
 let sd=silhouette(key,px*select(.83,1.35,saturday));
 let ed=smoothstep(.045,.33,length(sd));
 let far=smoothstep(.994,.9997,sampleZ(uv));
 let y=clamp(luma(c),.005,1.);
 let variation=vec2f(dpdx(y),dpdy(y));
 let line=smoothstep(.055,.29,length(variation))*g.celFilm.w;
 let ink=inkWheel(g.celLine.z);
 let side=inkWheel(g.celBack.w);
 let bright=inkWheel(g.celEdge.z);
 let steps=max(2.,g.cel.x-select(0.,1.,saturday));
 let band=clamp(y+.4*(.4-g.cel.y),0.,1.)*steps;
 let blur=.48*g.cel.z;
 let snap=(floor(band)+smoothstep(.5-blur,.5+blur,fract(band)))/steps;
 let shadow=1.-smoothstep(g.cel.y-.07,g.cel.y+.07,y);
 let chroma=(c-y)*g.cel.w*select(.9,1.4,saturday);
 var paint=max(vec3f(0.),vec3f(mix(snap,y,.14+far*g.celBack.x*.64))+chroma);
 paint=mix(paint,side*y*.87+paint*.63,shadow*g.celResponse.y);
 let high=smoothstep(.69,.91,y);
 paint+=high*bright*.17*g.celEdge.y;
 paint=mix(paint,vec3f(y)*.89+c*.12,g.celEdge.x*(.23+ed*.51));
 let light=clamp(-.76*sd.y+.5*sd.x,0.,1.);
 let wrap=ed*.2+light*.8;
 let glare=g.celBack.z*(1.-uv.y)*(.32+.68*high);
 let speck=noise(cell*.7+floor(g.eye.w*g.celFilm.x)*.25)-.5;
 let rough=noise(cell*vec2f(.31,.67))-.5;
 let tooth=(speck*.15+rough*.23)*g.celFilm.y;
 paint+=glare*(bright*.53+vec3f(.28,.34,.4));
 let coverage=sat(ed+line)*(1.-g.celBack.x*far*.64)*g.celLine.x;
 let pen=.011+ink*g.celResponse.z;
 paint=mix(paint,pen,coverage);
 paint+=(bright*.59+.41)*wrap*g.celBack.y*g.celResponse.w*(.29+.71*y);
 if(!saturday){
   let warm=paint*vec3f(.965,.959,.932)+vec3f(.019,.014,.023);
   let cool=paint+vec3f(.018,.029,.069)*(1.-y)+vec3f(.21,.17,.13)*high*y;
   paint=mix(warm,cool,digital);
 }
 return mix(paint,vec3f(.21,.126,.078)+paint*vec3f(.86,.844,.79),g.celEdge.w)+tooth;
}
// A four-sector, nine-tap Kuwahara filter in the scene's linear working
// space. Small variance weights preserve the boundaries of sky and cliff.
fn wetPigment(uv:vec2f,source:vec3f)->vec3f {
 let point=uv*g.screen.xy;
 let px=point*1080./max(680.,g.screen.y);
 let grain=noise(px*.24);
 let water=smoothstep(.52,.78,uv.y);
 let scale=g.brush.x*max(.68,g.screen.y/1080.);
 let block=floor(px/(2.65*g.brush.x));
 let n=noise(block*2.7);
 let theta=(n-.5)*2.6*(1.-water*g.canvas.w);
 let x=vec2f(cos(theta),sin(theta))*scale*(.92+g.brush.y*1.25)/g.screen.xy;
 let y=vec2f(-sin(theta),cos(theta))*scale*(1.-g.brush.y*.52)/g.screen.xy;
 let pos=uv+x*(grain-.5)*g.canvas.z;
 let e=sampleHDR(pos+x);let w=sampleHDR(pos-x);
 let a=sampleHDR(pos+y);let b=sampleHDR(pos-y);
 let corners=array<vec3f,4>(sampleHDR(pos+x+y),sampleHDR(pos-x+y),sampleHDR(pos-x-y),sampleHDR(pos+x-y));
 let axis=array<vec3f,4>(e,a,w,b);
 var accum=vec3f(0.);
 var total=0.;
 for(var i=0u;i<4u;i++){
  let r=axis[i];let t=axis[(i+1u)%4u];let d=corners[i];
  let mean=(source+r+t+d)*.25;
  let q=(source*source+r*r+t*t+d*d)*.25-mean*mean;
  let k=1./(.0007+max(0.,luma(q))/(.065+luma(mean)));
  accum+=mean*k;total+=k;
 }
 let color=accum/max(total,.0001);
 let drag=mix(color,.25*(e+w)+.5*sampleHDR(uv-vec2f(0.,scale*1.83/g.screen.y)),water*.49*g.canvas.w);
 return mix(source,drag,g.brush.z);
}
fn wetFinish(c:vec3f,uv:vec2f,p:vec2f)->vec3f{
 let paper=p*(1080./max(680.,g.screen.y));
 let blade=vec2f(paper.x+.68*paper.y,paper.y-.28*paper.x);
 let tooth=noise(blade*vec2f(.086,.78));
 let grain=(noise(paper*vec2f(.65,.42))-.5);
 let clipped=noise(paper*vec2f(.12,.19));
 let ridges=smoothstep(.36,.73,tooth+.41*grain+.21*(clipped-.55));
 let y=sat(luma(c));
 let z=sampleZ(uv);
 let valley=smoothstep(.993,.99995,z)*(1.-smoothstep(.05,.36,abs(uv.y-.42)));
 let mountain=(1.-smoothstep(.44,.62,uv.y))*smoothstep(.991,.998,z)*(1.-smoothstep(.9998,1.,z));
 let pigment=inkWheel(g.knife.w);
 var paint=mix(c,c*vec3f(1.18,1.055,.86)+vec3f(.04,.01,0.),g.canvas.y*smoothstep(.22,.9,y));
 let spruce=step(max(paint.x*.97,paint.z*.9),paint.y)*(1.-smoothstep(.12,.6,y));
 paint=mix(paint,vec3f(.027,.071,.055)+paint*vec3f(.38,.66,.42),g.canvas.x*spruce);
 let knife=smoothstep(.2,.78,y+.36*grain)*ridges;
 let edge=clamp(length(vec2f(dpdx(y),dpdy(y)))*12.,0.,1.);
 paint+=g.brush.w*(.54*edge+.15)*knife*vec3f(1.,.95,.81);
 let snow=mountain*ridges*smoothstep(.32,.67,y+tooth*.24);
 paint=mix(paint,vec3f(.81,.88,.96)+.09*tooth,snow*g.knife.x);
 paint=mix(paint,.65+.23*pigment,valley*g.knife.y);
 paint+=g.canvas.z*edge*(clipped-.44)*.17;
 return paint+g.knife.z*(grain*.12+.011*sin(3.1*paper.x)*sin(3.1*paper.y));
}
fn studioFinish(c:vec3f,uv:vec2f,point:vec2f)->vec3f{
 if(g.style.x==12.){return adventure(c,uv);}
 if(g.style.x<=ANIME){return celPaint(c,uv,point);}
 if(g.style.x==OILS){return wetFinish(c,uv,point);}
 let level=g.modeler.x;
 let solid=round(satColor(c)*level)/level;
 let ink=inkWheel(g.modeler.z+g.wire.z);
 let sd=silhouette(uv,1./g.screen.xy);
 let edge=smoothstep(.1,.33,length(sd));
 if(g.style.x==POLYGON){
    let paint=satColor(turnHue(solid,g.modeler.z)*1.37-.11);
    return mix(paint,ink*.09,edge*.86);
 }
 return mix(solid,ink,edge*g.wire.x*.38);
}
`;var xt=`fn inkSwatch(a:f32)->vec3f{
 return .5+.5*cos(a+vec3f(0.,-2.094395,2.094395));
}
fn pressDraw(sourceColor:vec3f,point:vec2f,uv:vec2f)->vec3f{
 if(g.engrave.x+g.plates.x+g.mono.x+g.glowInk.x+g.diagram.x==0.){return sourceColor;}
 let y=sat(luma(sourceColor));
 var color=sourceColor;
 let headroom=max(vec3f(0.),sourceColor-1.);
 if(g.plates.x>0.){
   let count=g.plates.y;
   let t=y*(count-1.)+.5;
   let band=min(1.,floor(t)/(count-1.));
   let margin=abs(fract(t+.5)-.5);
   let ink=g.offsetInk.y*(1.-smoothstep(.015,.089,margin));
   let phase=g.plates.z+band*g.plates.w+g.eye.w*2.*PI*g.offsetInk.x;
   let dye=mix(vec3f(1.),inkSwatch(phase),g.offsetInk.z);
   let light=mix(band,1.,g.offsetInk.w)*smoothstep(.0,.14,y);
   let plate=mix(dye*light,vec3f(1.),smoothstep(.8,1.,y)*.74);
   color=mix(color,plate*(1.-ink)+headroom,g.plates.x);
 }
 if(g.engrave.x>0.){
   let pitch=max(2.1,g.engrave.y*g.screen.y/1080.);
   let axis=vec2f(cos(g.engrave.z),sin(g.engrave.z));
   let p=mat2x2f(axis,vec2f(-axis.y,axis.x))*point/pitch;
   let bend=g.engrave.w*(.74*sin(p*.42+.57*sin(p.yx*.23))+.21*sin(p.yx*1.6));
   let strokes=p+bend.yx+y*g.engraver.x*vec2f(1.,1.77);
   let lines=abs(fract(strokes)-.5);
   // A diagonal line can still be resolved when the sum of its x/y
   // frequencies exceeds half a cycle. Use the larger axis to decide
   // when to replace the cuts by their mean ink coverage. Use the full
   // diamond footprint for the edge itself.
   let dx=abs(dpdx(strokes))*g.sampling.x;
   let dy=abs(dpdy(strokes))*g.sampling.x;
   let blur=clamp(.5*(dx+dy),vec2f(.052),vec2f(.5));
   let unresolved=smoothstep(vec2f(.5),vec2f(.94),max(dx,dy));
   let pressure=sat(.84-y+.89*(g.engraver.y-.35));
   let width=vec2f(.42,.29)*pressure;
   let draw=mix(1.-smoothstep(width-blur,width+blur,lines),2.*width,unresolved);
   let spot=p*1.67;
   let seed=hash(dot(floor(spot),vec2f(41.31,729.4)));
   let offset=vec2f(seed,hash(seed*3.5))-.5;
   let grain=length(fract(spot)-.5-offset*.47);
   let spotSpan=max(abs(axis.x),abs(axis.y))*1.67*g.sampling.x/pitch;
   let speck=mix(1.-smoothstep(.039,.389,grain),.162,smoothstep(.5,.97,spotSpan));
   let dabs=g.engraver.w*speck*smoothstep(.03,.31,pressure-.43*seed);
   let wear=smoothstep(.05,.72,noise(p*vec2f(.37,1.3))+.43*seed);
   let lift=1.-g.cut.y*(1.-wear);
   let hatch=sat(draw.x+g.engraver.z*draw.y*smoothstep(.22,.87,pressure));
   let dz=fwidth(sampleZ(uv))/max(.0001,1.-sampleZ(uv));
   let outline=g.cut.z*sat(smoothstep(.018,.17,dz)+smoothstep(.08,.42,fwidth(y)));
   let shade=sat(hatch*lift+dabs+smoothstep(.73,1.,pressure)*.72);
   let cutWidth=sat((y-.32*g.engraver.y)*1.12);
   let incision=mix(1.-smoothstep(.49*cutWidth-blur.x,.49*cutWidth+blur.x,lines.x),.98*cutWidth,unresolved.x);
   let cut=sat(incision*lift*sqrt(y)+.38*speck*y+smoothstep(.78,1.,y));
   let density=sat(mix(shade,1.-cut,g.cut.x)+outline);
   let page=mix(vec3f(.97,.947,.874),satColor(color)*1.08,g.cut.w);
   let printed=mix(page,vec3f(.014,.012,.016),density);
   color=mix(color,printed+headroom*(1.-density),g.engrave.x);
 }
 if(g.mono.x>0.){
   let intensity=dot(color,g.mono.yzw);
   let excess=max(0.,intensity-1.);
   var value=pow(sat((intensity-g.monoCurve.x)/(g.monoCurve.y-g.monoCurve.x)),g.monoCurve.z);
   if(g.monoCurve.w>0.){value=round(value*g.monoCurve.w)/g.monoCurve.w;}
   let dark=inkSwatch(g.monoColor.x);
   let bright=inkSwatch(g.monoColor.z);
   let duotone=mix(dark,bright,g.monoColor.w*smoothstep(.31,.78,value));
   let gray=vec3f(value+excess);
   let tinted=gray+g.monoColor.y*(duotone-.5)*2.*min(value,1.-value);
   color=mix(color,tinted,g.mono.x);
 }
 if(g.diagram.x>0.){
   let pos=(uv-g.diagram.yz)*g.screen.xy/(g.screen.y*g.diagram.w);
   let w=max(.68,g.engraved.z*g.screen.y/1080.)/(g.screen.y*g.diagram.w);
   let t=g.engraved.w+g.eye.w*g.engraved.y*2.*PI;
   let axis=vec2f(cos(t),sin(t));
   let a=atan2(pos.y,pos.x);
   let r=length(pos);
   let sweep=abs(fract(a/(2.*PI)*g.engraved.x+.5)-.5);
   let tick=sweep*2.*PI*r/g.engraved.x;
   let rings=abs(r-vec3f(1.,.885,.62));
   let arm=abs(dot(pos,vec2f(-axis.y,axis.x)));
   var cut=min(rings.x,min(rings.y,rings.z));
   cut=min(cut,min(abs(r-.119),abs(r-.976)));
   cut=min(cut,max(tick,abs(r-.925)-.041));
   cut=min(cut,max(arm,abs(dot(pos,axis)-.21)-.77));
   cut=min(cut,abs(length(pos-.618*axis)-.072));
   let c=vec2f(abs(pos.x),abs(pos.y));
   let orbit=abs(length(c-vec2f(.299,.0))-.319);
   cut=min(cut,min(orbit,abs(length(c.yx-vec2f(.299,0.))-.319)));
   let stroke=1.-smoothstep(w*.16,w*1.21,cut);
   color=mix(color,vec3f(select(.94,.026,y>.37)),stroke*g.diagram.x);
 }
 if(g.glowInk.x>0.){
   let gate=smoothstep(g.glowInk.z-g.glowInk.w,g.glowInk.z+g.glowInk.w,y);
   let ridges=sat(3.8*fwidth(y)+.92*fwidth(luma(color)));
   let broken=noise(point/(g.inkBreak.z*max(.65,g.screen.y/1080.)));
   let coverage=smoothstep(g.inkBreak.y-.12,g.inkBreak.y+.12,broken);
   let dose=gate*coverage*mix(1.,ridges,g.inkBreak.x)*g.glowInk.x;
   let dye=inkSwatch(g.glowInk.y+g.inkBreak.w*gate);
   let ink=dye*dye*1.04+vec3f(.031);
   color=mix(color,ink,min(.97,dose))+.16*ink*dose;
 }
 return color;
}
`;var yt=`// Filter a thin, incised line at distance. A shallow shoulder catches
// raking light even where the core of the cut is less than a pixel wide.
fn maskLine(d:f32,r:f32,aa:f32)->f32{
  return (1.-smoothstep(max(0.,r-aa),r+aa,abs(d)))*min(1.,2.*r/(r+aa));
}

fn fossilFinish(p:vec3f,n:vec3f,code:f32,wet:f32,px:f32)->FoundrySurface{
  let iris=hallTint(g.carving.z,.977);
  let rib=code>231.5;
  let bed=sat(select(code-220.,code-232.,rib));
  let inside=select(smoothstep(.052,.71,bed),bed,rib);
  let scale=max(.01,g.patina.z);
  let local=(p-g.maskOrigin.xyz)/scale;
  let x=local.x/g.maskOrigin.w;
  let a=abs(x);
  let stretch=g.fossil.x;
  let height=local.y/(.74+.26*stretch);
  let rise=1.+.68*(stretch-1.);
  let level=min(2.67,height)+max(0.,height-2.67)/rise;
  let y=level-.056*g.fossil.y*x*smoothstep(2.67,3.88,level)/rise;
  let q=vec3f(x,y,local.z);
  let aa=clamp(px/scale,.001,.29);
  let detail=1.-smoothstep(.015,.069,aa);
  let age=g.patina.y;
  let ink=g.patina.x;
  // Two non-parallel projections keep the bone grain short around
  // the curve of the temple and inside a socket.
  let uv=vec2f(x+.613*q.z,y-.28*q.z);
  let tilt=vec2f(.49*x-.71*q.z,.37*x+y+.36*q.z);
  let stone=fbm(uv*1.76);
  let grain=noise(tilt*8.5+stone*1.6);
  let pores=mix(.5,noise(uv*31.+tilt.yx*4.1),detail);
  let grainEdge=vec2f(noise(tilt*8.5+stone*1.6+vec2f(.43,0.)),
    noise(tilt*8.5+stone*1.6+vec2f(0.,.43)))-grain;
  let chips=smoothstep(.53,.72,.37*stone+.41*grain+.26*pores);
  let face=smoothstep(-.37,.72,q.z);
  let front=smoothstep(-.5,.31,y)*face;

  // Three fitted joints around the crown, one fork running down to
  // the brow, and hairline fractures from the lower orbital margins.
  let saw=abs(fract(vec2f(3.72,11.37)*y+vec2f(.17,.46))-.5)-.25;
  let wander=.184*saw.x+.106*saw.y+(grain-.5)*.091+(pores-.5)*.086;
  let trunk=.132-1.103*max(0.,3.51-y)+.73*max(0.,y-3.51)-.224*abs(y-3.2);
  let vault=x-.492+trunk+2.49*max(0.,3.213-y)+wander;
  let branch=x-.419-1.638*(y-3.464)+.67*max(0.,y-3.72)+wander;
  let crown=q.z+.33+.21*(y-3.65)+.31*(a-1.)+wander;
  let lower=a-1.331-.611*(y-1.)+.64*max(0.,y-1.197)+wander*.637;
  let crest=smoothstep(2.62,3.33,y);
  let fork=maskLine(branch,.014,aa)*smoothstep(3.391,3.5,y)*(1.-smoothstep(3.92,4.17,y));
  let joint=max(fork,max(maskLine(vault,.024,aa)*smoothstep(-.96,.02,q.z),maskLine(crown,.019,aa)));
  let cheek=maskLine(lower,.014,aa)*(1.-smoothstep(1.51,1.79,y))*smoothstep(.32,.83,y);
  let side=smoothstep(1.08,1.62,a)*(1.-smoothstep(-.54,.12,q.z));
  let temporal=length(vec2f((q.z+.919+.219*(y-2.22))/1.118,(y-2.087+.106*q.z)/.89));
  let parietal=maskLine(temporal-1.189+.64*wander,.015,aa)*smoothstep(1.72,2.21,y);
  let seam=max(max(crest*joint,cheek*front),.74*side*parietal)*g.fossil.z;
  let furrow=maskLine(vault,.056,aa)*crest*front*sign(vault)*g.fossil.z;

  // Short runs of parallel cuts under the orbit and along the jaw.
  // Slight changes in pressure interrupt the lines at the highlights.
  let asym=g.fossil.y*sign(x);
  let size=g.maskShape.x*(1.+.106*asym);
  let dx=a-.996-.05*asym;
  let eye=vec2f(dx,y-2.04-.178*asym-.096*dx)/size;
  let distance=length(eye*vec2f(.92,1.03));
  let lids=smoothstep(.61,.741,distance)*(1.-smoothstep(.913,1.363,distance))*front;
  let vaultArc=y-.239*a*a+.61*max(0.,a-1.18)+.038*grain;
  let brows=smoothstep(2.72,3.01,y)*(1.-smoothstep(3.12,3.88,y))*front;
  let ridges=distance+.117*eye.x*eye.x+.026*grain+.009*pores;
  let ruling=maskLine((fract(ridges*10.4)-.5)/10.4,.016,aa/size);
  let forehead=maskLine((fract(vaultArc*9.7)-.5)/9.7,.012,aa);
  let arc=maskLine((fract((temporal+.019*grain)*9.3)-.5)/9.3,.012,aa);
  let temple=arc*side*smoothstep(.361,.878,temporal)*(1.-smoothstep(.887,1.308,temporal));
  let jaw=g.maskShape.z;
  let bend=y+.82*jaw+.926*(a-1.393)*(a-1.393)-.27*q.z+.047*grain+.107*stone;
  let fan=maskLine((fract(bend*7.9)-.5)/7.9,.014,aa);
  let angle=smoothstep(1.29,1.68,a)*smoothstep(-1.6,.27,q.z);
  let strokes=angle*fan*(1.-smoothstep(-.53*jaw,.42,y))*smoothstep(.22,.78,.63*pores+.53*grain);
  let lines=max(max(ruling*lids,.81*forehead*brows),max(.77*temple,.69*strokes));
  let pressure=smoothstep(.21,.74,.47*grain+.29*stone+.34*pores);
  let graving=lines*(1.-smoothstep(.21,.79,n.y))*(.37+.74*pressure)*detail;
  let streak=maskLine(noise(tilt*vec2f(1.84,4.9)+stone)-.41,.025,aa*4.);
  let etch=ink*(1.15*graving+.26*streak*chips+.34*chips*detail);
  let poreShade=age*(.39*stone+.24*grain+.24*(1.-sat(n.y+.49))+.28*chips);
  let albedo=hallTint(g.carving.x,g.carving.y)*(.96+.053*n.y);
  let sockets=g.maskShape.w;
  let pitch=(1.+.853*asin(min(1.,a/1.402)))*sockets;
  let palate=smoothstep(.0,.18,y)*(1.-smoothstep(.24,.79,y))*smoothstep(.18,.57,q.z)*(1.-smoothstep(1.18,1.36,a));
  let root=maskLine(fract(.5*pitch+.5)-.5,.102,aa*.47*sockets)*palate*step(.5,sockets);
  let polished=maskLine(vault-.041,.012,aa)*crest*front*detail*g.fossil.z;
  let carved=1.-.88*sat(seam+etch+.63*root);
  let base=albedo*(1.-.86*min(1.,poreShade))*(carved+.32*polished);
  let rim=maskLine(bed-.718,.119,.016+1.73*aa);
  let lamp=rim*(.12+.71*pressure+.33*chips);
  let weather=select(1.,.78,rib)*mix(1.,.66,smoothstep(.0,1.,-y));
  let color=mix(base*weather*(1.-.24*wet),vec3f(.002),inside);
  let glimmer=select(seam*(.31+.83*grain),smoothstep(.066,.36,bed)*(.11+.44*pressure),rib);
  let glow=iris*(g.carving.w*.62*lamp*select(1.,0.,rib)+g.fossil.w*.94*glimmer);
  let rough=.51-.28*wet+.18*inside+.11*poreShade;
  let bump=vec3f(-.41*furrow,0.,0.)+vec3f(grainEdge,.47*grainEdge.x-.71*grainEdge.y)
      *(.084+.23*chips)*age*detail;
  return FoundrySurface(max(vec3f(.003),color),normalize(n+bump),rough,.014,glow);
}

// A carved face uses one continuously shaded surface for exposed stone
// (220) and the depths of the orbital and nasal cavities (221).
fn maskFinish(p:vec3f,n:vec3f,code:f32,wet:f32,px:f32)->FoundrySurface{
  if((code<221.5&&g.patina.w==0.)||(code>231.5&&code<232.5)){return fossilFinish(p,n,code,wet,px);}
  let finish=select(code,code-8.,code>232.5);
  let tint=hallTint(g.carving.x,g.carving.y);
  let accent=hallTint(g.carving.z,.96);
  let q=(p-g.maskOrigin.xyz)/max(.01,g.patina.z);
  let uv=q.xy+vec2f(.34,.51)*q.z;
  let footprint=px/max(.01,g.patina.z);
  let fleck=mix(noise(uv*14.),.5,smoothstep(.022,.082,footprint));
  let mottling=fbm(uv*1.9);
  let vein=noise(uv*vec2f(1.35,4.7)+mottling*3.1)+.12*fleck;
  let etching=(1.-smoothstep(.006,.069,abs(vein-.557)))*(1.-smoothstep(.01,.068,footprint));
  let stain=g.patina.y*(.4*mottling+.28*fleck+.27*(1.-sat(n.y+.58)));
  let cavity=sat(finish-220.);
  let inside=smoothstep(.04,.77,cavity);
  let bone=tint*max(.075,.92-.91*stain-.39*g.patina.x*etching)*(.92+.08*n.y);
  var color=mix(bone,vec3f(.008,.005,.005),inside);
  var rough=.49-.23*wet+.21*inside+.13*stain;
  var metal=.03;
  var glow=g.carving.w*accent*.22*inside*(1.-smoothstep(.66,1.,cavity));
  let armor=select(0.,1.,g.patina.w>0.);
  if(finish>226.5){
    // The broad ribs have dark patina. Wear leaves the narrower gold
    // returns burnished, with the same lamp and sky reflections as the gate.
    let tarnish=g.patina.y*smoothstep(.43,.72,.68*mottling+.22*fleck+.21*(1.-sat(n.y+.63)));
    let alloy=mix(tint*vec3f(.69,.53,.34),vec3f(.019,.117,.106),tarnish);
    color=alloy*(.79+.31*mottling-.21*g.patina.x*etching);
    metal=.53-.36*tarnish;
    rough=.37+.15*tarnish-.13*wet;
    glow=vec3f(0.);
    if(finish>229.5){
      color=accent*(.26+.27*mottling);
      metal=.12;
      rough=.24;
      glow=accent*g.carving.w*select(.11,.95,finish>230.5);
    }else if(finish>228.5){
      color=mix(tint,vec3f(1.,.61,.21),.35)*(.87-.17*tarnish);
      metal=.7;
      rough=.29+.08*stain;
    }else if(finish>227.5){
      color=mix(vec3f(.007,.012,.019),alloy,.049);
      rough=.59;
      metal=.16;
    }
  }else if(finish>221.5 && finish<224.5){
    let iris=smoothstep(.318,.522,finish-222.);
    let pupil=smoothstep(1.29,1.52,finish-222.);
    let shell=vec3f(.95,.877,.692)*mix(.1,1.,smoothstep(221.65,222.,finish));
    color=mix(shell,accent*(.57+.48*fleck),iris);
    color=mix(color,accent*(.29+.4*fleck),armor);
    color=mix(color,vec3f(.007,.004,.006),pupil*(1.-.84*armor));
    glow=accent*g.carving.w*mix(iris*(1.-pupil),.58+.86*iris,armor);
    rough=.16+.085*armor;
  }else if(finish>=224.5 && finish<225.5){
    let neck=smoothstep(.204,.452,finish-225.);
    let chisel=vec2f(q.x/g.maskOrigin.w*.96+q.z*.63,q.y)*vec2f(34.,3.2);
    let streak=mix(noise(chisel+vein*.73),.5,smoothstep(.012,.055,footprint));
    // Fine cracks run down from the sockets and take the same
    // ochre deposit as the worn cutting edges.
    let split=fract(.106*chisel.x+.213*vein+.173*q.y+.056*fleck)-.5;
    let chip=maskLine(split,.042,4.*footprint)*smoothstep(.234,.694,mottling);
    let age=g.patina.y;
    let shell=mix(tint,vec3f(.97,.873,.63),.69)*(.66-.61*stain+.49*streak);
    let residue=sat(.79*chip+.91*smoothstep(.106,.303,finish-225.));
    let enamel=mix(shell,shell*vec3f(.69,.43,.32),age*residue);
    color=mix(enamel,vec3f(.057,.027,.015),neck)*(1.-.21*wet);
    rough=.31-.17*wet+.13*age*residue;
  }else if(finish>=225.5){
    color=vec3f(1.);
    glow=vec3f(1.4);
  }else{
    color*=1.-armor*.77;
    metal+=armor*.27*(1.-inside);
    glow*=1.-armor;
  }
  return FoundrySurface(max(vec3f(.003),color),n,rough,metal,glow);
}
`;var ne=`fn fanVelocity(p:vec3f)->vec3f{
 if(g.fanSource.w<=0.){return vec3f(0.);}
 let delta=p-g.fanSource.xyz;
 let along=dot(delta,g.fanAxis.xyz);
 if(along<0.||along>=g.fanAxis.w){return vec3f(0.);}
 let size=g.fanCone.x+along*g.fanCone.y;
 let cross2=max(0.,dot(delta,delta)-along*along);
 let q=along/g.fanAxis.w;
 let falloff=(1.-q*q)*sat(1.-cross2/(size*size));
 return g.fanAxis.xyz*(g.fanSource.w*falloff*falloff);
}
`;var wt=`// Interference tint is driven by optical distance at three wavelengths.
// The transmitted image is the linear HDR waterfall behind each lens.
fn soapFilm(base:vec3f,p:vec2f,uv:vec2f,t:f32)->vec3f {
  var c=base;
  let aspect=vec2f(g.screen.y/g.screen.x,1.);
  for(var i=0;i<i32(g.soap.z);i++){
    let level=f32(i);
    let cellSize=g.soap.w*4.46/(1.+level*.49);
    let x=p.x/cellSize+.71*level;
    let col=floor(x);
    let seed=hash(col+level*76.3);
    let y=(p.y+g.lensFilm.x*t*(.63+.71*seed))/cellSize+seed;
    let k=101.*col+floor(y)*17.+514.*level;
    let rnd=hash(k+1.);
    // Magnified film. Convert the screen radius to a physical radius
    // before applying the same pressure balance as the pool bubbles.
    let radius=cellSize*(.106+.133*hash(k+.2));
    let strain=bubbleStrain(.088*radius,.19*abs(g.lensFilm.x));
    let wobble=g.plasma.x*sin(t*(2.43-1.57*strain)+k);
    let axis=1.+strain*(.117+.147*wobble);
    let margin=.012+vec2f(axis,1./axis)*radius/cellSize;
    let center=clamp(vec2f(.28+.44*rnd+.082*wobble,.26+.48*hash(k+4.)),margin,1.-margin);
    let q=(fract(vec2f(x,y))-center)*cellSize/radius*vec2f(1./axis,axis);
    let d=dot(q,q);
    if(d>=1.){continue;}
    let mu=sqrt(max(0.,1.-d));
    let shell=.021+.72*pow(1.-mu,3.);
    let thickness=g.lensFilm.w*(1.+.14*sin(t*.72+5.*q.y+rnd*12.)+(.12+.22*strain)*q.y);
    let bands=.5+.5*cos(16.713*thickness*sqrt(.44+.56*mu*mu)/vec3f(.65,.55,.45));
    let normal=normalize(vec3f(q.x/axis,q.y*axis,mu));
    let lens=sampleHDR(uv-g.lensFilm.y*q*aspect*radius*(.82-.41*mu));
    let reflected=reflect(vec3f(0.,0.,-1.),normal);
    let world=ray(uv+.35*reflected.xy*aspect);
    let image=environment(world,.11);
    let sparkle=pow(sat(dot(normal,normalize(vec3f(-.44,-.57,.67)))),194.);
    let highlight=exp(-81.*abs(mu-.37))*(.48-.42*q.y)+2.75*sparkle;
    let bent=mix(c,lens,.61+.32*abs(g.lensFilm.y));
    let film=bent*(1.-shell)+g.lensFilm.z*bands*((.23+image)*shell+.05)+highlight;
    c=mix(c,film,g.soap.y*smoothstep(0.,2.4/(g.screen.y*radius),1.-d));
  }
  return c;
}
fn plasmaField(base:vec3f,p:vec2f,uv:vec2f,t:f32)->vec3f {
  let phase=t*g.plasma.w*6.283185;
  // Anchor the two fields at the spillway. Follow the bank profile with
  // scene depth, easing into a smooth projection over the distant sky.
  let depth=sampleZ(uv);
  let point=g.inv*vec4f(uv*vec2f(2.,-2.)+vec2f(-1.,1.),depth,1.);
  let world=point.xyz/point.w;
  let stage=vec2f(world.x+.72,3.31-world.y+.23*world.z);
  let distance=length(g.eye.xyz-world);
  let near=1.-smoothstep(19.,28.,distance);
  let pos=mix(p,stage*.068,.38*near);
  let v=6.283185*g.plasma.z*pos;
  let radius=6.283185*g.plasma.z*g.contours.y;
  let left=length(v-radius*vec2f(cos(phase*.61),.61*sin(phase*.79)));
  let right=length(v+radius*vec2f(cos(phase*.37),.61*sin(phase*.41)));
  let wave=.43*sin(left-phase)+.43*cos(right+phase)+.14*sin(.71*v.y+2.*cos(v.x*.19+phase));
  let quant=max(1.,g.contours.w);
  let ramp=.42*wave+.21*phase;
  let bands=select(ramp,round(quant*ramp)/quant,g.contours.w>0.);
  let ink=terminalInk(g.oscillo.x+6.283185*bands*g.oscillo.y);
  let gate=pow(sat(1.-abs(wave)),.41+8.*g.contours.x);
  let channel=smoothstep(1.91,5.87,abs(world.x+.72));
  let waterline=smoothstep(.0,1.8,world.y);
  let mask=mix(.84,.038+.78*channel,near)*(.28+.72*waterline);
  var layer=base;
  if(g.contours.z>0.){
    let bend=vec2f(sin(left),cos(right))*g.contours.z*(.007+.029*mask);
    layer=mix(base,sampleHDR(uv+bend),g.contours.z);
  }
  return layer+ink*gate*g.plasma.y*mask*(.46+.55*sat(luma(base)*2.9));
}

// Follow the actual depth of the rocks and water with a moving pool of
// light. The broad halo lags the sharp centre where the cone grazes a bank.
fn patrolLight(base:vec3f,uv:vec2f,t:f32)->vec3f{
  let position=g.inv*vec4f(uv*vec2f(2.,-2.)+vec2f(-1.,1.),sampleZ(uv),1.);
  let eye=vec3f(2.4,10.87,7.41);
  let aim=vec3f(-.7+6.1*cos(t*1.37),4.51+3.39*sin(t*1.85),-2.);
  let direction=normalize(aim-eye);
  let local=position.xyz/position.w-eye;
  let d=dot(local,direction);
  let radius=length(local-d*direction)/max(.01,.17*d);
  let range=smoothstep(0.,4.,d)*(1.-smoothstep(15.,25.,d));
  let spot=range*(1.-smoothstep(.78,1.,radius)+.32*exp(-radius*radius*.82));
  let light=vec3f(1.1,.87,.56)*spot;
  return mix(base,.52*base+light*(.083+base*2.16),g.saver.y);
}
`;var bt=`// Every tube is a sequence of world-space lines. Extrude each one in
// projected pixels, retaining the depth at both ends for the rocks, the
// appliances and their mirror pass. Clip at the waterline before projection.
struct TraceLine {
  @builtin(position) pos:vec4f,
  @location(0) @interpolate(linear) local:vec2f,
  @location(1) @interpolate(flat) ink:vec4f,
  @location(2) @interpolate(flat) shape:vec3f,
  @location(3) height:f32,
}
fn stroke(id:u32,startPoint:vec3f,endPoint:vec3f,rgb:vec3f,strength:f32,width:f32,halo:f32)->TraceLine{
  var a=startPoint;
  var b=endPoint;
  let waterline=poolStage();
  if(a.y<waterline&&b.y>=waterline){a=mix(a,b,(waterline-a.y)/(b.y-a.y));}
  if(b.y<waterline&&a.y>=waterline){b=mix(b,a,(waterline-b.y)/(a.y-b.y));}
  let start=clip(warp(a));
  let end=clip(warp(b));
  if(max(a.y,b.y)<waterline||min(start.w,end.w)<.09){
    return TraceLine(vec4f(0.,0.,-1.,1.),vec2f(0.),vec4f(0.),vec3f(0.),0.);
  }
  let uv=deskCorner(id);
  let delta=.5*g.screen.xy*(end.xy/end.w-start.xy/start.w);
  let size=length(delta);
  let tangent=delta/max(.0001,size);
  let normal=vec2f(-tangent.y,tangent.x);
  let px=max(.64,width*g.screen.y/1080.);
  let cap=.81+.5*px;
  let outward=(uv*2.-1.)*vec2f(cap,cap+3.2*px*halo);
  let local=vec2f(uv.x*size+outward.x,outward.y);
  let pos=mix(start,end,uv.x);
  let xy=pos.xy+2.*pos.w*(tangent*outward.x+normal*outward.y)/g.screen.xy;
  return TraceLine(vec4f(xy,pos.zw),local,vec4f(rgb,strength),vec3f(size,px,halo),mix(a.y,b.y,uv.x));
}
@fragment fn traceFS(v:TraceLine)->ZonePixel{
  let px=v.shape.y;
  let d=length(vec2f(v.local.x-clamp(v.local.x,0.,v.shape.x),v.local.y));
  let core=1.-smoothstep(max(0.,.5*px-.54),.5*px+.54,d);
  let glow=v.shape.z*.32*exp(-1.19*d/px);
  let alpha=sat((core+glow)*min(1.,v.ink.w));
  let color=(v.ink.rgb+.028+.084*core)*max(1.,v.ink.w);
  return gradeSample(vec4f(color/(1.-.91*g.desktop.x),alpha),
    Z_PROPS,v.height,0.,0.,v.pos.xy);
}
fn beamPoint(p:vec3f)->vec3f{
  let rotation=turnDish(g.oscillo.z*g.enamel.w*g.eye.w);
  return vec3f(-.7,3.41-10.*g.oscillo.w,.51)+vec3f(rotation*p.xy*g.saver.z,p.z);
}
fn rotatePair(a:vec2f,theta:f32)->vec2f {return turnDish(theta)*a;}
fn projectFour(i:u32,phase:f32)->vec3f {
  let bits=vec4u(i,i>>1u,i>>2u,i>>3u)&vec4u(1u);
  let q=vec4f(bits)*2.-1.;
  let xw=rotatePair(q.xw,phase*g.hyper.z);
  let yz=rotatePair(q.yz,phase*g.hyper.w);
  let wy=rotatePair(vec2f(xw.y,yz.x),phase*g.projection4.x);
  let xz=rotatePair(vec2f(xw.x,yz.y),g.projection4.z);
  let eye=g.projection4.y;
  let scale=g.hyper.y*eye/max(.38,eye-wy.x);
  return vec3f(xz.x,wy.y,xz.y)*scale*11.;
}
@vertex fn hyperVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->TraceLine{
  let t=g.eye.w*g.enamel.w;
  // Choose the eight edges parallel to each of four axes.
  let axis=i/8u;
  let bit=1u<<axis;
  let k=i%8u;
  let corner=(k&(bit-1u))|((k>>axis)<<(axis+1u));
  let p=projectFour(corner,t*2.*PI);
  let q=projectFour(corner|bit,t*2.*PI);
  let color=terminalInk(g.oscillo.x+(f32(axis)*1.57+t*.4)*g.oscillo.y);
  let power=g.hyper.x*select(1.,1.-g.crtVideo.x,g.crt.x>0.)*clamp(.83+.06*(p.z+q.z),.33,1.71);
  return stroke(id,beamPoint(p),beamPoint(q),color,power,g.projection4.w,g.soap.x);
}

fn portal(angle:f32,depth:f32)->vec3f{
  let radius=3.84+depth*2.26;
  let a=angle+g.tunnel.w*(depth-.5)*3.21;
  return beamPoint(vec3f(radius*cos(a),radius*sin(a),9.6*depth-1.46));
}
fn portalColor(t:f32,depth:f32)->vec3f{
  return terminalInk(g.oscillo.x+g.oscillo.y*(.49*t+depth*5.91));
}
@vertex fn ringVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->TraceLine{
  let t=g.eye.w*g.enamel.w;
  let depth=fract((f32(i)+t*2.93)/g.tunnel.y);
  let fade=smoothstep(0.,.09,depth)*(1.-smoothstep(.83,1.,depth));
  let angle=2.*PI/112.;
  let a=f32(id/6u)*angle;
  let strength=g.tunnel.x*(.72+depth)*fade;
  return stroke(id,portal(a,depth),portal(a+angle,depth),portalColor(t,depth),strength,1.67+2.56*depth,1.52);
}
@vertex fn spokeVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->TraceLine{
  let t=g.eye.w*g.enamel.w;
  let angle=2.*PI*f32(i)/g.tunnel.z+t*.21;
  let d=f32(id/6u)/48.;
  let fade=1.-smoothstep(.7,1.,d);
  let strength=.67*g.tunnel.x*fade;
  return stroke(id,portal(angle,d),portal(angle,d+1./48.),portalColor(t,d),strength,1.36+2.*d,1.23);
}
fn ribbonPoint(x:f32,phase:f32)->vec3f{
  let y=2.21*sin(.57*x+1.16*phase)+.93*sin(1.09*x-phase*2.06)+.56*cos(1.5*x+phase);
  return beamPoint(vec3f(x,y,1.54+1.12*cos(phase+x*.45)));
}
@vertex fn ribbonVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->TraceLine{
  let t=g.eye.w*g.enamel.w;
  let trail=f32(i)/g.ribbons.y;
  let phase=t*1.31-trail*g.ribbons.z*4.;
  let x=(f32(id/6u)-96.)*.16;
  let tint=terminalInk(g.oscillo.x+g.oscillo.y*(.58*t+trail*6.+x*.21));
  let fade=(1.-.72*trail)*smoothstep(1.08,3.83,abs(x));
  return stroke(id,ribbonPoint(x,phase),ribbonPoint(x+.16,phase),tint,g.ribbons.x*fade,3.18*g.ribbons.w,1.17);
}
fn rosePoint(angle:f32,t:f32,lane:f32)->vec3f{
  let arch=cos(g.saver.x*angle+t*.74+lane*.16);
  let bend=sin(3.*(t*1.71+angle)-lane*.32);
  let radius=4.35+1.65*arch+.57*bend;
  return beamPoint(vec3f(radius*cos(angle),radius*sin(angle),.72+1.04*bend-.98*arch));
}
@vertex fn roseVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->TraceLine{
  let t=g.eye.w*g.enamel.w;
  let lane=f32(i);
  let step=2.*PI/384.;
  let a=f32(id/6u)*step;
  let tint=terminalInk(g.oscillo.x+g.oscillo.y*(lane*.57+a+t*1.71));
  return stroke(id,rosePoint(a,t,lane),rosePoint(a+step,t,lane),tint,g.desktop.w*(1.41-.1*lane),2.16,1.06);
}
@vertex fn starVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->TraceLine{
  let key=f32(i)+13.;
  let t=g.eye.w*g.enamel.w;
  let theta=hash(key)*2.*PI;
  let speed=.14+.29*hash(key+7.);
  let phase=fract(hash(key+11.)+t*speed);
  let star=hash(key+.5);
  let radial=vec2f(cos(theta),sin(theta))*(2.67+10.42*hash(key+.72));
  let p=vec3f(radial,phase*18.-8.);
  let trail=(.19+.93*star*star)*(.27+speed*2.3);
  let bright=smoothstep(.03,.31,phase)*(1.-smoothstep(.8,1.,phase));
  let color=mix(vec3f(.24,.63,1.54),vec3f(1.55,1.18,.91),hash(key+1.41));
  return stroke(id,beamPoint(p),beamPoint(p-vec3f(0.,0.,trail)),color,g.desktop.y*bright*(.27+star*1.73),.64+star*1.17,.53);
}
`;var kt=`// A visible fluorescent practical follows the same finite line as the
// beam. The two ceramic end caps extend beyond the active phosphor.
struct TubeVertex{
 @builtin(position) pos:vec4f,
 @location(0) p:vec3f,@location(1) n:vec3f,
 @location(2) @interpolate(flat) data:vec3f,
 @location(3) local:f32,
}
@vertex fn practicalVS(@builtin(instance_index) j:u32,@builtin(vertex_index) id:u32)->TubeVertex{
 let lamp=g.lamps[3u*j];
 let segment=g.lampAxis[j];
 let size=length(segment.xyz);
 if(size<.001||segment.w<.001){
   return TubeVertex(vec4f(0.,0.,-1.,1.),vec3f(0.),vec3f(0.),vec3f(0.),0.);
 }
 let normal=g.lamps[3u*j+1u].xyz;
 let axis=segment.xyz/size;
 let tangent=cross(axis,normal);
 let k=id%6u;
 let facet=(id/6u)%12u;
 let span=id/72u;
 let ring=span+select(0u,1u,k==1u||k==2u||k==4u);
 let angle=2.*PI*f32(facet+select(0u,1u,k==2u||k==4u||k==5u))/12.;
 let tube=cos(angle)*normal+sin(angle)*tangent;
 let r=min(.45*size,.009+.021*sqrt(g.lamps[3u*j+2u].z));
 let radius=array<f32,8>(0.,1.18,1.18,1.,1.,1.18,1.18,0.)[ring];
 let x=array<f32,8>(-2.,-2.,-.26,0.,0.,.26,2.,2.)[ring];
 let signX=select(-1.,1.,ring>3u);
 let p=lamp.xyz+segment.xyz*signX+(axis*x+tube*radius)*r;
 let n=select(tube,axis*signX,span==0u||span==6u);
 return TubeVertex(clip(warp(p)),p,n,vec3f(f32(j),f32(span),size),signX);
}
@fragment fn practicalFS(v:TubeVertex)->ZonePixel{
 if(g.detail.z>0.&&v.p.y<poolStage()){discard;}
 let j=u32(v.data.x);
 let power=g.lamps[j*3u].w;
 let hue=g.lampWhite[j];
 let n=normalize(v.n);
 let view=normalize(scenePoint(g.eye.xyz)-v.p);
 let d=abs(v.local);
 let tips=smoothstep(.68,1.,d);
 let porcelain=vec3f(.31,.29,.25);
 let strength=g.lampAxis[j].w*sqrt(max(0.,power)/(1.+v.data.z));
 var color=porcelain*(.34*skyTint()+.26*lightColor()*sat(dot(n,g.sun.xyz)))+
    environment(reflect(-view,n),.23)*.111;
 if(v.data.y==3.){
   let edge=.74+.26*sat(dot(n,view));
   let filament=vec3f(.9,.19,.038)*hue.w*tips;
   color=(.034+hue.rgb*edge*(1.-g.tubeBody.x*tips*.82))*strength+filament;
 }else if(v.data.y==2.||v.data.y==4.){color*=.15;}
 return gradeSample(vec4f(atmospheric(v.p,color),105.+v.data.x),Z_PROPS,v.p.y,gradeRain(v.p.y),0.,v.pos.xy);
}
`;var zt=`// Project the sixteen corners once per faceplate vertex. Each fragment
// receives four corresponding squares and their eight pairs of connectors.
// This keeps the hot loop free of matrix work and dynamic array indexing.
struct MonitorVertex {
 @builtin(position) pos:vec4f,
 @location(0) p:vec3f,
 @location(1) n:vec3f,
 @location(2) local:vec3f,
 @location(3) @interpolate(flat) kind:vec3f,
 @location(4) @interpolate(flat) a:vec4f,
 @location(5) @interpolate(flat) b:vec4f,
 @location(6) @interpolate(flat) c:vec4f,
 @location(7) @interpolate(flat) d:vec4f,
 @location(8) @interpolate(flat) e:vec4f,
 @location(9) @interpolate(flat) f:vec4f,
 @location(10) @interpolate(flat) h:vec4f,
 @location(11) @interpolate(flat) k:vec4f,
}
fn crtPair(i:u32,t:f32)->vec4f{
 let a=projectFour(i,t);
 let b=projectFour(i|1u,t);
 return vec4f(a.xy/max(5.6,6.03-.084*a.z),b.xy/max(5.6,6.03-.084*b.z));
}

@vertex fn monitorVS(@location(0) point:vec3f,@location(1) normal:vec3f,@location(2) part:vec2f,
 @builtin(instance_index) index:u32)->MonitorVertex{
 var out:MonitorVertex;
 let i=f32(index);
 let tv=crtReceiver(i);
 let w=g.crt.y;
 let t=(g.eye.w*g.enamel.w-i*g.crtVideo.y);
 var p=point;
 var n=normal;
 if(part.x==2.){
   let uv=(p.xy-vec2f(0.,.44))/vec2f(.428,.308);
   let amount=.048*g.crtStand.w;
   let shape=1.-uv*uv;
   p.z+=amount*shape.x*shape.y;
   n=normalize(vec3f(2.*amount*uv*shape.yx/vec2f(.428,.308),1.));
   if(g.crtScope.x<1.&&g.crtVideo.x*g.hyper.x>0.){
     let phase=t*2.*PI;
     out.a=crtPair(0u,phase); out.b=crtPair(2u,phase);
     out.c=crtPair(4u,phase); out.d=crtPair(6u,phase);
     out.e=crtPair(8u,phase); out.f=crtPair(10u,phase);
     out.h=crtPair(12u,phase); out.k=crtPair(14u,phase);
   }
 }
 let yaw=webTurn(tv.yaw);
 let xz=tv.origin.xz+w*(yaw*p.xz);
 var height=tv.origin.y+w*p.y;
 if(part.y>0.){
   height=tv.origin.y+(tv.origin.y+.51)*p.y;
   if(tv.row>0.){
     out.pos=vec4f(0.,0.,-1.,1.);
     return out;
   }
 }
 let facing=yaw*n.xz;
 out.n=vec3f(facing.x,n.y,facing.y);
 out.p=vec3f(xz.x,height,xz.y);
 out.local=point;
 out.kind=vec3f(part.x,i,t);
 out.pos=clip(warp(out.p));
 return out;
}
fn crtDistance(p:vec2f,a:vec2f,b:vec2f)->f32{
 let line=b-a;
 let offset=p-a;
 let gap=offset-line*sat(dot(offset,line)/max(1e-10,dot(line,line)));
 return dot(gap,gap);
}
fn crtSide(p:vec2f,a:vec4f,b:vec4f)->f32{
 return min(crtDistance(p,a.xy,b.xy),crtDistance(p,a.zw,b.zw));
}
fn crtQuad(p:vec2f,a:vec4f,b:vec4f)->vec2f{
 return vec2f(min(crtDistance(p,a.xy,a.zw),crtDistance(p,b.xy,b.zw)),crtSide(p,a,b));
}
fn crtCross(p:vec2f,a:vec4f,b:vec4f,c:vec4f,d:vec4f)->f32{
 return min(crtSide(p,a,c),crtSide(p,b,d));
}

fn crtImage(v:MonitorVertex,px:f32)->vec3f{
 let i=v.kind.y;
 let t=v.kind.z;
 let uv=(v.local.xy-vec2f(0.,.44))/.308;
 let raster=uv.y*.5*g.crtRaster.x;
 let roll=uv.y*.5+t*g.crtRaster.w;
 let sync=sin(2.*PI*roll);
 let shear=smoothstep(.71,.99,sync)*sin(2.*PI*roll*6.);
 let gate=1.-.25*g.crtRaster.z*50.*sync;
 let p=uv+vec2f(g.crtRaster.z*shear,0.);
 let beam=g.oscillo.x+g.crtVideo.w*i;
 let hue=terminalInk(beam);
 var color=.024*hue;
 let sigma=.00575*g.projection4.w;
 let halo=g.soap.x;
 let aa=sqrt(px*px*.39+sigma*sigma);
 let gain=sat(sigma/aa);
 if(g.crtScope.x<1.&&g.crtVideo.x*g.hyper.x>0.){
   let xy=min(min(crtQuad(p,v.a,v.b),crtQuad(p,v.c,v.d)),min(crtQuad(p,v.e,v.f),crtQuad(p,v.h,v.k)));
   let z=min(crtCross(p,v.a,v.b,v.c,v.d),crtCross(p,v.e,v.f,v.h,v.k));
   let w=min(crtCross(p,v.a,v.b,v.e,v.f),crtCross(p,v.c,v.d,v.h,v.k));
   let d=sqrt(vec4f(xy,z,w))/aa;
   let ink=exp(-d*d)+.092*halo*exp(-.39*d);
   let shift=g.oscillo.y*1.57;
   let frame=hue*ink.x+terminalInk(beam+shift)*ink.y+
      terminalInk(beam+2.*shift)*ink.z+terminalInk(beam+3.*shift)*ink.w;
   color+=frame*gain*g.hyper.x*g.crtVideo.x*(1.-g.crtScope.x);
 }
 if(g.crtScope.x>0.){
   // Screen-space slopes convert vertical error to a perpendicular
   // distance. A low-pass fade suppresses unresolved, tightly packed cycles.
   let omega=PI*.719*g.crtScope.y*vec2f(1.,g.crtScope.z);
   let phase=omega*p.x-2.*t*vec2f(1.,g.crtScope.z-.038)+vec2f(0.,1.21);
   let amplitude=g.crtScope.w*vec2f(1.,.74);
   let slope=omega*cos(phase)*amplitude;
   let h=(p.y-amplitude*sin(phase))*inverseSqrt(1.+slope*slope)/aa;
   let band=1.-smoothstep(vec2f(1.),vec2f(3.1),omega*px);
   let lines=(exp(-h*h)+.14*halo*exp(-.39*abs(h)))*band;
   color+=g.crtScope.x*gain*(1.74*lines.x*hue+1.13*lines.y*terminalInk(beam+1.9));
 }
 let mask=1.-smoothstep(.18,.49,px*g.crtRaster.x*.5);
 let sweep=1.-.5*g.crtRaster.y*mask*(1.-cos(2.*PI*raster));
 let vignette=1.-.27*dot(uv*vec2f(.72,1.),uv*vec2f(.72,1.));
 return color*g.crtVideo.z*gate*sweep*vignette;
}

@fragment fn monitorFS(v:MonitorVertex)->ZonePixel{
 let kind=v.kind.x;
 let size=max(length(dpdx(v.local.xy)),length(dpdy(v.local.xy)))*g.sampling.x;
 let view=normalize(scenePoint(g.eye.xyz)-v.p);
 let n=normalize(v.n);
 let face=kind==2.;
 let shell=mix(vec3f(.028,.036,.042),vec3f(.66,.612,.506),g.crtStand.z);
 var pigment=array<vec3f,8>(shell,shell*.25,vec3f(.019,.028,.036),vec3f(.22,.238,.268),vec3f(.012),
     vec3f(.63,.32,.081),vec3f(.09,.02,.001),vec3f(.24,.231,.212))[u32(kind)];
 if(kind==7.){
   let wet=1.-smoothstep(.021,.21,v.p.y);
   let sand=hash(dot(floor(v.p*46.),vec3f(81.,3.,121.)));
   pigment*=(1.-.71*wet)*(.74+.35*mix(sand,.5,smoothstep(.01,.047,size)));
 }
 let sun=lightColor()*shadow(v.p+n*.011);
 let rough=select(.42,.17,face||kind==3.);
 let gloss=select(.044,.19,kind==3.);
 var lit=pigment*(skyTint()*.44+sun*sat(dot(n,g.sun.xyz))*.53);
 lit+=sun*ggx(n,view,rough,gloss)*.65+
   environment(reflect(-view,n),rough)*schlick(gloss,sat(dot(n,view)))*.6;
 lit+=rig(v.p,n,view,pigment,rough)+fireLight(v.p,n,view,pigment,rough);
 if(face){
   lit+=crtImage(v,max(.0002,size/.308));
 }else if(kind==6.){
   lit+=g.crtVideo.z*vec3f(2.38,.154,.023);
 }else if(kind==1.||kind==3.){
   let d=length((v.local.xy-vec2f(0.,.44))*vec2f(.7,1.));
   lit+=receiverInk(v.kind.y)*g.crtVideo.z*.018*(1.-smoothstep(.24,.51,d))*sat(v.local.z*3.);
 }
 if(g.detail.z>0.&&v.p.y<poolStage()){discard;}
 return gradeSample(vec4f(atmospheric(v.p,lit),104.),Z_PROPS,v.p.y,gradeRain(v.p.y),0.,v.pos.xy);
}
`;var St=`// The sky, pool reflection and specular surfaces share this angular model.
// Globe coordinates are in radii, with +z toward the observer. The spin
// and pole controls use the same convention as the mapped planets.
fn globeRotate(n:vec3f,spin:f32)->vec3f {
  let s=sin(spin);
  let c=cos(spin);
  return vec3f(n.x*c+n.z*s,n.y,n.z*c-n.x*s);
}
fn globePoint(n:vec3f)->vec3f {
  let s=sin(g.globe.w);
  let c=cos(g.globe.w);
  return globeRotate(vec3f(n.x,n.y*c+n.z*s,n.z*c-n.y*s),g.orbit.x+g.globe.z);
}

// Interpolate adjacent slices of the shared RGBA noise texture. Sampling
// the sphere in 3D keeps even a fast wind seamless at the poles and date line.
fn globeNoise(p:vec3f)->vec3f {
  let layer=floor(p.z);
  let f=fract(p);
  let w=f*f*(3.-2.*f);
  let tile=vec2f(67.,151.);
  let uv=floor(p.xy)+w.xy+.5+layer*tile;
  return mix(textureSampleLevel(grain,linear,uv/512.,0.).rgb,
             textureSampleLevel(grain,linear,(uv+tile)/512.,0.).rgb,w.z);
}
fn globeTurbulence(coord:vec3f)->vec3f {
  var p=coord;
  var field=vec3f(0.);
  var weight=.52;
  for(var i=0;i<5;i++){
    field+=weight*globeNoise(p);
    p=p.yzx*2.07+vec3f(14.1,18.6,8.2);
    weight*=.49;
  }
  return field;
}

// Mercury. Blend the impact relief over three projections. Bright radial
// streaks lead back to two younger impact sites fixed in surface coordinates.
fn mercuryRays(p:vec3f,rim:f32)->f32 {
  let d=max(.0001,length(p));
  let rays=pow(noise(p.xy*19./d+rim),3.);
  return (.16+5.7*rays)*exp(-d*6.8)+.64*exp(-abs(d-.043)*160.);
}
fn mercuryRock(p:vec3f,sun:vec3f,detail:f32)->vec3f {
  let terrain=globeTurbulence(p*3.7);
  let dust=globeTurbulence(p*34.+1.86*terrain);
  let lava=smoothstep(.37,.64,.36*terrain.r+.44*terrain.b+.2*dust.g);
  let plain=mix(vec3f(.18,.174,.163),vec3f(.59,.49,.37),lava);
  var relief=.72*terrain.g+.71*dust.r+.43*dust.b;
  if(detail>0.){
    let side=sun-p*dot(p,sun);
    var weights=p*p;
    weights*=weights;
    weights/=dot(weights,vec3f(1.));
    var scale=2.9;
    for(var i=0;i<3;i++){
      let q=p*scale+vec3f(75.2,11.33,37.9);
      let bowls=vec3f(lunarBowl(q.yz,side.yz),lunarBowl(q.xz,side.xz),lunarBowl(q.xy,side.xy));
      relief+=detail*1.26*dot(weights,bowls)*g.celestial.z;
      scale*=2.74;
    }
    let rays=mercuryRays(p-normalize(vec3f(.15,.47,1.)),dust.r)
            +.51*mercuryRays(p-normalize(vec3f(-.32,-.53,1.)),dust.b);
    relief+=detail*(rays+.42*(globeNoise(p*195.).x-.5));
  }
  return plain*max(.06,relief);
}

// Venus has a continuous cloud deck. The latitude-dependent shear draws
// long, dark streaks through it. The giants have successively cooler belts.
fn globeGases(p:vec3f,kind:f32,detail:f32)->vec3f {
  let y=p.y;
  if(kind==9.){
    // Swept cloud filaments converge into a broad Y near the equator.
    // The pale polar hoods are more nearly uniform.
    let front=globeRotate(p,1.63*abs(y)+.12*sin(7.6*y));
    let curl=globeTurbulence(front*2.84);
    let streak=globeTurbulence(front*vec3f(3.,17.,3.)+curl*2.24);
    let chevron=exp(-abs(front.x-.52+.16*(streak.g-.5))*7.)*sat(front.z);
    let cream=smoothstep(.18,.76,streak.r*.57+curl.g*.43-.24*chevron);
    let deck=mix(vec3f(.46,.259,.088),vec3f(1.13,.94,.68),cream)*(.86+.24*streak.b);
    return mix(deck,vec3f(1.04,.91,.71),.84*smoothstep(.57,.95,abs(y)));
  }
  let wave=globeNoise(p*6.);
  let v=y+.019*(wave.y-.5)+.006*sin(42.*y+wave.x*4.);
  let jets=noise(vec2f(v*17.,23.1));
  let zone=.62*jets+.38*noise(vec2f(v*48.,17.2));
  let fine=detail*(noise(vec2f(v*112.,14.7))-.5);
  if(kind==10.){
    let temperate=mix(vec3f(1.,.79,.53),vec3f(.57,.404,.252),smoothstep(.04,.75,abs(y)));
    let bands=temperate*(.67+zone*.58+.16*fine);
    return mix(bands,vec3f(.19,.23,.29),smoothstep(.58,1.,abs(y))*.79);
  }
  if(kind==11.){
    let cap=smoothstep(.47,.84,y+.016*wave.x);
    let blue=mix(vec3f(.039,.36,.46),vec3f(.27,.82,.84),zone*.46+.16);
    return mix(blue,vec3f(.64,.87,.86),cap*.92)*(.94+.1*wave.y+.036*fine);
  }
  let sea=mix(vec3f(.016,.082,.276),vec3f(.056,.35,.65),zone);
  return sea*(.86+wave.z*.21+.14*fine+.2*cos(7.*y));
}

// Rotate the sampling point around an axis fixed to the spinning globe.
// The angle decays away from the eye so the outer filaments join the
// surrounding belts continuously.
fn globeClouds(p:vec3f,source:vec3f,light:vec3f,detail:f32)->vec3f {
  let setting=g.worldCloud;
  let bands=g.worldStorm.x;
  let wind=g.eye.w*setting.w;
  var samplePoint=p;
  var eye=0.;
  var wall=0.;
  if(g.worldStorm.y>0.){
    let lon=g.worldStorm.z;
    let lat=g.worldStorm.w;
    let axis=vec3f(sin(lon)*cos(lat),sin(lat),cos(lon)*cos(lat));
    let along=dot(axis,p);
    let north=vec3f(-sin(lon)*sin(lat),cos(lat),-cos(lon)*sin(lat));
    let vertical=dot(p,north);
    let radius=max(.001,2.*sin(.5*g.worldStorm.y));
    let shear=globeNoise(p*12.);
    let r=length(vec2f(distance(p,axis),1.26*vertical))*(.9+.2*shear.x)/radius;
    let twist=sign(lat+.0001)*(3.85*exp(-r*r*.84)+.72*sin(wind*2.)*exp(-r*r*.8));
    let center=axis*along;
    samplePoint=center+(p-center)*cos(twist)+cross(axis,p)*sin(twist);
    eye=1.-smoothstep(.28,.91,r);
    wall=(.31+.7*shear.y)*exp(-abs(r-.91)*5.);
  }
  let drift=wind+.062*bands*sin(samplePoint.y*18.+wind*2.1);
  let field=globeRotate(samplePoint,drift)/setting.z;
  let curl=globeTurbulence(field*4.43);
  let offset=(curl-.5)*vec3f(1.86,1.37,1.86);
  let streaks=globeTurbulence(field*vec3f(9.,10.+23.*bands,9.)+offset);
  let billow=mix(curl.g,.28*curl.g+.72*streaks.r,detail);
  let vapor=smoothstep(.78-.53*setting.x,1.02-.53*setting.x,billow+.14*wall);
  let opacity=sat(1.9*setting.x)*vapor;
  let shadow=sat(.88+1.6*(billow-.56)+.29*(streaks.b-.5));
  let tops=(.56+.59*veilColor(setting.y))*light*(.43+.87*shadow);
  let deck=mix(source,tops,opacity*(1.-eye));
  return deck*(1.-eye*sat(setting.x*2.)*.78);
}

// A smooth integral over the pixel footprint preserves the area of a
// division narrower than a pixel. Drawing each hard boundary separately
// makes the gaps and shadows flash as they pass through the pixel grid.
fn ringBand(t:f32,start:f32,end:f32,w:f32)->f32 {
  return smoothstep(start-w,start+w,t)-smoothstep(end-w,end+w,t);
}
fn ringDensity(radius:f32,pixel:f32)->f32 {
  let t=(radius-1.14)/g.worldRings.y;
  let w=clamp(.78*pixel/g.worldRings.y,.001,.42);
  if(t < -w || t > 1.08+w){return 0.;}
  // The upright Uranian rings are slender, separated strands.
  if(g.planet.w==11.){
    let width=w+.008;
    return .63*ringBand(t,.31,.33,width)+.42*ringBand(t,.48,.50,width)
          +.49*ringBand(t,.55,.57,width)+.51*ringBand(t,.84,.86,width)
          +.92*ringBand(t,.914,.946,width);
  }
  // C, B, the Cassini Division, A and the faint F ring. Suppress
  // frequencies the local view cannot resolve, including in reflections.
  let fine=1.-smoothstep(.0015,.008,w);
  let wide=1.-smoothstep(.009,.042,w);
  let grainB=wide*(noise(vec2f(t*26.,71.4))-.5);
  let grainA=fine*(noise(vec2f(t*126.,41.61))-.5);
  let belts=.94+.32*grainB+.48*grainA;
  let c=.19*ringBand(t,.09,.35,w+.026);
  let b=.93*ringBand(t,.35,.70,w+.006);
  let a=.73*ringBand(t,.768,1.,w)-.39*ringBand(t,.913,.923,w);
  return sat((c+b+a)*belts+.38*ringBand(t,1.035,1.045,w+.003));
}

// The ring plane and the globe share a tilted coordinate frame. The
// ellipsoid becomes a unit sphere by stretching just its polar axis.
fn worldStretch(p:vec3f,pole:vec3f,stretch:f32)->vec3f {
  return p+pole*(stretch*dot(p,pole));
}
fn ringShadow(p:vec3f,n:vec3f,sun:vec3f,pole:vec3f,px:f32)->f32 {
  let height=dot(pole,sun);
  if(abs(height)<.0001){return 1.;}
  let t=-dot(p,pole)/height;
  if(t<=0.){return 1.;}
  let hit=p+t*sun;
  let radius=length(hit);
  // Differentiate the projected radial coordinate on the curved
  // surface. A grazing sun can compress many rings into one pixel.
  let radial=hit/max(radius,.001);
  let gradient=radial-pole*(dot(radial,sun)/height);
  let slope=gradient.xy-n.xy*gradient.z/max(.05,n.z);
  let width=px*length(slope);
  let weight=smoothstep(.0001,max(.002,px),abs(height));
  let depth=ringDensity(radius,width)*weight;
  return 1.-.89*g.orbit.y*g.worldRings.w*depth;
}
fn globeRay(local:mat3x3f,dir:vec3f)->vec3f {
  // +z in the projection points away from us, +z on the face toward us.
  let ray=local*dir;
  return vec3f(ray.xy,-ray.z);
}
fn ringExposure(start:vec3f,sun:vec3f,axis:vec3f,pole:vec3f,stretch:f32,width:f32)->f32 {
  // Shadow rays intersect the same ellipsoid as the cloud tops.
  let ray=normalize(worldStretch(sun,pole,stretch));
  let clearance=length(start-min(0.,dot(start,ray))*ray);
  let edge=.009+.64*min(.12,width);
  let shade=1.-.94*g.worldRings.w*(1.-smoothstep(1.-edge,1.+edge,clearance));
  return (.49+.81*abs(dot(axis,sun)))*shade;
}
fn ringSystem(q:vec2f,sun:vec3f,pole:vec3f,stretch:f32,coverage:f32,px:f32,source:vec3f,local:mat3x3f)->vec3f {
  let axis=vec3f(0.,cos(g.worldRings.x),sin(g.worldRings.x));
  if(abs(axis.z)<.001){return source;}
  let point=vec3f(q,-q.y*axis.y/axis.z);
  let visible=select(1.,1.-coverage,point.z<0.);
  if(visible<=0.){return source;}
  let radius=length(point);
  let width=px*length(vec2f(q.x,q.y/(axis.z*axis.z)))/max(.01,radius);
  let depth=ringDensity(radius,width);
  if(depth<=0.){return source;}
  let start=worldStretch(point,pole,stretch);
  var lit=vec3f(ringExposure(start,sun,axis,pole,stretch,width));
  if(g.orrery.x>0.&&g.stars[2].z+g.stars[5].z>0.){
    for(var i=0u;i<6u;i+=3u){
      let power=g.stars[i+2u].z;
      if(power<=0.){continue;}
      let beam=globeRay(local,g.stars[i].xyz);
      lit+=g.stars[i+1u].rgb*(.76*power)*ringExposure(start,beam,axis,pole,stretch,width);
    }
  }
  let tint=.41+.48*veilColor(g.worldRings.z);
  let albedo=tint*lit*(.56+.44*depth)*g.worldLight.x;
  return mix(source,albedo,visible*depth*g.orbit.y*smoothstep(.001,.031,abs(axis.z)));
}

fn globeUV(p:vec3f)->vec2f {
  let z=select(p.z,.000001,abs(p.x)+abs(p.z)<.000001);
  return vec2f(fract(.5+atan2(p.x,z)/(2.*PI)),.5-asin(clamp(p.y,-1.,1.))/PI);
}
fn mappedWorld(geo:vec3f,kind:f32,pixel:f32)->vec3f {
  let uv=globeUV(geo);
  let lod=clamp(log2(652.*pixel),0.,5.);
  let west=select(21,19,kind==6.);
  let hemisphere=i32(uv.x*2.);
  let ready=(u32(g.materials.x)&(3u<<u32(west)))==(3u<<u32(west));
  // Each hemisphere occupies its own repeating atlas layer. Neighbouring
  // layers share a meridian, so blend their last footprint as it turns.
  let edge=exp2(max(lod,select(3.,0.,ready)))/2048.;
  let cap=select(edge,.062,kind==6.);
  let u=fract(2.*uv.x);
  let coord=vec2f(clamp(u,edge,1.-edge),clamp(uv.y,cap,1.-cap));
  var texel=material(coord,west+hemisphere,lod).rgb;
  let seam=min(u,1.-u);
  if(seam<edge){
    let next=material(vec2f(1.-coord.x,coord.y),west+1-hemisphere,lod).rgb;
    texel=mix(next,texel,.5+.5*seam/edge);
  }
  return pow(texel,vec3f(2.2));
}

fn earthWeather(uv:vec2f,lod:f32)->f32 {
  let cloud=vec2f(fract(uv.x+g.eye.w*.00061),clamp(uv.y*.5,.008,.492));
  return material(cloud,23,lod).r;
}
fn earthFace(geo:vec3f,n:vec3f,sun:vec3f,lighting:vec3f,shade:vec3f,pixel:f32)->vec3f {
  // Blue Marble surface, MODIS weather and VIIRS emission. Cloud
  // shadows run along the local solar tangent, including at high tilt.
  let uv=globeUV(geo);
  let lod=clamp(log2(326.*pixel),0.,4.6);
  let ground=material(vec2f(uv.x,clamp(uv.y,.008,.992)),12,lod).rgb;
  let ocean=smoothstep(.022,.108,ground.b-ground.r);
  let water=vec3f(.003,.018,.052)+ground.b*vec3f(.007,.047,.24);
  let albedo=mix(pow(ground,vec3f(1.94)),water,ocean);
  let incidence=dot(n,sun);
  let mask=earthWeather(uv,lod);
  let cover=1.-exp(-pow(mask,1.18)*g.globe.y*3.75);
  let shift=globePoint(sun-n*incidence)*(.004/max(.15,incidence));
  let shadow=earthWeather(globeUV(normalize(geo+shift)),lod+.32);
  // Reflect sunlight in a small patch of rough ocean. At new phase
  // the half-vector can vanish, so keep the normalization bounded.
  let halfVector=sun+vec3f(0.,0.,1.);
  let highlight=sat(dot(n,halfVector)/max(.0001,length(halfVector)));
  let glitter=(.29*pow(highlight,46.)+1.32*pow(highlight,205.))*ocean;
  let surface=(albedo+vec3f(1.,.94,.81)*glitter)*exp(-shadow*g.globe.y*2.4);
  let path=pow(sat(1.-n.z),1.75);
  let scatter=vec3f(.044,.16,.38)*(.103+path);
  let clouds=vec3f(.89,.94,1.)*(.5+.69*mask);
  let daylight=mix(surface,clouds,cover)+scatter;
  let lights=material(vec2f(uv.x,.5+clamp(uv.y,.02,.98)*.5),23,lod).r;
  let night=(1.-smoothstep(-.2,-.02,incidence))*(1.-.93*cover);
  let cities=pow(lights,1.47)*vec3f(1.59,.76,.24)*night*g.worldShape.z;
  let sunset=exp(-abs(incidence+.026)*21.);
  let dusk=vec3f(.31,.082,.012)*sunset*(.041+cover);
  return daylight*lighting+(dusk+cities)*shade;
}

// Curved fracture families cross a shell of clean and stained ice.
// Distances live on the globe, so turning the pole never opens a seam.
// Filter the trough and its two raised shoulders as they merge into
// one fine line in the water or at a grazing angle near the limb.
fn iceShell(p:vec3f,pixel:f32,detail:f32)->vec3f {
  let field=globeTurbulence(p*2.16);
  let floe=globeTurbulence(p*8.52+1.36*field);
  let q=p+.18*(field-.5)+.034*(floe-.5);
  let old=abs(vec3f(
    dot(q,vec3f(.31,.87,-.38))-.14,
    dot(q,vec3f(.82,-.27,.50))+.19,
    dot(q,vec3f(.69,.61,.39))-.53));
  let young=abs(vec3f(
    dot(q,vec3f(-.12,.78,.61))+.03,
    dot(q,vec3f(.39,-.11,.91))-.58,
    dot(q,vec3f(.84,.52,.15))+.32));
  let d=min(min(old.x,old.y),old.z);
  let gap=min(min(young.x,young.y),young.z);
  let sheet=smoothstep(.21,.74,field.y+.64*(floe.x-.5));
  var ice=mix(vec3f(.042,.19,.32),vec3f(.75,.91,.96),sheet);
  let stain=exp(-d*29.)*smoothstep(.21,.68,field.x);
  ice=mix(ice,vec3f(.49,.165,.079),stain*.85);
  let width=.005+.011*floe.g;
  let footprint=length(vec2f(width,.62*pixel));
  let crack=min(d,1.7*gap)/footprint;
  let trough=exp(-crack*crack)*(width/footprint);
  let shoulder=exp(-3.*(crack-1.8)*(crack-1.8))*detail;
  return ice*(.81+.32*floe.b-.67*trough)+vec3f(.24,.31,.32)*shoulder;
}

// Fictional worlds share the same disc, atmosphere and shadow model.
fn imaginedWorld(n:vec3f,sun:vec3f,kind:f32,pixel:f32)->vec3f {
  let z=select(n.z,.000001,abs(n.x)+abs(n.z)<.000001);
  let map=vec2f(atan2(n.x,z)+g.orbit.x,asin(clamp(n.y,-1.,1.)));
  if(kind==2.){return vec3f(.072,.027,.014)+magma(map*2.)*.41;}
  if(kind==4.){
    let soil=lunarSoil(n,sun,pixel,g.celestial.z);
    return vec3f(.8,.76,.67)*soil;
  }
  let cloud=fbm(map*vec2f(8.,13.)+fbm(map*5.)*2.8);
  let eddy=fbm(map*vec2f(3.,34.)+cloud*3.);
  if(kind==1.){
    let land=mix(vec3f(.009,.077,.22),vec3f(.13,.22,.088),smoothstep(.44,.47,fbm(map*4.+eddy)));
    return mix(land,vec3f(.88),smoothstep(.5,.76,cloud+abs(n.y)*.095));
  }
  return mix(vec3f(.24,.058,.023),vec3f(1.24,.88,.48),smoothstep(.21,.76,eddy));
}

fn globeAxis(body:vec4f)->vec3f {
  return vec3f(sin(body.y)*cos(body.z),sin(body.z),-cos(body.y)*cos(body.z));
}
// Orthographic transit in the disc's radius units. Moon clearance is
// measured between the near limb of the planet and the far limb of the
// moon. The shadow follows the moving moon through the same projection.
fn transitShadow(p:vec3f,n:vec3f,sun:vec3f,local:mat3x3f,radius:f32,px:f32)->f32 {
  let delta=local*globeAxis(g.moon);
  if(delta.z<=0.){return 1.;}
  let size=sin(g.moon.x)/radius;
  let center=vec3f(delta.xy/radius,1.+size+g.worldShape.w);
  let toMoon=center-p;
  let along=dot(toMoon,sun);
  if(along<=0.){return 1.;}
  let miss=length(toMoon-sun*along);
  let width=px/max(.23,n.z)+along*.004;
  let eclipse=1.-smoothstep(size-width,size+width,miss);
  let visible=smoothstep(0.,sin(g.moon.x)+px*radius,delta.z);
  return 1.-.93*visible*eclipse*smoothstep(0.,.03,g.worldShape.w)*sat(size/width);
}

// The viewer's horizon and eclipses do not apply at a moon or planet.
// Trace each of the incident beams through the local masks independently.
fn globeShade(p:vec3f,n:vec3f,sun:vec3f,sourceRadius:f32,primary:bool,local:mat3x3f,radius:f32,px:f32)->vec3f {
  if(primary){
    var shade=1.;
    if(g.orbit.y>0.&&g.worldRings.w>0.){
      let plane=vec3f(0.,cos(g.worldRings.x),sin(g.worldRings.x));
      shade*=ringShadow(p,n,sun,plane,px);
    }
    if(g.moon.x>0.&&g.worldShape.w>0.){shade*=transitShadow(p,n,sun,local,radius,px);}
    return vec3f(shade);
  }
  if(g.moonSun.w>0.&&sun.z>0.){
    // The host covers the star progressively across its diameter.
    let offset=length(sun.xy+p.xy*radius);
    let width=sin(sourceRadius)+px*radius*.5;
    let depth=sat(g.moonSun.w/sourceRadius);
    let shade=depth*depth*smoothstep(-width,width,sin(g.moonSun.w)-offset);
    return mix(vec3f(1.),vec3f(.118,.023,.009),shade);
  }
  return vec3f(1.);
}

fn companionExposure(p:vec3f,n:vec3f,primary:bool,local:mat3x3f,radius:f32,px:f32)->vec3f {
  var light=vec3f(0.);
  if(g.orrery.x<=0.||g.stars[2].z+g.stars[5].z<=0.){return light;}
  for(var i=0u;i<6u;i+=3u){
    let flux=g.stars[i+2u].z;
    if(flux<=0.){continue;}
    let beam=globeRay(local,g.stars[i].xyz);
    let incidence=dot(n,beam);
    if(incidence<=0.){continue;}
    let source=g.stars[i+1u];
    let visible=globeShade(p,n,beam,source.w,primary,local,radius,px);
    light+=visible*source.rgb*(.76*1.26*flux*incidence);
  }
  return light;
}

fn planetDisc(dir:vec3f,body:vec4f,phase:f32,primary:bool,pixel:f32,bg:vec3f)->vec3f {
  let axis=globeAxis(body);
  if(dot(axis,dir)<=0.){return bg;}
  let right=vec3f(cos(body.y),0.,sin(body.y));
  let up=cross(right,axis);
  let co=cos(g.orbit.z);
  let si=sin(g.orbit.z);
  let local=transpose(mat3x3f(right*co+up*si,up*co-right*si,axis));
  let radius=max(.00001,sin(body.x));
  let q=(local*dir).xy/radius;
  let px=clamp(pixel/radius,.00001,.25);
  let pole=vec3f(0.,cos(g.globe.w),sin(g.globe.w));
  let stretch=select(0.,1./(1.-g.worldShape.x)-1.,primary);
  // Intersect x\xB2+y\xB2+z\xB2 + h\xB7(p\xB7pole)\xB2 = 1 along +z. The projected
  // ellipse tilts with the surface and rings, even when the two poles
  // are deliberately decoupled by the artist.
  let h=stretch*(2.+stretch);
  let k=1.+h*pole.z*pole.z;
  let r=length(q*vec2f(1.,sqrt((1.+h)/k)));
  let aa=px*.73;
  let coverage=1.-smoothstep(1.-aa,1.+aa,r);
  let sunHeight=g.worldShape.y;
  var sun=vec3f(sin(phase)*cos(sunHeight),sin(sunHeight),cos(phase)*cos(sunHeight));
  if(g.orrery.x>0. && dot(g.planetSun.xyz,g.planetSun.xyz)>.5){
    sun=globeRay(local,select(g.moonSun.xyz,g.planetSun.xyz,primary));
  }
  let power=select(1.,g.worldLight.x,primary);
  let air=g.worldAir;
  let scatter=.027+veilColor(air.x);
  let rimLight=sat(.35+.91*dot(q/max(r,1.),sun.xy)+.28*sun.z);
  let kind=body.w;
  let rings=primary&&g.orbit.y>0.;
  var color=bg;
  if(coverage>0.){
    let z=sqrt(max(0.,1.-r*r)/k)-q.y*h*pole.y*pole.z/k;
    let p=vec3f(q,z);
    let n=normalize(worldStretch(p,pole,h));
    let geo=globePoint(normalize(worldStretch(p,pole,stretch)));
    let incidence=dot(n,sun);
    let day=smoothstep(-.085,.1,incidence)*sqrt(sat(incidence*.91+.09));
    let night=select(0.,g.worldLight.w*(1.-day)*.29,primary);
    let shade=globeShade(p,n,sun,g.orrery.x,primary,local,radius,px);
    let falloff=.67+.33*sqrt(sat(n.z));
    let companions=companionExposure(p,n,primary,local,radius,px);
    let lighting=(shade*(day*1.26+.012+night)+companions)*falloff;
    let footprint=px/max(.13,n.z);
    let detail=1.-smoothstep(.009,.067,footprint);
    var face=vec3f(0.);
    if(kind==3.){face=iceShell(geo,footprint,detail)*lighting;}
    else if(kind==5.){face=earthFace(geo,n,sun,lighting,shade,footprint);}
    else if(kind==6.||kind==7.){face=mappedWorld(geo,kind,footprint)*lighting;}
    else if(kind==8.){face=mercuryRock(geo,globePoint(sun),detail)*lighting;}
    else if(kind>=9.){face=globeGases(geo,kind,detail)*lighting;}
    else{face=imaginedWorld(n,sun,kind,footprint)*lighting;}
    if(primary){
      if(g.worldLight.z>0.){
        let value=dot(face,vec3f(.21,.72,.07));
        face=mix(face,value*(.084+1.67*veilColor(g.worldLight.y)),g.worldLight.z);
      }
      if(g.worldCloud.x>0.){face=globeClouds(geo,face,lighting,detail);}
      let edge=exp(-n.z*4.81/sqrt(air.z));
      let dusk=air.w*exp(-abs(incidence+.02)*18./sqrt(air.z));
      face+=scatter*(air.y*edge*(.016+.5*rimLight)+.19*dusk);
    }
    if(kind<5.&&kind!=4.){
      let rim=select(vec3f(.46,.72,1.),vec3f(1.,.14,.036),kind==2.);
      face+=rim*pow(sat(1.-n.z),3.6)*(.024+.61*day)*select(shade,vec3f(1.),primary);
    }
    color=mix(bg,face*power,coverage);
  }
  if(kind<8.&&kind!=4.){
    let tone=select(vec3f(.08,.21,.43),vec3f(.25,.099,.041),kind>=6.);
    let strength=select(.34,.16,kind>=5.);
    color+=power*tone*strength*exp(-abs(1.-r)*76.)*(.06+.94*rimLight);
  }
  if(primary&&air.y>0.){
    let height=abs(1.-r)/air.z;
    let glow=.29*exp(-height*77.)+.054*exp(-height*16.);
    color+=scatter*glow*(.016+.984*rimLight)*air.y*power;
  }
  if(rings){color=ringSystem(q,sun,pole,stretch,coverage,px,color,local);}
  return color;
}

// Place the photosphere at its actual depth in the sky stack. Foreground
// bodies cover the bright source per pixel. Only atmospheric glare and
// light reaching the water use the area-averaged eclipse attenuation.
fn orreryStar(dir:vec3f,rough:f32,pixel:f32,bg:vec3f)->vec3f {
  let r=2.*sin(.5*g.orrery.x);
  let d=distance(dir,g.sun.xyz);
  let aa=max(.000001,pixel*.68);
  let limb=(1.-smoothstep(r-aa,r+aa,d))*sat(r/aa);
  let halo=pow(sat(dot(dir,g.sun.xyz)),8.);
  let scatter=(.17*halo+1.21*pow(halo,21.25))*g.droplet.w*g.airOptics.w;
  let corona=.14*exp(-abs(d-r)/max(.0001,.29*r));
  let photosphere=limb*(14.+3.*sat(1.-d/r))+corona;
  return bg+solarColor()*(scatter+g.orrery.y*photosphere*exp(-rough*32.));
}
fn planetariumLight(dir:vec3f,rough:f32,bg:vec3f)->vec3f {
  if(g.planet.x+g.moon.x+g.orrery.x<=0.){return bg;}
  // One angular footprint in both the camera and reflection atlas. The
  // on-screen framebuffer height does not predict the atlas resolution.
  let pixel=max(length(dpdx(dir)),length(dpdy(dir)))+rough*.29;
  var color=bg;
  if(g.orrery.x>0.&&g.planetSun.w==0.){color=orreryStar(dir,rough,pixel,color);}
  if(g.planet.x>0.){color=planetDisc(dir,g.planet,g.orbit.w,true,pixel,color);}
  if(g.orrery.x>0.&&g.planetSun.w>0.){color=orreryStar(dir,rough,pixel,color);}
  if(g.moon.x>0.){color=planetDisc(dir,g.moon,g.celestial.x,false,pixel,color);}
  if(g.orrery.x>0.){
    let edge=max(.00001,pixel*.5);
    return mix(bg,color,smoothstep(-edge,edge,dir.y));
  }
  return color;
}

// A lower atmosphere in the observer's frame, in front of both globes.
// The horizon absorbs starlight. Local cloud banks catch the low sun.
fn planetariumSky(dir:vec3f,rough:f32,bg:vec3f)->vec3f {
  let air=g.worldHaze;
  if(air.x<=0.){return bg;}
  let elevation=asin(clamp(dir.y,-1.,1.));
  let depth=air.x*exp(-max(0.,elevation)/air.z);
  let alignment=sat(dot(dir,g.sun.xyz));
  let sun=pow(alignment,8.)*sat(g.droplet.w*2.);
  var cloud=0.;
  if(air.w>0.&&depth>.012&&rough<.4){
    let sky=globeRotate(dir,g.horizon.y);
    let p=sky*vec3f(6.,22.,6.);
    let drift=globeNoise(p*.63);
    let folds=globeTurbulence(p+drift*1.42);
    cloud=air.w*smoothstep(.012,.055,depth)*smoothstep(.32,.72,.75*folds.x+.25*folds.y)*(1.-smoothstep(.12,.4,rough));
  }
  let tint=.069+veilColor(air.y);
  // Fine particles leave a narrower forward lobe in the colour of
  // the source, separate from the broad wash of dust along the horizon.
  let forward=normalize(solarColor())*sun*(.25+.78*pow(alignment,37.));
  var light=tint*(.29+.41*cloud+sun*.46)+forward;
  if(g.stars[2].y+g.stars[5].y>0.){
    for(var i=0u;i<6u;i+=3u){
      let spill=g.stars[i+2u].y;
      if(spill<=0.){continue;}
      let mu=sat(dot(dir,g.stars[i].xyz));
      let beam=pow(mu,8.)*sat(spill*2.);
      light+=g.stars[i+1u].rgb*beam*(.46*tint+.18+.61*pow(mu,37.));
    }
  }
  return mix(bg,light,1.-exp(-depth*(.72+cloud)));
}
`;var Pt=`// World-space sky layers are sampled by the camera, mirror and the wet
// surfaces. Hue is in radians, converted to linear light before shading.
fn veilColor(h:f32)->vec3f {
  let tint=clamp(abs(fract(h/(2.*PI)+vec3f(0.,2./3.,1./3.))*6.-3.)-1.,vec3f(0.),vec3f(1.));
  return tint*tint;
}
fn canopyTint(base:vec3f)->vec3f {
  if(g.veilSky.x<=0.){return base;}
  let scattered=mix(vec3f(.46),veilColor(g.veilLight.x),.75)*(.35+.7*g.veilLight.y);
  return mix(base,scattered,g.veilLight.w*sat(g.veilSky.x));
}
fn lunarAxis()->vec3f {
  let az=g.lunarDisc.y;
  let el=g.lunarDisc.z;
  return vec3f(sin(az)*cos(el),sin(el),-cos(az)*cos(el));
}
fn lunarTint()->vec3f {return .24+.76*veilColor(g.lunarLight.x);}

// A depressed floor, a narrow ridge and a spray of lighter ejecta. Each
// impact stays inside its cell so there's no neighbour search at the rim.
fn lunarBowl(p:vec2f,side:vec2f)->f32 {
  let seed=textureSampleLevel(grain,linear,(floor(p)+.5)/512.,0.);
  let d=(fract(p)-.5-(seed.xy-.5)*.42)/(.043+.172*seed.z*seed.z);
  let r=length(d);
  let slope=dot(d,side)/max(.01,r);
  let wall=exp(-abs(r-.82)*8.);
  let rim=exp(-abs(r-1.)*23.);
  let floorShade=1.-smoothstep(.42,.96,r);
  return (.29+.76*seed.w)*(.38*rim-.19*floorShade+.87*slope*(wall-.81*rim));
}
fn lunarSoil(n:vec3f,sun:vec3f,footprint:f32,contrast:f32)->f32 {
  // Stereographic coordinates keep the impact rims circular and let the
  // plains recede into the horizon without a seam along the meridian.
  let q=2.*n.xy/(1.+n.z);
  let p=vec2f(41.73,87.24)+q;
  let detail=1.-smoothstep(.014,.062,footprint);
  let drift=vec2f(fbm(p*1.94),fbm(p*3.79+12.7));
  let ridged=fbm(p*5.1+drift*1.16);
  let basalt=fbm(p*2.3+drift*1.04);
  let dust=fbm(p*26.+1.32*ridged);
  let sea=smoothstep(.42,.55,basalt*.71+.29*ridged+.094*(dust-.5));
  let side=sun.xy-n.xy*dot(n,sun);
  var soil=.36+.57*sea+.43*(ridged-.5)+.48*(dust-.5);
  if(detail>0.){
    let grainFine=noise(p*177.5);
    let high=fbm(p*53.6+.85*dust);
    let boulders=lunarBowl(p*3.6,side)+lunarBowl(p*8.57,side)+.69*lunarBowl(p*26.2,side);
    // Fine radial rays from one young impact cross the older dark plains.
    let point=q-vec2f(.18,-.41);
    let r=length(point);
    let rays=noise(point/max(.01,r)*54.6+.73*dust);
    let ejecta=exp(-r*5.)*(.16+1.48*rays*rays);
    let relief=.73*boulders+.54*(high-.5)+.21*(grainFine-.5)+ejecta;
    soil+=detail*relief*(.52+sea*.48);
  }
  return max(.09,.71+(soil-.71)*contrast);
}
fn moonDisc(dir:vec3f,rough:f32,background:vec3f)->vec3f {
  let axis=lunarAxis();
  let z=dot(dir,axis);
  if(z<=0.){return background;}
  let radius=max(.0001,sin(g.lunarDisc.x));
  let right=vec3f(cos(g.lunarDisc.y),0.,sin(g.lunarDisc.y));
  let up=cross(right,axis);
  let projection=vec2f(dot(right,dir),dot(up,dir))/radius;
  let co=cos(g.lunarFace.x);
  let si=sin(g.lunarFace.x);
  let q=mat2x2f(co,-si,si,co)*projection;
  let r=length(q);
  let px=1./max(1.,radius*g.screen.y);
  let width=min(.3,px*.74+rough*.64);
  let sun=vec3f(sin(g.lunarDisc.w),0.,cos(g.lunarDisc.w));
  let tint=lunarTint();
  let scatter=veilColor(g.lunarLight.x)+.064;
  let power=g.lunarLight.y/(1.+rough*rough*11.);
  let lit=sat(.52+.54*dot(q/max(1.,r),sun.xy)+.49*sun.z);
  let corona=power*g.lunarLight.z*(.09+.91*lit);
  let outer=max(0.,r-1.);
  let halo=.113*exp(-outer*2.74)+.17*exp(-outer*14.);
  var c=background+scatter*corona*halo;
  if(r<1.+width){
    let normal=normalize(vec3f(q,sqrt(max(0.,1.-r*r))));
    let angle=dot(normal,sun);
    let day=smoothstep(-.035,.17,angle)*(.33+.67*sqrt(sat(angle)));
    let soil=lunarSoil(normal,sun,(px+rough*.37)/max(.19,normal.z),g.lunarFace.y);
    let limb=.68+.32*sqrt(normal.z);
    let night=g.lunarFace.z*.27*(1.-day);
    let face=soil*power*limb*(day*(.26+.74*tint)+night*tint);
    let rim=pow(1.-normal.z,2.6)*(.04+.77*lit);
    let inward=corona*scatter*(.54*rim+.062);
    c=mix(c,face+inward,1.-smoothstep(1.-width,1.+width,r));
  }
  // Thin, wind-stretched stratus lies between the observer and the disc.
  // Sky yaw and drift move the bank in the same frame as the panorama.
  if(g.lunarFace.w>0.&&r<3.&&rough<.24){
    let st=vec2f(dot(right,dir)+g.horizon.y,dir.y)*vec2f(3.8,22.);
    let a=fbm(st*.78+1.5*fbm(st*.39));
    let b=fbm(st*2.+a*.84);
    let amount=smoothstep(.38,.74,.71*a+.29*b)*g.lunarFace.w*(1.-smoothstep(1.3,3.,r));
    let source=min(background,vec3f(.086))*.56+scatter*(.046+.088*lit)*corona;
    c=mix(c,source,1.-exp(-amount*1.62));
  }
  return c;
}

// Two hanging sheets seen from below. Elevation follows the sagging lower
// edge of each sheet. A changing warp stretches the folds toward the knot,
// with much higher frequency along the rippling hem than across it.
fn silkSky(dir:vec3f,rough:f32,background:vec3f)->vec3f {
  let clock=g.eye.w*g.veilFold.w;
  let a=g.veilSky.y;
  let side=dot(dir,vec3f(cos(a),0.,sin(a)));
  let forward=dot(dir,vec3f(sin(a),0.,-cos(a)));
  let x=atan2(side,forward+.000001);
  let elevation=asin(clamp(dir.y,-1.,1.));
  let span=g.veilSky.w;
  let tone=veilColor(g.veilLight.x);
  let density=g.veilSky.x;
  let billow=g.veilFold.y;
  let tint=vec3f(.039)+tone;
  let feather=max(.0012,1.45/g.screen.y+rough*.075);
  let fine=1.-smoothstep(.028,.19,rough);
  var c=background;
  for(var j=0;j<2;j++){
    let layer=f32(j);
    let b=3.76+layer*92.7;
    let offset=layer*(.087+.042*sin(clock*.23+.5));
    let u=(x+offset)/span;
    let travel=clock*(.14+.085*layer);
    let s=sqrt(u*u+.003);
    let cover=(1.-smoothstep(1.28,2.55,s))*(1.-smoothstep(2.68,PI,abs(x)))*
      (1.-smoothstep(.98,1.,abs(dir.y)));
    if(cover==0.){continue;}
    let curve=s*(2.-s);
    let fall=g.veilFold.x*(1.-layer*.37);
    let arc=g.veilSky.z+layer*.048-fall*curve;
    let drift=travel+u*3.13+b;
    let ripples=noise(vec2f(drift,clock*.07+b))-.5;
    let wave=billow*s*(.036*sin(drift*2.4)+.044*ripples+.056*sin(drift*.62));
    let hem=arc+wave;
    let thickness=.022+(.16+.54*fall)*s;
    let v=(elevation-hem)/thickness;
    if(v>1.36||v*thickness< -(.06+feather+g.veilLight.z*(.042+.24*s))){continue;}
    let coordinate=vec2f(3.1*u+b+travel*.58,1.54*v+.17*clock);
    let weave=fbm(coordinate);
    let fold=v+billow*(.091*sin(drift+2.3*v)+.24*(weave-.5));
    let pleat=fold*g.veilFold.z;
    // Unequal spacing, varying thickness and a line of grazing light
    // along each ridge keep the long folds from reading as opaque stripes.
    let st=vec2f(u*2.1+b+travel*.46,pleat*1.73+weave);
    let silk=fbm(st);
    let slope=noise(st+vec2f(0.,.22))-noise(st);
    let hemSt=vec2f(24.*u+travel+weave,b+v*3.);
    var fringe=.5;
    var threads=.5;
    if(v<.47&&fine>0.){
      fringe=fbm(hemSt);
      threads=fbm(hemSt*vec2f(5.,.41));
    }
    let tail=g.veilLight.z*sat(.66*fringe+.34*threads-.28)*(.042+.24*s);
    let margin=(v+.22*(weave-.5))*thickness+tail;
    let trim=smoothstep(-feather-.035,feather+.004,margin);
    let reach=cover*smoothstep(.0,.11,s)*(1.-smoothstep(.51,1.36,v));
    let weight=reach*density*(1.28-.37*layer)*trim;
    let fiber=mix(.5,silk,fine);
    let knots=.071+1.64*smoothstep(.24,.84,fiber);
    let extinction=exp(-weight*knots*(.41+1.21*weave));
    let glint=pow(sat(.43+3.24*slope),4.);
    let scatter=.015+.048*glint+.083*pow(1.-fiber,2.);
    let strands=exp(-abs(v+.026)*9.)*(.023+.15*threads*threads);
    let shade=(.31+weave)*(.46+fiber);
    let luminous=tint*g.veilLight.y*(scatter+strands)*shade;
    c=c*extinction+luminous*(1.-extinction);
  }
  return c;
}
fn moonfallSky(dir:vec3f,rough:f32,background:vec3f)->vec3f {
  var c=background;
  if(g.lunarDisc.x>0.){c=moonDisc(dir,rough,c);}
  if(g.veilSky.x>0.){c=silkSky(dir,rough,c);}
  return c;
}

// Up to six representative crystals carry the light of the whole ring. The orbit,
// size, and light variation use the same seeds as the rendered prisms.
fn shardOrbit(i:f32)->vec4f {
  let n=max(1.,g.shardField.x);
  let spin=g.eye.w*g.shardOrbit.w;
  let a=2.*PI*i/n+g.shardOrbit.z+spin;
  let random=fract(i*vec3f(.381966,.754878,.56984)+vec3f(.592,.477,.037));
  let variation=g.shardShape.w;
  let theta=a+variation*(random.x-.5)*.41;
  let path=g.shardOrbit.x*(1.+(random.y-.5)*variation*.93);
  let height=g.shardOrbit.y*(1.62*(random.x-.5)+.19*sin(spin*3.1+i*1.72));
  let size=g.shardShape.x*(1.-variation*random.z*.94);
  let center=g.shardField.yzw+vec3f(cos(theta)*path,height,sin(theta)*path);
  return vec4f(center.x,max(.5*size+.054,center.y),center.z,size);
}
fn shardFire(i:f32)->f32 {
  return .84+.16*sin(2.91*i+g.eye.w*abs(g.shardOrbit.w)*9.);
}
fn shardSpill(p:vec3f,n:vec3f,v:vec3f,c:vec3f,rough:f32)->vec3f {
  var result=vec3f(0.);
  if(g.lunarDisc.x>0.&&g.lunarLight.w>0.){
    let source=lunarAxis();
    let area=min(2.,4.8*sin(g.lunarDisc.x));
    let phase=.5+.5*cos(g.lunarDisc.w);
    let intensity=area*phase*g.lunarLight.w*g.lunarLight.y*smoothstep(-.09,.22,source.y);
    let direction=normalize(v+source+vec3f(.00001));
    let shine=pow(sat(dot(n,direction)),mix(75.,4.,rough));
    result+=intensity*lunarTint()*(c*(.041+.43*sat(dot(n,source)))+.15*shine*(1.-rough));
  }
  let count=g.shardField.x;
  if(count<=0.||g.shardLight.w<=0.||g.shardLight.y<=0.){return result;}
  let countLit=min(6.,count);
  let tint=.009+veilColor(g.shardLight.x);
  let flux=g.shardLight.y*g.shardLight.w*min(2.3,sqrt(count/countLit));
  var radiance=vec3f(0.);
  for(var j=0.;j<countLit;j+=1.){
    let i=floor(j*count/countLit);
    let orb=shardOrbit(i);
    let d=warp(orb.xyz)-p;
    let d2=max(.00001,dot(d,d));
    let l=d*inverseSqrt(d2);
    let halfDir=normalize(l+v+vec3f(.00001));
    let spec=pow(sat(dot(n,halfDir)),mix(119.,5.,rough));
    let power=orb.w*orb.w*shardFire(i)/(.71+d2);
    radiance+=power*(c*(.086+.52*sat(dot(n,l)))+.45*spec*(1.-rough));
  }
  return result+radiance*tint*flux;
}

// A spindle has two shoulders and two points. Its six sides each use
// four triangles, with a small bevel at one end and a long taper at the
// other. Keep the local coordinates for internal reflections and growth lines.
struct Prism {
  @builtin(position) pos:vec4f,
  @location(0) world:vec3f,
  @location(1) local:vec3f,
  @location(2) facet:vec2f,
  @location(3) @interpolate(flat) index:f32,
}
fn shardAxis(i:f32)->vec3f {
  let spin=g.eye.w*g.shardOrbit.w;
  let a=2.*PI*i/max(1.,g.shardField.x)+g.shardOrbit.z+spin;
  let tilt=g.shardShape.z+g.shardShape.w*(.81*(fract(.461*i+.37)-.5)+.11*sin(spin*4.4+i));
  return vec3f(cos(a)*sin(tilt),cos(tilt),sin(a)*sin(tilt));
}
@vertex fn shardVS(@builtin(vertex_index) id:u32,@builtin(instance_index) index:u32)->Prism {
  let i=f32(index);
  let orb=shardOrbit(i);
  let axis=shardAxis(i);
  let a=2.*PI*i/max(1.,g.shardField.x)+g.shardOrbit.z+g.eye.w*g.shardOrbit.w;
  let right=vec3f(cos(a+PI*.5),0.,sin(a+PI*.5));
  let front=cross(right,axis);
  // Indices on a single side. The second component of the local edge
  // coordinate is linear along the length of the prism.
  let point=array<u32,12>(0u,1u,2u, 1u,3u,2u, 2u,3u,4u, 3u,5u,4u)[id%12u];
  let angle=f32(id/12u)*PI/3.+i*5.17+g.eye.w*g.shardOrbit.w*1.84;
  let phi=angle+select(0.,PI/3.,point==2u||point==4u);
  let radial=cos(phi)*right+sin(phi)*front;
  let u=select(0.,1.,point==2u||point==4u);
  let y=array<f32,6>(-.5,-.33,-.33,.18,.18,.5)[point];
  let radius=array<f32,6>(0.,.86,.86,1.,1.,0.)[point];
  let q=vec3f(radius*cos(phi),y,radius*sin(phi));
  let local=axis*y+.5*radius*g.shardShape.y*radial;
  let p=warp(orb.xyz+orb.w*local);
  return Prism(clip(p),p,q,vec2f(radius*u,radius*(1.-u)),i);
}
@fragment fn shardFS(v:Prism)->ZonePixel {
  let eye=scenePoint(g.eye.xyz);
  let view=normalize(eye-v.world);
  let norm=cross(dpdx(v.world),dpdy(v.world));
  let face=norm*inverseSqrt(max(1e-17,dot(norm,norm)));
  let n=select(face,-face,dot(view,face)<0.);
  let cosine=sat(dot(n,view));
  let rim=schlick(.052,cosine);
  let tip=abs(v.local.y);
  let edge=min(v.facet.x,v.facet.y);
  let pixel=length(fwidth(v.facet.xy))*g.sampling.x;
  let line=1.-smoothstep(.003,.038+.48*pixel,edge);
  let shoulder=min(abs(v.local.y-.18),abs(v.local.y+.33));
  let joint=exp(-shoulder*180.);
  let tint=veilColor(g.shardLight.x);
  let heart=veilColor(g.shardLight.x-.37);
  let strength=shardFire(v.index)*g.shardLight.y;
  // Follow a refracted ray to the nearest point on the luminous core.
  // Stone inclusions stay attached as the crystal turns in the light.
  let axis=shardAxis(v.index);
  let radian=2.*PI*v.index/max(1.,g.shardField.x)+g.shardOrbit.z+g.eye.w*g.shardOrbit.w;
  let right=vec3f(-sin(radian),0.,cos(radian));
  let rayIn=refract(-view,n,1./1.54);
  let path=vec2f(dot(rayIn,right),dot(rayIn,cross(right,axis)));
  let travel=clamp(-dot(path,v.local.xz)/max(.001,dot(path,path)),0.,2.);
  let core=v.local.xz+path*travel;
  let depth=v.local.y+dot(rayIn,axis)*travel*.5*g.shardShape.y;
  let facets=vec2f(core.x+.42*core.y,depth);
  let grain=fbm(facets*vec2f(4.72,13.)+v.index*13.);
  let crack=exp(-abs(grain-.49)*64.);
  let filament=exp(-dot(core,core)*34.)*(1.-smoothstep(.18,.5,abs(depth)));
  let light=sat(dot(n,g.sun.xyz));
  let spec=pow(sat(dot(n,normalize(view+g.sun.xyz))),43.);
  let internal=reflect(-view,n);
  let inside=pow(sat(dot(internal,normalize(vec3f(-.6,.7,.2)))*.5+.5),4.);
  let facet=.019+.38*inside+.38*pow(cosine,5.)+.19*light;
  let streaks=.25+1.25*grain+.08*sin(v.local.y*134.+v.local.z*17.);
  let sheen=(.014+.21*line+.18*joint)*(.12+.88*grain);
  let gleam=pow(sat(tip*2.),4.);
  let bands=mix(tint,heart,.63*gleam+.31*inside);
  let shine=.18+.82*heart;
  let lit=strength*((bands+.003)*streaks*facet+shine*(sheen+.31*gleam+filament*(.13+.37*crack)));
  let reflected=environment(internal,.09)*(.086+.55*rim)+lightColor()*spec;
  return gradeSample(vec4f(atmospheric(v.world,reflected+lit),108.),
    Z_PROPS,v.world.y,0.,0.,v.pos.xy);
}
struct Aura {
  @builtin(position) pos:vec4f,
  @location(0) uv:vec2f,
  @location(1) @interpolate(flat) energy:f32,
  @location(2) height:f32,
}
@vertex fn shardGlowVS(@builtin(vertex_index) id:u32,@builtin(instance_index) index:u32)->Aura {
  let i=f32(index);
  let orb=shardOrbit(i);
  let axis=shardAxis(i);
  let eye=scenePoint(g.eye.xyz);
  let normal=normalize(eye-orb.xyz);
  let right=normalize(cross(axis,normal)+vec3f(.00001,0.,0.));
  let uv=array<vec2f,6>(vec2f(-1.,-1.),vec2f(1.,-1.),vec2f(1.,1.),
      vec2f(-1.,-1.),vec2f(1.,1.),vec2f(-1.,1.))[id];
  let p=orb.xyz+orb.w*(right*uv.x*.76+axis*uv.y);
  return Aura(clip(warp(p)),uv,shardFire(i)*g.shardLight.y*g.shardLight.z,p.y);
}
@fragment fn shardGlowFS(v:Aura)->ZonePixel {
  let q=v.uv;
  let radial=dot(q,q);
  let spread=exp(-radial*5.)*(1.-smoothstep(.59,1.,radial));
  let core=exp(-abs(q.x)*13.-q.y*q.y*4.84);
  let point=q-vec2f(0.,.49);
  let highlight=exp(-dot(point,point)*436.);
  let streak=exp(-abs(point.x)*9.-abs(point.y)*167.);
  let haze=veilColor(g.shardLight.x);
  let spark=.28+.72*veilColor(g.shardLight.x-.41);
  let light=haze*(.042*spread+.37*core)+spark*(.36*highlight+.11*streak);
  return gradeSample(vec4f(light*v.energy,0.),
    Z_PROPS,v.height,0.,0.,v.pos.xy);
}
`;var P=`// Pool shading and the pressure solver use the same curved landing band.
// Outside a channel the secondary streams have their own outlets. Keep
// their origins in one place for the fall, spray and impact calculation.
fn freeOutlet(i:u32)->vec4f {
  switch i {
    case 1u: {return vec4f(-3.86,0.78,6.39,-3.25);}
    case 2u: {return vec4f(1.63,0.69,6.32,-3.28);}
    case 3u: {return vec4f(-2.42,0.52,6.43,-3.17);}
    case 4u: {return vec4f(-3.86,1.05,2.64,-2.58);}
    default: {return vec4f(-0.72,3.63,6.48,-3.26);}
  }
}

fn landingRadius(velocity:f32,frozen:f32,span:vec4f)->f32{
  return max(.19,span.x*mix(.13+.87*velocity,1.,frozen)+.48*span.z+.41*span.y+.11);
}
// Returns normalized coordinates along the crest and across the current.
fn landing(p:vec2f,wind:f32,velocity:f32,frozen:f32,span:vec4f,axis:vec4f)->vec2f {
  let reach=mix(axis.w*(1.48+.75*velocity),3.02,span.w);
  let q=p-vec2f(-.53+.38*wind,-3.26+reach+.12);
  let halfWidth=landingRadius(velocity,frozen,span);
  let axial=dot(q,axis.xy);
  let along=axial/halfWidth;
  let arc=.62*span.y*(1.-cos(1.365*clamp(along,-1.,1.)));
  let broad=.13*span.z*sin(6.*along);
  let across=dot(q,vec2f(-axis.y,axis.x))-arc-broad;
  return vec2f(along,across/axis.z);
}

// Coordinates in units of one ribbon pitch. Two triangular waves give
// each gap a stable bank and width. Moving the phase through one turn is
// continuous. Keep each split inside its pitch so openings never cross.
fn ribbonBreak(lane:f32,bands:f32,gap:f32,cuts:vec4f)->vec3f {
  let index=floor(lane+.5);
  let wave=abs(2.*fract(index*vec2f(.618034,.414214)+vec2f(cuts.y,.19-cuts.y)) - 1.);
  let pattern=2.*smoothstep(vec2f(0.),vec2f(1.),wave)-1.;
  let interior=index>0. && index<bands;
  let width=gap*(1.+cuts.x*(.65*pattern.y-.08));
  let h=clamp(.39*width-.025,-.025,.36);
  let offset=cuts.x*pattern.x*min(.153,.415-h);
  let thread=h*(.39*pattern.x-.18*pattern.y);
  return vec3f(select(0.,offset,interior),h,select(2.,thread,interior));
}

fn foldedPitch(p:f32,gap:f32)->f32{
  return p+gap*sin(6.2831853*p)/6.2831853;
}

// Longitudinal offset and relative pressure of a folded or split curtain.
// Project the edges cut by ribbonCoverage through the lateral sine fold in
// sculptFall. Diffuse over a physical distance, so nearby streams coalesce.
fn impactLane(q:vec2f,radius:f32,axis:vec4f,ribbons:vec4f,shape:f32,cuts:vec4f)->vec2f{
  let gap=shape*ribbons.y;
  let pleat=shape*ribbons.w;
  if(gap+pleat<=0.){return vec2f(q.y,1.);}
  let k=.5*ribbons.x/(radius-.11);
  let lane=.5*ribbons.x+clamp(q.x*radius,.11-radius,radius-.11)*k;
  let phase=6.2831853;
  let d=q.y-axis.x*pleat*cos(phase*lane)/axis.z;
  let at=fract(lane+.5)-.5;
  let spread=min(.49,k*(.116+.072*axis.z));
  let loss=smoothstep(.0,.19,gap)*(1.-smoothstep(.32,1.26,k*.15));
  if(gap>0. && (cuts.x+cuts.z+cuts.w)>0.){
    let notch=ribbonBreak(lane,ribbons.x,gap,cuts);
    // Map both edges through the same fold used by the falling sheet.
    let left=foldedPitch(notch.x-notch.y,gap);
    let right=foldedPitch(notch.x+notch.y,gap);
    let dry=min(at-left,right-at);
    let roll=min(.49,spread+.084*cuts.z*min(1.,gap*3.));
    let open=smoothstep(-roll,roll,-dry);
    let silk=foldedPitch(notch.x+notch.z,gap);
    let drizzle=cuts.w*.41*smoothstep(.01,.12,notch.y)*(1.-smoothstep(.0,.063+roll,abs(at-silk)));
    return vec2f(d,mix(1.,mix(open,1.,drizzle),loss*smoothstep(0.,.05,notch.y)));
  }
  let split=foldedPitch(max(0.,.39*gap-.025),gap);
  let open=smoothstep(split-spread,split+spread,abs(at));
  return vec2f(d,mix(1.,open,loss));
}

// Long transverse surges and short, opposing pressure waves. Sample these
// at the surface as well as in the solver so the roller breaks on the same
// pulses that send waves and entrained air out across the basin.
fn landingPulse(x:f32,across:f32,t:f32)->vec2f{
  let surge=.61*sin(3.53*x-4.88*t+.83*sin(t*1.34))+.39*cos(2.66*across+2.78*x+5.71*t);
  let pulse=sin(x*8.+t*10.)*cos(across*8.-t*14.)+.5*sin(x*21.+across*14.+t*22.);
  return vec2f(surge,pulse);
}

// Small independent jets have no fixed place on the main pressure band.
// Translate their outlets into the same local frame, accounting for the
// designer's gather and flare. Return pressure and its world-space slope.
fn sidePressure(q:vec2f,radius:f32,axis:vec4f,jets:vec4f,t:f32,land:array<vec4f,3>)->vec3f {
  let strength=jets.x*(1.-smoothstep(.32,.87,jets.y*jets.w));
  let p=q*vec2f(radius,axis.z);
  if(strength<=0.||abs(p.y)>3.2||abs(p.x)>10.+radius){return vec3f(0.);}
  let source=freeOutlet(0u);
  let position=mix(1.,min(2.5,jets.z)*(1.-jets.w),jets.y);
  let axes=mat2x2f(axis.xy,vec2f(-axis.y,axis.x));
  var sum=vec3f(0.);
  for(var i=1u;i<5u;i++){
    let jet=freeOutlet(i);
    let dz=jet.w-source.w;
    let local=p-vec2f((jet.x-source.x)*position,0.)-axis.yx*dz;
    let size=vec2f(.12+jet.y*(radius-.11)/source.y,.19+.16*axis.z);
    if(abs(local.x)>3.*size.x){continue;}
    let phase=t*(3.74+.36*f32(i))+2.83*f32(i);
    let d=(local-vec2f(.057*sin(phase),.09+.083*cos(phase)))/size;
    let gain=.58*strength*sqrt(jet.z/source.z)*(.86+.27*sin(1.62*phase));
    let captured=select(0.,land[min(i-1u,2u)].z,i<=3u);
    let weight=gain*exp(-dot(d,d))*(1.-captured);
    sum+=weight*vec3f(1.,axes*(-2.*d/size));
  }
  return sum;
}

// The diverted share lands in world space, independently of the original
// landing axis. Its residual pressure already includes delayed discharge
// and the shorter second fall, even when the main curtain has run dry.
fn rockPressure(p:vec2f,axis:vec4f,jets:vec4f,t:f32,land:array<vec4f,3>)->vec3f {
  if(land[0].w+land[1].w+land[2].w<=0.||abs(p.x)>6.||abs(p.y)>4.){return vec3f(0.);}
  let size=vec2f(.37,.19+.16*axis.z);
  var sum=vec3f(0.);
  for(var i=0u;i<3u;i++){
    let local=p-land[i].xy;
    if(land[i].w<=0.||abs(local.x)>3.*size.x){continue;}
    let phase=t*(4.1+.36*f32(i))+2.83*f32(i+1u);
    let d=(local-vec2f(.057*sin(phase),.083*cos(phase)))/size;
    let gain=.58*jets.x*land[i].w*(.86+.27*sin(1.62*phase));
    sum+=gain*exp(-dot(d,d))*vec3f(1.,-2.*d/size);
  }
  return sum;
}
`;var qt=`// A weighted Voronoi film interpolates between round, submerged pockets
// and drained polygonal cells. The distance to the second wall keeps a
// bright liquid border even when the two dry cells meet. Return clear
// area, reflecting rim and a filtered specular highlight.
fn cellFilms(q:vec2f,pixel:f32,dry:f32,sun:vec2f,halfway:vec3f,strain:f32)->vec3f{
  let id=floor(q);
  let center=q-id-.5;
  var nearest=7.;
  var second=8.;
  var inward=vec2f(0.);
  var spot=.5;
  for(var j=-1;j<=1;j++){
    for(var i=-1;i<=1;i++){
      let k=vec2i(i,j);
      let jitter=textureLoad(grain,(vec2i(id)+k)&vec2i(511),0).rgb;
      let rel=center-vec2f(k)-.97*(jitter.xy-.5);
      let r2=dot(rel,rel)-.34*g.bubbleCell.y*(jitter.z-.5);
      if(r2<nearest){
        second=nearest;
        nearest=r2;
        inward=rel;
        spot=jitter.z;
      }else{second=min(second,r2);}
    }
  }
  // In wet foam each bubble is still nearly circular. As water drains
  // away the films flatten against their neighbors into a mosaic.
  let variance=mix(.64,spot,g.bubbleCell.y);
  let radius=(.089+.389*variance*variance)*mix(1.,g.bubbleCell.z,dry);
  let radial=length(inward);
  // The soft minimum rounds the triple junction of neighbouring wet
  // films. A dry cell, or a cell torn by shear, approaches a straight wall.
  let gap=.64*(second-nearest);
  let free=radius-radial;
  let blend=mix(.19,.018,strain)*(1.-.92*dry);
  let rounding=max(blend-abs(free-gap),0.);
  let film=min(free,gap)-.25*rounding*rounding/blend;
  let aa=.012+.48*pixel;
  let rim=mix(.087,.028,dry)*g.bubbleDetail.z*(1.21-.53*strain);
  let clear=smoothstep(rim-aa,rim+aa,film);
  let local=inward/max(.04,radial);
  // A bubble facing away from the light has a dark meniscus opposite
  // its bright rim. Filter that pair together below the pixel footprint.
  let side=dot(local,sun);
  let shadow=(1.-smoothstep(.005,.057+aa,abs(film-1.48*rim)))*sat(.45-.73*side);
  let ring=(1.-smoothstep(.004,.035+aa,abs(film-.5*rim)))*(.53+.47*side);
  let wall=ring*(1.-.46*pixel)-.61*shadow;
  let dome=inward/max(.001,radius);
  let cap=normalize(vec3f(dome*(1.-.74*strain),sqrt(max(.03,1.-dot(dome,dome)))));
  let spread=.008+pixel*.13;
  let gleam=exp((dot(cap,halfway)-1.)/spread)*(.008/spread)*sat(1.-dry*.82)*smoothstep(-aa,aa+.06,film);
  return vec3f(clear,wall,gleam);
}

fn raftCoords(p:vec2f,stretch:f32)->vec2f{
  let tangent=g.impactAxis.xy;
  return vec2f(dot(p,tangent),dot(p,vec2f(-tangent.y,tangent.x))/stretch);
}

struct RaftDetail{cover:f32,scattering:f32,holes:f32,rim:f32,gleam:f32}
fn foamDetail(p:vec3f,eye:vec3f,n:vec3f,micro:vec2f,velocity:vec2f,pixel:f32,dry:f32,sun:f32,
              density:f32,jet:f32,breaking:f32)->RaftDetail{
  // Two bounded phases follow the velocity field, including vortex draw
  // and no-through banks. Each resets only while completely transparent.
  let phase=fract(g.eye.w*1.1);
  let other=fract(phase+.5);
  let crossfade=smoothstep(0.,1.,abs(2.*phase-1.));
  let q0=p.xz-velocity*((phase-.5)/1.1);
  let q1=p.xz-velocity*((other-.5)/1.1);
  // Local slip and gravity press against the Young\u2013Laplace pressure.
  // A whole raft moving at a uniform speed translates without tearing.
  let slip=.48*length(micro)*g.bubbleRaft.z+.26*breaking+.14*jet;
  let strain=bubbleStrain(g.bubbleCell.x*(.248+.15*dry),slip);
  let shear=micro*g.bubbleRaft.z*(.44+1.52*strain);
  let scale=1./g.bubbleRaft.y;
  let a=textureSampleLevel(grain,linear,(q0*scale+shear*1.21)/512.,0.).rg;
  let b=textureSampleLevel(grain,linear,(q1*scale+shear*1.21)/512.,0.).rg;
  let clusters=mix(a,b,crossfade);
  let breakUp=1.-smoothstep(.032,.54,pixel*scale);
  let patches=mix(.5,smoothstep(.14,.86,.63*clusters.x+.37*clusters.y),breakUp);
  let lace=sat((.94-patches)*(.28+.89*dry)*g.bubbleRaft.x*(1.-.66*jet)*(.79+.68*strain));
  let holes=smoothstep(.05,.66,lace);
  let cloud=smoothstep(.0,.96,density+.39*jet);
  let wet=1.-dry;
  let shade=g.bubbleLight.w*(.22+.28*dry)*sat(1.-patches+.17*breaking);
  let scatter=max(.19,.94+.58*(patches-.5)+.105*wet-shade);
  var detail=vec3f(0.);
  // Fade unresolved cells early, also taking the distance traveled
  // over a 1/180 s shutter into account. The raft remains at every LOD.
  let diameter=g.bubbleCell.x;
  let stretch=mix(1.,g.bubbleCell.w,.45+.55*sat(1.85*strain));
  let span=max(pixel,length(velocity)/180.)/(diameter*min(1.,stretch));
  let resolved=1.-smoothstep(.15,.73,span);
  if(resolved>0.&&cloud>.001){
    let projected=raftCoords(g.sun.xz,stretch);
    let light=projected/max(1.,length(projected));
    let halfDir=normalize(eye+g.sun.xyz+vec3f(0.,.0001,0.));
    let localHalf=normalize(vec3f(raftCoords(halfDir.xz-n.xz*.65,stretch),max(.01,halfDir.y)));
    // Let neighboring clusters compress one side of a film. Both phases
    // deform in their own moving frame, independent of camera motion.
    let bend=min(1.34,.42*g.bubbleRaft.y/diameter)*g.bubbleRaft.z;
    let twist=shear*.62;
    let u0=raftCoords(q0,stretch)/diameter+twist+bend*a;
    let u1=raftCoords(q1,stretch)/diameter+twist+bend*b;
    let sort=g.bubbleDetail.x;
    let grade=smoothstep(vec2f(.27),vec2f(.74),vec2f(dot(a,vec2f(.77,.23)),dot(b,vec2f(.77,.23))));
    let age=clamp(vec2f(dry)+sort*(grade-.5)*.89,vec2f(0.),vec2f(1.));
    let f0=cellFilms(u0,span,age.x,light,localHalf,strain);
    let f1=cellFilms(u1,span,age.y,light,localHalf,strain);
    let share=clamp(1.+(grade-.67)*sort,vec2f(.07),vec2f(1.07));
    detail=mix(f0*share.x,f1*share.y,crossfade)*resolved;
    // Smaller, nearly circular pockets fill only the spaces between
    // resolved walls. Fade out the entire lookup before it can shimmer.
    let pinSpan=span*3.41;
    if(g.bubbleDetail.y>0.&&pinSpan<.58){
      let fine=mix(foamPockets(u0*3.41,pinSpan),foamPockets(u1*3.41,pinSpan),crossfade);
      let amount=g.bubbleDetail.y*(1.-smoothstep(.16,.58,pinSpan))*sat(1.-detail.x);
      detail+=vec3f(.51*fine.x,.39*fine.y,.13*fine.y)*amount;
    }
  }
  let window=detail.x*(.36+.48*dry)*(1.-.26*cloud);
  let thin=1.-sat(.96*holes+.85*window);
  let rim=max(0.,detail.y)*g.bubbleLight.x*(.33+.26*dry);
  let shadeFilm=max(0.,-detail.y)*g.bubbleLight.w;
  return RaftDetail(thin,max(.14,scatter-.45*shadeFilm),holes,rim,detail.z*g.bubbleLight.y*sun);
}
`;var q=`// A grid cell stays four words. Height, velocity and air coverage keep
// full precision, including the negative shoreline marker. Word four
// holds two normalized channels. Offset the upper word so that every
// stored pattern is a normal float (or the all-zero clear value).
fn foamState(wet:f32,liquid:f32)->f32 {
 let film=u32(round(65535.*clamp(wet,0.,1.)));
 let fraction=u32(round(16383.*clamp(liquid,0.,1.)));
 return bitcast<f32>(film|((8192u+fraction)<<16u));
}
fn rockWetness(state:f32)->f32 {
 return f32(bitcast<u32>(state)&65535u)*(1./65535.);
}
fn foamLiquid(state:f32)->f32{
 let code=bitcast<u32>(state)>>16u;
 return max(0.,f32(code)-8192.)*(1./16383.);
}

// One velocity field for transport and the sub-grid detail on the rafts.
// Work in the jet basis, then add the local pool vortex in world units.
fn foamCurrent(coord:vec2f,q:vec2f,t:f32,flow:f32,axis:vec2f,curl:f32,current:f32,
               whirl:vec4f,draw:f32,film:f32)->vec2f{
  let tangent=axis;
  let downstream=vec2f(-tangent.y,tangent.x);
  let spread=clamp(q.x,-1.,1.);
  let outward=clamp(q.y*4.+.54,-.48,1.);
  let reach=1./(1.+.43*dot(q,q));
  let eddy=curl*vec2f(
    sin(6.3*q.x+1.15*t+q.y)*cos(3.24*q.y-1.1*t),
    -cos(6.3*q.x+1.15*t+q.y)*sin(3.24*q.y-1.1*t));
  let slip=sqrt(flow)*reach*(vec2f(.87*spread,outward*1.51)+.84*eddy);
  var travel=tangent*slip.x+downstream*(slip.y+current);
  if(whirl.w!=0.){
    let r=(coord-whirl.xy)/whirl.z;
    let swirl=whirl.w*vec2f(-r.y,r.x)-draw*r;
    travel+=swirl*exp(.5*(1.-dot(r,r)))*film;
  }
  return travel;
}
`;var ce=`// Shared free-surface response where the sheet meets the plunge pool.
// The incoming momentum flux scales as Q times vertical speed. The
// square root converts to a length scale for the bulge and jet spread.
// A stopped or frozen stream adds no momentum.
fn plungePower(flow:f32)->f32{
  let speed=2.*g.jetSection.y*abs(g.cascadePhase.z)/g.physics.z;
  let mobility=1./(1.+.31*g.fluid.y*g.fluid.y);
  return min(1.64,flow*sqrt(speed/11.))*mobility;
}

// Follow the descending parcels in metres across the projected stream.
// In the pool the release phase is evaluated at flight fraction one.
// The wide lobes carry momentum, the narrow ones split their leading edge.
fn smoothCell(p:vec2f)->f32{
  let f=fract(p);
  return noise(floor(p)+.5+f*f*(3.-2.*f));
}
fn plungeTongue(across:f32,released:f32)->vec2f{
  let lane=across/max(.59,sqrt(g.breakupFlow.w));
  let roll=smoothCell(vec2f(1.36*lane+28.,released*3.73));
  let split=smoothCell(vec2f(3.51*lane+.42*roll,released*6.38+21.));
  let finger=smoothstep(.12,.88,.58*roll+.42*split);
  return vec2f(finger,split-.5);
}
fn plungeThrow(tongue:vec2f,power:f32)->f32{
  return g.jetSpray.z*power*(.054+.336*tongue.x+.109*tongue.y);
}

// Bubble clusters stretch over the curling rim. Project in the frame
// of the jet so the same detail moves down the sheet and out onto the
// surface. Filter the smallest cells using the world-space footprint.
fn plungeFroth(p:vec3f,pixel:f32)->vec3f{
  let tangent=g.impactAxis.xy;
  let axis=vec2f(-tangent.y,tangent.x);
  let along=dot(p.xz,tangent);
  let travel=dot(p.xz,axis)-.76*(p.y-poolStage());
  let clock=g.cascadePhase.y;
  let size=max(.45,sqrt(g.entrain.z));
  let phase=vec2f(along,travel)/size;
  let q=phase*4.34-vec2f(.64,5.51)*clock;
  let swirl=textureSampleLevel(grain,linear,(q*.74+3.1)/512.,0.).rg-.5;
  let curl=q+g.raft.y*vec2f(swirl.y,-swirl.x)*1.32;
  let eddy=noise(curl);
  let body=noise(curl*2.16+swirl*2.9);
  let fine=noise((curl+body*.57)*4.74);
  let cells=noise(curl*12.86+vec2f(eddy,body)*3.1);
  let mip=smoothstep(.005,.039,pixel/size);
  let air=.49*eddy+.31*body+.2*fine;
  let bead=mix(fine,.5,mip)+.64*(cells-.5)*(1.-mip);
  // A second projection carries fine bubbles even on nearly vertical
  // faces, where the downward and outward coordinates can cancel.
  let skin=vec2f(.91*along+.32*p.y,-.72*p.y+.83*dot(axis,p.xz));
  let film=textureSampleLevel(grain,linear,(skin*128./size+12.*swirl-vec2f(6.,42.)*clock)/512.,0.).rg;
  let glint=smoothstep(.71,1.,film.x)*film.y;
  let pores=(film.x-.5)*.77+glint;
  let lace=1.-smoothstep(.03,.29,abs(air+.37*(bead-.5)-.51));
  return vec3f(air,bead,lace*.27+pores*(1.-smoothstep(.003,.018,pixel/size)));
}

fn plungeLight(froth:vec3f,normal:vec3f,visibility:f32)->vec3f{
  let sky=skyTint()*(.38+.34*max(0.,normal.y));
  let beam=lightColor()*visibility*(.041+.092*sat(dot(normal,g.sun.xyz)));
  let density=sat(.59*froth.x+.41*froth.y);
  let pockets=g.jetAir.y*(.71*(froth.y-.5)+1.29*froth.z);
  let scattering=.32+1.03*froth.x+pockets;
  let bubbleLight=(sky+beam)*max(.24,scattering);
  let hollow=skyTint()*.16+finishTint()*.08;
  return mix(hollow,bubbleLight,.35+.65*smoothstep(.06,.45,density));
}
`;var U=`// Shared by the landscape, its shadow and the falling sheet. Distance d is
// measured upstream in metres, starting at the row that rolls over the sill.
const BRINK = vec3f(-.72,6.48,-3.26);
// Relief and its derivative along the rock. Evaluate in metres, independent
// of mesh resolution or animated lip width. The slope divides the current.
fn sillProfile(x:f32)->vec2f {
  let k=vec3f(2.32,5.71,10.37);
  let a=vec3f(.61,.26,.13);
  let phase=k*x+vec3f(-1.04,.67,.5*PI);
  return vec2f(dot(a,sin(phase)),dot(k*a,cos(phase)));
}
fn sillGroove(x:f32)->f32 {
  return sillProfile(x).x;
}
// Offset neighbouring shoals across the bed. The same relief controls the
// gravel, the standing waves and the white water just downstream of them.
fn riffle(d:f32,u:f32)->f32{
 let ledge=sin(4.6*u+d*.67);
 let bar=cos(5.1*u-d*1.32);
 let across=d+.48*ledge+u*.65+.24*bar;
 let peak=max(0.,cos(across*2.23+.73*sin(d*.89-2.7*u)));
 let shoal=smoothstep(-.69,.58,bar*.67+sin(8.7*u+d*.96)*.51);
 return g.streamBed.y*peak*peak*mix(.08,1.,shoal)*smoothstep(.66,2.24,d);
}
fn channelSection(d:f32)->vec3f {
  let span=g.channel.x;
  let u=min(1.,d/span);
  let head=smoothstep(.71,1.,u);
  let bend=g.inlet.w*min(1.,span/12.)*(sin(5.*u)*smoothstep(.0,.3,u)-.41*head);
  let widen=smoothstep(0.,min(4.5,span*.51),d);
  let width=mix(3.9*g.cascade.y,g.inlet.x*(1.+.052*sin(d*1.45)+.033*sin(d*2.7)),widen);
  let rise=(g.streamBed.x*d+.11)*smoothstep(0.,1.35,d);
  return vec3f(BRINK.x+bend,width*(.5-.21*head),BRINK.y+rise);
}
fn sillZ(x:f32,d:f32)->f32 {
  return BRINK.z-d+(.115*sin(x*2.11)+.053*sin(x*5.18))*(1.-smoothstep(0.,1.45,d));
}

// Shared with the falling sheet. Keep the derivative positive throughout
// the approach, including the narrowest and most strongly meandering bed.
fn siteCrest(u:f32,d:f32)->vec3f {
  if(g.fallSite.x==0. && g.fallSite.y==0.){return vec3f(0.);}
  let theta=2.73*u;
  let bank=4.*u*u;
  let shoulder=1.1*u*bank*bank*(1.-.7*smoothstep(0.,3.,d));
  let rim=g.fallSite.x*vec3f(sin(theta)-1.75*u+shoulder,0.,1.-cos(theta));
  let wide=g.fallSite.y*vec3f(3.1*u,0.,.23*sin(u*12.)+.17*sin(u*27.));
  let span=select(5.,min(5.,g.channel.x),g.channel.x>0.);
  return (rim+wide)*g.fallShape.x*(1.-smoothstep(0.,span,d));
}

// Invert only the transverse map at d = 0. Sample the longitudinal reach
// in world space so a bend or width change cannot fold a station backward.
// See brink() and upstreamDistance() in sim/channel.ts.
fn crestAt(x:f32)->vec3f {
  let offset=x-BRINK.x;
  let amount=g.fallSite.x*g.fallShape.x;
  let width=3.9*g.cascade.y+3.1*g.fallSite.y*g.fallShape.x;
  var u=clamp(offset/(width+.98*amount),-.5,.5);
  if(amount>0.){
    for(var i=0;i<4;i++){
      let side=17.6*u*u*u*u;
      let delta=width*u+amount*(sin(2.73*u)+u*(side-1.75))-offset;
      let slope=width+amount*(2.73*cos(2.73*u)-1.75+5.*side);
      u=clamp(u-delta/slope,-.5,.5);
    }
  }
  return siteCrest(u,0.);
}

// Horizontal distance to the nearest edge of the main sheet.
// Follow its changing width, forward throw and lateral drift so
// spray on a surface and beads leaving it agree as the feed changes.
fn sprayDistance(p:vec3f,fall:f32,feed:f32)->f32 {
  let speed=sqrt(feed/10.5);
  let reach=g.cascade.z*(1.48+.75*speed)*mix(1.,.52,sqrt(g.ice.x));
  let width=.5*g.jetSection.x*mix(.13+.87*speed,1.,g.ice.x)*(.94+fall*fall*g.cascadePhase.w);
  let crosswind=(.19+.38*g.jetFlight.x)*fall*fall;
  let across=max(0.,abs(p.x-BRINK.x-crosswind)-width);
  let z=BRINK.z+crestAt(p.x).z+fall*reach;
  return length(vec2f(across,p.z-z));
}

fn channelZ(x:f32,d:f32)->f32 {
  let span=min(5.,g.channel.x);
  if(d>=span || g.fallShape.x==0. || (g.fallSite.x==0. && g.fallSite.y==0.)){return sillZ(x,d);}
  let rim=crestAt(x);
  return sillZ(x-rim.x,d)+rim.z*(1.-smoothstep(0.,span,d));
}

// At d=0 the transverse coordinate is already known. Form the crest
// directly instead of inverting it again at every free-flight vertex.
fn channelHead(u:f32)->vec3f {
  let x=BRINK.x+3.9*u*g.cascade.y;
  let dry=1.-smoothstep(0.,.35,g.fluid.x);
  return vec3f(x,BRINK.y-.22*dry,sillZ(x,0.))+siteCrest(u,0.);
}
fn bankRift(x:f32,z:f32)->f32 {
  return sin(z*2.13+x)*.06+.065*sin(x*1.74-z*.7);
}

// Metres of clear liquid under the surface. The CPU sets the same
// projected core for contact, dye and the bed in both camera passes.
fn channelDraft(d:f32)->f32 {
  return mix(g.channel.z,g.inlet.y,smoothstep(0.,2.9,d));
}

// The reference channel has a 3 m half-width. Move both banks, their
// boulders and vegetation with the same deformed water coordinates.
fn riverBank(p:vec3f)->vec3f {
  // Without an upstream reach, bend the existing cap and abutment
  // together. Pin the foundations at the pool and the outside banks.
  if(g.channel.x==0.){
    let edge=smoothstep(5.53,6.35,p.y)*smoothstep(-4.67,-3.49,p.z);
    let rock=p+edge*vec3f(0.,.041,.115)*sillGroove(p.x);
    if(g.fallShape.x==0. || (g.fallSite.x==0. && g.fallSite.y==0.)){return rock;}
    let halfWidth=1.95*g.cascade.y+siteCrest(.5,0.).x;
    let shoulder=1.-smoothstep(.0,1.38,abs(p.x-BRINK.x)-halfWidth);
    let bend=smoothstep(.7,5.2,p.y)*smoothstep(-6.9,-3.54,p.z);
    return rock+vec3f(0.,0.,crestAt(p.x).z*shoulder*bend);
  }
  let d=max(0.,BRINK.z-p.z);
  let section=channelSection(d);
  let r=abs(p.x-BRINK.x);
  let edge=r-3.;
  let margin=smoothstep(5.,15.,edge);
  let u=clamp((p.x-BRINK.x)/6.,-.5,.5);
  let x=mix(section.x+2.*u*section.y+sign(p.x-BRINK.x)*max(edge,0.)+siteCrest(u,d).x,p.x,margin);
  let bed=channelDraft(d);
  let rift=bankRift(x,p.z);
  let toe=smoothstep(-.82,-.055,edge+rift);
  let rim=1.-smoothstep(.0,1.35,d);
  let bottom=mix(-bed*(1.-.68*riffle(d,(p.x-BRINK.x)/3.)),.22+rift,toe);
  let shelf=mix(bottom,.8+rift,smoothstep(-.08,1.6,edge));
  let spring=d+min(1.,g.channel.x*.07)*(.55+.33*sin(2.2*x)+.19*sin(4.1*x));
  let source=smoothstep(g.channel.x-1.19,g.channel.x-.16,spring);
  let hill=1.06+.29*sin(x*1.74)+.44*cos(p.z+x*.91);
  let height=mix(shelf,max(shelf,hill),source);
  let y=section.z+height+p.y-BRINK.y+.047*rim*sillGroove(x);
  let z=mix(channelZ(x,d),sillZ(x,d),smoothstep(1.2,5.,edge));
  // Bring the top course forward over the sloping face. Otherwise the
  // hidden channel row can peek through under the two rising banks, or
  // through the centre of the sill when a shut feed drops below the bed.
  let coping=rim*(.048+.113*toe);
  return vec3f(x,y,z+coping+max(0.,p.z-BRINK.z));
}
`;var Tt=`// Panel dimensions are in world meters. The dominant rest normal chooses
// the rolling plane. Shaded normals may move without moving the rivets.
struct MillSkin {color:vec3f,n:vec3f,rough:f32,metal:f32}
fn millSurface(p:vec3f,face:vec3f,n:vec3f,wet:f32,pixel:f32)->MillSkin{
 let bed=i32(g.scene.x);
 let zinc=bed==17;
 let concrete=bed==18;
 let ceramic=bed==19;
 let enamel=bed==20;
 let iron=bed==21;
 let steel=bed==14;
 let rusted=bed==15;
 let tread=bed==16;
 let angle=g.millStock.y;
 let axis=abs(face);
 let top=axis.y>max(axis.x,axis.z);
 let dx=select(vec3f(0.,0.,1.),vec3f(1.,0.,0.),top||axis.z>=axis.x);
 let dy=select(vec3f(0.,1.,0.),vec3f(0.,0.,1.),top);
 let x=dx*cos(angle)+dy*sin(angle);
 let y=dy*cos(angle)-dx*sin(angle);
 let uv=vec2f(dot(x,p),dot(y,p));
 let width=g.millStock.x*select(1.,.28,ceramic);
 let dim=vec2f(width,width*select(.61,1.,ceramic||iron));
 let panel=uv/dim;
 let cell=fract(panel)-.5;
 let block=floor(panel);
 let shade=noise(block+vec2f(.5));
 let distance=(.5-abs(cell))*dim;
 let edge=min(distance.x,distance.y);
 let aa=clamp(pixel*.64,.0003,.17);
 let resolved=1.-smoothstep(.01,.38,pixel/width);
 let seam=(1.-smoothstep(-aa,aa,edge-.009*g.millStock.z))*resolved*sat(g.millStock.z*7.);
 let bevel=exp(-edge*83./max(.12,g.millStock.z))*resolved*sat(g.millStock.z*4.);
 let raised=select(vec2f(0.,sign(cell.y)),vec2f(sign(cell.x),0.),distance.x<distance.y);
 var slope=raised*bevel;
 let b=noise(uv*vec2f(1.89,2.9)+2.*shade);
 let scar=fbm(uv*vec2f(6.1,3.1)+b*.93);
 let fine=1.-smoothstep(.002,.027,pixel);
 let scratch=(noise(uv*vec2f(2.1,191.))-.5)*fine*g.patinaWear.y;
 let runs=(noise(uv*vec2f(13.3,.93))-.47)*g.millCoat.x;
 let pores=(noise(uv*74.)-.5)*fine;
 let contact=sat((1.-smoothstep(.04,.68,p.y))*g.millRelief.z+wet*.52);
 let chips=g.patinaWear.z*(.43*bevel+.19*pores+scar+.13*shade);
 let oxide=g.patinaWear.w+select(0.,.33,rusted);
 let rust=smoothstep(.74,.99,scar*.71+oxide*.7+chips*.38+runs*.36+seam*.19)*sat(oxide*4.);
 let color=checkerTint(g.millCoat.z);
 var pigment=vec3f(.39,.442,.49);
 var rough=.51-.36*g.millCoat.y;
 var metal=.88;
 if(concrete){
  pigment=vec3f(.31,.295,.267)*(.85+.32*pores+.29*scar);
  metal=.015;rough=.83-.18*g.millCoat.y;
 }else if(ceramic){
  pigment=mix(vec3f(.62,.64,.71),color,.39+.15*b);
  metal=.0;rough=.41-.31*g.millCoat.y;
 }else if(iron){
  pigment=vec3f(.077,.078,.087)*(.76+.55*scar+.27*pores);
  rough=.68-.32*g.millCoat.y;
 }else if(rusted){
  pigment=vec3f(.21,.067,.027)*(.52+.74*scar+.23*b);
  rough=.74-.24*g.millCoat.y;metal=.41;
 }
 let period=g.millRelief.y;
 let pitch=uv/period;
 let patternFill=1.-smoothstep(.06,.51,pixel/period);
 if(tread){
  let signX=select(-1.,1.,fract(.5*(floor(pitch.x)+floor(pitch.y)))<.5);
  let f=(fract(pitch)-.5)*vec2f(1.,signX);
  let tile=vec2f(f.x+f.y,f.y-f.x)*vec2f(1.52,6.8);
  let strip=(1.-smoothstep(.54,1.13,dot(tile,tile)))*patternFill;
  slope+=strip*vec2f(-1.,signX)*tile.y*1.66;
  pigment*=.78+.51*strip;
 }
 if(zinc){
  let rib=6.283185*pitch.x;
  slope.x+=patternFill*.82*sin(rib);
  pigment=vec3f(.39,.49,.57)*(.84+.17*patternFill*cos(rib)+.27*pores);
 }
 if(!ceramic&&g.patinaWear.x>.0){
  let r=.026*g.patinaWear.x;
  let q=distance-vec2f(min(.056,.14*width));
  let head=(1.-smoothstep(r-aa,r+aa,length(q)))*resolved;
  pigment*=1.+head*select(.28,-.76,concrete);
  slope+=select(-1.,1.,concrete)*head*sign(cell)*q/max(.012,r);
 }
 let stripe=smoothstep(.24,.29,cell.y)*(1.-smoothstep(.4,.45,cell.y));
 let incline=(uv.x-uv.y)*.51/period;
 let bar=smoothstep(.48-min(.47,aa/period),.52+min(.47,aa/period),fract(incline));
 let paint=sat(g.millCoat.w+select(0.,.63,enamel));
 let glossy=paint*(1.-smoothstep(.29,.8,chips));
 pigment=mix(pigment,color*.63+.02,glossy);
 pigment=mix(pigment,mix(vec3f(.016),color*.93,bar),g.millRelief.x*stripe*patternFill*(1.-chips*.51));
 metal*=1.-glossy*.91;
 let decay=select(vec3f(.294,.058,.019),vec3f(.39,.39,.34),zinc||concrete||ceramic);
 pigment=mix(pigment,decay*(.5+.59*b+.35*pores),rust);
 pigment*=max(.14,1.+(shade-.5)*g.millRelief.w+.33*runs+scratch*select(.14,.29,steel));
 pigment=mix(pigment,select(vec3f(.016),vec3f(.21,.22,.18),ceramic),seam*.88);
 pigment*=1.-contact*select(.15,.45,concrete||iron);
 rough=mix(rough,.79,rust)* (1.-.41*contact)+.21*seam;
 let normal=mix(n,face,select(.79,.46,concrete||iron));
 let bump=x*slope.x+y*(slope.y+scratch*.39);
 let mapped=normalize(normal+.61*g.millStock.w*(bump-face*dot(bump,face)));
 return MillSkin(pigment,mapped,clamp(rough+g.finish.w,.076,.98),metal*(1.-rust*.91));
}
`;var Lt=`// Only the panorama pass and direct sky view evaluate the full sky.
fn woodland(dir:vec3f,lod:f32)->vec3f{
  let uv=vec2f(fract(0.53+(atan2(dir.x,-dir.z)+g.horizon.y)/(2.*PI)),0.5-asin(clamp(dir.y,-1.,1.))/PI+g.horizon.z);
  let coord=vec2f(clamp(fract(2.*uv.x),.001,.999),clamp(uv.y,.001,.999));
  let tex=material(coord,10+i32(uv.x*2.),lod).rgb;
  return pow(tex,vec3f(2.2))*(0.95+1.55*smoothstep(.7,1.,tex.g));
}

// A stable angular grid with a pixel-sized Gaussian footprint. Quiet at
// grazing latitudes and energy limited when the viewport gets very small.
fn starField(uv:vec2f)->f32{
 let grid=uv*vec2f(360.,180.);
 let cell=floor(grid);
 let seed=cell.x+cell.y*367.;
 let magnitude=hash(seed);
 let center=.23+.54*vec2f(hash(seed+72.1),hash(seed+672.3));
 let delta=(fract(grid)-center)*vec2f(max(.24,sin(PI*uv.y)),1.);
 let pixels=g.screen.y*.016;
 let width=.61+.37*pow(magnitude,19.)+pixels*.014;
 return exp(-dot(delta,delta)*pixels*pixels/(width*width))*smoothstep(.67,1.,magnitude)*
        (.19+1.7*pow(magnitude,18.))*smoothstep(.6,5.,pixels)*g.celestial.y;
}

fn skyRadiance(dir:vec3f,rough:f32)->vec3f {
  let day=g.scene.y<2.&&(g.orrery.x==0.||g.sun.y>-.06);
  let sun=sat(dot(dir,g.sun.xyz));
  // A panorama completely replaces the procedural sky underneath it.
  // Keep the cloud mask only for flashes that also light the panorama.
  var cloud=0.;
  if(g.horizon.x==0.||g.flash.x>.0001){
    let uv=dir.xz/(abs(dir.y)+0.17);
    cloud=smoothstep(0.39,0.81,fbm(uv*2.3+g.eye.w*0.016));
  }
  var color=vec3f(0.);
  if(g.horizon.x==0.){
    color=mix(skyTint()*0.98,skyTint()*vec3f(0.20,0.42,0.63),sat(dir.y*1.7));
    color+=cloud*skyTint()*0.74;
    if(day&&g.scene.z==0. && g.grove.w>0.){
      let leaves=woodland(dir,.48+rough*6.+g.skyGrade.z)*mix(vec3f(.98,1.,1.06),vec3f(1.,.65,.44),g.scene.y);
      color=mix(leaves,color,smoothstep(.33,.86,dir.y)*.54);
    }
    if (!day){
      let stars=starField(angles(dir))*(1.-smoothstep(.0,.22,rough));
      color=color*(0.05+0.65*pow(cloud,3.))+stars;
    }
    if(g.scene.z>0.){
      let center=normalize(vec3f(-0.28,0.42,-1.));
      let dist=length(dir-center);
      let ring=vec3f(0.6,0.86,1.0)*exp(-abs(dist-0.19)*78.);
      color+=ring*4.;
      if(dist<0.183){
        color=skyTint()*(0.02+pow(dist/0.183,8.)) * select(1.,0.07,g.scene.z==3.);
      }
    }
    if(g.style.w>=7.&&g.style.w<=9.){
      let coord=vec2f(atan2(dir.x,-dir.z),asin(clamp(dir.y,-1.,1.)));
      let stars=starField(angles(dir))*(1.-smoothstep(.0,.22,rough));
      let nebula=fbm(coord*4.+fbm(coord*8.));
      color=vec3f(.002,.004,.012)+stars+skyTint()*pow(nebula,5.)*g.air.w;
    }
  }else{
    let coord=vec2f(fract(.5+(atan2(dir.x,-dir.z)+g.horizon.y)/(2.*PI)),clamp(.5-asin(clamp(dir.y,-1.,1.))/PI+g.horizon.z,.002,.998));
    if(g.horizon.x>=13.){color=digitalSky(coord,rough);}
    else if(g.horizon.x<=6.){
      let tex=material(coord,12+i32(g.horizon.x),.4+rough*6.+g.skyGrade.z).rgb;
      color=pow(tex,vec3f(2.2))*(.94+smoothstep(.72,1.,tex.r)*.93);
    }else{
      let night=fbm(coord*vec2f(11.,32.)+fbm(coord*16.)*3.4);
      color=vec3f(.001,.005,.017)+starField(coord)*(1.-smoothstep(.0,.22,rough));
      if(g.horizon.x==7.){
        let a=coord.x*PI*2.;
        let curtain=coord.y-.32+.081*sin(5.*a+g.eye.w*.13)+.038*sin(11.*a-.24*g.eye.w);
        let fibers=.44+.74*noise(vec2f(coord.x*680.,g.eye.w*.41));
        color+=mix(vec3f(.26,.063,.67),vec3f(.024,.94,.52),sat(1.+curtain*8.))*exp(-abs(curtain)*12.)*fibers*night;
      }else if(g.horizon.x==12.){
        let tone=smoothstep(.13,.51,coord.y);
        color+=mix(vec3f(.044,.009,.115),vec3f(.69,.22,.29),tone);
        for(var i=0;i<4;i++){
          let x=f32(i);
          let ridge=.446+.047*x-.115*fbm(vec2f(coord.x*(24.+x*13.),x+8.));
          color=mix(color,vec3f(.16,.04,.235)*exp(-x*.94),smoothstep(ridge-.001,ridge+.001,coord.y));
        }
      }else if(g.horizon.x>=9.){
        let angle=g.galaxy.y;
        let rotated=vec3f(dir.x*cos(angle)-dir.y*sin(angle),dir.x*sin(angle)+dir.y*cos(angle),dir.z);
        let uv=vec2f(fract(.5+(atan2(rotated.x,-rotated.z)+g.horizon.y)/(2.*PI)),clamp(.5-asin(clamp(rotated.y,-1.,1.))/PI+g.horizon.z,.002,.998));
        var dust=vec3f(.13,.13,.23)*pow(night,2.);
        if(textureDimensions(milkyWay).x>=2048u){
          // Match the angular footprint of the 8K map on its 2K counterpart.
          let bias=f32(13u-textureNumLevels(milkyWay));
          let image=textureSampleLevel(milkyWay,linear,uv,max(0.,.28+g.skyGrade.z+rough*8.-bias)).rgb;
          dust=pow(max(vec3f(0.),image-.044),vec3f(2.32));
        }
        color+=dust*g.galaxy.x+g.galaxy.z*vec3f(.64,.11,.93)*pow(night,4.);
        if(g.horizon.x>=10.){
          let red=vec3f(1.,.012,.026);
          color=red*(dot(color,vec3f(.6,.93,.36))+.48*pow(night,3.))+vec3f(.029,.002,.034);
          if(g.horizon.x==10.&&g.orrery.x==0.){
            let disk=length(dir-normalize(vec3f(-.16,.25,-1.)))/(.133*g.galaxy.w);
            color+=red*(exp(-abs(disk-1.)*5.)*(1.+1.5*night)+.056);
            color+=vec3f(2.,.8,.29)*exp(-abs(disk-1.)*85.);
            color=mix(vec3f(.001,.0001,.002),color,smoothstep(.983,1.,disk));
          }
        }
      }else{color+=mix(vec3f(.09,.19,.52),vec3f(.47,.095,.27),noise(coord*6.))*pow(night,4.8)*(1.1+1.3*fbm(coord*117.));}
    }
  }
  let luminance=dot(color,vec3f(.2126,.7152,.0722));
  color=max(vec3f(0.),mix(vec3f(luminance),color,g.skyGrade.y));
  color*=g.horizon.w*pow(clamp(luminance/.18,.025,3.),g.skyGrade.x-1.);
  if(g.flash.x>.0001){
    let cone=pow(sat(dot(dir,normalize(vec3f(g.arcs.x,9.,-5.)-g.eye.xyz))),8.);
    color+=boltTint()*g.flash.x*g.flash.w*(.09+cloud*.37+cone*(.51+cloud*3.6));
  }
  if(g.orrery.x>0.&&g.horizon.x>0.&&g.horizon.x<=6.){
    color*=mix(vec3f(.016,.035,.09),vec3f(1.),smoothstep(-.16,.1,g.sun.y)*(.07+.93*g.orrery.z));
  }
  color+=companionSky(dir);
  color=planetariumLight(dir,rough,color);
  color=planetariumSky(dir,rough,color);
  if(g.lunarDisc.x>0.||g.veilSky.x>0.){color=moonfallSky(dir,rough,color);}
  color=foundryClouds(dir,rough,color);
  if(g.halo.x+g.halo.y+g.iceLight.z+g.iceLight.w>0.){
    color+=iceOptics(dir,rough);
  }
  if(g.moonAir.y+g.moonAir.z>0.){color+=lunarAir(dir,rough);}
  if(modelView()){
    let level=round(sat(abs(dir.y)*1.77)*g.vrSky.w)/g.vrSky.w;
    let wash=.5+.49*cos(g.vrSky.z+vec3f(0.,-2.0944,2.0944));
    let zenith=select(wash*.28,wash.zyx*.05,dir.y<0.);
    color=mix(color,mix(.4+wash*.76,zenith,sqrt(level)),g.vrSky.y);
  }
  // The striped disc stands in for the visible highlight, leaving sun illumination intact.
  if(g.neon.x>0. || g.neonSun.x>0.){color=neonSky(color,dir);}
  if(g.orrery.x>0.){return gradeTarget(color,g.skyTintGrade);}
  return gradeTarget(color,g.skyTintGrade)+(1.-g.neonSun.x)*lightColor()*(g.airOptics.w*(pow(sun,8.)*0.21+pow(sun,170.)*1.7)+smoothstep(1.-.0004*g.ambient.z*g.ambient.z,1.-.00005*g.ambient.z*g.ambient.z,sun)*15.*exp(-rough*32.));
}

@fragment fn captureSky(q:Quad)->@location(0) vec4f{
  let azimuth=(q.uv.x-.5)*2.*PI;
  let elevation=(.5-q.uv.y)*PI;
  let dir=vec3f(sin(azimuth)*cos(elevation),sin(elevation),-cos(azimuth)*cos(elevation));
  return vec4f(skyRadiance(dir,0.),1.);
}
@fragment fn filterSky(q:Quad)->@location(0) vec4f{
  return vec4f(textureSampleLevel(radianceMap,linear,q.uv,0.).rgb,1.);
}
@fragment fn atmosphere(q:Quad)->ZonePixel {
  var dir=ray(q.uv);
  dir.y*=1.-2.*g.detail.z;
  let skyColor=gradeLayer(skyRadiance(dir,0.),Z_SKY,24.,0.,0.,q.pos.xy);
  let far=distantTerrain(dir,skyColor,q.pos.xy);
  return ZonePixel(vec4f(far.rgb,1.),vec4f(far.sky,1.-far.sky,0.,1.),vec4f(0.,0.,0.,1.),vec4f(far.gate,0.,0.,1.));
}
struct Geometry {
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) kind: vec2f,
}
struct Varyings {
  @builtin(position) pos:vec4f,
  @location(0) world:vec3f,
  @location(1) normal:vec3f,
  @location(2) kind:vec2f,
  @location(3) local:vec3f,
  @location(4) @interpolate(linear) tri:vec3f,
  @location(5) motion:f32,
}

fn triplanar(p:vec3f,w:vec3f,layer:i32,lod:f32)->vec3f{
  return material(p.zy,layer,lod).rgb*w.x+
    material(p.xz,layer,lod).rgb*w.y+
    material(p.xy,layer,lod).rgb*w.z;
}
// Use the analytic velocity of the two gust harmonics, tip flutter
// and travel along the stem. This keeps speed uniform at pause and
// independent of the display refresh rate. The fan adds steady bend.
fn windSample(p:vec3f,bend:f32,phase:f32)->vec4f{
  let t=g.eye.w*g.breeze.x*g.cycle.x;
  let axis=vec2f(cos(g.breeze.y),sin(g.breeze.y));
  let offset=dot(p.xz,axis)*4.6/g.flex.y;
  let gust=1.+g.breeze.z*sin(2.*PI*t/g.breeze.w-offset*.43);
  let motion=sin(t*1.67-offset+phase*.21)+.31*sin(t*2.71+p.z+phase);
  let flutter=.32*g.flex.x*sin(t*7.3+p.x*4.35+phase*2.);
  let bendScale=g.forest.w*bend*(.032+abs(g.physics.y)*.033);
  let d=axis*bendScale*(motion*gust+flutter+.48*g.physics.y);
  let delta=vec3f(d.x,bendScale*flutter,d.y+.18*bendScale*sin(t+phase))+.025*bend*fanVelocity(p);
  var speed=0.;
  let range=g.gradeRange[2].xy;
  if((g.gradeMaster.x>0. && g.gradeMode.z==4.) ||
     ((range.x>0.||range.y<30.) && (g.gradeMaster.x>0.||g.coverage.y>0.||g.revealOptics.y>0.))){
    let freq=2.*PI/g.breeze.w;
    let swell=g.breeze.z*freq*cos(freq*t-offset*.43);
    let flex=1.67*cos(t*1.67-offset+phase*.21)+.31*2.71*cos(t*2.71+p.z+phase);
    let tip=.32*7.3*g.flex.x*cos(t*7.3+p.x*4.35+phase*2.);
    let v=axis*(flex*gust+motion*swell+tip);
    speed=abs(g.breeze.x*g.cycle.x*bendScale)*length(vec3f(v.x,tip,v.y+.18*cos(t+phase)));
  }
  return vec4f(delta,speed);
}
fn windBend(p:vec3f,bend:f32,phase:f32)->vec3f{return windSample(p,bend,phase).xyz;}
fn displace(v:Geometry,speed:ptr<function,f32>)->vec3f {
  // Most bank vertices are fixed stone. Its position is already final
  // in unwarped space, unless a negative shade marks a river bank.
  if(v.kind.x==0. && v.kind.y>=0. && g.pattern.x==0. && g.scene.z<2.){return v.p;}
  var p=v.p;
  if((v.kind.x==RELIEF && (u32(g.museum.w)&(1u<<(u32(v.kind.y)>>21u)))==0u) ||
     (v.kind.x==RELIEF_SETTING && (u32(g.museum.w)&8u)==0u)){
    // No image or disabled by the artist. Collapse the fitted stone in
    // all passes, exposing the original unbroken wall underneath it.
    return vec3f(0.,-80.,0.);
  }
  // Only the original fret at the center of the gallery moves aside.
  // The finish IDs still round to carved stone (5) and jade (12).
  if((u32(g.museum.w)&1u)!=0u && (v.kind.x==6.+5.25/256. || v.kind.x==6.+12.25/256.)){
    return vec3f(0.,-80.,0.);
  }
  if(v.kind.y<0.){p=riverBank(p);}
  let kind=floor(v.kind.x);
  if(kind>=20.&&kind<=23.){return shootPoint(v,kind,speed);}
  if(kind>=13.&&kind<=15.){return creeperPoint(v,kind,speed);}
  if(kind>=7.){
    let density=select(select(g.forest.y,g.forest.x,kind==7.||kind==11.||kind==12.),g.forest.z,kind==10.);
    if(fract(v.kind.x)>=density){return vec3f(0.,-80.,0.);}
    // Exclude the same tuft in the view, mirror and sun whenever the
    // free outlets are present, independent of pulses, wind and ice.
    if((kind==8.||kind==9.) && v.kind.y>=8388608. && g.plunging.z==0.){return vec3f(0.,-80.,0.);}
    let sprout=plantProgress(select(p,v.n,kind==10.||kind==11.),fract(v.kind.x)*731.);
    if(sprout<=0.){return vec3f(0.,-80.,0.);}
    if(kind==10.){
      if(g.hemp.x>0.){
        let code=u32(v.kind.y);
        let side=(code>>16u)&3u;
        if(code>=8388608u){
          if(g.hemp.y==0.){return vec3f(0.,-80.,0.);}
          p-=bractOffset(code)*vec3f(.81,.75,.81)*(1.-g.hemp.y);
        }else if(side!=3u && g.hemp.x!=1.){
          let arm=hempAxis(code);
          let w=f32((code>>5u)&31u)*.002*(g.hemp.x-1.)*(f32(side)-1.);
          p+=vec3f(-arm.y,0.,arm.x)*w;
        }
      }
      // Scale detailed plants about the surface, keeping the collar
      // steady across growth and live height changes. See groundPlants.
      let pivot=v.n+vec3f(0.,select(0.,.074,g.hemp.x>0.),0.);
      p=pivot+(p-pivot)*vec3f(g.grove.y,g.grove.x,g.grove.y)*sprout;
    }
    if(kind==11.){p=v.n+(p-v.n)*sprout;}
    if(kind==8.||kind==9.){p.y-=max(.0,length(v.n)-1.)*(1.-sprout);}
  }
  if(kind>=7. || kind==3. || kind==1.){
    let blade=kind==8.||kind==9.;
    let rooted=select(sat(p.y*.83),sat(length(v.n)-1.),blade);
    let stalk=kind==10.||kind==11.;
    let bend=select(rooted,smoothstep(.056,.97,p.y-v.n.y),stalk);
    let amount=select(select(1.,g.flex.w,kind==8.||kind==9.),g.leaves.x,kind==10.);
    var at=p;
    if(stalk){
      // Keep a whole ring and the bases of its leaves in phase.
      let d=p.xz-v.n.xz;
      let arm=d*smoothstep(.006,.048,dot(d,d));
      at=vec3f(v.n.x+arm.x,p.y,v.n.z+arm.y);
    }
    let sample=windSample(at,bend,fract(v.kind.x)*5.);
    p+=sample.xyz*amount;
    *speed=sample.w*abs(amount);
    // Independent tip torsion. Weight goes to zero at the petiole, and
    // folded edges have the same phase in the mirror and sun cameras.
    if(kind==10. && g.hemp.x>0. && g.flex.x>0.){
      let code=u32(v.kind.y);
      let side=(code>>16u)&3u;
      if(code<8388608u && side!=3u){
        let u=f32(code>>18u)/24.;
        let rate=g.breeze.x*g.cycle.x*9.7;
        let phase=g.eye.w*rate+f32((code>>10u)&63u)*.612+2.1*u;
        let wave=.007*g.flex.x*g.forest.w*amount*bend*u*u*(.77+.23*f32(side));
        p.y+=wave*sin(phase);
        *speed+=abs(rate*wave*cos(phase));
      }
    }
  }
  // Remove entire weathered facing stones together in every pass. The
  // continuous backing course remains in place behind each lost block.
  if(v.kind.x==6.4375 && hash(v.kind.y*1137.21)<.32*g.masonry.y*g.masonry.y){
    return vec3f(0.,-80.,0.);
  }
  if(v.kind.x==5.125&&v.kind.y>=164.&&v.kind.y<171.){p=machineMotion(p,v.kind.y,false);}
  if(v.kind.x==5.125 && v.kind.y>=92. && v.kind.y<=95.){
    let id=i32(v.kind.y);
    if(id==95){
      // A normalised station on the quay. Bend it with the live river.
      let u=p.z;
      let d=u*select(2.49,g.channel.x,g.channel.x>0.);
      var bed=vec3f(BRINK.x,1.95*g.cascade.y,BRINK.y);
      if(g.channel.x>0.){bed=channelSection(d);}
      let x=bed.x+sign(p.x)*(bed.y+abs(p.x)-1.-.061);
      p=vec3f(x,bed.z+p.y,channelZ(x,d));
    } else {
      p.y+=g.skyPort.y*5.98*select(1.,0.,id==94&&p.y>8.);
    }
  }
  if(v.kind.x==5.){
    if(g.scene.z==0.){return vec3f(0.,-100.,0.);}
    p.y+=sin(g.eye.w*0.53+p.x)*0.6;
  }
  if(v.kind.x>=5.25&&v.kind.x<6.){p=waterfrontMotion(p,v.kind.x,true);}
  if(v.kind.x>=6.+17./256.&&v.kind.x<=6.+19./256.){p=forgeMotion(p,v.kind.x,true);}
  return warp(p);
}
@vertex fn shadowVS(v:Geometry)->@builtin(position) vec4f {var ignore=0.;return g.light*vec4f(displace(v,&ignore),1.);}
// Use the pool tessellation for the substrate as well as the film.
// Identical sample positions keep a sub-millimetre film above the bed.
@vertex fn floorVS(@builtin(vertex_index) id:u32)->Varyings {
  let n=u32(g.detail.x);
  let ij=vec2f(f32(id%(n+1u)),f32(id/(n+1u)));
  let coord=(ij/f32(n)-.5)*g.pool.x+vec2f(0.,g.pool.y);
  let p=vec3f(coord.x,floorSample(coord).x,coord.y);
  let grad=floorGradient(coord,0.);
  let normal=normalize(vec3f(-grad.x,1.,-grad.y));
  let world=warp(p);
  return Varyings(clip(world),world,normal,vec2f(-2.,1.),p,vec3f(1.),0.);
}
@vertex fn rockVS(v:Geometry,@builtin(vertex_index) vid:u32)->Varyings {
  var speed=0.;
  var p=displace(v,&speed);
  // Unindexed procedural terrain is stored as triples. Project barycentric
  // weights linearly in screen space to keep wires a constant pixel width.
  let tri=select(vec3f(0.),vec3f(1.),vec3u(vid%3u)==vec3u(0u,1u,2u));
  let id=select(floor(v.kind.x),v.kind.x,floor(v.kind.x)==6.);
  var normal=v.n;
  var shade=abs(v.kind.y);
  if(id==0.){
    if(v.kind.y>2.){
      let code=u32(v.kind.y);
      shade=f32(code&4095u)/2048.;
      if((g.style.x==3.||g.style.x==4.)&&g.scene.x<=1.){
        let slope=shootNormal(vec2f(f32((code>>12u)&63u),f32(code>>18u))/63.);
        normal=normalize(mix(v.n,slope,select(.68,.84,g.scene.x==1.)));
      }
    }
    return Varyings(clip(p),p,normal,vec2f(id,shade),v.p,tri,speed);
  }
  if(v.kind.x==6.&&v.kind.y==10.&&g.style.w==12.){p.z-=.19*stationRecess(v.p);}
  if(v.kind.x==5.125&&v.kind.y>=164.&&v.kind.y<170.){normal=machineMotion(normal,v.kind.y,true);}
  if(v.kind.x>=5.25&&v.kind.x<6.){normal=waterfrontMotion(normal,v.kind.x,false);}
  if(v.kind.x>=6.+17./256.&&v.kind.x<=6.+19./256.){normal=forgeMotion(normal,v.kind.x,false);}
  var local=v.p;
  if(id==RELIEF){
    let code=u32(v.kind.y);
    local=vec3f(vec2f(f32(code&1023u),f32((code>>10u)&1023u))/1023.,f32((code>>20u)&1u));
    shade=f32(code>>21u);
  }
  if(id>=20.&&id<=23.){
    let code=u32(v.kind.y);
    let seed=hash(v.kind.x*291.+f32(code&2047u)*41.);
    if(id==20.||id==23.){
      normal=shootNormal(vec2f(f32((code>>11u)&63u),f32((code>>17u)&63u))/63.);
      let step=select(0.,1.,any(v.n!=v.p));
      let station=f32(code&31u)+select(step,.5,(code&8388608u)!=0u);
      local=vec3f(station,fract(v.kind.x)*79.,0.);
    }else if(id==21.){
      let profile=(code>>11u)&31u;
      local=vec3f(f32(profile/3u)*.125,f32(profile%3u)*.5,seed);
      normal=shootNormal(vec2f(f32((code>>16u)&15u),f32(code>>20u))/15.);
    }else{
      local=vec3f(shootUV(code),seed);
      normal=vec3f(0.,1.,0.);
    }
    shade=.86+.28*seed;
  }
  if(id>=13.&&id<=15.){
    normal=normalize(vec3f(.24+.58*sin(v.kind.x*61.),.54+.33*cos(v.kind.x*821.),.81));
    shade=.64+.4*hash(v.kind.x*33.+v.kind.y*121.);
  }
  if(id==8.||id==9.||id==10.||id==11.){
    let stalk=id==10.||id==11.;
    let code=u32(shade);
    let across=(code>>16u)&3u;
    let stem=across==3u;
    shade=f32(code&65535u)/32768.;
    local=vec3f(f32((code>>18u)&31u)/24.,f32(across)-1.,select(shade,-1.,stem));
    let h=select(sat(length(v.n)-1.),sat(v.p.y-v.n.y),stalk);
    let dir=v.p-v.n;
    normal=select(normalize(v.n),normalize(vec3f(dir.x,select(.4,.001,stem),dir.z)),stalk);
    if(stem){
      local.y=dot(normal.xz,vec2f(.78,.62));
      local.z=-1.-hash(dot(v.n,vec3f(371.,73.,511.)));
    }
    if(id==10.&&g.hemp.x>0.){
      if(code>=8388608u){
        let part=(code>>21u)&3u;
        let offset=bractOffset(code);
        normal=normalize(vec3f(offset.x,.004+offset.y*.17,offset.z));
        // Keep the full rest position. The stems stand less than a metre
        // from the root, so each part fits its own interval on the Z axis.
        local=vec3f(dir.xy,dir.z-4.*f32(max(part,1u)));
        shade=select(.75,1.11,part!=0u);
        if(part==3u){
          local=sugarLocal(code);
          normal=normalize(vec3f(offset.x,.09,offset.z));
          shade=.73+.28*local.x;
        }
      }else{
        shade=f32(code&31u)/24.;
        if(stem){
          let axis=hempAxis(code);
          let up=(f32((code>>5u)&31u)-16.)/15.;
          let flat=axis*sqrt(max(0.,1.-up*up));
          normal=normalize(vec3f(flat.x,up*g.grove.y/g.grove.x,flat.y));
          local.y=dot(axis,vec2f(.78,.62));
        }else{
          local=fanLocal(code);
          normal=fanNormal(code,local.x);
          shade=.85+.16*local.x+.23*(local.z-.5)*g.living.z;
        }
      }
    }
    shade*=exp(-1.03*g.living.y*(1.-smoothstep(.0,.36,h)));
    shade*=1.+g.living.z*(hash(fract(v.kind.x)*827.)-.5)*.56;
  }
  return Varyings(clip(p),p,normal,vec2f(id,shade),local,tri,speed);
}
// Weathering follows world coordinates so veins stay on the stone during camera motion.
fn patina(c:vec3f,p:vec3f,n:vec3f,plant:bool)->vec3f{
  let uv=(p.xy+p.z*vec2f(.58,.73))*g.style.z;
  let mineral=fbm(uv*2.4);
  let wear=fbm(uv*14.+mineral*5.);
  let luminance=dot(c,vec3f(.24,.68,.08));
  let gold=vec3f(1.,.53,.088);
  if(plant){
    let aged=smoothstep(.16,.82,mineral+.23*n.y);
    return mix(c, (.016+1.7*luminance)*mix(vec3f(.31,.33,.18),gold,aged),sat(.85*g.game.z));
  }
  let seam=1.-smoothstep(.006,.033,abs(mineral+.13*wear-.58));
  let edge=pow(sat(n.y+.14),4.)*smoothstep(.43,.72,wear);
  let gilt=(seam*.48+edge*.72)*smoothstep(.25,.6,wear)*g.game.z;
  return mix(c,vec3f(.67,.76,.8)*luminance,.67)+gold*gilt*(.18+luminance);
}
// A world-space grain keeps cut layers aligned across boulders and scanned stone.
fn modelSurface(p:vec3f,n:vec3f,view:vec3f,base:vec3f,lit:vec3f,tri:vec3f)->vec3f {
 let facet=cross(dpdx(p),dpdy(p));
 let normal=facet*inverseSqrt(max(1e-16,dot(facet,facet)));
 let side=select(-1.,1.,dot(normal,view)>0.);
 let f=normalize(mix(n,normal*side,g.workstation.x)+vec3f(0.,1e-6,0.));
 let spec=pow(sat(dot(reflect(-view,f),view)),g.workstation.w);
 let head=sat(dot(f,view));
 let fill=sat(dot(f,g.sun.xyz));
 let tone=round(dot(base,vec3f(2.3,5.8,.8))+.64*round(p.y));
 let scale=select(.64,.31,g.style.x==POLYGON);
 let color=.55+.47*cos(g.modeler.z+tone*1.51+vec3f(0.,-2.094395,2.094395));
 let pigment=mix(base,color*scale,g.modeler.y);
 let diffuse=.14+.83*fill+.64*g.workstation.y*head;
 var result=mix(lit,pigment*diffuse,g.wire.w)+.83*g.workstation.z*spec;
 let d=length(p-g.eye.xyz);
 let mist=1.-exp(-.079*g.vrSky.x*d);
 let horizon=.43+.36*cos(g.vrSky.z+vec3f(0.,-2.0944,2.0944));
 result=mix(result,horizon,mist);
 let bary=tri/max(fwidth(tri)*g.sampling.x,vec3f(.00001));
 let near=min(bary.x,min(bary.y,bary.z));
 let line=1.-smoothstep(g.wire.y*.45-.46,g.wire.y*.45+.46,near);
 let wire=.72+.71*cos(g.wire.z+vec3f(0.,-2.0944,2.0944));
 return mix(result,wire,g.wire.x*line*(1.-mist));
}
fn stoneFinish(p:vec3f,c:vec3f,eye:vec3f,n:vec3f)->vec4f {
 let uv=vec2f(p.x+.63*p.z,p.y-.27*p.x)*g.style.z;
 let node=fbm(uv*2.3);
 let face=1.-abs(dot(n,eye));
 let mineral=.5+.5*cos(vec3f(0.,-2.09,2.09)+10.*node+face*6.);
 let stripe=abs(sin(uv.y*6.+node*12.));
 let vein=1.-smoothstep(.015,.14,stripe);
 let grain=noise(uv*93.);
 var base=vec3f(.14,.27,.42);
 var polish=.31;
 switch i32(g.scene.x) {
   case 6:{base=vec3f(.24,.335,.37)+mineral*(.39+.4*grain);polish=.15;}
   case 7:{base=mix(vec3f(.57,.181,.055),vec3f(.046,.242,.191),smoothstep(.42,.62,node+.12*grain));polish=.22;}
   case 8:{base=mix(vec3f(.63,.616,.57),vec3f(.055,.083,.12),sat(vein+.27*node));polish=.26;}
   case 9:{base=mix(vec3f(.007,.078,.034),vec3f(.1,.42,.29),node*.92)+.085*vein;polish=.19;}
   case 10:{base=mix(vec3f(.27,.038,.47),vec3f(.83,.31,.039),smoothstep(.42,.64,node))*(.58+.47*floor(stripe*3.)/2.);polish=.14;}
   case 11:{base=vec3f(.047,.039,.036)*(.46+node)+vec3f(.89,.091,.003)*vein*grain;polish=.76;}
   case 12:{base=mix(vec3f(.19,.049,.014),vec3f(.53,.172,.049),node)*(.8+.32*grain);polish=.64;}
   default:{base=vec3f(.083,.129,.17)*(.45+.2*floor(node*6.)+.23*sin(uv.y*68.+node*5.));polish=.47;}
 }
 let damp=(1.-smoothstep(0.,1.84,p.y))*g.fx.x;
 return vec4f(mix(c,base*(.51+node*.7+.21*grain),.86)*(1.-damp*.32),mix(polish,.127,damp));
}
fn canyonStrata(p:vec3f,base:vec3f)->vec3f{
 let layer=p.y*1.3+.13*p.x+.051*p.z+.18*noise(p.xz*.64);
 let bands=fract(layer);
 let color=mix(vec3f(.314,.066,.028),vec3f(.75,.317,.125),hash(floor(layer)));
 let seam=1.-smoothstep(.017,.09,abs(bands-.22));
 let grain=fbm(vec2f((p.x+p.z)*5.,p.y*12.));
 let shelf=.24+.23*noise(vec2f(layer*31.,p.x*.49))+.36*seam+.83*grain;
 return mix(base,base*.46+color*shelf,.59);
}
fn bedColor()->vec3f {
  if(g.scene.x==5.){return vec3f(.74,.51,.233);}
  if(g.scene.x==1.){return vec3f(0.53,0.82,0.98);}
  if(g.scene.x==2.){return vec3f(0.51,0.19,0.066);}
  if(g.scene.x==3.){return vec3f(0.033,0.023,0.04);}
  if(g.scene.x==4.){return vec3f(0.56,0.58,0.62);}
  return vec3f(0.125,0.135,0.123);
}
@group(0) @binding(6) var<storage,read> moisture:array<vec4f>;
// The solver stores values at grid vertices. Reconstruct them continuously
// across the rock instead of stamping a square wet patch per impact.
fn wetSample(id:i32)->vec4f{
  let sample=moisture[id];
  return vec4f(sample.xyz,rockWetness(sample.w));
}
fn waterField(p:vec2f)->vec4f {
  let n=i32(g.detail.x);
  let uv=(p-vec2f(0.,g.pool.y))/g.pool.x+.5;
  let q=clamp(uv*g.detail.x,vec2f(0.),vec2f(g.detail.x-1.));
  let cell=min(vec2i(q),vec2i(n-2));
  let id=cell.y*n+cell.x;
  let f=q-vec2f(cell);
  let a=mix(wetSample(id),wetSample(id+1),f.x);
  let b=mix(wetSample(id+n),wetSample(id+n+1),f.x);
  return mix(a,b,f.y);
}
// Each slot packs two consecutive heights, with an exposed stone and
// a sheltered pore at each height. Interpolate before shading so a slow
// drawdown never exposes the 6 cm sample grid as horizontal steps.
fn floodBand(i:u32)->vec2f{
  let bands=g.highWater[i>>1u];
  return select(bands.xy,bands.zw,(i&1u)!=0u);
}

fn retainedWater(p:vec3f,face:vec3f,broad:f32,fine:f32,pixel:f32)->vec3f{
  if(p.y<poolStage()-.08||p.y>2.07){return vec3f(0.);}
  let edge=.5*g.pool.x-max(abs(p.x),abs(p.z-g.pool.y));
  if(edge<=0.){return vec3f(0.);}
  // Capillary fringe follows the same pits as the rock material. The
  // narrow detail fades with distance to keep a steady edge in motion.
  let detail=1.-smoothstep(.011,.094,pixel);
  let wick=.012+.11*broad+.077*(fine-.5)*detail;
  let h=clamp((p.y-wick+.24)/.06,0.,35.);
  let i=min(u32(h),34u);
  let levels=mix(floodBand(i),floodBand(i+1u),h-f32(i));
  let shelter=smoothstep(.33,.76,.71*broad+.29*mix(.5,fine,detail));
  let ledge=smoothstep(.32,.81,face.y);
  let wet=mix(levels.x,levels.y,sat(shelter+.37*ledge));
  let mask=smoothstep(0.,.36,edge)*smoothstep(-.08,.06,p.y-poolStage())*
    (1.-smoothstep(1.87,2.04,p.y-wick));
  return mask*vec3f(wet*g.flood.y,shelter*levels.y*g.flood.z,
    ledge*shelter*levels.y*g.flood.y);
}

fn floodStain(base:vec3f,memory:vec3f)->vec3f{
  return base*mix(vec3f(1.),vec3f(.31,.83,.28),memory.y);
}

// A fresh film fills the pits just above a wave crest. Spray reaches
// farther up the face and drains back slowly with the solver's wetness.
fn shoreFilm(p:vec3f,face:vec3f,broad:f32,fine:f32,pixel:f32)->f32 {
  let amount=g.fx.x*openWater();
  let bank=p.y-poolStage();
  if(amount<=0.||bank<-.56||bank>1.1||g.scene.z>=2.||g.pattern.x!=0.){return 0.;}
  let edge=g.pool.x*.5-max(abs(p.x),abs(p.z-g.pool.y));
  if(edge<=0.){return 0.;}
  // Reach one cell out from the solid side to sample the reflected wave.
  let sampleAt=p.xz+face.xz*min(.19,g.pool.x/g.detail.x);
  let wave=waterField(sampleAt);
  let rise=sat(wave.y*.53)*g.waves.x;
  var level=(poolSwell(p.xz-.1*face.xz).x+wave.x)*g.waves.x+whirlSurface(p.xz).x;
  if(g.checkTone.y>0.){
    let cell=floorSample(sampleAt);
    if(cell.y<.0001){return 0.;}
    level=cell.x+cell.y;
  }
  let wick=.032+.115*broad+.092*(fine-.5)+.19*wave.w+.055*rise;
  let fade=.036+.62*min(pixel,.13);
  let height=p.y-level;
  let film=(1.-smoothstep(wick-fade,wick+fade,height))*smoothstep(-.42,-.035,height);
  return amount*film*smoothstep(0.,.26,edge)*(1.-smoothstep(.62,1.1,bank));
}
// Darken the stone beneath the crown and the attached part of the
// redirected jet. Test distance in 3-D so a detached thread doesn't
// project a wet stripe across the rock behind it.
fn shelfFilm(p:vec3f,fine:f32,pixel:f32)->f32{
  if(g.fx.x<=0.||p.y<0.||p.y>4.7||p.z< -3.4||p.z>1.9||
     g.rockLand[0].z+g.rockLand[1].z+g.rockLand[2].z<=0.){return 0.;}
  var wet=0.;
  for(var jet=0u;jet<3u;jet++){
    if(g.rockLand[jet].z<=0.){continue;}
    let base=jet*30u+12u;
    let hit=g.rockTrace[base];
    let width=g.rockTrace[base+1u].w;
    if(width<=0.||abs(p.x-hit.x)>1.6||p.y>hit.y+.38){continue;}
    let flow=arrivalFlow(hit.w)*flowPulse(g.cascadePhase.x-hit.w*g.physics.z);
    let breadth=.17+.46*freeOutlet(jet+1u).y*g.cascade.y*min(1.,sqrt(flow/10.5));
    let aspect=vec3f(.28/breadth,1.,1.);
    var distance2=1.;
    var a=hit.xyz;
    for(var k=1u;k<5u;k++){
      let b=g.rockTrace[base+k].xyz;
      let v=(b-a)*aspect;
      let q=(p-a)*aspect;
      let r=q-v*sat(dot(v,q)/max(.0001,dot(v,v)));
      distance2=min(distance2,dot(r,r));
      a=b;
    }
    let film=1.-smoothstep(.095,.32+min(.1,pixel),sqrt(distance2)+.12*(fine-.5));
    wet=max(wet,film*width*smoothstep(.005,1.3,flow));
  }
  return g.fx.x*sat(g.entrain.w*1.6)*wet;
}
// Wetting and short-range occlusion at the upper waterline. The pool
// moisture grid does not reach this far up. Locate the actual shaped rim
// first so a narrow pour does not lacquer the entire face of the cliff.
fn sillFilm(p:vec3f,broad:f32,fine:f32,pixel:f32)->vec2f {
  let liquid=openWater();
  if(liquid<=0. || p.y<5.38 || p.y>7.26 || p.z< -5.84 || p.z>.76 ||
     abs(p.x-BRINK.x)>6.74 || g.scene.z>=2. || g.pattern.x!=0.){return vec2f(0.);}
  let rim=crestAt(p.x);
  let river=g.channel.x>0.;
  let z=select(BRINK.z,sillZ(p.x-rim.x,0.),river)+rim.z;
  let advance=p.z-z;
  if(advance< -2.51 || advance>.84){return vec2f(0.);}
  let d=max(0.,-advance);
  var section=vec3f(BRINK.x,1.95*g.cascade.y,BRINK.y);
  if(river){section=channelSection(d);}
  let width=section.y+siteCrest(.5,d).x;
  let margin=width-abs(p.x-section.x);
  let high=sillGroove(p.x);
  let edge=.19*(broad-.5)+.12*(fine-.5);
  let head=section.z+.054*g.jetEdge.x*high;
  let feed=arrivalFlow(0.)*flowPulse(g.cascadePhase.x);
  let flow=smoothstep(.01,1.4,feed);
  let reach=g.cascade.z*(1.48+.75*sqrt(feed/10.5));
  let t=max(0.,advance-.093*high)/max(.2,reach);
  let h=p.y-head+g.jetSection.y*t*t;
  let fade=.042+.52*min(.13,pixel);
  let height=1.-smoothstep(.065+edge-fade,.17+edge+fade,h);
  let drain=smoothstep(-1.03,-.19,p.y-head+.39*(broad-.5)+.16*(fine-.5));
  var shoulder=smoothstep(-.22,.1,margin+edge);
  // The short feeder can also spill through the three upper notches.
  // Match stream() and gather. The fourth notch is on the lower shelf.
  if(!river && g.style.w!=12. && g.plunging.z==0. && margin<.26){
    let side=sat(g.entrain.w)*(1.-smoothstep(.32,.87,g.fallShape.x*g.fallPath.w));
    for(var i=1u;i<=3u;i++){
      let slot=freeOutlet(i);
      let gap=.5*slot.y*g.cascade.y-abs(p.x-slot.x);
      shoulder=max(shoulder,side*smoothstep(-.15,.09,gap+edge));
    }
  }
  let spring=1.-smoothstep(1.57,2.47,d);
  let strip=liquid*flow*shoulder*spring*(1.-smoothstep(.48,.83,advance));
  let film=g.fx.x*strip*drain*height;
  // Absorb skylight under a wet overhang, keeping a broken bright rim
  // on the cap stone where the meniscus reaches its exposed face.
  let contact=strip*(1.-smoothstep(.02,.23,abs(h-edge*.47)))*smoothstep(-.07,.09,advance+.1);
  return vec2f(film,contact);
}
// A broad pool emitter plus the vertical cascade. Preserve the scanned
// surface occlusion and roughness instead of adding orange to every rock.
fn lavaBounce(p:vec3f,n:vec3f,view:vec3f,base:vec3f,rough:f32)->vec3f {
 let edge=vec3f(clamp(p.x,-1.6,1.6),-.14,clamp(p.z,-1.4,7.));
 let fall=vec3f(-.38,clamp(p.y,.33,5.9),-1.73);
 let v=edge-p+vec3f(0.,.001,.002);
 let w=fall-p+vec3f(.001,0.,.002);
 let flick=.74+.29*noise(p.xz*.74+g.eye.w*.18);
 let hot=max(.0,dot(n,normalize(v)))/(1.+.33*dot(v,v));
 let air=max(.0,dot(n,normalize(w)))/(1.+.18*dot(w,w));
 let sheen=pow(sat(dot(reflect(-view,n),normalize(w))),mix(30.,4.,rough));
 return vec3f(1.,.163,.018)*g.river.z*flick*((base+.022)*(hot*3.8+air*2.8+.37*exp(-abs(p.y)))+.31*sheen*(1.-rough));
}
// Broaden a narrow wet reflection where a grazing footprint crosses
// many small normal variations. Preserve face-on detail and dry stone.
fn wetLobe(rough:f32,wet:f32,n:vec3f,view:vec3f,pixel:f32,variance:f32)->f32{
  let grazing=1.-smoothstep(.04,.62,abs(dot(n,view)));
  let unresolved=smoothstep(.002,.046,pixel);
  let strength=sat(wet)*g.stability.z*unresolved*(.22+.78*grazing);
  return min(1.,sqrt(rough*rough+strength*min(.088,.018+.093*variance)));
}
// Reuse each bank pipeline for the depth fill and final color. Keep the
// reflected waterline discard identical before either branch.
@group(1) @binding(0) var<uniform> bankDepthOnly:u32;
@fragment fn rockFS(v:Varyings)->ZonePixel {
  let p=v.world;
  let sheet=cross(dpdx(p),dpdy(p));
  let ds=dpdx(v.local.xy);
  let dt=dpdy(v.local.xy);
  let across=dpdy(p)*ds.x-dpdx(p)*dt.x;
  let footprint=max(length(dpdx(p)),length(dpdy(p)))*g.sampling.x;
  if(g.detail.z>0. && p.y<poolStage()){discard;}
  if(bankDepthOnly!=0u){return zonePixel(vec4f(0.),Z_STONE);}
  let kind=i32(v.kind.x+0.5);
  let glacier=kind==0 && glacialBed();
  let terrace=kind==6 && v.kind.x>6.011 && v.kind.x<6.106;
  let relief=terrace && abs(v.kind.x-RELIEF)<.001;
  let atStation=!terrace&&g.style.w==12.&&(kind==4||kind==6)&&p.z<0.;
  let finish=i32(round(v.kind.y));
  let fixture=atStation;
  let eye=select(g.eye.xyz,scenePoint(g.eye.xyz),fixture||(kind>=20&&kind<=23)||(kind==10&&g.hemp.x>0.));
  let view=normalize(eye-p);
  let plant=kind==1 || kind==2 || kind==3 || kind>=7;
  let ribbon=kind>=8&&kind<=11&&(g.style.x==3.||g.style.x==4.);
  let hemp=kind==10&&g.hemp.x>0.;
  let flower=hemp&&v.local.z< -2.5;
  let fan=hemp&&v.local.z>=0.&&g.living.w>0.;
  var fanScan=vec4f(.5);
  var leafLod=0.;
  if(fan){
    leafLod=fanLod(ds,dt,g.sampling.x);
    fanScan=textureSampleLevel(fanMaps,linear,fanUV(v.local,leafLod),0,leafLod);
    if(fanScan.a<fanThreshold(leafLod)){discard;}
  }
  let part=round(-.25*v.local.z);
  let blade=kind==21||kind==22;
  let bark=kind==20||kind==23;
  var n=normalize(v.normal);
  let uv=vec2f(p.x+p.z*0.72,p.y+p.z*0.58-p.x*0.16);
  var fine=.5;
  var blotch=.5;
  var skin=vec3f(0.);
  let bloom=flower&&g.living.w>0.&&ribbon&&part==1.;
  if(bloom){
    let pos=vec3f(v.local.xy,v.local.z+4.);
    let facet=sheet*inverseSqrt(max(1.e-20,dot(sheet,sheet)));
    skin=bractTile(pos,mix(n,select(-facet,facet,dot(n,facet)>0.),.34),footprint);
    fine=skin.r;
    blotch=bractGrain(pos*73.);
  }else if(flower){
    let pos=vec3f(v.local.xy,v.local.z+4.*part);
    fine=mix(.5,bractGrain(pos*662.),1.-smoothstep(.0007,.0038,footprint));
    blotch=.66*bractGrain(pos*218.)+.34*bractGrain(pos*71.);
  }else if(fan){
    fine=fanScan.r;
    blotch=.45+.11*v.local.x;
  }else if(ribbon){
    // Keep pigmentation attached while a leaf bends. The third component
    // identifies the stalk or carries the individual blade's variation.
    let seed=v.local.z;
    let grainScale=select(vec2f(12.,3.),vec2f(1.3,7.5),seed<0.);
    let surface=v.local.xy*grainScale+vec2f(seed*111.,seed*71.);
    fine=noise(surface*3.26);
    blotch=noise(surface+.35*fine);
  }else{
    fine=fbm(uv*12.);
    blotch=fbm(uv*1.6+fine*0.42);
  }
  let splatter=waterField(p.xz).w;
  var cap=vec2f(0.);
  if(!plant){cap=sillFilm(p,blotch,fine,footprint);}
  if(kind==0||kind==4){cap.x=max(cap.x,shelfFilm(p,fine,footprint));}
  let damp=g.fx.x*max(max(g.weather.z*.83,splatter),(1.-smoothstep(0.05,1.65+blotch*1.3,p.y))*sat((8.-length(p.xz))*0.8+0.3));
  var wet=max(damp,cap.x*.81);
  if(kind<0){wet=g.fx.x*smoothstep(.0,.003,floorSample(v.local.xz).y);}
  var color=bedColor();
  var rough=mix(0.8,0.17,wet);
  var metallic=0.;
  var resin=0.;
  var translucence=1.;
  if(plant){
    color=select(vec3f(0.056,0.135,0.035),vec3f(0.074,0.145,0.016),kind==3);
    if(kind==7){
      color=mix(vec3f(0.081,0.16,0.018),mix(vec3f(0.98,0.46,0.024),vec3f(0.71,0.033,0.007),smoothstep(0.43,0.68,blotch)),smoothstep(0.42,0.94,g.grove.z+blotch*0.42));
    }
    if(kind==8){color=mix(vec3f(0.13,0.22,0.038),vec3f(0.53,0.32,0.095),g.grove.z);}
    if(kind==9){color=vec3f(.55,.42,.19)*(.41+.86*fine);}
    if(kind==10){color=vec3f(0.068,0.225,0.023);}
    if(kind==11){color=vec3f(0.042,0.15,0.052);}
    if(kind>=13&&kind<=15){
      let angle=select(g.ivy.x,g.ivy.z,kind==15);
      let leaf=leafPigment(angle+.27*(blotch-.5));
      color=select(vec3f(.058,.061,.015),(.012+leaf*.254)*(.78+.45*fine),kind==14);
      if(kind==15){color=.073+leaf*.76;}
      rough=.44-wet*.19;
    }
    if (kind==2||kind==12){color=vec3f(0.075,0.046,0.025);}
    if(bark){
      color=barkPigment(n,v.local,fine,wet,footprint,kind==23);
      rough=.73-.28*wet;
    }
    if(blade){
      color=bladePigment(v.local,kind==22,footprint);
      rough=.46-.19*wet;
    }
    if(flower){
      let facet=sheet*inverseSqrt(max(1e-20,dot(sheet,sheet)));
      let face=select(facet,-facet,dot(facet,view)<0.);
      let bumps=vec3f(fine-.5,blotch-.5,.49-.7*fine-.3*blotch);
      let away=select(face,-face,dot(face,n)<0.);
      n=normalize(mix(n,away,select(.26,.085,part==2.))+.25*bumps);
      var tint=vec4f(0.);
      if(bloom){
        tint=bloomPigment(skin,blotch);
        translucence=.26;
      }else{
        tint=flowerPigment(part,fine,blotch,footprint,ribbon);
      }
      color=tint.rgb;
      resin=tint.w;
      rough=.55-.21*resin-.15*wet;
    }else if(fan&&ribbon){
      let w=across*inverseSqrt(max(1e-20,dot(across,across)))*sign(ds.x*dt.y-ds.y*dt.x);
      let facet=sheet*inverseSqrt(max(1e-20,dot(sheet,sheet)));
      let leaf=fanSurface(v.local,fanScan,n,w,facet,view,wet,leafLod);
      n=leaf.n;
      color=leaf.pigment;
      rough=leaf.rough;
      translucence=leaf.translucence;
      if(v.local.z>2.){
        let clear=1.-smoothstep(1.8,5.7,leafLod);
        let grains=noise(v.local.xy*vec2f(91.,17.));
        resin=sat((.054+clear*.41*smoothstep(.67,.89,grains))*(1.-v.local.x)*g.hemp.y*g.hemp.z);
        color=mix(color,vec3f(.52,.48,.3),resin);
      }
    }else if(ribbon){
      let span=max(abs(ds),abs(dt))*g.sampling.x;
      color=bankPigment(v.local,kind,span,fine,blotch);
      rough=.51-.19*wet;
      if(v.local.z>=0.){
        // Fold around the midrib using the moving width vector. The UV
        // determinant keeps its direction consistent on both faces.
        let w=across*inverseSqrt(max(1e-20,dot(across,across)))*sign(ds.x*dt.y-ds.y*dt.x);
        let facet=sheet*inverseSqrt(max(1e-20,dot(sheet,sheet)));
        let face=select(facet,-facet,dot(facet,view)<0.);
        let fold=clamp(3.*v.local.y,-1.,1.);
        let rolled=normalize(face+w*(.31*fold+.09*(fine-.5))+vec3f(0.,.32,0.));
        let unresolved=smoothstep(.43,1.43,span.y);
        n=normalize(mix(rolled,n,select(.17,.75,kind<=9)*unresolved));
      }else if(hemp){
        let fiber=noise(vec2f(v.local.y*19.,v.local.x*1.42+v.local.z*51.));
        let clear=1.-smoothstep(.014,.17,span.y);
        color*=1.+clear*g.hemp.w*(fiber-.45)*.84;
      }
    }
    if(hemp&&!flower){color*=g.hempTone.rgb;}
    if(g.scene.x==1.){color=mix(color,bedColor(),0.75);}
    if(blade){
      let facet=sheet*inverseSqrt(max(1e-20,dot(sheet,sheet)));
      let face=select(facet,-facet,dot(facet,view)<0.);
      let curved=select(n,-n,dot(n,face)<0.);
      n=select(face,normalize(mix(curved,face,.24)),kind==21);
    }else if(!bark&&!ribbon){n=normalize(n+vec3f(fine-0.5,0.2,blotch-0.5));}
  } else if(!fixture && !glacier && !relief){
    let layers=fbm(vec2f(uv.x*2.,(p.y-p.x*0.132-p.z*0.06)*11.*g.wild.w)+blotch*2.);
    let vein=smoothstep(0.06,0.23,abs(layers-0.54));
    let spots=textureSampleLevel(grain,linear,uv*0.093,0.).rgb-0.5;
    var mossPatch=blotch;
    if(g.carpet.y!=1.){mossPatch=fbm(uv*1.6/g.carpet.y+fine*.42);}
    let moss=plantProgress(p,7.38)*min(1.,g.carpet.x)*select(0.,smoothstep(0.51,0.7,mossPatch*0.84+fine*0.21+n.y*0.26)*smoothstep(-0.1,0.39,p.y),g.scene.x==0.);
    let stone=fbm(uv*48.+layers*2.);
    let seams=smoothstep(0.01,0.064,abs(layers+fine*0.1-0.50));
    color*=max(0.1,0.12+1.28*layers+vein*0.51+spots.b*0.42+(stone-0.5)*1.6)*(0.54+0.46*seams);
    let mossTint=leafPigment(g.carpet.z)*vec3f(.34,.17,.17)+vec3f(.018,.017,.021);
    color=mix(color,mossTint*(0.08+fine+stone*0.83+spots.r*0.72),moss);
    color*=1.-0.52*wet;
    n=normalize(n+(spots*0.56+vec3f(fine-0.5,layers-0.5,blotch-0.5))*(0.68+.69*g.carpet.w*moss));
    if(g.style.x>=2.){
      let scale=g.style.z/3.;
      var q=p*vec3f(scale,-scale,scale);
      if(g.style.x==CONSOLE){q=(floor(q*64.)+.5)/64.;}
      let lod=max(0.,log2(max(.0001,1910.*scale*footprint)));
      var w=pow(abs(normalize(v.normal)),vec3f(4.));
      w/=max(0.001,w.x+w.y+w.z);
      let base=pow(triplanar(q,w,0,lod),vec3f(2.2));
      let arm=triplanar(q,w,2,lod);
      var bump=triplanar(q,w,1,lod)*2.-1.;
      let axes=vec3f(w.z+w.y,w.x+w.z,w.y+w.x);
      if(g.style.x==4.||g.style.x==FANTASY){
        // Offset the secondary grain in each axis. Preserve the original
        // stone hue and break up tiled cracks with a larger mineral layer.
        let detailQ=q*3.63+vec3f(.52,.36,.82);
        let gain=g.finishDetail.y*(1.-smoothstep(4.5,7.2,lod));
        let micro=triplanar(detailQ,w,0,lod+1.86);
        let strata=triplanar(q*.32+.13,w,5,lod-1.64);
        bump+=.46*gain*(triplanar(detailQ,w,1,lod+1.86)*2.-1.);
        color*=max(vec3f(.45),1.+gain*(micro-.32));
        color*=mix(vec3f(1.),.75+.8*strata,.48*g.finishDetail.y);
      }
      let tangent=vec3f(bump.x*axes.x,-bump.y*axes.y,(bump.x*w.x+bump.y*w.y));
      n=normalize(n+tangent*.84*g.finishDetail.x*(1.-.52*smoothstep(3.,6.,lod)));
      let reflectance=base*(bedColor()*5.6+0.21)*mix(vec3f(1.),color/max(.025,dot(color,vec3f(.333))),.11);
      let growth=mossTint*vec3f(.71,.88,.62)*smoothstep(0.18,0.65,base.g+0.21);
      color=mix(color,mix(reflectance,growth,moss*0.83)*arm.r*(1.-wet*0.48),0.8);
      rough=mix(max(0.35,arm.g),.18+.17*smoothstep(2.,6.,lod),wet);
      if((g.style.x==3.||g.style.x==4.)&&g.scene.x==0.){
        let pile=moss*g.carpet.w*(1.-smoothstep(.004,.024,footprint));
        color*=1.+pile*(.37*spots.x+.26*spots.y+.31*(stone-.5));
        rough=mix(rough,max(rough,.58),.5*moss);
      }
    }
    if(g.scene.x==4. || g.scene.x==3. || g.scene.x==1.){
      rough=0.12+0.13*fine;
      metallic=select(0.25,0.85,g.scene.x==4.);
    }
    if(kind==6){
      let limestone=fbm(vec2f(p.x*.55+p.z*.39,p.y*4.+blotch+sin(p.x*1.3)*.5));
      let chert=mix(vec3f(.055,.062,.076),vec3f(.31,.254,.181),smoothstep(.26,.74,limestone+.22*(fine-.5)));
      color=mix(color,chert*(.5+blotch),.44);
      rough=max(rough,.38);
    }
    if(g.style.w>=7.&&g.style.w<=9.){
      let d=abs(blotch-.53);
      color=vec3f(dot(color,vec3f(.4,.55,.24))+.03)*(1.+g.celestial.z*(smoothstep(.055,.09,d)-.5)*.41);
    }
    if(g.style.w==10.){color=mix(color,vec3f(.61,.5,.37),g.celestial.w*smoothstep(.26,.75,blotch));}
    if(p.y<poolStage() && kind>=0){
      let flow=p.xz*3.+g.eye.w*0.39;
      let caustic=abs(fbm(flow)+fbm(flow.yx*1.2-g.eye.w*0.6)-1.);
      color*=1.+g.river.y*2.6*exp(-caustic*30.);
    }
  }
  if(!plant&&g.style.w<7.&&g.grove.w>.5&&g.scene.x==0.){
    let distant=smoothstep(12.,25.,length(p.xz))*smoothstep(-.1,1.,p.y);
    let scrub=fbm(p.xz*.8+fine*.64);
    let heath=mix(vec3f(.013,.032,.006),vec3f(.11,.16,.034),scrub*scrub*1.9);
    color=mix(color,heath*(.38+fine*1.21),distant*.94);
  }
  if(g.style.x==FANTASY){color=patina(color,p,n,plant);}
  if(g.style.x==CONSOLE){n=normalize(mix(n,v.normal,.62));}
  var snow=0.;
  if(glacier){
    let frost=glacierSurface(p,v.normal,footprint);
    color=frost.base;
    n=frost.normal;
    rough=frost.rough;
    snow=frost.snow;
    if(p.y<poolStage()){
      let flow=p.xz*3.+g.eye.w*.39;
      let caustic=abs(fbm(flow)+fbm(flow.yx*1.2-g.eye.w*.6)-1.);
      color*=1.+g.river.y*2.6*exp(-caustic*30.);
    }
  }else{
    snow=unmelted(p)*smoothstep(.59,.91,n.y*.47+blotch*.65+g.ice.z*.54-.18)*g.ice.z*smoothstep(-.01,.34,p.y);
    color=mix(color,vec3f(.79,.89,1.),snow);
  }
  if(g.style.x==7.&&!plant){
    let cell=floor(p*12./g.paint.w);
    let chips=hash(dot(cell,vec3f(7.1,21.2,3.16)));
    n=normalize(v.normal);
    let grass=select(bedColor(),vec3f(.098,.31,.046),n.y>.9&&g.scene.x==0.&&p.y>0.);
    color=grass*(.65+floor(4.*chips)*.21);
    rough=.81;
  }
  if(!terrace && kind==6 && (g.style.w==6.||g.style.w==11.)){
    let desert=g.style.w==11.;
    let code=fract(v.kind.x);
    let face=normalize(v.normal);
    let erosion=g.masonry.y;
    let block=max(.4,g.masonry.x);
    let side=select(p.x,p.z,abs(face.x)>abs(face.z));
    // Local courses, staggered joints and a softer chipped arris on each
    // cut face. Reduce their contrast below the projected pixel footprint.
    let planar=select(vec2f(side,p.y),p.xz,abs(face.y)>.7);
    let units=planar/(vec2f(1.06,.45)*block);
    let worn=units+erosion*vec2f(.045,.084)*(fine-.5);
    let bond=worn+vec2f(.5*floor(worn.y),0.);
    let index=hash(dot(floor(bond),vec2f(17.1,31.7)));
    let edge=abs(fract(bond)-.5);
    let joint=smoothstep(.448-.047*erosion,.5,max(edge.x,edge.y));
    let grain=fbm(vec2f(p.x+p.z*.7,p.y*6.8+blotch*.48));
    let pits=smoothstep(.62-.16*erosion,.82,fine*.75+blotch*.34);
    let relief=1.-smoothstep(.09,.42,footprint/block);
    let trim=abs(code-.375)<.01;
    let inlay=trim && abs(face.y)<.4;
    let groove=select(0.,smoothstep(.29,.42,abs(fract(side*4./block)-.5)),inlay);
    let gold=g.masonry.z*select(groove*.88,1.,abs(code-.25)<.01);
    let faceLight=sat(dot(face,normalize(vec3f(-.84,.47,.48))));
    let sand=mix(vec3f(.52,.298,.142),vec3f(.84,.64,.351),faceLight);
    let marble=mix(vec3f(.287,.245,.197),vec3f(.51,.432,.31),grain);
    let base=select(marble,sand,desert);
    let tint=select(1.,.47,g.scene.x==3.&&!desert);
    let joints=select(.74,.38,code>.1&&desert);
    color=base*tint*(.74+.37*index+.18*grain)*(.71+.29*faceLight);
    color*=1.-relief*(joint*.52*joints+.37*erosion*pits+.36*groove);
    color*=1.-.44*wet;
    if(g.style.x==7.){color=floor(color*13.+.5)/13.;}
    color=mix(color,vec3f(.92,.52,.087),gold);
    rough=mix(.73-.35*wet,.19,gold);
    metallic=gold;
    n=normalize(mix(face,n,select(.13,.04,desert)+.17*erosion*pits));
  }
  var terraceGlow=vec3f(0.);
  if(relief){
    let down=across*sign(ds.x*dt.y-ds.y*dt.x);
    let skin=reliefFinish(v.local,finish,normalize(v.normal),down,max(length(ds),length(dt)),wet,fine,blotch);
    color=skin.base;
    n=skin.normal;
    metallic=skin.metalness;
    rough=skin.rough;
    terraceGlow=skin.glow;
  }else if(terrace){
    let skin=terraceFinish(p,normalize(v.normal),n,v.kind,fine,blotch,wet,footprint);
    color=skin.base;
    n=skin.normal;
    metallic=skin.metalness;
    rough=skin.rough;
    terraceGlow=skin.glow;
  }
  if(g.style.x==GUILD){
    n=normalize(mix(n,normalize(v.normal),g.guild.x));
    color=guildPaint(color,p,plant);
  }
  rough=clamp(rough+g.finish.w,.06,1.);
  if(!plant&&!fixture&&g.scene.x>=14.&&kind!=6){
    let skin=millSurface(p,normalize(v.normal),n,wet,footprint);
    color=skin.color;rough=skin.rough;n=skin.n;metallic=skin.metal;
  }else if(!plant&&!fixture&&g.scene.x>=6.&&kind!=6){
    let finish=stoneFinish(p,color,view,n);
    color=finish.rgb;rough=clamp(finish.a+g.finish.w,.06,1.);
    metallic=select(.035,.78,g.scene.x==7.);
  }
  if(!plant&&g.style.w==13.){color=canyonStrata(p,color);}
  var film=0.;
  if(!plant){
    let face=normalize(v.normal);
    if(kind>=0){film=max(cap.x,shoreFilm(p,face,blotch,fine,footprint))*(1.-metallic)*(1.-snow);}
    if(g.flood.w>0.&&(kind==0||kind==4)){
      let memory=retainedWater(p,face,blotch,fine,footprint)*(1.-snow)*(1.-metallic);
      color=floodStain(color,memory);
      film=max(film,memory.x);
      wet=max(wet,memory.x);
      rough=mix(rough,.12,memory.z);
    }
    color*=1.-.31*film;
    n=normalize(mix(n,face,.32*film));
    rough=mix(rough,max(.14,rough*.56),film);
  }
  if(!plant && (kind==0 || kind==4)){
    let crust=evaporite(p,n,view,footprint);
    color=mix(color,crust.rgb,crust.a);
    rough=mix(rough,.53,crust.a);
  }
  var stationEmission=vec3f(0.);
  if(atStation){
    let span=clamp(sqrt(ds*ds+dt*dt)*g.sampling.x,vec2f(.0004),vec2f(.38));
    let surface=stationFinish(v.local,normalize(v.normal),view,finish,footprint,span,wet,fine,blotch);
    color=mix(surface.base,vec3f(.79,.89,1.),snow*sat(v.normal.y));
    n=surface.normal;
    rough=surface.rough;
    metallic=surface.metalness;
    stationEmission=surface.glow;
  }
  var livingGlow=vec3f(0.);
  var wetHeight=select(0.,.0019*(skin.r+.34*skin.b*sat(g.hemp.z)),bloom);
  if((kind==0||kind==4||kind==6)&&(!atStation||finish<4||finish==5)){
    let garden=colonize(p,n,view,wet,footprint,kind!=0,color,rough);
    color=garden.base;
    n=garden.normal;
    rough=garden.rough;
    livingGlow=garden.glow;
    if(g.wetPattern.x>0.){
      let coat=wetCoat(p,normalize(v.normal),max(wet,film),footprint,kind!=0,blotch,fine,color,rough);
      color=mix(color,coat.base,1.-snow);
      rough=mix(rough,coat.rough,1.-snow);
      livingGlow+=coat.glow*(1.-snow);
      wetHeight=coat.height*(1.-snow);
    }
  }
  let shrine=g.nocturne.w>0.&&kind==4&&abs(p.z-3.14)<1.&&abs(p.x+.52)<1.4;
  if(shrine && (g.altarFinish.w>0.||g.altarFinish.z>0.)){
    // Keep the original pores, wetness and snow. The finish changes the
    // material before lighting, including in the reflected view.
    let stone=i32(g.altarFinish.w);
    if(stone>0){
      let mineral=.72+.24*blotch+.19*fine;
      let core=vec2f(p.x+.7*p.z,p.y-.36*p.z);
      let band=6.*noise(core*3.7)+2.4*noise(core*9.);
      let vein=sin(8.*p.x+7.*p.y+6.*p.z+4.*blotch+1.3*fine+band);
      let grain=(1.-smoothstep(.05,.32,abs(vein)))*(1.-smoothstep(.014,.047,footprint));
      var albedo=vec3f(.018,.019,.039)+.035*grain;
      var gloss=.12;
      if(stone==1){albedo=vec3f(.87,.766,.647)*(1.-.27*grain);gloss=.38;}
      if(stone==2){albedo=vec3f(.031,.275,.169)+vec3f(.052,.212,.114)*(grain+.54*vein);gloss=.23;}
      if(stone==3){albedo=vec3f(.53,.239,.084)*(1.-.4*grain);gloss=.31;}
      color=mix(color,albedo*mineral,.95*(1.-snow));
      rough=mix(rough,gloss,1.-snow);
      metallic=mix(metallic,select(.05,.62,stone==3),1.-snow);
    }
    if(g.altarFinish.z>0.){
      let bevel=step(.845,v.kind.y);
      let edge=min(abs(p.y-1.372),abs(p.y-.393));
      let band=1.-smoothstep(.022,.038+min(.036,footprint),edge);
      let gilt=max(bevel,band)*g.altarFinish.z*(1.-snow);
      color=mix(color,vec3f(.925,.541,.139)*(.7+.4*fine),gilt);
      rough=mix(rough,.206,gilt);
      metallic=mix(metallic,.76,gilt);
    }
  }
  // A fitted fragment and the adjoining courses share the same fine
  // limestone pores. Fade the extra samples before they go subpixel.
  var dressing=0.;
  if(kind==6 && g.museum.w>0. && g.style.x>=2. && footprint<.022){
    let layer=u32(g.museum.w);
    let wall=terrace && (layer&7u)!=0u;
    let stone=!terrace && (layer&24u)!=0u;
    if((relief||wall||stone)&&metallic<.2){
      dressing=g.museum.x*(1.-smoothstep(.004,.022,footprint));
      let detail=dressedStone(p,normalize(v.normal),n,color,footprint,dressing,relief,stone,wet);
      color=detail.base;
      n=detail.normal;
    }
  }
  if(g.wetPigments.w>0.||g.living.w>0.){n=wetNormal(p,n,wetHeight);}
  // Unresolved facets on the distant ice rim should share a broad lobe.
  // Approach the geometric normal as a pixel outgrows the crystal grain.
  if(kind==0 && g.scene.x==1. && g.style.x==FANTASY){
    let icePixel=smoothstep(.015,.087,footprint)*smoothstep(11.,24.,length(p.xz));
    n=normalize(mix(n,normalize(v.normal),.7*icePixel));
    rough=sqrt(rough*rough+.184*icePixel);
    fine=mix(fine,.5,.78*icePixel);
  }
  if(kind==15){livingGlow=g.ivy.w*leafPigment(g.ivy.z)*(.39+.51*fine);}
  if(kind==22){livingGlow=g.ivy.w*color*smoothstep(.13,.46,v.local.x)*.73;}
  let l=shadow(p+select(normalize(v.normal),n,blade||ribbon)*mix(.019,.005,g.stability.w))*(1.-.41*cap.y*g.detail.w);
  let light=select(sat(dot(n,g.sun.xyz)),0.22+0.68*abs(dot(n,g.sun.xyz)),plant&&!bark);
  let ambient=g.ambient.x*skyTint()*(0.19+0.17*n.y)+vec3f(0.015,0.043,0.047);
  // Integrate normal variance over the screen footprint. Bound the added
  // roughness so glints on wet rock soften without erasing the material.
  let variance=(dot(dpdx(n),dpdx(n))+dot(dpdy(n),dpdy(n)))*g.sampling.x*g.sampling.x;
  if(g.style.x==3.||g.style.x==4.){
    rough=sqrt(rough*rough+min(.11,variance*.13)+.062*smoothstep(.003,.074,footprint));
  }
  if(!plant && (g.style.x==3.||g.style.x==4.)){
    rough=wetLobe(rough,max(wet,film),n,view,footprint,variance);
  }
  let rim=pow(1.-sat(dot(n,view)),3.);
  var lit=vec3f(0.);
  if(glacier){
    lit=iceLight(color*mix(1.,v.kind.y,.43),n,view,l,rough,max(wet,film),snow);
  }else{
    let spec=ggx(n,view,rough,mix(0.04,0.66,metallic));
    if(!fixture && !relief){
      let tone=max(.08,.94+1.5*(blotch-.5)+.7*(fine-.5));
      color*=v.kind.y*select(mix(tone,1.,.73*dressing),1.,ribbon);
    }
    let reflectedLight=max(0.,dot(n,normalize(vec3f(-0.4,0.9,0.2))));
    let warmth=pow(sat(fbm(p.xz*0.6+p.y*0.12)+0.21),4.);
    lit=color*lightColor()*reflectedLight*warmth*0.38+rim*skyTint()*0.026+color*(ambient+lightColor()*(light*l*0.34))+lightColor()*l*spec*0.74;
    if(!plant&&(!atStation||finish!=4)){
      let reflectedDir=reflect(-view,n);
      lit*=1.-.17*cap.y*g.post.y;
      lit+=environment(reflectedDir,rough)*max(0.,reflectedDir.y+0.3)*schlick(0.04,dot(view,n))*(0.48*wet+metallic+.33*film);
      if(finishShare(4.)>0.){lit+=finishTint()*0.48*wet*finishShare(4.);}
    }
  }
  if(plant&&!bark){
    let diffuseSky=skyTint()*(select(.19,.237,ribbon)+.17*sat(n.y*.5+.5))*g.ambient.x;
    let sunlit=lightColor()*l*(.26*sat(dot(n,g.sun.xyz))+translucence*leafGlint(n,view));
    let leaf=color*select(max(.14,v.kind.y),1.,ribbon)*(diffuseSky+sunlit);
    lit=mix(lit+lightColor()*color*leafGlint(n,view)*l,leaf,select(.12,.79,g.style.x==3.||g.style.x==4.));
    if(fan&&ribbon){
      let sheen=pow(sat(dot(n,normalize(view+g.sun.xyz))),mix(49.,12.,sat(rough)));
      lit+=lightColor()*l*sheen*(.016+.009*wet)*(1.-smoothstep(4.,7.,leafLod));
      lit+=skyTint()*(.002+.016*rim)*g.ambient.x;
    }
    if(bloom){
      lit+=color*(.044*g.ambient.x+lightColor()*.027*sat(-dot(n,g.sun.xyz)));
    }
    if(resin>0.){
      let gloss=pow(sat(dot(n,normalize(view+g.sun.xyz))),mix(78.,19.,smoothstep(.001,.01,footprint)));
      lit+=lightColor()*l*resin*(.158*gloss+.024*rim);
    }
    if(g.style.x>=3. && ((kind>=7 && kind<=11)||blade)){
      let dew=pow(sat(dot(n,normalize(view+g.sun.xyz))),48.)*l*wet;
      lit+=lightColor()*(dew*select(.15,.042,ribbon)+pow(rim,2.)*select(.012,.003,ribbon));
    }
  }
  // At a distance the bevel returns become subpixel. Integrate their
  // highlight into the broad limestone face instead of sparkling points.
  if(!terrace&&g.style.w==11.&&kind==6&&metallic==0.){
    let soft=color*(skyTint()*.25+lightColor()*.062);
    let cover=smoothstep(.011,.089,footprint);
    lit=mix(lit,soft,cover*.8);
  }
  if(g.style.w==12.){
    lit+=stationEmission+sluiceLight(p,n,view,color,rough,false);
    if(p.y>5.8&&p.y<12.45&&p.z< -2.6&&(!atStation||finish!=4)){
      lit+=stationSpill(stationBay(select(v.local,p,blade||bark||(kind>=8&&kind<=11))),n,color);
    }
  }
  if(atStation && finish==11 && g.roofShift.x>0.){lit*=roofContact(v.local);}
  // Existing scenes rely on the original carving and its exact light
  // arithmetic, including intermediate half-float reflections.
  if(shrine && all(g.altarCut==vec4f(0.,1.,1.,.12)) && all(g.altarFinish.xy==vec2f(0.,1.))){
    let face=p.xy-vec2f(-.52,.88);
    var d=abs(length(face)-.432);
    for(var i=0.;i<5.;i+=1.){
      let a=i*2.*PI/5.;
      let b=a+4.*PI/5.;
      // The engraving lies in world XY. Put the single tip above the centre.
      let start=vec2f(sin(a),cos(a))*.42;
      let line=vec2f(sin(b),cos(b))*.42-start;
      let q=face-start;
      d=min(d,length(q-line*sat(dot(q,line)/dot(line,line))));
    }
    let trim=exp(-abs(p.y-1.424)*50.)+.7*exp(-abs(p.y-.35)*54.);
    let symbol=exp(-d*68.)*step(3.72,p.z);
    let spill=.055*exp(-d*4.5-abs(p.z-3.74)*2.2);
    lit=lit*(.47+.34*snow)+g.nocturne.z*vec3f(1.65,.034,.004)*(.19*trim+symbol+spill)*(.88+.12*sin(g.eye.w*2.4));
  } else if(shrine){
    let face=p.xy-vec2f(-.52,.88);
    let d=altarDistance(face/g.altarCut.z)*g.altarCut.z;
    let trim=exp(-abs(p.y-1.424)*50.)+.7*exp(-abs(p.y-.35)*54.);
    let symbol=exp(-d*68./g.altarCut.y)*step(3.72,p.z);
    let spill=.055*exp(-d*4.5-abs(p.z-3.74)*2.2);
    let hue=abs(fract(g.altarFinish.x+vec3f(0.,2./3.,1./3.))*6.-3.);
    let ink=1.65*clamp(hue-1.,vec3f(0.),vec3f(1.))+vec3f(0.,.034,.004);
    let pulse=1.-g.altarCut.w+g.altarCut.w*sin(g.eye.w*2.4);
    lit=lit*(.47+.34*snow)+g.nocturne.z*ink*(.19*trim*g.altarFinish.y+symbol+spill)*pulse;
  }
  if(g.style.w==2.){lit*=0.34;}
  lit+=livingGlow+terraceGlow;
  if(finishShare(5.)>0.&&!plant){lit+=lavaBounce(p,n,view,color,rough)*finishShare(5.);}
  lit+=rig(p,n,view,color,rough)+strike(p,n,view,color)+fireLight(p,n,view,color,rough);
  if(modelView()){lit=modelSurface(p,n,view,color,lit,v.tri);}
  if(g.checkTone.y>0. && g.checkArc.w>0.){
    let board=checkerBoard(v.local.xz)*(.46+.35*skyTint()+.26*l*lightColor());
    if(kind<0){lit=mix(lit,board*(1.-.24*wet),g.checkArc.w);}
  }
  if(kind<0 && g.checkBall.w>0.){lit*=checkerShadow(p.xz);}
  if(g.neon.y>0. && kind<=0){lit=neonBanks(lit,p,footprint);}
  var tag=select(1.,10.+f32(kind),plant);
  if(kind<0){tag=91.;}
  if(terrace){tag=90.;}
  return gradeSample(vec4f(atmospheric(p,gradeTarget(lit,select(g.stoneGrade,g.plantGrade,plant))),tag),
    select(Z_STONE,Z_PLANTS,plant),p.y,wet,v.motion,v.pos.xy);
}

// Estimate the reach of spray along the main sheet, including the
// delayed feed and the shaped sill. The pool grid misses the teeth.
fn maskFilm(p:vec3f,blotch:f32,pixel:f32)->f32 {
  let liquid=g.fx.x*openWater();
  if(liquid<=0.||p.y>BRINK.y+.56||p.y<0.){return 0.;}
  let fall=sqrt(sat(1.-p.y/BRINK.y));
  let feed=arrivalFlow(fall)*flowPulse(g.cascadePhase.x-fall*g.physics.z);
  let spray=sprayDistance(p,fall,feed);
  let shoulder=1.-smoothstep(.13,.56,p.y-BRINK.y);
  let spread=.96+.69*g.cascade.w+.43*blotch;
  let film=(1.-smoothstep(.15,spread,spray))*smoothstep(.03,1.82,feed)*shoulder;
  let tracks=noise(vec2f(14.*p.x-8.9*p.z,1.92*p.y+g.cascadePhase.x*.88)+.39*blotch);
  let detail=1.-smoothstep(.016,.08,pixel);
  return liquid*film*mix(.72,.46+.54*smoothstep(.32,.78,tracks),detail);
}

// One optional pipeline for the architectural range in the terrain
// buffer. A forest or a plain river never pays to compile these materials.
fn builtMaterial(v:Varyings,n:vec3f,view:vec3f,finish:i32,wet:f32,px:f32)->FoundrySurface{
  let p=v.world;
  if(finish<10){return FoundrySurface(vec3f(.122,.113,.09),n,.66,.1,vec3f(0.));}
  if(finish<32){
    let s=waterfrontFinish(v.local,p,n,view,finish,wet,px);
    return FoundrySurface(s.base,s.normal,s.rough,s.metalness,s.glow);
  }
  if(finish<100){return foundryFinish(v.local,p,n,view,finish,wet,px);}
  if(finish<114){return hallMaterial(p,n,view,finish,px);}
  if(finish<120){return resortMaterial(p,n,view,finish,px);}
  if(finish<220){return machineFinish(v.local,p,n,view,finish,wet,px);}
  if(finish>=240){return palaceFinish(p,n,view,finish,wet,px);}
  return maskFinish(v.local,n,v.kind.y,wet,px);
}
@fragment fn builtFS(v:Varyings)->ZonePixel {
  let p=v.world;
  let footprint=max(length(dpdx(p)),length(dpdy(p)))*g.sampling.x;
  if(g.detail.z>0. && p.y<poolStage()){discard;}
  if(bankDepthOnly!=0u){return zonePixel(vec4f(0.),Z_STONE);}
  let finish=i32(round(v.kind.y));
  let eye=scenePoint(g.eye.xyz);
  let view=normalize(eye-p);
  let uv=vec2f(p.x+p.z*.72,p.y+p.z*.58-p.x*.16);
  let grain=fbm(uv*12.);
  let blotch=fbm(uv*1.6+grain*.42);
  let splatter=waterField(p.xz).w;
  var wet=g.fx.x*max(max(g.weather.z*.83,splatter),(1.-smoothstep(.05,1.65+blotch*1.3,p.y))*sat((8.-length(p.xz))*.8+.3));
  if(finish>=220 && finish<240){wet=max(wet,maskFilm(v.local,blotch,footprint));}
  var surface=builtMaterial(v,normalize(v.normal),view,finish,wet,footprint);
  if(g.flood.w>0.){
    let memory=retainedWater(p,normalize(v.normal),blotch,grain,footprint)*(1.-surface.metalness);
    surface.base=floodStain(surface.base,memory)*(1.-.31*memory.x);
    wet=max(wet,memory.x);
    surface.rough=mix(surface.rough,.16,sat(.72*memory.x+memory.z));
  }
  // Same fixed masonry and timber as branchSupport() in branch-field.ts.
  let support=finish==10||finish==14||finish==32||finish==100||finish==101||finish==155||finish==220;
  if(g.lichens.w>0. && support){
    let garden=colonize(p,surface.normal,view,wet,footprint,true,surface.base,surface.rough);
    surface.base=garden.base;
    surface.normal=garden.normal;
    surface.rough=garden.rough;
    surface.glow+=garden.glow;
  }
  let n=surface.normal;
  let snow=unmelted(p)*smoothstep(.59,.91,n.y*.47+blotch*.65+g.ice.z*.54-.18)*g.ice.z*smoothstep(-.01,.34,p.y);
  let color=mix(surface.base,vec3f(.79,.89,1.),snow*sat(v.normal.y));
  var rough=surface.rough;
  let metallic=surface.metalness;
  let l=shadow(p+normalize(v.normal)*mix(.019,.005,g.stability.w));
  let light=sat(dot(n,g.sun.xyz));
  let ambient=g.ambient.x*skyTint()*(0.19+0.17*n.y)+vec3f(0.015,0.043,0.047);
  // Integrate normal variance over the screen footprint. Bound the added
  // roughness so glints on wet rock soften without erasing the material.
  let variance=(dot(dpdx(n),dpdx(n))+dot(dpdy(n),dpdy(n)))*g.sampling.x*g.sampling.x;
  if(g.style.x==3.||g.style.x==4.){
    rough=sqrt(rough*rough+min(.11,variance*.13)+.062*smoothstep(.003,.074,footprint));
  }
  let spec=ggx(n,view,rough,mix(0.04,0.66,metallic));
  let rim=pow(1.-sat(dot(n,view)),3.);
  let reflectedLight=max(0.,dot(n,normalize(vec3f(-0.4,0.9,0.2))));
  let warmth=pow(sat(fbm(p.xz*0.6+p.y*0.12)+0.21),4.);
  var lit=color*lightColor()*reflectedLight*warmth*0.38+rim*skyTint()*0.026+color*(ambient+lightColor()*(light*l*0.34))+lightColor()*l*spec*0.74;
  {
    let reflectedDir=reflect(-view,n);
    lit+=environment(reflectedDir,rough)*max(0.,reflectedDir.y+0.3)*schlick(0.04,dot(view,n))*(0.48*wet+metallic);
    if(finishShare(4.)>0.){lit+=finishTint()*0.48*wet*finishShare(4.);}
  }

  if(g.style.w==12.){lit+=sluiceLight(p,n,view,color,rough,false);}
  if(g.style.w==2.){lit*=.34;}
  lit+=surface.glow;
  if(finishShare(5.)>0.){lit+=lavaBounce(p,n,view,color,rough)*finishShare(5.);}
  lit+=rig(p,n,view,color,rough)+strike(p,n,view,color)+fireLight(p,n,view,color,rough);
  if(modelView()){lit=modelSurface(p,n,view,color,lit,v.tri);}
  var tag=select(85.,86.,finish>=32);
  if(finish>=64&&finish<92){tag=87.;}
  if(finish>=100){tag=select(88.,89.,finish==104||finish==105);}
  if(finish>=114){tag=93.;}
  if(finish>=120){tag=select(91.,92.,finish>=140);}
  if(finish>=220){tag=94.;}
  if(finish>=240){tag=111.;}
  return gradeSample(vec4f(atmospheric(p,gradeTarget(lit,g.stoneGrade)),tag),
    Z_STONE,p.y,wet,0.,v.pos.xy);
}

struct Instance {
  @location(3) x:vec4f,
  @location(4) y:vec4f,
  @location(5) z:vec4f,
  @location(6) data:vec4f,
}
struct Scan {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) n:vec3f,
  @location(2) uv:vec2f,
  @location(3) data:vec4f,
  @location(4) motion:f32,
}
fn scanPoint(v:Geometry,i:Instance,speed:ptr<function,f32>)->vec3f{
  let q=vec4f(v.p,1.);
  var p=vec3f(dot(i.x,q),dot(i.y,q),dot(i.z,q));
  if(i.data.x>=7.){
    let threshold=select(g.forest.x,g.pool.w,i.data.y<0.);
    if(abs(i.data.y)>threshold){return vec3f(0.,-140.,0.);}
    let base=vec3f(i.x.w,i.y.w,i.z.w);
    p=base+(p-base)*plantProgress(base,i.data.w)*(1.+.51*g.living.z*(hash(i.data.w)-.5));
    let weight=smoothstep(.052,.85,length(p-base));
    let sample=windSample(p,weight,i.data.w);
    let amount=select(1.,g.flex.z,i.data.x==7.);
    p+=sample.xyz*amount;
    *speed=sample.w*abs(amount);
  }
  return warp(p);
}
@vertex fn scanVS(v:Geometry,i:Instance)->Scan{
  var speed=0.;
  let p=scanPoint(v,i,&speed);
  let n=normalize(vec3f(dot(cross(i.y.xyz,i.z.xyz),v.n),dot(cross(i.z.xyz,i.x.xyz),v.n),dot(cross(i.x.xyz,i.y.xyz),v.n)));
  var shade=i.data;
  if(i.data.x>=7.){shade.z*=exp(-g.living.y*(1.-smoothstep(.0,.49,length(p-vec3f(i.x.w,i.y.w,i.z.w)))));}
  return Scan(clip(p),p,n,v.kind,shade,speed);
}
@vertex fn scanSun(v:Geometry,i:Instance)->Scan{
  var speed=0.;
  let p=scanPoint(v,i,&speed);
  return Scan(g.light*vec4f(p,1.),p,v.n,v.kind,i.data,0.);
}
@fragment fn cutout(v:Scan){
  let span=2048.*max(length(dpdx(v.uv)),length(dpdy(v.uv)));
  if(v.data.x>=7.){
    // Anchor coverage to the light grid. Moving the camera never changes
    // the gaps in the canopy. Filter at the actual shadow-map scale.
    let stable=g.stability.y;
    let lod=mix(1.,clamp(log2(max(.5,span)),0.,7.),stable);
    let xy=floor(v.pos.xy);
    let threshold=.44+stable*.78*(fract(52.982*fract(dot(xy,vec2f(.06711056,.00583715))))-.5);
    if(material(v.uv,i32(round(v.data.x)),lod).a<threshold){discard;}
  }
}
fn coreOpacity()->f32 {
  return .41+.41*g.stability.y;
}
// A photographic fern or shrub has many strands thinner than a pixel.
// Only the partially covered texels go through the second, depth-tested
// draw, with no depth or material-tag writes. Solid geometry stays sharp.
@fragment fn leafEdgesFS(v:Scan)->ZonePixel {
  let lod=log2(max(.0001,2048.*g.sampling.x*max(length(dpdx(v.uv)),length(dpdy(v.uv)))));
  let tex=material(v.uv,i32(round(v.data.x)),lod);
  let a=tex.a;
  let low=mix(.41,.035,g.stability.y);
  if(a<=low || a>=coreOpacity()){discard;}
  let view=normalize(g.eye.xyz-v.p);
  let n=normalize(v.n)*select(-1.,1.,dot(v.n,view)>0.);
  let sky=g.ambient.x*skyTint()*(.25+.42*(.48+.38*n.y))*(.42+.58*g.droplet.w);
  let direct=lightColor()*(sat(dot(n,g.sun.xyz))*.32+leafGlint(n,view))*shadow(v.p+n*.006);
  let pigment=mix(vec3f(.815,.99,.57),vec3f(2.7,.42,.22),smoothstep(.44,.94,g.grove.z));
  let c=pow(tex.rgb,vec3f(2.2))*v.data.z*pigment*(sky+direct);
  return gradeSample(vec4f(atmospheric(v.p,gradeTarget(c,g.plantGrade)),smoothstep(low,coreOpacity(),a)),
    Z_PLANTS,v.p.y,gradeRain(v.p.y),v.motion,v.pos.xy);
}
fn surfaceNormal(dx:vec3f,dy:vec3f,ds:vec2f,dt:vec2f,n:vec3f,tangent:vec3f)->vec3f{
  let u=cross(dy,n);
  let v=cross(n,dx);
  let t=u*ds.x+v*dt.x;
  let b=u*ds.y+v*dt.y;
  let scale=inverseSqrt(max(1.e-12,max(dot(t,t),dot(b,b))));
  let flip=select(-1.,1.,dot(dx,u)>0.);
  return normalize(n*tangent.z+(t*tangent.x-b*tangent.y)*scale*flip);
}
@fragment fn scanFS(v:Scan)->ZonePixel {
  let p=v.p;
  let id=i32(round(v.data.x));
  // Derivatives need the full quad. Only surviving stone uses the
  // tangent map. Foliage and glacier surfaces provide their own normal.
  let dx=dpdx(p);
  let dy=dpdy(p);
  let ds=dpdx(v.uv);
  let dt=dpdy(v.uv);
  let lod=log2(max(.0001,2048.*g.sampling.x*max(length(ds),length(dt))));
  let footprint=max(length(dx),length(dy))*g.sampling.x;
  let fieldLod=log2(max(.0001,2048.*g.style.z*footprint));
  var tex:vec4f;
  if(g.style.x==CONSOLE){
    tex=material((floor(v.uv*128.)+.5)/128.,id,4.);
  }else{
    tex=material(v.uv,id,lod);
  }
  var n:vec3f;
  let threshold=select(.41,coreOpacity(),id>=7&&g.sampling.z>0.&&g.detail.z==0.);
  if(tex.a<threshold||(g.detail.z>0. && p.y<poolStage())){discard;}
  let view=normalize(g.eye.xyz-p);
  let plant=id>=7;
  let glacier=!plant && glacialBed();
  var snow=0.;
  let uv=p.xz+p.y*vec2f(.41,.77);
  var wet=gradeRain(p.y);
  var albedo=pow(tex.rgb,vec3f(2.2))*v.data.z;
  let fine=fbm(uv*13.);
  let broad=fbm(uv*1.7+vec2f(v.data.w));
  var rough=mix(.76,.23,wet);
  if(plant){
    n=normalize(v.n)*select(-1.,1.,dot(v.n,view)>0.);
    let hue=mix(vec3f(.49,.86,.48),vec3f(1.14,1.12,.66),broad);
    albedo*=mix(hue,vec3f(2.7,.42,.22),smoothstep(.44,.94,g.grove.z+.6*(fine-.5)));
    rough=.42;
  }else if(glacier){
    wet=max(wet,shelfFilm(p,fine,footprint));
    let frost=glacierSurface(p,v.n,footprint);
    albedo=frost.base;
    n=frost.normal;
    rough=frost.rough;
    snow=frost.snow;
  }else{
    let tangent=material(v.uv,min(id+1,6),lod).rgb*2.-1.;
    let bump=vec3f(tangent.xy*g.finishDetail.x*(1.-.58*smoothstep(3.,6.,lod)),tangent.z);
    n=surfaceNormal(dx,dy,ds,dt,normalize(v.n),bump);
    wet=max(wet,shelfFilm(p,fine,footprint));
    rough=mix(.76,.23,wet);
    let lichen=ridges(uv*8.);
    albedo*=1.+.22*(g.wild.w-1.)*(fbm(vec2f(uv.x, p.y*11.*g.wild.w)+fine)-.5);
    var mossPatch=broad;
    if(g.carpet.y!=1.){mossPatch=fbm(uv*1.7/g.carpet.y+vec2f(v.data.w));}
    var carpet=plantProgress(p,7.38)*min(1.,g.carpet.x)*smoothstep(.37,.66,mossPatch*.6+fine*.27+sat(n.y)*.34+g.fractal.x*(lichen-.5));
    var moss=(vec3f(.012,.013,.018)+leafPigment(g.carpet.z)*vec3f(.164,.104,.104))*(.45+fine+g.fractal.x*lichen);
    if((g.style.x==3.||g.style.x==4.) && g.scene.x==0. && g.carpet.x>0.){
      // Keep the scan's crevices and flecks visible through a moss patch.
      // Thin it out at the waterline and on steep faces, retaining some
      // damp growth where the rock itself is dark.
      let slope=smoothstep(-.27,.74,v.n.y);
      let value=smoothstep(.09,.51,dot(tex.rgb,vec3f(.33,.53,.14)));
      let pile=g.carpet.w*(1.-smoothstep(.004,.027,footprint));
      let fleck=textureSampleLevel(grain,linear,(p.xy+p.z*vec2f(.73,.39))*.16,0.).xyz-.5;
      let spread=smoothstep(.29,.72,mossPatch*.57+fine*.34+.18*(1.-value)+.12*pile*fleck.y);
      carpet*=smoothstep(-.08,.34,p.y)*(.27+spread*.48+.26*slope);
      moss*=vec3f(1.12,.98,.87)*(.61+.87*value+pile*(.4*fleck.y+.31*fleck.x));
      n=normalize(n+fleck*.44*pile*carpet);
      rough=mix(rough,max(.62,rough),carpet*.63);
    }
    albedo=mix(albedo*vec3f(.61,.73,.78),moss,carpet*.84);
    n=normalize(n+(.25*carpet*(g.carpet.w-.65))*bump);
    if(g.style.w>=7.&&g.style.w<=9.){albedo=vec3f(dot(albedo,vec3f(.6,.7,.35))+.05);}
    if(g.scene.x>0.){albedo=mix(albedo,bedColor(),.78);}
    if(g.scene.x==3.||g.scene.x==4.){rough=.145;}
    albedo*=1.-wet*.36;
    if(g.style.x==4.||g.style.x==FANTASY){
      let gain=g.finishDetail.y*(1.-smoothstep(4.5,7.,fieldLod));
      let grainUV=uv*g.style.z;
      let grit=material(grainUV,1,fieldLod).xy-.5;
      let fissure=material(grainUV,2,fieldLod).rg;
      let fleck=material(grainUV*.43,0,fieldLod-1.22).rgb;
      albedo*=clamp(1.+gain*(.54*(fleck-.31)+.42*(fissure.x-.91)),vec3f(.35),vec3f(1.6));
      n=normalize(n+vec3f(grit.x,grit.y,0.)*.48*gain*g.finishDetail.x);
      rough=clamp(rough+gain*.18*(fissure.y-.54),.19+.12*smoothstep(2.,6.,lod),.94);
    }
  }
  if(g.style.x==FANTASY){albedo=patina(albedo,p,n,plant);}
  // All looks share a terrain, roots and silhouettes. Quantize the
  // material on the world grid so voxel chips stay fixed while orbiting.
  if(g.style.x==7.){
    let cell=floor(p/g.paint.w);
    let chip=floor(p*12./g.paint.w);
    let variation=hash(dot(cell,vec3f(17.,13.73,7.1)));
    let d=hash(dot(chip,vec3f(7.1,21.2,3.16)));
    let face=abs(v.n);
    let major=max(face.x,max(face.y,face.z));
    if(!plant){
      n=normalize(sign(v.n)*step(vec3f(major),face));
      let cap=vec3f(.085,.219,.045);
      albedo=select(bedColor(),cap,n.y>.9&&g.scene.x==0.&&p.y>.08)*(.64+.58*variation);
    }
    albedo=floor(albedo*24.+.5)/24.*(.76+.13*floor(d*4.));
    rough=.78;
  }else if(g.style.x<2.){
    n=normalize(mix(n,normalize(v.n),.74));
    albedo=floor(sqrt(albedo)*11.+.5)/11.;
    albedo*=albedo;
  }
  if(g.style.x==CONSOLE&&!plant){n=normalize(v.n);}
  if(g.style.x==GUILD){
    let face=cross(dpdx(p),dpdy(p));
    let flat=face*inverseSqrt(max(1e-18,dot(face,face)));
    n=normalize(mix(n,select(flat,-flat,dot(n,flat)<0.),g.guild.x));
    albedo=guildPaint(albedo,p,plant);
  }
  rough=clamp(rough+g.finish.w,.06,1.);
  var millMetal=0.;
  if(!plant&&g.scene.x>=14.){
    let skin=millSurface(p,normalize(v.n),n,wet,footprint);
    albedo=skin.color;rough=skin.rough;n=skin.n;millMetal=skin.metal;
  }else if(!plant&&g.scene.x>=6.){
    let finish=stoneFinish(p,albedo,view,n);
    albedo=finish.rgb;rough=clamp(finish.a+g.finish.w,.06,1.);
  }
  if(!plant&&g.style.w==13.){albedo=canyonStrata(p,albedo);}
  var film=0.;
  if(!plant){
    let face=normalize(v.n);
    film=shoreFilm(p,face,broad,fine,footprint)*(1.-snow);
    if(g.flood.w>0.){
      let memory=retainedWater(p,face,broad,fine,footprint)*(1.-snow)*(1.-millMetal);
      albedo=floodStain(albedo,memory);
      film=max(film,memory.x);
      wet=max(wet,memory.x);
      rough=mix(rough,.12,memory.z);
    }
    albedo*=1.-.31*film;
    n=normalize(mix(n,face,.32*film));
    rough=mix(rough,max(.14+.13*smoothstep(.004,.054,footprint),rough*.56),film);
  }
  if(!plant){
    let crust=evaporite(p,n,view,footprint);
    albedo=mix(albedo,crust.rgb,crust.a);
    rough=mix(rough,.53,crust.a);
  }
  var livingGlow=vec3f(0.);
  var wetHeight=0.;
  var wetGlow=vec3f(0.);
  if(!plant){
    let garden=colonize(p,n,view,wet,footprint,false,albedo,rough);
    albedo=garden.base;
    n=garden.normal;
    rough=garden.rough;
    livingGlow=garden.glow;
    if(g.wetPattern.x>0.){
      let moisture=max(max(wet,film),g.fx.x*waterField(p.xz).w);
      let coat=wetCoat(p,normalize(v.n),moisture,footprint,false,broad,fine,albedo,rough);
      albedo=coat.base;
      rough=coat.rough;
      wetGlow=coat.glow;
      wetHeight=coat.height;
    }
  }
  if(!glacier){snow=unmelted(p)*g.ice.z*smoothstep(.31,.93,n.y+fine*.42);}
  if(g.wetPattern.x>0.){livingGlow+=wetGlow*(1.-snow);}
  if(g.wetPigments.w>0.){n=wetNormal(p,n,wetHeight*(1.-snow));}
  let shade=shadow(p+normalize(v.n)*mix(.012,.004,g.stability.w));
  let nl=sat(dot(n,g.sun.xyz));
  let hemi=.48+.38*n.y;
  let skyLight=g.ambient.x*skyTint()*(.25+.42*hemi)*(.42+.58*g.droplet.w);
  let leafLight=select(vec3f(0.),leafGlint(n,view),plant);
  if(!glacier){albedo=mix(albedo,vec3f(.76,.85,.92),snow);}
  let variance=(dot(dpdx(n),dpdx(n))+dot(dpdy(n),dpdy(n)))*g.sampling.x*g.sampling.x;
  if(g.style.x==3.||g.style.x==4.){
    let blur=select(min(.14,variance*.14),min(.11,variance*.13)+.062*smoothstep(.003,.074,footprint),glacier);
    rough=sqrt(rough*rough+blur);
    if(!plant){rough=wetLobe(rough,max(wet,film),n,view,footprint,variance);}
  }
  var c=vec3f(0.);
  if(glacier){
    c=iceLight(albedo,n,view,shade,rough,max(wet,film),snow);
  }else{
    let spec=ggx(n,view,rough,.043);
    c=albedo*(skyLight+lightColor()*(nl*.32+leafLight)*shade)+lightColor()*spec*shade*.48;
    if(!plant){
      let dir=reflect(-view,n);
      let fresnel=schlick(.04,sat(dot(n,view)));
      c+=environment(dir,rough)*fresnel*(.035+.63*wet+.33*film)*sat(dir.y+.25);
      if(g.scene.x==4.){c=mix(c,environment(dir,rough)*.82,.71);}
      if(g.scene.x==7.){c+=albedo*environment(dir,rough)*.64;}
      if(millMetal>0.){
        c+=environment(dir,rough)*albedo*millMetal*.56;
        c+=lightColor()*ggx(n,view,rough,.48)*shade*.45*millMetal;
      }
    }
  }
  if(g.style.w==2.){c*=.29;}
  if(finishShare(5.)>0.&&!plant){c+=lavaBounce(p,n,view,albedo,rough)*finishShare(5.);}
  if(g.style.w==12.){c+=sluiceLight(p,n,view,albedo,rough,false);}
  c+=livingGlow+rig(p,n,view,albedo,rough)+strike(p,n,view,albedo)+fireLight(p,n,view,albedo,rough);
  if(modelView()){c=modelSurface(p,n,view,albedo,c,vec3f(1.));}
  if(!plant && g.neon.y>0.){c=neonBanks(c,p,footprint);}
  return gradeSample(vec4f(atmospheric(p,gradeTarget(c,select(g.stoneGrade,g.plantGrade,plant))),select(1.,20.+f32(id),plant)),
    select(Z_STONE,Z_PLANTS,plant),p.y,wet,v.motion,v.pos.xy);
}

struct Bird {
  @builtin(position) pos:vec4f,
  @location(0) world:vec3f,
  @location(1) normal:vec3f,
  @location(2) local:vec3f,
  @location(3) feather:vec2f,
  @location(4) @interpolate(flat) pigment:vec3f,
  @location(5) @interpolate(flat) flight:f32,
}
fn birdTurn(angle:f32)->mat2x2f {
  let c=cos(angle);
  let s=sin(angle);
  return mat2x2f(c,s,-s,c);
}

@vertex fn birdVS(v:Geometry,@builtin(instance_index) instance:u32)->Bird {
  let id=f32(instance);
  let t=g.eye.w;
  let seed=hash(id*17.42+1.);
  let size=g.birds.z*(.96+.1*hash(id+27.));
  let spread=g.birds.y;
  let span=24.+g.flock.x*g.birds.x;
  let x=fract((t*4.*g.flock.y+9.2-id*1.27*g.birds.x)/span)*span-11.;
  // Consecutive birds take different depth lanes. Follow the analytic
  // tangent rather than yawing the mesh independently of its direction.
  let arc=.31*x+1.57*id;
  let climb=.38*x+2.24*id;
  let lane=fract(.618034*id+.18)-.5;
  let spreadZ=min(2.3,spread);
  let z=3.74+lane*3.34*spreadZ+.94*sin(arc);
  let y=g.flock.z+(.51*sin(climb)+(seed-.5)*1.85)*spread;
  let phase=2.*PI*t*g.flock.w*(2.61+.71*seed)+id*6.87;
  let glide=smoothstep(.54,.97,sin(.93*t+seed*23.));
  let effort=smoothstep(0.,.26,g.flock.w)*(1.-.91*glide);
  let bodyLift=-.037*sin(phase-.75)*effort*size;
  let origin=vec3f(x,max(.12+size*.65,y+bodyLift),z);
  let pitch=.194*spread*cos(climb)+.036*effort*sin(phase-.5);
  let forward=normalize(vec3f(1.,pitch,.2914*cos(arc)));
  let flank=normalize(cross(forward,vec3f(0.,1.,0.)));
  let frame=mat3x3f(forward,cross(flank,forward),flank);
  let bank=-.36*sin(arc)*min(1.,g.flock.y);

  var p=v.p;
  var n=v.n;
  let code=u32(v.kind.y);
  let layer=f32(code>>16u);
  let uv=vec2f(f32((code>>8u)&255u),f32(code&255u))/255.;
  var roll=bank;
  if(code>0u){
    // Two successive rotations about shoulder and wrist keep the hand
    // attached. Outer primaries bend later than the arm on the upstroke.
    let side=sign(p.z);
    let reach=abs(p.z)-.07;
    let tip=smoothstep(.26,.59,reach);
    let arm=.095+effort*(.91*sin(phase)-.08*sin(2.*phase));
    let hand=.06+effort*(1.02*sin(phase-.71-tip*.17)-.14*cos(phase));
    let armLength=min(reach,.255);
    let handLength=reach-armLength;
    let a=birdTurn(arm);
    let b=birdTurn(hand);
    let lift=a*vec2f(armLength,0.)+b*vec2f(handLength,0.);
    let twist=mix(arm,hand,smoothstep(.215,.296,reach));
    let skin=birdTurn(twist);
    let curve=lift+skin*vec2f(0.,p.y-.05);
    p=vec3f(p.x-.072*tip*effort*(1.+cos(phase)),.05+curve.y,side*(.07+curve.x));
    let direction=skin*vec2f(side*n.z,n.y);
    n=vec3f(n.x,direction.y,direction.x*side);
  }else{
    // The long tail acts as a rudder while the head stays nearly level.
    let rudder=smoothstep(.185,.71,-p.x);
    let head=smoothstep(.107,.218,p.x);
    roll*=1.-head*.79;
    let trim=birdTurn(rudder*(.15*sin(arc)-.052*cos(phase-.8)*effort)-head*pitch*.68);
    p=vec3f(trim*(p.xy-vec2f(.16,.07))+vec2f(.16,.07),p.z);
    n=vec3f(trim*n.xy,n.z);
    p.z+=rudder*bank*.16;
  }
  let turn=birdTurn(roll);
  let local=vec3f(p.x,turn*p.yz);
  let point=warp(origin+frame*local*size);
  let normal=frame*vec3f(n.x,turn*n.yz);
  // Follow the flock trajectory through a wrap, excluding wing flutter.
  let flight=abs(4.*g.flock.y)*length(vec3f(1.,select(0.,.1938*spread*cos(climb),y+bodyLift>.12+size*.65),.2914*cos(arc)));
  return Bird(clip(point),point,normal,v.p,uv,vec3f(v.kind.x,layer,seed),flight);
}

@fragment fn birdFS(v:Bird)->ZonePixel {
  let quality=g.lensKit.w;
  let p=v.local;
  let id=u32(v.pigment.x);
  let layer=v.pigment.y;
  let seed=v.pigment.z;
  let eye=scenePoint(g.eye.xyz);
  let view=normalize(eye-v.world);
  var n=normalize(v.normal);
  // The same cambered surface carries the underside and top of each vane.
  n=select(n,-n,dot(n,view)<0.);
  let width=abs(2.*v.feather.y-1.);
  let lengthwise=v.feather.x;
  let barbPhase=lengthwise*54.-width*5.7;
  let footprint=fwidth(barbPhase)*g.sampling.x;
  let cell=vec2f(p.x*29.+.5*abs(sin(p.y*34.)),p.y*48.+abs(p.z)*32.);
  let bodyFootprint=length(fwidth(cell))*g.sampling.x;
  let pigment=array<vec3f,6>(vec3f(1.04,.034,.018),vec3f(1.27,.63,.014),
    vec3f(.007,.127,.97),vec3f(.006,.38,.21),vec3f(.93,.82,.67),vec3f(.012,.01,.014));
  var albedo=pigment[id];
  let wing=layer>0.;
  let bill=p.x>.302&&id>=4u;
  let iris=!wing&&p.z*p.z>.011&&p.x>.24&&p.x<.29&&p.y>.108;
  let feathers=wing||id==0u||id==2u;
  var rough=select(.39,.65,feathers);
  var relief=1.;
  if(feathers){
    // Feather patterns stay in the bind pose. No noise slides over a
    // wing when it flaps or over the bird as it flies across the world.
    if(id==0u){
      albedo=mix(albedo,vec3f(.56,.009,.024),.51*(1.-smoothstep(-.22,.17,p.x)));
      albedo.g*=.77+.55*seed;
    }
    if(id==2u||id==3u){
      let tip=smoothstep(.28,.99,lengthwise);
      albedo=mix(albedo,vec3f(.006,.066,.42),tip*.68);
      albedo+=vec3f(.005,.12,.19)*(1.-tip)*(.42+.58*seed);
    }
    if(quality>.5){
      if(wing&&layer<5.){
        let center=1.-smoothstep(.006,.056+footprint*.018,width);
        let edge=smoothstep(.68,1.,width);
        let barbs=cos(2.*PI*barbPhase)*(1.-smoothstep(.2,.66,footprint));
        relief=.78+.23*lengthwise+.18*center-.27*edge;
        if(quality>1.5){
          relief+=.112*barbs+.13*(noise(vec2f(lengthwise*162.,width*9.))-.5);
        }
      }else{
        let row=fract(cell.y+.5*floor(cell.x));
        let crest=fract(cell.x+.48*(row-.5)*(row-.5));
        let scallop=smoothstep(.73,1.,crest)-.14;
        relief=1.-.29*scallop*(1.-smoothstep(.22,.85,bodyFootprint));
        if(quality>1.5){
          let st=vec2f(p.x*97.-p.y*49.,p.z*285.+p.y*258.);
          relief+=.24*(noise(st)-.5)*(1.-smoothstep(.09,.77,bodyFootprint));
        }
      }
    }
    if(wing){
      let back=smoothstep(.17,.91,-n.y);
      albedo=mix(albedo,vec3f(.49,.045,.024),back*.27);
    }
  }else if(bill){
    let tip=smoothstep(.361,.404,p.x);
    albedo*=1.-tip*(1.-smoothstep(.014,.109,p.y))*.89;
    if(quality>1.5){albedo*=.91+.15*noise(p.xy*vec2f(520.,69.));}
  }
  if(iris){rough=.18;}
  let saturation=select(1.,g.birds.w,feathers);
  albedo=max(vec3f(.003),mix(vec3f(dot(albedo,vec3f(.28,.6,.12))),albedo,saturation));
  let facing=sat(dot(n,view));
  let sun=dot(n,g.sun.xyz);
  let shade=shadow(v.world+n*.014);
  let rim=pow(1.-facing,3.);
  let skyFill=skyTint()*(.25+.17*n.y)+vec3f(.13,.117,.114);
  let direct=lightColor()*shade*(.045+.26*sat(sun));
  let transmission=select(0.,.23*sat(-sun)*(.34+.66*lengthwise),wing);
  let radiance=g.spray.x;
  let sheen=ggx(n,view,rough,.042)*shade;
  let highlights=lightColor()*(.34+.18*radiance)*sheen;
  let backlight=lightColor()*transmission*shade;
  let ambient=skyFill+vec3f(.09+.18*radiance);
  var result=albedo*relief*(ambient+direct+backlight)+highlights;
  result+=mix(albedo,vec3f(1.),.13)*radiance*rim*.46;
  if(iris&&id==4u&&abs(p.z)>.114){result+=vec3f(1.5);}
  result+=rig(v.world,n,view,albedo,rough)+fireLight(v.world,n,view,albedo,rough);
  return gradeSample(vec4f(atmospheric(v.world,result),41.),
    Z_PROPS,v.world.y,0.,v.flight,v.pos.xy);
}
`;var Ft=`// Each ribbon is parameterized by flight time. Its leading edge is horizontal
// above the shelf and accelerates along the local gravity vector after release.
struct Ribbon {
  @builtin(position) pos:vec4f,
  @location(0) world:vec3f,
  @location(1) coords:vec3f,
  @location(2) layer:f32,
  @location(3) feed:f32, // metres upstream, then negative flight time. Other skins carry -1.
  @location(4) source:vec2f, // original stream index and unbent texture coordinate
  @location(5) ledge:vec2f, // extra travel time and local impact foam
  @location(6) tongue:f32, // moving impact lobe of the arriving parcel
}
fn stream(i:u32)->vec4f {
  if(g.channel.x>0. || g.style.w==12.){
    // Keep all secondary jets inside the one outlet, even for a narrow lip.
    let lane=array<f32,5>(0.,-.405,.401,-.219,.178)[i];
    let width=array<f32,5>(1.,.17,.18,.2,.31)[i];
    let x=BRINK.x+lane*3.9*g.cascade.y;
    return vec4f(x,width*3.9,BRINK.y,sillZ(x,0.));
  }
  return freeOutlet(i);
}
fn corner(id:u32)->vec2f {
  return array<vec2f,6>(vec2f(0.,0.),vec2f(0.,1.),vec2f(1.,1.),vec2f(0.,0.),vec2f(1.,1.),vec2f(1.,0.))[id%6u];
}
// Compress the last ripples on a fast approach so they cross the brink
// at the jet's speed. Change the spacing, keeping integrated travel intact
// through pauses and reversals. The spatial derivative is 1 + k/(1+d)^2,
// positive even on a short reach. Opposing independent currents stay free.
fn riverTravel(d:f32,flight:f32)->f32 {
  let reach=(1.48+.75*sqrt(g.fluid.x/10.5))*g.cascade.z;
  let upstream=g.inlet.z*g.physics.z;
  let jet=reach*g.cascadePhase.z;
  let water=openWater();
  let k=water*clamp((upstream-jet)*jet/(jet*jet+.04),0.,2.);
  return g.upstream.w+d+k*d/(1.+d)-flight*mix(2.4,reach*(1.+k),water);
}
fn channelSurface(x:f32,d:f32)->vec3f {
  if(d==0.){return channelHead(x);}
  let section=channelSection(d);
  let lateral=x*2.*section.y;
  let q=vec2f(lateral*1.78,riverTravel(d,0.)*.56);
  let wave=noise(q)*.76+.24*noise(q*2.1+1.27)-.5;
  let chop=.115*min(2.,g.upstream.y)*g.channel.y*sat(abs(g.inlet.z));
  let standing=riffle(d,x*2.)*min(.18,.22*g.inlet.y)*g.channel.y*sat(abs(g.inlet.z));
  // Trade the river chop for the lip's travelling ribs before release.
  // Extrapolating a whole crest wave into the jet left a frozen ridge.
  let dry=(1.-smoothstep(0.,.35,g.fluid.x))*(1.-smoothstep(0.,.96,d));
  let level=section.z+standing+g.channel.w*smoothstep(0.,1.55,d)+chop*wave*smoothstep(0.,1.24,d)-.22*dry;
  let worldX=section.x+lateral+siteCrest(x,d).x;
  return vec3f(worldX,level,channelZ(worldX,d));
}
fn inletTravel(d:f32)->f32 {
  // The short seated feeder covers 2.49 m. Use metres per cycle on both
  // feeders to avoid a sudden speed change at the release row.
  let reach=(1.48+.75*sqrt(g.fluid.x/10.5))*g.cascade.z;
  return -d/max(.32,reach);
}

// The upper plunge accelerates to the sill, crosses the shelf, then starts
// a second ballistic arc from rest in the vertical direction.
fn siteFlight(p:vec3f,x:f32,t:f32,flow:f32)->vec3f{
  let amount=g.fallShape.x;
  let h=sat(t*t);
  var q=p;
  if(g.fallSite.x>0. || g.fallSite.y>0.){
    let rim=siteCrest(x,max(0.,-t)*7.);
    q+=rim*vec3f(1.-.62*h,1.,1.-.38*h);
    if(g.fallSite.x>0. && t>0.){
      // A fast sheet clears the projecting rock face before drag turns
      // the jet downward. Keep the crest and pool endpoints unchanged.
      let thrust=min(1.92,(1.48+.75*flow)*g.cascade.z);
      q.z+=amount*thrust*t*(1.-t)*(2.-t);
    }
  }
  if(g.fallSite.z>0. && t>0.){
    let a=sat(t/.6);
    let b=sat((t-.6)/.14);
    let c=max(0.,(t-.74)/.26);
    let y=BRINK.y-4.79*a*a-.05*b-1.64*c*c;
    let z=1.07*a+1.11*b+.84*c;
    let nominal=t*(1.48+.75*flow)*g.cascade.z*mix(1.,.52,sqrt(g.ice.x));
    q.y+=(y-BRINK.y*(1.-t*t))*amount;
    q.z+=(z-nominal)*amount;
    q.x+=amount*(.17*sin(PI*b)+x*.7*sin(PI*b));
  }
  if(g.fallSite.w>0. && t>0.){
    // Concentrate forward motion in the first part of the plunge.
    q.z+=amount*1.42*(1.-exp(-6.*t))*(1.-sat(t));
    q.x+=amount*(.14*sin(5.*t)*t+.09*t*t*sin(23.*x));
  }
  return q;
}

// Work in drop height, so the waist stays at the requested level regardless
// of gravity. At the brink every displacement and its first derivative vanish.
fn sculptFall(p:vec3f,s:vec4f,x:f32,flight:f32,span:f32)->vec3f{
  let h=sat(flight*flight);
  let focus=g.fallShape.w;
  let upper=smoothstep(0.,focus,h);
  let lower=smoothstep(focus,1.,h);
  let scale=1.+(g.fallShape.z-1.)*upper+(g.fallShape.y-g.fallShape.z)*lower;
  let envelope=4.*h*(1.-h);
  let spread=smoothstep(0.,.34,h);
  let gather=spread*g.fallPath.w;
  let angle=2.*PI*g.fallRibbons.z*h;
  let phase=2.*PI*(x+.5)*g.fallRibbons.x;
  // Compress each pitch around its centre. This continuous map avoids
  // stretching triangles across discontinuous steps between adjacent jets.
  let fold=sin(phase)*g.fallRibbons.y*spread/(2.*PI*g.fallRibbons.x);
  let center=BRINK.x+(.19+.38*g.jetFlight.x)*h;
  let offset=(s.x-BRINK.x)*gather;
  let displacement=(p.x-center-offset+span*fold)*min(2.5,scale);
  let side=g.fallPath.x*envelope+g.fallPath.z*sin(2.*PI*h);
  // Keep the slope of a pleat comparable across all outlets. Projecting
  // the full depth of the main folds on each narrow side stream turns
  // them edge-on, exposing a stack of overlapping strips.
  let pitch=mix(1.,min(1.,s.y/3.63),select(0.,openWater(),photoSheet()));
  let bow=g.fallPath.y*envelope+pitch*g.fallRibbons.w*spread*cos(phase);
  let q=vec3f(center+side+displacement*cos(angle),p.y,p.z+bow+1.36*tanh(.72*displacement*sin(angle)));
  return mix(p,q,g.fallShape.x);
}
fn ribbonCoverage(x:f32,flight:f32,grain:vec3f)->f32{
  let gap=g.fallRibbons.y*g.fallShape.x*smoothstep(.015,.31,flight*flight);
  let lane=(x+.5)*g.fallRibbons.x;
  let cuts=g.fallNotches;
  let d=abs(fract(lane)-.5);
  var cover=1.-smoothstep(.5-.39*gap,.55-.39*gap,d);
  if(gap>0. && (cuts.x+cuts.z+cuts.w)>0.){
    let notch=ribbonBreak(lane,g.fallRibbons.x,gap,cuts);
    // Carry a moving, fine-scale edge with the flow. The common feeder
    // row stays solid and the texture freezes with the simulation clock.
    let energy=min(1.,gap*3.4);
    let lift=smoothstep(.14,.78,flight);
    let tear=cuts.z*energy*lift;
    let streak=dot(grain-vec3f(.5),vec3f(.42,.24,.095));
    let within=fract(lane+.5)-.5;
    let pitch=within-notch.x;
    let edge=abs(pitch-tear*streak);
    let softness=.025+.034*tear;
    let frayed=notch.y+tear*.115*(grain.y-grain.z);
    // Pin a wet core at joins between adjacent pitch cells.
    cover=max(smoothstep(frayed-softness,frayed+softness,edge),smoothstep(.425,.498,abs(within)));
    if(cuts.w>0. && notch.z<1.){
      // A thin broken spine suspended between adjacent ribbons. At low
      // flow only the broadest parts of a descending pulse survive.
      let feed=cuts.w*smoothstep(.015,.102,notch.y);
      let pulse=smoothstep(.47,.84,grain.z*.64+grain.x*.36+.48*feed);
      let r=abs(pitch-notch.z-(.028+.46*tear)*streak);
      let core=min(.44*notch.y,(.014+.067*feed)*(.23+.77*pulse));
      let thread=1.-smoothstep(core-.014,core+.014,r);
      cover=max(cover,thread*pulse*sqrt(feed));
    }
  }
  if(g.fallSite.y>0.){
    let slit=min(min(abs(x+.29)*27.,abs(x+.087)*66.),min(abs(x-.125)*33.,abs(x-.337)*49.));
    cover*=mix(1.,smoothstep(.34,1.,slit),g.fallShape.x*smoothstep(0.,.24,flight));
  }
  return cover;
}

// Normalized distance across a strand, round face and travelling neck.
// The same cross section controls silhouettes, depth and the optical path.
fn syrupCord(x:f32,t:f32)->vec3f{
  let travel=t-g.cascadePhase.y;
  let pitch=x*g.syrup.z;
  let lane=syrupLane(pitch,travel);
  let bead=g.coiling.z*(.215*sin(13.7*travel-2.4*pitch)+.118*sin(23.4*travel+1.67*pitch));
  let spread=1.+.41*smoothstep(.953,1.,t)*g.coiling.x;
  let radius=mix(.51,.293,smoothstep(.06,.75,t))*(1.+bead)*spread;
  let side=lane/radius;
  return vec3f(side,sqrt(max(0.,1.-side*side)),bead);
}
// Approximate the second refraction at the far side of a rounded bead.
// Keep the environment fallback for reflected views and off-screen rays.
fn syrupBackdrop(p:vec3f,v:vec3f,n:vec3f,width:f32,ambient:vec3f,speed:f32)->vec3f{
  if(g.brinkLight.z<=0.||g.detail.z>0.){return ambient;}
  let normal=select(n,-n,dot(n,v)<0.);
  let inside=refract(-v,normal,1./g.fluid.w);
  let exitNormal=normal-2.*dot(normal,inside)*inside;
  let outside=refract(inside,-exitNormal,g.fluid.w);
  let sample=project(p+g.brinkLight.z*(width*inside+.71*outside));
  let edge=min(sample,1.-sample);
  let visible=smoothstep(.01,.074,min(edge.x,edge.y));
  let scene=textureSampleLevel(backdrop,linear,clamp(sample,vec2f(.001),vec2f(.999)),0.).rgb;
  let back=mix(ambient,min(scene,vec3f(2.4)),visible);
  if(g.reveal.x!=1.){return back;}
  let amount=zoneStrength(Z_SHEET,p.y,1.,speed);
  if(amount==0.){return back;}
  return mix(back,partnerLight(project(p),sample),amount);
}

// Normalize interpolation over the lanes that actually hit. An adjacent
// clear lane must not drag the impact point towards an unrelated surface.
struct Spill { base:u32, f:f32, weight:f32, hit:vec4f, lag:f32 }
fn spill(slot:u32,x:f32)->Spill{
  let lane=(x+.5)*4.;
  let i=min(3u,u32(lane));
  let n=30u*(slot-1u)+6u*i;
  let part=lane-f32(i);
  let lo=g.rockTrace[n+1u].w*(1.-part);
  let hi=g.rockTrace[n+7u].w*part;
  let f=hi/max(.00001,lo+hi);
  return Spill(n,f,lo+hi,mix(g.rockTrace[n],g.rockTrace[n+6u],f),
    mix(g.rockTrace[n+2u].w,g.rockTrace[n+8u].w,f));
}
fn runoffPoint(route:Spill,station:u32)->vec3f{
  let n=route.base+station;
  return mix(g.rockTrace[n].xyz,g.rockTrace[n+6u].xyz,route.f);
}
fn runoffFlow(t:f32)->f32{
  if(t<=1.){return arrivalFlow(t);}
  let cell=min(15.9999,(t-1.)*15.);
  let i=u32(cell);
  let j=max(i,1u)-1u;
  let a=select(g.runoff[j/4u][j%4u],g.discharge[3].w,i==0u);
  return mix(g.fluid.x,mix(a,g.runoff[i/4u][i%4u],fract(cell)),g.fallMotion.x);
}

// Where the falls strike rock, rock-spray.wgsl replaces these six functions.
// As written here they leave the water alone.
struct RockThrow {
  p:vec3f, velocity:vec3f, size:vec2f, radius:f32, thread:f32, spin:f32, kind:f32, alpha:f32, t:f32, period:f32,
}
fn rockDrape(p:vec3f,x:f32,fall:f32,layer:f32)->vec3f {return p;}
fn rockNormal(r:Ribbon,own:vec3f)->vec3f {return own;}
fn rockTear(r:Ribbon,strands:f32,front:f32,clump:f32)->vec3f {return vec3f(0.,1.,1.);}
fn rockTakes(x:f32,family:f32,haze:bool)->bool {return false;}
fn rockCatch(x:f32,t:f32)->f32 {return 0.;}
fn rockBurst(n:u32,x:f32,r:vec4f,seed:vec4f,shift:f32,haze:bool,radius:f32,budget:f32)->RockThrow {
  return RockThrow(vec3f(0.),vec3f(0.),vec2f(0.),radius,0.,0.,0.,0.,0.,1.);
}

struct SheetPoint {
  p:vec3f,
  clock:f32,
  source:vec2f,
  lag:vec2f,
  tongue:f32,
}
// The mesh and detached water sample this exact pre-warp path. History
// counts full flights since sampling, independent of display frame rate.
fn clearJetAt(t:f32)->f32 {
  return g.clearJet.x*(1.-smoothstep(g.clearJet.y,g.clearJet.y+.17,t*t))*(1.-g.ice.x);
}
fn sheetPoint(instance:u32,x:f32,t:f32,history:f32)->SheetPoint{
  let upstream=g.channel.x>0.;
  let slot=instance%5u;
  let s=stream(slot);
  let resolved=photoSheet() && ingredientShare(0.)>0.;
  let back=resolved && g.jetSpray.y>0. && instance==5u;
  let layer=select(f32(instance/5u),0.,back);
  let fall=max(0.,t);
  let frozen=g.ice.x;
  let speedLane=fbm(vec2f(9.2*(s.x+x*s.y),layer*3.21+5.));
  let approach=max(0.,-t)*(2.49/.34);
  var laneTime=t;
  if(t<0.){laneTime=mix(t,inletTravel(approach),openWater());}
  laneTime*=1.+.23*g.striae.y*(speedLane-.5);
  // Sample a travelling parcel at an earlier epoch. Advance the phase
  // back by the same duration as its motion so a released fold persists.
  laneTime+=history;
  let clock=laneTime*g.physics.z-g.cascadePhase.x;
  // Keep the number of beads constant along the fall even when the
  // viscosity changes. Their phase is the integrated displacement.
  let advected=mix(clock,1.61*(laneTime-g.cascadePhase.y),g.sugar.w);
  let feed=arrivalFlow(fall+history)*flowPulse(-clock);
  let flow=sqrt(feed/10.5);
  let channel=noise(vec2f(x*11.+s.x*5.,13.));
  let overhang=(channel-0.5)*g.cascade.w;
  let resin=ingredientShare(6.)+ingredientShare(3.);
  let neck=mix(1.,1./sqrt(1.+fall*fall*g.resin.z),resin);
  // R\xB2 v stays constant along a round moving thread. Match syrupDraw at
  // the pool, using the local delayed discharge for a changing feed.
  let speedRatio=2.*s.z*fall/((1.48+.75*flow)*g.cascade.z*mix(1.,.52,sqrt(frozen)));
  let draw=mix(1.,inverseSqrt(sqrt(1.+speedRatio*speedRatio)),g.syrup.y*g.sugar.w);
  let width=draw*s.y*g.cascade.y*mix(0.13+0.87*flow,1.,frozen)*(0.94+fall*fall*g.cascadePhase.w)*neck;
  let visc=1./(1.+g.fluid.y*0.64);
  let u=vec2f(x*s.y*8.+instanceOffset(select(instance,0u,back)),advected*1.67);
  let clearJet=clearJetAt(fall);
  let rough=1.-.964*clearJet;
  let turbulence=rough*g.fallMotion.y*(fbm(u)-0.5)*visc*g.cascade.w*(1.-.88*sqrt(frozen))*g.hydraulic.x;
  let ledge=overhang*(0.32+0.36*t);
  let ribs=fbm(vec2f((s.x+s.y*x)*3.1,3.9));
  let pulses=fbm(u*vec2f(.54,1.76)+ribs*1.9)-.5;

  let jet=rough*(noise(vec2f(u.x*.36,13.8+layer*1.3))-.5);
  var p=vec3f(s.x+width*x,s.z-fall*fall*s.z,s.w+ledge+t*(1.48+flow*0.75)*g.cascade.z*mix(1.,.52,sqrt(frozen)));
  p.x+=turbulence*(0.17+fall*0.99)+jet*0.21+fall*fall*0.19+g.jetFlight.x*fall*fall*0.38;
  p.y+=turbulence*0.18+layer*0.045;
  p.z+=jet*(0.58+fall*0.86)+turbulence*(0.26+fall*0.48)+layer*0.17+min(0.,t)*7.;
  let disintegrate=rough*g.fallMotion.y*g.cascade.w*visc*(1.-frozen);
  if(clearJet>0.){
    let wave=sin(advected*(7.+4.*visc)+2.*x)*.025*g.clearJet.z;
    p.z+=wave*clearJet*smoothstep(.0,.48,fall);
  }
  p.x+=disintegrate*(t*t*pulses*.79+(ribs-.5)*.26);
  p.z+=disintegrate*(.54*fall*pulses+(ribs-.5)*.76);
  p.y+=ledge*(1.-fall)*0.39;
  if(g.sugar.w>0.){
    // Broad syrup strands keep their cross sections as they stretch.
    // Suppress independent displacement of the three spray sheets.
    let arc=vec3f(s.x+width*x+(.19+.38*g.jetFlight.x)*fall*fall,s.z*(1.-fall*fall),
      s.w+t*(1.48+.75*flow)*g.impactAxis.w+min(0.,t)*7.);
    p=mix(p,arc+vec3f(0.,0.,.012*layer),g.sugar.w*.97);
  }
  if(ingredientShare(0.)>0.&&fall>0.){
    let tumble=ingredientShare(0.)*(speedLane-.5)*g.cascade.w*(1.-frozen);
    p.z+=tumble*fall*1.8;
    p.x+=fall*fall*(.74*tumble+.28*sin(x*35.+s.x)*tumble);
    p.y+=.065*tumble*(1.-fall);
  }
  if(fall>0.&&ingredientShare(0.)>0.){
    let moving=currentFold(x,fall,advected,layer,s.x);
    let gate=select(smoothstep(0.,.072,fall),smoothstep(0.,.22,fall),upstream);
    p+=moving*gate*ingredientShare(0.)*(1.-frozen)*g.fallMotion.y*g.cascade.w;
  }
  if(ingredientShare(0.)>0.&&fall>0.){
    // Displace the sheet with resolved bends. Keep the sub-mesh filaments
    // in shading so neighboring paths cannot cross dozens of times per row.
    let smoothTravel=vec2f((s.x+x*s.y)*.89+layer*5.7,advected*1.68/max(.49,g.breakupFlow.w));
    let longWave=noise(smoothTravel)-.5;
    let knots=noise(smoothTravel*vec2f(1.57,2.14)+longWave*.42)-.5;
    let choppy=visc*g.cascade.w*g.fallMotion.y*(1.-frozen);
    let splay=(.08+.26*fall)*longWave*g.breakup.y+(.038+.073*abs(x))*fall*knots*g.breakup.z;
    let ctr=s.x+width*x+.19*fall*fall+.38*g.jetFlight.x*fall*fall;
    let vel=t*(1.48+.75*flow)*g.cascade.z*mix(1.,.52,sqrt(frozen));
    let rolling=vec3f(ctr+choppy*splay,s.z-fall*fall*s.z+.031*layer+choppy*longWave*.073,
       s.w+vel+layer*.19+choppy*((.24+.37*fall)*longWave*g.breakupFlow.x+knots*g.breakup.y*.146));
    let strength=ingredientShare(0.)*(1.-frozen)*smoothstep(.0,.23,fall);
    p=mix(p,rolling,strength*vec3f(.94,.88,.86));
  }
  let projection=(1.48+flow*.75)*g.cascade.z*mix(1.,.52,sqrt(frozen));
  if(!upstream){
    // Short feed seated inside the shelf. Previously the horizontal
    // sheet overshot the back of the cliff by up to several metres.
    let d=sat(-t/.34);
    let across=x*select(s.y,3.9,slot==0u)*g.cascade.y;
    let head=s.z-.255*smoothstep(.31,.98,d)+.031*(ribs-.5)*g.brinkLight.x;
    let z=select(s.w+projection*t,s.w-2.49*d,t<0.);
    let seated=vec3f(s.x+across,head-fall*fall*s.z,z);
    let free=smoothstep(.0,.32,fall);
    p=mix(seated,p,free);
  }else{
    let across=(s.x-BRINK.x+x*s.y*g.cascade.y)/(3.9*g.cascade.y);
    let start=channelHead(across)-siteCrest(across,0.);
    let advance=t*(1.48+flow*.75)*g.cascade.z*mix(1.,.52,sqrt(frozen));
    let arc=start+vec3f(0.,-start.y*t*t,advance);
    p=mix(arc,p,smoothstep(0.,.43,t));
  }
  let stripe=x*s.y*g.cascade.y;
  if(slot==0u && fall<.31){
    let bedX=BRINK.x+3.9*x*g.cascade.y;
    p+=sillCurrent(bedX,x,approach,laneTime,fall);
  }else if(resolved && !upstream && fall<.31){
    // Bed the shallow side outlets against the stone as well. The last
    // strip rolls under the ledge, leaving no straight, exposed shelf.
    p+=.63*sillCurrent(s.x+stripe,x,approach,laneTime,fall);
  }
  if(resolved && fall>0.){
    let delta=crestPath(stripe,fall,laneTime,layer,s.x);
    p+=delta*(1.-frozen)*ingredientShare(0.)*(.35+.65*g.cascade.w)*g.fallMotion.y;
    let ridge=waterRidge(s.x+stripe,laneTime-g.cascadePhase.y);
    let choppy=openWater()*sat(g.fallMotion.y*g.cascade.w)*visc;
    let released=smoothstep(.026,.34,fall)*(1.-smoothstep(.84,1.,fall));
    let edge=smoothstep(.24,.5,abs(x));
    let reach=choppy*released*min(1.,width*.53);
    p.x+=reach*edge*g.breakup.z*(.47*ridge.y+.14*ridge.z);
    p.z+=reach*g.breakup.y*(.47*ridge.x+.06*ridge.z);
  }
  let source=vec2f(f32(instance%5u),select(p.x,s.x+stripe,resolved));
  if(g.fallShape.x>0. && fall>0.){p=sculptFall(p,s,x,fall,width);}
  if(g.fallShape.x>0.){p=siteFlight(p,x,t,flow);}
  var tongue=vec2f(.5,0.);
  if(resolved){
    let water=ingredientShare(0.)*(1.-frozen);
    if(slot==0u && layer==0. && g.jetSpray.y>0.){
      p+=water*depthOffset(fall,x,feed,back,projection);
    }
    // The coarse air lanes share the impact fan's parcel clock. Carry
    // one value per vertex so the fan, spray and sheet follow the same
    // lobes without two more texture reads per transparent fragment.
    if(fall>.79 || slot==0u){
      let released=fall+history-g.cascadePhase.y;
      tongue=impactTongue(stripe,released,flow);
      if(fall>.79){
        p+=water*impactFan(x,stripe,released,fall,layer,flow,tongue)*select(.56,1.,slot==0u);
      }
    }
  }
  if(ingredientShare(2.)>0.&&t>0.){
    // Resolve the rounded front in geometry. The projected mask uses
    // the same travelled phase and cross-section at fragment frequency.
    let section=silverSection(x,fall,1.18*(laneTime-g.cascadePhase.y));
    let band=1.-smoothstep(.18,.47,g.bowTrim.z/g.detail.y);
    // The base of a high-tension free jet converges on the same
    // arrival span used to apply pressure to the pool. Keep the
    // designed turn, folded and split profiles on complex sheets.
    if(slot==0u&&g.fallRibbons.y==0.&&g.impactSpan.y+g.impactSpan.z==0.&&g.impactSpan.w==0.){
      let radius=landingRadius(flow,g.ice.x,g.impactSpan);
      let reach=g.impactAxis.w*(1.48+.75*flow);
      let centre=vec2f(-.53+.38*g.jetFlight.x,-3.26+reach);
      let base=centre+g.impactAxis.xy*(2.*x*(radius-.11));
      let join=ingredientShare(2.)*(1.-frozen)*smoothstep(.83,.997,fall);
      let seated=mix(p.xz,base,join);
      p=vec3f(seated.x,p.y,seated.y);
    }
    let thickness=.41*width/g.bowTrim.z*sqrt(max(0.,section.y*section.y-section.x*section.x));
    p.z+=thickness*band*ingredientShare(2.)*smoothstep(.01,.33,t)*(1.-frozen);
  }
  if(g.sugar.w>0.&&t>0.){
    let cord=syrupCord(x,fall);
    let bend=syrupBend(fall,s.x+.63*x*g.syrup.z);
    let radius=min(.38,.29*width/g.syrup.z)*(1.+cord.z);
    let relief=smoothstep(0.,.36,t)*g.syrup.y*radius*cord.y;
    let fold=g.sugar.w*smoothstep(.86,1.,t)*sat(g.coiling.x)*(1.-g.syrup.x);
    p.x+=bend.x;
    p.y*=1.-.45*fold;
    p.z+=bend.y+(g.sugar.w+.39*fold)*relief;
  }
  // The curtain continues behind rising water but must reach even the
  // lowest dry cell. Keep the upper flight and its release unchanged.
  if(g.checkTone.y>0. && fall>.9){
    p.y+=floorSample(p.xz).x*smoothstep(.9,1.,fall);
  }
  // Keep the authored footprint and arrival clock. Rescale only the
  // gravitational drop as the free surface rises. A shelf route below
  // owns its own height and blends away this offset before touching rock.
  p.y+=poolStage()*fall*fall;
  var deflection=vec2f(0.);
  if(slot>0u&&slot<=3u&&fall>.27&&g.rockLand[slot-1u].z>0.){
    let route=spill(slot,x);
    let elapsed=fall-route.hit.w;
    // Settle flutter over the preceding eighth of a flight. Otherwise
    // the outer strands can clip the steep shoulder above the contact.
    let approachTime=.125;
    if(route.weight>0.&&elapsed>-approachTime){
      let time=sat(elapsed/max(.015,1.-route.hit.w));
      let j=min(4u,u32(time*5.));
      let a=runoffPoint(route,j);
      let b=runoffPoint(route,j+1u);
      let r=time*5.-f32(j);
      // Hermite tangents through the inner knots. Use the segment's
      // own slope at the two endpoints so the last drop clears the lip.
      let left=select(runoffPoint(route,max(1u,j)-1u),2.*a-b,j==0u);
      let right=select(runoffPoint(route,min(5u,j+2u)),2.*b-a,j==4u);
      var path=mix(a,b,r)+.5*r*(1.-r)*mix(2.*a-left-b,2.*b-a-right,r);
      // Fit the lip between the five paths. Moving along (0,1,1)
      // retains the projected point (x,z-y). Rejoin the free spray
      // by the second runoff interval and keep its arrival unchanged.
      let n=route.base;
      let ridge=vec3f(g.rockTrace[n+3u].w,g.rockTrace[n+4u].w,g.rockTrace[n+5u].w);
      let weights=max(vec3f(0.),1.-abs(4.*route.f-vec3f(1.,2.,3.)));
      // Chords can cut through a rounded crown. Fit a parabola through
      // the three interior samples, ignoring relief below one face cell.
      // The correction vanishes at every sample and on the outer quarters.
      let crown=max(0.,ridge.y-max(.05,.5*(ridge.x+ridge.z)));
      let lift=(dot(weights,ridge)+crown*weights.y*(1.-weights.y))*(1.-smoothstep(0.,.4,time));
      path+=vec3f(0.,lift,lift);
      // Carry a thin skin around the bend before the filaments separate.
      let before=min(0.,elapsed);
      path+=vec3f(0.,-s.z*before*(fall+route.hit.w),before*projection);
      let later=smoothstep(.08,.73,time);
      let grain=sat(g.fallMotion.y*g.cascade.w)*(1.-frozen);
      let splash=sin(PI*sat((time-.035)*3.2))*(.37+.63*layer)*g.jetSpray.z;
      let seat=1.-smoothstep(.005,.11,time);
      path.x+=(.016+.19*later)*grain*(pulses+.54*jet)+.23*x*splash;
      path.y+=.033-.022*seat+.019*layer+.052*grain*pulses*(1.-.76*seat)+.069*splash-.28*smoothstep(1.,1.044,fall);
      path.z+=.029-.016*seat+(.022+.065*later)*layer+(.041+.31*later)*grain*jet;
      let captured=route.weight*smoothstep(-approachTime,0.,elapsed);
      // Even a partially wetted lane adheres at the bend. Preserve its
      // volume and flight delay, releasing it over the first interval.
      let grip=captured+.83*captured*(1.-captured)*(1.-smoothstep(.0,.2,time));
      p=mix(p,path,grip);
      deflection=vec2f(time*route.lag,1.-smoothstep(.0,.21,time))*captured;
    }
  }
  if(slot==0u){p=rockDrape(p,x,fall,layer);}
  return SheetPoint(p,clock,source,deflection,tongue.x);
}

@vertex fn fallsVS(@builtin(vertex_index) id:u32,@builtin(instance_index) sourceIndex:u32)->Ribbon{
  // Fully gathered falls have no surviving secondary fragments. Compact
  // the draw to the three primary sheets and preserve their layer seeds.
  let instance=select(sourceIndex,sourceIndex*5u,g.plunging.z>0.);
  let m=u32(g.detail.y);
  let uv=vec2f(f32(id%(m+1u)),f32(id/(m+1u)))/f32(m);
  let upstream=g.channel.x>0.;
  let main=upstream&&instance==0u;
  let resolved=photoSheet() && ingredientShare(0.)>0.;
  let back=resolved && g.jetSpray.y>0. && instance==5u;
  // Both skins share the identical surface noise, release time and
  // silhouette. They separate along the normal after shaping.
  let layer=select(f32(instance/5u),0.,back);
  // The scattering sheets are redundant behind a continuous viscous
  // surface. Keep one connected layer so the wet lip cannot draw twice.
  if((g.sugar.w>=1.||ingredientShare(2.)>=1.)&&layer>.5){
    return Ribbon(vec4f(0.,0.,-1.,1.),vec3f(0.),vec3f(0.),layer,0.,vec2f(0.),vec2f(0.),.5);
  }
  let x=uv.x-0.5;
  // One row exactly on the crest, shared by both halves of the same mesh.
  // The original time parametrization need not land on zero at any quality.
  let row=id/(m+1u);
  let lipRow=select(select(max(1u,m/7u),0u,upstream),m/2u,main);
  if(main&&row<=lipRow){
    // Concentrate samples at the bend, especially on a long Low mesh.
    let u=f32(lipRow-row)/f32(lipRow);
    let d=g.channel.x*u*mix(.25,1.,u);
    let lane=inletTravel(d);
    let track=BRINK.x+3.9*x*g.cascade.y;
    let water=warp(channelSurface(x,d)+sillCurrent(track,x,d,lane,0.));
    return Ribbon(clip(water),water,vec3f(x,lane*g.physics.z-g.cascadePhase.x,0.),0.,d,vec2f(0.,track),vec2f(0.),.5);
  }
  let distance=f32(row)-f32(lipRow);
  let uFree=select(.34*distance/max(1.,f32(lipRow)),1.07*distance/f32(m-lipRow),row>=lipRow);
  let t=mix(uFree,mix(uFree,sqrt(max(0.,uFree)),.52),ingredientShare(0.)*smoothstep(.002,.28,uFree));
  let sheet=sheetPoint(instance,x,t,0.);
  let p=warp(sheet.p);
  let fall=max(0.,t);
  // The primary draw alone owns the surface through the turn.
  return Ribbon(clip(p),p,vec3f(x,sheet.clock+sheet.lag.x*g.physics.z,fall),layer,select(-1.,-fall,instance==0u),sheet.source,sheet.lag,sheet.tongue);
}
fn instanceOffset(i:u32)->f32 {return f32(i)*14.37;}
// Advect along the channel, so ripples turn with the banks. Use integrated
// travel rather than speed times age, which races as a speed LFO changes.
fn riverWake(p:vec2f)->vec3f {
  var wave=vec3f(0.);
  for(var i=0;i<8;i++){
    let hit=g.riverWakes[i];
    let age=g.eye.w-hit.z;
    let lifetime=age/g.wakeSize.z;
    if(hit.w<=0.||age<0.||lifetime>2.1){continue;}
    // The fixed-step river advects each centre before upload. A speed
    // change must never move a wake retroactively by age times speed.
    let q=p-hit.xy;
    let r=max(.001,length(q));
    let phase=r-age*sqrt(g.physics.x*.64)*g.wakeSize.y;
    let k=18./g.wakeSize.w;
    let energy=exp(-6.*g.wakeWave.x*phase*phase-2.35*lifetime);
    wave+=vec3f(q/r*cos(k*phase),.5+.5*sin(k*phase))*energy*sqrt(hit.w);
  }
  return wave*g.wakeSize.x*(1.-g.ice.x);
}
fn riverColor(r:Ribbon,s:f32)->vec3f {
  let d=max(0.,r.feed);
  let lateral=r.coords.x*2.*channelSection(d).y;
  let travel=riverTravel(d,max(0.,-r.feed));
  let bank=smoothstep(.13,.49,abs(r.coords.x));
  let drag=bank*g.streamBed.z;
  // A bounded side current keeps a long-running or modulated stream from
  // accumulating an arbitrarily stretched texture beside the bank.
  let track=vec2f(lateral,travel+drag*.63*sin(.94*lateral-.68*travel));
  let sill=riffle(d,r.coords.x*2.);
  let wake=riffle(d+.26,r.coords.x*2.);
  let turbulence=g.upstream.x*g.channel.y;
  let chop=g.upstream.y*g.channel.y;
  let current=sat(abs(g.inlet.z));
  let broad=fbm(track*vec2f(1.36,.61))-.5;
  let q=track*vec2f(3.41,1.18)+broad*(1.48*turbulence);
  let detail=fbm(q)-.5;
  let froth=fbm(q*vec2f(2.3,1.76)+broad*1.3);
  let slope=vec2f(broad+.46*(froth-.5),detail)*(.11+chop*.49)*(.22+.78*current);
  let disturbance=riverWake(r.world.xz);
  let normalRise=g.streamBed.x+(wake-sill)*g.channel.y*.59*current;
  let n=normalize(vec3f(slope.x+.39*disturbance.x,1.,slope.y+normalRise+.39*disturbance.y));
  let v=normalize(scenePoint(g.eye.xyz)-r.world);
  let fres=schlick(.025,sat(dot(v,n)));
  let gravel=material(r.world.xz*.21+slope*.065,0,2.).rgb;
  // Let light through the same core that reaches the launch row.
  let depth=max(0.,channelDraft(d)*(1.-.68*sill)+g.channel.w*smoothstep(0.,1.55,d))*(1.-.61*bank);
  let transmit=exp(-(g.tint.w*2.3+g.streamBed.w*1.82)*depth/max(.34,abs(dot(n,v))))*
    mix(.57,1.,smoothstep(.0,1.31,d));
  let phases=stirred(vec2f(lateral,-d));
  let tint=phaseTint(phases.weights);
  let sediment=mix(tint*.47,vec3f(.228,.14,.065),g.streamBed.w*.87);
  var body=mix(sediment,gravel*gravel*.68,transmit)*(.68+.32*s);
  if(g.reveal.x==1.){
    let zone=select(Z_SHEET,Z_POOL,r.feed>=0.);
    let strength=zoneStrength(zone,r.world.y,1.,abs(g.inlet.z));
    if(strength>0.){
      let rayIn=refract(-v,n,1./max(1.001,g.fluid.w));
      let hit=project(r.world+rayIn*depth/max(.29,abs(dot(n,rayIn))));
      body=mix(body,mix(sediment,partnerLight(windowUV(r.pos.xy),hit),pathGain(vec3f(transmit))),strength);
    }
  }
  let reflection=min(vec3f(2.47),sky(reflect(-v,n)));
  let water=mix(body,reflection,min(.4,.062+fres*.64))+
    min(vec3f(.91),ggx(n,v,.27,.021)*s*lightColor());
  let shore=smoothstep(.22,.48,abs(r.coords.x));
  let boil=smoothstep(.49,.88,froth+detail*.52+broad*.34);
  let crest=1.-smoothstep(-.04,1.6,d+.47*detail+.37*broad);
  let rapid=g.channel.y*(wake*1.22+sill*.69)*(.14+1.72*boil);
  let foam=sat(g.upstream.z*current*(
    (shore*(.36+drag*.5)+turbulence*.36)*boil+rapid+crest*(.074+boil*.36+detail*.32)));
  let milk=skyTint()*(.62+.61*froth)+lightColor()*s*.071;
  var liquid=mix(water,milk,sat(foam+disturbance.z*(.31+g.wakeFx.y)));
  let sand=phaseShare(12.,phases.weights);
  if(sand>0.){
    let dune=noise(track*1.4);
    let quartz=noise(track*116./g.sand.x);
    let ripple=cos(track.y*8.6+1.4*dune);
    liquid=mix(liquid,tint*(1.-.48*g.sand.y)*(.49+.32*quartz+.37*dune+.12*g.sand.w*ripple)*(.42+.67*s),sand);
  }
  liquid=phaseEffluent(phases.weights,liquid,broad,detail,foam);
  if(g.sugar.w>0.){
    let weight=syrupWeight(phases.weights);
    let hue=syrupTint(phases.weights);
    let syrup=hue*(.12+.23*s+.14*broad)+reflection*(.074+.85*fres)*g.coiling.w;
    liquid=mix(liquid,syrup,weight);
  }
  let metal=phaseShare(2.,phases.weights);
  if(metal>0.){liquid=mix(liquid,silverBead(n,v,s),metal);}
  let lava=phaseShare(5.,phases.weights);
  if(lava>0.){
    let age=.24+.37*(1.-exp(-d*.16));
    let pixel=length(g.eye.xyz-r.world)*g.sampling.x/max(1.,g.screen.y);
    liquid=mix(liquid,lavaSkin(track*1.48,age,pixel*1.48)+.038*reflection,lava);
  }
  if(phases.seam>0.){liquid+=mixtureFoam(phases,noise(track*13.));}
  if(g.ice.x<=0.){return liquid;}
  // Frost stays anchored to the banks even while open water is moving.
  let sheet=vec2f(lateral,d);
  let grainIce=fbm(sheet*vec2f(2.24,1.57));
  let seam=abs(noise(sheet*1.83+grainIce*.84)-.5);
  let cracks=1.-smoothstep(.006,.034,seam);
  let air=sat(.06+g.frost.y*(cracks*.72+.45*grainIce)+g.ice.z*.44+.18*shore);
  let blue=mix(vec3f(.031,.146,.26),vec3f(.57,.84,.96),air);
  let ice=blue*(skyTint()*.45+s*lightColor()*.098)*(.69+.65*grainIce);
  let glaze=mix(ice,water,g.ice.w*(1.-air)*.56)+reflection*fres*.31;
  let cover=g.ice.x+g.ice.x*(1.-g.ice.x)*.88*(grainIce-.5);
  return mix(liquid,glaze,smoothstep(.0,1.,cover));
}

// The moving sheet needs fewer octaves than static terrain. Integrate
// fine filaments across a pixel to avoid bright point noise in the distance.
fn flowNoise(uv:vec2f)->f32{
  return .59*noise(uv)+.29*noise(uv*2.11)+.12*noise(uv*4.28);
}
fn thread(uv:vec2f,footprint:f32)->f32{
  let fade=1.-smoothstep(.31,1.7,footprint);
  let base=mix(.5,noise(uv),fade);
  return mix(base,noise(uv*2.1),.29*fade*fade);
}
// One material coordinate for the last metre of inlet and the first
// roll of the jet. Small glints and bubble rafts accelerate around the
// turn with the signed cycle clock. Do not blend two scrolling phases.
fn turnLight(r:Ribbon,face:vec3f,footprint:f32,visibility:f32,base:vec3f)->vec3f{
  let t=r.coords.z;
  let cover=(1.-smoothstep(.012,.15,t))*(1.-smoothstep(.04,1.24,r.feed))*openWater()*smoothstep(0.,.35,g.fluid.x);
  if(cover<=0. || !photoSheet()){return base;}
  let lane=(r.coords.y+g.cascadePhase.x)/g.physics.z-g.cascadePhase.y;
  let x=select(r.source.y,BRINK.x+3.9*r.coords.x*g.cascade.y,r.source.x<.5);
  let cut=sillGroove(x);
  let wave=noise(vec2f(2.7*x+.47*cut,lane*5.12))-.5;
  let uv=vec2f(6.2*x+.69*cut,lane*12.88)+wave*vec2f(1.37,1.83);
  let ripple=noise(uv)-.5;
  let cells=thread(uv*vec2f(4.7,1.93)+2.6*ripple,footprint*5.3)-.5;
  let frost=thread(uv*vec2f(11.5,6.7)+vec2f(2.73*cells,2.8*ripple),footprint*11.9)-.5;
  let reach=g.cascade.z*(1.48+.75*sqrt(g.fluid.x/10.5));
  let normal=normalize(vec3f(0.,reach,2.*g.jetSection.y*t));
  let geom=face*inverseSqrt(max(1e-16,dot(face,face)));
  let axis=mix(normal,select(-geom,geom,dot(geom,normal)>0.),.57*g.jetEdge.w);
  let n=normalize(axis+g.brinkLight.x*vec3f(.53*ripple+.43*cells+.24*frost,0.,.45*wave+.23*cells));
  let view=normalize(scenePoint(g.eye.xyz)-r.world);
  let f0=pow((g.fluid.w-1.)/(g.fluid.w+1.),2.);
  let fres=schlick(f0,abs(dot(view,n)));
  let rough=.101+.15*smoothstep(.025,.45,footprint);
  let skyLight=environment(reflect(-view,n),rough);
  let spec=visibility*lightColor()*ggx(n,view,rough,f0);
  let foam=smoothstep(.12,.46,wave*.33+ripple*.68+cells*.41+frost*.22+.081*cut);
  let white=sat(g.fx.y*foam*(.53+g.jetAir.y*.56));
  let glint=g.brinkLight.w*min(vec3f(1.4),spec);
  let streak=base*max(.12,.77+.38*wave+.48*ripple+.47*cells+.22*frost);
  let film=mix(streak,min(vec3f(2.1),skyLight),sat(g.brinkLight.w*fres*.78));
  let milk=skyTint()*(.49+.39*visibility+.47*frost)+.075*lightColor()*visibility;
  return mix(base,mix(film+glint,milk,white),cover);
}
@fragment fn fallsFS(r:Ribbon)->ZonePixel {
  // Carry the streaks with the sheet so a twisted jet remains legible
  // through its crossing, even when seen nearly edge-on.
  let materialFlow=photoSheet()&&ingredientShare(0.)+ingredientShare(2.)+ingredientShare(3.)>0.;
  let track=mix(r.world.x,r.source.y,select(g.fallShape.x,1.,materialFlow));
  let lane=(r.coords.y+g.cascadePhase.x)/g.physics.z;
  let integrated=1.18*(lane-g.cascadePhase.y);
  // The viscous film still moves across the shelf where drop height is zero.
  let syrupTime=select(lane,r.coords.z,r.coords.z>0.)-g.cascadePhase.y;
  let phaseTime=mix(select(r.coords.y,integrated,materialFlow),1.61*syrupTime,g.sugar.w);
  let faceNormal=rockNormal(r,cross(dpdx(r.world),dpdy(r.world)));
  let waterPixel=max(length(dpdx(r.world)),length(dpdy(r.world)))*g.sampling.x;
  let uv=vec2f(track*5.+r.layer*36.,phaseTime*1.74);
  let footprint=g.sampling.x*g.striae.z*length(fwidth(uv*vec2f(g.striae.x,.58)));
  let cordPixel=min(.3,1.6*g.sampling.x*fwidth(r.coords.x)*g.syrup.z);
  let silverPixel=min(.76,1.55*g.sampling.x*fwidth(r.coords.x)*g.bowTrim.z);
  let bubblePitch=.27/max(.0003,g.syrupCells.x);
  let trapped=vec2f(r.coords.x*g.jetSection.x,phaseTime*4.04)*bubblePitch;
  let airPixel=length(fwidth(trapped))*g.sampling.x;
  let neonPixel=vec2f(fwidth(r.coords.x),fwidth(lane))*g.sampling.x;
  if(g.channel.x>0. && r.feed>=0.){
    let light=shadow(r.world);
    let river=turnLight(r,faceNormal,footprint,light,riverColor(r,light));
    var surface=waterPaint(river);
    if(g.neon.z>0.){surface=neonFalls(surface,r.coords.x,lane-g.cascadePhase.y,0.,r.layer,neonPixel);}
    let stained=dyeLayer(surface,Z_POOL,r.world,1.,abs(g.inlet.z),r.pos.xy,
      vec2f(r.coords.x,-r.feed),waterPixel,false);
    return zonePixel(vec4f(stained,1.),Z_POOL);
  }
  if(g.ice.x>.999){discard;}
  let discharge=runoffFlow(min(1.,r.coords.z)+r.ledge.x)*flowPulse(-r.coords.y);
  if ((discharge<=0.01 && g.ice.x<0.01) || r.world.y< -.22*(ingredientShare(0.)+g.sugar.w)-.44*ingredientShare(2.)) {discard;}
  let t=r.coords.z;
  let p=r.world;
  let visc=1./(1.+g.fluid.y*0.64);
  let curl=g.striae.w*visc;
  let packet=vec2f(uv.x*.53,uv.y*4.62+3.*r.layer)/g.entrain.z;
  let front=flowNoise(packet+vec2f(.42*t,t));
  let swirl=flowNoise(uv*vec2f(.92,1.94)+vec2f(t,t*3.+.73*front));
  let bend=(swirl-.5)*(.84+.67*t)+curl*(front-.5)*(.36+1.38*t);
  let warpUV=uv+vec2f(bend*visc,curl*.13*(front-.5));
  let strands=thread(warpUV*vec2f(4.86*g.striae.x,2.54),footprint*4.86);
  let fine=thread(warpUV*vec2f(13.*g.striae.x,7.75),footprint*13.);
  let clump=flowNoise(warpUV*vec2f(1.07,1.04)+front*.73);
  let foam=sat((swirl*0.22+strands*0.52+fine*0.26-0.335)*2.8+t*0.22);
  let edge=(1.-smoothstep(0.39,0.5,abs(r.coords.x)));
  let streak=smoothstep(0.25,0.61,flowNoise(vec2f(track*3.1+t*0.23+.46*front,8.5)));
  let liquidAlpha=sat((clump*0.48+strands*0.52-0.29-r.layer*0.097)*4.9)*edge*(0.33+streak*0.67);
  let ice=g.ice.x;
  // Ice grows fastest at the margins, leaving a continuous central
  // discharge. A broad frozen seam spans adjacent layers. Thin vertical
  // cutouts on each layer used to turn the curtain into strips of paper.
  var open=1.;
  if(ice>.01){
    let bank=smoothstep(.18,.51,abs(r.coords.x));
    let seam=noise(vec2f(r.coords.x*11.7,5.+.17*r.layer));
    let gaps=noise(vec2f(r.coords.x*37.+.19*seam,p.y*.84+4.47*r.layer));
    let thawLine=.59+.29*(1.-bank)+.38*(seam-.5)+.24*(gaps-.5);
    open=smoothstep(ice-.2,ice+.21,thawLine)*(1.-smoothstep(.83,1.,ice));
  }
  var alpha=liquidAlpha*min(1.,flowPulse(-r.coords.y)*3.)*open;
  let phases=stirred(vec2f(track,6.48-p.y));
  let resin=phaseShare(3.,phases.weights)+phaseShare(6.,phases.weights);
  let waterPart=phaseShare(0.,phases.weights);
  let gritWeight=phaseShare(12.,phases.weights);
  let metal=phaseShare(2.,phases.weights);
  var capillary=vec3f(0.);
  if(metal>0.){
    capillary=silverCord(r,integrated,silverPixel);
    let cover=(1.-smoothstep(.469,.498,abs(r.coords.x)))*capillary.z*open*min(1.,flowPulse(-r.coords.y)*3.);
    alpha=mix(alpha,cover,metal);
  }
  if(resin>0.){
    let w=r.coords.x*mix(18.,6.,sat(r.layer*.44))+r.layer*.23;
    let cord=sin(w*PI+1.42*swirl+g.resin.z*t*.67);
    let strand=smoothstep(.33,.51,abs(cord)+.31*(clump-.5));
    let oilPhase=phaseShare(3.,phases.weights);
    let closure=(1.-smoothstep(.18,.84,t))*.76+.14+.12*(front-.5);
    let seal=oilPhase*sat(closure)*select(.26,1.,r.layer<.5);
    alpha=mix(alpha,edge*open*mix(strand,1.,seal)*flowPulse(-r.coords.y)*(.79+.21*strands),resin);
  }
  let treacle=syrupWeight(phases.weights);
  var cord=vec3f(0.);
  if(treacle>0.){
    cord=syrupCord(r.coords.x,t);
    let face=1.-smoothstep(.97-cordPixel,1.+cordPixel,abs(cord.x));
    let rope=mix(1.,face,smoothstep(.05,.54,t)*sat(1.19*g.syrup.y));
    let taper=1.-smoothstep(.463,.5,abs(r.coords.x));
    // A thin film at the lip draws out into separate cords.
    alpha=mix(alpha,taper*open*rope*flowPulse(-r.coords.y)*(.94+.06*cord.y),treacle);
  }
  let photoWater=waterPart>0.&&photoSheet();
  let section=waterSection(t,discharge);
  let thickness=fallingDepth(t,section,discharge);
  let volume=smoothstep(.008,.31,thickness)*select(.36,1.,r.source.x<.5);
  let inSheet=photoWater && r.layer<.5;
  let tip=smoothstep(.835+.103*clump,1.004,t);
  let bank=smoothstep(.24,.495,abs(r.coords.x));
  // A sheet entrains air as it accelerates. Carry the broad, opaque
  // lobes with the streaks instead of stamping stationary stripes on top.
  let airField=g.entrain.y*((front-.5)*.88+.28*(swirl-.5)+.24*(clump-.5));
  let breakup=smoothstep(.035,.035+g.entrain.x,t+airField);
  let whiten=sat(1.52*section.y+.73*airField);
  let clearJet=clearJetAt(t);
  let entrained=(1.-.94*clearJet)*mix(breakup,whiten,select(0.,.76*g.jetSection.w,photoWater));
  let opticalDepth=g.whitewater.y*max(.05,clump*1.12+.76*strands+.29*swirl-.4)*
    (.86+entrained*1.64)*select(1.,1.+volume*(.36+.65*entrained),inSheet);
  let opacity=1.-exp(-opticalDepth);
  if(waterPart>0.){
    let prior=alpha;
    let striation=flowNoise(vec2f(r.coords.x*23.+.43*swirl+.32*front,r.layer+4.*t+.8*uv.y));
    let pores=smoothstep(.28,.52,striation+.21*(strands-.47)+.085*(1.-t));
    alpha*=.12+.88*pores;
    if(photoWater){
      let mass=smoothstep(.19,.62,clump*.58+strands*.25+.17*front-.05*r.layer);
      let sheet=edge*open*min(1.,flowPulse(-r.coords.y)*3.)*mass;
      alpha=mix(alpha,sheet,.27+.42*entrained)*(.51+.63*opacity);
      if(inSheet){
        // The solid core still transmits the scenery through refraction.
        // Alpha represents its projected coverage, so a dark trough is
        // not a hole in the water. Break the aerated skin at the margins.
        let seam=1.-smoothstep(.44,.5,abs(r.coords.x)+
          (.019*(swirl-.5)+.042*(strands-.5))*t*g.jetEdge.z);
        let core=sat(.85+.39*mass-.17*entrained+.145*g.scatterBody.x*volume);
        let continuous=volume*core*seam*(1.-bank*entrained*.49);
        alpha=max(alpha,continuous*open*min(1.,flowPulse(-r.coords.y)*3.));
      }else{
        // The outermost veil shouldn't form a second lip. Its coverage
        // comes from carried filaments and varies along the lower edge.
        alpha*=smoothstep(.03,.36,t)*(.57+.52*bank);
      }
    }
    alpha=mix(prior,alpha,waterPart);
  }
  if(gritWeight>0.){
    let streamers=fbm(vec2f(track*5.1+.18*swirl,r.layer+swirl*.33));
    let mass=mix(.55*strands+.45*clump,clump,g.sand.y)+.65*(streamers-.52);
    alpha=mix(alpha,open*edge*min(1.,flowPulse(-r.coords.y)*3.)*smoothstep(.29,.58,mass-.042*r.layer),gritWeight);
  }
  let neck=select(0.,1.-smoothstep(.03,.33,-r.feed),g.channel.x>0.);
  if(g.channel.x>0.){
    let part=smoothstep(.05,.34,t+.08*(front-.5));
    // The banks cover the top corners of the mesh. Once free of the
    // rock, do not expose a solid tab where the channel was cut away.
    let margin=abs(r.coords.x)+.027*(swirl-.5)+.018*(strands-.5);
    let tuck=smoothstep(.395,.482,margin)*smoothstep(0.,.03,t);
    alpha=mix(alpha*part,1.-tuck,neck);
  }
  if(g.fallShape.x>0.){
    let gather=g.fallShape.x*g.fallPath.w;
    if(r.source.x>.5){
      alpha*=1.-smoothstep(.32,.87,gather);
    }else if(select(g.scene.w==0.,waterPart>0.,dosed())){
      alpha=max(alpha,gather*edge*open*flowPulse(-r.coords.y)*(.18+.51*strands));
      if(g.fallSite.x>0. || g.fallSite.y>0.){
        alpha=max(alpha,gather*open*flowPulse(-r.coords.y)*(.53+.43*strands)*(1.-smoothstep(.45,.5,abs(r.coords.x))));
        // Leave the shared river row visible while extra sheets separate
        // from the brink. Their denser opacity would otherwise hide it.
        if(g.channel.x>0. && r.layer>.5){
          alpha*=mix(1.,smoothstep(.03,.31,t),gather);
        }
      }
    }
    var strand=r.coords.x;
    if(photoWater&&t>.15&&g.fallRibbons.y>0.){
      // Loosen the straight cut between designer ribbons as their wet
      // cores spread. Carry individual wisps with the descending texture.
      let pitch=g.fallRibbons.x;
      let phase=2.*PI*(strand+.5)*pitch;
      let spread=smoothstep(.8,.993,t)*sat(2.*g.fallShape.x*g.fallRibbons.y);
      let wisp=.21*(front-.5)+.17*(swirl-.5)+.13*(strands-.5);
      let burst=sat(g.jetSpray.z*plungePower(sqrt(discharge/10.5)))*openWater();
      let split=smoothstep(.15,.71,t)*sat(g.fallShape.x*g.fallRibbons.y*4.);
      let fray=split*sat(g.jetEdge.z*g.breakup.z*g.cascade.w)*openWater();
      strand+=(spread*burst*(.045*sin(phase)+g.jetEdge.z*wisp)+fray*.68*wisp)/pitch;
    }
    alpha*=ribbonCoverage(strand,t,vec3f(front,swirl,strands));
  }
  if(r.source.x>.5){alpha*=g.entrain.w;}
  if(r.ledge.x>0.){
    // A film thins as it spreads and breaks up again into drips. Expose
    // patches of wet rock in the gaps instead of layering opaque fans.
    let fan=smoothstep(.006,.082,r.ledge.x);
    let fingers=smoothstep(.29,.71,.47*strands+.29*front+.24*clump);
    let thickness=(.12+.82*fingers)*select(1.,.58,r.layer>.5);
    alpha*=mix(1.,thickness,fan);
  }
  let struck=rockTear(r,strands,front,clump);
  alpha*=struck.y;
  if(r.layer>.5){alpha*=1.-smoothstep(.4,1.,g.sugar.w);}
  // Shape gathering can raise opacity after the river blend. Hold back
  // secondary skins through the roll, including those on a short feeder.
  let extra=r.feed<-.5 && (g.channel.x>0. || (photoWater && r.source.x<.5));
  let released=select(1.,smoothstep(.005,.15,t),extra);
  alpha*=released;
  let separation=g.cascade.w*visc*(1.-ice)*smoothstep(.0,.61,t);
  let threshold=.065+separation*(.04+.18*(1.-streak)+.11*abs(r.coords.x));
  alpha*=smoothstep(.2*threshold,1.35*threshold,alpha);
  if(photoWater && t>.82){
    // Keep the core submerged even in a trough. Only the loose surface
    // strands fade where they spread into the foam.
    let toe=g.jetSpray.z*(.061+.21*front+.23*swirl+.19*strands);
    let continuous=inSheet&&r.source.x<.5;
    let separated=smoothstep(select(-.017,-.13,continuous),toe,p.y-poolStage());
    let loose=select(1.,.31+.39*bank,continuous);
    alpha*=mix(1.,separated,loose*waterPart*sat(g.jetSpray.z)*smoothstep(.82,.98,t));
    // Aerated outer layers lose coherence in the last metre. Keep the
    // continuous core down in the pool while releasing the outer veils
    // at different heights, keyed to their own transported parcels.
    let shred=sat(g.bubbleSkin.x*g.bubbleSkin.y*g.bubbleBody.w*g.fx.y)*waterPart;
    let filaments=smoothstep(.19,.74,.37*front+.34*strands+.29*clump+.26*(swirl-.5));
    let fringe=smoothstep(.82,.988,t+.062*(.47-filaments));
    let toeLight=select(.38+.15*bank,.86+.13*bank,!continuous);
    alpha*=1.-shred*fringe*toeLight*(1.-filaments)*sat(1.4*entrained+.31);
    // Entrain water progressively below the free surface. The air
    // boundary dissolves before the flight mesh terminates.
    let submerged=smoothstep(-.26-.13*front,.09-.08*swirl,p.y-poolStage());
    alpha*=mix(1.,submerged,waterPart*(1.-ice)*smoothstep(.87,.99,t));
  }
  if(alpha<.024){discard;}
  var n=normalize(vec3f((fine-.5)*1.28+(strands-.5)*.74+.34*bend,1.-smoothstep(0.,.28,t)+.36*(front-.5),.25+smoothstep(0.,.2,t)));
  if(clearJet>0.){
    let curl=sin(r.coords.y*26.+r.coords.x*8.)*g.clearJet.z*.12;
    let smoothNormal=normalize(vec3f(r.coords.x*.66,1.-smoothstep(0.,.28,t)+curl,.24+smoothstep(0.,.2,t)));
    n=normalize(mix(n,smoothNormal,clearJet*.97));
  }
  let eye=select(g.eye.xyz,scenePoint(g.eye.xyz),photoWater||treacle>0.||metal>0.||resin>0.);
  let v=normalize(eye-p);
  let visibility=shadow(p);
  var s=visibility;
  if(photoWater){
    s=sheetIrradiance(p,visibility,thickness,entrained,clump);
  }
  if(g.fallSite.x>0. && select(g.scene.w==0.,waterPart>0.,dosed())){
    // Light scatters repeatedly through the aerated volume. A thick
    // cataract receives diffuse skylight even in the wall's hard shadow.
    // Keep the direct highlight tied to the actual shadow map.
    let depth=arrivalFlow(r.coords.z)*flowPulse(-r.coords.y)*smoothstep(.02,.44,t)*(.09+.1*foam);
    let scatter=g.fallShape.x*(1.-exp(-depth));
    s=mix(s,.55+.32*foam+.16*(swirl-.5),scatter);
  }
  let light=0.88+0.48*s+0.26*dot(n,g.sun.xyz);
  let milk=skyTint()*vec3f(0.92,1.,1.04)+lightColor()*s*0.09;
  // The sheet traps more air as it breaks up. Vary the transition with
  // the same moving clumps that shape its strands.
  let aeration=select(1.,mix(.33,1.,entrained),photoWater);
  let air=sat((.04+foam*visc*g.fx.y*1.63+.19*clump)*aeration*g.whitewater.z);
  var color=vec3f(0.);
  // The reference path advances by one unit in g.physics.z seconds.
  // Its vertical tangent grows from zero at release to twice the drop.
  let speed=sheetSpeed(t,stream(min(4u,u32(round(r.source.x)))).z);
  var combined=vec3f(0.);
  let phaseLimit=phaseCount(phases.weights);
  for(var phase=0;phase<phaseLimit;phase++){
    let part=phases.weights[phase];
    if(part<=0.){continue;}
    let materialPhase=phaseMaterial(phase);
    let materialID=materialPhase.w;
    let pigment=materialPhase.rgb;
    color=mix(pigment*0.42+vec3f(0.055),milk,air)*(0.21+strands*0.78+fine*0.48);
    color*=light;
    let f0=select(.035,pow((g.fluid.w-1.)/(g.fluid.w+1.),2.),photoWater);
    let rough=select(0.,.15+.12*air,photoWater);
    let mu=dot(n,v);
    let raySurface=reflect(-v,n);
    var incident=environment(raySurface,rough);
    if(materialID==9. || (materialID==0. && !photoWater)){
      incident=sheetReflection(p,raySurface,vec3f(fine-.5,.3*(strands-.5),0.),rough,air,footprint,incident);
    }
    color+=incident*schlick(f0,select(mu,abs(mu),photoWater))*.44;
    if(photoWater){
      color+=min(vec3f(1.),ggx(n,v,rough,f0)*visibility*lightColor());
    }else{
      color+=pow(sat(fine*1.18),6.)*lightColor()*0.17;
    }
    if(materialID==4.||materialID==5.){color+=pigment*(1.+fine*2.);}
    if(materialID==6.){color=vec3f(0.96,0.95,0.85)*(0.48+0.64*strands+pow(fine,4.));}
    if(g.style.x>=2.){
      let wisps=flowNoise(uv*vec2f(2.14,3.2)+vec2f(t*t*3.5,swirl*4.));
      color*=0.67+0.66*wisps;
      color+=smoothstep(0.39,0.79,wisps)*t*t*skyTint()*0.4;
    }
    if(g.style.x>=3. && materialID==0.){
      let turbulence=flowNoise(packet*1.82+vec2f(swirl,clump)*1.67);
      let bubble=thread(packet*vec2f(5.42,3.11)+vec2f(turbulence,swirl)*3.48,footprint*3.61);
      let deep=smoothstep(.21,.6,.76*streak+.23*turbulence);
      color*=mix(vec3f(.34,.51,.58),vec3f(1.),deep)*(.53+.85*turbulence);
      let froth=skyTint()*vec3f(.94,1.,1.05)*(.28+.59*bubble+.54*turbulence+smoothstep(.61,1.,t)*.54);
      let frothWeight=sat((.05+.74*t*t+.23*bubble)*g.fx.y*g.whitewater.z)*aeration;
      color=mix(color,froth*select(1.,.54+.46*s,photoWater),frothWeight);
      if(photoWater){
        let bulk=mix(pigment*(.46+.36*s),milk,sat(.18*entrained*g.whitewater.z+air));
        let scatterCell=.63+.31*turbulence+.21*bubble+airField*.48;
        let density=sat(.26+opacity*.43+air*.32);
        let dark=mix(vec3f(.17,.37,.4),pigment,.53)*(.48+.28*s);
        let frothColor=mix(dark,bulk,density);
        color=mix(color,frothColor*scatterCell,.51*opacity);
        color*=clamp(.94+airField*(.48+.31*t)+.18*(clump-.5),.49,1.32);
        // Forward scatter is strongest along the sun ray. It peaks in
        // thin water, vanishing both in clear air and through dense sheets.
        let scatter=.024+.3*pow(sat(dot(-v,g.sun.xyz)),5.);
        let path=opticalDepth*(1.4-.64*abs(mu));
        color+=lightColor()*scatter*path*exp(-path)*g.whitewater.x*(.24+.76*s);
        let sheet=cataract(r,v,color,warpUV,footprint,visibility,s,clump,air,entrained,
                           section,faceNormal,speed,thickness,discharge,select(g.tint.rgb,pigment,dosed()));
        color=sheet.color;
        if(struck.x>0.){
          let burst=struck.x*sat(g.fx.y*g.whitewater.z)*smoothstep(.06,.7,.5*swirl+.3*strands+.2*bubble);
          color=mix(color,milk*(.6+.5*turbulence+.34*bubble),burst);
        }
        if(r.ledge.y>0.){
          let burst=r.ledge.y*sat(g.fx.y*g.whitewater.z)*smoothstep(.11,.83,.5*swirl+.3*strands+.2*bubble);
          color=mix(color,milk*(.58+.53*turbulence+.3*bubble),burst);
        }
        if(t>.82){
          let cloud=plungeFroth(p,waterPixel);
          let power=plungePower(sqrt(discharge/10.5))*openWater()*sqrt(g.hydraulic.y);
          let rise=(.31+.87*cloud.x+.26*(front+swirl-.76))*power;
          let contact=sat(2.*power)*(1.-smoothstep(.0,.07+rise,p.y-poolStage()));
          let spray=plungeLight(cloud,n,s);
          let surge=sat(.35*tip*power+1.02*contact)*smoothstep(.82,.93,t);
          let mixture=struck.z*surge*sat(2.13*g.fx.y*g.whitewater.z);
          let skin=g.bubbleSkin.x*sat(g.bubbleSkin.y);
          let seam=smoothstep(.13,.86,.6*cloud.x+.4*cloud.y+.35*(clump-.5));
          let recess=mix(vec3f(.27,.49,.51),vec3f(1.),.18+.82*seam);
          let wall=mix(vec3f(1.),recess,skin*(.33+.64*surge));
          color=mix(color,spray*wall*(.92+.24*strands+.18*clump),mixture*mix(1.,sat(g.bubbleFeed.x),skin));
        }
        let coverage=mix(sheet.coverage,1.,select(0.,.69*volume*(1.-bank),inSheet));
        alpha*=mix(1.,coverage,waterPart);
        // A continuous glossy film rounds the top turn before breakup.
        // Only the continuous skin has a glossy coverage floor. Applying
        // it to the first surviving spray fragment produces a hard seam.
        let crestOpacity=g.brinkLight.y*edge*(1.-smoothstep(.0,.43,t))*select(0.,1.,r.source.x<.5&&!extra);
        alpha=max(alpha,crestOpacity*waterPart*open*min(1.,flowPulse(-r.coords.y)*2.3));
      }
    }
    if(materialID==0. && g.airOptics.x>0.){
      // The water loses sensible heat before the first ice appears. A
      // thin lane runs ahead of its neighbours. Use moving film detail
      // already filtered for this pixel, never a screen-space frost mask.
      let path=sat(t*(1.+.44*(.53-strands)+.18*(.5-clump)+.17*bank));
      let crystal=min(g.jetFlight.w,g.jetFlight.z*max(0.,path-g.jetFlight.y));
      let warm=g.airOptics.y*sat(path/max(.001,g.jetFlight.y));
      let loss=min(g.airOptics.x,warm+crystal*g.airOptics.z);
      let facets=smoothstep(.24,.91,.57*fine+.22*clump+.21*front);
      let facetN=normalize(n+.29*vec3f(strands-.45,swirl-.45,fine-.54));
      let cold=skyTint()*vec3f(.68,.89,1.1)*(.43+.44*facets+.21*s);
      let frost=cold+lightColor()*s*(.12+.27*facets+ggx(facetN,v,.29,.027)*.41);
      color=mix(color,milk*(.66+.66*facets)*(.41+.59*s),sat(warm*8.)*(1.-crystal));
      color=mix(color,frost,sat(1.25*crystal));
      alpha*=1.-loss*waterPart;
    }
    if(syrupPhase(materialID)>0.){
      let pigmentSyrup=syrupPigment(materialID,pigment);
      let face=clamp(cord.x,-1.,1.);
      let lip=1.-smoothstep(.0,.36,t);
      let arc=g.syrup.y*(1.-.72*lip);
      let ripple=.3*(clump-.5)+.17*(swirl-.5)+.32*cord.z;
      let turn=smoothstep(.91,1.,t)*sat(g.coiling.x)*(1.-g.syrup.x);
      let candy=normalize(vec3f(arc*face+ripple,1.21*lip+.39*cord.z+.28*(front-.5)+.67*turn,
                              .94-.76*lip+arc*(cord.y-.86)));
      let mu=sat(abs(dot(v,candy)));
      let optical=g.breakup.x*(.07+mix(.94,cord.y,arc))*(1.+cord.z)*(1.18-.39*t);
      let hue=syrupTransmission(materialID,optical*43.);
      let body=pigmentSyrup*(.038+.097*s+.053*front);
      let back=syrupBackdrop(p,v,candy,optical*2.4,body,speed);
      let lit=.089+.15*s+.51*pow(sat(dot(-v,g.sun.xyz)),5.);
      let caustic=exp(-pow(abs((face+1.09*dot(v,candy)-.21*ripple)/.22),2.));
      let glow=lit*(.26+.55*abs(face)+1.46*caustic)*hue*vec3f(1.,1.21,.76)*g.sugar.x;
      let ray=reflect(-v,candy);
      let gloss=.085+cordPixel*.22;
      let glass=sheetReflection(p,ray,vec3f(ripple,.35*(front-.5),0.),gloss,0.,cordPixel,environment(ray,gloss));
      let base=pow((g.fluid.w-1.)/(g.fluid.w+1.),2.);
      let spec=lightColor()*visibility*min(1.48,ggx(candy,v,.135+cordPixel*.22,base));
      let fres=schlick(base,mu);
      let shine=exp(-pow(abs((ray.x-.86)/(.021+cordPixel*.3)),2.))*smoothstep(-.31,.56,ray.z);
      color=body*(1.-hue)+glow+back*hue*g.brinkLight.y*1.23;
      color+=g.coiling.w*(glass*(.014+.98*fres)+spec+(.071+.92*swirl)*shine*skyTint());
      // Two advected classes of gas bubbles. The fine class shares the
      // concentration field but samples a different slice of the fluid.
      if(g.sugar.y>0.){
        // Beyond the lens limit keep the integrated scatter. The existing
        // filtered environment and strand lighting avoid new texture taps.
        let air=airCoverage(airPixel,g.sugar.y,g.syrupCells.y,g.syrupCells.z);
        let tint=mix(vec3f(1.,.71,.22),sqrt(max(vec3f(0.),hue)),.64);
        let scatter=glass*.33+lightColor()*(.12+.24*lit)*visibility;
        let bead=.48*color+.085*hue+g.syrupCells.w*tint*scatter;
        color=mix(color,bead,air);
        if(airPixel<.66){
          color=trappedGas(color,v,candy,hue,trapped,airPixel,1.);
          if(g.syrupCells.z>0.&&airPixel<.193){
            color=trappedGas(color,v,candy,hue,trapped*3.43+vec2f(3.8,18.25),airPixel*3.43,g.syrupCells.z);
          }
        }
      }
    }
    if(materialID==5.){
      let travel=sat(t);
      let body=lavaSkin(warpUV*vec2f(.9,2.48),travel,waterPixel*1.71);
      color=body*(.82+.24*strands+.13*fine)+light*(.015+.043*clump);
    }
    if(materialID==7.){color=mix(color,vec3f(.67,.005,.021)*(.64+.83*fine),.86);}
    if(materialID==12.){
      let grit=noise(warpUV*vec2f(37.,81.)/g.sand.x);
      let ochre=mix(pigment,vec3f(.38,.162,.039),g.sand.y);
      color=ochre*(.24+.62*clump+.33*strands+.37*grit)*(.42+.64*s);
      color+=lightColor()*g.sand.z*pow(sat(grit*1.08),15.)*.106*visibility;
    }
    if(materialID==13.||materialID==14.){
      color=contaminated(materialID,pigment,color,strands,fine,smoothstep(.52,.95,fine)*strands);
    }
    if(materialID==11.){color=pigment*(.23+fine*.59+.41*strands)+vec3f(.092,.037,.007)*smoothstep(.68,.86,fine);}
    if(materialID==8.){color=pigment*(.42+.36*fine+.24*strands);}
    if(materialID==10.){
      color=vec3f(.31,.001,.003)*(.28+.91*strands+.41*clump)+lightColor()*(.031*pow(fine,9.)+ggx(n,v,.17,.022)*.18);
    }
    if(materialID==9.){color=mix(color,pigment*(.38+.57*fine),.53);}
    if(materialID==2.){
      color=liquidMetal(r,capillary,v,faceNormal,visibility,silverPixel,clump,swirl);
    }
    if(materialID==3.||materialID==6.){
      let oilMode=materialID==3.;
      let gloss=select(.132,g.oilSkin.z,oilMode);
      let fold=sin(p.x*31.+clump*9.+swirl*2.);
      let pasteNormal=vec3f((strands-.5)*1.19+.27*fold,(fine-.5)*.28,.88);
      let angle=(r.coords.x*mix(18.,6.,sat(r.layer*.44))+r.layer*.23)*PI+1.42*swirl+g.resin.z*t*.67;
      let rolling=sin(angle);
      let streakSide=sin(2.*angle);
      let slickNormal=vec3f(.72*streakSide+.83*(front-.5)+.61*(clump-.5),
        1.13*(1.-smoothstep(0.,.39,t))+.39*(swirl-.5)+.17*(strands-.5),.66+.3*abs(rolling));
      let resinNormal=normalize(select(pasteNormal,slickNormal,oilMode));
      let mu=abs(dot(v,resinNormal));
      let spec=ggx(resinNormal,v,gloss,.038)*lightColor()*s;
      let slickRay=reflect(-v,resinNormal);
      var env=sheetReflection(p,slickRay,vec3f(.41*rolling,.34*streakSide,0.),gloss,0.,footprint,environment(slickRay,gloss));
      if(oilMode){env+=fixtureReflection(p,slickRay,gloss);}
      let lacquer=schlick(.048,mu);
      let skin=smoothstep(g.slick.w-.12,g.slick.w+.1,.65*clump+.35*swirl);
      let thickness=g.resin.x*max(.12,1.+g.oilSkin.y*(.62*front+.32*swirl+.16*clump-.52));
      let transmission=vec3f(.265,.091,.012)*exp(-(1.84+.48*front)*abs(rolling))*(.49+.86*s);
      let oil=transmission+skin*g.resin.y*slickFilm(thickness,mu)*(.024+.14*lacquer)*(.42+s*.58);
      let paste=pigment*(.38+.32*strands+.21*swirl+.18*s+g.resin.w*.3*pow(fine,5.));
      color=mix(select(oil,paste,materialID==6.),env,select(.074+lacquer*.84,sat((.052+lacquer*1.13)*g.oilSkin.w),oilMode))+spec;
    }
    combined+=color*part;
  }
  color=combined+mixtureFoam(phases,fine);
  color+=rig(p,n,v,color,.17)+strike(p,n,v,color);
  if(g.lampWater.x>0. && (g.lamps[0].w+g.lamps[3].w+g.lamps[6].w)>0.){
    let translucent=phaseTransmission(phases.weights);
    if(translucent>.001){
       let pigment=select(g.tint.rgb,phaseTint(phases.weights),dosed());
       color+=translucent*backlitCurtain(p,v,air,thickness,clump,strands,footprint,pigment);
    }
  }
  if(g.style.w==12.){
    color+=sluiceLight(p,n,v,color,.15,true);
    // Backlight from the active bays catches the aerated lip. The deck
    // cuts off the beam as the water turns down into the plunge.
    if(p.y>5.4&&p.z> -5.){
      let spill=stationSpill(stationBay(p),vec3f(n.x,n.y,-n.z),vec3f(.67));
      color+=spill*smoothstep(5.4,6.4,p.y)*(.41+air);
    }
  }
  color+=fireLight(p,n,v,color,0.15);
  if(neck>0.){color=mix(color,riverColor(r,visibility),neck);}
  if(t<.15 && photoWater){color=turnLight(r,faceNormal,footprint,visibility,color);}
  var painted=mix(waterPaint(color),color,select(0.,.69*air*(1.-neck),photoWater));
  if(g.neon.z>0.){painted=neonFalls(painted,r.coords.x,lane-g.cascadePhase.y,r.coords.z,r.layer,neonPixel);}
  var across=r.coords.x;
  if(g.dyeC.w>0.&&r.source.x>.5){
    let slot=stream(min(4u,u32(round(r.source.x))));
    across=(slot.x-BRINK.x+r.coords.x*slot.y*g.cascade.y)/(3.9*g.cascade.y);
  }
  let stained=dyeLayer(painted,Z_SHEET,p,mix(1.,g.sand.y,finishShare(12.)),speed,r.pos.xy,
    vec2f(across,g.dyeB.w*t),waterPixel,false);
  return zonePixel(vec4f(stained,sat(alpha)*mix(select(0.96,0.73,r.layer>0.),1.,neck)),Z_SHEET);
}

struct Body { p:vec4f, v:vec4f, info:vec4f }
@group(0) @binding(5) var<storage,read> bodies:array<Body>;
struct Particle {
  @builtin(position) pos:vec4f,
  @location(0) world:vec3f,
  @location(1) uv:vec2f,
  @location(2) attrs:vec3f,
  @location(3) @interpolate(flat) speed:f32,
}
fn billboard(id:u32,p:vec3f,r:vec2f,kind:f32,alpha:f32,rotation:f32)->Particle {
  let uv=corner(id)*2.-1.;
  let pos=clip(p);
  let q=uv*r;
  let a=rotation-radians(g.flags.y)-g.lens.w*PI;
  let xy=pos.xy+vec2f(q.x*cos(a)-q.y*sin(a),q.y*cos(a)+q.x*sin(a))*vec2f(length(vec3f(g.vp[0].x,g.vp[1].x,g.vp[2].x)),length(vec3f(g.vp[0].y,g.vp[1].y,g.vp[2].y)));
  return Particle(vec4f(xy,pos.zw),p,uv,vec3f(kind,alpha,rotation),0.);
}
@vertex fn bodiesVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Particle {
  let b=bodies[i];
  let seed=hash(f32(i)+43.);
  let volume=select(1.,g.droplet.x,b.info.x==0.);
  let strain=select(0.,g.droplet.y*g.droplet.z*(0.27+seed)*length(b.v.xyz)/(9.+g.fluid.z*0.064),b.info.x==0.);
  var axes=vec2f(1.);
  if(b.info.x==0.){axes=dropAxes(strain,seed);}
  if(b.info.x==1.){axes=vec2f(1.18,0.48+abs(sin(b.info.y))*0.22);}
  var drop=billboard(id,warp(b.p.xyz),b.p.w*volume*axes,b.info.x,1.,select(b.info.y*0.06,-atan2(b.v.x,b.v.y+0.001),b.info.x==0.));
  drop.speed=length(b.v.xyz);
  return drop;
}
// Keep radius, phase and seed constant over a projected drop. Other
// billboards share Particle and do not carry these water-only varyings.
struct SprayParticle {
  @builtin(position) pos:vec4f,
  @location(0) @interpolate(flat) world:vec3f,
  @location(1) uv:vec2f,
  @location(2) @interpolate(flat) attrs:vec3f,
  @location(4) @interpolate(flat) speed:f32,
  @location(3) @interpolate(flat) grain:vec4f, // half axes, age, seed
}
const SPRAY_BEAD=11.;
const SPRAY_HAZE=12.;
const SPRAY_TUFT=13.;
const SPRAY_DRIP=14.;
fn sprayParticle(v:Particle,info:vec4f)->SprayParticle{
  // Airborne spray is drawn after refraction. Fade this direct view
  // as the listener submerges so it cannot shine through the pool floor.
  var attrs=v.attrs;
  if(g.dive.x>0.&&attrs.x<SPRAY_AIR&&g.detail.z==0.){
    attrs.y*=1.-g.dive.w*smoothstep(-.19,.065,v.world.y-poolStage());
  }
  return SprayParticle(v.pos,v.world,v.uv,attrs,v.speed,info);
}

// A packet of four shares a release, direction and source. Small differences
// in drag and launch angle break the packet apart on its way back down.
// The packet clock depends only on the signed, integrated fall phase. A
// modulation of gravity or flow must never rewind a whole bank of spray.
struct DetachedBead {
  p:vec3f,
  velocity:vec3f,
}
fn beadDrag(radius:f32)->f32 {
  return g.jetAir.z*min(6.,.0023/max(.0002,radius));
}

// Inherit the velocity of the same moving fold. A short backward
// difference includes deflection at the lip, ribs, wind and site bends.
// Sampling the visible billboard would bake the camera into the physics.
fn detach(lane:u32,x:f32,depart:f32,history:f32)->DetachedBead {
  let step=.002;
  let at=sheetPoint(lane,x,depart,history).p;
  let prior=sheetPoint(lane,x,depart-step,history+step).p;
  return DetachedBead(at,(at-prior)/(step*g.physics.z));
}

// Integrate dv/dt = beta (air - v) + gravity. Radius is in metres,
// before exposure or pixel coverage can enlarge the image of a bead.
fn flyBead(start:DetachedBead,age:f32,air:vec3f,beta:f32)->DetachedBead {
  let travel=flightIntegral(beta,age);
  let gravity=vec3f(0.,-g.physics.x,0.);
  let relative=start.velocity-air;
  let p=start.p+air*age+relative*travel.x+gravity*travel.y;
  let v=air+relative*exp(-beta*age)+gravity*travel.x;
  return DetachedBead(p,v);
}

// Same equal-solid-angle elliptical fan used by the designer.
fn jetDirection(angle:f32, aperture:f32)->vec3f {
  let c=1.-(1.-g.jetCone.x)*mix(g.jetCone.z,1.,aperture);
  let r=sqrt(max(0.,1.-c*c));
  let u=r*cos(angle);
  let v=r*sin(angle)*g.jetCone.y;
  let w=sqrt(max(0.,1.-u*u-v*v));
  let pitch=g.nozzle.w;
  let yaw=g.nozzle.z;
  let z=w*cos(pitch)-v*sin(pitch);
  return vec3f(u*cos(yaw)+z*sin(yaw),v*cos(pitch)+w*sin(pitch),z*cos(yaw)-u*sin(yaw));
}
fn waterSpray(id:u32,i:u32)->SprayParticle{
  let nozzle=i>=65544u;
  let second=select(i>=32768u,i>=98312u,nozzle);
  let n=select(i,i-65544u,nozzle)%32768u;
  let family=f32(n/4u)*3.713;
  let k=f32(n)*1.73;
  let r=vec4f(hash(k+4.6),hash(k+18.),hash(k+32.8),hash(k+73.));
  let seed=vec4f(hash(family+.31),hash(family+21.),hash(family+5.),hash(family+42.));
  let slot=(n/4u)%16u;
  // Give each family at most one bank of mist. Four coincident clouds
  // would combine into an opaque blob and hide the scattering beads.
  let haze=n%4u==0u && slot<4u;
  let tuft=n%4u==1u && slot>=4u && slot<8u;
  let falling=slot>=11u||nozzle;
  let lane=select(0u,1u+(n/64u)%4u,!nozzle && seed.w<.285*g.entrain.w && g.plunging.z==0.);
  let s=stream(lane);
  let shift=select(0.,(g.trail.w-g.eye.w)*g.cascadePhase.z,second);
  let cycles=g.cascadePhase.y+shift/g.physics.z;
  let restitution=select(.098+.284*seed.y*seed.y,.094+.131*seed.y,tuft);
  var period=select(select(select(2.*restitution,1.,falling),.91+.89*seed.y,haze),1.1+seed.w*.57,nozzle);
  var t=fract(hash(family+66.)+.102*r.y+cycles/period);
  let x=clamp(seed.x-.5+.035*(r.x-.5),-.5,.5);
  var travel=select(select(1.,t,falling),g.nozzle.x,nozzle);
  var impact=vec3f(0.);
  var rebound=1.;
  var capture=0.;
  if(lane>0u&&lane<=3u&&g.rockLand[lane-1u].z>0.){
    let route=spill(lane,x);
    if(falling){
      capture=route.weight*smoothstep(route.hit.w-.04,route.hit.w,t);
    }else if(hash(family+79.)<route.weight){
      // Reassign families from the old landing. Keep some for the
      // shorter second plunge and launch the rest at the rock itself.
      let high=hash(family+37.)<route.hit.w*route.hit.w;
      travel=select(1.+route.lag,route.hit.w,high);
      impact=select(runoffPoint(route,5u),route.hit.xyz,high);
      rebound=select(sqrt(route.hit.y/s.z),route.hit.w,high);
    }
  }
  if(falling&&!nozzle&&lane==0u){capture=rockCatch(x,t);}
  let delay=select(t*period,0.,falling&&!nozzle);
  let released=travel+delay-cycles;
  let pulse=flowPulse(g.cascadePhase.x+shift-(travel+delay)*g.physics.z);
  let flow=sqrt(runoffFlow(travel)*pulse/10.5);
  let stripe=x*s.y*g.cascade.y;
  let h=travel*travel;
  let baseSpan=s.y*g.cascade.y*mix(.13+.87*flow,1.,g.ice.x);
  let span=baseSpan*(.94+g.cascadePhase.w*h);
  let reach=(1.48+.75*flow)*g.impactAxis.w;
  let lean=.19+.38*g.jetFlight.x;
  var p=vec3f(s.x+span*x+lean*h,s.z*(1.-h),s.w+travel*reach);
  var alpha=g.fx.z*min(1.,flow)*pulse*(1.-g.ice.x);
  if(g.fallShape.x>0.){
    p=siteFlight(sculptFall(p,s,x,travel,span),x,travel,flow);
    alpha*=ribbonCoverage(x,travel,seed.xyz);
    if(lane>0u){alpha*=1.-smoothstep(.32,.87,g.fallShape.x*g.fallPath.w);}
  }
  let tangent=g.impactAxis.xy;
  let forward=vec2f(-tangent.y,tangent.x);
  let fine=g.rebound.z;
  var radius=mix(g.drops.x,g.drops.y,pow(r.z,g.drops.z))*g.droplet.x*
             mix(.93,.274+.181*r.w,fine)*(1.+.001*g.fluid.z)*(1.-.34*ingredientShare(2.));
  let budget=select(select(5.9,2.34,g.post.w>0.),1.,g.post.w>1.);
  var velocity=vec3f(0.);
  var size=vec2f(radius);
  var spin=0.;
  var kind=SPRAY_BEAD;
  var thread=0.;
  if(!falling&&lane==0u&&rockTakes(x,family,slot<4u)){
    let thrown=rockBurst(n,x,r,seed,shift,haze,radius,budget);
    p=thrown.p;
    velocity=thrown.velocity;
    size=thrown.size;
    radius=thrown.radius;
    thread=thrown.thread;
    spin=thrown.spin;
    kind=thrown.kind;
    alpha=thrown.alpha;
    t=thrown.t;
    period=thrown.period;
  }else if(nozzle){
    // Detach from the actual sculpted sheet at the instant of release.
    // Free travel then uses the pool spray's gravity, drag and wind.
    let age=delay*g.physics.z;
    let start=sheetPoint(0u,.15*x,travel,delay-shift/g.physics.z).p;
    let launch=g.nozzle.y*jetDirection(6.2831853*r.y,r.z);
    let air=vec3f(g.physics.y,0.,0.)+fanVelocity(start);
    let bead=flyBead(DetachedBead(start,launch),age,air,beadDrag(radius));
    p=bead.p;
    velocity=bead.velocity;
    let floorY=select(poolStage(),floorLevel(p.xz),g.checkTone.y>0.);
    alpha=select(0.,.93,pulse>0.)*min(1.,flow)*pulse*(1.-g.ice.x)
      *smoothstep(.0,.022,t)*(1.-smoothstep(.87,1.,t))*smoothstep(.0,.08,p.y-floorY);
  }else if(falling){
    let depart=.017+(.54-.21*seed.z)*seed.y;
    if(t<=depart||alpha<=0.||capture>=1.){
      return SprayParticle(vec4f(0.,0.,-1.,1.),p,vec2f(0.),vec3f(0.),0.,vec4f(0.));
    }
    let free=t-depart;
    let age=free*g.physics.z;
    let start=detach(lane,x,depart,free-shift/g.physics.z);
    // Vary the air speed across a family. Velocity stays continuous at
    // release. Fine beads respond faster to the same eddy than heavy ones.
    let gust=vec2f(1.47*(seed.z-.5)+.47*(r.y-.5),.47+1.77*r.y+.39*seed.z)*(.27+.73*g.jetEdge.z);
    let air=vec3f(g.physics.y+gust.x,0.,gust.y)+fanVelocity(start.p);
    let bead=flyBead(start,age,air,beadDrag(radius));
    p=bead.p;
    velocity=bead.velocity;
    let emerge=smoothstep(.0,.105,free);
    let clear=smoothstep(.0,max(.04,2.*radius),p.y-poolStage());
    alpha*=emerge*clear*(1.-smoothstep(.83,1.,t))*(.43+.36*g.jetEdge.z)*(1.-capture);
  }else{
    // Evaluate the particular tongue at its launch phase. Sampling the
    // latest impact would drag airborne drops along with the next pulse.
    if(g.checkTone.y>0.){p.y+=floorLevel(p.xz);}else{p.y+=poolStage();}
    let tongue=impactTongue(stripe,released,flow);
    let power=plungePower(flow)*rebound;
    let strength=.57+.79*tongue.x;
    let fan=impactFan(x,stripe,released,1.,0.,flow,tongue)*select(.56,1.,lane==0u);
    let swell=.15*power*sqrt(g.hydraulic.y)*g.waves.x;
    p+=(1.-g.ice.x)*(fan+vec3f(.14*forward.x,swell,.14*forward.y));
    if(lane==0u&&ingredientShare(2.)>0.){
      // Birth records use the earlier impact phase. Do not drag a bead
      // already in the air across the water with a moving ligament.
      let section=silverAt(x,1.,1.18*released);
      let wet=1.-smoothstep(section.y-.13,section.y+.06,abs(section.x));
      let flare=ingredientShare(2.);
      alpha*=mix(1.,wet*(.26+.74*smoothstep(.42,.79,r.y)),flare);
      if(g.fallRibbons.y==0.&&g.impactSpan.y+g.impactSpan.z==0.&&g.impactSpan.w==0.){
        let rim=landingRadius(flow,g.ice.x,g.impactSpan)-.11;
        let foot=vec2f(-.53+.38*g.jetFlight.x,-3.26+reach)+tangent*(2.*x*rim)+forward*.032;
        p=mix(p,vec3f(foot.x,.041+g.metalFoot.y*flow*.42,foot.y),flare);
      }
    }
    if(rebound<1.){
      p=impact+vec3f(.052*(r.x-.5),.038,.051+.036*(r.z-.5));
      alpha*=select(1.26,.64,haze);
    }
    if(g.fallSite.z>0. && seed.z<.22){
      p=mix(p,vec3f(BRINK.x+x+.19,1.72,-2.+r.z),g.fallShape.x);
    }
    let spread=g.plunging.y;
    if(haze){
      // A fast, short ascent rolls over into slower expanding banks.
      // Launch phase fixes the curl. Each bank drifts with the wind and
      // thins into the air well before the next release at this source.
      kind=SPRAY_HAZE;
      let rise=t*(2.-t);
      let curl=g.jetSpray.x;
      let phase=2.*PI*seed.z+3.8*t+1.8*tongue.y;
      let roll=vec2f(cos(phase),sin(phase));
      let drift=g.pattern.z*t*spread;
      let side=(seed.z-.5)*2.36+(r.x-.5)*1.02+.59*roll.x*curl+.78*x;
      let arc=(.19+.76*seed.y+.69*(r.y-.5)+.28*roll.y*curl)*spread*rise;
      let horizontal=tangent*(drift*side)+forward*arc+vec2f(g.jetFlight.x*.61*t*t*period,0.);
      let height=g.plunging.x*rise*(.14+.71*seed.y+.26*r.y)*strength;
      p+=vec3f(horizontal.x,height+.19*rise*curl*roll.y,horizontal.y)*sqrt(power);
      if(g.fallSite.x>0. || g.fallSite.y>0.){
        p.y+=g.fallShape.x*t*t*(2.4+.94*sin(19.*x))*r.z;
      }
      let extent=(.2+.54*t)*(.71+.53*r.w)*(.94+.06*budget)*rebound;
      size=extent*vec2f(.77+.24*spread,.71+.41*seed.y);
      spin=2.*PI*seed.z+1.23*t*curl;
      let outside=smoothstep(.16,.5,abs(x));
      let billow=noise(vec2f(dot(p.xz,tangent)*1.54-.46*delay*g.jetFlight.x,1.9*p.y-1.3*cycles));
      // Dense spray rises in bursts from the strongest fingers. Open
      // windows between the bursts so the rolling water remains visible.
      let wake=smoothstep(.13,.87,.59*tongue.x+.41*billow);
      let cover=(.56+.85*outside+.83*(billow-.5)*curl)*mix(1.,.23+.96*wake,openWater()*sat(curl));
      alpha*=.062*budget*g.optics.w*g.rebound.w*sin(PI*t)*strength*max(.14,cover);
    }else{
      let incoming=2.*s.z/max(.16,g.physics.z)*rebound;
      let launch=incoming*restitution*g.rebound.x*sqrt(flow)*(.59+.71*tongue.x+.18*(r.y-.5));
      let up=min(sqrt(6.8*g.physics.x),launch);
      let beta=beadDrag(radius);
      let duration=sprayDuration(up,beta);
      let elapsed=t*duration;
      let motion=flightIntegral(beta,elapsed);
      let angle=2.*PI*seed.z+.61*(r.x-.5)+.58*tongue.y;
      var fanDir=tangent*cos(angle)+forward*(sin(angle)+.64);
      if(rebound<1.&&impact.y>.1){
        fanDir=tangent*(1.6*cos(angle))+forward*(.28+abs(sin(angle)));
      }
      let sideways=fanDir*g.rebound.y*up*(.25+.39*r.w);
      let wind=vec2f(g.physics.y,0.);
      let horizontal=sideways*motion.x+wind*(elapsed-motion.x);
      let attenuation=exp(-beta*elapsed);
      let speed=wind+(sideways-wind)*attenuation;
      velocity=vec3f(speed.x,up*attenuation-g.physics.x*motion.x,speed.y)*(duration/(period*g.physics.z));
      p+=vec3f(horizontal.x,up*motion.x-g.physics.x*motion.y,horizontal.y);
      alpha*=smoothstep(.0,.14,t)*(1.-smoothstep(.61,1.,t))*smoothstep(.0,.09,g.rebound.x);
      if(tuft){
        // A short, dense tuft breaks into finer drops on the way up.
        kind=SPRAY_TUFT;
        let extent=(.039+.093*r.w)*(.68+.79*t)*sqrt(flow);
        size=extent*vec2f(.51+.34*spread,.7+.72*r.y);
        spin=angle+t;
        alpha*=.18*sqrt(budget)*strength*g.rebound.w*(1.-smoothstep(.14,.69,t));
      }
    }
  }
  if(!falling){p+=fanVelocity(p)*select(.038,.116,haze)*t*t;}
  p=warp(p);
  let center=clip(p);
  if(g.timeLens.z>0.&&g.detail.z==0.){
    let uv=center.xy/max(.0001,center.w)*vec2f(.5,-.5)+.5;
    let weight=lensMask(uv);
    alpha*=select(1.-weight,weight,second);
  }
  // Metallic globules stay round and produce very little mist.
  let silver=ingredientShare(2.);
  if(kind==SPRAY_BEAD){
    // Differentiate the perspective divide. A drop coming towards the
    // camera has almost no streak. At the apex the bead rounds out.
    let delta=g.vp*vec4f(velocity*vec3f(1.,1.-2.*g.detail.z,1.),0.);
    let scale=length(vec3f(g.vp[0].y,g.vp[1].y,g.vp[2].y));
    let pixel=2.*max(.0001,center.w)/(g.screen.y*scale);
    let screen=(delta.xy-center.xy*(delta.w/max(.001,center.w)))*vec2f(g.screen.x/g.screen.y,1.)/scale;
    let speed=length(screen);
    spin=-atan2(screen.x,screen.y+.00001)+radians(g.flags.y)+g.lens.w*PI;
    let strain=.49*g.droplet.y*g.droplet.z*r.x*min(1.,speed*.31)*(1.-.75*silver);
    // Lens exposure follows the projected speed of a drop. The streak
    // of a fast fine drop can be many radii long. The area normalisation
    // below spreads its light over the entire exposure.
    let trail=g.jetAir.w*mix(min(2.16*radius,.00189*speed),min(.036,.0042*speed),openWater());
    let axes=radius*dropAxes(strain,hash(k+67.2))+vec2f(0.,trail+thread);
    // Widen a subpixel bead to the pixel filter and pay back the area
    // in opacity. This avoids white single-frame dots as the camera moves.
    let baseSize=sqrt(axes*axes+vec2f(3.27*pixel*pixel));
    let haze=g.stability.x*(1.-smoothstep(.42,2.6,radius/pixel));
    size=sqrt(baseSize*baseSize+vec2f(2.61*haze*pixel*pixel));
    // A thread is a solid sliver, not one bead smeared by the shutter.
    let coverage=radius*(radius+.6*thread)/(baseSize.x*baseSize.y);
    // Conserve projected area when a pinprick crosses the pixel grid.
    let spread=(baseSize.x*baseSize.y)/(size.x*size.y);
    alpha*=min(.93,pow(coverage,.67)*(.7+.49*r.y)*sqrt(budget))*spread;
    alpha*=smoothstep(.33,1.36,center.w);
  }else{alpha=(1.-exp(-alpha))*(1.-.94*silver);}
  // Empty banks can cover much of the viewport up close. Clip all six
  // vertices before rasterization when the density or time mask is zero.
  if(alpha<.0001){
    return SprayParticle(vec4f(0.,0.,-1.,1.),p,vec2f(0.),vec3f(0.),0.,vec4f(0.));
  }
  var particle=billboard(id,p,size,kind,sat(alpha),spin);
  particle.speed=abs(g.cascadePhase.z)*select(length(velocity),2.*(1.-t)*g.plunging.x/(period*g.physics.z),haze);
  // Carry the actual flight age for crystallisation. Rebounding spray
  // keeps the ice acquired on the descent. Other shots keep their old clock.
  let age=select(t,sat(travel+delay),g.jetFlight.w>0.);
  return sprayParticle(particle,vec4f(size,age,hash(k+67.2)));
}
// Each tip gathers a bead, then sheds a smaller drop as the neck
// pinches off. Use the sheet's integrated flight clock so a change of
// gravity, a freeze or a reversal stays in step with the falling water.
fn fangDrip(id:u32,i:u32)->SprayParticle {
  let slot=i/2u;
  let tip=g.fangTips[slot];
  let seed=fract(.17+.618034*f32(slot));
  let trailing=(i&1u)!=0u;
  let height=max(0.,tip.y-tip.w);
  let flight=sqrt(height/g.jetSection.y);
  let fill=.51+.37*seed;
  let period=fill+flight+.096;
  let age=period*fract(seed+g.cascadePhase.y/period)-fill-select(0.,.067,trailing);
  let t=max(0.,age);
  let flow=arrivalFlow(t)*flowPulse(g.cascadePhase.x-t*g.physics.z);
  let fall=sqrt(sat(1.-tip.y/BRINK.y));
  let gap=sprayDistance(tip.xyz,fall,flow);
  let reach=(1.-smoothstep(.13,.56,tip.y-BRINK.y))*(1.-smoothstep(1.46,2.54,gap));
  let wet=g.fx.x*openWater()*smoothstep(.0,2.1,flow)*reach;
  let grow=select(smoothstep(-fill,-.04,age),smoothstep(-.17,-.03,age),trailing);
  let scale=g.patina.z*g.maskShape.y*g.droplet.x*sqrt(wet);
  let radius=scale*(.047+.018*seed)*grow*select(1.,.41,trailing);
  let gather=smoothstep(-.27,.0,age);
  let neck=gather*(1.-smoothstep(.0,.14,t));
  let stretch=1.+g.droplet.y*(1.25*neck+.93*smoothstep(.04,.73,t));
  let axes=radius*vec2f(inverseSqrt(stretch),stretch);
  // Hang the growing bead from its upper end. Once released, the
  // centre keeps falling even as surface tension pulls the neck in.
  let hang=radius*(.78+1.02*g.droplet.y*gather);
  let drop=tip.xyz-vec3f(0.,g.jetSection.y*t*t+hang,0.);
  if(radius<.0005||drop.y<=tip.w){
    return SprayParticle(vec4f(0.,0.,-1.,1.),drop,vec2f(0.),vec3f(0.),0.,vec4f(0.));
  }
  var bead=billboard(id,warp(drop),axes,SPRAY_DRIP,smoothstep(0.,axes.y,drop.y-tip.w),0.);
  bead.speed=abs(g.cascadePhase.z)*2.*g.jetSection.y*t/g.physics.z;
  return sprayParticle(bead,vec4f(axes,t,seed));
}
@vertex fn sprayVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->SprayParticle {
  // The two ordinary spray banks each reserve 32768 particle IDs.
  if(i>=131072u){return immersedBubble(id,i-131072u);}
  if(i>=65544u){return waterSpray(id,i);}
  if(i>=65536u){return fangDrip(id,i-65536u);}
  let water=ingredientShare(0.)+ingredientShare(2.);
  // Resolve water by stable particle ID in a blend. The same bead owns
  // both time-lens samples. Pure syrup and stylized looks retain their
  // own breakup, tint and coating response.
  if(photoSheet() && (water>=1. || hash(f32(i%32768u)+81.6)<water)){return waterSpray(id,i);}
  return sprayParticle(materialSpray(id,i),vec4f(0.));
}
fn materialSpray(id:u32,i:u32)->Particle {
  let k=f32(i%32768u)*13.18;
  let r=vec4f(hash(k),hash(k+8.),hash(k+4.),hash(k+12.));
  let shift=select(0.,(g.trail.w-g.eye.w)*g.cascadePhase.z,i>=32768u);
  let clock=g.cascadePhase.x+shift;
  let visc=1./(1.+g.fluid.y*0.34);
  let mist=(i%32768u)%10u==0u;
  let curtain=(i%32768u)%3u==0u;
  let lane=select(0u,(i%32768u)%5u,r.w<.37*g.entrain.w && g.plunging.z==0.);
  let s=stream(lane);
  let cycles=g.cascadePhase.y+shift/g.physics.z;
  let scatter=hash(k+23.);
  let fraction=ingredientShare(0.);
  let returnJet=!mist&&!curtain && fraction>0.;
  let restitution=.08+.31*r.y*r.y;
  // Use the signed integral of the fall rate. Speed modulation must not
  // reset an entire plume by multiplying the current rate by elapsed time.
  var t=fract(scatter+cycles*(.5+r.z)*select(1.32,.66,mist));
  if(returnJet){t=fract(scatter+cycles/(2.*restitution));}
  if(curtain&&!mist&&fraction>0.){t=fract(scatter+cycles);}
  let distance=select(1.,t,curtain&&!mist);
  let release=clock-distance*g.physics.z;
  let pulse=flowPulse(release);
  let flow=sqrt(arrivalFlow(distance)*pulse/10.5);
  let x=s.x+(r.x-0.5)*s.y*flow*g.cascade.y;
  let strength=visc*flow*g.cascade.w;
  let group=noise(vec2f(x*1.36,clock*1.84));
  let burst=.63+.83*group;
  let velocity=vec2f((r.z-0.5)*2.73,r.y*1.64)*strength*burst*g.plunging.y;
  var p=vec3f(x+velocity.x*t,4.*t*(1.-t)*r.w*r.w*strength*1.21*burst,s.w+(1.48+.75*flow)*g.cascade.z+velocity.y*t);
  var size=vec2f(mix(g.drops.x,g.drops.y,pow(r.z,g.drops.z)))*(1.+g.fluid.z*0.001);
  var a=0.92*(1.-t*t)*g.fx.z;
  if(curtain && !mist){
    let loose=vec3f(x+(r.z-.5)*.74*t,s.z*(1.-t*t),s.w+t*(2.14+r.y*1.14)*g.cascade.z);
    // Launch in the tangent of the accelerating curtain. Only a fraction
    // detach near the lip. Avoid a line of evenly spaced pearls there.
    let depart=.018+(.46-.24*r.y)*r.w;
    let aged=smoothstep(depart,depart+.22,t);
    let sx=s.x+(r.x-.5)*s.y*g.cascade.y*(.13+.87*flow)*(.94+g.cascadePhase.w*t*t);
    let launch=g.impactAxis.w*(1.48+.75*flow);
    let thrown=vec3f(sx+(.19-.10*g.jetFlight.x)*t*t+(r.z-.5)*.98*aged*t,
      loose.y, s.w+t*(launch+.05)+(.08+.63*r.y-.24*r.z)*aged*t);
    p=mix(loose,thrown,fraction);
    a*=mix(1.,aged,fraction);
    size.y*=1.+t*mix(2.,3.6*g.jetAir.w,fraction);
  }
  if(mist){
    size=vec2f(.24+t*.63)*(.83+.44*r.y)*vec2f(.81+.26*g.plunging.y,.9+.24*r.w);
    p.y=.043+(1.-(1.-t)*(1.-t))*r.z*burst*g.plunging.x;
    p.x+=sin(k+t*3.)*.87*t*g.pattern.z*g.plunging.y;
    p.z+=(r.y-.36)*1.31*g.plunging.y;
    let eddy=2.*PI*noise(vec2f(.63*x-.08*clock,t*.64-clock*.61))+t*2.8;
    let lift=g.jetSpray.x*t*g.plunging.y;
    p+=vec3f(.47*cos(eddy),.21*(1.+sin(eddy)),.29*sin(eddy)) * lift;
    a=.165*sin(t*PI)*g.optics.w*burst/(1.+1.23*g.post.w*g.post.w);
    // Viscous oil atomizes poorly. Keep a faint haze at the impact line.
    let heavy=finishShare(3.)+finishShare(5.);
    if(heavy>0.){a*=mix(1.,.065/(1.+g.fluid.y),heavy);}
  }
  p.x+=t*t*g.jetFlight.x*0.48;
  // Rebound from the local foot of each jet, then apply the same curved
  // lip, gather, spiral and landing shelf as the parent fall.
  var sideways=vec2f(0.);
  var reboundVelocity=vec3f(0.);
  if(returnJet){
    let incoming=2.*s.z/max(.16,g.physics.z);
    let exitSpeed=min(sqrt(6.8*g.physics.x),incoming*restitution*g.rebound.x*sqrt(flow));
    let radius=max(.0002,size.x*g.droplet.x*(.25+.4*r.w));
    let beta=g.jetAir.z*min(6.,.0023/radius);
    let elapsed=t*sprayDuration(exitSpeed,beta);
    let travel=flightIntegral(beta,elapsed);
    let bearing=hash(k+4.7)*2.*PI;
    sideways=vec2f(cos(bearing),sin(bearing)+.34)*g.rebound.y*(.39+.68*r.w)*exitSpeed;
    let wind=vec2f(g.physics.y,0.);
    let horizontal=sideways*travel.x+wind*(elapsed-travel.x);
    let attenuation=exp(-beta*elapsed);
    let tangential=wind+(sideways-wind)*attenuation;
    reboundVelocity=vec3f(tangential.x,exitSpeed*attenuation-g.physics.x*travel.x,tangential.y);
    let position=vec3f(x+horizontal.x+(.38*g.jetFlight.x+.19)*(1.-g.fallShape.x),
                       .018+exitSpeed*travel.x-g.physics.x*travel.y,
                       s.w+(1.48+.75*flow)*g.impactAxis.w+.15+horizontal.y);
    p=mix(p,position,fraction);
  }
  if(g.fallShape.x>0.){
    let flight=select(1.,t,curtain&&!mist);
    let span=s.y*flow*g.cascade.y*(.94+g.cascadePhase.w*flight*flight);
    let source=vec3f(x,0.,s.w);
    let jet=vec3f(s.x+(r.x-.5)*span+(.19+.38*g.jetFlight.x)*flight*flight,0.,s.w);
    p+=sculptFall(jet,s,r.x-.5,flight,span)-mix(jet,source,g.fallShape.x);
    p=siteFlight(p,r.x-.5,flight,flow);
    if(g.fallSite.z>0. && !curtain && r.y<.22){
      let pool=vec3f(BRINK.x+r.x-.31,1.68+.3*t*(1.-t)*(1.+r.z*3.),-2.+r.z+t*.29);
      p=mix(p,pool,g.fallShape.x);
      if(mist){a*=1.-.86*g.fallShape.x;}
    }
    if(mist && (g.fallSite.x>0. || g.fallSite.y>0.)){
      p.y+=g.fallShape.x*t*t*(2.4+.94*sin(19.*r.x))*r.z;
      size*=1.+.68*t*g.fallShape.x;
    }
    a*=ribbonCoverage(r.x-.5,flight,r.yzw);
    if(lane>0u){a*=1.-smoothstep(.32,.87,g.fallShape.x*g.fallPath.w);}
  }
  if(curtain&&!mist){p.y+=poolStage()*t*t;}
  if(mist || !curtain){
    if(g.checkTone.y>0.){p.y+=floorLevel(p.xz);}else{p.y+=poolStage();}
  }
  if(!mist){
    size*=g.droplet.x*vec2f(1.,1.+g.droplet.y*g.droplet.z*(r.y*r.y*1.65-0.34));
  }
  var lean=(r.x-0.5)*g.droplet.z*1.35;
  var kind=select(0.,9.,mist);
  if(fraction>0.&&!mist){
    let fine=sat(g.rebound.z*fraction);
    if(returnJet){
      // Project velocity into camera space so a streak follows the same
      // trajectory when the camera crosses to the other side of the pool.
      let tangent=g.vp*vec4f(reboundVelocity,0.);
      let center=g.vp*vec4f(p,1.);
      let projected=tangent.xy-center.xy*(tangent.w/max(.001,center.w));
      let basis=vec2f(length(vec3f(g.vp[0].x,g.vp[1].x,g.vp[2].x)),length(vec3f(g.vp[0].y,g.vp[1].y,g.vp[2].y)));
      let speed=projected/max(basis,vec2f(.001));
      let tail=g.jetAir.w*min(3.2,.54*length(speed))*fine;
      lean=mix(lean,-atan2(speed.x,speed.y+.0001),fraction*smoothstep(.0,.17,tail));
      size*=vec2f(inverseSqrt(1.+tail),1.+tail);
      a*=smoothstep(.0,.093,t)*smoothstep(.0,.09,g.rebound.x);
      if((i%32768u)%7u==1u){
        // Clusters of air and fine spray at the base of a breaking jet.
        // They grow while the rising water loses its vertical momentum.
        kind=10.;
        let radius=(.021+.064*r.w)*(.58+.96*t)*sqrt(flow);
        size=vec2f(radius*(1.08+.29*r.x),radius*(.51+.56*r.z));
        a*=.27*fraction*g.rebound.w*burst*(1.-smoothstep(.21,1.07,p.y-poolStage()));
        lean*=.31;
      }
    }
    if(kind<1.){
      size*=mix(1.,.43+.29*r.w,fine);
      a*=mix(1.,.24+.49*r.y,fine);
    }
  }
  if(g.timeLens.z>0.&&g.detail.z==0.){
    let center=clip(warp(p));
    let uv=center.xy/max(.0001,center.w)*vec2f(.5,-.5)+.5;
    let weight=lensMask(uv);
    a*=select(1.-weight,weight,i>=32768u);
  }
  a*=mix(1.,select(g.sugar.z,.03*g.sugar.z,mist),g.sugar.w);
  if(mist){a*=g.rebound.w;}
  p+=fanVelocity(p)*select(.038,.116,mist)*t*t;
  if(kind<1.&&fraction>.0){size*=mix(1.,.56+.28*hash(k+1.821),fraction);}
  let opacity=a*min(1.,flow)*(1.-g.ice.x)*pulse;
  var particle=billboard(id,warp(p),size,kind,opacity,lean);
  let rise=select(4.*(1.-2.*t)*r.w*r.w*strength*1.21*burst,2.*(1.-t)*r.z*burst*g.plunging.x,mist);
  let rate=select((.5+r.z)*select(1.32,.66,mist),1.,curtain&&!mist&&fraction>0.);
  let fall=length(vec2f(2.*s.z*t,(2.14+r.y*1.14)*g.cascade.z));
  let drift=rate*select(length(vec3f(velocity,rise)),fall,curtain&&!mist)/g.physics.z;
  particle.speed=abs(g.cascadePhase.z)*select(drift,length(reboundVelocity),returnJet);
  return particle;
}
@fragment fn objectsFS(v:Particle)->ZonePixel {
  if(v.attrs.x<0.5 && g.detail.z==0.){discard;}
  return gradeSample(particleColor(v),
    Z_PROPS,v.world.y,gradeRain(v.world.y),v.speed,v.pos.xy);
}
@fragment fn particleFS(v:SprayParticle)->ZonePixel {
  let footprint=length(vec2f(dpdx(v.uv.x),dpdy(v.uv.x)))*g.sampling.x;
  if(v.attrs.x>=SPRAY_AIR){return airFilm(v,footprint);}
  if(v.attrs.x<SPRAY_BEAD){
    let drop=particleColor(Particle(v.pos,v.world,v.uv,v.attrs,v.speed));
    let wet=mix(1.,g.sand.y,finishShare(12.));
    return gradeSample(drop,Z_SPRAY,v.world.y,wet,v.speed,v.pos.xy);
  }
  let drip=v.attrs.x==SPRAY_DRIP;
  var beadUV=v.uv;
  if(g.dropWave.z>0. && v.attrs.x==SPRAY_BEAD){beadUV=dropUV(v.uv);}
  if(drip){
    let taper=.21+.91*(1.-smoothstep(.0,.18,v.grain.z));
    beadUV.x*=1.+taper*max(0.,.03+v.uv.y*(1.-2.*g.detail.z));
  }
  let r2=dot(beadUV,beadUV);
  if(v.attrs.y<.0001 || r2>=1. || (g.detail.z>0. && v.world.y<poolStage())){discard;}
  let mirror=vec3f(1.,1.-2.*g.detail.z,1.);
  let view=normalize(scenePoint(g.eye.xyz)-v.world);
  let orient=v.attrs.z-radians(g.flags.y)-g.lens.w*PI;
  let axisX=normalize(vec3f(g.vp[0].x,g.vp[1].x,g.vp[2].x))*mirror;
  let axisY=normalize(vec3f(g.vp[0].y,g.vp[1].y,g.vp[2].y))*mirror;
  let right=cos(orient)*axisX+sin(orient)*axisY;
  let up=cos(orient)*axisY-sin(orient)*axisX;
  let seed=v.grain.w;
  let phase=sprayScatter(dot(-view,g.sun.xyz));
  if(v.attrs.x!=SPRAY_BEAD && !drip){
    let tuft=v.attrs.x==SPRAY_TUFT;
    let age=v.grain.z;
    let p=v.world+v.uv.x*right*v.grain.x+v.uv.y*up*v.grain.y;
    let q=v.uv*2.54+vec2f(seed*93.+age,seed*137.-1.37*age);
    let eddy=textureSampleLevel(grain,linear,q/512.,0.).rg-.5;
    let swirl=q+vec2f(eddy.y,-eddy.x)*(.72*g.jetSpray.x);
    let span=footprint*2.54;
    let bank=mix(noise(swirl*2.15),.5,g.stability.x*smoothstep(.38,1.36,span*2.15));
    let fleck=mix(noise(swirl*5.61+.92*bank),.5,g.stability.x*smoothstep(.38,1.36,span*5.61));
    let depth=.51*eddy.x+.36*(bank-.5)+.23*(fleck-.5);
    let cotton=smoothstep(-.43,.41,depth);
    let shell=sat(1.-r2+.79*depth);
    let density=select((1.-r2)*shell*(.28+1.18*cotton),shell*(.22+1.26*cotton)*smoothstep(0.,.28,1.-r2),tuft);
    let visibility=sprayLight(p);
    let sky=skyTint()*(.49+.25*sat(p.y)+.29*cotton+.18*bank);
    let beam=lightColor()*g.whitewater.x*g.jetSpray.w*visibility;
    let rim=.63+.55*r2+.52*fleck;
    let scatter=.04+.39*phase.x+.28*phase.y;
    let color=sky+beam*scatter*rim+spraySpectrum(normalize(scenePoint(g.eye.xyz)-p),visibility);
    let cover=smoothstep(-.03,.16,p.y-poolStage())*density;
    return gradeSample(vec4f(color,sat(cover*v.attrs.y)),
      Z_SPRAY,p.y,1.,v.speed,v.pos.xy);
  }
  // Resolve a sky reflection and the two refractions through a round
  // bead. Below a few pixels integrate the highlights over the bead,
  // keeping luminance continuous instead of sampling a vanishing glint.
  let resolved=1.-smoothstep(.17,.53,footprint*(1.+.32*g.stability.x));
  let visibility=sprayLight(v.world);
  let sun=lightColor()*g.jetSpray.w*visibility;
  let sparkle=.037+1.94*pow(seed,11.)+.69*phase.x+.74*phase.y;
  let scatter=mix(1.,.24+.28*seed*seed,select(openWater(),0.,drip));
  var n=view;
  var c=skyTint()*(.8-.48*(1.-scatter))+finishTint()*.11+sun*sparkle*scatter;
  var cover=(1.-r2)*(1.-r2);
  if(resolved>0.){
    // Shift the secondary caustic to the far side of an elongated bead.
    // The reflected and transmitted rays sample the scene's filtered sky.
    let width=v.grain.x/v.grain.y;
    let swing=g.droplet.z*sin(6.28*seed+11.*v.grain.z);
    let contour=select(beadUV,dropNormal(beadUV),!drip);
    let bend=contour*vec2f(1.+.07*v.uv.y*swing,.71+.29*width);
    let side=bend.x*right+bend.y*up;
    n=normalize(sqrt(1.-r2)*view+side-view*dot(side,view));
    let reflected=reflect(-view,n);
    let inside=refract(-view,n,1./g.fluid.w);
    let exitNormal=n-2.*dot(n,inside)*inside;
    let through=refract(inside,-exitNormal,g.fluid.w);
    let fresnel=schlick(.02,dot(view,n));
    // A bright lobe narrower than the sensor sample needs an area
    // integral. Reduce the exponent and compensate for its wider cap.
    let angular=1./(1.+g.stability.x*min(2.,19.*footprint*footprint));
    let reflection=pow(sat(dot(reflected,g.sun.xyz)),mix(13.,95.,resolved)*angular);
    let transmitted=pow(sat(dot(through,g.sun.xyz)),mix(9.,61.,resolved)*angular);
    let caustic=angular*(4.31*reflection+2.17*transmitted)+.19*r2*r2;
    let rough=.105+.31*footprint;
    let mirrorSky=min(vec3f(2.6),environment(reflected,rough));
    let clearSky=min(vec3f(1.86),environment(through,rough+.087));
    let fill=skyTint()*(.31+.35*sat(.52+.48*through.y))+finishTint()*.14;
    var light=mix(fill,.49*fill+.56*clearSky,smoothstep(-.31,.16,through.y));
    if(g.reveal.x==1.){
      let amount=zoneStrength(Z_SPRAY,v.world.y,1.,v.speed);
      if(amount>0.){
        light=mix(light,partnerLight(windowUV(v.pos.xy),project(v.world+through*.41)),amount);
      }
    }
    c=mix(c,mix(light,mirrorSky,.13+.87*fresnel)+sun*caustic,resolved);
    let edge=smoothstep(0.,clamp(1.43*footprint,.063,.93),1.-r2);
    cover=mix(cover,(.47+.22*r2)*edge,resolved);
  }
  if(drip){
    // The drops gather in the shadow of the jaw. The lower rim
    // catches light from the bright sheet of water just behind it.
    let cut=beadUV*vec2f(1.,1.-2.*g.detail.z);
    let spot=(cut-vec2f(-.46+.21*seed,.32))*vec2f(1.84,1.23);
    let glint=pow(sat(1.-dot(spot,spot)),5.);
    let lip=sat(.41+.31*cut.x-.61*cut.y);
    let rim=r2*r2*(.17+1.12*lip*lip);
    let edge=smoothstep(0.,clamp(1.31*footprint,.06,.89),1.-r2);
    c=c*.61+(skyTint()+finishTint()*.42)*mix(.31,rim+2.46*glint,resolved);
    cover=max(cover,.89*edge);
  }
  if(!drip && g.jetFlight.w>0.){
    let crystal=min(g.jetFlight.w,g.jetFlight.z*max(0.,v.grain.z-g.jetFlight.y))*ingredientShare(0.);
    let frost=skyTint()*vec3f(.69,.88,1.13)*(.46+.36*seed)+sun*(.23+.41*seed);
    c=mix(c,frost,crystal);
    cover=mix(cover,smoothstep(0.,clamp(footprint,.04,.95),1.-r2),.42*crystal);
  }
  c+=spraySpectrum(view,visibility)*(.39+.72*resolved);
  if(ingredientShare(2.)>0.){
    let bead=silverBead(n,view,visibility);
    c=mix(c,bead,ingredientShare(2.));
    cover=mix(cover,smoothstep(0.,clamp(footprint,.046,.95),1.-r2),resolved*ingredientShare(2.));
  }
  let molten=ingredientShare(5.);
  if(molten>0.){
    c=mix(c,lavaBead(v.attrs.z,r2,sat(v.grain.z/max(.01,g.physics.z))),molten);
  }
  c+=fireLight(v.world,n,view,c,.38);
  return gradeSample(vec4f(gradeTarget(c,g.waterGrade),v.attrs.y*cover),
    Z_SPRAY,v.world.y,1.,v.speed,v.pos.xy);
}
fn particleColor(v:Particle)->vec4f {
  if(v.attrs.y<=.0001){discard;}
  var beadUV=v.uv;
  if(v.attrs.x==0. && g.dropWave.z>0.){beadUV=dropUV(v.uv);}
  let wobble=1.+g.droplet.z*(0.095*beadUV.y+0.078*sin(3.*atan2(beadUV.y,beadUV.x)+v.attrs.z+g.eye.w*6.));
  let r2=dot(beadUV,beadUV)*select(1.,max(1.,wobble),v.attrs.x<0.5);
  if(r2>1. || (g.detail.z>0. && v.world.y<poolStage())){discard;}
  let kind=v.attrs.x;
  if(kind>8.5){
    let d=flowNoise(v.uv*3.+v.world.xz);
    let cosTheta=dot(normalize(v.world-g.eye.xyz),g.sun.xyz);
    // Forward Mie lobe with a broad shoulder for multiply scattered light.
    let forward=.034/pow(1.49-1.4*cosTheta,1.5);
    let visibility=sprayLight(v.world);
    let sun=lightColor()*g.whitewater.x*g.jetSpray.w*visibility;
    let view=normalize(scenePoint(g.eye.xyz)-v.world);
    let lit=skyTint()*(.78+.25*g.whitewater.y)+sun*(.035+.34*forward)+spraySpectrum(view,visibility);
    if(kind>9.5){
      let froth=flowNoise(v.uv*5.+v.world.xz*3.1+.49*d);
      let ball=smoothstep(.02,.82,1.-r2+froth*.78-.33);
      let bubbles=lit*(.47+.29*froth+.32*d+.21*(1.-v.uv.y));
      let skin=g.bubbleSkin.x*openWater();
      let scatter=mix(1.,g.bubbleLight.z,skin);
      let weight=mix(1.,min(1.,g.bubbleFeed.x)*g.bubbleSkin.z,skin);
      return vec4f(bubbles*scatter,sat(v.attrs.y*ball*weight));
    }
    let dust=finishShare(12.);
    let veil=flowNoise(vec2f(v.uv.x*2.44+v.world.x,v.uv.y+v.world.y)*2.6+vec2f(d,-.23*g.cascadePhase.x));
    let cotton=mix(d,smoothstep(.04,.91,veil*.64+d*.59),sat(g.jetSpray.x));
    let coverage=(1.-r2)*(1.-r2)*cotton*(1.14+.23*g.jetSpray.x);
    return vec4f(mix(lit,pouredTint()*.91,dust),v.attrs.y*coverage*(1.-g.sand.y*dust));
  }
  var face=beadUV;
  if(v.attrs.x==0. && g.dropWave.z>0.){face=dropNormal(beadUV);}
  var n=vec3f(face.x,-face.y,sqrt(1.-r2));
  if(v.attrs.x==0. && g.dropWave.z>0.){n=normalize(n);}
  let h=sat(dot(n,normalize(vec3f(-0.42,0.56,0.73))));
  let gloss=pow(h,46.);
  var c=pouredTint()*0.78+skyTint()*(0.19+0.76*r2+0.65*sat(n.y))+gloss*4.;
  if(kind==0.&&ingredientShare(0.)+ingredientShare(2.)>0.){
    let view=normalize(scenePoint(g.eye.xyz)-v.world);
    let bx=normalize(vec3f(g.vp[0].x,g.vp[1].x,g.vp[2].x));
    let by=normalize(vec3f(g.vp[0].y,g.vp[1].y,g.vp[2].y));
    let spin=v.attrs.z-radians(g.flags.y)-g.lens.w*PI;
    let uv=face*cos(spin)+vec2f(-face.y,face.x)*sin(spin);
    let surf=normalize(n.z*view+uv.x*bx+uv.y*by);
    let reflected=reflect(-view,surf);
    let fresnel=.02+.98*pow(1.-sat(dot(view,surf)),5.);
    let flash=pow(sat(dot(reflected,g.sun.xyz)),34.);
    let rim=pow(sat(dot(-view,g.sun.xyz)),4.)*(.11+.63*r2*r2);
    let skyFill=skyTint()*(.19+.57*sat(.47+.53*reflected.y)+.39*fresnel);
    let visibility=sprayLight(v.world);
    let sun=lightColor()*g.jetSpray.w*visibility*(.013+.63*flash+.41*rim);
    c=mix(c,skyFill+sun+finishTint()*.18,ingredientShare(0.))+spraySpectrum(view,visibility);
    if(ingredientShare(2.)>0.){c=mix(c,silverBead(surf,view,visibility),ingredientShare(2.));}
  }
  if(kind==0.){
    if(dosed()){c=phaseEffluent(g.dose,c,h,v.attrs.z,.18);}
    else if(isEffluent(g.scene.w)){c=contaminated(g.scene.w,pouredTint(),c,h,v.attrs.z,.18);}
  }
  if(g.sugar.w>0.&&kind==0.){
    let syrup=syrupTint(batchShares());
    c=mix(c,syrup*(.32+.67*h)+g.coiling.w*(2.76*gloss+.13*r2),g.sugar.w);
  }
  let grains=finishShare(12.);
  if(grains>0. && kind==0.){
    c=mix(c,pouredTint()*(.37+.68*h+.19*noise(v.uv*6.+v.attrs.z))*(1.-.36*g.sand.y),grains);
  }
  let oil=finishShare(3.);
  if(oil>0. && kind==0.){
    let film=slickFilm(g.resin.x*(1.+g.oilSkin.y*.11*sin(v.attrs.z*11.)),n.z);
    c=mix(c,pouredTint()*(.09+.31*h)+g.resin.y*film*(.055+.18*r2)+skyTint()*(.06+.39*r2*r2)*g.oilSkin.w+gloss*1.8,oil);
  }
  if(abs(kind-1.)<0.5){c=vec3f(0.078,0.066,0.055)*(0.5+h)+gloss;}
  if(kind>1.5){
    c=vec3f(0.79,0.39,0.12)*(0.27+h)+gloss*0.3;
    if(abs(kind-3.)<0.5){c=vec3f(0.86,0.062,0.024)*(0.28+h)+gloss*0.9;}
    if(abs(kind-4.)<0.5){c=sky(reflect(vec3f(0.,0.,-1.),n))*0.88+gloss;}
    if(abs(kind-5.)<0.5){c=select(vec3f(1.,0.87,0.64),vec3f(0.05,0.55,0.94),sin(atan2(n.y,n.x)*4.+v.attrs.z)>0.)*(0.43+h);}
    if(abs(kind-6.)<0.5){c=vec3f(0.37,0.16,0.045)*(0.61+0.21*sin(n.y*26.+sin(n.x*6.)))*(0.3+h);}
  }
  c+=fireLight(v.world,n,normalize(g.eye.xyz-v.world),c,0.38);
  if(kind>0.){c*=0.75+0.46*noise(v.uv*22.+v.attrs.z);}
  if(kind==0.){
    c+=pouredTint()*1.9*finishShare(4.);
    let molten=finishShare(5.);
    if(molten>0.){c=mix(c,lavaBead(v.attrs.z,r2,sat(1.-v.world.y*.14)),molten);}
  }
  return vec4f(select(c,gradeTarget(c,g.waterGrade),kind==0.),v.attrs.y*select(1.,0.61+0.38*r2,kind==0.));
}

// Frozen close-ups use two analytic sphere intersections per user droplet.
// Rays leaving the camera frustum fall back to the procedural sky.
@group(1) @binding(0) var backdrop:texture_2d<f32>;
fn lensSample(p:vec3f,d:vec3f)->vec3f{
  let coord=project(p+d*min(2.1,distance(p,g.eye.xyz)*0.61));
  let edge=min(coord,1.-coord);
  let weight=smoothstep(0.,0.08,min(edge.x,edge.y));
  let background=textureSampleLevel(backdrop,linear,clamp(coord,vec2f(0.002),vec2f(0.998)),0.).rgb;
  return mix(sky(d),background,weight);
}
@fragment fn lensFS(v:Particle)->ZonePixel {
  var beadUV=v.uv;
  if(v.attrs.x==0. && g.dropWave.z>0.){beadUV=dropUV(v.uv);}
  let wobble=1.+g.droplet.z*(0.095*beadUV.y+0.078*sin(3.*atan2(beadUV.y,beadUV.x)+v.attrs.z+g.eye.w*6.));
  let r2=dot(beadUV,beadUV)*select(1.,max(1.,wobble),v.attrs.x<0.5);
  if(v.attrs.x>0.5 || r2>1.){discard;}
  let p=v.world;
  let view=normalize(g.eye.xyz-p);
  let right=normalize(cross(vec3f(0.,1.,0.),view));
  let up=cross(view,right);
  let mu=sqrt(1.-r2);
  let face=dropNormal(beadUV);
  let n=normalize(mu*view+face.x*right+face.y*up);
  let inside=refract(-view,n,1./g.fluid.w);
  let exitN=normalize(n-2.*dot(n,inside)*inside);
  let outgoing=refract(inside,-exitN,g.fluid.w);
  let reflection=reflect(-view,n);
  let fresnel=schlick(pow((g.fluid.w-1.)/(g.fluid.w+1.),2.),mu);
  var transmitted=lensSample(p,outgoing);
  if(g.reveal.x==1.){
    let amount=zoneStrength(Z_SPRAY,p.y,1.,v.speed);
    if(amount>0.){
      let hit=project(p+outgoing*min(2.1,distance(p,g.eye.xyz)*.61));
      transmitted=mix(transmitted,partnerLight(windowUV(v.pos.xy),hit),amount);
    }
  }
  let reflected=lensSample(p,reflection);
  var c=mix(transmitted,pouredTint(),clamp(g.tint.w*0.24,0.,0.89));
  c*=0.32+0.64*mu;
  c=mix(c,reflected,fresnel);
  let oil=finishShare(3.);
  if(oil>0.){
    let film=slickFilm(g.resin.x*(1.+g.oilSkin.y*.11*sin(v.attrs.z*11.)),mu);
    c=mix(c,mix(pouredTint()*.22+.08*transmitted+film*g.resin.y*.14,reflected,sat((.1+fresnel)*g.oilSkin.w)),oil);
  }
  let rim=pow(sat(1.-mu),2.);
  let spec=pow(sat(dot(n,normalize(view+up*0.68-right*0.57))),116.);
  let caustic=pow(sat(dot(n,normalize(view-up*1.22+right*0.65))),15.);
  c+=skyTint()*(rim*0.75+spec*4.+caustic*0.67);
  if(ingredientShare(2.)>0.){c=mix(c,silverLight(n,view,g.quicksilver.y,reflected,sprayLight(p)),ingredientShare(2.));}
  c+=pouredTint()*1.2*(finishShare(4.)+finishShare(5.));
  let paste=finishShare(6.)+finishShare(8.)+finishShare(11.);
  if(paste>0.){c=mix(c,pouredTint()*.67,.92*paste)+spec*paste;}
  if(dosed()){c=phaseEffluent(g.dose,c,mu,.43,.07)+spec*(finishShare(13.)+finishShare(14.));}
  else if(isEffluent(g.scene.w)){c=contaminated(g.scene.w,pouredTint(),c,mu,.43,.07)+spec;}
  let grains=finishShare(12.);
  if(grains>0.){c=mix(c,pouredTint()*(.42+.48*mu+.23*noise(v.uv*12.+v.attrs.z))*(1.-.35*g.sand.y),grains);}
  if(g.sugar.w>0.){
    let hue=syrupTint(batchShares());
    let path=2.4*abs(dot(n,inside));
    let clear=syrupFilter(path);
    let bead=mix(.21*hue,transmitted+g.sugar.x*.84*caustic,clear);
    let glaze=mix(bead,reflected,sat(fresnel*g.coiling.w))+g.coiling.w*skyTint()*(.16*rim+3.7*spec);
    c=mix(c,glaze,g.sugar.w);
  }
  return gradeSample(vec4f(gradeTarget(c,g.waterGrade),109.),
    Z_SPRAY,v.world.y,1.,v.speed,v.pos.xy);
}

struct Solid {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) n:vec3f,
  @location(2) local:vec3f,
  @location(3) @interpolate(flat) kind:f32,
  @location(4) @interpolate(flat) stoneTint:vec3f,
  @location(5) @interpolate(flat) speed:f32,
}
@vertex fn solidVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Solid{
  let b=bodies[i];
  let cell=id/6u;
  let uv=(vec2f(f32(cell%32u),f32(cell/32u))+corner(id))/vec2f(32.,18.);
  let u=uv.x*2.*PI;
  let v=uv.y*PI;
  let n=vec3f(sin(v)*cos(u),cos(v),sin(v)*sin(u));
  let stone=b.info.x==1.;
  let a=b.info.y;
  let rot=mat3x3f(vec3f(cos(a),0.,sin(a)),vec3f(0.,1.,0.),vec3f(-sin(a),0.,cos(a)));
  if(b.info.x==13.){
    return rubberDuckVS(id,b.p,rot,b.info.z,u32(b.info.w),length(b.v.xyz));
  }
  if(b.info.x==12.){
    // A revolved open barrel. Independent normals at the mouth preserve
    // its rolled edge and recessed fuel surface in the mirror pass.
    let profile=array<vec2f,19>(
      vec2f(0.,.837),vec2f(.299,.837),vec2f(.299,.902),vec2f(.302,.92),
      vec2f(.324,.92),vec2f(.329,.896),vec2f(.31,.882),vec2f(.31,.643),
      vec2f(.324,.629),vec2f(.324,.606),vec2f(.31,.593),vec2f(.31,.327),
      vec2f(.324,.314),vec2f(.324,.291),vec2f(.31,.277),vec2f(.31,.035),
      vec2f(.324,.024),vec2f(.324,0.),vec2f(0.,0.));
    let row=cell/32u;
    let edge=profile[row+1u]-profile[row];
    let section=profile[row]+corner(id).y*edge;
    let radial=vec3f(cos(u),0.,sin(u));
    let materialPt=radial*section.x+vec3f(0.,section.y,0.);
    let normal=normalize(-radial*edge.y+vec3f(0.,edge.x,0.));
    let part=select(select(1.,0.,row==6u||row==10u||row==14u),select(2.,3.,row==0u),row<3u);
    let p=warp(b.p.xyz+rot*(materialPt-vec3f(0.,.46,0.))*(b.p.w/.32));
    return Solid(clip(p),p,rot*normal,materialPt,12.,vec3f(b.info.z,part,b.p.w),length(b.v.xyz));
  }
  if(b.info.x==7.||b.info.x==8.){
    let quad=id/6u;
    let face=quad/96u;
    let ij=vec2f(f32(quad%12u),f32(quad%96u/12u));
    let st=2.*(ij+corner(id))/vec2f(12.,8.)-1.;
    let side=select(-1.,1.,face%2u==1u);
    var axis=vec3f(side,0.,0.);
    var local=vec3f(side,st);
    if(face>=2u){axis=vec3f(0.,side,0.);local=vec3f(st.x,side,st.y);}
    if(face>=4u){axis=vec3f(0.,0.,side);local=vec3f(st,side);}
    let shape=select(vec3f(.8),vec3f(.8,.093,1.68),b.info.x==7.);
    let pos=warp(b.p.xyz+rot*(local*shape)*b.p.w);
    return Solid(clip(pos),pos,rot*axis,local,b.info.x,vec3f(0.),length(b.v.xyz));
  }
  var local=n;
  var normal=n;
  var stoneTint=vec3f(0.);
  if(stone){
    let mesh=b.info.z;
    stoneTint=pow(unpack4x8unorm(u32(b.info.w)).bgr,vec3f(2.2));
    var scale=vec3f(1.08,.37,.88)*(.92+.14*fbm(n.xy*3.+n.z));
    if(mesh==1.){scale=vec3f(1.05,.16,1.05);} // disc
    if(mesh==2.){scale=vec3f(1.28,.32,.59);} // oval
    if(mesh==3.){ // taper the wedge and transform its normal by the inverse transpose
      scale=vec3f(1.1,.41,1.02);
      let taper=.78-.58*n.x;
      local.z=n.z*taper;
      normal.z=n.z/taper;
      normal.x=n.x+.58*n.z*normal.z;
    }
    if(mesh==4.){ // rounded tile
      scale=vec3f(.89,.24,.89);
      let root=sqrt(abs(n));
      local=sign(n)*root;
      normal=n*root;
    }
    if(mesh==5.){scale=vec3f(.93,.78,.86)*(.89+.2*fbm(n.zy*2.+n.x));} // cobble
    local*=scale;
    normal/=scale;
  }
  let q=rot*local;
  let p=warp(b.p.xyz+q*b.p.w);
  return Solid(clip(p),p,normalize(rot*normal),n,b.info.x,stoneTint,length(b.v.xyz));
}
@fragment fn solidFS(v:Solid)->ZonePixel {
  if(g.detail.z>0.&&v.p.y<poolStage()){discard;}
  let view=normalize(g.eye.xyz-v.p);
  let q=v.local;
  let drumPixel=length(fwidth(q))*g.sampling.x;
  if(v.kind==13.){
    let color=duckColor(v,view,drumPixel);
    return gradeSample(vec4f(atmospheric(v.p,color),83.),Z_PROPS,v.p.y,1.-smoothstep(.03,.32,v.p.y-poolStage()),v.speed,v.pos.xy);
  }
  if(v.kind==12.){
    let wet=1.-smoothstep(.04,.34,v.p.y-poolStage());
    let steel=drumMetal(q,normalize(v.n),wet,drumPixel,v.stoneTint.x,i32(v.stoneTint.y));
    let l=shadow(v.p+v.n*.012);
    let c=steel.base;
    let n=steel.normal;
    let skyLight=skyTint()*(.24+.16*n.y);
    let spec=ggx(n,view,steel.rough,mix(.04,.54,steel.metalness));
    let factor=schlick(.04,dot(n,view))*(.39+steel.metalness);
    let lit=c*(skyLight+lightColor()*l*.32*sat(dot(n,g.sun.xyz)))+lightColor()*spec*l*.48;
    let metal=lit+factor*environment(reflect(-view,n),steel.rough)+steel.glow;
    return gradeSample(vec4f(atmospheric(v.p,metal+fireLight(v.p,n,view,c,steel.rough)),82.),
      Z_PROPS,v.p.y,wet,v.speed,v.pos.xy);
  }
  let uv=vec2f(atan2(q.z,q.x)/PI,asin(clamp(q.y,-1.,1.))/PI);
  let grainMask=fbm(q.xy*83.+q.z*13.);
  let n=normalize(v.n+select(.017,.129,v.kind<2.5)*(textureSampleLevel(grain,linear,uv*1.4,0.).rgb-.5));
  var base=vec3f(.43,.21,.072)*(.24+ grainMask*grainMask*2.61);
  var rough=.49;
  if(v.kind==1.){
    let rock=material(q.xz*.18+q.y*.12,0,1.).rgb;
    let band=1.-smoothstep(.012,.042,abs(q.z+q.y*.28+.064*grainMask+.14));
    base=pow(rock,vec3f(2.2))*.56;
    if(any(v.stoneTint>vec3f(0.))){
      let mineral=dot(rock,vec3f(.21,.72,.07));
      base=v.stoneTint*(.48+.72*mineral+.27*grainMask);
    }
    base+=vec3f(.15,.119,.086)*band;
    rough=.23;
  }
  if(v.kind==3.){base=vec3f(.56,.017,.008)*(.72+grainMask*.51);rough=.36;}
  if(v.kind==4.){base=vec3f(.04);rough=.125;}
  if(v.kind==5.){
    let panels=array<vec3f,6>(vec3f(.96,.02,.012),vec3f(1.),vec3f(.026,.36,.88),vec3f(.95),vec3f(1.,.71,.025),vec3f(.97));
    let seam=fract((uv.x+1.)*3.);
    base=panels[min(5u,u32((uv.x+1.)*3.))]*mix(.49,1.,smoothstep(.0,.019,min(seam,1.-seam)));
    if(abs(q.y)>.975){base=vec3f(.89);}
    rough=.22;
  }
  if(v.kind==6.){
    let ring=sin(133.*length(q.xy+vec2f(.4,.12))+.85*grainMask+2.*sin(7.*q.z));
    base=vec3f(.31,.121,.035)*(.75+.19*ring+.21*grainMask);
  }
  if(v.kind==7.||v.kind==8.){
    let door=v.kind==7.;
    let st=select(select(q.zy,q.xy,abs(q.z)>.999),q.xz,abs(q.y)>.999);
    let rings=sin(85.*st.x+sin(st.y*4.)+fbm(st*vec2f(19.,2.))*12.);
    let oak=vec3f(.32,.134,.041)*(.62+.38*grainMask+.16*rings);
    let frame=max(abs(st.x),abs(st.y));
    let raised=abs(fract(st*vec2f(1.,1.5)+vec2f(0.,.5))-.5);
    let panel=max(raised.x,raised.y);
    let joint=abs(panel-.36);
    let brass=door&&distance(st,vec2f(.84,-.02))<.091;
    let brace=frame>.85||abs(abs(st.x)-abs(st.y))<.1;
    base=select(select(oak,vec3f(.12,.065,.026),brace),oak*(.37+.65*smoothstep(.002,.048,joint)+.42*smoothstep(.37,.41,panel)),door);
    if(brass){base=vec3f(.96,.47,.074);rough=.14;}
    if(frame>.975){base*=.41;}
  }
  if(v.kind==9.){
    let seam=abs(q.z-.62*cos(2.*atan2(q.y,q.x)));
    base=mix(vec3f(.92),vec3f(.53,.78,.015),smoothstep(.027,.05,seam))*(.65+grainMask*.73);
    rough=.81;
  }
  if(v.kind==10.){
    let seam=min(min(abs(q.x),abs(q.y)),min(abs(q.z+.35*cos(2.*atan2(q.y,q.x))),abs(q.z-.63)));
    base=mix(vec3f(.016),vec3f(.73,.129,.019),smoothstep(.018,.035,seam))*(.64+.76*grainMask);
  }
  if(v.kind==11.){base=vec3f(.032,.18,.79);rough=.17;}
  var wet=1.-smoothstep(.03,.32,v.p.y-poolStage());
  if(g.checkTone.y>0.){
    let cell=floorSample(v.p.xz);
    wet=smoothstep(.0,.01,cell.y)*(1.-smoothstep(.03,.32,v.p.y-cell.x-cell.y));
  }
  rough=mix(rough,.16,wet);
  let l=shadow(v.p+n*.01);
  let spec=ggx(n,view,rough,.042);
  let r=reflect(-view,n);
  let env=mix(sky(r),pouredTint()*.47,smoothstep(.02,.42,-r.y));
  var color=base*(skyTint()*(.26+.18*n.y)+lightColor()*sat(dot(n,g.sun.xyz))*l*.29);
  color+=lightColor()*l*spec*.53+env*select(schlick(.04,dot(n,view)),.88,v.kind==4.);
  color+=fireLight(v.p,n,view,base,rough);
  return gradeSample(vec4f(atmospheric(v.p,color),select(50.,70.,v.kind>=11.)+v.kind),
    Z_PROPS,v.p.y,wet,v.speed,v.pos.xy);
}
@vertex fn litDrumVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->DrumPatch{
  let b=bodies[i];
  let mouth=warp(b.p.xyz+vec3f(0.,b.p.w*1.4375,0.));
  let burn=select(0.,b.info.z,b.info.x==12.);
  return drumPatch(id,mouth,b.p.w/.32,burn,f32(i));
}
@vertex fn crownVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Particle{
  let ring=g.rings[i];
  let uv=corner(id);
  let a=2.*PI*(f32(id/6u)+uv.x)/96.;
  let size=ring.w*g.spray.z;
  let age=sat((g.eye.w-ring.z)*sqrt(g.physics.x/9.81)/max(.05,.46*sqrt(size)));
  let height=.46+.21*sin(a*13.)+.32*noise(vec2f(cos(a),sin(a))*13.);
  let peak=height*sin(PI*age);
  let radius=(.18+age*.69+uv.y*.154+peak*.072)*sqrt(size);
  var p=vec3f(ring.x+cos(a)*radius,uv.y*peak*size-.024,ring.y+sin(a)*radius);
  if(g.checkTone.y>0.){p.y+=floorLevel(p.xz);}
  let slope=PI*height*cos(PI*age);
  let rate=sqrt(g.physics.x/9.81)/max(.05,.46*sqrt(size));
  let speed=rate*length(vec2f((.69+slope*.072)*sqrt(size),uv.y*size*slope));
  return Particle(clip(warp(p)),p,vec2f(a,uv.y),vec3f(age,size,peak),speed);
}
@fragment fn crownFS(v:Particle)->ZonePixel{
  if(v.attrs.y<.001||v.attrs.x>=1.){discard;}
  let froth=fbm(v.uv*vec2f(12.,5.));
  let rim=smoothstep(.77,1.,v.uv.y);
  if(froth<.29 && rim<.35){discard;}
  let lit=mix(pouredTint()*.41,skyTint()*1.65,sat(froth*.77+rim*.89));
  if(g.sugar.w>0.){
    let syrup=syrupTint(batchShares());
    let skin=syrup*(.21+.36*froth)+.21*g.coiling.w*rim*skyTint();
    let wet=mix(1.,g.sugar.z,g.sugar.w);
    return gradeSample(vec4f(mix(lit,skin,g.sugar.w),wet*(.38+.55*rim)*sin(PI*v.attrs.x)),
      Z_SPRAY,v.world.y,1.,v.speed,v.pos.xy);
  }
  return gradeSample(vec4f(lit,(.38+.55*rim)*sin(PI*v.attrs.x)),
    Z_SPRAY,v.world.y,1.,v.speed,v.pos.xy);
}

// Fixed seeds build a rigid ice fringe. Only the separated tip droplets
// move, with distance below the stalactite proportional to g t\xB2 / 2.
@vertex fn iceVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Flora{
 let ring=id/72u;
 let uv=(vec2f(f32((id/6u)%12u),f32(ring))+corner(id))/vec2f(12.,16.);
 let seed=f32(i)*4.863;
 let a=hash(seed+13.);
 let b=hash(seed+18.);
 let c=hash(seed+7.);
 let s=stream(select(0u,1u+i%4u,i>=108u));
 let across=select((f32(i)+a)/108.-.5,b-.5,i>=108u);
 let edge=smoothstep(.21,.49,abs(across));
 let river=g.channel.x>0.;
 let x=s.x+across*select(s.y,3.9,i<108u)*g.cascade.y;
 var root=vec3f(x,s.z,s.w);
 var cover=smoothstep(a*.89,a*.89+.1,g.ice.x*(.83+.17*edge));
 // Register the fringe with the same rim and bank toes as the liquid.
 if(river){
   let u=(x-BRINK.x)/(3.9*g.cascade.y);
   root=channelHead(u);
   let margin=3.-6.*abs(u)-bankRift(root.x,BRINK.z);
   cover*=smoothstep(.43,.75,margin);
 }else if(i<108u){
   root+=siteCrest(across,0.);
   root.z+=.115*sillGroove(root.x);
 }
 let cluster=noise(vec2f(13.*across+s.x*3.,17.));
 // Grow an attached shoulder under each wet bank. Neighbours share
 // the cold ledge, but each taper has its own length, fluting and tip.
 let shoulder=select(0.,edge*smoothstep(.13,.67,g.ice.x)*(.42+.58*cluster),i<108u);
 let group=smoothstep(.21,.81,noise(vec2f(across*8.4+5.31,7.09)));
 let mass=shoulder*(.66+.84*group);
 cover=max(cover,sat(1.68*mass));
 let rod=.22+s.z*(.07+.7*c*c)*(.26+cluster);
 let skirt=s.z*mass*(.47+.52*c);
 let lengthIce=min(s.z+.3,(rod+skirt)*g.ice.y*sqrt(g.ice.x)*cover);
 let angle=uv.x*2.*PI;
 let direction=vec3f(cos(angle),0.,sin(angle));
 let t=min(1.,uv.y);
 let core=(.045+.122*b)*g.frost.x*cover*sqrt(g.ice.x);
 let width=core*(1.+1.23*mass);
 let shelf=smoothstep(.49,.91,cluster);
 let mantle=smoothstep(.09,.28,width)*smoothstep(.06,.48,mass);
 // Freeze the ribs into the surface. Different diameters change the
 // spacing of the bulges down each taper, even at full coverage.
 let relief=.08*sin((22.+9.*b)*t+seed)+.06*sin((9.+6.*a)*t+seed);
 let ribs=.13*sin(4.*angle+2.*t+seed)+.05*sin(3.*angle-3.*t+b);
 let ridges=1.+ribs+.4*shelf*(1.-t)+smoothstep(0.,.2,t)*relief;
 // A fused collar and partial refreezing leave thicker tapered ice.
 let taper=pow(1.-t,mix(.52+.32*b,.31,sat(mass)));
 let collar=1.+.32*mass*(1.-smoothstep(.0,.38,t));
 var radius=width*(.011+taper)*ridges*collar;
 // Bury the first ring, then round the stone before hanging vertically.
 let turn=smoothstep(0.,.17+.045*mantle,t);
 let projection=.168+.28*b+.104*sin(11.*across)+mass*(.52+.69*g.cascade.z);
 let depth=mix(-.06-width*(1.2+.46*shelf+.6*mass),projection,turn);
 let height=select(.118-.26*turn*(1.-turn),.048,river)+.034*(1.-cluster)+lengthIce*t*mix(.13,1.,turn);
 let bow=width*t*(1.-t)*sin(8.*t+seed);
 var p=root+vec3f(.16*t*(a-.5)+bow,-height,depth+.08*t*t+.018*sin(6.*t+seed)*t);
 // A broad deposit hangs from its frozen underside. Flatten the
 // inner shoulder against the shelf while the exposed lobes build up.
 if(mantle>0.&&t<1.){
   let skirtDepth=mantle*smoothstep(0.,.0625,t)*(1.-smoothstep(.52,.98,t));
   let knuckle=skirtDepth*(1.-smoothstep(.12,.43,t));
   let wave=sin(12.*t+seed)+.6*sin(5.*t+9.*b);
   radius*=1.+.12*skirtDepth*wave+.082*knuckle;
   p.z+=skirtDepth*(radius*(.21*direction.z+.51*min(0.,direction.z))+.059*wave);
   p.y+=knuckle*min(.119,.46*radius)*direction.z;
   p.x+=skirtDepth*.047*sin(t*12.+seed*2.);
 }
 // Drips have their own radius. A dry tip should leave no loose facets.
 if(ring>=16u){
   let age=fract(g.eye.w*(.31+.63*c)*g.frost.z+seed);
   let drip=select(.023*cover*(1.-g.ice.x),0.,g.frost.z==0.);
   let v=(uv.y-1.)*16.-1.;
   p.y+=drip*1.74*v-.5*g.physics.x*age*age;
   radius=drip*(1.-abs(v));
 }
 p=warp(p+direction*radius);
 return Flora(clip(p),p,uv,vec3f(b,radius,lengthIce));
}
@fragment fn iceFS(v:Flora)->ZonePixel{
 let geom=cross(dpdx(v.p),dpdy(v.p));
 let spatial=v.p/g.crystal.x;
 let pixel=length(fwidth(spatial))*g.sampling.x;
 let arc=fwidth(v.uv.x)*g.sampling.x;
 let view=normalize(scenePoint(g.eye.xyz)-v.p);
 let axis=normalize(geom+1e-10);
 let face=axis*select(-1.,1.,dot(view,axis)>0.);
 let striae=fbm(vec2f((spatial.x+spatial.z*.65)*24.+v.info.x*3.,spatial.y*2.5));
 let cut=fbm(vec2f(18.*spatial.x-14.*spatial.z,8.3*spatial.y)+striae*.84+31.*v.info.x);
 // Broaden unresolved fractures while preserving their integrated light.
 let blur=min(.14,.27*g.sampling.x*fwidth(cut));
 let cracks=g.crystal.y*exp(-abs(cut-.5)/(.01+blur))*(.01/(.01+blur));
 if(v.info.y<.0001||v.info.z<.001||v.p.y<poolStage()){discard;}
 let phase=2.*PI*v.uv.x;
 let flutes=sin(5.*phase+v.info.x*18.+spatial.y*.63);
 let fluteDetail=1.-smoothstep(.01,.13,arc);
 let grainDetail=1.-smoothstep(.016,.079,pixel);
 let grain=(striae-.5)*1.28*grainDetail+.23*flutes*fluteDetail;
 // Round the wide flutes between facets without rounding the silhouette.
 let packed=smoothstep(.045,.29,v.info.y);
 let radial=vec3f(cos(phase),0.,sin(phase));
 let contour=radial*length(face.xz)+vec3f(0.,face.y,0.);
 let rounded=normalize(mix(face,contour,.62*packed*sat(dot(contour,face))));
 let n=normalize(rounded+vec3f(rounded.z*grain,.086*(cut-.5)+cracks*.16,-rounded.x*grain));
 let mu=sat(dot(n,view));
 let sun=shadow(v.p);
 let fres=schlick(.018,mu);
 // Chord length through the local cylinder, limited at near-axial views.
 let thickness=2.*v.info.y*mu/max(.21,dot(view.xz,view.xz));
 let blue=exp(-vec3f(8.1,3.04,1.13)*thickness*g.crystal.z*(.64+.85*striae));
 let prismatic=environment(refract(-view,n,1./1.31),.16);
 let bands=.5+.5*sin(spatial.y*34.+6.*striae+v.info.x*24.);
 let frost=smoothstep(.39,.76,striae+.06*bands*grainDetail);
 let air=sat(g.frost.y*(cracks*.79+frost*.57+.09*bands*bands*grainDetail+.21*packed)+g.ice.z*.15);
 let scattered=blue*vec3f(.12,.36,.52)+vec3f(.08,.24,.32)*(1.-blue)*(.44+.56*packed);
 let ice=mix(scattered,vec3f(.77,.95,1.),air);
 let diffuse=ice*(skyTint()*(.26+.33*mu)+sun*lightColor()*(.038+.2*sat(dot(n,g.sun.xyz))));
 // Trapped air and fresh snow broaden the highlight across a shoulder.
 let cap=packed*g.ice.z*(1.-smoothstep(.08,.39,v.uv.y))*sat(.36+.94*n.y+.54*(striae-.5));
 let gloss=.066+air*.18+.1*(1.-fluteDetail);
 let rough=sqrt(gloss*gloss+.023*packed+.11*cap);
 let glint=ggx(n,view,rough,.018)*sun*lightColor();
 let scatter=blue*(prismatic*.43+vec3f(.043,.092,.159))*g.ice.w*(1.-air);
 let fractureLight=vec3f(.56,.84,1.)*cracks*(.21+.38*sun);
 let reflection=environment(reflect(-view,n),rough*.83);
 let body=(diffuse+scatter)*(1.+.55*packed*(.78*flutes+.22*(striae-.5))*fluteDetail)+fractureLight;
 // Narrow strands sit deeper in the cluster. They recover the sky as
 // the surrounding tapers recede toward the tips.
 let occlusion=.41+.59*smoothstep(.06,.86,v.info.x+.18*(striae-.5)+.47*v.uv.y);
 let bounce=rig(v.p,n,view,ice,rough)+fireLight(v.p,n,view,ice,rough);
 let color=(mix(body,reflection,.057+fres*.89)+bounce)*occlusion+glint;
 let skin=mix(color,skyTint()*vec3f(.68,.85,.96)*(.73+.32*striae),cap);
 return gradeSample(vec4f(atmospheric(v.p,skin),1.-.72*g.ice.w*(1.-fres)*(1.-air)*(1.-cap)),
   Z_SHEET,v.p.y,1.,0.,v.pos.xy);
}
`;var jt=`// The main curtain against rock. These replace the functions of the same
// names in falls.wgsl, in a separate set of pipelines. Scenes without rock
// spray never compile them.

// rock-contact.ts writes this over the hard floor's field, which such a
// scene doesn't have: strength, contacts, runs, then the smoothed rock.
const ROCK_LANES=33u;
const ROCK_GRID=160u;
// Flight fraction and share of the water at the contact, the way the rock
// faces, the extra reach down it, whether it can carry water at all, and
// whether the water ends on a shelf.
struct RockHit { t:f32, cover:f32, n:vec3f, run:f32, carry:f32, shelf:f32 }
fn rockAmount()->f32 {return floorField[0].x;}

// Neighboring lanes blend only when both hit the same surface. Otherwise the
// nearer lane decides.
fn rockHit(x:f32)->RockHit {
  let lane=clamp((x+.5)*f32(ROCK_LANES-1u),0.,f32(ROCK_LANES-1u));
  // The last endpoint belongs exactly to the last lane. Clamp the pair,
  // leaving a weight of one at the edge rather than leaking its neighbor.
  let i=min(u32(lane),ROCK_LANES-2u);
  let f=lane-f32(i);
  let a=floorField[1u+i];
  let b=floorField[2u+i];
  let lo=a.y*(1.-f);
  let hi=b.y*f;
  let same=1.-smoothstep(.06,.12,abs(a.x-b.x));
  let k=mix(step(lo,hi),hi/max(.00001,lo+hi),same);
  let v=mix(a,b,k);
  let after=mix(floorField[1u+ROCK_LANES+i].xyz,floorField[2u+ROCK_LANES+i].xyz,f);
  let n=normalize(vec3f(v.z,sqrt(max(.01,1.-v.z*v.z-v.w*v.w)),v.w));
  return RockHit(v.x,lo+hi,n,after.x,after.y,after.z);
}
fn rockCell(i:u32,j:u32)->f32 {
  let k=ROCK_GRID*j+i;
  return floorField[1u+2u*ROCK_LANES+k/4u][k%4u];
}
// Height of the rock at (x, z-y), as in terrain.ts. A quadratic spline over
// nine cells: its slope has no steps, so close water shows no flat facets.
fn rockTop(x:f32,d:f32)->f32 {
  let q=(vec2f(x,d)-vec2f(-5.,-7.))*20.;
  if(any(q<vec2f(1.))||any(q>=vec2f(f32(ROCK_GRID)-2.))){return -1.;}
  let c=floor(q+.5);
  let f=q-c;
  let wx=vec3f(.5*(.5-f.x)*(.5-f.x),.75-f.x*f.x,.5*(.5+f.x)*(.5+f.x));
  let wy=vec3f(.5*(.5-f.y)*(.5-f.y),.75-f.y*f.y,.5*(.5+f.y)*(.5+f.y));
  let i=u32(c.x)-1u;
  let j=u32(c.y)-1u;
  var top=0.;
  for(var v=0u;v<3u;v++){
    top+=wy[v]*dot(wx,vec3f(rockCell(i,j+v),rockCell(i+1u,j+v),rockCell(i+2u,j+v)));
  }
  return top;
}
fn rockSlope(x:f32,d:f32)->vec3f {
  let r=.06;
  let nx=(rockTop(x-r,d)-rockTop(x+r,d))/(2.*r);
  let nz=(rockTop(x,d-r)-rockTop(x,d+r))/(2.*r);
  return normalize(vec3f(nx,max(.08,1.-nz),nz));
}

// Lift the sheet onto the rock along (0,1,1), which keeps z-y. Past the
// contact it also slides outward, so it runs off the foot into the pool.
fn rockDrape(p:vec3f,x:f32,fall:f32,layer:f32)->vec3f {
  if(fall<.18){return p;}
  let hit=rockHit(x);
  if(hit.cover<=0.){return p;}
  let amount=min(1.,rockAmount());
  let past=sat((fall-hit.t)/max(.02,1.-hit.t));
  var q=p;
  q.z+=hit.run*amount*past*past;
  // Past the foot the end dips under the pool, so no edge shows above it.
  let top=rockTop(q.x,q.z-q.y);
  let rise=top+mix(-.1,.04+.03*layer,smoothstep(0.,.1,top))-q.y;
  // Water beside a wall, or beside the lanes that land, keeps its own path.
  let carried=amount*hit.carry*smoothstep(0.,.5,hit.cover)*smoothstep(-.3,-.05,rise);
  return q+vec3f(0.,1.,1.)*carried*.5*(rise+sqrt(rise*rise+.0036));
}

// How close this fragment lies to the rock, 0 to 1.
fn rockNear(p:vec3f)->f32 {
  return 1.-smoothstep(.09,.2,p.y-rockTop(p.x,p.z-p.y));
}
// Light the draped sheet by the rounded rock instead of its own triangles.
fn rockNormal(r:Ribbon,own:vec3f)->vec3f {
  if(r.source.x>.5||r.coords.z<.18){return own;}
  let cover=rockHit(r.coords.x).cover;
  if(cover<=0.){return own;}
  let near=rockNear(r.world)*min(1.,rockAmount())*smoothstep(0.,.5,cover);
  if(near<=0.){return own;}
  let flat=own*inverseSqrt(max(1e-16,dot(own,own)));
  let round=rockSlope(r.world.x,r.world.z-r.world.y);
  return mix(select(-flat,flat,dot(flat,round)>0.),round,near);
}

// The white burst at the contact, how much of the sheet is left below it, and
// how much of the pool's foam reaches it.
fn rockTear(r:Ribbon,strands:f32,front:f32,clump:f32)->vec3f {
  let t=r.coords.z;
  if(r.source.x>.5||t<.18){return vec3f(0.,1.,1.);}
  let hit=rockHit(r.coords.x);
  let past=t-hit.t+.03*(front-.5)+.016*(strands-.5);
  let hold=hit.cover*min(1.,rockAmount());
  let burst=hold*smoothstep(-.03,.004,past)*(1.-smoothstep(.02,.13,past));
  let threads=smoothstep(.25,.75,.46*strands+.3*front+.24*clump);
  // Only the front of the water volume lies on the rock. Its back would cut
  // through it in patches.
  let back=r.layer<.5&&r.feed<-.999;
  let left=select((.36+.6*threads)*select(1.,.4*(1.-smoothstep(.02,.06,past)),r.layer>.5),0.,back);
  let dry=hold*smoothstep(0.,.06,past)*smoothstep(-.02,.16,r.world.y-poolStage());
  // What ends on a shelf soaks away instead of stopping at an edge.
  let soak=hit.shelf*hold*smoothstep(.5,.97,past/max(.02,1.-hit.t)+.3*(threads-.5))*smoothstep(.03,.12,r.world.y-poolStage());
  return vec3f(burst,(1.-soak)*mix(1.,left,hold*smoothstep(0.,select(.06,.012,back),past)),1.-dry);
}

fn rockTakes(x:f32,family:f32,haze:bool)->bool {
  return hash(family+79.)<rockHit(x).cover*min(1.,rockAmount())*select(1.,.6,haze);
}
// Falling drops end where the sheet lands.
fn rockCatch(x:f32,t:f32)->f32 {
  let hit=rockHit(x);
  return min(1.,rockAmount())*hit.cover*smoothstep(hit.t-.04,hit.t,t);
}

// One member of a family of droplets, thrown off the rock instead of the pool.
fn rockBurst(n:u32,x:f32,r:vec4f,seed:vec4f,shift:f32,haze:bool,radiusIn:f32,budget:f32)->RockThrow {
  let hit=rockHit(x);
  let s=stream(0u);
  let family=f32(n/4u)*3.713;
  let force=sqrt(max(1.,rockAmount()));
  let period=select(.3+.5*seed.y,.8+.5*seed.y,haze);
  let cycles=g.cascadePhase.y+shift/g.physics.z;
  let t=fract(hash(family+66.)+.102*r.y+cycles/period);
  let released=hit.t+t*period;
  let pulse=flowPulse(g.cascadePhase.x+shift-released*g.physics.z);
  let flow=sqrt(runoffFlow(hit.t)*pulse/10.5);
  let h=hit.t*hit.t;
  let span=s.y*g.cascade.y*mix(.13+.87*flow,1.,g.ice.x)*(.94+g.cascadePhase.w*h);
  let reach=(1.48+.75*flow)*g.impactAxis.w;
  var p=vec3f(s.x+span*x+(.19+.38*g.jetFlight.x)*h,s.z*(1.-h),s.w+hit.t*reach);
  var alpha=g.fx.z*min(1.,flow)*pulse*(1.-g.ice.x);
  if(g.fallShape.x>0.){
    p=siteFlight(sculptFall(p,s,x,hit.t,span),x,hit.t,flow);
    alpha*=ribbonCoverage(x,hit.t,seed.xyz);
  }
  p+=vec3f(0.,1.,1.)*(rockTop(p.x,p.z-p.y)-p.y);
  let strength=.57+.79*seed.x;
  if(haze){
    let rise=t*(2.-t);
    let push=(.16+.5*seed.y+.3*r.y)*rise*force;
    let size=.62*(.2+.54*t)*(.71+.53*r.w)*(.94+.06*budget)*hit.t*
      vec2f(.77+.24*g.plunging.y,.71+.41*seed.y);
    p+=hit.n*(.05+push)+vec3f((r.x-.5)*.5*rise+g.jetFlight.x*.8*t*t,.3*rise*r.w-.25*t*t,.1*rise);
    let billow=noise(vec2f(p.x*1.54-.46*t*period*g.jetFlight.x,1.9*p.y-1.3*cycles));
    alpha*=.8*.062*budget*g.optics.w*g.rebound.w*sin(PI*t)*strength*max(.14,.56+.83*(billow-.5))*force;
    return RockThrow(p,vec3f(0.),size,radiusIn,0.,2.*PI*seed.z+1.23*t*g.jetSpray.x,SPRAY_HAZE,alpha,t,period);
  }
  // Lose most of the speed into the rock, keep the rest along the face and
  // spread it into a fan. The bead then falls past the point it left.
  var radius=radiusIn*(1.3+2.4*r.w*r.w*r.w);
  p+=hit.n*.04+.07*(r.xyz-.5);
  let arriving=vec3f(0.,-2.*s.z*hit.t,reach)/max(.16,g.physics.z);
  let into=max(0.,-dot(arriving,hit.n));
  let along=arriving+into*hit.n;
  let down=normalize(along+vec3f(0.,-.001,.001));
  let across=normalize(cross(hit.n,down));
  let turn=2.*PI*seed.z+.61*(r.x-.5);
  let lift=(.14+.42*seed.y*seed.y+.12*r.y)*into*force;
  let fan=(.08+.24*r.w)*length(arriving);
  let launch=g.rebound.x*(hit.n*lift+across*cos(turn)*fan+down*(.1+.6*sin(turn))*fan)
    +vec3f(0.,.35*lift+.4*r.y,.4*lift);
  let fine=n%4u==1u||n%4u==2u;
  let bead=flyBead(DetachedBead(p,launch),t*period*g.physics.z,vec3f(g.physics.y,0.,0.),
    select(beadDrag(radius),3.4,fine));
  p=bead.p;
  p+=vec3f(0.,1.,1.)*max(0.,rockTop(p.x,p.z-p.y)+.01-p.y);
  alpha*=1.26*smoothstep(0.,.05,t)*(1.-smoothstep(.55,1.,t))*smoothstep(0.,.09,g.rebound.x)
    *smoothstep(0.,.06,p.y-poolStage());
  if(!fine){
    // Threads of torn water, drawn out along their flight.
    radius=(.003+.006*r.w*r.w)*(1.-.4*t);
    return RockThrow(p,bead.velocity,vec2f(radius),radius,.011*length(bead.velocity),0.,SPRAY_BEAD,1.7*alpha,t,period);
  }
  // The white skirt. Air stops these fine drops soon after launch.
  let away=g.vp*vec4f(bead.velocity,0.);
  let spin=-atan2(away.x*g.screen.x/g.screen.y,away.y+.00001)+radians(g.flags.y)+g.lens.w*PI;
  let size=(.035+.05*r.w)*(1.+3.4*sqrt(t))*sqrt(flow)*vec2f(1.,1.15+.16*min(5.,length(bead.velocity)));
  alpha*=.24*sqrt(budget)*g.optics.w*g.rebound.w*strength*(1.-t)*(1.-t);
  return RockThrow(p,bead.velocity,size,radius,0.,spin,SPRAY_HAZE,alpha,t,period);
}
`;var Ct=`// All five molded sections share the normal 576-cell solid instance.
// This keeps the duck, its mirror image and its reflection probe in sync.
fn rubberDuckVS(id:u32, center:vec4f, yaw:mat3x3f, pitch:f32, divisions:u32, speed:f32)->Solid {
  let tile=divisions*divisions;
  let cell=id/6u/tile;
  let local=id/6u%tile;
  let sub=(vec2f(f32(local%divisions),f32(local/divisions))+corner(id))/f32(divisions);
  var size=vec2u(18u,12u);
  var start=0u;
  var part=0.;
  if(cell>=216u){size=vec2u(18u,10u);start=216u;part=1.;}
  if(cell>=396u){size=vec2u(12u,6u);start=396u;part=2.;}
  if(cell>=468u){size=vec2u(9u,6u);start=468u;part=3.;}
  if(cell>=522u){start=522u;part=4.;}
  let index=cell-start;
  let st=(vec2f(vec2u(index%size.x,index/size.x))+sub)/vec2f(size);
  let lat=st.y*PI;
  let lon=st.x*2.*PI;
  let sphere=vec3f(sin(lat)*sin(lon),cos(lat),sin(lat)*cos(lon));
  // Flatten the belly a little and sweep the stern into a raised tail.
  var pos=sphere*vec3f(.69,.5,.9);
  var n=sphere/vec3f(.69,.5,.9);
  if(part==0.){
    let tail=sat((-pos.z-.38)/.52);
    let lift=tail*tail*tail;
    let pinch=1.-.58*lift;
    let d=-3.*tail*tail/.52;
    n.x/=pinch;
    n.z-=d*(n.y*.32-.58*pos.x*n.x);
    pos.x*=pinch;
    pos.y+=.32*lift;
  }else if(part==1.){
    pos=vec3f(0.,.619,.344)+sphere*vec3f(.535,.53,.519);
    n=sphere/vec3f(.535,.53,.519);
  }else if(part==2.){
    pos=vec3f(0.,.514,.873)+sphere*vec3f(.31,.116,.238);
    n=sphere/vec3f(.31,.116,.238);
    n.x-=n.y*1.1*pos.x;
    n.z-=n.y*.12;
    pos.y+=.55*pos.x*pos.x+.12*(pos.z-.873);
  }else{
    let side=select(-1.,1.,part==4.);
    let wing=vec3f(.187,.227,.497);
    pos=sphere*wing;
    n=sphere/wing;
    n.z+=n.y*.22-n.x*side*.18;
    pos.y+=.049-.22*pos.z;
    pos.x+=side*(.537+.18*pos.z);
    pos.z-=.142;
  }
  let c=cos(pitch);
  let s=sin(pitch);
  let turn=yaw*mat3x3f(vec3f(1.,0.,0.),vec3f(0.,c,-s),vec3f(0.,s,c));
  let p=warp(center.xyz+turn*pos*center.w);
  return Solid(clip(p),p,normalize(turn*n),pos,13.,vec3f(part,0.,0.),speed);
}

fn duckColor(v:Solid,view:vec3f,px:f32)->vec3f {
  let q=v.local;
  let part=v.stoneTint.x;
  let n=normalize(v.n);
  var base=vec3f(1.,.61,.008);
  var rough=.29;
  var ao=1.;
  let aa=clamp(px*.35,.002,.055);
  if(part==0.){
    ao=.62+.38*smoothstep(.50,.74,length(q-vec3f(0.,.619,.344)));
    ao*=.68+.32*smoothstep(.81,1.26,length((q-vec3f(sign(q.x)*.537,.049,-.142))/vec3f(.187,.227,.497)));
  }else if(part==1.){
    ao=.64+.36*smoothstep(.20,.446,q.y);
    let eye=vec2f(abs(q.x)-.364,q.y-.718);
    let iris=1.-smoothstep(.063-aa,.063+aa,length(eye*vec2f(1.35,1.))+.8*max(0.,.52-q.z));
    let glint=1.-smoothstep(.014-aa*.48,.014+aa*.48,length(eye-vec2f(-.012,.023)));
    base=mix(base,vec3f(.004,.003,.002)+glint*vec3f(1.5),iris);
    rough=mix(rough,.13,iris);
    let blush=max(0.,1.-length((eye-vec2f(.066,-.111))*vec2f(10.,15.)));
    base=mix(base,vec3f(1.,.19,.042),.45*blush*blush);
  }else if(part==2.){
    let smile=q.y-.49-.55*q.x*q.x-.12*(q.z-.873);
    let holes=length(vec2f(abs(q.x)-.09,(q.z-.97)*.60));
    let gap=1.-smoothstep(.008-aa,.016+aa,abs(smile));
    let nostril=(1.-smoothstep(.009-aa,.015+aa,holes))*smoothstep(.56,.61,q.y);
    base=mix(vec3f(1.,.137,.009),vec3f(.23,.018,.005),max(gap,nostril));
    rough=.23;
  }else{
    let curve=q.y+.22*q.z+.52*(q.z+.22)*(q.z+.22);
    let feathers=min(abs(curve-.064),abs(curve-.142));
    let groove=(1.-smoothstep(.003,.014+aa,feathers))*(1.-smoothstep(-.16,.15,q.z));
    base=mix(vec3f(1.,.53,.005),vec3f(.82,.32,.012),groove);
  }
  let l=shadow(v.p+n*.008);
  let spec=ggx(n,view,rough,.042);
  let reflected=environment(reflect(-view,n),rough);
  let fill=skyTint()*(.35+.19*n.y)+vec3f(.095,.075,.048);
  let lit=base*ao*(fill+lightColor()*sat(dot(n,g.sun.xyz))*.325*l);
  return lit+lightColor()*spec*.65*l+reflected*schlick(.034,sat(dot(n,view)))+fireLight(v.p,n,view,base,rough);
}
`;var Rt=`// Local axes are transverse X and forward Y. Keep the unshaped path
// identical for existing scenes. See shapeAt and dropSample in sim/drop-profile.
fn dropAxes(strain:f32, seed:f32)->vec2f {
  var scale=(1.+strain)*g.dropShape.x;
  if(g.dropWave.x>0.) {
    scale*=1.+g.dropWave.x*sin(g.eye.w*g.dropWave.y+6.28318530718*seed);
  }
  // x*x*y = 1 for the reference ellipsoid before the optical contour.
  return vec2f(inverseSqrt(scale),scale);
}
fn shapeAt(y:f32)->vec2f {
  let y2=y*y;
  let rr=max(0.,1.-y2);
  let taper=1.-.9*max(0.,-y*g.dropShape.y);
  let waist=1.-g.dropShape.z*rr*rr*rr*rr;
  return vec2f(.4*g.dropShape.w*y2,waist*taper);
}
fn dropUV(uv:vec2f)->vec2f {
  let profile=shapeAt(uv.y);
  return vec2f((uv.x-profile.x)/profile.y,uv.y);
}
// Gradient of the contour in object space. Keep the inner highlights
// aligned to the actual waist and bend, not a circle inside the silhouette.
fn dropNormal(uv:vec2f)->vec2f {
  if(all(g.dropShape.yzw==vec3f(0.))) { return uv; }
  let profile=shapeAt(uv.y);
  let derivative=(shapeAt(uv.y+.001)-shapeAt(uv.y-.001))*500.;
  let dx=uv.x/profile.y;
  return vec2f(dx,uv.y-dx*(derivative.x+uv.x*derivative.y));
}
`;var At=`// Eight tapered trunk segments and 84 independent branch ribbons per tree.
// The same rooted patch and growth function are used in the mirror pass.
@vertex fn pineVS(@builtin(vertex_index) id:u32,@builtin(instance_index) idx:u32)->Flora{
  let reserved=min(16u,u32(g.needles.w));
  let site=reserved+(idx+u32(g.needles.z))%max(1u,16u-reserved);
  let root=g.roots[min(15u,site)].xyz;
  let seed=47.06*f32(site)+54.9;
  let h=g.fir.x*(1.+.58*(hash(seed)-.5)*g.needles.y);
  let trunk=id<384u;
  let cell=id/6u;
  let offset=corner(id);
  let branch=f32((cell-64u)/8u);
  let k=seed+branch*5.387;
  let r=hash(k);
  var uv=(vec2f(f32(cell%8u),f32(cell/8u))+offset)/8.;
  var local=vec3f(0.);
  var level=uv.y;
  var stain=vec3f(0.,level,hash(seed));
  let time=g.eye.w;
  if(trunk){
    let a=uv.x*2.*PI;
    let radius=h*(.017*(1.-.97*level)+.012*exp(-14.*level));
    local=vec3f(cos(a)*radius,level*h,sin(a)*radius);
  }else{
    if(branch>=g.cone.z){return Flora(vec4f(2.,2.,2.,1.),root,uv,stain);}
    let u=(f32(cell%2u)+offset.x)-1.;
    let t=(f32(cell%8u/2u)+offset.y)*.25;
    uv=vec2f(u,t);
    level=mix(g.cone.w,.986,(branch+.29*r)/g.cone.z);
    let a=seed+branch*2.399963+.27*(r-.5);
    let axis=vec3f(cos(a),0.,sin(a));
    let side=vec3f(-axis.z,0.,axis.x);
    let reach=h*g.fir.y*(.009+.251*pow(1.-level,.79))*(1.+g.needles.y*(r-.5)*.59);
    let spread=reach*(.17+.28*sin(PI*t))*(1.-.91*t*t);
    let sag=g.fir.z*(.13+.18*r)*(t+.58*sin(t*PI));
    local=axis*(t*reach)+side*(u*spread);
    local.y=level*h+reach*(.18*t*t+.17*level*t-sag)-abs(u)*spread*.58;
    local.y+=g.cone.x*g.forest.w*reach*.032*t*t*sin(2.7*time+2.7*a);
    stain=vec3f(1.,level,r);
  }
  let sway=g.cone.x*g.forest.w*level*level*h*.027;
  local.x+=sway*(sin(1.51*time+root.z)+.42*sin(time*.78+seed));
  local.z+=sway*.54*cos(time+root.x);
  local+=fanVelocity(root+local)*g.cone.x*level*level*.028;
  let p=warp(root+local*plantProgress(root,seed));
  return Flora(clip(p),p,uv,stain);
}
@fragment fn pineFS(v:Flora)->ZonePixel{
  let normal=normalize(cross(dpdx(v.p),dpdy(v.p))+vec3f(1e-10));
  let view=normalize(g.eye.xyz-v.p);
  let n=select(-normal,normal,dot(view,normal)>0.);
  let t=v.uv.y;
  let edge=abs(v.uv.x);
  let tassel=(t+.11*edge+.067*v.info.z)*19.;
  let needles=1.-smoothstep(.16,.96,fwidth(tassel)*g.sampling.x);
  let pattern=noise(v.uv*vec2f(12.,31.)+v.info.z*87.);
  let cut=sat(.62*pattern+.38*abs(sin(tassel*PI)));
  var base=vec3f(.081,.039,.016)*(.61+.67*noise(v.uv*vec2f(76.,23.)));
  var soft=0.;
  if(v.info.x>.5){
    if(edge>1.-g.needles.x*(.17+needles*(.73-cut))-.3*t*t){discard;}
    let snow=noise(v.p.xz*3.4+v.info.y*22.)*.41+.36*pattern+.27*(1.-edge);
    let dust=smoothstep(.86,1.17,snow+.91*g.fir.w)*min(1.,g.fir.w*4.);
    let light=.37+.39*v.info.y+.46*t+.23*pattern+.24*v.info.z;
    base=mix(vec3f(.077,.134,.013),vec3f(.009,.076,.073),g.cone.y)*light;
    base*=.54+.65*cut+.27*t;
    base=mix(base,vec3f(.87,.91,.96)*(.42+.52*cut),dust);
    soft=(1.-dust)*.26;
  }
  let l=shadow(v.p+n*.019);
  let light=skyTint()*(.34+.17*n.y)+lightColor()*l*(.61*sat(dot(n,g.sun.xyz))+soft*sat(dot(-n,g.sun.xyz)));
  let lit=gradeTarget(base*light,g.plantGrade)+rig(v.p,n,view,base,.74)+fireLight(v.p,n,view,base,.62);
  return gradeSample(vec4f(atmospheric(v.p,lit),95.),
    Z_PLANTS,v.p.y,gradeRain(v.p.y),0.,v.pos.xy);
}
`;var It=`// Parameter patches use terrain samples gathered after the scan collision pass.
// Stalks, fronds and caps share the same tessellation and lighting pass.
struct Flora {
 @builtin(position) pos:vec4f,
 @location(0) p:vec3f,
 @location(1) uv:vec2f,
 @location(2) info:vec3f,
}
fn pigment(h:f32)->vec3f{return .52+.48*cos(h+vec3f(0.,-2.0944,2.0944));}
fn species(r:f32)->u32{return select(u32(g.caps.x),1u+u32(floor(6.*r)),g.caps.x==7.);}
@vertex fn floraVS(@builtin(vertex_index) id:u32,@builtin(instance_index) idx:u32)->Flora{
 let uv=(vec2f(f32(id/6u%10u),f32(id/60u))+corner(id))/vec2f(10.,20.);
 let t=uv.y;
 let a=2.*PI*uv.x;
 let ring=vec3f(cos(a),0.,sin(a));
 let pieces=1u+u32(g.crown.x);
 let palmCount=u32(g.wild.x)*pieces;
 let stem=idx%pieces;
 let palm=idx<palmCount;
 let j=select(idx-palmCount,idx/pieces,palm);
 let seed=13.71*f32(j)+.7;
 let r=hash(seed);
 let root=g.roots[select(16u+j%16u,j,palm)];
 let time=g.eye.w*select(1.,g.frond.w,palm);
 var p=root.xyz;
 var kind=0.;
 let gust=(sin(time*1.85+seed)+.47*sin(4.3*time+p.z))*g.forest.w*g.frond.z;
 if(palm){
  let h=(2.8+1.7*r)*g.wild.y;
  let v=select(1.,t,stem==0u);
  p+=vec3f(-root.w*h*g.wild.z*(v-.65*g.trunk.z*v*(1.-v))+.07*gust*v*v,h*v,.31*sin(4.*v+seed)*v);
  if(stem==0u){
   p+=ring*g.trunk.x*(.146*(1.-g.trunk.y*t)+.084*exp(-12.*t))*(1.+.054*g.trunk.w*sin(t*105.));
  }else{
   kind=1.;
   let angle=seed+f32(stem)*2.39996+g.leafColor.w;
   let axis=vec3f(cos(angle),0.,sin(angle));
   let side=vec3f(-axis.z,0.,axis.x);
   let arch=f32(stem)/g.crown.x;
   let u=uv.x*2.-1.;
   let reach=g.crown.y*g.wild.y*(1.18+.43*hash(angle)+.83*arch);
   let leaf=g.crown.z*sin(PI*t)*(.32+.14*arch);
   p+=axis*t*reach+side*u*leaf;
   p.y+=g.wild.y*(t*(1.95-.67*arch)-g.crown.w*t*t*(.96+1.48*arch))-.48*abs(u)*leaf;
   p+=vec3f(.14*gust,.1*sin(angle+time*3.)*g.forest.w*g.frond.z,.084*gust)*t*t;
  }
 }else{
  let scale=(.52+.84*r)*g.alien.y;
  let offset=hash(seed+7.)*6.28;
  p+=.064*floor(f32(j)/16.)*vec3f(cos(offset),0.,sin(offset));
  if(f32(j)<g.alien.x){
   kind=2.;
   let v=sat((t-.55)/.45);
   let cap=smoothstep(.55,.70,t);
   let typeId=species(r);
   let u=sat((t-.70)/.3);
   let edge=cos(u*PI*.5);
   var width=.39*edge;
   var rise=.24*sin(u*PI*.5);
   var stalk=.61;
   var girth=.048;
   switch typeId {
    case 1u:{width=.38*edge; rise=.19*sin(u*PI*.5)+.038*pow(u,5.); girth=.046+.04*exp(-abs(t-.45)*96.);}
    case 2u:{width=.176*pow(max(0.,1.-u),.65);rise=.36*u+.062*pow(u,6.);girth=.022;stalk=.68;}
    case 3u:{width=.47*edge;rise=.31*sin(u*PI*.5);girth=.08+.055*exp(-8.*t);}
    case 4u:{width=.48*(1.-u);rise=.21*cap-.21*u+.056*cos(a*6.+seed)*(1.-u);girth=.07;stalk=.45;}
    case 5u:{width=.235*edge;rise=.42*sin(u*PI*.5);girth=.032;stalk=.46;}
    case 6u:{width=.36*edge;rise=.13*sin(u*PI);stalk=.41;girth=.038;}
    default:{}
   }
   let wave=sin(a*5.+seed+time*1.34);
   let radius=mix(girth*(1.23-.35*t),width*g.caps.y,cap);
   p+=scale*(ring*radius*(1.+.047*sin(a*5.+seed))+vec3f(.096*sin(3.*min(.55,t)+seed)*min(.55,t),stalk*g.caps.z*min(1.,t/.55)+.07*cap+rise+.043*g.mycelium.y*wave*width*cap,0.));
  }else{
   kind=3.;
   let phase=seed+5.*t+time*1.1;
   let bulb=smoothstep(.76,.94,t)*(1.-smoothstep(.94,1.,t));
   p+=scale*(ring*(.046-.027*t+.111*bulb)+vec3f(.39*t*sin(phase),t*(1.32+r),.42*t*cos(phase)));
  }
 }
 p+=fanVelocity(p)*.028*t*select(.38,1.,kind==1.);
 p=warp(root.xyz+(p-root.xyz)*plantProgress(root.xyz,seed));
 return Flora(clip(p),p,uv,vec3f(kind,r,seed));
}
@fragment fn floraFS(v:Flora)->ZonePixel{
 let view=normalize(g.eye.xyz-v.p);
 let geom=cross(dpdx(v.p),dpdy(v.p));
 let normal=normalize(geom+vec3f(1e-10));
 let n=normal*select(-1.,1.,dot(normal,view)>0.);
 let t=v.uv.y;
 let x=abs(v.uv.x*2.-1.);
 let phase=(t-.094*x)*g.frond.y+x*.11*sin(t*63.);
 let ribPitch=fwidth(phase)*g.sampling.x;
 let bladePitch=max(.0001,fwidth(v.uv.x)*2.*g.sampling.x);
 let ribVisibility=1.-smoothstep(.13,.76,ribPitch);
 let kind=v.info.x;
 let fine=noise(v.uv*vec2f(57.,143.));
 let grain=fract(t*36.+fine*.11+.095*sin(v.uv.x*16.));
 var albedo=vec3f(.23,.14,.064)*max(.16,.98+g.trunk.w*(fine*.41+.63*grain-.54));
 var glow=vec3f(0.);
 if(kind==1.){
   let rib=fract(phase);
   if(x>.042 && (rib<(.025+.24*x*x)*ribVisibility*g.frond.x || t<.035)){discard;}
   albedo=mix(vec3f(.016,.094,.008),vec3f(.18,.37,.026),sat(.28*sqrt(t)+.32*v.info.y+.22*fine+.13*ribVisibility*cos(rib*6.28)));
   albedo*=.65+.42*abs(n.y)+.65*exp(-x*64.);
   let tint=g.leafColor.x;
   albedo*=vec3f(1.-.63*tint,1.,max(.1,1.+1.69*tint));
   let dry=smoothstep(1.07-g.leafColor.y*.91,1.18-g.leafColor.y*.63,t+.12*(fine-.5));
   albedo=mix(albedo,vec3f(.38,.174,.023)*(.46+.76*fine),dry);
   glow=albedo*lightColor()*.22*g.leafColor.z*sat(dot(-n,g.sun.xyz));
 }else if(kind>=2.){
   let hue=g.alien.z+.64*(v.info.y-.5)+t*.84;
   let gill=pow(abs(cos(v.uv.x*PI*g.caps.w)),5.);
   let pulse=.79+.21*sin(g.eye.w*1.84*g.mycelium.z+v.info.z);
   let speck=smoothstep(.75,.88,noise(v.uv*vec2f(41.,23.)+v.info.y));
   let cap=smoothstep(.51,.66,t);
   albedo=mix(vec3f(.19,.14,.124),pigment(hue)*.48,cap);
   if(kind==2.){
    let k=species(v.info.y);
    var paint=pigment(hue)*.48;
    let dots=sat(speck*g.mycelium.x);
    switch k {
     case 1u:{paint=mix(vec3f(.71,.43,.17),vec3f(.28,.079,.012),smoothstep(.73,.99,t));}
     case 2u:{paint=mix(vec3f(.22,.085,.014),vec3f(.79,.58,.29),smoothstep(.64,.92,t));}
     case 3u:{paint=mix(vec3f(.68,.023,.009),vec3f(.95,.84,.64),dots);}
     case 4u:{paint=vec3f(.98,.35,.022);}
     case 5u:{paint=vec3f(.66,.61,.56)*(.18+smoothstep(.67,.82,t+.056*gill));}
     case 6u:{paint=vec3f(.34,.076,.44);}
     default:{}
    }
    albedo=mix(vec3f(.62,.48,.34),paint,cap)*(.67+.4*fine+.11*gill)*(1.-.42*smoothstep(.61,.68,t)*(1.-smoothstep(.69,.72,t)));
   }
   let mark=select(.1+.58*gill*(1.-smoothstep(.68,.76,t))+.75*speck*g.mycelium.x+exp(-abs(t-.702)*85.),.15+smoothstep(.79,.91,t)*1.4,kind==3.);
   glow=g.alien.w*pigment(hue+.37)*pow(max(.001,mark),g.living.x)*cap*pulse;
 }
 let light=shadow(v.p+n*.02);
 let lit=albedo*(skyTint()*(.24+.16*n.y)+lightColor()*light*(.34*sat(dot(g.sun.xyz,n))+leafGlint(n,view)))+lightColor()*light*ggx(n,view,.37,.036);
 var surface=lit+glow;
 if(kind<2. && g.neonPalm.x>0.){
   // Blade edges live in leaf UVs. Bark rings live on the trunk, which
   // has a periodic UV seam and needs a view-dependent silhouette instead.
   let width=g.neonPalm.w;
   let edge=exp(-max(0.,(1.-x)/bladePitch-.24*width)/(.57*width));
   let spine=exp(-x/(.72*bladePitch*width));
   let thread=wireStroke(phase,ribPitch,.5*width)*g.neonPalm.z;
   let bark=sat(1.4-3.9*abs(dot(n,view))/width);
   let line=select(bark+.32*thread,edge+.61*spine+.48*thread,kind==1.);
   let ink=mix(phosphor(g.neonPalm.y),phosphor(g.neonHue.y),sat(edge));
   surface=luminous(surface,ink,.62*sat(line),g.neonPalm.x);
 }
 return gradeSample(vec4f(atmospheric(v.p,gradeTarget(surface,g.plantGrade)+rig(v.p,n,view,albedo,.42)+fireLight(v.p,n,view,albedo,.42)),34.+kind),
   Z_PLANTS,v.p.y,gradeRain(v.p.y),0.,v.pos.xy);
}
@vertex fn sporeVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Particle{
 let k=f32(i)*13.39;
 let t=fract(g.eye.w*(.12+.14*hash(k))+hash(k+.37));
 let p=g.roots[16u+i%16u].xyz+vec3f(sin(k+4.*t)*.52+t*g.physics.y, .42+2.3*t,cos(k+5.*t)*.72);
 return billboard(id,warp(p),vec2f(.014+.017*hash(k+3.)),0.,sin(PI*t),k);
}
@fragment fn sporeFS(p:Particle)->ZonePixel{
 return gradeSample(vec4f(pigment(g.alien.z+sin(p.attrs.z))*g.alien.w*3.4,p.attrs.y*exp(-dot(p.uv,p.uv)*4.)),
   Z_PLANTS,p.world.y,0.,0.,p.pos.xy);
}

// Two swept membranes meet a spindle body. Each trailing lobe scallops
// between finger bones and lags the shoulder through a wingbeat.
@vertex fn batVS(@builtin(vertex_index) id:u32,@builtin(instance_index) bird:u32)->Flora{
 let seed=17.31*f32(bird)+.4;
 let clock=g.eye.w*g.nocturne.x;
 let t=seed+clock*(.48+.54*hash(seed));
 let c=vec3f(-.4+sin(t)*5.8,2.1+hash(seed+2.)*3.2+.51*sin(t*3.+seed),3.2+cos(t)*3.4);
 let forward=normalize(vec3f(5.8*cos(t),1.5*cos(t*3.+seed),-3.4*sin(t)));
 let transverse=normalize(cross(forward,vec3f(0.,1.,0.)));
 let up=cross(transverse,forward);
 let batPart=id/144u;
 let uv=(vec2f(f32(id/6u%12u),f32((id%144u)/72u))+corner(id))/vec2f(12.,2.);
 var offset=vec3f(0.);
 if(batPart<2u){
   let x=uv.x;
   let sign=select(-1.,1.,batPart==1u);
   let flap=sin(clock*(24.+hash(seed)*11.)+seed-1.37*x);
   let span=x*(.87+.13*flap);
   let edge=.12+.28*sin(x*3.5)-.27*x*x;
   let chord=(.51+.13*sin(x*PI)-.21*abs(sin(x*4.*PI)))*sqrt(1.-x);
   offset=sign*transverse*span+up*(.63*flap*x+.17*sin(PI*x)-.06*uv.y)+forward*(edge-uv.y*chord);
 }else{
   let angle=uv.x*2.*PI;
   offset=forward*(uv.y-.5)*.68+(.025+.102*sin(PI*uv.y))*(up*sin(angle)+transverse*cos(angle));
 }
 let pos=warp(c+offset*g.nocturne.y*(.24+.18*hash(seed+5.)));
 return Flora(clip(pos),pos,uv,vec3f(f32(batPart),seed,0.));
}
@fragment fn batFS(v:Flora)->ZonePixel{
 let n=normalize(cross(dpdx(v.p),dpdy(v.p))+vec3f(.0000001));
 let view=normalize(g.eye.xyz-v.p);
 let skin=vec3f(.036,.013,.019)*(.43+.45*abs(sin(PI*4.*v.uv.x)));
 let edge=pow(1.-abs(dot(n,view)),3.);
 let c=skin*(.31+abs(dot(n,g.sun.xyz))*lightColor()*.27)+rig(v.p,n,view,skin,.52)+fireLight(v.p,n,view,skin,.5);
 return gradeSample(vec4f(atmospheric(v.p,c+edge*vec3f(.19,.073,.026)),42.),
   Z_PROPS,v.p.y,0.,0.,v.pos.xy);
}
`;var Dt=`// Piecewise-linear midpoint detail keeps both forks attached, even on
// the same frame as a return stroke. No frame-dependent path jitter.
fn arcNoise(t:f32,id:f32)->f32{
  var x=t*5.;
  var energy=.93;
  var result=0.;
  for(var i=0;i<6;i++){
    let k=id+floor(x)+f32(i)*95.13;
    result+=energy*(mix(hash(k),hash(k+1.),fract(x))-.5);
    x*=2.;energy*=.66;
  }
  return result;
}
fn trunk(t:f32,k:f32)->vec3f{
 var point=vec3f(g.arcs.x+t*(hash(k+11.)-.5)*3.8,t*15.,1.3-t*7.);
 if(g.bolt.x==1.){
   let u=t*g.arcs.y;
   let arc=1.-abs(fract(u)*2.-1.);
   point=vec3f((t-.5)*10.+g.arcs.x,1.2+2.16*arc+.58*sin(u*2.3),2.32+sin(t*6.));
 }else if(g.bolt.x==4.){point=vec3f(22.*t-11.+g.arcs.x,7.2+sin(5.*t+k),-5.);}
 let rough=vec2f(arcNoise(t,k),arcNoise(t,k+28.));
 return point+vec3f(rough.x,rough.y*select(1.4,.44,g.bolt.x==0.),0.)*1.82;
}
fn fork(t:f32,j:f32,k:f32)->vec3f{
 let start=round((.17+.74*hash(k+7.7*j))*192.)/192.;
 let p=trunk(start,k);
 let side=select(-1.,1.,hash(j*4.2)>.5);
 let spread=vec3f(side*(.85+hash(j+k)*2.7),-2.6+hash(k+j*2.)*2.9,hash(j)-.5);
 let foot=vec3f(p.x+spread.x*g.bolt.w,.03,1.2+hash(k+j)*1.6);
 let dest=select(p+spread*g.bolt.w,foot,g.bolt.x==3.&&j<=3.);
 let off=vec3f(arcNoise(t,k+j),arcNoise(t,k+j+11.),0.);
 return mix(p,dest,t)+off*sin(t*PI)*.78;
}
fn arcPosition(t:f32,j:f32)->vec3f{
 let k=17.*g.arcs.w+1.3;
 if(j==0.){return trunk(t,k);}
 if(j<=g.bolt.y){return fork(t,j,k);}
 let parent=1.+floor((j-g.bolt.y-1.)*.5);
 let start=round(192.*(.18+.57*hash(k+j)))/192.;
 let p=fork(start,parent,k);
 return p+vec3f((hash(j*43.)-.5)*2.4*t+.31*arcNoise(t,k+j*16.)*t,-t*.96+.32*arcNoise(t,k+15.*j)*t,0.)*g.bolt.w;
}
@vertex fn boltVS(@builtin(vertex_index) id:u32,@builtin(instance_index) instance:u32)->Particle{
 let u=corner(id);
 let f=(f32(id/6u)+u.y)/192.;
 let j=f32(instance);
 let p=warp(arcPosition(f,j));
 let side=normalize(cross(arcPosition(f+.004,j)-arcPosition(f-.004,j),g.eye.xyz-p));
 let width=select(1.,select(.62,.29,j>g.bolt.y)*(1.-.92*f),instance>0u);
 let minimum=length(g.eye.xyz-p)/g.screen.y;
 let w=max(minimum, .133*width*g.bolt.z);
 let v=p+side*(u.x*2.-1.)*w;
 return Particle(clip(v),v,u*2.-1.,vec3f(j,width,f),0.);
}
@fragment fn boltFS(p:Particle)->ZonePixel{
 let d=abs(p.uv.x);
 let aa=clamp(fwidth(p.uv.x)*g.sampling.x,.012,1.);
 let core=1.-smoothstep(.042,.063+aa*.55,d);
 let corona=exp(-d*4.8);
 let energy=g.flash.x*sqrt(p.attrs.y);
 return gradeSample(vec4f((vec3f(.88,.94,1.)*13.*core+boltTint()*2.04*corona)*energy,1.),
   Z_SKY,p.world.y,0.,0.,p.pos.xy);
}
// Each vent inflates a cap on the displaced interface. Its skirt
// penetrates the surface, and the tip never folds over the pole.
// The vent phase is shared with the actual water impulse and ejecta.
fn bubbleCap(data:vec4f,uv:vec2f)->Particle{
  let small=g.post.w<.5;
  let center=data.xy;
  if(data.z<=0.||!floatingWet(center)){
    return Particle(vec4f(2.,2.,2.,1.),vec3f(0.),vec2f(0.),vec3f(0.,1.,0.),0.);
  }
  let age=data.w;
  let growth=sqrt(age)*smoothstep(.0,.11,age);
  let radius=max(.00001,data.z*growth);
  let strain=bubbleStrain(radius,.13*g.thermal.y);
  let cap=1.-.68*strain;
  let recoil=1.-.34*smoothstep(.934,1.,age);
  let a=uv.x*2.*PI;
  let elevation=uv.y*.5*PI;
  let direction=vec2f(cos(a),sin(a));
  let phase=dot(center,vec2f(1.09,3.6));
  let ripple=sin(a*3.-age*6.+phase)+.5*sin(a*5.+age*8.-phase);
  let width=radius*inverseSqrt(cap)*(1.+.056*strain*ripple);
  let dy=radius*cap*recoil;
  let xz=center+width*cos(elevation)*direction;
  let sampleAt=select(xz,center,small);
  let level=floatingSurface(sampleAt);
  let surface=level.x+dot(xz-sampleAt,level.yz);
  let skirt=min(.019,.25*radius);
  let y=surface+dy*sin(elevation)-skirt*pow(1.-uv.y,3.);
  let normalH=direction*dy*cos(elevation)-width*sin(elevation)*level.yz;
  let n=normalize(vec3f(normalH.x,width*sin(elevation),normalH.y));
  let p=warp(vec3f(xz.x,y,xz.y));
  return Particle(clip(p),p,vec2f(age,uv.y),n,.22*g.thermal.y);
}
@vertex fn bubbleVS(@builtin(vertex_index) id:u32,@builtin(instance_index) instance:u32)->Particle{
  let segments=select(24u,12u,g.post.w<.5);
  let rings=select(10u,6u,g.post.w<.5);
  let uv=(vec2f(f32(id/6u%segments),f32(id/(6u*segments)))+corner(id))/vec2f(f32(segments),f32(rings));
  return bubbleCap(g.vents[instance],uv);
}
@fragment fn bubbleFS(v:Particle)->ZonePixel{
  let n=normalize(v.attrs);
  let view=normalize(g.eye.xyz-v.world);
  let mu=sat(dot(n,view));
  let rim=1.-smoothstep(.025,.22,v.uv.y);
  let clay=finishShare(8.);
  let ior=max(1.001,g.fluid.w);
  let q=(ior-1.)/(ior+1.);
  let glossy=schlick(q*q,mu);
  let rough=mix(.082,.24,clay)+rim*.16;
  let bg=environment(reflect(-view,n),rough);
  let tint=finishTint()*(.44+.35*sat(dot(g.sun.xyz,n)));
  // The upper film drains as it ages. A narrow contact ring shows
  // where the displaced meniscus meets the surrounding liquid.
  let thickness=.11+.39*(1.-v.uv.x)+.16*(1.-v.uv.y);
  let phase=12.56637*thickness*sqrt(max(0.,ior*ior-1.+mu*mu));
  let film=.86+.14*cos(phase/vec3f(.65,.55,.45));
  var c=mix(tint,bg*film,.17+.83*glossy)+lightColor()*ggx(n,view,rough,q*q);
  c=mix(c,tint*(.68+g.air.x)+.28*c,.84*clay);
  c+=rim*(.045+.095*g.fx.y)*mix(vec3f(1.),tint,.5);
  let opacity=mix(sat(.37+.36*glossy+.26*rim+.12*(1.-v.uv.x)),.99,clay);
  return gradeSample(vec4f(c,opacity),Z_SPRAY,v.world.y,1.,v.speed,v.pos.xy);
}
@vertex fn vaporVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Particle{
 let d=g.vents[i/10u];
 if(d.z<=0.||!floatingWet(d.xy)){return Particle(vec4f(2.,2.,2.,1.),vec3f(0.),vec2f(0.),vec3f(0.),0.);}
 let base=floatingSurface(d.xy).x;
 let seed=f32(i)*5.3;
 let t=fract(g.eye.w*(.14+.13*g.thermal.y)+hash(seed));
 let p=vec3f(d.x+t*g.physics.y+sin(t*4.+seed)*.25,base+.07+t*(1.3+hash(seed+1.)*1.6),d.y+cos(5.*t+seed)*.3);
 var steam=billboard(id,warp(p),vec2f(.16+t*.62),1.,g.air.y*g.thermal.x*.18*sat(d.z*11.)*sin(t*PI),seed);
 let tangent=vec3f(g.physics.y+cos(t*4.+seed),1.3+hash(seed+1.)*1.6,-1.5*sin(t*5.+seed));
 steam.speed=length(tangent)*(.14+.13*g.thermal.y);
 return steam;
}
`;var Gt=`// Each branch uses sixteen quads around its bark and a triangle fan
// at each end. Interpolate the local radial vector across the UV seam.
struct LogVertex {
  @builtin(position) position:vec4f,
  @location(0) p:vec3f,
  @location(1) normal:vec3f,
  @location(2) wood:vec3f,
  @location(3) @interpolate(flat) part:vec2f,
}
@vertex fn logVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->LogVertex {
  let cap=id>=96u;
  let uv=corner(id);
  let sector=select(f32(id/6u)+uv.x,f32((id/3u)%16u+min(1u,id%3u)),cap);
  let center=cap&&id%3u==2u;
  let angle=2.*PI*sector/16.;
  let u=select(uv.y,select(0.,1.,id>=144u),cap);
  let radial=vec2f(cos(angle),sin(angle))*select(1.,0.,center);
  let held=i==0u;
  let seed=hash(f32(i)+31.);
  let rotation=f32(i)*2.4;
  let side=vec3f(cos(rotation),0.,sin(rotation));
  let tilt=.14+.28*seed;
  let branch=-side*(.8+.22*seed)+vec3f(.11*sin(rotation),tilt,-.11*cos(rotation));
  let dir=select(branch,vec3f(1.1,select(.51,.06,g.flags.x>0.),.55),held);
  let base=g.pit.xyz+side*(.54+.07*seed)-vec3f(0.,.14,0.);
  let start=select(base,g.stick.xyz,held);
  let right=normalize(cross(dir,vec3f(0.,1.,0.)));
  let up=normalize(cross(right,dir));
  let norm=radial.x*right+radial.y*up;
  let radius=select((.073+.034*seed)*g.fireBed.x,.058,held)*(.89+.19*u)*(.97+.08*cos(angle*5.+seed));
  let p=warp(start+dir*u+norm*radius);
  let n=select(norm,normalize(dir)*(2.*u-1.),cap);
  return LogVertex(clip(p),p,n,vec3f(radial,u),vec2f(f32(i),select(0.,1.,cap)));
}

@fragment fn logFS(v:LogVertex)->ZonePixel {
  let u=v.wood.z;
  let radial=v.wood.xy;
  let held=v.part.x==0.;
  let cap=v.part.y>.5;
  let seed=v.part.x*21.3;
  let uv=radial*vec2f(8.,12.)+u*vec2f(1.2,3.4)+seed;
  let ridges=fbm(uv);
  let grain=fbm(uv*2.83+ridges*1.5);
  let rings=.5+.5*cos(58.*length(radial)+ridges*4.);
  let detail=select(ridges*.56+grain*.44,.34*rings+.66*grain,cap);
  let heat=select(g.smoke.w*(1.-abs(u-.51)*1.59),g.stick.w*(1.-u),held);
  let cracked=abs(noise(uv*1.8+grain*1.4)-.51);
  let seam=1.-smoothstep(.012,.083,cracked);
  let ember=smoothstep(.4,1.,heat+detail*.24);
  let ash=smoothstep(.7,.87,grain)*ember;
  let bark=vec3f(.22,.083,.026)*(.28+detail)*select(1.,1.72,cap);
  let wet=select(g.quench.z,0.,held);
  let albedo=mix(bark,vec3f(.018,.013,.012)*(.41+detail)+ash*.12,max(ember,.86*wet));
  let n=normalize(v.normal+vec3f(grain-.5,detail-.5,ridges-.5)*.59);
  let view=normalize(g.eye.xyz-v.p);
  let coal=glowColor(g.fireLamp.w);
  let emission=coal*ember*ember*(.27+seam*4.7+grain*.45)*g.plume.w*flicker();
  let direct=lightColor()*shadow(v.p+n*.012)*sat(dot(n,g.sun.xyz))*.23;
  let sheen=wet*pow(sat(dot(reflect(-view,n),g.sun.xyz)),24.)*direct;
  let color=albedo*(skyTint()*.21+direct)+sheen+fireLight(v.p,n,view,albedo,.72)+gradeTarget(emission,g.fireGrade);
  return gradeSample(vec4f(atmospheric(v.p,color),43.),
    Z_PROPS,v.p.y,gradeRain(v.p.y),0.,v.position.xy);
}

// Project the eight corners of a wind-sheared volume. Both camera passes
// trace through this same field, including when looking down on the fire.
struct FlameBounds {
  @builtin(position) pos:vec4f,
  @location(0) ndc:vec2f,
  @location(1) @interpolate(flat) base:vec3f,
  @location(2) @interpolate(flat) shape:vec3f,
  @location(3) @interpolate(flat) time:f32,
}
const fireMin=vec3f(-1.6,-.13,-1.6);
const fireMax=vec3f(1.6,1.23,1.6);
@vertex fn flameVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->FlameBounds {
  let held=i==1u;
  let h=select(g.fire.y*max(.03,g.smoke.w),g.stick.w*.48,held);
  let r=select(g.combustion.x*sqrt(max(.03,g.smoke.w)),.13*g.stick.w,held);
  let base=warp(select(g.pit.xyz,g.stick.xyz,held));
  let lean=fireBend(h);
  var lo=vec2f(1.);
  var hi=vec2f(-1.);
  for(var k=0u;k<8u;k++){
    let q=mix(fireMin,fireMax,vec3f(f32(k&1u),f32((k>>1u)&1u),f32(k>>2u)));
    let p=clip(base+vec3f(q.x*r+q.y*lean,q.y*h,q.z*r));
    if(p.w<=.07){lo=vec2f(-1.);hi=vec2f(1.);break;}
    lo=min(lo,p.xy/p.w);
    hi=max(hi,p.xy/p.w);
  }
  let ndc=clamp(mix(lo,hi,corner(id)),vec2f(-1.),vec2f(1.));
  return FlameBounds(vec4f(ndc,.5,1.),ndc,base,vec3f(r,h,lean),select(g.gasPhase.x,g.gasPhase.w,held));
}

// Trilinear value noise using adjacent, offset slices of the grain texture.
fn combustionNoise(p:vec3f)->f32 {
  let i=floor(p);
  let f=fract(p);
  let w=f*f*(3.-2.*f);
  let stepZ=vec2f(37.,157.);
  let q=i.xy+w.xy+stepZ*i.z+.5;
  return mix(noise(q),noise(q+stepZ),w.z);
}
fn fireLocal(d:vec3f,shape:vec3f)->vec3f {
  let y=d.y/shape.y;
  return vec3f((d.x-y*shape.z)/shape.x,y,d.z/shape.x);
}
struct FlameSample {
  @location(0) light:vec4f,
  @builtin(frag_depth) depth:f32,
  @location(1) dry:vec4f,
  @location(2) wet:vec4f,
  @location(3) matte:vec4f,
}
@fragment fn flameFS(v:FlameBounds)->FlameSample {
  let reflectY=vec3f(1.,1.-2.*g.detail.z,1.);
  let camera=scenePoint(g.eye.xyz);
  let wp=g.inv*vec4f(v.ndc,.98,1.);
  let rayDir=normalize(wp.xyz/wp.w-g.eye.xyz)*reflectY;
  let o=fireLocal(camera-v.base,v.shape);
  let d=fireLocal(rayDir,v.shape);
  let inv=1./select(d,vec3f(1e-7),abs(d)<vec3f(1e-7));
  let a=(fireMin-o)*inv;
  let b=(fireMax-o)*inv;
  let near=min(a,b);
  let far=max(a,b);
  let entry=max(.071,max(near.x,max(near.y,near.z)));
  let exit=min(far.x,min(far.y,far.z));
  if(exit<=entry){discard;}

  let burn=flicker();
  let clock=v.time;
  let curl=g.combustion.z;
  let blue=smoothstep(1.,6.,g.fireHeat.z);
  let steps=16+i32(g.post.w)*10;
  let stride=(exit-entry)/f32(steps);
  let opticalStep=g.combustion.w*stride/v.shape.x;
  let jitter=.31+.38*noise(v.pos.xy);
  var radiance=vec3f(0.);
  var trans=1.;
  var first=exit;
  for(var j=0;j<steps;j++){
    let distance=entry+stride*(f32(j)+jitter);
    let q=o+d*distance;
    let y=max(0.,q.y);
    let drift=vec2f(sin(7.5*y-3.31*clock),cos(8.3*y-2.6*clock));
    let offset=q.xz-drift*(.027+.134*y)*curl;
    if(dot(offset,offset)>2.45){continue;}
    // Trace back along a helix. Rotation preserves the cross-sectional
    // area and leaves the fuel pockets anchored to the logs.
    let twist=g.fireFlow.y*y;
    let sc=vec2f(sin(twist),cos(twist));
    let radial=vec2f(dot(offset,sc.yx),dot(offset,vec2f(-sc.x,sc.y)));
    // The base has four fuel pockets. As the gas rises the pockets
    // converge and entrain cooler air. All octaves advect upward.
    let lift=(3.7*y-clock*2.15)*g.fireFlow.z;
    let coarse=combustionNoise(vec3f(radial*2.45*g.fireFlow.z,lift));
    let delta=vec2f(coarse-.5,sin(lift+coarse*4.)*.32)*curl;
    let flow=vec3f(radial*5.4*g.fireFlow.z+delta,1.58*lift+coarse);
    let eddy=combustionNoise(flow);
    let fine=combustionNoise(2.17*flow.yzx+.67*eddy);
    let turbulence=(coarse-.5)*.62+g.fireFlow.w*((eddy-.5)*.35+(fine-.5)*.16);
    let center=radial+delta*.29;
    // An endpoint-preserving quadratic changes taper without moving
    // either the fuel bed or the reference height of the crown.
    let taper=y+(g.fireBed.z-1.)*y*max(0.,1.-y);
    let s=g.fireBed.y*(1.-.6*taper);
    let heart=.58*burn-.54*taper-length(center);
    let left=.43-.54*taper-length(center-vec2f(-.57,.14)*s);
    let right=.39-.48*taper-length(center-vec2f(.55,.22)*s);
    let back=.36-.54*taper-length(center-vec2f(.06,-.59)*s);
    let margin=max(max(left,right),max(heart,back));
    let front=margin+turbulence*(.22+.78*curl);
    let gate=smoothstep(-.13,.025,q.y)*(1.-smoothstep(1.,1.22,y))*(1.-smoothstep(1.26,1.58,length(q.xz)));
    let flame=smoothstep(-.08,.17,front/g.fireBed.w)*gate;
    if(flame<.001){continue;}
    if(first==exit){first=distance;}
    let core=smoothstep(.01,.46,front);
    // Relative fourth-power emission keeps the hot core bright while
    // entrainment cools the tips. Wien ratios set chromaticity separately.
    let relative=max(.25,.82+(.18+g.fireHeat.x)*core+.22*(eddy-.5)-g.fireHeat.y*y);
    let square=relative*relative;
    let source=glowColor(g.fire.z*relative)*(.45+1.95*square*square)*burn;
    // A cleaner burn extends the blue reaction zone up the front and
    // reduces the contribution of glowing soot inside the flame.
    let base=exp(-mix(15.,1.35,blue)*y)*smoothstep(-.04,.03,front)*(1.-smoothstep(.03,.19+.4*blue,front));
    let emission=g.fireHeat.w*(source*(1.-.91*blue)+vec3f(.04,.35,1.35)*base*g.fireHeat.z);
    let absorb=1.-exp(-opticalStep*flame*(1.3+1.58*core));
    radiance+=trans*absorb*emission;
    trans*=1.-absorb;
    if(trans<.012){break;}
  }
  if(trans>.995){discard;}
  let pos=clip(camera+first*rayDir);
  let light=vec4f(gradeTarget(radiance/(1.-trans),g.fireGrade),1.-trans);
  let sample=gradeSample(light,Z_PROPS,(camera+first*rayDir).y,0.,0.,v.pos.xy);
  return FlameSample(sample.color,sat(pos.z/max(.0001,pos.w)),sample.dry,sample.wet,sample.matte);
}

@vertex fn plumeVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Particle {
  let k=f32(i)*3.76;
  let sparks=i<200u;
  let steam=i>=264u;
  let r=vec3f(hash(k+.8),hash(k+7.),hash(k+12.));
  let angle=2.*PI*r.x;
  let radial=vec2f(cos(angle),sin(angle));
  let g0=g.physics.x;
  let h=g.fire.y;
  let wind=g.fireFlow.x;
  let seed=hash(k+4.);
  if(sparks){
    // Exact drag trajectory with a constant wind. Choose a lifetime
    // relative to apex time so changing gravity changes the whole arc.
    let drag=g.plume.y;
    let launch=g.plume.x*sqrt(2.*g0*h)*(.51+1.01*r.y);
    let apex=log(1.+drag*launch/g0)/drag;
    let duration=1.64*apex;
    let lane=r.y*7.;
    let i0=min(6u,u32(lane));
    let i1=i0+1u;
    let phase=mix(g.sparkPhase[i0/4u][i0%4u],g.sparkPhase[i1/4u][i1%4u],fract(lane));
    let u=fract(seed+phase);
    let age=u*duration;
    let damp=exp(-drag*age);
    let travel=(1.-damp)/drag;
    let rise=(launch+g0/drag)*travel-g0*age/drag;
    let horizontal=radial*(r.z*g.combustion.x*.94+(.28+1.1*r.z)*travel)+vec2f(wind*(age-travel),0.);
    let pos=g.pit.xyz+vec3f(horizontal.x,.05+rise,horizontal.y);
    // Use the projected travel during the exposure. This follows the
    // viewing direction even in the mirrored pass and with camera roll.
    let lateral=(.28+1.1*r.z)*damp;
    let velocity=vec3f(wind*(1.-damp)+radial.x*lateral,(launch+g0/drag)*damp-g0/drag,radial.y*lateral);
    let tail=velocity*min(age,g.fireTrail.y);
    let p=warp(pos-.5*tail);
    let a=clip(warp(pos));
    let b=clip(warp(pos-tail));
    let scale=vec2f(length(vec3f(g.vp[0].x,g.vp[1].x,g.vp[2].x)),length(vec3f(g.vp[0].y,g.vp[1].y,g.vp[2].y)));
    let streak=(a.xy-b.xy*a.w/max(.07,b.w))/scale;
    let rotation=atan2(-streak.x,streak.y+1e-7)+radians(g.flags.y)+g.lens.w*PI;
    let width=g.fireTrail.x*(.55+.9*r.x);
    let size=vec2f(width,width+.5*min(.65,length(streak)));
    let alpha=g.smoke.w*g.smoke.x*smoothstep(0.,.07,u)*(1.-smoothstep(.44,1.,u))*smoothstep(0.,.04,rise);
    var spark=billboard(id,p,size,2.,alpha,rotation);
    spark.attrs.z=exp(-g.fireTrail.z*age);
    spark.speed=length(velocity);
    return spark;
  }
  if(!steam){
    let speed=.42*g.plume.z*sqrt(g0*h);
    let lifetime=min(4.5,4.8/max(.1,speed))*(.78+r.x*.44);
    let t=fract(seed+g.gasPhase.z/(.78+r.x*.44));
    let rise=speed*lifetime*t/(1.+.65*t);
    let spread=g.fireTrail.w*rise;
    let offset=radial*(.65*g.combustion.x*r.y+.42*spread);
    let swirl=sin(t*7.+k+g.eye.w*.59)*t*.32;
    let seconds=lifetime*t;
    let drift=wind*(seconds-.55*(1.-exp(-seconds/.55)));
    let p=g.pit.xyz+vec3f(offset.x+swirl+drift,.04+rise,offset.y+.26*t*sin(k+t*3.));
    let size=(.12+.88*spread)*(.75+r.z*.48);
    var smoke=billboard(id,warp(p),vec2f(size),0.,g.smoke.y*g.smoke.w*.091*sin(PI*t),angle+t*1.15);
    let rate=1.+.65*t;
    smoke.speed=length(vec2f(wind*(1.-exp(-seconds/.55)),speed/(rate*rate)));
    return smoke;
  }

  // The pit and tip have separate clocks. Stagger the first emissions so
  // the cloud forms at contact and rolls upward from the actual source.
  let pit=i<340u;
  var density=select(g.steam.w,g.quench.x,pit)*g.smoke.z;
  var elapsed=select(g.quench.w,g.quench.y,pit);
  var source=select(g.steam.xyz,g.pit.xyz,pit);
  if(i>=384u){
    let index=(i-384u)/32u*2u;
    source=g.steamJets[index].xyz;
    density=g.steamJets[index].w*g.smoke.z;
    elapsed=g.steamJets[index+1u].x;
  }
  let lifetime=g.vapor.y*(.72+.56*r.z);
  let age=elapsed-lifetime*.55*seed*seed;
  if(density<.0001||age<0.){
    return billboard(id,source,vec2f(0.),3.,0.,0.);
  }
  let t=fract(age/lifetime);
  let seconds=lifetime*t;
  // Integrate lift u/(1 + k t) and horizontal acceleration toward the wind.
  let travel=log(1.+1.14*seconds)/1.14;
  let rise=g.vapor.x*travel*(.61+.55*r.y);
  let drift=g.condensate.y*g.physics.y*(seconds-.55*(1.-exp(-seconds/.55)));
  let swirl=g.vapor.w*(sin(3.7*seconds+angle)-sin(angle))*.22;
  let radius=select(.08,.37,pit)*sqrt(r.z)+g.vapor.z*travel*(.5+r.x);
  let roll=angle+swirl+g.vapor.w*seconds*(r.y-.5);
  let offset=vec2f(cos(roll),sin(roll))*radius+vec2f(drift+swirl,.64*swirl);
  let p=source+vec3f(offset.x,.08+rise,offset.y);
  let size=g.condensate.x*select(.78,1.,pit)*(.14+.55*travel)*(.74+.52*r.y);
  let fade=smoothstep(0.,.038,t)*(1.-smoothstep(.39,1.,t));
  var puff=billboard(id,warp(p),size*vec2f(1.,1.24),3.,density*fade,roll+.66*seconds);
  let rate=1./(1.+1.14*seconds);
  let windSpeed=g.condensate.y*g.physics.y*(1.-exp(-seconds/.55));
  puff.speed=length(vec3f(windSpeed,g.vapor.x*rate*(.61+.55*r.y),g.vapor.z*rate*(.5+r.x)));
  return puff;
}
@fragment fn plumeFS(v:Particle)->ZonePixel {
  let r=dot(v.uv,v.uv);
  if(r>=1.||v.attrs.y<.0001){discard;}
  if(v.attrs.x>2.5){
    // Two scales of advected noise break the billows into condensing
    // filaments. Optical depth tapers with the length of the sphere chord.
    let uv=v.uv;
    let clock=g.eye.w;
    let q=uv*2.42+v.world.xz*1.4+v.attrs.z;
    let fold=vec2f(noise(q+clock*.27),noise(q.yx-clock*.31+14.2))-.5;
    let fine=fbm(2.1*q+g.vapor.w*fold+vec2f(.24,-.46)*clock);
    let chord=sqrt(1.-r);
    let margin=chord+fine*.82-.79;
    let fog=smoothstep(-.32*g.condensate.z,.32*g.condensate.z,margin);
    let tau=.16*v.attrs.y*chord*chord*fog*smoothstep(.32,.67,fine);
    let toEye=normalize(g.eye.xyz-v.world);
    let phase=.63*pow(1.36+.84*dot(toEye,g.sun.xyz),-1.5);
    let rim=glowColor(g.fire.z)*g.fire.x*flicker()*exp(-1.31*distance(v.world,g.pit.xyz));
    let white=vec3f(.46,.52,.58)+skyTint()*(.41+.32*chord);
    let lit=white+lightColor()*.074*phase+rim*.61;
    return gradeSample(vec4f(g.condensate.w*lit,1.-exp(-tau)),
      Z_SPRAY,v.world.y,1.,v.speed,v.pos.xy);
  }
  if(v.attrs.x>1.5){
    let heat=v.attrs.z;
    let spark=glowColor(mix(293.,1.3*g.fire.z,heat));
    let emission=spark*heat*heat*(3.+7.*exp(-6.*r));
    return gradeSample(vec4f(gradeTarget(emission,g.fireGrade),sat(1.62*v.attrs.y*heat*(1.-r))),
      Z_PROPS,v.world.y,0.,v.speed,v.pos.xy);
  }
  // Shared with geothermal vapor. Both clouds receive skylight, only
  // the wood smoke gets a strong warm rim directly above the source.
  let puff=fbm(v.uv*3.6+v.world.xz*1.45+vec2f(0.,-g.eye.w*.39));
  let fog=(1.-r)*(1.-r)*smoothstep(.13,.82,puff);
  let vapor=v.attrs.x>.5;
  let warm=gradeTarget(glowColor(g.fire.z),g.fireGrade)*flicker()*g.fire.x*exp(-1.43*distance(v.world,g.pit.xyz));
  let smoke=skyTint()*.24+vec3f(.067,.052,.044)+warm*.51;
  let white=vec3f(.62,.69,.76)+skyTint()*.53;
  return gradeSample(vec4f(select(smoke,white,vapor),sat(v.attrs.y*fog*1.48)),
    select(Z_PROPS,Z_SPRAY,vapor),v.world.y,select(0.,1.,vapor),v.speed,v.pos.xy);
}

// The first 860 instances are canopy litter. These stay in the grove even
// when precipitation reaches the opposite side of the valley.
fn driftingLeaf(id:u32,i:u32)->Particle{
  let k=f32(i)*2.93;
  let r=vec3f(hash(k+2.),hash(k+9.),hash(k+3.));
  let speed=.87*g.leaves.y*(.74+r.z*.59)*g.storm.w*sqrt(g.physics.x/9.81);
  let t=fract(hash(k+7.)+.87*g.stormTravel.w*(.74+r.z*.59)/13.);
  let swirl=sin(g.eye.w*1.2+6.*t+r.z*10.)*(.68*g.leaves.w);
  let x=fract(r.x+(g.stormTravel.z+swirl)/23.)*23.-11.5;
  let p=vec3f(x*g.canopy.z+sin(g.eye.w+floor(r.x*8.))*g.leaf.z*2.,
              13.*(1.-t)+sin(t*17.+k)*.48*g.leaf.y,
              mix(r.y*10.-4.,19.*r.y-6.8+swirl,g.leaf.x));
  let world=warp(p+.153*fanVelocity(p));
  let size=vec2f(.034*(1.+.32*g.canopy.y*sin(k+g.eye.w*2.)),.078)*(.72+r.z)*g.canopy.x;
  let proj=length(vec3f(g.vp[0].y,g.vp[1].y,g.vp[2].y));
  let px=2.*max(.001,clip(world).w)/(g.screen.y*max(.01,proj));
  let axes=sqrt(size*size+vec2f(1.08*px*px*g.stability.y));
  var a=select(1.,0.,r.z>g.weather.w)*size.x*size.y/max(1e-12,axes.x*axes.y);
  a*=smoothstep(.56,1.55,distance(world,g.eye.xyz));
  var particle=billboard(id,world,axes,7.,a,g.eye.w*2.*g.leaves.z+k);
  particle.speed=length(vec2f(g.physics.y+.65,speed));
  return particle;
}

// Integer mixing keeps the positions and flight rates independent even
// near the end of the 28,000-particle blizzard budget.
fn stormSeed(i:u32)->vec4f{
  var v=i*4u+vec4u(0u,1u,2u,3u);
  v=(v^(v>>vec4u(16u)))*0x7feb352du;
  v=(v^(v>>vec4u(15u)))*0x846ca68bu;
  return vec4f(v>>vec4u(8u))*(1./16777216.);
}
@vertex fn weatherVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Particle{
  if(i<860u){return driftingLeaf(id,i);}
  let empty=Particle(vec4f(2.,2.,2.,1.),vec3f(0.),vec2f(0.),vec3f(0.),0.);
  var immersion=g.dive.w;
  // A high flood can also reach a manually positioned lens.
  if(g.dive.x==0. && g.eye.y<poolStage()+.045 && floatingWet(g.eye.xz)){
    immersion=smoothstep(-.045,.045,poolStage()-g.eye.y);
  }
  if(immersion>=1.){return empty;}
  let mode=g.storm.x;
  let hail=mode==4.;
  let snow=mode>=5.;
  let r=stormSeed(i*2u);
  let s=stormSeed(i*2u+1u);
  let rate=select(8.7,1.28,snow)*(.74+r.w*.59);
  let speed=rate*g.storm.w*sqrt(g.physics.x/9.81);
  let slant=g.storm.z+select(0.,6.,mode==3.||mode==6.);
  let drift=select(.28,.7,snow);
  // AirMotion already integrates the crosswind plus the leaves' 0.65 m/s
  // bias. Remove just that bias, so wind edits never act on past travel.
  let wind=g.stormTravel.z-.65*g.eye.w;
  var travel=vec3f(g.stormTravel.x+drift*wind,-rate*g.stormTravel.y,0.);
  var velocity=vec3f(slant+drift*g.physics.y,-speed,0.);
  let flutter=.78+1.52*s.z;
  let turn=flutter*g.eye.w+2.*PI*s.y;
  if(snow){
    let radius=.16+.29*s.w;
    let swing=.79*turn+5.*s.w;
    travel+=radius*vec3f(sin(turn),0.,cos(swing));
    velocity+=radius*flutter*vec3f(cos(turn),0.,-.79*sin(swing));
  }
  // Each seed describes a moving lattice in world space. The eye only
  // selects the nearest copy ahead of it. Fade to zero before any copy
  // changes, on all six faces. Vary spacing continuously so the near field
  // overlaps the long view without a shared seam or repeated tiles.
  let forward=vec3f(g.vp[0].w,g.vp[1].w,g.vp[2].w);
  let span=9.5+s.x*(7.+56.*s.x*s.x*s.x);
  let center=g.eye.xyz+.395*span*forward;
  // Reflection is its own inverse. Different cell orientations avoid
  // periodic columns and keep the sampling density stable on a turn.
  let orientation=normalize(s.yzw-.5);
  let seed=r.xyz-.5;
  let relative=reflect(center-travel,orientation)/span-seed;
  let tile=round(relative);
  var p=travel+reflect(tile+seed,orientation)*span;
  let edge=abs(relative-tile);
  var a=(1.-smoothstep(.38,.5,max(edge.x,max(edge.y,edge.z))))*(1.-immersion);
  if(a<=.001){return empty;}

  // Use the same travelling gust front as vegetation. Short wavelengths
  // get shorter excursions to keep nearby trajectories from folding.
  let axis=vec2f(cos(g.breeze.y),sin(g.breeze.y));
  let omega=2.*PI*g.breeze.x*g.cycle.x/g.breeze.w;
  let k=1.978/g.flex.y;
  let phase=omega*g.eye.w-dot(p.xz,axis)*k;
  let rateAtDrop=omega-dot(velocity.xz,axis)*k;
  let gust=vec3f(axis.x,0.,axis.y)*(drift*g.physics.y*g.breeze.z);
  let excursion=min(.075*g.flex.y,.53/(1.+abs(omega)));
  let jet=fanVelocity(p);
  p+=jet*select(.033,.153,snow)-gust*(excursion*cos(phase));
  velocity+=jet+gust*(rateAtDrop*excursion*sin(phase));

  var world=warp(p);
  var pos=clip(world);
  // Reject out-of-view paths before looking up the displaced pool. Hail
  // may still bounce into view from below the projected waterline.
  let margin=.11*vec2f(g.screen.y/g.screen.x,1.);
  if(!hail && (pos.w<.06 || any(abs(pos.xy)>(1.+margin)*pos.w))){return empty;}
  var surface=poolStage();
  let wet=floatingWet(p.xz);
  if(wet){surface=floatingSurface(p.xz).x;}
  let clearance=p.y-surface;
  let radius=(.55+r.w)*g.weather.x;
  if(hail && clearance<0.){
    // One ballistic rebound. Open water absorbs most of the momentum.
    let rebound=min(sqrt(.96*g.physics.x),speed*select(.24,mix(.05,.24,g.ice.x),wet));
    let t=-clearance/speed;
    let u=t*g.physics.x/(2.*rebound);
    if(u>=1.){return empty;}
    p.y=surface+t*(rebound-.5*g.physics.x*t);
    velocity.y=rebound-g.physics.x*t;
    a*=1.-smoothstep(.67,1.,u);
    world=warp(p);
    pos=clip(world);
  }else if(!hail){
    a*=smoothstep(0.,select(.17,.045,snow)*radius,clearance);
  }
  if(a<=.001 || pos.w<.06){return empty;}

  let proj=length(vec3f(g.vp[0].y,g.vp[1].y,g.vp[2].y));
  let frame=2.*pos.w/max(.01,proj);
  let px=frame/g.screen.y;
  a*=smoothstep(.62,1.95,pos.w);
  var size=vec2f(0.);
  // Project velocity in the actual camera, including roll. A crosswind
  // viewed end-on has no apparent slant, and rain foreshortens overhead.
  let motion=g.vp*vec4f(velocity,0.);
  let tangent=(motion.xy-pos.xy*(motion.w/pos.w))*g.screen.xy*.5*px;
  let projected=length(tangent);
  var spin=atan2(tangent.x,-tangent.y+.00001)+radians(g.flags.y)+g.lens.w*PI;
  if(snow || hail){
    // Bound the angular size near the lens, not the size on a particular
    // display. Convolve subpixel flakes with the sample footprint and
    // preserve their total opacity through the transition.
    let oblique=sqrt(min(2.,distance(world,g.eye.xyz)/pos.w));
    let physical=select(.027,.018,snow)*radius*oblique;
    let ratio=physical/(frame*select(.012,.009+.002*s.y,snow));
    let width=physical*inverseSqrt(1.+ratio*ratio);
    var axes=vec2f(width);
    var streak=0.;
    if(snow){
      let tumble=(1.-smoothstep(2.,5.,projected))*smoothstep(.03,.53,projected);
      spin+=tumble*(1.45*sin(.73*turn)+4.*s.y);
      axes.y*=1.-.29*tumble*cos(turn)*cos(turn);
      streak=min(.011*frame,.0019*max(0.,projected-2.));
      a*=.61+.33*s.y;
    }else{a*=.94;}
    size=sqrt(axes*axes+vec2f(0.,streak*streak)+px*px*select(1.08*g.stability.x,1.52,snow));
    a*=axes.x*axes.y/max(1e-12,size.x*size.y);
    if(snow && g.smoke.w>0.){
      // Snow entrained at the edge of a hot plume melts on the way in.
      let height=g.fire.y*g.smoke.w;
      let q=p-g.pit.xyz;
      let lane=clamp(q.y/max(.01,height),0.,1.);
      let reach=length(q.xz-vec2f(fireBend(height)*lane,0.));
      let zone=g.combustion.x+height*.18;
      let warm=1.-smoothstep(height*.65,height*1.6+.5,q.y);
      a*=1.-warm*g.smoke.w*(1.-smoothstep(zone*.36,zone*1.39,reach));
    }
  }else{
    let width=min(.003*radius,.003*frame);
    let extent=min(.048*frame,projected*min(.012*radius,clearance/speed));
    size=vec2f(max(width,.82*px),max(max(width,.92*px),extent));
    a*=select(.29,.115,mode==1.)*width/size.x;
  }
  var particle=billboard(id,world,size,mode,a,spin);
  particle.speed=length(velocity);
  return particle;
}
@fragment fn weatherFS(v:Particle)->ZonePixel{
  let r=dot(v.uv,v.uv);
  let pixel=max(length(dpdx(v.uv)),length(dpdy(v.uv)))*g.sampling.x;
  if(r>=1.||v.attrs.y<0.001){discard;}
  let mode=v.attrs.x;
  var alpha=1.-smoothstep(0.48,1.,r);
  var c=skyTint()*1.23;
  if(mode>=4.5 && mode<6.5){
    // Six shallow lobes only on flakes large enough to resolve them.
    // The cubic is the real part of (x + iy)^3. Squaring gives six arms.
    let arm=v.uv.x*(v.uv.x*v.uv.x-3.*v.uv.y*v.uv.y);
    let detail=.62*(1.-smoothstep(.09,.55,pixel))*(1.-.42*g.weather.y);
    let cut=max(0.,r*r*r-arm*arm)/(.08+r*r);
    alpha=pow(sat(1.-r-detail*cut),.52+g.weather.y*1.72);
    c=vec3f(.8,.89,1.)*mix(.71,1.38,sat(.49*g.sun.y+.52));
    if(g.fire.x>0.){
      let gas=warp(g.pit.xyz+vec3f(0.,g.fire.y*.54,0.));
      let d=v.world-gas;
      let heat=1.-exp(-.61*g.fire.x/(.32+dot(d,d)));
      c=mix(c,glowColor(g.fire.z)*1.32,heat);
    }
  }
  if(mode>6.5){
    c=mix(vec3f(0.28,0.52,0.048),vec3f(0.94,0.18,0.016),g.grove.z);
    c=mix(c,vec3f(.91,.52,.04),smoothstep(.94-g.canopy.w,1.,hash(floor(v.attrs.z*3.))));
    let d=v.uv.x+g.canopy.y*.19*v.uv.y*v.uv.y;
    let keep=1.-g.stability.y*smoothstep(.04,.12,pixel);
    let serration=.043*sin(v.uv.y*37.)*keep;
    let aa=g.stability.y*min(.32,.57*pixel);
    alpha=1.-smoothstep(-aa,.07+aa,abs(d)+v.uv.y*v.uv.y*.66-.65-serration);
    c*=.78+.21*abs(d)+.29*exp(-abs(d)*30.)+.14*keep*cos(v.uv.y*25.-abs(d)*14.);
  }
  if(mode<3.5){alpha=(1.-smoothstep(.12,1.,r))*(.87-.13*v.uv.y);}
  if(mode<3.5&&g.bowOne.w>0.){
    let view=normalize(scenePoint(g.eye.xyz)-v.world);
    c+=spraySpectrum(view,sprayLight(v.world));
  }
  if(abs(mode-4.)<0.5){c*=0.55+pow(sat(1.-r),5.);}
  return gradeSample(vec4f(c,alpha*v.attrs.y),
    select(Z_SPRAY,Z_PLANTS,mode>6.5),v.world.y,select(1.,0.,mode>6.5),v.speed,v.pos.xy);
}
`;var Bt=`// Water contact uses the same centre and size as the floating mesh.
fn hatContact(xz:vec2f,pixel:f32)->vec4f{
  let d=xz-g.hat.xy;
  let r=g.hat.z;
  let lengthD=max(.0001,length(d));
  let k=lengthD/r;
  let edge=(k-1.)*r;
  let fade=1.-smoothstep(.025,.092,pixel);
  let slope=.058*exp(-abs(edge)*20.)-.021*sin(38.*edge-4.*g.eye.w)*exp(-abs(edge)*3.);
  let contact=.76*(1.-smoothstep(.6,1.12,k))+.085*exp(-abs(edge)*12.);
  return vec4f(d/lengthD*slope*fade*sat(g.waves.x*3.),contact,sat(contact*2.));
}

@group(1) @binding(0) var<storage,read> field:array<vec4f>;
@group(1) @binding(1) var opaque:texture_2d<f32>;
@group(1) @binding(2) var depth:texture_depth_2d;
@group(1) @binding(3) var mirror:texture_2d<f32>;

struct Pool {
  @builtin(position) pos:vec4f,
  @location(0) world:vec3f,
  @location(1) normal:vec3f,
  @location(2) foam:vec2f,
  @location(3) bank:vec2f,
  @location(4) glint:f32,
  @location(5) surge:vec3f, // upward wave speed, lingering spray and liquid fraction
  @location(6) roller:vec2f, // entrained air and signed distance from jet
  @location(7) beacons:f32,
  @location(8) riseSpeed:f32,
  @location(9) foamVelocity:vec2f,
  @location(10) film:f32,
}
fn cell(p:vec2i)->vec4f {
  let n=i32(g.detail.x);
  let q=clamp(p,vec2i(0),vec2i(n-1));
  return field[q.y*n+q.x];
}
fn heightAt(p:vec2i,center:f32)->f32 {
  let sample=cell(p);
  return select(sample.x,center,sample.z<0.);
}
// The wave solver marks solid cells with negative foam. Take the gradient
// of that mask over two physical radii to soften the stepped collision grid.
fn bankAt(p:vec2i,r:f32)->vec2f {
  let a=vec2i(max(1,i32(round(r))),0);
  let b=vec2i(max(1,i32(round(r*.707))));
  let c=vec2i(-b.x,b.y);
  let axis=vec2f(sat(-cell(p+a).z)-sat(-cell(p-a).z),sat(-cell(p+a.yx).z)-sat(-cell(p-a.yx).z));
  let diag=sat(-cell(p+b).z)-sat(-cell(p-b).z);
  let other=sat(-cell(p+c).z)-sat(-cell(p-c).z);
  return (axis+.707*vec2f(diag-other,diag+other))*.414;
}
// Each of the wheel's 24 blades strikes the upstream edge of the pool,
// then draws water away as it clears the downstream edge. The two roots
// of the rim/waterline intersection set both the sites and the phase.
fn paddleWake(coord:vec2f)->vec4f {
  let hub=g.wheelHub;
  let drive=g.isleTurn.z;
  let span=1.79*hub.w;
  let offset=coord-hub.xz;
  if(dot(offset,offset)>9.*span*span){return vec4f(0.);}
  let mouth=sqrt(max(0.,span*span-hub.y*hub.y));
  let angle=acos(sat(hub.y/span));
  let axis=sign(drive)*vec2f(cos(g.isleTurn.x),-sin(g.isleTurn.x));
  let axle=vec2f(-axis.y,axis.x);
  let strip=dot(offset,axle);
  let fromEdge=offset-axle*clamp(strip,-.35*hub.w,.35*hub.w);
  let omega=24.*abs(drive);
  // A scooped blade's copper lip leads its centreline by 0.034 rad.
  let stroke=select(omega*g.eye.w,24.*sign(drive)*g.forgeGear.x,g.forgeBase.w>0.)-24.*sign(drive)*.034;
  let c=sqrt(g.physics.x*min(g.timing.w,.27*span))*g.waves.y;
  let k=min(omega/max(.12,c),1.8*g.detail.x/g.pool.x);
  let strength=sat(mouth*abs(drive)*2.5)*(1.-g.ice.x);
  var response=vec4f(0.);
  for(var side=-1.;side<2.;side+=2.){
    let d=fromEdge-side*mouth*axis;
    let r=sqrt(dot(d,d)+.0025);
    let phase=stroke-24.*side*angle-k*r;
    let attenuation=2.1/span;
    let envelope=exp(-attenuation*r)*strength;
    let crest=cos(phase);
    let height=-side*.045*envelope*hub.w;
    let slope=(k*sin(phase)-attenuation*crest)*d/r;
    let churn=envelope*(.76+.87*envelope+.33*crest);
    response+=vec4f(height*crest,height*slope,churn);
  }
  return response;
}
// The grid propagates long waves. Short capillary ripples below its
// resolution bend the reflection. Travel is radially outward from each
// contact. Adjacent trains cross instead of reflecting at strand edges.
fn silverWakes(p:vec2f,pixel:f32,stream:f32,radius:f32)->vec2f{
  let drive=ingredientShare(2.)*g.metalFoot.w*min(1.,stream)*g.waves.x*sqrt(g.hydraulic.y)
      *(1.-g.ice.x)*sat(5.*abs(g.cascadePhase.z));
  let width=max(.006,2.*(radius-.11));
  let pitch=width/g.bowTrim.z;
  let q=landing(p+vec2f(0.,.12),g.jetFlight.x,stream,g.ice.x,g.impactSpan,g.impactAxis);
  let at=q*vec2f(radius,g.impactAxis.z);
  if(drive<.0001||abs(at.y)>1.9||abs(at.x)>.5*width+1.45||pixel>.1||pitch<.065){return vec2f(0.);}
  let count=g.bowTrim.z;
  let phase=1.18*(1.-g.cascadePhase.y);
  let k=24./sqrt(g.metalFoot.z);
  let omega=sqrt(g.physics.x*k+.001*g.fluid.z*k*k*k/13534.);
  let frequency=omega*g.cascadePhase.y*g.physics.z*g.waves.y;
  let blur=(1.-smoothstep(.49,2.4,pixel*k))*smoothstep(.065,.29,pitch);
  let along=at.x/pitch+.5*count;
  var tilt=vec2f(0.);
  for(var j=-2;j<=2;j++){
    let i=clamp(floor(along),0.,count-1.)+.5+f32(j);
    if(i<0.||i>count){continue;}
    // Moving centres fade into a travelling echo with a fixed centre.
    let gap=at-vec2f((i-.5*count)*pitch,0.);
    let slide=silverDrift(i,phase,g.bowTrim.w)*pitch*exp(-1.24*dot(gap,gap));
    let d=gap+vec2f(slide,0.);
    let r=sqrt(dot(d,d)+.0036);
    let edge=1.-smoothstep(.78,1.45,r);
    let angle=k*r-frequency+i*1.71;
    let train=cos(angle)+.41*sin(angle*1.46-.24*frequency+i*4.3);
    let wake=edge*exp(-2.17*r)*smoothstep(.045,.15,r);
    tilt+=d*(wake*train/r);
  }
  return mat2x2f(g.impactAxis.xy,vec2f(-g.impactAxis.y,g.impactAxis.x))*tilt*(.29*blur*drive);
}

// A narrow hollow under each entering tongue feeds the raised, aerated
// roller just downstream. Spread its footprint on coarse meshes so narrow
// pressure peaks cannot skip from one vertex to the next.
fn plungeSurface(p:vec2f,q:vec2f,power:f32,radius:f32,cellSize:f32)->vec3f{
  let along=q.x*radius;
  let tongue=plungeTongue(along,1.-g.cascadePhase.y);
  let lane=impactLane(q,radius,g.impactAxis,g.fallRibbons,g.fallShape.x,g.fallNotches);
  let pulse=landingPulse(p.x,lane.x,g.eye.w);
  let surge=pulse.x*g.raft.w;
  let thrust=plungeThrow(tongue,power)*ingredientShare(0.)*(1.-g.ice.x);
  let width=(.4+.6*g.impactAxis.z)*(.71+.29*power);
  let d=(lane.x*g.impactAxis.z-.78*thrust)/width-.116*surge;
  let spread=1.+cellSize*cellSize*17.;
  let fringe=1.-smoothstep(.79,1.09+.14/radius,abs(q.x));
  let wet=fringe*lane.y;
  let fine=1.-smoothstep(.064,.17,cellSize);
  let roll=smoothCell(vec2f(3.6*along+.57*tongue.y,d*2.36-4.71*g.cascadePhase.y));
  let turn=.226+.074*tongue.x+.14*(roll-.5);
  let shoulder=exp(-11.4*(d-turn)*(d-turn)/spread);
  let hollow=exp(-37.*d*d/spread);
  let backwash=exp(-7.8*(d+.34)*(d+.34)/spread);
  let curl=exp(-5.4*(d-.58)*(d-.58))*sin(d*13.4-g.cascadePhase.x*8.+roll*5.7);
  let burst=fine*.104*g.raft.w*pulse.y+.235*(roll-.5)+.147*surge;
  let head=(.135+.141*tongue.x+burst)*shoulder-.068*hollow+.117*backwash+.055*curl;
  let foam=wet*sat(.63*backwash+1.07*shoulder+.53*hollow+.32*curl);
  return vec3f(wet*head/sqrt(spread),foam,d);
}

fn gridPosition(ij:vec2i,n:u32)->vec2f {
  return (vec2f(ij)/f32(n)-0.5)*g.pool.x+vec2f(0.,g.pool.y);
}
@vertex fn poolVS(@builtin(vertex_index) id:u32)->Pool {return waveVertex(id);}
fn waveVertex(id:u32)->Pool {
  let n=u32(g.detail.x);
  let ij=vec2i(i32(id%(n+1u)),i32(id/(n+1u)));
  let coord=gridPosition(ij,n);
  let data=cell(ij);
  let d=vec2i(1,0);
  // Mirror solid neighbours here as in the solver, so the zero stored on
  // land cannot produce a false slope at the edge of a passing wave.
  let cells=f32(n)/g.pool.x;
  let slope=vec2f(heightAt(ij+d,data.x)-heightAt(ij-d,data.x),
                  heightAt(ij+d.yx,data.x)-heightAt(ij-d.yx,data.x))*(.5*cells);
  let t=g.eye.w;
  let bank=.62*bankAt(ij,.18*cells)+.38*bankAt(ij,.42*cells);
  let feed=arrivalFlow(1.)*flowPulse(g.cascadePhase.x-g.physics.z);
  let stream=sqrt(feed/10.5);
  let delta=landing(coord,g.jetFlight.x,stream,g.ice.x,g.impactSpan,g.impactAxis);
  let ring=plungeRing(delta,feed,t);
  let scale=g.waves.x*(1.-g.crystal.w*smoothstep(.35,.96,g.ice.x));
  var wake=impactWakes(coord,t);
  var foam=data.z;
  if(g.wheelHub.w>0.&&g.isleTurn.z!=0.){
    let mill=paddleWake(coord);
    wake+=mill.xyz;
    if(foam>=0.){foam=max(foam,mill.w);}
  }
  // Project the analytic swells onto the bank tangent, leaving the
  // reflected finite-difference wave and its pressure at the wall intact.
  let wave=poolSwell(coord+bank*.16)+wake;
  let funnel=whirlSurface(coord);
  var h=(wave.x+data.x+ring)*scale;
  var grad=(slope+wave.yz-bank*dot(wave.yz,bank))*scale;
  var roller=vec2f(0.);
  let power=plungePower(stream);
  let strike=openWater()*power*sqrt(g.hydraulic.y)*min(1.35,scale);
  let strength=min(1.73,strike)*(1.-.71*sat(length(bank)))*select(0.,1.,data.z>=0.);
  let radius=landingRadius(stream,g.ice.x,g.impactSpan);
  if(strength>0.&&abs(delta.x)*radius<1.09*radius+.14&&abs(delta.y)*g.impactAxis.z<5.){
    let step=1./cells;
    let jump=plungeSurface(coord,delta,power,radius,step);
    // Use the same centred stencil as the simulated free surface. This
    // also includes curvature of the brink and the changing local throw.
    var tilt=vec2f(0.);
    for(var side=0;side<2;side++){
      let axis=select(vec2f(step,0.),vec2f(0.,step),side>0);
      let a=landing(coord-axis,g.jetFlight.x,stream,g.ice.x,g.impactSpan,g.impactAxis);
      let b=landing(coord+axis,g.jetFlight.x,stream,g.ice.x,g.impactSpan,g.impactAxis);
      let lo=plungeSurface(coord-axis,a,power,radius,step);
      let hi=plungeSurface(coord+axis,b,power,radius,step);
      tilt[side]=.5*cells*(hi.x-lo.x);
    }
    h+=strength*jump.x;
    grad+=strength*(tilt-.71*bank*dot(tilt,bank));
    roller=vec2f(sat(strength*jump.y),jump.z);
  }
  if(strength>0.&&g.channel.x<=0.&&g.style.w!=12.&&g.plunging.z==0.){
    let jets=vec4f(g.entrain.w,g.fallShape.xy,g.fallPath.w);
    let branch=sidePressure(delta,radius,g.impactAxis,jets,t,g.rockLand);
    let loose=strength*(1.-roller.x);
    h+=.29*loose*branch.x;
    grad+=.29*loose*branch.yz;
    roller.x=sat(roller.x+2.7*loose*branch.x);
    if(foam>=0.){foam=max(foam,loose*branch.x*mix(1.,sat(g.bubbleFeed.x),g.bubbleSkin.x));}
  }
  if(data.z>=0.&&g.rockLand[0].w+g.rockLand[1].w+g.rockLand[2].w>0.){
    let jets=vec4f(g.entrain.w,g.fallShape.xy,g.fallPath.w);
    let branch=rockPressure(coord,g.impactAxis,jets,t,g.rockLand);
    let loose=openWater()*plungePower(1.)*sqrt(g.hydraulic.y)*min(1.35,scale)*(1.-roller.x);
    h+=.29*loose*branch.x;
    grad+=.29*loose*branch.yz;
    roller.x=sat(roller.x+2.7*loose*branch.x);
    foam=max(foam,loose*branch.x*mix(1.,sat(g.bubbleFeed.x),g.bubbleSkin.x));
  }
  // Mercury carries little entrained air. Instead a curved mirror climbs
  // the outside of each jet, with a shallow trough and a spreading lip.
  let metalForce=ingredientShare(2.)*(1.-g.ice.x)*min(1.45,stream)*sqrt(g.hydraulic.y)*sat(5.*abs(g.cascadePhase.z));
  if(metalForce>0.&&g.metalFoot.y>0.&&data.z>=0.&&abs(delta.x)<1.14&&abs(delta.y)*g.impactAxis.z<2.6){
    let pull=g.quicksilver.w*sqrt(sat(g.fluid.z/485.))*smoothstep(.012,.8,g.physics.z);
    let q=landing(coord+vec2f(0.,.12),g.jetFlight.x,stream,g.ice.x,g.impactSpan,g.impactAxis);
    let section=vec4f(g.bowTrim.zw,pull,g.metalFoot.z);
    let depth=g.impactAxis.z;
    let foot=silverFoot(q,radius,depth,1./cells,1.18*(1.-g.cascadePhase.y),section);
    let axes=mat2x2f(g.impactAxis.xy,vec2f(-g.impactAxis.y,g.impactAxis.x));
    let r=foot.z;
    let d2=dot(foot.xy,foot.xy)/(r*r);
    let core=exp(-.81*d2);
    let dip=exp(-.19*d2);
    let scaleRise=g.metalFoot.y*metalForce*mix(.64,1.,sat(pull))*(1.-.8*sat(length(bank)));
    let bell=scaleRise*foot.w;
    let height=bell*(1.38*core-.46*dip);
    let slopeAt=bell*(-2.2356*core+.1748*dip)*foot.xy/(r*r);
    let spread=exp(-2.44*pow(abs(q.x),6.)-15.*foot.y*foot.y);
    let apron=.42*scaleRise*spread;
    h+=height+apron;
    grad+=axes*(slopeAt+vec2f(0.,-30.*apron*foot.y));
  }
  if(g.sugar.w>0.){
    // The buckling tip pushes up a short elliptical mound. Its derivative
    // bends the reflected strand with the moving contact line.
    let span=radius;
    let halfWidth=span-.11;
    let pitch=max(.16,2.*halfWidth/g.syrup.z);
    let bend=syrupBend(1.,-.72+.63*delta.x*span/pitch);
    let offset=landing(coord-bend-vec2f(0.,.12),g.jetFlight.x,stream,g.ice.x,g.impactSpan,g.impactAxis);
    let radii=vec2f(span*1.24+.14,.32+.24*g.impactAxis.z);
    let axes=mat2x2f(g.impactAxis.xy,vec2f(-g.impactAxis.y,g.impactAxis.x));
    let local=offset*vec2f(span,g.impactAxis.z)/radii;
    let r2=dot(local,local);
    let rise=g.fallMotion.w*min(1.22,stream)*(1.-.81*g.syrup.x)*(1.-g.ice.x);
    let mound=rise*.41*exp(-r2);
    let shoulder=rise*.33*exp(-1.9*(r2-1.18)*(r2-1.18));
    let slopeAt=(-2.*mound-7.6*(r2-1.18)*shoulder)*local/radii;
    // Resolve separate mounds when a wide lip has formed several cords.
    let angle=2.*PI*syrupLane(offset.x*span/pitch,1.-g.cascadePhase.y);
    let foot=smoothstep(.23,.62,pitch)*g.syrup.y*(1.-smoothstep(.7,1.08,abs(offset.x)));
    let coil=.94*rise*foot*exp(.61*(cos(angle)-1.)-1.68*local.y*local.y);
    let tilt=coil*vec2f(-.61*2.*PI*sin(angle)/pitch,-3.36*local.y/radii.y);
    let damp=.51+.36*g.syrup.x;
    h=mix(h,h*damp+mound+shoulder+coil,g.sugar.w);
    grad=mix(grad,grad*damp+axes*(slopeAt+tilt),g.sugar.w);
  }
  if(ingredientShare(12.)>0.){
    let wind=vec2f(.88,-.47);
    let ridge=dot(coord,wind)*9.+1.62*sin(coord.y*2.08)+noise(coord*4.1)*.53;
    let strength=ingredientShare(12.)*g.sand.w*(1.-.54*g.sand.y);
    h=.21*h+.037*strength*sin(ridge);
    grad=.21*grad+.333*strength*cos(ridge)*wind;
  }
  let freshness=foamLiquid(data.w);
  let lift=g.bubbleBody.z*g.bubbleSkin.x*openWater()*g.fx.y;
  h+=lift*max(0.,foam)*(.23+.77*freshness);
  h+=funnel.x;
  grad+=funnel.yz;
  var foamVelocity=vec2f(0.);
  if(g.bubbleSkin.x>0.&&openWater()>0.&&g.fx.y>0.){
    let flow=feed/10.5*(1.-g.ice.x)*min(1.5,abs(g.cascadePhase.z));
    let carried=foamCurrent(coord,delta,t,flow,g.impactAxis.xy,g.raft.y,g.river.x,g.whirl,g.funnel.y,g.bubbleSkin.x);
    foamVelocity=(carried-bank*dot(bank,carried))*g.raft.x*(1.-g.ice.x)*g.syrup.x;
  }
  var film=-1.;
  if(g.checkTone.y>0.){
    let floor=floorSample(coord);
    film=floor.y;
    let scale=smoothstep(.0,.21,film);
    // Oscillations ride on top of the conserved water. The bed remains
    // exposed where no water has arrived, even with a very large swell.
    h=floor.x+film+clamp(h*scale,-.45*film,.45*film);
    grad=floorGradient(coord,1.)+grad*scale;
    foamVelocity=floor.zw/max(.0001,film);
    foam*=smoothstep(.001,.051,film);
    roller.x*=smoothstep(.001,.083,film);
  }
  let world=warp(vec3f(coord.x,h,coord.y));
  return Pool(clip(world),world,vec3f(-grad.x,1.,-grad.y),vec2f(foam,h),bank,
              sat(20.*scale*(wake.x+ring)),vec3f(sat(data.y*scale),rockWetness(data.w),freshness),roller,webBeacons(world),data.y*scale,foamVelocity,film);
}
fn readDepth(uv:vec2f)->f32 {
  let size=vec2i(textureDimensions(depth));
  return textureLoad(depth,clamp(vec2i(uv*vec2f(size)),vec2i(0),size-1),0);
}
fn point(uv:vec2f,z:f32)->vec3f {
  let p=g.inv*vec4f(uv*vec2f(2.,-2.)+vec2f(-1.,1.),z,1.);
  return p.xyz/p.w;
}
// Intersect the mirrored camera ray with the depth of this frame. Retain
// the displaced UV from the water normal, including camera roll. The
// radiance map covers the sky and geometry outside the visible buffer.
fn compactReflection(coords:vec2f, surface:vec3f)->vec4f {
  let direction=ray(coords)*vec3f(1.,-1.,1.);
  let range=length(surface-g.eye.xyz);
  // Near the horizon bound the intersection to the fragment's footprint.
  // This also prevents a strong wave from putting it behind the camera.
  let travel=clamp((g.eye.y-poolStage())/max(.02,direction.y),.79*range,1.22*range);
  let origin=mirrorEye()+travel*direction;
  let src=g.vp*vec4f(origin,1.);
  let inc=g.vp*vec4f(direction,0.);
  var lo=0.;
  var d=.16;
  for (var i=0;i<11;i++){
    let probe=src+d*inc;
    let uv=.5+probe.xy/probe.w*vec2f(.5,-.5);
    if (any(abs(uv-.5)>=vec2f(.5)) || probe.w<=0.) {break;}
    if (readDepth(uv)*probe.w<probe.z){
      var hi=d;
      for(var j=0;j<4;j++){
        let mid=(lo+hi)*.5;
        let test=src+mid*inc;
        let here=.5+test.xy/test.w*vec2f(.5,-.5);
        if(readDepth(here)*test.w<test.z){hi=mid;}else{lo=mid;}
      }
      let hit=src+hi*inc;
      let site=.5+hit.xy/hit.w*vec2f(.5,-.5);
      // Average the smaller mirror's footprint to avoid turning single
      // bright foreground pixels into flashing streaks across the pool.
      let offset=vec2f(.81)/vec2f(textureDimensions(opaque));
      let pair=offset*vec2f(1.,-1.);
      let col=(
        textureSampleLevel(opaque,linear,site-offset,0.).rgb+
        textureSampleLevel(opaque,linear,site+offset,0.).rgb+
        textureSampleLevel(opaque,linear,site-pair,0.).rgb+
        textureSampleLevel(opaque,linear,site+pair,0.).rgb
      )*.25;
      return vec4f(col,travel+hi);
    }
    lo=d;
    d=d*1.61+.1;
  }
  return vec4f(environment(direction,.2),1e5);
}
fn trace(origin:vec3f,dir:vec3f,thickness:f32)->vec2f {
  var prev=0.;
  var result=project(origin+dir*min(1.,thickness)*0.63);
  for(var i=1;i<=18;i++){
    let dist=0.029*f32(i*i);
    let q=origin+dir*dist;
    let uv=project(q);
    if(any(uv<vec2f(0.))||any(uv>vec2f(1.))){break;}
    let hit=point(uv,readDepth(uv));
    if(length(hit-g.eye.xyz)<length(q-g.eye.xyz)){
      var lo=prev;
      var hi=dist;
      for(var j=0;j<4;j++){
        let mid=(lo+hi)*0.5;
        let pos=origin+dir*mid;
        let test=project(pos);
        let actual=point(test,readDepth(test));
        if(length(actual-g.eye.xyz)<length(pos-g.eye.xyz)){hi=mid;}else{lo=mid;}
      }
      result=project(origin+dir*lo);
      break;
    }
    prev=dist;
  }
  return clamp(result,vec2f(0.001),vec2f(0.999));
}
fn ripples(p:vec2f)->f32 {
  return noise(p)*0.57+noise(p*2.3+11.2)*0.27+noise(p*5.1)*0.16;
}
// Sparse, unequal air pockets in a raft of finer froth. Look up the
// four surrounding centres. Even with jitter, a fifth cannot overlap.
// Return the thin centre and the sunlit side of its thicker rim.
fn foamPockets(q:vec2f,span:f32)->vec2f {
  let tile=floor(q);
  var gap=1.;
  var light=0.;
  for(var j=0;j<2;j++){
    for(var i=0;i<2;i++){
      let corner=tile+vec2f(f32(i),f32(j));
      let rnd=textureLoad(grain,vec2i(corner)&vec2i(511),0).rgb;
      let d=q-corner-.54*(rnd.xy-.5);
      let radius=.115+.326*rnd.z*rnd.z;
      let edge=length(d)-radius;
      if(edge<gap){
        gap=edge;
        light=sat(.53+.67*dot(d,g.sun.xz)/radius);
      }
    }
  }
  let aa=.027+.55*span;
  let inside=1.-smoothstep(-.058-aa,-.058+aa,gap);
  let border=(1.-smoothstep(.0,.067+aa,abs(gap)))*(.26+.74*light);
  return vec2f(inside,border);
}
// Keep clear channels open between foam streaks even when the source
// field saturates. Denser foam survives directly under breaking water.
fn coverBand(coverage:f32,gap:f32,air:f32,pulse:f32,breaking:f32)->f32 {
 let envelope=.49*gap+.23*air+.17*pulse+.11*breaking;
 return coverage*mix(.27,1.,smoothstep(.25,.82,envelope));
}
fn liquidPath(p:vec3f,end:vec3f,dir:vec3f,water:f32,seen:f32)->f32{
  var dist=min(12.,length(end-p));
  if(water>0.&&seen>0.&&seen<.999){
    // The front interface ends as the submerged sheet mixes into the
    // pool. Its coverage drops before it stops writing depth. Restore
    // the missing optical path to a local plane at the basin depth.
    let path=clamp((g.pool.z+p.y)/max(.26,-dir.y),.2,12.);
    let face=sat(seen)*(1.-smoothstep(.0,.48,max(.0,p.y-end.y)));
    dist=mix(dist,max(dist,path),water*(1.-face));
  }
  return dist;
}
fn poolAnalyzer(view:vec3f,n:vec3f,mu:f32,water:f32,footprint:f32)->f32{
  var analyzer=1.;
  if(g.filterGlass.w>0. && water>0.){
    // Fresnel power reflectances determine the polarized fraction. Resolve
    // the camera's pass axis in the plane perpendicular to this view ray.
    // The base transmission is already included in lensExposure.
    let eta=max(1.0001,g.fluid.w);
    let ct=sqrt(max(0.,1.-(1.-mu*mu)/(eta*eta)));
    let rs=(mu-eta*ct)/(mu+eta*ct);
    let rp=(eta*mu-ct)/(eta*mu+ct);
    let degree=(rs*rs-rp*rp)/max(.000001,rs*rs+rp*rp);
    let axis=g.filterAxis.xyz;
    let plane=cross(view,n);
    let alignment=dot(axis,plane);
    let length2=dot(plane,plane)*(1.-dot(axis,view)*dot(axis,view));
    let angle=2.*sat(alignment*alignment/max(.000001,length2))-1.;
    analyzer+=degree*angle*g.filterGlass.w*water*(1.-.64*footprint)*smoothstep(0.,.001,length2);
  }
  return analyzer;
}

@fragment fn poolFS(v:Pool)->ZonePixel {
  let p=v.world;
  let view=normalize(g.eye.xyz-p);
  let uv=v.pos.xy/vec2f(textureDimensions(opaque));
  let z=readDepth(uv);
  let ground=point(uv,z);
  // Reconstruct the local tangent plane before discarding occluded
  // fragments. Reject depth jumps so silhouettes cannot grow a halo.
  let pixel=max(length(dpdx(p)),length(dpdy(p)))*g.sampling.x;
  let dx=dpdx(ground);
  let dy=dpdy(ground);
  let hard=g.checkTone.y>0.;
  if(hard && v.film<.0001){discard;}
  if(g.skyPort.x>0.){
    // A rounded cap on the last row of wave cells meets the inner face
    // of the suspended basin. Leave the outer air visible below the rim.
    let d=vec2f(abs(p.x+.72)-g.cityPlan.w-.63,max(-3.9-p.z,p.z-g.skyPort.x));
    if(length(max(vec2f(0.),d+2.35))>2.48){discard;}
  }
  // Falling sheets write fractional coverage, unlike stones and props.
  // At their contact with the moving grid, let foam ride a short distance
  // up the sheet instead of cutting a sharp depth-test edge at every fold.
  var join=0.;
  let overlap=ground.y-p.y;
  let filmAlpha=textureLoad(opaque,vec2i(v.pos.xy),0).a;
  if(z<v.pos.z){
    // Only the waterline can meet the film. A transparent strand may
    // have a second sheet behind it. Projecting the whole pool onto
    // that strand made a bright, straight strip up the face of the fall.
    if(v.foam.x<0.||overlap>.27||overlap<0.||distance(ground,p)>1.28){discard;}
    if(filmAlpha<=0.||filmAlpha>=.999||openWater()+g.sugar.w<=0.){discard;}
    join=1.;
  }
  let thickness=length(ground-p);
  let water=openWater();
  let bank=v.bank;
  // Fractional alpha is the transmitted waterfall. Its submerged
  // continuation is miscible. No hard bank, capillary rim or rock wash.
  let falling=water>0.&&filmAlpha>0.&&filmAlpha<.999;
  // A thin film is close to the floor everywhere. Reserve the bank foam
  // and wall-normal response for actual vertical obstacles in the water.
  // A swimming frog already parts the film through pondContact. Its
  // submerged legs are visible through refraction and do not make bank foam.
  let frog=g.pondLife.z>0.&&filmAlpha==48.;
  var gap=select(thickness,max(thickness,2.45),falling || frog || (hard && filmAlpha==91.));
  // A tree root is a thin post, not a bank. Its foam is a narrow collar.
  let post=filmAlpha==113.;
  if(post){gap*=4.5;}
  let shore=exp(-gap*3.);
  var wall=bank;
  if(water>0.&&gap<.75){
    let face=cross(dx,dy);
    let normal=face*inverseSqrt(max(1e-20,dot(face,face)));
    let incidence=dot(normal,view);
    let span=max(length(dx),length(dy))/max(.0001,pixel);
    let trust=(1.-smoothstep(2.,5.,span))*(1.-smoothstep(.37,.75,thickness));
    gap*=mix(1.,max(.34,abs(incidence)),trust);
    wall=mix(bank,-normal.xz*sign(incidence),trust);
  }
  // Capillary rise turns the normal toward open water. At the join,
  // the reflected image and transmitted bed meet the true silhouette.
  let meniscus=water*exp(-gap*64.)*(1.-smoothstep(.009,.048,pixel));
  let contact=water*(1.-smoothstep(.0,select(.105,.105+g.pondFrog.x,frog),select(gap,thickness,frog || post)));
  let t=mix(g.eye.w,1.61*g.cascadePhase.y,g.sugar.w)*g.waves.y*g.pattern.w/(1.+g.fluid.y*0.57);
  // Bend the current around the same contour. Cross-fade two bounded
  // displacements so the flow map cannot stretch with simulation time.
  let current=vec2f(-.33,.49+g.river.x*3.9);
  var orbit=vec2f(0.);
  var spirals=0.;
  var throat=0.;
  if(g.whirl.w!=0.){
    let q=(p.xz-g.whirl.xy)/g.whirl.z;
    let r=length(q);
    if(r<3.7){
      let speed=exp(.5*(1.-r*r));
      let flow=(g.whirl.w*vec2f(-q.y,q.x)-g.funnel.y*q)*speed;
      let angle=atan2(q.y,q.x+.00001);
      let arms=g.funnel.w*(angle+sign(g.whirl.w)*2.7*log(.18+r)-g.eye.w*g.whirl.w*.24/g.whirl.z);
      let turn=fract(g.eye.w*.67);
      let first=fbm(p.xz*4.1-flow*(turn-.5));
      let second=fbm(p.xz*4.1-flow*(fract(turn+.5)-.5));
      let rough=mix(first,second,abs(2.*turn-1.));
      let strength=sat(abs(g.whirl.w));
      throat=strength*sat(g.funnel.x)*exp(-r*r*4.9);
      let streak=.5+.5*cos(arms+rough*1.94);
      let wake=.5+.5*cos(arms*2.+rough*4.5);
      let aerated=smoothstep(.69,1.,.68*streak+.24*wake+.37*rough);
      spirals=g.funnel.z*strength*sat(speed)*aerated*(1.-throat);
      orbit=flow*.7;
    }
  }
  // Let the incoming flow separate across both shoulders and peel off
  // downstream. The local advection resets with the same pair of phases
  // as the bank current, without dragging distant rafts along with it.
  let wake=vec2f(-g.impactAxis.y,g.impactAxis.x)*clamp(v.roller.y*4.,-1.,1.);
  var runoff=orbit+.77*v.roller.x*g.raft.x*wake;
  if(hard){runoff+=4.*v.foamVelocity;}
  let turning=bank*dot(current+runoff,bank)-runoff;
  let q=p.xz*4.-t*current;
  let phase=fract(t*.5);
  let q0=q+turning*(phase*2.-1.);
  let q1=q+turning*(fract(phase+.5)*2.-1.);
  var micro=vec2f(ripples(q0),ripples(q0.yx*1.3+t*.7))-.5;
  if(dot(turning,turning)>.001){
    let other=vec2f(ripples(q1),ripples(q1.yx*1.3+t*.7))-.5;
    micro=mix(micro,other,abs(phase*2.-1.));
  }
  let detail=textureSampleLevel(grain,linear,(p.xz*37.-t*1.8)/512.,0.).rg-0.5;
  let small=1.-water*smoothstep(.008,.036,pixel);
  // A hydraulic roller still wrinkles a clear surface when air supply
  // is zero. Keep the perturbation tangential and footprint filtered.
  let chopWeight=g.bubbleDetail.w*g.bubbleSkin.x*sat(1.63*v.roller.x)*small;
  let local=micro*(0.53+v.foam.x+shore+.74*chopWeight)+detail*((.14+.53*chopWeight)*small);
  let scale=g.hydraulic.z*g.waves.z*g.waves.x/(1.+g.fluid.y*0.53+g.fluid.z*0.001);
  let smoothSkin=mix(1.,.38+.44*g.syrup.x,g.sugar.w);
  let slope=local*scale*(1.-.73*contact)*smoothSkin-.29*meniscus*wall*sqrt(g.fluid.z/72.);
  var ring=vec4f(0.);
  if(g.cityBuild.w>0.&&g.cityDrain.x*g.cityDrain.w>0.){ring=drainRing(p.xz,pixel);}
  var pads=vec4f(0.);
  if(g.pondLife.x+g.pondLife.y+g.pondLife.z>0.){pads=pondContact(p.xz,pixel);}
  let hXZ=p.xz-g.hat.xy;
  let byHat=g.hat.z>0. && dot(hXZ,hXZ)<9.*g.hat.z*g.hat.z;
  if(byHat){
    let h=hatContact(p.xz,pixel);
    pads=vec4f(pads.xy+h.xy,max(pads.zw,h.zw));
  }
  let discharge=arrivalFlow(1.)*flowPulse(g.cascadePhase.x-g.physics.z);
  let stream=sqrt(discharge/10.5);
  let radius=landingRadius(stream,g.ice.x,g.impactSpan);
  var silver=vec2f(0.);
  if(ingredientShare(2.)>0.){silver=silverWakes(p.xz,pixel,stream,radius);}
  let n=normalize(v.normal+vec3f(slope.x+ring.x+pads.x+silver.x,0.,slope.y+ring.y+pads.y+silver.y));
  // The procedural grid uses fwidth. Filter it before the per-pixel
  // upper/lower interface split, while this branch is still uniform.
  var board=vec3f(0.);
  if(!hard && g.checkArc.w>0.){board=checkerBoard(p.xz);}
  // Enter through the bottom of the same sheet. The smooth surface
  // controls sidedness so high frequency capillary normals cannot flip it.
  if(g.dive.x>0.&&!hard&&g.dive.z>-.09&&dot(v.normal,view)<0.){
    return belowSurface(v,n,view,pixel);
  }
  let dir=refract(-view,n,1./g.fluid.w);
  var through=uv+n.xz*min(1.,thickness)*0.048*(g.fluid.w-1.);
  if(g.fx.w>0.){through=trace(p,dir,thickness);}
  let frame=min(through,1.-through);
  let confidence=smoothstep(.0,.031,min(frame.x,frame.y));
  through=mix(uv,clamp(through,vec2f(.001),vec2f(.999)),confidence*(1.-contact));
  var end=point(through,readDepth(through));
  if(end.y>p.y+0.05){through=uv;end=ground;}
  let opaqueSize=textureDimensions(opaque);
  let seen=textureLoad(opaque,clamp(vec2i(through*vec2f(opaqueSize)),vec2i(0),vec2i(opaqueSize)-1),0).a;
  let dist=liquidPath(p,end,dir,water,seen);
  let phases=stirred(p.xz+.23*micro);
  var tint=phaseTint(phases.weights);
  var swimming=g.resort.x>0. && abs(p.x+.72)<g.resort.x && p.z>=-3.26 && p.z<=g.resort.y;
  if(swimming&&g.resortShape.x>0.){
    let corner=max(vec2f(0.),g.resortShape.x+vec2f(abs(p.x+.72)-g.resort.x,max(-3.26-p.z,p.z-g.resort.y)));
    swimming=dot(corner,corner)<=g.resortShape.x*g.resortShape.x;
  }
  if(swimming){
    tint=mix(tint,g.resortWater.rgb*.71,g.resortWater.w*water);
  }
  var trans=exp(-g.tint.w*dist/g.surface.y*(vec3f(2.05,0.85,0.88)-min(tint,vec3f(0.66))*0.83));
  let juice=phaseShare(7.,phases.weights);
  if(juice>0.){
    trans=mix(trans,exp(-vec3f(.36,3.4,2.38)*dist*(.75+g.aim.w)*g.tint.w/g.surface.y),juice);
  }
  let bed=textureSampleLevel(opaque,linear,through,0.).rgb;
  let l=shadow(p);
  let volume=tint*(0.24+0.35*l+0.12*exp(-dist*0.5));
  // Combine the local flow-map speed (four units per metre) with the
  // actual vertical wave velocity. The curtain already has its own grade.
  let drift=(current-turning)*g.waves.y*g.pattern.w/(4.*(1.+g.fluid.y*.57));
  let surfaceSpeed=length(vec3f(drift,v.riseSpeed))*(1.-g.ice.x);
  var color=mix(volume,bed,trans);
  if(g.reveal.x==1.){
    let strength=zoneStrength(Z_POOL,p.y,1.,surfaceSpeed);
    if(strength>0.){
      let behind=mix(volume,partnerLight(uv,through),pathGain(trans));
      color=mix(color,behind,strength);
    }
  }
  if(g.focusRays.x>0.&&end.y<poolStage()){
    let uvBed=(end.xz-vec2f(0.,g.pool.y))/g.pool.x+.5;
    let unit=1./f32(textureDimensions(sunMap).x);
    let focus=sampleBeam(uvBed,unit);
    let flux=pow(max(focus-.74,vec3f(0.)),vec3f(.68));
    let fadeDepth=exp(-dist*.19)*smoothstep(.0,.16,dist);
    color+=(bed+.061)*trans*min(flux,vec3f(4.))*fadeDepth*l*g.focusRays.x*(1.-g.ice.x)*max(.0,g.sun.y);
  }
  let reflectedDir=reflect(-view,n);
  let mu=abs(dot(view,n));
  let f0=pow((g.fluid.w-1.)/(g.fluid.w+1.),2.);
  let fresnel=schlick(f0,mu);
  var offset=vec2f(n.x,-n.z)*.19;
  if((ingredientShare(0.)+ingredientShare(2.)+ingredientShare(3.)+g.sugar.w>0.)&&(g.style.x==3.||g.style.x==4.)){
    // Project the ray into the Y-mirrored scene so waves still bend the
    // reflection in the right direction when the camera orbits or rolls.
    let travel=min(2.,.16/v.pos.w);
    let deltaUV=project(p+reflectedDir*vec3f(1.,-1.,1.)*travel)-uv;
    let chop=sat(v.foam.x+.7*length(bank)+shore);
    let edge=min(uv,1.-uv);
    offset=clamp(deltaUV,vec2f(-.065),vec2f(.065))*mix(.4,.8,chop)*smoothstep(0.,.052,min(edge.x,edge.y));
  }
  var sampleUV=uv+offset*(1.-contact);
  if(g.sampling.w>0.){sampleUV=(sampleUV-g.photoUV.zw)/g.photoUV.xy;}
  sampleUV=clamp(sampleUV,vec2f(0.002),vec2f(0.998));
  var reflected:vec3f;
  if(g.sampling.w<0.){
    let screen=compactReflection(sampleUV,p);
    reflected=screen.rgb;
    if(g.sampling.w< -1.){
      let forms=textureSampleLevel(mirror,linear,sampleUV,0.);
      if(forms.a>0.){
        // Bilinear coverage at the edge of a small reflected drop. All
        // four taps use the same texel footprint as the premultiplied RGB.
        let a=sign(textureGather(3,mirror,linear,sampleUV));
        let f=fract(sampleUV*vec2f(textureDimensions(mirror))-.5);
        let covered=mix(mix(a.w,a.z,f.x),mix(a.x,a.y,f.x),f.y);
        if(forms.a<screen.a*covered){reflected=forms.rgb+screen.rgb*(1.-covered);}
      }
    }
  }else{
    reflected=textureSampleLevel(mirror,linear,sampleUV,0.).rgb;
  }
  let metal=phaseShare(2.,phases.weights);
  // A distant pixel covers many capillary waves. Widen the lobe
  // rather than letting a single facet become a flickering pin of light.
  let footprint=smoothstep(.003,.048,pixel)*water*sat(scale*1.6);
  let rough=sqrt(.015876+.029*contact+.045*footprint);
  let spec=ggx(n,view,rough,f0)*l;
  let analyzer=poolAnalyzer(view,n,mu,water,footprint);
  color=mix(color,reflected*analyzer,sat((fresnel+0.075)*g.waves.w*g.surface.w))+lightColor()*spec*g.surface.w*analyzer;
  color+=skyTint()*0.21*pow(sat(reflectedDir.y+0.23),4.)*(1.-contact)*analyzer;
  if(metal>0.){
    let sheen=sqrt(g.quicksilver.y*g.quicksilver.y+.023*contact+.029*smoothstep(.003,.048,pixel));
    let sky=environment(reflectedDir,sheen);
    let tilted=smoothstep(.025,.19,length(silver));
    let incident=mix(sky,reflected,sat(g.waves.w*g.surface.w)*(1.-.71*sheen)*(1.-.74*tilted));
    color=mix(color,silverLight(n,view,sheen,incident+fixtureReflection(p,reflectedDir,sheen),l),metal);
  }
  if(swimming&&g.resortLamps.w>0.){
    // Scattering near the lamps moves with the refracted ray. Preserve
    // the live wave normal, the propagated foam and the existing bed.
    let offsetLamp=resortLampDelta(p+.37*dir);
    let fade=1./(1.+dot(offsetLamp,offsetLamp*vec3f(1.61,3.,3.62)));
    color+=g.resortLamps.rgb*water*fade*(.061+.31*fade)*(1.-g.ice.x);
  }
  color*=1.-.17*contact;
  let raw=landing(p.xz,g.jetFlight.x,stream,g.ice.x,g.impactSpan,g.impactAxis);
  let lane=impactLane(raw,radius,g.impactAxis,g.fallRibbons,g.fallShape.x,g.fallNotches);
  let delta=vec2f(raw.x,lane.x);
  let turbulence=fbm(q*1.3+micro*2.);
  let grainFoam=fbm(q*5.3+turbulence*3.)+g.fractal.x*(ridges(q*3.6)-.5);
  let cells=mix(.5,grainFoam,1.-water*smoothstep(.009,.064,pixel));
  let ridge=g.plunging.w*((turbulence-.5)*.89+(grainFoam-.5)*.56);
  let entry=delta.y+ridge;
  let air=lane.y*(1.-g.ice.x)*exp(-pow(abs(delta.x),4.)-entry*entry*.92)*min(1.,discharge/8.)*sat(abs(g.cascadePhase.z)*5.);
  // More aeration where water meets the upstream face, a broken seam
  // along the flanks and sheltered water in the lee.
  let pressure=max(0.,dot(bank,current/max(.0001,length(current))));
  let runup=sqrt(1.-g.ice.x)*sat(g.fluid.x/10.+abs(g.river.x)*.38)*(.79*length(bank)+.35*pressure);
  let wash=max(shore*.63,runup*(.62+.74*turbulence))*g.surface.x;
  let aerated=max(air,v.foam.x)*clamp(1.14+.73*ridge,.74,1.58)+abs(v.foam.y)*.68;
  let flecks=turbulence*.71+cells*.49-.36;
  var foam=smoothstep(.53,.95,(aerated+wash)*g.fx.y+flecks);
  var glow=ingredientShare(4.)+ingredientShare(5.);
  if(dosed()){glow=phaseShare(4.,phases.weights)+phaseShare(5.,phases.weights);}
  color+=tint*glow*(0.52+0.77*turbulence);
  var white=skyTint()*(.78+.45*l+cells*.4);
  if(water>0.){
    // A crest squeezes air against the upstream face. Behind the rock,
    // residual foam hangs in small eddies after the pressure subsides.
    let breaking=sat(.64*v.surge.x+.4*v.surge.y+.7*pressure);
    let energy=sat(g.fluid.x*.096+abs(g.river.x)*.38+breaking);
    let edge=exp(-gap*9.)*(.34+.46*energy+.31*breaking);
    let raft=runup*(.38+.56*turbulence+.31*breaking);
    let blend=smoothstep(.0,1.,abs(phase*2.-1.));
    var lace=.5;
    if((edge+raft)*g.surface.x>.001){
      let a=noise(q0*2.57+micro*.85);
      let b=noise(q1*2.57+micro*.85);
      lace=mix(a,b,blend);
    }
    let wetFoam=g.bubbleSkin.x;
    let gathered=max(raft,edge)*g.surface.x*(.61+.86*lace)*mix(1.,g.bubbleRaft.w,wetFoam);
    let supply=mix(1.,min(1.7,g.bubbleFeed.x),wetFoam);
    let moisture=sat(max(v.surge.z,air*.96*supply));
    // The transported bubble field supplies the long-lived boundary. Within
    // that band, convection separates the foam into ridges and isolated rafts.
    let front=delta.y-.46*ridge;
    let decay=1./(1.+.91*front*front+4.*pow(abs(delta.x),6.));
    let curl=g.raft.y*(turbulence-.5)+.11*sin(11.*delta.x+g.cascadePhase.x*2.);
    let phaseShift=(grainFoam-.5)*2.4+curl+.74*(turbulence-.5);
    let fingers=g.bubbleBody.w*wetFoam;
    let ridges=.5+.5*cos(12.*front-4.63*g.cascadePhase.x*g.raft.x+6.1*curl+fingers*phaseShift*3.84);
    let bubbles=smoothstep(.16,.79,.49*turbulence+.31*grainFoam+.37*ridges);
    let pushed=air*.41+sqrt(sat(v.foam.x))*(.66+.21*breaking);
    let islands=g.raft.z*(.15+.85*bubbles)*(pushed+air*decay*.31);
    let landed=max(air*supply,v.foam.x)*clamp(1.14+.73*ridge,.74,1.58)+abs(v.foam.y)*.68*sat(supply);
    let coverage=smoothstep(.45,.93,(landed+gathered+islands*max(supply,sat(v.foam.x)))*g.fx.y+flecks*.91);
    let channelGap=smoothstep(.14,.54,.66*grainFoam+.34*turbulence);
    let deepBubbles=sat(.39*air*supply+v.foam.x*.76);
    let broken=coverBand(coverage,channelGap,deepBubbles,ridges,breaking);
    foam=mix(foam,broken*sat(g.fx.y*6.),water);

    // Filter small bubbles over a pixel and a short shutter interval.
    // Both patterns follow bank-tangent advection, fading out at reset.
    let speed=length(current-turning)*g.waves.y*g.pattern.w/(1.+g.fluid.y*.57);
    let span=max(pixel*26.,speed*.094)+.36*smoothstep(.0,.52,v.roller.x);
    let resolved=1.-smoothstep(.13,.41,span);
    var pocket=vec2f(0.);
    if(resolved>0.&&foam>.001&&wetFoam<.999){
      let curl=micro*.84;
      pocket=foamPockets(q0*6.5+curl,span);
      if(dot(turning,turning)>.000001){
        pocket=mix(pocket,foamPockets(q1*6.5+curl,span),blend);
      }
      pocket*=resolved*(1.-wetFoam);
    }
    // Fine bubbles scatter skylight. Larger cells open windows to the
    // tinted water, with a brighter lip pointing toward the sun.
    let froth=skyTint()*(.31+.51*cells+.23*turbulence+.14*breaking)+lightColor()*(.087*l);
    let shade=1.-.27*contact-.12*(1.-coverage);
    white=mix(white,froth*shade*(1.+.45*pocket.y),water);
    foam*=1.-water*pocket.x*(.67-.31*coverage);
    if(v.roller.x>.001){
      let air=plungeFroth(p,pixel);
      let lift=sat(v.roller.x*1.5);
      let opacity=sat(g.fx.y*1.52)*lift*mix(1.,g.bubbleSkin.z*supply,wetFoam);
      let billow=plungeLight(air,n,l);
      let lace=sat(.51+.72*air.x+.16*air.z+.23*(air.y-.5));
      white=mix(white,billow*(1.+.19*pocket.y),lift);
      foam=max(foam,sat(opacity*lace));
    }
    if(wetFoam>0.&&g.fx.y>0.&&max(foam,deepBubbles)>.001){
      let froth=foamDetail(p,view,n,micro,v.foamVelocity,pixel,1.-moisture,l,coverage,v.roller.x,breaking);
      let near=sat(wetFoam*water);
      let damp=1.-moisture;
      let under=deepBubbles*g.bubbleBody.x*sat(g.fx.y*2.)*(.27+.73*moisture)*near;
      let tintLight=mix(skyTint(),tint, .63)*(.19+.32*l);
      color=mix(color,tintLight,sat(under)*(.82-.47*fresnel));
      let wetTint=mix(vec3f(1.),.32+.78*tint,g.bubbleBody.y*sat(.89-.48*l+.33*damp));
      let shell=white*froth.scattering*wetTint*g.bubbleLight.z;
      let specular=lightColor()*min(1.3,froth.gleam*1.8);
      let rimLight=(skyTint()*.77+.14*lightColor()*l)*froth.rim;
      white=mix(white,shell+rimLight+specular,near);
      foam*=mix(1.,froth.cover,near);
    }
  }
  foam=sat((foam+spirals*(.51+.71*turbulence))*(1.-.86*throat));
  if(g.skyPort.x>0.){
    let drift=portCurrent(p.xz,raw,discharge);
    foam=max(foam,drift*openWater()*sat(g.fx.y*2.));
    white+=drift*(.56*skyTint()+.081*lightColor());
  }
  color*=1.-throat*vec3f(.84,.67,.58);
  color=mix(color,white,foam*(1.-.92*metal));
  color+=strike(p,n,view,volume)+fireLight(p,n,view,volume,0.12);
  let baseColor=color;
  var sum=vec3f(0.);
  let phaseLimit=phaseCount(phases.weights);
  for(var layer=0;layer<phaseLimit;layer++){
    let part=phases.weights[layer];
    if(part<=0.){continue;}
    let materialPhase=phaseMaterial(layer);
    let materialID=materialPhase.w;
    let pigment=materialPhase.rgb;
    color=baseColor;
    if(syrupPhase(materialID)>0.){
      let ribbon=noise(q*.36+micro*.21);
      let hue=syrupPigment(materialID,pigment);
      let absorption=syrupTransmission(materialID,dist*3.4/g.surface.y);
      let body=hue*(.035+.12*l+.039*ribbon)*(.56+.78*turbulence);
      // At contact the depth texture sees the submerged strand. In the
      // zero-path limit its radiance must pass through without an added rim.
      let edgeLight=absorption*(1.-absorption)*g.sugar.x*(.08+.32*l)*vec3f(.9,.47,.062);
      let glaze=mix(body,bed,absorption)+edgeLight;
      let pocket=foamPockets(q*4.7+ribbon*.81,pixel*8.);
      let bubbles=g.sugar.y*smoothstep(.42,.76,ribbon)*(1.-smoothstep(.008,.047,pixel));
      let airLight=bubbles*(pocket.y*(.08+.34*l)-pocket.x*.23*glaze);
      let mirror=sat((.081+.93*fresnel)*g.coiling.w*g.waves.w*g.surface.w);
      let skyLight=environment(reflectedDir,.096);
      let round=smoothstep(.032,.37,length(v.normal.xz));
      color=mix(glaze+airLight,reflected+(.11+.42*round)*skyLight,mirror);
      color+=min(vec3f(2.),lightColor()*spec)*g.coiling.w*g.surface.w+foam*hue*g.sugar.z;
      color+=fireLight(p,n,view,glaze,.12)+strike(p,n,view,glaze);
    }
    if(materialID==3.){
      let drift=g.eye.w*g.slick.y;
      let tile=p.xz*g.slick.x*.51+vec2f(sin(drift*.31),-drift*.15);
      let vortex=vec2f(fbm(tile+drift*.043),fbm(tile*1.41-drift*.034+13.))-.5;
      // Disturb the skin at submerged ledges, wakes and the impact basin.
      let shear=.045+.22*air+.11*sat(v.foam.x);
      let region=tile+g.slick.z*(vortex+shear*micro+.13*bank);
      let body=fbm(region*1.2+1.2*fbm(region*1.74));
      let edge=sat(exp(-abs(body-g.slick.w)*31.)+.58*shore+.35*length(bank));
      let mask=smoothstep(g.slick.w-.06,g.slick.w+.046,body);
      let film=max(.06,1.+(body-.46)*1.59*g.oilSkin.y-.12*edge*g.oilSkin.x);
      let slick=slickFilm(g.resin.x*film,mu);
      let baseOil=mix(vec3f(.014,.006,.002),vec3f(.21,.062,.004),exp(-dist*g.tint.w));
      let illumination=.24+.34*skyTint()+.2*l+.19*min(reflected,vec3f(1.5));
      let rainbow=slick*g.resin.y*mask*(.048+.13*fresnel+.135*edge*g.oilSkin.x)*illumination;
      let mirror=sat((.12+fresnel)*g.waves.w*g.oilSkin.w);
      let highlight=ggx(n,view,g.oilSkin.z,f0)*l;
      let lamps=fixtureReflection(p,reflectedDir,g.oilSkin.z);
      color=mix(baseOil*(.52+.65*l)+rainbow,reflected+lamps,mirror)+lightColor()*highlight*.72+foam*.024;
      color+=fireLight(p,n,view,baseOil+rainbow,g.oilSkin.z)+strike(p,n,view,baseOil+rainbow);
    }
    if(materialID==6.){
      let curd=smoothstep(.47,.81,cells*.48+turbulence*.75);
      let beads=smoothstep(.74,.77,noise(q*3.+cells*4.))*curd;
      let cream=pigment*(.37+.24*l+.24*curd+.22*beads);
      color=mix(cream,reflected,sat(fresnel+.08)*g.waves.w)+lightColor()*spec*.54+foam*.12;
    }
    if(materialID==5.){
      // Fresh lava breaks the cooling crust at the actual second plunge.
      // Use the delayed rock impulse, independently of water-only foam.
      var renewal=exp(-.48*dot(delta,delta))*lane.y;
      if(g.rockLand[0].w+g.rockLand[1].w+g.rockLand[2].w>0.){
        let jets=vec4f(g.entrain.w,g.fallShape.xy,g.fallPath.w);
        let pressure=rockPressure(p.xz,g.impactAxis,jets,g.eye.w,g.rockLand).x;
        renewal=max(renewal,sat(4.*pressure));
      }
      let age=1.-.78*renewal;
      let rock=(p.xz-vec2f(.032,.16)*g.eye.w*g.cascade.x)*1.45+micro*.31;
      color=lavaSkin(rock,age,pixel*1.45)+reflected*.056;
    }
    if(materialID==7.){color*=vec3f(1.1,.56,.67);}
    if(materialID==8.){
      let clay=mix(vec3f(.19,.107,.07),vec3f(.41,.31,.25),g.air.x);
      let scum=smoothstep(.51,.81,turbulence*.68+cells*.47+shore*.31)*g.celestial.w;
      color=mix(color,clay*(.44+.4*l+.22*micro.x)+scum*vec3f(.25,.19,.1),.92);
      color+=reflected*fresnel*.47+lightColor()*spec*.45;
    }
    if(materialID==12.){
      let grit=noise(p.xz*168./g.sand.x);
      let dust=fbm(p.xz*9.1/g.sand.x+micro*.071);
      let sun=sat(dot(n,g.sun.xyz));
      let facet=pow(sat(grit*1.12),16.)*(1.-smoothstep(.009,.057,pixel/g.sand.x));
      let grains=mix(pigment,vec3f(.42,.173,.051),g.sand.y)*(.52+.39*dust+.47*grit);
      color=grains*(skyTint()*.45+lightColor()*.18*l*sun);
      color+=g.sand.z*lightColor()*facet*l*.19+reflected*(.021+.28*g.sand.y)*fresnel;
    }
    if(g.post.z==1.){color=n*0.5+0.5;}
    if(g.post.z==2.){color=mix(vec3f(0.03,0.13,0.38),vec3f(1.,0.55,0.07),sat(v.foam.y*5.+0.5));}
    if(g.post.z==3.){color=vec3f(dist*0.19);}
    if(materialID==13.||materialID==14.){
      let lane=(p.xz+vec2f(.061*sin(g.eye.w*.14),-g.eye.w*.37*g.sludge.z))/g.sludge.y;
      let raft=fbm(lane*2.18+micro*.15);
      let broken=noise(lane*26.8+raft*3.88);
      let slick=smoothstep(.57,.73,raft+.16*broken+.29*foam);
      let mud=contaminated(materialID,pigment,color,raft,broken,slick*(.32+.68*broken));
      if(g.cityBuild.w>0.){
        // A steep concrete bank shades the suspended sediment. Keep the
        // specular skin independent of the light emitted by the waste.
        let wallShade=smoothstep(.17,2.63,g.cityPlan.w-abs(p.x+.72));
        let light=(.47+.42*wallShade)*(1.-.46*ring.w);
        let surface=sat((.134+.74*fresnel)*g.waves.w*g.surface.w);
        color=mix(mud*light,reflected,surface)+lightColor()*spec*.27;
      }else{
        color=mix(mud,reflected,fresnel*.80)+lightColor()*spec*.27;
      }
    }
    if(materialID==11.){
      let solids=fbm(p.xz*8.+micro+g.eye.w*.05);
      color=pigment*(.25+.69*solids+.27*turbulence)*(.56+.51*l)+.08*reflected*fresnel+lightColor()*.062*spec;
    }
    if(materialID==10.){
      color=mix(vec3f(.12,.001,.003)*(.21+.69*turbulence+.41*foam),reflected,fresnel*.79)+lightColor()*spec*.44;
    }
    sum+=color*part;
  }
  color=sum+mixtureFoam(phases,cells);
  if(ring.z>0.){
    let bubbles=.29*skyTint()+.29*tint+.091*lightColor()+.163;
    color+=bubbles*ring.z*sat(2.*g.fx.y);
  }
  if(g.skipping.x>0.){
    for(var j=0;j<8;j++){
      let hit=g.rings[j];
      let age=g.eye.w-hit.z;
      if(hit.w<=0.||age<0.||age>=2.6){continue;}
      let r=distance(hit.xy,p.xz);
      let path=r-age*sqrt(g.physics.x*.64);
      let phase=path*g.skipping.w;
      let crest=.5+.5*cos(2.*PI*phase);
      let spectrum=.52+.48*cos(2.*PI*(g.skipping.y+g.eye.w*g.skipping.z+.11*phase+hit.z*.073+vec3f(0.,-.333,.333)));
      let energy=exp(-4.2*path*path-1.5*age)*(1.-smoothstep(2.25,2.6,age));
      color+=spectrum*(.11+crest*crest*crest)*energy*sqrt(hit.w)*g.skipping.x;
    }
  }
  if(g.wakeFx.y+g.wakeFx.z>0.&&v.glint>0.){
    // Wake height is coherent across the whole front, specular glints
    // appear only on local facets and gaps of clear water.
    let slope=sat(dot(n,g.sun.xyz));
    let microFacet=sat(dot(reflect(-view,n),g.sun.xyz));
    let scatter=smoothstep(.44,.78,.51*turbulence+.29*grainFoam+.2*(.5+micro.y));
    let fragment=mix(scatter,.18,smoothstep(.018,.082,pixel));
    let blocked=(1.-.86*sat(foam))*sat(.18+.82*l);
    let gleam=(.029+.39*fragment+1.09*pow(microFacet,46.))*blocked;
    let crest=v.glint*mix(1.,.37+.63*fragment,g.wakeFx.w);
    color=mix(color,vec3f(.72,.85,.91),g.wakeFx.y*crest*(.55+.45*turbulence));
    color+=lightColor()*g.wakeFx.z*v.glint*v.glint*max(.08,slope)*mix(1.,gleam,g.wakeFx.w);
  }
  color+=rig(p,n,view,volume,.11);
  if(!hard && g.checkArc.w>0.){
    let gloss=mix(board*(.62+.34*skyTint()),reflected,.12+.28*fresnel);
    color=mix(color,gloss,g.checkArc.w*(1.-.84*foam));
  }
  if(g.webShrine.z+g.webMill.z+g.webMill.w+g.webStudy.y+g.webOrbit.x+g.crt.x>0.){
    color=webPool(p,n,view,v.beacons,color);
  }
  // Project the four dominant suspended lenses along the incident ray.
  // The paraxial focus of a ball lens is nR / (2(n-1)) from its center.
  // Sample the footprint on the displaced surface. Defocus conserves the
  // integrated spot energy and a finite source caps the peak.
  if(g.sphereCast.x>0.){
    let elevation=max(.045,g.sun.y);
    let sky=max(0.,g.droplet.w)*smoothstep(.025,.16,g.sun.y);
    for(var i=0u;i<u32(g.sphereCast.z);i++){
      let ball=g.sphereCenters[i];
      let vToSphere=ball.xyz-p;
      let gap=max(0.,vToSphere.y-ball.w);
      let radius=max(.001,ball.w);
      let dark=g.sphereCast.y;
      let index=g.sphereCast.w;
      let depth=max(0.,dot(vToSphere,g.sun.xyz));
      let radial=vToSphere-g.sun.xyz*depth;
      let x2=dot(radial,radial)/(radius*radius);
      let btm=dot(vToSphere.xz,vToSphere.xz);
      let softRadius=radius+.32*gap;
      let ambience=exp(-btm/(softRadius*softRadius)-1.06*gap/radius);
      let shadowing=mix(.17,.65,dark)*ambience;
      let loss=sky*.48*l*exp(-1.4*x2)*mix(sat((index-1.)*2.),1.,dark);
      color*=1.-min(.75,(shadowing+loss)*g.sphereCast.x);
      if(x2<4. && sky>0. && dark<1. && index>1.){
        let focal=radius*index/(2.*(index-1.));
        let defocus=1.-depth/focal;
        let width=.032+defocus*defocus+.009*gap*gap;
        let beam=exp(-x2/width)/width;
        let flux=beam*sky*l*elevation*(.67+.33*sat(dot(n,g.sun.xyz)));
        let energy=.36*g.sphereCast.x*(1.-dark)*sat((index-1.)*3.8)*flux;
        color+=energy*(.12+color*.65)*solarColor();
      }
    }
  }
  if(!hard && g.checkBall.w>0.){color*=checkerShadow(p.xz);}
  if(g.ice.x*g.crystal.w>0.){
    // Stationary fracture network in pool space. The waterfall keeps an
    // open lead below the impact while shallows and sheltered banks glaze.
    let st=p.xz/g.crystal.x;
    let grainIce=fbm(st*1.78);
    let cover=g.crystal.w*g.ice.x;
    let glaze=smoothstep(.29,.61,cover+.19*shore+.21*grainIce-.22*air-.32*air*(1.-cover));
    if(glaze>0.){
      let domain=st*vec2f(.94,1.62)+.23*vec2f(fbm(st*2.87),fbm(st*4.74+15.))+.065*fbm(st*11.7);
      let q=floor(domain);
      var first=10.;
      var second=10.;
      for(var j=-1;j<=1;j++){for(var k=-1;k<=1;k++){
        let cell=q+vec2f(f32(j),f32(k));
        let m=dot(cell,vec2f(3.728,49.13));
        let center=cell+.13+.74*vec2f(hash(m),hash(m+17.));
        let d=distance(center,domain);
        second=min(second,max(first,d));
        first=min(first,d);
      }}
      let fissure=exp(-59.*(second-first))*smoothstep(.22,.68,grainIce);
      let hair=exp(-128.*abs(fbm(st*5.64+grainIce)-.54));
      let airIce=sat(.26*g.ice.z+g.frost.y*(grainIce*.6+.19*hair)+.18*shore);
      let transIce=exp(-vec3f(2.35,.76,.37)*g.crystal.z*(.21+cover)*(.45+grainIce));
      let blueIce=transIce*(skyTint()*.5+vec3f(.085,.18,.23));
      let snow=mix(blueIce,skyTint()*(.73+.26*l),airIce);
      let trapped=bed*transIce*(1.-airIce);
      let polished=mix(snow,trapped,g.ice.w*.54);
      let frost=vec3f(.42,.63,.76)*(fissure+.19*hair)*g.crystal.y*(.3+.5*l);
      let glass=mix(polished,reflected,.14+.5*fresnel)+frost+lightColor()*spec*.53;
      color=mix(color,glass,glaze);
    }
  }
  // Keep the visible submerged object ID through refraction.
  var paintedPool=waterPaint(color);
  if(g.neon.w>0.){paintedPool=neonPool(paintedPool,p,pixel);}
  var result=dyeLayer(paintedPool,Z_POOL,p,1.,surfaceSpeed,v.pos.xy,p.xz,pixel,true);
  // The post stage sees the depth of the submerged curtain. Carry foam
  // opacity in the fractional part of water tag 1 so it cannot cast
  // vertical occlusion streaks on the roller. The probe rounds to 1.
  let waterTag=1.+.25*max(sat(2.32*v.roller.x)*foam,select(0.,water,falling));
  if(join>0.){
    let curtain=textureLoad(opaque,vec2i(v.pos.xy),0);
    let rise=v.roller.x*(.04+.21*turbulence)*foam;
    let thin=water*(1.-smoothstep(.06,.82,filmAlpha))*(1.-smoothstep(.075,.48,length(v.bank)));
    let height=min(.27,.061+.098*foam+.019*micro.x+rise+.066*thin);
    let fade=smoothstep(.0,height,overlap);
    let weight=max(fade,smoothstep(.61,1.28,thickness));
    result=mix(result,curtain.rgb,weight);
    var gate=1.;
    if(g.coverage.y!=0.){
      let y=mix(1.,g.sand.y,finishShare(12.));
      let sheet=postGate(p.y,y,sheetSpeed(1.,freeOutlet(0u).z));
      gate=mix(postGate(p.y,1.,surfaceSpeed),sheet,weight);
    }
    return ZonePixel(vec4f(result,mix(waterTag,curtain.a,weight)),vec4f(0.,0.,0.,1.),vec4f(1.-weight,weight,0.,1.),vec4f(gate,0.,0.,1.));
  }
  if(hard){result=mix(textureLoad(opaque,vec2i(v.pos.xy),0).rgb,result,smoothstep(.0001,.0017,v.film));}
  var sample=zonePixel(vec4f(result,select(waterTag,seen,seen>=44.&&seen<64.)),Z_POOL);
  sample.matte.r=postGate(p.y,1.,surfaceSpeed);
  if(g.pondFilm.x+g.pondFilm.y>0.){
    let calm=(1.-smoothstep(.07,.52,foam+v.roller.x+.57*abs(v.riseSpeed)))*(1.-.19*pads.w);
    sample=pondLayer(sample,p,n,pixel,calm,l,surfaceSpeed,v.pos.xy);
  }
  sample.color=vec4f(sample.color.rgb*(1.-pads.z),sample.color.a);
  if(byHat && g.hatFelt.y>0.){
    let d=(p.xz-g.hat.xy)/g.hat.z-vec2f(sin(g.hat.w),cos(g.hat.w))*.54;
    let spill=.009*g.hatFelt.y*(1.-smoothstep(1.,4.,dot(d,d)))/(.16+dot(d,d));
    sample.color+=vec4f(vec3f(.145,.92,.87)*spill,0.);
  }
  return sample;
}

// Trace a refracted sun ray from each moving grid vertex down to terrain.
// The receiver projection folds where rays cross. Additive blending sums
// the footprints and the Jacobian scales flux inversely with their area.
@group(1) @binding(4) var sunMap:texture_2d<f32>;
@group(1) @binding(5) var<storage,read> terrainHeight:array<f32>;
struct Beam{
 @builtin(position) position:vec4f,
 @location(0) source:vec2f,
 @location(1) strength:f32,
 @location(2) @interpolate(flat) spectrum:vec3f,
}
fn receiver(p:vec2f)->f32{
 if(g.checkTone.y>0.){return floorSample(p).x;}
 let uv=(p-vec2f(0.,g.pool.y))/g.pool.x+.5;
 let cellId=vec2u(clamp(uv*256.,vec2f(0.),vec2f(255.)));
 return min(-.04,terrainHeight[cellId.y*256u+cellId.x]);
}
// Each colour refracts through the same surface. Evaluate the wave stencil
// once per vertex, including the last row and column. Preserve the raw
// slope, foam and unwarped height at full precision in one vec4.
@group(1) @binding(6) var<storage,read_write> raySurface:array<vec4f>;
@compute @workgroup_size(64)
fn prepareRays(@builtin(global_invocation_id) gid:vec3u){
 let side=u32(g.detail.x)+1u;
 if(gid.x>=side*side){return;}
 let v=waveVertex(gid.x);
 raySurface[gid.x]=vec4f(v.normal.xz,v.foam);
}
@vertex fn rayVS(@builtin(vertex_index) id:u32,@builtin(instance_index) band:u32)->Beam {
 // Binding zero contains the prepared field only in this pass.
 let v=field[id];
 let n=u32(g.detail.x);
 let coord=gridPosition(vec2i(i32(id%(n+1u)),i32(id/(n+1u))),n);
 let p=warp(vec3f(coord.x,v.w,coord.y));
 // Spectral bands refract separately. A flat receiver and a vertical sun
 // produce a white focus. The colors separate as the ray path lengthens.
 let spectrum=select(vec3f(1.),select(vec3f(0.),vec3f(1.),vec3u(band)==vec3u(0,1,2)),g.focusRays.w>0.);
 let index=max(1.,g.fluid.w+vec3f(-.0033,0.,.006)[band]*g.focusRays.w);
 let dir=refract(-normalize(g.sun.xyz),normalize(vec3f(v.x,1.,v.y)),1./index);
 let slope=dir.xz/max(.13,-dir.y);
 let first=p.xz+slope*max(.02,p.y-receiver(p.xz));
 let landing=p.xz+g.focusRays.y*slope*max(.02,p.y-receiver(first));
 let offset=vec2f(0.,g.pool.y);
 let uv=(landing-offset)/g.pool.x;
 let incident=(p.xz-offset)/g.pool.x;
 return Beam(vec4f(uv*vec2f(2.,-2.),0.,1.),incident,sat(1.-.84*v.z),spectrum);
}
@fragment fn rayFS(v:Beam)->@location(0) vec4f{
 let x=dpdx(v.source)*g.lensTrim.z;
 let y=dpdy(v.source)*g.lensTrim.z;
 let flux=abs(x.x*y.y-x.y*y.x);
 return vec4f(min(6.,pow(min(8.,flux),g.expose.x))*v.spectrum*v.strength,1.);
}
fn sampleBeam(p:vec2f,unit:f32)->vec3f{
 let r=unit*g.focusRays.z*vec2f(1.,0.);
 let uv=clamp(p,vec2f(r.x+unit),vec2f(1.-r.x-unit));
 let a=textureSampleLevel(sunMap,linear,uv,0.).rgb;
 if(g.focusRays.z<.01){return a;}
 return .4*a+.15*(
 textureSampleLevel(sunMap,linear,uv+r,0.).rgb+
 textureSampleLevel(sunMap,linear,uv-r,0.).rgb+
 textureSampleLevel(sunMap,linear,uv+r.yx,0.).rgb+
 textureSampleLevel(sunMap,linear,uv-r.yx,0.).rgb);
}

// Secondary bounce into small curved reflectors. Use the very same wave
// vertices, crests, pigments and wet boundary. Stop before recursively
// sampling the mirrored camera or the reflecting metal itself.
@fragment fn probePoolFS(v:Pool)->@location(0) vec4f {
  if(v.foam.x<0.||(g.checkTone.y>0.&&v.film<.0001)){discard;}
  let n=normalize(v.normal);
  let view=normalize(mirrorEye()-v.world);
  let mu=sat(dot(view,n));
  let glint=reflect(-view,n);
  let visibility=shadow(v.world);
  let metal=ingredientShare(2.);
  let water=pouredTint();
  let spec=mix(schlick(.021,mu),.82,metal);
  let sky=environment(glint,.17);
  let direct=lightColor()*visibility;
  let diffuse=.37*skyTint()+.42*direct*sat(dot(n,g.sun.xyz));
  let foam=sat(v.foam.x*g.fx.y)*(1.-metal);
  let silver=mix(sky*.74,sky,metal)+fixtureReflection(v.world,glint,.14)*.35;
  let radiance=mix(diffuse*water,silver,spec)+direct*min(1.5,ggx(n,view,.19,mix(.021,.64,metal)));
  let surface=mix(radiance,diffuse*1.36,foam);
  return vec4f(atmospheric(v.world,gradeTarget(max(surface,vec3f(0.)),g.waterGrade)),1.);
}
`;var Vt=`// Inner surface of the existing moving mesh. Cosines are measured on
// the liquid side. Above the critical angle the refracted ray vanishes.
fn internalInterface(cosine:f32,ior:f32)->vec2f{
  let ci=clamp(cosine,0.,1.);
  let ratio=max(1.,ior);
  if(ratio==1.){return vec2f(0.,ci);}
  let transmitted=1.-ratio*ratio*(1.-ci*ci);
  if(transmitted<=0.){return vec2f(1.,0.);}
  let ct=sqrt(transmitted);
  let rs=(ratio*ci-ct)/(ratio*ci+ct);
  let rp=(ci-ratio*ct)/(ci+ratio*ct);
  return vec2f(.5*(rs*rs+rp*rp),ct);
}

// Follow rays out of the current field of view gracefully. Waterfalls
// and nearby objects can supply the light until the ray leaves the screen.
// The scene sky or scattered bed light fills the missing directions.
fn interfaceScene(origin:vec3f,direction:vec3f,above:bool,fallback:vec3f)->vec3f{
  var near=0.;
  var travel=.055;
  // Stop at comparable world distances on both budgets. Six coarse
  // steps stopped at 6.5 m, losing the crest and tall arches on Low.
  let steps=select(7,10,g.post.w>0.);
  for(var j=0;j<steps;j++){
    let q=origin+direction*travel;
    let clip=g.vp*vec4f(q,1.);
    if(clip.w<.07||clip.z>clip.w||any(abs(clip.xy)>vec2f(clip.w))){break;}
    let uv=.5+clip.xy/clip.w*vec2f(.5,-.5);
    if(readDepth(uv)<clip.z/clip.w){
      var far=travel;
      for(var step=0;step<4;step++){
        let t=.5*(near+far);
        let p=origin+direction*t;
        let lookup=project(p);
        let delta=point(lookup,readDepth(lookup))-g.eye.xyz;
        if(dot(delta,delta)<dot(p-g.eye.xyz,p-g.eye.xyz)){far=t;}else{near=t;}
      }
      let hit=origin+direction*far;
      let s=project(hit);
      let surface=point(s,readDepth(s));
      let edge=min(s,1.-s);
      let accept=select(origin.y-surface.y,surface.y-origin.y,above);
      let trust=smoothstep(.0,.07,min(edge.x,edge.y))*smoothstep(-.05,.06,accept)*
        (1.-smoothstep(.14,.58,distance(hit,surface)/(.6+far)));
      let color=textureSampleLevel(opaque,linear,s,0.).rgb;
      if(above){return mix(fallback,color,trust);}
      let absorption=vec3f(1.52,.58,.43)*g.tint.w/max(.045,g.surface.y);
      return mix(fallback,color,trust*exp(-far*absorption));
    }
    near=travel;
    travel=travel*select(2.36,1.73,g.post.w>0.)+.047;
  }
  return fallback;
}

fn belowSurface(v:Pool,n:vec3f,view:vec3f,pixel:f32)->ZonePixel{
  let p=v.world;
  let incident=-view;
  let normal=normalize(mix(v.normal,n,.76));
  // The facet must face into the arriving ray even at a grazing crest.
  let cosine=sat(dot(incident,normal));
  let optical=internalInterface(cosine,g.fluid.w);
  let reflected=reflect(incident,-normal);
  let pigment=pouredTint();
  let bed=(.23*pigment+vec3f(.014,.051,.048))*(.34+.66*g.droplet.w);
  let bounced=interfaceScene(p,reflected,false,bed);
  var color=bounced;
  if(optical.x<1.){
    let exit=incident*g.fluid.w+normal*(optical.y-g.fluid.w*cosine);
    let outside=interfaceScene(p,exit,true,sky(exit));
    color=mix(outside,bounced,optical.x);
  }
  let coverage=sat(max(v.foam.x*.83,v.roller.x*.91)*g.fx.y);
  let cell=ripples(p.xz*31.+p.y*6.-v.foamVelocity*.34);
  let bubbles=smoothstep(.17,.86,coverage+(.2*cell-.08)*(1.-smoothstep(.013,.082,pixel)));
  let cold=g.ice.x*(1.-.48*g.ice.w);
  let scatter=vec3f(.76,.9,.93)*(.14+.42*g.droplet.w);
  let rim=pow(1.-cosine,3.);
  color=mix(color,scatter*(.82+.35*cell),sat(bubbles+cold));
  color=mix(color,bed*1.82,sat(.12*rim+.61*(1.-openWater())*(1.-g.ice.x)));
  return gradeSample(vec4f(color,1.+.25*bubbles),Z_POOL,p.y,1.,length(v.foamVelocity),v.pos.xy);
}
`;var Wt=`// Water drains in the image plane after an exit. Keep the lens pinned
// to the film, including Photo's interleaved samples and camera rolls.
fn dripLayer(uv:vec2f,tiles:f32,seed:f32,age:f32)->vec3f{
  let grid=uv*tiles;
  let lane=floor(grid.x);
  let slip=hash(lane*.95+seed);
  let fall=(.044+.66*slip*slip)*age/(1.+.24*age);
  let q=grid-vec2f(0.,fall*tiles);
  let cell=floor(q);
  let key=cell.x*23.14+cell.y*87.37+seed;
  let salt=hash(key);
  if(salt<.49){return vec3f(0.);}
  let radius=.048+.188*pow(hash(key+3.),2.);
  let stretch=1.+.77*slip;
  // Keep the full stretched contour in its cell as the drop drains.
  let margin=vec2f(1.,stretch)*radius+.012;
  let offset=margin+vec2f(hash(key+2.),hash(key+5.))*(1.-2.*margin);
  let delta=fract(q)-offset;
  let p=delta*vec2f(1.,1./stretch)/radius;
  let d=length(p);
  let edge=smoothstep(.06,.79,1.-d);
  let lip=1.-smoothstep(.0,.16,abs(d-.78));
  let power=(salt-.49)*1.9;
  let normal=p*(.68*edge+.42*lip)*power;
  let glint=lip*power*max(0.,dot(p,vec2f(-.31,-.96)));
  return vec3f(-normal*radius/tiles,glint*.68);
}

fn drainingFilm(uv:vec2f)->vec3f{
  let age=g.diveGlass.y;
  let amount=g.diveGlass.x*(1.-g.dive.w);
  let aspect=vec2f(g.screen.x/g.screen.y,1.);
  let xy=uv*aspect;
  let fine=dripLayer(xy,22.,873.,age);
  let coarse=dripLayer(xy,9.,41.,age);
  let streak=exp(-age*3.8);
  let flow=xy*vec2f(31.,11.)-vec2f(.1,11.)*age;
  let film=vec2f(noise(flow),noise(flow+43.))-.5;
  return amount*vec3f((fine.xy+coarse.xy*1.22+.016*film*streak)/aspect,
                      (fine.z+coarse.z)*(.12+.62*g.droplet.w));
}

// Distance through a locally flat optical boundary. The actual exit
// direction comes from the tessellated mesh, not this path estimate.
fn waterPath(signedDepth:f32,up:f32,range:f32)->f32{
  if(signedDepth<=0.){return 0.;}
  if(up<=0.){return range;}
  return min(range,signedDepth/up);
}

// Intersect the moving long waves with the *near plane*. Reconstructing
// the lens from the inverse projection also follows camera roll and crops.
// x = water above the glass in metres, yz = bend in full-frame UV.
fn wetEdge(uv:vec2f)->vec3f{
  let samplePoint=passUV(uv);
  let p=g.inv*vec4f(samplePoint*vec2f(2.,-2.)+vec2f(-1.,1.),0.,1.);
  let glass=p.xyz/p.w;
  let pin=g.eye.xz;
  let scale=g.waves.x*(1.-g.crystal.w*smoothstep(.35,.96,g.ice.x));
  let local=whirlSurface(glass.xz)+scale*poolSwell(glass.xz);
  let eye=whirlSurface(pin).x+scale*poolSwell(pin).x;
  // The listener includes large wakes. Keep that level as the origin
  // and compute only the change along the small patch swept by the lens.
  let delta=clamp(local.x-eye,-.047,.047);
  let line=g.dive.y+delta-glass.y;
  if(abs(line)>.008){return vec3f(line,0.,0.);}
  let ripple=noise(glass.xz*96.+vec2f(.66,.24)*g.eye.w);
  let distance=line+(ripple-.5)*.00165;
  let edge=1.-smoothstep(.0004,.0066,abs(distance));
  let normal=normalize(vec3f(-local.y,1.,-local.z));
  let direction=vec2f(-dot(g.inv[0].xyz,normal),dot(g.inv[1].xyz,normal));
  let axis=direction/max(length(direction),.06);
  let shift=(.028+.022*ripple)*edge*tanh(790.*distance)*sat(3.*(g.fluid.w-1.));
  return vec3f(distance,shift*axis*vec2f(g.screen.y/g.screen.x,1.));
}

fn divePath(c:vec3f,uv:vec2f,line:f32)->vec3f{
  let samplePoint=passUV(uv);
  let direction=ray(samplePoint);
  let z=sampleZ(uv);
  let hit=g.inv*vec4f(samplePoint*vec2f(2.,-2.)+vec2f(-1.,1.),z,1.);
  let range=min(50.,distance(g.eye.xyz,hit.xyz/max(.00001,hit.w)));
  let depth=g.dive.z;
  let meniscus=1.-smoothstep(.00015,.00165,abs(line));
  // The camera's 7 cm near plane can straddle the surface. Smooth only
  // the narrow strip cut by the glass, leaving distant detail intact.
  let submerged=smoothstep(-.0021,.0021,line);
  let path=waterPath(max(.0,max(line,depth)),direction.y,range);
  let pigment=pouredTint();
  let density=g.tint.w/max(.05,g.surface.y);
  let absorption=vec3f(1.17,.495,.458)-min(pigment,vec3f(.72))*.52;
  let rayLight=vec3f(.045,.063,.065);
  let trans=exp(-path*(absorption*density+rayLight));
  let head=sat(dot(direction,g.sun.xyz));
  let level=whirlSurface(g.eye.xz).x;
  let floor=exp(-.22*max(0.,level-g.eye.y));
  let scatter=vec3f(.009,.044,.058)+(.17*g.droplet.w+.094)*pigment;
  let light=(.54+.46*floor)*(.53+.64*sat(direction.y+.42))*(.38+g.droplet.w);
  var shafts=vec3f(0.);
  if(g.sun.y>.025&&path>.02&&g.river.y>0.){
    // Three world-space quadrature positions sample the same shaft field
    // as the camera moves. The dark bands follow the pool's swell clock.
    let sunray=refract(-normalize(g.sun.xyz),vec3f(0.,1.,0.),1./g.fluid.w);
    let axis=sunray.xz/min(-.16,sunray.y);
    var weight=0.;
    for(var i=0;i<3;i++){
      let p=g.eye.xyz+direction*min(11.,path)*(.156+.344*f32(i));
      let crossing=p.xz+(level-p.y)*axis;
      let offset=poolSwell(crossing).yz;
      let light=fbm(crossing*1.65+offset*1.12+.044*g.eye.w);
      let distanceBelow=max(.0,level-p.y);
      weight+=smoothstep(.4,.72,light)*exp(-.45*distanceBelow);
    }
    shafts=weight*(.002+.016*pow(head,10.))*g.river.y*sat(4.*g.sun.y)*
      lightColor()*vec3f(.19,.77,.99)*floor;
  }
  let color=c*trans+(1.-trans)*(scatter*light+shafts);
  return mix(c,color,submerged)*(1.-.42*meniscus)+meniscus*vec3f(.027,.1,.105);
}
`;var Ot=`// Use the existing alpha pass and its scene depth. Each parcel owns a
// stable location, size and rise clock, including while density changes.
const SPRAY_AIR=15.;
const SPRAY_PLUME=16.;

// At the foot of the sheet, entrained air moves *down* first. Use
// the same split ribbons, curved impact line and pulse as the roller.
// Small bubbles are drawn in groups below their resolvable diameter.
fn entrainedAir(id:u32,i:u32,a:vec4f,b:vec3f)->SprayParticle{
  let feed=max(0.,arrivalFlow(1.)*flowPulse(g.cascadePhase.x-g.physics.z));
  let flow=sqrt(feed/10.5);
  let power=plungePower(flow)*sqrt(max(0.,g.hydraulic.y));
  let axis=g.impactAxis;
  let stream=vec2f(-axis.y,axis.x);
  let radius=landingRadius(flow,g.ice.x,g.impactSpan);
  let reach=mix(axis.w*(1.48+.75*flow),3.02,g.impactSpan.w);
  let x=(2.*a.x-1.)*radius;
  let start=vec2f(-.53+.38*g.jetFlight.x,-3.14+reach)+axis.xy*x;
  let band=landing(start,g.jetFlight.x,flow,g.ice.x,g.impactSpan,axis);
  let lane=impactLane(band,radius,axis,g.fallRibbons,g.fallShape.x,g.fallNotches);
  let tongue=plungeTongue(x,1.-g.cascadePhase.y);
  let thrown=plungeThrow(tongue,power);
  let drive=sat(power*1.74)*lane.y*openWater();
  let ripple=.28+.72*tongue.x;
  let limit=min(.9*max(.1,g.pool.z+poolStage()),.14+power*(.51+1.06*b.z));
  let speed=.68+.58*b.y;
  let t=fract(a.z+g.eye.w*speed*sqrt(.1*g.physics.x)/3.8);
  let turn=t*(1.78-.78*t);
  let depth=4.*turn*(1.-turn)*limit*(.54+.46*ripple);
  let yaw=6.283185*(b.y+turn*1.7);
  let width=(.14+.71*turn)*axis.z;
  let offset=thrown-lane.x*axis.z+turn*(.32+power)+width*(a.y-.5);
  let swirl=vec2f(cos(yaw),sin(yaw))*(.03+.13*b.x)*(turn+.3);
  let xz=start+stream*offset+swirl;
  let surface=whirlSurface(xz).x+poolSwell(xz).x*g.waves.x;
  let p=vec3f(xz.x,surface-depth,xz.y);
  let d=distance(p,g.eye.xyz);
  let fade=smoothstep(.17,.58,d)*(1.-smoothstep(11.,24.,d))*smoothstep(0.,.12,t)*(1.-smoothstep(.51,1.,t));
  let air=mix(1.,g.bubbleBody.x*sat(g.bubbleFeed.x*1.5),g.bubbleSkin.x);
  let alpha=sat(g.dive.w*drive*fade*ripple*air*sat(g.fx.y*2.));
  let packet=i%2u==0u;
  let cell=clamp(g.bubbleCell.x,.004,.06);
  let size=select(cell*(.26+.43*a.w),(.045+.12*a.w)*(.68+.4*turn),packet);
  let axes=size*vec2f(1.,select(.83,1.54-.71*t,packet));
  var bubble=billboard(id,warp(p),axes,select(SPRAY_AIR,SPRAY_PLUME,packet),alpha,.51*sin(yaw));
  bubble.speed=speed;
  return sprayParticle(bubble,vec4f(axes,t,b.x));
}

fn immersedBubble(id:u32,i:u32)->SprayParticle{
  let seed=f32(i)*1.91+1147.;
  let a=vec4f(hash(seed),hash(seed+4.),hash(seed+11.),hash(seed+23.));
  let b=vec3f(hash(seed+99.),hash(seed+57.),hash(seed+282.));
  if(i%3u==0u){return entrainedAir(id,i,a,b);}
  let variance=mix(.5,a.w,g.bubbleCell.y);
  let radius=clamp(g.bubbleCell.x,.004,.059)*(.17+1.4*variance*variance*variance);
  let speed=min(.6,sqrt(3.3*radius*max(0.,g.physics.x))/(1.+.58*g.fluid.y));
  let column=max(.3,min(5.,g.pool.z+poolStage()));
  let lift=fract(a.z+g.eye.w*speed/column);
  let age=lift*column;
  let origin=(a.xy-.5)*min(18.,g.pool.x-.2)+vec2f(0.,5.);
  let wave=(1.3+3.1*b.x)*age+6.28*b.y;
  let drift=vec2f(.09*sin(wave),.06*cos(1.6*wave))+.073*age*vec2f(b.y-.5,g.river.x);
  let xz=origin+drift;
  let ceiling=whirlSurface(xz).x+poolSwell(xz).x*g.waves.x;
  let p=vec3f(xz.x,ceiling-(1.-lift)*column,xz.y);
  let d=distance(p,g.eye.xyz);
  let strain=bubbleStrain(radius,speed);
  let flatten=1.+strain*(.45+.13*sin(3.25*wave));
  let axes=radius*vec2f(flatten,1./flatten);
  let fade=smoothstep(.12,.40,d)*(1.-smoothstep(5.,13.,d))*smoothstep(.01,.26,age)*
    smoothstep(radius,radius+.052,ceiling-p.y)*g.dive.w*openWater();
  let weight=fade*(.51+.48*b.z);
  var air=billboard(id,warp(p),axes,SPRAY_AIR,weight,.42*strain*cos(wave));
  air.speed=speed;
  return sprayParticle(air,vec4f(axes,lift,seed));
}

fn airFilm(v:SprayParticle,footprint:f32)->ZonePixel{
  let radius=length(v.uv);
  if(v.attrs.y<.002||radius>=1.){discard;}
  if(v.attrs.x==SPRAY_PLUME){
    let q=v.uv*2.47+vec2f(v.grain.w*223.+v.grain.z,v.grain.w*41.-2.7*v.grain.z);
    let roll=noise(q);
    let fine=mix(noise(3.3*q+roll),.5,smoothstep(.13,.43,footprint));
    let edge=1.-smoothstep(.02,.83+.17*roll,radius);
    let alpha=v.attrs.y*edge*edge*(.069+.34*roll*fine);
    let pearl=mix(vec3f(.31,.63,.68),vec3f(.87,.97,.94),fine)*(.22+.73*g.droplet.w);
    return gradeSample(vec4f(pearl,alpha),Z_POOL,v.world.y,1.,v.speed,v.pos.xy);
  }
  let z=sqrt(max(0.,1.-radius*radius));
  let fresnel=schlick(.021,z);
  let top=dot(v.uv,vec2f(-.38,.91));
  let width=max(.07,min(.36,footprint));
  let rim=1.-smoothstep(.0,.19+width,abs(radius-.82));
  let spark=pow(sat(.76*top+.65*z),48.);
  let light=.17+1.06*sat(top)+.42*sat(-top);
  let c=vec3f(.048,.215,.249)*(.3+top*.2)+
    vec3f(.66,.96,1.)*(.24+g.droplet.w)*light*(.95*rim+fresnel+2.21*spark);
  let alpha=sat(.108+.62*rim+spark+fresnel)*(1.-smoothstep(1.-width,1.,radius))*v.attrs.y;
  return gradeSample(vec4f(c,alpha),Z_POOL,v.world.y,1.,v.speed,v.pos.xy);
}
`;var Mt=`// The exposed zinc edge between the upper monitor and the arched gallery.
// stationHalls holds the inset window crown, .26 m below the cornice.
fn shiftDeck()->vec3f{
  return vec3f(g.stationSite.x,g.stationHalls[0].z+.48,g.stationHalls[0].w-.8);
}
struct Crossing {
  x:f32, z:f32, phase:f32, speed:f32, direction:f32,
}
fn crossing(id:f32)->Crossing {
  let seed=hash(34.7*g.roofShift.w+1.);
  let speed=1.13+.136*seed+.019*id;
  let t=g.roofShift.z-id*(1.55+.27*seed);
  let direction=select(1.,-1.,fract(g.roofShift.w*.5)>.25);
  let travel=speed*t;
  let phase=fract(travel/((1.282-.062*id)*(1.-.04*id))+.57*id);
  // Shift weight over the loaded leg, without moving its boot.
  let z=(id-.5)*.139+.029*sin(2.*PI*phase);
  return Crossing(travel-5.52,z,phase,speed,direction);
}
fn shiftTurn(a:f32)->mat2x2f {
  let c=cos(a);
  let s=sin(a);
  return mat2x2f(c,s,-s,c);
}
fn joint(d:vec2f)->mat2x2f {
  let axis=normalize(d);
  return mat2x2f(-axis.y,axis.x,-axis.x,-axis.y);
}
struct Step {
  ankle:vec2f, pitch:f32,
}
fn bootStep(u:f32,stride:f32)->Step {
  // The horizontal velocity cancels walking speed for the stance phase.
  // During double support the heel and toe are the two rotation centres.
  let swing=sat((u-.594)/.406);
  let dx=stride*(.297-u+smoothstep(0.,1.,swing));
  let pitch=.164*(1.-smoothstep(0.,.096,u))-.576*smoothstep(.452,.594,u)+
    .74*smoothstep(.133,.933,swing);
  let pivot=vec2f(select(.195,-.093,pitch>0.),-.105);
  let lift=sin(PI*swing);
  let p=vec2f(dx,.105+lift*lift*(.121-.051*swing));
  return Step(p+pivot-shiftTurn(pitch)*pivot,pitch);
}

struct ShiftPoint {
  @builtin(position) pos:vec4f,
  @location(0) world:vec3f,
  @location(1) normal:vec3f,
  @location(2) bindPos:vec3f,
  @location(3) @interpolate(flat) info:vec4f,
}
@vertex fn shiftVS(v:Geometry,@builtin(instance_index) instance:u32)->ShiftPoint{
  let id=f32(instance);
  let part=i32(abs(v.kind.y));
  var n=v.n;
  var p=v.p;
  var speed=0.;
  var span=0.;
  if(part>0){
    let walk=crossing(id);
    if(abs(walk.x)>5.53){
      return ShiftPoint(vec4f(0.,0.,-1.,1.),vec3f(0.),n,p,vec4f(0.));
    }
    speed=walk.speed;
    span=walk.x;
    let side=sign(v.kind.y);
    let u=fract(walk.phase+select(0.,.5,side<0.));
    let a=2.*PI*u;
    let cycle=2.*PI*walk.phase;
    let step=bootStep(u,1.282-.062*id);
    let hip=vec2f(.024*cos(a),.929-.022*cos(cycle*2.-.24));
    let torso=vec2f(0.,hip.y);
    let lean=-.077+.012*cos(cycle*2.);
    var center=torso;
    var turn=shiftTurn(lean);
    var lateral=0.;
    if(part==1){
      // Counter-rotate the shoulder line against the advancing hip.
      let shoulders=shiftTurn(.156*cos(a-.16));
      let seam=shoulders*p.xz;
      let outward=shoulders*n.xz;
      p=vec3f(seam.x,p.y,seam.y);
      n=vec3f(outward.x,n.y,outward.y);
    }else if(part==2){
      center+=turn*vec2f(.031,.496);
      // A brief glance over the rail as the worker reaches midspan.
      let head=shiftTurn(.035+.016*sin(cycle*2.)+.47*walk.direction*
        (1.-smoothstep(.28,1.76,abs(walk.x-.43-.94*id))));
      let gaze=head*p.xz;
      let normal=head*n.xz;
      p=vec3f(gaze.x,p.y,gaze.y);
      n=vec3f(normal.x,n.y,normal.y);
      turn=shiftTurn(-.083+.045*sin(.8*walk.x+id)-.048*id);
    }else if(part>=3 && part<=5){
      // Two-link inverse kinematics. Solve the knee from fixed thigh and
      // shin lengths. The ankle remains attached to the planted sole.
      let reach=step.ankle-hip;
      let d=length(reach);
      let near=(.44*.44-.427*.427+d*d)/(2.*d);
      let bend=sqrt(max(0.,.44*.44-near*near));
      let knee=hip+(reach*near+vec2f(-reach.y,reach.x)*bend)/d;
      center=hip;
      turn=joint(knee-hip);
      if(part==4){
        center=knee;
        turn=joint(step.ankle-knee);
      }else if(part==5){
        center=step.ankle;
        turn=shiftTurn(step.pitch);
      }
      lateral=.099*side-.029*sin(cycle)/(1.-.04*id);
    }else if(part>5){
      // Arms swing opposite the advancing thigh. The forearm trails
      // the shoulder and retains flex through the rear of the stroke.
      let arm=-.133-(.337-.054*id)*cos(a-.16-.091*id);
      center+=vec2f(.034-.039*cos(a),.442-.012*cos(a));
      turn=shiftTurn(arm);
      lateral=.209*side;
      if(part==7){
        center+=turn*vec2f(0.,-.294);
        turn=shiftTurn(arm+.407-.132*cos(a-.45)+.036*sin(2.*a)+.064*id);
        lateral=.231*side;
      }
    }
    let xy=center+turn*p.xy;
    let scaled=1.-.04*id;
    let signX=walk.direction;
    p=vec3f(signX*(walk.x+xy.x*scaled),xy.y*scaled,signX*(walk.z+(p.z+lateral)*scaled));
    let rotated=turn*n.xy;
    n=vec3f(signX*rotated.x,rotated.y,signX*n.z);
  }
  let point=warp(shiftDeck()+p);
  return ShiftPoint(clip(point),point,n,v.p,vec4f(v.kind.x,id,speed,span));
}

// Restrict the moving contact and soft directional shadow to this landing.
// This does not invalidate the much larger static bank shadow map.
fn roofContact(point:vec3f)->f32{
  let p=point-shiftDeck();
  if(abs(p.y)>.004 || abs(p.z)>.98 || abs(p.x)>6.2 || g.roofShift.z>13.){return 1.;}
  var shade=1.;
  for(var i=0.;i<min(2.,g.roofShift.x);i+=1.){
    let walk=crossing(i);
    if(abs(walk.x)>5.53){continue;}
    let delta=(p.xz*walk.direction-vec2f(walk.x,walk.z))/(1.-.04*i);
    if(abs(delta.x)>3.2){continue;}
    var occlusion=.23*exp(-dot(delta,delta)*6.);
    for(var side=0.;side<2.;side+=1.){
      let boot=bootStep(fract(walk.phase+.5*side),1.282-.062*i);
      let q=(delta-vec2f(boot.ankle.x+.044,.099-.198*side-.029*sin(walk.phase*2.*PI)/(1.-.04*i)))*vec2f(6.,10.);
      occlusion+=.72*exp(-dot(q,q)-8.*max(0.,boot.ankle.y-.105));
    }
    let light=-walk.direction*g.sun.xz/max(.38,g.sun.y);
    let t=clamp(dot(delta,light)/max(.001,dot(light,light)),.0,1.56);
    let dist=delta-light*t;
    let silhouette=exp(-dot(dist,dist)/( .029+.025*t));
    let cover=.49*g.detail.w*sat(g.droplet.w)*silhouette;
    shade*=1.-min(.91,occlusion+cover);
  }
  return shade;
}

@fragment fn shiftFS(v:ShiftPoint)->ZonePixel{
  let p=v.world;
  let eye=scenePoint(g.eye.xyz);
  let view=normalize(eye-p);
  let n=normalize(v.normal);
  let id=u32(v.info.x);
  let pair=v.info.y;
  let fabric=array<vec3f,13>(
    vec3f(.037,.062,.084),vec3f(.88,.183,.024),vec3f(.78,.83,.72),
    vec3f(.043,.029,.018),vec3f(.309,.142,.077),vec3f(.94,.635,.089),
    vec3f(.014,.019,.024),vec3f(.018,.041,.048),vec3f(.048,.085,.091),
    vec3f(.224,.233,.226),vec3f(.71,.61,.463),vec3f(.217,.081,.039),vec3f(.114,.122,.117));
  var base=fabric[id];
  let local=v.bindPos;
  let grain=noise(local.xy*vec2f(76.,135.)+local.z*73.);
  if(id<2u){
    if(id==1u){base=mix(base,vec3f(.84,.532,.059),pair);}
    base*=.86+.18*grain+.088*sin(97.*local.y+31.*local.z+4.*grain);
  }
  if(id==5u){base=mix(base,vec3f(.84,.846,.795),pair);}
  let rough=select(select(.76,.43,id>4u),.19,id==7u);
  let sky=skyTint()*(.28+.17*n.y)*g.ambient.x+vec3f(.067,.081,.095);
  let l=shadow(p+n*.012);
  let sun=lightColor()*l;
  let ndl=sat(dot(n,g.sun.xyz));
  let fresnel=pow(1.-sat(dot(n,view)),3.);
  var c=base*(sky+sun*(.29*ndl))+sun*ggx(n,view,rough,.037)*.36;
  let bay=stationBay(p);
  c+=stationSpill(bay,n,base);
  c+=rig(p,n,view,base,rough);
  if(v.info.z>0.){
    let wall=bayPower(bay.id)*g.stationLight.w;
    c+=base*(.109+wall*(.16+.33*sat(-n.z)));
    c+=(vec3f(.064,.088,.119)+.159*wall)*fresnel;
    if(id==2u){c+=base*(.31+.43*l*ndl+.32*wall);}
    if(id==4u){c*=.87-.34*smoothstep(.057,.19,local.y);}
    if(id==5u){c+=base*.083;}
    if(id==7u){c+=.51*environment(reflect(-view,n),.21);}
    c*=.39+.61*smoothstep(0.,.251,p.y-shiftDeck().y);
    c*=1.-.976*smoothstep(4.65,5.49,abs(v.info.w));
  }else if(id==10u){
    c+=stationColor(g.stationYard.y)*g.stationYard.x*.91;
  }
  return gradeSample(vec4f(atmospheric(p,c),41.),Z_PROPS,p.y,0.,v.info.z,v.pos.xy);
}

// A conductor is often less than a pixel across. Keep a narrow fringe
// around each edge for coverage against the sky and the distant ridge.
struct ConductorPoint {
  @builtin(position) pos:vec4f,
  @location(0) world:vec3f,
  @location(1) side:vec3f,
  @location(2) size:vec2f,
}
@vertex fn conductorVS(v:Geometry)->ConductorPoint{
  let p=warp(v.p);
  let view=normalize(scenePoint(g.eye.xyz)-p);
  let axis=cross(view,v.n);
  let side=axis/max(length(axis),.00001);
  let pixel=max(.0001,stationPixel(scenePoint(p)));
  let distance=v.kind.y*(v.kind.x+1.4*pixel);
  return ConductorPoint(clip(p+side*distance),p,side,vec2f(distance,v.kind.x));
}
@fragment fn conductorFS(v:ConductorPoint)->ZonePixel{
  let p=v.world;
  let d=v.size.x;
  let pixel=max(.0001,length(vec2f(dpdx(d),dpdy(d)))*g.sampling.x);
  let coverage=stationWire(d,2.*v.size.y,pixel*1.12);
  let view=normalize(scenePoint(g.eye.xyz)-p);
  let edge=clamp(d/max(v.size.y,pixel),-.96,.96);
  let n=normalize(v.side*edge+view*sqrt(1.-edge*edge));
  let steel=vec3f(.052,.075,.086);
  let sun=lightColor()*shadow(p);
  let light=skyTint()*g.ambient.x*(.2+.16*n.y)+sun*.31*sat(dot(n,g.sun.xyz));
  let c=steel*light+sun*.21*ggx(n,view,.56,.044)+rig(p,n,view,steel,.56);
  let color=atmospheric(p,gradeTarget(c,g.stoneGrade));
  return gradeSample(vec4f(color,coverage),Z_STONE,p.y,0.,0.,v.pos.xy);
}
`;var Et=`// Optional water forge module. The tap and the flume are separate, closed
// moving sheets. Write their actual depth before the scenery is refracted.
// Spray, embers and scale use the depth-tested heat pass in both views.
fn furnaceVector(p:vec3f)->vec3f{
  let bearing=g.forgeFrame.zw;
  let xz=p.xz*bearing.y+vec2f(p.z,-p.x)*bearing.x;
  return vec3f(xz.x,p.y,xz.y);
}
fn furnaceWorld(p:vec3f)->vec3f{
  return g.forgeBase.xyz+g.forgeBase.w*furnaceVector(p);
}
fn flumeWorld(p:vec3f)->vec3f{
  let xz=p.xz*cos(g.isleTurn.x)+vec2f(p.z,-p.x)*sin(g.isleTurn.x);
  return g.wheelHub.xyz+g.wheelHub.w*vec3f(xz.x,p.y,xz.y);
}
fn forgeCorner(id:u32)->vec2f{
  return array<vec2f,6>(vec2f(0.,0.),vec2f(1.,0.),vec2f(1.,1.),
    vec2f(0.,0.),vec2f(1.,1.),vec2f(0.,1.))[id%6u];
}
struct PourVertex{
  @builtin(position) pos:vec4f,
  @location(0) world:vec3f,
  @location(1) flow:vec3f,
}
@vertex fn forgePourVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->PourVertex{
  let cell=id/6u;
  let uv=(forgeCorner(id)+vec2f(f32(cell%16u),f32(cell/16u)))/vec2f(16.,36.);
  let angle=uv.x*2.*PI;
  let across=sin(angle);
  let outside=cos(angle);
  let run=sat(uv.y*1.5);
  let t=max(0.,3.*uv.y-2.);
  var world=vec3f(0.);
  if(i==0u){
    // Molten iron slows in the refractory channel, then contracts under
    // gravity as it leaves the lip and falls into the casting ladle.
    let rate=g.forgeHeat.z;
    let r=.091*sqrt(rate)*mix(1.,.55,t)*(1.+.044*sin(47.*uv.y-22.*g.eye.w+across));
    let z=1.277+.671*run+.218*t;
    let section=vec2f(-outside*.038,sat(t*6.)*outside*r);
    let y=1.481-.011*run-.371*t*t;
    world=furnaceWorld(vec3f(r*across,y+section.x,z+section.y));
  }else{
    // Broad box section in the trough. Past the headgate the underside
    // peels away on a parabola and lands inside the rotating buckets.
    let rate=g.forgeFeed.x;
    let reach=.68+.152*rate;
    let x=2.31-2.528*run-reach*t;
    let spread=.349*sat(4.*rate)*across*(1.+.09*t);
    let phase=11.*x+18.*g.eye.w;
    let wave=.016*sin(phase+7.*spread)+.011*sin(.38*phase+19.*spread);
    // End inside the drum wall (r=1.331..1.387) at every aperture.
    // Even the unscooped part of the jet has a solid place to land.
    let level=2.423+.075*rate;
    let end=.218+reach;
    let drop=level-sqrt(1.36*1.36-end*end);
    let y=level-drop*t*t;
    let squeeze=1.-.94*smoothstep(.83,1.,t);
    let h=.083*rate*(1.-.51*t)*outside*squeeze;
    let slope=atan(2.*drop*t/reach);
    world=flumeWorld(vec3f(x-h*sin(slope),y+h*cos(slope)+wave*squeeze*sat(4.*rate),spread));
  }
  let p=warp(world);
  return PourVertex(clip(p),p,vec3f(across,uv.y,f32(i)));
}

@fragment fn forgePourFS(v:PourVertex)->ZonePixel{
  let p=v.world;
  let uv=v.flow.xy;
  let n=normalize(cross(dpdx(p),dpdy(p)));
  let eye=scenePoint(g.eye.xyz);
  let view=normalize(eye-p);
  let x=uv.y-g.eye.w*.811;
  let f=fbm(vec2f(uv.x*4.1,x*8.3));
  if(v.flow.z<.5){
    let core=max(.02,1.-uv.x*uv.x);
    let iron=mix(vec3f(5.14,.425,.018),vec3f(18.2,5.6,.91),sat(core*.76+f*.69-.23));
    return gradeSample(vec4f(atmospheric(p,iron*g.forgeHeat.x),1.),Z_PROPS,p.y,0.,0.,v.pos.xy);
  }
  let thread=fbm(vec2f(uv.x*17.,8.*x+f*4.3));
  let air=smoothstep(.57,.88,thread+.31*f+.23*smoothstep(.67,.95,uv.y));
  let sheen=pow(sat(1.-abs(dot(n,view))),3.);
  let tint=skyTint()*(.19+.16*thread)+finishTint()*.27;
  let scatter=mix(tint,vec3f(.61,1.19,1.46),sat(.77*air+.32*sheen));
  let wave=normalize(n*sign(dot(n,view))+vec3f(f-.5,.37-thread,thread-.47)*.24);
  let light=rig(p,wave,view,scatter,.22);
  return gradeSample(vec4f(atmospheric(p,waterPaint(scatter+.38*light)),.76),Z_SHEET,p.y,1.,0.,v.pos.xy);
}

struct ForgeSpark{
  @builtin(position) pos:vec4f,
  @location(0) uv:vec2f,
  @location(1) rgb:vec3f,
  @location(2) alpha:f32,
  @location(3) height:f32,
}
@vertex fn forgeSparkVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->ForgeSpark{
  let group=i/512u;
  let j=f32(i%512u);
  let strike=g.forgeGear.w;
  let k=13.87*j+51.87*f32(group)+select(0.,strike*72.719,group==0u);
  let r=vec4f(hash(k+4.1),hash(k+7.41),hash(k+1.7),hash(k+13.3));
  let t=g.eye.w;
  let time=g.forgeGear.z;
  let gravity=g.physics.x;
  let theta=2.*PI*r.x;
  var p=vec3f(0.);
  var v=vec3f(0.);
  var radius=.008;
  var trail=.014;
  var alpha=1.;
  var rgb=vec3f(0.);
  if(group==0u){
    // Hot scale jets from both sides of the die. The visible tail is
    // the latest fraction of a real ballistic trajectory, projected
    // independently for the main camera and the mirror.
    let age=max(.0,time-.079*r.w*r.w);
    let size=g.forgeDie.w;
    let speed=(1.08+3.41*r.z)*g.forgeFeed.z*sqrt(size);
    let aim=vec2f(cos(theta),sin(theta));
    let eject=vec3f(aim.x,-.29+1.54*r.y,aim.y)*speed;
    let lip=vec3f(aim.x,-.039,aim.y*.94)*size*.291;
    let drag=(1.-exp(-1.18*age))/1.18;
    p=g.forgeDie.xyz+lip+eject*drag;
    p.y-=.5*gravity*age*age;
    v=eject*(1.-1.18*drag)-vec3f(0.,gravity*age,0.);
    let cooling=age/(.42+.48*r.w);
    alpha=smoothstep(0.,.026,age)*(1.-smoothstep(.31,1.,cooling))*smoothstep(.0,.12,p.y);
    radius=size*(.003+.008*r.w);
    trail=.011+.023*r.z;
    rgb=g.forgeHeat.x*mix(vec3f(29.,7.2,.42),vec3f(2.,.075,.003),sat(cooling*1.54));
  }else if(group==1u){
    // A slower, continuous shower rises with the draft at the grate.
    let life=.48+1.01*r.w;
    let age=fract(t/life+r.z);
    let sway=t*3.8+j;
    let lift=(.76+1.41*r.y)*g.forgeHeat.y;
    let outward=.38+.731*r.w;
    let x=(r.x-.5)*1.54+.33*age*sin(sway);
    let y=1.65+age*lift;
    let z=1.196+age*outward;
    p=furnaceWorld(vec3f(x,y,z));
    let drift=.33*(sin(sway)+3.8*life*age*cos(sway));
    v=furnaceVector(vec3f(drift,lift,outward))*(g.forgeBase.w/life);
    radius=g.forgeBase.w*(.006+.017*r.z);
    alpha=sin(PI*age)*sat(g.forgeHeat.y*2.);
    rgb=g.forgeHeat.x*mix(vec3f(19.,4.7,.61),vec3f(4.7,.12,.01),age);
  }else if(group==2u){
    // Droplets thrown from the open buckets behind the falling sheet.
    let size=g.wheelHub.w;
    let age=fract(r.z+t/(.32+.51*r.w));
    let dt=age*(.32+.51*r.w);
    let release=.49+.49*r.x;
    let d=vec2f(-sin(release),cos(release));
    let lip=vec3f(d*1.77,.81*(r.y-.5));
    let tangent=vec3f(-d.y,d.x,(r.y-.5)*1.57);
    let eject=size*(.71+1.28*r.w)*tangent;
    p=flumeWorld(lip+dt*eject/max(.01,size));
    p.y-=.5*gravity*dt*dt;
    v=vec3f(eject.x*cos(g.isleTurn.x)+eject.z*sin(g.isleTurn.x),eject.y-gravity*dt,
      eject.z*cos(g.isleTurn.x)-eject.x*sin(g.isleTurn.x));
    alpha=.77*sat(5.*g.forgeFeed.x)*sin(PI*age)*smoothstep(.0,.14,p.y);
    radius=size*(.007+.017*r.z);
    trail=.009+.019*r.x;
    rgb=vec3f(.55,1.14,1.51)*(.62+1.28*r.w);
  }else{
    // Fine spray scatters where the molten stream enters the mould.
    let age=fract(t*2.1+r.z);
    let dt=.46*age;
    let size=g.forgeBase.w;
    let eject=sqrt(size)*furnaceVector(vec3f(1.65*cos(theta),.327+1.91*r.y,1.62*sin(theta)));
    p=furnaceWorld(vec3f(0.,1.136,2.169))+dt*eject;
    p.y-=.5*gravity*dt*dt;
    v=eject-vec3f(0.,gravity*dt,0.);
    radius=(.006+.013*r.y)*g.forgeBase.w;
    alpha=sat(g.forgeHeat.z*4.)*sin(PI*age)*smoothstep(1.1,1.19,p.y/size);
    rgb=g.forgeHeat.x*vec3f(19.,2.31,.24);
  }
  let uv=forgeCorner(id)*2.-1.;
  let front=clip(warp(p));
  let back=clip(warp(p-v*trail));
  let aspect=vec2f(g.screen.x/g.screen.y,1.);
  let delta=(front.xy-back.xy*(front.w/max(.01,back.w)))*aspect;
  let speed=length(delta);
  let direction=select(vec2f(1.,0.),delta/max(.00001,speed),speed>.00001);
  let perp=vec2f(direction.y,-direction.x);
  let real=radius*length(vec3f(g.vp[0].y,g.vp[1].y,g.vp[2].y));
  let width=max(real,1.51*front.w*g.sampling.x/g.screen.y);
  let shift=perp*width*uv.x+direction*((uv.y-1.)*.5*speed+width*uv.y);
  let pos=vec4f(front.xy+shift/aspect,front.zw);
  return ForgeSpark(pos,uv,rgb,alpha*real/width,p.y);
}

@fragment fn forgeSparkFS(v:ForgeSpark)->ZonePixel{
  let falloff=sat(1.-dot(v.uv,v.uv));
  let coverage=falloff*(.57+.43*v.uv.y)*v.alpha;
  return zonePixel(vec4f(gradeLayer(v.rgb,Z_PROPS,v.height,0.,0.,v.pos.xy)*coverage,0.),Z_PROPS);
}
`;var Ut=`// Materials 5.25 to 5.9375 are model-space vertices. Use one transform
// for the camera, the reflection, the shadow and the associated normals.
fn isleTurn(q:vec2f, a:f32)->vec2f {
  let c=cos(a);
  let s=sin(a);
  return vec2f(c*q.x+s*q.y,c*q.y-s*q.x);
}
fn isleWater(p:vec2f)->f32 {
  let amplitude=g.waves.x*(1.-g.crystal.w*smoothstep(.35,.96,g.ice.x));
  return poolSwell(p).x*amplitude+whirlSurface(p).x;
}
// Fit one rigid frame through four points on the waterline. Short waves
// cancel across the hull. A broad crest lifts, pitches and rolls the boat.
fn skiffMotion(v:vec3f, point:bool)->vec3f {
  let site=g.isleSkiff;
  let side=isleTurn(vec2f(1.,0.),site.w);
  let keel=isleTurn(vec2f(0.,1.),site.w);
  let fore=isleWater(site.xy-1.13*site.z*keel);
  let aft=isleWater(site.xy+1.13*site.z*keel);
  let port=isleWater(site.xy-.49*site.z*side);
  let starboard=isleWater(site.xy+.49*site.z*side);
  let rise=(fore+aft+port+starboard)*.25;
  let slope=clamp(vec2f(starboard-port,aft-fore)/(max(.01,site.z)*vec2f(.98,2.26)),vec2f(-.24),vec2f(.24));
  let beam=normalize(vec3f(side.x,slope.x,side.y));
  let up=normalize(cross(vec3f(keel.x,slope.y,keel.y),beam));
  let q=mat3x3f(beam,up,cross(beam,up))*v;
  return select(q,vec3f(site.x,rise,site.y)+site.z*q,point);
}
// Sample the time since a paddle lip passed a given release angle. Keep
// the velocity tangent to the wheel, then let gravity pull the bead down.
fn paddleDrop(v:vec3f, point:bool)->vec3f {
  let bearing=g.isleTurn.x;
  if(!point){
    let normal=isleTurn(v.xz,bearing);
    return vec3f(normal.x,v.y,normal.y);
  }
  let drive=g.isleTurn.z;
  let speed=abs(drive);
  let hub=g.wheelHub;
  let hidden=vec3f(0.,-80.,0.);
  if(speed<.004||g.ice.x>=1.||hub.w<=0.){return hidden;}
  let id=round(v.x);
  let radius=1.79*hub.w;
  let direction=sign(drive);
  let release=acos(sat(hub.y/radius))+.06+.74*hash(18.2+id*2.37);
  let pitch=2.*PI/24.;
  let arc=vec2f(sin(release),cos(release))*radius;
  let lift=arc.x*speed;
  // Give each drop enough whole paddle periods to land before reusing
  // it, even on fast wheels or in low gravity. The lip leads by .034 rad.
  let flight=(lift+sqrt(lift*lift+2.*g.physics.x*(hub.y-arc.y+.14)))/g.physics.x;
  let periods=max(1.,ceil(flight*speed/pitch));
  let slot=floor(hash(41.7+id)*periods);
  let travel=select(speed*g.eye.w,g.forgeGear.x*direction,g.forgeBase.w>0.);
  let phase=(travel-.034*direction-release)/pitch;
  let age=fract((phase+slot)/periods)*periods*pitch/speed;
  let height=hub.y-arc.y+age*(lift-.5*g.physics.x*age);
  if(height<-.14){return hidden;}
  let lateral=hash(82.4+id*9.63)-.5;
  let x=direction*(arc.x+age*speed*(arc.y+.36*hub.w*hash(12.5+id)));
  let z=lateral*(.76+.93*age*speed)*hub.w;
  let size=hub.w*sat(speed*6.)*(1.-g.ice.x)*smoothstep(-.14,.02,height);
  let offset=(v-vec3f(id,0.,0.))*size;
  let xz=hub.xz+isleTurn(vec2f(x,z)+offset.xz,bearing);
  return vec3f(xz.x,height+offset.y*(1.+.31*abs(lift-g.physics.x*age)),xz.y);
}
fn waterfrontMotion(v:vec3f, part:f32, point:bool)->vec3f {
  if(part==5.9375){return skiffMotion(v,point);}
  if(part==5.28125){
    // Hold the dock end of the line still. Only the far end follows the
    // moving brass cleat on the skiff, through both roll and heave.
    let site=g.isleSkiff;
    let xz=isleTurn(v.xz,site.w);
    let rest=vec3f(xz.x,v.y,xz.y);
    if(!point){return rest;}
    let across=(v.x+.28)*site.z/(.31+.44*site.z);
    let dock=vec3f(site.x,0.,site.y)+site.z*rest;
    return mix(dock,skiffMotion(v,true),smoothstep(-.95,-.05,across));
  }
  if(part==5.265625){return paddleDrop(v,point);}
  let hub=g.wheelHub;
  let bearing=g.isleTurn.x;
  let a=select(g.eye.w*g.isleTurn.z,g.forgeGear.x,g.forgeBase.w>0.);
  let q=vec3f(isleTurn(v.xy,-a),v.z);
  let xz=isleTurn(q.xz,bearing);
  let rotated=vec3f(xz.x,q.y,xz.y);
  return select(rotated,hub.xyz+hub.w*rotated,point);
}

struct WaterfrontSurface {
  base:vec3f,
  normal:vec3f,
  rough:f32,
  metalness:f32,
  glow:vec3f,
}

fn waterfrontFinish(local:vec3f,p:vec3f,n:vec3f,v:vec3f,finish:i32,wet:f32,px:f32)->WaterfrontSurface {
  // Grain stays attached to the paddles as they turn.
  let uv=local.xy+vec2f(.73,.57)*local.z;
  let mottling=fbm(uv*2.7);
  let fine=noise(uv*153.);
  let detail=1.-smoothstep(.012,.085,px);
  let patina=g.isleSignal.z;
  let signal=abs(fract(g.isleSignal.x/(2.*PI)+vec3f(0.,.66667,.33333))*6.-3.)-1.;
  let lamp=(.046+.954*pow(clamp(signal,vec3f(0.),vec3f(1.)),vec3f(1.65)))*g.isleSignal.y;
  let facing=sat(dot(n,v));
  var color=vec3f(.017,.043,.059);
  var rough=.36;
  var metal=.19;
  var glow=vec3f(0.);
  if(finish==26||finish==27){
    // Split oak runs along each paddle, then radially through the
    // spokes and around the curved cheeks. Worn edges show lighter wood.
    let radius=length(local.xy);
    let angle=atan2(local.x,local.y);
    let shaft=radius<1.35;
    let radialGrain=vec2f(radius,.5*atan2(sin(12.*angle),cos(12.*angle))/6.);
    let rimGrain=vec2f(angle,radius);
    let timber=select(select(rimGrain,radialGrain,shaft),vec2f(local.z,radius),finish==26);
    let grain=fbm(timber*vec2f(2.3,52.)+mottling*2.8);
    let pits=smoothstep(.53,.87,fine)*smoothstep(.2,.81,grain)*detail;
    let tone=sat(.63*grain+.34*mottling+.23*detail*sin(32.*grain)-.34*pits);
    let wash=select(.16,.94,finish==26);
    let damp=sat(wash*wet+.31*(1.-smoothstep(.06,1.4,p.y)));
    color=mix(vec3f(.055,.011,.005),vec3f(.58,.245,.062),tone)*(1.-.37*damp);
    rough=.59-.32*damp;
    metal=0.;
  }else if(finish==28){
    color=mix(vec3f(.012,.027,.033),vec3f(.105,.146,.177),mottling);
    metal=.68;
    rough=.31+.11*fine;
  }else if(finish==29){
    let rings=sin(211.*length(local.xy))*detail;
    glow=lamp*(1.15+2.25*facing*facing+.54*rings);
    rough=.12;
  }else if(finish==30){
    color=.55*skyTint()+.18*finishTint();
    glow=skyTint()*(.33+.69*(1.-facing));
    metal=.08;
    rough=.14;
  }else if(finish==10){
    // Staggered limestone, cut into diminishing courses on the tower.
    let side=select(local.x,local.z,abs(n.x)>abs(n.z));
    let pos=select(vec2f(side,local.y),local.xz,abs(n.y)>.7);
    let units=pos/vec2f(.78,.34)+.013*(fine-.5);
    let grid=units+vec2f(.5*floor(units.y),0.);
    let edge=abs(fract(grid)-.5);
    let joint=smoothstep(.449,.5,max(edge.x,edge.y))*detail;
    let block=hash(dot(floor(grid),vec2f(37.4,67.2)));
    color=mix(vec3f(.24,.176,.123),vec3f(.6,.486,.342),.52*block+.48*mottling);
    color*=1.-.61*joint;
    rough=.72;
    metal=0.;
  }else if(finish==11||finish==12){
    let gilt=finish==11;
    let tarnish=smoothstep(.52,.77,mottling+.14*fine+.46*patina-select(.22,.48,gilt))*patina;
    let alloy=select(vec3f(.55,.188,.057),vec3f(.97,.563,.172),gilt);
    let oxide=mix(vec3f(.011,.092,.089),vec3f(.103,.35,.22),mottling);
    color=mix(alloy*(.63+.47*mottling),oxide,tarnish);
    rough=.22+.34*tarnish;
    metal=.59-.45*tarnish;
    // Warm grazing returns keep the thin strips legible in shade.
    glow=color*(.049+.29*pow(1.-facing,2.))*(.3+g.ambient.x);
  }else if(finish==14||finish==18){
    let grain=fbm(vec2f(local.x*1.54,local.z*32.+local.y*17.)+mottling*4.);
    let fibers=sin(local.x*6.+grain*24.)*detail;
    let oak=mix(vec3f(.091,.031,.012),vec3f(.427,.194,.076),grain);
    color=select(oak,vec3f(.44,.29,.147),finish==18)*(.81+.17*fibers+.33*mottling);
    rough=.72;
    metal=0.;
  }else if(finish==15){
    color=vec3f(.037,.032,.024);
    metal=.42;
  }else if(finish==16){
    color=vec3f(.024,.047,.052);
    rough=.129;
    metal=.12;
    let glass=1.2+.42*mottling+.26*detail*sin(116.*local.y);
    glow=lamp*glass*(.54+1.33*facing*facing);
  }else if(finish==19){
    color=vec3f(.88,.725,.474);
    metal=.1;
  }else if(finish==20){
    color=mix(vec3f(.006,.042,.146),vec3f(.03,.427,.479),mottling);
    rough=.13;
    glow=color*.41;
  }
  let surface=normalize(n+vec3f(fine-.5,mottling-.5,.32-fine)*.128*detail*rough);
  color*=max(.15,1.+.49*(mottling-.5)+.31*detail*(fine-.5)-.23*wet);
  return WaterfrontSurface(color,surface,max(.13,rough+g.finish.w-.17*wet),metal,glow);
}
`;var fe=`// The same circuits drive each room, its spill onto the surrounding masonry
// and the reflected view. No screen-space light positions are needed.
fn stationColor(kelvin:f32)->vec3f{
  let rgb=glowColor(kelvin);
  return rgb/max(1.,max(rgb.g,rgb.b));
}
fn bayPower(id:f32)->vec3f{
  let level=g.stationLight;
  // A low-discrepancy order avoids losing a whole wing at half load.
  let start=.91*fract(id*.381966+.59);
  let on=smoothstep(start,start+.09,level.x);
  let variance=(hash(12.31*id)-.5)*level.z;
  let lamp=stationColor(level.y*exp(variance*1.04));
  let gain=1.+level.z*(hash(id+12.75)-.5)*1.16;
  return lamp*(g.drops.w*on*gain);
}

// A box sample of a very fine wire still jumps between pixels. Integrate
// a smooth kernel across its two edges, conserving its width at any phase.
fn stationWire(d:f32,width:f32,px:f32)->f32{
  return smoothstep(-px,px,d+.5*width)-smoothstep(-px,px,d-.5*width);
}

// Include the neighbouring bar when a filter spans both sides of a
// narrow slot. Past Nyquist keep the blocked fraction at every phase.
fn stationGrid(q:f32,pitch:f32,width:f32,px:f32)->f32{
  let d=(fract(q/pitch+.5)-.5)*pitch;
  let line=stationWire(d,width,px)+stationWire(pitch-abs(d),width,px);
  let unresolved=smoothstep(.29,.5,px/pitch);
  return mix(line,sat(width/pitch),unresolved);
}

fn stationPixel(center:vec3f)->f32{
  let forward=vec3f(g.vp[0].w,g.vp[1].w,g.vp[2].w);
  let up=vec3f(g.vp[0].y,g.vp[1].y,g.vp[2].y);
  let depth=dot(center,forward)+g.vp[3].w;
  // Reject the off-axis film shift before measuring the focal length.
  let focal=.5*g.screen.y*length(cross(up,forward))/g.photoUV.y;
  return depth/max(1.,focal);
}

// All the vertices of a ladder use the same projected scale. Recess the
// steel into the flue while its 28 mm rungs are still several pixels high.
// Only rockVS moves the steel. The cached sunlight pass stays camera-free.
fn stationRecess(p:vec3f)->f32{
  if(g.detail.z>0.){return 1.;}
  let front=p.z> -14.;
  let x=g.stationSite.x+sign(p.x-g.stationSite.x)*select(5.61,7.54,front);
  let center=vec3f(x,.5*(11.61+g.stationSite.z),select(-17.32,-10.24,front)+.8);
  return smoothstep(.005,.014,stationPixel(center));
}

// The rung count, half-pitch at each end and stringer centres match the
// physical ladder. Up close, project the steel along the eye ray so the
// edge coverage lands just behind the real bars, including their depth.
fn stationLadder(p:vec3f,eye:vec3f,pos:vec2f,y:f32,run:f32,span:vec2f)->f32{
  let recess=stationRecess(p);
  let parallax=smoothstep(.38,.75,eye.z)*(1.-smoothstep(.58,.87,recess));
  let shift=eye.xy*(parallax/max(.34,eye.z+eye.y*.235/run));
  let gap=max(0.,.918-.235*y/run-.19*recess-pos.y);
  let at=vec2f(pos.x,y)+shift*gap;
  let pitch=run/round(run/.31);
  let offset=(fract(at.y/pitch)-.5)*pitch;
  let bar=stationWire(offset,.028+.03*abs(shift.y),span.y*1.32);
  // At Nyquist a moving grid must already have its mean transmittance.
  let rung=mix(bar,.028/pitch,smoothstep(.23,.5,span.y/pitch));
  let width=.042*sqrt(1.+shift.x*shift.x);
  let rail=stationWire(at.x-.16,width,span.x)+stationWire(at.x+.16,width,span.x);
  let exposure=max(parallax,smoothstep(.43,.56,recess));
  return exposure*(rail+(1.-rail)*stationWire(at.x,.32,span.x)*rung);
}

fn stackOffset(p:vec3f)->vec2f{
  let x=p.x-g.stationSite.x;
  let rear=p.z< -14.;
  return vec2f(x-sign(x)*select(7.54,5.61,rear),p.z+select(10.24,17.32,rear));
}
fn stackLamp(p:vec3f)->vec3f{
  let side=sign(p.x-g.stationSite.x);
  return bayPower(select(17.+4.*side,84.+2.*side,p.z< -14.));
}

struct StationBay {
  pos:vec2f,       // x from axis of bay, y above sill
  size:vec2f,
  offset:f32,      // perpendicular distance from wall
  pitch:f32,
  id:f32,
  index:f32,
  extent:f32,
  right:vec3f,
  outward:vec3f,
}
fn stationBay(p:vec3f)->StationBay{
  let x=p.x-g.stationSite.x;
  let wing=abs(x)>6.77;
  let end=wing&&abs(x)>12.12&&p.z< -8.14&&p.z> -18.16;
  let rear=p.z< -14.&&!end;
  let row=select(select(0u,1u,p.y>10.78),2u,wing);
  let hall=g.stationHalls[row];
  let side=sign(x);
  let origin=select(0.,side*g.stationSite.y,wing);
  let plane=select(hall.w,-18.6,rear);
  let normal=select(vec3f(0.,0.,select(1.,-1.,rear)),vec3f(side,0.,0.),end);
  let right=vec3f(normal.z,0.,-normal.x);
  let delta=select(vec3f(x-origin,0.,p.z-plane),vec3f(x-origin-side*2.775,0.,p.z+13.16),end);
  let u=dot(delta,right);
  let k=round(u/hall.x);
  let seed=17.+f32(row)*20.+select(0.,side*9.,wing)+select(0.,67.,rear)+select(0.,128.,end);
  let extent=select(select(select(4.,2.,rear),3.,row==1u),select(2.,4.,end),wing);
  return StationBay(vec2f(u-k*hall.x,p.y-hall.y),vec2f(hall.x-.36,hall.z-hall.y),
    dot(delta,normal),hall.x,seed+k,k,extent,right,normal);
}

// Ray from the pane into a workshop. The ceiling, back wall, overhead
// crane, pendant and switchgear are at separate depths, so their relative
// positions change when the camera passes a window.
fn turbineRoom(b:StationBay,eye:vec3f,px:f32,haze:f32)->vec3f{
  let power=bayPower(b.id);
  if(max(power.r,power.b)<=0.){return vec3f(0.);}
  let height=b.size.y;
  let slope=-vec2f(dot(eye,b.right),eye.y)/max(.12,dot(eye,b.outward));
  let depth=g.stationGlass.x;
  let travel=min(depth,max(0.,select((b.pos.y+.18)/max(.001,-slope.y),
      (height+.16-b.pos.y)/max(.001,slope.y),slope.y>=0.)));
  let rear=b.pos+travel*slope;
  let wall=vec2f(rear.x,rear.y/height);
  let rhythm=hash(19.7*b.id);
  let falloff=exp(-4.5*abs(wall.y-.55));
  let texture=fbm(vec2f(rear.x*3.6,b.id+rear.y*.97));
  var radiance=.028+.26*falloff+.15*texture;
  radiance*=1.-.64*stationGrid(wall.x+.47,1.66,.113,px);
  if(travel<depth){
    let ribs=stationGrid(travel,.95,.092,px);
    radiance=mix(.23,.041+.056*rhythm,step(0.,slope.y))*(1.-.68*ribs);
  }

  // Pendant cut-off, porcelain shade and a bright strip inside the bell.
  let pendant=b.pos+.16*depth*slope-vec2f((rhythm-.5)*.33,(.7+.14*rhythm)*height);
  let a=pendant/vec2f(.32,.24);
  let pool=exp(-dot(a,a));
  let lampWidth=.091+.125*rhythm;
  let cap=stationWire(pendant.y-.052,.093,px)*stationWire(pendant.x,max(0.,lampWidth+.087-.79*pendant.y),px);
  let lead=stationWire(pendant.x,.019,px)*smoothstep(.08,.1,pendant.y);
  let bulb=stationWire(pendant.x,lampWidth+.086,px)*stationWire(pendant.y+.012,.036,px);
  let cone=smoothstep(-.18,.16,-pendant.y*.67-abs(pendant.x)+.09);
  let penumbra=cone*exp(-1.58*abs(pendant.y));
  radiance+=(pool*.83+2.45*penumbra)*(.74+.52*texture);
  radiance*=1.-.935*max(cap,lead)*(1.-.49*haze);

  // Moving the viewpoint reveals different portions of the girder, cable
  // drops, rails and alternator housings through neighbouring frames.
  let near=b.pos+.072*depth*slope;
  let q=vec2f(near.x+2.07*rhythm,near.y/height);
  let girder=near.y-.42*height;
  let rail=max(stationWire(girder,.057,px),stationWire(girder-.216,.026,px));
  let pipe=stationGrid(q.x,1.2,.072,px);
  let brace=abs(fract(q.x/.54)-.5)*.432;
  let tie=stationWire(girder-brace,.028,px);
  let body=vec2f((fract(q.x/.92)-.5)*.92,near.y-.12);
  let radius=.18+.26*rhythm;
  let rim=length(body);
  let housing=1.-smoothstep(-px,px,rim-radius);
  let boxHeight=.37+.16*rhythm;
  let panel=(1.-smoothstep(.28-px,.28+px,abs(body.x)))*(1.-smoothstep(boxHeight-px,boxHeight+px,near.y));
  let cabinet=rhythm>.47;
  let machinery=max(max(pipe,max(tie,rail)),select(housing,panel,cabinet));
  let structure=1.-.94*machinery*(1.-.49*haze);
  let vapor=.42+1.08*exp(-dot(a,a)*.23);
  let diffuse=mix(radiance,vapor,haze*.78);
  // Catch the pendant in the rolled steel rims, the hub and the raised
  // edge of each relay cabinet. Keep the faces in silhouette.
  let pilot=stationGrid(body.x,.084,.019,px)*stationWire(near.y-(boxHeight-.083),.017,px);
  let vents=stationGrid(near.y,.041,.009,px)*stationWire(near.y-.19,.123,px);
  let trim=stationWire(near.y-boxHeight+.01,.022,px)+.6*stationWire(abs(body.x)-.267,.018,px);
  let lights=panel*(.45*pilot+.064*vents+.099*trim);
  let dial=stationWire(rim-.83*radius,.018,px)+stationWire(rim-.33*radius,.027,px);
  let dialRim=stationWire(rim-radius+.012,.023,px);
  let wheel=housing*(.084*dial+.21*dialRim)*sat(.55+1.8*body.y);
  let indicators=select(wheel,lights,cabinet)*(1.-.71*haze);
  return (power*diffuse+sqrt(power)*bulb*6.8*(1.-haze*.81))*structure+sqrt(power)*indicators;
}

fn stationWindow(b:StationBay,eye:vec3f,px:f32,wet:f32)->vec3f{
  let width=b.size.x;
  let height=b.size.y;
  let radius=.5*width;
  let rise=min(.255,height*.17);
  let spring=height-rise;
  let stepX=width/select(4.,3.,width<.8);
  let stepY=spring/max(1.,round(spring/.395));
  let u=b.pos.x+radius;
  let sash=g.stationGlass.w;
  let up=stationGrid(u,stepX,sash,px);
  let across=stationGrid(b.pos.y,stepY,sash,px)*step(b.pos.y,spring+stepY*.51);
  let pane=vec2f(u/stepX,b.pos.y/stepY);
  let transom=stationWire(b.pos.y-spring,1.63*sash,px);
  let bars=max(transom,1.-(1.-up)*(1.-across));
  let perimeter=min(radius-abs(b.pos.x),min(b.pos.y,height-rise*pow(abs(b.pos.x/radius),2.)-b.pos.y));
  let occlusion=.47+.53*smoothstep(.0,.092,perimeter);
  let seed=dot(floor(pane),vec2f(53.74,21.85))+b.id*7.6;
  // Dust flecks disappear before the rain trails. Keep broad streaks
  // visible after their fine edges and the individual panes fall away.
  let resolved=1.-smoothstep(.029,.136,px);
  let paneSeed=mix(.5,hash(seed),resolved);
  let tracks=mix(fbm(vec2f(b.pos.x*22.,b.pos.y*1.46)+b.id),.5,smoothstep(.011,.049,px));
  let grit=mix(noise(b.pos*126.),.5,smoothstep(.002,.009,px));
  let ledge=stationGrid(b.pos.y,stepY,stepY*.136,px);
  let grime=.12*paneSeed+.54*tracks+.16*grit+.18*ledge;
  let haze=sat(g.stationGlass.y*(.46+grime*.94)+wet*.12*grime);
  let paneNormal=normalize(b.outward+b.right*(.093*(paneSeed-.5)+.052*(tracks-.5))+
                          vec3f(0.,.075*(hash(seed+.96)-.5)*resolved,0.));
  let fresnel=schlick(.054,dot(paneNormal,eye));
  let dir=reflect(-eye,paneNormal);
  // Cool skylight in the rolled glass still picks out the sash and the
  // changing pane angles when the room behind it is unlit.
  let dome=skyTint()*g.ambient.x*vec3f(.57,.92,1.26)*(.36+.42*smoothstep(-.16,.2,dir.y));
  let sky=environment(dir,.064+.28*haze)+dome;
  let reflected=sat(fresnel*g.stationGlass.z*(.74+.61*wet+.96*grime));
  let room=turbineRoom(b,eye,px,haze);
  let transmission=(1.-reflected)*(.81+.37*paneSeed-.57*grime)*occlusion;
  return (sky*reflected+room*transmission)*(1.-.963*bars);
}

// Approximate each nearest luminous opening as a clipped rectangle. The
// next opening contributes across shared pillars, even if one room is dark.
fn stationSpill(b:StationBay,n:vec3f,albedo:vec3f)->vec3f{
  if(g.stationLight.w*g.drops.w<=0.||b.offset< -.12||b.offset>5.){return vec3f(0.);}
  let next=select(-1.,1.,b.pos.x>0.);
  var light=vec3f(0.);
  for(var i=0;i<2;i++){
    let shift=f32(i)*next;
    if(abs(b.index+shift)>b.extent){continue;}
    let q=b.pos-vec2f(b.pitch*shift,0.);
    let nearest=clamp(q,vec2f(-.39*b.size.x,.08),vec2f(.39*b.size.x,b.size.y-.14));
    let d=nearest-q;
    let v=b.right*d.x+vec3f(0.,d.y,0.)-b.outward*(b.offset+.012);
    let d2=dot(v,v);
    let facing=sat(dot(n,v)*inverseSqrt(.001+d2));
    let area=b.size.x*b.size.y;
    let falloff=area/(area+.5+5.8*d2);
    let local=.061/(1.+13.*d2);
    light+=bayPower(b.id+shift)*falloff*(local+albedo*(.36+2.35*facing));
  }
  let reach=smoothstep(-.12,-.07,b.offset)*(1.-smoothstep(4.45,5.,b.offset));
  return light*g.stationLight.w*reach;
}

// Hooded lamps on the piers and truss. A soft cone lights wet concrete
// and the aerated sheet. The virtual sources coincide with the mesh lenses.
fn sluiceLight(p:vec3f,n:vec3f,eye:vec3f,base:vec3f,rough:f32,water:bool)->vec3f{
  if(g.stationYard.x<=0.||p.y>g.stationSite.w+.35||p.z< -5.3||p.z>3.){return vec3f(0.);}
  let x=p.x-g.stationSite.x;
  let side=select(-1.,1.,x>0.);
  var light=vec3f(0.);
  for(var i=0u;i<3u;i++){
    let lamp=g.gateLamps[i];
    let v=vec3f(side*lamp.x-x,lamp.y-p.y,lamp.z-p.z);
    let d2=dot(v,v);
    let dir=v*inverseSqrt(max(.0001,d2));
    let spread=smoothstep(.38,.94,dir.y);
    let power=(spread+.052)*lamp.w*lamp.w/(.31+d2);
    let gloss=pow(sat(dot(reflect(-eye,n),dir)),mix(38.,4.,rough));
    let diffuse=select(base*(.154+sat(dot(dir,n))),.44*base+.082,water);
    light+=power*(diffuse+.19*gloss*(1.-rough))+.039*exp(-5.*d2);
  }
  let reach=smoothstep(-5.3,-4.53,p.z)*(1.-smoothstep(1.63,3.,p.z));
  let hood=1.-smoothstep(.03,.35,p.y-g.stationSite.w);
  return light*g.stationYard.x*stationColor(g.stationYard.y)*3.15*reach*hood;
}

struct StationFinish {
  base:vec3f,
  normal:vec3f,
  rough:f32,
  metalness:f32,
  glow:vec3f,
}
fn stationFinish(p:vec3f,n:vec3f,eye:vec3f,finish:i32,footprint:f32,span:vec2f,wet:f32,fine:f32,blotch:f32)->StationFinish{
  let px=max(.0004,min(.38,footprint));
  if(finish==4){
    let b=stationBay(p);
    return StationFinish(vec3f(.009,.018,.025),n,.19,0.,stationWindow(b,eye,px,wet));
  }
  let deck=abs(n.y)>.72;
  let uv=select(vec2f(select(p.x,p.z,abs(n.x)>abs(n.z)),p.y),p.xz,deck);
  let streak=fbm(uv*select(vec2f(9.45,.52),vec2f(3.76,2.44),deck)+blotch*.37);
  let age=g.stationYard.w;
  let stain=age*smoothstep(.37,.81,streak+.12*blotch);
  let grit=mix(noise(uv*78.),.5,smoothstep(.004,.032,px));
  let grain=(fine-.5)*(1.-smoothstep(.025,.091,px));
  let detail=1.-smoothstep(.046,.19,px);
  var glow=vec3f(0.);
  var color=vec3f(.29,.272,.228);
  var rough=.72;
  var metalness=0.;
  var bevel=vec2f(0.);
  var face=n;
  if(finish==1){
    // Alternate exposed ends and long faces of stock bricks. Fade the
    // course relief first, leaving broad fired patches and soot runoff.
    let q=uv+vec2f(grain,grit-.5)*.006;
    let header=fract(q.y/.18)<.5;
    let course=vec2f(select(.247,.1235,header),.09);
    let block=q/course+vec2f(select(0.,.5,header),0.);
    let joint=(fract(block)-.5)*course;
    let distance=.5*course-abs(joint);
    let fired=hash(dot(floor(block),vec2f(1.57,29.43)));
    let resolve=1.-smoothstep(.021,.089,px);
    let mortar=max(stationWire(distance.x,.009,px),stationWire(distance.y,.009,px));
    let tone=.42+.23*(blotch-.45)+.86*resolve*(fired-.44);
    color=mix(vec3f(.114,.054,.035),vec3f(.31,.139,.074),tone);
    color=mix(color,vec3f(.19,.151,.104),mix(.14,mortar,resolve));
    color*=1.-.41*stain+.39*grain;
    bevel=sign(joint)*(1.-smoothstep(vec2f(0.),vec2f(.014),distance))*.34*resolve;
    if(p.y>9.16&&p.y<11.53){
      let tower=abs(stackOffset(p));
      let depth=max(tower.x,tower.y);
      let facing=smoothstep(1.19,1.36,depth)*(1.-smoothstep(1.55,1.74,depth));
      let edge=1.-smoothstep(.98,1.52,min(tower.x,tower.y));
      let pool=exp(-1.76*abs(p.y-10.62));
      glow=stackLamp(p)*g.stationLight.w*facing*edge*pool*(color+.031)*.59;
    }
  }else if(finish==2){
    let form=uv/vec2f(1.52,.79);
    let panel=hash(dot(floor(form),vec2f(1.74,58.29)));
    let joints=max(stationGrid(uv.x,1.52,.017,px),stationGrid(uv.y,.79,.014,px));
    let ties=(abs(fract(form)-.5)-.34)*vec2f(1.52,.79);
    let hole=1.-smoothstep(.014,.026+px*.3,length(ties));
    let runs=fbm(uv*select(vec2f(37.,2.24),vec2f(23.,18.),deck)+streak);
    let boards=stationGrid(uv.y,.158,.012,px);
    color*=.81+.26*panel+.095*detail*grit;
    color*=1.-.42*joints-.49*hole*detail-.17*boards;
    color*=max(.12,1.-age*(runs-.34)*.71-.56*stain);
    color*=.37+.63*smoothstep(-.5,5.7,p.y+streak);
    // White and oxide-red staff gauges on the two gate piers. Higher
    // marks survive the waterline better than paint in the splash zone.
    let u=abs(p.x-g.stationSite.x)-3.984;
    if(abs(u)<.21&&n.z>.92&&p.z> -2.89&&p.y<6.6&&p.y>0.){
      let plate=stationWire(u,.18,span.x);
      let major=stationGrid(p.y,1.,.085,span.y);
      let half=stationGrid(p.y,.5,.044,span.y)*stationWire(u-.026,.117,span.x);
      let tick=stationGrid(p.y,.1,.026,span.y)*stationWire(u-.047,.075,span.x);
      let paint=mix(vec3f(.66,.587,.391),vec3f(.258,.033,.013),max(major,max(half,tick)));
      let wear=sat(1.-.94*stain+.32*grain-.44*wet);
      color=mix(color,paint,plate*wear);
    }
  }else if(finish==3||finish==9){
    let oxide=smoothstep(.26,.75,stain+.31*grain+.057*grit);
    let plate=select(vec3f(.052,.075,.086),vec3f(.41,.182,.046),finish==9);
    let rust=select(vec3f(.176,.058,.025),vec3f(.042,.153,.118),finish==9);
    color=mix(plate,rust,oxide);
    rough=.4+.32*oxide;
    metalness=.27*(1.-oxide);
  }else if(finish==10){
    let oxide=smoothstep(.42,.79,stain+.17*grain);
    color=mix(vec3f(.04,.055,.06),vec3f(.18,.059,.018),oxide);
    rough=.63;
    metalness=.068;
    // Warm reflected light along the rolled edges of each tread.
    let run=g.stationSite.z-12.96;
    let pitch=run/round(run/.31);
    let y=p.y-12.15;
    let rim=smoothstep(.006,.014,abs(fract(y/pitch)-.5)*pitch);
    let tread=1.-smoothstep(.12,.144,abs(stackOffset(p).x));
    let edge=mix(.21+.32*abs(n.x),.08+.92*rim,tread);
    glow=sqrt(stackLamp(p)*g.stationLight.w)*edge*(.04+.125*exp(-1.77*y/run));
  }else if(finish==11){
    // Oxidised zinc roofs, standing seams and staggered transverse laps.
    let x=p.x-g.stationSite.x;
    let seam=stationGrid(x,.411,.032,px);
    let lap=stationGrid(p.z+.74*floor(x/.411),2.31,.036,px);
    let sheet=hash(floor(x/.411));
    color=mix(vec3f(.052,.081,.097),vec3f(.133,.228,.184),stain);
    color*=(.83+.33*sheet)*(1.+.82*seam-.34*lap);
    rough=.54;
    metalness=.13;
  }else if(finish==12){
    let pos=stackOffset(p);
    let central=p.y>12.;
    let center=select(select(pos.x,pos.y,abs(n.x)>.7),p.x-g.stationSite.x,central);
    let height=p.y-select(10.39,12.19,central);
    // Narrow slots in the chimney plinths sit behind the stepped brick
    // fins. Their louvres block some light even at full load.
    let slot=select(stationGrid(center,.4,.159,px),1.-stationGrid(center,.187,.081,px),central);
    let air=stationGrid(height,.169,.053,span.y);
    let open=smoothstep(-px,px,height);
    let light=select(.73*stackLamp(p),.41*bayPower(37.),central);
    color=mix(vec3f(.018,.023,.025),vec3f(.132,.083,.052),air);
    let pool=exp(-1.54*abs(height-.18))*(.58+streak*.71);
    let beam=open*(.43+pool)*(1.-.91*stationWire(height-.54,.031,span.y));
    let shade=select(.54*(1.-.58*air),.83,central);
    glow=light*slot*shade*(beam+.16*pool*(1.-air));
    rough=.48;
  }else if(finish==14){
    // The taller lanterns sit above the central hall. The two roofs of
    // each lantern share their room beneath the ridge.
    let central=p.y>11.;
    let x=p.x-g.stationSite.x;
    let offset=select(x-sign(x)*g.stationSite.y,x,central);
    let h=p.y-select(9.322,12.352,central);
    let row=round((-p.z-select(12.93,10.94,central))/select(2.208,3.05,central));
    let id=select(57.+sign(x)*9.,37.,central)+round(offset/1.26)+row*6.;
    let bars=max(stationGrid(offset,.396,.047,px),stationGrid(h,.241,.026,span.y));
    let scatter=.34+.5*stain+.15*g.stationGlass.y;
    let reflection=environment(reflect(-eye,n),.12+.46*scatter)*g.stationGlass.z;
    let light=bayPower(id)*(.21+.14*scatter);
    glow=(1.-.944*bars)*(light+reflection*(.071+.13*wet));
    color=vec3f(.016,.024,.033);
    rough=.43;
  }else if(finish==15){
    let cable=stationGrid(p.x-g.stationSite.x,.04,.012,span.x);
    color=vec3f(.25,.221,.166)*(1.-.74*cable)*(1.-.38*stain);
    rough=.46;
    metalness=.29;
  }else if(finish==16){
    let vertical=stationGrid(p.x-g.stationSite.x,.092,.036,span.x);
    let frame=stationGrid(p.y,.864,.127,span.y);
    color=mix(vec3f(.013,.018,.022),vec3f(.084,.122,.129),max(vertical,frame));
    color=mix(color,vec3f(.157,.07,.031),stain*.67);
    rough=.57;
    metalness=.12;
  }else if(finish==5||finish==13){
    let cap=g.stationSite.z-p.y;
    let pos=stackOffset(p);
    let radial=normalize(pos);
    let run=g.stationSite.z-12.96;
    let y=p.y-12.15;
    let up=sat(y/run);
    let soot=exp(-abs(cap)*1.63);
    let lamp=stackLamp(p)*g.stationLight.w;
    let angle=atan2(radial.x,radial.y);
    let spots=.27*exp(-11.*up)*cos(angle*8.);
    let wash=(.044+.69*exp(-2.91*up)+spots)*sqrt(lamp);
    // Runoff gathers in the grooves beneath the rim. Sample around
    // the axis so no texture seam appears on the reverse of the stack.
    let tracks=mix(noise(radial*13.2+p.y*.259),.5,smoothstep(.02,.117,px));
    let runoff=age*smoothstep(.41,.87,tracks+.14*streak)*exp(-.89*cap);
    let scuff=max(.18,1.-.28*stain-.6*soot*age-.53*runoff);
    color=vec3f(.61,.585,.507)*scuff;
    if(finish==5){
      // Broad cast flutes, with the form joints and runoff on a much
      // finer scale. Suppress the normal corrugation before it can beat
      // against the pixel grid in the distant or reflected view.
      let a=angle*36.;
      let turn=px*(36./(2.*PI))/length(pos);
      let grooves=1.-smoothstep(.14,.48,turn);
      let edge=pow(sat(.5+.5*cos(a)),5.)*grooves;
      let slope=sin(a)*(.105+.29*edge)*grooves;
      let normal=radial+vec2f(radial.y,-radial.x)*slope;
      face=normalize(vec3f(normal.x,.235/run,normal.y));
      let joint=stationWire((fract(y/.436+.5)-.5)*.436,.018,1.3*span.y);
      let flutes=1.-.2*edge-.084*grooves*cos(a)-.23*joint;
      color*=flutes;
      if(radial.y>0.&&abs(pos.x)<.48+span.x){
        color*=1.-.92*stationLadder(p,eye,pos,y,run,span);
      }
      glow=wash*color;
    }else if(y<0.){
      // A dark bracketed course directly under the pale base collar.
      let supports=stationGrid(angle,2.*PI/24.,.093,px/length(pos));
      let collar=smoothstep(-.19-px,-.19+px,y);
      color*=mix(.045+.23*supports,.96,collar);
      glow=wash*color+(.012+.19*collar)*lamp;
    }else{
      let bead=stationWire(cap-.676,.067,span.y)+stationWire(cap-.326,.067,span.y);
      let shade=stationWire(cap-.74,.061,span.y)+stationWire(cap-.39,.061,span.y);
      color*=1.+.27*bead-.59*shade;
      glow=wash*color+.071*bead*lamp;
    }
    let dx=pos.x-.33*sign((p.x-g.stationSite.x)*pos.y);
    glow+=vec3f(.32,.006,.001)*g.stationYard.z*exp(-8.*abs(cap-.3)-22.*dx*dx);
  }else{
    color=vec3f(.007,.011,.013);
    if(finish==7){
      glow=stationColor(g.stationYard.y)*g.stationYard.x*(3.4+3.3*sat(dot(n,eye)));
    }else if(finish==8){
      let ribs=stationGrid(p.y-g.stationSite.z,.031,.009,span.y);
      glow=vec3f(9.,.105,.018)*g.stationYard.z*(.93+.29*sat(dot(n,eye))-.44*ribs);
    }
  }
  color*=max(.18,.875+.27*blotch+.25*grain+.18*(grit-.5)*detail-.23*wet);
  let tangent=select(vec3f(1.,0.,0.),vec3f(0.,0.,1.),abs(n.x)>abs(n.z));
  let normal=normalize(face+tangent*bevel.x+vec3f(.083*grain,bevel.y+.11*grain,.12*(streak-.5))*g.finishDetail.x);
  return StationFinish(color,normal,clamp(rough-.17*wet+g.finish.w,.09,1.),metalness,glow);
}
`;var Nt=`// Evaluate the lit air at the bloom target's resolution. Stop at the first
// visible surface, and restrict each integral to the lamp's useful distance.
fn lampHaze(uv:vec2f,jitter:f32)->vec3f {
  let dir=ray(passUV(uv));
  let at=g.inv*vec4f(passUV(uv)*vec2f(2.,-2.)+vec2f(-1.,1.),sampleZ(uv),1.);
  let stop=distance(at.xyz/at.w,g.eye.xyz);
  let reach=g.beams.y;
  let anisotropy=g.beams.z;
  var sum=vec3f(0.);
  for(var i=0u;i<3u;i++){
    let source=g.lamps[3u*i];
    if(source.w<=0.){continue;}
    let delta=source.xyz-g.eye.xyz;
    let along=dot(dir,delta);
    let axis=g.lampAxis[i].xyz;
    let volume=reach+length(axis);
    let halfSpan2=volume*volume-dot(delta,delta)+along*along;
    if(halfSpan2<=0.){continue;}
    let halfSpan=sqrt(halfSpan2);
    let start=max(.0,along-halfSpan);
    let end=min(stop,along+halfSpan);
    if(end<=start){continue;}
    let aim=g.lamps[3u*i+1u];
    let style=g.lamps[3u*i+2u];
    let tint=g.lampWhite[i].rgb;
    let stride=(end-start)/(9.+4.*g.post.w);
    var integral=0.;
    for(var j=0;j<i32(9.+4.*g.post.w);j++){
      let t=start+(f32(j)+.28+.44*jitter)*stride;
      let offset=dir*t-delta;
      let point=offset-axis*clamp(dot(offset,axis)/max(1e-8,dot(axis,axis)),-1.,1.);
      let r2=max(.0001,dot(point,point));
      let forward=point*inverseSqrt(r2);
      let alignment=dot(forward,aim.xyz);
      if(aim.w>-.9999 && alignment<aim.w){continue;}
      let cone=select(smoothstep(aim.w,aim.w+(1.-aim.w)*style.w,alignment),1.,aim.w<-.9999);
      let denom=1.+anisotropy*anisotropy+2.*anisotropy*dot(dir,forward);
      let phase=(1.-anisotropy*anisotropy)*pow(max(.03,denom),-1.5);
      let fade=1.-smoothstep(.18,1.,r2/(reach*reach));
      let mistCoord=(point.xz+source.xz+vec2f(.45,-.27)*point.y)*.62;
      let mist=noise(mistCoord-g.eye.w*vec2f(.22,.09));
      let density=1.+g.beams.w*(2.*mist-1.);
      integral+=density*cone*fade*phase/(r2+style.z*style.z)*exp(-.047*t);
    }
    sum+=tint*source.w*integral*stride;
  }
  if(g.forgeBase.w>0.){
    // Integrate each finite source along the camera ray, stopping on
    // the nearest surface so the pillar and the hammer can cut the glow.
    for(var i=0;i<2;i++){
      let die=i==1;
      let source=select(g.forgeMouth,g.forgeDie,die);
      if(source.w<=0.){continue;}
      let d=warp(source.xyz)-g.eye.xyz;
      let proj=dot(dir,d);
      if(proj<0.){continue;}
      let b2=max(.0,dot(d,d)-proj*proj);
      let scale=source.w;
      let radius=scale*select(.58,.18,die);
      let span=sqrt(radius*radius+b2);
      let falloff=exp(-span/scale*1.91);
      let arc=atan((stop-proj)/span)+atan(proj/span);
      let power=select(98.*g.forgeHeat.x,23.*g.forgeFeed.w,die);
      sum+=vec3f(1.,.133,.018)*power*arc*falloff*scale/span;
    }
  }
  // A shoulder limits white clipping when crossing a narrow beam.
  return 3.*(1.-exp(-.0033*g.beams.x*sum));
}

// Sample a finite emitter. Occlusion uses the actual scene depth at the
// light, not the pixel receiving a ghost or an anamorphic streak.
fn sourceVisibility(origin:vec2f,aspect:vec2f,depth:f32,radius:f32,solar:bool)->f32 {
  let edge=min(origin,1.-origin)*aspect;
  if(min(edge.x,edge.y)<=0.){return 0.;}
  var amount=0.;
  for(var i=0;i<9;i++){
    let a=2.4*f32(i);
    let pos=origin+radius*sqrt(f32(i)*.125)*vec2f(cos(a),sin(a))/aspect;
    let z=sampleZ(pos);
    if(solar){
      amount+=smoothstep(.99993,.99999,z)*smoothstep(.45,1.9,luma(sampleHDR(pos)));
    }else{
      amount+=smoothstep(depth-.00028,depth+.00008,z);
    }
  }
  return amount*smoothstep(0.,radius+.028,min(edge.x,edge.y))/9.;
}

fn lensReflection(uv:vec2f,origin:vec2f,aspect:vec2f,tint:vec3f,brightness:f32)->vec3f{
  let coating=mix(vec3f(1.),.27+1.31*(.5+.5*cos(g.coating.y+vec3f(0.,-2.0944,2.0944))),g.coating.x);
  let p=(uv-origin)*aspect;
  let r=length(p);
  let angle=atan2(p.y,p.x+.000001)-g.ghosts.w;
  let rays=pow(abs(cos(angle*g.ghosts.z*.5)),72.);
  let width=max(1.05/g.screen.y,.0021*g.lensLight.y);
  let streak=exp(-abs(r*sin(angle))/width-r*4.5/g.lensLight.z)*g.ghosts.y;
  let veil=g.lensLight.w*.15/(1.+r*r*67.);
  let size=g.flare.z;
  var lens=tint*(.16*streak*coating+veil+(.12+.58*rays)*exp(-r*27./size));
  let ring=r/size-.117+vec3f(.0037,.0,-.0037)*g.ghosts.x;
  lens+=coating*g.coating.w*.084*exp(-ring*ring*23400.);
  let arc=PI/max(3.,g.lensKit.y);
  for(var i=0;i<i32(g.flare.w);i++){
    let f=f32(i);
    let loc=origin+(.5-origin)*(.58+hash(f+32.)*1.89)*g.flare.y;
    let offset=(uv-loc)*aspect;
    let rad=size*(.009+.087*hash(f+17.));
    if(dot(offset,offset)>2.31*rad*rad){continue;}
    let theta=atan2(offset.y,offset.x+.000001)-g.lensKit.z;
    let blade=cos(arc)/cos((fract(theta/(2.*arc)+.5)-.5)*2.*arc);
    let x=length(offset)/(rad*mix(1.,blade,g.coating.z));
    let spectrum=(.52+.48*cos(f*4.35+vec3f(0.,2.,4.)))*coating;
    let rim=x-1.+vec3f(.086,0.,-.086)*g.ghosts.x;
    let spread=min(125.,.4*rad*rad*g.screen.y*g.screen.y);
    lens+=spectrum*(.13*exp(-rim*rim*spread)+.038*(1.-smoothstep(.61,1.,x)));
  }
  return lens*brightness;
}

fn cameraFlare(uv:vec2f)->vec3f{
  let aspect=vec2f(g.screen.x/g.screen.y,1.);
  var energy=vec3f(0.);
  if(g.flare.x>0. && g.droplet.w>0.){
    let visible=sourceVisibility(g.screen.zw,aspect,1.,.015*g.ambient.z,true);
    if(visible>0.){
      energy+=lensReflection(uv,g.screen.zw,aspect,solarColor(),g.flare.x*visible*g.droplet.w);
    }
  }
  if(g.lensLight.x>0.){
    for(var i=0u;i<3u;i++){
      let source=g.lamps[3u*i];
      if(source.w<=0.){continue;}
      let q=g.vp*vec4f(source.xyz,1.);
      if(q.w<.15){continue;}
      let origin=filmUV(q.xy/q.w*vec2f(.5,-.5)+.5);
      let aim=g.lamps[3u*i+1u];
      let style=g.lamps[3u*i+2u];
      let diff=g.eye.xyz-source.xyz;
      let cone=select(smoothstep(aim.w,aim.w+(1.-aim.w)*style.w,dot(aim.xyz,normalize(diff))),1.,aim.w<-.9999);
      if(cone<=0.){continue;}
      let visible=sourceVisibility(origin,aspect,q.z/q.w,min(.051,.4*style.z/q.w),false);
      if(visible<=0.){continue;}
      let tint=g.lampWhite[i].rgb;
      let power=5.2*source.w/(dot(diff,diff)+style.z*style.z);
      energy+=lensReflection(uv,origin,aspect,tint*3.8,visible*cone*g.lensLight.x*min(2.,power));
    }
  }
  return energy;
}
`;var _t=`@group(1) @binding(0) var hdr:texture_2d<f32>;
@group(1) @binding(1) var sceneDepth:texture_depth_2d;
@group(1) @binding(4) var trailHistory:texture_2d<f32>;
@group(1) @binding(3) var destination:texture_2d<f32>;
@group(1) @binding(2) var glow:texture_2d<f32>;

@group(1) @binding(5) var dryZones:texture_2d<f32>;
@group(1) @binding(6) var wetZones:texture_2d<f32>;
@group(1) @binding(7) var effectMask:texture_2d<f32>;

struct CoveragePair { dry:vec4f, wet:vec4f }
fn coverageAt(uv:vec2f)->CoveragePair{
  let halfTexel=.5/vec2f(textureDimensions(dryZones));
  let p=clamp(passUV(uv),halfTexel,1.-halfTexel);
  let d=textureSampleLevel(dryZones,linear,p,0.).rgb;
  let w=textureSampleLevel(wetZones,linear,p,0.).rgb;
  // Normalize the at-most-three-byte rounding residual on accumulated
  // translucent fragments. Uncovered material belongs to props.
  let total=dot(d+w,vec3f(1.));
  let div=1./max(1.,total);
  var matte=1.;
  if(g.coverage.y!=0.){matte=textureSampleLevel(effectMask,linear,p,0.).r;}
  return CoveragePair(vec4f(d*div,w.x*div),vec4f(w.yz*div,max(0.,1.-total),matte));
}
fn zoneLevel(z:CoveragePair,i:u32)->f32{
  if((u32(g.coverage.x)&(1u<<i))==0u){return 1.;}
  let wet=g.sends[2u*i+1u];
  let level=sat(dot(g.sends[2u*i],z.dry)+dot(wet.xyz,z.wet.xyz));
  return level*mix(1.,z.wet.w,wet.w);
}

// Screen effects use true film coordinates. Only the texture lookups
// convert back to the current exposure's interleaved camera lattice.
fn passUV(uv:vec2f)->vec2f{return uv*g.photoUV.xy+g.photoUV.zw;}
fn filmUV(uv:vec2f)->vec2f{return (uv-g.photoUV.zw)/g.photoUV.xy;}
fn filmPixel(q:Quad)->Quad{
  let uv=filmUV(q.uv);
  return Quad(vec4f(uv*g.screen.xy,q.pos.zw),uv);
}
fn passPixel(uv:vec2f)->vec2i {
  let dims=textureDimensions(sceneDepth);
  return clamp(vec2i(passUV(uv)*vec2f(dims)),vec2i(0),vec2i(dims)-1);
}
fn sampleHDR(uv:vec2f)->vec3f {
  let halfTexel=.5/vec2f(textureDimensions(hdr));
  return textureSampleLevel(hdr,linear,clamp(passUV(uv),halfTexel,1.-halfTexel),0.).rgb;
}
fn sampleZ(uv:vec2f)->f32 {
  return textureLoad(sceneDepth,passPixel(uv),0);
}
fn luma(c:vec3f)->f32 {return dot(c,vec3f(0.2126,0.7152,0.0722));}
fn antialias(uv:vec2f,c:vec3f)->vec3f {
  let px=1./g.screen.xy;
  let a=luma(sampleHDR(uv+vec2f(-px.x,-px.y)));
  let b=luma(sampleHDR(uv+vec2f(px.x,-px.y)));
  let e=luma(sampleHDR(uv+vec2f(-px.x,px.y)));
  let d=luma(sampleHDR(uv+px));
  let lo=min(luma(c),min(min(a,b),min(e,d)));
  let hi=max(luma(c),max(max(a,b),max(e,d)));
  if(hi-lo<max(0.016,hi*0.12)){return c;}
  let dir=vec2f(e+d-a-b,a+e-b-d);
  let fit=1./(min(abs(dir.x),abs(dir.y))+max(0.008,(a+b+e+d)*0.032));
  let shift=clamp(dir*fit,vec2f(-7.),vec2f(7.))*px;
  let sharp=0.5*(sampleHDR(uv-shift/6.)+sampleHDR(uv+shift/6.));
  let soft=0.5*sharp+0.25*(sampleHDR(uv-shift/2.)+sampleHDR(uv+shift/2.));
  return select(soft,sharp,luma(soft)<lo || luma(soft)>hi);
}
// March toward a source at infinity and count the open sky on the way.
// The Sun and the Moon share it. Leak is the light an obstacle lets by.
fn openSky(uv:vec2f,delta:vec2f,jitter:f32,leak:f32)->f32{
  var rays=0.;
  for(var i=0;i<32;i++){
    let k=(f32(i)+jitter)/32.;
    let coord=uv+delta*k*0.79;
    rays+=max(leak,smoothstep(0.9974,0.99999,sampleZ(coord)))*(1.-k);
  }
  return rays;
}
fn shaftField(uv:vec2f,delta:vec2f,jitter:f32)->f32{
  let distance=length(delta);
  if(distance>=1.45){return 0.;}
  return openSky(uv,delta,jitter,0.)*exp(-distance*2.48)*0.0625;
}
// Density of the air and light along the ray, for one point of the picture.
fn moonShafts(uv:vec2f,center:vec2f,jitter:f32)->vec2f{
  // Angular gaps in the scattered light. Work in disc-relative
  // coordinates so texture does not slide as the Moon travels.
  let delta=(center-uv)*vec2f(g.screen.x/g.screen.y,1.);
  let radial=delta/max(.001,length(delta))*g.moonRays.x;
  var gaps=noise(vec2f(125.,270.)+radial*6.2)*.65+noise(vec2f(175.,214.)+radial*13.5)*.35;
  if(g.moonRays.y!=1.){gaps=sat(.5+(gaps-.5)*g.moonRays.y);}
  let density=mix(.58,.16+1.05*gaps*gaps,smoothstep(.04,.2,length(delta)));
  let distance=length(center-uv)*g.moonRays.z;
  let mist=moonMist(uv);
  if(distance>=1.45&&mist<=0.){return vec2f(0.);}
  let open=openSky(uv,center-uv,jitter,g.moonRays.w);
  let air=select(0.,open*exp(-distance*2.48)*.0625,distance<1.45);
  // The cloud around the falls is denser than clear air and close to the
  // camera, so its light falls off more slowly with the angle to the disc.
  return vec2f(density,air+mist*open*exp(-distance*.9)*.0625);
}
@fragment fn bloomFS(q:Quad)->@location(0) vec4f {
  let uv=filmUV(q.uv);
  var light=vec3f(0.);
  let local=(u32(g.coverage.x)&3u)!=0u;
  if(g.optics.y+g.emulsion.z>0.){
    for(var i=0;i<16;i++){
      let a=f32(i)*2.4;
      let pos=uv+vec2f(cos(a),sin(a))*sqrt(f32(i))*mix(.0012,.0062,g.whitewater.w)*vec2f(g.screen.y/g.screen.x,1.);
      var hot=max(vec3f(0.),sampleHDR(pos)-0.71)*0.0625;
      if(local){
        // Attenuate the source of the blur. A lamp on a selected wall
        // can still scatter light beyond the wall into an excluded sky.
        let hit=coverageAt(pos);
        hot*=g.optics.y*zoneLevel(hit,0u)+vec3f(.39,.061,.016)*g.emulsion.z*zoneLevel(hit,1u);
      }
      light+=hot;
    }
  }
  var rays=0.;
  var jitter=0.;
  if(g.optics.z+g.beams.x+g.bounce.z>0.){jitter=noise(uv*g.screen.xy*.25);}
  if(g.optics.z>0.){rays=shaftField(uv,g.screen.zw-uv,jitter);}
  if(!local){light*=g.optics.y+vec3f(.39,.061,.016)*g.emulsion.z;}
  if(g.beams.x>0.){light+=lampHaze(uv,jitter);}
  // One shared glow pass. Project the same infinite direction used to
  // draw the lunar disc, including the offset for each Photo subframe.
  if(g.bounce.z>0.){
    let axis=vec3f(sin(g.moon.y)*cos(g.moon.z),sin(g.moon.z),-cos(g.moon.y)*cos(g.moon.z));
    let clip=g.vp*vec4f(axis,0.);
    if(clip.w>0.0001){
      let center=filmUV(clip.xy/clip.w*vec2f(.5,-.5)+.5);
      let shafts=moonShafts(uv,center,jitter);
      light+=moonTint()*g.bounce.z*shafts.x*shafts.y;
    }
  }
  return vec4f(light,rays);
}
// Six hue anchors and a neutral axis. Each chromatic sample is a
// nonnegative combination of one primary, one secondary and grey.
fn dyePrint(v:vec3f, turquoise:bool)->vec3f{
  let neutral=min(v.x,min(v.y,v.z));
  let ink=v-vec3f(neutral);
  let pair=min(ink,ink.yzx);
  let primary=ink-pair-pair.zxy;
  if(turquoise){
    return vec3f(neutral)+
      primary.r*vec3f(.045,.33,.94)+primary.g*vec3f(.02,.49,.28)+primary.b*vec3f(1.,.7,.11)+
      pair.r*vec3f(.06,.86,.84)+pair.g*vec3f(.67,.78,.34)+pair.b*vec3f(.56,.29,.21);
  }
  return vec3f(neutral)+
    primary.r*vec3f(.96,.12,.075)+primary.g*vec3f(.7,.17,.86)+primary.b*vec3f(.1,.7,.41)+
    pair.r*vec3f(1.,.39,.68)+pair.g*vec3f(.46,.72,.84)+pair.b*vec3f(.86,.41,.29);
}

// IDs 0\u20135 retain the original print response and order. ILFORD SFX is
// an RGB approximation with a red filter. The scene has no IR channel.
fn stockColor(v:vec3f,stock:f32)->vec3f{
  var c=v;
  if(stock==1.){c=vec3f(.98,.92,.87)*v+vec3f(.042,.045,.059);}
  if(stock==2.){c=pow(v,vec3f(.92,1.,1.14))*vec3f(1.04,1.,.96);}
  if(stock==3.){c=mix(vec3f(luma(v)),v,1.32)*vec3f(1.04,1.06,1.11)-.052;}
  if(stock==4.){c=v*vec3f(1.04,.97,.93)+(1.-v)*vec3f(.008,.054,.097);}
  if(stock==5.){c=vec3f(dot(v,vec3f(.31,.59,.10))*1.12-.053);}
  if(stock==6.){
    let y=dot(v,vec3f(.265,.615,.12));
    c=vec3f(y+.33*(y-.46)*y*(1.-y));
  }
  if(stock==7.){
    let y=dot(v,vec3f(.32,.56,.12));
    c=vec3f(.035+.905*y+.09*y*(1.-y));
  }
  if(stock==8.){c=vec3f(dot(v,vec3f(.012,.625,.363))*1.05-.025);}
  if(stock==9.){
    let leaf=smoothstep(.01,.18,v.g-max(v.r,v.b));
    let sky=smoothstep(.01,.32,v.b-v.r);
    let density=dot(v,vec3f(.76,.22,.02))*(1.-.72*sky);
    c=vec3f(mix(density,.94,leaf*.92));
  }
  if(stock==10. || stock==11.){c=dyePrint(v,stock==11.);}
  return c;
}

// Photographic stage. ISO is relative to a metered ISO 100 exposure.
fn printFilm(v:vec3f,p:vec2f)->vec3f{
  let c=stockColor(v,g.film.x);
  let result=(mix(v,c,g.emulsion.w)-.44)*g.emulsion.y+.44;
  if(g.style.y==0.){return result;}
  let frame=floor(g.eye.w*g.emulsion.x);
  let xy=p/g.film.z+vec2f(37.,113.)*frame;
  let grains=textureSampleLevel(grain,linear,xy/512.,0.).rgb-.5;
  let chroma=vec3f(noise(xy+7.),noise(xy+67.),noise(xy+117.))-.5;
  let grainPower=g.style.y*select(.36,.42,g.style.x==2.)*sqrt(g.film.y/100.);
  return result+mix(vec3f(grains.r),chroma,g.film.w)*grainPower*(1.-.6*sat(luma(result)));
}
fn satColor(c:vec3f)->vec3f{return clamp(c,vec3f(0.),vec3f(1.));}
struct Composite { exit:vec2f, enter:vec2f, weight:f32 }
fn transitionUV(point:vec2f,printed:bool)->Composite{
  var uv=point;
  // Two independently simulated worlds. The moving seam follows a different
  // path at each column and keeps both endpoints free of lens displacement.
  let t=abs(g.signal.w);
  var blendWeight=0.;
  var arrivalUV=uv;
  if(t>0.){
    let cascade=g.signal.w<0.;
    let ripple=uv/g.passage.x;
    let motion=t*g.passage.y;
    let water=fbm(vec2f(ripple.x*19.,ripple.y*4.-motion*3.))-.5;
    let seam=(uv.y-.5)*select(.17,.82,cascade)+water*select(.06,.17,cascade);
    let feather=.055+g.materials.y*select(.86,.53,cascade);
    let edge=.5*select(.23,.99,cascade)+feather;
    // Full feather gives a soft dissolve over the whole stroke. At low
    // feather retain the directional front, and always keep it for Cascade.
    // A second smoothstep packed most of the old blend into the middle third.
    let softness=select(smoothstep(.02,.64,g.materials.y),0.,cascade);
    let eased=mix(t*t*(3.-2.*t),t,softness*.76);
    let k=eased+g.passage.z*eased*(1.-eased);
    let front=smoothstep(seam-feather,seam+feather,(2.*k-1.)*edge);
    let dissolve=k-(1.-g.materials.y)*seam*(4.*k*(1.-k));
    blendWeight=mix(front,dissolve,softness);
    if(g.passage.w>0. && t<1.){
      let pos=passUV(point);
      if(printed){
        // The filtered pass has already tone-mapped and displaced the source.
        // Use the exact weight saved before that displacement.
        blendWeight=textureSampleLevel(hdr,linear,pos,0.).a;
      }else{
        // Only real coverage advances the wave. A bright sky stays dry.
        let wet=textureSampleLevel(wetZones,linear,pos,0.).rgb;
        let foam=smoothstep(.14,1.32,luma(textureSampleLevel(hdr,linear,pos,0.).rgb));
        let lead=sat(wet.z+wet.y*(.59+.41*foam)+wet.x*(.08+.38*foam));
        // Fan out from the crest, opening separate parts of the picture at
        // different times. Feather controls how long they coexist locally.
        let contour=(uv.y-.44)*select(.26,.45,cascade)+(abs(uv.x-.5)-.23)*.49+.37*water;
        let centre=clamp(.66+contour-.46*lead,.035,.965);
        let width=.045+.365*g.materials.y;
        // A narrow front already eases each pixel. Keep its travel close
        // to linear so scrubbing the first and last quarter still responds.
        let travel=mix(t,eased,.25);
        let arrival=travel+g.passage.z*travel*(1.-travel);
        let keyed=smoothstep(centre-width,centre+width,mix(-width,1.+width,arrival));
        blendWeight=mix(blendWeight,keyed,g.passage.w);
      }
    }
    let p=uv-.5;
    let spin=g.materials.w*vec2f(-p.y,p.x)*exp(-dot(p,p)*5.);
    let wave=vec2f(water,.24*sin(ripple.x*19.+motion*6.)+water)*select(.085,.21,cascade);
    let lens=4.*blendWeight*(1.-blendWeight);
    let field=(spin+wave*g.materials.z*(1.+g.passage.w*lens*lens))*sin(PI*t);
    uv=clamp(uv+field*blendWeight,vec2f(.001),vec2f(.999));
    arrivalUV=clamp(arrivalUV-field*(1.-blendWeight),vec2f(.001),vec2f(.999));
  }
  return Composite(uv,arrivalUV,blendWeight);
}
fn composite(unprinted:vec3f,blend:Composite)->vec4f{
  let color=pressDraw(unprinted,blend.exit*g.screen.xy,blend.exit);
  // Fade after display effects so the two ends meet on the same
  // neutral or tinted light. Capture and preview use this path too.
  if(g.transition.x==4.){
    let v=g.transition.y;
    let toned=mix(vec3f(luma(color)),color,mix(g.passage.w,1.,v));
    let ceiling=select(1.,g.flags.w,g.flags.z>0.);
    return vec4f(clamp(mix(g.passage.xyz,toned,v),vec3f(0.),outputSRGB(vec3f(ceiling))),1.);
  }
  if(blend.weight<=0.){return vec4f(color,1.);}
  let centre=passUV(blend.enter);
  var other=textureSampleLevel(destination,linear,centre,0.).rgb;
  if(blend.weight>=1.){return vec4f(other,1.);}
  // Dispersion follows the refraction, with a radial component for a
  // straight dissolve. Keep the two extra samples local to the overlap.
  if(g.transition.z>0.){
    let delta=blend.enter-blend.exit;
    let ray=delta*inverseSqrt(.0016+dot(delta,delta));
    let reach=4.*blend.weight*(1.-blend.weight);
    let offset=(ray+(blend.enter-.5)*1.25)*g.photoUV.xy*(.014*g.transition.z*reach*reach);
    other.r=textureSampleLevel(destination,linear,centre+offset,0.).r;
    other.b=textureSampleLevel(destination,linear,centre-offset,0.).b;
  }
  let base=sqrt(mix(color*color,other*other,blend.weight));
  if(g.transition.w<=0.){return vec4f(base,1.);}
  // The band follows the overlap. Use the local contrast and two actual
  // hues so matching shots stay quiet. Roll off into the display headroom.
  let w=4.*blend.weight*(1.-blend.weight);
  let band=w*w*w*w;
  let separation=smoothstep(.03,.72,length(other-color));
  let tint=max(color,other);
  let ceiling=outputSRGB(vec3f(select(1.,g.flags.w,g.flags.z>0.)));
  let energy=g.transition.w*separation*band*(.17+.68*band*band*band);
  let light=(.14+.86*satColor(tint))*max(ceiling-base,vec3f(0.))*energy;
  return vec4f(base+light,1.);
}
@fragment fn display(pixel:Quad)->@location(0) vec4f{
  let q=filmPixel(pixel);
  let c=sampleHDR(q.uv);
  let formatted=displayFormat(min(c,vec3f(1.)),q.pos.xy)+max(vec3f(0.),c-1.)*(1.-g.filterFx.y);
  return composite(formatted,transitionUV(q.uv,true));
}
// The canvas carries extended sRGB. Headroom is a multiple of *linear*
// reference white. A value of 2 encodes to ~1.353 on the float target.
fn outputSRGB(v:vec3f)->vec3f {
  return select(1.055*pow(max(v,vec3f(0.)),vec3f(1./2.4))-.055,v*12.92,v<=vec3f(.0031308));
}
struct Print {
  base:vec3f,
  specular:vec3f,
}
fn standardPrint(c:vec3f)->vec3f{
  return clamp(c*(2.51*c+0.03)/(c*(2.43*c+0.59)+0.14),vec3f(0.),vec3f(1.));
}
fn lightRange(c:vec3f,peak:f32,sdr:vec3f,headroom:f32)->Print {
  let base=outputSRGB(sdr);
  let room=headroom-1.;
  if(room<=0.||peak<=1.){return Print(base,vec3f(0.));}
  // A continuous shoulder with zero initial slope keeps diffuse tones
  // identical. Drive all primaries from one peak to retain highlight hue.
  let slope=(peak-1.)*(peak-1.);
  let light=room*slope/(slope+8.*room);
  return Print(base,outputSRGB(sdr+light*(c/peak))-base);
}

fn printRange(scene:vec3f,headroom:f32)->Print {
  let c=clamp(scene,vec3f(0.),vec3f(8192.));
  return lightRange(c,max(c.r,max(c.g,c.b)),standardPrint(c),headroom);
}

// Both arcs of the transfer curve meet at 18% with the same tangent.
// Scale from one peak, then take the shortest path towards neutral.
// Leave the radiance ratio available to the extended-range output.
fn developLight(c:vec3f,peak:f32,shape:vec4f,dyes:vec4f)->vec3f{
  if(peak<=0.){return vec3f(dyes.y);}
  let ev=log2(peak/.18);
  let depth=select(1.-shape.y,shape.y-dyes.y,ev<0.);
  let bend=select(dyes.x,shape.w,ev<0.);
  let offset=ev*shape.z/depth;
  let value=shape.y+depth*offset*pow(1.+pow(abs(offset),bend),-1./bend);
  let glare=max(0.,ev-dyes.z);
  let hue=mix(vec3f(1.),c/peak,exp2(-dyes.w*glare*glare));
  return vec3f(dyes.y)+hue*(value-dyes.y);
}
fn developPrint(scene:vec3f,headroom:f32,shape:vec4f,dyes:vec4f)->Print{
  if(shape.x<=0.){return printRange(scene,headroom);}
  let c=clamp(scene,vec3f(0.),vec3f(8192.));
  let peak=max(c.r,max(c.g,c.b));
  let base=mix(standardPrint(c),developLight(c,peak,shape,dyes),shape.x);
  return lightRange(c,peak,base,headroom);
}

// Register the plates in paper space. Linear radiance differences can
// exceed the entire ink gamut at a sun disk even on a plain white sky.
fn plateShift(radiance:vec3f,exposure:f32)->vec3f {
  let plate=printRange(radiance*exposure-.012,1.).base;
  let delta=plate.yz-plate.xx;
  return vec3f(delta.x,.86*delta.y,delta.y)*.63;
}

fn magnifiedUV(uv:vec2f)->vec2f{
  if(g.timeLens.z>0.){
    return mix(uv,g.timeLens.xy+(uv-g.timeLens.xy)/g.lensTrim.x,lensMask(uv));
  }
  return uv;
}

fn airSource(uv:vec2f)->vec2f{
  if(g.airLens.x>0.){
    // Film coordinates keep the distortion fixed across photo tiles. Use
    // the simulation clock so a pause freezes both the air and the water.
    let aspect=g.screen.x/g.screen.y;
    let ray=uv*vec2f(aspect,1.);
    let h=smoothstep(g.airLens.w-.32,g.airLens.w+.04,uv.y);
    let t=g.eye.w*g.airLens.y;
    let cell=ray*vec2f(39.,17.)/g.airLens.z;
    let drift=vec2f(.17*sin(1.5*t+cell.y),t);
    let flow=noise(cell+drift)-.5;
    let fine=noise(cell*1.91+drift*2.43+flow)-.5;
    let offset=vec2f((flow+.41*fine)/aspect,.42*flow-fine);
    return saturate(uv+offset*g.airLens.x*h*1.7);
  }
  return uv;
}

// Match CameraRig.scenePoint before any scene or depth reads. Compute
// the optical loss on the full film. Grain, bars and rim stay on output.
fn sampleObjective(film:vec2f)->vec3f{
  var uv=film;
  var cornerLoss=0.;
  if(g.lensCurve.z>0.){
    let offset=film-g.lensPlane.xy;
    let radius2=dot(offset*offset,g.lensPlane.zw);
    if(g.lensCurve.x!=0.){
      uv=g.lensPlane.xy+offset*((1.+g.lensCurve.x*radius2)*g.lensCurve.y);
    }
    cornerLoss=g.lensCurve.z*radius2*radius2;
  }
  if(g.lensCurve.w>0.){
    let height=dot(film-.5,g.filterAxis.xy)+g.filterAxis.z;
    cornerLoss+=g.lensCurve.w*smoothstep(0.,1.,height);
  }
  return vec3f(uv,cornerLoss);
}

@fragment fn finish(pixel:Quad)->@location(0) vec4f {
  let q=filmPixel(pixel);
  // The amber coverage pattern must remain legible under any film,
  // display filter, lens or exposure. It never enters the saved image.
  if(g.gradeMode.x>0.){
    return vec4f(outputSRGB(satColor(sampleHDR(q.uv)*.54)),1.);
  }
  var uv=q.uv;
  let blend=transitionUV(uv,false);
  uv=blend.exit;
  let fade=1.-g.transition.y;
  let radiusFromCenter=length((uv-.5)*vec2f(g.screen.x/g.screen.y,1.));
  let phaseAngle=2.*PI*(g.passage.x*radiusFromCenter-g.passage.y*g.transition.z);
  if(g.transition.x==1.){
    let row=floor(q.pos.y/max(1.,g.screen.y/g.passage.x));
    let glitch=hash(row+floor(g.transition.z*g.passage.y)*67.);
    uv.x=fract(uv.x+round((glitch-.5)*64.*g.passage.z*fade*fade)/128.);
  }else if(g.transition.x==2.){
    uv=clamp(uv+(uv-.5)*sin(phaseAngle)*g.passage.z*fade,vec2f(.001),vec2f(.999));
  }else if(g.transition.x==3.){
    uv=.5+(uv-.5)/(1.+g.passage.x*(1.-g.transition.z)*(1.-g.transition.z));
  }
  uv=magnifiedUV(uv);
  uv=airSource(uv);
  let optics=sampleObjective(uv);
  uv=optics.xy;
  var film=vec3f(0.);
  var wetLine=g.dive.z;
  if(g.dive.x>0.&&abs(wetLine)<.16){
    let edge=wetEdge(uv);
    wetLine=edge.x;
    uv=clamp(uv+edge.yz/g.photoUV.xy,vec2f(0.),vec2f(1.));
  }
  if(g.dive.x>0.&&g.diveGlass.x>0.&&g.dive.w<1.){
    film=drainingFilm(uv);
    uv=clamp(uv+film.xy,vec2f(0.),vec2f(1.));
  }
  // Gather once in the pre-warp frame so the effect cannot move its
  // own eligibility. Global scenes never sample a material map.
  var routed=CoveragePair(vec4f(0.),vec4f(0.));
  if((u32(g.coverage.x)&124u)!=0u){routed=coverageAt(uv);}
  let fractalLevel=g.julia.x*zoneLevel(routed,2u);
  let lensLevel=g.orbitGrade.w*zoneLevel(routed,3u);
  let trapLevel=g.orbitGrade.y*zoneLevel(routed,4u);
  let damageLevel=g.damage.x*zoneLevel(routed,5u);
  let demoLevel=g.demo.y*zoneLevel(routed,6u);
  let phase=g.eye.w*g.demo.z;
  if(g.demo.x>0.&&demoLevel>0.&&g.demo.x!=3.){
    let aspect=vec2f(g.screen.x/g.screen.y,1.);
    let center=(uv-.5)*aspect;
    var sampleAt=uv;
    if(g.demo.x==1.||g.demo.x==2.){
      let r=max(.001,length(center));
      let angle=atan2(center.y,center.x+.00001);
      if(g.demo.x==1.){
        let a=angle+.21*sin(2.*angle+phase)+phase*.25;
        let depth=-log(r)*g.demo.w+phase;
        sampleAt=vec2f(a*g.globe.x/(2.*PI),depth*.76+.27*sin(3.*a+phase));
      }else{
        let slice=2.*PI/g.globe.x;
        let a=abs(fract((angle+phase*.27)/slice+.5)-.5)*slice+phase*.18;
        sampleAt=.5+r*g.demo.w*vec2f(sin(a),-cos(a))/aspect;
      }
    }else{
      let p=center*11.*g.demo.w;
      sampleAt+=.061*vec2f(sin(phase*2.+p.y+cos(p.x-phase)),sin(p.x+.8*cos(p.y+phase)-phase));
    }
    let repeatUV=1.-abs(fract(sampleAt*.5)*2.-1.);
    uv=mix(uv,repeatUV,demoLevel);
  }
  var orbitColor=vec3f(0.);
  if(g.julia.x>0.){
    let angle=g.eye.w*g.fractal.z+g.orbitFrame.w;
    let point=(uv-.5)*vec2f(g.screen.x/g.screen.y,1.)*2.6/g.julia.w;
    let location=g.orbitFrame.xy+mat2x2f(cos(angle),sin(angle),-sin(angle),cos(angle))*point/g.orbitFrame.z;
    var z=location*(1.-g.orbitMap.x);
    let c=mix(g.julia.yz,location,g.orbitMap.x);
    var distanceToAxis=2.;
    var iterations=0.;
    for(var j=0;j<12+6*i32(g.fractal.w)+i32(g.orbitTrap.x);j++){
      let f=mix(z,abs(z),g.orbitMap.y)*vec2f(1.,1.-2.*g.orbitMap.z);
      let square=vec2f(f.x*f.x-f.y*f.y,2.*f.x*f.y);
      let cube=vec2f(square.x*f.x-square.y*f.y,square.y*f.x+square.x*f.y);
      z=mix(square,cube,g.orbitMap.w)+c;
      let trap=select(abs(z.y),abs(length(z)-g.orbitTrap.y),g.orbitTrap.y>0.);
      distanceToAxis=min(distanceToAxis,trap);
      iterations+=1.;
      if(dot(z,z)>64.){iterations-=log2(log2(length(z)));break;}
    }
    let curl=iterations*.35*g.orbitTrap.w+angle;
    let trap=exp(-g.orbitTrap.z*distanceToAxis);
    // Integrate contours that become narrower than a pixel. Filtering
    // also limits the change in refraction near the escape boundary.
    let resolution=1.-smoothstep(.9,4.8,fwidth(curl)*g.sampling.x);
    let palette=.5+.5*resolution*cos(curl+g.orbitGrade.x+vec3f(.2,2.23,4.27));
    orbitColor=palette*(.34+.66*trap)*trapLevel;
    // sampleHDR knows both the working resolution and the interleaved
    // Photo grid. A fixed inset here would move even untouched border pixels.
    let distortion=fractalLevel*lensLevel*(.016+.084*trap)*resolution;
    if(distortion>0.){uv=saturate(uv+distortion*vec2f(cos(curl),sin(curl)));}
  }
  var block=0.; var tear=0.; var loss=0.;
  if(damageLevel>0.){
    let clock=floor(g.eye.w*g.signal.x)+g.signal.y;
    let band=hash(floor(q.pos.y/g.bash.x)+clock*3.1);
    block=noise(floor(q.pos.xy/(g.filterFx.z*5.*g.bash.y))+clock*173.);
    if(g.syncFault.x>0.){
      // Continuous loss of horizontal sync, underneath hard digital cuts.
      let y=q.uv.y;
      let drift=g.eye.w*g.signal.x+.017*g.signal.y;
      let roll=sin(17.*y-1.32*drift)+.36*sin(51.*y+.47*drift);
      let hashNoise=hash(floor(q.pos.y)*11.+clock)-.5;
      uv.x+=damageLevel*g.syncFault.x*(.058*roll+.007*hashNoise);
    }
    tear=step(1.-damageLevel*.38,band)*g.damage.y;
    loss=step(1.-damageLevel*g.damage.w*.78,block);
    uv.x=fract(uv.x+damageLevel*((hash(band)-.5)*tear+loss*(block-.5)*.5));
    uv.y=fract(uv.y+loss*(band-.5)*.38);
  }
  if(drawing){uv=drawingCoordinates(uv);}
  if(g.style.x==CONSOLE){uv=(floor(uv*raster())+.5)/raster();}
  if(g.style.x==7.){
    let cells=g.screen.xy/max(1.,g.screen.y/420.);
    uv=(floor(uv*cells)+.5)/cells;
  }
  if(g.style.x==N64||g.style.x==GUILD){
    let lines=select(g.cartridge.w,g.realm.w,g.style.x==GUILD);
    let dims=lines*vec2f(g.screen.x/g.screen.y,1.);
    if(g.style.x==N64){uv.x+=g.video.w*sin(uv.y*47.+g.eye.w*3.3)/dims.x;}
    uv=(floor(uv*dims)+.5)/dims;
  }
  var c=sampleHDR(uv);
  if(drawing&&g.style.x==OILS){c=wetPigment(uv,c);}
  if(g.style.x==N64){
    let dx=vec2f(g.screen.y/(g.screen.x*g.cartridge.w),0.);
    c=mix(c,(sampleHDR(uv-dx)+sampleHDR(uv+dx))*.5,g.cartridge.z*.47);
  }
  if(g.post.x>0.){c=antialias(uv,c);}
  if(g.lens.y>0. && g.style.x>=2.){
    let z=sampleZ(uv);
    let depth=0.07/(1.-z*0.9995625);
    // Thin lens circle of confusion in sensor heights. The blur trim
    // magnifies small circles for miniature and macro shots.
    let close=g.closeFocus.x;
    let f=g.iris.w;
    let minFocus=mix(.5,max(.071,(f+1.)*.001),close);
    let focus=max(minFocus,g.lens.x+(uv.y-.5)*g.iris.z);
    let coc=max(0.,abs(depth-focus)-g.closeFocus.y*close)/max(.07,depth);
    let diameter=f*f*coc/(g.lensKit.x*max(1.,1000.*focus-f)*g.frost.w);
    // Close focus uses the real radius in sensor heights at full blur.
    // The optional wider band approximates stacking several focus planes.
    let radius=min(.064,g.lens.y*diameter*mix(15.,.5,close));
    if(radius*g.screen.y>.24){
      var blur=vec3f(0.);
      var weights=0.;
      let count=min(12.+10.*g.post.w,6.+radius*g.screen.y*3.);
      let taps=i32(ceil(count));
      let blades=g.lensKit.y;
      let halfArc=PI/blades;
      for(var i=0;i<taps;i++){
        let a=f32(i)*2.39996+g.lensKit.z;
        let theta=(fract((a-g.lensKit.z)/(2.*halfArc)+.5)-.5)*2.*halfArc;
        let polygon=mix(cos(halfArc)/cos(theta),1.,g.iris.x);
        let offset=vec2f(cos(a)*g.screen.y/g.screen.x*g.iris.y,sin(a)/sqrt(g.iris.y));
        let loc=uv+radius*polygon*sqrt(f32(i)/count)*offset;
        let b=sampleHDR(loc);
        let aperture=polygon*sqrt(f32(i)/count)*vec2f(cos(a),sin(a));
        let clipPupil=aperture+(uv-.5)*close*g.closeFocus.z*1.36;
        let visible=1.-smoothstep(1.,1.14,dot(clipPupil,clipPupil));
        let weight=visible*sat(count-f32(i))*(1.+min(luma(b),5.)*g.filterFx.w)*(.03+.97*smoothstep(-.005,.0001,sampleZ(loc)-z));
        weights+=weight;
        blur+=weight*b;
      }
      c=mix(c,blur/max(.000001,weights),smoothstep(0.24,1.65,radius*g.screen.y));
    }
  }
  if(g.transition.x==4. && g.transition.w>.05){
    let radius=g.transition.w/g.screen.xy;
    var soft=vec3f(0.);
    for(var j=0.;j<12.;j+=1.){
      let a=j*2.39996;
      soft+=sampleHDR(uv+radius*sqrt((j+.5)/12.)*vec2f(cos(a),sin(a)));
    }
    c=mix(c,soft/12.,smoothstep(.05,1.6,g.transition.w));
  }
  if(g.lensTrim.w>0.){
    let exposed=textureSampleLevel(trailHistory,linear,uv,0.).rgb;
    let tint=.72+.28*cos(g.trail.y+vec3f(0.,-2.094,2.094));
    let glowColor=mix(exposed,vec3f(luma(exposed))*tint,g.trail.z);
    let difference=sat((luma(exposed)-luma(c))/max(.025,luma(exposed)));
    c=mix(c,max(c,glowColor*g.trail.x),difference*g.expose.z);
  }
  var ao=0.;
  if(g.post.y>0.){
    let z=sampleZ(uv);
    for(var i=0;i<8;i++){
      let a=f32(i)*2.4;
      let dz=z-sampleZ(uv+vec2f(cos(a),sin(a))*0.002*(f32(i)+1.));
      ao+=smoothstep(0.000007,0.0002,dz)*(1.-smoothstep(0.0003,0.0014,dz));
    }
    // Ignore occlusion behind opaque plunge foam. Depth here belongs to
    // the sheet or the bed, while poolFS lights the roller's own surface.
    let tag=textureLoad(hdr,passPixel(uv),0).a;
    let cover=select(0.,4.*(tag-1.),tag>1.&&tag<=1.25);
    c*=1.-ao*.055*(1.-cover);
  }
  if(g.prismSource.w>0.){c=mistPrism(c,uv);}
  if(g.optics.y+g.emulsion.z+g.beams.x+g.bounce.z+g.optics.z>0.){
    var b=vec4f(0.);
    for(var j=-1;j<=1;j++){
      for(var i=-1;i<=1;i++){
        b+=textureSampleLevel(glow,linear,passUV(clamp(uv+vec2f(f32(i),f32(j))*0.003,vec2f(0.008),vec2f(0.992))),0.)/9.;
      }
    }
    if(g.optics.y+g.emulsion.z+g.beams.x+g.bounce.z>0.){c+=b.rgb;}
    c+=lightColor()*b.a*g.optics.z*.35;
  }
  if(g.flare.x+g.lensLight.x>0.){c+=cameraFlare(uv);}
  if(g.dive.x>0.){
    if(wetLine>-.008){c=divePath(c,uv,wetLine);}
    c+=film.z*vec3f(.91,.985,1.);
  }
  if(damageLevel>0.){
    if(g.damage.z>0.){
      let shift=vec2f(g.damage.z*damageLevel*(.3+tear)/g.screen.x,0.);
      c=mix(c,vec3f(sampleHDR(uv+shift).r,c.g,sampleHDR(uv-shift).b),damageLevel);
    }
    if(g.syncFault.y>0.){
      let slip=vec2f((.003+g.syncFault.y*.028)*g.bash.y,0.);
      let trail=.68*sampleHDR(uv-slip)+.32*sampleHDR(uv-2.23*slip);
      c=mix(c,trail,.66*damageLevel*g.syncFault.y);
    }
    c=mix(c,abs(c.brg-vec3f(block,.15,.3)),loss*damageLevel);
  }
  if(g.soap.y+g.plasma.y+g.desktop.x+g.saver.y>0.){
    let tag=textureLoad(hdr,passPixel(uv),0).a;
    let actor=tag==61.||tag==62.||(tag>=44.&&tag<=47.);
    let p=(uv-.5)*vec2f(g.screen.x/g.screen.y,1.);
    let t=g.eye.w*g.enamel.w;
    var desktop=c*(1.-.91*g.desktop.x);
    if(g.plasma.y>0.){desktop=plasmaField(desktop,p,uv,t);}
    if(g.soap.y>0.){desktop=soapFilm(desktop,p,uv,t);}
    if(g.saver.y>0.){desktop=patrolLight(desktop,uv,t);}
    c=select(desktop,c,actor);
  }
  if(optics.z>0.){c*=exp2(-optics.z);}
  c*=g.filterGlass.rgb;
  c*=g.film.y/100.*exp2(g.sun.w);
  c=max(vec3f(0.),mix(vec3f(luma(c)),c,g.optics.x));
  c=max(vec3f(0.),c-.012*(1.-g.printCurve.x));
  if(g.darkGrade.w+g.midGrade.w+g.brightGrade.w>0.){
    let y=luma(c);
    let shadows=1.-smoothstep(.01,.19,y);
    let highlights=smoothstep(.23,.95,y);
    c=shadows*gradeTarget(c,g.darkGrade)+(1.-shadows-highlights)*gradeTarget(c,g.midGrade)+highlights*gradeTarget(c,g.brightGrade);
  }
  let paper=developPrint(c,select(1.,g.flags.w,g.flags.z>0.),g.printCurve,g.printColor);
  c=paper.base;

  if(g.style.x==1.){
    // Ink and pigment at a fixed page size. Integrate the hatch strokes
    // over a pixel to suppress shimmer as the plate moves through the lens.
    let page=uv*g.screen.xy*(1080./g.screen.y);
    let fibers=noise(page*vec2f(.19,1.86));
    let stain=fbm(page*.022);
    let y=sat(luma(c));
    let cut=page/g.folio.w+stain*.44;
    let aa=clamp(1080./(g.screen.y*g.folio.w),.035,.48);
    let stroke=abs(fract(vec2f(cut.x+.74*cut.y,cut.y-.78*cut.x))-.5);
    let hatch=1.-smoothstep(vec2f(.075)-aa*.5,vec2f(.075)+aa*.5,stroke);
    let ink=sat(g.folio.x*(2.46*length(vec2f(dpdx(y),dpdy(y)))+.32*abs(fibers-.5)));
    let lines=sat(g.folio.z*(hatch.x*sat(.98-1.7*y)+hatch.y*sat(.66-1.74*y)));
    let leaf=vec3f(1.,.62,.083)*(.87+.31*fibers)+.22*smoothstep(.58,.86,stain);
    let vellum=vec3f(1.,.876,.64)*(1.+g.vellum.x*(.23*(stain-.5)+.17*(fibers-.5)));
    let black=vec3f(.095,.054,.073);
    let azurite=vec3f(.073,.25,.39);
    let verdigris=vec3f(.21,.49,.4);
    let clay=vec3f(.72,.19,.093);
    let chroma=c.r-c.b+.15*(stain-.5);
    var mineral=mix(azurite,verdigris,smoothstep(-.13,.03,c.g-c.b));
    mineral=mix(mineral,clay,smoothstep(.015,.18,chroma));
    let axis=vec3f(.57735027);
    mineral=mineral*cos(g.vellum.w)+cross(axis,mineral)*sin(g.vellum.w)+axis*dot(axis,mineral)*(1.-cos(g.vellum.w));
    // Contours follow the relief, never the frame. Reserve leaf for fine
    // lit edges of middle-tone objects. White spray keeps its local hue.
    let depth=log(max(.00042,1.-sampleZ(uv)*.99956));
    let etched=smoothstep(.015,.32,fwidth(depth))*g.vellum.z;
    let wash=mix(mix(black,mineral,smoothstep(.0,.46,y)),vellum,smoothstep(.38,.94,y));
    let preserve=smoothstep(.58,.96,y);
    let pigment=mix(wash,vec3f(y),.22+.56*preserve);
    c=mix(c,pigment,g.folio.y*.79);
    c=mix(c,black,sat(.58*ink+.58*lines+.44*etched)*(1.-.62*preserve));
    let gild=smoothstep(.24,.64,y)*(1.-preserve)*sat(.65*ink+.41*etched)*smoothstep(.34,.72,stain);
    c=mix(c,leaf,sat(g.vellum.y*gild));
  }else if(g.style.x==2.){
    c=mix(vec3f(0.042,0.066,0.083),vec3f(1.,0.937,0.822),c);
  }else if(g.style.x==FANTASY){
    let y=luma(c);
    let amber=smoothstep(.34,.88,y);
    let sepia=mix(vec3f(.59,.76,.83),vec3f(1.15,.98,.72),amber);
    c=mix(c,sepia*y,.54);
    c=(c-.37)*1.14+.35+vec3f(.017,.028,.034);
  }else if(g.style.x>=3.){
    let graded=c*(1.06-0.025*c)-0.017;
    c=mix(c,graded,0.75);
  }

  if(g.demo.x==3. && demoLevel>0.){
    for(var i=0.;i<6.;i+=1.){
      let y=.5+.39*sin(phase*1.8+i*1.6+.62*sin(uv.x*5.*g.demo.w+phase+i));
      let k=sat(1.-abs(y-uv.y)*22./g.demo.w);
      if(k==0.){continue;}
      let hue=.54+.46*cos(i*2.+phase+vec3f(0.,2.,4.));
      c=mix(c,hue*(.33+.98*k)+pow(k,8.)*.82,k*demoLevel);
    }
  }
  if(fractalLevel>0.){c=mix(c,orbitColor*(.28+1.35*luma(c))+c*g.orbitGrade.z,fractalLevel);}
  c=printFilm(c,q.pos.xy);
  if(g.style.x==GUILD){
    let y=max(.018,luma(c));
    c=mix(vec3f(y),c,1.28)*((round(y*g.guild.y)+.12)/g.guild.y)/y;
    c*=mix(vec3f(1.),vec3f(1.21,1.03,.77),g.realm.x*smoothstep(.12,.72,y));
  }
  if(g.style.x==CONSOLE||g.style.x==N64){
    let grid=select(raster(),g.cartridge.w*vec2f(g.screen.x/g.screen.y,1.),g.style.x==N64);
    let p=vec2u(floor(uv*grid))%4u;
    let pattern=array<f32,16>(-4.,0.,-3.,1., 2.,-2.,3.,-1., -3.,1.,-4.,0., 3.,-1.,2.,-2.);
    let offset=(pattern[p.y*4u+p.x]+.5)*select(g.signal.z,g.video.y,g.style.x==N64)/8.;
    let scale=select(31.,exp2(round(g.video.z))-1.,g.style.x==N64);
    c=round(c*scale+offset)/scale;
  }
  if(g.style.x==8.){
    let px=g.outline.x*vec2f(max(1.,g.screen.y/840.))/g.screen.xy;
    let xstep=vec2f(px.x,0.);
    let ystep=vec2f(0.,px.y);
    let zd=vec2f(sampleZ(uv+xstep)-sampleZ(uv-xstep),sampleZ(uv+ystep)-sampleZ(uv-ystep));
    let y=max(.006,luma(c));
    let edges=smoothstep(g.outline.y,g.outline.y+.36,length(zd)/max(.001,1.-sampleZ(uv)));
    let detail=smoothstep(.058,.39,length(vec2f(dpdx(y),dpdy(y))))*g.outline.z;
    let tone=max(.0,floor(y*g.paint.z+.45+g.paper.w)/g.paint.z);
    let ink=g.press.x*(.63+.37*cos(g.outline.w+vec3f(0.,-2.094,2.094)));
    let r=vec2f(cos(g.press.z),sin(g.press.z));
    let xy=mat2x2f(r,vec2f(-r.y,r.x))*q.pos.xy*(1080./max(720.,g.screen.y));
    let pen=2.*PI*xy/g.press.w;
    let hatch=smoothstep(.42,.82,sin(pen.x))*(1.-smoothstep(.06,.44,y));
    let crossed=smoothstep(.42,.82,sin(pen.y))*(1.-smoothstep(.05,.27,y))*g.dots.x;
    let radius=.48*sqrt(sat(.95-y));
    let dots=1.-smoothstep(radius-.065,radius+.065,length(fract(xy/g.dots.z)-.5));
    let reserve=1.-g.paper.y*smoothstep(.67,1.,y);
    var pigment=max(vec3f(.01),mix(vec3f(y),c,g.press.y))*(tone+.045)/y;
    if(g.dots.w>0.){
      let dx=vec2f(g.dots.w/g.screen.x,0.);
      let plate=vec3f(luma(sampleHDR(uv)),luma(sampleHDR(uv+dx)),luma(sampleHDR(uv-dx)));
      pigment+=plateShift(plate,g.film.y/100.*exp2(g.sun.w));
    }
    let tooth=noise(q.pos.xy*.53);
    pigment*=1.+g.paper.x*(vec3f(.05,-.01,-.13)+(tooth-.5)*.52);
    let black=g.paper.z*(1.-smoothstep(.1,.34,y));
    c=mix(pigment,ink,sat(g.paint.x*(edges+detail)+reserve*(black+g.dots.y*dots+.72*g.paint.y*(hatch+crossed))));
  }
  if(g.timeLens.z>0.){
    let border=abs(lensDistance(q.uv)-1.)*g.screen.y*g.timeLens.z;
    c+=vec3f(.62,.9,1.)*g.lensTrim.y*exp(-border*.59);
  }
  if(drawing){c=studioFinish(c,uv,q.pos.xy);}
  var result=satColor(c)+select(paper.specular,vec3f(0.),drawing&&g.style.x==12.);
  // Destructive video operations work on display codes after the
  // sensor response. Preserve HDR values outside the wet signal.
  if(damageLevel>0. && (g.bash.z<8. || g.bash.w>0.)){
    let levels=exp2(g.bash.z)-1.;
    let codes=round(satColor(result)*levels)/levels;
    let negative=vec3u(round(codes*255.)) ^ vec3u(u32(g.bash.w));
    result=mix(result,vec3f(negative)/255.,damageLevel);
  }
  if(g.lens.z>0. && abs(q.uv.y-.5)>.394){result=vec3f(0.);}
  if(g.transition.x==1.){
    let shift=u32(round(fade*g.passage.w));
    let bytes=vec3u(round(satColor(result)*255.));
    let crushed=vec3f((bytes>>vec3u(shift))<<vec3u(shift))/255.;
    result=mix(result,crushed,fade)*g.transition.y;
  }else if(g.transition.x==2.){
    let carrier=cos(phaseAngle+vec3f(0.,2.0944,-2.0944));
    result*=g.transition.y*(1.+g.passage.w*fade*carrier);
  }else if(g.transition.x==3.){
    result=mix(result,vec3f(1.),g.passage.y*(1.-g.transition.z)*(1.-g.transition.z));
  }
  if(g.transition.x==2. && g.flags.z>0.){
    result=clamp(result,vec3f(0.),outputSRGB(vec3f(g.flags.w)));
  }
  if(g.filterFx.x>0. && g.filterFx.y>0.){return vec4f(result,blend.weight);}
  return composite(result,blend);
}

// Un-tonemapped highlight retention. Tint and gain are applied on display,
// outside the feedback path, to avoid accumulating energy while paused.
@fragment fn shutterFS(q:Quad)->@location(0) vec4f{
 let src=sampleHDR(q.uv);
 let prev=textureSampleLevel(destination,linear,q.uv,0.).rgb;
 let y=luma(prev);
 let trail=prev*g.expose.y*smoothstep(g.expose.w*.5,g.expose.w+.001,y);
 return vec4f(max(src,trail),1.);
}
`;var Ht=`// Display formats operate on the composited film in display space. All
// coordinates are full exposure pixels, including interleaved stills.
// The pipeline is omitted entirely when format or strength is off.

fn ordered4(cell:vec2f)->f32{
  let bayer=array<f32,16>(0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
  let ij=vec2u(cell)%4u;
  return (bayer[ij.y*4u+ij.x]-7.5)/16.;
}

// Four bilinear taps over the footprint. A single sharp sample at the
// centre of a large cell sparkles on ripples and thin bright branches.
fn rasterCell(center:vec2f, pitch:vec2f)->vec3f{
  let offset=.247*pitch/g.screen.xy;
  let uv=center/g.screen.xy;
  let diagonal=offset*vec2f(1.,-1.);
  return .25*(satColor(sampleHDR(uv-offset))+satColor(sampleHDR(uv+offset))
    +satColor(sampleHDR(uv-diagonal))+satColor(sampleHDR(uv+diagonal)));
}

fn egaInk(value:vec3f)->vec3f{
  // The low-intensity yellow entry is brown.
  var best=9.;
  var result=vec3f(0.);
  for(var j=0u;j<16u;j++){
    let bit=vec3f(f32((j>>2u)&1u),f32((j>>1u)&1u),f32(j&1u));
    let palette=select(bit*(2./3.)+f32(j>>3u)/3.,vec3f(2./3.,1./3.,0.),j==6u);
    let delta=palette-value;
    let dist=dot(delta*delta,vec3f(.90,1.21,.71));
    if(dist<best){best=dist;result=palette;}
  }
  return result;
}

fn ansiInk(color:vec3f,local:vec2f)->vec3f{
  // A 5 \xD7 7 text cell with packed rows. In the brighter cells the
  // background takes a second terminal colour to carry the highlights.
  let glyphs=array<vec2u,10>(
    vec2u(0u,0u), vec2u(0u,128u), vec2u(4096u,128u),
    vec2u(1015808u,0u), vec2u(1020032u,132u), vec2u(1030816u,686u),
    vec2u(359754u,10591u), vec2u(349525u,21845u),vec2u(720767u,32639u),vec2u(1048575u,32767u));
  let energy=sat(luma(color)*.75+.25*max(color.r,max(color.g,color.b)));
  let glyph=glyphs[u32(min(9.,floor(energy*10.6)))];
  let xy=vec2u(local*vec2f(5.,7.));
  let bits=select(glyph.x,glyph.y,xy.y>=4u);
  let ink=f32((bits>>(xy.x+5u*(xy.y%4u)))&1u);
  let paper=egaInk(color*.50);
  let letters=egaInk(satColor(color*1.37+.09));
  return mix(paper,letters,ink);
}

fn jpegPrint(c:vec3f,p:vec2f,size:f32)->vec3f{
  // Coarse Y'CbCr quantisation with two first-order cosine terms.
  // Quantise shared chroma separately from luminance detail.
  let side=max(2.,size*2.);
  let origin=floor(p/side)*side;
  let local=(p-origin)/side;
  let uv=(origin+.5*side)/g.screen.xy;
  let dx=vec2f(.265*side/g.screen.x,0.);
  let dy=vec2f(0.,.265*side/g.screen.y);
  let a=satColor(sampleHDR(uv-dx-dy));
  let b=satColor(sampleHDR(uv+dx-dy));
  let d=satColor(sampleHDR(uv-dx+dy));
  let e=satColor(sampleHDR(uv+dx+dy));
  let block=.25*(a+b+d+e);
  let lumaWeights=vec3f(.299,.587,.114);
  let mean=dot(block,lumaWeights);
  let chroma=round((block.br-mean)*vec2f(11.,13.))/vec2f(11.,13.);
  let uvMix=vec3f(chroma.y,-dot(chroma,vec2f(.1942,.5094)),chroma.x);
  let gradients=.25*vec2f(dot(a-b+d-e,lumaWeights),dot(a+b-d-e,lumaWeights));
  let cosine=cos(PI*local);
  let base=round(mean*32.)/32.+dot(round(gradients*16.)/13.,cosine);
  let detail=dot(c,lumaWeights)-base;
  let ringing=dot(gradients,cos(PI*local*5.))*.12;
  return vec3f(base+round(detail*19.)/24.+ringing)+uvMix+.18*((c-dot(c,lumaWeights))-uvMix);
}

fn crtSignal(c:vec3f,p:vec2f,size:f32)->vec3f{
  let frequency=max(1.,g.game.x)/g.screen.y;
  let lines=frequency*p.y;
  // Resolve scanlines towards their mean before they fall below Nyquist.
  let contrast=.42*(1.-smoothstep(.29,.505,frequency));
  let pitch=max(3.,size);
  let row=floor(lines);
  let phase=.14*step(.5,fract(.5*row))*(1.-smoothstep(.3,.49,frequency));
  let mask=cos(2.*PI*(p.x/pitch+phase+vec3f(0.,1./3.,2./3.)));
  let stripe=.5+.5*cos(2.*PI*lines);
  let px=vec2f(max(1.,.39*pitch)/g.screen.x,0.);
  let uv=p/g.screen.xy;
  let neighbours=.5*(sampleHDR(uv-px)+sampleHDR(uv+px));
  let beam=mix(c,neighbours,.15)+max(neighbours-c,vec3f(0.))*.07;
  let signal=beam*(1.05+.175*mask)*(1.-contrast*stripe*(1.-.65*sat(luma(c))));
  let edge=uv*(1.-uv);
  return signal*mix(.86,1.,smoothstep(.0,.045,edge.x*edge.y));
}

fn tapeSignal(p:vec2f,size:f32)->vec3f{
  let tick=floor(g.eye.w*29.97)+g.signal.y;
  let uv=p/g.screen.xy;
  let line=floor(p.y/max(1.,g.screen.y/486.));
  let flutter=noise(vec2f(line*.18,tick))-.5;
  let bending=noise(vec2f(line*.018,tick*.33))-.5;
  // The short tracking defect near the head switch stays near the bottom.
  let band=1.-smoothstep(.003,.024,abs(uv.y-.958-.012*sin(tick*.44)));
  let track=band*(noise(vec2f(line,tick))-.5);
  let stepX=vec2f(size/g.screen.x,0.);
  let source=uv+stepX*(flutter*.32+bending*.5+track*3.);
  let center=sampleHDR(source);
  let shadow=sampleHDR(source-stepX*.62);
  let bleed=shadow*.39+.21*sampleHDR(source-stepX*1.65)+.17*sampleHDR(source-stepX*2.64)
    +.23*sampleHDR(source+stepX*.24);
  let noiseTime=noise(floor(p/vec2f(1.65,1.))+vec2f(13.,47.)*tick)-.5;
  let carrier=.013*sin(PI*(line+tick));
  let y=mix(luma(center),luma(shadow),.12)+noiseTime*(.044+.36*band)+flutter*.04;
  return vec3f(y)+(bleed-luma(bleed))*.93+vec3f(carrier,0.,-carrier);
}

fn displayFormat(c:vec3f,p:vec2f)->vec3f{
  let mode=g.filterFx.x;
  let size=max(1.,g.filterFx.z);
  let uv=p/g.screen.xy;
  var result=c;
  if(mode==1.){
    result=jpegPrint(c,p,size);
  }else if(mode==2.){
    let pitch=vec2f(size);
    let block=floor(p/pitch);
    let tile=rasterCell((block+.5)*pitch,pitch);
    let palette=vec3f(7.,7.,3.);
    result=round(tile*palette+ordered4(block)*.86)/palette;
  }else if(mode==3.){
    let field=floor(g.eye.w*59.94);
    let stride=max(1.,floor(size*.5));
    let row=floor(p.y/stride);
    let alternate=step(.5,fract((row+field)*.5));
    let direction=alternate*2.-1.;
    let adjacent=sampleHDR(uv+vec2f(0.,direction*stride/g.screen.y));
    let delayed=sampleHDR(uv-vec2f(size*.40/g.screen.x,0.));
    result=mix(c,adjacent*.65+delayed*.35,.52*alternate)*(1.-.34*alternate);
  }else if(mode==4.){
    let pitch=vec2f(4.+size*.86,7.+size*1.34);
    let block=floor(p/pitch);
    let tile=rasterCell((block+.5)*pitch,pitch);
    result=ansiInk(tile,fract(p/pitch));
  }else if(mode==5.){
    result=crtSignal(c,p,size);
  }else if(mode==6.){
    let pitch=vec2f(size);
    let block=floor(p/pitch);
    let tile=rasterCell((block+.5)*pitch,pitch);
    let tone=sat((luma(tile)-.48)*1.08+.5+ordered4(block)*.21);
    let ink=array<vec3f,4>(vec3f(.046,.18,.127),vec3f(.197,.382,.197),vec3f(.537,.676,.129),vec3f(.776,.874,.319));
    result=ink[u32(round(tone*3.))];
  }else if(mode==7.){
    result=tapeSignal(p,size);
  }else if(mode==8.){
    // A rotated screen avoids a visible page-aligned grid in vertical
    // waterfalls. Approximate ink coverage on the circumference in pixels.
    let rotation=mat2x2f(.8660254,.5,-.5,.8660254);
    let pitch=1.12*size+1.;
    let screen=rotation*p/pitch;
    let center=transpose(rotation)*((floor(screen)+.5)*pitch);
    let tile=rasterCell(center,vec2f(pitch));
    let radius=.735-pow(sat(luma(tile)),.81)*.735;
    let edge=length(fract(screen)-.5);
    let coverage=1.-smoothstep(radius-.5/pitch,radius+.5/pitch,edge);
    result=mix(vec3f(.976,.936,.819),vec3f(.057,.033,.038),coverage);
  }else if(mode==9.||mode==10.){
    // At the default four pixels, a 320 \xD7 200 raster. Permit both
    // finer and coarser grids instead of clamping half the dial to 320.
    let cells=min(g.screen.xy,round(vec2f(1280.,800.)/size));
    let block=floor(uv*cells);
    let pitch=g.screen.xy/cells;
    let source=rasterCell((block+.5)*pitch,pitch);
    let dither=ordered4(block);
    if(mode==9.){
      result=egaInk(satColor(source+.25*dither));
    }else{
      let corrected=satColor(source+.145*dither);
      result=round(corrected*5.)/5.;
      let gray=vec3f(round(luma(source)*39.)/39.);
      if(distance(gray,source)<distance(result,source)){result=gray;}
    }
  }
  return mix(c,satColor(result),g.filterFx.y);
}
`;var de={color:{operation:"add",srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{operation:"add",srcFactor:"zero",dstFactor:"one"}};function y(l,e){return l.createBindGroupLayout({entries:e})}var Zt=["shadow","scanShadow"],Zs=["glisten",...Zt,"weather","leafEdges","rayLight"];function Ks(l,e,a=Zt){let r=Cl(l,e);return{library:r.library,shared:r.prepare(!1,a)}}function Cl(l,e){let a=GPUShaderStage.FRAGMENT,r=GPUShaderStage.VERTEX,i=(t,d=!1,f=a)=>({binding:t,visibility:f,texture:{sampleType:d?"depth":"float"}}),c=t=>({binding:t,visibility:r,buffer:{type:"read-only-storage"}}),o=[{binding:0,visibility:a|r,buffer:{}},i(1,!1,a|r),{binding:2,visibility:a|r,sampler:{}}],m=[i(3,!0),{binding:4,visibility:a,sampler:{type:"comparison"}}],j={binding:7,visibility:a,texture:{sampleType:"float",viewDimension:"2d-array"}},pe=y(l,[...o,...m,i(9),i(10)]),ge=y(l,[...o,j,i(8),i(9)]),he=y(l,[...o,...m,c(5),i(8),i(9),i(10),i(11),i(12),j,{binding:6,visibility:a|r,buffer:{type:"read-only-storage"}},{binding:13,visibility:r|a,buffer:{type:"read-only-storage"}}]),C=y(l,[{binding:0,visibility:a,buffer:{}},{...j,binding:14},{...j,binding:15}]),N=y(l,[c(0),i(1),i(2,!0),i(3),i(4)]),ue=y(l,[c(0),c(5)]),ve=y(l,[i(0)]),T=y(l,[i(0),{binding:1,visibility:a,texture:{viewDimension:"cube"}}]),me=y(l,[i(0),{binding:1,visibility:a|r,buffer:{}},{binding:2,visibility:a,texture:{viewDimension:"cube"}}]),xe=y(l,[i(0),i(1,!0),i(5),i(6),i(7)]),k=y(l,[i(0),i(1,!0),i(2),i(3),i(4),i(5),i(6),i(7)]),w=(t,...d)=>new O(l,t,Je,Qe,Ke,Ye,Ge,Pt,ct,ft,ht,ut,vt,...d),g=w("Landscape",yt,ne,St,U,P,q,lt,et,tt,fe,Ut,nt,ot,Tt,$e,dt,pt,Ie,Lt,at,Mt),ye=[ne,U,fe,P,q,F,V,ce,st,oe,E,te,se,Rt,Ct,Ot,Ft,it,Gt,Dt,It,At,He,Ee,kt],u=w("Cascade",...ye),we;function _(){return we??=w("Rock spray",...ye,jt),we}let be;function ke(){return be??=w("Water forge",Et),be}let ze;function Kt(){return ze??=w("Breakfast",U,P,q,F,V,Me,Oe,ae,We,Ve,Be,bt,zt),ze}let Se;function Yt(){return Se??=w("Pond life",P,q,F,V,Ue,Ne,gt),Se}let R=w("Refraction",P,q,qt,ce,ae,oe,E,se,F,_e,Vt,Bt),b=w("Optics",rt,Nt,wt,xt,mt,Ht,Wt,_t),Pe=new Map;function Xt(t,d){let f=Pe.get(t);f||(f=new Map,Pe.set(t,f));let p=f.get(d);return p||(p=l.createPipelineLayout({bindGroupLayouts:d?[t,d]:[t]}),f.set(d,p)),p}function s(t,d,f,p={}){let x=t===b?pe:f==="captureSky"||f==="filterSky"?ge:he,h=t.module(d,f);return{label:f,layout:Xt(x,p.extra),vertex:{module:h,entryPoint:d,buffers:p.scanned?[z,re]:p.geometry?[z]:[]},fragment:{module:h,entryPoint:f,...p.drawing?{constants:{drawing:1}}:{},targets:[{format:p.output??M,...p.transparent?{blend:f==="forgeSparkFS"||f==="boltFS"||f==="rayFS"||f==="shardGlowFS"?{...de,color:{operation:"add",srcFactor:"one",dstFactor:"one"}}:f==="fallsFS"&&p.depth==="write"?{...de,alpha:{operation:"add",srcFactor:"one",dstFactor:"zero"}}:de}:{}}]},...p.depth?{depthStencil:{format:ie,depthWriteEnabled:p.depth==="write",depthCompare:"less-equal"}}:{}}}let v=new W(l);function A(t){let d=t?g.module("scanSun","cutout"):g.module("shadowVS");return{label:t?"Scanned sun shadow":"Sun shadow map",layout:"auto",vertex:{module:d,entryPoint:t?"scanSun":"shadowVS",buffers:t?[z,re]:[z]},...t?{fragment:{module:d,entryPoint:"cutout",targets:[]}}:{},depthStencil:{format:ie,depthWriteEnabled:!0,depthCompare:"less",depthBias:2,depthBiasSlopeScale:1.5}}}let S=new Map;function H(t,d){let f=S.get(t);return f||(f=v.create(d()),S.set(t,f)),f}let I=new Map;function D(t,d,f){let p=S.get(t);if(p){f!==void 0&&v.warm(p,f);return}let x=I.get(t);if(!x){let h=d();x=v.compile(h).then(Qt=>(I.delete(t),S.has(t)||S.set(t,v.remember(Qt,h)),S.get(t)),()=>{I.delete(t)}),I.set(t,x)}f!==void 0&&v.queue(x.then(h=>{h&&v.warm(h,f)}))}let qe;function Jt(){return qe??=w("Suspended lenses",E,te,De),s(qe,"sphereVS","sphereFS",{depth:"write",extra:me})}let Te=t=>"prop:"+t.module+":"+t.vertex+":"+t.fragment,Le=t=>s(t.module==="saver"||t.module==="archive"?Kt():t.module==="landscape"?g:t.module==="pond"?Yt():u,t.vertex,t.fragment,{geometry:"generate"in t.geometry,depth:t.transparent?"read":"write",transparent:!!t.transparent}),Fe=t=>s(b,"quad","finish",{extra:k,output:t,drawing:!0}),je={label:"Refracting surface",layout:"auto",compute:{module:R.module("prepareRays"),entryPoint:"prepareRays"}},G,Z=!1,K={shadow:()=>A(!1),scanShadow:()=>A(!0),hempShadow:()=>({...A(!1),label:"Hemp sun shadow",vertex:{module:g.module("hempSun","fanCutout"),entryPoint:"hempSun",buffers:[z]},fragment:{module:g.module("hempSun","fanCutout"),entryPoint:"fanCutout",targets:[]}}),treeShadow:()=>({...A(!1),label:"Tree root sun shadow",vertex:{module:g.module("treeSun"),entryPoint:"treeSun",buffers:[z]}}),sphere:Jt,probePool:()=>s(R,"poolVS","probePoolFS",{depth:"write",extra:N}),rayLight:()=>s(R,"rayVS","rayFS",{transparent:!0,extra:ue}),shutter:()=>s(b,"quad","shutterFS",{extra:k}),leafEdges:()=>s(g,"scanVS","leafEdgesFS",{scanned:!0,transparent:!0,depth:"read"}),extended:()=>s(b,"quad","finish",{output:M,extra:k}),litDrums:()=>s(u,"litDrumVS","barrelFS",{depth:"read",transparent:!0}),barrels:()=>s(g,"barrelVS","barrelFS",{depth:"read",transparent:!0}),outfalls:()=>s(g,"outfallVS","outfallFS",{depth:"write",transparent:!0}),shards:()=>s(g,"shardVS","shardFS",{depth:"write"}),forgePour:()=>s(ke(),"forgePourVS","forgePourFS",{depth:"write",transparent:!0}),forgeSparks:()=>s(ke(),"forgeSparkVS","forgeSparkFS",{depth:"read",transparent:!0}),shardGlow:()=>s(g,"shardGlowVS","shardGlowFS",{depth:"read",transparent:!0}),bolt:()=>s(u,"boltVS","boltFS",{depth:"read",transparent:!0}),bubble:()=>s(u,"bubbleVS","bubbleFS",{depth:"write",transparent:!0}),motes:()=>s(u,"moteVS","moteFS",{depth:"read",transparent:!0}),vapor:()=>s(u,"vaporVS","plumeFS",{depth:"read",transparent:!0}),logs:()=>s(u,"logVS","logFS",{depth:"write"}),flame:()=>s(u,"flameVS","flameFS",{depth:"write",transparent:!0}),plume:()=>s(u,"plumeVS","plumeFS",{depth:"read",transparent:!0}),weather:()=>s(u,"weatherVS","weatherFS",{depth:"read",transparent:!0}),floor:()=>s(g,"floorVS","rockFS",{depth:"write",extra:C}),built:()=>s(g,"rockVS","builtFS",{geometry:!0,depth:"write",extra:C}),ice:()=>s(u,"iceVS","iceFS",{depth:"write",transparent:!0}),glisten:()=>s(u,"fallsVS","fallsFS",{depth:"read",transparent:!0,extra:T}),struckCurtain:()=>s(_(),"fallsVS","fallsFS",{depth:"write",transparent:!0,extra:T}),struckGlisten:()=>s(_(),"fallsVS","fallsFS",{depth:"read",transparent:!0,extra:T}),struckSpray:()=>s(_(),"sprayVS","particleFS",{depth:"read",transparent:!0}),glass:()=>s(u,"bodiesVS","lensFS",{depth:"write",extra:ve}),bodies:()=>s(u,"solidVS","solidFS",{depth:"write"}),crown:()=>s(u,"crownVS","crownFS",{depth:"read",transparent:!0}),display:()=>s(b,"quad","display",{extra:k,output:e}),displayHDR:()=>s(b,"quad","display",{extra:k,output:M})},n=t=>H(t,K[t]),Y={pool:s(R,"poolVS","poolFS",{extra:N}),curtain:s(u,"fallsVS","fallsFS",{depth:"write",transparent:!0,extra:T}),rocks:s(g,"rockVS","rockFS",{geometry:!0,depth:"write",extra:C}),spray:s(u,"sprayVS","particleFS",{depth:"read",transparent:!0}),sky:s(g,"quad","atmosphere",{depth:"read"}),output:s(b,"quad","finish",{extra:k,output:e}),captureSky:s(g,"quad","captureSky"),scanned:s(g,"scanVS","scanFS",{scanned:!0,depth:"write"}),filterSky:s(g,"quad","filterSky"),bloom:s(b,"quad","bloomFS",{extra:xe})},X={format:e,masked:v.masked,shaped:v.shaped,warmCoverage:(t,d)=>v.warm(t,d),warm:(t,d)=>D(t,K[t],d),settled:()=>v.settled(),inTurn:t=>v.inTurn(t),warmProp:(t,d)=>D(Te(t),()=>Le(t),d),prop:t=>H(Te(t),()=>Le(t)),rays:ue,sphereInputs:me,get probePool(){return n("probePool")},get sphere(){return n("sphere")},get rayGrid(){return G??=l.createComputePipeline(je),G},warmRayGrid(){G||Z||!l.createComputePipelineAsync||(Z=!0,v.queue(v.inTurn(()=>l.createComputePipelineAsync(je)).then(t=>{G??=t},()=>{Z=!1})))},get rayLight(){return n("rayLight")},get shutter(){return n("shutter")},get hempShadow(){return n("hempShadow")},get treeShadow(){return n("treeShadow")},get scanShadow(){return n("scanShadow")},get leafEdges(){return n("leafEdges")},warmDrawing:t=>D("art:"+t,()=>Fe(t)),drawingOutput:t=>H("art:"+t,()=>Fe(t)),get extended(){return n("extended")},globals:he,postFrame:pe,skyFrame:ge,bankPhase:C,water:N,lens:ve,curtainInputs:T,bright:xe,finish:k,get shadow(){return n("shadow")},get litDrums(){return n("litDrums")},get barrels(){return n("barrels")},get outfalls(){return n("outfalls")},get shards(){return n("shards")},get forgePour(){return n("forgePour")},get forgeSparks(){return n("forgeSparks")},get shardGlow(){return n("shardGlow")},get bolt(){return n("bolt")},get bubble(){return n("bubble")},get motes(){return n("motes")},get vapor(){return n("vapor")},get logs(){return n("logs")},get flame(){return n("flame")},get plume(){return n("plume")},get weather(){return n("weather")},get floor(){return n("floor")},get built(){return n("built")},get ice(){return n("ice")},get glisten(){return n("glisten")},get struckCurtain(){return n("struckCurtain")},get struckGlisten(){return n("struckGlisten")},get struckSpray(){return n("struckSpray")},get glass(){return n("glass")},get bodies(){return n("bodies")},get crown(){return n("crown")},get display(){return n("display")},get displayHDR(){return n("displayHDR")}},J=Object.keys(Y),L={};return{library:X,now(){for(let t of J)L[t]=v.create(Y[t]);return Object.assign(X,L)},async prepare(t=!1,d=[]){if(!l.createRenderPipelineAsync)return this.now();let f=async p=>{let x=Y[p];try{let h=await l.createRenderPipelineAsync(x);L[p]=v.remember(h,x)}catch(h){if(t&&h instanceof Error&&"reason"in h&&h.reason==="validation")throw Error(`WebGPU could not compile ${x.label??p}. ${h.message}`);L[p]=v.create(x)}};if(t){v.takeTurns();for(let p of J)await f(p)}else await Promise.all(J.map((p,x)=>{if(x===2)for(let h of d)D(h,K[h]);return f(p)}));return Object.assign(X,L)}}}export{Rl as a,Al as b,$ as c,Dl as d,Wl as e,Ol as f,ta as g,aa as h,Ml as i,El as j,Ze as k,ci as l,Ke as m,M as n,ie as o,oe as p,P as q,q as r,Zt as s,Zs as t,Ks as u,Cl as v};

// Deer. The body is one skin for each animal, bent by its joints
// (deer-pose.ts). The head has a skin and hairs of its own, moved and painted
// in deer-head.wgsl, which also has the light for all of the animal. The fur
// of both comes from deer-coat.wgsl.
struct DeerLook {
  who:vec4f, // kind, role (0 male, 1 female, 2 fawn), its own number, size
  coat:vec4f, // winter, color, spots, fur length
  state:vec4f, // wet, velvet, antler age, blink
  body:vec4f, // breath, place of the body
  atlas:vec4f, // the joint of neck and skull on the standing animal, size of the head
  ring:vec4f, // up the neck at the ring, and how far along it the ring lies from the atlas
  spare:array<vec4f,2>, // height at the withers and size of the skull, as modelled
}
struct DeerHerd {
  bones:array<array<mat3x4f,31>,9>,
  looks:array<DeerLook,9>,
  heads:array<DeerPose,9>,
}
@group(1) @binding(0) var<uniform> herd:DeerHerd;

// What deer-head.wgsl asks of a herd.
var<private> deer:DeerPose;
fn deerChoose(id:u32){deer=herd.heads[id];}
/** The fur of the head turns into the fur of the neck over the last
 * centimetres before the ring, so that no line shows between them. */
fn deerNeck(id:u32,p:vec3f,n:vec3f,paint:vec3f,long:f32)->vec4f{
  let look=herd.looks[id];
  let past=dot(p,look.ring.xyz)*look.atlas.w-look.ring.w;
  let face=smoothstep(.0,.07*look.atlas.w,past);
  let coat=deerFur(id,look.atlas.xyz+p*look.atlas.w,n,mix(DEER_NECK,long,face));
  return vec4f(mix(coat.rgb,deerDye(id,paint),face),coat.w);
}

struct DeerIn {
  @location(0) p:vec3f,
  @location(1) normal:vec4f, // and how far it rises with a breath
  @location(2) lay:vec4f, // which way the hair lies, and how long it is
  @location(3) joints:vec4u,
  @location(4) shares:vec4f,
  @location(5) skin:vec4f, // what it is, shade in creases, dark and white markings
  @location(6) own:f32, // metres down from the spine
  @builtin(instance_index) id:u32,
}
struct Deer {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) normal:vec3f,
  @location(2) rest:vec3f, // the same point on the standing animal, where markings are fixed
  @location(3) restNormal:vec3f,
  @location(4) lay:vec4f, // in the world, with the length in metres
  @location(5) skin:vec4f, // shade in creases, dark, white, metres down from the spine
  @location(6) restLay:vec3f,
  @location(7) @interpolate(flat) info:vec2u, // deer, what it is
}
// Everything a painter needs, and what it hands back.
struct DeerSpot { p:vec3f, n:vec3f, view:vec3f, rest:vec3f, restNormal:vec3f, restLay:vec3f, lay:vec4f, skin:vec4f, kind:u32, id:u32, pixel:f32 }
struct DeerPaint {
  color:vec3f, n:vec3f, rough:f32, open:f32,
  wrap:f32, // how far light creeps around it
  thin:vec3f, // what the sun leaves of its light on the way through
  hair:f32, // light along the hair
  shine:f32, // light on a bare, smooth surface
}
const DEER_FUR=0u; const DEER_HORN=1u; const DEER_ANTLER=2u; const DEER_GLAND=3u;
/** Length of the summer fur where head and neck meet, in metres. */
const DEER_NECK=.012;

fn deerPlace(v:DeerIn)->mat3x4f{
  let b=v.joints;
  return herd.bones[v.id][b.x]*v.shares.x+herd.bones[v.id][b.y]*v.shares.y
    +herd.bones[v.id][b.z]*v.shares.z+herd.bones[v.id][b.w]*v.shares.w;
}
fn deerBent(v:DeerIn)->vec3f{
  let q=v.p+v.normal.xyz*v.normal.w*.011*herd.looks[v.id].body.x;
  return vec4f(q,1.)*deerPlace(v);
}
@vertex fn deerVS(v:DeerIn)->Deer{
  let m=deerPlace(v);
  let p=warp(deerBent(v));
  let n=normalize(vec4f(v.normal.xyz,0.)*m);
  let lay=normalize(vec4f(v.lay.xyz,0.)*m);
  return Deer(clip(p),p,n,v.p,v.normal.xyz,vec4f(lay,v.lay.w*.16),vec4f(v.skin.yzw,v.own),v.lay.xyz,vec2u(v.id,u32(v.skin.x*255.+.5)));
}
@vertex fn deerSun(v:DeerIn)->@builtin(position) vec4f{
  return g.light*vec4f(warp(deerBent(v)),1.);
}

fn deerLit(s:DeerSpot,k:DeerPaint)->vec3f{
  return deerLight(s.p,k.n,s.view,k.color,k.rough,k.open,k.wrap,k.thin)
    +deerGloss(normalize(s.lay.xyz),k.n,s.view,k.color)*k.hair*k.open+deerShine(k.n,s.view,k.rough,.04,k.open)*k.shine;
}
fn deerHoof(s:DeerSpot)->DeerPaint{
  return DeerPaint(vec3f(.045,.036,.030),s.n,.42,s.skin.x,0.,vec3f(0.),0.,.8);
}
@fragment fn deerFS(v:Deer)->ZonePixel{
  if(g.detail.z>0.&&v.p.y<poolStage()){discard;}
  let view=normalize(scenePoint(g.eye.xyz)-v.p);
  let pixel=max(length(dpdx(v.rest)),length(dpdy(v.rest)))*g.sampling.x;
  let spot=DeerSpot(v.p,normalize(v.normal),view,v.rest,normalize(v.restNormal),normalize(v.restLay),v.lay,v.skin,v.info.y,v.info.x,pixel);
  var paint:DeerPaint;
  if(spot.kind==DEER_HORN){paint=deerHoof(spot);}
  else if(spot.kind==DEER_ANTLER){paint=deerAntler(spot);}
  else{paint=deerCoat(spot);}
  return gradeSample(vec4f(atmospheric(v.p,deerLit(spot,paint)),41.),Z_PROPS,v.p.y,0.,0.,v.pos.xy);
}

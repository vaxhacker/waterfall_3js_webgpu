// Deer. One skin for each animal, bent by its joints (deer-pose.ts). This file
// moves and lights it. The coat paints it in deer-coat.wgsl, and nose, eyes,
// ears and antlers are painted in deer-head.wgsl.
struct DeerLook {
  who:vec4f, // kind, role (0 male, 1 female, 2 fawn), its own number, size
  coat:vec4f, // winter, color, spots, fur length
  state:vec4f, // wet, velvet, antler age, blink
  body:vec4f, // breath, place of the body
  spare:array<vec4f,4>, // two rows for the coat, two for the head
}
struct DeerHerd {
  bones:array<array<mat3x4f,36>,9>,
  looks:array<DeerLook,9>,
}
@group(1) @binding(0) var<uniform> herd:DeerHerd;
struct DeerIn {
  @location(0) p:vec3f,
  @location(1) normal:vec4f, // and how far it rises with a breath
  @location(2) lay:vec4f, // which way the hair lies, and how long it is
  @location(3) joints:vec4u,
  @location(4) shares:vec4f,
  @location(5) skin:vec4f, // what it is, shade in creases, thinness, spare
  @location(6) own:f32,
  @builtin(instance_index) id:u32,
}
struct Deer {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) normal:vec3f,
  @location(2) rest:vec3f, // the same point on the standing animal, where markings are fixed
  @location(3) restNormal:vec3f,
  @location(4) lay:vec4f, // in the world, with the length in metres
  @location(5) skin:vec4f, // shade in creases, thinness, spare, a part's own number
  @location(6) @interpolate(flat) info:vec2u, // deer, what it is
}
// Everything a painter needs, and what it hands back.
struct DeerSpot { p:vec3f, n:vec3f, view:vec3f, rest:vec3f, restNormal:vec3f, lay:vec4f, skin:vec4f, kind:u32, id:u32, pixel:f32 }
struct DeerPaint {
  color:vec3f, n:vec3f, rough:f32, shade:f32,
  through:vec3f, // what the sun leaves of its light on the way through
  sheen:f32, // light along the hair
  gloss:f32,
}
const DEER_FUR=0u; const DEER_HORN=1u; const DEER_NOSE=2u; const DEER_EYE=3u;
const DEER_ANTLER=4u; const DEER_EAR=5u; const DEER_LIP=6u; const DEER_GLAND=7u;

fn deerPlace(v:DeerIn)->mat3x4f{
  let b=v.joints;
  return herd.bones[v.id][b.x]*v.shares.x+herd.bones[v.id][b.y]*v.shares.y
    +herd.bones[v.id][b.z]*v.shares.z+herd.bones[v.id][b.w]*v.shares.w;
}
fn deerPoint(v:DeerIn)->vec3f{
  let q=v.p+v.normal.xyz*v.normal.w*.011*herd.looks[v.id].body.x;
  return vec4f(q,1.)*deerPlace(v);
}
@vertex fn deerVS(v:DeerIn)->Deer{
  let m=deerPlace(v);
  let p=warp(deerPoint(v));
  let n=normalize(vec4f(v.normal.xyz,0.)*m);
  let lay=normalize(vec4f(v.lay.xyz,0.)*m);
  return Deer(clip(p),p,n,v.p,v.normal.xyz,vec4f(lay,v.lay.w*.16),vec4f(v.skin.yzw,v.own),vec2u(v.id,u32(v.skin.x*255.+.5)));
}
@vertex fn deerSun(v:DeerIn)->@builtin(position) vec4f{
  return g.light*vec4f(warp(deerPoint(v)),1.);
}

fn deerLit(s:DeerSpot,k:DeerPaint)->vec3f{
  let mu=sat(dot(k.n,s.view));
  let nl=dot(k.n,g.sun.xyz);
  let day=lightColor()*shadow(s.p+k.n*.02);
  let ambient=.33+.67*g.ambient.x;
  // Fur scatters: light creeps a little past the edge of the day side.
  let hemi=skyTint()*(.30+.17*k.n.y)*ambient+vec3f(.10,.098,.078)*(.8-.2*k.n.y);
  var c=k.color*(hemi*k.shade+day*.32*sat((nl+.18)/1.18)*mix(.6,1.,k.shade));
  c+=k.through*day*(.3*sat(-nl)+.16*pow(sat(dot(-s.view,g.sun.xyz)),3.));
  c+=rig(s.p,k.n,s.view,k.color,k.rough)+fireLight(s.p,k.n,s.view,k.color,k.rough);
  let sky=environment(reflect(-s.view,k.n),k.rough);
  c+=(sky*schlick(.035,mu)*(.9-.6*k.rough)+day*ggx(k.n,s.view,k.rough,.035)*.5)*k.gloss*k.shade;
  return c;
}
@fragment fn deerFS(v:Deer)->ZonePixel{
  if(g.detail.z>0.&&v.p.y<poolStage()){discard;}
  let view=normalize(scenePoint(g.eye.xyz)-v.p);
  let pixel=max(length(dpdx(v.rest)),length(dpdy(v.rest)))*g.sampling.x;
  let n=normalize(v.normal);
  let spot=DeerSpot(v.p,n,view,v.rest,normalize(v.restNormal),v.lay,v.skin,v.info.y,v.info.x,pixel);
  var paint:DeerPaint;
  if(v.info.y==DEER_FUR||v.info.y==DEER_GLAND){paint=deerCoat(spot);}
  else{paint=deerFace(spot);}
  return gradeSample(vec4f(atmospheric(v.p,deerLit(spot,paint)),48.),Z_PROPS,v.p.y,1.,0.,v.pos.xy);
}

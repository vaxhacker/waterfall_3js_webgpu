// Water running down the rock of rock-profile.wgsl, drawn from the lanes that
// slide-flow.ts solves. Smooth stone shows through a clear skin. The water is
// white where it trips, falls or lands. A scene without a slide never compiles this.
const SLIDE_LANES=49u;
const SLIDE_FINE=3u; // columns drawn for each lane
const SLIDE_COLUMNS=(SLIDE_LANES-1u)*SLIDE_FINE+1u;
fn rockPart(i:u32)->vec4f {return floorField[4u+i];}
// A: x, height, distance off the stone, share of the time to the pool.
// B: speed, thickness, air in the water, 1 in flight.
fn slideLane(row:u32,lane:u32,part:u32)->vec4f {return floorField[25u+2u*(row*SLIDE_LANES+lane)+part];}
struct SlideSpot {p:vec3f,t:f32,b:vec4f}
fn slideSpot(row:u32,u:f32)->SlideSpot {
  let i=min(u32(u),SLIDE_LANES-2u);
  let f=u-f32(i);
  let a=mix(slideLane(row,i,0u),slideLane(row,i+1u,0u),f);
  let b=mix(slideLane(row,i,1u),slideLane(row,i+1u,1u),f);
  return SlideSpot(vec3f(a.x,a.y,rockOut(a.x,a.y)+a.z),a.w,b);
}
// What comes down now, as a share of the flow the lanes were solved for.
fn slideFlow(t:f32)->f32 {
  return max(0.,arrivalFlow(t)*flowPulse(g.cascadePhase.x-t*g.fallPace.z))/max(.01,floorField[2].x);
}
// White water in the light of the scene, as the free falls have it.
fn slideMilk(sun:f32)->vec3f {
  return skyTint()*vec3f(1.04,1.05,1.05)+lightColor()*sun*.12;
}

struct SlideWater {
  @builtin(position) pos:vec4f,
  @location(0) world:vec3f,
  @location(1) normal:vec3f,
  @location(2) lane:vec3f, // lane, seconds since the lip, share of the way
  @location(3) state:vec4f,
}
@vertex fn slideVS(@builtin(vertex_index) id:u32)->SlideWater {
  let row=id/SLIDE_COLUMNS;
  let u=f32(id%SLIDE_COLUMNS)/f32(SLIDE_FINE);
  let s=slideSpot(row,u);
  let n=rockFacing(s.p.x,s.p.y,.03);
  let p=s.p+n*(.012+.5*min(.06,s.b.y));
  return SlideWater(clip(warp(p)),p,n,vec3f(u,s.t*g.fallPace.z,s.t),s.b);
}
@fragment fn slideFS(v:SlideWater)->ZonePixel {
  let p=v.world;
  let stage=poolStage();
  let pixel=max(length(dpdx(p)),length(dpdy(p)))*g.sampling.x;
  let speed=v.state.x;
  let flight=v.state.w;
  let much=slideFlow(v.lane.z);
  if(much<.004){discard;}
  let deep=v.state.y*sqrt(much);
  let u=v.lane.x;
  // Moves with the water: everything on one line left the lip together.
  let w=v.lane.y-g.cascadePhase.x;
  let x=p.x+.04*(noise(vec2f(p.x*3.,p.y*2.1))-.5);
  let rope=noise(vec2f(u*.43+.35*noise(vec2f(u*.21,w*.5)),w*.85));
  let strand=mix(noise(vec2f(u*1.9+3.,w*2.1)),.5,smoothstep(.012,.05,pixel));
  let fine=mix(noise(vec2f(x*61.+7.,w*5.3)),.5,smoothstep(.004,.014,pixel));
  let hair=mix(noise(vec2f(x*149.,w*8.1)),.5,smoothstep(.0017,.006,pixel));
  let body=.34*rope+.28*strand+.22*fine+.16*hair;
  // Standing patches: the stone below trips the same water again and again.
  let trip=noise(vec2f(p.x*2.7+9.,p.y*3.9-p.z*2.));
  let grain=noise(vec2f(p.x*13.,p.y*17.+p.z*9.-.9*w));

  // Little water keeps to threads. Much covers the stone.
  let edge=min(u,48.-u);
  let cover=smoothstep(.30,.52,body+.30*log2(max(.001,deep/.022))+.16*(trip-.5))*smoothstep(0.,2.6,edge+2.2*(strand-.5));
  let air=sat(v.state.z+.34*(trip-.5)+.35*flight);
  let white=cover*smoothstep(.98-.80*air,1.22-.70*air,body+.38+.16*(grain-.5));
  let view=normalize(g.eye.xyz-p);
  let face=normalize(v.normal);
  let ripple=vec3f(1.1*(fine-.5)+.8*(strand-.5),.7*(grain-.5)+.5*(rope-.5),.5*(hair-.5));
  let n=normalize(face+ripple*mix(.34,.12,smoothstep(.004,.03,pixel)));
  let light=shadow(p+face*.02);
  // The clear skin: what it mirrors, a little tint, and glints of the sun.
  let ray=reflect(-view,n);
  let fresnel=schlick(.03,sat(dot(n,view)));
  let mirror=environment(ray,.12)*sat(ray.y+.5);
  let glint=lightColor()*ggx(n,view,.13,.03)*light*.5;
  let skin=cover*(1.-white);
  let veil=sat(.10+.9*deep*4.)*.32;
  let clear=skin*sat(fresnel+veil);
  let tone=g.tint.rgb*skyTint()*(.10+.16*light);
  let water=mirror*fresnel+glint+tone*veil;
  let milk=slideMilk(light)*(.60+.52*body+.10*dot(n,g.sun.xyz));
  let alpha=sat(white*.97+clear);
  if(alpha<.006){discard;}
  let color=(milk*white*.97+water*skin)/alpha;
  let above=smoothstep(-.10,.0,p.y-stage+.05*(grain-.5));
  return zonePixel(vec4f(atmospheric(p,gradeTarget(color,g.waterGrade)),alpha*above),Z_SHEET);
}

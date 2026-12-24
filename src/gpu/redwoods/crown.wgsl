// Branches and leaves: limbs that leave the trunk, dead ones among them, and
// the flat sprays that hang from the living.
struct RedLimb {
  @location(0) root:vec4f,  // tree, height on the trunk, bearing, length
  @location(1) grow:vec4f,  // rise at the trunk, droop, thickness, seed
  @location(2) leaf:vec4f,  // sprays (0 for a dead limb), length of a spray, cells around, cells along
}
fn redLimbStart(limb:RedLimb)->vec4f{
  let t=red.trees[u32(limb.root.x)];
  let s=redSurface(t,limb.root.z,limb.root.y);
  return vec4f(s.p-s.n*.5*limb.grow.z,s.shape.r);
}
// The middle of a limb, 0 at the trunk and 1 at its tip.
fn redLimbLine(limb:RedLimb,start:vec3f,along:f32)->vec3f{
  let a=limb.root.z+.35*sin(2.6*along+limb.grow.w*30.)*along;
  let out=vec3f(cos(a),0.,sin(a));
  let long=limb.root.w;
  let y=long*(limb.grow.x*along-limb.grow.y*along*along+.03*sin(7.*along+limb.grow.w*50.));
  return start+out*(long*along)+vec3f(0.,y,0.)+redWind(start,limb.grow.w,.12*long*along*along);
}
struct RedLimbSkin { p:vec3f, n:vec3f, along:f32 }
fn redLimbSkin(limb:RedLimb,id:u32)->RedLimbSkin{
  let columns=u32(limb.leaf.z);
  let along=f32(id/(columns+1u))/limb.leaf.w;
  let turn=2.*PI*f32(id%(columns+1u))/limb.leaf.z;
  let start=redLimbStart(limb).xyz;
  let middle=redLimbLine(limb,start,along);
  let ahead=normalize(redLimbLine(limb,start,along+.02)-middle);
  let side=normalize(cross(ahead,vec3f(0.,1.,.01)));
  let n=side*cos(turn)+cross(side,ahead)*sin(turn);
  return RedLimbSkin(middle+n*limb.grow.z*(1.-.86*along)*(1.+.7*exp(-along*14.)),n,along);
}
struct RedLimbOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) n:vec3f, @location(2) info:vec2f }
@vertex fn redLimbVS(limb:RedLimb,@builtin(vertex_index) id:u32)->RedLimbOut{
  let s=redLimbSkin(limb,id);
  let p=warp(s.p);
  return RedLimbOut(clip(p),p,s.n,vec2f(s.along,step(limb.leaf.x,0.)));
}
@vertex fn redLimbSun(limb:RedLimb,@builtin(vertex_index) id:u32)->@builtin(position) vec4f{
  return redSunPlace(warp(redLimbSkin(limb,id).p));
}
@fragment fn redLimbFS(v:RedLimbOut)->ZonePixel{
  let n=normalize(v.n);
  let live=mix(vec3f(.17,.085,.05),vec3f(.13,.10,.075),v.info.x);
  let paint=mix(live,vec3f(.21,.19,.17),v.info.y);
  return redPixel(RedMatter(paint,n,.8,.3,.75,1.,0.),v.p,n,v.pos);
}

struct RedSpray { p:vec3f, n:vec3f, uv:vec2f }
// Spray number id / 4 of a limb: a flat card that hangs from the outer part.
fn redSprayCorner(limb:RedLimb,id:u32)->RedSpray{
  let k=f32(id/4u);
  let c=id%4u;
  let uv=vec2f(f32(c==1u||c==2u),f32(c>1u));
  let seed=limb.grow.w*91.+k*7.31;
  let along=mix(.22,1.,(k+hash(seed))/limb.leaf.x);
  let start=redLimbStart(limb).xyz;
  let at=redLimbLine(limb,start,along);
  let ahead=normalize(redLimbLine(limb,start,along+.02)-at);
  let side=normalize(cross(ahead,vec3f(0.,1.,.01)))*select(-1.,1.,u32(k)%2u==0u);
  let spread=mix(1.1,.15,along)+.5*(hash(seed+1.)-.5);
  let long=limb.leaf.y*(.7+.6*hash(seed+2.));
  let out=normalize(ahead*cos(spread)+side*sin(spread)+vec3f(0.,-.30-.35*hash(seed+3.),0.));
  let wide=normalize(cross(out,vec3f(0.,1.,0.))+vec3f(0.,.5*(hash(seed+4.)-.5),0.));
  let sag=vec3f(0.,-.22*long*uv.y*uv.y,0.);
  let p=at+out*long*uv.y+wide*(uv.x-.5)*.5*long+sag+redWind(at,seed,.35*long*uv.y);
  return RedSpray(p,normalize(cross(wide,out)),vec2f(uv.x,1.-uv.y));
}
struct RedSprayOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) n:vec3f, @location(2) uv:vec2f }
@vertex fn redSprayVS(limb:RedLimb,@builtin(vertex_index) id:u32)->RedSprayOut{
  let s=redSprayCorner(limb,id);
  let p=warp(s.p);
  return RedSprayOut(clip(p),p,s.n,s.uv);
}
struct RedSprayDark { @builtin(position) pos:vec4f, @location(0) uv:vec2f }
@vertex fn redSpraySun(limb:RedLimb,@builtin(vertex_index) id:u32)->RedSprayDark{
  let s=redSprayCorner(limb,id);
  return RedSprayDark(redSunPlace(warp(s.p)),s.uv);
}
@fragment fn redSprayCut(v:RedSprayDark){
  if(textureSample(redLeaves,redSampler,v.uv,u32(redSequoia())).a<.4){discard;}
}
@fragment fn redSprayFS(v:RedSprayOut)->ZonePixel{
  let leaf=textureSample(redLeaves,redSampler,v.uv,u32(redSequoia()));
  if(leaf.a<.4){discard;}
  let view=redView(v.p);
  var n=normalize(v.n);
  n=select(-n,n,dot(n,view)>0.);
  let green=mix(vec3f(.030,.062,.018),vec3f(.045,.070,.034),redSequoia())*(.5+1.3*leaf.r);
  var paint=mix(green,vec3f(.13,.075,.035),leaf.b);
  paint=mix(paint,vec3f(.76,.85,.92),redSnow(n,leaf.r));
  return redPixel(RedMatter(paint,n,.55,.35,.8,1.,leaf.g),v.p,n,v.pos);
}

// The forest floor: sword ferns, sorrel, and the broken ends of logs and stumps.
struct RedFern {
  @location(0) root:vec4f, // where the plant stands, seed
  @location(1) leaf:vec4f, // bearing, length, layer of the texture, rise
}
struct RedFernSkin { p:vec3f, n:vec3f, uv:vec2f }
// One frond that rises, arches over and hangs. Three columns, six rows.
fn redFernSkin(fern:RedFern,id:u32)->RedFernSkin{
  let uv=vec2f(f32(id%3u)*.5,f32(id/3u)/6.);
  let a=fern.leaf.x;
  let out=vec3f(cos(a),0.,sin(a));
  let side=vec3f(-out.z,0.,out.x);
  let long=fern.leaf.y;
  let bend=fern.leaf.w-(fern.leaf.w+.55)*uv.y;
  let p=fern.root.xyz+out*long*(uv.y*.85)+vec3f(0.,long*(fern.leaf.w*uv.y-.75*uv.y*uv.y),0.)
    +side*(uv.x-.5)*long*.2+redWind(fern.root.xyz,fern.root.w,.6*long*uv.y*uv.y);
  let n=normalize(vec3f(0.,1.,0.)-out*bend);
  return RedFernSkin(p,n,vec2f(uv.x,1.-uv.y));
}
struct RedFernOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) n:vec3f, @location(2) uv:vec2f, @location(3) @interpolate(flat) layer:u32 }
@vertex fn redFernVS(fern:RedFern,@builtin(vertex_index) id:u32)->RedFernOut{
  let s=redFernSkin(fern,id);
  let p=warp(s.p);
  return RedFernOut(clip(p),p,s.n,s.uv,u32(fern.leaf.z));
}
@fragment fn redFernFS(v:RedFernOut)->ZonePixel{
  let leaf=textureSample(redFloor,redSampler,v.uv,v.layer);
  if(leaf.a<.4){discard;}
  let view=redView(v.p);
  var n=normalize(v.n);
  n=select(-n,n,dot(n,view)>0.);
  let paint=mix(vec3f(.040,.092,.016)*(.5+1.2*leaf.r),vec3f(.12,.10,.03),leaf.b);
  return redPixel(RedMatter(mix(paint,vec3f(.76,.85,.92),redSnow(n,leaf.r)),n,.45,.5,.75,1.,leaf.g),v.p,n,v.pos);
}

struct RedCut { @location(0) cut:vec4f } // tree, place along the axis, cells around, cells inward
struct RedCutSkin { p:vec3f, n:vec3f, at:vec2f }
// A broken end: a splintered rim, then the dark inside of a log or the jagged
// heart of a stump or a snapped top.
fn redCutSkin(cut:RedCut,id:u32)->RedCutSkin{
  let t=red.trees[u32(cut.cut.x)];
  let h=cut.cut.y;
  let around=u32(cut.cut.z);
  let a=2.*PI*f32(id%(around+1u))/cut.cut.z;
  let s=f32(id/(around+1u))/cut.cut.w;
  let m=redFrame(t);
  let side=select(-1.,1.,h>.5*t.wood.w);
  let out=m[0]*cos(a)+m[2]*sin(a);
  let R=redShape(t,a,h).r;
  let q=vec2f(cos(a),sin(a));
  let jag=(noise(q*4.7+t.own.x*50.)-.35)*1.1+.6*(noise(q*13.+t.own.x*90.+3.*s)-.5);
  let hollow=redLying(t);
  let share=select(1.-s,mix(1.,.62,min(1.,s*3.)),hollow);
  var deep=R*(.42*jag*smoothstep(0.,.25,s)-.10*s);
  if(hollow){deep=R*.30*jag*smoothstep(0.,.2,s)*(1.-smoothstep(.3,.5,s))-R*3.*smoothstep(.36,1.,s);}
  let inside=smoothstep(.33,.42,s)*select(0.,1.,hollow);
  let n=normalize(mix(m[1]*side+.5*out*(noise(q*9.+s*7.)-.5),-out,inside));
  return RedCutSkin(redAxis(t,m,h)+out*R*share+m[1]*side*deep,n,vec2f(share,inside));
}
struct RedCutOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) n:vec3f, @location(2) at:vec2f }
@vertex fn redCutVS(cut:RedCut,@builtin(vertex_index) id:u32)->RedCutOut{
  let s=redCutSkin(cut,id);
  let p=warp(s.p);
  return RedCutOut(clip(p),p,s.n,s.at);
}
@vertex fn redCutSun(cut:RedCut,@builtin(vertex_index) id:u32)->@builtin(position) vec4f{
  return redSunPlace(warp(redCutSkin(cut,id).p));
}
@fragment fn redCutFS(v:RedCutOut)->ZonePixel{
  let n=normalize(v.n);
  let paint=mix(vec3f(.27,.13,.07),vec3f(.012,.009,.008),v.at.y);
  return redPixel(RedMatter(paint,n,.85,.2,mix(.8,.1,v.at.y),1.-v.at.y,0.),v.p,n,v.pos);
}

// Ground for a tree that is shown on its own: needles and moss around the
// foot, out to where the fog takes them. 96 cells around, rings that widen.
struct RedSoilOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) gap:f32 } // metres to the wood
@vertex fn redSoilVS(@location(0) soil:vec4f,@builtin(vertex_index) id:u32)->RedSoilOut{ // cells around, rings, radius
  let t=red.trees[0];
  let around=u32(soil.x);
  let a=2.*PI*f32(id%(around+1u))/soil.x;
  let s=f32(id/(around+1u))/soil.y;
  let wood=redShape(t,a,.1).r;
  let gap=(soil.z-wood)*s*s*s-.25*(1.-s);
  let at=t.foot.xz+vec2f(cos(a),sin(a))*(wood+gap);
  // Fallen needles bank up against the foot.
  let y=t.foot.y+.20*exp(-max(0.,gap)/.55)+smoothstep(0.,2.,gap)*(.30*noise(at*.35)+.12*noise(at*1.3)-.21);
  let p=vec3f(at.x,y,at.y);
  return RedSoilOut(clip(p),p,gap);
}
@fragment fn redSoilFS(v:RedSoilOut)->ZonePixel{
  let q=v.p.xz;
  let grain=length(fwidth(q));
  // Fine litter fades before it is smaller than a pixel.
  let litter=mix(.5,.55*noise(q*31.)+.45*noise(q*67.+9.),1.-smoothstep(.006,.022,grain));
  let clump=mix(.5,noise(q*7.3),1.-smoothstep(.04,.14,grain));
  let moss=smoothstep(.50,.72,.65*noise(q*.9+3.)+.35*clump+.12*red.bark.z-.10);
  var n=normalize(cross(dpdy(v.p),dpdx(v.p)));
  n=normalize(select(-n,n,n.y>0.)+.5*vec3f(litter-.5,0.,clump-.5));
  let paint=mix(vec3f(.115,.058,.030)*(.45+1.1*litter),vec3f(.040,.066,.013)*(.5+litter),moss);
  // The trunk keeps the sun off a strip behind it, and the sky off its foot.
  let sun=normalize(g.sun.xz);
  let from=q-red.trees[0].foot.xz;
  let wide=red.trees[0].foot.w*1.1;
  let dark=(1.-smoothstep(.8*wide,1.25*wide,abs(dot(from,vec2f(-sun.y,sun.x)))))*smoothstep(0.,wide,-dot(from,sun));
  let open=1.-.8*exp(-max(0.,v.gap)/.6);
  return redPixel(RedMatter(mix(paint,vec3f(.76,.85,.92),redSnow(n,clump)),n,.8,.1*moss,open,(1.-dark)*open,0.),v.p,vec3f(0.,1.,0.),v.pos);
}

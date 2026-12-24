struct XmasTrunkOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) n:vec3f, @location(3) @interpolate(flat) id:u32 }
fn xmasTrunkPoint(index:u32,id:u32)->array<vec3f,2>{
  let tree=xmas.trees[id];
  let h=f32(index/11u)/12.;
  let a=6.28318*f32(index%11u)/10.;
  let out=vec3f(cos(a),0.,sin(a));
  return array<vec3f,2>(out*tree.form.y*(1.-.93*h)*(1.+.35*exp(-h*60.))+vec3f(0.,h*tree.place.w-.05,0.),out);
}
@vertex fn xmasTrunkVS(@builtin(vertex_index) index:u32,@location(0) what:vec4f)->XmasTrunkOut{
  let id=u32(what.x);
  let q=xmasTrunkPoint(index,id);
  let p=xmasPlace(q[0],id);
  return XmasTrunkOut(clip(p),p,q[0],q[1],id);
}
@vertex fn xmasTrunkSun(@builtin(vertex_index) index:u32,@location(0) what:vec4f)->@builtin(position) vec4f{
  return xmasSunPlace(xmasTrunkPoint(index,u32(what.x))[0],u32(what.x));
}
@fragment fn xmasTrunkFS(v:XmasTrunkOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  var m=xmasPlain(vec3f(.13,.085,.055)*(.6+.8*noise(vec2f(9.*atan2(v.n.z,v.n.x),v.local.y*7.))),normalize(v.n));
  m.open=.4;
  return xmasPixel(m,v.p,v.local,v.id,34.,v.pos);
}

struct XmasTwigIn { @location(0) root:vec4f, @location(1) along:vec4f, @location(2) more:vec4f, @builtin(vertex_index) index:u32 }
struct XmasTwigOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) n:vec3f, @location(3) @interpolate(flat) id:u32, @location(4) uv:vec3f }
fn xmasNeedle(v:XmasTwigIn,sun:bool)->array<vec3f,2>{
  let k=f32(v.index/4u);
  let corner=v.index%4u;
  let t=(k+.5)/v.more.z;
  let frame=xmasFrame(v.along.xyz);
  let a=2.39996*k+6.28*v.more.x;
  let out=frame*vec3f(cos(a),0.,sin(a));
  let way=normalize(out+v.along.xyz*.75);
  let end=select(0.,1.,corner==1u||corner==2u);
  let side=select(-1.,1.,corner>=2u);
  let long=.03+.012*hash(k+31.*v.more.x);
  let across=normalize(cross(way,out+vec3f(.001,.002,.001)));
  let root=v.root.xyz+v.along.xyz*v.root.w*t;
  let wide=max(.0016,select(.45*xmasPixelSize(xmas.trees[u32(v.along.w)].place.xyz+root),.006,sun));
  return array<vec3f,2>(root+way*long*end+across*side*wide*(1.-.6*end),out);
}
@vertex fn xmasTwigVS(v:XmasTwigIn)->XmasTwigOut{
  let id=u32(v.along.w);
  let q=xmasNeedle(v,false);
  let p=xmasPlace(q[0],id);
  let corner=v.index%4u;
  return XmasTwigOut(clip(p),p,q[0],q[1],id,vec3f(select(0.,1.,corner==1u||corner==2u),v.more.y,v.more.x));
}
@vertex fn xmasTwigSun(v:XmasTwigIn)->@builtin(position) vec4f{return xmasSunPlace(xmasNeedle(v,true)[0],u32(v.along.w));}
@fragment fn xmasTwigFS(v:XmasTwigOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let tree=xmas.trees[v.id];
  let out=length(v.local.xz)/max(.05,tree.form.x*(1.-v.local.y/tree.place.w)+.05);
  var m=xmasPlain(mix(vec3f(.018,.06,.028),vec3f(.05,.13,.05),v.uv.x),normalize(v.n+vec3f(0.,.5,0.)+normalize(v.local*vec3f(1.,.2,1.))*.7));
  m.open=mix(.12,1.,sat(out*out));
  m.thin=.5;
  let snow=smoothstep(.75-.7*xmas.more.x,1.05-.6*xmas.more.x,sat(m.n.y)*m.open+.25*noise(v.local.xz*17.))*step(.001,xmas.more.x);
  m.paint=mix(m.paint,XMAS_SNOW,snow);
  return xmasPixel(m,v.p,v.local,v.id,34.,v.pos);
}

struct XmasGlassIn { @location(0) at:vec4f, @location(1) color:vec4f, @location(2) more:vec4f, @builtin(vertex_index) index:u32 }
struct XmasGlassOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) n:vec3f, @location(3) @interpolate(flat) id:u32, @location(4) @interpolate(flat) paint:vec4f }
fn xmasGlassFace(v:XmasGlassIn)->vec3f{
  let fine=u32(v.more.z);
  let a=6.28318*f32(v.index%(fine+1u))/v.more.z;
  let b=6.28318*f32(v.index/(fine+1u))/v.more.z;
  return vec3f(cos(a)*sin(b),cos(b),sin(a)*sin(b));
}
@vertex fn xmasGlassVS(v:XmasGlassIn)->XmasGlassOut{
  let id=u32(v.color.w);
  let n=xmasGlassFace(v);
  let p=warp(xmasWorld(v.at.xyz,id)+n*v.at.w);
  return XmasGlassOut(clip(p),p,v.at.xyz+n*v.at.w,n,id,vec4f(v.color.rgb,v.more.x));
}
@vertex fn xmasGlassSun(v:XmasGlassIn)->@builtin(position) vec4f{return xmasSunPlace(v.at.xyz+xmasGlassFace(v)*v.at.w,u32(v.color.w));}
@fragment fn xmasGlassFS(v:XmasGlassOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  var m=xmasPlain(v.paint.rgb,normalize(v.n));
  m.rough=v.paint.w;
  m.metal=.85;
  m.coat=1.;
  return xmasPixel(m,v.p,v.local,v.id,41.,v.pos);
}

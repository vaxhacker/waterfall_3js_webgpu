fn xmasLampShow(order:f32)->f32{
  let own=xmasOwn(XMAS_LIGHTS,0u);
  let t=own.w;
  if(own.z==1.){return .55+.45*sin(t*(1.+hash(order+7.))+6.28*hash(order));}
  if(own.z==2.){return .62+.38*sin(t);}
  if(own.z==3.){return .35+.65*pow(.5+.5*sin(order*.5-2.*t),2.);}
  return 1.;
}
fn xmasLampColor(what:vec4f)->vec3f{return xmasOwn(XMAS_LIGHTS,2u+u32(what.x)).rgb*xmasLampShow(what.y)*xmasOwn(XMAS_LIGHTS,0u).x;}
/** The tree's own lights on one of its pieces. */
fn xmasLampLight(m:XmasMatter,local:vec3f,id:u32,n:vec3f,view:vec3f)->vec3f{
  let tree=xmas.trees[id];
  let out=normalize(vec3f(local.x,.15*tree.form.x,local.z)+1e-4);
  let near=smoothstep(1.02,.9,local.y/tree.place.w)*smoothstep(-.02,.12,local.y/tree.place.w);
  return m.paint*xmasOwn(XMAS_LIGHTS,1u).rgb*xmasOwn(XMAS_LIGHTS,0u).x*near*(.35+.45*dot(n,out))*mix(.35,1.,m.open);
}
struct XmasBulbOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) n:vec3f, @location(2) uv:vec2f, @location(3) @interpolate(flat) light:vec3f }
@vertex fn xmasBulbVS(@builtin(vertex_index) index:u32,@location(0) at:vec4f,@location(1) what:vec4f)->XmasBulbOut{
  let id=u32(at.w);
  let a=6.28318*f32(index%7u)/6.;
  let b=3.14159*f32(index/7u)/4.;
  let n=vec3f(cos(a)*sin(b),cos(b),sin(a)*sin(b));
  let size=max(.0065*xmasOwn(XMAS_LIGHTS,0u).y,.7*xmasPixelSize(xmasWorld(at.xyz,id)));
  let p=xmasPlace(at.xyz,id)+n*vec3f(1.,1.6,1.)*size;
  return XmasBulbOut(clip(p),p,n,vec2f(0.),xmasLampColor(what));
}
@fragment fn xmasBulbFS(v:XmasBulbOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let face=sat(dot(normalize(v.n),xmasView(v.p)));
  return xmasAired(vec3f(.02),v.light*(3.+9.*face*face)+vec3f(2.)*v.light*pow(face,6.),v.p,41.,v.pos);
}
@vertex fn xmasHaloVS(@builtin(vertex_index) index:u32,@location(0) at:vec4f,@location(1) what:vec4f)->XmasBulbOut{
  let id=u32(at.w);
  let c=array<vec2f,4>(vec2f(-1.,-1.),vec2f(1.,-1.),vec2f(1.,1.),vec2f(-1.,1.))[index%4u];
  let q=xmasPlace(at.xyz,id);
  let view=xmasView(q);
  let side=normalize(cross(view,vec3f(0.,1.,.01)));
  let p=q+view*.03+(side*c.x+cross(side,view)*c.y)*.085*xmasOwn(XMAS_LIGHTS,0u).y;
  return XmasBulbOut(clip(p),q,view,c,xmasLampColor(what));
}
@fragment fn xmasHaloFS(v:XmasBulbOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let r=length(v.uv);
  let soft=pow(sat(1.-r),2.4);
  return zonePixel(vec4f(v.light*soft*.16,0.),Z_PROPS);
}

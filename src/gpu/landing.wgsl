// Pool shading and the pressure solver use the same curved landing band.
// Returns normalized coordinates along the crest and across the current.
fn landing(p:vec2f,wind:f32,velocity:f32,span:vec4f,axis:vec4f)->vec2f {
  let reach=mix(axis.w*(1.48+.75*velocity),3.02,span.w);
  let q=p-vec2f(-.53+.38*wind,-3.26+reach+.12);
  let halfWidth=max(.19,span.x*(.13+.87*velocity)+.48*span.z+.41*span.y+.11);
  let axial=dot(q,axis.xy);
  let along=axial/halfWidth;
  let arc=.62*span.y*(1.-cos(1.365*clamp(along,-1.,1.)));
  let broad=.13*span.z*sin(6.*along);
  let across=dot(q,vec2f(-axis.y,axis.x))-arc-broad;
  return vec2f(along,across/axis.z);
}

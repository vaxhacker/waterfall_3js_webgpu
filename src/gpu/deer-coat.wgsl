// The coat. COAT's part: this is a stand-in, a plain short summer coat.
fn deerCoat(s:DeerSpot)->DeerPaint{
  let look=herd.looks[s.id];
  let back=array<vec3f,3>(vec3f(.40,.20,.085),vec3f(.33,.155,.07),vec3f(.44,.22,.09))[u32(look.who.x)];
  let below=smoothstep(.1,-.75,s.restNormal.y);
  let color=mix(back,vec3f(.68,.60,.50),below)*(.92+.16*noise(s.rest.zy*70.));
  return DeerPaint(color,s.n,.72,s.skin.x,vec3f(0.),0.,.25);
}

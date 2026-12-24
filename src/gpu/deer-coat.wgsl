// The coat. COAT's part: these are stand-ins, a plain short summer coat.

/** The settings of the coat laid over any pigment, on the body and the face. */
fn deerDye(id:u32,paint:vec3f)->vec3f{
  let look=herd.looks[id];
  return paint*exp2(.8*look.coat.y)*(1.-.45*look.state.x);
}
/** Color and length of the fur at a point of the standing animal, behind the
 * neck ring and a little before it. `long` is the length it was modelled with. */
fn deerFur(id:u32,p:vec3f,n:vec3f,long:f32)->vec4f{
  let look=herd.looks[id];
  let back=array<vec3f,3>(vec3f(.27,.135,.062),vec3f(.24,.115,.055),vec3f(.31,.155,.066))[u32(look.who.x)];
  let below=smoothstep(.1,-.75,n.y);
  return vec4f(deerDye(id,mix(back,vec3f(.60,.52,.43),below)),long*look.coat.w);
}
fn deerCoat(s:DeerSpot)->DeerPaint{
  var fur=deerFur(s.id,s.rest,s.restNormal,s.lay.w);
  // The stalks of the antlers wear the fur of the crown, in summer and in winter.
  if(s.kind==DEER_STALK){
    let look=herd.looks[s.id];
    fur=vec4f(deerDye(s.id,mix(vec3f(.133,.065,.034),vec3f(.080,.056,.040),look.coat.x)),fur.w);
  }
  return DeerPaint(fur.rgb*(.92+.16*noise(s.rest.zy*70.)),s.n,.62,s.skin.x,.35,vec3f(0.),1.,0.);
}

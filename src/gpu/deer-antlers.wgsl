/** The stalk under the burr is a part of the skull, in the fur of the forehead. */
fn deerStalk(s:DeerSpot)->DeerPaint{
  let look=herd.looks[s.id];
  let kind=u32(look.who.x);
  let summer=array<vec3f,3>(vec3f(.205,.116,.070),vec3f(.196,.104,.060),vec3f(.215,.125,.068))[kind];
  let winter=array<vec3f,3>(vec3f(.140,.109,.080),vec3f(.130,.100,.072),vec3f(.145,.113,.085))[kind];
  let brow=mix(summer,winter,look.coat.x);
  return DeerPaint(deerDye(s.id,brow),s.n,.62,s.skin.x,.35,vec3f(0.),1.,0.);
}
// Antlers: furrowed and pearled brown bone below, polished pale points. While
// they grow they wear velvet, a short soft fur.
fn deerAntler(s:DeerSpot)->DeerPaint{
  let look=herd.looks[s.id];
  if(s.skin.w<0.){return deerStalk(s);}
  let tip=s.skin.z;
  let along=s.skin.w*100.; // centimetres from the burr
  let around=s.skin.y*5.;
  let grain=normalize(s.lay.xyz);
  let across=cross(grain,s.n);
  let pixel=s.pixel*100.;
  let velvet=smoothstep(.05,.95,look.state.y);
  // Furrows run with the beam. Pearls sit between them, thick near the burr.
  let bone=(1.-tip)*(1.-velvet);
  let near=1.-smoothstep(.05,.2,pixel);
  let q=vec2f(around*2.6,along*.22);
  let q2=q*vec2f(2.3,2.1)+5.;
  let furrow=noise(q)+.5*noise(q2);
  let slope=(noise(q+vec2f(.05,0.))+.5*noise(q2+vec2f(.115,0.))-furrow)/.05;
  let pearl=deerPebble(vec3f(around*3.4+furrow*.6,along*3.4,.5));
  let rough=(1.-smoothstep(10.,34.,along))*bone;
  let n=normalize(s.n+near*(across*(slope*.34*bone-pearl.x*.55*rough)-grain*pearl.y*.55*rough));
  // Sap and bark stain the hollows. Rubbing leaves the high parts and the tips pale.
  let high=clamp(furrow*.75-.1+.35*rough*(1.-pearl.w),0.,1.);
  var color=mix(vec3f(.085,.050,.028),vec3f(.30,.205,.125),mix(.45,high,near));
  color=mix(color,vec3f(.66,.56,.42),tip*tip);
  let rim=velvet*pow(1.-sat(dot(s.n,s.view)),2.);
  color=mix(color,vec3f(.155,.112,.082),velvet)+rim*vec3f(.16,.13,.10);
  return DeerPaint(color*(1.-.35*look.state.x*bone),n,mix(mix(.62,.3,tip),.9,velvet),s.skin.x,
    .1+.5*velvet,rim*vec3f(.22,.10,.05),0.,mix(.75,.05,velvet));
}

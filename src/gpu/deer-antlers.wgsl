/** The stalk under the burr is a part of the skull, in the fur of the forehead.
 * Its hairs lie up against the bone. */
fn deerStalk(s:DeerSpot)->DeerPaint{
  let look=herd.looks[s.id];
  let kind=u32(look.who.x);
  let summer=array<vec3f,3>(vec3f(.190,.088,.046),vec3f(.126,.056,.028),vec3f(.124,.060,.031))[kind];
  let winter=array<vec3f,3>(vec3f(.108,.079,.055),vec3f(.078,.056,.042),vec3f(.078,.058,.044))[kind];
  let brow=mix(summer,winter,look.coat.x);
  let under=-s.skin.w*100.;
  let near=1.-smoothstep(.03,.2,s.pixel*100.);
  let hair=(noise(vec2f(deerFold(s.skin.y)*34.,under*.7))-.5)*near;
  let n=normalize(s.n+.5*hair*cross(normalize(s.lay.xyz),s.n));
  // The burr keeps the sun off it.
  let shaded=mix(.3,1.,smoothstep(0.,2.,under+.5*hair));
  return DeerPaint(deerDye(s.id,.82*brow)*(1.+.35*hair)*shaded,n,.72,s.skin.x*shaded,.1,vec3f(0.),.1,0.);
}
/** Goes around and back, so that nothing painted by it has a seam. */
fn deerFold(turn:f32)->f32{return abs(2.*fract(turn)-1.);}
/** The net of thin veins on a palm. */
fn deerVeins(turn:f32,along:f32)->f32{
  let l=deerFold(turn)*17.;
  let drift=noise(vec2f(l*.3,along*.25));
  let line=noise(vec2f(l*.62+2.*drift,along*.17+3.));
  let twig=noise(vec2f(l*1.1-1.5*drift+5.,along*.42));
  return min(.75*smoothstep(.8,1.,1.-abs(2.*line-1.))+.45*smoothstep(.8,1.,1.-abs(2.*twig-1.)),1.);
}
/** Fine furrows where blood ran, together and apart again. `turn` goes once
 * around from 0 to 1, `along` is in centimetres. */
fn deerFurrows(turn:f32,along:f32,blade:f32)->f32{
  let flatter=smoothstep(.1,.95,blade);
  if(flatter>=1.){return .7*deerVeins(turn,along);}
  let around=deerFold(turn);
  let drift=noise(vec2f(along*.12,around*2.));
  let wide=noise(vec2f(around*7.+1.3*drift,along*.07));
  let fine=noise(vec2f(around*17.+2.1*drift+7.,along*.17));
  let furrow=min(.7*smoothstep(.6,1.,1.-abs(2.*wide-1.))+.6*smoothstep(.5,1.,1.-abs(2.*fine-1.)),1.);
  if(flatter<=0.){return furrow;}
  return mix(furrow,.7*deerVeins(turn,along),flatter);
}
/** Pearls of bone near the burr. They sit along the grain and grow together,
 * thick in one place and rare in another. */
fn deerPearls(turn:f32,along:f32)->f32{
  let around=deerFold(turn);
  let crowd=noise(vec2f(around*4.+9.,along*.55));
  let x=around*17.+1.6*(noise(vec2f(around*5.,along*.8))-.5);
  let column=floor(x);
  let y=along*(1.5+1.1*hash(column+.19))+7.*hash(column+.53);
  let id=column*17.+floor(y)*5.;
  let size=.62*sqrt(hash(id+.71))*smoothstep(.2,.65,crowd);
  if(size<.12){return 0.;}
  let q=vec2f(fract(x)-.5-.3*(hash(id)-.5),fract(y)-.5-.3*(hash(id+.37)-.5));
  let low=sat(1.-dot(q,q)/(size*size));
  return low*low*min(1.,1.8*size);
}
// Antlers: dark, furrowed bone below, polished pale points. While they grow
// they wear velvet, a short soft fur, and then it peels off in rags.
fn deerAntler(s:DeerSpot)->DeerPaint{
  if(s.skin.w<0.){return deerStalk(s);}
  let look=herd.looks[s.id];
  let kind=u32(look.who.x);
  let along=s.skin.w*100.; // centimetres from the burr
  let turn=s.skin.y;
  let around=deerFold(turn);
  let pixel=s.pixel*100.;
  // Where limbs melt together their grain fades, so that no seam shows.
  let blade=sat(s.lay.w/.16);
  let calm=sat(-s.lay.w/.16);
  let cloud=mix(noise(vec2f(around*2.6,along*.13)),.5,calm);
  let velvet=look.state.y;
  let rag=.62*noise(vec2f(around*2.3+4.,along*.09))+.38*noise(vec2f(around*6.,along*.31+9.));
  let edge=mix(-.12,1.12,velvet)-mix(rag,.5,calm);
  let fur=smoothstep(-.03,.05,edge);
  let pale=smoothstep(.12,.9,s.skin.z+.3*(cloud-.5));
  let bone=(1.-.85*pale)*(1.-fur);
  // Under velvet the blood still runs, and its vessels stand out a little.
  let lift=bone-.3*fur;
  let near=(1.-smoothstep(.06,.28,pixel))*(1.-.9*calm);
  var n=s.n;
  var furrow=.27;
  var pearl=0.;
  let rough=1.-smoothstep(.25,1.,along/array<f32,3>(13.,36.,11.)[kind]);
  if(near*abs(lift)>.01){
    let here=deerFurrows(turn,along,blade);
    var beside=deerFurrows(turn+.004,along,blade)-here;
    var beyond=deerFurrows(turn,along+.07,blade)-here;
    if(rough>0.){
      pearl=deerPearls(turn,along);
      beside-=1.2*rough*(deerPearls(turn+.004,along)-pearl);
      beyond-=1.2*rough*(deerPearls(turn,along+.07)-pearl);
      pearl*=rough*near*bone;
    }
    let grain=normalize(s.lay.xyz);
    let across=cross(grain,s.n)*sign(s.rest.x);
    n=normalize(s.n+.07*near*lift*(across*clamp(beside/.05,-9.,9.)+grain*clamp(beyond/.07,-9.,9.)));
    furrow=mix(furrow,here,near);
  }
  // Bark and earth stay in the furrows and darken the foot. Rubbing whitens what stands out.
  let bark=array<vec3f,3>(vec3f(.066,.039,.025),vec3f(.050,.032,.023),vec3f(.072,.046,.032))[kind];
  let clean=array<vec3f,3>(vec3f(.338,.206,.122),vec3f(.270,.170,.108),vec3f(.314,.216,.144))[kind];
  // The knobs of the burr are rubbed as pale as the beam above.
  let burr=(along-.62)/.55;
  let crest=exp(-burr*burr)*smoothstep(.45,.95,s.skin.x);
  let foot=max(smoothstep(-4.,array<f32,3>(26.,60.,30.)[kind],along+14.*(cloud-.5)),.6*crest);
  let deep=sat(1.15*(1.-s.skin.x)+.62*furrow*bone-.5*pearl);
  var color=mix(mix(bark,clean,foot)*(.78+.44*cloud)*(1.12+.5*pearl),bark*.7,deep);
  color=mix(color,vec3f(.640,.518,.395)*(1.-.4*deep),pale);
  let stain=look.spare[1].x;
  color=mix(color,bark*(1.25-.8*deep)*(.7+.6*cloud),max(stain,0.)*(.92-.4*pale));
  color=mix(color,vec3f(.668,.570,.460)*(1.-.62*deep),.9*max(-stain,0.));
  color*=1.-.35*deerWet(s.id);
  // Where it has just come off, the bone is raw.
  let raw=(1.-fur)*exp(7.*edge)*smoothstep(0.,.2,velvet);
  color=mix(color,vec3f(.170,.030,.017)*(.6+.8*cloud),.85*raw);
  let nap=(noise(vec2f(around*61.,along*4.3))-.5)*(1.-smoothstep(.02,.12,pixel))*(1.-calm);
  let growing=mix(array<vec3f,3>(vec3f(.132,.088,.064),vec3f(.106,.071,.053),vec3f(.106,.074,.057))[kind],vec3f(.156,.084,.062),.7*s.skin.z)*(.8+.4*cloud+.5*nap);
  let rim=fur*pow(1.-sat(dot(s.n,s.view)),2.);
  color=mix(color,growing,fur)+rim*vec3f(.190,.150,.114);
  return DeerPaint(color,n,mix(mix(.66,.34,pale)-.12*raw,.92,fur),mix(s.skin.x,1.,.3*pale),
    .1+.5*fur,rim*vec3f(.24,.10,.05),.12*fur*(1.-s.skin.z),mix(mix(.3,.75,pale)+.5*raw,.04,fur));
}

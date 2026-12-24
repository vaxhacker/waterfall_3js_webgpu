// The coat of the body: pigment, the grain of the hair and how it takes the
// light. Its markings are baked into the skin by deer-markings.ts.
// Rows are white-tail, red and fallow. Linear light, from photographs against
// the white of the same tail.
const DEER_SUMMER=array<vec3f,3>(vec3f(.190,.088,.043),vec3f(.178,.074,.034),vec3f(.215,.098,.045));
const DEER_WINTER=array<vec3f,3>(vec3f(.128,.098,.074),vec3f(.108,.080,.058),vec3f(.098,.077,.060));
const DEER_WHITE=array<vec3f,3>(vec3f(.58,.535,.475),vec3f(.42,.315,.205),vec3f(.55,.505,.44));
const DEER_DARK=array<vec3f,3>(vec3f(.062,.034,.021),vec3f(.046,.027,.017),vec3f(.016,.012,.010));

/** The settings of the coat laid over any pigment, on the body and the face. */
fn deerDye(id:u32,paint:vec3f)->vec3f{
  let look=herd.looks[id];
  return paint*exp2(.8*look.coat.y)*(1.-.45*look.state.x);
}
/** Pigment at a point of the standing animal, with its markings. */
fn deerPigment(id:u32,p:vec3f,n:vec3f,dark:f32,white:f32)->vec3f{
  let look=herd.looks[id];
  let kind=u32(look.who.x);
  let tall=look.spare[0].x;
  let skull=look.spare[0].y;
  var back=mix(DEER_SUMMER[kind],DEER_WINTER[kind],look.coat.x);
  // Neck and legs keep more of the plain buff, and each animal has a shade of its own.
  let buff=mix(vec3f(.205,.122,.072),vec3f(.165,.118,.080),look.coat.x);
  back=mix(back,buff,.55*smoothstep(.62,.30,p.y/tall)+.3*smoothstep(1.,1.22,p.y/tall));
  back*=.9+.2*fract(look.who.z*7.31);
  // The white throat patch runs a little way down from the jaw.
  let q=(p-look.atlas.xyz-vec3f(0.,-.30,.17)*skull)/(vec3f(.30,.17,.24)*skull);
  let throat=(1.-smoothstep(.55,1.15,length(q)))*select(.85,.25,kind==1u);
  return deerDye(id,mix(mix(back,DEER_DARK[kind],dark),DEER_WHITE[kind],max(white,throat)));
}
/** Color and length of the fur where the head's own skin begins. */
fn deerFur(id:u32,p:vec3f,n:vec3f,long:f32)->vec4f{
  return vec4f(deerPigment(id,p,n,0.,0.),long*herd.looks[id].coat.w);
}
/** Strands drawn out along the lie of the hair, from -.5 to .5. `size` is their
 * length and width in metres. The noise lies still on the standing animal: it
 * runs along the nearest two of eight directions and never swims. */
fn deerGrain(p:vec3f,n:vec3f,lay:vec3f,size:vec2f)->f32{
  let turn=atan2(lay.y,lay.z)*8./PI;
  let low=floor(turn);
  let flat=smoothstep(.3,.7,abs(n.x));
  var sum=0.;
  for(var k=0.;k<2.;k+=1.){
    let a=(low+k)*PI/8.;
    let d=vec2f(sin(a),cos(a));
    let along=dot(p.yz,d)/size.x;
    let shift=vec2f(37.*(low+k),11.*sign(p.x));
    let own=mix(noise(vec2f(along,p.x/size.y)+shift),noise(vec2f(along,dot(p.yz,vec2f(d.y,-d.x))/size.y)+shift),flat);
    sum+=(own-.5)*(1.-abs(turn-low-k));
  }
  return sum;
}
fn deerCoat(s:DeerSpot)->DeerPaint{
  let look=herd.looks[s.id];
  let long=look.coat.w;
  let wet=look.state.x;
  // Hairs, tufts and the cloudy patches of a coat, each only while the picture can hold it.
  let mm=1000.*s.pixel;
  let hair=1.-smoothstep(.35,1.1,mm);
  let tuft=1.-smoothstep(2.,6.,mm);
  let cloud=1.-smoothstep(9.,30.,mm);
  var grain=vec3f(0.);
  if(hair>0.){grain.x=hair*deerGrain(s.rest,s.restNormal,s.restLay,vec2f(.013*long,.0011));}
  if(tuft>0.){grain.y=tuft*deerGrain(s.rest,s.restNormal,s.restLay,vec2f(.030*long,.0048));}
  if(cloud>0.){grain.z=cloud*deerGrain(s.rest,s.restNormal,s.restLay,vec2f(.085,.032));}
  let streak=dot(grain,vec3f(1.1,.85+.7*wet,.55));
  let paint=deerPigment(s.id,s.rest,s.restNormal,s.skin.y,s.skin.z)*max(.25,1.+streak);
  let n=normalize(s.n+cross(s.n,normalize(s.lay.xyz))*dot(grain,vec3f(.5,.6,.35)));
  // Under the belly and between the legs little of the sky arrives.
  let open=s.skin.x*mix(.5,1.,smoothstep(-.95,.25,s.n.y))*(.82+.36*(grain.y+.5));
  return DeerPaint(paint,n,mix(.72,.38,wet),open,.22,vec3f(0.),.5+.6*wet,.35*wet);
}

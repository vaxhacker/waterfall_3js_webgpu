// Heavy surges that come down stacked over each other, as in tall falls. The
// river sends more water over the lip now and then. Each surge keeps its place
// in release phase, so it falls with the water that carries it. It has a crisp
// lower front of hanging points and a torn tail, and it covers the surges
// released before it. Adding the marks instead would wash every front out.

struct Surge {
  cover:f32, // share of the light here that comes from a surge
  light:f32, // its brightness, about 1 just above a front
  shade:f32, // light left on the water behind
}
// How many surges a scene has, 0 to 1. Falls of a few metres have none.
fn surgeAmount()->f32{
  if(!realFalls||!surges||g.realClump.w<=0.){return 0.;}
  return g.realClump.w*realTallness(g.realLand.y)*openWater()*(1.-whiteIce());
}
// Fades all of it in over the first quarter of the slider and below the lip.
fn surgeShare(amount:f32,age:f32)->f32{return smoothstep(0.,.25,amount)*smoothstep(.22,.62,age);}
// Straight lines between the values make points and notches, not domes.
fn surgeTear(p:vec2f)->vec4f{return textureSampleLevel(grain,linear,(p+.5)/512.,0.);}

// Knots of foam: the same fronts again, many and small, from a sawtooth that
// is bright at the lower end and drops to dark below it. About -.4 to .6.
fn surgeKnots(x:f32,release:f32,crumb:f32,size:vec2f,pixel:f32,seed:f32)->f32{
  let tear=surgeTear(vec2f(x*size.x*3.1+seed,release*21.+seed)).xy-.5;
  let across=x*size.x+.5*tear.y+seed;
  var knots=0.;
  for(var k=0;k<2;k++){
    let at=across+.5*f32(k);
    let lane=floor(at);
    let side=2.*abs(at-lane-.5);
    let own=textureLoad(grain,vec2i(vec2f(lane+97.*f32(k),seed))&vec2i(511),0);
    let q=release*size.y+7.*own.x+.55*side+.9*tear.x+crumb;
    let mass=textureLoad(grain,vec2i(vec2f(lane+31.*f32(k),floor(q)+seed))&vec2i(511),0).y;
    let up=1.-fract(q);
    let front=exp(-2.6*up)*smoothstep(0.,.04+2.*pixel*size.y,up);
    knots+=(1.-side)*(.25+1.5*mass)*(front-.33);
  }
  return knots;
}

// What all surges at one point share.
struct SurgePoint {
  x:f32, // metres along the lip
  torn:f32, // the same, pushed about for ragged sides
  release:f32, // release phase, larger is lower down
  age:f32, // flights since the lip
  edge:f32, // softness of a front in release phase
  heavy:f32, // how much water the river sends here
  relief:f32, // light and dark sides of the lumps of foam
  knots:f32, // small fronts inside a surge
  crumb:f32, // fine wear of an edge
  streak:vec3f, // strands of a tail
}
// One surge as a point sees it.
struct SurgeBody {
  side:f32, // 0 below its middle, 1 at its sides
  tip:f32, // release phase of its lowest point, in units
  local:f32, // release phase of the point here, from the same start
  unit:f32, // of release phase
  deep:f32, // how far the sides hang back, in units
  points:f32, // per metre
  strong:f32, // how solid it is, 0 to 1
  row:f32, // of the noise its points come from
  own:vec3f, // chance
  heft:f32, // extra light in the body behind the front
}
// Lay one surge over the water and over the older surges.
fn surgeOver(under:Surge,p:SurgePoint,b:SurgeBody,size:f32)->Surge{
  var s=under;
  let side=b.side;
  // Points merge and split on the way down.
  let row=b.row+2.2*p.age;
  let points=surgeTear(vec2f(p.x*b.points+97.*b.own.x,row));
  let teeth=surgeTear(vec2f(p.x*b.points*2.7+61.*b.own.y,row+7.)).x;
  // Young water has not stretched yet, which would leave its fronts flat.
  let depth=sqrt(.75/max(.2,p.age));
  let hang=b.deep*side*(.4+.6*side)*(.5+b.own.z)+.5*points.x*(1.-.3*side)+.2*teeth;
  let d=(b.tip-hang*depth)*b.unit-b.local+p.crumb; // up from the front
  let up=max(d,0.)/size/b.unit;
  let inside=smoothstep(-p.edge,p.edge+.09*b.unit*side*side,d);
  // A front throws the water right below it into shadow.
  let dark=1.-.6*b.strong*(1.-side*side)*(1.-inside)*exp(min(d,0.)/size/(.24*b.unit));
  let tail=1.-smoothstep(.1,1.15-.4*side,up*(.4+1.2*p.streak.x)+1.1*(p.streak.y-.5)*sat(2.*up));
  let cover=b.strong*inside*tail*smoothstep(1.,.45,side);
  let near=exp(-4.*up);
  let light=.5+.42*exp(-2.4*up)+.08*exp(-30.*up)*(1.-side*side)
    +(.1+.2*near)*p.relief+(.24+.36*near)*p.knots+.2*near*(points.y-.5)+(1.-near)*(.4*(p.streak.z-.5)+b.heft);
  s.shade*=dark;
  s.light=mix(s.light*dark,light,cover);
  s.cover+=cover*(1.-s.cover);
  return s;
}
// Lay the river's own surges of one size over the water, oldest first. Size is
// their spacing in release phase, lanes per metre, points per metre and depth
// in spacings. Share is how many of them come.
fn surgeLayer(under:Surge,p:SurgePoint,size:vec4f,seed:f32,least:f32,share:f32)->Surge{
  var s=under;
  let grow=g.surgeForm.x;
  let across=p.torn*(size.y/grow)+seed;
  let first=floor(p.release/size.x);
  let local=p.release-first*size.x;
  // Large ones hang and trail across more of their neighbours.
  for(var i=i32(ceil(4.*max(1.,grow)));i>=-1;i--){
    // Two sets of lanes overlap by half and take turns, so that each front
    // covers its neighbours. A lane holds one surge every other turn.
    let turn=2.*first+f32(i);
    let odd=fract(.5*turn);
    let lane=floor(across+odd);
    let cell=vec2f(2.*lane+4.*odd+seed+37.*floor(turn/512.),turn);
    let own=textureLoad(grain,vec2i(cell)&vec2i(511),0);
    let more=fract(own*vec4f(17.3,31.7,53.1,11.9));
    // Each gathers at a height of its own, heavy ones first.
    let mass=.5*own.z+p.heavy;
    let start=.31+.45*more.y-.25*mass;
    let rare=.85*fract(dot(own,vec4f(7.1,3.7,9.3,5.9)));
    let strong=smoothstep(least,least+.24,mass)*smoothstep(start,start+.3,p.age)*smoothstep(rare,rare+.15,share);
    if(strong<=0.){continue;}
    // The tip hangs off centre, so one side is steeper than the other.
    let wide=.3+.2*own.x;
    let lean=.9*more.w-.45;
    let offset=across+odd-lane-.5-(.5-wide)*(2.*own.y-1.)-lean*wide;
    let side=abs(offset)/(wide*select(1.+lean,1.-lean,offset>0.));
    if(side>=1.){continue;}
    s=surgeOver(s,p,SurgeBody(side,.5*(f32(i)+own.w)+.6,local,size.x,size.w*grow,size.z,strong,4.*turn+seed,more.xyz,0.),grow);
  }
  return s;
}
// Lay the surges sent by hand on top. Each is one broad mass that is whole
// from the lip on.
fn surgeSent(under:Surge,p:SurgePoint)->Surge{
  var s=under;
  for(var i=0;i<8;i++){
    let sent=g.surgeSent[i];
    if(sent.z<=0.){break;}
    let own=surgeTear(vec2f(sent.w,91.));
    let lean=.5*own.x-.25;
    let offset=(p.torn-BRINK.x-1.7*g.cascade.y*sent.x)/(1.15*sent.z)-lean;
    let side=abs(offset)/select(1.+lean,1.-lean,offset>0.);
    if(side>=1.){continue;}
    const unit=.2;
    s=surgeOver(s,p,SurgeBody(side,sent.y/unit+.4,p.age,unit,.68*sent.z,13.,smoothstep(0.,.08,p.age),sent.w,own.yzw,.16),1.35*sent.z);
  }
  return s;
}
// Metres along the lip, release phase, age in flights, pixel in metres and
// the amount of surges.
fn surgeWater(track:f32,release:f32,age:f32,pixel:f32,amount:f32)->Surge{
  let share=surgeShare(amount,age);
  if(share<=0.&&g.surgeSent[0].z<=0.){return Surge(0.,1.,1.);}
  let wander=realGrain(vec2f(3.1*track+5.,14.*release+3.))-.5;
  let barb=surgeTear(vec2f(9.*track+5.,85.*release+3.))-.5;
  let x=track+.12*wander.x*age;
  // Lumps of foam in two sizes, and the same a little nearer the light.
  let lump=vec2f(29.*x+3.,58.*release+9.);
  let light=lump+vec2f(.35*sign(g.sun.x),-.5);
  let fray=realGrain(2.7*lump+4.);
  let foam=mix(realGrain(lump),fray,vec4f(.45,.45,.5,.5));
  let relief=foam.x-mix(realGrain(light).x,realGrain(2.7*mix(lump,light,.6)+4.).x,.45);
  let streak=.6*realGrain(vec2f(24.*x+3.,5.*release+7.))+.4*realGrain(vec2f(57.*x+3.,14.*release+37.));
  // Surges keep to the heavy columns and come in bursts. Even the heaviest
  // water leaves room between them.
  let column=realColumn(track,release,realDrift(track,release)).x;
  let burst=realGrain(vec2f(1.1*track+51.,3.1*release+13.)).x;
  let small=max(pixel/(9.*max(.1,age)),.0004);
  let crumb=surgeTear(vec2f(74.*x+5.,190.*release+3.)).xy-.5;
  let knots=surgeKnots(x,release,.5*crumb.x,vec2f(8.,34.),small,3.)
    +.7*surgeKnots(x,release,.7*crumb.y,vec2f(19.,71.),small,71.)+.25*(crumb.x+crumb.y);
  let p=SurgePoint(x,x+(.05*barb.x+.04*(foam.w-.5))*age,
    release+.03*wander.y+.006*barb.y+.017*(foam.z-.5),age,
    max(pixel/(9.*max(.1,age)),.0015),
    min(.4,.45*sat(.5+2.2*column)+.6*burst-.19),relief,knots,.011*crumb.x,streak.xyz);
  var s=Surge(0.,.6,1.);
  // The water that makes a surge. A higher slider needs less of it. Too many
  // small ones would look like scales.
  let least=mix(.66,.45,amount);
  for(var k=0.;k<3.;k+=1.){
    let more=g.surgeForm.y-k;
    if(more<=0.||share<=0.){break;}
    s=surgeLayer(s,p,vec4f(.06,2.6,23.,.65),41.+113.*k,least+.1,more);
    s=surgeLayer(s,p,vec4f(.14,.95,15.,.85),7.+113.*k,least,more);
  }
  // Between surges the falls run thinner than before.
  return surgeSent(Surge(share*s.cover,s.light,mix(1.,.85*s.shade,share)),p);
}

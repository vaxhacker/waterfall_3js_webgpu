// The bank of fog that falls turn to when they boil in mid-air. It starts as a
// skirt around the tearing sheet, flares out to a thick bank at the height where
// the last water goes, and hangs in rags below.
//
// Only falls that boil compile this file, after mist.wgsl. The bank goes through
// the same grids as the mist of the landing, and both can be there at once. It
// wraps functions of that file, which are called mistOwn… here.

struct BoilBank {
  start:vec3f,  // middle of the sheet where it starts to boil
  wide:f32,     // half its width where the last of it goes
  gone:vec3f,   // middle of the sheet there
  reach:f32,    // how far the fog billows out, in metres
  axis:vec2f,   // along the sheet
  dense:f32,    // light it takes out in each metre
  wind:f32,     // speed of the air that carries it off
}
struct MistField { low:vec3f, high:vec3f, plume:MistPlume, feeds:array<vec4f,4>, lanes:array<vec4f,4>, rows:array<MistRow,9>, bank:BoilBank }

// The river that made fog of this age, as a root with 1 for ordinary falls.
fn boilFed(age:f32)->f32{
  let feed=g.boilFeed;
  var q=mix(feed.x,feed.y,sat((age-.75)/1.75));
  q=mix(q,feed.z,sat((age-2.5)/2.75));
  q=mix(q,feed.w,sat((age-5.25)/4.));
  return sqrt(max(0.,q)/10.5);
}
fn boilPlace()->BoilBank{
  // The bank keeps its size until the fog of a stopped river has gone.
  let most=max(max(boilFed(0.),boilFed(2.5)),max(boilFed(5.25),boilFed(9.25)));
  let flow=max(.05,most);
  let l=mistRelease(0u,-.5,g.boil.z,flow);
  let r=mistRelease(0u,.5,g.boil.z,flow);
  let chord=r.xz-l.xz;
  var b:BoilBank;
  b.start=mistRelease(0u,0.,g.boil.y,flow);
  b.gone=.5*(l+r);
  b.wide=max(.1,.5*length(chord));
  b.axis=chord/max(.1,length(chord));
  b.reach=1.75*g.boil.w*pow(flow,.55)*mix(.55,1.,g.boil.x);
  b.dense=6.5*g.boil.x*min(1.25,sqrt(flow))/sqrt(max(.4,g.boil.w));
  b.wind=g.physics.y;
  return b;
}
@compute @workgroup_size(1)
fn mistPlace(){
  mistOwnPlace();
  let b=boilPlace();
  mistField.bank=b;
  let side=1.35*b.reach;
  let ends=abs(b.axis)*b.wide;
  let drift=1.6*b.wind;
  let low=min(b.start,b.gone)-vec3f(ends.x+side,1.25*b.reach+.3,ends.y+side)+vec3f(min(0.,drift),0.,0.);
  let high=vec3f(b.gone.x,b.start.y,b.gone.z)+vec3f(ends.x+side,.35*b.reach+.2,ends.y+side)+vec3f(max(0.,drift),0.,0.);
  // Without any mist from the landing the whole grid serves the bank.
  let landed=mistStrength()*(g.realLand.z+g.realLand.w)*mistMost(mistField.plume.life);
  if(landed<=.0001){mistField.low=low; mistField.high=high;}
  else{mistField.low=min(mistField.low,low); mistField.high=max(mistField.high,high);}
}

// Where a point lies in the bank. x: 1 in its middle, 0 at its edge and less outside,
// y: 0 where the water starts to boil, 1 where it ends and more below, z: seconds that
// the fog has taken to get here, w: metres in front of the sheet.
fn boilAt(p:vec3f)->vec4f{
  let b=mistField.bank;
  let drop=max(.2,b.start.y-b.gone.y);
  let v=(b.start.y-p.y)/drop;
  // The sheet falls faster and faster while it moves out at one speed.
  let flight=(sqrt(sat(1.-p.y/MIST_DROP))-g.boil.y)/max(.02,g.boil.z-g.boil.y);
  let middle=mix(b.start.xz,b.gone.xz,clamp(flight,-.2,1.1));
  let below=max(0.,b.gone.y-p.y);
  let skirt=.1+.9*pow(smoothstep(-.06,1.02,v),1.25);
  let under=below/(.72*b.reach);
  let girth=b.reach*skirt*sqrt(max(0.,1.-under*under));
  var q=p.xz-middle;
  // Fog farther out has been in the wind for longer.
  let front=vec2f(-b.axis.y,b.axis.x);
  let far=length(q)/b.reach;
  q.x-=b.wind*.55*min(2.6,far*far);
  let across=max(0.,abs(dot(q,b.axis))-.8*b.wide);
  let ahead=dot(q,front);
  let away=length(vec2f(across/1.3,ahead*select(1.5,1.12,ahead>0.)));
  let inside=(girth-away)/b.reach-.55*max(0.,under-1.);
  let age=.4+3.4*pow(away/b.reach,1.4)+1.5*under;
  return vec4f(inside,v,age,ahead);
}
// The fog rolls: down with the water, out at the bottom and up again at its rim.
fn boilDrift(p:vec3f,at:vec4f)->vec3f{
  let b=mistField.bank;
  let front=vec2f(-b.axis.y,b.axis.x);
  let q=p.xz-b.gone.xz;
  let side=clamp(dot(q,b.axis)/(b.wide+.5*b.reach),-1.4,1.4);
  let near=sat(at.x);
  let out=b.axis*(1.05*side)+front*clamp(at.w/b.reach,-.2,1.)*.95;
  return vec3f(out.x+.55*b.wind*(1.-near),mix(.42,-1.15,near*near),out.y);
}
fn boilBillow(p:vec3f,v:vec3f)->vec2f{
  let big=mistEddy(p,v,vec3f(.3,.34,.3));
  let small=mistEddy(p+.35*(big.zww-.5),v,vec3f(.86,.8,.86));
  // Rounded heads that push out, with curls between them.
  return vec2f(.66*big.x+.34*small.x,.5*small.y+.3*small.x+.2*big.y);
}
// Water in the air of the bank, 1 in its thick parts.
fn boilThick(p:vec3f,at:vec4f)->f32{
  if(at.x<-.75||at.y<-.35){return 0.;}
  let billow=boilBillow(p,boilDrift(p,at));
  let below=smoothstep(1.,1.6,at.y);
  // The underside dissolves into rags, the top is made of firm heads.
  let push=1.25*(billow.x-.5)+mix(.35,.75,below)*(billow.y-.5);
  let body=smoothstep(0.,mix(.2,.5,below),at.x+push);
  let core=.35+.65*smoothstep(-.1,.45,at.x);
  let haze=.045*smoothstep(-.6,.25,at.x);
  // Around the upper sheet it is still thin enough to see the threads.
  let made=smoothstep(-.12,.95,at.y);
  return (body*core*mix(1.,.6,below)+haze)*made;
}
fn mistLands()->bool{return mistField.plume.dense+mistField.plume.thin>0.;}
var<private> boilHere:f32; // the share of the mist at a point that comes from the bank

fn mistAir(p:vec3f,burst:f32)->f32{
  var own=0.;
  if(mistLands()){own=mistOwnAir(p,burst);}
  let at=boilAt(p);
  let bank=mistField.bank.dense*boilThick(p,at)*smoothstep(.03,.4,boilFed(at.z));
  boilHere=bank/max(.0001,own+bank);
  return own+bank;
}
fn mistShadow(p:vec3f,d:vec3f,steps:i32,first:f32)->f32{
  var sum=0.;
  if(mistLands()){sum=mistOwnShadow(p,d,steps,first);}
  let b=mistField.bank;
  var t=0.;
  var h=first;
  for(var i=0;i<steps;i++){
    let at=boilAt(p+d*(t+.5*h));
    sum+=h*b.dense*.62*smoothstep(-.1,.5,at.x)*smoothstep(-.12,.95,at.y);
    t+=h;
    h*=1.7;
  }
  return sum;
}
fn mistRadiance(p:vec3f,sun:f32,above:f32,visible:f32,thick:f32,scatter:vec2f)->vec3f{
  let share=boilHere;
  if(share<.01){return mistOwnRadiance(p,sun,above,visible,thick,scatter);}
  // The slow block holds the shade of the whole bank. Three looks into the
  // billows add that of each head on its neighbors, which gives them form.
  let dense=mistField.bank.dense;
  let toward=g.sun.xyz;
  let a=p+.15*toward;
  let b=p+.42*toward;
  let c=p+vec3f(0.,.24,0.);
  let heads=dense*(.26*boilThick(a,boilAt(a))+.34*boilThick(b,boilAt(b)));
  let roof=dense*.34*boilThick(c,boilAt(c));
  let depth=.3*sun+heads;
  let glare=mix(paleLight(lightColor()),lightColor(),.6);
  let direct=.25*exp(-.95*depth)+.075*exp(-.2*depth);
  // Toward the sun the thin rim lights up.
  let rim=.9*scatter.x*exp(-1.2*depth);
  let sky=mix(paleLight(skyTint()),skyTint(),.5);
  let open=.2+.5*exp(-.5*roof-.16*above);
  let pigment=pouredTint();
  let hint=mix(vec3f(1.),pigment/max(.05,max(pigment.r,max(pigment.g,pigment.b))),.12);
  let bank=hint*(glare*visible*(direct+rim)+sky*open);
  if(share>.99){return bank;}
  return mix(mistOwnRadiance(p,sun,above,visible,thick,scatter),bank,share);
}

// The grid is too coarse for the finest curls. Find where this ray enters the bank
// and tear its edge there with fog of that place, which moves with the rest.
@fragment fn boilLayerFS(q:MistQuad)->ZonePixel{
  let dir=mistRay(q.uv);
  let w=mistBehind(q.pos.xy,dir);
  let v=mistBefore(q.uv,w,q.rect,q.span);
  if(v.a>.9994){discard;}
  let ray=dir*vec3f(1.,1.-2.*g.detail.z,1.);
  let eye=scenePoint(g.eye.xyz);
  let at=(q.uv-q.rect.xy)/q.rect.zw;
  let end=sat(log(max(1.,w/q.span.x))/log(q.span.y));
  let half=mix(1.,v.a,.45);
  var a=0.;
  var b=end;
  for(var i=0;i<5;i++){
    let m=.5*(a+b);
    if(textureSampleLevel(mistVolume,linear,vec3f(clamp(at,vec2f(.004),vec2f(.996)),m),0.).a>half){a=m;}else{b=m;}
  }
  let p=eye+ray*mistSlice(.5*(a+b),q.span);
  let b0=mistPlaced.bank;
  let drift=vec3f(.55*b0.wind,-.25,0.)+vec3f(b0.axis.x,0.,b0.axis.y)*.8*clamp(dot(p.xz-b0.gone.xz,b0.axis)/(b0.wide+b0.reach),-1.,1.);
  let fine=mistEddy(p,drift,vec3f(1.5,1.3,1.5));
  let finer=mistEddy(p+.12*(fine.zww-.5),drift,vec3f(3.7,3.2,3.7));
  let curl=.45*(fine.y-.5)+.2*(fine.x-.5)+.35*(finer.y-.5);
  let depth=-log(max(.0005,v.a));
  // Thin edges tear, and thick fog only shows the curls on its face.
  let thin=exp(-.55*depth);
  let drawn=depth*exp((.8+2.6*thin)*curl);
  let cover=1.-exp(-drawn);
  return gradeSample(vec4f(v.rgb/(1.-v.a)*(1.+.5*curl*(1.-thin)),cover),Z_SPRAY,g.eye.y+dir.y*w,1.,1.,q.pos.xy);
}

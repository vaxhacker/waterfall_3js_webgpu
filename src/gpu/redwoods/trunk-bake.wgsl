// Layer 0 is one tile of bark: height, its two slopes, and how fresh the wood
// is that shows, 0 weathered gray to 1 cinnamon. Layer 1 is the fibre of a hand's
// breadth of it: height, slopes, and the loose hairs.
// These match RED_TILE, RED_DEPTH, RED_SLOPE and RED_FIBER in trunk.wgsl.
const BAKE_TILE=vec2f(2.4,4.8);
const BAKE_DEPTH=.15;
const BAKE_SLOPE=6.;
const BAKE_FIBER=vec2f(.40,.80);
const BAKE_FIBER_DEPTH=.004;

struct BakePlates { top:f32, own:f32 }
// Flat straps that lie over each other like torn shingles, each at its own
// level, a little tilted, with a frayed end. top is the level that shows, own a
// random number of the strap it belongs to.
fn bakePlates(uv:vec2f,cells:vec2i,fray:f32,salt:u32)->BakePlates{
  let q=uv*vec2f(cells);
  let c=vec2i(floor(q));
  var best=BakePlates(.10,.5);
  for(var y=-1;y<=1;y++){for(var x=-1;x<=1;x++){
    let at=c+vec2i(x,y);
    let a=bakeCell(at,cells,salt);
    let b=bakeCell(at,cells,salt+1u);
    let e=bakeCell(at,cells,salt+2u);
    var d=q-vec2f(at)-a.xy;
    d.x+=.55*(e.x-.5)*d.y; // no two run quite the same way
    let long=mix(.42,.96,b.x);
    // Each fibre of the end tears off at its own length.
    let end=abs(d.y)/long+fray*(bakeNoise(uv+vec2f(0.,a.z),vec2i(cells.x*7,cells.y),salt+3u)-.5);
    let wide=mix(.34,.92,b.y*b.y)*sqrt(max(0.,1.-end*end*end));
    let side=(wide-abs(d.x))/max(.05,wide);
    if(end>=1.||side<=0.){continue;}
    let level=.18+.82*a.z+.22*(e.y-.5)*d.x/wide+.20*(e.z-.35)*d.y/long;
    // Worn round at the long edges, cut sharp at the ends.
    let top=level*mix(.60,1.,smoothstep(0.,.30,side))*smoothstep(1.,.93,end);
    if(top>best.top){best=BakePlates(top,b.z);}
  }}
  return best;
}
// The grain that everything follows.
fn bakeGrain(uv:vec2f)->vec2f{
  return vec2f(uv.x+.022*(bakeNoise(uv,vec2i(3,4),61u)-.5)+.008*(bakeNoise(uv,vec2i(8,7),62u)-.5)+.0016*(bakeNoise(uv,vec2i(24,30),63u)-.5),uv.y);
}
fn bakeStrapBark(at:vec2f)->vec2f{
  let uv=bakeGrain(at);
  let broad=bakeStripes(uv,mix(11.,8.,SEQUOIA),vec2i(7,3),1.0,1u);
  let count=mix(11.,8.,SEQUOIA);
  // Metres from the middle of the furrow. Its edges follow the torn straps.
  let torn=.55*(bakeNoise(uv,vec2i(56,26),64u)-.5)+.45*(bakeNoise(uv,vec2i(150,34),65u)-.5);
  let far=bakeRidge(broad)*.5*BAKE_TILE.x/count+mix(.022,.016,SEQUOIA)*torn;
  let sure=smoothstep(.01,.14,broad.y); // where two ridges join there is no furrow
  let gape=bakeNoise(uv,vec2i(9,3),66u);
  let gap=mix(mix(.003,.006,SEQUOIA),mix(.026,.044,SEQUOIA),smoothstep(.05,.80,gape));
  let steep=mix(.026,.075,SEQUOIA)*(.6+.9*bakeNoise(uv,vec2i(14,12),67u));
  let wall=mix(1.,smoothstep(gap,gap+steep,far),sure);
  let deep=mix(.42,1.,smoothstep(.15,.75,bakeNoise(uv,vec2i(6,4),68u)));

  // Three sizes of strap, from a hand's breadth down to a finger's.
  let big=bakePlates(uv,vec2i(24,5),.5,100u);
  let mid=bakePlates(uv,vec2i(54,9),.6,110u);
  let small=bakePlates(uv+vec2f(.004*big.own,0.),vec2i(118,17),.7,120u);
  let straps=mix(.46*big.top+.34*mid.top+.20*small.top,.30*big.top+.36*mid.top+.34*small.top,SEQUOIA);
  // Checks that split a ridge without parting it.
  let split=bakeStripes(uv,34.,vec2i(19,8),1.3,40u);
  let check=(1.-smoothstep(.02,.22,bakeRidge(split)))*smoothstep(.45,.75,bakeNoise(uv,vec2i(12,7),69u))*smoothstep(.1,.3,split.y);

  let fibre=.6*bakeNoise(uv,vec2i(300,18),70u)+.4*bakeNoise(uv,vec2i(620,40),71u);
  let round=1.-pow(1.-saturate(far/(.5*BAKE_TILE.x/count)),2.);
  var h=1.-deep*mix(.70,.74,SEQUOIA);
  h=mix(h,.70+mix(.02,.16,SEQUOIA)*(round-.5),wall);
  h+=(straps-.42)*mix(.44,.26,SEQUOIA)*mix(.35,1.,wall);
  h-=.13*check*wall;
  h+=.030*(fibre-.5);

  // What stands out longest is gray. Where a strap came away, the wood is fresh.
  let bare=1.-smoothstep(.22,.62,straps);
  let patches=bakeNoise(uv,vec2i(7,2),72u);
  var fresh=.12+.62*bare+.42*(1.-wall)+.40*(big.own-.5)+.22*(mid.own-.5)+.42*(patches-.5)+.30*check+.24*(fibre-.5);
  return vec2f(h,fresh);
}

// Fibres as they part and close again, then the hairs that have come loose.
fn bakeFibre(uv:vec2f)->vec2f{
  var p=uv;
  p.x+=.022*(bakeNoise(uv,vec2i(5,4),201u)-.5)+.007*(bakeNoise(uv,vec2i(17,13),202u)-.5);
  let strand=bakeRidge(bakeStripes(p,64.,vec2i(26,7),1.5,210u));
  let fine=bakeRidge(bakeStripes(p,170.,vec2i(70,15),1.5,230u));
  let slab=bakePlates(p,vec2i(30,6),.9,240u);
  let hair=.5*bakeNoise(p,vec2i(300,22),203u)+.5*bakeNoise(p,vec2i(520,44),204u);
  var h=.36*slab.top+.24*smoothstep(0.,.7,strand)+.20*smoothstep(0.,.8,fine)+.20*hair;
  var loose=0.;
  for(var k=0u;k<2u;k++){
    let cells=select(vec2i(13,17),vec2i(21,25),k==1u);
    let q=uv*vec2f(cells);
    let c=vec2i(floor(q));
    for(var y=-1;y<=1;y++){for(var x=-1;x<=1;x++){
      let at=c+vec2i(x,y);
      let a=bakeCell(at,cells,250u+4u*k);
      let b=bakeCell(at,cells,251u+4u*k);
      if(b.z>.62){continue;}
      // In metres from the middle of a bent hair.
      let d=(q-vec2f(at)-a.xy)/vec2f(cells)*BAKE_FIBER;
      let turn=(a.z-.5)*2.6;
      let e=vec2f(d.x*cos(turn)+d.y*sin(turn),d.y*cos(turn)-d.x*sin(turn));
      let long=mix(.008,.022,b.x);
      let bend=(b.y-.5)*42.;
      let off=abs(e.x-bend*(e.y*e.y-.3*long*long));
      let thick=.00034*(1.1-abs(e.y)/long);
      loose=max(loose,(1.-smoothstep(thick,thick+.00042,off))*step(abs(e.y),long));
    }}
  }
  return vec2f(h,loose);
}

@compute @workgroup_size(8,8)
fn bakeBarkRough(@builtin(global_invocation_id) id:vec3u){
  let size=textureDimensions(bakeScratch);
  if(any(id.xy>=size)){return;}
  let uv=(vec2f(id.xy)+.5)/vec2f(size);
  let made=select(bakeStrapBark(uv),bakeFibre(uv),id.z==1u);
  textureStore(bakeScratch,id.xy,id.z,vec4f(made,0.,1.));
}
@compute @workgroup_size(8,8)
fn bakeBark(@builtin(global_invocation_id) id:vec3u){
  let size=vec2i(textureDimensions(bakeFrom));
  let p=vec2i(id.xy);
  let k=id.z;
  if(any(p>=size)){return;}
  let at=p+size;
  let here=textureLoad(bakeFrom,p,k,0).xy;
  let dx=textureLoad(bakeFrom,(at+vec2i(1,0))%size,k,0).x-textureLoad(bakeFrom,(at-vec2i(1,0))%size,k,0).x;
  let dy=textureLoad(bakeFrom,(at+vec2i(0,1))%size,k,0).x-textureLoad(bakeFrom,(at-vec2i(0,1))%size,k,0).x;
  let tile=select(BAKE_TILE,BAKE_FIBER,k==1u);
  let slope=vec2f(dx,dy)*select(BAKE_DEPTH,BAKE_FIBER_DEPTH,k==1u)*vec2f(size)/(2.*tile);
  textureStore(bakeTo,p,k,vec4f(here.x,.5+slope/BAKE_SLOPE,here.y));
}

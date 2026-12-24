// Layers 0 and 1 are two kinds of bark: broad ridges between deep crossing
// furrows, and thin straps that peel. Each holds height, its two slopes, and how
// fresh the wood is that shows, 0 weathered gray to 1 rust. Layer 2 is the fibre
// of a hand's breadth of it: height, slopes, and the loose hairs.
// These match RED_TILE, RED_DEPTH, RED_SLOPE and RED_FIBER in trunk.wgsl.
const BAKE_TILE=vec2f(2.4,4.8);
const BAKE_DEPTH=.20;
const BAKE_SLOPE=6.;
const BAKE_FIBER=vec2f(.40,.80);
const BAKE_FIBER_DEPTH=.004;

// Stripes that wander, split and join, as bakeStripes, along any line that
// closes on the tile: `way` counts the stripes around and up.
fn bakeFurrows(uv:vec2f,way:vec2f,cells:vec2i,wild:f32,loose:f32,salt:u32)->vec2f{
  let q=uv*vec2f(cells);
  let c=vec2i(floor(q));
  var sum=vec2f(0.);
  for(var y=-1;y<=1;y++){for(var x=-1;x<=1;x++){
    for(var k=0u;k<2u;k++){
      let at=c+vec2i(x,y);
      let a=bakeCell(at,cells,salt+7u*k);
      let b=bakeCell(at,cells,salt+7u*k+3u);
      let d=q-vec2f(at)-a.xy;
      let w=max(0.,1.-dot(d*d,vec2f(1.)));
      if(w<=0.){continue;}
      let step=d/vec2f(cells);
      let beat=dot(way,step)*(1.+wild*(b.x-.5))+abs(way.x)*.42*(b.y-.5)*step.y;
      let phase=2.*PI*(dot(way,uv-step)+beat+loose*(a.z-.5));
      sum+=w*w*(.6+.8*b.z)*vec2f(cos(phase),sin(phase));
    }
  }}
  return vec2f(atan2(sum.y,sum.x)/(2.*PI)+.5,length(sum));
}
// Metres from the middle of the nearest furrow, and how sure there is one.
fn bakeAway(uv:vec2f,way:vec2f,cells:vec2i,wild:f32,salt:u32)->vec2f{
  let s=bakeFurrows(uv,way,cells,wild,1.2,salt);
  return vec2f(bakeRidge(s)*.5*BAKE_TILE.x/way.x,smoothstep(.03,.28,s.y));
}
// Noise drawn out along the grain, from a hand's breadth down to a finger's.
fn bakeGrained(uv:vec2f,n:vec2i,salt:u32)->f32{
  return .46*bakeNoise(uv,n,salt)+.27*bakeNoise(uv,n*2+vec2i(1,0),salt+1u)+.17*bakeNoise(uv,n*vec2i(5,4),salt+2u)+.10*bakeNoise(uv,n*vec2i(11,7),salt+3u);
}
struct BakeLayers { h:f32, top:f32, own:f32 }
// Bark is a pile of thin sheets, and weather tears them off one by one. `left` is
// how much is left of the pile here, 0 to 1. Each sheet ends at a torn edge of its
// own, so the pile goes down in steps. top is the sheet that shows, own a slow
// random number of that sheet.
fn bakeSheets(uv:vec2f,left:f32,count:u32,fray:f32,tears:vec2i,salt:u32)->BakeLayers{
  var s=BakeLayers(0.,0.,bakeNoise(uv,vec2i(5,3),salt+99u));
  var total=0.;
  for(var i=0u;i<count;i++){
    let id=salt+11u*i;
    let dice=bakeDice(vec3u(i,salt,5u));
    let thick=.35+1.3*dice.x*dice.x;
    total+=thick;
    let at=(f32(i)+.25+.5*dice.y)/f32(count);
    // The large bites, then the fibres of the edge that tore at different lengths.
    let torn=fray*(bakeNoise(uv,tears,id)-.5)+.45*fray*(bakeNoise(uv,tears*vec2i(4,2),id+1u)-.5)+.22*fray*(bakeNoise(uv,tears*vec2i(11,3),id+2u)-.5);
    let over=left+torn-at;
    if(over<=0.){continue;}
    // The sheet lifts along its edge here and there.
    let lip=.5*smoothstep(.4,.8,bakeNoise(uv,vec2i(13,9),id+3u))*exp(-over*26.);
    s.h+=thick*(smoothstep(0.,.018,over)+lip);
    s.top=f32(i+1u)/f32(count);
    s.own=bakeNoise(uv,vec2i(6,3),id+4u);
  }
  s.h/=total;
  return s;
}
// The grain that everything follows.
fn bakeGrain(uv:vec2f)->vec2f{
  return vec2f(uv.x+.030*(bakeNoise(uv,vec2i(3,3),61u)-.5)+.011*(bakeNoise(uv,vec2i(7,7),62u)-.5)+.0022*(bakeNoise(uv,vec2i(22,26),63u)-.5),uv.y);
}
// Giant sequoias have no straps. Their bark is a deep soft felt in broad round
// ridges, with long furrows that part and meet, and small scales that crumble off.
fn bakeFelt(at:vec2f,thin:f32)->vec2f{
  let salt=500u+u32(thin)*1000u;
  let uv=bakeGrain(at+vec2f(.37,.21)*thin);
  let a=bakeAway(uv,mix(vec2f(5.,0.),vec2f(8.,1.),thin),vec2i(4,2),1.0,salt+1u);
  let b=bakeAway(uv,mix(vec2f(3.,-1.),vec2f(5.,-1.),thin),vec2i(3,2),1.0,salt+21u);
  let rag=.6*(bakeNoise(uv,vec2i(26,14),salt+64u)-.5)+.4*(bakeNoise(uv,vec2i(80,44),salt+65u)-.5);
  let gapA=mix(-.03,.030,smoothstep(.15,.90,bakeNoise(uv,vec2i(6,2),salt+66u)));
  let gapB=mix(-.05,.026,smoothstep(.15,.95,bakeNoise(uv,vec2i(5,3),salt+67u)));
  let off=min(a.x-gapA+.14*(1.-a.y),b.x-gapB+.14*(1.-b.y))+.030*rag;
  // From a narrow bottom straight up a long round shoulder.
  let rise=saturate(off/mix(.13,.24,bakeNoise(uv,vec2i(7,3),salt+68u)));
  let round=sqrt(saturate(1.-(1.-rise)*(1.-rise)));
  let deep=mix(.45,1.,smoothstep(.2,.75,bakeNoise(uv,vec2i(5,2),salt+69u)));
  // Shallow wrinkles on the ridges.
  let low=bakeFurrows(uv,vec2f(23.,1.),vec2i(13,6),1.4,1.3,salt+40u);
  let wrinkle=mix(1.,smoothstep(0.,.75,bakeRidge(low)),smoothstep(.05,.3,low.y)*smoothstep(.25,.65,bakeNoise(uv,vec2i(11,5),salt+41u)));
  // Scales a finger long, and the felt itself.
  let left=.55+.9*(bakeGrained(uv,vec2i(38,17),salt+70u)-.5);
  let scales=bakeSheets(uv,saturate(left),5u,.55,vec2i(52,24),salt+200u);
  let felt=.40*bakeNoise(uv,vec2i(150,130),72u)+.34*bakeNoise(uv,vec2i(330,300),73u)+.26*bakeNoise(uv,vec2i(640,620),74u);
  let fibre=.5*bakeNoise(uv,vec2i(210,26),75u)+.5*bakeNoise(uv,vec2i(480,60),76u);
  var h=mix(1.-.92*deep,.80,round);
  h+=.10*(wrinkle-.7)*round+.13*(scales.h-.5)+.085*(felt-.5)+.045*(fibre-.5);
  let patches=smoothstep(.30,.80,bakeNoise(uv,vec2i(3,2),salt+75u));
  let fresh=.46-.30*round*scales.top+.30*(1.-rise)+.30*(patches-.5)+.38*(felt-.5)+.24*(fibre-.5)+.20*(scales.own-.5);
  return vec2f(h,fresh);
}
// thin is 0 for the broad ridges and 1 for the peeling straps.
fn bakeStrapBark(at:vec2f,thin:f32)->vec2f{
  let salt=u32(thin)*1000u;
  let uv=bakeGrain(at+vec2f(.37,.21)*thin);
  // Two sets of furrows that lean against each other. Where they cross, a ridge
  // ends in a point and the next begins.
  let wayA=mix(vec2f(8.,1.),vec2f(13.,2.),thin);
  let wayB=mix(vec2f(6.,-1.),vec2f(9.,-1.),thin);
  let a=bakeAway(uv,wayA,vec2i(5,3),1.2,salt+1u);
  let b=bakeAway(uv,wayB,vec2i(4,3),1.2,salt+21u);
  let torn=.45*(bakeNoise(uv,vec2i(30,13),salt+64u)-.5)+.35*(bakeNoise(uv,vec2i(90,22),salt+65u)-.5)+.20*(bakeNoise(uv,vec2i(260,40),salt+63u)-.5);
  let edge=.036*torn;
  // Some furrows stand a hand wide open, others are a line, others have closed.
  let gapA=mix(-.022,.044*(1.-.45*thin),pow(smoothstep(.15,.95,bakeNoise(uv,vec2i(8,3),salt+66u)),1.4));
  let gapB=mix(-.045,.036*(1.-.45*thin),pow(smoothstep(.22,1.,bakeNoise(uv,vec2i(6,4),salt+67u)),1.2));
  let offA=a.x+edge-gapA+.10*(1.-a.y);
  let offB=b.x+edge-gapB+.10*(1.-b.y);
  let off=min(offA,offB);
  let gap=max(.004,select(gapB,gapA,offA<offB));
  // How far a ridge takes to rise: a wall, or a long shoulder.
  let shoulder=mix(.030,.120,bakeNoise(uv,vec2i(9,5),salt+68u));
  let rise=saturate(off/shoulder);
  let round=1.-(1.-rise)*(1.-rise);
  // The walls come down in torn steps to a narrow bottom.
  let slant=saturate((off+gap)/(gap+.016))+.9*torn;
  let wall=mix(smoothstep(.0,1.,slant),.5*(floor(3.*slant+.5)/3.)+.5*smoothstep(.0,1.,slant),.5);
  let deep=mix(.35,1.,smoothstep(.2,.75,bakeNoise(uv,vec2i(7,3),salt+69u)));

  let slow=bakeGrained(uv,vec2i(9+3*i32(thin),3-i32(thin)),salt+70u);
  let quick=bakeGrained(uv,vec2i(31+12*i32(thin),6-i32(thin)),salt+80u);
  let left=mix(.02,.62,round)+1.10*(slow-.5)+.60*(quick-.5)+.10;
  let pile=bakeSheets(uv,saturate(left),12u,.22,vec2i(22,6)+vec2i(10,1)*i32(thin),salt+200u);

  // Checks that split a ridge without parting it, and the fibres on every face.
  let split=bakeFurrows(uv,vec2f(41.,1.),vec2i(23,9),1.5,1.4,salt+40u);
  let slit=.20*smoothstep(.46,.86,bakeNoise(uv,vec2i(29,9),salt+71u))*smoothstep(.1,.4,split.y);
  let check=(1.-smoothstep(.3*slit,slit+.004,bakeRidge(split)))*smoothstep(.01,.06,slit);
  let fibre=.38*bakeNoise(uv,vec2i(150,13),72u)+.34*bakeNoise(uv,vec2i(330,26),73u)+.28*bakeNoise(uv,vec2i(700,70),74u);
  let crumb=bakeNoise(uv,vec2i(420,700),75u)*bakeNoise(uv,vec2i(90,110),76u);

  var h=1.-.64*deep;
  h=mix(h,mix(.54,mix(.62,.74,thin),round),wall);
  h+=.42*(pile.h-.5)*mix(.45,1.,wall);
  h-=.07*check*wall;
  h+=.062*(fibre-.5)+.020*crumb;

  // The outer sheets have stood in the weather for years. Rust shows where one
  // came off lately, in the furrows, and in whole patches.
  let lately=smoothstep(.48,.74,pile.own);
  let patches=smoothstep(.30,.80,bakeNoise(uv,vec2i(4,2),salt+75u));
  var fresh=.56-.44*pile.top+.44*lately*(1.-.5*pile.top)+.22*(1.-rise)+.30*(patches-.5)+.42*(fibre-.5)+.16*(quick-.5);
  return vec2f(h,fresh);
}

// Fibres as they part and close again, then the hairs that have come loose.
fn bakeFibre(uv:vec2f)->vec2f{
  var p=uv;
  p.x+=.030*(bakeNoise(uv,vec2i(5,4),201u)-.5)+.010*(bakeNoise(uv,vec2i(17,13),202u)-.5);
  let strand=bakeRidge(bakeFurrows(p,vec2f(46.,2.),vec2i(27,9),1.7,1.8,210u));
  let fine=bakeRidge(bakeFurrows(p,vec2f(120.,-3.),vec2i(70,21),1.7,1.8,230u));
  let pile=bakeSheets(p,bakeGrained(p,vec2i(14,5),240u)*1.1-.05,5u,.40,vec2i(34,9),300u);
  let hair=.5*bakeNoise(p,vec2i(300,30),203u)+.5*bakeNoise(p,vec2i(520,60),204u);
  let dust=bakeNoise(uv,vec2i(380,700),205u);
  var h=.50*pile.h+.12*smoothstep(0.,.7,strand)*bakeNoise(uv,vec2i(19,11),206u)*2.+.11*smoothstep(0.,.8,fine)+.17*hair+.10*dust;
  // Felt is matted: its fibres are short and lie every way.
  let mat=.45*bakeNoise(p,vec2i(74,110),207u)+.33*bakeNoise(p,vec2i(170,250),208u)+.22*bakeNoise(p,vec2i(360,560),209u);
  h=mix(h,.30*h+.80*mat,SEQUOIA);
  var loose=0.;
  for(var k=0u;k<2u;k++){
    let cells=select(vec2i(13,17),vec2i(21,25),k==1u);
    let q=uv*vec2f(cells);
    let c=vec2i(floor(q));
    for(var y=-1;y<=1;y++){for(var x=-1;x<=1;x++){
      let at=c+vec2i(x,y);
      let a=bakeCell(at,cells,250u+4u*k);
      let b=bakeCell(at,cells,251u+4u*k);
      if(b.z>.26){continue;}
      // In metres from the middle of a bent hair.
      let d=(q-vec2f(at)-a.xy)/vec2f(cells)*BAKE_FIBER;
      let turn=(a.z-.5)*2.2;
      let e=vec2f(d.x*cos(turn)+d.y*sin(turn),d.y*cos(turn)-d.x*sin(turn));
      let long=mix(.006,.022,b.x);
      let bend=(b.y-.5)*46.;
      let off=abs(e.x-bend*(e.y*e.y-.3*long*long));
      let thick=.00030*(1.1-abs(e.y)/long);
      loose=max(loose,(1.-smoothstep(thick,thick+.00040,off))*step(abs(e.y),long));
    }}
  }
  return vec2f(h,loose);
}

@compute @workgroup_size(8,8)
fn bakeBarkRough(@builtin(global_invocation_id) id:vec3u){
  let size=textureDimensions(bakeScratch);
  if(any(id.xy>=size)){return;}
  let uv=(vec2f(id.xy)+.5)/vec2f(size);
  var made:vec2f;
  if(id.z<2u){
    if(SEQUOIA==1.){made=bakeFelt(uv,f32(id.z));}else{made=bakeStrapBark(uv,f32(id.z));}
  }else{made=bakeFibre(uv);}
  textureStore(bakeScratch,id.xy,id.z,vec4u(pack2x16float(made)));
}
fn bakeMade(p:vec2i,k:u32)->vec2f{return unpack2x16float(textureLoad(bakeRough,p,k,0).x);}
@compute @workgroup_size(8,8)
fn bakeBark(@builtin(global_invocation_id) id:vec3u){
  let size=vec2i(textureDimensions(bakeRough));
  let p=vec2i(id.xy);
  let k=id.z;
  if(any(p>=size)){return;}
  let at=p+size;
  let here=bakeMade(p,k);
  let dx=bakeMade((at+vec2i(1,0))%size,k).x-bakeMade((at-vec2i(1,0))%size,k).x;
  let dy=bakeMade((at+vec2i(0,1))%size,k).x-bakeMade((at-vec2i(0,1))%size,k).x;
  let tile=select(BAKE_TILE,BAKE_FIBER,k==2u);
  let slope=vec2f(dx,dy)*select(BAKE_DEPTH,BAKE_FIBER_DEPTH,k==2u)*vec2f(size)/(2.*tile);
  textureStore(bakeTo,p,k,vec4f(here.x,.5+slope/BAKE_SLOPE,here.y));
}

// Water with a color of its own. Tannin takes out blue, then green and hardly
// any red, so the color deepens with the metres of clear water that light
// crosses, and bubbles cut that path short. Clay also turns light back, so it
// hides what lies behind it and lightens deep water. The settings are in
// sim/water-stain.ts. Every use asks stained() first: without it nothing changes.

// The falls and the pool of clean water are compiled with this off, so that they
// do not pay for a stain.
override stainedWater:bool=true;
fn stained()->bool{return stainedWater&&g.stainForm.x>0.;}
// A lake is far too big for the stream that falls into it to stain. It keeps
// its own color, seen from above and from below.
fn stainedPool()->bool{return stained()&&!atLake();}
// The pigment of clean water (liquids.ts) for such a lake.
fn poolPigment(poured:vec3f)->vec3f{
  if(!stained()||!atLake()){return poured;}
  return mix(poured,vec3f(.025,.34,.31),g.stainForm.z);
}
// What replaces a color of clean water comes in with the first tenth of a
// slider, g.stainForm.z, so that a scene can fade from one to the other.
// Light left of a view straight through this many metres of it. Clay blurs the
// view long before it stops the light.
fn stainClear(path:f32)->vec3f{return exp(-path*(g.stain.rgb+3.*g.stain.w));}

// Light that a layer turns back and lets through, by the two streams of Kubelka
// and Munk. turned: how often bubbles and clay turn it. taken: what water takes.
struct StainLayer {back:vec3f,through:vec3f}
fn stainLayer(turned:f32,taken:vec3f)->StainLayer{
  let total=turned+taken;
  let rate=min(sqrt(taken*(taken+2.*turned))+.0001,vec3f(20.));
  let slope=tanh(rate)/rate;
  let down=1./(1.+total*slope);
  return StainLayer(turned*slope*down,down/cosh(rate));
}
// White light that returns from water too deep to see the bottom. Even clear
// tea holds a few specks, and even clean water takes out some red.
fn stainDeep()->vec3f{
  let turned=g.stain.w+.05;
  let k=g.stain.rgb+vec3f(.2,.05,.03);
  return turned/(turned+k+sqrt(k*(k+2.*turned)));
}
// Color of deep foam whose bubbles turn light back this often per metre of the
// water between them. Fresh foam has hundreds.
fn stainFroth(bubbles:f32)->vec3f{
  let k=g.stain.rgb/bubbles;
  return 1.+k-sqrt(k*(k+2.));
}
// Foam by how closely its bubbles stand, 0 to 1: churned water with a few
// large ones shows the stain, fresh foam hardly does.
fn stainFoam(close:f32)->vec3f{return stainFroth(18.*exp2(4.*sat(close)));}
// The pigment that a drop shows. It is millimetres thick, far too thin to stain.
fn beadTint(clean:vec3f)->vec3f{
  if(!stained()){return clean;}
  return mix(clean,vec3f(.62,.64,.63),g.stainForm.z);
}
// The shade of a hollow in white water, as bright as the blue-green one of
// clean water but in the color that a few bubbles leave.
fn hollowTint(clean:vec3f)->vec3f{
  if(!stained()){return clean;}
  let hue=stainFroth(14.);
  const LUMA=vec3f(.21,.72,.07);
  return mix(clean,min(vec3f(1.),hue*dot(clean,LUMA)/dot(hue,LUMA)),g.stainForm.z);
}
// Light that comes up from the pool to what hangs over it.
fn poolTint(clean:vec3f)->vec3f{
  if(!stainedPool()){return clean;}
  return mix(clean,stainDeep(),g.stainForm.z);
}
// Foam takes the pale light of the falls once the water is stained. The blue
// of the sky would hide its cream.
fn stainPale(c:vec3f)->vec3f{return mix(c,paleLight(c),.9*g.stainForm.z);}
// Spray torn from the foot is foam and coarse drops, so it is as cream as what
// it comes from. Only the fine mist that rises from it is white.
fn stainSpray(c:vec3f,height:f32)->vec3f{return stainPale(c)*mix(vec3f(1.),stainFoam(1.),exp(-.7*max(0.,height)));}
fn stainMilk(milk:vec3f,close:f32)->vec3f{return stainPale(milk)*stainFoam(close);}
// Light on a level surface that scatters all of it, as white water sees it.
fn stainLight(sun:f32)->vec3f{return .8*paleLight(skyTint())+.09*sun*paleLight(lightColor());}
// The same inside a falling sheet. Light wanders in the water, so the edge of a
// shadow that is sharp on foam is wide in here.
fn stainGlow(sun:f32)->vec3f{return stainLight(mix(sun,.5,.9*g.stainForm.z));}

// The river and the pool. bed: share of the light from the bottom that clean
// water lets through. body: what clean water adds. Return both for this water.
struct StainWater {bed:vec3f,body:vec3f}
fn stainWater(bed:vec3f,body:vec3f,path:f32,sun:f32)->StainWater{
  let keep=mix(1.,.3,g.stainForm.z)/(1.+max(g.stain.r,g.stain.b));
  return StainWater(bed*stainClear(path),body*keep+g.stainForm.z*stainDeep()*stainLight(sun));
}

// Tongues of water that keep clear of air from the lip on. Each has its place
// on the lip, where the bed is smooth. They are broad, and air eats into them
// from the sides until all but the heaviest have turned to cream.
fn stainTongue(x:f32,release:f32,t:f32,fine:f32)->f32{
  let a=realGrain(vec2f(1.5*x+37.,.23*release+11.))-.5;
  let b=realGrain(vec2f(3.9*x+.5*a.y+.3*a.z*t+83.,.55*release+47.))-.5;
  let c=realGrain(vec2f(9.1*x+.7*b.y+.5*b.z*t+9.,2.7*release+71.)).x-.5;
  // Smooth at the lip, and torn into threads where the air gets in.
  let torn=smoothstep(.06,.45,t);
  let lane=.5*a.x+.5*b.x+(.15+.5*torn)*c-.16*clamp(fine,-1.5,1.5)*torn;
  let worn=mix(-.55,.62-.45*g.stainForm.y,smoothstep(0.,.7,pow(t,.65)));
  // At the foot all of it breaks up.
  return smoothstep(-.16,.24,lane-worn-1.2*smoothstep(.7,.95,t));
}
// Color shows where a sheet stops, so let it thin to nothing at its sides and
// end in threads. Return the share of its water that is left, and its cover.
// The water goes first, so that no edge is left to see.
fn stainSide(x:f32,t:f32,fine:f32)->vec2f{
  let at=abs(x)+.022*clamp(fine,-2.,2.);
  let free=g.stainForm.z*smoothstep(0.,.06,t);
  return 1.-free*smoothstep(vec2f(.31,.40),vec2f(.445,.485),vec2f(at));
}
// The falls as a white solid with a stain, in place of the last step of
// whiteWater. gas: its broad thickness of trapped air. strands: the same with
// the threads, which only shade the color. thick: metres of water here. clear:
// from stainTongue. roll: 1 at the lip, where the water still lies on the rock
// and holds few bubbles. t: flight. front, rear: light on its faces. open:
// light from stainLight. Return the light it sends out and the share of the
// view behind that comes through.
struct StainSheet {body:vec3f,clear:vec3f}
fn stainSheet(gas:f32,strands:f32,thick:f32,clear:f32,roll:f32,t:f32,front:vec3f,rear:vec3f,open:vec3f)->StainSheet{
  let turn=roll*g.stainForm.z;
  // It turns the corner at the speed of the river, so it is thickest there, and
  // the streams that stay clear are the heavy ones.
  let water=thick*(1.+1.2*turn+.4*clear*(1.-roll));
  // Bubbles return light over a far shorter way than the softened thickness of
  // the white light says, so its color comes from more of them. They get finer
  // and closer on the way down.
  let loose=(mix(.8,.3,roll)*g.stainForm.z+g.stain.w)*water;
  let body=.5*gas+loose;
  let fine=.5*gas*mix(mix(7.,20.,t),.8,clear)+loose;
  let layer=stainLayer(fine,2.*water*g.stain.rgb);
  let airy=.5*strands+loose;
  let fold=clamp(strands/max(.001,gas),.4,2.5); // a thick fold is darker, a thin one lighter
  let share=airy/(1.+airy);
  let straight=exp(-3.*mix(gas,strands,mix(1.,.4,g.stainForm.z))-loose);
  let back=share*layer.back*(1.+fine)/max(.0001,fine);
  // What leaks through from behind slips between the threads on a short way. In
  // an even mix it would be red wherever a little air meets much water. With
  // little air it goes the length of the folds, which then show.
  let lone=(1.-share)*(1.-share);
  let deep=mix(1.,fold,lone);
  let slip=.6/deep*exp(-(.5+.8*airy+2.5*lone)*water*deep*g.stain.rgb);
  let leak=max(0.,1./(1.+airy)-straight)*mix(layer.through*(1.+fine),slip,g.stainForm.z);
  // Below the lip the surface is too rough to look through. It scrambles what
  // lies behind and shines with the light that went into the water, as the
  // bend does with the light that enters it from above. Under the lip light
  // reaches the rock through the same water.
  let rough=.93*smoothstep(.02,.2,t)*g.stainForm.z*(1.-exp(-12.*water));
  let glow=max(.36*turn,.4*rough*lone/fold)*exp(-(1.5+3.*rough)*water*mix(1.,fold,.8*rough)*g.stain.rgb)*open;
  return StainSheet(back*front+leak*rear+glow,(1.-rough)*straight*exp(-water*(1.+roll)*g.stain.rgb));
}

// The curtain with White water off. Its light is worked out without the depth of
// the water, so the stain goes over it: cream foam with streaks of clear water.
fn stainPlain(color:vec3f,x:f32,release:f32,t:f32,thick:f32)->vec3f{
  let clear=mix(1.-smoothstep(.02,.3,t),1.,stainTongue(x,release,t,0.));
  let hue=mix(stainFroth(22.),stainClear(.35+.6*min(.6,thick)),clear);
  return mix(color,paleLight(color)*hue/(1.+.6*g.stain.w),g.stainForm.z);
}
// The front of a surge over a stained sheet. It is the same water with more air,
// so its torn edge runs through the color of the sheet instead of ending in white.
fn stainFront(pale:vec3f,sheet:vec3f,cover:f32)->vec3f{
  return mix(pale,mix(sheet,pale*stainFoam(.3),smoothstep(.15,.95,cover)),g.stainForm.z);
}
// What stains such a river also makes its foam last. It leaves the foot of the
// falls in rafts that drift off over the dark water, wear away and part.
// at: metres in the plane of the pool. off: metres past the landing. foam: what
// the pool has there. Return its cover with the rafts.
fn stainRafts(at:vec2f,off:f32,foam:f32,pixel:f32)->f32{
  let amount=g.stainForm.z*sat(1.2*g.raft.z)*sat(2.*g.fx.y);
  if(amount<=0.||off<=0.){return foam;}
  let way=vec2f(-g.impactAxis.y,g.impactAxis.x);
  // Slow eddies hold their place in the pool and bend the rafts that pass.
  let eddy=vec2f(noise(at*.45+7.),noise(at.yx*.45+31.))-.5;
  let q=at-.28*g.cascadePhase.x*way+1.7*eddy;
  let form=.53*noise(.42*q)+.29*noise(1.25*q+17.)+.18*noise(3.9*q+5.);
  let away=smoothstep(.3,2.8,off);
  let bar=mix(.32,.53,away)+.12*smoothstep(4.,13.,off);
  let raft=smoothstep(bar-.015,bar+.025+pixel,form);
  let crumbs=.5*smoothstep(bar-.1,bar,form)*smoothstep(.5,.7,noise(9.*q));
  return mix(foam,max(foam*mix(1.,raft,away),max(raft,crumbs)*away),amount);
}

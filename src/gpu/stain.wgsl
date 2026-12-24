// Water with a color of its own. Tannin takes out blue, then green and hardly
// any red, so the color deepens with the metres of clear water that light
// crosses, and bubbles cut that path short. Clay also turns light back, so it
// hides what lies behind it and lightens deep water. The settings are in
// sim/water-stain.ts. Every use asks stained() first: without it nothing changes.

fn stained()->bool{return g.stainForm.x>0.;}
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
// tea holds a few specks.
fn stainDeep()->vec3f{
  let turned=g.stain.w+.05;
  let k=g.stain.rgb;
  return turned/(turned+k+sqrt(k*(k+2.*turned)));
}
// Color of deep foam whose bubbles turn light back this often per metre of the
// water between them. Fresh foam has hundreds.
fn stainFroth(bubbles:f32)->vec3f{
  let k=g.stain.rgb/bubbles;
  return 1.+k-sqrt(k*(k+2.));
}
// Light on a level surface that scatters all of it, as white water sees it.
fn stainLight(sun:f32)->vec3f{return .8*paleLight(skyTint())+.09*sun*paleLight(lightColor());}

// The river and the pool. bed: share of the light from the bottom that clean
// water lets through. body: what clean water adds. Return both for this water.
struct StainWater {bed:vec3f,body:vec3f}
fn stainWater(bed:vec3f,body:vec3f,path:f32,sun:f32)->StainWater{
  let keep=1./(1.+max(g.stain.r,g.stain.b));
  return StainWater(bed*stainClear(path),body*keep+stainDeep()*stainLight(sun));
}

// Tongues of water that keep clear of air from the lip on. Each has its place
// on the lip, where the bed is smooth, and air eats into it on the way down.
fn stainTongue(x:f32,release:f32,t:f32,fine:f32)->f32{
  let a=realGrain(vec2f(1.7*x+37.,.31*release+11.))-.5;
  let b=realGrain(vec2f(4.3*x+.6*a.y+.35*a.z*t+83.,.9*release+47.))-.5;
  let c=realGrain(vec2f(11.*x+.8*b.y+.6*b.z*t+9.,2.1*release+71.)).x-.5;
  let lane=.55*a.x+.42*b.x+.16*c+.03*fine;
  let worn=mix(-.42,.30-.42*g.stainForm.y,smoothstep(0.,1.,pow(t,.6)));
  return smoothstep(-.07,.13,lane-worn);
}
// The falls as a white solid with a stain, in place of the last step of
// whiteWater. gas: its thickness of trapped air. water: metres of it here.
// clear: from stainTongue. front, rear: light on its faces. Return the light it
// sends out and the share of the view behind it that comes through.
struct StainSheet {body:vec3f,clear:vec3f}
fn stainSheet(gas:f32,water:f32,clear:f32,front:vec3f,rear:vec3f)->StainSheet{
  // Bubbles return light over a far shorter way than the softened thickness of
  // the white light says, so its color comes from more of them.
  let loose=(.8+g.stain.w)*water;
  let body=.5*gas+loose;
  let fine=.5*gas*mix(8.,.8,clear)+loose;
  let taken=2.*water*g.stain.rgb;
  let layer=stainLayer(fine,taken);
  let straight=exp(-3.*gas-loose);
  let back=body/(1.+body)*layer.back*(1.+fine)/fine;
  let leak=max(0.,1./(1.+body)-straight)*layer.through*(1.+fine);
  return StainSheet(back*front+leak*rear,straight*exp(-water*g.stain.rgb));
}

// The bark and the leaves of the redwoods, drawn once into two small sets of
// textures. Their mip levels keep both free of noise finer than a pixel.
const RED_TILE=vec2f(2.4,4.8); // metres of bark in one tile, around and up
const RED_DEPTH=.15;           // metres from the ridges to the furrows
const RED_SLOPE=6.;            // the steepest slope the two channels hold is half of this

@group(0) @binding(0) var redRoughIn:texture_2d<f32>;
@group(0) @binding(1) var redRoughOut:texture_storage_2d<rgba16float,write>;
@group(0) @binding(2) var redOut:texture_storage_2d<rgba8unorm,write>;
@group(0) @binding(3) var redLeafOut:texture_storage_2d_array<rgba8unorm,write>;
@group(0) @binding(4) var redFineIn:texture_2d_array<f32>;

fn redDice(v:vec3u)->vec3f{
  var q=v*1664525u+1013904223u;
  q.x+=q.y*q.z; q.y+=q.z*q.x; q.z+=q.x*q.y;
  q^=q>>vec3u(16u);
  q.x+=q.y*q.z; q.y+=q.z*q.x; q.z+=q.x*q.y;
  return vec3f(q>>vec3u(8u))/16777216.;
}
fn redCell(c:vec2i,n:vec2i,salt:u32)->vec3f{
  return redDice(vec3u(vec2u(((c%n)+n)%n),salt));
}
// Smooth noise on a lattice of n cells that closes on itself.
fn redNoise(uv:vec2f,n:vec2i,salt:u32)->f32{
  let q=uv*vec2f(n);
  let c=vec2i(floor(q));
  let f=fract(q);
  let u=f*f*f*(f*(f*6.-15.)+10.);
  let a=mix(redCell(c,n,salt).x,redCell(c+vec2i(1,0),n,salt).x,u.x);
  let b=mix(redCell(c+vec2i(0,1),n,salt).x,redCell(c+vec2i(1,1),n,salt).x,u.x);
  return mix(a,b,u.y);
}
// Upright stripes that wander, split and join. Each cell adds a few wavelets
// that share one rhythm around the trunk but not their exact beat. The angle
// of the sum is the place across a ridge, its length how sure the ridge is.
fn redStripes(uv:vec2f,count:f32,cells:vec2i,loose:f32,salt:u32)->vec2f{
  let q=uv*vec2f(cells);
  let c=vec2i(floor(q));
  var sum=vec2f(0.);
  for(var y=-1;y<=1;y++){for(var x=-1;x<=1;x++){
    for(var k=0u;k<3u;k++){
      let at=c+vec2i(x,y);
      let a=redCell(at,cells,salt+7u*k);
      let b=redCell(at,cells,salt+7u*k+3u);
      let d=q-vec2f(at)-a.xy;
      let w=max(0.,1.-dot(d*d,vec2f(1.)));
      if(w<=0.){continue;}
      let step=d/vec2f(cells);
      let beat=count*(1.+.62*(b.x-.5))*(step.x+.34*(b.y-.5)*step.y);
      let phase=2.*PI*(count*(uv.x-step.x)+beat+loose*(a.z-.5));
      sum+=w*w*(.6+.8*b.z)*vec2f(cos(phase),sin(phase));
    }
  }}
  return vec2f(atan2(sum.y,sum.x)/(2.*PI)+.5,length(sum));
}
// 0 in the furrow, 1 on the middle of the ridge.
fn redRidge(stripe:vec2f)->f32{return 1.-abs(2.*fract(stripe.x)-1.);}

@compute @workgroup_size(8,8)
fn redBarkRough(@builtin(global_invocation_id) id:vec3u){
  let size=textureDimensions(redRoughOut);
  if(any(id.xy>=size)){return;}
  var uv=(vec2f(id.xy)+.5)/vec2f(size);
  uv.x+=.018*(redNoise(uv,vec2i(3,4),61u)-.5)+.008*(redNoise(uv,vec2i(7,11),62u)-.5)+.0022*(redNoise(uv,vec2i(31,60),63u)-.5);
  let broad=redStripes(uv,12.,vec2i(8,5),.95,1u);
  let split=redStripes(uv,33.,vec2i(19,9),1.3,40u);
  // Where two ridges meet there is no furrow to follow.
  let across=mix(1.,redRidge(broad),smoothstep(.0,.22,broad.y));
  let deep=.62+.38*smoothstep(.25,.75,redNoise(uv,vec2i(5,3),64u));
  // A narrow, steep furrow between broad, gently rounded ridges.
  let wall=1.-exp(-pow(across/.36,1.7));
  var h=mix(1.-deep,1.,wall)-.10*(1.-smoothstep(.3,1.,across));
  let seam=redRidge(split);
  let cut=1.-exp(-pow(seam/.26,1.5));
  h-=.24*(1.-cut)*wall*smoothstep(.2,.8,redNoise(uv,vec2i(11,6),65u));
  // Long loose fibres, then the short checks where a ridge has broken across.
  let strand=redRidge(redStripes(uv,110.,vec2i(64,14),1.8,90u));
  let hair=.6*redNoise(uv,vec2i(420,44),66u)+.4*redNoise(uv,vec2i(230,70),71u);
  h-=(.085*(1.-smoothstep(0.,.55,strand))+.045*hair)*(.45+.55*wall);
  let check=redNoise(vec2f(uv.x,uv.y+.004*redNoise(uv,vec2i(90,40),67u)),vec2i(17,74),68u);
  h-=.13*smoothstep(.80,.93,check)*wall;
  let tone=.40*hair+.30*redNoise(uv,vec2i(150,16),69u)+.30*redNoise(uv,vec2i(38,20),70u);
  textureStore(redRoughOut,id.xy,vec4f(clamp(h,0.,1.),tone,0.,1.));
}
// Height, the two slopes of it, and the tone of the fibres.
@compute @workgroup_size(8,8)
fn redBarkFinish(@builtin(global_invocation_id) id:vec3u){
  let size=vec2i(textureDimensions(redRoughIn));
  let p=vec2i(id.xy);
  if(any(p>=size)){return;}
  let at=p+size;
  let here=textureLoad(redRoughIn,p,0).xy;
  let dx=textureLoad(redRoughIn,(at+vec2i(1,0))%size,0).x-textureLoad(redRoughIn,(at-vec2i(1,0))%size,0).x;
  let dy=textureLoad(redRoughIn,(at+vec2i(0,1))%size,0).x-textureLoad(redRoughIn,(at-vec2i(0,1))%size,0).x;
  let slope=vec2f(dx,dy)*RED_DEPTH*vec2f(size)/(2.*RED_TILE);
  textureStore(redOut,p,vec4f(here.x,.5+slope/RED_SLOPE,here.y));
}
@compute @workgroup_size(8,8)
fn redHalve(@builtin(global_invocation_id) id:vec3u){
  let size=textureDimensions(redOut);
  if(any(id.xy>=size)){return;}
  let p=2u*id.xy;
  let last=textureDimensions(redRoughIn)-1u;
  let sum=textureLoad(redRoughIn,min(p,last),0)+textureLoad(redRoughIn,min(p+vec2u(1u,0u),last),0)
    +textureLoad(redRoughIn,min(p+vec2u(0u,1u),last),0)+textureLoad(redRoughIn,min(p+vec2u(1u,1u),last),0);
  textureStore(redOut,id.xy,.25*sum);
}

// ------------------------------------------------------------------ leaves
// Each layer is one flat piece of foliage, its stalk at the bottom: a spray
// of coast redwood, a spray of sequoia, half a sword fern frond and a leaf of
// sorrel. Red holds the tone, green how thin the leaf is, blue the wood.

// Distance to a thin leaf from a to b, below zero inside it.
fn redBlade(p:vec2f,a:vec2f,b:vec2f,wide:f32,tip:f32)->vec2f{
  let d=b-a;
  let t=clamp(dot(p-a,d)/dot(d,d),0.,1.);
  let w=wide*mix(1.,tip,t)*smoothstep(-.12,.16,t)*sqrt(max(0.,1.02-t));
  return vec2f(length(p-a-d*t)-w,t);
}
struct RedLeaf { near:f32, tone:f32, thin:f32, wood:f32 }
fn redJoin(a:RedLeaf,b:RedLeaf)->RedLeaf{if(b.near<a.near){return b;} return a;}

// A twig with two flat rows of needles. Sizes are in metres.
fn redTwig(p:vec2f,a:vec2f,dir:vec2f,long:f32,needle:f32,salt:u32,cord:f32)->RedLeaf{
  let side=vec2f(-dir.y,dir.x);
  let q=vec2f(dot(p-a,side),dot(p-a,dir));
  var best=RedLeaf(9.,0.,0.,0.);
  if(q.y<-.02||q.y>long+needle||abs(q.x)>1.3*needle+.01){return best;}
  let stem=max(abs(q.x)-mix(.0016,.0007,q.y/long),max(-q.y,q.y-long));
  best=RedLeaf(stem,.42,.1,.85*(1.-smoothstep(.5,1.,q.y/long)));
  let pitch=mix(.0058,.0036,cord);
  let hand=select(-1.,1.,q.x>0.);
  let row=q.y/pitch;
  for(var k=-4;k<=2;k++){
    let i=floor(row)+f32(k);
    let foot=(i+.5+.25*hand)*pitch;
    if(foot<0.||foot>long){continue;}
    let dice=redDice(vec3u(u32(i+40.),salt,u32(hand+2.)));
    let share=foot/long;
    // Needles are longest in the middle of a twig and lie forward at its tip.
    let reach=needle*(.55+.45*sin(PI*saturate(.12+.86*share)))*(.88+.24*dice.x);
    let lean=mix(1.12,.62,smoothstep(.6,1.,share))-.45*cord+.22*(dice.y-.5);
    let end=vec2f(hand*sin(lean),cos(lean))*reach;
    let leaf=redBlade(q,vec2f(0.,foot),vec2f(0.,foot)+end,mix(.00125,.0011,cord),.55);
    best=redJoin(best,RedLeaf(leaf.x,.35+.4*dice.z+.2*share,.9-.35*exp(-pow(leaf.x/.0005,2.)),0.));
  }
  return best;
}
// A flat spray 48 cm wide and 96 cm long.
fn redSpray(p:vec2f,cord:f32,salt:u32)->RedLeaf{
  let bend=.03*sin(5.2*p.y+f32(salt));
  let q=vec2f(p.x-bend*p.y,p.y);
  var best=RedLeaf(max(abs(q.x)-mix(.0045,.001,p.y/.93),max(-q.y,q.y-.9)),.35,.05,1.);
  best=redJoin(best,redTwig(q,vec2f(0.,.70),vec2f(0.,1.),.235,.018,salt,cord));
  let hand=select(-1.,1.,q.x>0.);
  let pitch=mix(.044,.036,cord);
  for(var k=-7;k<=1;k++){
    let i=floor(q.y/pitch)+f32(k);
    let foot=(i+.5+.25*hand)*pitch;
    if(foot<.03||foot>.86){continue;}
    let dice=redDice(vec3u(u32(i+20.),salt+5u,u32(hand+2.)));
    if(dice.x<.07){continue;}
    let share=foot/.9;
    let reach=mix(.215,.06,pow(share,1.4))*smoothstep(-.12,.24,share)*(.72+.42*dice.y);
    let lean=mix(1.02,.62,share)+.30*(dice.z-.5);
    let at=vec2f(0.,foot);
    let dir=vec2f(hand*sin(lean),cos(lean));
    best=redJoin(best,redTwig(q,at,dir,reach,mix(.0165,.009,cord),salt+u32(i+20.)*4u+u32(hand+1.),cord));
    // Longer twigs fork once.
    if(reach>.12){
      let fork=at+dir*reach*.42;
      let turn=lean+select(-.62,.62,dice.y>.5);
      best=redJoin(best,redTwig(q,fork,vec2f(hand*sin(turn),cos(turn)),reach*.46,mix(.0145,.008,cord),salt+u32(i+20.)*4u+90u,cord));
    }
  }
  return best;
}
// A sword fern frond, 16 cm wide and 96 cm long.
fn redFern(p:vec2f)->RedLeaf{
  var best=RedLeaf(max(abs(p.x)-mix(.0036,.0008,p.y/.94),max(-p.y,p.y-.94)),.55,.1,.9);
  let hand=select(-1.,1.,p.x>0.);
  let pitch=.0162;
  for(var k=-2;k<=1;k++){
    let i=floor(p.y/pitch)+f32(k);
    let foot=(i+.5+.25*hand)*pitch;
    if(foot<.09||foot>.93){continue;}
    let dice=redDice(vec3u(u32(i+9.),71u,u32(hand+2.)));
    let share=foot/.94;
    let reach=.077*smoothstep(.04,.26,share)*pow(1.-share,.55)*1.25*(.93+.14*dice.x);
    let a=vec2f(hand*.002,foot);
    let b=a+vec2f(hand*reach*.95,reach*(.20+.35*share)+.004);
    let d=b-a;
    let t=clamp(dot(p-a,d)/dot(d,d),0.,1.);
    let off=p-a-d*t;
    // One ear at the base points to the tip of the frond.
    let ear=.0040*exp(-pow((t-.07)/.07,2.))*step(0.,dot(off,vec2f(0.,1.)));
    let wide=(.0064*pow(1.-t,.42)*smoothstep(-.03,.05,t)+ear)*min(1.,reach/.03);
    let near=length(off)-wide;
    let vein=exp(-pow(length(off)/.0012,2.));
    best=redJoin(best,RedLeaf(near,.42+.28*dice.y+.2*vein,.75-.3*vein,0.));
  }
  return best;
}
// Three folded hearts, 48 cm of texture for 8 cm of leaf.
fn redSorrel(p:vec2f)->RedLeaf{
  let q=(p-vec2f(0.,.24))/.21;
  var best=RedLeaf(9.,0.,0.,0.);
  for(var k=0u;k<3u;k++){
    let a=f32(k)*2.0944+.3;
    let u=vec2f(cos(a)*q.x+sin(a)*q.y,-sin(a)*q.x+cos(a)*q.y);
    // u.y runs from the joint to the notch.
    let half=abs(u.x);
    let outline=.60*sin(PI*clamp(u.y*.93+.02,0.,1.)*.62)*smoothstep(0.,.1,u.y);
    let notch=.16*exp(-pow(half/.13,2.));
    let near=max(max(half-outline,u.y-(.95-notch-.22*half*half)),-u.y)*.21;
    let vein=exp(-pow(half/.025,2.));
    let pale=exp(-pow((half-.5*u.y)/.09,2.))*smoothstep(.2,.5,u.y);
    best=redJoin(best,RedLeaf(near,.45+.25*pale-.25*vein+.12*half,.9-.4*vein,0.));
  }
  return best;
}
const RED_GRID=4u;
@compute @workgroup_size(8,8)
fn redLeafDraw(@builtin(global_invocation_id) id:vec3u){
  let size=textureDimensions(redLeafOut);
  if(any(id.xy>=size)){return;}
  var sum=vec4f(0.);
  let across=select(vec2f(.48,.96),vec2f(.16,.96),id.z==2u);
  for(var i=0u;i<RED_GRID*RED_GRID;i++){
    let offset=(vec2f(vec2u(i%RED_GRID,i/RED_GRID))+.5)/f32(RED_GRID);
    let uv=(vec2f(id.xy)+offset)/vec2f(size);
    let p=vec2f(uv.x-.5,1.-uv.y)*across+vec2f(0.,-.012);
    var leaf:RedLeaf;
    switch id.z {
      case 0u:{leaf=redSpray(p,0.,3u);}
      case 1u:{leaf=redSpray(p,1.,57u);}
      case 2u:{leaf=redFern(p);}
      default:{leaf=redSorrel(vec2f(p.x,p.y*.5));}
    }
    if(leaf.near<0.){sum+=vec4f(leaf.tone,leaf.thin,leaf.wood,1.);}
  }
  let cover=sum.a/f32(RED_GRID*RED_GRID);
  textureStore(redLeafOut,id.xy,id.z,vec4f(sum.rgb/max(1.,sum.a),cover));
}
// Colours weigh by how much leaf there is, so bare gaps do not darken it.
@compute @workgroup_size(8,8)
fn redLeafHalve(@builtin(global_invocation_id) id:vec3u){
  let size=textureDimensions(redLeafOut);
  if(any(id.xy>=size)){return;}
  let p=2u*id.xy;
  let last=textureDimensions(redFineIn)-1u;
  var sum=vec4f(0.);
  for(var i=0u;i<4u;i++){
    let c=textureLoad(redFineIn,min(p+vec2u(i&1u,i>>1u),last),id.z,0);
    sum+=vec4f(c.rgb*c.a,c.a);
  }
  textureStore(redLeafOut,id.xy,id.z,vec4f(sum.rgb/max(.0001,sum.a),.25*sum.a));
}

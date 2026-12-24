// Sprays of leaves, 48 cm wide and 96 cm long with the stalk at the bottom.
// Layer 0 is the coast redwood, layer 1 the giant sequoia.
// A twig with two flat rows of needles. Sizes are in metres.
fn bakeTwig(p:vec2f,a:vec2f,dir:vec2f,long:f32,needle:f32,salt:u32,cord:f32)->BakeLeaf{
  let side=vec2f(-dir.y,dir.x);
  let q=vec2f(dot(p-a,side),dot(p-a,dir));
  var best=BakeLeaf(9.,0.,0.,0.);
  if(q.y<-.02||q.y>long+needle||abs(q.x)>1.3*needle+.01){return best;}
  let stem=max(abs(q.x)-mix(.0016,.0007,q.y/long),max(-q.y,q.y-long));
  best=BakeLeaf(stem,.42,.1,.85*(1.-smoothstep(.5,1.,q.y/long)));
  let pitch=mix(.0058,.0036,cord);
  let hand=select(-1.,1.,q.x>0.);
  let row=q.y/pitch;
  for(var k=-4;k<=2;k++){
    let i=floor(row)+f32(k);
    let foot=(i+.5+.25*hand)*pitch;
    if(foot<0.||foot>long){continue;}
    let dice=bakeDice(vec3u(u32(i+40.),salt,u32(hand+2.)));
    let share=foot/long;
    // Needles are longest in the middle of a twig and lie forward at its tip.
    let reach=needle*(.55+.45*sin(PI*saturate(.12+.86*share)))*(.88+.24*dice.x);
    let lean=mix(1.12,.62,smoothstep(.6,1.,share))-.45*cord+.22*(dice.y-.5);
    let end=vec2f(hand*sin(lean),cos(lean))*reach;
    let leaf=bakeBlade(q,vec2f(0.,foot),vec2f(0.,foot)+end,mix(.00125,.0011,cord),.55);
    best=bakeJoin(best,BakeLeaf(leaf.x,.35+.4*dice.z+.2*share,.9-.35*exp(-pow(leaf.x/.0005,2.)),0.));
  }
  return best;
}
// A flat spray 48 cm wide and 96 cm long.
fn bakeSpray(p:vec2f,cord:f32,salt:u32)->BakeLeaf{
  let bend=.03*sin(5.2*p.y+f32(salt));
  let q=vec2f(p.x-bend*p.y,p.y);
  var best=BakeLeaf(max(abs(q.x)-mix(.0045,.001,p.y/.93),max(-q.y,q.y-.9)),.35,.05,1.);
  best=bakeJoin(best,bakeTwig(q,vec2f(0.,.70),vec2f(0.,1.),.235,.018,salt,cord));
  let hand=select(-1.,1.,q.x>0.);
  let pitch=mix(.044,.036,cord);
  for(var k=-7;k<=1;k++){
    let i=floor(q.y/pitch)+f32(k);
    let foot=(i+.5+.25*hand)*pitch;
    if(foot<.03||foot>.86){continue;}
    let dice=bakeDice(vec3u(u32(i+20.),salt+5u,u32(hand+2.)));
    if(dice.x<.07){continue;}
    let share=foot/.9;
    let reach=mix(.215,.06,pow(share,1.4))*smoothstep(-.12,.24,share)*(.72+.42*dice.y);
    let lean=mix(1.02,.62,share)+.30*(dice.z-.5);
    let at=vec2f(0.,foot);
    let dir=vec2f(hand*sin(lean),cos(lean));
    best=bakeJoin(best,bakeTwig(q,at,dir,reach,mix(.0165,.009,cord),salt+u32(i+20.)*4u+u32(hand+1.),cord));
    // Longer twigs fork once.
    if(reach>.12){
      let fork=at+dir*reach*.42;
      let turn=lean+select(-.62,.62,dice.y>.5);
      best=bakeJoin(best,bakeTwig(q,fork,vec2f(hand*sin(turn),cos(turn)),reach*.46,mix(.0145,.008,cord),salt+u32(i+20.)*4u+90u,cord));
    }
  }
  return best;
}
@compute @workgroup_size(8,8)
fn bakeSprays(@builtin(global_invocation_id) id:vec3u){
  let size=textureDimensions(bakeTo);
  if(any(id.xy>=size)){return;}
  var sum=vec4f(0.);
  for(var i=0u;i<16u;i++){
    let uv=(vec2f(id.xy)+bakeSub(i))/vec2f(size);
    let p=vec2f(uv.x-.5,1.-uv.y)*vec2f(.48,.96)-vec2f(0.,.012);
    let leaf=bakeSpray(p,f32(id.z),select(3u,57u,id.z==1u));
    if(leaf.near<0.){sum+=vec4f(leaf.tone,leaf.thin,leaf.wood,1.);}
  }
  textureStore(bakeTo,id.xy,id.z,bakeMean(sum));
}

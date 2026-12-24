// Leaves of the forest floor, their stalk at the bottom. Layer 0 is a frond of
// sword fern, layer 1 a leaf of redwood sorrel.
// A sword fern frond, 16 cm wide and 96 cm long.
fn bakeFern(p:vec2f)->BakeLeaf{
  var best=BakeLeaf(max(abs(p.x)-mix(.0036,.0008,p.y/.94),max(-p.y,p.y-.94)),.55,.1,.9);
  let hand=select(-1.,1.,p.x>0.);
  let pitch=.0162;
  for(var k=-2;k<=1;k++){
    let i=floor(p.y/pitch)+f32(k);
    let foot=(i+.5+.25*hand)*pitch;
    if(foot<.09||foot>.93){continue;}
    let dice=bakeDice(vec3u(u32(i+9.),71u,u32(hand+2.)));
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
    best=bakeJoin(best,BakeLeaf(near,.42+.28*dice.y+.2*vein,.75-.3*vein,0.));
  }
  return best;
}
// Three folded hearts, 48 cm of texture for 8 cm of leaf.
fn bakeSorrel(p:vec2f)->BakeLeaf{
  let q=(p-vec2f(0.,.24))/.21;
  var best=BakeLeaf(9.,0.,0.,0.);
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
    best=bakeJoin(best,BakeLeaf(near,.45+.25*pale-.25*vein+.12*half,.9-.4*vein,0.));
  }
  return best;
}
@compute @workgroup_size(8,8)
fn bakeFloor(@builtin(global_invocation_id) id:vec3u){
  let size=textureDimensions(bakeTo);
  if(any(id.xy>=size)){return;}
  var sum=vec4f(0.);
  for(var i=0u;i<16u;i++){
    let uv=(vec2f(id.xy)+bakeSub(i))/vec2f(size);
    let q=vec2f(uv.x-.5,1.-uv.y);
    var leaf=bakeFern(q*vec2f(.16,.96)-vec2f(0.,.012));
    if(id.z==1u){leaf=bakeSorrel(q*.48);}
    if(leaf.near<0.){sum+=vec4f(leaf.tone,leaf.thin,leaf.wood,1.);}
  }
  textureStore(bakeTo,id.xy,id.z,bakeMean(sum));
}

// Bark and trunk: taper, burls, furrows, colour and moss, and the patches of
// surface that carry the relief. The foot adds itself in foot.wgsl.
const RED_TILE=vec2f(2.4,4.8); // metres of bark in one tile, around and up
const RED_DEPTH=.20;           // metres from the ridges to the furrows
const RED_SLOPE=6.;            // slopes run from half of this down to half up
const RED_FIBER=vec2f(.40,.80); // the same for the fibres of layer 2
const RED_LEVEL=.62;           // height of the bark where the trunk has its radius

// Radius at a height as a share of the radius above the flare.
// A standing sequoia is a column. The same curve as taper in sites.ts.
fn redTaper(t:RedTree,h:f32)->f32{
  let s=clamp(h/t.rise.w,0.,1.);
  if(redSequoia()==1.&&t.wood.x==0.){return pow(max(.0004,1.-s*s*s),.7);}
  return pow(max(.0004,1.-s),.78);
}
struct RedBurl { off:vec2f, size:f32, near:f32 } // metres from its middle, its size, 1 on top to 0 beside it
// Burls grow low on the trunk, and not on every tree.
fn redBurl(t:RedTree,a:f32,h:f32,i:u32)->RedBurl{
  let R=t.foot.w;
  let d=t.own.x*61.7+19.3*f32(i);
  if(t.wood.x!=0.||h>7.*R||hash(d)>.55){return RedBurl(vec2f(0.),1.,0.);}
  let size=R*(.15+.17*hash(d+3.1));
  let off=vec2f(redTurn(a-6.2832*hash(d+7.7))*R,h-R*(.9+4.6*hash(d+5.3)));
  return RedBurl(off,size,exp(-1.1*dot(off*vec2f(1.,.86),off)/(size*size)));
}
// Radius with the long shallow flutes and the burls.
fn redBurls(t:RedTree,a:f32,h:f32,bare:f32)->f32{
  let seed=t.own.x;
  var r=bare*(1.+.022*sin(3.*a+seed*13.+.09*h)+.018*sin(5.*a-seed*29.-.13*h)
    +.016*sin(9.*a+seed*51.+.21*h+.8*sin(.17*h))+.030*(noise(vec2f(cos(a),sin(a))*4.7+vec2f(.05,.03)*h+seed*170.)-.5));
  for(var i=0u;i<3u;i++){
    let b=redBurl(t,a,h,i);
    if(b.near<.004){continue;}
    // Lumps upon lumps.
    let q=b.off/b.size;
    let lump=.62*noise(q*1.5+seed*90.)+.38*noise(q*3.4+seed*40.);
    r+=b.size*.95*b.near*(.62+.78*lump);
  }
  return r;
}
// Metres of relief at a height: old bark is thickest near the ground.
fn redRelief(t:RedTree,h:f32)->f32{
  return RED_DEPTH*red.bark.x*red.bark.w*clamp(t.foot.w*mix(.45,1.,redTaper(t,1.6*h))/1.9,.06,1.25);
}

// Two kinds of bark lie on the trunk, in two unequal wraps. One or the other
// shows by turns, so that the eye never finds the tile again. The second has more
// ridges, to fill a trunk where it spreads.
struct RedWrap {
  uv:vec2f,
  along:vec2f, // how uv changes with each metre up
  tiles:f32,   // around the trunk
}
fn redWraps(t:RedTree,bearing:f32,height:f32)->array<RedWrap,2>{
  // The grain parts around a burl.
  var a=bearing;
  var h=height;
  for(var i=0u;i<3u;i++){
    let b=redBurl(t,bearing,height,i);
    if(b.near<.01){continue;}
    let c=cos(.7*b.near);
    let s=sin(.7*b.near)*select(-1.,1.,i==1u);
    let to=vec2f(c*b.off.x-s*b.off.y,s*b.off.x+c*b.off.y)*(1.-.15*b.near);
    a+=(to.x-b.off.x)/t.foot.w;
    h+=to.y-b.off.y;
  }
  // Every tree has ridges of its own width, and winds in its own way: most a
  // little, some a lot.
  let seed=t.own.x;
  let one=max(1.,round(t.wood.y*mix(.50,1.05,hash(seed*11.))));
  let two=one+max(1.,round(.30*one));
  let size=RED_TILE.y*red.bark.w*t.wood.y/one;
  let v=h/size;
  let much=hash(seed*7.);
  let spin=(.05+.75*much*much*much)*select(-1.,1.,hash(seed*17.)>.35);
  let u=spin*v+.060*sin(1.7*v+seed*40.)+.022*sin(4.3*v+seed*23.);
  let du=(spin+.102*cos(1.7*v+seed*40.)+.0946*cos(4.3*v+seed*23.))/size;
  let turn=a/(2.*PI);
  return array(
    RedWrap(vec2f(turn*one+u,v+hash(seed*3.)),vec2f(du,1./size),one),
    RedWrap(vec2f(turn*two+1.2*u+.37,1.17*v+.41+hash(seed*5.)),vec2f(1.2*du,1.17/size),two));
}
fn redSeed(t:RedTree)->f32{return 7.+90.*t.own.x;}
// Slow noise on the trunk without a seam. tall draws it out along the grain.
fn redPatches(t:RedTree,a:f32,h:f32,f:f32,tall:f32)->f32{
  return noise(vec2f(cos(a),sin(a))*f*t.foot.w+vec2f(.31,.23)*f/tall*h+t.own.x*300.);
}
fn redPatch(t:RedTree,a:f32,h:f32,f:f32)->f32{return redPatches(t,a,h,f,1.);}
// How much of the second wrap shows. wide is the radius here as a share of the
// radius above the flare.
fn redSecond(t:RedTree,a:f32,h:f32,wide:f32,one:f32,two:f32)->f32{
  return smoothstep(.44,.56,redPatches(t,a,h,.55,2.)+.35*(two-one)+.35*(wide-1.12)+.5*(hash(t.own.x*31.)-.5));
}
fn redBarkHeight(t:RedTree,a:f32,h:f32,r:f32,cell:f32)->f32{
  let w=redWraps(t,a,h);
  let lod=log2(max(1e-4,.6*cell/(RED_TILE.x*red.bark.w)*f32(textureDimensions(redBark).x)));
  let one=textureSampleLevel(redBark,redSampler,w[0].uv,0,lod).x;
  let two=textureSampleLevel(redBark,redSampler,w[1].uv,1,lod).x;
  return mix(one,two,redSecond(t,a,h,r/(t.foot.w*redTaper(t,h)),one,two));
}

struct RedPart {
  @location(0) span:vec4f, // tree, start and end along the axis, corners apart in metres at least
  @location(1) turn:vec4f, // first and last bearing, cells a side, corners apart for each metre from the eye
}
struct RedWood {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) n:vec3f,
  @location(2) @interpolate(flat) tree:u32,
  @location(3) at:vec4f, // bearing, distance along the axis, burnt, fold
  @location(4) r:f32,
}
// How much taller than wide the cells are at a distance, as tallness in trunk.ts.
fn redTall(far:f32)->f32{return clamp(.25*far,2.,10.);}
struct RedCorner { s:RedSurface, p:vec3f, a:f32, h:f32 }
// One corner of a patch. The outermost ring of cells is a skirt that hangs into
// the wood and closes the gaps beside a coarser patch.
fn redCorner(part:RedPart,id:u32,sunk:f32)->RedCorner{
  let t=red.trees[u32(part.span.x)];
  let n=u32(part.turn.z);
  let ij=vec2f(f32(id%(n+3u)),f32(id/(n+3u)))-1.;
  // The skirt also reaches under the patches beside it, so no crack looks through the trunk.
  let uv=clamp(ij,vec2f(-.7),vec2f(f32(n)+.7))/f32(n);
  let a=mix(part.turn.x,part.turn.y,uv.x);
  let h=mix(part.span.y,part.span.z,uv.y);
  let s=redSurface(t,a,h);
  // Take from the relief only what the corners can carry, by the distance and
  // not by the patch, so that nothing jumps when a patch divides.
  let far=distance(s.p,scenePoint(g.eye.xyz));
  let cell=max(part.span.w,part.turn.w*far*max(1.,.25*redTall(far)));
  let bark=mix(redBarkHeight(t,a,h,s.shape.r,cell)-RED_LEVEL,-.9,sunk);
  let m=redFrame(t);
  let out=m[0]*cos(a)+m[2]*sin(a);
  let hang=select(0.,1.2*cell,any(ij!=clamp(ij,vec2f(0.),vec2f(f32(n)))));
  return RedCorner(s,s.p+out*((1.-.8*s.shape.burnt)*redRelief(t,h)*bark-hang),a,h);
}
@vertex fn redTrunkVS(part:RedPart,@builtin(vertex_index) id:u32)->RedWood{
  let c=redCorner(part,id,0.);
  let p=warp(c.p);
  return RedWood(clip(p),p,c.s.n,u32(part.span.x),vec4f(c.a,c.h,c.s.shape.burnt,c.s.shape.fold),c.s.shape.r);
}
// The sun's map holds the bottom of the furrows. The relief shades itself.
@vertex fn redTrunkSun(part:RedPart,@builtin(vertex_index) id:u32)->@builtin(position) vec4f{
  return redSunPlace(warp(redCorner(part,id,1.).p));
}

// Where on which trunk this pixel is.
struct RedPoint {
  t:RedTree, p:vec3f, n:vec3f, up:vec3f, around:vec3f,
  a:f32, h:f32,
  above:f32,     // metres above the ground here
  shape:RedShape,
}
// Weathered gray, brown, and the rust of wood that lay open lately.
fn redBarkPaint(fresh:f32)->vec3f{
  let sequoia=redSequoia();
  let gray=mix(vec3f(.190,.162,.139),vec3f(.250,.165,.112),sequoia);
  let brown=mix(vec3f(.168,.108,.073),vec3f(.255,.128,.066),sequoia);
  let rust=mix(vec3f(.265,.112,.051),vec3f(.320,.128,.050),sequoia);
  return mix(mix(gray,brown,smoothstep(.10,.45,fresh)),rust,smoothstep(.45,.95,fresh));
}
struct RedBark {
  height:f32,  // 0 in a furrow, 1 on a ridge
  hollow:f32,  // height above a hand's breadth of bark around it
  crease:f32,  // the same for a finger's breadth
  fresh:f32,
  slope:vec2f, // around and up
}
// How much of the sun comes past the ridges beside a point.
fn redFurrowSun(w:RedWrap,layer:i32,height:f32,toward:vec3f,relief:f32,around:f32,dx:vec2f,dy:vec2f)->f32{
  if(toward.z<=.02){return 1.;}
  let lean=toward.xy/max(.12,toward.z)*relief;
  let run=vec2f(lean.x*w.tiles*around+lean.y*w.along.x,lean.y*w.along.y);
  let top=max(.05,1.02-height);
  var open=1.;
  for(var i=1;i<=7;i++){
    let rise=top*f32(i*i)/49.;
    let there=textureSampleGrad(redBark,redSampler,w.uv+run*rise,layer,1.4*dx,1.4*dy).x;
    open=min(open,1.-saturate((there-height-rise)*(5.+.30/rise)));
  }
  return open;
}
fn redBarkMatter(q:RedPoint)->RedMatter{
  let t=q.t;
  let a=q.a;
  let h=q.h;
  let relief=redRelief(t,h)*(1.-.8*q.shape.burnt);
  let around=1./(2.*PI*q.shape.r); // turns for each metre around
  let wraps=redWraps(t,a,h);
  let bare=t.foot.w*redTaper(t,h);
  let texels=f32(textureDimensions(redBark).x);
  var read:array<RedBark,2>;
  var dx:array<vec2f,2>;
  var dy:array<vec2f,2>;
  for(var k=0;k<2;k++){
    let w=wraps[k];
    dx[k]=dpdx(w.uv);
    dy[k]=dpdy(w.uv);
    let c=textureSampleGrad(redBark,redSampler,w.uv,k,dx[k],dy[k]);
    // The mean height around, or of the pixel if that is more.
    let lod=log2(texels*max(length(dx[k]),length(dy[k])));
    let hand=textureSampleLevel(redBark,redSampler,w.uv,k,max(log2(texels/24.),lod+1.2)).x;
    let finger=textureSampleLevel(redBark,redSampler,w.uv,k,max(log2(texels/192.),lod+.6)).x;
    // The slopes are baked for a tile that lies flat. Here it is bent and stretched.
    let rise=(c.yz-.5)*RED_SLOPE*RED_TILE*relief/RED_DEPTH;
    read[k]=RedBark(c.x,c.x-hand,c.x-finger,c.w,vec2f(rise.x*w.tiles*around,rise.x*w.along.x+rise.y*w.along.y));
  }
  let two=redSecond(t,a,h,q.shape.r/bare,read[0].height,read[1].height);
  let one=1.-two;
  let height=one*read[0].height+two*read[1].height;
  let hollow=one*read[0].hollow+two*read[1].hollow;
  let crease=one*read[0].crease+two*read[1].crease;
  var slope=one*read[0].slope+two*read[1].slope;

  // Fibres, as far as a pixel can show them.
  let k=select(0,1,two>.5);
  let main=wraps[k];
  let finer=RED_TILE/RED_FIBER;
  let turns=vec2f(round(finer.x*main.tiles)/main.tiles,finer.y);
  let fx=dx[k]*turns;
  let fy=dy[k]*turns;
  let fuv=main.uv*turns;
  let fine=textureSampleGrad(redBark,redSampler,fuv,2,fx,fy);
  let seen=1.-smoothstep(1.2,4.5,log2(texels*max(length(fx),length(fy))));
  let grain=mix(.5,fine.x,seen);
  slope+=seen*(fine.yz-.5)*RED_SLOPE*vec2f(1.,1.);

  var n=normalize(q.n-q.around*slope.x-q.up*slope.y);
  let strong=min(1.,relief/.10);

  // Colour. What stands out weathers to gray, rust shows where it broke. Trees
  // differ, and so do the sides and the lengths of one tree.
  let blotch=redPatch(t,a,h,.9);
  let broad=redPatches(t,a,h,.23,2.);
  let streak=redPatches(t,a,h,1.7,9.);
  let sequoia=redSequoia();
  let own=hash(t.own.x*53.);
  let fresh=saturate(one*read[0].fresh+two*read[1].fresh+1.1*(red.bark.y-.6)+.36*(own-.5)+.30*(blotch-.5)+.50*(broad-.5)+.34*(streak-.5)+.14*(grain-.5)*seen);
  var paint=redBarkPaint(fresh)*mix(.80,1.18,fract(own*7.))*mix(.74,1.22,streak);
  // It is dark between the fibres and under the torn edge of a sheet.
  paint*=mix(1.,mix(.42,1.30,smoothstep(.22,.74,fine.x)),seen)*mix(.55,1.10,smoothstep(-.075,.035,crease*strong));
  // Old furrows hold dust, soot and shade.
  paint*=mix(vec3f(.30,.22,.18),vec3f(1.),smoothstep(-.24,.02,hollow*strong));

  // Moss keeps to the side of the falls and climbs from the ground. Lichen has
  // the dry ridges.
  let pixel=.7*max(length(dpdx(q.p)),length(dpdy(q.p)));
  let low=select(exp(-max(0.,q.above)/(1.5*t.foot.w)),.15+1.1*smoothstep(-.15,.75,q.n.y),redLying(t));
  let damp=redDamp(q.p,q.n,q.above,1.1*t.foot.w);
  let shaded=saturate(.55-.6*dot(q.n,g.sun.xyz));
  let amount=red.bark.z*mix(.12,.75,low)*mix(1.,.45,sequoia);
  var moss=0.;
  var thin=0.;
  if(amount*damp>.02){
    let skin=mossSkin(FEATHER,q.p,q.n,saturate(.15+.75*damp*mix(.5,1.,low)-.35*hollow),shaded,min(1.,amount),.5,redSeed(t),pixel);
    moss=.92*smoothstep(.15,.75,skin.cover);
    paint=mix(paint,max(skin.color,vec3f(.024,.036,.009)),moss);
    n=normalize(mix(n,skin.normal,.8*moss));
    thin=.3*moss;
  }
  let crust=smoothstep(.10,.75,red.bark.z)*(1.-.6*sequoia)*smoothstep(.50,.72,redPatch(t,a,h,.7))*smoothstep(-.08,.06,hollow);
  if(crust>.01){
    if(pixel<.012){
      let skin=lichenSkin(ROSETTE,q.p,q.n,.3*damp,.5,crust,.11,1.,pixel);
      paint=mix(paint,skin.color,.8*skin.cover*(1.-moss));
    }else{
      paint=mix(paint,vec3f(.27,.31,.24),.30*crust*(1.-moss));
    }
  }
  let hair=fine.w*seen*(1.-moss)*smoothstep(.35,.60,fresh+.4*(blotch-.5));
  paint=mix(paint,vec3f(.46,.27,.13),.85*hair);
  paint=mix(paint,vec3f(.76,.85,.92),redSnow(n,saturate(height)));
  let shore=redShore(q.p,blotch);
  paint*=mix(1.,.48,shore);

  let toward=vec3f(dot(g.sun.xyz,q.around),dot(g.sun.xyz,q.up),dot(g.sun.xyz,q.n));
  let furrow=mix(redFurrowSun(main,k,read[k].height,toward,relief,around,dx[k],dy[k]),1.,.6*moss);
  let open=mix(1.,mix(.05,1.,smoothstep(-.30,.10,hollow))*mix(.45,1.,smoothstep(-.10,.02,crease))*mix(.35,1.,smoothstep(.0,.50,height)),strong);
  return RedMatter(paint,n,mix(.86,.34,shore),mix(.25,1.,shore)*(1.-.7*moss),max(mix(open,.75,.8*moss),.5*hair),max(furrow,.5*hair),thin);
}
@fragment fn redTrunkFS(v:RedWood)->ZonePixel{
  let t=red.trees[v.tree];
  let n=normalize(v.n);
  let axis=redFrame(t)[1];
  let up=normalize(axis-n*dot(axis,n));
  let q=RedPoint(t,v.p,n,up,cross(n,up),v.at.x,v.at.y,redUp(t,v.at.x,v.at.y),RedShape(v.r,v.at.z,v.at.w));
  return redPixel(redFootMatter(q,redBarkMatter(q)),v.p,n,v.pos);
}

// What has come loose: strips of bark that lift at one end, and single fibres.
// They break the edge of a ridge and the outline of the trunk.
struct RedLoose {
  @location(0) span:vec4f, // tree, first bearing, first height, seed
  @location(1) size:vec4f, // width in radians, height in metres, metres a pixel covers from a metre away, 1 for fibres
}
struct RedLooseOut {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) n:vec3f,
  @location(2) uv:vec3f, // metres across and along the strip, share of its length
  @location(3) @interpolate(flat) look:vec4f, // fresh, tone, moss, 1 for a fibre
}
@vertex fn redLooseVS(patch_:RedLoose,@builtin(vertex_index) id:u32)->RedLooseOut{
  let gone=RedLooseOut(vec4f(0.,0.,-1.,1.),vec3f(0.),vec3f(0.,1.,0.),vec3f(0.),vec4f(0.));
  let t=red.trees[u32(patch_.span.x)];
  let strip=id/12u;
  let step_=(id/4u)%3u;
  let corner=id%4u;
  let fibre=patch_.size.w;
  let dice=patch_.span.w*3.73+f32(strip)*1.618+31.*t.own.x;
  let c1=hash(dice); let c2=hash(dice+11.3); let c3=hash(dice+23.9); let c4=hash(dice+41.7); let c5=hash(dice+67.1);
  let a=patch_.span.y+patch_.size.x*c1;
  let h=patch_.span.z+patch_.size.y*c2;
  let s=redSurface(t,a,h);
  if(s.shape.burnt>.05){return gone;}
  let eye=scenePoint(g.eye.xyz);
  let pixel=patch_.size.z*distance(s.p,eye);
  // Fibres hang at the edges of the furrows, strips on the ridges.
  let bark=redBarkHeight(t,a,h,s.shape.r,.004);
  let beside=redBarkHeight(t,a+.018/s.shape.r,h,s.shape.r,.004);
  let edge=abs(bark-beside);
  let smooth_=edge<.05+.05*c5;
  let rough=(bark<.60)||(edge>.14);
  if(select(rough,smooth_,fibre>.5)){return gone;}
  // Where moss lies thick it covers them.
  let above=redUp(t,a,h);
  let moss=red.bark.z*exp(-max(0.,above)/(1.5*t.foot.w))*redDamp(s.p,s.n,above,1.1*t.foot.w);
  if(moss>mix(.03,.10,fibre)+.12*c4){return gone;}
  let real=mix(mix(.009,.032,c3*c3),mix(.0006,.0013,c3),fibre);
  // Thinner than a pixel, fewer are left and those are drawn a pixel wide.
  if(real<pixel*(.25+.75*c5)){return gone;}
  let wide=max(real,1.5*pixel);
  let long=mix(mix(.08,.27,c4),mix(.02,.085,c4*c4),fibre);
  let u=(f32(step_)+f32(corner==2u||corner==3u))/3.;
  let x=select(-.5,.5,corner==1u||corner==2u);
  let up=select(-1.,1.,c5*7.%1.>.42);
  let slant=(hash(dice+91.)-.5)*mix(.35,1.9,fibre);
  let dir=normalize(s.up*up+s.around*slant);
  let lift=long*mix(mix(.02,.22,c2*c2),mix(.15,.9,c1),fibre);
  let curl=long*(hash(dice+53.)-.5)*mix(.15,1.4,fibre);
  let m=redFrame(t);
  let out=m[0]*cos(a)+m[2]*sin(a);
  let root=s.p+out*(redRelief(t,h)*(bark-RED_LEVEL)-.0015);
  let side=normalize(cross(dir,s.n));
  let sag=vec3f(0.,-1.,0.)*long*.25*u*u*fibre;
  let middle=root+dir*long*u+s.n*lift*u*u+side*curl*u*u+sag;
  let along=normalize(dir*long+2.*u*(s.n*lift+side*curl)+vec3f(0.,-.5*long*u*fibre,0.));
  let toward=normalize(eye-middle);
  let flat_=normalize(side+s.n*(hash(dice+29.)-.5)*1.1*u);
  let across=normalize(mix(flat_,cross(along,toward),fibre));
  let taper=mix(1.-.35*u*u,1.-.8*u,fibre);
  let p=warp(middle+across*x*wide*taper);
  var n=normalize(cross(across,along));
  if(dot(n,toward)<0.){n=-n;}
  // A strip has the colour of the bark it hangs on, a fibre is fresh wood.
  let here=textureSampleLevel(redBark,redSampler,redWraps(t,a,h)[0].uv,0,3.).w;
  let fresh=saturate(mix(here,.75,fibre)+.2*(hash(dice+77.)-.5)+1.1*(red.bark.y-.6));
  return RedLooseOut(clip(p),p,normalize(mix(n,s.n,.35)),vec3f(x*wide+dice,u*long,u),vec4f(fresh,.70+.4*c4,moss,fibre));
}
@fragment fn redLooseFS(v:RedLooseOut)->ZonePixel{
  let fine=textureSample(redBark,redSampler,v.uv.xy/RED_FIBER,2);
  // The end of a strip frays into its fibres.
  if(v.look.w<.5&&fine.x<.75*smoothstep(.55,1.,v.uv.z)-.02){discard;}
  var paint=redBarkPaint(v.look.x);
  paint*=v.look.y*mix(.62+.7*fine.x,1.,v.look.w);
  paint=mix(paint,vec3f(.075,.105,.022),smoothstep(.08,.30,v.look.z)*(1.-.4*v.look.w));
  let n=normalize(v.n);
  return redPixel(RedMatter(paint,n,.85,.2,.9,1.,.25),v.p,n,v.pos);
}

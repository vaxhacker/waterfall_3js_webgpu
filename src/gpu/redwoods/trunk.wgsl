// Bark and trunk: taper, burls, furrows, colour and moss, and the one grid
// that is bent around each length of wood. The foot adds itself in foot.wgsl.
const RED_TILE=vec2f(2.4,4.8); // metres of bark in one tile, around and up
const RED_DEPTH=.15;           // metres from the ridges to the furrows
const RED_SLOPE=6.;            // slopes run from half of this down to half up

// Radius at a height as a share of the radius above the flare.
// A standing sequoia is a column. The same curve as taper in sites.ts.
fn redTaper(t:RedTree,h:f32)->f32{
  let s=clamp(h/t.rise.w,0.,1.);
  if(redSequoia()==1.&&t.wood.x==0.){return pow(max(.0004,1.-s*s*s),.7);}
  return pow(max(.0004,1.-s),.78);
}
// Radius with the long shallow flutes and the burls.
fn redBurls(t:RedTree,a:f32,h:f32,bare:f32)->f32{
  let R=t.foot.w;
  let seed=t.own.x;
  var r=bare*(1.+.022*sin(3.*a+seed*13.+.09*h)+.018*sin(5.*a-seed*29.-.13*h));
  if(t.wood.x==0.){for(var i=0u;i<3u;i++){
    let d=seed*61.7+19.3*f32(i);
    if(hash(d)>.55){continue;}
    let size=R*(.15+.17*hash(d+3.1));
    let off=vec2f(redTurn(a-6.2832*hash(d+7.7))*R,h-R*(.9+4.6*hash(d+5.3)));
    let near=dot(off*vec2f(1.,.86),off)/(size*size);
    r+=size*.95*exp(-1.1*near)*(1.+.16*sin(off.x*5.4/size)*sin(off.y*4.2/size));
  }}
  return r;
}
// The bark's own map: it winds a little and never runs dead straight.
fn redBarkUV(t:RedTree,a:f32,h:f32)->vec2f{
  let v=h/(RED_TILE.y*red.bark.w);
  return vec2f(a/(2.*PI)*t.wood.y+(.10+.14*hash(t.own.x*7.))*v+.045*sin(2.1*v+t.own.x*40.)+.02*sin(5.3*v+a),v+hash(t.own.x*3.));
}
// Metres of relief on this trunk.
fn redRelief(t:RedTree)->f32{
  return RED_DEPTH*red.bark.x*red.bark.w*clamp(t.foot.w/1.9,.10,1.25);
}
struct RedPart {
  @location(0) span:vec4f, // tree, start and end along the axis, distance between corners
  @location(1) turn:vec4f, // middle bearing, half width in radians, cells a side, 0
}
struct RedWood {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) n:vec3f,
  @location(2) @interpolate(flat) tree:u32,
  @location(3) at:vec4f, // bearing, distance along the axis, burnt, fold
}
struct RedCorner { s:RedSurface, p:vec3f, a:f32, h:f32 }
fn redCorner(part:RedPart,id:u32)->RedCorner{
  let t=red.trees[u32(part.span.x)];
  let n=u32(part.turn.z);
  let uv=vec2f(f32(id%(n+1u)),f32(id/(n+1u)))/f32(n);
  let a=part.turn.x+part.turn.y*(2.*uv.x-1.);
  let h=mix(part.span.y,part.span.z,uv.y);
  let s=redSurface(t,a,h);
  // Take from the relief only what this grid can carry.
  let lod=max(0.,log2(part.span.w/(RED_TILE.x*red.bark.w)*f32(textureDimensions(redBark).x)));
  let bark=textureSampleLevel(redBark,redSampler,redBarkUV(t,a,h),0,lod).x;
  let m=redFrame(t);
  let out=m[0]*cos(a)+m[2]*sin(a);
  return RedCorner(s,s.p+out*(1.-.8*s.shape.burnt)*redRelief(t)*(bark-.72),a,h);
}
@vertex fn redTrunkVS(part:RedPart,@builtin(vertex_index) id:u32)->RedWood{
  let c=redCorner(part,id);
  let p=warp(c.p);
  return RedWood(clip(p),p,c.s.n,u32(part.span.x),vec4f(c.a,c.h,c.s.shape.burnt,c.s.shape.fold));
}
@vertex fn redTrunkSun(part:RedPart,@builtin(vertex_index) id:u32)->@builtin(position) vec4f{
  return redSunPlace(warp(redCorner(part,id).p));
}

struct RedBark { height:f32, slope:vec2f, tone:f32 }
fn redRead(c:vec4f)->RedBark{return RedBark(c.x,(c.yz-.5)*RED_SLOPE,c.w);}
// Two unequal wraps of the same bark, one or the other by turns, so that the
// eye never finds the tile again.
fn redWrap(a:f32,uv:vec2f)->vec2f{return vec2f(uv.x+a/(2.*PI)-.31*uv.y+.37,1.13*uv.y+.41);}
fn redPatch(t:RedTree,a:f32,h:f32,f:f32)->f32{
  return noise(vec2f(cos(a),sin(a))*f*t.foot.w+vec2f(.31,.23)*f*h+t.own.x*300.);
}
// How far a point in a furrow lies in the shade of the ridges beside it.
fn redFurrowShade(uv:vec2f,height:f32,toward:vec3f,scale:vec2f,dx:vec2f,dy:vec2f)->f32{
  if(toward.z<=.02){return 1.;}
  var open=1.;
  let run=toward.xy/max(.18,toward.z);
  for(var i=1;i<=3;i++){
    let rise=.24*f32(i);
    let h=textureSampleGrad(redBark,redSampler,uv+run*rise*scale,0,1.5*dx,1.5*dy).x;
    open=min(open,1.-saturate((h-height-rise)*5.));
  }
  return open;
}
// Where on which trunk this pixel is.
struct RedPoint {
  t:RedTree, p:vec3f, n:vec3f, up:vec3f, around:vec3f,
  a:f32, h:f32,
  above:f32,     // metres above the ground here
  shape:RedShape,
}
fn redBarkMatter(q:RedPoint)->RedMatter{
  let t=q.t;
  let a=q.a;
  let h=q.h;
  let uv=redBarkUV(t,a,h);
  let uv2=redWrap(a,uv);
  let dx=dpdx(uv); let dy=dpdy(uv);
  let dx2=dpdx(uv2); let dy2=dpdy(uv2);
  let one=redRead(textureSampleGrad(redBark,redSampler,uv,0,dx,dy));
  let two=redRead(textureSampleGrad(redBark,redSampler,uv2,0,dx2,dy2));
  let turn=smoothstep(.40,.60,redPatch(t,a,h,.55)+.25*(two.height-one.height));
  let bark=RedBark(mix(one.height,two.height,turn),mix(one.slope,two.slope,turn),mix(one.tone,two.tone,turn));
  let relief=redRelief(t)/RED_DEPTH/red.bark.w;
  let slope=bark.slope*relief;
  let n=normalize(q.n-q.around*slope.x-q.up*slope.y);
  let deep=1.-(1.-bark.height)*min(1.,relief*1.15);

  // Colour. The furrows keep the fresh red, the ridges weather to gray.
  let blotch=redPatch(t,a,h,.9);
  let broad=redPatch(t,a,h,.23);
  let sequoia=redSequoia();
  let fresh=mix(vec3f(.235,.083,.038),vec3f(.335,.125,.046),sequoia);
  let gray=mix(vec3f(.215,.170,.140),vec3f(.275,.200,.150),sequoia);
  let redness=saturate(red.bark.y*1.25+.55*(blotch-.5)+.5*(broad-.5)-.35*smoothstep(.70,1.,bark.height)*(1.-red.bark.y));
  var paint=mix(gray,fresh,redness)*(.62+.72*bark.tone);
  paint=mix(paint*vec3f(.38,.26,.22),paint,smoothstep(.10,.80,deep));
  // Moss keeps to the side of the falls and to whatever faces the sky. A plain
  // green until mossSkin from trees/moss-art is committed.
  let damp=redDamp(q.p,q.n,q.above,1.1*t.foot.w);
  let moss=smoothstep(.62,.94,red.bark.z*1.12*(.22+1.1*damp)+.52*(blotch-.5)+.32*(bark.height-.5)-.1);
  paint=mix(paint,mix(vec3f(.030,.050,.010),vec3f(.105,.135,.026),bark.tone),moss);
  let lichen=smoothstep(.66,.80,redPatch(t,a,h,3.1)+.22*(bark.height-.6))*smoothstep(.2,.7,red.bark.z)*(1.-moss)*(1.-sequoia*.7);
  paint=mix(paint,vec3f(.27,.31,.24)*(.7+.5*bark.tone),.55*lichen);
  paint=mix(paint,vec3f(.76,.85,.92),redSnow(n,bark.height));
  let shore=redShore(q.p,blotch);
  paint*=mix(1.,.48,shore);

  let toward=vec3f(dot(g.sun.xyz,q.around),dot(g.sun.xyz,q.up),dot(g.sun.xyz,q.n));
  let furrow=mix(redFurrowShade(uv,bark.height,toward,redRelief(t)/(RED_TILE*red.bark.w),dx,dy),1.,.75*moss);
  let open=mix(.20,1.,smoothstep(-.05,.85,deep));
  return RedMatter(paint,n,mix(.82,.34,shore),mix(.30,1.,shore)*(1.-.7*moss),open,furrow,0.);
}
@fragment fn redTrunkFS(v:RedWood)->ZonePixel{
  let t=red.trees[v.tree];
  let n=normalize(v.n);
  let axis=redFrame(t)[1];
  let up=normalize(axis-n*dot(axis,n));
  let q=RedPoint(t,v.p,n,up,cross(n,up),v.at.x,v.at.y,redUp(t,v.at.x,v.at.y),RedShape(t.foot.w,v.at.z,v.at.w));
  return redPixel(redFootMatter(q,redBarkMatter(q)),v.p,n,v.pos);
}

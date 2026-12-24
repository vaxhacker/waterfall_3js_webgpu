// Giant redwoods: trunks, stumps and fallen logs. One grid is bent around each
// length of trunk here. Its bark is real relief near the camera and the same
// relief in the light everywhere else.
struct RedTree {
  foot:vec4f,   // where the axis leaves the ground, radius above the flare
  rise:vec4f,   // direction of the axis, height the taper is drawn for
  own:vec4f,    // seed, folds around the foot, bearing and size of the burnt hollow
  wood:vec4f,   // 0 standing, 1 stump, 2 log, 3 limbless leader; bark tiles around; bend; length
  ground:array<vec4f,2>, // ground around the foot, eight ways, measured from it
}
struct RedGrove {
  bark:vec4f,   // relief, colour, moss, size of the bark tile
  form:vec4f,   // flare, sequoia, sway, shade of the crowns
  floor:vec4f,  // wet side of the trunks: a place in x and z, snow, height of the falls
  trees:array<RedTree,64>,
}
@group(1) @binding(0) var<uniform> red:RedGrove;
@group(1) @binding(1) var redBark:texture_2d<f32>;
@group(1) @binding(2) var redLeaves:texture_2d_array<f32>;
@group(1) @binding(3) var redSampler:sampler;

struct RedPart {
  @location(3) span:vec4f, // tree, start and end along the axis, 1 for a broken end
  @location(4) turn:vec4f, // middle bearing, half width in radians, grid, distance between corners
}
struct RedWood {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) n:vec3f,
  @location(2) @interpolate(flat) tree:u32,
  @location(3) at:vec4f, // bearing, distance along the axis, char, radius
  @location(4) @interpolate(flat) cap:f32,
}
struct RedShape { r:f32, burnt:f32, fold:f32 }

fn redGround(t:RedTree,a:f32)->f32{
  let s=fract(a/(2.*PI))*8.;
  let i=u32(s);
  let f=fract(s);
  let k=(i+1u)&7u;
  return mix(t.ground[(i&7u)/4u][i&3u],t.ground[k/4u][k&3u],f*f*(3.-2.*f));
}
fn redTurn(a:f32)->f32{return a-2.*PI*round(a/(2.*PI));}
// The arch of the burnt hollow: below 1 inside it.
fn redArch(t:RedTree,a:f32,g:f32)->f32{
  let tall=t.foot.w*mix(.7,1.75,t.own.w);
  let up=sat(g/tall);
  let half=mix(.12,.40,t.own.w)*pow(max(0.,1.-pow(up,1.5)),.62);
  let lean=.10*sin(3.*up+t.own.x*9.);
  return select(abs(redTurn(a-t.own.z-lean))/max(.02,half),9.,g>=tall);
}
fn redShape(t:RedTree,a:f32,h:f32)->RedShape{
  let R=t.foot.w;
  let seed=t.own.x;
  let log=t.wood.x==2.;
  let taper=pow(max(.0004,1.-max(0.,h)/t.rise.w),mix(.78,.62,red.form.y));
  let g=select(h-redGround(t,a),h,log);
  // Buttresses: broad round folds with a crease between them, no two alike.
  let w=a+.17*sin(2.*a+seed*17.)+.10*sin(3.*a+seed*41.);
  let sine=sin(.5*t.own.y*w+seed*9.);
  let lobe=sqrt(sine*sine+.012);
  let strong=.72+.28*sin(a+seed*23.)+.2*sin(2.*a+seed*31.);
  let k=select(exp(-g/(.66*R)),1.-.45*g/R,g<0.);
  let flare=red.form.x*select(1.,.8,log);
  var r=R*(taper+flare*k*(.13+.46*lobe*strong));
  // The folds run on up the trunk as long shallow flutes.
  r+=R*taper*(.085*(lobe-.62)*exp(-max(0.,g)/(4.2*R))*min(1.4,.4+flare)+.022*sin(3.*a+seed*13.+.09*h)+.018*sin(5.*a-seed*29.-.13*h));
  for(var i=0u;i<3u;i++){
    let d=seed*61.7+19.3*f32(i);
    if(hash(d)>.55||log){continue;}
    let size=R*(.15+.17*hash(d+3.1));
    let off=vec2f(redTurn(a-6.2832*hash(d+7.7))*R,h-R*(.9+4.6*hash(d+5.3)));
    let near=dot(off*vec2f(1.,.86),off)/(size*size);
    r+=size*.95*exp(-1.1*near)*(1.+.16*sin(off.x*9./size*.6)*sin(off.y*7./size*.6));
  }
  var burnt=0.;
  if(t.own.w>0.&&!log){
    let e=redArch(t,a,g);
    // Living wood rolls in around the rim of the scar.
    r+=.055*R*exp(-pow((e-1.16)/.17,2.));
    burnt=1.-smoothstep(.72,1.02,e);
    r-=burnt*(.34+.40*t.own.w)*R*(1.-.35*sat(g/(1.6*R)));
  }
  return RedShape(r,burnt,smoothstep(.02,.55,lobe));
}
fn redFrame(t:RedTree)->mat3x3f{
  let axis=t.rise.xyz;
  let level=select(vec3f(1.,0.,0.),vec3f(0.,1.,0.),abs(axis.y)<.7);
  let x=normalize(level-axis*dot(level,axis));
  return mat3x3f(x,axis,cross(x,axis));
}
fn redAxis(t:RedTree,m:mat3x3f,h:f32)->vec3f{
  let s=h/t.rise.w;
  return t.foot.xyz+m[1]*h+t.wood.z*(m[0]*sin(2.4*s+t.own.x*5.)+m[2]*sin(1.7*s+t.own.x*11.)
    -m[0]*sin(t.own.x*5.)-m[2]*sin(t.own.x*11.));
}
// The bark's own map: it winds a little and never runs dead straight.
fn redBarkUV(t:RedTree,a:f32,h:f32)->vec2f{
  let v=h/(2.*RED_TILE.x*red.bark.w);
  return vec2f(a/(2.*PI)*t.wood.y+(.10+.14*hash(t.own.x*7.))*v+.045*sin(2.1*v+t.own.x*40.)+.02*sin(5.3*v+a),v+hash(t.own.x*3.));
}
// Metres of relief on this trunk.
fn redRelief(t:RedTree)->f32{
  return RED_DEPTH*red.bark.x*red.bark.w*clamp(t.foot.w/1.9,.10,1.25);
}
const RED_TILE=vec2f(2.4,4.8);
const RED_DEPTH=.15;
const RED_SLOPE=6.;

struct RedSkin { p:vec3f, n:vec3f, at:vec4f }
fn redSkin(t:RedTree,a:f32,h:f32,pitch:f32)->RedSkin{
  let m=redFrame(t);
  let shape=redShape(t,a,h);
  let out=m[0]*cos(a)+m[2]*sin(a);
  let around=m[2]*cos(a)-m[0]*sin(a);
  let da=.03;
  let dh=.05*max(.4,t.foot.w);
  let ra=redShape(t,a+da,h).r;
  let rh=redShape(t,a,h+dh).r;
  let n=normalize(out*shape.r-around*(ra-shape.r)/da-m[1]*shape.r*(rh-shape.r)/dh);
  // Take from the relief only what this grid can carry.
  let uv=redBarkUV(t,a,h);
  let lod=max(0.,log2(pitch/(RED_TILE.x*red.bark.w)*f32(textureDimensions(redBark).x)));
  let bark=textureSampleLevel(redBark,redSampler,uv,lod).x;
  let r=shape.r+(1.-.8*shape.burnt)*redRelief(t)*(bark-.72);
  return RedSkin(redAxis(t,m,h)+out*max(.001,r),n,vec4f(a,h,shape.burnt,shape.r));
}
// A broken end: a splintered rim, then the dark inside of a hollow log or the
// jagged heart of a stump.
fn redEnd(t:RedTree,a:f32,s:f32,h:f32)->RedSkin{
  let m=redFrame(t);
  let side=select(-1.,1.,h>.5*t.wood.w);
  let out=m[0]*cos(a)+m[2]*sin(a);
  let around=m[2]*cos(a)-m[0]*sin(a);
  let r=redSkin(t,a,h,.1);
  let R=length(r.p-redAxis(t,m,h));
  let hollow=t.wood.x==2.;
  let rim=select(.0,.62,hollow);
  let q=vec2f(cos(a),sin(a));
  let jag=(noise(q*4.7+t.own.x*50.)-.35)*1.1+.6*(noise(q*13.+t.own.x*90.+3.*s)-.5);
  let share=select(1.-s,mix(1.,rim,min(1.,s*3.)),hollow);
  var deep=R*(.42*jag*smoothstep(0.,.25,s)-.10*s);
  if(hollow){deep=R*.30*jag*smoothstep(0.,.2,s)*(1.-smoothstep(.3,.5,s))-R*3.*smoothstep(.36,1.,s);}
  let inside=smoothstep(.33,.42,s)*select(0.,1.,hollow);
  let n=normalize(mix(m[1]*side+.5*out*(noise(q*9.+s*7.)-.5)+.5*around*(noise(q*21.+s*3.)-.5),-out,inside));
  return RedSkin(redAxis(t,m,h)+out*R*share+m[1]*side*deep,n,vec4f(a,h,inside,1.-s));
}
fn redCorner(part:RedPart,id:u32)->RedSkin{
  let t=red.trees[u32(part.span.x)];
  let n=u32(part.turn.z);
  let uv=vec2f(f32(id%(n+1u)),f32(id/(n+1u)))/f32(n);
  let a=part.turn.x+part.turn.y*(2.*uv.x-1.);
  if(part.span.w>0.){return redEnd(t,a,uv.y,part.span.y);}
  return redSkin(t,a,mix(part.span.y,part.span.z,uv.y),part.turn.w);
}
@vertex fn redwoodVS(part:RedPart,@builtin(vertex_index) id:u32)->RedWood{
  let s=redCorner(part,id);
  let p=warp(s.p);
  return RedWood(clip(p),p,s.n,u32(part.span.x),s.at,part.span.w);
}
@vertex fn redwoodSun(part:RedPart,@builtin(vertex_index) id:u32)->@builtin(position) vec4f{
  return g.light*vec4f(warp(redCorner(part,id).p),1.);
}

// ---------------------------------------------------------------- shading

struct RedBark { height:f32, slope:vec2f, tone:f32 }
fn redRead(c:vec4f)->RedBark{return RedBark(c.x,(c.yz-.5)*RED_SLOPE,c.w);}
// Two unequal wraps of the same bark, one or the other by turns, so that the
// eye never finds the tile again.
fn redWrap(t:RedTree,a:f32,uv:vec2f)->vec2f{
  return vec2f(uv.x+a/(2.*PI)-.31*uv.y+.37,1.13*uv.y+.41);
}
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
    let h=textureSampleGrad(redBark,redSampler,uv+run*rise*scale,1.5*dx,1.5*dy).x;
    open=min(open,1.-sat((h-height-rise)*5.));
  }
  return open;
}
@fragment fn redwoodFS(v:RedWood)->ZonePixel{
  let t=red.trees[v.tree];
  let a=v.at.x;
  let h=v.at.y;
  let uv=redBarkUV(t,a,h);
  let uv2=redWrap(t,a,uv);
  let dx=dpdx(uv); let dy=dpdy(uv);
  let dx2=dpdx(uv2); let dy2=dpdy(uv2);
  let view=normalize(scenePoint(g.eye.xyz)-v.p);
  let macro_n=normalize(v.n);
  let m=redFrame(t);
  var up=normalize(m[1]-macro_n*dot(m[1],macro_n));
  let around=cross(up,macro_n)*-1.;
  let one=redRead(textureSampleGrad(redBark,redSampler,uv,dx,dy));
  let two=redRead(textureSampleGrad(redBark,redSampler,uv2,dx2,dy2));
  let turn=smoothstep(.40,.60,redPatch(t,a,h,.55)+.25*(two.height-one.height));
  let bark=RedBark(mix(one.height,two.height,turn),mix(one.slope,two.slope,turn),mix(one.tone,two.tone,turn));
  let relief=redRelief(t)/RED_DEPTH/red.bark.w;
  let burnt=smoothstep(.15,.8,v.at.z);
  let slope=bark.slope*relief*mix(1.,.45,burnt);
  var n=normalize(macro_n-around*slope.x-up*slope.y);
  // A ridge seen edge-on must not turn its face away from the eye.
  n=normalize(n+view*max(0.,.04-dot(n,view)));
  let deep=1.-(1.-bark.height)*min(1.,relief*1.15);
  let g_=h-redGround(t,a);

  // Colour. The furrows keep the fresh red, the ridges weather to gray.
  let blotch=redPatch(t,a,h,.9);
  let broad=redPatch(t,a,h,.23);
  let sequoia=red.form.y;
  let fresh=mix(vec3f(.235,.083,.038),vec3f(.335,.125,.046),sequoia);
  let gray=mix(vec3f(.215,.170,.140),vec3f(.275,.200,.150),sequoia);
  let redness=sat(red.bark.y*1.25+.55*(blotch-.5)+.5*(broad-.5)-.35*smoothstep(.70,1.,bark.height)*(1.-red.bark.y));
  var paint=mix(gray,fresh,redness)*(.62+.72*bark.tone);
  paint=mix(paint*vec3f(.38,.26,.22),paint,smoothstep(.10,.80,deep));
  // The scar of an old fire runs up the trunk above its hollow.
  var soot=burnt;
  if(t.own.w>0.&&t.wood.x!=2.){
    let e=abs(redTurn(a-t.own.z))/(.16+.34*t.own.w);
    soot=max(soot,.92*(1.-smoothstep(.35,1.2,e+.5*(blotch-.5)))*(1.-smoothstep(1.2,3.6,g_/t.foot.w*mix(1.5,.8,t.own.w)))*t.own.w);
  }
  paint=mix(paint,vec3f(.016,.014,.013)*(.7+.9*bark.tone),.94*soot);
  var rough=mix(.82,.55,soot);
  if(v.cap>0.){
    let ring=.5+.5*sin(120.*v.at.w+6.*noise(vec2f(cos(a),sin(a))*3.));
    paint=mix(mix(vec3f(.20,.085,.040),vec3f(.36,.19,.10),ring*.5+.5*bark.tone),vec3f(.012,.009,.008),burnt);
    n=normalize(v.n);
  }
  // Moss keeps to the side of the falls and to whatever faces the sky.
  let wet=normalize(vec3f(red.floor.x,0.,red.floor.y)-vec3f(v.p.x,0.,v.p.z)+vec3f(1e-4));
  let lie=select(0.,.75,t.wood.x!=0.);
  let damp=.36*dot(macro_n,wet)+.85*max(0.,macro_n.y)*(1.+lie)+.55*exp(-max(0.,g_)/(1.1*t.foot.w))+.5*lie*macro_n.y;
  let moss=smoothstep(.62,.94,red.bark.z*1.12*(.52+damp)+.52*(blotch-.5)+.32*(bark.height-.5)-.1)*(1.-.8*soot);
  let tuft=noise(uv*vec2f(150.,260.));
  paint=mix(paint,mix(vec3f(.030,.050,.010),vec3f(.105,.135,.026),.45*tuft+.55*bark.tone),moss);
  let lichen=smoothstep(.66,.80,redPatch(t,a,h,3.1)+.22*(bark.height-.6))*smoothstep(.2,.7,red.bark.z)*(1.-moss)*(1.-soot)*(1.-sequoia*.7);
  paint=mix(paint,vec3f(.27,.31,.24)*(.7+.5*bark.tone),.55*lichen);
  let snow=red.floor.z*smoothstep(.40,.72,n.y+.35*(bark.height-.5)+.25*red.floor.z);
  paint=mix(paint,vec3f(.76,.85,.92),snow);
  // Log and roots are dark and glossy where the pool has wet them.
  let shoreline=1.-smoothstep(.03,.30,v.p.y-poolStage()+.12*(blotch-.5));
  paint*=mix(1.,.48,shoreline);
  rough=mix(rough,.34,shoreline);

  // Light.
  let toward=vec3f(dot(g.sun.xyz,around),dot(g.sun.xyz,up),dot(g.sun.xyz,macro_n));
  let scale=vec2f(1.,1.)*redRelief(t)/(RED_TILE*red.bark.w);
  let furrow=mix(redFurrowShade(uv,bark.height,toward,scale,dx,dy),1.,.75*moss);
  let crease=mix(.45,1.,sat(length(v.n)));
  let ao=mix(.20,1.,smoothstep(-.05,.85,deep))*mix(1.,.55,burnt)*mix(.55,1.,smoothstep(-.15,.8,g_+.2*bark.height));
  let nl=dot(n,g.sun.xyz);
  let day=lightColor()*shadow(v.p+macro_n*.05)*furrow;
  let ambient=.33+.67*g.ambient.x;
  let hemi=skyTint()*(.26+.18*n.y)*ambient+vec3f(.120,.105,.070)*(.55-.35*n.y)*ambient;
  let shade=1.-.38*red.form.w;
  var lit=paint*(hemi*ao*shade+day*.34*sat((nl+.10)/1.10));
  let gloss=mix(.30,1.,shoreline)*(1.-.7*moss);
  lit+=day*min(ggx(n,view,rough,.034),2.)*gloss*ao;
  // Sun on the ground and on the other trunks warms the shaded side.
  lit+=paint*lightColor()*.030*ao*(.6-.4*nl)*shade;
  lit+=rig(v.p,n,view,paint,rough)*ao+fireLight(v.p,n,view,paint,rough)*ao;
  lit*=mix(1.,.10,burnt*smoothstep(.0,1.,v.at.z));
  _=crease;
  return gradeSample(vec4f(atmospheric(v.p,gradeTarget(lit,g.plantGrade)),34.),Z_PLANTS,v.p.y,gradeRain(v.p.y),0.,v.pos.xy);
}

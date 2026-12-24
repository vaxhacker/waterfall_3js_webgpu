// Roots and foot: the flare with its folds, the burnt hollow, and the roots
// that run out over the ground.

// The arch of the burnt hollow: below 1 inside it.
fn redArch(t:RedTree,a:f32,up:f32)->f32{
  let tall=t.foot.w*mix(.7,1.75,t.own.w);
  let u=saturate(up/tall);
  let half=mix(.12,.40,t.own.w)*pow(max(0.,1.-pow(u,1.5)),.62);
  let lean=.10*sin(3.*u+t.own.x*9.);
  return select(abs(redTurn(a-t.own.z-lean))/max(.02,half),9.,up>=tall);
}
// Add the foot to a trunk of radius trunk.r.
fn redFootShape(t:RedTree,a:f32,h:f32,trunk:RedShape)->RedShape{
  if(t.wood.x==3.){return trunk;}
  var s=trunk;
  let R=t.foot.w;
  let seed=t.own.x;
  let up=redUp(t,a,h);
  // Buttresses: broad round folds with a crease between them, no two alike.
  let w=a+.17*sin(2.*a+seed*17.)+.10*sin(3.*a+seed*41.);
  let sine=sin(.5*t.own.y*w+seed*9.);
  let lobe=sqrt(sine*sine+.012);
  let strong=.72+.28*sin(a+seed*23.)+.2*sin(2.*a+seed*31.);
  let k=select(exp(-up/(.66*R)),1.-.45*up/R,up<0.);
  let flare=red.form.x*select(1.,.8,redLying(t));
  s.r+=R*flare*k*(.13+.46*lobe*strong);
  // The folds run on up the trunk as long shallow flutes.
  s.r+=trunk.r*.085*(lobe-.62)*exp(-max(0.,up)/(4.2*R))*min(1.4,.4+flare);
  s.fold=smoothstep(.02,.55,lobe);
  if(t.own.w>0.&&!redLying(t)){
    let e=redArch(t,a,up);
    // Living wood rolls in around the rim of the scar.
    s.r+=.055*R*exp(-pow((e-1.16)/.17,2.));
    s.burnt=1.-smoothstep(.72,1.02,e);
    s.r-=s.burnt*(.34+.40*t.own.w)*R*(1.-.35*saturate(up/(1.6*R)));
  }
  return s;
}
// Change the bark where the foot, the fire and the ground have worked on it.
fn redFootMatter(q:RedPoint,bark:RedMatter)->RedMatter{
  var m=bark;
  let t=q.t;
  let burnt=smoothstep(.15,.8,q.shape.burnt);
  // The scar of an old fire runs up the trunk above its hollow.
  var soot=burnt;
  if(t.own.w>0.&&!redLying(t)){
    let e=abs(redTurn(q.a-t.own.z))/(.16+.34*t.own.w);
    let rag=.5*(redPatch(t,q.a,q.h,.9)-.5);
    soot=max(soot,.92*t.own.w*(1.-smoothstep(.35,1.2,e+rag))*(1.-smoothstep(1.2,3.6,q.above/t.foot.w*mix(1.5,.8,t.own.w))));
  }
  m.paint=mix(m.paint,vec3f(.016,.014,.013)*(.7+.6*m.open),.94*soot);
  m.rough=mix(m.rough,.55,soot);
  m.open*=mix(1.,.10,burnt)*mix(.55,1.,smoothstep(-.15,.8,q.above));
  m.sun*=1.-.8*burnt;
  return m;
}

struct RedRoot {
  @location(0) span:vec4f, // tree, bearing, length, thickness
  @location(1) a:vec4f,    // ground under it at five places, metres above the foot of the tree
  @location(2) b:vec4f,    // the fifth, seed, columns, rows
}
struct RedRootSkin { p:vec3f, n:vec3f }
// A stand-in: a root that leaves the flare and dives into the ground.
fn redRootSkin(root:RedRoot,id:u32)->RedRootSkin{
  let t=red.trees[u32(root.span.x)];
  let columns=u32(root.b.z);
  let uv=vec2f(f32(id%(columns+1u))/root.b.z,f32(id/(columns+1u))/root.b.w);
  let along=uv.y;
  let bearing=root.span.y+.5*sin(3.*along+root.b.y*20.)*along;
  var level=array<f32,5>(root.a.x,root.a.y,root.a.z,root.a.w,root.b.x);
  let k=min(3u,u32(along*4.));
  let ground=mix(level[k],level[k+1u],along*4.-f32(k));
  let start=redShape(t,root.span.y,redGround(t,root.span.y)).r*.8;
  let thick=root.span.w*(1.-.8*along);
  let dir=vec3f(cos(bearing),0.,sin(bearing));
  let side=vec3f(-dir.z,0.,dir.x);
  let turn=2.*PI*uv.x;
  let n=side*cos(turn)+vec3f(0.,1.,0.)*sin(turn);
  let middle=t.foot.xyz+dir*(start+along*root.span.z)+vec3f(0.,ground+thick*mix(.35,-1.1,along*along),0.);
  return RedRootSkin(middle+n*thick,n);
}
struct RedRootOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) n:vec3f }
@vertex fn redRootVS(root:RedRoot,@builtin(vertex_index) id:u32)->RedRootOut{
  let s=redRootSkin(root,id);
  let p=warp(s.p);
  return RedRootOut(clip(p),p,s.n);
}
@vertex fn redRootSun(root:RedRoot,@builtin(vertex_index) id:u32)->@builtin(position) vec4f{
  return redSunPlace(warp(redRootSkin(root,id).p));
}
@fragment fn redRootFS(v:RedRootOut)->ZonePixel{
  let n=normalize(v.n);
  let paint=mix(vec3f(.15,.10,.07),vec3f(.06,.08,.02),red.bark.z*redDamp(v.p,n,0.,1.));
  return redPixel(RedMatter(paint,n,.8,.3,.8,1.,0.),v.p,n,v.pos);
}

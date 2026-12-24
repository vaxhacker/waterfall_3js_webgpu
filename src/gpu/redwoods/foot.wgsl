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

// A root: five points along its middle, measured from the foot of the tree.
struct RedRoot {
  @location(0) head:vec4f, // tree, seed, length, 1 where it leaves the trunk and 0 for a fork
  @location(1) a:vec4f, @location(2) b:vec4f, @location(3) c:vec4f, @location(4) d:vec4f, @location(5) e:vec4f, // ground, half the width
  @location(6) mesh:vec4f, // columns, rows
}
struct RedRootSkin { p:vec3f, n:vec3f, dir:vec3f, at:vec3f } // at: metres around, metres along, metres above the ground
fn redRootSkin(root:RedRoot,id:u32)->RedRootSkin{
  let t=red.trees[u32(root.head.x)];
  let columns=u32(root.mesh.x);
  let uv=vec2f(f32(id%(columns+1u))/root.mesh.x,f32(id/(columns+1u))/root.mesh.y);
  // One smooth line through all points.
  var knots=array<vec4f,7>(2.*root.a-root.b,root.a,root.b,root.c,root.d,root.e,2.*root.e-root.d);
  let k=min(3u,u32(uv.y*4.));
  let f=uv.y*4.-f32(k);
  let k0=knots[k]; let k1=knots[k+1u]; let k2=knots[k+2u]; let k3=knots[k+3u];
  let line=k1+.5*f*(k2-k0+f*(2.*k0-5.*k1+4.*k2-k3+f*(3.*(k1-k2)+k3-k0)));
  let run=.5*(k2-k0+2.*f*(2.*k0-5.*k1+4.*k2-k3)+3.*f*f*(3.*(k1-k2)+k3-k0));
  let dir=normalize(run.xyz);
  let side=normalize(vec3f(-dir.z,0.,dir.x));
  let up=cross(side,dir);
  let along=uv.y*root.head.z;
  let wide=line.w;
  // A tall fin where it carries on the buttress, a low back farther out.
  let tall=wide*(.85+1.5*root.head.w*exp(-along/(.35*t.foot.w)));
  let seed=root.head.y*50.;
  let sink=mix(.10,-1.1,smoothstep(.55,1.,uv.y))+.30*uv.y*(sin(7.*uv.y+seed)-.6);
  let turn=2.*PI*uv.x-.5*PI; // the seam is underneath
  let q=vec2f(cos(turn),sin(turn));
  let lump=1.+.22*(noise(vec2f(seed+q.x*1.3,along*1.6/max(.2,wide)+q.y*1.3))-.5);
  let p=t.foot.xyz+line.xyz+up*tall*sink+(side*q.x*wide+up*q.y*tall)*lump;
  let n=normalize(side*q.x*tall+up*q.y*wide);
  return RedRootSkin(p,n,dir,vec3f(turn*wide,along,p.y-t.foot.y-line.y));
}
struct RedRootOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) n:vec3f, @location(2) dir:vec3f, @location(3) at:vec3f, @location(4) @interpolate(flat) seed:f32 }
@vertex fn redRootVS(root:RedRoot,@builtin(vertex_index) id:u32)->RedRootOut{
  let s=redRootSkin(root,id);
  let p=warp(s.p);
  return RedRootOut(clip(p),p,s.n,s.dir,s.at,root.head.y);
}
@vertex fn redRootSun(root:RedRoot,@builtin(vertex_index) id:u32)->@builtin(position) vec4f{
  return redSunPlace(warp(redRootSkin(root,id).p));
}
// Thinner bark than the trunk has, worn smooth, with litter and moss on its back.
@fragment fn redRootFS(v:RedRootOut)->ZonePixel{
  let face=normalize(v.n);
  let pixel=max(length(dpdx(v.p)),length(dpdy(v.p)));
  let salt=v.seed*170.;
  // Straps along the root and the fibres in them, each until it is as small as a pixel.
  let strap=mix(.5,noise(vec2f(v.at.x*9.+salt,v.at.y*.9)),1.-smoothstep(.02,.07,pixel));
  let fibre=mix(.5,noise(vec2f(v.at.x*46.-salt,v.at.y*3.1)),1.-smoothstep(.004,.014,pixel));
  let across=normalize(cross(v.dir,face));
  let slope=(strap-mix(.5,noise(vec2f((v.at.x+.02)*9.+salt,v.at.y*.9)),1.-smoothstep(.02,.07,pixel)))*3.2
    +(fibre-mix(.5,noise(vec2f((v.at.x+.004)*46.-salt,v.at.y*3.1)),1.-smoothstep(.004,.014,pixel)))*1.6;
  var n=normalize(face+across*slope*red.bark.x);
  let fresh=saturate(.35+.7*(red.bark.y-.5)+.5*(strap-.5));
  var paint=mix(vec3f(.205,.165,.135),vec3f(.270,.120,.058),fresh)*(.45+.55*strap+.55*fibre);
  // Needles lie on its back and bank up along its sides.
  let patchy=noise(v.p.xz*2.3+salt)-.5;
  let litter=saturate(smoothstep(.55,.95,face.y+.5*patchy)+1.-smoothstep(.0,.09,v.at.z+.10*patchy))*.85;
  paint=mix(paint,vec3f(.120,.060,.030)*(.45+1.1*fibre),litter);
  let damp=redDamp(v.p,face,v.at.z,.8);
  let amount=red.bark.z*mix(1.,.45,redSequoia());
  var thin=0.;
  if(amount*damp>.03){
    let skin=mossSkin(FEATHER,v.p,face,saturate(.2+.8*damp),saturate(.55-.6*dot(face,g.sun.xyz)),min(1.,amount),.5,7.+salt,.7*pixel);
    let moss=.9*smoothstep(.15,.75,skin.cover)*(1.-.6*litter);
    paint=mix(paint,max(skin.color,vec3f(.024,.036,.009)),moss);
    n=normalize(mix(n,skin.normal,.8*moss));
    thin=.3*moss;
  }
  paint=mix(paint,vec3f(.76,.85,.92),redSnow(n,strap));
  let shore=redShore(v.p,strap);
  paint*=mix(1.,.48,shore);
  // The ground and the root itself keep the sky off its flanks.
  let open=mix(.22,1.,smoothstep(-.02,.30,v.at.z))*mix(.55,1.,smoothstep(-.4,.7,face.y))*mix(.7,1.,strap);
  return redPixel(RedMatter(paint,n,mix(.86,.34,shore),mix(.2,1.,shore),open,1.,thin),v.p,face,v.pos);
}

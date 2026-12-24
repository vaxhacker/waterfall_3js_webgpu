// The forest floor: sword ferns, sorrel, and the broken ends of logs and stumps.
struct RedFern {
  @location(0) root:vec4f, // where the plant stands, seed
  @location(1) form:vec4f, // length of a frond, fronds, pieces along one, metres a pixel covers from a metre away
}
struct RedFernOut {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) n:vec3f,
  @location(2) uv:vec2f,
  @location(3) @interpolate(flat) look:vec3f, // seed of the frond, dead, 0 outside to 1 in the middle
}
// Corner of a quad, going around.
fn redCorner4(id:u32)->vec2f{return vec2f(f32((id%4u)==1u||(id%4u)==2u),f32((id%4u)>1u));}
// A whole fern: fronds that rise from one crown, arch over and hang. Each has two
// halves that meet in a shallow fold.
@vertex fn redFernVS(fern:RedFern,@builtin(vertex_index) id:u32)->RedFernOut{
  let quad=id/4u;
  let pieces=u32(fern.form.z);
  let frond=quad/(2u*pieces);
  let right=f32((quad/pieces)%2u);
  let corner=redCorner4(id);
  let u=(f32(quad%pieces)+corner.y)/fern.form.z;
  let x=.5*(corner.x+right)-.5; // across, -.5 to .5
  let hand=2.*right-1.;
  let seed=fern.root.w*97.+f32(frond)*7.31;
  let c1=hash(seed);
  let c2=hash(seed+3.7);
  let c3=hash(seed+9.1);
  // The youngest stand in the middle, the oldest lie on the ground and turn brown.
  let inner=(f32(frond)+.5)/fern.form.y;
  let dead=step(inner,.16)*step(.35,c3);
  let a=2.39996*f32(frond)+.7*(c1-.5)+fern.root.w*6.28;
  let long=fern.form.x*(.78+.34*c2)*mix(1.,.72,inner*inner);
  let rise=mix(.42,1.32,inner)+.22*(c3-.5)-.35*dead;
  let droop=mix(.95,.42,inner)*(.85+.3*c1);
  let out=vec3f(cos(a),0.,sin(a));
  let twist=.35*(c2-.5)*u;
  let side=vec3f(-out.z,0.,out.x)*cos(twist)+vec3f(0.,sin(twist),0.);
  let reach=long*(cos(rise)*u+.30*u*u*(1.-.4*u));
  let lift=long*(sin(rise)*u-.62*droop*u*u);
  // How the arc goes on from here.
  let along=normalize(out*(cos(rise)+.6*u-.36*u*u)+vec3f(0.,sin(rise)-1.24*droop*u,0.));
  let wide=max(.18*long,1.6*fern.form.w*distance(fern.root.xyz,scenePoint(g.eye.xyz)));
  let sway=redWind(fern.root.xyz,fern.root.w,.55*long*u*u);
  let p=fern.root.xyz+out*(.02+reach)+vec3f(0.,.02+lift+abs(x)*.30*wide,0.)+side*x*wide+sway;
  let n=normalize(cross(along,side+vec3f(0.,.30*hand,0.)));
  let q=warp(p);
  return RedFernOut(clip(q),q,select(n,-n,n.y<0.),vec2f(x+.5,1.-u),vec3f(c1,dead,inner));
}
@fragment fn redFernFS(v:RedFernOut)->ZonePixel{
  let leaf=textureSample(redFloor,redSampler,v.uv,0);
  if(leaf.a<.38){discard;}
  let view=redView(v.p);
  let face=normalize(v.n);
  let n=select(-face,face,dot(face,view)>0.);
  let along=1.-v.uv.y;
  let young=smoothstep(.5,1.,v.look.z);
  var paint=mix(vec3f(.026,.070,.014),vec3f(.062,.130,.022),.65*young+.35*v.look.x)*(.55+.95*leaf.r);
  paint=mix(paint,vec3f(.130,.074,.032)*(.6+.7*leaf.r),max(leaf.b*.6,v.look.y));
  // Little sky reaches the heart of the plant.
  let open=mix(.20,1.,smoothstep(0.,.55,along))*mix(.75,1.,v.look.z);
  return redPixel(RedMatter(mix(paint,vec3f(.76,.85,.92),redSnow(n,leaf.r)),n,.48,.35*(1.-v.look.y),open,mix(.35,1.,open),.8*leaf.g*(1.-v.look.y)),v.p,n,v.pos);
}

// A mat of redwood sorrel: folded leaves of three hearts, level above the ground.
struct RedSorrel {
  @location(0) root:vec4f, // middle on the ground, seed
  @location(1) form:vec4f, // slope of the ground in x and z, radius, leaves
  @location(2) more:vec4f, // metres a pixel covers from a metre away
}
struct RedSorrelOut {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) n:vec3f,
  @location(2) uv:vec2f,
  @location(3) @interpolate(flat) look:vec2f, // seed of the leaf, height in the mat
}
@vertex fn redSorrelVS(sorrel:RedSorrel,@builtin(vertex_index) id:u32)->RedSorrelOut{
  let i=f32(id/4u);
  let seed=sorrel.root.w*311.+i*1.618;
  let c1=hash(seed);
  let c2=hash(seed+5.3);
  let c3=hash(seed+11.9);
  let c4=hash(seed+23.1);
  // A sunflower's order covers the ground evenly at any number of leaves.
  let share=sqrt((i+.5)/sorrel.form.w);
  let a=2.39996*i+sorrel.root.w*6.28;
  let rag=.70+.45*noise(vec2f(cos(a),sin(a))*1.4+sorrel.root.w*80.);
  let at=vec2f(cos(a),sin(a))*sorrel.form.z*share*rag+.10*(vec2f(c1,c2)-.5);
  let far=distance(sorrel.root.xyz,scenePoint(g.eye.xyz))*sorrel.more.x;
  let size=max(mix(.075,.125,c3)*min(2.6,sqrt(150./sorrel.form.w)),2.2*far);
  let high=mix(.05,.15,c2)*(1.-.5*share*share);
  let tilt=(vec2f(c3,c4)-.5)*.5;
  let turn=6.28*c4;
  let q=(redCorner4(id)-.5)*size;
  let leaf=vec2f(cos(turn)*q.x-sin(turn)*q.y,sin(turn)*q.x+cos(turn)*q.y);
  let sway=redWind(sorrel.root.xyz,sorrel.root.w,.05);
  let p=sorrel.root.xyz+vec3f(at.x+leaf.x,high+dot(sorrel.form.xy,at)+dot(tilt+.6*sorrel.form.xy,leaf),at.y+leaf.y)+sway;
  let w=warp(p);
  return RedSorrelOut(clip(w),w,normalize(vec3f(-tilt.x,1.,-tilt.y)),redCorner4(id),vec2f(c1,high/.15));
}
@fragment fn redSorrelFS(v:RedSorrelOut)->ZonePixel{
  let leaf=textureSample(redFloor,redSampler,v.uv,1);
  if(leaf.a<.38){discard;}
  let view=redView(v.p);
  let face=normalize(v.n);
  let n=select(-face,face,dot(face,view)>0.);
  let below=step(dot(face,view),0.);
  var paint=mix(vec3f(.042,.105,.020),vec3f(.078,.160,.034),v.look.x)*(.45+1.1*leaf.r);
  paint=mix(paint,vec3f(.085,.050,.052),.5*below);
  let open=mix(.40,1.,v.look.y);
  return redPixel(RedMatter(mix(paint,vec3f(.76,.85,.92),redSnow(n,leaf.r)),n,.5,.3,open,open,.7*leaf.g),v.p,n,v.pos);
}

struct RedCut { @location(0) cut:vec4f } // tree, place along the axis, cells around, cells inward
struct RedCutSkin { p:vec3f, n:vec3f, at:vec2f }
// A broken end: a splintered rim, then the dark inside of a log or the jagged
// heart of a stump or a snapped top.
fn redCutSkin(cut:RedCut,id:u32)->RedCutSkin{
  let t=red.trees[u32(cut.cut.x)];
  let h=cut.cut.y;
  let around=u32(cut.cut.z);
  let a=2.*PI*f32(id%(around+1u))/cut.cut.z;
  let s=f32(id/(around+1u))/cut.cut.w;
  let m=redFrame(t);
  let side=select(-1.,1.,h>.5*t.wood.w);
  let out=m[0]*cos(a)+m[2]*sin(a);
  let R=redShape(t,a,h).r;
  let q=vec2f(cos(a),sin(a));
  let jag=(noise(q*4.7+t.own.x*50.)-.35)*1.1+.6*(noise(q*13.+t.own.x*90.+3.*s)-.5);
  let hollow=redLying(t);
  let share=select(1.-s,mix(1.,.62,min(1.,s*3.)),hollow);
  var deep=R*(.42*jag*smoothstep(0.,.25,s)-.10*s);
  if(hollow){deep=R*.30*jag*smoothstep(0.,.2,s)*(1.-smoothstep(.3,.5,s))-R*3.*smoothstep(.36,1.,s);}
  let inside=smoothstep(.33,.42,s)*select(0.,1.,hollow);
  let n=normalize(mix(m[1]*side+.5*out*(noise(q*9.+s*7.)-.5),-out,inside));
  return RedCutSkin(redAxis(t,m,h)+out*R*share+m[1]*side*deep,n,vec2f(share,inside));
}
struct RedCutOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) n:vec3f, @location(2) at:vec2f }
@vertex fn redCutVS(cut:RedCut,@builtin(vertex_index) id:u32)->RedCutOut{
  let s=redCutSkin(cut,id);
  let p=warp(s.p);
  return RedCutOut(clip(p),p,s.n,s.at);
}
@vertex fn redCutSun(cut:RedCut,@builtin(vertex_index) id:u32)->@builtin(position) vec4f{
  return redSunPlace(warp(redCutSkin(cut,id).p));
}
@fragment fn redCutFS(v:RedCutOut)->ZonePixel{
  let n=normalize(v.n);
  let paint=mix(vec3f(.27,.13,.07),vec3f(.012,.009,.008),v.at.y);
  return redPixel(RedMatter(paint,n,.85,.2,mix(.8,.1,v.at.y),1.-v.at.y,0.),v.p,n,v.pos);
}

// Ground for a tree that is shown on its own: needles and moss around the
// foot, out to where the fog takes them. 96 cells around, rings that widen.
struct RedSoilOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) gap:f32 } // metres to the wood
@vertex fn redSoilVS(@location(0) soil:vec4f,@builtin(vertex_index) id:u32)->RedSoilOut{ // cells around, rings, radius
  let t=red.trees[0];
  let around=u32(soil.x);
  let a=2.*PI*f32(id%(around+1u))/soil.x;
  let s=f32(id/(around+1u))/soil.y;
  let wood=redShape(t,a,.1).r;
  let gap=(soil.z-wood)*s*s*s-.25*(1.-s);
  let at=t.foot.xz+vec2f(cos(a),sin(a))*(wood+gap);
  // Fallen needles bank up against the foot.
  let y=t.foot.y+.20*exp(-max(0.,gap)/.55)+smoothstep(0.,2.,gap)*(.30*noise(at*.35)+.12*noise(at*1.3)-.21);
  let p=vec3f(at.x,y,at.y);
  return RedSoilOut(clip(p),p,gap);
}
@fragment fn redSoilFS(v:RedSoilOut)->ZonePixel{
  let q=v.p.xz;
  let grain=length(fwidth(q));
  // Fine litter fades before it is smaller than a pixel.
  let litter=mix(.5,.55*noise(q*31.)+.45*noise(q*67.+9.),1.-smoothstep(.006,.022,grain));
  let clump=mix(.5,noise(q*7.3),1.-smoothstep(.04,.14,grain));
  let moss=smoothstep(.50,.72,.65*noise(q*.9+3.)+.35*clump+.12*red.bark.z-.10);
  var n=normalize(cross(dpdy(v.p),dpdx(v.p)));
  n=normalize(select(-n,n,n.y>0.)+.5*vec3f(litter-.5,0.,clump-.5));
  let paint=mix(vec3f(.115,.058,.030)*(.45+1.1*litter),vec3f(.040,.066,.013)*(.5+litter),moss);
  // The trunk keeps the sun off a strip behind it, and the sky off its foot.
  let sun=normalize(g.sun.xz);
  let off=q-red.trees[0].foot.xz;
  let wide=red.trees[0].foot.w*1.1;
  let dark=(1.-smoothstep(.8*wide,1.25*wide,abs(dot(off,vec2f(-sun.y,sun.x)))))*smoothstep(0.,wide,-dot(off,sun));
  let open=1.-.8*exp(-max(0.,v.gap)/.6);
  return redPixel(RedMatter(mix(paint,vec3f(.76,.85,.92),redSnow(n,clump)),n,.8,.1*moss,open,(1.-dark)*open,0.),v.p,vec3f(0.,1.,0.),v.pos);
}

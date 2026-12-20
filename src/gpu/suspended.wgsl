// Instanced liquid lenses over the finished waterfall and pool.
// Center + equatorial radius, polar radius + dye + phase + volume radius,
// optional partner + blend length.
struct Globule {
  ball:vec4f,
  form:vec4f,
  link:vec4f, // neighbour, blend length, impulse age, reserved
  strike:vec4f, // outward normal at impact, strength
}
struct Suspension {
  liquid:vec4f, // index, mirror, absorption, inherited material
  hue:vec4f, // hue, spread, amount, emission
  finish:vec4f, // roughness, ripple, light, image distance
  film:vec4f, // dispersion, strength, thickness, quality
  counts:vec4f,
  drops:array<Globule,96>,
}
@group(1) @binding(0) var imageBehind:texture_2d<f32>;
@group(1) @binding(1) var<uniform> groupLens:Suspension;

struct OrbWindow {
  @builtin(position) clip:vec4f,
  @location(0) uv:vec2f,
  @location(1) @interpolate(flat) index:u32,
}
struct OrbPixel {
  @location(0) color:vec4f,
  @builtin(frag_depth) depth:f32,
  @location(1) dry:vec4f,
  @location(2) wet:vec4f,
}
fn orbScale(d:Globule)->vec3f { return vec3f(d.ball.w,d.form.x,d.ball.w); }
fn orbBound(d:Globule)->f32 {return max(d.ball.w,d.form.x);}
fn orbFlip()->vec3f {return vec3f(1.,1.-2.*g.detail.z,1.);}
fn partner(d:Globule)->Globule{return groupLens.drops[u32(max(0.,d.link.x-1.))];}

@vertex fn sphereVS(@builtin(vertex_index) id:u32, @builtin(instance_index) index:u32)->OrbWindow {
  let d=groupLens.drops[index];
  let empty=OrbWindow(vec4f(-2.,-2.,0.,1.),vec2f(0.),index);
  if(d.link.x<0.){return empty;}
  var c=d.ball.xyz;
  var r=orbBound(d);
  if(d.link.x>0.){
    let b=partner(d);
    let offset=b.ball.xyz-c;
    let lengthAB=max(1e-6,length(offset));
    let bound=max(max(r,orbBound(b)),.5*(lengthAB+r+orbBound(b)));
    c+=offset*sat((bound-r)/lengthAB);
    r=bound+.55*d.link.y;
  }
  // Bound the full 3-D cluster in homogeneous clip space. Intersecting
  // the near plane promotes only that cluster to a full-screen quad.
  let q=g.vp*vec4f(c*orbFlip(),1.);
  if(q.w+r<=.07){return empty;}
  var lo=vec2f(-1.);
  var hi=vec2f(1.);
  if(q.w>r+.07){
    let range=r*vec2f(length(vec3f(g.vp[0].x,g.vp[1].x,g.vp[2].x)),
                       length(vec3f(g.vp[0].y,g.vp[1].y,g.vp[2].y)));
    let left=q.xy-range;
    let right=q.xy+range;
    lo=max(lo,min(left/(q.w+r),left/(q.w-r)));
    hi=min(hi,max(right/(q.w+r),right/(q.w-r)));
    if(any(lo>=hi)){return empty;}
  }
  let unit=vec2f(select(0.,1.,id==1u||id==4u||id==5u),select(0.,1.,id==2u||id==3u||id==5u));
  let ndc=mix(lo,hi,unit);
  return OrbWindow(vec4f(ndc,0.,1.),ndc*vec2f(.5,-.5)+.5,index);
}

// Solve both intersections in the local metric. Projection to the line's
// closest point avoids cancellation for millimetre beads far from the eye.
fn sphereChord(origin:vec3f,dir:vec3f,center:vec3f,axes:vec3f)->vec2f {
  let u=(origin-center)/axes;
  let v=dir/axes;
  let a=dot(v,v);
  let midpoint=-dot(u,v)/a;
  let closest=u+v*midpoint;
  let residual=1.-dot(closest,closest);
  if(residual<=0.){return vec2f(1e6,-1e6);}
  let halfChord=sqrt(residual/a);
  return vec2f(midpoint-halfChord,midpoint+halfChord);
}
fn ellipsoidNormal(p:vec3f,d:Globule)->vec3f{
  let scale=orbScale(d);
  return normalize((p-d.ball.xyz)/(scale*scale));
}
fn orbDistance(p:vec3f,d:Globule)->f32 {
  return (length((p-d.ball.xyz)/orbScale(d))-1.)*min(d.form.x,d.ball.w);
}
// A bounded polynomial smooth minimum makes the neck differentiable.
// Distance and gradient use the same blend, including unequal radii.
fn fused(p:vec3f,a:Globule,b:Globule)->vec2f{
  let sa=orbDistance(p,a);
  let sb=orbDistance(p,b);
  let k=max(.00001,a.link.y);
  let weight=sat(.5+.5*(sa-sb)/k);
  return vec2f(mix(sa,sb,weight)-k*weight*(1.-weight),weight);
}
fn pairGradient(p:vec3f,a:Globule)->vec3f{
  let scale=orbScale(a);
  let delta=(p-a.ball.xyz)/scale;
  return delta/max(length(delta),.000001)/scale*min(a.form.x,a.ball.w);
}
// Restrict tracing to a joined pair. All isolated lenses use just the
// analytic entry and exit. The bracket limits work even on grazing rays.
fn pairFirst(origin:vec3f, dir:vec3f, a:Globule, b:Globule, lower:f32)->f32{
  let ae=orbScale(a)*(1.+.251*a.link.y/min(a.ball.w,a.form.x));
  let be=orbScale(b)*(1.+.251*a.link.y/min(b.ball.w,b.form.x));
  let ta=sphereChord(origin,dir,a.ball.xyz,ae);
  let tb=sphereChord(origin,dir,b.ball.xyz,be);
  let stop=max(ta.y,tb.y);
  var t=max(lower,min(ta.x,tb.x));
  if(t>stop){return -1.;}
  let tolerance=max(.000015,.00033*min(a.form.w,b.form.w));
  let limit=select(26u,44u,groupLens.film.w>=2.);
  for(var i=0u;i<limit;i++){
    let d=fused(origin+dir*t,a,b).x;
    if(d<tolerance){return t;}
    t+=d;
    if(t>stop){break;}
  }
  let ta0=sphereChord(origin,dir,a.ball.xyz,orbScale(a)).x;
  let tb0=sphereChord(origin,dir,b.ball.xyz,orbScale(b)).x;
  let t0=min(ta0,tb0);
  if(t0>=lower && t0<1e5){return t0;}
  return -1.;
}

// The back buffer holds the scene before the lenses. Off-screen directions
// and the reflected pass use the same filtered environment as the pool.
fn orbView(p:vec3f,dir:vec3f,rough:f32)->vec3f{
  let skyColor=environment(dir,rough);
  if(g.detail.z>0.){return skyColor;}
  let pr=g.vp*vec4f(p+dir*groupLens.finish.w,1.);
  if(pr.w<=.07){return skyColor;}
  let uv=pr.xy/pr.w*vec2f(.5,-.5)+.5;
  let edge=min(uv,1.-uv);
  let weight=smoothstep(0.,.068,min(edge.x,edge.y));
  let sample=textureSampleLevel(imageBehind,linear,sat2Orb(uv),0.).rgb;
  return mix(skyColor,sample,weight);
}
fn sat2Orb(v:vec2f)->vec2f{return clamp(v,vec2f(.001),vec2f(.999));}

// Trace the refracted ray through an ellipsoid. TIR at the far boundary
// redirects the ray for one internal bounce before the environment fallback.
fn orbTransmit(p:vec3f,dir:vec3f,n:vec3f,eta:f32,a:Globule,coat:vec3f)->vec3f{
  let inner=refract(dir,n,1./eta);
  let b=partner(a);
  var lengthA=sphereChord(p,inner,a.ball.xyz,orbScale(a)).y;
  var lengthB=-1.;
  if(a.link.x>0.){
    let interval=sphereChord(p,inner,b.ball.xyz,orbScale(b));
    if(lengthA<0.||interval.x<=lengthA+a.link.y*.5){lengthB=interval.y;}
  }
  var lens=a;
  if(lengthB>lengthA){lens=b;}
  var path=max(lengthA,lengthB);
  // A ray on the bridge alone can miss both undeformed surfaces.
  if(path<=0.){path=max(.00001,a.link.y*.5);}
  var exit=p+inner*path;
  var outward=ellipsoidNormal(exit,lens);
  if(a.link.x>0.){
    let v=fused(exit,a,b);
    let blended=mix(pairGradient(exit,a),pairGradient(exit,b),v.y);
    if(dot(blended,inner)>.22) {
      exit-=inner*clamp(v.x/dot(blended,inner),-.49*a.link.y,.49*a.link.y);
      outward=normalize(blended);
    }
  }
  var outgoing=refract(inner,-outward,eta);
  var weight=1.;
  if(dot(outgoing,outgoing)<.1){
    let bounce=reflect(inner,outward);
    let hop=max(.00001,sphereChord(exit,bounce,lens.ball.xyz,orbScale(lens)).y);
    path+=hop;
    exit+=bounce*hop;
    outward=ellipsoidNormal(exit,lens);
    outgoing=refract(bounce,-outward,eta);
    if(dot(outgoing,outgoing)<.1){outgoing=reflect(dir,n);weight=.38;}
  }
  let clarity=exp(-groupLens.liquid.z*path*(1.04-coat));
  let background=orbView(exit,outgoing,groupLens.finish.x);
  return weight*mix(.088*coat,background,clarity);
}

@fragment fn sphereFS(v:OrbWindow)->OrbPixel{
  let a=groupLens.drops[v.index];
  let flip=orbFlip();
  let eye=g.eye.xyz*flip;
  let dir=ray(v.uv)*flip;
  let b=partner(a);
  let span=sphereChord(eye,dir,a.ball.xyz,orbScale(a));
  var distanceTo=span.x;
  var interior=false;
  if(a.link.x>0.){
    distanceTo=pairFirst(eye,dir,a,b,.0001);
  }else if(distanceTo<.07){
    distanceTo=span.y;
    interior=true;
  }
  if(distanceTo<=0.||distanceTo>1e5){discard;}
  let p=eye+dir*distanceTo;
  let point=g.vp*vec4f(p*flip,1.);
  if(point.w<=.07||point.z>point.w||point.z<0.||p.y<-.002){discard;}
  var n=ellipsoidNormal(p,a);
  var form=a.form;
  var impact=a.strike;
  var age=a.link.z;
  if(a.link.x>0.){
    let weight=fused(p,a,b).y;
    n=normalize(mix(pairGradient(p,a),pairGradient(p,b),weight));
    form=mix(form,b.form,weight);
    if(weight>.5){impact=b.strike; age=b.link.z;}
  }
  if(interior || dot(n,dir)>0.){n=-n;}
  let ripple=groupLens.finish.y;
  let rough=groupLens.finish.x;
  let t=form.z+g.eye.w;
  let delta=sin(n.yzx*13.+n.zxy*7.+t*1.4+2.*sin(n.xyz*4.2-.72*t));
  let wave=delta+.36*sin(n.zxy*30.-n*21.-t*2.17+delta);
  let view=-dir;
  let incidence=sat(dot(n,view));
  n=normalize(n+(wave-n*dot(wave,n))*ripple*smoothstep(.04,.48,incidence));
  if(impact.w>.0001){
    // Geodesic distance to the strike on the unit ellipsoid. Propagate a
    // short damped packet, then a much softer return from the far pole.
    let arc=acos(clamp(dot(impact.xyz,n),-1.,1.));
    let velocity=clamp(4.1*inverseSqrt(max(.08,form.w)),2.9,10.);
    let d=arc-age*velocity;
    let reflected=6.283185-arc-age*velocity;
    let packet=sin(d*18.)*exp(-5.8*d*d)-.28*sin(reflected*15.)*exp(-3.6*reflected*reflected);
    let slope=impact.xyz-n*dot(impact.xyz,n);
    n=normalize(n+slope*clamp(impact.w,0.,2.)*.41*packet*smoothstep(.025,.24,incidence));
  }
  let mu=sat(dot(n,view));
  let h=groupLens.hue.x+groupLens.hue.y*form.y;
  let pigment=.5+.5*cos(2.*PI*h+vec3f(0.,-2.0944,2.0944));
  let poured=mix(g.tint.rgb,g.ingredient.rgb,g.blend.x);
  let dye=mix(mix(vec3f(1.),pigment,groupLens.hue.z),clamp(poured,vec3f(.008),vec3f(1.)),groupLens.liquid.w);
  let eta=groupLens.liquid.x;
  let metal=groupLens.liquid.y;
  let intensity=groupLens.finish.z;
  let specDirection=reflect(dir,n);
  let visibility=shadow(p);
  let f0=(eta-1.)/(eta+1.);
  let fresnel=schlick(f0*f0,mu);
  let spec=mix(fresnel,metalPower(mu),metal);
  let r=vec3f(1.)+groupLens.film.y*cos(4.*PI*1.36*groupLens.film.z*
       (1.+.047*delta.x+.023*delta.z)*sqrt(.46+.54*mu*mu)/vec3f(650.,535.,451.));
  let light=ggx(n,view,max(.052,rough),mix(f0*f0,.62,metal))*visibility;
  let environmentLight=environment(specDirection,rough)+fixtureReflection(p,specDirection,rough);
  let reflected=intensity*(r*environmentLight*spec+min(vec3f(17.),lightColor()*light));
  var color=reflected*mix(vec3f(1.),sqrt(dye),.81*metal);
  if(metal<1.){
    var through=orbTransmit(p,dir,n,eta,a,dye);
    if(groupLens.film.x>.00001 && g.detail.z==0.){
      let spread=groupLens.film.x;
      let red=orbTransmit(p,dir,n,max(1.,eta-.39*spread),a,dye);
      let blue=orbTransmit(p,dir,n,eta+.61*spread,a,dye);
      through=vec3f(red.r,through.g,blue.b);
    }
    color+=through*(1.-fresnel)*(1.-metal);
  }
  let grazing=pow(1.-mu,2.);
  let fill=.085*rig(p,n,view,dye,rough);
  color+=fill*(1.-metal)+groupLens.hue.w*pigment*(.34+.88*grazing);
  color+=intensity*groupLens.film.y*r*skyTint()*(.021+.16*grazing);
  let surface=atmospheric(p,gradeTarget(max(color,vec3f(0.)),g.waterGrade));
  return OrbPixel(vec4f(gradeLayer(surface,Z_PROPS,p.y,1.,0.,v.clip.xy),103.),point.z/point.w,vec4f(0.,0.,0.,1.),vec4f(0.,0.,0.,1.));
}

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
  profile:vec4f,
  rotation:vec4f,
  mesh:vec4f,
  glints:vec4f,
  probe:vec4f,
  drops:array<Globule,240>,
}
@group(1) @binding(0) var imageBehind:texture_2d<f32>;
@group(1) @binding(1) var<uniform> groupLens:Suspension;
@group(1) @binding(2) var localWorld:texture_cube<f32>;

struct OrbWindow {
  @builtin(position) clip:vec4f,
  @location(0) uv:vec2f,
  @location(1) @interpolate(flat) index:u32,
  @location(2) point:vec3f,
  @location(3) slope:vec3f,
}
struct OrbPixel {
  @location(0) color:vec4f,
  @builtin(frag_depth) depth:f32,
  @location(1) dry:vec4f,
  @location(2) wet:vec4f,
  @location(3) matte:vec4f,
}
fn orbScale(d:Globule)->vec3f { return vec3f(d.ball.w,d.form.x,d.ball.w); }
fn orbBound(d:Globule)->f32 {return max(d.ball.w,d.form.x);}
fn orbFlip()->vec3f {return vec3f(1.,1.-2.*g.detail.z,1.);}
fn partner(d:Globule)->Globule{return groupLens.drops[u32(max(0.,d.link.x-1.))];}

// The first N forms use a mesh. A half-turn shifts the closing section
// by exactly half its sample count. Evaluate that column at u=0 to share
// bit-identical positions and normals with the opening edge.
fn ribbonRotate(point:vec3f)->vec3f {
  let a=groupLens.rotation;
  let d=point.y*a.y+point.z*a.x;
  return vec3f(point.x*a.z+d*a.w,point.y*a.x-point.z*a.y,d*a.z-point.x*a.w);
}
fn ribbonVertex(id:u32,index:u32,d:Globule)->OrbWindow{
  let loc=id%6u;
  let steps=u32(groupLens.mesh.x);
  let sides=u32(groupLens.mesh.y);
  let col=(id/6u)/sides+select(0u,1u,loc==1u||loc==4u||loc==5u);
  let row=(id/6u)%sides+select(0u,1u,loc==2u||loc==3u||loc==5u);
  let twist=groupLens.counts.w;
  let shift=select(0u,sides/2u,col==steps&&(u32(abs(twist)*2.)&1u)!=0u);
  let u=f32(col%steps)*(2.*PI)/f32(steps);
  let v=f32((row+shift)%sides)*(2.*PI)/f32(sides);
  let widths=groupLens.profile.xy;
  let xy=widths*vec2f(cos(v),sin(v));
  let gxy=xy/(widths*widths);
  let alpha=groupLens.profile.z+twist*u;
  let c=cos(alpha);
  let s=sin(alpha);
  let radial=vec3f(cos(u),0.,sin(u));
  let axis=vec3f(0.,1.,0.);
  let radius=groupLens.profile.w+xy.x*c-xy.y*s;
  let gradient=radial*(gxy.x*c-gxy.y*s)+axis*(gxy.x*s+gxy.y*c)
              +vec3f(-radial.z,0.,radial.x)*(twist*(gxy.x*xy.y-gxy.y*xy.x)/radius);
  let normal=normalize(ribbonRotate(gradient)/orbScale(d));
  let p=d.ball.xyz+orbScale(d)*ribbonRotate(radial*radius+axis*(xy.x*s+xy.y*c));
  return OrbWindow(g.vp*vec4f(p*orbFlip(),1.),vec2f(0.),index,p,normal);
}


@vertex fn sphereVS(@builtin(vertex_index) id:u32, @builtin(instance_index) index:u32)->OrbWindow {
  let d=groupLens.drops[index];
  if(index<u32(groupLens.counts.z)){return ribbonVertex(id,index,d);}
  let empty=OrbWindow(vec4f(-2.,-2.,0.,1.),vec2f(0.),index,vec3f(0.),vec3f(0.));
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
  return OrbWindow(vec4f(ndc,0.,1.),ndc*vec2f(.5,-.5)+.5,index,vec3f(0.),vec3f(0.));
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

// The reflected ray can cross many sky texels in one pixel, especially on
// a small bead. Measure angles in direction space, across the longitude seam.
fn orbCone(dir:vec3f)->f32{
  let dx=dpdx(dir);
  let dy=dpdy(dir);
  return min(.35,g.sampling.x*sqrt(.5*(dot(dx,dx)+dot(dy,dy))));
}
fn orbSky(dir:vec3f,rough:f32,cone:f32)->vec3f{
  let texels=cone*f32(textureDimensions(radianceMap).y)/PI;
  return environment(dir,max(rough,log2(max(1.,texels))/7.));
}
// Limit each axis separately. Adjacent rays can leave through different
// interfaces at a critical angle; never average across the whole scene.
fn orbAxis(step:vec2f)->vec2f{
  let span=max(.001,length(step));
  return step*(.25*clamp(span-1.,0.,5.)/span);
}
fn orbTap(uv:vec2f,halfTexel:vec2f)->vec3f{
  return textureSampleLevel(imageBehind,linear,clamp(uv,halfTexel,1.-halfTexel),0.).rgb;
}
// The back buffer has no mip chain. Integrate a locally minified image
// with four bilinear samples aligned to the projected refraction footprint.
fn orbView(p:vec3f,dir:vec3f,rough:f32)->vec3f{
  let skyColor=orbSky(dir,rough,orbCone(dir));
  if(g.detail.z>0.){return skyColor;}
  let pr=g.vp*vec4f(p+dir*groupLens.finish.w,1.);
  let uv=pr.xy/max(.07,pr.w)*vec2f(.5,-.5)+.5;
  let size=vec2f(textureDimensions(imageBehind));
  let dx=orbAxis(dpdx(uv)*size*g.sampling.x)/size;
  let dy=orbAxis(dpdy(uv)*size*g.sampling.x)/size;
  let edge=min(uv,1.-uv);
  let weight=smoothstep(0.,.068,min(edge.x,edge.y));
  if(pr.w<=.07 || weight==0.){return skyColor;}
  let halfTexel=.5/size;
  if(groupLens.film.w<2. || (all(dx==vec2f(0.)) && all(dy==vec2f(0.)))){
    return mix(skyColor,orbTap(uv,halfTexel),weight);
  }
  let sample=.25*(orbTap(uv+dx+dy,halfTexel)+orbTap(uv-dx-dy,halfTexel)
                 +orbTap(uv+dx-dy,halfTexel)+orbTap(uv-dx+dy,halfTexel));
  return mix(skyColor,sample,weight);
}

// Trace the refracted ray through an ellipsoid. TIR at the far boundary
// redirects the ray for one internal bounce before the environment fallback.
struct OrbExit {origin:vec3f,direction:vec3f,path:f32,gain:f32}
fn orbRay(p:vec3f,dir:vec3f,n:vec3f,eta:f32,a:Globule,ribbon:bool)->OrbExit{
  let inner=refract(dir,n,1./eta);
  if(ribbon){
    let thickness=2.*groupLens.profile.y*a.form.w/max(.12,abs(dot(inner,n)));
    return OrbExit(p+inner*thickness,normalize(mix(dir,inner,.52)),thickness,1.);
  }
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
  return OrbExit(exit,outgoing,path,weight);
}
// Keep derivative-based filtering outside the shape-dependent branch.
fn orbTransmit(p:vec3f,dir:vec3f,n:vec3f,eta:f32,a:Globule,coat:vec3f,ribbon:bool)->vec3f{
  let hit=orbRay(p,dir,n,eta,a,ribbon);
  let clarity=exp(-groupLens.liquid.z*hit.path*(1.04-coat));
  let background=orbView(hit.origin,hit.direction,groupLens.finish.x);
  return hit.gain*mix(.088*coat,background,clarity);
}

fn localMirror(p:vec3f,rayDirection:vec3f,rough:f32,cone:f32)->vec3f{
  let fallback=orbSky(rayDirection,rough,cone);
  if(groupLens.probe.w<=0.){return fallback;}
  let offset=p-groupLens.probe.xyz;
  let light=reflectedScene(localWorld,offset,rayDirection,rough,cone);
  return mix(fallback,light,groupLens.probe.w);
}

@fragment fn sphereFS(v:OrbWindow)->OrbPixel{
  let a=groupLens.drops[v.index];
  let flip=orbFlip();
  let eye=g.eye.xyz*flip;
  let ribbon=v.index<u32(groupLens.counts.z);
  let dir=select(ray(v.uv)*flip,normalize(v.point-eye),ribbon);
  let b=partner(a);
  let span=sphereChord(eye,dir,a.ball.xyz,orbScale(a));
  var distanceTo=span.x;
  var interior=false;
  if(ribbon){
    distanceTo=distance(v.point,eye);
  }else if(a.link.x>0.){
    distanceTo=pairFirst(eye,dir,a,b,.0001);
  }else if(distanceTo<.07){
    distanceTo=span.y;
    interior=true;
  }
  if(distanceTo<=0.||distanceTo>1e5){discard;}
  let p=select(eye+dir*distanceTo,v.point,ribbon);
  let point=g.vp*vec4f(p*flip,1.);
  if(point.w<=.07||point.z>point.w||point.z<0.||p.y<-.002){discard;}
  var n=normalize(select(ellipsoidNormal(p,a),v.slope,ribbon));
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
  var rough=groupLens.finish.x;
  let t=form.z+g.eye.w;
  let delta=sin(n.yzx*13.+n.zxy*7.+t*1.4+2.*sin(n.xyz*4.2-.72*t));
  let wave=delta+.36*sin(n.zxy*30.-n*21.-t*2.17+delta);
  let view=-dir;
  let incidence=sat(dot(n,view));
  n=normalize(n+(wave-n*dot(wave,n))*ripple*smoothstep(.04,.48,incidence));
  if(groupLens.mesh.z>0.){
    // Advect two bands in local metres. Attenuate unresolved ripples
    // and transfer their variance to the specular lobe instead of
    // sparkling randomly when the camera or the subject moves.
    let q=(p-a.ball.xyz)*(2.*PI/groupLens.mesh.w);
    let footprint=max(length(dpdx(q)),length(dpdy(q)))*g.sampling.x;
    let power=groupLens.mesh.z;
    let envelope=1.-smoothstep(1.,4.6,footprint);
    let phase=2.*PI*groupLens.glints.x*g.eye.w+form.z;
    let streak=cos(q*.76+q.zxy*.56+phase+delta*.42)+.34*sin(q.zxy*1.34-q.yzx*.78-phase*1.7);
    n=normalize(n+(streak-n*dot(streak,n))*(.037*power*envelope*smoothstep(.06,.46,incidence)));
    rough=sqrt(rough*rough+.019*power*power*(1.-envelope));
  }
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
  let cone=orbCone(specDirection);
  // GGX takes the square root of the lobe width; the lamps use it directly.
  let gloss=max(rough,sqrt(.22*cone));
  let lampWidth=sqrt(rough*rough+.25*cone*cone);
  let light=ggx(n,view,max(.052,gloss),mix(f0*f0,.62,metal))*visibility;
  let local=localMirror(p,specDirection,rough,cone);
  let environmentLight=local+fixtureReflection(p,specDirection,lampWidth);
  let reflected=intensity*(r*environmentLight*spec+min(vec3f(17.),lightColor()*light));
  var color=reflected*mix(vec3f(1.),sqrt(dye),.81*metal);
  if(metal<1.){
    var through=orbTransmit(p,dir,n,eta,a,dye,ribbon);
    if(groupLens.film.x>.00001 && g.detail.z==0.){
      let spread=groupLens.film.x;
      let red=orbTransmit(p,dir,n,max(1.,eta-.39*spread),a,dye,ribbon);
      let blue=orbTransmit(p,dir,n,eta+.61*spread,a,dye,ribbon);
      through=vec3f(red.r,through.g,blue.b);
    }
    color+=through*(1.-fresnel)*(1.-metal);
  }
  let grazing=pow(1.-mu,2.);
  let fill=.085*rig(p,n,view,dye,rough);
  color+=fill*(1.-metal)+groupLens.hue.w*pigment*(.34+.88*grazing);
  color+=intensity*groupLens.film.y*r*skyTint()*(.021+.16*grazing);
  let surface=atmospheric(p,gradeTarget(max(color,vec3f(0.)),g.waterGrade));
  let sample=gradeSample(vec4f(surface,select(103.,110.,ribbon)),Z_PROPS,p.y,1.,0.,v.clip.xy);
  return OrbPixel(sample.color,point.z/point.w,sample.dry,sample.wet,sample.matte);
}

@group(1) @binding(0) var<storage,read> field:array<vec4f>;
@group(1) @binding(1) var opaque:texture_2d<f32>;
@group(1) @binding(2) var depth:texture_depth_2d;
@group(1) @binding(3) var mirror:texture_2d<f32>;

struct Pool {
  @builtin(position) pos:vec4f,
  @location(0) world:vec3f,
  @location(1) normal:vec3f,
  @location(2) foam:vec2f,
  @location(3) bank:vec2f,
}
fn cell(p:vec2i)->vec4f {
  let n=i32(g.detail.x);
  let q=clamp(p,vec2i(0),vec2i(n-1));
  return field[q.y*n+q.x];
}
fn heightAt(p:vec2i,center:f32)->f32 {
  let sample=cell(p);
  return select(sample.x,center,sample.z<0.);
}
// The wave solver marks solid cells with negative foam. Take the gradient
// of that mask over two physical radii to soften the stepped collision grid.
fn bankAt(p:vec2i,r:f32)->vec2f {
  let a=vec2i(max(1,i32(round(r))),0);
  let b=vec2i(max(1,i32(round(r*.707))));
  let c=vec2i(-b.x,b.y);
  let axis=vec2f(sat(-cell(p+a).z)-sat(-cell(p-a).z),sat(-cell(p+a.yx).z)-sat(-cell(p-a.yx).z));
  let diag=sat(-cell(p+b).z)-sat(-cell(p-b).z);
  let other=sat(-cell(p+c).z)-sat(-cell(p-c).z);
  return (axis+.707*vec2f(diag-other,diag+other))*.414;
}
fn swell(p:vec2f,d:vec2f,f:f32,s:f32)->vec3f {
  let modulation=dot(p,d.yx)*1.8+g.eye.w*0.72;
  let angle=f*dot(p,d)-g.eye.w*g.waves.y*g.cascade.x*s*sqrt(g.physics.x*f)+g.math.y+g.math.w*sin(modulation);
  let derivative=f*d+g.math.w*1.8*cos(modulation)*d.yx;
  let a=sin(angle*g.cycle.x);
  return vec3f(a,cos(angle*g.cycle.x)*derivative*g.cycle.x);
}
@vertex fn poolVS(@builtin(vertex_index) id:u32)->Pool {return waveVertex(id);}
fn waveVertex(id:u32)->Pool {
  let n=u32(g.detail.x);
  let ij=vec2i(i32(id%(n+1u)),i32(id/(n+1u)));
  let coord=(vec2f(ij)/f32(n)-0.5)*g.pool.x+vec2f(0.,g.pool.y);
  let data=cell(ij);
  let d=vec2i(1,0);
  // Mirror solid neighbours here as in the solver, so the zero stored on
  // land cannot produce a false slope at the edge of a passing wave.
  let cells=f32(n)/g.pool.x;
  let slope=vec2f(heightAt(ij+d,data.x)-heightAt(ij-d,data.x),
                  heightAt(ij+d.yx,data.x)-heightAt(ij-d.yx,data.x))*(.5*cells);
  let t=g.eye.w;
  let viscosity=1./(1.+g.fluid.y*0.61);
  let bank=.62*bankAt(ij,.18*cells)+.38*bankAt(ij,.42*cells);
  let bend=coord+bank*.16;
  let a=0.043*swell(bend,vec2f(0.48,0.88),g.math.x,0.74)
        +0.022*swell(bend,vec2f(-0.87,0.49),3.65,0.95)
        +0.018*g.math.z*swell(bend,vec2f(0.48,0.88),2.*g.math.x,1.04)
        +0.012*swell(bend,vec2f(-0.36,0.93),7.8,0.78);
  let delta=coord-vec2f(-0.72+0.38*g.physics.y,-3.26+(1.48+.75*sqrt(g.fluid.x/10.5))*g.cascade.z);
  let impact=length(delta*vec2f(0.6,1.));
  let ring=(1.-g.ice.x)*sin(impact*8.-t*g.waves.y*6.5)*exp(-impact*0.65)*g.fluid.x*0.012;
  let scale=g.waves.x;
  var wake=vec3f(0.);
  for(var j=0;j<8;j++){
    let hit=g.rings[j];
    let age=t-hit.z;
    if(age>=0.&&age<2.6&&hit.w>0.){
      let d=coord-hit.xy;
      let radius=max(.001,length(d));
      let path=radius-age*sqrt(g.physics.x*.64);
      let magnitude=.068*sqrt(hit.w)*exp(-path*path*3.4-age*1.8);
      wake+=vec3f(sin(19.*path),cos(19.*path)*19.*d/radius)*magnitude;
    }
  }
  // Project the analytic swells onto the bank tangent, leaving the
  // reflected finite-difference wave and its pressure at the wall intact.
  let wave=a*viscosity*g.surface.z+wake;
  let h=(wave.x+data.x+ring)*scale;
  let grad=(slope+wave.yz-bank*dot(wave.yz,bank))*scale;
  let world=warp(vec3f(coord.x,h,coord.y));
  return Pool(clip(world),world,vec3f(-grad.x,1.,-grad.y),vec2f(max(0.,data.z),h),bank);
}
fn readDepth(uv:vec2f)->f32 {
  let size=vec2i(textureDimensions(depth));
  return textureLoad(depth,clamp(vec2i(uv*vec2f(size)),vec2i(0),size-1),0);
}
fn point(uv:vec2f,z:f32)->vec3f {
  let p=g.inv*vec4f(uv*vec2f(2.,-2.)+vec2f(-1.,1.),z,1.);
  return p.xyz/p.w;
}
fn trace(origin:vec3f,dir:vec3f,thickness:f32)->vec2f {
  var prev=0.;
  var result=project(origin+dir*min(1.,thickness)*0.63);
  for(var i=1;i<=18;i++){
    let dist=0.029*f32(i*i);
    let q=origin+dir*dist;
    let uv=project(q);
    if(any(uv<vec2f(0.))||any(uv>vec2f(1.))){break;}
    let hit=point(uv,readDepth(uv));
    if(length(hit-g.eye.xyz)<length(q-g.eye.xyz)){
      var lo=prev;
      var hi=dist;
      for(var j=0;j<4;j++){
        let mid=(lo+hi)*0.5;
        let pos=origin+dir*mid;
        let test=project(pos);
        let actual=point(test,readDepth(test));
        if(length(actual-g.eye.xyz)<length(pos-g.eye.xyz)){hi=mid;}else{lo=mid;}
      }
      result=project(origin+dir*lo);
      break;
    }
    prev=dist;
  }
  return clamp(result,vec2f(0.001),vec2f(0.999));
}
fn ripples(p:vec2f)->f32 {
  return noise(p)*0.57+noise(p*2.3+11.2)*0.27+noise(p*5.1)*0.16;
}
@fragment fn poolFS(v:Pool)->@location(0) vec4f {
  let p=v.world;
  let view=normalize(g.eye.xyz-p);
  let uv=v.pos.xy/g.screen.xy;
  if(readDepth(uv)<v.pos.z){discard;}
  let ground=point(uv,readDepth(uv));
  let thickness=length(ground-p);
  let shore=exp(-thickness*3.);
  let t=g.eye.w*g.waves.y*g.pattern.w/(1.+g.fluid.y*0.57);
  // Bend the current around the same contour. Cross-fade two bounded
  // displacements so the flow map cannot stretch with simulation time.
  let current=vec2f(-.33,.49+g.river.x*3.9);
  let bank=v.bank;
  let turning=bank*dot(current,bank);
  let q=p.xz*4.-t*current;
  let phase=fract(t*.5);
  let q0=q+turning*(phase*2.-1.);
  let q1=q+turning*(fract(phase+.5)*2.-1.);
  var micro=vec2f(ripples(q0),ripples(q0.yx*1.3+t*.7))-.5;
  if(dot(bank,bank)>.001){
    let other=vec2f(ripples(q1),ripples(q1.yx*1.3+t*.7))-.5;
    micro=mix(micro,other,abs(phase*2.-1.));
  }
  let detail=textureSampleLevel(grain,linear,(p.xz*37.-t*1.8)/512.,0.).rg-0.5;
  let local=micro*(0.53+v.foam.x+shore)+detail*0.14;
  let scale=g.hydraulic.z*g.waves.z*g.waves.x/(1.+g.fluid.y*0.53+g.fluid.z*0.001);
  let n=normalize(v.normal+vec3f(local.x,0.,local.y)*scale);
  let dir=refract(-view,n,1./g.fluid.w);
  var through=uv+n.xz*min(1.,thickness)*0.048*(g.fluid.w-1.);
  if(g.fx.w>0.){through=trace(p,dir,thickness);}
  through=clamp(through,vec2f(0.001),vec2f(0.999));
  var end=point(through,readDepth(through));
  if(end.y>p.y+0.05){through=uv;end=ground;}
  let dist=min(12.,length(end-p));
  var trans=exp(-g.tint.w*dist/g.surface.y*(vec3f(2.05,0.85,0.88)-min(g.tint.rgb,vec3f(0.66))*0.83));
  if(g.scene.w==7.){trans=exp(-vec3f(.36,3.4,2.38)*dist*(.75+g.aim.w)*g.tint.w/g.surface.y);}
  let bed=textureSampleLevel(opaque,linear,through,0.).rgb;
  let l=shadow(p);
  let volume=g.tint.rgb*(0.24+0.35*l+0.12*exp(-dist*0.5));
  var color=mix(volume,bed,trans);
  if(g.focusRays.x>0.&&end.y<0.){
    let uvBed=(end.xz-vec2f(0.,g.pool.y))/g.pool.x+.5;
    let unit=1./f32(textureDimensions(sunMap).x);
    let delta=g.focusRays.w*unit*vec2f(.82,.57);
    let focus=vec3f(sampleBeam(uvBed+delta,unit),sampleBeam(uvBed,unit),sampleBeam(uvBed-delta,unit));
    let flux=pow(max(focus-.74,vec3f(0.)),vec3f(.68));
    let fadeDepth=exp(-dist*.19)*smoothstep(.0,.16,dist);
    color+=(bed+.061)*trans*min(flux,vec3f(4.))*fadeDepth*l*g.focusRays.x*(1.-g.ice.x)*max(.0,g.sun.y);
  }
  let reflectedDir=reflect(-view,n);
  let mu=abs(dot(view,n));
  let f0=pow((g.fluid.w-1.)/(g.fluid.w+1.),2.);
  let fresnel=schlick(f0,mu);
  var offset=vec2f(n.x,-n.z)*.19;
  if(g.scene.w==0.&&(g.style.x==3.||g.style.x==4.)){
    // Project the ray into the Y-mirrored scene so waves still bend the
    // reflection in the right direction when the camera orbits or rolls.
    let travel=min(2.,.16/v.pos.w);
    let deltaUV=project(p+reflectedDir*vec3f(1.,-1.,1.)*travel)-uv;
    let chop=sat(v.foam.x+.7*length(bank)+shore);
    let edge=min(uv,1.-uv);
    offset=clamp(deltaUV,vec2f(-.065),vec2f(.065))*mix(.4,.8,chop)*smoothstep(0.,.052,min(edge.x,edge.y));
  }
  let sampleUV=clamp(uv+offset,vec2f(0.002),vec2f(0.998));
  let reflected=textureSampleLevel(mirror,linear,sampleUV,0.).rgb;
  let metal=g.scene.w==2.;
  let spec=ggx(n,view,0.126,f0)*l;
  color=mix(color,reflected,sat(select(fresnel+0.075,0.96,metal)*g.waves.w*g.surface.w))+lightColor()*spec*g.surface.w;
  color+=skyTint()*0.21*pow(sat(reflectedDir.y+0.23),4.);
  let delta=p.xz-vec2f(-0.72+0.38*g.physics.y,-3.26+(1.48+.75*sqrt(g.fluid.x/10.5))*g.cascade.z);
  let turbulence=fbm(q*1.3+micro*2.);
  let cells=fbm(q*5.3+turbulence*3.)+g.fractal.x*(ridges(q*3.6)-.5);
  let air=(1.-g.ice.x)*flowPulse(g.eye.w-g.physics.z)*exp(-pow(abs(delta.x)/(0.7+1.88*sqrt(g.fluid.x/10.5)*g.cascade.y*mix(1.,g.fallShape.y,g.fallShape.x)),4.)-delta.y*delta.y*0.77)*min(1.,g.fluid.x/8.);
  // More aeration where water meets the upstream face, a broken seam
  // along the flanks and sheltered water in the lee.
  let pressure=max(0.,dot(bank,normalize(current)));
  let runup=sqrt(1.-g.ice.x)*sat(g.fluid.x/10.+abs(g.river.x)*.38)*(.79*length(bank)+.35*pressure);
  let wash=max(shore*.63,runup*(.62+.74*turbulence))*g.surface.x;
  let foam=smoothstep(0.53,0.95,(max(air,v.foam.x)*1.16+wash+abs(v.foam.y)*0.68)*g.fx.y + turbulence*0.71+cells*0.49-0.36);
  if(g.scene.w==4.||g.scene.w==5.){color+=g.tint.rgb*(0.52+0.77*turbulence);}
  let white=skyTint()*(0.78+0.45*l+cells*0.4);
  color=mix(color,white,foam);
  color+=strike(p,n,view,volume)+fireLight(p,n,view,volume,0.12);
  if(g.scene.w==3.){
    let slick=slickFilm(g.resin.x*(.45+turbulence+cells*.28),mu);
    let oil=mix(vec3f(.019,.009,.003),vec3f(.24,.083,.007),exp(-dist*g.tint.w));
    color=mix(oil*(.6+.62*l)+slick*g.resin.y*(.026+.19*fresnel),reflected,sat((.13+fresnel)*g.waves.w))+lightColor()*spec*.82+foam*.04;
  }
  if(g.scene.w==6.){
    let curd=smoothstep(.47,.81,cells*.48+turbulence*.75);
    let beads=smoothstep(.74,.77,noise(q*3.+cells*4.))*curd;
    let cream=g.tint.rgb*(.37+.24*l+.24*curd+.22*beads);
    color=mix(cream,reflected,sat(fresnel+.08)*g.waves.w)+lightColor()*spec*.54+foam*.12;
  }
  if(g.scene.w==5.){
    color=magma((p.xz-vec2f(.02,.14)*g.eye.w*g.cascade.x)*2.47+micro*.41)+reflected*.056;
  }
  if(g.scene.w==7.){color*=vec3f(1.1,.56,.67);}
  if(g.scene.w==8.){
    let clay=mix(vec3f(.19,.107,.07),vec3f(.41,.31,.25),g.air.x);
    let scum=smoothstep(.51,.81,turbulence*.68+cells*.47+shore*.31)*g.celestial.w;
    color=mix(color,clay*(.44+.4*l+.22*micro.x)+scum*vec3f(.25,.19,.1),.92);
    color+=reflected*fresnel*.47+lightColor()*spec*.45;
  }
  if(g.post.z==1.){color=n*0.5+0.5;}
  if(g.post.z==2.){color=mix(vec3f(0.03,0.13,0.38),vec3f(1.,0.55,0.07),sat(v.foam.y*5.+0.5));}
  if(g.post.z==3.){color=vec3f(dist*0.19);}
  if(g.scene.w==10.){
    color=mix(vec3f(.12,.001,.003)*(.21+.69*turbulence+.41*foam),reflected,fresnel*.79)+lightColor()*spec*.44;
  }
  if(g.skipping.x>0.){
    for(var j=0;j<8;j++){
      let hit=g.rings[j];
      let age=g.eye.w-hit.z;
      if(hit.w<=0.||age<0.||age>=2.6){continue;}
      let r=distance(hit.xy,p.xz);
      let path=r-age*sqrt(g.physics.x*.64);
      let phase=path*g.skipping.w;
      let crest=.5+.5*cos(2.*PI*phase);
      let spectrum=.52+.48*cos(2.*PI*(g.skipping.y+g.eye.w*g.skipping.z+.11*phase+hit.z*.073+vec3f(0.,-.333,.333)));
      let energy=exp(-4.2*path*path-1.5*age)*(1.-smoothstep(2.25,2.6,age));
      color+=spectrum*(.11+crest*crest*crest)*energy*sqrt(hit.w)*g.skipping.x;
    }
  }
  color+=rig(p,n,view,volume,.11);
  return vec4f(atmospheric(p,waterPaint(color)),1.);
}

// Trace a refracted sun ray from each moving grid vertex down to terrain.
// The receiver projection folds where rays cross. Additive blending sums
// the footprints and the Jacobian scales flux inversely with their area.
@group(1) @binding(4) var sunMap:texture_2d<f32>;
@group(1) @binding(5) var<storage,read> terrainHeight:array<f32>;
struct Beam{
 @builtin(position) position:vec4f,
 @location(0) source:vec2f,
 @location(1) strength:f32,
}
fn receiver(p:vec2f)->f32{
 let uv=(p-vec2f(0.,g.pool.y))/g.pool.x+.5;
 let cellId=vec2u(clamp(uv*256.,vec2f(0.),vec2f(255.)));
 return min(-.04,terrainHeight[cellId.y*256u+cellId.x]);
}
@vertex fn rayVS(@builtin(vertex_index) id:u32)->Beam {
 let v=waveVertex(id);
 let p=v.world;
 let dir=refract(-normalize(g.sun.xyz),normalize(v.normal),1./g.fluid.w);
 let slope=dir.xz/max(.13,-dir.y);
 let first=p.xz+slope*max(.02,p.y-receiver(p.xz));
 let landing=p.xz+g.focusRays.y*slope*max(.02,p.y-receiver(first));
 let offset=vec2f(0.,g.pool.y);
 let uv=(landing-offset)/g.pool.x;
 let incident=(p.xz-offset)/g.pool.x;
 return Beam(vec4f(uv*vec2f(2.,-2.),0.,1.),incident,sat(1.-.84*v.foam.x));
}
@fragment fn rayFS(v:Beam)->@location(0) vec4f{
 let x=dpdx(v.source)*g.lensTrim.z;
 let y=dpdy(v.source)*g.lensTrim.z;
 let flux=abs(x.x*y.y-x.y*y.x);
 return vec4f(min(6.,pow(min(8.,flux),g.expose.x))*v.strength,0.,0.,1.);
}
fn sampleBeam(p:vec2f,unit:f32)->f32{
 let r=unit*g.focusRays.z*vec2f(1.,0.);
 let uv=clamp(p,vec2f(r.x+unit),vec2f(1.-r.x-unit));
 let a=textureSampleLevel(sunMap,linear,uv,0.).r;
 if(g.focusRays.z<.01){return a;}
 return .4*a+.15*(
 textureSampleLevel(sunMap,linear,uv+r,0.).r+
 textureSampleLevel(sunMap,linear,uv-r,0.).r+
 textureSampleLevel(sunMap,linear,uv+r.yx,0.).r+
 textureSampleLevel(sunMap,linear,uv-r.yx,0.).r);
}

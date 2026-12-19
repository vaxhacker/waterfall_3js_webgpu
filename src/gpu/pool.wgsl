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
  @location(4) glint:f32,
  @location(5) surge:vec2f, // upward wave speed and lingering spray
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
  let bank=.62*bankAt(ij,.18*cells)+.38*bankAt(ij,.42*cells);
  let feed=arrivalFlow(1.)*flowPulse(g.cascadePhase.x-g.physics.z);
  let delta=landing(coord,g.physics.y,sqrt(feed/10.5),g.impactSpan,g.impactAxis);
  let impact=length(delta*vec2f(1.17,g.impactAxis.z));
  let ring=g.wakeSize.x*(1.-g.ice.x)*sin((impact*8.-t*g.waves.y*6.5*g.wakeSize.y)/g.wakeSize.w)*exp(-impact*0.65/g.wakeSize.z)*feed*.009*sat(abs(g.cascadePhase.z)*5.);
  let scale=g.waves.x*(1.-g.crystal.w*smoothstep(.35,.96,g.ice.x));
  var wake=vec3f(0.);
  for(var j=0;j<8;j++){
    let hit=g.rings[j];
    let age=t-hit.z;
    let tail=age/g.wakeSize.z;
    if(age>=0.&&tail<2.6&&hit.w>0.){
      let d=(coord-hit.xy-vec2f(0.,g.wakeWave.y*age))*vec2f(1./g.wakeWave.z,1.);
      let radius=max(.001,length(d));
      var path=radius-age*sqrt(g.physics.x*.64)*g.wakeSize.y;
      if(abs(g.wakeFx.x)>.0001){path+=g.wakeFx.x*.24*sin(3.*atan2(d.y,d.x+.00001)-age*4.)*min(1.,radius);}
      let k=19./g.wakeSize.w;
      let phase=k*path;
      let echo=.46*g.wakeWave.w;
      let magnitude=.068*g.wakeSize.x*sqrt(hit.w)*exp(-path*path*3.4*g.wakeWave.x-tail*1.8)*(1.-smoothstep(2.25,2.6,tail))*(1.-g.ice.x);
      let height=sin(phase)+echo*sin(phase*.53-2.*age);
      let slopeAt=k*(cos(phase)+.53*echo*cos(phase*.53-2.*age))-6.8*g.wakeWave.x*path*height;
      wake+=vec3f(height,slopeAt*d*vec2f(1./g.wakeWave.z,1.)/radius)*magnitude;
    }
  }
  // Project the analytic swells onto the bank tangent, leaving the
  // reflected finite-difference wave and its pressure at the wall intact.
  let wave=poolSwell(coord+bank*.16)+wake;
  let funnel=whirlSurface(coord);
  var h=(wave.x+data.x+ring)*scale;
  var grad=(slope+wave.yz-bank*dot(wave.yz,bank))*scale;
  if(ingredientShare(12.)>0.){
    let wind=vec2f(.88,-.47);
    let ridge=dot(coord,wind)*9.+1.62*sin(coord.y*2.08)+noise(coord*4.1)*.53;
    let strength=ingredientShare(12.)*g.sand.w*(1.-.54*g.sand.y);
    h=.21*h+.037*strength*sin(ridge);
    grad=.21*grad+.333*strength*cos(ridge)*wind;
  }
  h+=funnel.x;
  grad+=funnel.yz;
  let world=warp(vec3f(coord.x,h,coord.y));
  return Pool(clip(world),world,vec3f(-grad.x,1.,-grad.y),vec2f(max(0.,data.z),h),bank,
              sat(20.*scale*(wake.x+ring)),vec2f(sat(data.y*scale),data.w));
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
// Sparse, unequal air pockets in a raft of finer froth. Look up the
// four surrounding centres. Even with jitter, a fifth cannot overlap.
// Return the thin centre and the sunlit side of its thicker rim.
fn foamPockets(q:vec2f,span:f32)->vec2f {
  let tile=floor(q);
  var gap=1.;
  var light=0.;
  for(var j=0;j<2;j++){
    for(var i=0;i<2;i++){
      let corner=tile+vec2f(f32(i),f32(j));
      let rnd=textureLoad(grain,vec2i(corner)&vec2i(511),0).rgb;
      let d=q-corner-.54*(rnd.xy-.5);
      let radius=.115+.326*rnd.z*rnd.z;
      let edge=length(d)-radius;
      if(edge<gap){
        gap=edge;
        light=sat(.53+.67*dot(d,g.sun.xz)/radius);
      }
    }
  }
  let aa=.027+.55*span;
  let inside=1.-smoothstep(-.058-aa,-.058+aa,gap);
  let border=(1.-smoothstep(.0,.067+aa,abs(gap)))*(.26+.74*light);
  return vec2f(inside,border);
}
@fragment fn poolFS(v:Pool)->@location(0) vec4f {
  let p=v.world;
  let view=normalize(g.eye.xyz-p);
  let uv=v.pos.xy/g.screen.xy;
  let z=readDepth(uv);
  let ground=point(uv,z);
  // Reconstruct the local tangent plane before discarding occluded
  // fragments. Reject depth jumps so silhouettes cannot grow a halo.
  let pixel=max(length(dpdx(p)),length(dpdy(p)));
  let dx=dpdx(ground);
  let dy=dpdy(ground);
  if(z<v.pos.z){discard;}
  let thickness=length(ground-p);
  let shore=exp(-thickness*3.);
  let water=openWater();
  let bank=v.bank;
  var gap=thickness;
  var wall=bank;
  if(water>0.&&thickness<.75){
    let face=cross(dx,dy);
    let normal=face*inverseSqrt(max(1e-20,dot(face,face)));
    let incidence=dot(normal,view);
    let span=max(length(dx),length(dy))/max(.0001,pixel);
    let trust=(1.-smoothstep(2.,5.,span))*(1.-smoothstep(.37,.75,thickness));
    gap*=mix(1.,max(.34,abs(incidence)),trust);
    wall=mix(bank,-normal.xz*sign(incidence),trust);
  }
  // Capillary rise turns the normal toward open water. At the join,
  // the reflected image and transmitted bed meet the true silhouette.
  let meniscus=water*exp(-gap*64.)*(1.-smoothstep(.009,.048,pixel));
  let contact=water*(1.-smoothstep(.0,.105,gap));
  let t=g.eye.w*g.waves.y*g.pattern.w/(1.+g.fluid.y*0.57);
  // Bend the current around the same contour. Cross-fade two bounded
  // displacements so the flow map cannot stretch with simulation time.
  let current=vec2f(-.33,.49+g.river.x*3.9);
  var orbit=vec2f(0.);
  var spirals=0.;
  var throat=0.;
  if(g.whirl.w!=0.){
    let q=(p.xz-g.whirl.xy)/g.whirl.z;
    let r=length(q);
    if(r<3.7){
      let speed=exp(.5*(1.-r*r));
      let flow=(g.whirl.w*vec2f(-q.y,q.x)-g.funnel.y*q)*speed;
      let angle=atan2(q.y,q.x+.00001);
      let arms=g.funnel.w*(angle+sign(g.whirl.w)*2.7*log(.18+r)-g.eye.w*g.whirl.w*.24/g.whirl.z);
      let turn=fract(g.eye.w*.67);
      let first=fbm(p.xz*4.1-flow*(turn-.5));
      let second=fbm(p.xz*4.1-flow*(fract(turn+.5)-.5));
      let rough=mix(first,second,abs(2.*turn-1.));
      let strength=sat(abs(g.whirl.w));
      throat=strength*sat(g.funnel.x)*exp(-r*r*4.9);
      let streak=.5+.5*cos(arms+rough*1.94);
      let wake=.5+.5*cos(arms*2.+rough*4.5);
      let aerated=smoothstep(.69,1.,.68*streak+.24*wake+.37*rough);
      spirals=g.funnel.z*strength*sat(speed)*aerated*(1.-throat);
      orbit=flow*.7;
    }
  }
  let turning=bank*dot(current+orbit,bank)-orbit;
  let q=p.xz*4.-t*current;
  let phase=fract(t*.5);
  let q0=q+turning*(phase*2.-1.);
  let q1=q+turning*(fract(phase+.5)*2.-1.);
  var micro=vec2f(ripples(q0),ripples(q0.yx*1.3+t*.7))-.5;
  if(dot(turning,turning)>.001){
    let other=vec2f(ripples(q1),ripples(q1.yx*1.3+t*.7))-.5;
    micro=mix(micro,other,abs(phase*2.-1.));
  }
  let detail=textureSampleLevel(grain,linear,(p.xz*37.-t*1.8)/512.,0.).rg-0.5;
  let small=1.-water*smoothstep(.008,.036,pixel);
  let local=micro*(0.53+v.foam.x+shore)+detail*(0.14*small);
  let scale=g.hydraulic.z*g.waves.z*g.waves.x/(1.+g.fluid.y*0.53+g.fluid.z*0.001);
  let slope=local*scale*(1.-.73*contact)-.29*meniscus*wall*sqrt(g.fluid.z/72.);
  let n=normalize(v.normal+vec3f(slope.x,0.,slope.y));
  let dir=refract(-view,n,1./g.fluid.w);
  var through=uv+n.xz*min(1.,thickness)*0.048*(g.fluid.w-1.);
  if(g.fx.w>0.){through=trace(p,dir,thickness);}
  let frame=min(through,1.-through);
  let confidence=smoothstep(.0,.031,min(frame.x,frame.y));
  through=mix(uv,clamp(through,vec2f(.001),vec2f(.999)),confidence*(1.-contact));
  var end=point(through,readDepth(through));
  if(end.y>p.y+0.05){through=uv;end=ground;}
  let dist=min(12.,length(end-p));
  let fraction=stirred(p.xz+.23*micro);
  let tint=mix(g.tint.rgb,g.ingredient.rgb,fraction);
  var trans=exp(-g.tint.w*dist/g.surface.y*(vec3f(2.05,0.85,0.88)-min(tint,vec3f(0.66))*0.83));
  if(g.scene.w==7.||g.ingredient.w==7.){
    let juice=mix(select(0.,1.,g.scene.w==7.),select(0.,1.,g.ingredient.w==7.),fraction);
    trans=mix(trans,exp(-vec3f(.36,3.4,2.38)*dist*(.75+g.aim.w)*g.tint.w/g.surface.y),juice);
  }
  let bed=textureSampleLevel(opaque,linear,through,0.).rgb;
  let l=shadow(p);
  let volume=tint*(0.24+0.35*l+0.12*exp(-dist*0.5));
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
  if((ingredientShare(0.)+ingredientShare(3.)>0.)&&(g.style.x==3.||g.style.x==4.)){
    // Project the ray into the Y-mirrored scene so waves still bend the
    // reflection in the right direction when the camera orbits or rolls.
    let travel=min(2.,.16/v.pos.w);
    let deltaUV=project(p+reflectedDir*vec3f(1.,-1.,1.)*travel)-uv;
    let chop=sat(v.foam.x+.7*length(bank)+shore);
    let edge=min(uv,1.-uv);
    offset=clamp(deltaUV,vec2f(-.065),vec2f(.065))*mix(.4,.8,chop)*smoothstep(0.,.052,min(edge.x,edge.y));
  }
  let sampleUV=clamp(uv+offset*(1.-contact),vec2f(0.002),vec2f(0.998));
  let reflected=textureSampleLevel(mirror,linear,sampleUV,0.).rgb;
  let metal=mix(select(0.,1.,g.scene.w==2.),select(0.,1.,g.ingredient.w==2.),fraction);
  // A distant pixel covers many capillary waves. Widen the lobe
  // rather than letting a single facet become a flickering pin of light.
  let footprint=smoothstep(.003,.048,pixel)*water*sat(scale*1.6);
  let rough=sqrt(.015876+.029*contact+.045*footprint);
  let spec=ggx(n,view,rough,f0)*l;
  color=mix(color,reflected,sat(mix(fresnel+0.075,0.96,metal)*g.waves.w*g.surface.w))+lightColor()*spec*g.surface.w;
  color+=skyTint()*0.21*pow(sat(reflectedDir.y+0.23),4.)*(1.-contact);
  color*=1.-.17*contact;
  let discharge=arrivalFlow(1.)*flowPulse(g.cascadePhase.x-g.physics.z);
  let delta=landing(p.xz,g.physics.y,sqrt(discharge/10.5),g.impactSpan,g.impactAxis);
  let turbulence=fbm(q*1.3+micro*2.);
  let grainFoam=fbm(q*5.3+turbulence*3.)+g.fractal.x*(ridges(q*3.6)-.5);
  let cells=mix(.5,grainFoam,1.-water*smoothstep(.009,.064,pixel));
  let ridge=g.plunging.w*((turbulence-.5)*.89+(grainFoam-.5)*.56);
  let entry=delta.y+ridge;
  let air=(1.-g.ice.x)*exp(-pow(abs(delta.x),4.)-entry*entry*.92)*min(1.,discharge/8.)*sat(abs(g.cascadePhase.z)*5.);
  // More aeration where water meets the upstream face, a broken seam
  // along the flanks and sheltered water in the lee.
  let pressure=max(0.,dot(bank,current/max(.0001,length(current))));
  let runup=sqrt(1.-g.ice.x)*sat(g.fluid.x/10.+abs(g.river.x)*.38)*(.79*length(bank)+.35*pressure);
  let wash=max(shore*.63,runup*(.62+.74*turbulence))*g.surface.x;
  let aerated=max(air,v.foam.x)*clamp(1.14+.73*ridge,.74,1.58)+abs(v.foam.y)*.68;
  let flecks=turbulence*.71+cells*.49-.36;
  var foam=smoothstep(.53,.95,(aerated+wash)*g.fx.y+flecks);
  color+=tint*(ingredientShare(4.)+ingredientShare(5.))*(0.52+0.77*turbulence);
  var white=skyTint()*(.78+.45*l+cells*.4);
  if(water>0.){
    // A crest squeezes air against the upstream face. Behind the rock,
    // residual foam hangs in small eddies after the pressure subsides.
    let breaking=sat(.64*v.surge.x+.4*v.surge.y+.7*pressure);
    let energy=sat(g.fluid.x*.096+abs(g.river.x)*.38+breaking);
    let edge=exp(-gap*9.)*(.34+.46*energy+.31*breaking);
    let raft=runup*(.38+.56*turbulence+.31*breaking);
    let blend=smoothstep(.0,1.,abs(phase*2.-1.));
    var lace=.5;
    if((edge+raft)*g.surface.x>.001){
      let a=noise(q0*2.57+micro*.85);
      let b=noise(q1*2.57+micro*.85);
      lace=mix(a,b,blend);
    }
    let gathered=max(raft,edge)*g.surface.x*(.61+.86*lace);
    let coverage=smoothstep(.46,.93,(aerated+gathered)*g.fx.y+flecks*.91);
    foam=mix(foam,coverage*sat(g.fx.y*6.),water);

    // Filter small bubbles over a pixel and a short shutter interval.
    // Both patterns follow bank-tangent advection, fading out at reset.
    let speed=length(current-turning)*g.waves.y*g.pattern.w/(1.+g.fluid.y*.57);
    let span=max(pixel*26.,speed*.094);
    let resolved=1.-smoothstep(.13,.41,span);
    var pocket=vec2f(0.);
    if(resolved>0.&&foam>.001){
      let curl=micro*.84;
      pocket=foamPockets(q0*6.5+curl,span);
      if(dot(turning,turning)>.000001){
        pocket=mix(pocket,foamPockets(q1*6.5+curl,span),blend);
      }
      pocket*=resolved;
    }
    // Fine bubbles scatter skylight. Larger cells open windows to the
    // tinted water, with a brighter lip pointing toward the sun.
    let froth=skyTint()*(.48+.38*cells+.19*turbulence)+lightColor()*(.085*l);
    let shade=1.-.27*contact-.12*(1.-coverage);
    white=mix(white,froth*shade*(1.+.45*pocket.y),water);
    foam*=1.-water*pocket.x*(.67-.31*coverage);
  }
  foam=sat((foam+spirals*(.51+.71*turbulence))*(1.-.86*throat));
  color*=1.-throat*vec3f(.84,.67,.58);
  color=mix(color,white,foam);
  color+=strike(p,n,view,volume)+fireLight(p,n,view,volume,0.12);
  let baseColor=color;
  var sum=vec3f(0.);
  for(var layer=0;layer<select(1,2,fraction>0.);layer++){
    let materialID=select(g.scene.w,g.ingredient.w,layer>0);
    let pigment=select(g.tint.rgb,g.ingredient.rgb,layer>0);
    color=baseColor;
    if(materialID==3.){
      let drift=g.eye.w*g.slick.y;
      let tile=p.xz*g.slick.x*.51+vec2f(sin(drift*.31),-drift*.15);
      let vortex=vec2f(fbm(tile+drift*.043),fbm(tile*1.41-drift*.034+13.))-.5;
      // Disturb the skin at submerged ledges, wakes and the impact basin.
      let shear=.045+.22*air+.11*sat(v.foam.x);
      let region=tile+g.slick.z*(vortex+shear*micro+.13*bank);
      let body=fbm(region*1.2+1.2*fbm(region*1.74));
      let edge=sat(exp(-abs(body-g.slick.w)*31.)+.58*shore+.35*length(bank));
      let mask=smoothstep(g.slick.w-.06,g.slick.w+.046,body);
      let film=max(.06,1.+(body-.46)*1.59*g.oilSkin.y-.12*edge*g.oilSkin.x);
      let slick=slickFilm(g.resin.x*film,mu);
      let baseOil=mix(vec3f(.014,.006,.002),vec3f(.21,.062,.004),exp(-dist*g.tint.w));
      let illumination=.24+.34*skyTint()+.2*l+.19*min(reflected,vec3f(1.5));
      let rainbow=slick*g.resin.y*mask*(.075+.13*fresnel+.16*edge*g.oilSkin.x)*illumination;
      let mirror=sat((.085+fresnel)*g.waves.w*g.oilSkin.w);
      let highlight=ggx(n,view,g.oilSkin.z,f0)*l;
      color=mix(baseOil*(.52+.65*l)+rainbow,reflected,mirror)+lightColor()*highlight*.72+foam*.024;
      color+=fireLight(p,n,view,baseOil+rainbow,g.oilSkin.z)+strike(p,n,view,baseOil+rainbow);
    }
    if(materialID==6.){
      let curd=smoothstep(.47,.81,cells*.48+turbulence*.75);
      let beads=smoothstep(.74,.77,noise(q*3.+cells*4.))*curd;
      let cream=pigment*(.37+.24*l+.24*curd+.22*beads);
      color=mix(cream,reflected,sat(fresnel+.08)*g.waves.w)+lightColor()*spec*.54+foam*.12;
    }
    if(materialID==5.){
      color=magma((p.xz-vec2f(.02,.14)*g.eye.w*g.cascade.x)*2.47+micro*.41)+reflected*.056;
    }
    if(materialID==7.){color*=vec3f(1.1,.56,.67);}
    if(materialID==8.){
      let clay=mix(vec3f(.19,.107,.07),vec3f(.41,.31,.25),g.air.x);
      let scum=smoothstep(.51,.81,turbulence*.68+cells*.47+shore*.31)*g.celestial.w;
      color=mix(color,clay*(.44+.4*l+.22*micro.x)+scum*vec3f(.25,.19,.1),.92);
      color+=reflected*fresnel*.47+lightColor()*spec*.45;
    }
    if(materialID==12.){
      let grit=noise(p.xz*168./g.sand.x);
      let dust=fbm(p.xz*9.1/g.sand.x+micro*.071);
      let sun=sat(dot(n,g.sun.xyz));
      let facet=pow(sat(grit*1.12),16.)*(1.-smoothstep(.009,.057,pixel/g.sand.x));
      let grains=mix(pigment,vec3f(.42,.173,.051),g.sand.y)*(.52+.39*dust+.47*grit);
      color=grains*(skyTint()*.45+lightColor()*.18*l*sun);
      color+=g.sand.z*lightColor()*facet*l*.19+reflected*(.021+.28*g.sand.y)*fresnel;
    }
    if(g.post.z==1.){color=n*0.5+0.5;}
    if(g.post.z==2.){color=mix(vec3f(0.03,0.13,0.38),vec3f(1.,0.55,0.07),sat(v.foam.y*5.+0.5));}
    if(g.post.z==3.){color=vec3f(dist*0.19);}
    if(materialID==13.||materialID==14.){
      let lane=(p.xz+vec2f(.061*sin(g.eye.w*.14),-g.eye.w*.37*g.sludge.z))/g.sludge.y;
      let raft=fbm(lane*2.18+micro*.15);
      let broken=noise(lane*26.8+raft*3.88);
      let slick=smoothstep(.57,.73,raft+.16*broken+.29*foam);
      let mud=contaminated(materialID,pigment,color,raft,broken,slick*(.32+.68*broken));
      color=mix(mud,reflected,fresnel*.80)+lightColor()*spec*.27;
    }
    if(materialID==11.){
      let solids=fbm(p.xz*8.+micro+g.eye.w*.05);
      color=pigment*(.25+.69*solids+.27*turbulence)*(.56+.51*l)+.08*reflected*fresnel+lightColor()*.062*spec;
    }
    if(materialID==10.){
      color=mix(vec3f(.12,.001,.003)*(.21+.69*turbulence+.41*foam),reflected,fresnel*.79)+lightColor()*spec*.44;
    }
    sum+=color*select(1.-fraction,fraction,layer>0);
  }
  color=sum+mixtureFoam(fraction,cells);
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
  color=mix(color,vec3f(.72,.85,.91),g.wakeFx.y*v.glint*(.55+.45*turbulence));
  color+=lightColor()*g.wakeFx.z*v.glint*v.glint*max(.08,sat(dot(n,g.sun.xyz)));
  color+=rig(p,n,view,volume,.11);
  if(g.ice.x*g.crystal.w>0.){
    // Stationary fracture network in pool space. The waterfall keeps an
    // open lead below the impact while shallows and sheltered banks glaze.
    let st=p.xz/g.crystal.x;
    let grainIce=fbm(st*1.78);
    let cover=g.crystal.w*g.ice.x;
    let glaze=smoothstep(.29,.61,cover+.19*shore+.21*grainIce-.22*air-.32*air*(1.-cover));
    if(glaze>0.){
      let domain=st*vec2f(.94,1.62)+.23*vec2f(fbm(st*2.87),fbm(st*4.74+15.))+.065*fbm(st*11.7);
      let q=floor(domain);
      var first=10.;
      var second=10.;
      for(var j=-1;j<=1;j++){for(var k=-1;k<=1;k++){
        let cell=q+vec2f(f32(j),f32(k));
        let m=dot(cell,vec2f(3.728,49.13));
        let center=cell+.13+.74*vec2f(hash(m),hash(m+17.));
        let d=distance(center,domain);
        second=min(second,max(first,d));
        first=min(first,d);
      }}
      let fissure=exp(-59.*(second-first))*smoothstep(.22,.68,grainIce);
      let hair=exp(-128.*abs(fbm(st*5.64+grainIce)-.54));
      let airIce=sat(.26*g.ice.z+g.frost.y*(grainIce*.6+.19*hair)+.18*shore);
      let transIce=exp(-vec3f(2.35,.76,.37)*g.crystal.z*(.21+cover)*(.45+grainIce));
      let blueIce=transIce*(skyTint()*.5+vec3f(.085,.18,.23));
      let snow=mix(blueIce,skyTint()*(.73+.26*l),airIce);
      let trapped=bed*transIce*(1.-airIce);
      let polished=mix(snow,trapped,g.ice.w*.54);
      let frost=vec3f(.42,.63,.76)*(fissure+.19*hair)*g.crystal.y*(.3+.5*l);
      let glass=mix(polished,reflected,.14+.5*fresnel)+frost+lightColor()*spec*.53;
      color=mix(color,glass,glaze);
    }
  }
  // Keep the visible submerged object ID through refraction.
  let seen=textureLoad(opaque,clamp(vec2i(through*g.screen.xy),vec2i(0),vec2i(g.screen.xy)-1),0).a;
  return vec4f(atmospheric(p,waterPaint(color)),select(1.,seen,seen>=44.&&seen<64.));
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

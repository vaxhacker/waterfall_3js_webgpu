@fragment fn atmosphere(q:Quad)->@location(0) vec4f {
  var dir=ray(q.uv);
  dir.y*=1.-2.*g.detail.z;
  return vec4f(sky(dir),1.);
}
struct Geometry {
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) kind: vec2f,
}
struct Varyings {
  @builtin(position) pos:vec4f,
  @location(0) world:vec3f,
  @location(1) normal:vec3f,
  @location(2) kind:vec2f,
}

fn triplanar(p:vec3f,w:vec3f,layer:i32,lod:f32)->vec3f{
  return textureSampleLevel(rockMaps,linear,p.zy,layer,lod).rgb*w.x+
    textureSampleLevel(rockMaps,linear,p.xz,layer,lod).rgb*w.y+
    textureSampleLevel(rockMaps,linear,p.xy,layer,lod).rgb*w.z;
}
fn windBend(p:vec3f,bend:f32,phase:f32)->vec3f{
  let t=g.eye.w*g.breeze.x*g.cycle.x;
  let axis=vec2f(cos(g.breeze.y),sin(g.breeze.y));
  let offset=dot(p.xz,axis)*4.6/g.flex.y;
  let gust=1.+g.breeze.z*sin(2.*PI*t/g.breeze.w-offset*.43);
  let motion=sin(t*1.67-offset+phase*.21)+.31*sin(t*2.71+p.z+phase);
  let flutter=.32*g.flex.x*sin(t*7.3+p.x*4.35+phase*2.);
  let bendScale=g.forest.w*bend*(.032+abs(g.physics.y)*.033);
  let d=axis*bendScale*(motion*gust+flutter+.48*g.physics.y);
  return vec3f(d.x,bendScale*flutter,d.y+.18*bendScale*sin(t+phase));
}
fn displace(v:Geometry)->vec3f {
  var p=v.p;
  let kind=floor(v.kind.x);
  if(kind>=7.){
    let density=select(select(g.forest.y,g.forest.x,kind==7.||kind==11.||kind==12.),g.forest.z,kind==10.);
    if(fract(v.kind.x)>=density){return vec3f(0.,-80.,0.);}
    if(kind==10.){p=v.n+(p-v.n)*vec3f(g.grove.y,g.grove.x,g.grove.y);}
  }
  if(kind>=7. || kind==3. || kind==1.){
    let bend=select(sat(p.y*.83),sat(p.y-v.n.y),kind==10.);
    let amount=select(select(1.,g.flex.w,kind==8.||kind==9.),g.leaves.x,kind==10.);
    p+=windBend(p,bend,fract(v.kind.x)*5.)*amount;
  }
  if(v.kind.x==5.){
    if(g.scene.z==0.){return vec3f(0.,-100.,0.);}
    p.y+=sin(g.eye.w*0.53+p.x)*0.6;
  }
  return warp(p);
}
@vertex fn shadowVS(v:Geometry)->@builtin(position) vec4f {return g.light*vec4f(displace(v),1.);}
@vertex fn rockVS(v:Geometry)->Varyings {
  let p=displace(v);
  let normal=select(v.n,normalize(vec3f(p.x-v.n.x,0.4,p.z-v.n.z)),floor(v.kind.x)==10.);
  return Varyings(clip(p),p,normal,vec2f(floor(v.kind.x),v.kind.y));
}
// Weathering follows world coordinates so veins stay on the stone during camera motion.
fn patina(c:vec3f,p:vec3f,n:vec3f,plant:bool)->vec3f{
  let uv=(p.xy+p.z*vec2f(.58,.73))*g.style.z;
  let mineral=fbm(uv*2.4);
  let wear=fbm(uv*14.+mineral*5.);
  let luminance=dot(c,vec3f(.24,.68,.08));
  let gold=vec3f(1.,.53,.088);
  if(plant){
    let aged=smoothstep(.16,.82,mineral+.23*n.y);
    return mix(c, (.016+1.7*luminance)*mix(vec3f(.31,.33,.18),gold,aged),sat(.85*g.game.z));
  }
  let seam=1.-smoothstep(.006,.033,abs(mineral+.13*wear-.58));
  let edge=pow(sat(n.y+.14),4.)*smoothstep(.43,.72,wear);
  let gilt=(seam*.48+edge*.72)*smoothstep(.25,.6,wear)*g.game.z;
  return mix(c,vec3f(.67,.76,.8)*luminance,.67)+gold*gilt*(.18+luminance);
}
fn bedColor()->vec3f {
  if(g.scene.x==5.){return vec3f(.74,.51,.233);}
  if(g.scene.x==1.){return vec3f(0.53,0.82,0.98);}
  if(g.scene.x==2.){return vec3f(0.51,0.19,0.066);}
  if(g.scene.x==3.){return vec3f(0.033,0.023,0.04);}
  if(g.scene.x==4.){return vec3f(0.56,0.58,0.62);}
  return vec3f(0.125,0.135,0.123);
}
@group(0) @binding(6) var<storage,read> moisture:array<vec4f>;
@fragment fn rockFS(v:Varyings)->@location(0) vec4f {
  let p=v.world;
  if((g.detail.z>0. && p.y<0.)||cutaway(p)){discard;}
  let view=normalize(g.eye.xyz-p);
  let kind=i32(v.kind.x+0.5);
  let plant=kind==1 || kind==2 || kind==3 || kind>=7;
  var n=normalize(v.normal);
  let uv=vec2f(p.x+p.z*0.72,p.y+p.z*0.58-p.x*0.16);
  let fine=fbm(uv*12.);
  let blotch=fbm(uv*1.6+fine*0.42);
  let tile=clamp(vec2i(((p.xz-vec2f(0.,g.pool.y))/g.pool.x+0.5)*g.detail.x),vec2i(0),vec2i(i32(g.detail.x)-1));
  let splatter=moisture[tile.y*i32(g.detail.x)+tile.x].w;
  let wet=g.fx.x*max(max(select(0.,g.storm.y*0.83,g.storm.x>0. && g.storm.x<5.),splatter),(1.-smoothstep(0.05,1.65+blotch*1.3,p.y))*sat((8.-length(p.xz))*0.8+0.3));
  var color=bedColor();
  var rough=mix(0.8,0.17,wet);
  var metallic=0.;
  if(plant){
    color=select(vec3f(0.056,0.135,0.035),vec3f(0.074,0.145,0.016),kind==3);
    if(kind==7){
      color=mix(vec3f(0.081,0.16,0.018),mix(vec3f(0.98,0.46,0.024),vec3f(0.71,0.033,0.007),smoothstep(0.43,0.68,blotch)),smoothstep(0.42,0.94,g.grove.z+blotch*0.42));
    }
    if(kind==8){color=mix(vec3f(0.13,0.22,0.038),vec3f(0.53,0.32,0.095),g.grove.z);}
    if(kind==9){color=vec3f(.55,.42,.19)*(.41+.86*fine);}
    if(kind==10){color=vec3f(0.068,0.225,0.023);}
    if(kind==11){color=vec3f(0.042,0.15,0.052);}
    if (kind==2||kind==12){color=vec3f(0.075,0.046,0.025);}
    if(g.scene.x==1.){color=mix(color,bedColor(),0.75);}
    n=normalize(n+vec3f(fine-0.5,0.2,blotch-0.5));
  } else {
    let layers=fbm(vec2f(uv.x*2.,(p.y-p.x*0.132-p.z*0.06)*11.*g.wild.w)+blotch*2.);
    let vein=smoothstep(0.06,0.23,abs(layers-0.54));
    let spots=textureSampleLevel(grain,linear,uv*0.093,0.).rgb-0.5;
    let moss=select(0.,smoothstep(0.51,0.7,blotch*0.84+fine*0.21+n.y*0.26)*smoothstep(-0.1,0.39,p.y),g.scene.x==0.);
    let stone=fbm(uv*48.+layers*2.);
    let seams=smoothstep(0.01,0.064,abs(layers+fine*0.1-0.50));
    color*=max(0.1,0.12+1.28*layers+vein*0.51+spots.b*0.42+(stone-0.5)*1.6)*(0.54+0.46*seams);
    color=mix(color,vec3f(0.103,0.165,0.025)*(0.08+fine+stone*0.83+spots.r*0.72),moss);
    color*=1.-0.52*wet;
    n=normalize(n+(spots*0.56+vec3f(fine-0.5,layers-0.5,blotch-0.5))*(0.68+0.45*moss));
    if(g.style.x>=2.){
      let scale=g.style.z/3.;
      var q=p*vec3f(scale,-scale,scale);
      if(g.style.x==CONSOLE){q=(floor(q*64.)+.5)/64.;}
      let lod=max(0.,log2(2048.*scale*distance(p,g.eye.xyz)/g.screen.y));
      var w=pow(abs(n),vec3f(5.));
      w/=max(0.001,w.x+w.y+w.z);
      let base=pow(triplanar(q,w,0,lod),vec3f(2.2));
      let arm=triplanar(q,w,2,lod);
      var bump=triplanar(q,w,1,lod)*2.-1.;
      let axes=vec3f(w.z+w.y,w.x+w.z,w.y+w.x);
      if(g.style.x==4.||g.style.x==FANTASY){
        let detailQ=q*3.63+0.52;
        bump+=0.4*(triplanar(detailQ,w,1,lod+1.8)*2.-1.);
        color*=0.7+triplanar(detailQ,w,0,lod+1.8);
      }
      let tangent=vec3f(bump.x*axes.x,-bump.y*axes.y,(bump.x*w.x+bump.y*w.y));
      n=normalize(n+tangent*0.84);
      let reflectance=base*(bedColor()*5.6+0.21);
      let growth=vec3f(0.073,0.146,0.014)*smoothstep(0.18,0.65,base.g+0.21);
      color=mix(color,mix(reflectance,growth,moss*0.83)*arm.r*(1.-wet*0.48),0.8);
      rough=mix(max(0.35,arm.g),0.13,wet);
    }
    if(g.scene.x==4. || g.scene.x==3. || g.scene.x==1.){
      rough=0.12+0.13*fine;
      metallic=select(0.25,0.85,g.scene.x==4.);
    }
    if(kind==6){color=mix(color,vec3f(.62,.52,.37)*(.32+fine+.2*blotch),.62);}
    if(g.style.w>=7.&&g.style.w<=9.){
      let d=abs(blotch-.53);
      color=vec3f(dot(color,vec3f(.4,.55,.24))+.03)*(1.+g.celestial.z*(smoothstep(.055,.09,d)-.5)*.41);
    }
    if(g.style.w==10.){color=mix(color,vec3f(.61,.5,.37),g.celestial.w*smoothstep(.26,.75,blotch));}
    if(p.y<0.){
      let flow=p.xz*3.+g.eye.w*0.39;
      let caustic=abs(fbm(flow)+fbm(flow.yx*1.2-g.eye.w*0.6)-1.);
      color*=1.+g.river.y*2.6*exp(-caustic*30.);
    }
  }
  if(!plant&&g.style.w<7.&&g.grove.w>.5&&g.scene.x==0.){
    let distant=smoothstep(12.,25.,length(p.xz))*smoothstep(-.1,1.,p.y);
    let scrub=fbm(p.xz*.8+fine*.64);
    let heath=mix(vec3f(.013,.032,.006),vec3f(.11,.16,.034),scrub*scrub*1.9);
    color=mix(color,heath*(.38+fine*1.21),distant*.94);
  }
  if(g.style.x==FANTASY){color=patina(color,p,n,plant);}
  if(g.style.x==CONSOLE){n=normalize(mix(n,v.normal,.62));}
  let snow=smoothstep(0.59,0.91,n.y*0.47+blotch*0.65+g.ice.z*0.54-0.18)*g.ice.z*smoothstep(-0.01,0.34,p.y);
  color=mix(color,vec3f(0.79,0.89,1.),snow);
  if(g.style.x==7.&&!plant){
    let cell=floor(p*12./g.paint.w);
    let chips=hash(dot(cell,vec3f(7.1,21.2,3.16)));
    n=normalize(v.normal);
    let grass=select(bedColor(),vec3f(.098,.31,.046),n.y>.9&&g.scene.x==0.&&p.y>0.);
    color=grass*(.65+floor(4.*chips)*.21);
    rough=.81;
  }
  let l=shadow(p+n*0.022);
  let light=select(sat(dot(n,g.sun.xyz)),0.22+0.68*abs(dot(n,g.sun.xyz)),plant);
  let ambient=g.ambient.x*skyTint()*(0.19+0.17*n.y)+vec3f(0.015,0.043,0.047);
  let spec=ggx(n,view,rough,mix(0.04,0.66,metallic));
  color*=v.kind.y*max(0.08,0.94+1.5*(blotch-0.5)+0.7*(fine-0.5));
  let rim=pow(1.-sat(dot(n,view)),3.);
  let reflectedLight=max(0.,dot(n,normalize(vec3f(-0.4,0.9,0.2))));
  let warmth=pow(sat(fbm(p.xz*0.6+p.y*0.12)+0.21),4.);
  var lit=color*lightColor()*reflectedLight*warmth*0.38+rim*skyTint()*0.026+color*(ambient+lightColor()*(light*l*0.34))+lightColor()*l*spec*0.74;
  if(!plant){
    let reflectedDir=reflect(-view,n);
    lit+=sky(reflectedDir)*max(0.,reflectedDir.y+0.3)*schlick(0.04,dot(view,n))*(0.48*wet+metallic);
    if(g.scene.w==4.||g.scene.w==5.){lit+=g.tint.rgb*0.48*wet;}
  }
  if(plant){
    let backlit=pow(sat(dot(-view,g.sun.xyz)),4.)*(0.13+l*0.38);
    lit+=lightColor()*color*backlit;
    if(g.style.x>=3. && kind>=7 && kind<=11){
      let dew=pow(sat(dot(n,normalize(view+g.sun.xyz))),48.)*l*wet;
      lit+=lightColor()*(dew*0.15+pow(rim,2.)*0.012);
    }
  }
  if(g.style.w==12.&&(kind==4||kind==6)){
    let face=normalize(v.normal);
    let side=p.x*.878-p.z*.479;
    let brick=vec2f(side*2.8,p.y*6.2);
    let bond=fract(brick+vec2f(.5*floor(brick.y),0.));
    let mortar=smoothstep(0.,.084,min(bond.x,bond.y));
    let red=mix(vec3f(.15,.064,.027),vec3f(.24,.058,.018),mortar);
    let soot=smoothstep(17.,20.,p.y);
    let material=select(red,vec3f(.72,.674,.55)*(1.-soot*.78),kind==6);
    let row=vec2f(side*1.85,p.y*2.87);
    let pane=fract(row);
    let lamp=step(.19,pane.x)*step(.16,pane.y)*step(.37,hash(floor(row.x)+floor(row.y)*.07))*step(6.18,p.y)*step(p.y,9.1);
    lit=material*(.14+.61*sat(dot(face,g.sun.xyz))*lightColor()*l)*(.54+.91*fine)*v.kind.y;
    if(kind==4){lit+=lamp*vec3f(2.3,.66,.12)*g.drops.w;}
  }
  if(g.nocturne.w>0.&&kind==4&&abs(p.z-3.14)<1.4){
    let face=p.xy-vec2f(-.52,.88);
    var d=abs(length(face)-.432);
    for(var i=0.;i<5.;i+=1.){
      let a=i*2.*PI/5.;
      let b=a+4.*PI/5.;
      let start=vec2f(sin(a),-cos(a))*.42;
      let line=vec2f(sin(b),-cos(b))*.42-start;
      let q=face-start;
      d=min(d,length(q-line*sat(dot(q,line)/dot(line,line))));
    }
    let trim=exp(-abs(p.y-1.424)*50.)+.7*exp(-abs(p.y-.35)*54.);
    let symbol=exp(-d*68.)*step(3.72,p.z);
    lit=lit*.39+g.nocturne.z*vec3f(1.65,.034,.004)*(.26*trim+symbol)*(.88+.12*sin(g.eye.w*2.4));
  }
  if(g.style.w==2.){lit*=0.34;}
  lit+=rig(p,n,view,color,rough)+strike(p,n,view,color)+fireLight(p,n,view,color,rough);
  return vec4f(atmospheric(p,lit),1.);
}

struct Instance {
  @location(3) x:vec4f,
  @location(4) y:vec4f,
  @location(5) z:vec4f,
  @location(6) data:vec4f,
}
struct Scan {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) n:vec3f,
  @location(2) uv:vec2f,
  @location(3) data:vec4f,
}
fn scanPoint(v:Geometry,i:Instance)->vec3f{
  let q=vec4f(v.p,1.);
  var p=vec3f(dot(i.x,q),dot(i.y,q),dot(i.z,q));
  if(i.data.x>=7.){
    let threshold=select(g.forest.x,g.pool.w,i.data.y<0.);
    if(abs(i.data.y)>threshold){return vec3f(0.,-140.,0.);}
    let weight=sat(length(p-vec3f(i.x.w,i.y.w,i.z.w))*1.3);
    p+=windBend(p,weight,i.data.w)*select(1.,g.flex.z,i.data.x==7.);
  }
  return warp(p);
}
@vertex fn scanVS(v:Geometry,i:Instance)->Scan{
  let p=scanPoint(v,i);
  let n=normalize(vec3f(dot(cross(i.y.xyz,i.z.xyz),v.n),dot(cross(i.z.xyz,i.x.xyz),v.n),dot(cross(i.x.xyz,i.y.xyz),v.n)));
  var shade=i.data;
  if(i.data.x>=7.){shade.z*=.39+.61*smoothstep(.0,.49,length(p-vec3f(i.x.w,i.y.w,i.z.w)));}
  return Scan(clip(p),p,n,v.kind,shade);
}
@vertex fn scanSun(v:Geometry,i:Instance)->Scan{
  let p=scanPoint(v,i);
  return Scan(g.light*vec4f(p,1.),p,v.n,v.kind,i.data);
}
@fragment fn cutout(v:Scan){
  if(v.data.x>=7.&&textureSampleLevel(rockMaps,linear,v.uv,i32(round(v.data.x)),1.).a<.44){discard;}
}
fn surfaceNormal(p:vec3f,uv:vec2f,n:vec3f,tangent:vec3f)->vec3f{
  let u=cross(dpdy(p),n);
  let v=cross(n,dpdx(p));
  let t=u*dpdx(uv.x)+v*dpdy(uv.x);
  let b=u*dpdx(uv.y)+v*dpdy(uv.y);
  let scale=inverseSqrt(max(1.e-12,max(dot(t,t),dot(b,b))));
  let flip=select(-1.,1.,dot(dpdx(p),u)>0.);
  return normalize(n*tangent.z+(t*tangent.x-b*tangent.y)*scale*flip);
}
@fragment fn scanFS(v:Scan)->@location(0) vec4f {
  let p=v.p;
  let id=i32(round(v.data.x));
  var tex=textureSample(rockMaps,linear,v.uv,id);
  if(g.style.x==CONSOLE){
    tex=textureSampleLevel(rockMaps,linear,(floor(v.uv*128.)+.5)/128.,id,4.);
  }
  let bump=textureSample(rockMaps,linear,v.uv,min(id+1,6)).rgb*2.-1.;
  var n=surfaceNormal(p,v.uv,normalize(v.n),bump);
  if(tex.a<.41||cutaway(p)||(g.detail.z>0. && p.y<0.)){discard;}
  let view=normalize(g.eye.xyz-p);
  let plant=id>=7;
  let uv=p.xz+p.y*vec2f(.41,.77);
  let wet=g.fx.x*max(select(0.,g.storm.y,g.storm.x>0. && g.storm.x<5.),1.-smoothstep(.08,1.94,p.y));
  var albedo=pow(tex.rgb,vec3f(2.2))*v.data.z;
  let fine=fbm(uv*13.);
  let broad=fbm(uv*1.7+vec2f(v.data.w));
  var rough=mix(.76,.23,wet);
  if(plant){
    n=normalize(v.n)*select(-1.,1.,dot(v.n,view)>0.);
    let hue=mix(vec3f(.49,.86,.48),vec3f(1.14,1.12,.66),broad);
    albedo*=mix(hue,vec3f(2.7,.42,.22),smoothstep(.44,.94,g.grove.z+.6*(fine-.5)));
    rough=.42;
  }else{
    let lichen=ridges(uv*8.);
    albedo*=1.+.22*(g.wild.w-1.)*(fbm(vec2f(uv.x, p.y*11.*g.wild.w)+fine)-.5);
    let carpet=smoothstep(.37,.66,broad*.6+fine*.27+sat(n.y)*.34+g.fractal.x*(lichen-.5));
    let moss=vec3f(.053,.104,.019)*(.45+fine+g.fractal.x*lichen);
    albedo=mix(albedo*vec3f(.61,.73,.78),moss,carpet*.84);
    if(g.style.w>=7.&&g.style.w<=9.){albedo=vec3f(dot(albedo,vec3f(.6,.7,.35))+.05);}
    if(g.scene.x>0.){albedo=mix(albedo,bedColor(),.78);}
    if(g.scene.x==3.||g.scene.x==4.){rough=.145;}
    albedo*=1.-wet*.36;
    if(g.style.x==4.||g.style.x==FANTASY){
      let grit=textureSampleLevel(rockMaps,linear,uv*g.style.z,1,max(0.,log2(length(g.eye.xyz-p)*1800./g.screen.y))).xy-.5;
      n=normalize(n+vec3f(grit.x,grit.y,0.)*.38);
    }
  }
  if(g.style.x==FANTASY){albedo=patina(albedo,p,n,plant);}
  if(g.style.x==CONSOLE&&!plant){n=normalize(v.n);}
  let shade=shadow(p+n*.012);
  let nl=sat(dot(n,g.sun.xyz));
  let hemi=.48+.38*n.y;
  let skyLight=g.ambient.x*skyTint()*(.25+.42*hemi)*(.42+.58*g.droplet.w);
  let leafLight=select(0.,.37*sat(dot(-n,g.sun.xyz))+.15*pow(sat(dot(-view,g.sun.xyz)),4.),plant);
  let snow=g.ice.z*smoothstep(.31,.93,n.y+fine*.42);
  albedo=mix(albedo,vec3f(.76,.85,.92),snow);
  let spec=ggx(n,view,rough,.043);
  var c=albedo*(skyLight+lightColor()*(nl*.32+leafLight)*shade)+lightColor()*spec*shade*.48;
  if(!plant){
    let dir=reflect(-view,n);
    let fresnel=schlick(.04,sat(dot(n,view)));
    c+=sky(dir)*fresnel*(.035+.63*wet)*sat(dir.y+.25);
    if(g.scene.x==4.){c=mix(c,sky(dir)*.82,.71);}
  }
  if(g.style.w==2.){c*=.29;}
  if(g.scene.w==5.){c+=vec3f(.74,.097,.008)*g.river.z*exp(-abs(p.y));}
  c+=rig(p,n,view,albedo,rough)+strike(p,n,view,albedo)+fireLight(p,n,view,albedo,rough);
  return vec4f(atmospheric(p,c),1.);
}

struct Bird {
  @builtin(position) pos:vec4f,
  @location(0) world:vec3f,
  @location(1) normal:vec3f,
  @location(2) local:vec3f,
  @location(3) feather:vec2f,
  @location(4) @interpolate(flat) pigment:vec3f,
}
fn birdTurn(angle:f32)->mat2x2f {
  let c=cos(angle);
  let s=sin(angle);
  return mat2x2f(c,s,-s,c);
}

@vertex fn birdVS(v:Geometry,@builtin(instance_index) instance:u32)->Bird {
  let id=f32(instance);
  let t=g.eye.w;
  let seed=hash(id*17.42+1.);
  let size=g.birds.z*(.96+.1*hash(id+27.));
  let spread=g.birds.y;
  let span=24.+g.flock.x*g.birds.x;
  let x=fract((t*4.*g.flock.y+6.-id*1.27*g.birds.x)/span)*span-11.;
  // Consecutive birds take different depth lanes. Follow the analytic
  // tangent rather than yawing the mesh independently of its direction.
  let arc=.31*x+1.57*id;
  let climb=.38*x+2.24*id;
  let lane=fract(.618034*id+.18)-.5;
  let spreadZ=min(2.3,spread);
  let z=3.74+lane*3.34*spreadZ+.94*sin(arc);
  let y=g.flock.z+(.51*sin(climb)+(seed-.5)*1.85)*spread;
  let phase=2.*PI*t*g.flock.w*(2.61+.71*seed)+id*6.87;
  let glide=smoothstep(.54,.97,sin(.93*t+seed*23.));
  let effort=smoothstep(0.,.26,g.flock.w)*(1.-.91*glide);
  let bodyLift=-.037*sin(phase-.75)*effort*size;
  let origin=vec3f(x,max(.12+size*.65,y+bodyLift),z);
  let pitch=.194*spread*cos(climb)+.036*effort*sin(phase-.5);
  let forward=normalize(vec3f(1.,pitch,.2914*cos(arc)));
  let flank=normalize(cross(forward,vec3f(0.,1.,0.)));
  let frame=mat3x3f(forward,cross(flank,forward),flank);
  let bank=-.36*sin(arc)*min(1.,g.flock.y);

  var p=v.p;
  var n=v.n;
  let code=u32(v.kind.y);
  let layer=f32(code>>16u);
  let uv=vec2f(f32((code>>8u)&255u),f32(code&255u))/255.;
  var roll=bank;
  if(code>0u){
    // Two successive rotations about shoulder and wrist keep the hand
    // attached. Outer primaries bend later than the arm on the upstroke.
    let side=sign(p.z);
    let reach=abs(p.z)-.07;
    let tip=smoothstep(.26,.59,reach);
    let arm=.095+effort*(.91*sin(phase)-.08*sin(2.*phase));
    let hand=.06+effort*(1.02*sin(phase-.71-tip*.17)-.14*cos(phase));
    let armLength=min(reach,.255);
    let handLength=reach-armLength;
    let a=birdTurn(arm);
    let b=birdTurn(hand);
    let lift=a*vec2f(armLength,0.)+b*vec2f(handLength,0.);
    let twist=mix(arm,hand,smoothstep(.215,.296,reach));
    let skin=birdTurn(twist);
    let curve=lift+skin*vec2f(0.,p.y-.05);
    p=vec3f(p.x-.072*tip*effort*(1.+cos(phase)),.05+curve.y,side*(.07+curve.x));
    let direction=skin*vec2f(side*n.z,n.y);
    n=vec3f(n.x,direction.y,direction.x*side);
  }else{
    // The long tail acts as a rudder while the head stays nearly level.
    let rudder=smoothstep(.185,.71,-p.x);
    let head=smoothstep(.107,.218,p.x);
    roll*=1.-head*.79;
    let trim=birdTurn(rudder*(.15*sin(arc)-.052*cos(phase-.8)*effort)-head*pitch*.68);
    p=vec3f(trim*(p.xy-vec2f(.16,.07))+vec2f(.16,.07),p.z);
    n=vec3f(trim*n.xy,n.z);
    p.z+=rudder*bank*.16;
  }
  let turn=birdTurn(roll);
  let local=vec3f(p.x,turn*p.yz);
  let point=warp(origin+frame*local*size);
  let normal=frame*vec3f(n.x,turn*n.yz);
  return Bird(clip(point),point,normal,v.p,uv,vec3f(v.kind.x,layer,seed));
}

@fragment fn birdFS(v:Bird)->@location(0) vec4f {
  let quality=g.lensKit.w;
  let p=v.local;
  let id=u32(v.pigment.x);
  let layer=v.pigment.y;
  let seed=v.pigment.z;
  let eye=vec3f(g.eye.x,g.eye.y*(1.-2.*g.detail.z),g.eye.z);
  let view=normalize(eye-v.world);
  var n=normalize(v.normal);
  // The same cambered surface carries the underside and top of each vane.
  n=select(n,-n,dot(n,view)<0.);
  let width=abs(2.*v.feather.y-1.);
  let lengthwise=v.feather.x;
  let barbPhase=lengthwise*54.-width*5.7;
  let footprint=fwidth(barbPhase);
  let cell=vec2f(p.x*29.+.5*abs(sin(p.y*34.)),p.y*48.+abs(p.z)*32.);
  let bodyFootprint=length(fwidth(cell));
  let pigment=array<vec3f,6>(vec3f(1.04,.034,.018),vec3f(1.27,.63,.014),
    vec3f(.007,.127,.97),vec3f(.006,.38,.21),vec3f(.93,.82,.67),vec3f(.012,.01,.014));
  var albedo=pigment[id];
  let wing=layer>0.;
  let bill=p.x>.302&&id>=4u;
  let iris=!wing&&p.z*p.z>.011&&p.x>.24&&p.x<.29&&p.y>.108;
  let feathers=wing||id==0u||id==2u;
  var rough=select(.39,.65,feathers);
  var relief=1.;
  if(feathers){
    // Feather patterns stay in the bind pose. No noise slides over a
    // wing when it flaps or over the bird as it flies across the world.
    if(id==0u){
      albedo=mix(albedo,vec3f(.56,.009,.024),.51*(1.-smoothstep(-.22,.17,p.x)));
      albedo.g*=.77+.55*seed;
    }
    if(id==2u||id==3u){
      let tip=smoothstep(.28,.99,lengthwise);
      albedo=mix(albedo,vec3f(.006,.066,.42),tip*.68);
      albedo+=vec3f(.005,.12,.19)*(1.-tip)*(.42+.58*seed);
    }
    if(quality>.5){
      if(wing&&layer<5.){
        let center=1.-smoothstep(.006,.056+footprint*.018,width);
        let edge=smoothstep(.68,1.,width);
        let barbs=cos(2.*PI*barbPhase)*(1.-smoothstep(.2,.66,footprint));
        relief=.78+.23*lengthwise+.18*center-.27*edge;
        if(quality>1.5){
          relief+=.112*barbs+.13*(noise(vec2f(lengthwise*162.,width*9.))-.5);
        }
      }else{
        let row=fract(cell.y+.5*floor(cell.x));
        let crest=fract(cell.x+.48*(row-.5)*(row-.5));
        let scallop=smoothstep(.73,1.,crest)-.14;
        relief=1.-.29*scallop*(1.-smoothstep(.22,.85,bodyFootprint));
        if(quality>1.5){
          let st=vec2f(p.x*97.-p.y*49.,p.z*285.+p.y*258.);
          relief+=.24*(noise(st)-.5)*(1.-smoothstep(.09,.77,bodyFootprint));
        }
      }
    }
    if(wing){
      let back=smoothstep(.17,.91,-n.y);
      albedo=mix(albedo,vec3f(.49,.045,.024),back*.27);
    }
  }else if(bill){
    let tip=smoothstep(.361,.404,p.x);
    albedo*=1.-tip*(1.-smoothstep(.014,.109,p.y))*.89;
    if(quality>1.5){albedo*=.91+.15*noise(p.xy*vec2f(520.,69.));}
  }
  if(iris){rough=.18;}
  let saturation=select(1.,g.birds.w,feathers);
  albedo=max(vec3f(.003),mix(vec3f(dot(albedo,vec3f(.28,.6,.12))),albedo,saturation));
  let facing=sat(dot(n,view));
  let sun=dot(n,g.sun.xyz);
  let shade=shadow(v.world+n*.014);
  let rim=pow(1.-facing,3.);
  let skyFill=skyTint()*(.25+.17*n.y)+vec3f(.13,.117,.114);
  let direct=lightColor()*shade*(.045+.26*sat(sun));
  let transmission=select(0.,.23*sat(-sun)*(.34+.66*lengthwise),wing);
  let radiance=g.spray.x;
  let sheen=ggx(n,view,rough,.042)*shade;
  let highlights=lightColor()*(.34+.18*radiance)*sheen;
  let backlight=lightColor()*transmission*shade;
  let ambient=skyFill+vec3f(.09+.18*radiance);
  var result=albedo*relief*(ambient+direct+backlight)+highlights;
  result+=mix(albedo,vec3f(1.),.13)*radiance*rim*.46;
  if(iris&&id==4u&&abs(p.z)>.114){result+=vec3f(1.5);}
  result+=rig(v.world,n,view,albedo,rough)+fireLight(v.world,n,view,albedo,rough);
  return vec4f(atmospheric(v.world,result),1.);
}

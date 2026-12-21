struct WizardHat {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) normal:vec3f,
  @location(2) local:vec3f,
  @location(3) @interpolate(flat) ink:f32,
  @location(4) wet:f32,
}

@vertex fn wizardHatVS(@location(0) point:vec3f,@location(1) normal:vec3f,@location(2) ink:vec2f)->WizardHat{
  let centre=g.hat.xy;
  let size=g.hat.z;
  let water=floatingSurface(centre);
  let turn=pondTurn(g.hat.w);
  let axis=turn*point.xz;
  let tilt=clamp(water.yz,vec2f(-.115),vec2f(.115));
  // A rigid crown takes the local mean slope. Only the loose edge
  // follows the short waves. Hold the brim just in contact with the film.
  let up=normalize(vec3f(-tilt.x,1.,-tilt.y));
  let east=normalize(vec3f(1.,tilt.x,0.));
  let basis=mat3x3f(east,up,cross(east,up));
  let centre3=vec3f(centre.x,water.x,centre.y);
  var p=centre3+size*(basis*vec3f(axis.x,point.y,axis.y));
  var immersion=p.y-water.x;
  if(ink.y>0.){
    let local=floatingSurface(p.xz).x;
    let softness=smoothstep(.52,.94,length(point.xz));
    p.y=mix(p.y,local+size*point.y,.69*softness);
    immersion=p.y-local;
  }
  let rotated=turn*normal.xz;
  let n=basis*vec3f(rotated.x,normal.y,rotated.y);
  var pos=clip(p);
  if(size<=0. || !floatingWet(centre)){pos=vec4f(2.,2.,2.,1.);}
  return WizardHat(pos,p,n,point,ink.x,immersion);
}

@fragment fn wizardHatFS(v:WizardHat)->ZonePixel{
  let px=max(length(dpdx(v.local)),length(dpdy(v.local)))*g.sampling.x;
  if(g.detail.z>0. && v.p.y<poolStage()){discard;}
  let eye=scenePoint(g.eye.xyz);
  let view=normalize(eye-v.p);
  let n=normalize(v.normal);
  let fresnel=pow(1.-sat(dot(n,view)),3.);
  let surface=v.local.xy+v.local.z*vec2f(-.67,.35);
  let grain=noise(surface*233.)-.5;
  let woven=1.-smoothstep(.0035,.013,px);
  let dye=cityColor(g.hatFelt.x);
  let velvet=vec3f(.062,.037,.104)+.155*dye;
  let gem=vec3f(.145,.92,.87)*g.hatFelt.y;
  let wet=1.-smoothstep(-.014,.108,v.wet);
  let nap=noise(surface*58.);
  let fine=.76+.26*noise(surface*16.)+.21*nap+.43*grain*woven;
  var paint=velvet*fine;
  var metal=0.;
  var light=vec3f(0.);
  var rough=.76-.38*wet;
  if(v.ink==2.){
    paint=vec3f(.091,.024,.011)*fine;
    let stitch=abs(v.local.y-.216-.022*sin(atan2(v.local.x,v.local.z)-.28));
    let thread=abs(stitch-.067);
    let dash=cos(atan2(v.local.x,v.local.z)*83.);
    paint+=vec3f(.23,.127,.053)*(1.-smoothstep(.001,.004+px,thread))*
      smoothstep(-.31,.13,dash)*(1.-smoothstep(.003,.014,px));
    rough=.48;
  }else if(v.ink==3.){
    paint=vec3f(.94,.473,.084)*fine;
    rough=.246;
    metal=1.;
  }else if(v.ink==4.){
    paint=vec3f(.016,.31,.247);
    rough=.154;
    let core=pow(sat(dot(n,view)),6.);
    light=gem*(.17+.71*core+.22*nap)+vec3f(.37,.51,.54)*core*core;
  }else if(v.ink==5.){paint*=.27;}
  if(v.ink==1. && v.local.y>.363 && v.local.y<1.11){
    // Gold-thread points sewn into the taper. Filter the rays before
    // they fall below a pixel in long shots.
    let row=select(0.,1.,v.local.y>.714);
    let k=atan2(v.local.x,v.local.z);
    let key=k/(2.*PI)*(9.-row*3.)+.46*row;
    let u=fract(key+.5)-.5;
    let offset=hash(floor(key+.5)*77.+13.);
    let y=v.local.y-.49-row*.36-.134*offset;
    let q=abs(vec2f(u*mix(.25,.2,row),y));
    let ray=min(q.x+2.6*q.y,q.y+2.6*q.x);
    let radius=.063-.023*row;
    let thread=1.-smoothstep(radius-.004-px,radius+.003+px,ray);
    let trim=(.97-.58*row)*thread*(1.-smoothstep(.011,.047,px));
    metal=trim;
    paint=mix(paint,vec3f(.84,.46,.091),trim);
    light+=vec3f(.124,.068,.017)*trim;
    rough-=.3*trim;
  }
  let delta=v.local-vec3f(0.,.215,.51);
  light+=gem*(.0021/(.014+dot(delta,delta)))*(.62+sat(-dot(n,delta)));
  paint*=1.-.42*wet;
  let sky=skyTint();
  let direct=lightColor()*shadow(v.p+.006*n);
  let day=direct*(.07+.48*sat(dot(n,g.sun.xyz)));
  var lit=paint*(day+.21+g.ambient.x*sky*(.34+.16*n.y));
  lit+=direct*ggx(n,view,rough,mix(.025,.37,metal))*.56;
  lit+=environment(reflect(-view,n),rough)*(.033+.26*metal+.22*fresnel)*mix(vec3f(1.),paint,metal);
  if(v.ink==1.){
    let crease=1.-smoothstep(.012,.041,abs(v.local.y-.105));
    lit=lit*(1.-crease*.32)+fresnel*(.38*velvet+.048*sky);
  }
  lit+=rig(v.p,n,view,paint,rough)+fireLight(v.p,n,view,paint,rough)+light;
  lit*=.68+.32*smoothstep(-.043,.067,v.wet);
  return gradeSample(vec4f(atmospheric(v.p,lit),112.),Z_PROPS,v.p.y,wet,g.hatFelt.z*.31,v.pos.xy);
}

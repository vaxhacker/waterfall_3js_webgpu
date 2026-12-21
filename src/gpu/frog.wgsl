struct Frog {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) norm:vec3f,
  @location(2) local:vec3f,
  @location(3) skin:vec3f,
  @location(4) @interpolate(flat) info:vec4f, // part, seed, blink, flight speed
}

// Rotate the shaft and its normals together. Accumulating rotations at
// knee, heel and wrist keeps the lengths fixed through the launch.
fn frogBend(p:vec3f,pitch:f32,yaw:f32)->vec3f{
  let xz=pondTurn(yaw)*p.xz;
  return vec3f(xz.x,pondTurn(pitch)*vec2f(p.y,xz.y));
}

@vertex fn frogVS(@location(0) point:vec3f,@location(1) normal:vec3f,@location(2) ink:vec2f,
                  @builtin(instance_index) i:u32)->Frog{
  let leap=g.pondLeaps[i];
  let home=g.pondSites[i];
  let away=g.pondSites[i+6u];
  let seed=home.w;
  let body=g.pondFrog.x*(.91+.19*hash(35.*seed));
  let origin=mix(home.xy,away.xy,leap.x);
  let radius=mix(home.z,away.z,leap.x);
  let swell=floatingSurface(origin);
  let t=g.eye.w;
  let travel=select(leap.x,1.-leap.x,leap.z<0.);
  let flight=4.*travel*(1.-travel);
  let stretch=smoothstep(.0,.31,travel)*(1.-smoothstep(.45,.92,travel));
  let reach=smoothstep(.24,.68,travel)*(1.-smoothstep(.72,1.,travel));
  let land=max(.0,abs(leap.w)-.73);
  let squat=sin(land*PI/.27);
  let look=.081*sin(1.24*t+seed*18.)+.034*sin(t*3.73+seed*4.);
  let breath=t*(8.1+2.7*seed)+2.*PI*seed+.29*sin(t*1.37);
  let pulse=(.5+.5*sin(breath))*(.5+.5*smoothstep(-.86,.24,sin(t*1.55+seed)));
  let inflate=g.pondFrog.z*pulse*(1.-flight);
  let blinkClock=fract(t/(3.46+1.94*seed)+seed*.9);
  let blink=max(1.-smoothstep(.004,.029,abs(blinkClock-.55)),.92*flight);
  var q=point;
  var axisNormal=normal;
  let part=ink.x;
  if(part==0.){
    // A small, fast throat pulse and a much quieter movement of the ribs.
    let throat=1.-smoothstep(.114,.262,q.y);
    let pouch=exp(-33.*(q.z-.236)*(q.z-.236))*throat;
    q.y-=.041*pouch*inflate;
    q.z+=.036*pouch*inflate;
    q.x*=1.+(.022+.19*pouch)*inflate;
  }
  if(part==2.){q.y-=.023*blink;}
  let side=sign(point.x);
  if(part>=3.&&part<=6.&&stretch>0.){
    let hip=vec3f(.148*side,.169,-.37);
    let knee=vec3f(.291*side,.131,-.023);
    let heel=vec3f(.334*side,.069,-.478);
    let thigh=-.072*stretch;
    let shin=-.168*stretch;
    let toe=-.099*stretch;
    // Hind legs unfold outwards, clearing the leaf before the toes
    // trail behind. Pitch stays small for low, short hops.
    let sweep=2.79*side*stretch;
    if(part==3.){
      q=hip+frogBend(point-hip,thigh,sweep);
      axisNormal=frogBend(normal,thigh,sweep);
    }else{
      let joint=hip+frogBend(knee-hip,thigh,sweep);
      if(part==4.){
        q=joint+frogBend(point-knee,shin,0.);
        axisNormal=frogBend(normal,shin,0.);
      }else{
        let pivot=joint+frogBend(heel-knee,shin,0.);
        q=pivot+frogBend(point-heel,toe,sweep);
        axisNormal=frogBend(normal,toe,sweep);
      }
    }
  }
  if(part>=7.&&reach>0.){
    let arm=vec3f(.176*side,.23,.153);
    let elbow=vec3f(.297*side,.151,.052);
    let swing=1.76*reach;
    let tuck=.28*side*reach;
    if(part==7.){
      q=arm+frogBend(point-arm,swing,tuck);
      axisNormal=frogBend(normal,swing,tuck);
    }else{
      let hinge=arm+frogBend(elbow-arm,swing,tuck);
      q=hinge+frogBend(point-elbow,.41*reach,-tuck);
      axisNormal=frogBend(normal,.41*reach,-tuck);
    }
  }
  let yaw=leap.y+look*(1.-flight);
  let turn=pondTurn(yaw);
  let slope=transpose(turn)*swell.yz;
  let pitch=atan(clamp(slope.y,-.61,.61))*(1.-flight)+.285*sin(2.*PI*travel);
  let roll=atan(clamp(slope.x,-.61,.61))*(1.-flight);
  let up=normalize(vec3f(-sin(roll),cos(roll)*cos(pitch),-sin(pitch)));
  let axis=vec3f(cos(roll),sin(roll),0.);
  let rot=mat3x3f(axis,up,normalize(cross(axis,up)));
  q.y*=1.-.22*squat;
  let local=rot*q;
  let xz=origin+turn*local.xz*body;
  let loaded=mix(padLoad(i),padLoad(i+6u),leap.x);
  let perched=mix(select(0.,1.,i<u32(g.pondLife.x)),select(0.,1.,i+6u<u32(g.pondLife.x)),leap.x);
  let base=mix(-.242*body,padLevel(.19,radius,loaded),perched);
  var y=swell.x+base+abs(leap.z)+body*local.y;
  // Heel and toes follow the surface directly at rest. Blend into the
  // rigid shins before the ankle, and release the feet for flight.
  let contact=(1.-smoothstep(.025,.093,q.y))*perched*(1.-smoothstep(.0,.032,abs(leap.z)));
  if(part>=4.&&contact>0.&&radius>.001){
    let atFoot=floatingSurface(xz);
    let r=min(1.,length(xz-origin)/radius);
    let floor=atFoot.x+padLevel(r,radius,loaded);
    y=mix(y,floor+body*(q.y-.004),contact);
  }
  let p=warp(vec3f(xz.x,y,xz.y));
  let norm=rot*axisNormal;
  let face=turn*norm.xz;
  var pos=clip(p);
  if(home.z<=0.){pos=vec4f(2.,2.,2.,1.);}
  let speed=flight*sqrt(g.physics.x*length(away.xy-home.xy));
  return Frog(pos,p,vec3f(face.x,norm.y,face.y),point,normal,vec4f(part,seed,blink,speed));
}

fn frogEye(n:vec3f,blink:f32,px:f32,skin:vec3f)->vec4f{
  let axis=normalize(vec3f(.54,.184,.81));
  let right=normalize(cross(vec3f(0.,1.,0.),axis));
  let p=vec2f(dot(n,right),dot(n,cross(axis,right)));
  let r=length(p);
  let edge=max(.026,px*7.);
  let cover=smoothstep(-.08,.31,dot(n,axis));
  let rim=1.-smoothstep(.71-edge,.789+edge,r);
  let lid=smoothstep(-edge,edge,(.71-.46*p.x*p.x)*(1.-1.16*blink)-abs(p.y+.025));
  let irisPhase=atan2(p.x,p.y+.00001);
  let fire=.47+.48*noise(vec2f(irisPhase*9.,r*3.))+.14*sin(irisPhase*42.)*(1.-smoothstep(.004,.016,px));
  let gold=mix(vec3f(.25,.076,.006),vec3f(.98,.62,.127),.82*fire+.24*p.y);
  let pupil=1.-smoothstep(.324-edge,.324+edge,length(p*vec2f(.55,1.11)));
  let disk=mix(gold,vec3f(.002,.003,.002),pupil);
  let eye=mix(vec3f(.019,.011,.004),disk,rim);
  let visible=cover*lid;
  return vec4f(mix(skin,eye,visible),visible);
}

// Blend adjacent noise slices in body space. The pattern crosses joints
// and follows the skin as it moves, without mirroring the left side.
fn frogMottle(q:vec3f)->vec4f{
  let layer=vec2f(23.,47.);
  let uv=(q.xy+layer*floor(q.z))/512.;
  let a=textureSampleLevel(grain,linear,uv,0.);
  let b=textureSampleLevel(grain,linear,uv+layer/512.,0.);
  return mix(a,b,smoothstep(0.,1.,fract(q.z)));
}

@fragment fn frogFS(v:Frog)->ZonePixel{
  let q=vec3f(abs(v.local.x),v.local.yz);
  let part=v.info.x;
  let seed=v.info.y;
  let n=normalize(v.norm);
  let skin=normalize(v.skin);
  let view=normalize(g.eye.xyz-v.p);
  let px=max(.0001,max(length(dpdx(q)),length(dpdy(q)))*g.sampling.x);
  let resolved=1.-smoothstep(.013,.064,px);
  let uv=v.local.xzy+seed*40.;
  let blot=frogMottle(uv*15.8);
  let scatter=frogMottle(uv*32.3);
  let micro=frogMottle(uv*88.);
  let detail=1.-smoothstep(.005,.024,px);
  let spot=blot.x;
  let fleck=scatter.y;
  let grain=mix(.5,micro.x,detail);
  let pigment=pondHue(g.pondFrog.y+.71*(seed-.5)+.39*(blot.z-.5));
  let green=vec3f(.086,.072,.028)+(.163+.123*seed)*pigment;
  let gold=vec3f(.523,.447,.188);
  let ink=vec3f(.041,.028,.014);
  var paint=green*(.71+.39*spot+.36*(grain-.46));
  var rough=.161+.105*grain+.11*(1.-resolved);
  var ao=.58+.42*smoothstep(.011,.22,q.y);
  var glass=0.;
  let stain=.76*spot+.16*fleck+.08*grain;
  let blotch=smoothstep(.591,.694,stain);
  let freckles=smoothstep(.706,.812,.75*fleck+.25*grain);
  let halo=smoothstep(.55,.613,stain)*(1.-blotch);
  let liver=mix(vec3f(.12,.061,.023),ink,smoothstep(.63,.81,stain));
  paint=mix(paint,gold,.51*resolved*halo);
  paint=mix(paint,liver,.77*blotch*resolved);
  paint=mix(paint,gold,.53*freckles*resolved);
  if(part<=2.){
    let flank=q.y-.174-.065*q.z;
    let throat=1.-smoothstep(-.018,.02,flank);
    let belly=vec3f(.54,.464,.25)*(.78+.34*fleck+.16*grain);
    paint=mix(paint,belly,throat);
    let mask=abs(q.y-.291-.148*q.z);
    let side=smoothstep(.132,.246,q.x);
    let band=smoothstep(.001,.079,q.z+.24)*(1.-smoothstep(.356,.48,q.z));
    paint=mix(paint,ink,.81*side*band*(1.-smoothstep(.034,.076,mask)));
    paint=mix(paint,gold,.52*side*band*freckles*resolved);
    // A fine pale dorsolateral fold falls away behind each eye.
    let ridge=q.x-.149-.032*q.z-.009*sin(q.z*15.);
    let dorsal=smoothstep(.15,.74,skin.y)*(1.-smoothstep(.0,.136,q.z));
    paint=mix(paint,gold,.52*dorsal*veinWidth(ridge,.011,px));
    paint=mix(paint,gold,.23*dorsal*veinWidth(q.x,.008,px));
    if(part==0.){
      let face=smoothstep(.022,.212,q.z);
      let line=q.y-.185-.318*q.z*q.z-.003*cos(22.*q.x);
      paint=mix(paint,vec3f(.734,.661,.322),face*veinWidth(line+.024,.024,px));
      paint=mix(paint,ink,.93*face*veinWidth(line,.006,px));
      let nostril=length((q.xz-vec2f(.091,.449))*vec2f(1.,1.3));
      paint=mix(paint,ink,smoothstep(.26,.32,q.y)*veinWidth(nostril,.013,px));
      let ear=length(q.zy-vec2f(.12,.264));
      paint=mix(paint,vec3f(.139,.083,.019),.86*(1.-smoothstep(.041,.072,ear)));
      paint*=1.-.77*veinWidth(ear-.057,.009,px);
      let recess=length((q-vec3f(.17,.37,.265))/vec3f(.112,.129,.14));
      ao*=.56+.44*smoothstep(.89,1.34,recess);
    }
    if(part==2.){
      let eye=frogEye(vec3f(skin.x*sign(v.local.x),skin.yz),v.info.z,px,paint);
      paint=eye.rgb;
      glass=eye.w;
      rough=mix(rough,.113,glass);
    }
  }else{
    let crease=q.z*35.+q.x*21.+q.y*11.+2.19*(spot-.5)+.44*(fleck-.5);
    let stripe=smoothstep(.27,.71,cos(crease))*resolved;
    paint=mix(paint,ink,.26*stripe);
    if(part==6.||part==9.){
      paint=mix(paint,gold,.56);
      rough=.38;
    }
  }
  let pores=(.087*(scatter.xyz-.5)*resolved+.14*(micro.xyz-.5)*detail)*(1.-glass);
  let moist=normalize(n+pores);
  let lit=pondLight(v.p,moist,paint,rough,ao,.079);
  let gleam=pow(sat(dot(n,normalize(view+vec3f(-.44,.64,.25)))),194.);
  let sheen=pow(sat(dot(moist,normalize(view+vec3f(.26,.91,.14)))),53.);
  let bounce=(1.-glass)*vec3f(.012,.014,.008)*ao*(.51+.39*g.ambient.x);
  let color=lit+bounce+gleam*glass*(skyTint()+.31*lightColor())+skyTint()*sheen*(.12+.31*glass)*ao;
  return gradeSample(vec4f(atmospheric(v.p,color),48.),Z_PROPS,v.p.y,1.,v.info.w,v.pos.xy);
}

struct Frog {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) norm:vec3f,
  @location(2) local:vec3f,
  @location(3) skin:vec3f,
  @location(4) @interpolate(flat) info:vec4f, // part, seed, blink, flight speed
  @location(5) immersion:f32,
}

// Rotate the shaft and its normals together. Accumulating rotations at
// knee, heel and wrist keeps the lengths fixed through the launch.
fn frogBend(p:vec3f,pitch:f32,yaw:f32)->vec3f{
  let xz=pondTurn(yaw)*p.xz;
  return vec3f(xz.x,pondTurn(pitch)*vec2f(p.y,xz.y));
}

// Estimate the radial coordinate of a toe on the asymmetric blade. The
// outer toes can trail in the water when the pad is smaller than a frog.
fn frogFloor(offset:vec2f,leaf:vec4f,loaded:vec2f)->f32{
  let near=length(offset)/leaf.z;
  if(near>1.14){return 0.;}
  let phase=leaf.w*2.*PI;
  let d=pondTurn(-padRotation(phase))*offset/leaf.z;
  let extent=padExtent(phase);
  let polar=(d+vec2f(0.,.154))/extent;
  let guess=polar-vec2f(0.,.157*near/extent.y);
  if(near<.33){return padLevel(length(guess),leaf.z,loaded);}
  let theta=atan2(guess.x,guess.y);
  let tuck=smoothstep(2.45,PI,abs(theta));
  let size=padSize(theta,phase);
  // Solve the shifted ellipse for r. The leaf's center drifts by k*r
  // in its long direction as the two lobes widen around the cleft.
  let p=polar/size;
  let k=.157*(1.+tuck)/(extent.y*size);
  let a=1.-k*k;
  let radius=(sqrt(a*p.x*p.x+p.y*p.y)-p.y*k)/a;
  let r=min(1.,radius);
  let floor=padLevel(r,leaf.z,loaded)+leaf.z*padBend(theta,phase,tuck,r);
  return floor*(1.-smoothstep(1.01,1.12,radius));
}

@vertex fn frogVS(@location(0) point:vec3f,@location(1) normal:vec3f,@location(2) ink:vec2f,
                  @builtin(instance_index) i:u32)->Frog{
  let leap=g.pondLeaps[i];
  let home=g.pondSites[i];
  let away=g.pondSites[i+6u];
  let seed=home.w;
  let body=frogLength(seed);
  let origin=mix(home.xy,away.xy,leap.x);
  let radius=mix(home.z,away.z,leap.x);
  let swell=floatingSurface(origin);
  let t=g.eye.w;
  let side=sign(point.x);
  let part=ink.x;
  let perched=mix(select(0.,1.,i<u32(g.pondLife.x)),select(0.,1.,i+6u<u32(g.pondLife.x)),leap.x);
  let returning=leap.z<0.||(leap.z==0.&&leap.x>.5);
  let travel=select(leap.x,1.-leap.x,returning);
  let distance=length(away.xy-home.xy);
  let flight=4.*travel*(1.-travel);
  let stride=min(1.,.614*distance/body);
  let afloat=(1.-perched)*(1.-flight);
  let stroke=afloat*(.55+.28*sin(2.7*t+seed*7.+side));
  let stretch=stride*smoothstep(.0,.308,travel)*(1.-smoothstep(.472,.971,travel))+.091*stroke;
  let reach=smoothstep(.21,.638,travel)*(1.-smoothstep(.786,1.,travel));
  let land=max(.0,abs(leap.w)-.771);
  let impact=sin(land*PI/.229);
  // The body sinks as the frog turns toward its landing site. Keep this
  // anticipation out of the turn after a landing, marked by leap.w.
  let still=(seed-.5)*2.06;
  let facing=select(still,1.15-still,returning);
  let brace=smoothstep(.09,.85,abs(leap.y-facing))*(1.-smoothstep(.0,.127,travel))*(1.-smoothstep(.0,.14,abs(leap.w)));
  let breath=t*(8.1+2.7*seed)+2.*PI*seed+.29*sin(t*1.37);
  let pulse=(.5+.5*sin(breath))*(.5+.5*smoothstep(-.86,.24,sin(t*1.55+seed)));
  let inflate=g.pondFrog.z*pulse*(1.-flight);
  let blinkClock=fract(t/(3.46+1.94*seed)+seed*.9);
  let blink=max(1.-smoothstep(.002,.023,abs(blinkClock-.55)),.38*flight+.37*impact);
  var q=point;
  var axisNormal=normal;
  if(part==0.){
    // The throat pulses independently of the quieter rib movement.
    let pouch=exp(-39.*(q.z-.258)*(q.z-.258))*(1.-smoothstep(.105,.24,q.y));
    q.y-=.038*pouch*inflate;
    q.z+=.023*pouch*inflate;
    q.x*=1.+(.016*(1.-smoothstep(.03,.197,q.z))+.114*pouch)*inflate;
  }
  if(part<=2.){
    // Turning the head leaves the hips and palms stationary.
    let look=(.079*sin(1.24*t+seed*18.)+.026*sin(t*3.73+seed*4.))*(1.-flight)*(1.-brace);
    let swivel=look*smoothstep(-.157,.15,q.z);
    q=frogBend(q,0.,swivel);
    axisNormal=frogBend(normal,0.,swivel);
    if(part>0.){q.y-=blink*(.008+.27*max(0.,q.y-.384));}
  }
  if(part>=3.&&part<=6.&&stretch>0.){
    let hip=vec3f(.126*side,.157,-.337);
    let knee=vec3f(.303*side,.124,-.048);
    let heel=vec3f(.327*side,.055,-.488);
    let thigh=.037*stretch;
    let shin=-.071*stretch+.22*stroke;
    let toe=-.043*stretch+.214*stroke;
    let sweep=2.535*side*stretch;
    if(part==3.){
      // Straighten the belly of the thigh without moving either pivot.
      let shaft=knee-hip;
      let u=sat(dot(point-hip,shaft)/dot(shaft,shaft));
      let flex=4.*u*(1.-u)*stretch;
      var relaxed=mix(point-hip,shaft*u,.157*flex);
      relaxed.y-=.032*flex;
      q=hip+frogBend(relaxed,thigh,sweep);
      axisNormal=frogBend(normal,thigh,sweep);
    }else{
      let joint=hip+frogBend(knee-hip,thigh,sweep);
      if(part==4.){
        q=joint+frogBend(point-knee,shin,0.);
        axisNormal=frogBend(normal,shin,0.);
      }else{
        let pivot=joint+frogBend(heel-knee,shin,0.);
        let trail=2.79*side*stretch;
        q=pivot+frogBend(point-heel,toe,trail);
        axisNormal=frogBend(normal,toe,trail);
      }
    }
  }
  if(part>=7.&&(flight>0.||afloat>0.)){
    let arm=vec3f(.185*side,.178,.113);
    let elbow=vec3f(.324*side,.163,.051);
    let swing=-.315*reach;
    let extend=side*(-1.48*reach+.381*stroke);
    let wrist=.477*reach-.3*stroke-.228*smoothstep(.66,.9,travel)*(1.-smoothstep(.9,1.,travel));
    if(part==7.){
      q=arm+frogBend(point-arm,swing,extend);
      axisNormal=frogBend(normal,swing,extend);
    }else{
      let hinge=arm+frogBend(elbow-arm,swing,extend);
      q=hinge+frogBend(point-elbow,wrist,-.147*side*reach);
      axisNormal=frogBend(normal,wrist,-.147*side*reach);
    }
  }
  let turn=pondTurn(leap.y);
  let slope=transpose(turn)*swell.yz;
  let roll=atan(clamp(slope.x,-.61,.61))*(1.-flight);
  let pitch=atan(clamp(slope.y,-.61,.61)*cos(roll))*(1.-flight)+.217*stride*sin(2.*PI*travel)+.043*afloat;
  let up=vec3f(-sin(roll)*cos(pitch),cos(roll)*cos(pitch),-sin(pitch));
  let axis=vec3f(cos(roll),sin(roll),0.);
  let rot=mat3x3f(axis,up,cross(axis,up));
  q.y-=(.071*impact+.032*brace)*smoothstep(.017,.218,q.y);
  let local=rot*q;
  let xz=origin+turn*local.xz*body;
  let loaded=mix(padLoad(i),padLoad(i+6u),leap.x);
  let base=mix(-.293*body,padLevel(.19,radius,loaded),perched);
  var y=swell.x+base+abs(leap.z)+body*local.y;
  // Only the near-ground portions of the limb need the extra wave lookup.
  let contact=(1.-smoothstep(.025,.084,q.y))*perched*(1.-smoothstep(.0,.024,abs(leap.z)));
  if(part>=4.&&contact>0.){
    let leaf=select(home,away,leap.x>.5);
    if(leaf.z>.001){
      let floor=floatingSurface(xz).x+frogFloor(xz-origin,leaf,loaded);
      y=mix(y,floor+body*(q.y-.0025),contact);
    }
  }
  let p=warp(vec3f(xz.x,y,xz.y));
  let norm=rot*axisNormal;
  let face=turn*norm.xz;
  var pos=clip(p);
  if(home.z<=0.){pos=vec4f(2.,2.,2.,1.);}
  let speed=flight*sqrt(g.physics.x*distance);
  let depth=perched+(base+abs(leap.z))/body+local.y-dot(local.xz,slope);
  return Frog(pos,p,vec3f(face.x,norm.y,face.y),point,normal,vec4f(part,seed,blink,speed),depth);
}

// The same local frame as the modeled corneal dome. The iris is set
// behind the clear surface so a highlight can travel across the pupil.
fn frogEyePlane(q:vec3f)->vec3f{
  let axis=normalize(vec3f(.72,.228,.655));
  let right=normalize(cross(vec3f(0.,1.,0.),axis));
  let d=q-vec3f(.197,.395,.289);
  let uv=vec2f(dot(d,right),dot(d,cross(axis,right)))/vec2f(.08,.061);
  return vec3f(uv.x,(uv.y-.038*uv.x)/(1.-.137*uv.x*uv.x),dot(d,axis));
}

fn frogEye(uv:vec2f,blink:f32,px:f32,skin:vec3f)->vec4f{
  let r=length(uv);
  let edge=clamp(px*8.,.016,.54);
  let p=uv/max(.03,r);
  let rays=noise(p*14.+2.*r);
  let pepper=noise(uv*19.);
  let fire=.27*rays+.57*pepper+.16*noise(p*39.+3.*r);
  let amber=mix(vec3f(.109,.033,.007),vec3f(.968,.595,.124),smoothstep(.22,.67,fire));
  let rim=1.-smoothstep(.76-edge,.947+edge,r);
  let band=length(uv*vec2f(.685,1.18));
  let aperture=.446+.079*(1.-smoothstep(.0,2.,lightColor().g));
  let pupil=1.-smoothstep(aperture-edge,aperture+edge,band);
  let black=vec3f(.001,.0018,.0019);
  let copper=amber*(.69+.57*uv.y)*(1.-.87*smoothstep(.69,.87,fire));
  let spokes=noise(p*57.+uv*4.)-.5;
  let gold=copper*(1.+.67*spokes*(1.-smoothstep(.002,.008,px)));
  let ring=smoothstep(.633,.813,r)*(1.-smoothstep(.837,.931,r));
  let iris=mix(black,gold+ring*vec3f(.142,.084,.013),rim*(1.-pupil));
  // A translucent lower membrane sweeps up as the eye retracts.
  let cover=1.-smoothstep(-edge,edge,uv.y+1.08-2.12*blink);
  let membrane=mix(iris,skin*vec3f(.79,.81,.63),cover*.88);
  return vec4f(membrane,1.-cover*.91);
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
  let px=max(.0001,max(length(dpdx(v.local)),length(dpdy(v.local)))*g.sampling.x);
  let resolved=1.-smoothstep(.014,.059,px);
  let uv=v.local.xzy+seed*40.;
  // Resolve fine scales only in close views. The gradual cutoff also
  // keeps each marking from shimmering as the animal moves away.
  let medium=1.-smoothstep(.007,.032,px);
  let detail=1.-smoothstep(.0025,.011,px);
  var blot=vec4f(.5);
  var scatter=vec4f(.5);
  var micro=vec4f(.5);
  if(resolved>0.){blot=mix(blot,frogMottle(uv*12.7),resolved);}
  if(medium>0.){scatter=mix(scatter,frogMottle(uv*46.3),medium);}
  if(detail>0.){micro=mix(micro,frogMottle(uv*161.),detail);}
  let spot=blot.x;
  let fleck=scatter.y;
  let grain=micro.x;
  let pigment=pondHue(g.pondFrog.y+.51*(seed-.62)+.43*(blot.z-.5));
  let green=vec3f(.089,.078,.028)+(.119+.106*seed)*pigment;
  let gold=vec3f(.48,.372,.101);
  let ink=vec3f(.038,.024,.011);
  var paint=green*(.53+.76*spot+.37*(fleck-.5)+.5*(grain-.5));
  var rough=.191+.176*grain+.088*(1.-resolved);
  var ao=.63+.37*smoothstep(.004,.226,q.y);
  var glass=0.;
  let stain=.73*spot+.18*fleck+.09*grain;
  let freckles=smoothstep(.674,.816,.72*fleck+.28*grain);
  let mask=smoothstep(.595,.669,stain);
  let edge=smoothstep(.534,.604,stain)*(1.-mask);
  let liver=mix(vec3f(.092,.046,.018),ink,smoothstep(.58,.766,stain));
  paint=mix(paint,gold,.49*edge);
  paint=mix(paint,liver,.88*mask);
  paint=mix(paint,gold,.57*freckles);
  let pepper=1.-smoothstep(.18,.317,.62*grain+.38*fleck);
  paint*=1.-.71*pepper;
  if(part<=2.){
    let jaw=.224+.068*q.z+.048*q.z*q.z+.014*exp(-123.*(q.z-.12)*(q.z-.12));
    let line=q.y-jaw+.0028*sin(27.*q.z)+.0013*cos(46.*q.x);
    let face=smoothstep(.036,.118,q.z);
    let throat=1.-smoothstep(-.047,.028,q.y-.153+(.5-fleck)*.063);
    let chin=1.-smoothstep(-px,.003+px,line);
    let jawSpeckle=smoothstep(.586,.752,.51*spot+.34*fleck+.15*grain);
    let cream=vec3f(.648,.575,.384)*(.722+.41*fleck+.16*grain);
    let belly=mix(cream,gold*.43,.63*jawSpeckle);
    let underside=mix(throat,chin,face);
    paint=mix(paint,belly,underside);
    rough=mix(rough,.51,underside);
    ao*=1.-.28*underside*(1.-smoothstep(.044,.231,q.y));
    // A dark band continues through the eye from the nostril to the shoulder.
    let band=.246+.126*exp(-35.*(q.z-.258)*(q.z-.258));
    let temple=smoothstep(.1,.194,q.x)*smoothstep(-.216,.112,q.z)*(1.-smoothstep(.414,.486,q.z));
    let bar=temple*(1.-smoothstep(.028,.063,abs(q.y-band+.021*(fleck-.5))));
    paint=mix(paint,ink,.79*bar);
    paint=mix(paint,gold,.58*bar*freckles);
    if(part==0.){
      // Slightly ragged light folds flank the back, narrowing at the rump.
      let ridge=q.x-.164+.86*pow(max(0.,-.042-q.z),1.77)+.009*(fleck-.5);
      let dorsal=smoothstep(.09,.59,skin.y)*smoothstep(-.454,-.283,q.z)*(1.-smoothstep(.062,.248,q.z));
      paint=mix(paint,ink,.61*dorsal*veinWidth(ridge-.018,.017,px));
      paint=mix(paint,gold*(.68+.64*fleck),.68*dorsal*veinWidth(ridge,.011,px));
      paint=mix(paint,gold,.36*dorsal*veinWidth(q.x,.004,px));
      // Pale jaw, a narrow lip seam, and dark flecks along the lower jaw.
      let lip=veinWidth(line-.012-.014*(fleck-.5),.012+.011*(spot-.45),px);
      let marks=smoothstep(.545,.678,.55*blot.w+.28*fleck+.17*grain);
      paint=mix(paint,mix(cream,gold,.7),face*lip*(.72-.41*marks));
      paint=mix(paint,ink,.83*face*veinWidth(line,.0031,px));
      paint=mix(paint,ink,.69*face*veinWidth(line+.014,.016,px)*marks);
      let nostril=length((q.xz-vec2f(.096,.448))*vec2f(.93,1.42));
      let nose=smoothstep(.262,.314,q.y);
      paint=mix(paint,gold,.235*nose*veinWidth(nostril-.014,.005,px));
      paint=mix(paint,ink*.31,nose*veinWidth(nostril,.011,px));
      // Tympanum sits behind and below the eye, above the upper arm.
      let drum=(q.zy-vec2f(.121,.291))*vec2f(1.06,.99);
      let ear=length(drum)+.004*(fleck-.5);
      let disc=1.-smoothstep(.033,.058,ear);
      let bronze=mix(vec3f(.084,.055,.025),vec3f(.163,.119,.063),smoothstep(.0,.036,ear));
      paint=mix(paint,bronze*(.74+.53*fleck-4.7*drum.y),.93*disc);
      paint=mix(paint,ink*.71,.67*veinWidth(ear-.044,.004,px));
      paint=mix(paint,gold,.19*veinWidth(ear-.053,.005,px));
      let recess=length((q-vec3f(.179,.387,.261))/vec3f(.102,.093,.117));
      let shoulder=length((q-vec3f(.222,.163,.064))/vec3f(.117,.114,.164));
      ao*=(.69+.31*smoothstep(.88,1.42,recess))*(.62+.38*smoothstep(.63,1.43,shoulder));
    }else{
      let socket=frogEyePlane(q);
      if(part==1.){
        let r=length(socket.xy);
        let arch=smoothstep(-.61,.63,socket.y);
        paint=mix(paint,ink,.83*(1.-smoothstep(1.08,1.48,r)));
        paint=mix(paint,gold,(.05+.15*fleck+.16*arch)*veinWidth(r-1.12,.04,12.*px));
      }else{
        let eye=frogEye(socket.xy,v.info.z,px,paint);
        paint=eye.rgb;
        glass=eye.w;
        rough=mix(rough,.114,glass);
      }
    }
  }else{
    let crease=q.z*39.+q.x*18.+q.y*11.+1.91*(spot-.5)+1.31*(fleck-.5);
    let stripe=smoothstep(.22,.71,cos(crease))*resolved;
    paint=mix(paint,ink,.51*stripe);
    paint=mix(paint,vec3f(.59,.453,.182),.46*(1.-smoothstep(.012,.166,q.y)));
    let inner=1.-smoothstep(.173,.31,q.x);
    ao*=1.-.49*inner*(1.-smoothstep(.02,.92,v.info.w));
    if(part==6.||part==9.){
      let palm=select(vec2f(.418,-.17),vec2f(.302,.255),part==9.);
      let pad=smoothstep(.041,.145,length(q.xz-palm));
      paint=mix(paint,vec3f(.536,.331,.113)*(.75+.56*fleck),.21+.46*pad);
      rough=.363-.115*pad;
    }
  }
  // The surface gradient of each raised granule stays locked to the
  // underlying pigment as a limb rotates. Fade it below pixel resolution.
  let height=g.pondFrog.x*(.0025*smoothstep(.47,.83,scatter.w)+.0011*grain);
  let dx=dpdx(v.p);
  let dy=dpdy(v.p);
  let a=cross(dy,n);
  let b=cross(n,dx);
  let det=dot(a,dx);
  let relief=sign(det)*(a*dpdx(height)+b*dpdy(height))/max(abs(det),1e-12);
  let pores=.091*(scatter.xyz-.5)+.287*(micro.xyz-.5);
  let bump=pores-relief*(.361/max(.361,length(relief)));
  let moist=normalize(n+(1.-glass)*bump);
  let lit=pondLight(v.p,moist,paint,rough,ao,.074);
  let gleam=pow(sat(dot(n,normalize(view+vec3f(-.44,.64,.25)))),91.+157.*resolved);
  let sheen=pow(sat(dot(moist,normalize(view+vec3f(.26,.91,.14)))),68.);
  let bounce=(1.-glass)*vec3f(.008,.009,.004)*ao*(.51+.39*g.ambient.x);
  var color=lit+bounce+gleam*glass*(skyTint()+.31*lightColor())+skyTint()*sheen*(.082+.25*glass)*ao;
  color+=skyTint()*.038*glass*smoothstep(.29,.78,reflect(-view,n).y);
  if(v.immersion<.04){
    let submerged=1.-smoothstep(-.076,.002,v.immersion);
    let film=veinWidth(v.immersion-.003,.0032,px);
    color*=mix(vec3f(1.),vec3f(.397,.486,.473),submerged);
    color+=skyTint()*film*(.025+.057*grain);
  }
  return gradeSample(vec4f(atmospheric(v.p,color),48.),Z_PROPS,v.p.y,1.,v.info.w,v.pos.xy);
}

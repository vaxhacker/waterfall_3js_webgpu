// The rear shaft and the tilt hammer are stored in world coordinates,
// including in the CPU terrain mesh. Transform points and normals through
// the same wheel frame as the buckets, in all three camera passes.
fn forgeMotion(v:vec3f,code:f32,point:bool)->vec3f{
  let hub=g.wheelHub;
  let yaw=g.isleTurn.x;
  let a=g.eye.w*g.isleTurn.z;
  let axle=select(vec3f(0.),hub.xyz,point);
  let size=select(1.,max(.001,hub.w),point);
  let q=(v-axle)/size;
  let xz=isleTurn(q.xz,-yaw);
  var xy=vec2f(xz.x,q.y);
  if(code==6.+17./256.){
    xy=isleTurn(xy,-a);
  }else{
    // The beam rests on the anvil until a roller touches its tail.
    // Solve the tangent from the hinge to each roller. The radius
    // includes the half-thickness of the beam (.077 + .119).
    let hinge=vec2f(1.12,-.45);
    var tilt=0.;
    for(var i=0.;i<3.;i+=1.){
      let t=a+i*2.*PI/3.;
      let dist=hinge-.475*vec2f(sin(t),-cos(t));
      tilt=max(tilt,atan2(dist.y,dist.x)+asin(.196/length(dist)));
    }
    let center=select(vec2f(0.),hinge,point);
    xy=center+isleTurn(xy-center,-tilt);
  }
  let bearing=isleTurn(vec2f(xy.x,xz.y),yaw);
  return axle+size*vec3f(bearing.x,xy.y,bearing.y);
}

// Fractional IDs keep terrace finishes in the ordinary stone draw. Reuse
// its grain, wetness, normals and footprint in both camera passes.
fn terraceFinish(p:vec3f,face:vec3f,bump:vec3f,kind:vec2f,fine:f32,blotch:f32,wet:f32,footprint:f32)->FoundrySurface {
  let id=i32(round((kind.x-6.)*256.));
  let wear=g.masonry.y;
  let grit=.45*blotch+.55*fine;
  let pits=wear*smoothstep(.61,.805,grit);
  let lime=mix(vec3f(.26,.194,.127),vec3f(.68,.607,.466),smoothstep(.18,.76,grit));
  var stone=lime;
  var n=normalize(mix(face,bump,.21+.24*pits));
  var metal=0.;
  var rough=.78-.4*wet;
  var glow=vec3f(0.);
  if(id==4 || id==9){
    // Stagger the bed joints. Vary header lengths one course at a
    // time so adjacent blocks share a single worn, bevelled seam.
    let flat=abs(face.y)>.74;
    let u=select(vec3f(1.,0.,0.),vec3f(0.,0.,1.),abs(face.x)>abs(face.z)&&!flat);
    let v=select(vec3f(0.,1.,0.),vec3f(0.,0.,1.),flat);
    let size=g.masonry.x*select(1.,1.36,id==9);
    let tile=vec2f(dot(u,p),dot(v,p))/(size*vec2f(.82,.37))+wear*(fine-.5)*vec2f(.069,.146);
    let row=floor(tile.y);
    let block=vec2f(tile.x*(.86+.33*hash(row+74.))+.5*row+.17*hash(row),tile.y);
    let tone=hash(dot(floor(block),vec2f(8.87,71.3)));
    let edge=fract(block)-.5;
    let seam=(.5-abs(edge))*vec2f(.82,.37);
    let bond=min(seam.x,seam.y);
    let aa=clamp(.5*footprint/size,.002,.065);
    let width=.006+wear*(.014*blotch+.024*pits);
    let coverage=1.-smoothstep(.034,.19,footprint/size);
    let joint=1.-smoothstep(width-aa,width+aa,bond);
    let slope=select(v*sign(edge.y),u*sign(edge.x),seam.x<seam.y);
    let bevel=coverage*(1.-smoothstep(width,width+.018+aa,bond))*(1.-.77*joint);
    n=normalize(n+bevel*(slope-face*dot(slope,face))*.67);
    let mortar=select(.69,.82,id==9);
    if(id==9){stone=mix(vec3f(.043,.046,.056),vec3f(.18,.145,.11),grit);}
    stone*=(.78+.41*tone)*(1.-mortar*joint*coverage-.27*bevel);
  }else if(id==5){
    // A fine-grained monolith for faces and hands. Keep the broad
    // chisel planes visible even in cool, raking moonlight.
    let gritUV=vec2f(p.x+.3*p.y+.81*p.z,p.y-.18*p.x+.56*p.z);
    let crystal=noise(gritUV*91.+blotch);
    let grain=1.-smoothstep(.008,.036,footprint);
    stone=mix(vec3f(.486,.402,.289),lime,.59)*(1.+(crystal-.5)*grain*.38);
    rough=.655-.34*wet;
    n=normalize(mix(face,bump,.114+.19*pits));
  }else if(id==6){
    stone=vec3f(.806,.736,.566);
    rough=.31;
  }else if(id==7){
    let jitter=vec2f(noise(p.xz*16.+g.eye.w*.91),noise(p.zx*14.-g.eye.w*.73))-.5;
    n=normalize(face+vec3f(jitter.x,0.,jitter.y)*.16);
    stone=vec3f(.024,.118,.125);
    rough=.102;
    metal=.36;
  }else if(id==8 || id==12 || id==16){
    let oxide=select(vec3f(.527,.052,.023),vec3f(.008,.24,.187),id==12);
    let paint=select(oxide,vec3f(.71,.326,.033),id==16);
    let loss=wear*smoothstep(.45,.765,.76*fine+.39*blotch);
    stone=mix(lime,paint,g.masonry.w*(1.-loss));
    rough-=.074;
  }else if(id==10 || id==11 || id==17 || id==18){
    let rust=wear*smoothstep(.55,.74,grit);
    let iron=mix(vec3f(.078,.082,.094),vec3f(.256,.075,.012),rust);
    stone=select(iron,mix(vec3f(.49,.218,.058),vec3f(.014,.106,.093),rust),id==11);
    rough=.46-.16*wet+.24*rust;
    metal=.81-.56*rust;
  }else if(id==13 || id==19){
    let grain=noise(vec2f(dot(p.xz,vec2f(.67,.49)),p.y*24.+fine));
    stone=mix(vec3f(.052,.018,.007),vec3f(.276,.108,.037),grain);
  }else if(id==14){
    let embers=noise(vec2f(p.x*4.+p.z*3.,p.y*5.-g.eye.w*.61)+fine);
    let core=smoothstep(.18,.9,embers+.18*blotch);
    glow=mix(vec3f(1.5,.048,.002),vec3f(7.6,1.88,.093),core*core);
    stone=vec3f(.096,.019,.004);
  }else if(id==15){
    // Kind.y falls from one at the grate to zero at the crown. The
    // updraft and the narrower tongues share a stable bed of coals.
    let flow=vec2f(p.x-.48*p.z,p.y*.54-g.eye.w*.96);
    let curl=noise(flow*2.9);
    let fire=noise(flow*vec2f(8.5,3.2)+curl*1.64);
    let heat=smoothstep(.33,1.06,kind.y+.62*fire+.27*curl-.26);
    glow=heat*mix(vec3f(.81,.022,.002),vec3f(10.2,2.87,.17),heat*heat);
    stone=vec3f(.096,.022,.006);
  }else if(id==20){
    stone=vec3f(.024,.025,.02);
  }
  let tide=wet*wear*(1.-smoothstep(.06,.8+.69*blotch,p.y));
  stone=mix(stone,stone*vec3f(.43,.68,.53),tide);
  var finish=stone*(1.-.38*wet)*(1.-.44*pits);
  if(g.style.x==7.){finish=floor(finish*13.+.5)/13.;}
  return FoundrySurface(finish,n,rough,metal,glow);
}

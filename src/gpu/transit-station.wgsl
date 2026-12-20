// Share one displacement across the shadow, reflected and main cameras.
// The return line runs the same schedule in the opposite direction.
fn transitMotion(local:vec3f,finish:i32)->vec3f{
  if(finish<190||finish>=210){return local;}
  let ride=g.transitRide;
  let travel=ride.x*sin(2.*PI*g.eye.w*ride.y);
  return local+vec3f(0.,0.,select(travel,-travel,finish>=200));
}
fn citadelFinish(p:vec3f,n:vec3f,finish:i32,px:f32)->FoundrySurface{
  let lamp=hallTint(g.transitLight.w,.91)*g.transitLight.y;
  if(finish>=214){
    let ray=select(lamp*1.7,vec3f(3.42,.087,.023)*g.transitLight.y,finish==215);
    return FoundrySurface(vec3f(.09),n,.24,.2,ray);
  }
  let side=abs(n.x)>.8;
  let u=select(p.x,p.z,side);
  let uv=vec2f(u,select(p.y,p.z,abs(n.y)>.8));
  if(finish==213) {
    let bay=uv*vec2f(1.12,.379);
    let edge=abs(fract(bay.x)-.5);
    let mullion=1.-smoothstep(.433-px*.5,.494+px*.5,edge);
    let room=hash(dot(floor(bay),vec2f(91.5,11.26))+floor(select(p.z,p.x,side))*37.);
    let glow=lamp*mullion*select(.036,.34+room*1.28,room>.52);
    return FoundrySurface(vec3f(.014,.039,.048),n,.22,.31,glow);
  }
  let grain=noise(uv*vec2f(3.44,.53));
  let panels=uv*vec2f(.62,.758);
  let edge=.5-abs(fract(panels)-.5);
  let block=hash(dot(floor(panels),vec2f(31.412,2.883)));
  let seam=smoothstep(.004,.024+px*.5,min(edge.x,edge.y))*.26+.74;
  let wash=.51+.32*grain+.17*block;
  var color=mix(vec3f(.38,.36,.34),hallTint(g.ceramic.z,g.ceramic.w)*.36,.36);
  if(finish==211){color*=.61;}
  if(finish==212){color*=.11;}
  return FoundrySurface(color*wash*seam,n,.72,.054,vec3f(0.));
}
fn transitFinish(local:vec3f,p:vec3f,n:vec3f,v:vec3f,finish:i32,wet:f32,px:f32)->FoundrySurface{
  if(finish>=210){return citadelFinish(p,n,finish,px);}
  let part=finish%10;
  let lights=g.transitLight;
  let bulb=hallTint(lights.w,.72);
  var color=vec3f(.012,.015,.018);
  var metal=.32;
  var glow=vec3f(0.);
  if(part==1){color=vec3f(.63,.392,.14);metal=.84;}
  if(part==2){color=.52*hallTint(g.transitRide.z,g.transitRide.w)+.016;}
  if(part==3){color=vec3f(.88,.813,.69);}
  if(part==4){
    let stripe=local.y*2.9+dot(local.xz,vec2f(1.3,-1.2));
    let shine=smoothstep(.62,.99,cos(stripe))*(1.-smoothstep(.04,.24,px));
    color=vec3f(.021,.044,.056)+vec3f(.074,.108,.12)*shine;
    glow=vec3f(.31,.418,.51)*pow(1.-sat(dot(n,v)),3.);
  }
  if(part>=5&&part<=7){
    let level=select(lights.x,lights.y,finish<190);
    let power=select(select(.41,5.,part==5),1.72,part==7);
    glow=bulb*level*power;
  }
  if(part>=8){
    let stop=floor((local.z+3.26)/g.hall.z);
    let phase=sin(2.*PI*g.eye.w*lights.z-stop*1.24+.71);
    let open=smoothstep(-.4,.4,phase);
    glow=lights.y*select(vec3f(4.3,.06,.015)*(1.-open),vec3f(.024,2.64,1.1)*open,part==9);
  }
  return FoundrySurface(color,n,.28-.096*wet,metal,glow);
}

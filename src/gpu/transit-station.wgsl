// Share one displacement across the shadow, reflected and main cameras.
// The return line runs the same schedule in the opposite direction.
fn transitMotion(local:vec3f,finish:i32)->vec3f{
  if(finish<190){return local;}
  let ride=g.transitRide;
  let travel=ride.x*sin(2.*PI*g.eye.w*ride.y);
  return local+vec3f(0.,0.,select(travel,-travel,finish>=200));
}
fn transitFinish(local:vec3f,p:vec3f,n:vec3f,v:vec3f,finish:i32,wet:f32,px:f32)->FoundrySurface{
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

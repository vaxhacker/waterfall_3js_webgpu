// Fractional IDs keep the terrace finishes in the ordinary stone draw.
// Reuse the landscape grain, wetness and normals in both camera passes.
fn terraceFinish(p:vec3f,n:vec3f,code:f32,fine:f32,blotch:f32,wet:f32,footprint:f32)->vec3f {
  let id=i32(round((code-6.)*64.));
  let wear=g.masonry.y;
  let grit=.45*blotch+.55*fine;
  let lime=mix(vec3f(.246,.177,.112),vec3f(.67,.598,.441),smoothstep(.18,.75,grit));
  var stone=lime;
  if(id==1){
    // Stagger and chip the field stones. Suppress unresolved joints
    // in the far walls and the pool reflection.
    let flat=abs(n.y)>.74;
    let uv=select(vec2f(select(p.x,p.z,abs(n.x)>abs(n.z)),p.y),p.xz,flat);
    let size=max(.28,g.masonry.x);
    let tile=uv/(size*vec2f(.82,.37))+wear*(fine-.5)*vec2f(.077,.166);
    let row=floor(tile.y);
    let block=tile+vec2f(.55*row+.21*hash(row),0.);
    let tone=hash(dot(floor(block),vec2f(8.87,71.3)));
    let edge=abs(fract(block)-.5);
    let bond=max(edge.y,.5-2.*(.5-edge.x));
    let joint=smoothstep(.432-.083*wear*blotch,.498,bond);
    let coverage=1.-smoothstep(.03,.17,footprint/size);
    stone*=.87+.27*tone-.54*joint*coverage;
  } else if(id<=4) {
    let oxide=select(vec3f(.635,.057,.024),vec3f(.011,.361,.307),id==3);
    let paint=select(oxide,vec3f(.84,.378,.038),id==4);
    let loss=wear*smoothstep(.47,.74,.76*fine+.39*blotch);
    stone=mix(lime,paint,g.masonry.w*(1.-loss));
  } else if(id==5) {
    stone=vec3f(.033,.038,.039);
  }
  let pits=wear*smoothstep(.6,.85,grit);
  let finish=stone*(1.-.47*wet)*(1.-.48*pits);
  if(g.style.x==7.){return floor(finish*13.+.5)/13.;}
  return finish;
}

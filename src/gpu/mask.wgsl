fn maskFinish(p:vec3f,n:vec3f,finish:i32,wet:f32,px:f32)->FoundrySurface{
  let tint=hallTint(g.carving.x,g.carving.y);
  let accent=hallTint(g.carving.z,.96);
  let uv=p.xy+vec2f(.12,.37)*p.z;
  let wear=noise(uv*12.);
  let wrinkles=g.patina.x*pow(.5+.5*cos(59.*uv.y+18.*noise(uv*3.7)+.87*sin(13.*uv.x)),6.)*(1.-smoothstep(.013,.076,px));
  let stain=g.patina.y*(.48*wear+.214*noise(uv*67.));
  var color=tint*(.89-.59*stain-.32*wrinkles)*(.87+.11*n.y);
  var rough=.49-.27*wet;
  var glow=vec3f(0.);
  if(finish==221||finish==224||finish==227){
    color=vec3f(.009,.006,.009);
    rough=select(.57,.17,finish==224);
    if(finish==221){glow=g.carving.w*accent*pow(sat(1.-n.z),2.)*.4;}
  }
  if(finish==222){color=vec3f(.96,.89,.72)*(.91-.24*wear);rough=.13;}
  if(finish==223){color=accent*(.45+.64*wear);rough=.157;glow=accent*g.carving.w;}
  if(finish==225){color=vec3f(.88,.78,.51)*(.85-.54*stain);rough=.26;}
  if(finish==226){color=vec3f(1.);glow=vec3f(1.4);}
  return FoundrySurface(max(vec3f(.003),color),n,rough,.03,glow);
}

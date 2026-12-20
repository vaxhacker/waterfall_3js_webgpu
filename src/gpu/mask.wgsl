// A carved face uses one continuously shaded surface for exposed stone
// (220) and the depths of the orbital and nasal cavities (221).
fn maskFinish(p:vec3f,n:vec3f,code:f32,wet:f32,px:f32)->FoundrySurface{
  let tint=hallTint(g.carving.x,g.carving.y);
  let accent=hallTint(g.carving.z,.96);
  let uv=(p.xy+vec2f(.34,.51)*p.z)/max(.01,g.patina.z);
  let footprint=px/max(.01,g.patina.z);
  let fleck=mix(noise(uv*14.),.5,smoothstep(.022,.082,footprint));
  let mottling=fbm(uv*1.9);
  let vein=noise(uv*vec2f(1.35,4.7)+mottling*3.1)+.12*fleck;
  let etching=(1.-smoothstep(.006,.069,abs(vein-.557)))*(1.-smoothstep(.01,.068,footprint));
  let stain=g.patina.y*(.4*mottling+.28*fleck+.27*(1.-sat(n.y+.58)));
  let cavity=sat(code-220.);
  let inside=smoothstep(.04,.77,cavity);
  let bone=tint*max(.075,.92-.91*stain-.39*g.patina.x*etching)*(.92+.08*n.y);
  var color=mix(bone,vec3f(.008,.005,.005),inside);
  var rough=.49-.23*wet+.21*inside+.13*stain;
  var metal=.03;
  var glow=g.carving.w*accent*.22*inside*(1.-smoothstep(.66,1.,cavity));
  let armor=select(0.,1.,g.patina.w>0.);
  if(code>226.5){
    // The broad ribs have dark patina. Wear leaves the narrower gold
    // returns burnished, with the same lamp and sky reflections as the gate.
    let tarnish=g.patina.y*smoothstep(.43,.72,.68*mottling+.22*fleck+.21*(1.-sat(n.y+.63)));
    let alloy=mix(tint*vec3f(.69,.53,.34),vec3f(.019,.117,.106),tarnish);
    color=alloy*(.79+.31*mottling-.21*g.patina.x*etching);
    metal=.53-.36*tarnish;
    rough=.37+.15*tarnish-.13*wet;
    glow=vec3f(0.);
    if(code>229.5){
      color=accent*(.26+.27*mottling);
      metal=.12;
      rough=.24;
      glow=accent*g.carving.w*select(.11,.95,code>230.5);
    }else if(code>228.5){
      color=mix(tint,vec3f(1.,.61,.21),.35)*(.87-.17*tarnish);
      metal=.7;
      rough=.29+.08*stain;
    }else if(code>227.5){
      color=mix(vec3f(.007,.012,.019),alloy,.049);
      rough=.59;
      metal=.16;
    }
  }else if(code>221.5 && code<224.5){
    let iris=smoothstep(.318,.522,code-222.);
    let pupil=smoothstep(1.29,1.52,code-222.);
    let shell=vec3f(.95,.877,.692)*mix(.1,1.,smoothstep(221.65,222.,code));
    color=mix(shell,accent*(.57+.48*fleck),iris);
    color=mix(color,accent*(.29+.4*fleck),armor);
    color=mix(color,vec3f(.007,.004,.006),pupil*(1.-.84*armor));
    glow=accent*g.carving.w*mix(iris*(1.-pupil),.58+.86*iris,armor);
    rough=.16+.085*armor;
  }else if(code>=224.5 && code<225.5){
    color=mix(tint,vec3f(.92,.855,.69),.72)*(.99-.54*stain-1.47*(code-225.));
    rough=.29;
  }else if(code>=225.5){
    color=vec3f(1.);
    glow=vec3f(1.4);
  }else{
    color*=1.-armor*.77;
    metal+=armor*.27*(1.-inside);
    glow*=1.-armor;
  }
  return FoundrySurface(max(vec3f(.003),color),n,rough,metal,glow);
}

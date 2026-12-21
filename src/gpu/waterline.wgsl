// The moving pool and floating props share the same analytic wake height.
fn plungeRing(delta:vec2f,feed:f32,t:f32)->f32{
  let impact=length(delta*vec2f(1.17,g.impactAxis.z));
  return g.wakeSize.x*(1.-g.ice.x)*sin((impact*8.-t*g.waves.y*6.5*g.wakeSize.y)/g.wakeSize.w)*exp(-impact*0.65/g.wakeSize.z)*feed*.009*sat(abs(g.cascadePhase.z)*5.);
}
fn impactWakes(coord:vec2f,t:f32)->vec3f{
  var wake=vec3f(0.);
  for(var j=0;j<8;j++){
    let hit=g.rings[j];
    let age=t-hit.z;
    let tail=age/g.wakeSize.z;
    if(age>=0.&&tail<2.6&&hit.w>0.){
      let d=(coord-hit.xy-vec2f(0.,g.wakeWave.y*age))*vec2f(1./g.wakeWave.z,1.);
      let radius=max(.001,length(d));
      var path=radius-age*sqrt(g.physics.x*.64)*g.wakeSize.y;
      if(abs(g.wakeFx.x)>.0001){path+=g.wakeFx.x*.24*sin(3.*atan2(d.y,d.x+.00001)-age*4.)*min(1.,radius);}
      let k=19./g.wakeSize.w;
      let phase=k*path;
      let echo=.46*g.wakeWave.w;
      let magnitude=.068*g.wakeSize.x*sqrt(hit.w)*exp(-path*path*3.4*g.wakeWave.x-tail*1.8)*(1.-smoothstep(2.25,2.6,tail))*(1.-g.ice.x);
      let height=sin(phase)+echo*sin(phase*.53-2.*age);
      let slopeAt=k*(cos(phase)+.53*echo*cos(phase*.53-2.*age))-6.8*g.wakeWave.x*path*height;
      wake+=vec3f(height,slopeAt*d*vec2f(1./g.wakeWave.z,1.)/radius)*magnitude;
    }
  }
  return wake;
}

fn pondHue(angle:f32)->vec3f{
  let bands=abs(fract(angle/(PI*2.)+vec3f(0.,.666667,.333333))*6.-3.);
  let rgb=clamp(bands-1.,vec3f(0.),vec3f(1.));
  return rgb*rgb;
}

// Per-individual size is shared by the mesh, pad shadow and meniscus.
fn frogLength(seed:f32)->f32{
  return g.pondFrog.x*(.91+.19*hash(35.*seed));
}

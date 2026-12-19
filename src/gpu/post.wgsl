@group(1) @binding(0) var hdr:texture_2d<f32>;
@group(1) @binding(1) var sceneDepth:texture_depth_2d;
@group(1) @binding(2) var glow:texture_2d<f32>;

fn sampleHDR(uv:vec2f)->vec3f {
  return textureSampleLevel(hdr,linear,clamp(uv,vec2f(0.001),vec2f(0.999)),0.).rgb;
}
fn sampleZ(uv:vec2f)->f32 {
  return textureLoad(sceneDepth,clamp(vec2i(uv*g.screen.xy),vec2i(0),vec2i(g.screen.xy)-1),0);
}
fn luma(c:vec3f)->f32 {return dot(c,vec3f(0.2126,0.7152,0.0722));}
fn antialias(uv:vec2f,c:vec3f)->vec3f {
  let px=1./g.screen.xy;
  let a=luma(sampleHDR(uv+vec2f(-px.x,-px.y)));
  let b=luma(sampleHDR(uv+vec2f(px.x,-px.y)));
  let e=luma(sampleHDR(uv+vec2f(-px.x,px.y)));
  let d=luma(sampleHDR(uv+px));
  let lo=min(luma(c),min(min(a,b),min(e,d)));
  let hi=max(luma(c),max(max(a,b),max(e,d)));
  if(hi-lo<max(0.016,hi*0.12)){return c;}
  let dir=vec2f(e+d-a-b,a+e-b-d);
  let fit=1./(min(abs(dir.x),abs(dir.y))+max(0.008,(a+b+e+d)*0.032));
  let shift=clamp(dir*fit,vec2f(-7.),vec2f(7.))*px;
  let sharp=0.5*(sampleHDR(uv-shift/6.)+sampleHDR(uv+shift/6.));
  let soft=0.5*sharp+0.25*(sampleHDR(uv-shift/2.)+sampleHDR(uv+shift/2.));
  return select(soft,sharp,luma(soft)<lo || luma(soft)>hi);
}
@fragment fn bloomFS(q:Quad)->@location(0) vec4f {
  let uv=q.uv;
  var light=vec3f(0.);
  for(var i=0;i<16;i++){
    let a=f32(i)*2.4;
    let c=sampleHDR(uv+vec2f(cos(a),sin(a))*sqrt(f32(i))*0.004);
    light+=max(vec3f(0.),c-0.71)*0.0625;
  }
  let toSun=g.screen.zw-uv;
  var rays=0.;
  let jitter=noise(q.pos.xy);
  if(g.optics.z>0. && length(toSun)<1.45){
    for(var i=0;i<32;i++){
      let k=(f32(i)+jitter)/32.;
      let coord=uv+toSun*k*0.79;
      rays+=smoothstep(0.9974,0.99999,sampleZ(coord))*(1.-k);
    }
  }
  return vec4f(light,rays*exp(-length(toSun)*2.48)*0.0625);
}
@fragment fn finish(q:Quad)->@location(0) vec4f {
  let uv=q.uv;
  var c=sampleHDR(uv);
  if(g.post.x>0.){c=antialias(uv,c);}
  var ao=0.;
  if(g.post.y>0.){
    let z=sampleZ(uv);
    for(var i=0;i<8;i++){
      let a=f32(i)*2.4;
      let dz=z-sampleZ(uv+vec2f(cos(a),sin(a))*0.002*(f32(i)+1.));
      ao+=smoothstep(0.000007,0.0002,dz)*(1.-smoothstep(0.0003,0.0014,dz));
    }
    c*=1.-ao*0.055;
  }
  var b=vec4f(0.);
  for(var j=-1;j<=1;j++){
    for(var i=-1;i<=1;i++){
      b+=textureSampleLevel(glow,linear,clamp(uv+vec2f(f32(i),f32(j))*0.003,vec2f(0.008),vec2f(0.992)),0.)/9.;
    }
  }
  c+=b.rgb*g.optics.y+lightColor()*b.a*g.optics.z*0.35;
  c*=exp2(g.sun.w)*(1.-0.72*dot(uv-0.5,uv-0.5));
  c=max(vec3f(0.),mix(vec3f(luma(c)),c,g.optics.x));
  c=max(vec3f(0.),c-0.012);
  c=c*(2.51*c+0.03)/(c*(2.43*c+0.59)+0.14);
  c=pow(clamp(c,vec3f(0.),vec3f(1.)),vec3f(1./2.2));
  return vec4f(c+(noise(q.pos.xy)-0.5)/255.,1.);
}

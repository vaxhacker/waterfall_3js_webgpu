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
  if(g.lens.y>0. && g.style.x>=2.){
    let z=sampleZ(uv);
    let depth=0.07/(1.-z*0.9995625);
    let coc=abs(depth-g.lens.x)/max(1.,depth);
    let radius=g.lens.y*min(coc,1.)*0.017;
    var blur=vec3f(0.);
    for(var i=0;i<12;i++){
      let a=f32(i)*2.39996;
      blur+=sampleHDR(uv+radius*sqrt(f32(i)/12.)*vec2f(cos(a)*g.screen.y/g.screen.x,sin(a)));
    }
    c=mix(c,blur/12.,smoothstep(0.2,2.,radius*g.screen.y));
  }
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
  let film=(noise(q.pos.xy+floor(g.eye.w*24.)*14.)-0.5);
  if(g.style.x==1.){
    let paper=fbm(uv*470.);
    let ink=length(vec2f(dpdx(luma(c)),dpdy(luma(c))));
    let hatch=step(0.48,fract((q.pos.x+q.pos.y)*0.24));
    c=mix(c,vec3f(1.,0.79,0.51)*luma(c),0.7)*(0.79+paper*0.39)-sat(ink*2.)*0.38-hatch*sat(0.48-luma(c))*0.24;
  }else if(g.style.x==2.){
    c=mix(vec3f(0.042,0.066,0.083),vec3f(1.,0.937,0.822),c)+film*0.067;
  }else if(g.style.x>=3.){
    let graded=c*(1.06-0.025*c)-0.017;
    c=mix(c,graded,0.75);
  }
  if(g.lens.z>0. && abs(uv.y-0.5)>0.394){return vec4f(0.,0.,0.,1.);}
  return vec4f(c+film*(g.style.y*0.14+0.00392),1.);
}

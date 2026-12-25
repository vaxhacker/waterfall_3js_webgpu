@group(0) @binding(12) var dyeMap: texture_2d<f32>;

// The left third is the unrolled river and jet. Flight time has the same
// interpolation as the mesh, even at the shared release row. The remaining
// square covers the pool in world XZ. Keep the bilinear taps inside each.
// Twenty more rows of texels below them list and map the landing eddies.
fn dyeSample(uv:vec2f,pool:bool)->vec4f {
  let size = vec2f(textureDimensions(dyeMap));
  let pixel = .5 / size;
  let foot = 1. - 20. / size.y;
  let start = select(0., 1./3., pool);
  let end = select(1./3., 1., pool);
  let p = vec2f(mix(start,end,uv.x),uv.y*foot);
  return textureSampleLevel(dyeMap,linear,clamp(p,vec2f(start,0.)+pixel,vec2f(end,foot)-pixel),0.);
}

// Smooth each component of the repeatable random texture before bending
// the finer filaments. All octave frequencies are integers so the three
// signed travel clocks can wrap without a seam.
fn dyeNoise(p:vec2f)->vec4f {
  let t = fract(p);
  let q = floor(p) + .5 + t*t*(3.-2.*t);
  return textureSampleLevel(grain,linear,q/512.,0.)-.5;
}
fn dyeEddy(p:vec2f,detail:f32)->vec4f {
  let a = dyeNoise(p);
  let b = dyeNoise(2.*p+2.47*a.yx+31.);
  let c = dyeNoise(5.*p+4.13*a.wz+2.11*b.xy-17.);
  return a+.51*b+(.09+.15*detail)*c;
}

// Unwind each landing eddy in turn. Its center turns furthest and its rim
// stays put. A round one rolls the edge of a filament into a spiral. A long
// one with less turn lays it in a fold. Carry the pixel's footprint through
// every twist along two directions, to soften what a winding squeezes.
// A map of 16 by 16 cells names the eddies near each place, in their order.
// Each twist moves the point, so go on from there in the cell it lands in.
struct DyeRoll { q:vec2f, across:vec2f, along:vec2f }
fn dyeBank(start:DyeRoll,row:i32)->DyeRoll {
  var roll = start;
  let area = textureLoad(dyeMap,vec2i(0,row),0);
  let scale = 16./max(area.zw-area.xy,vec2f(1e-4));
  var cell = -1;
  var place = 0;
  var last = 0;
  var names = vec4f(0.);
  var full = false;
  for(var step=0;step<900;step++){
    if(place==0){
      if(any(roll.q<=area.xy)||any(roll.q>=area.zw)){break;}
      let c = clamp(vec2i((roll.q-area.xy)*scale),vec2i(0),vec2i(15));
      cell = c.y*16+c.x;
    }
    var i = last+1;
    if(!full){
      if(place>=32){break;}
      if((place&3)==0){names = textureLoad(dyeMap,vec2i(cell,row+2+(place>>2u)),0);}
      let name = i32(names[place&3]);
      place++;
      if(name==0){break;}
      if(name<0){full = true;}else{
        if(name<=last){continue;}
        i = name;
      }
    }
    if(i>240){break;}
    last = i;
    let eddy = textureLoad(dyeMap,vec2i(i,row),0);
    if(eddy.z<=0.){break;}
    let far = roll.q-eddy.xy;
    if(dot(far,far)>=eddy.z*eddy.z){continue;}
    let shape = textureLoad(dyeMap,vec2i(i,row+1),0); // stretch, axis, rest of xz
    let center = eddy.xy+shape.zw;
    let u = vec2f(cos(shape.y),sin(shape.y));
    let long = vec2f(1./shape.x,shape.x);
    let frame = mat2x2f(u.x*long.x,-u.y*long.y,u.y*long.x,u.x*long.y);
    let back = mat2x2f(u.x*long.y,u.y*long.y,-u.y*long.x,u.x*long.x);
    let e = frame*(roll.q-center);
    let radius = eddy.z/shape.x;
    let rim = 1.-dot(e,e)/(radius*radius);
    if(rim<=0.){continue;}
    let turn = eddy.w*rim*rim;
    let c = cos(turn);
    let s = sin(turn);
    let spin = mat2x2f(c,s,-s,c);
    let shear = -4.*eddy.w*rim/(radius*radius)*vec2f(-e.y,e.x);
    let a = frame*roll.across;
    let b = frame*roll.along;
    roll.across = back*(spin*(a+dot(e,a)*shear));
    roll.along = back*(spin*(b+dot(e,b)*shear));
    roll.q = center+back*(spin*e);
    place = 0;
    full = false;
  }
  return roll;
}
// The pool's eddies first, then the smaller ones at the splash.
fn dyeCurl(p:vec2f,span:f32)->vec3f {
  let row = i32(textureDimensions(dyeMap).y)-20;
  let roll = dyeBank(dyeBank(DyeRoll(p,vec2f(span,0.),vec2f(0.,span)),row),row+10);
  return vec3f(roll.q,sqrt(max(dot(roll.across,roll.across),dot(roll.along,roll.along))));
}

// Thick colors keep crisp borders.
fn dyeCrisp()->f32 {
  return textureLoad(dyeMap,vec2i(0,i32(textureDimensions(dyeMap).y)-19),0).x;
}

// The material lines carry the path, concentration and large folds.
// Resolve finer eddies in metres, moving with each part of the stream.
// Pin the source and carry its upstream phase over the lip.
fn dyeStain(track:vec2f,pool:bool,span:f32)->vec4f {
  let distance = select(vec2f(g.dyeScale.y,max(0.,g.channel.x)+g.dyeB.w),vec2f(g.dyeA.w),pool);
  let at = select(vec2f(track.x*g.dyeScale.y,track.y+max(0.,g.channel.x)),track+vec2f(0.,12.),pool);
  let uv = vec2f(.5,0.) + at/distance;
  let detail = 1.-smoothstep(.012,.097,span);
  let stir = g.dyeTravel.w*min(1.,1.63*g.dyeScale.z);
  if(stir<.001){return dyeSample(uv,pool);}
  var curl = vec4f(0.);
  var scale = vec2f(0.);
  if(pool){
    let p = 1.37*track+vec2f(0.,-g.dyeTravel.z);
    curl = dyeEddy(p,detail);
    scale = vec2f(.47+.21*min(2.,g.raft.y));
  }else{
    let turn = smoothstep(0.,1.35,track.y);
    if(turn<1.){
      curl = dyeEddy(vec2f(2.8*at.x,2.*(track.y-g.dyeTravel.x)),detail);
    }
    if(turn>0.){
      let jet = dyeEddy(vec2f(5.7*at.x,track.y-g.dyeTravel.y),detail);
      curl = mix(curl,jet,turn);
    }
    let lifted = smoothstep(.015,.58,abs(track.y+g.dyeScale.x));
    let turbulence = min(1.6,mix(g.upstream.x,g.fallMotion.y,turn));
    scale = mix(vec2f(.38,.34),vec2f(.21,.64),turn)*lifted*turbulence;
  }
  let drift = stir*scale/distance;
  let here = uv+drift*curl.xy;
  let core = dyeSample(here,pool);
  let wisp = dyeSample(here+.64*drift*curl.zw,pool);
  return mix(core,wisp,.15+.27*g.dyeScale.w);
}

// RGB carries three independent concentrations. Alpha is their first
// moment in source phase. Both survive folding and mixing. The vein print
// follows contours of that field and softens below a pixel.
fn dyeLayer(base:vec3f,zone:u32,p:vec3f,wet:f32,speed:f32,pixel:vec2f,track:vec2f,span:f32,pool:bool)->vec3f {
  let coat=dyeCoat(base,track,span,pool);
  return gradeCoverage(atmospheric(p,coat.rgb),zone,p.y,wet,speed,pixel,coat.a);
}
// The dyed water, and how much of it a color grade reaches.
fn dyeCoat(base:vec3f,track:vec2f,span:f32,pool:bool)->vec4f {
  if(g.dyeC.w==0.){return vec4f(base,1.);}
  var place = vec3f(track,span);
  if(pool){place = dyeCurl(track,span);}
  let fine = place.z;
  let crisp = dyeCrisp();
  let sample = dyeStain(place.xy,pool,fine);
  let mass = dot(sample.rgb,vec3f(1.));
  let cover = (1.-exp(-2.48*mass))*mix(1.,smoothstep(.1,.5,mass),crisp);
  let paper = g.dye.w;
  var body = mix(base,vec3f(.89,.808,.67),paper);
  if(cover>.0001&&g.dye.x>0.){
    var ratio = sample.rgb/mass;
    if(crisp>0.){
      let sharp = pow(ratio,vec3f(1.+6.*crisp));
      ratio = sharp/dot(sharp,vec3f(1.));
    }
    let colors = mat3x3f(g.dyeA.rgb,g.dyeB.rgb,g.dyeC.rgb);
    let concentrate = ratio*ratio/dot(ratio,ratio);
    var ink = colors*mix(ratio,concentrate,.62*g.dye.y);
    let detail = 1.-smoothstep(.006,.056,fine);
    let veins = detail*g.dye.y;
    if(veins>0.){
      let turns = 2.15*log2(1.+2.41*mass)+.83*ratio.y+1.39*ratio.z+.79*sample.w/mass;
      let phase = 2.*PI*turns;
      let wave = cos(phase);
      let line = smoothstep(.79,.997,wave);
      let white = smoothstep(.77,1.,-wave);
      let accent = colors*concentrate.yzx;
      ink = mix(ink,accent,.71*veins*line);
      ink = mix(ink,vec3f(1.,.89,.72),veins*white*.55);
      ink *= 1.-.49*veins*smoothstep(.49,.99,sin(phase));
    }
    // Stain the body of the water. Intense reflected highlights pass
    // through a transparent stain but disappear under the matte paper.
    let light = .43+.91*sqrt(clamp(gradeLuma(base),0.,2.));
    let glint = .39*max(base-.54,vec3f(0.));
    let lit = mix(ink*light+glint,ink,paper);
    body = mix(body,lit,cover*g.dye.x);
  }
  if(paper>0. && span<.012){
    let fibre = select(vec2f(track.x*g.dyeScale.y,track.y),track,pool);
    body *= 1.+.12*paper*(noise(fibre*166.)-.5)*(1.-smoothstep(.002,.012,span));
  }
  return vec4f(body,mix(1.,select(cover,1.-cover,g.dye.z<0.),abs(g.dye.z)));
}

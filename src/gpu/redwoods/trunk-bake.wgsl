// One tile of bark: height, its two slopes, and the tone of the fibres.
// These three match RED_TILE, RED_DEPTH and RED_SLOPE in trunk.wgsl.
const BAKE_TILE=vec2f(2.4,4.8);
const BAKE_DEPTH=.15;
const BAKE_SLOPE=6.;

@compute @workgroup_size(8,8)
fn bakeBarkRough(@builtin(global_invocation_id) id:vec3u){
  let size=textureDimensions(bakeScratch);
  if(any(id.xy>=size)){return;}
  var uv=(vec2f(id.xy)+.5)/vec2f(size);
  uv.x+=.018*(bakeNoise(uv,vec2i(3,4),61u)-.5)+.008*(bakeNoise(uv,vec2i(7,11),62u)-.5)+.0022*(bakeNoise(uv,vec2i(31,60),63u)-.5);
  let broad=bakeStripes(uv,12.,vec2i(8,5),.95,1u);
  let split=bakeStripes(uv,33.,vec2i(19,9),1.3,40u);
  // Where two ridges meet there is no furrow to follow.
  let across=mix(1.,bakeRidge(broad),smoothstep(.0,.22,broad.y));
  let deep=.62+.38*smoothstep(.25,.75,bakeNoise(uv,vec2i(5,3),64u));
  // A narrow, steep furrow between broad, gently rounded ridges.
  let wall=1.-exp(-pow(across/.36,1.7));
  var h=mix(1.-deep,1.,wall)-.10*(1.-smoothstep(.3,1.,across));
  let seam=bakeRidge(split);
  let cut=1.-exp(-pow(seam/.26,1.5));
  h-=.24*(1.-cut)*wall*smoothstep(.2,.8,bakeNoise(uv,vec2i(11,6),65u));
  // Long loose fibres, then the short checks where a ridge has broken across.
  let strand=bakeRidge(bakeStripes(uv,110.,vec2i(64,14),1.8,90u));
  let hair=.6*bakeNoise(uv,vec2i(420,44),66u)+.4*bakeNoise(uv,vec2i(230,70),71u);
  h-=(.085*(1.-smoothstep(0.,.55,strand))+.045*hair)*(.45+.55*wall);
  let check=bakeNoise(vec2f(uv.x,uv.y+.004*bakeNoise(uv,vec2i(90,40),67u)),vec2i(17,74),68u);
  h-=.13*smoothstep(.80,.93,check)*wall;
  let tone=.40*hair+.30*bakeNoise(uv,vec2i(150,16),69u)+.30*bakeNoise(uv,vec2i(38,20),70u);
  textureStore(bakeScratch,id.xy,0,vec4f(clamp(h,0.,1.),tone,0.,1.));
}
// Height, the two slopes of it, and the tone of the fibres.
@compute @workgroup_size(8,8)
fn bakeBark(@builtin(global_invocation_id) id:vec3u){
  let size=vec2i(textureDimensions(bakeFrom));
  let p=vec2i(id.xy);
  if(any(p>=size)){return;}
  let at=p+size;
  let here=textureLoad(bakeFrom,p,0,0).xy;
  let dx=textureLoad(bakeFrom,(at+vec2i(1,0))%size,0,0).x-textureLoad(bakeFrom,(at-vec2i(1,0))%size,0,0).x;
  let dy=textureLoad(bakeFrom,(at+vec2i(0,1))%size,0,0).x-textureLoad(bakeFrom,(at-vec2i(0,1))%size,0,0).x;
  let slope=vec2f(dx,dy)*BAKE_DEPTH*vec2f(size)/(2.*BAKE_TILE);
  textureStore(bakeTo,p,0,vec4f(here.x,.5+slope/BAKE_SLOPE,here.y));
}

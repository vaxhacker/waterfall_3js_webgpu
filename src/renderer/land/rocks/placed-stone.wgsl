// A placed rock, cut from the stone it was given. The bank's own shader does
// the work: pipelines.ts reads its stream bed from stoneBed here and renames
// its entry point to stoneLook.
var<private> stoneMoss:f32=0.;
var<private> stoneDye:vec4f=vec4f(0.);

@fragment fn placedStoneFS(v:Scan)->ZonePixel {
  stoneBed=floor(v.data.y+.5);
  if(stoneBed==0.){stoneMoss=g.carpet.x;}
  if(stoneBed>90.){
    stoneBed=13.;
    stoneDye=vec4f(.55,.036,.018,.55);
  }
  return stoneLook(v);
}

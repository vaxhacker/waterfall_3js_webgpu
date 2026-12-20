// Read a fixed stratified grid of the graded HDR surface before film,
// bloom, lens effects and output encoding. Only 1.2 KiB returns to JS.
struct Histogram {
  threshold:f32,
  neutrals:atomic<u32>,
  highlights:atomic<u32>,
  count:atomic<u32>,
  hues:array<atomic<u32>,180>,
  light:array<atomic<u32>,96>,
  swatches:array<atomic<u32>,20>,
}
@group(0) @binding(0) var image:texture_2d<f32>;
@group(0) @binding(1) var<storage,read_write> scope:Histogram;
@compute @workgroup_size(8,8) fn readScope(@builtin(global_invocation_id) cell:vec3u){
  let uv=(vec2f(cell.xy)+.5)/vec2f(192.,112.);
  let pixel=vec2u(uv*vec2f(textureDimensions(image)));
  let rgb=max(vec3f(0.),textureLoad(image,pixel,0).rgb);
  let peak=max(max(rgb.r,rgb.g),rgb.b);
  let hsv=gradeHSV(rgb);
  let luma=gradeLuma(rgb);
  let axis=luma/(luma+.18);
  atomicAdd(&scope.count,1u);
  if(hsv.y<scope.threshold){
    atomicAdd(&scope.neutrals,1u);
  }else{
    atomicAdd(&scope.hues[min(179u,u32(180.*hsv.x))],1u);
  }
  if(peak>1.){atomicAdd(&scope.highlights,1u);}
  atomicAdd(&scope.light[min(95u,u32(96.*axis))],1u);

  // Each swatch averages linear light over a luminance interval. Scale
  // the whole color into gamut, preserving chroma in extended highlights.
  let index=4u*min(4u,u32(5.*axis));
  let c=vec3u(round(rgb*(65535./max(1.,peak))));
  atomicAdd(&scope.swatches[index],c.r);
  atomicAdd(&scope.swatches[index+1u],c.g);
  atomicAdd(&scope.swatches[index+2u],c.b);
  atomicAdd(&scope.swatches[index+3u],1u);
}

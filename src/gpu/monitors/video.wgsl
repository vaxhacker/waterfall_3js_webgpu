override targetAspect: f32;

@fragment
fn fragment(p: Point) -> @location(0) vec4f {
  let size = vec2f(textureDimensions(picture));
  let sourceAspect = size.x / size.y;
  let aspect = sourceAspect / select(sourceAspect, targetAspect, targetAspect > 0.);
  let scale = max(vec2f(1.), vec2f(1. / aspect, aspect));
  let uv = (p.uv - .5) * scale + .5;
  if (any(uv < vec2f(0.)) || any(uv > vec2f(1.))) {
    return vec4f(.008, .011, .014, 1.);
  }
  let c = textureSampleLevel(picture, linear, uv, 0.).rgb;
  return vec4f(clamp(c, vec3f(0.), vec3f(1.)), 1.);
}

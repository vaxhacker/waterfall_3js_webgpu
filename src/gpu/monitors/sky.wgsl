// One sample of the existing HDR environment per monitor pixel. Use a
// fixed display curve so the user can compare skies across film stocks.
override skyScale: f32;

@fragment
fn fragment(p: Point) -> @location(0) vec4f {
  let c = max(vec3f(0.), textureSampleLevel(picture, linear, p.uv * vec2f(1., skyScale), 0.).rgb);
  let display = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  return vec4f(pow(display, vec3f(1. / 2.2)), 1.);
}

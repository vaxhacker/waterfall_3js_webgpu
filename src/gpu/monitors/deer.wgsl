fn animals(uv: vec2f) -> vec4f {
  var sum = vec4f(0.);
  for (var i = 0u; i < 4u; i++) {
    let c = sampled(uv, i);
    let cover = min(c.a / 118., 1.);
    sum += vec4f(printed(c.rgb / max(cover, .001)) * cover, cover);
  }
  return sum * .25;
}

// Masks and filters of the page would do the same as these two, but they cost
// the page a layer of their own over a canvas that keeps moving.
/** The neck goes into the mist. */
@fragment
fn fading(p: Point) -> @location(0) vec4f {
  return animals(p.uv) * saturate((.995 - p.uv.y) / .115);
}

fn covered(uv: vec2f) -> f32 {
  return min(textureSampleLevel(picture, linear, uv, 0.).a / 118., 1.);
}

@fragment
fn outlined(p: Point) -> @location(0) vec4f {
  // The picture has two pixels for each of the page.
  let pixel = 2. / vec2f(textureDimensions(picture));
  let own = animals(p.uv);
  var edge = 0.;
  var shade = 0.;
  for (var i = 0u; i < 8u; i++) {
    let a = .785398 * f32(i);
    let way = vec2f(cos(a), sin(a)) * pixel;
    edge = max(edge, covered(p.uv + 1.2 * way));
    shade +=
      .0375 * (covered(p.uv + 1.5 * way - vec2f(1., 3.) * pixel) + covered(
        p.uv + 3.5 * way - vec2f(1., 3.) * pixel,
      ));
  }
  let under = mix(vec4f(vec3f(.10, .07, .05) * shade, shade), vec4f(1., .98, .95, 1.), edge);
  return own + under * (1. - own.a);
}

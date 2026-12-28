// The light on snow, the same on the ground, on the ice and on a cliff.
// Light from the whole sky, brighter from above. On snow this is most of the
// light there is, and it alone has to show the shape.
fn skyOn(n: vec3f) -> vec3f {
  let up = .5 + .5 * n.y;
  let fill = sat(dot(n, normalize(vec3f(-.45, .75, .5))));
  // Snow lights snow, which evens the color of the sky out.
  let sky = skyTint();
  let even = mix(sky, vec3f(1.02, 1., .98) * dot(sky, vec3f(.3, .6, .1)), .62);
  return
    g.ambient.x * even * (.1 + .34 * up * up) + lightColor() * .085 * fill * fill + vec3f(.012, .024, .028);
}

// Snow glows from inside, so its shaded side keeps some of the sun.
fn iceSnow(sky: vec3f, sun: vec3f, ndl: f32) -> vec3f {
  return vec3f(.88, .91, .94) * (sky + sun * (.33 * sat(.12 + .88 * ndl)) + lightColor() * .012);
}

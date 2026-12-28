// Sample the final presentation texture inside the current aperture. For
// pixel inspection the crosshair sits over the centre of an actual texel.
// Keep a visible boundary at the edges rather than stretching the last row.

struct Crop {
  region: vec4f,
  options: vec4f,
}

@group(0) @binding(2) var<uniform> lens: Crop;
@group(0) @binding(3) var still: texture_2d<f32>;

fn inspect(source: texture_2d<f32>, p: Point) -> vec3f {
  let size = vec2f(textureDimensions(source));
  let raw = lens.region.xy * size;
  let center = clamp(select(raw, floor(raw) + .5, lens.options.x > 0.), vec2f(.5), size - .5) / size;
  let uv = center + (p.uv - .5) * lens.region.zw;
  if (any(uv < vec2f(0.)) || any(uv >= vec2f(1.))) {
    let band = fract((p.position.x + p.position.y) / 16.);
    return mix(vec3f(.024, .037, .044), vec3f(.10, .12, .13), step(.82, band));
  }
  if (lens.options.x > 0.) {
    return textureLoad(source, vec2i(uv * size), 0).rgb;
  }
  return textureSampleLevel(source, linear, uv, 0.).rgb;
}

@fragment
fn fragment(p: Point) -> @location(0) vec4f {
  if (lens.options.y > 0. && p.uv.x < .5) {
    return vec4f(inspect(still, p), 1.);
  }
  return vec4f(inspect(picture, p), 1.);
}

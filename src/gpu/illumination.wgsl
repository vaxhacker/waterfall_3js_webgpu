// Evaluate the lit air at the bloom target's resolution. Stop at the first
// visible surface, and restrict each integral to the lamp's useful distance.
fn lampHaze(uv: vec2f, jitter: f32) -> vec3f {
  let dir = ray(passUV(uv));
  let at = g.inv * vec4f(passUV(uv) * vec2f(2., -2.) + vec2f(-1., 1.), sampleZ(uv), 1.);
  let stop = distance(at.xyz / at.w, g.eye.xyz);
  let reach = g.beams.y;
  let anisotropy = g.beams.z;
  var sum = vec3f(0.);
  for (var i = 0u; i < 3u; i++) {
    let source = g.lamps[3u * i];
    if (source.w <= 0.) {
      continue;
    }
    let delta = source.xyz - g.eye.xyz;
    let along = dot(dir, delta);
    let axis = g.lampAxis[i].xyz;
    let volume = reach + length(axis);
    let halfSpan2 = volume * volume - dot(delta, delta) + along * along;
    if (halfSpan2 <= 0.) {
      continue;
    }
    let halfSpan = sqrt(halfSpan2);
    let start = max(.0, along - halfSpan);
    let end = min(stop, along + halfSpan);
    if (end <= start) {
      continue;
    }
    let aim = g.lamps[3u * i + 1u];
    let style = g.lamps[3u * i + 2u];
    let tint = g.lampWhite[i].rgb;
    let stride = (end - start) / (9. + 4. * g.post.w);
    var integral = 0.;
    for (var j = 0; j < i32(9. + 4. * g.post.w); j++) {
      let t = start + (f32(j) + .28 + .44 * jitter) * stride;
      let offset = dir * t - delta;
      let point = offset - axis * clamp(dot(offset, axis) / max(1e-8, dot(axis, axis)), -1., 1.);
      let r2 = max(.0001, dot(point, point));
      let forward = point * inverseSqrt(r2);
      let alignment = dot(forward, aim.xyz);
      if (aim.w > -.9999 && alignment < aim.w) {
        continue;
      }
      let cone = select(smoothstep(aim.w, aim.w + (1. - aim.w) * style.w, alignment), 1., aim.w < -.9999);
      let denom = 1. + anisotropy * anisotropy + 2. * anisotropy * dot(dir, forward);
      let phase = (1. - anisotropy * anisotropy) * pow(max(.03, denom), -1.5);
      let fade = 1. - smoothstep(.18, 1., r2 / (reach * reach));
      let mistCoord = (point.xz + source.xz + vec2f(.45, -.27) * point.y) * .62;
      let mist = noise(mistCoord - g.eye.w * vec2f(.22, .09));
      let density = 1. + g.beams.w * (2. * mist - 1.);
      integral += density * cone * fade * phase / (r2 + style.z * style.z) * exp(-.047 * t);
    }
    sum += tint * source.w * integral * stride;
  }
  if (g.forgeBase.w > 0.) {
    // Integrate each finite source along the camera ray, stopping on
    // the nearest surface so the pillar and the hammer can cut the glow.
    for (var i = 0; i < 2; i++) {
      let die = i == 1;
      let source = select(g.forgeMouth, g.forgeDie, die);
      if (source.w <= 0.) {
        continue;
      }
      let d = warp(source.xyz) - g.eye.xyz;
      let proj = dot(dir, d);
      if (proj < 0.) {
        continue;
      }
      let b2 = max(.0, dot(d, d) - proj * proj);
      let scale = source.w;
      let radius = scale * select(.58, .18, die);
      let span = sqrt(radius * radius + b2);
      let falloff = exp(-span / scale * 1.91);
      let arc = atan((stop - proj) / span) + atan(proj / span);
      let power = select(98. * g.forgeHeat.x, 23. * g.forgeFeed.w, die);
      sum += vec3f(1., .133, .018) * power * arc * falloff * scale / span;
    }
  }
  // A shoulder limits white clipping when crossing a narrow beam.
  return 3. * (1. - exp(-.0033 * g.beams.x * sum));
}

// Sample a finite emitter. Occlusion uses the actual scene depth at the
// light, not the pixel receiving a ghost or an anamorphic streak.
fn sourceVisibility(origin: vec2f, aspect: vec2f, depth: f32, radius: f32, solar: bool) -> f32 {
  let edge = min(origin, 1. - origin) * aspect;
  if (min(edge.x, edge.y) <= 0.) {
    return 0.;
  }
  var amount = 0.;
  for (var i = 0; i < 9; i++) {
    let a = 2.4 * f32(i);
    let pos = origin + radius * sqrt(f32(i) * .125) * vec2f(cos(a), sin(a)) / aspect;
    let z = sampleZ(pos);
    if (solar) {
      amount += smoothstep(.99993, .99999, z) * smoothstep(.45, 1.9, luma(sampleHDR(pos)));
    } else {
      amount += smoothstep(depth - .00028, depth + .00008, z);
    }
  }
  return amount * smoothstep(0., radius + .028, min(edge.x, edge.y)) / 9.;
}

fn lensReflection(uv: vec2f, origin: vec2f, aspect: vec2f, tint: vec3f, brightness: f32) -> vec3f {
  let coating =
    mix(vec3f(1.), .27 + 1.31 * (.5 + .5 * cos(g.coating.y + vec3f(0., -2.0944, 2.0944))), g.coating.x);
  let p = (uv - origin) * aspect;
  let r = length(p);
  let angle = atan2(p.y, p.x + .000001) - g.ghosts.w;
  let rays = pow(abs(cos(angle * g.ghosts.z * .5)), 72.);
  let width = max(1.05 / g.screen.y, .0021 * g.lensLight.y);
  let streak = exp(-abs(r * sin(angle)) / width - r * 4.5 / g.lensLight.z) * g.ghosts.y;
  let veil = g.lensLight.w * .15 / (1. + r * r * 67.);
  let size = g.flare.z;
  var lens = tint * (.16 * streak * coating + veil + (.12 + .58 * rays) * exp(-r * 27. / size));
  let ring = r / size - .117 + vec3f(.0037, .0, -.0037) * g.ghosts.x;
  lens += coating * g.coating.w * .084 * exp(-ring * ring * 23400.);
  let arc = PI / max(3., g.lensKit.y);
  for (var i = 0; i < i32(g.flare.w); i++) {
    let f = f32(i);
    let loc = origin + (.5 - origin) * (.58 + hash(f + 32.) * 1.89) * g.flare.y;
    let offset = (uv - loc) * aspect;
    let rad = size * (.009 + .087 * hash(f + 17.));
    if (dot(offset, offset) > 2.31 * rad * rad) {
      continue;
    }
    let theta = atan2(offset.y, offset.x + .000001) - g.lensKit.z;
    let blade = cos(arc) / cos((fract(theta / (2. * arc) + .5) - .5) * 2. * arc);
    let x = length(offset) / (rad * mix(1., blade, g.coating.z));
    let spectrum = (.52 + .48 * cos(f * 4.35 + vec3f(0., 2., 4.))) * coating;
    let rim = x - 1. + vec3f(.086, 0., -.086) * g.ghosts.x;
    let spread = min(125., .4 * rad * rad * g.screen.y * g.screen.y);
    lens += spectrum * (.13 * exp(-rim * rim * spread) + .038 * (1. - smoothstep(.61, 1., x)));
  }
  return lens * brightness;
}

fn cameraFlare(uv: vec2f) -> vec3f {
  let aspect = vec2f(g.screen.x / g.screen.y, 1.);
  var energy = vec3f(0.);
  if (g.flare.x > 0. && g.droplet.w > 0.) {
    let visible = sourceVisibility(g.screen.zw, aspect, 1., .015 * g.ambient.z, true);
    if (visible > 0.) {
      energy += lensReflection(uv, g.screen.zw, aspect, solarColor(), g.flare.x * visible * g.droplet.w);
    }
  }
  if (g.lensLight.x > 0.) {
    for (var i = 0u; i < 3u; i++) {
      let source = g.lamps[3u * i];
      if (source.w <= 0.) {
        continue;
      }
      let q = g.vp * vec4f(source.xyz, 1.);
      if (q.w < .15) {
        continue;
      }
      let origin = filmUV(q.xy / q.w * vec2f(.5, -.5) + .5);
      let aim = g.lamps[3u * i + 1u];
      let style = g.lamps[3u * i + 2u];
      let diff = g.eye.xyz - source.xyz;
      let cone =
        select(
          smoothstep(aim.w, aim.w + (1. - aim.w) * style.w, dot(aim.xyz, normalize(diff))),
          1.,
          aim.w < -.9999,
        );
      if (cone <= 0.) {
        continue;
      }
      let visible = sourceVisibility(origin, aspect, q.z / q.w, min(.051, .4 * style.z / q.w), false);
      if (visible <= 0.) {
        continue;
      }
      let tint = g.lampWhite[i].rgb;
      let power = 5.2 * source.w / (dot(diff, diff) + style.z * style.z);
      energy +=
        lensReflection(uv, origin, aspect, tint * 3.8, visible * cone * g.lensLight.x * min(2., power));
    }
  }
  return energy;
}

// The opaque pass supplies depth and color to both refraction and the projected
// caustic map. Rows 0..11 form a body. The last six sweep fins or tentacles.
@vertex
fn marineVS(@builtin(vertex_index) id: u32, @builtin(instance_index) i: u32) -> Flora {
  let uv = (vec2f(f32(id / 6u % 16u), f32(id / 96u)) + corner(id)) / vec2f(16., 12.);
  let u = uv.x;
  let v = min(1., uv.y);
  let part = id / 1152u;
  let a = 2. * PI * u;
  let k = f32(i) * 4.71 + .81;
  let r = hash(k);
  let time = g.eye.w * g.school.w;
  let kind = select(select(0., 1., f32(i) >= g.school.x), 2., f32(i) >= g.school.x + g.school.y);
  let scale = g.diving.x * (.77 + .46 * r);
  let speed = select(.39 + .23 * r, .15 + .04 * r, kind == 2.);
  let t = hash(k + 13.) * 2. * PI + time * speed * g.reef.w;
  let center = vec3f(-.53, g.diving.z * (-.84 - .54 * hash(k + 3.)), g.diving.w);
  let path = vec3f(.77 + 1.59 * hash(k + 2.), 0., 1.24 + 1.11 * hash(k + 4.)) * g.diving.y;
  var p = center + path * vec3f(cos(t), 0., sin(t));
  p.y = min(-.16, p.y + .085 * sin(t * 3. + k));
  let forward = normalize(path * vec3f(-sin(t), 0., cos(t)));
  let side = vec3f(forward.z, 0., -forward.x);
  let up = vec3f(0., 1., 0.);
  let beat = g.reef.z * time;
  let angle = beat * (6.3 + 3. * r) + k;
  var q = vec3f(0.);
  let extra = (uv.y - 1.) * 2.;
  let signed = 2. * u - 1.;
  if (kind == 0.) {
    let taper = pow(max(.0, sin(PI * v)), .67) * (.62 + .68 * v);
    q = vec3f(.076 * sin(a) * taper, .143 * cos(a) * taper, .72 * (v - .5));
    if (part > 0u) {
      let fin = id / 192u - 6u;
      let h = (f32(id / 96u % 2u) + corner(id).y) * .5;
      if (fin == 0u) {
        q = vec3f(0., signed * (.022 + .14 * h), -.32 - h * (.086 + .12 * abs(signed)));
      } else {
        let sign = select(-1., 1., fin == 1u);
        q =
          vec3f(
            sign * (.048 + h * .127),
            -.02 + .04 * h * sin(angle),
            .097 - .17 * h + signed * (.076 - .043 * h),
          );
      }
    }
    q.x += .127 * sin(angle + 4. * q.z) * pow(sat(.45 - q.z), 2.);
  } else if (kind == 1.) {
    let wing = abs(signed);
    let taper = pow(max(0., 1. - wing), .51);
    let arc = sin(beat * 2.62 + k - 2.2 * wing);
    q =
      vec3f(
        1.12 * signed,
        .07 * sin(v * PI) + .38 * wing * wing * arc + .039 * cos(PI * signed) * v,
        .89 * (v - .42) * taper - .21 * wing,
      );
    if (part > 0u) {
      q =
        vec3f(
          .014 * cos(a) + .096 * extra * sin(beat * 3. - extra * 4. + k),
          .014 * sin(a) + .045 * extra,
          -.36 - .84 * extra,
        );
    }
  } else {
    let pulse = sin(2.6 * beat + k);
    let radius = .328 * (1. + .14 * pulse) * sin(v * 1.81);
    q =
      vec3f(
        cos(a) * radius,
        .27 * (1. - .18 * pulse) * cos(v * 1.81) + .021 * sin(8. * a) * v,
        sin(a) * radius,
      );
    if (part > 0u) {
      let strand = f32(id / 6u % 16u) * 2. * PI / 16.;
      let wobble = .135 * extra * sin(beat * 1.86 - 5. * extra + strand);
      let width = (corner(id).x - .5) * (.03 - .021 * extra);
      let ring = .318 * (1. + .14 * pulse) - .14 * extra;
      q =
        vec3f(
          cos(strand) * ring + wobble + width,
          -.048 - extra * (.63 + .34 * cos(strand * 5.)),
          sin(strand) * ring - .14 * extra + width,
        );
    }
  }
  p.y = min(p.y, -.02 - scale * select(.17, .36, kind > 0.));
  p = warp(p + scale * (side * q.x + up * q.y + forward * q.z));
  return Flora(clip(p), p, uv, vec3f(kind, r, f32(part)));
}

@fragment
fn marineFS(v: Flora) -> ZonePixel {
  let view = normalize(g.eye.xyz - v.p);
  let n = normalize(cross(dpdx(v.p), dpdy(v.p)) + vec3f(1e-10));
  let edge = 1. - abs(dot(n, view));
  let uv = v.uv;
  let u = uv.x;
  let t = uv.y;
  let hue = g.reef.x + .85 * (v.info.y - .5);
  let tint = pigment(hue);
  let rim = pow(max(.0, edge), 2.);
  var paint = tint;
  var light = vec3f(0.);
  if (v.info.x == 0.) {
    let stripes = smoothstep(.31, .64, cos(22. * t + .36 * cos(6.28 * u)));
    let eye = distance(vec2f(abs(u - .5), t), vec2f(.276, .804));
    paint = mix(tint, pigment(hue + 2.54), stripes * .81) * (.76 + .23 * cos(u * 6.283));
    paint = mix(vec3f(.006), paint, smoothstep(.031, .044, eye));
    light = paint * (.28 + .41 * rim + .17 * stripes) + vec3f(1.) * exp(-abs(eye - .044) * 205.);
  } else if (v.info.x == 1.) {
    let spots = smoothstep(.8, .93, noise(uv * vec2f(48., 24.)));
    let stripes = exp(-abs(t - .85 + .32 * abs(u - .5)) * 26.);
    paint = mix(vec3f(.016, .04, .085), vec3f(.22, .44, .55), .88 * stripes + .88 * spots);
    light = tint * (.09 + .74 * stripes + spots + rim);
  } else {
    let ribs = pow(abs(cos(u * 25.133)), 10.);
    paint = tint * .43;
    light = tint * (.16 + .43 * ribs + .88 * rim + .95 * exp(-abs(t - 1.) * 56.));
  }
  let lit =
    paint * .68 * (skyTint() * .38 + lightColor() * (.19 + .75 * abs(dot(n, g.sun.xyz)) * shadow(v.p)));
  return
    gradeSample(
      vec4f(atmospheric(v.p, lit + light * g.reef.y), 44. + v.info.x),
      Z_PROPS,
      v.p.y,
      1.,
      0.,
      v.pos.xy,
    );
}

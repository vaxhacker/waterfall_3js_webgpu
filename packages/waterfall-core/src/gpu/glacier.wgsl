// Ice crosses triangulated banks and captured meshes. All fields live in
// metres. Interpolate adjacent slices of the shared noise atlas to avoid
// pulling a 2-D photograph into vertical streaks on a sloping shelf.
struct Glacier {
  base: vec3f,
  rough: f32,
  normal: vec3f,
  snow: f32,
}

fn glacialBed() -> bool {
  return bankBed() == 1. && (g.style.x == 3. || g.style.x == 4.);
}

fn iceVolume(p: vec3f) -> vec3f {
  let stride = vec2f(61., 37.);
  let uv = p.xy + stride * floor(p.z);
  let a = textureSampleLevel(grain, linear, uv / 512., 0.).rgb;
  let b = textureSampleLevel(grain, linear, (uv + stride) / 512., 0.).rgb;
  return mix(a, b, smoothstep(0., 1., fract(p.z)));
}

// A thinner seam covers less of the pixel as distance increases. Keep its
// integrated brightness bounded instead of widening it to a solid white line.
fn iceLine(d: f32, halfWidth: f32, spread: f32) -> f32 {
  let width = halfWidth + spread;
  return (1. - smoothstep(0., width, abs(d))) * halfWidth / width;
}

fn glacierSurface(p: vec3f, largeNormal: vec3f, footprint: f32) -> Glacier {
  let axis = normalize(largeNormal);
  let scale = g.style.z / max(.25, g.crystal.x);
  let q = p * scale;
  let pixel = scale * footprint;
  let basin = iceVolume(q * .78 + vec3f(.37, 9.14, 2.85)) - .5;
  let grain3 = iceVolume(q * 3.25 + .84 * basin) - .5;
  let chips = (iceVolume(q * 12.5 + grain3) - .5) * (1. - smoothstep(.013, .072, pixel));
  let relief = (iceVolume(p * 64. * g.style.z) - .5) * (1. - smoothstep(.002, .017, footprint * g.style.z));
  // Bring back the granular texture of exposed, weathered ice. Project
  // a single grayscale relief at the same physical scale on both meshes.
  // The original stone hue and scan UV seams must not tint the material.
  let tileScale = .64 * g.style.z;
  let lod = log2(max(.0001, 2048. * footprint * tileScale));
  var w = axis * axis;
  w /= max(.001, dot(w, vec3f(1.)));
  let tile = p * vec3f(tileScale, -tileScale, tileScale);
  let rock = triplanar(tile, w, 0, lod);
  let highpass = dot(rock, vec3f(.24, .65, .11)) - .31;
  let fleck = g.finishDetail.y * (.14 * chips.z + .2 * relief.z + .84 * highpass);

  // One field forms fracture planes. A slower field compresses layers
  // vertically, so strata continue across the lip and its abutments.
  let compression = dot(q, vec3f(.063, .84, .12)) + .29 * basin.y + .044 * grain3.x;
  let seam = iceLine(fract(compression) - .5, .033, .95 * pixel);
  let fault = basin.x + .18 * grain3.y + .051 * chips.x;
  let fine = iceLine(fault, .012, .68 * pixel);
  let fracture = sat((fine + .44 * seam) * g.crystal.y);
  let milk = sat(.39 + .63 * basin.z + .27 * grain3.z + fleck);
  let bubbles = sat(g.frost.y * (.21 + 1.1 * milk) + .68 * fracture);
  // Crystal depth affects warm wavelengths first. Drip speed and icicle
  // radius are properties of the hanging columns, not of the bank.
  let thickness = .7 - .55 * basin.z - .38 * grain3.z - .17 * axis.y;
  let through = exp(-vec3f(2.44, .95, .41) * g.crystal.z * max(.1, thickness));
  let clear = vec3f(.012, .066, .098) + vec3f(.36, .47, .51) * through;
  let ice = mix(clear, vec3f(.63, .79, .86), bubbles * .81);
  let ledge = axis.y + .31 * basin.z + .3 * grain3.y + .14 * chips.z;
  let snow = unmelted(p) * g.ice.z * smoothstep(.42, .96, ledge + .27 * g.ice.z) * smoothstep(-.02, .28, p.y);
  let detail = clamp(1. + .41 * grain3.x + .23 * basin.y + fleck, .48, 1.58);
  let color = mix(ice, vec3f(.78, .87, .95), snow) * detail;
  let ripple = .31 * grain3 + .23 * chips + .24 * g.finishDetail.y * relief;
  let tangential = ripple - axis * dot(ripple, axis);
  let n = normalize(axis + g.finishDetail.x * tangential * (1. - .55 * snow));
  return Glacier(color, mix(.14 + .21 * bubbles + .18 * fracture, .73, snow), n, snow);
}

// Match the scattered light, glints and environment term on both mesh
// families. Normal-incidence ice reflectance uses n = 1.31.
fn iceLight(albedo: vec3f, n: vec3f, view: vec3f, shade: f32, rough: f32, wet: f32, snow: f32) -> vec3f {
  let mu = sat(dot(view, n));
  let l = sat(dot(n, g.sun.xyz));
  let bounce = skyTint() * g.ambient.x * (.27 + .19 * n.y) + vec3f(.02, .043, .061);
  let scattered = lightColor() * vec3f(.7, .83, .9) * (.08 + .12 * sat(n.y + .24)) * g.ice.w;
  let diffuse = bounce + lightColor() * shade * (.45 * l + .087) + scattered;
  let gloss = lightColor() * ggx(n, view, rough, .018) * shade * .54;
  let ray = reflect(-view, n);
  let reflection = environment(ray, rough) * schlick(.018, mu) * (.22 + .52 * wet) * sat(ray.y + .32);
  return albedo * diffuse + (gloss + reflection) * (1. - .81 * snow);
}

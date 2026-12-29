// The fallback is the 24-layer landscape atlas. Each ready surface has
// two specimen photographs, a GL normal, an ARM map and a height map.
@group(1) @binding(16) var mineralMaps: texture_2d_array<f32>;

struct MineralSkin {
  color: vec3f,
  normal: vec3f,
  rough: f32,
}

fn mineralTile(q: vec3f, w: vec3f, id: i32, lod: f32) -> vec3f {
  let x = textureSampleLevel(mineralMaps, linear, q.zy, id, lod).rgb;
  let y = textureSampleLevel(mineralMaps, linear, q.xz, id, lod).rgb;
  let z = textureSampleLevel(mineralMaps, linear, q.xy, id, lod).rgb;
  if (id != 2) {
    return x * w.x + y * w.y + z * w.z;
  }
  // Restore the three tangent frames before blending their slopes.
  return
    2. * (vec3f(0., x.g - .5, x.r - .5) * w.x
      + vec3f(y.r - .5, 0., .5 - y.g) * w.y
      + vec3f(z.rg - .5, 0.) * w.z);
}

fn mineralPatch(q: vec3f, w: vec3f, id: i32, texels: f32) -> vec3f {
  // Photographs have dissimilar edges. Reflect within the selected patch,
  // keeping the mip footprint off the opposite edge of the repeat sampler.
  let t = 1. - abs(2. * fract(.5 * q) - 1.);
  let edge = min(.49, max(.001, texels * .0015));
  return mineralTile(clamp(t, vec3f(edge), vec3f(1. - edge)), w, id, log2(max(1., texels)));
}

// Lose one photograph in the other as we approach its mirrored edge.
// Ignore the coordinate perpendicular to each projection plane.
fn mineralEdge(q: vec3f, w: vec3f) -> f32 {
  let d = abs(fract(q + .5) - .5);
  let edge = 1. - smoothstep(vec3f(.015), vec3f(.145), d);
  return dot(w, max(edge.yxx, edge.zzy));
}

fn mineralSkin(
  p: vec3f,
  face: vec3f,
  n: vec3f,
  view: vec3f,
  c: vec3f,
  wet: f32,
  footprint: f32,
) -> MineralSkin {
  let bed = i32(bankBed());
  let u = p * g.style.z;
  let field = fbm(u.xy + u.z * vec2f(.61, -.34));
  let salt = fbm(u.zy * 3.4 + u.x * .7);
  let damp = sat(wet);
  let depth = g.finishDetail.x;
  // These are display scales, independent of the surveyed relief spans.
  // Grains merge at a distance while the larger nodules remain visible.
  var span = .68;
  var color = vec3f(.56, .51, .438);
  var rough = .68;
  if (bed == 23) {
    span = .47;
    color = vec3f(.39, .31, .27);
    rough = .53;
  }
  if (bed == 24) {
    span = .64;
    color = vec3f(.047, .231, .134);
    rough = .38;
  }
  if (bed == 25) {
    span = .82;
    color = vec3f(.37, .436, .55);
    rough = .32;
  }
  if (bed == 26) {
    span = .26;
    color = vec3f(.47, .365, .25);
    rough = .84;
  }
  var normal = n;
  var cavity = 1.;
  var relief = .5;
  if (textureNumLayers(mineralMaps) == 5u) {
    var survey = select(select(2., 2.55, bed == 23), 1.5, bed == 22);
    // Compress the 30 m aerial survey so several full ripples fit a bank.
    if (bed == 26) {
      survey = 6.;
    }
    let px = max(.00001, footprint * g.style.z);
    let texels = px * f32(textureDimensions(mineralMaps).x);
    let lod = log2(max(1., texels / survey));
    let axis = face * face;
    let w = axis * axis / max(.0001, dot(axis, axis));
    let flip = vec3f(1., -1., 1.);
    let q = u * flip;
    relief = mineralTile(q / survey, w, 4, lod).r;
    let shift = (view - face * dot(view, face)) * flip;
    let at = q + shift * (relief - .5) * .024 * depth * (1. - smoothstep(2., 6., lod));
    let arm = mineralTile(at / survey, w, 3, lod);
    let bump = mineralTile(at / survey, w, 2, lod);
    // Rotate the granite grain half a turn about (1, 1, 1). Use all three
    // projections across facets so a new face cannot cut the grain in two.
    // The relief and its shadows still follow the surface normal.
    let granite = bed == 23;
    let grain = select(at, (2. / 3.) * (q.x + q.y + q.z) - q, granite);
    let weights = select(w, vec3f(1. / 3.), granite);
    // Two independent scales and a warped coordinate field break up the mirror lines.
    let warp = vec3f(noise(u.yz * 1.51), noise(u.zx * 1.19), noise(u.xy * 1.33)) - .5;
    let a = grain / span + .29 * warp;
    let b = (grain.zxy * vec3f(.84, 1.21, .74)) / span + vec3f(.38, .76, .17) - .23 * warp;
    // Use the seamless sand albedo in register with the ripple relief.
    var first: vec3f;
    if (bed == 26) {
      first = mineralTile(at / survey, w, 0, lod);
    } else {
      first = mineralPatch(a, weights, 0, texels / span);
    }
    let second = mineralPatch(b, weights.zxy, 1, texels / span);
    let mask = field + select(.5 * (relief - .5), 0., granite) + .38 * (salt - .5);
    let boundary = mineralEdge(b, weights.zxy);
    let seam = mineralEdge(a, weights) - boundary;
    let raw = smoothstep(.39, .62, mask + .32 * seam);
    var photo: vec3f;
    if (granite) {
      // Match the mean RGB of the Milford and pink granite crops before
      // blending. Otherwise the mirrored borders trace a pale grid.
      let milford = first / vec3f(.540, .516, .503);
      let pink = second / vec3f(.489, .387, .335);
      // Recover mica contrast lost to averaging three projections.
      photo = vec3f(.53, .417, .405) * (1. + 1.55 * (mix(milford, pink, raw) - 1.));
    } else if (bed == 26) {
      // Fine grains break up the broad ripple field near the lens.
      let grains = (second.g - .75) * (1. - .68 * boundary);
      photo = first * vec3f(1.21, 1.13, 1.01) + grains * .68;
    } else {
      photo = mix(first, second, raw);
    }
    // The JPEGs are encoded for display. Lighting operates in linear RGB.
    color = pow(clamp(photo, vec3f(0.), vec3f(1.)), vec3f(2.2));
    let value = dot(color, vec3f(.21, .72, .07));
    var gain = .71;
    if (bed == 22) {
      // Recessed pores interrupt the calcite crust. Water follows narrow
      // vertical runs that cross the otherwise horizontal mineral deposits.
      let pits = 1. - smoothstep(.09, .43, value);
      let run = fbm(vec2f((u.x + .7 * u.z) * 6. + field, u.y * .69));
      color *= vec3f(1., .976, .921) * (1. - .22 * pits) * (1. - .32 * damp * smoothstep(.47, .75, run));
      rough += .16 * pits;
    } else if (bed == 23) {
      // Mica catches the light differently from the quartz.
      rough -= .16 * (1. - smoothstep(.023, .11, value));
    } else if (bed == 26) {
      // Water pools in the low parts of the ripples first.
      let low = sat(damp * (1.55 - relief));
      color *= 1. - .31 * low;
      rough -= .21 * low;
      gain = .94;
    } else {
      // Lower the sheen on the uncut material and expose some neutral
      // matrix where the veins peter out. No repeated synthetic bands.
      let matrix = select(vec3f(.20, .18, .152), vec3f(.081, .071, .055), bed == 24);
      let host = smoothstep(.65, .84, mask);
      color = mix(color, matrix, host);
      rough = mix(rough + .15 * raw, .69, host);
      gain = mix(.22, .57, raw);
    }
    let slope = bump - n * dot(bump, n);
    normal = normalize(n + gain * depth * (1. - smoothstep(3., 7., lod)) * slope);
    cavity = mix(.28, 1., arm.r);
    rough += .42 * (arm.g - .65);
  } else {
    color = mix(color, c, .22);
  }
  let detail = clamp(1. + .47 * (relief - .5) + .24 * (salt - .5) + .19 * (field - .5), .52, 1.35);
  let skin = color * detail * cavity * (1. - .31 * damp);
  let gloss = select(.137, .27 + .13 * relief, bed == 26);
  let finish = mix(clamp(rough, .18, .97), gloss, damp);
  return MineralSkin(skin, normal, clamp(finish + g.finish.w, .06, 1.));
}

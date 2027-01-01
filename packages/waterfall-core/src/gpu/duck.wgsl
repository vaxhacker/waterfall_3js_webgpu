// All five molded sections share the normal 576-cell solid instance.
// This keeps the duck, its mirror image and its reflection probe in sync.
fn rubberDuckVS(id: u32, center: vec4f, yaw: mat3x3f, pitch: f32, divisions: u32, speed: f32) -> Solid {
  let tile = divisions * divisions;
  let cell = id / 6u / tile;
  let local = id / 6u % tile;
  let sub = (vec2f(f32(local % divisions), f32(local / divisions)) + corner(id)) / f32(divisions);
  var size = vec2u(18u, 12u);
  var start = 0u;
  var part = 0.;
  if (cell >= 216u) {
    size = vec2u(18u, 10u);
    start = 216u;
    part = 1.;
  }
  if (cell >= 396u) {
    size = vec2u(12u, 6u);
    start = 396u;
    part = 2.;
  }
  if (cell >= 468u) {
    size = vec2u(9u, 6u);
    start = 468u;
    part = 3.;
  }
  if (cell >= 522u) {
    start = 522u;
    part = 4.;
  }
  let index = cell - start;
  let st = (vec2f(vec2u(index % size.x, index / size.x)) + sub) / vec2f(size);
  let lat = st.y * PI;
  let lon = st.x * 2. * PI;
  let sphere = vec3f(sin(lat) * sin(lon), cos(lat), sin(lat) * cos(lon));
  // Flatten the belly a little and sweep the stern into a raised tail.
  var pos = sphere * vec3f(.69, .5, .9);
  var n = sphere / vec3f(.69, .5, .9);
  if (part == 0.) {
    let tail = sat((-pos.z - .38) / .52);
    let lift = tail * tail * tail;
    let pinch = 1. - .58 * lift;
    let d = -3. * tail * tail / .52;
    n.x /= pinch;
    n.z -= d * (n.y * .32 - .58 * pos.x * n.x);
    pos.x *= pinch;
    pos.y += .32 * lift;
  } else if (part == 1.) {
    pos = vec3f(0., .619, .344) + sphere * vec3f(.535, .53, .519);
    n = sphere / vec3f(.535, .53, .519);
  } else if (part == 2.) {
    pos = vec3f(0., .514, .873) + sphere * vec3f(.31, .116, .238);
    n = sphere / vec3f(.31, .116, .238);
    n.x -= n.y * 1.1 * pos.x;
    n.z -= n.y * .12;
    pos.y += .55 * pos.x * pos.x + .12 * (pos.z - .873);
  } else {
    let side = select(-1., 1., part == 4.);
    let wing = vec3f(.187, .227, .497);
    pos = sphere * wing;
    n = sphere / wing;
    n.z += n.y * .22 - n.x * side * .18;
    pos.y += .049 - .22 * pos.z;
    pos.x += side * (.537 + .18 * pos.z);
    pos.z -= .142;
  }
  let c = cos(pitch);
  let s = sin(pitch);
  let turn = yaw * mat3x3f(vec3f(1., 0., 0.), vec3f(0., c, -s), vec3f(0., s, c));
  let p = warp(center.xyz + turn * pos * center.w);
  return Solid(clip(p), p, normalize(turn * n), pos, 13., vec3f(part, 0., 0.), speed);
}

fn duckColor(v: Solid, view: vec3f, px: f32) -> vec3f {
  let q = v.local;
  let part = v.stoneTint.x;
  let n = normalize(v.n);
  var base = vec3f(1., .61, .008);
  var rough = .29;
  var ao = 1.;
  let aa = clamp(px * .35, .002, .055);
  if (part == 0.) {
    ao = .62 + .38 * smoothstep(.50, .74, length(q - vec3f(0., .619, .344)));
    ao *=
      .68 + .32 * smoothstep(
        .81,
        1.26,
        length((q - vec3f(sign(q.x) * .537, .049, -.142)) / vec3f(.187, .227, .497)),
      );
  } else if (part == 1.) {
    ao = .64 + .36 * smoothstep(.20, .446, q.y);
    let eye = vec2f(abs(q.x) - .364, q.y - .718);
    let iris = 1. - smoothstep(.063 - aa, .063 + aa, length(eye * vec2f(1.35, 1.)) + .8 * max(0., .52 - q.z));
    let glint = 1. - smoothstep(.014 - aa * .48, .014 + aa * .48, length(eye - vec2f(-.012, .023)));
    base = mix(base, vec3f(.004, .003, .002) + glint * vec3f(1.5), iris);
    rough = mix(rough, .13, iris);
    let blush = max(0., 1. - length((eye - vec2f(.066, -.111)) * vec2f(10., 15.)));
    base = mix(base, vec3f(1., .19, .042), .45 * blush * blush);
  } else if (part == 2.) {
    let smile = q.y - .49 - .55 * q.x * q.x - .12 * (q.z - .873);
    let holes = length(vec2f(abs(q.x) - .09, (q.z - .97) * .60));
    let gap = 1. - smoothstep(.008 - aa, .016 + aa, abs(smile));
    let nostril = (1. - smoothstep(.009 - aa, .015 + aa, holes)) * smoothstep(.56, .61, q.y);
    base = mix(vec3f(1., .137, .009), vec3f(.23, .018, .005), max(gap, nostril));
    rough = .23;
  } else {
    let curve = q.y + .22 * q.z + .52 * (q.z + .22) * (q.z + .22);
    let feathers = min(abs(curve - .064), abs(curve - .142));
    let groove = (1. - smoothstep(.003, .014 + aa, feathers)) * (1. - smoothstep(-.16, .15, q.z));
    base = mix(vec3f(1., .53, .005), vec3f(.82, .32, .012), groove);
  }
  let l = shadow(v.p + n * .008);
  let spec = ggx(n, view, rough, .042);
  let reflected = environment(reflect(-view, n), rough);
  let fill = skyTint() * (.35 + .19 * n.y) + vec3f(.095, .075, .048);
  let lit = base * ao * (fill + lightColor() * sat(dot(n, g.sun.xyz)) * .325 * l);
  return
    lit
      + lightColor() * spec * .65 * l
      + reflected * schlick(.034, sat(dot(n, view)))
      + fireLight(v.p, n, view, base, rough);
}

// Each piece spends twelve rings, with 6, 8 or 12 sides per ring. The
// collision radius is the half-length and the long axis runs along X.
// The fork uses three shorter stems in the same space.
fn debrisVS(id: u32, b: Body, rot: mat3x3f) -> Solid {
  let kind = b.info.x;
  let sides = u32(b.info.z);
  let quad = id / 6u;
  let row = quad / sides;
  let end = corner(id);
  let turn = 2. * PI * (f32(quad % sides) + end.x) / f32(sides);
  let radial = vec3f(0., cos(turn), sin(turn));
  let t = (f32(row) + end.y) / 12.;
  let x = t * 2. - 1.;
  var local = vec3f(0.);
  var n = radial;
  if (kind == 15.) {
    let stem = row / 4u;
    let along = (f32(row % 4u) + end.y) / 4.;
    let fork = select(-1., 1., stem == 2u);
    let start = select(vec3f(-1., 0., 0.), vec3f(-.28 + .32 * fork, 0., 0.), stem > 0u);
    let axis = select(vec3f(1.94, 0., 0.), vec3f(.59, .055, .51 * fork), stem > 0u);
    let side = normalize(vec3f(-axis.z, 0., axis.x));
    let around = side * radial.z + vec3f(0., radial.y, 0.);
    let r = select(.12, .062, stem > 0u) * (1. - .7 * along);
    local = start + along * axis + around * r * select(1., 0., along == 0. || along == 1.);
    n = around;
  } else if (kind == 16.) {
    let edge = sin(t * PI);
    let width = edge * (.53 - .19 * x);
    let curl = .053 * x * x - .026 * abs(radial.z) * edge;
    local = vec3f(x, .046 * edge * radial.y + curl, width * radial.z);
    n = normalize(vec3f(-.12 * x * radial.y - .07 * cos(t * PI), radial.y, .12 * radial.z));
  } else if (kind == 18.) {
    // A discarded bottle lying on its side, with a waist, neck and screw cap.
    let shape =
      array<vec2f, 13>(
        vec2f(-.96, 0.),
        vec2f(-1., .27),
        vec2f(-.92, .33),
        vec2f(-.76, .33),
        vec2f(-.66, .30),
        vec2f(.18, .30),
        vec2f(.28, .33),
        vec2f(.43, .32),
        vec2f(.66, .13),
        vec2f(.78, .13),
        vec2f(.78, .16),
        vec2f(1., .16),
        vec2f(1., 0.),
      );
    let delta = shape[row + 1u] - shape[row];
    let section = shape[row] + end.y * delta;
    local = vec3f(section.x, radial.yz * section.y);
    n = normalize(radial * delta.x - vec3f(delta.y, 0., 0.));
  } else {
    let worn = kind == 17.;
    let axial = clamp(x * 1.2, -1., 1.);
    let curl = select(.018 * sin(4. * axial), .19 * sin(3.4 * axial), worn);
    let bark = 1. + .069 * sin(5. * turn + axial * 2.);
    let r = select(.27, .19 * (1. - .27 * axial), worn) * bark;
    let tip = select(0., .067 * sin(3. * turn), worn);
    local = vec3f(axial * (1. - abs(tip)), 0., curl) + radial * r * select(1., 0., t == 0. || t == 1.);
    n = select(radial, vec3f(sign(axial), 0., 0.), row == 0u || row == 11u);
  }
  let world = warp(b.p.xyz + rot * local * b.p.w);
  return Solid(clip(world), world, rot * n, local, kind, vec3f(hash(b.p.w * 145.), 0., 0.), length(b.v.xyz));
}

fn debrisColor(v: Solid, grainAmount: f32, pixel: f32) -> vec3f {
  let q = v.local;
  if (v.kind == 16.) {
    let blade = mix(vec3f(.22, .32, .035), vec3f(.85, .265, .027), v.stoneTint.x);
    let rib = abs(fract((q.x - abs(q.z) * .9) * 5.) - .5);
    let vein = 1. - smoothstep(.007, .025 + pixel, min(abs(q.z), .24 * rib));
    return blade * (.68 + .45 * grainAmount) + vec3f(.28, .19, .044) * vein;
  }
  if (v.kind == 18.) {
    let wrap = select(vec3f(.926, .77, .45), vec3f(.012, .24, .38), abs(q.x + .23) < .24);
    let plastic = select(vec3f(.13, .48, .35), wrap, abs(q.x + .23) < .38);
    return select(plastic, vec3f(.94, .08, .025), q.x >= .78);
  }
  let pale = v.kind == 17.;
  let color = select(vec3f(.224, .082, .022), vec3f(.49, .326, .179), pale);
  let bark = fbm(vec2f(q.x * 2.4, (q.y + .6 * q.z) * 35.));
  let cut = vec3f(.69, .369, .14) * (.87 + .13 * sin(135. * length(q.yz) + grainAmount));
  return select(color * (.34 + bark + .35 * grainAmount), cut, abs(q.x) > .995 && !pale && v.kind == 14.);
}

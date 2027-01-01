// A fall in deep winter: icicles that join around the water, the cone of
// frozen spray under it and the snow over the pool. ice-shape.ts decides what
// hangs where and how far it has grown. Lengths are in metres.
struct IceFrame {
  cone: vec4f, // center xz, height, radius
  crest: vec4f, // direction of the lip over the cone, half its length, open top
  pool: vec4f, // share frozen over, half width of the open water, level, age
  hole: vec4f, // center xz, radius, snow
  skin: vec4f, // thaw, stain, spare, drip rate
  mesh: vec4f, // sides and rings of an icicle, cells across the ground
  shell: vec4f, // way around the column, pillars, corners around and down
  state: vec4f, // left after melting, how far the brow on the lip has come
  path: array<vec4f, 26>, // two for each of 13 rows of the falls
  pillars: array<vec4f, 38>, // place around, reach, half width, thickness
}

@group(1) @binding(0) var<uniform> ice: IceFrame;

struct IcicleShape {
  @location(3) root: vec4f, // xyz, length
  @location(4) hang: vec4f, // drift xz, bend, radius
  @location(5) form: vec4f, // width over depth, turn, seed, thinness
  @location(6) more: vec4f, // growth, 1 for a falling drop, 2 hangs from the frozen ground, how far the drop is from its pace times the time of the scene
}

struct Icicle {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) uv: vec3f, // around and along in metres, radius
  @location(3) @interpolate(flat) look: vec4f, // seed, thinness, growth, length
  @location(4) @interpolate(flat) out: vec2f, // away from the water
}

fn icicleRadius(s: IcicleShape, u: f32, a: f32) -> f32 {
  let y = u * s.root.w;
  let seed = s.form.z;
  // Long parallel sides, then a tip. The root swells where it is frozen on.
  let taper = pow(max(0., 1. - pow(u, 1.7)), .62);
  let foot = 1. + .35 * exp(-y * 5.);
  // It is round where it begins, so no root looks sawn off.
  let cap = sqrt(sat(.02 + y / (1.3 * s.hang.w)));
  // Water that ran down it froze in knots and shoulders.
  let knots =
    .36 * (noise(vec2f(seed * 7.3, y * 2.3)) - .5) + .24 * (noise(vec2f(seed * 3.1 + 40., y * 5.1)) - .5);
  // Several strands grown together, never a turned rod.
  let ribs = .17 * sin(2. * a + seed * 3. + .7 * y) + .15 * sin(3. * a + seed + 1.3 * sin(y * 1.3 + seed));
  return s.hang.w * max(.12, taper) * foot * cap * (1. + knots) * (1. + ribs);
}

fn icicleAxis(s: IcicleShape, u: f32) -> vec3f {
  let curve = pow(max(u, .0001), s.hang.z);
  let y = u * s.root.w;
  let sway = .35 * s.hang.w * vec2f(sin(y * 2.1 + s.form.z), cos(y * 1.7 + s.form.z * 1.7)) * u;
  return s.root.xyz + vec3f(s.hang.x * curve + sway.x, -y, s.hang.y * curve + sway.y);
}

fn iciclePoint(s: IcicleShape, u: f32, a: f32) -> vec3f {
  let along = vec2f(cos(s.form.y), sin(s.form.y));
  let out = vec2f(along.y, -along.x);
  let r = icicleRadius(s, u, a);
  let q = along * cos(a) * r * s.form.x + out * sin(a) * r;
  return icicleAxis(s, u) + vec3f(q.x, 0., q.y);
}

struct IciclePlace {
  p: vec3f,
  n: vec3f,
  u: f32,
  a: f32,
  r: f32,
}

// A drop hangs on the tip until it is heavy enough, then it falls freely.
fn dropPlace(id: u32, s: IcicleShape) -> IciclePlace {
  let sides = u32(ice.mesh.x);
  let u = select(f32((id - 2u) / sides) + .5, select(0., ice.mesh.y, id == 1u), id < 2u) / ice.mesh.y;
  let a = 2. * PI * f32((id - 2u) % sides) / ice.mesh.x;
  let rate = ice.skin.w * mix(.35, 1.6, ice.skin.x);
  let hang = (1. + 2.5 * fract(s.form.z * 7.31)) / max(.05, rate);
  let fall = sqrt(2. * s.root.w / 9.81);
  let t = fract(clockRounds(weightSeconds(s.form.z), hang + fall) + s.more.w) * (hang + fall);
  let since = max(0., t - hang);
  let r = s.hang.w * select(0., smoothstep(0., .8 * hang, t), rate > 0.);
  let n = vec3f(cos(a) * sin(PI * u), cos(PI * u), sin(a) * sin(PI * u));
  let long = 1. + min(7., since * 1.6 * weightPace());
  let y = -4.905 * since * since;
  return IciclePlace(s.root.xyz + vec3f(0., y, 0.) + r * n * vec3f(1., long, 1.), n, u, a, r);
}

fn iciclePlace(id: u32, at: IcicleShape) -> IciclePlace {
  var s = at;
  s.root.w *= ice.state.x;
  s.hang.w *= ice.state.x;
  if (at.more.y > 0.) {
    return dropPlace(id, s);
  }
  if (s.more.z == 2.) {
    let rim = holeRim(s.root.xz - ice.hole.xy);
    s.root = vec4f(rim.x, frozenGround(rim + normalize(rim - ice.hole.xy) * .05).y - .03, rim.y, s.root.w);
  }
  let sides = u32(ice.mesh.x);
  let rings = u32(ice.mesh.y);
  if (id < 2u) {
    let u = f32(id);
    let tip = icicleAxis(s, u) - vec3f(0., select(-.3, 1., id == 1u) * s.hang.w * .12, 0.);
    return IciclePlace(tip, vec3f(0., select(1., -1., id == 1u), 0.), u, 0., 0.);
  }
  let ring = (id - 2u) / sides;
  let u = (f32(ring) + .02) / (f32(rings) - .96);
  let a = 2. * PI * f32((id - 2u) % sides) / f32(sides);
  let p = iciclePoint(s, u, a);
  let e = .012 / max(.05, s.root.w);
  let da = iciclePoint(s, u, a + .12) - p;
  let dy = iciclePoint(s, u + e, a) - p;
  let n = normalize(cross(da, dy) + vec3f(1e-9));
  return IciclePlace(p, n, u, a, icicleRadius(s, u, a));
}

@vertex
fn icicleVS(@builtin(vertex_index) id: u32, s: IcicleShape) -> Icicle {
  let v = iciclePlace(id, s);
  let along = vec2f(cos(s.form.y), sin(s.form.y));
  let p = warp(v.p);
  return
    Icicle(
      clip(p),
      p,
      v.n,
      vec3f(v.a * s.hang.w * s.form.x, v.u * s.root.w, v.r),
      vec4f(s.form.z, s.form.w, s.more.x, s.root.w),
      vec2f(along.y, -along.x),
    );
}

@vertex
fn icicleSun(@builtin(vertex_index) id: u32, s: IcicleShape) -> @builtin(position) vec4f {
  if (s.more.y > 0.) {
    return vec4f(2., 2., 2., 1.);
  }
  return g.light * vec4f(warp(iciclePlace(id, s).p), 1.);
}

// What a metre of ice takes out of the light: clear ice turns blue, and what
// the stream carries turns it to straw and tea.
fn iceTint(path: f32) -> vec3f {
  let clear = vec3f(.12, .03, .01) * g.crystal.z;
  let brown = vec3f(.15, 1.5, 3.6) * ice.skin.y;
  return exp(-(clear + brown) * path);
}

// The water that still falls inside. It speeds up as it goes down, and it is
// darker than the ice around it.
fn innerWater(x: f32, y: f32) -> f32 {
  let t = sqrt(sat((BRINK_Y - y) / BRINK_Y));
  let run = clockPaced(fallFlight(t), 5.2);
  return
    .62 * noise(vec2f(x * 9., clockCells(run, 1.4, 0.))) + .38 * noise(
      vec2f(x * 23. + 3., clockCells(run, 3.7, 0.)),
    );
}

const BRINK_Y = 6.48;

// Height of the strands, 0 to 1. Each width fades out before it would shimmer.
fn iceStrands(s: vec2f, pixel: f32) -> f32 {
  let bend = .018 * sin(s.y * 2.7 + s.x * 5.);
  let x = s.x + bend;
  let fades = 1. - smoothstep(vec3f(.02, .009, .0035), vec3f(.07, .03, .012), vec3f(pixel));
  return
    .5
      + .5 * (noise(vec2f(x * 17., s.y * .9)) - .5) * fades.x
      + .32 * (noise(vec2f(x * 43., s.y * 1.9)) - .5) * fades.y
      + .18 * (noise(vec2f(x * 107., s.y * 4.3)) - .5) * fades.z;
}

// One surface for the column and for single icicles.
struct IceSkin {
  p: vec3f,
  n: vec3f,
  side: vec3f, // level, along the surface
  st: vec2f, // metres along the surface, level and down
  thick: f32, // metres of ice behind the point
  thin: f32, // 0 white, 1 a clear pane before the water
  shade: f32, // open to the sky
  amber: f32, // how much of what the stream carries has gathered here
  rime: f32, // snow that holds here beside what lies on top
  flutes: f32, // depth of the strands
}

fn iceSkin(k: IceSkin, pixel: f32) -> vec3f {
  let p = k.p;
  let view = normalize(scenePoint(g.eye.xyz) - p);
  let s = k.st;
  let fine = 1. - smoothstep(.006, .05, pixel);
  // Strands of every width run down the ice, bubbles hang between them.
  let e = .009;
  let strand = iceStrands(s, pixel);
  let across = (iceStrands(s + vec2f(e, 0.), pixel) - iceStrands(s - vec2f(e, 0.), pixel)) / (2. * e);
  let cloud = fbm(vec2f(s.x * 9., s.y * 2.3) / max(.25, g.crystal.x));
  let bead = noise(vec2f(s.x * 71., s.y * 64.));
  let ring = noise(vec2f(s.x * 13., s.y * 41. + .6)) - noise(vec2f(s.x * 13., s.y * 41. - .6));
  let n = normalize(k.n + k.side * clamp(across * k.flutes, -1.1, 1.1) - vec3f(0., fine * ring * .05, 0.));
  let mu = sat(dot(n, view));

  // White where air was caught, clear at thin places.
  let air =
    sat(
      (.42 + 1.5 * (cloud - .42) + .8 * (strand - .5))
        * mix(1.35, .35, k.thin)
        * mix(.6, 1.25, g.frost.y) + .3 * (1. - k.thin),
    );
  let l = shadow(p + k.n * .03);
  let sun = lightColor() * l;
  let ndl = dot(n, g.sun.xyz);
  let shade = k.shade * mix(.5, 1.12, smoothstep(.32, .6, strand));
  // The milky outside hides the depth. Folds and thick places show it.
  let path = k.thick * mix(3.2, .6, air);
  let tint =
    iceTint(path * .8 + k.amber) * exp(
      -vec3f(.8, .24, .05)
        * g.crystal.z
        * min(1., path * path)
        * (1. - smoothstep(.05, .35, k.amber))
        * (1. - air),
    );
  let through = pow(sat(dot(-view, g.sun.xyz) * .5 + .5), 4.);
  let sky = skyOn(n) * shade;
  // Thin ice is gray-blue, thick ice white to cream.
  let white =
    mix(
      vec3f(.96, .965, .95),
      vec3f(.56, .7, .79),
      (1. - smoothstep(.05, .24, k.thick)) * (1. - smoothstep(.1, .4, k.amber)) * mix(1., .45, air),
    );
  let scattered =
    white
      * tint
      * (sky + sun * (.30 * sat(.35 + .65 * ndl) * mix(.75, 1., shade) + .17 * through * (1. - .6 * air)));
  // Through clear ice stands the dark behind it, with water running down.
  let water = innerWater(p.x + .4 * p.z, p.y);
  let behind =
    mix(
      vec3f(.012, .017, .018),
      vec3f(.2, .22, .21) * (sky * 1.7 + sun * .1),
      smoothstep(.45, .85, water),
    ) * tint;
  var color = mix(scattered, behind, sat((1. - air) * mix(.35, 1., k.thin) * g.ice.w));
  let wet = mix(.35, 1., ice.skin.x) * (.55 + .45 * k.thin);
  let rough = mix(.5, .16, wet) + .16 * air;
  color +=
    environment(reflect(-view, n), rough) * schlick(.018, mu) * mix(.35, 1., shade) * mix(.8, .45, air);
  color += sun * ggx(n, view, rough, .018) * (.35 + .65 * wet) * (.4 + .6 * bead);
  // Snow and rime lie on shoulders and on the upper side of every knot.
  let rime = ice.hole.w * smoothstep(.12, .62, n.y + .35 * (cloud - .5) + k.rime) * (1. - .8 * ice.skin.x);
  let snow = vec3f(.86, .9, .94) * (skyOn(n) * mix(.5, 1., sat(shade)) + sun * .34 * sat(.2 + .8 * ndl));
  color = mix(color, snow, rime);
  let base = white * tint;
  return color + rig(p, n, view, base, rough) + strike(p, n, view, base) + fireLight(p, n, view, base, rough);
}

@fragment
fn icicleFS(v: Icicle) -> ZonePixel {
  let dx = dpdx(v.p);
  let dy = dpdy(v.p);
  let pixel = max(length(dx), length(dy)) * g.sampling.x;
  if (g.detail.z > 0. && v.p.y < poolStage()) {
    discard;
  }
  let seed = v.look.x;
  let n = normalize(v.n);
  let mu = sat(dot(n, normalize(scenePoint(g.eye.xyz) - v.p)));
  let bands = smoothstep(.35, .75, noise(vec2f(v.p.x * 3.1 + v.p.z * 2.3, v.p.y * .42 + seed * .05)));
  let shade = mix(.4, 1., smoothstep(-.8, .6, dot(n.xz, v.out)));
  let color =
    iceSkin(
      IceSkin(
        v.p,
        n,
        normalize(vec3f(-n.z, 0., n.x) + vec3f(1e-6)),
        vec2f(v.uv.x + seed * 3.7, v.uv.y + seed * 1.3),
        2. * max(.012, v.uv.z) * mix(.35, 1., mu),
        v.look.y,
        shade,
        (.05 + .5 * bands) * (.4 + .6 * v.look.z),
        .25 * exp(-v.uv.y * 3.),
        .05,
      ),
      pixel,
    );
  return gradeSample(vec4f(atmospheric(v.p, color), 1.), Z_SHEET, v.p.y, 1., 0., v.pos.xy);
}

// The column: one shell of ice around the falls. Its pillars overlap, so they
// melt into each other with folds between, and each ends in a point of its own.
fn meltMax(a: f32, b: f32, k: f32) -> f32 {
  let h = max(0., k - abs(a - b)) / k;
  return max(a, b) + .25 * h * h * k;
}

struct Shell {
  p: vec3f,
  thick: f32,
  crest: f32,
  down: f32,
  foot: f32,
}

fn aroundPillar(s: f32, k: u32) -> f32 {
  let d = s - ice.pillars[k].x;
  return (d - ice.shell.x * round(d / ice.shell.x)) / ice.pillars[k].z;
}

fn shellAt(s: f32, v: f32, inner: bool) -> Shell {
  let count = u32(ice.shell.y);
  // Even where no pillar hangs yet, a brow of ice sits on the lip.
  // It comes from both edges of the stream and closes over the middle last.
  let turn = fract(s / ice.shell.x + .81);
  let edge = abs(cos(PI * select(1. + (turn - .62) / .38, turn / .62, turn < .62)));
  let brow = sat(2. * ice.state.y - 1. + edge);
  var reach = (.05 + .1 * noise(vec2f(s * 3.1, 4.))) * brow;
  for (var k = 0u; k < count; k++) {
    let d = abs(aroundPillar(s, k));
    if (d < 1.) {
      reach = meltMax(reach, ice.pillars[k].y * (1. - pow(d, 1.7)), .12);
    }
  }
  // The lower edge is a fringe of long points.
  let point = noise(vec2f(s * 7.1, 2.));
  let small = noise(vec2f(s * 19., 6.));
  reach += min(.95, .6 * reach) * (1.25 * point * point + .6 * small * small - .42);
  // The first rows lie on the frozen stream behind the lip. "on" is measured
  // along the ice, below 0 upstream of the lip.
  let bed = .2 * brow + 2.6 * g.lavaFire.w;
  let w = sat((v - .2) / .8);
  let on = select(w * reach, (v / .2 - 1.) * bed, v < .2);
  let y = max(0., on);
  let tail = sqrt(sat((on + bed) / (.35 * bed)));
  // A curtain spans the folds.
  var thick = (.028 + .012 * sin(s * 31. + 2. * sin(y * 1.3))) * sqrt(max(0., 1. - w * w * w * w));
  var crest = 0.;
  for (var k = 0u; k < count; k++) {
    let d = aroundPillar(s + .09 * (noise(vec2f(f32(k) * 7.7, y * 1.1)) - .5), k);
    let q = 1. - d * d;
    if (q <= 0.) {
      continue;
    }
    let end = min(reach, ice.pillars[k].y * (1. - pow(abs(d), 1.7)) * 1.25);
    let u = y / max(.01, end);
    if (u >= 1.) {
      continue;
    }
    let here = ice.pillars[k].w * sqrt(q) * sqrt(1. - u * u * u);
    crest = max(crest, q * smoothstep(0., .1, here));
    thick = meltMax(thick, here, .045);
  }
  // Shoulders and knots, where water ran over older ice and froze.
  let knots = iceKnobs(vec2f(s * 2.3, y * 1.7 + .4 * noise(vec2f(s * 1.7, y))));
  thick *= .55 + .5 * noise(vec2f(s * 1.9 + 3., on * 1.6)) + .3 * knots;
  // Winter comes in spells. Each one hung a new skirt over the last.
  // No two pillars got theirs at the same height.
  let spell =
    y * 1.15
      + 2.9 * noise(vec2f(s * 1.7, 3.))
      + 1.1 * noise(vec2f(s * 5.3, 11.))
      + 1.5 * noise(vec2f(s * 11., y * .5))
      + .6 * noise(vec2f(s * 27., 2.));
  let skirt = fract(spell);
  thick +=
    thick
      / (thick + .05)
      * (.02 + .1 * noise(vec2f(s * 2.1, floor(spell) * 5.3)))
      * smoothstep(0., .8, skirt)
      * (1. - smoothstep(.86, 1., skirt));
  // Curtains: every strand of water left a rib of its own.
  thick +=
    thick
      / (thick + .04)
      * (.085 * (noise(vec2f(s * 10., y * .45)) - .35) + .035 * (noise(vec2f(s * 25., y * .8)) - .35))
      * smoothstep(-.35, .4, on);
  thick = max(.004, thick) * tail * brow;

  // Around the falls: broad in front, close to the rock behind.
  // No strand hangs quite straight, and no gap has a straight edge.
  let sway = .13 * (noise(vec2f(s * 2.1, on * 1.3 + 5.)) - .5) + .05 * (noise(vec2f(s * 6.3, on * 4.1)) - .5);
  let f = fract((s + sway * smoothstep(.1, .8, on)) / ice.shell.x + .81);
  let a = PI * select(1. + (f - .62) / .38, f / .62, f < .62);
  let c = vec2f(-cos(a), sin(a));
  let h = y / BRINK_Y;
  let at = sqrt(sat(h)) * 12.;
  let row = min(u32(at), 11u);
  let ends = mix(ice.path[2u * row], ice.path[2u * row + 2u], at - f32(row));
  let middle = mix(ice.path[2u * row + 1u].x, ice.path[2u * row + 3u].x, at - f32(row));
  let x = .5 * sign(c.x) * pow(abs(c.x), .75);
  let deep =
    tail * brow * select(.1 + .1 * smoothstep(0., .2, h), .14 + .3 * smoothstep(.01, .2, h), c.y > 0.);
  let wide = ends.z - ends.x;
  var p =
    vec3f(
      mix(ends.x, ends.z, x + .5),
      0.,
      mix(ends.y, ends.w, x + .5) + (middle - .5 * (ends.y + ends.w)) * (1. - 4. * x * x),
    );
  // What faces the viewer below the lip faces the sky above it.
  let roll = 1. - smoothstep(-.25, .75, on);
  let out = normalize(vec3f(0., roll, 1. - roll));
  let lump = noise(vec2f(s * 1.25, 8. + .6 * on)) - .5;
  p += out * deep * sign(c.y) * pow(abs(c.y), .75);
  p.y = p.y + BRINK_Y - y + roll * (.16 * lump + .05 * max(0., -on));
  p.z += min(0., on);
  // Upstream it fills the bed from side to side, unevenly.
  // Ice that only just began hangs straight down from where it is.
  let filled = mix(smoothstep(0., 1.2, reach), 1., sat(3. * g.lavaFire.w));
  p.x += c.x * wide * roll * brow * filled * (.12 + .3 * noise(vec2f(4. * sign(c.x), on * .9 + 1.7)));
  // At the foot spray freezes on from outside, and it swells into the cone.
  let foot = exp(-max(0., p.y - ice.pool.z - .97 * ice.cone.z) / .34) * step(.25, ice.cone.z);
  thick +=
    thick
      / (thick + .03)
      * foot
      * (.03 + .2 * iceKnobs(vec2f(s * 2.2, p.y * 2.1 + 3.)) + .12 * iceKnobs(vec2f(s * 5.1, p.y * 4.7)));
  let n = normalize(vec2f(c.x * (deep + .25), c.y * wide * .5));
  p += (vec3f(n.x, 0., 0.) + out * n.y) * select(thick, -.3 * thick, inner);
  return Shell(p, thick, crest, on, foot);
}

struct ShellPoint {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) st: vec2f,
  @location(3) look: vec4f, // thickness, crest of a pillar, foot, 1 on the inside
}

fn shellPlace(id: u32) -> vec3f {
  let around = u32(ice.shell.z);
  let down = u32(ice.shell.w);
  let j = id / around;
  let half = down / 2u;
  // Down the outside, then back up the inside.
  let v = f32(select(j, down - j, j > half)) / f32(half);
  return vec3f(f32(id % around) / f32(around) * ice.shell.x, v, select(0., 1., j > half));
}

@vertex
fn iceShellVS(@builtin(vertex_index) id: u32) -> ShellPoint {
  let q = shellPlace(id);
  let inner = q.z > 0.;
  let here = shellAt(q.x, q.y, inner);
  let e = .016;
  let turn = select(e, -e, q.y > .97);
  let side = shellAt(q.x + e, q.y, inner).p - shellAt(q.x - e, q.y, inner).p;
  let below = (shellAt(q.x, q.y + turn, inner).p - here.p) * sign(turn);
  let n = normalize(cross(below, side) + vec3f(0., 1e-7, 0.)) * select(1., -1., inner);
  let p = warp(here.p);
  return ShellPoint(clip(p), p, n, vec2f(q.x, here.down), vec4f(here.thick, here.crest, here.foot, q.z));
}

@vertex
fn iceShellSun(@builtin(vertex_index) id: u32) -> @builtin(position) vec4f {
  let q = shellPlace(id);
  return g.light * vec4f(warp(shellAt(q.x, q.y, q.z > 0.).p), 1.);
}

@fragment
fn iceShellFS(v: ShellPoint) -> ZonePixel {
  let dx = dpdx(v.p);
  let dy = dpdy(v.p);
  let pixel = max(length(dx), length(dy)) * g.sampling.x;
  if (g.detail.z > 0. && v.p.y < poolStage()) {
    discard;
  }
  let n = normalize(v.n);
  let thick = v.look.x;
  // What the stream carries gathers in long stripes and in the folds.
  let stripe = smoothstep(.36, .72, noise(vec2f(v.st.x * 2.1 + .3 * sin(v.st.y * 1.7), v.st.y * .33 + 5.)));
  let amber =
    smoothstep(.12, .32, thick) * (.06 + .5 * stripe * stripe) + .06
      * (1. - v.look.y)
      * smoothstep(.04, .1, thick);
  let fold = mix(.5, 1., smoothstep(.04, .6, v.look.y + .7 * v.look.z));
  var color =
    iceSkin(
      IceSkin(
        v.p,
        n,
        normalize(vec3f(-n.z, 0., n.x) + vec3f(1e-6)),
        v.st,
        thick,
        (1. - smoothstep(.02, .13, thick)) * (1. - v.look.z),
        fold * mix(1., .3, v.look.w),
        amber,
        .3 * exp(-max(0., v.st.y) * 3.5) - .3 * v.look.w,
        .1,
      ),
      pixel,
    );
  // Snow stays on the brow and on the shoulders below it.
  let lies =
    g.ice.z
      * (1. - v.look.w)
      * unmelted(v.p)
      * smoothstep(
        .42,
        .78,
        n.y
          + .3 * (noise(v.p.xz * 7. + v.p.y * 3.) - .5)
          + .6 * (1. - smoothstep(-.7, .1, v.st.y)) * step(.1, n.y),
      );
  if (lies > 0.) {
    color = mix(color, iceSnow(skyOn(n), lightColor() * shadow(v.p + n * .03), dot(n, g.sun.xyz)), lies);
  }
  return gradeSample(vec4f(atmospheric(v.p, color), 1.), Z_SHEET, v.p.y, 1., 0., v.pos.xy);
}

// Domes packed side by side: spray that froze drop by drop.
fn iceKnobs(q: vec2f) -> f32 {
  let cell = floor(q);
  let at = q - cell;
  var top = 0.;
  for (var j = -1; j <= 1; j++) {
    for (var i = -1; i <= 1; i++) {
      let o = vec2f(f32(i), f32(j));
      let id = dot(cell + o, vec2f(1., 57.));
      let d = o + vec2f(hash(id + 3.1), hash(id + 41.7)) - at;
      let r = .62 + .35 * hash(id + 19.);
      top = max(top, (1. - dot(d, d) / (r * r)) * (.6 + .4 * r));
    }
  }
  return sqrt(top);
}

struct Frozen {
  y: f32,
  icy: f32, // bare ice, 0 where snow lies
  edge: f32, // over 0 on land, 0 to -1 on the thin ice over the water
  pit: f32, // inside the hole
  swell: f32, // how far the knobs stand out along the slope
  lean: vec2f, // downhill, as steep as the cone is
  st: vec2f, // metres along the surface, for its grain
}

// The way the stream takes from the hole towards the viewer.
fn leadAt(z: f32) -> f32 {
  let d = max(0., z - ice.hole.y);
  return ice.hole.x + .62 * sin(.62 * d) * smoothstep(0., 2.5, d) + .17 * sin(2.1 * d + 1.);
}

// The hole is ragged. This is how far it reaches in one direction, 1 at its edge.
fn holeRagged(d: vec2f) -> f32 {
  return .72 + .55 * noise(d * 2.7 + 1.);
}

fn holeRim(d: vec2f) -> vec2f {
  let dir = normalize(d);
  let round = ice.hole.z / length(dir * vec2f(1., .85));
  var r = round;
  for (var i = 0; i < 3; i++) {
    r = round * holeRagged(dir * r);
  }
  return ice.hole.xy + dir * r;
}

// Far out the cells of the mesh are wide: their size, and where that matters.
fn groundCell(p: vec2f) -> vec2f {
  let out = length(p - ice.cone.xy - vec2f(0., 1.)) / (.5 * g.pool.x);
  return vec2f(g.pool.x / ice.mesh.z * (.27 + 2.2 * pow(out, .8)), smoothstep(.12, .3, out));
}

fn frozenGround(p: vec2f) -> Frozen {
  let level = ice.pool.z;
  let snow = ice.hole.w;
  let q = p - ice.cone.xy;
  let a = dot(q, ice.crest.xy);
  let b = dot(q, vec2f(-ice.crest.y, ice.crest.x));
  let far = vec2f(max(0., abs(a) - ice.crest.z) * sign(a), b);
  let r = length(far);
  let dir = far / max(.001, r);
  let height = ice.cone.z;
  let wide = max(.2, ice.cone.w) * (.74 + .52 * noise(dir * 2.1 + 7.3));
  let s = r / wide;
  let body = exp(-1.25 * s - .8 * s * s);
  let slope = height * body * (1.25 + 1.6 * s) / wide;
  let flutes = (noise(dir * 5.7 + vec2f(.6 * s, 11.)) - .5) * .7 * s * exp(-1.3 * s);
  // The falls keep a hollow open where they land, with a ragged rim.
  let rim = noise(dir * 4.3 + 2.) - .5;
  let offRim = (r - .34) / .17;
  let bowl =
    ice.crest.w * (.34 * (1. - smoothstep(.05, .36 + .2 * rim, r)) - .5 * rim * exp(-offRim * offRim));
  let cone = max(0., height * (body + flutes) - min(1., height) * bowl);
  // Knobs are measured down the slope, or a steep side would stretch them.
  let down = dir * (r + .85 * height * (1. - body)) + ice.crest.xy * clamp(a, -ice.crest.z, ice.crest.z);
  let bend = vec2f(noise(down * 2.3 + 5.), noise(down * 2.3 + 31.)) - .5;
  let bare = smoothstep(.17, .55, body + .35 * (noise(down * 1.1 + 3.) - .5));
  let on = smoothstep(.05, .3, body) * min(1., height);
  let big = iceKnobs(down * 1.7 + bend * .8);
  let small = iceKnobs(down * 3.6 + bend * 1.5 + 9.);
  let swell = on * mix(.3, 1., bare) * (.3 * (big - .4) + .08 * (small - .4));

  // Snow on the frozen pool, thick and soft, cut by the stream.
  let shut = ice.pool.x;
  let wander = .55 + .9 * noise(p * .8 + 17.);
  let open = mix(9., ice.pool.y, smoothstep(0., .8, shut)) * wander;
  let below = p.y - ice.hole.y;
  let stream = length(vec2f(abs(p.x - leadAt(p.y)), min(0., below) * 1.4)) - open;
  // Beside the stream it lies on stones, in cushions.
  let bank = 1. - smoothstep(.3, 2.6, stream);
  let cushions = iceKnobs(p * .82 + bend * .25 + 3.);
  let drifts = smoothstep(.2, .85, .68 * noise(p * .47 + 3.) + .32 * noise(p * 1.27));
  let sheet = .035 + snow * (.08 + .3 * drifts + .36 * cushions * cushions * bank);
  // Without a cone the falls keep their own landing clear.
  let landing = r - mix(1.1, -.5, smoothstep(.2, .9, height)) * (1. + .4 * (wander - 1.));
  let toHole =
    length((p - ice.hole.xy) * vec2f(1., .85)) / max(.01, ice.hole.z) / holeRagged(p - ice.hole.xy);
  // Downhill the hole is no wider than the stream that leaves it.
  let pit =
    select(0., 1. - smoothstep(.86, 1., toHole), ice.hole.z > 0.) * (1. - smoothstep(
      .02,
      .3,
      below - max(0., -stream),
    ));
  var edge = stream;
  // Uphill of the hole the stream runs under the cone. Where more is open,
  // the ice ends in a ragged curve around its foot.
  let front = r - length(ice.hole.xy - ice.cone.xy);
  let torn = (noise(p * 1.4 + 63.) - .5) * 1.5 + (noise(p * 4.3 + 27.) - .5) * .5;
  if (height > .3) {
    edge = max(edge, -front * 2. - .2 + torn * sat(open - .3));
  }
  edge = min(edge, landing);
  // Its own border goes under water, so the sheet has no open end.
  let shore = .5 * g.pool.x - abs(p - vec2f(0., g.pool.y));
  edge = min(edge, min(shore.x, shore.y) - .05);
  let total = .3 + sheet + cone;
  // A steep bank would end in teeth where the cells are wide, so it rises
  // softly over several of them.
  let cell = groundCell(p);
  let away = 1. - sat(edge / max(.3 + .3 * total, 5. * cell.x * cell.y));
  let rise = mix(1. - pow(away, 2.3), (1. - away) * (1. - away) * (1. + 2. * away), cell.y);
  var y = mix(level - .3 + total * rise, level - .34, pit);
  if (edge <= 0.) {
    y = level - .34;
  }
  // A skin of ice reaches out over the water, thinner and more ragged with every step.
  let skin =
    shut * open * (.08 + .62 * smoothstep(.22, .74, noise(p * 1.15 + 41.)) + .14 * (noise(p * 4.7) - .3));
  // Hole and stream are one opening, so their outlines run into each other.
  let hole = select(9., (toHole - 1.) * ice.hole.z + 2. * max(0., below - max(0., -stream)), ice.hole.z > 0.);
  let reachOut = min(edge, hole);
  var clear = pit;
  // The mesh carries it on across the water, and each pixel finds where it ends.
  if (shut > 0.) {
    y = max(y, level + .025);
    clear = 0.;
  }
  // The rim over the water is bare, and so is the skin above the hole.
  let lip = (1. - smoothstep(0., .13, edge)) * .8;
  let beside =
    (p.x
      - ice.hole.x
      + .3 * (noise(p * 1.9) - .5)
      + .16 * (noise(vec2f(p.x * 9., p.y * 2.)) - .5)) / (.2 + .4 * ice.hole.z);
  let gully =
    exp(-beside * beside)
      * (1. - smoothstep(.2 * ice.cone.w, 1.3 * ice.cone.w, -below))
      * (1. - smoothstep(-.05, .12, below))
      * step(.3, height);
  let icy = max(max(bare * on * mix(1., .7, snow), lip), .75 * gully);
  return
    Frozen(
      y,
      icy,
      reachOut / max(.02, skin),
      clear,
      swell * rise * (1. - pit),
      dir * slope * rise * (1. - pit),
      down,
    );
}

// The knobs stand out from the slope, so they also bulge over it.
fn groundPoint(at: vec2f, f: Frozen) -> vec3f {
  let n = normalize(vec3f(f.lean.x, 1., f.lean.y));
  return vec3f(at.x, f.y, at.y) + n * f.swell;
}

struct IceGround {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) look: vec4f, // bare ice, thin ice over water, knobs, pit
  @location(3) st: vec2f,
}

fn groundAt(id: u32) -> vec2f {
  let n = u32(ice.mesh.z);
  let q = 2. * vec2f(f32(id % (n + 1u)), f32(id / (n + 1u))) / f32(n) - 1.;
  // Most of the rows lie on the cone and the stream.
  let spread = q * (.27 + .73 * q * q);
  let half = .5 * g.pool.x;
  let center = vec2f(ice.cone.x, ice.cone.y + 1.);
  let reach =
    select(center - vec2f(-half, g.pool.y - half), vec2f(half, g.pool.y + half) - center, spread > vec2f(0.));
  var at = center + spread * reach;
  // Columns of the grid follow the stream, so its banks stay smooth.
  at.x += (leadAt(at.y) - ice.hole.x) * (1. - smoothstep(.1, .6, abs(spread.x)));
  return at;
}

@vertex
fn iceGroundVS(@builtin(vertex_index) id: u32) -> IceGround {
  let at = groundAt(id);
  let cell = groundCell(at);
  let e = max(.03, .7 * cell.x * cell.y);
  let f = frozenGround(at);
  let ax = at + vec2f(e, 0.);
  let az = at + vec2f(0., e);
  let here = groundPoint(at, f);
  let n =
    normalize(
      cross(groundPoint(az, frozenGround(az)) - here, groundPoint(ax, frozenGround(ax)) - here) + vec3f(
        0.,
        1e-9,
        0.,
      ),
    );
  let p = warp(here);
  return IceGround(clip(p), p, n, vec4f(f.icy, f.edge, f.swell, f.pit), f.st);
}

@vertex
fn iceGroundSun(@builtin(vertex_index) id: u32) -> @builtin(position) vec4f {
  let at = groundAt(id);
  let f = frozenGround(at);
  // Open water casts no shadow.
  return g.light * vec4f(warp(groundPoint(at, f) - vec3f(0., select(0., .4, f.edge < -1.), 0.)), 1.);
}

// Two grains, turned against each other and bent, or a low light would show
// the grid they come from.
fn snowGrain(q: vec2f) -> vec2f {
  let at = q + .09 * vec2f(noise(q * 8.3), noise(q * 8.3 + 19.));
  let a = vec2f(.8 * at.x - .6 * at.y, .6 * at.x + .8 * at.y) * 27.;
  let b = vec2f(.45 * at.x + .893 * at.y, -.893 * at.x + .45 * at.y) * 46.;
  let ha = noise(a);
  let hb = noise(b);
  let da = vec2f(ha - noise(a + vec2f(.7, 0.)), ha - noise(a + vec2f(0., .7)));
  let db = vec2f(hb - noise(b + vec2f(.7, 0.)), hb - noise(b + vec2f(0., .7)));
  return
    .75 * vec2f(.8 * da.x + .6 * da.y, -.6 * da.x + .8 * da.y) + .5 * vec2f(
      .45 * db.x - .893 * db.y,
      .893 * db.x + .45 * db.y,
    );
}

@fragment
fn iceGroundFS(v: IceGround) -> ZonePixel {
  let dx = dpdx(v.p);
  let dy = dpdy(v.p);
  let pixel = max(length(dx), length(dy)) * g.sampling.x;
  if (v.look.y < -1. || v.p.y < ice.pool.z - .3 || (g.detail.z > 0. && v.p.y < poolStage())) {
    discard;
  }
  let view = normalize(scenePoint(g.eye.xyz) - v.p);
  let p = v.p;
  let face = normalize(v.n);
  let fine = 1. - smoothstep(.008, .06, pixel);
  let q = v.st;
  let g1 = snowGrain(q);
  let g2 =
    vec2f(noise(q * 7.3) - noise(q * 7.3 + vec2f(.7, 0.)), noise(q * 7.3) - noise(q * 7.3 + vec2f(0., .7)));
  let cloud = fbm(q * 2.6);
  let icy = sat(v.look.x * 1.3 + .6 * (cloud - .5) - smoothstep(.45, .95, face.y) * ice.hole.w * .9);
  // The finest knobs are too small for the mesh.
  let e = .012;
  let knob = iceKnobs(q * 7.3);
  let g3 =
    vec2f(knob - iceKnobs((q + vec2f(e, 0.)) * 7.3), knob - iceKnobs((q + vec2f(0., e)) * 7.3))
      / e
      * .045
      * smoothstep(.04, .5, v.look.x)
      * (1. - smoothstep(.02, .09, pixel))
      * smoothstep(-.05, .6, v.look.y);
  let bump = (g1 * .42 * fine + g2 * .3) * mix(.55, 1., icy) + g3;
  let n = normalize(face + vec3f(bump.x, 0., bump.y));
  let l = shadow(p + face * .03);
  let sun = lightColor() * l;
  let ndl = dot(n, g.sun.xyz);
  let mu = sat(dot(n, view));
  // Hollows between the knobs see less sky.
  let hollow =
    mix(.5, 1., smoothstep(-.13, .09, v.look.z + .1 * (1. - smoothstep(0., .02, abs(v.look.z))))) * mix(
      1.,
      .12,
      v.look.w,
    );
  let sky = skyOn(n) * hollow;
  let snow = iceSnow(sky, sun, ndl);
  // Spray that froze near the falls holds the most of what they carry.
  let bands = smoothstep(.38, .72, noise(q * .9 + vec2f(3., 9.)));
  // The thin ice over open water is new and holds next to nothing.
  let tint = iceTint((.1 + .5 * cloud + 1.1 * bands * v.look.x) * mix(.12, 1., smoothstep(0., .6, v.look.y)));
  let bare = vec3f(.83, .87, .88) * tint * (sky + sun * (.28 * sat(.3 + .7 * ndl)));
  let dark = vec3f(.02, .028, .03) * tint;
  // Clear places are gray, with the water close below.
  let clearIce = smoothstep(.5, .72, noise(vec2f(p.x * 7.3, p.y * 1.3)) * .6 + cloud * .4);
  var color = mix(snow, mix(bare, dark + bare * .35, .6 * clearIce * icy * g.ice.w), icy);
  // Where the slope breaks off, ice hangs in strands with the dark behind it.
  let strand = iceStrands(vec2f(p.x + .5 * p.z, p.y), pixel);
  let wall =
    (1. - smoothstep(.2, .5, face.y + .3 * (cloud - .5)))
      * smoothstep(.25, .7, v.look.x + v.look.w)
      * (1. - smoothstep(1.2, 3.4, length(p.xz - ice.hole.xy) / max(.01, ice.hole.z)));
  color = mix(color, mix(dark + bare * .12, bare, smoothstep(.36, .66, strand + .25 * (cloud - .5))), wall);
  let wet = icy * mix(.4, 1., ice.skin.x);
  let rough = mix(.75, .24, wet);
  color += environment(reflect(-view, n), rough) * schlick(.018, mu) * wet * hollow;
  color += sun * ggx(n, view, rough, .018) * mix(.1, .7, wet);
  // The far rim of the cone stands in the shade of the column.
  let behind = 1. - smoothstep(.1, .55, p.z - ice.path[22].y);
  let under =
    1. - smoothstep(
      .7,
      1.15,
      abs(p.x - .5 * (ice.path[22].x + ice.path[22].z)) / max(
        .1,
        .5 * (ice.path[22].z - ice.path[22].x) + .25,
      ),
    );
  color *= 1. - .8 * g.lavaFire.w * behind * under;
  // Thin ice over the water: white where it holds to the bank, then gray, then as dark as the water below.
  if (v.look.y < 0.) {
    let far = sat(-v.look.y + .35 * (noise(p.xz * 13.) - .5));
    let glass = mix(bare * vec3f(.5, .58, .63), dark + bare * vec3f(.13, .17, .19), smoothstep(0., .8, far));
    color =
      mix(
        color,
        glass + environment(reflect(-view, n), .12) * schlick(.018, mu),
        smoothstep(0., .12, -v.look.y),
      );
  }
  // Down in the hole there is only wet rock and running water.
  color *= mix(1., .16, v.look.w);
  let base = mix(vec3f(.84, .89, .94), vec3f(.8, .85, .88) * tint, icy);
  color += rig(p, n, view, base, rough) + strike(p, n, view, base) + fireLight(p, n, view, base, rough);
  return gradeSample(vec4f(atmospheric(p, color), 117.), Z_STONE, p.y, 0., 0., v.pos.xy);
}

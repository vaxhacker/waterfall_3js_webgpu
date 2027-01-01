// The edge of an ice sheet: a wall from horizon to horizon with falls pouring
// off it, blocks of ice on the sea in front of it and mist along its foot.
// src/sim/ice-front.ts decides where everything stands. Lengths are in metres,
// patterns on the wall are measured in heights of the wall.
struct IceFront {
  size: vec4f, // height, distance, columns, sea
  look: vec4f, // broken ice, mist, meltwater, seconds in rounds of 2048
  turn: vec4f, // cosine and sine of the bearing, slow seconds in rounds of 51200, air
  mesh: vec4f, // rows up the wall, rows of the land on top, rows down a fall, seed
  shore: vec4f, // where the sea begins: its middle in z, radius, growth of its rings; nearest cape
  columns: array<vec4f, 1920>, // place xz, facing xz; along, edge, shadow, gully and spray
  falls: array<vec4f, 320>, // column, top, half width, seed; share, speed at the edge, ledge, age
  bergs: array<vec4f, 48>, // place xz, size, seed
}

@group(1) @binding(0) var<uniform> front: IceFront;

struct FrontColumn {
  at: vec2f,
  facing: vec2f,
  along: f32,
  edge: f32,
  shade: f32,
  gully: f32,
  spray: f32,
  cell: f32,
}

fn frontColumnAt(i: i32) -> FrontColumn {
  let k = clamp(i, 0, i32(front.size.z) - 1);
  let a = front.columns[2 * k];
  let b = front.columns[2 * k + 1];
  let last = front.columns[2 * max(0, k - 1) + 1].x;
  let next = front.columns[2 * min(i32(front.size.z) - 1, k + 1) + 1].x;
  return FrontColumn(a.xy, a.zw, b.x, b.y, b.z, fract(b.w), .01 * floor(b.w), .5 * (next - last));
}

fn frontColumn(at: f32) -> FrontColumn {
  let i = i32(floor(at));
  let f = fract(at);
  let a = frontColumnAt(i);
  let b = frontColumnAt(i + 1);
  return
    FrontColumn(
      mix(a.at, b.at, f),
      normalize(mix(a.facing, b.facing, f)),
      mix(a.along, b.along, f),
      mix(a.edge, b.edge, f),
      mix(a.shade, b.shade, f),
      mix(a.gully, b.gully, f),
      mix(a.spray, b.spray, f),
      max(a.cell, b.cell),
    );
}

// The shared noise without its creases, which a low sun would draw on the ice.
fn frontNoise(p: vec2f) -> f32 {
  let q = p - .5;
  let i = floor(q);
  let f = q - i;
  return noise(i + .5 + f * f * (3. - 2. * f));
}

// A pattern of this length fades before it gets too fine for its samples.
fn frontSeen(length: f32, sample: f32) -> f32 {
  return 1. - smoothstep(.2, .45, sample / length);
}

// Depth runs out at 160 m and this goes on for miles. Everything beyond 100 m
// is pressed into the rest, in its right order. So little is left there that
// water needs a share of its distance to stand in front of its wall.
fn frontClip(p: vec3f, nearer: f32) -> vec4f {
  var q = g.vp * vec4f(scenePoint(p), 1.);
  let w = vec3f(g.vp[0].w, g.vp[1].w, g.vp[2].w);
  let z = vec3f(g.vp[0].z, g.vp[1].z, g.vp[2].z);
  let a = dot(z, w) / dot(w, w);
  let b = g.vp[3].z - a * g.vp[3].w;
  if (q.w > 100.) {
    let far = (q.w - 100.) * (1. - nearer);
    q.z = (a + b / (100. + 55. * far / (far + 900.))) * q.w;
  }
  return q;
}

// Metres that one pixel covers at this place.
fn frontPixel(p: vec3f) -> f32 {
  let scale = length(vec3f(g.vp[0].y, g.vp[1].y, g.vp[2].y)) * .5 * g.screen.y;
  return max(.001, distance(scenePoint(p), g.eye.xyz)) / scale;
}

// The face -------------------------------------------------------------------

// Slabs that broke along upright cracks, each at a depth of its own from 0 to 1,
// and broken across at heights of its own. y says how near a crack is.
fn frontSlabs(p: vec2f, soft: f32) -> vec2f {
  let i = floor(p.x);
  let f = p.x - i;
  // No two are of the same width.
  let split = .25 + .5 * hash(i * 1.31 + 7.);
  let left = f < split;
  let id = select(i, i - 1., left);
  let gap = abs(f - split);
  let mine = frontSlab(id, p.y);
  let other = frontSlab(select(i - 1., i, left), p.y);
  let joint = smoothstep(0., soft, gap);
  return vec2f(mix(.5 * (mine + other), mine, joint), 1. - smoothstep(0., max(.07, soft), gap));
}

fn frontSlab(id: f32, y: f32) -> f32 {
  let v = y + 7. * hash(id * 2.7 + 3.);
  let row = floor(v);
  let k = id * 17.3 + row * 5.1;
  // Where one breaks off, the ice slopes back to the next.
  return mix(hash(k), hash(k + 5.1), smoothstep(.5, 1., v - row));
}

// How far the ice stands out from its line. x is metres, y is 0 in a cleft and 1
// on a pillar.
fn frontOut(c: FrontColumn, y: f32) -> vec2f {
  let h = front.size.x;
  let q = c.along / h + front.mesh.w;
  let v = y / h;
  let cell = c.cell / h;
  let broken = front.look.x;
  let massif = frontNoise(vec2f(q * .62, v * .5 + 3.));
  let lean = (frontNoise(vec2f(q * 1.3 + 7., v * 1.3)) - .5) * .09;
  let buttress =
    frontNoise(vec2f((q + lean) * 2.7 + 31., v * .8 + massif * 2.)) * frontSeen(
      .37,
      cell,
    ) + .5 * (1. - frontSeen(.37, cell));
  let large = (frontSlabs(vec2f((q + lean) * 7., v * 1.7), .12).x - .5) * frontSeen(.14, cell);
  let small = (frontSlabs(vec2f((q + .5 * lean) * 19. + 5., v * 5.3), .3).x - .5) * frontSeen(.053, cell);
  // The edge crumbles first and leans back in steps.
  let crumble = smoothstep(.6, 1., y / max(1., c.edge)) * broken;
  // Fallen ice lies along the foot, and spray freezes under the falls.
  let rubble = (.02 + .1 * frontNoise(vec2f(q * 3.9 + 5., 2.))) * exp(-max(0., v) / .05);
  // Water has worn the wall smooth and hollow behind a fall, so it drops free.
  let rough = 1. - .85 * c.gully;
  let out =
    .34 * (massif - .5) * mix(1., rough, smoothstep(0., .6, v))
      + rough * (mix(.04, .13, broken) * (buttress - .5)
        + mix(.02, .085, broken) * large
        + mix(.006, .034, broken) * small
        - .045 * crumble * (.6 - large - small))
      + rubble
      - c.gully * (.075 * smoothstep(.0, .3, v) - .04 * exp(-max(0., v) / .05));
  return vec2f(out * h, sat(.55 + .5 * (buttress - .5) + .55 * large + .45 * small - .3 * c.gully));
}

struct FrontIce {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) wall: vec4f, // along, height, cleft to pillar, shadow
  @location(3) more: vec4f, // gully, metres behind the edge, height of the edge, spray
}

// How far behind the edge a row of the land lies. The last one is at the horizon.
fn frontInland(row: f32) -> f32 {
  let first = .05 * front.size.x;
  return first * (pow(1. + 30. * front.size.y / first, row / front.mesh.y) - 1.);
}

fn frontPoint(i: i32, j: i32) -> vec3f {
  let rows = i32(front.mesh.x);
  var c = frontColumnAt(i);
  let u = min(1., f32(j) / f32(rows));
  // Rows lie closer together near the edge, where the shape is finest.
  let y = mix(front.size.w - .02 * front.size.x, c.edge, u * (1.35 - .35 * u));
  let out = frontOut(c, y).x;
  if (j <= rows) {
    return vec3f(c.at.x + c.facing.x * out, y, c.at.y + c.facing.y * out);
  }
  // The land on top rises slowly inland. Rivers wind through it to the falls.
  let back = frontInland(f32(j - rows));
  let h = front.size.x;
  let q = c.along / h + front.mesh.w;
  let wind = h * .35 * (frontNoise(vec2f(q * .7, back / h * .9 + 20.)) - .5) * smoothstep(.0, 1., back / h);
  let side = vec2f(c.facing.y, -c.facing.x);
  let swell =
    .06
      * (frontNoise(vec2f(q * 1.3, back / h * 1.1 + 50.)) - .5)
      * front.look.x
      * h
      * smoothstep(0., .3, back / h);
  let at = c.at + c.facing * (out - back) + side * wind;
  return
    vec3f(
      at.x,
      c.edge + .05 * back / (1. + back / (5. * h)) + swell + .03 * h * (1. - exp(-back / (.08 * h))),
      at.y,
    );
}

@vertex
fn frontIceVS(@builtin(vertex_index) id: u32) -> FrontIce {
  let n = i32(front.size.z);
  let i = i32(id) % n;
  let j = i32(id) / n;
  let rows = i32(front.mesh.x);
  let top = rows + i32(front.mesh.y);
  let p = frontPoint(i, j);
  let across = frontPoint(min(n - 1, i + 1), j) - frontPoint(max(0, i - 1), j);
  let up = frontPoint(i, min(top, j + 1)) - frontPoint(i, max(0, j - 1));
  let c = frontColumnAt(i);
  let back = frontInland(f32(max(0, j - rows)));
  let shape = frontOut(c, min(p.y, c.edge));
  return
    FrontIce(
      frontClip(p, 0.),
      p,
      normalize(cross(across, up) + vec3f(0., 1e-6, 0.)),
      vec4f(c.along, p.y, shape.y, c.shade),
      vec4f(c.gully, back, c.edge, c.spray),
    );
}

// Light and air --------------------------------------------------------------

// Air between us and a place on the front. The far ends go over into the sky
// just above the horizon there, so nothing ends in the picture.
fn frontAir(p: vec3f, color: vec3f) -> vec3f {
  let v = p - scenePoint(g.eye.xyz);
  let flat = length(v.xz);
  let away = flat / front.size.y;
  let low = exp(-max(0., p.y) / (.55 * front.size.x));
  let amount = 1. - exp(-front.turn.w * (.33 * max(0., away - .35) + .006 * away * away) * (.7 + .5 * low));
  return mix(color, frontSky(v), amount);
}

fn frontSky(v: vec3f) -> vec3f {
  let dir = normalize(vec3f(v.x, .05 * length(v.xz) + max(0., v.y), v.z));
  let forward = pow(sat(dot(normalize(v), g.sun.xyz)), 6.);
  return environment(dir, .42) + lightColor() * (.003 + .035 * forward);
}

// Daylight on the front, as on the rest of the scene: the sky from above, and a
// little that comes back up from the sea.
fn frontDay(n: vec3f) -> vec3f {
  let sky = skyTint();
  let even = mix(sky, vec3f(.9, 1., 1.12) * dot(sky, vec3f(.3, .6, .1)), .35);
  return g.ambient.x * even * (.2 + .3 * sat(.5 + .6 * n.y)) + vec3f(.004, .007, .01);
}

fn frontSun(shade: f32, y: f32) -> f32 {
  if (g.detail.w == 0.) {
    return 1.;
  }
  let h = front.size.x;
  return smoothstep(shade - .05 * h, shade + .07 * h, y);
}

// Cracks and slabs finer than the mesh, all upright, as ice breaks. x is the
// height of the surface, y how deep a crack is.
fn frontChips(q: vec2f, pixel: f32) -> vec2f {
  let lean = (noise(q * vec2f(1.3, 1.7)) - .5) * .1;
  let x = q.x + lean;
  let seen =
    vec4f(frontSeen(.14, pixel), frontSeen(.024, pixel), frontSeen(.009, pixel), frontSeen(.005, pixel));
  let wide = frontSlabs(vec2f(x * 7., q.y * 1.7), .03 + 7. * pixel);
  let slabs = frontSlabs(vec2f(x * 43. + .8 * (noise(q * vec2f(5., 4.)) - .5), q.y * 12.), .12 + 43. * pixel);
  let flutes = noise(vec2f(x * 110., q.y * 7.));
  let grain = noise(q * vec2f(210., 120.));
  // Only some of the cracks go deep, and none all the way down.
  let deep = wide.y * smoothstep(.5, .72, noise(vec2f(x * 3.1 + 3., q.y * 2.9))) * seen.x;
  let fine = slabs.y * smoothstep(.45, .75, noise(vec2f(x * 19., q.y * 8.))) * seen.y;
  return
    vec2f(
      .5 * (slabs.x - .5) * seen.y
        + .3 * (flutes - .5) * seen.z
        + .2 * (grain - .5) * seen.w
        - .3 * deep
        - .16 * fine,
      sat(deep + .5 * fine),
    );
}

struct FrontLook {
  base: vec3f,
  glow: f32,
  rough: f32,
}

// Old ice is gray and blue, with bands of dust from the years it fell in. Where
// we see deep into it only the blue is left.
fn frontPaint(q: vec2f, cleft: f32, crack: f32, snow: f32, gully: f32, pixel: f32) -> FrontLook {
  let patchy = noise(q * vec2f(1.7, 2.3) + 9.) * .6 + .4 * noise(q * vec2f(7.1, 3.7));
  // Where a slab has just fallen the ice is clear, blue and smooth.
  let fresh = smoothstep(.64, .8, patchy) * (1. - snow);
  let depth = .8 * sat(1.1 * (1. - cleft) - .1) + .7 * crack + .45 * fresh + .55 * gully;
  let sway = .05 * (noise(q * vec2f(.8, 1.)) - .5);
  let bands =
    noise(vec2f(q.x * .35, (q.y + sway) * 27.)) * .6 * frontSeen(.037, pixel) + .4
      * noise(vec2f(q.x * .9 + 5., (q.y + sway) * 71.))
      * frontSeen(.014, pixel);
  let runs = noise(vec2f(q.x * 47., q.y * 2.3)) * frontSeen(.021, pixel) + .5 * (1. - frontSeen(.021, pixel));
  var base = mix(vec3f(.34, .44, .54), vec3f(.49, .59, .69), patchy) * exp(-vec3f(1.45, .62, .22) * depth);
  base *=
    mix(vec3f(1.), vec3f(.68, .66, .64), smoothstep(.42, .72, bands)) * (.8 + .4 * runs) * (1. - .35 * gully);
  base = mix(base, vec3f(.84, .88, .91), snow);
  return FrontLook(base, (.25 + .4 * fresh) * (1. - snow), mix(.62, .38, fresh) + .25 * snow);
}

fn frontShade(p: vec3f, n: vec3f, look: FrontLook, lit: f32, open: f32) -> vec3f {
  let view = normalize(scenePoint(g.eye.xyz) - p);
  let ndl = dot(n, g.sun.xyz);
  let sun = lightColor() * lit;
  // Light goes some way into ice before it turns back, blue where it went far.
  let inside =
    vec3f(.16, .42, .62) * look.glow * (.05 * sat(.6 + .4 * ndl) + .09 * pow(sat(dot(-view, g.sun.xyz)), 3.));
  var color =
    look.base * (frontDay(n) * open + sun * (.27 * sat(.1 + .9 * ndl) + .012)) + lightColor()
      * mix(.35, 1., lit)
      * inside
      * open;
  let mu = sat(dot(n, view));
  color +=
    (environment(reflect(-view, n), look.rough) * schlick(.018, mu) * .35 + sun
      * ggx(n, view, max(.45, look.rough), .018)
      * .07) * open;
  return moonlit(color, n, view, look.base, look.rough);
}

fn moonlit(color: vec3f, n: vec3f, view: vec3f, base: vec3f, rough: f32) -> vec3f {
  return
    color
      + satelliteLight(g.moon, moonTint(), g.bounce.x, g.moonAir.w, n, view, base, rough)
      + satelliteLight(g.planet, satelliteTint(g.planet), g.bounce.y, 1., n, view, base, rough);
}

@fragment
fn frontIceFS(v: FrontIce) -> ZonePixel {
  if (g.detail.z > 0. && v.p.y < poolStage()) {
    discard;
  }
  let h = front.size.x;
  let pixel = max(length(dpdx(v.p)), length(dpdy(v.p))) * g.sampling.x / h;
  let face = normalize(v.n);
  let on = smoothstep(.45, .8, face.y);
  // The wall is measured along itself, the land on top along and inland.
  let q = vec2f(v.wall.x, mix(v.wall.y, v.more.y, step(.001, v.more.y))) / h + front.mesh.w;
  let e = .001 + .7 * pixel;
  let chips = frontChips(q, pixel);
  let lean =
    vec2f(frontChips(q + vec2f(e, 0.), pixel).x - chips.x, frontChips(q + vec2f(0., e), pixel).x - chips.x)
      / e
      * .013
      * mix(.35, 1., front.look.x);
  let along = normalize(vec3f(face.z, 0., -face.x) + vec3f(1e-5, 0., 0.));
  let up = normalize(cross(face, along) + vec3f(0., 1e-6, 0.));
  let n = normalize(face - along * lean.x - up * lean.y * sign(up.y + 1e-6));
  // Snow lies on ledges and on the land behind the edge. Water runs through it.
  let river = smoothstep(.62, .9, v.more.x) * step(.001, v.more.y);
  // The last years of snow are still white below the edge.
  let cap =
    smoothstep(
      .075,
      .02,
      (v.more.z - v.p.y) / h + .05 * (noise(q * vec2f(6., 1.)) - .5) + .02 * (noise(q * vec2f(31., 3.)) - .5),
    );
  let snow = max(smoothstep(.35, .75, face.y + .4 * (noise(q * 9.) - .5)), .85 * cap) * (1. - river);
  var look = frontPaint(q, mix(v.wall.z, 1., on), chips.y, snow, v.more.x * (1. - on), pixel);
  look.base = mix(look.base, vec3f(.05, .23, .33), .85 * river);
  look.rough = mix(look.rough, .12, river);
  let open = mix(.42, 1., sat(v.wall.z * 1.25)) * (1. - .35 * chips.y);
  let lit = frontSun(v.wall.w, v.p.y);
  let color = frontAir(v.p, frontShade(v.p, n, look, lit, open));
  return gradeSample(vec4f(color, 122.), Z_STONE, v.p.y, 0., 0., v.pos.xy);
}

// The sea --------------------------------------------------------------------

struct FrontSea {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
}

const SEA_SECTORS = 96u;

@vertex
fn frontSeaVS(@builtin(vertex_index) id: u32) -> FrontSea {
  // Two triangles for each cell of rings that widen toward the horizon.
  let corner =
    array<vec2u, 6>(
      vec2u(0u, 0u),
      vec2u(1u, 0u),
      vec2u(0u, 1u),
      vec2u(0u, 1u),
      vec2u(1u, 0u),
      vec2u(1u, 1u),
    )[id % 6u];
  let cell = id / 6u;
  let ring = f32(cell / SEA_SECTORS + corner.y);
  let a = 2. * PI * f32((cell % SEA_SECTORS + corner.x) % SEA_SECTORS) / f32(SEA_SECTORS);
  let r = front.shore.y * pow(front.shore.z, ring);
  let p = vec3f(r * sin(a), front.size.w, r * cos(a) + front.shore.x);
  return FrontSea(frontClip(p, 0.), p);
}

// Where a place lies: x is the column of the wall behind it, y how far in front
// of the wall it is, in metres. The line is the one of frontBend().
fn frontBefore(p: vec2f) -> vec2f {
  let q = vec2f(p.x * front.turn.x + p.y * front.turn.y, p.y * front.turn.x - p.x * front.turn.y);
  let lead = front.shore.w;
  let x = q.x / front.size.y;
  let bend = 1. + .75 * (pow((x - lead) * (x - lead) + .16, .4) - pow(lead * lead + .16, .4));
  let at = (atan(x / bend) / 1.17 + 1.) * .5 * (front.size.z - 1.);
  let k = clamp(at, 0., front.size.z - 1.001);
  let place = mix(front.columns[2 * i32(k)].xy, front.columns[2 * i32(k) + 2].xy, fract(k));
  return vec2f(k, q.y - (place.y * front.turn.x - place.x * front.turn.y));
}

fn frontGlint(c: FrontColumn, y: f32) -> f32 {
  return frontSun(c.shade, y) * sat(.15 + .85 * dot(vec3f(c.facing.x, .1, c.facing.y), g.sun.xyz));
}

// The wall as the sea mirrors it, in broad strokes. w is how much of it there is.
fn frontMirrored(p: vec3f, ray: vec3f) -> vec4f {
  let flat = max(.0001, length(ray.xz));
  let dir = ray.xz / flat;
  let toward = -(dir.y * front.turn.x - dir.x * front.turn.y);
  if (toward < .04) {
    return vec4f(0.);
  }
  var run = 0.;
  var hit = frontBefore(p.xz);
  for (var i = 0; i < 4; i++) {
    run += .85 * hit.y / max(.25, toward);
    hit = frontBefore(p.xz + dir * run);
  }
  let c = frontColumn(hit.x);
  let y = front.size.w + run * ray.y / flat;
  let at = vec3f(c.at.x, y, c.at.y);
  let q = vec2f(c.along, y) / front.size.x + front.mesh.w;
  let ice = mix(vec3f(.33, .41, .47), vec3f(.48, .55, .6), noise(q * vec2f(2.7, 1.)));
  let falling = c.gully * .6 * front.look.z / (.5 + front.look.z);
  let n = normalize(vec3f(c.facing.x, .1, c.facing.y));
  // Waves blur where light and shadow meet.
  let i = i32(hit.x);
  let sun =
    lightColor()
      * .27
      * (.4 * frontGlint(c, y)
        + .3 * frontGlint(frontColumnAt(i - 18), y)
        + .3 * frontGlint(frontColumnAt(i + 18), y));
  let color = mix(ice, vec3f(.85), falling) * (.75 * frontDay(n) + sun);
  let soft = .3 * front.size.x;
  // Close to us the water shows more of the sky above, without an edge.
  return
    vec4f(
      frontAir(at, color),
      (1. - smoothstep(c.edge - soft, c.edge + soft, y)) * (1. - smoothstep(.06, .34, ray.y)),
    );
}

struct Floe {
  rim: f32,
  id: f32,
}

// Plates of ice that broke along straight lines. rim is the way to the edge.
fn frontFloe(q: vec2f) -> Floe {
  let cell = floor(q);
  let at = q - cell;
  var near = 9.;
  var next = 9.;
  var id = 0.;
  for (var j = -1; j <= 1; j++) {
    for (var i = -1; i <= 1; i++) {
      let o = vec2f(f32(i), f32(j));
      let k = dot(cell + o, vec2f(1., 157.));
      let d = distance(o + .1 + .8 * vec2f(hash(k + 3.1), hash(k + 91.7)), at);
      if (d < near) {
        next = near;
        near = d;
        id = hash(k + 17.3);
      } else {
        next = min(next, d);
      }
    }
  }
  return Floe(next - near, id);
}

@fragment
fn frontSeaFS(v: FrontSea) -> ZonePixel {
  if (g.detail.z > 0.) {
    discard;
  }
  let p = v.p;
  let eye = scenePoint(g.eye.xyz);
  let view = normalize(eye - p);
  let away = distance(eye, p);
  let across = frontPixel(p);
  // A flat sea shows little of itself, so a pixel reaches far along the view.
  let deep = across / max(.004, view.y);
  let before = frontBefore(p.xz);
  let c = frontColumn(before.x);
  // Small waves on dark water. Far off only their mean is left.
  let t = front.look.w;
  let w1 = vec2f(noise(p.xz * .9 + vec2f(t * .5, 0.)), noise(p.xz * .9 + vec2f(37., t * .5))) - .5;
  let w2 = vec2f(noise(p.xz * 3.1 + vec2f(0., t * 1.25)), noise(p.xz * 3.1 + vec2f(t * 1., 71.))) - .5;
  let wave = .10 * w1 * frontSeen(1.1, .4 * deep) + .07 * w2 * frontSeen(.32, .4 * deep);
  let n = normalize(vec3f(wave.x, 1., wave.y));
  var ray = reflect(-view, n);
  // The far waves lift the mirrored light: we see their near sides.
  ray.y = abs(ray.y) + .05 * smoothstep(1., 20., deep);
  ray = normalize(ray);
  let mirrored = frontMirrored(p, ray);
  let sky = environment(ray, .12 + .3 * smoothstep(1., 30., deep));
  let mu = max(.05, dot(n, view));
  let water = vec3f(.006, .03, .042) * (frontDay(vec3f(0., 1., 0.)) * 2. + lightColor() * .05);
  var color = mix(water, mix(sky, mirrored.rgb, mirrored.w), schlick(.02, mu));
  // The wall's shadow has no hard ends out here.
  let shades =
    .4 * c.shade + .3 * (frontColumnAt(i32(before.x) - 9).shade + frontColumnAt(i32(before.x) + 9).shade);
  let shade =
    frontSun(
      mix(-.2 * front.size.x, min(shades, front.size.x), exp(-max(0., before.y) / (.8 * front.size.x))),
      0.,
    );
  color += lightColor() * shade * ggx(n, view, .24, .02) * .3;

  // Floes: thick along the wall, thinner toward us, in drifts and leads.
  let drift = p.xz + vec2f(front.turn.z * .05, 0.);
  let field = .6 * noise(drift / 61.) + .4 * noise(drift / 17. + 20.);
  let close = exp(-max(0., before.y) / (1.1 * front.size.x));
  let share = sat(.20 + .55 * close + 1.5 * (field - .5)) * mix(.45, 1., front.look.x);
  let big = frontFloe(drift / 7.3);
  let small = frontFloe(drift / 2.1 + 40.);
  let fine = frontSeen(7.3, .6 * deep);
  let finer = frontSeen(2.1, .6 * deep);
  let vast = frontFloe(drift / 23. + 70.);
  let ragged = .22 * (noise(drift * .7) - .5) + .12 * (noise(drift * 2.3) - .5) * frontSeen(.45, deep);
  // Some have lost half of themselves, some still touch.
  let plate =
    max(
      smoothstep(.0, .05 + .1 * sat(deep / 7.3), big.rim - .05 - .4 * fract(big.id * 7.7) + ragged) * step(
        big.id,
        .8 * share,
      ),
      smoothstep(
        .0,
        .03 + .1 * sat(deep / 23.),
        vast.rim - .04 - .3 * fract(vast.id * 7.7) + .4 * ragged,
      ) * step(vast.id, .7 * share - .12),
    );
  let bits = smoothstep(.0, .08 + .12 * sat(deep / 2.1), small.rim - .14) * step(small.id, .7 * share);
  let mean = .62 * share;
  let cover = mix(mean, max(plate, mix(.35 * share, bits, finer)), fine);
  let tone = mix(.5, fract(big.id * 3.1 + vast.id), fine);
  let drifts = .55 * noise(drift * .31) + .45 * mix(.5, noise(drift * 1.9), frontSeen(.5, deep));
  let snow = mix(vec3f(.42, .53, .60), vec3f(.70, .76, .80), .35 * tone + .65 * smoothstep(.25, .7, drifts));
  let lying = snow * (frontDay(vec3f(0., 1., 0.)) + lightColor() * shade * (.26 * sat(g.sun.y) + .03));
  // The wet edge of a plate shows the ice below the water.
  let wet = (1. - smoothstep(.05, .3, big.rim - ragged)) * fine * step(big.id, .8 * share);
  color =
    mix(
      color,
      color * .6 + vec3f(.01, .09, .11) * (frontDay(vec3f(0., 1., 0.)) * 2. + lightColor() * .04),
      .6 * wet,
    );
  color = mix(color, lying, sat(cover));
  color = frontAir(p, moonlit(color, n, view, vec3f(.4) * cover, .4));
  return gradeSample(vec4f(color, 123.), Z_POOL, p.y, 1., 0., v.pos.xy);
}

// Blocks of ice adrift -------------------------------------------------------

struct FrontBerg {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) @interpolate(flat) look: vec4f,
  @location(2) up: f32,
}

const BERG_AROUND = 14u;
const BERG_ROWS = 7u;

@vertex
fn frontBergVS(@builtin(vertex_index) id: u32, @builtin(instance_index) k: u32) -> FrontBerg {
  let berg = front.bergs[k];
  let corner =
    array<vec2u, 6>(
      vec2u(0u, 0u),
      vec2u(1u, 0u),
      vec2u(0u, 1u),
      vec2u(0u, 1u),
      vec2u(1u, 0u),
      vec2u(1u, 1u),
    )[id % 6u];
  let cell = id / 6u;
  let a = 2. * PI * f32((cell % BERG_AROUND + corner.x) % BERG_AROUND) / f32(BERG_AROUND);
  let u = f32(cell / BERG_AROUND + corner.y) / f32(BERG_ROWS);
  // Steep sides and a broken top, longer one way than the other.
  let dir = vec2f(sin(a), cos(a));
  let ragged = noise(dir * 1.7 + berg.w);
  let top = .45 + 1.1 * noise(vec2f(dir.x * 1.1 + berg.w * 3., dir.y * 1.1 + 7.));
  let wide = (1.15 - .35 * u * u) * (1. - smoothstep(.78, 1., u)) * (.55 + .95 * ragged) + .0001;
  let long = 1.1 + 1.5 * hash(berg.w);
  let spin = 6.28 * hash(berg.w + 5.);
  let local = vec2f(dir.x * wide * long, dir.y * wide) * berg.z;
  let turned = vec2f(local.x * cos(spin) - local.y * sin(spin), local.x * sin(spin) + local.y * cos(spin));
  let bob = .03 * berg.z * sin(front.look.w * .71 + berg.w);
  let y =
    front.size.w - .12 * berg.z + min(1., u * 1.25) * top * berg.z * (.6 + .6 * hash(berg.w + 9.)) + bob;
  let p = vec3f(berg.x + turned.x, y, berg.y + turned.y);
  return FrontBerg(frontClip(p, .004), p, vec4f(berg.zw, frontColumn(frontBefore(berg.xy).x).shade, 0.), u);
}

@fragment
fn frontBergFS(v: FrontBerg) -> ZonePixel {
  if (g.detail.z > 0. && v.p.y < poolStage()) {
    discard;
  }
  var n = normalize(cross(dpdy(v.p), dpdx(v.p)));
  let view = normalize(scenePoint(g.eye.xyz) - v.p);
  if (dot(n, view) < 0.) {
    n = -n;
  }
  let size = v.look.x;
  let q = vec2f(v.p.x + .7 * v.p.z, v.p.y) / size * .07 + v.look.y;
  let pixel = frontPixel(v.p) / size * .07;
  let chips = frontChips(q, pixel);
  let snow = smoothstep(.45, .8, n.y);
  // The sea has washed a dark blue notch into the foot.
  let foot = 1. - smoothstep(.04, .2, (v.p.y - front.size.w) / size);
  var look = frontPaint(q, mix(.95, .4, foot), .4 * chips.y, snow, 0., pixel);
  // They are younger ice than the wall, and the sun has bleached them.
  look.base = mix(look.base, vec3f(.80, .86, .89), .65 * (1. - foot));
  let color = frontShade(v.p, normalize(n + vec3f(0., .4 * chips.x, 0.)), look, 1., mix(1., .6, foot));
  return gradeSample(vec4f(frontAir(v.p, color), 122.), Z_STONE, v.p.y, 0., 0., v.pos.xy);
}

// The far falls --------------------------------------------------------------

struct FrontFall {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) st: vec4f, // across, metres fallen, seconds fallen, share of the way
  @location(2) @interpolate(flat) fall: vec4f, // seed, share, half width, whole drop
  @location(3) look: vec4f, // pixels to a metre, cover, shadow, speed
  @location(4) n: vec3f,
}

// Water falls freely at first. It breaks into drops, and the air holds them at a
// steady speed. Both follow gravity, so all of it takes longer on a small moon.
// x is the time it took, y the speed.
fn frontFlight(drop: f32) -> vec2f {
  let pull = max(.05, g.physics.x);
  let most = 52. * sqrt(pull / 9.81);
  let e = pull * max(0., drop) / (most * most);
  let grown = exp(min(e, 30.));
  return
    vec2f(
      most / pull * log(grown + sqrt(max(0., grown * grown - 1.))),
      most * sqrt(max(0., 1. - exp(-2. * e))),
    );
}

@vertex
fn frontFallVS(@builtin(vertex_index) id: u32, @builtin(instance_index) k: u32) -> FrontFall {
  let a = front.falls[2u * k];
  let b = front.falls[2u * k + 1u];
  let corner =
    array<vec2u, 6>(
      vec2u(0u, 0u),
      vec2u(1u, 0u),
      vec2u(0u, 1u),
      vec2u(0u, 1u),
      vec2u(1u, 0u),
      vec2u(1u, 1u),
    )[id % 6u];
  let cell = id / 6u;
  let rows = front.mesh.z;
  let side = f32(cell % 2u + corner.x) - 1.;
  let u = pow(f32(cell / 2u + corner.y) / rows, 1.5);
  let c = frontColumn(a.x);
  let whole = max(1., a.y - front.size.w);
  let drop = u * whole;
  let y = a.y - drop;
  let flight = frontFlight(drop);
  // It flies out from the edge and slides down wherever the ice is in its way.
  let ice = frontOut(c, y).x + .012 * front.size.x;
  let edge = frontOut(c, a.y).x;
  let struck = smoothstep(b.z - .02, b.z + .03, u) * step(.01, b.z);
  let out =
    max(ice, edge + b.y * sqrt(max(.05, g.physics.x) / 9.81) * flight.x + struck * .035 * front.size.x);
  let spread = 1. + (.7 + 1.3 * fract(a.w * 1.37)) * u * u + .8 * struck * smoothstep(0., .25, u - b.z);
  let p0 = vec3f(c.at.x + c.facing.x * out, y, c.at.y + c.facing.y * out);
  let scale = 1. / frontPixel(p0);
  let half = a.z * spread * smoothstep(-.02, .03, u + .012);
  // A thread narrower than a pixel stays a pixel wide and lets more through.
  let least = .9 / scale;
  let wide = max(half, least);
  let away = normalize(p0.xz - scenePoint(g.eye.xyz).xz);
  let across = vec2f(-away.y, away.x);
  // Seen from the side a curtain is a narrow thing.
  let turned = mix(.4, 1., abs(dot(across, vec2f(c.facing.y, -c.facing.x))));
  let q = p0 + vec3f(across.x, 0., across.y) * side * max(least, wide * turned) * 1.25;
  let n = normalize(vec3f(c.facing.x, .25, c.facing.y) + .75 * side * vec3f(across.x, 0., across.y));
  return
    FrontFall(
      frontClip(q, .04),
      q,
      vec4f(side * 1.25, drop, flight.x, u),
      vec4f(a.w, b.x, half, whole),
      vec4f(scale, sat(half / wide), c.shade, flight.y),
      n,
    );
}

@fragment
fn frontFallFS(v: FrontFall) -> ZonePixel {
  if (g.detail.z > 0. && v.p.y < poolStage()) {
    discard;
  }
  let seed = v.fall.x;
  let u = v.st.w;
  // When this water left the edge. Everything in it moves with it from there.
  let left = front.look.w - v.st.z;
  let lanes = clamp(v.fall.z / (.011 * front.size.x), .8, 7.);
  let x = v.st.x * lanes + seed * 7.;
  // A lump that left for a while is this many pixels long by now.
  let long = v.look.w * v.look.x;
  let n0 = noise(vec2f(x * .45 + 13., left * .25 + seed * 5.));
  let n1 = frontNoise(vec2f(x * .9 + .8 * n0, left * 1.25 + seed * 3.));
  let n2 = noise(vec2f(x * 2.3 + n1, left * 3. + seed));
  let n3 = noise(vec2f(x * 5.7, left * 7. + seed * 9.));
  let seen =
    vec3f(smoothstep(1.2, 3., long / 1.25), smoothstep(1.2, 3., long / 3.), smoothstep(1.2, 3., long / 7.));
  let body =
    .5 + (n0 - .5) * .7 + (n1 - .5) * 1.5 * seen.x + (n2 - .5) * 1. * seen.y + (n3 - .5) * .5 * seen.z;
  // Whole at the edge, then it tears into lumps that trail a veil behind them.
  let torn = smoothstep(.02, .38, u);
  let ragged = abs(v.st.x) + .75 * (n1 - .5) * (.4 + torn) + .35 * (n2 - .5) * seen.y;
  let rim = 1. - smoothstep(mix(.7, .35, torn), 1.12, ragged);
  let lump = smoothstep(mix(-.1, .2, torn), mix(.35, .85, torn), body);
  let veil = mix(.8, .45, torn);
  let foot = 1. - smoothstep(.9, 1., u) * .6;
  // Each has more and less water at its own times, and the change falls with it.
  let share = v.fall.y * (.7 + .5 * noise(vec2f((front.turn.z - v.st.z) * .05 + seed * 11., seed * 3.)));
  let cover = sat(rim * max(lump, veil * (.5 + n0))) * v.look.y * sat(share) * foot;
  if (cover < .004) {
    discard;
  }
  let lit = frontSun(v.look.z, v.p.y);
  let n = normalize(v.n);
  let view = normalize(scenePoint(g.eye.xyz) - v.p);
  let through = pow(sat(dot(-view, g.sun.xyz)), 4.);
  // White where it is thick, gray and blue where the ice shows through.
  let white = mix(vec3f(.62, .71, .77), vec3f(.95, .97, .98), lump);
  var color =
    white * (1.5 * frontDay(vec3f(0., .35, 0.)) + paleLight(lightColor())
      * lit
      * (.38 * sat(.45 + .55 * dot(n, g.sun.xyz)) + .35 * through + .02));
  color = waterPaint(moonlit(color, n, view, white, .8));
  return gradeSample(vec4f(frontAir(v.p, color), cover), Z_SPRAY, v.p.y, 1., v.look.w, v.pos.xy);
}

// Mist along the foot --------------------------------------------------------

struct FrontMist {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) st: vec4f,
}

const MIST_ROWS = 7u;

@vertex
fn frontMistVS(@builtin(vertex_index) id: u32, @builtin(instance_index) k: u32) -> FrontMist {
  let corner =
    array<vec2u, 6>(
      vec2u(0u, 0u),
      vec2u(1u, 0u),
      vec2u(0u, 1u),
      vec2u(0u, 1u),
      vec2u(1u, 0u),
      vec2u(1u, 1u),
    )[id % 6u];
  let cell = id / 6u;
  let columns = u32(front.size.z) / 4u - 1u;
  let c = frontColumn(4. * f32(cell % columns + corner.x));
  let u = f32(cell / columns + corner.y) / f32(MIST_ROWS);
  let h = front.size.x;
  let layer = f32(k);
  let tall = h * (.16 + .3 * front.look.y) * (.55 + .45 * min(1.5, c.spray)) * (1. - .3 * layer);
  let out = h * (.24 + .22 * layer + .1 * u);
  let p = vec3f(c.at.x + c.facing.x * out, front.size.w + u * tall, c.at.y + c.facing.y * out);
  return FrontMist(frontClip(p, .05), p, vec4f(c.along, u, c.spray, layer));
}

@fragment
fn frontMistFS(v: FrontMist) -> ZonePixel {
  if (g.detail.z > 0. && v.p.y < poolStage()) {
    discard;
  }
  let h = front.size.x;
  let t = front.turn.z;
  let wind = .02 * sign(g.physics.y + .001);
  let q = vec2f(v.st.x / h + front.mesh.w, v.p.y / h);
  let a = frontNoise(vec2f(q.x * 1.9 - t * wind + v.st.w * 17., q.y * 2.6 - t * .03));
  let b = frontNoise(vec2f(q.x * 5.3 - t * 2. * wind + a, q.y * 7.1 - t * .09 + v.st.w * 9.));
  let c = noise(vec2f(q.x * 13. - t * 3. * wind + 2. * b, q.y * 17. - t * .16));
  let puffs = .5 * a + .33 * b + .17 * c;
  let top = v.st.y + .75 * (.5 - puffs);
  let density = (1. - smoothstep(.05, .8, top)) * smoothstep(.12, .6, puffs + .22 * v.st.z);
  let cover = sat(front.look.y * density * (.3 + .6 * min(1.4, v.st.z))) * (1. - smoothstep(.75, 1., v.st.y));
  if (cover < .003) {
    discard;
  }
  let view = normalize(scenePoint(g.eye.xyz) - v.p);
  let through = pow(sat(dot(-view, g.sun.xyz)), 3.);
  let lit = frontSun(frontColumn(frontBefore(v.p.xz).x).shade, v.p.y);
  let color =
    vec3f(.86, .9, .93) * (1.1 * frontDay(vec3f(0., .3, 0.)) + paleLight(
      lightColor(),
    ) * (.02 + lit * (.07 + .3 * through)));
  return gradeSample(vec4f(frontAir(v.p, color), cover), Z_SPRAY, v.p.y, 1., 0., v.pos.xy);
}

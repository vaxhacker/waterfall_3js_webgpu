// The example basin of Mr. MUDD. Four passes draw it: the lie of the mud seen
// from above, its slopes, the picture, and what flies over it. Everything is
// worked out from the numbers in `look`, so a resting scene rests here too.
struct Look {
  eye: vec4f,      // where it is seen from, seconds
  right: vec4f,    // half of the picture across, vents
  up: vec4f,       // half of the picture upward, how far it boils
  forward: vec4f,  // into the picture, how much of it is ice
  land: vec4f,     // the near left corner of the map and its size
  mud: vec4f,      // clay, mineral, vapor, wind
  burst: vec4f,    // speed of a burst, gravity, the vent in the hand, pixels across
  vents: array<vec4f, 48>,  // across, into the picture, radius, bubbles so far
  spans: array<vec4f, 12>,  // seconds of one bubble
}
@group(0) @binding(0) var<uniform> look: Look;
@group(0) @binding(1) var grain: texture_2d<f32>;
@group(0) @binding(2) var around: sampler;

struct Corner { @builtin(position) position: vec4f, @location(0) uv: vec2f }
@vertex fn whole(@builtin(vertex_index) i: u32) -> Corner {
  let uv = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return Corner(vec4f(uv * vec2f(2., -2.) + vec2f(-1., 1.), 0., 1.), uv);
}

const TAU = 6.2831853;
// Cells share their corners, so whole numbers keep the seams shut.
fn hash(p: vec2i, seed: u32) -> f32 {
  var n = (u32(p.x) * 0x9E3779B1u) ^ (u32(p.y) * 0x85EBCA77u) ^ (seed * 0xC2B2AE3Du);
  n = (n ^ (n >> 15u)) * 0x2C1B3C6Du;
  n = (n ^ (n >> 12u)) * 0x297A2D39u;
  return f32((n ^ (n >> 15u)) & 0xffffffu) / 16777216.;
}
fn chance(vent: u32, turn: f32, seed: u32) -> f32 { return hash(vec2i(i32(vent), i32(turn)), seed); }
fn speck(uv: vec2f, level: f32) -> vec4f { return textureSampleLevel(grain, around, uv, level); }

// ---- A tile of noise, made once ----
fn tiled(p: vec2f, cells: i32, seed: u32) -> f32 {
  let i = vec2i(floor(p));
  let f = fract(p);
  let u = f * f * f * (f * (f * 6. - 15.) + 10.);
  let a = ((i % cells) + cells) % cells;
  let b = (a + 1) % cells;
  return mix(mix(hash(a, seed), hash(vec2i(b.x, a.y), seed), u.x), mix(hash(vec2i(a.x, b.y), seed), hash(b, seed), u.x), u.y);
}
fn heap(uv: vec2f, cells: i32, octaves: i32, seed: u32, pixel: f32) -> f32 {
  var sum = 0.;
  var part = .5;
  var n = cells;
  for (var i = 0; i < octaves; i++) {
    // What is finer than the pixels of this level counts as its middle.
    sum += part * mix(tiled(uv * f32(n), n, seed + u32(i)), .5, smoothstep(.4, .9, f32(n) * pixel));
    part *= .5;
    n *= 2;
  }
  return sum / (1. - part * 2.);
}
@fragment fn grainFS(p: Corner) -> @location(0) vec4f {
  let pixel = fwidth(p.uv.x);
  return vec4f(heap(p.uv, 4, 6, 1u, pixel), heap(p.uv, 4, 6, 21u, pixel), heap(p.uv, 8, 5, 41u, pixel), heap(p.uv, 32, 3, 61u, pixel));
}

// ---- The lie of the mud, from above ----
fn basin(p: vec2f) -> f32 {
  // Below 0 is mud, above it the bank, in meters.
  let bend = speck(p * .11 + .37, 0.).rg - .5;
  let q = p + bend * vec2f(1.5, 1.1);
  let e = (q - vec2f(0., -.18)) / vec2f(3.35, 2.25);
  return (length(e) - 1.) * 2.2;
}
fn soften(a: f32, b: f32, k: f32) -> f32 {
  let h = max(k - abs(a - b), 0.) / k;
  return max(a, b) + h * h * k * .25;
}
// Height, film of a bubble or the hole of a burst, how fresh the mud is, the bands around a vent.
@fragment fn landFS(c: Corner) -> @location(0) vec4f {
  let p = look.land.xy + c.uv * look.land.zw;
  let clay = look.mud.x;
  let alive = look.up.w;
  let count = u32(look.right.w);
  let bend = speck(p * .23, 0.);
  let fine = speck(p * .71 + .3, 0.);
  let shore = basin(p);
  var domes = 0.;
  var film = 0.;
  var rings = 0.;
  var pits = 0.;
  var fresh = 0.;
  var bands = 0.;
  var weight = .0001;
  for (var j = 0u; j < count; j++) {
    let v = look.vents[j];
    let R = v.z;
    let d = p - v.xy;
    let away = length(d);
    if (away > 7. * R + .3) { continue; }
    let u = v.w;
    let turn = floor(u);
    let age = u - turn;
    // On the bank there is nothing to boil.
    let wet = 1. - smoothstep(-.16, .02, basin(v.xy));
    let on = wet * alive;
    let seed = vec2f(chance(j, 0., 3u), chance(j, 0., 4u));
    let wave = speck(p * .34 + seed, 0.).rg - .5;
    let r = away / R * (1. + .34 * wave.x);
    // One bubble is never the size of the next.
    let own = .8 + .4 * chance(j, turn, 5u);
    let growth = sqrt(age) * smoothstep(0., .11, age);
    let W = own * growth;
    let q = r / max(W, .001);
    let tear = smoothstep(.9, .985, age);
    // A round cap that runs out into the mud without an edge.
    let cap = select(.51 * exp(-3.3 * (q - .86)), sqrt(max(0., 1. - q * q)), q < .86);
    let skin = R * W * (.8 - .3 * tear) * cap * on;
    // It tears open at the top and the rest falls back.
    let hole = tear * (.35 + .75 * tear) * W;
    let open = tear * (1. - smoothstep(hole * .72, hole, r * (1. + .5 * wave.y)));
    let dome = mix(skin, -.3 * R * W, open);
    if (dome > domes) { film = mix(film, on * smoothstep(1.02, .7, q) * (1. - tear), smoothstep(0., .02, dome - domes)); }
    domes = soften(domes, max(dome, 0.), .16 * R);
    pits = max(pits, on * open);
    // What the last bubble left: a crater whose lip runs outward.
    let was = step(1., u) * on;
    let past = .8 + .4 * chance(j, turn - 1., 5u);
    let sink = exp(-7. * age);
    let lip = (r - past * (.62 + .55 * sqrt(age))) / .2;
    rings += was * R * sink * .3 * exp(-lip * lip);
    pits = max(pits, was * sink * (1. - smoothstep(.3, .62, r / past)) * (1. - smoothstep(.0, .14, age) * .55));
    // Older ones follow it out as low folds.
    for (var k = 0; k < 3; k++) {
      let old = age + f32(k);
      if (u < old) { break; }
      let far = .95 + 1.05 * pow(old, .78);
      let s = (r + .5 * wave.y * old - far) / (.17 + .05 * old);
      rings += on * R * (.028 + .1 * clay) * exp(-.72 * old) * smoothstep(0., .3, old) * exp(-s * s);
    }
    let near = exp(-r * r * .3);
    fresh = max(fresh, on * near);
    let share = exp(-r * r * .5);
    bands += share * sin(5.2 * r - TAU * .82 * u + 7. * wave.x + 5. * seed.x) * on;
    weight += share;
    // At rest every vent is a small cone with a dimple.
    let still = (1. - alive) * wet;
    let cone = R * (.17 * exp(-pow((r - .62) / .3, 2.)) - .2 * exp(-r * r * 7.));
    rings += still * cone;
    fresh = max(fresh, still * .5 * exp(-r * r * 1.4));
  }
  // Mud that nothing stirs stands in lumps. Thin mud lies flat.
  let stiff = (.25 + .75 * clay) * (1. - .8 * fresh);
  let lumps = (bend.b - .5) * .085 * stiff + (fine.b - .5) * .03 * stiff + (bend.r - .5) * .05;
  var h = lumps + rings + domes - pits * .07;
  // The bank rises in steps of old mud.
  let bank = max(0., shore);
  let step_ = bank * 3.4 + (fine.r - .5) * .8;
  let stairs = (floor(step_) + smoothstep(.55, 1., fract(step_))) / 3.4;
  let ground = .03 + .3 * mix(bank, stairs, .55) + (bend.b - .5) * .2 + (fine.b - .5) * .08;
  h = mix(h, max(h, ground), smoothstep(-.09, .05, shore));
  // Ice lies flat.
  h = mix(h, .012 + .25 * h, .8 * smoothstep(.55, 1., look.forward.w) * (1. - smoothstep(-.1, .1, shore)));
  return vec4f(h, film - 2. * pits * (1. - film), fresh, bands / (weight + .25));
}

// ---- Its slopes, and how deep each place lies below what is around it ----
@group(0) @binding(3) var ground: texture_2d<f32>;
@group(0) @binding(4) var smoothly: sampler;
@fragment fn slopeFS(c: Corner) -> @location(0) vec4f {
  let size = vec2f(textureDimensions(ground));
  let e = 1. / size;
  let at = array<f32, 9>(
    height(c.uv + e * vec2f(-1., -1.)), height(c.uv + e * vec2f(0., -1.)), height(c.uv + e * vec2f(1., -1.)),
    height(c.uv + e * vec2f(-1., 0.)), height(c.uv), height(c.uv + e * vec2f(1., 0.)),
    height(c.uv + e * vec2f(-1., 1.)), height(c.uv + e * vec2f(0., 1.)), height(c.uv + e * vec2f(1., 1.)));
  let cell = look.land.zw / size;
  let slope = vec2f(at[2] + 2. * at[5] + at[8] - at[0] - 2. * at[3] - at[6], at[6] + 2. * at[7] + at[8] - at[0] - 2. * at[1] - at[2]) / (8. * cell);
  var wide = 0.;
  var near = 0.;
  for (var i = 0; i < 8; i++) {
    let turn = f32(i) * TAU / 8. + .2;
    let way = vec2f(cos(turn), sin(turn));
    near += max(-.02, height(c.uv + way * .05 / look.land.zw) - at[4]);
    wide += max(-.05, height(c.uv + way * .16 / look.land.zw) - at[4]);
  }
  return vec4f(slope, clamp(1. - near * 1.5 - wide * .75, .12, 1.25), 1.);
}
fn height(uv: vec2f) -> f32 { return textureSampleLevel(ground, smoothly, uv, 0.).r; }

// ---- The picture ----
@group(0) @binding(5) var slopes: texture_2d<f32>;
fn over(p: vec2f) -> vec2f { return (p - look.land.xy) / look.land.zw; }
// Low sun behind the basin, a little to the left.
const sun = vec3f(-.4915, .4696, -.7336);
const sunlight = vec3f(3.5, 2.86, 2.05);
fn sky(d: vec3f, rough: f32) -> vec3f {
  let y = max(0., d.y);
  let low = vec3f(1.12, .92, .70);
  let high = vec3f(.27, .36, .46);
  var c = mix(low, high, smoothstep(0., .62 + .3 * rough, y));
  // Hills behind the bank, soft in a rough mirror.
  c *= mix(.32, 1., smoothstep(-.02 - .3 * rough, .13 + .3 * rough, d.y + .05 * sin(d.x * 7. + 1.)));
  // A bright bank of steam in front of the sun.
  let side = dot(normalize(d.xz + vec2f(1e-4)), normalize(sun.xz));
  return c + vec3f(1.3, 1.08, .8) * pow(max(0., side), mix(9., 3., rough)) * exp(-pow((y - .3) / (.24 + .3 * rough), 2.)) * .8;
}
fn shine(n: vec3f, v: vec3f, l: vec3f, rough: f32) -> f32 {
  let h = normalize(v + l);
  let a = rough * rough;
  let nh = max(0., dot(n, h));
  let d = nh * nh * (a * a - 1.) + 1.;
  let nl = max(0., dot(n, l));
  let nv = max(.02, dot(n, v));
  let k = a * .5;
  let f = .035 + .965 * pow(1. - max(0., dot(v, h)), 5.);
  return min(24., a * a / (3.14159 * d * d) * f * nl / (4. * (nl * (1. - k) + k) * (nv * (1. - k) + k)));
}
// Cells for dry mud: the distance to the nearest crack, and a number for the plate.
fn plates(p: vec2f) -> vec2f {
  let i = vec2i(floor(p));
  let f = fract(p);
  var one = 9.;
  var two = 9.;
  var id = 0.;
  for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) {
    let cell = i + vec2i(x, y);
    let d = length(vec2f(f32(x), f32(y)) + .12 + .76 * vec2f(hash(cell, 7u), hash(cell, 8u)) - f);
    if (d < one) { two = one; one = d; id = hash(cell, 9u); } else if (d < two) { two = d; }
  } }
  return vec2f(two - one, id);
}
struct Print { @location(0) color: vec4f, @location(1) far: f32 }
@fragment fn mudFS(c: Corner) -> Print {
  let at = vec2f(c.uv.x * 2. - 1., 1. - c.uv.y * 2.);
  let ray = look.forward.xyz + at.x * look.right.xyz + at.y * look.up.xyz;
  let eye = look.eye.xyz;
  // From the highest that mud gets here down to the lowest.
  let near = (eye.y - .62) / -ray.y;
  let deep = (eye.y + .3) / -ray.y;
  let steps = 30.;
  let jitter = hash(vec2i(c.position.xy), 11u);
  var t = near;
  var before = near;
  for (var i = 0.; i < steps; i += 1.) {
    t = mix(near, deep, (i + jitter) / steps);
    let q = eye + ray * t;
    if (q.y < height(over(q.xz))) { break; }
    before = t;
  }
  for (var i = 0; i < 6; i++) {
    let m = .5 * (before + t);
    let q = eye + ray * m;
    if (q.y < height(over(q.xz))) { t = m; } else { before = m; }
  }
  let p = eye + ray * t;
  let uv = over(p.xz);
  let v = -normalize(ray);
  let here = textureSampleLevel(ground, smoothly, uv, 0.);
  let lie = textureSampleLevel(slopes, smoothly, uv, 0.);
  // Texels of the grain in one pixel, for the level that neither shimmers nor blurs.
  let pixel = t * 2. * look.right.x / look.burst.w;
  let shore = basin(p.xz);
  let dry = smoothstep(-.03, .1, shore);
  let clay = look.mud.x;
  let mineral = look.mud.y;
  let film = max(0., here.g);
  let pit = sat(-.5 * here.g);
  let fresh = here.b;
  let stiff = (1. - .85 * fresh) * (.35 + .65 * clay);

  // Small relief that the map has no room for.
  let l1 = log2(max(1., pixel * 256. * .9));
  let l2 = log2(max(1., pixel * 256. * 3.1));
  let e = .006;
  let g1 = speck(p.xz * .9, l1);
  let g2 = speck(p.xz * 3.1 + .4, l2);
  let gx = vec2f(speck((p.xz + vec2f(e, 0.)) * .9, l1).a - g1.a, speck((p.xz + vec2f(e, 0.)) * 3.1 + .4, l2).b - g2.b);
  let gz = vec2f(speck((p.xz + vec2f(0., e)) * .9, l1).a - g1.a, speck((p.xz + vec2f(0., e)) * 3.1 + .4, l2).b - g2.b);
  let bite = mix(vec2f(.022, .010) * stiff, vec2f(.05, .03), dry) * (1. - film);
  var slope = lie.xy + vec2f(dot(gx, bite), dot(gz, bite)) / e;

  // Wet mud, from thin and dark to thick and pale.
  let thin = vec3f(.050, .029, .018);
  let thick = vec3f(.335, .245, .172);
  var base = mix(thin, thick, pow(clay, 1.35));
  base *= .84 + .32 * g1.r;
  base = mix(base, base * vec3f(1.42, 1.32, 1.2), smoothstep(-.2, .9, here.a) * (.25 + .4 * clay));
  base = mix(base, base * vec3f(.55, .5, .47), smoothstep(.1, .9, -here.a) * .55);
  var rough = mix(.16, .34, clay) + .2 * (1. - fresh) * clay + .1 * (g1.b - .5);
  // The skin of a bubble is stretched thin and shines.
  base = mix(base, base * vec3f(1.12, 1.04, .97), film);
  rough = mix(rough, .11 + .1 * clay, film * .85);
  base *= 1. - .82 * pit;

  // White and yellow crust where nothing stirs, and all along the bank.
  let quiet = 1. - smoothstep(.02, .42, fresh + .25 * film);
  let patch_ = g1.g * .62 + speck(p.xz * .19 + .7, 0.).b * .55;
  let level = mix(1.12, .40, mineral);
  let salt = smoothstep(level, level + .13, patch_ + .34 * smoothstep(-.7, .06, shore) + .1 * lie.z) * mix(quiet, 1., dry) * smoothstep(0., .06, mineral);
  let cells = plates(p.xz * mix(5.2, 3.6, dry) + (g1.rg - .5) * .9);
  let small = plates(p.xz * 13. + (g1.gr - .5) * 1.2);
  let edge = max(pixel * 5., .05);
  let crack = max(1. - smoothstep(.0, edge + .035, cells.x), .55 * (1. - smoothstep(.0, edge * 2.4 + .02, small.x)));
  // The bank is the same mud, dried out.
  let baked = mix(vec3f(.27, .175, .108), vec3f(.44, .33, .225), .35 + .5 * clay) * (.7 + .45 * g2.r + .16 * cells.y);
  base = mix(base, baked, dry);
  let white = mix(vec3f(.83, .77, .64), vec3f(.80, .60, .22), smoothstep(.5, .68, g1.b + .25 * (g2.g - .5)) * .8) * (.82 + .3 * g2.r);
  base = mix(base, white, salt * .93);
  let brittle = max(dry, salt * .85);
  base *= 1. - crack * brittle * .78;
  slope += (cells.y - .5) * .24 * brittle * vec2f(cos(cells.y * 40.), sin(cells.y * 40.));
  rough = mix(rough, .78, brittle);

  // Ice grows in from the bank and between the vents.
  let cold = look.forward.w;
  let reach = .72 * g1.g + .4 * speck(p.xz * .31, 0.).r - .22 * fresh + .16 * smoothstep(-1.4, 0., shore);
  let frozen = smoothstep(0., .07, reach - mix(.98, .05, sqrt(cold))) * smoothstep(0., .02, cold);
  let sheet = plates(p.xz * 1.7 + (g1.rb - .5) * .7);
  let seam = 1. - smoothstep(0., .035 + pixel * 2., sheet.x);
  let rime = smoothstep(.42, .62, g2.r * .6 + g1.b * .5);
  let glass = mix(base * .5 + vec3f(.10, .17, .21), vec3f(.66, .77, .83), .38 + .5 * rime) + seam * .16;
  base = mix(base, glass, frozen * (1. - .45 * dry));
  slope = mix(slope, slope * .55 + (sheet.y - .5) * vec2f(.09, .05), frozen);
  rough = mix(rough, mix(.13, .5, rime), frozen);

  let n = normalize(vec3f(-slope.x, 1., -slope.y));
  let ao = lie.z;
  // Shade toward the viewer, with a soft end.
  var lit = 1.;
  for (var i = 1.; i < 11.; i += 1.) {
    let s = (i - .5 * jitter) * .052;
    let q = p + sun * s;
    lit = min(lit, 1. - sat((height(over(q.xz)) - q.y) / (.012 + .16 * s)));
  }
  lit *= 1. - .8 * pit;
  let nl = dot(n, sun);
  let wrap = sat((nl + .22) / 1.22);
  // A thin skin lets the light behind it through.
  let through = film * (1. - clay * .5) * pow(max(0., dot(-v, sun) * .5 + .5), 2.) * .5 * smoothstep(.95, .2, abs(n.y));
  let above = mix(vec3f(.30, .23, .17), vec3f(.46, .55, .64), .5 + .5 * n.y) * ao;
  var color = base * (sunlight * (wrap * lit + through) * .5 + above * 1.05);
  let mirror = reflect(-v, n);
  let nv = max(0., dot(n, v));
  let fresnel = .035 + (1. - rough * .7) * .965 * pow(1. - nv, 5.);
  let gloss = 1. - smoothstep(.3, .8, rough);
  color += sky(mirror, rough) * fresnel * mix(.35, 1.35, gloss) * mix(.35, 1., sat(ao)) * (1. - .8 * pit);
  color += sunlight * shine(n, v, sun, max(.07, rough)) * lit * mix(.2, .72, gloss);

  // The vent in the hand.
  if (look.burst.z >= 0.) {
    let h = look.vents[u32(look.burst.z)];
    let ring = abs(length(p.xz - h.xy) - max(.16, 1.24 * h.z));
    color = mix(color, vec3f(1.9, 1.5, .92), .92 * (1. - smoothstep(pixel * .9, pixel * 2.1, ring - .004)));
  }
  return Print(vec4f(color, 1.), t);
}
fn sat(x: f32) -> f32 { return clamp(x, 0., 1.); }

// ---- What flies: mud thrown by a burst, and vapor ----
@group(0) @binding(6) var depths: texture_2d<f32>;
struct Bit { @builtin(position) position: vec4f, @location(0) uv: vec2f, @location(1) @interpolate(flat) more: vec4f, @location(2) far: f32 }
const none = Bit(vec4f(2., 2., 2., 1.), vec2f(0.), vec4f(0.), 0.);
fn corner(i: u32) -> vec2f {
  let c = array<vec2f, 6>(vec2f(-1., -1.), vec2f(1., -1.), vec2f(-1., 1.), vec2f(-1., 1.), vec2f(1., -1.), vec2f(1., 1.));
  return c[i];
}
// Right, up and the distance along the ray for a point of the basin.
fn seen(p: vec3f) -> vec3f {
  let d = p - look.eye.xyz;
  let far = dot(d, look.forward.xyz);
  return vec3f(dot(d, look.right.xyz) / dot(look.right.xyz, look.right.xyz), dot(d, look.up.xyz) / dot(look.up.xyz, look.up.xyz), 0.) / far + vec3f(0., 0., far);
}
fn span(j: u32) -> f32 { return look.spans[j / 4u][j % 4u]; }
const clods = 9u;
@vertex fn clodVS(@builtin(vertex_index) i: u32, @builtin(instance_index) id: u32) -> Bit {
  let j = id / clods;
  let k = id % clods;
  let v = look.vents[j];
  // A burst comes near the end of a bubble, and its mud lands in the time of the next.
  let u = v.w + .06;
  let turn = floor(u);
  let r = vec4f(chance(j, turn, 20u + 4u * k), chance(j, turn, 21u + 4u * k), chance(j, turn, 22u + 4u * k), chance(j, turn, 23u + 4u * k));
  let speed = look.burst.x * (.62 + .75 * r.x) * 1.15;
  let most = f32(clods) * sat(.25 + .5 * look.burst.x);
  if (turn < 1. || f32(k) > most * (.6 + .4 * r.w) || look.up.w < .05 || basin(v.xy) > -.05 || speed < .05) { return none; }
  let t = (u - turn) * span(j);
  let turned = TAU * (f32(k) / f32(clods) + .3 * r.y);
  let out = vec2f(cos(turned), sin(turned));
  let y = .35 * v.z + speed * t - .5 * look.burst.y * t * t;
  if (y < -.02) { return none; }
  let p = vec3f(v.x, y, v.y) + vec3f(out.x, 0., out.y) * (.25 * v.z + (.2 + .42 * r.z) * speed * t);
  let size = v.z * (.045 + .1 * r.w * r.w) + .006;
  let flight = vec3f(out.x * (.2 + .42 * r.z) * speed, speed - look.burst.y * t, out.y * (.2 + .42 * r.z) * speed);
  let a = seen(p);
  let b = seen(p + flight * .02);
  let shape = length(look.right.xyz) / length(look.up.xyz);
  var way = (b.xy - a.xy) * vec2f(1., 1. / shape);
  way = select(vec2f(0., 1.), normalize(way), length(way) > 1e-5);
  let pull = 1. + min(1.3, .55 * length(flight));
  let c = corner(i);
  let q = (way * c.y * pull + vec2f(way.y, -way.x) * c.x / sqrt(pull)) * size / (a.z * length(look.right.xyz));
  return Bit(vec4f(a.xy + q * vec2f(1., shape), 0., 1.), c, vec4f(way, r.x, size), a.z);
}
fn hidden(position: vec4f, far: f32) -> f32 {
  return textureLoad(depths, vec2i(position.xy), 0).r - far;
}
@fragment fn clodFS(b: Bit) -> @location(0) vec4f {
  let r = dot(b.uv, b.uv);
  if (r > 1. || hidden(b.position, b.far) < -.02) { discard; }
  let z = sqrt(1. - r);
  let side = vec2f(b.more.y, -b.more.x) * b.uv.x + b.more.xy * b.uv.y;
  let n = normalize(normalize(look.right.xyz) * side.x + normalize(look.up.xyz) * side.y - normalize(look.forward.xyz) * z);
  let base = mix(vec3f(.045, .027, .017), vec3f(.30, .22, .155), pow(look.mud.x, 1.35));
  let v = -normalize(look.forward.xyz);
  let light = base * (sunlight * .5 * sat((dot(n, sun) + .25) / 1.25) + vec3f(.36, .4, .43) * (.6 + .4 * n.y));
  let f = .04 + .96 * pow(1. - max(0., dot(n, v)), 5.);
  return vec4f(light + sky(reflect(-v, n), .25) * f + sunlight * shine(n, v, sun, .22) * .6, smoothstep(1., .82, r));
}

const puffs = 7u;
@vertex fn vaporVS(@builtin(vertex_index) i: u32, @builtin(instance_index) id: u32) -> Bit {
  let j = id / puffs;
  let k = id % puffs;
  let v = look.vents[j];
  let thick = look.mud.z;
  if (thick < .004 || basin(v.xy) > -.05) { return none; }
  let own = vec3f(chance(j, f32(k), 60u), chance(j, f32(k), 61u), chance(j, f32(k), 62u));
  let life = 2.7 + 1.6 * own.x;
  let clock = look.eye.w / life + own.y;
  let t = fract(clock);
  let sway = vec3f(chance(j, f32(k) + 9. * floor(clock), 63u), chance(j, f32(k) + 9. * floor(clock), 64u), 0.) - .5;
  let wind = look.mud.w;
  let p = vec3f(v.x + (sway.x * .5 + .16 * wind) * t * 1.6 + sway.x * v.z, .1 + v.z * .5 + t * (.75 + .6 * own.z), v.y + sway.y * .5 * t);
  let size = (.13 + .55 * v.z) * (.8 + .5 * own.z) + t * .62;
  let a = seen(p);
  let shape = length(look.right.xyz) / length(look.up.xyz);
  let c = corner(i);
  let q = c * vec2f(1., 1.25) * size / (a.z * length(look.right.xyz));
  let strength = thick * smoothstep(0., .16, t) * pow(1. - t, 1.4) * (.45 + .55 * sat(v.z * 5.));
  return Bit(vec4f(a.xy + q * vec2f(1., shape), 0., 1.), c, vec4f(own.x * 7. + own.y, strength, t, size), a.z);
}
@fragment fn vaporFS(b: Bit) -> @location(0) vec4f {
  let r = dot(b.uv, b.uv);
  let gap = hidden(b.position, b.far);
  if (r > 1. || gap < 0.) { discard; }
  let q = b.uv * .13 * (1. + b.more.w) + vec2f(b.more.x, b.more.x * .37);
  let clock = look.eye.w;
  let fold = speck(q * .8 + vec2f(.013, .021) * clock, 1.).rg - .5;
  let cloud = speck(q * 1.7 + fold * .34 + vec2f(0., .045) * clock, 0.).r;
  let body = (1. - r) * (1. - r) * smoothstep(.36 + .16 * b.more.z, .74, cloud + .12 * (1. - r));
  let soft = sat(gap / .35);
  let bright = mix(vec3f(.60, .58, .55), vec3f(1.55, 1.36, 1.10), .35 + .65 * smoothstep(.4, .75, cloud));
  let a = 1. - exp(-1.25 * b.more.y * body * soft);
  return vec4f(bright, a);
}

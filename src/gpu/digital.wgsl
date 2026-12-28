// Five-row, three-column bitmap type set. A single integer stores one glyph.
// Leave a full column of negative space so adjacent characters stay distinct.
fn terminalLetter(symbol: u32, st: vec2f, softness: f32) -> f32 {
  let cells =
    array<u32, 50>(
      0x7b6fu,
      0x2a97u,
      0x73e7u,
      0x73cfu,
      0x5bc9u,
      0x79cfu,
      0x79efu,
      0x7292u,
      0x7befu,
      0x7bcfu,
      0x0410u,
      0x0010u,
      0x0080u,
      0x01c0u,
      0x05d0u,
      0x71c7u,
      0x5f7du,
      0x2ebau,
      0x5555u,
      0x550au,
      0x1324u,
      0x4849u,
      0x1511u,
      0x4454u,
      0x5f6fu,
      0x6dadu,
      0x3923u,
      0x6b6eu,
      0x79a7u,
      0x69ffu,
      0x3febu,
      0x5f6du,
      0x2feau,
      0x126bu,
      0x5dadu,
      0x4927u,
      0x5fedu,
      0x7b6du,
      0x2b6au,
      0x6ba4u,
      0x356bu,
      0x6badu,
      0x39ceu,
      0x7492u,
      0x5b6fu,
      0x5b6au,
      0x5bfdu,
      0x5aadu,
      0x5a92u,
      0x72a7u,
    );
  let cell = st * vec2f(4., 6.) - .5;
  if (any(cell < vec2f(0.)) || any(cell >= vec2f(3., 5.))) {
    return 0.;
  }
  let bit = 14u - u32(cell.y) * 3u - u32(cell.x);
  let activeDot = f32((cells[symbol % 50u] >> bit) & 1u);
  let edge = abs(fract(cell) - .5);
  return activeDot * (1. - smoothstep(.345, .51 + softness, max(edge.x, edge.y)));
}

fn terminalInk(value: f32) -> vec3f {
  let ink = .52 + .48 * cos(value + vec3f(0., -2.094395, 2.094395));
  return ink * ink;
}

fn digitalSky(coord: vec2f, rough: f32) -> vec3f {
  let base = vec3f(.001, .004, .009);
  let t = g.eye.w;
  let scroll = t * g.code.y;
  let wall = g.horizon.x == 14.;
  var color = base;
  for (var j = 0; j < i32(g.terminal.w); j++) {
    let f = f32(j);
    let density = g.code.z * (1. + .5 * f);
    let rows = 2. * density;
    let columns = round(3.1 * rows);
    let drift =
      g.scanline.x * (coord.y - .5) * .44 + .009 * g.scanline.y * sin(coord.y * 17. + scroll * .43 + f);
    let x = fract(coord.x + drift + .148 * f) * columns;
    let lane = floor(x);
    let seed = hash(lane + 21.18 * f);
    if (seed > g.terminal.x) {
      continue;
    }
    let clock = (.72 + seed * .77) * scroll;
    let y = coord.y * rows + hash(lane + 110.) * 68. - select(clock * .42, scroll * .7, wall);
    let id = lane + floor(y) * 421. + 27. * f;
    let advance = floor(t * g.terminal.z * (.25 + .75 * hash(id + 31.)));
    let random = hash(id + advance * 31.);
    var text = u32(random * 50.);
    let span = 9. + 32. * seed;
    let distance = fract((clock * 7.1 + seed * 321. - floor(y)) / span) * span;
    var strength = exp(-distance / (.1 + g.code.w * span * .36));
    let head = 1. - smoothstep(.15, 1.2, distance);
    if (wall) {
      let band = fbm(vec2f(lane * .04, floor(y) * .086) + scroll * vec2f(.043, -.028));
      let pulse = .5 + .5 * sin(band * 21. + scroll * .82);
      text = select(10u + u32(random * 14.), 24u + u32(random * 26.), pulse > .41);
      strength = .085 + 1.1 * pulse * pulse;
    }
    let pixel = clamp(rows * 2. / g.screen.y + rough * 6. + g.skyGrade.z * .19, 0., 1.);
    let mark = terminalLetter(text, fract(vec2f(x, y)), pixel);
    let lum = mix(mark, .23, smoothstep(.14, 1., pixel));
    let halo = exp(-7. * dot(fract(vec2f(x, y)) - .5, fract(vec2f(x, y)) - .5));
    let tint = terminalInk(g.code.x + g.scanline.w * 6.283 * (seed - .5));
    let wave = 1. + g.scanline.z * cos(31. * coord.y - 2.26 * scroll);
    color +=
      g.terminal.y
        * wave
        * strength
        * (lum + .108 * halo)
        * mix(tint, vec3f(.9, 1., .98), head * select(.88, .13, wall))
        / (1. + 1.32 * f);
  }
  return color;
}

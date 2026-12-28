// The two inserts operate on the developed picture, before PHiLTER and
// transitions. Feedback is local to each insert. Never feed the display back.
// The water reveal in A/B uses alpha for the transition weight. Keep it
// at the original screen pixel even when the RGB samples move.
fn videoInput(position: vec2f) -> vec4f {
  return textureLoad(hdr, vec2i(position), 0);
}

fn videoReturn(uv: vec2f) -> vec3f {
  return textureSampleLevel(trailHistory, linear, clamp(uv, vec2f(0.), vec2f(1.)), 0.).rgb;
}

// Sort eight neighbouring RGB samples by luminance. Keep chroma attached
// to each sample, with a stable tie break, and interpolate between ranks.
fn sortRun(uv: vec2f) -> vec3f {
  let stepX = max(1., g.bash.y * 2.) / g.screen.x;
  let x = uv.x / stepX;
  var strip: array<vec3f, 8>;
  for (var i = 0; i < 8; i++) {
    let c = sampleHDR(vec2f((floor(x / 8.) * 8. + f32(i) + .5) * stepX, uv.y));
    var j = i;
    while (j > 0 && luma(strip[j - 1]) > luma(c)) {
      strip[j] = strip[j - 1];
      j--;
    }
    strip[j] = c;
  }
  let rank = clamp(fract(x / 8.) * 8. - .5, 0., 7.);
  return mix(strip[i32(rank)], strip[min(7, i32(rank) + 1)], fract(rank));
}

@fragment
fn dataBusFS(pixel: Quad) -> @location(0) vec4f {
  let q = filmPixel(pixel);
  let dry = videoInput(pixel.pos.xy);
  var wet = g.damage.x;
  if ((u32(g.coverage.x) & 32u) != 0u) {
    wet *= zoneLevel(coverageAt(q.uv), 5u);
  }
  if (wet <= 0.) {
    return dry;
  }
  // A single hash per block and packet holds a fault steady across pixels and redraws.
  // Use whole-film coordinates so a still assembled from several exposures has one
  // continuous block grid.
  let clock = floor(g.packet.w) + g.signal.y;
  let pitch = max(vec2f(4.), vec2f(24. * g.bash.y, g.bash.x));
  let id = floor(q.pos.xy / pitch);
  let rnd = hash(dot(id, vec2f(53., 137.)) + clock);
  var uv = q.uv;
  if (g.dataBus.y > 0.) {
    // Mis-address entire groups of words together, including a line carry.
    let stride = u32(g.screen.x);
    let addr = u32(q.pos.y) * stride + u32(q.pos.x);
    let bit = u32(3. + 11. * hash(id.y * 37. + clock));
    let fault = addr ^ (1u << bit);
    if (rnd < g.dataBus.y) {
      uv = fract((vec2f(f32(fault % stride), f32(fault / stride)) + .5) / g.screen.xy);
    }
  }
  var c = sampleHDR(uv);
  if (g.dataBus.x > 0.) {
    c = mix(c, sortRun(uv), g.dataBus.x);
  }
  if (g.dataBus.z > 0.) {
    // A left rotate puts the bits lost at the top back in at the bottom. With one
    // bit, adjacent greys 127 and 128 become 254 and 1. Four bits swap the two hex
    // digits, leaving all sixteen repeated digits (00, 11, …, FF) unchanged.
    let n = vec3u(u32(g.dataBus.z));
    let bytes = vec3u(round(satColor(c) * 255.));
    c = vec3f(((bytes << n) | (bytes >> (vec3u(8u) - n))) & vec3u(255u)) / 255.;
  }
  if (g.dataBus.w > 0.) {
    let levels = exp2(1. + floor(6. * (1. - g.dataBus.w))) - 1.;
    c = mix(c, satColor(round(c * levels + ordered4(q.pos.xy)) / levels), g.dataBus.w);
  }
  if (g.videoPass.z > 0.) {
    let old = videoReturn(q.uv);
    if (g.packet.y > 0.) {
      // Estimate translation from the brightness residual along the local
      // image gradient. Advect old blocks beyond the estimate on purpose.
      let center = (id + .5) * pitch / g.screen.xy;
      let dx = vec2f(2., 0.) / g.screen.xy;
      let dy = vec2f(0., 2.) / g.screen.xy;
      let grad =
        vec2f(
          luma(sampleHDR(center + dx) - sampleHDR(center - dx)),
          luma(sampleHDR(center + dy) - sampleHDR(center - dy)),
        );
      let delta = luma(sampleHDR(center) - videoReturn(center));
      // Along a gradient of length s the unclamped displacement scales as
      // s/(s²+.002). It peaks at s = √.002, away from both flat areas and sharp
      // edges. With delta=.1 and full strength that's .559 blocks. The clamp
      // limits each axis to a block.
      let v = clamp(grad * delta / (dot(grad, grad) + .002), vec2f(-2.), vec2f(2.));
      let other = videoReturn(q.uv + v * pitch * .5 * g.packet.y / g.screen.xy);
      c = mix(c, other, .97 * g.packet.y);
    }
    if (rnd < g.packet.x) {
      c = mix(c, old, .995);
    }
  }
  return vec4f(mix(dry.rgb, c, wet), dry.a);
}

// NTSC-like quadrature modulation at four samples per colour cycle.
// A short symmetric FIR rejects the carrier. Delaying the colour branch
// moves chroma relative to luma. Fine luma detail leaks into I and Q.
fn encodeWire(c: vec3f, axis: vec2f) -> f32 {
  let y = dot(c, vec3f(.299, .587, .114));
  let iq = vec2f(dot(c, vec3f(.596, -.274, -.322)), dot(c, vec3f(.211, -.523, .312)));
  return y + dot(iq, axis);
}

fn decodeWire(uv: vec2f, offset: vec2f, angle: f32, delay: f32, phase: f32) -> vec3f {
  var axis = vec2f(-sin(angle), cos(angle));
  let rot = mat2x2f(cos(phase), sin(phase), -sin(phase), cos(phase));
  var iq = vec2f(0.);
  var y = 0.;
  for (var k = -3; k <= 3; k++) {
    // The weights 1, 2, 3, 4, 3, 2, 1 sum to 16. With a quarter turn per tap, opposite
    // phases get equal weight. On a solid colour the carrier cancels, leaving the
    // original luma in y.
    let tap = f32(4 - abs(k)) / 16.;
    let pos = uv + offset * f32(k);
    let cv = encodeWire(sampleHDR(pos), axis);
    y += tap * cv;
    let chroma = encodeWire(sampleHDR(pos - delay * offset), axis);
    // Project the delayed signal back onto the carrier. Each squared carrier component
    // averages to one half over a cycle, hence the factor of two.
    iq += axis * chroma * (2. * tap);
    axis = vec2f(-axis.y, axis.x);
  }
  // Grey stripes .5 + .25 cos(πk/2) sit on the carrier. At zero angle, delay and
  // phase, Y=.5, I=.25 and Q=0. The next line reverses I, so even a monochrome
  // input can show coloured fringes. One tap of delay rotates the detail into Q.
  iq = rot * iq;
  return y + vec3f(dot(iq, vec2f(.956, .621)), dot(iq, vec2f(-.272, -.647)), dot(iq, vec2f(-1.106, 1.703)));
}

fn videoLattice(p: vec2f, voice: f32, f: f32, t: f32, y: f32) -> vec3f {
  let a = 6.2831853 * f;
  let phase = p * a;
  let cross = sin(phase.y + t * .7);
  if (voice == 6.) {
    let beat = cos(phase.x * .992 + phase.y * .076 + t * .83);
    return vec3f(.5 + .25 * (beat + sin(phase.x)));
  }
  if (voice == 7.) {
    return .5 + .5 * cos(vec3f(0., 2.1, 4.2) + a * y + t * .31);
  }
  if (voice == 9.) {
    return .5 + .5 * cos(vec3f(0., .8, 1.6) + a * length(p) + sin(t * .36));
  }
  if (voice == 10.) {
    // A vector trace with a luminous core and phosphor skirt.
    let wave = .26 * sin(phase.x * .5 + t) * cos(phase.x * .12 - t * .4);
    let d = abs(p.y - wave - .04 * (y - .5));
    return vec3f(.29, 1., .64) * (exp(-d * 210.) + exp(-d * 47.) * .56) + vec3f(.01, .055, .036);
  }
  if (voice == 5.) {
    let rings = cos(a * length(p) + t);
    return .5 + .5 * vec3f(rings, sin(phase.x + cross), cos(phase.y - t));
  }
  if (voice == 11.) {
    let pipes = sin(phase.x + sin(t + phase.y * .1));
    return (.5 + .5 * cos(vec3f(0., 2.1, 4.2) + phase.x * .2 + 2. * t)) * smoothstep(-.8, .6, pipes);
  }
  return .5 + .5 * sin(phase.x + vec3f(0., 2.094, 4.189) + cross * (1. + 3. * y) + t);
}

@fragment
fn videoRackFS(pixel: Quad) -> @location(0) vec4f {
  let q = filmPixel(pixel);
  let dry = videoInput(pixel.pos.xy);
  let voice = g.rack.x;
  let wire = g.rack.y;
  let seed = g.rack.w;
  let t = g.eye.w;
  let timing = t + .071 * seed;
  let size = g.screen.xy;
  let row = floor(q.pos.y);
  let p = (q.uv - .5) * vec2f(size.x / size.y, 1.);
  let line = hash(row + floor(t * 30.) * 131. + seed);
  let snow = hash(dot(floor(q.pos.xy), vec2f(1., 217.)) + seed + floor(t * 30.) * 51.);
  let rx = g.receiver;
  let dec = g.decoder;
  let osc = g.lattice;
  var wet = g.rack.z;
  if (wire == 6.) {
    let z = coverageAt(q.uv);
    wet *= sat(z.dry.w + z.wet.x + z.wet.y);
  }
  if (wet <= 0.) {
    return dry;
  }
  // A free-running vertical offset gives the flyback its own
  // blanking interval between consecutive fields.
  let roll = fract(q.uv.y + select(0., g.packet.z, rx.y != 0.));
  var uv = vec2f(q.uv.x, roll);
  let phase = roll * 16. - timing * 1.3;
  let hum = sin(phase + sin(phase * 2.3) * .36);
  let pull = pow(max(0., cos(phase * .5)), 12.) * (line - .5);
  var slip = .055 * hum + .18 * pull + .005 * (line - .5);
  if (wire == 5.) {
    // A leaky line-lock detector. The last few received sync tips pull
    // the following lines together, strongest just after a noise burst.
    var lock = 0.;
    for (var i = 0; i < 8; i++) {
      let scan = row - f32(i);
      let tip = hash(scan + floor(t * 30.) * 131. + seed);
      lock += exp(-.39 * f32(i)) * max(0., tip - .72);
    }
    slip += (.09 * sin(timing * 2. + roll * 95.) + .2 * lock) * (.4 + rx.z + abs(rx.w));
  }
  if (voice == 4.) {
    slip += .14 * sin(roll * 11. + 2. * timing + luma(dry.rgb) * 3.);
  }
  uv.x = fract(uv.x + rx.x * slip);
  let dx = vec2f(1. / size.x, 0.);
  var c = sampleHDR(uv);
  if (dec.x > 0. || dec.y != 0.) {
    // A pixel advances the carrier by π/2. Two extra steps per row reverse the chroma
    // phase on adjacent lines. The seed shifts the whole pattern together.
    let angle = (floor(q.pos.x) + row * 2.) * 1.57079633 + fract(seed * .013) * 6.2831853;
    let crawl = select(0., sin(roll * 120. + t * 4.) * .17, wire == 1.);
    let compositeSignal = decodeWire(uv, dx * (1. + dec.x * 1.7), angle + crawl, dec.x * 7., dec.y);
    let leak = select(.0, .84, wire == 1.);
    c = mix(c, compositeSignal, sat(leak + dec.x * 1.8 + abs(dec.y)));
  }
  if (rx.w != 0.) {
    let echo = sampleHDR(uv - dx * (3. + abs(rx.w) * size.x * .046));
    c += rx.w * .68 * (echo - c * .65);
  }
  if (rx.z > 0.) {
    let burst = step(.98 - rx.z * .08, line);
    c = mix(c, vec3f(snow + .18 * burst), sat(rx.z * (1. + burst)));
  }
  var gain = osc.z;
  var back = vec3f(0.);
  if (g.videoPass.w > 0. && gain > 0.) {
    let held = g.rescan.z > 0.;
    let r = osc.w * select(.122, 1.3, held);
    let turn = mat2x2f(cos(r), sin(r), -sin(r), cos(r));
    let mag = 1. - abs(osc.w) * select(.13, .41, held);
    let z = turn * p * mag * vec2f(size.y / size.x, 1.) + .5;
    back = videoReturn(z);
    if (voice == 9.) {
      back = max(back, videoReturn(z + dx * 3.)) * vec3f(.99, 1., 1.022);
    }
    if (held) {
      // A captured frame stays still. Reposition its read head under the live
      // image without printing the transform back into storage.
      c = mix(c, back, gain);
      gain = 0.;
    } else if (wire == 3.) {
      // Resistive video feedback. With the return before the nonlinearity,
      // a tiny highlight can open successive contours around the wet path.
      c = mix(c, back, gain * .89);
      if (voice == 3.) {
        c += gain * .23 * (back - back * back);
      }
    }
  } else {
    gain = 0.;
  }
  if (dec.w > 0.) {
    // The centre minus the average of the two neighbours, doubled. Flat areas cancel,
    // while either side of an edge gets a correction of opposite sign.
    let hi = 2. * sampleHDR(uv) - sampleHDR(uv - dx * 2.) - sampleHDR(uv + dx * 2.);
    c += hi * dec.w * 1.8;
  }
  if (dec.z > 0.) {
    let bias = select(.0, 2. * luma(c), wire == 2.);
    let drive = 1. + dec.z * (5. + bias);
    // The fractional part repeats the ramp. Reflecting each period about its midpoint
    // makes a triangle, so increasing drive adds reversals instead of clipping the
    // highlights.
    let folded = 1. - abs(fract((c - .5) * (.5 * drive) + .25) * 2. - 1.);
    c = mix(c, folded, sat(dec.z * 3.));
  }
  if (osc.x > 0.) {
    let y = luma(c);
    let grid = videoLattice(p, voice, osc.y, timing, y);
    var injection = osc.x;
    if (wire == 4.) {
      injection *= smoothstep(.16, .65, y);
    }
    c = mix(c, select(grid, c * grid * 2., wire == 7.), injection);
  }
  if (wire != 3. && gain > 0.) {
    c = mix(c, max(c * .48, back), gain * .99);
  }
  if (rx.y != 0.) {
    c *= mix(1., smoothstep(.003, .016, roll), sat(abs(rx.y) * 50.));
  }
  return vec4f(mix(dry.rgb, satColor(c), wet), dry.a);
}

// RIFT. Sweep across the image from top to bottom. Each pair of sweeps forms
// a strip. The advancing beam can cover an earlier line when the raster folds.
struct Sweep {
  @builtin(position) pos: vec4f,
  @location(0) row: f32,
  @location(1) voltage: f32,
  @location(2) colour: vec3f,
}

@vertex
fn rescanVS(@builtin(vertex_index) point: u32, @builtin(instance_index) sweep: u32) -> Sweep {
  // Even and odd vertices alternate between adjacent scan lines. Each pair advances one
  // column. The draw in renderer.ts includes both endpoints, so the last pair lands at
  // u = 1.
  let row = f32(sweep + (point & 1u));
  let uv = vec2f(f32(point >> 1u) / g.rescan.w, row / g.rescan.y);
  let dx = vec2f(.76 / g.rescan.w, 0.);
  // Limited beam bandwidth smooths very bright single-pixel spikes.
  let rgb = (sampleHDR(uv - dx) + sampleHDR(uv) * 2. + sampleHDR(uv + dx)) * .25;
  let volts = sat(luma(rgb));
  // 4y(1−y) pins the top and bottom. Halfway down at full lift, white rises .245 ×
  // .64 = .1568 picture heights and black falls .245 × .36 = .0882. A voltage of
  // .36 stays put.
  let frame = 4. * uv.y * (1. - uv.y);
  let lift = .245 * (volts - .36) * frame * g.rescan.x;
  let p = passUV(uv - vec2f(0., lift));
  return Sweep(vec4f(2. * p.x - 1., 1. - 2. * p.y, 0., 1.), row, volts, rgb);
}

@fragment
fn rescanFS(beam: Sweep) -> @location(0) vec4f {
  let uv = filmUV(beam.pos.xy / vec2f(textureDimensions(hdr)));
  let dry = videoInput(beam.pos.xy);
  // row is measured in scan lines. Divide distance to the nearest line by its change
  // per screen pixel so the bright core and wider glow keep their apparent thickness as
  // the mesh stretches.
  let width = max(.018, fwidth(beam.row));
  let d = abs(beam.row - round(beam.row)) / width;
  let energy = exp(-d * d * 2.7) + .23 * exp(-d * d * .24);
  let ink = mix(vec3f(.022, .14, .24), vec3f(.12, .98, .83), smoothstep(.04, .46, beam.voltage));
  let filament = mix(ink, vec3f(1., .82, .47), smoothstep(.52, .92, beam.voltage));
  let light = filament * energy + beam.colour * vec3f(.11, .17, .22) + vec3f(.004, .012, .024);
  var amount = g.rack.z * smoothstep(0., .48, g.rescan.x);
  if (g.rack.y == 6.) {
    let z = coverageAt(uv);
    amount *= sat(z.dry.w + z.wet.x + z.wet.y);
  }
  return vec4f(mix(dry.rgb, satColor(light), amount), dry.a);
}

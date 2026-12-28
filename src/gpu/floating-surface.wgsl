// The active wave buffer also supplies the rock wet line. Read its four
// neighbouring vertices once per sample and match the diagonal in gridIndices.
@group(0) @binding(6) var<storage, read> surfaceWaves: array<vec4f>;

fn floatingSurface(xz: vec2f) -> vec3f {
  let cell = g.detail.x / g.pool.x;
  let q = clamp((xz - vec2f(0., g.pool.y)) * cell + .5 * g.detail.x, vec2f(0.), vec2f(g.detail.x - 1.001));
  let n = u32(g.detail.x);
  var at = u32(q.y) * n + u32(q.x);
  var f = fract(q);
  let other = f.x + f.y > 1.;
  if (other) {
    at += n + 1u;
    f = 1. - f;
  }
  let ii = select(at + 1u, at - 1u, other);
  let jj = select(at + n, at - n, other);
  let a = surfaceWaves[at];
  let b = surfaceWaves[ii];
  let c = surfaceWaves[jj];
  let dx = b.x - a.x;
  let dz = c.x - a.x;
  let wave = vec3f(a.x + dx * f.x + dz * f.y, vec2f(dx, dz) * cell * select(1., -1., other));
  let t = g.eye.w;
  let feed = arrivalFlow(1.) * flowPulse(-g.fallPace.z);
  let delta = landing(xz, g.jetFlight.x, landingSpeed(), g.ice.x, g.impactSpan, g.impactAxis);
  let ring = plungeRing(delta, feed);
  let scale = g.waves.x * (1. - g.crystal.w * smoothstep(.35, .96, g.ice.x));
  let foam = max(0., a.z + (b.z - a.z) * f.x + (c.z - a.z) * f.y);
  let lift = g.bubbleBody.z * g.bubbleSkin.x * openWater() * g.fx.y * foam * (.23 + .77 * foamLiquid(a.w));
  let longWave = poolSwell(xz) + impactWakes(xz, t) + wave;
  let level = longWave * scale + whirlSurface(xz) + vec3f(scale * ring + lift, 0., 0.);
  if (g.checkTone.y > 0.) {
    let floor = floorSample(xz);
    let ease = smoothstep(.0, .21, floor.y);
    let rise = clamp(ease * level.x, -.45 * floor.y, .45 * floor.y);
    return vec3f(floor.x + floor.y + rise, floorGradient(xz, 1.) + ease * level.yz);
  }
  return level;
}

// Negative foam marks exposed terrain. Conserved films also have a dry
// front within open cells, so check the water column there as well.
fn floatingWet(xz: vec2f) -> bool {
  let uv = (xz - vec2f(0., g.pool.y)) / g.pool.x + .5;
  if (any(uv < vec2f(0.)) || any(uv >= vec2f(1.))) {
    return false;
  }
  let n = u32(g.detail.x);
  let cell = min(vec2u(round(uv * g.detail.x)), vec2u(n - 1u));
  if (surfaceWaves[cell.y * n + cell.x].z < 0.) {
    return false;
  }
  return g.checkTone.y <= 0. || floorSample(xz).y >= .0001;
}

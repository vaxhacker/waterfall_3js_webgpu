// Lichen as a thin skin of its own over the stone, under the moss.
struct Crusted {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) normal: vec3f,
  @location(2) ground: vec2f, // bare of water, share
}

fn crustRaise(p: vec3f, n: vec3f, share: f32, bare: f32) -> Crusted {
  // Just clear of the stone, a little more with distance so that they never flicker.
  let raised = p + n * (.0012 + .00035 * length(p - g.eye.xyz));
  return Crusted(clip(raised), raised, n, vec2f(bare, share));
}

fn crustOf(v: Mossy, share: f32) -> Crusted {
  if (v.ground.x <= 0.) {
    return Crusted(v.pos, v.p, v.normal, vec2f(0.));
  }
  let p = v.p - v.normal * v.ground.x;
  return crustRaise(p, v.normal, share, mossScour(p));
}

@vertex
fn lichenBankVS(v: Geometry) -> Crusted {
  let m = mossBank(v, false);
  return crustOf(m, m.ground.w);
}

@vertex
fn lichenBesideVS(v: Geometry) -> Crusted {
  let m = mossBank(v, false);
  var bank = crustOf(m, m.ground.w);
  bank.ground.x *= 1. - slideWets(m.p - m.normal * m.ground.x);
  return bank;
}

@vertex
fn lichenScanVS(v: Geometry, i: Instance) -> Crusted {
  return crustOf(mossScan(v, i), 1.);
}

@vertex
fn lichenRootVS(v: Geometry) -> Crusted {
  return crustOf(mossRoot(v), 1.);
}

// Lichen wants stone that dries, further from the water of a slide than moss.
@vertex
fn lichenSlideVS(v: Geometry) -> Crusted {
  let p = warp(v.p);
  return crustRaise(p, v.n, 1., smoothstep(.2, .6, slideAway(p, v.n, v.kind.y)) * mossShore(p));
}

// Which kind stands here in the wild mix.
fn lichenKindAt(p: vec3f, n: vec3f, ground: f32) -> u32 {
  let kind = u32(moss.kind.y);
  if (kind != MIXED) {
    return kind;
  }
  let drift =
    vec2f(faceNoise(p, n, 1.7, 83.), faceNoise(p, n, 1.7, 97.)) + .22 * (faceNoise(p, n, 11., 5.) - .5);
  if (drift.x + .35 * (ground - .5) > .66) {
    return SUNBURST;
  }
  return select(MAPPED, ROSETTE, drift.y - .4 * (ground - .5) > .53);
}

@fragment
fn lichenFS(v: Crusted) -> ZonePixel {
  let pixel = min(length(dpdx(v.p)), length(dpdy(v.p))) * g.sampling.x;
  if (g.detail.z > 0. && v.p.y < poolStage()) {
    discard;
  }
  let n = normalize(v.normal);
  let view = normalize(scenePoint(g.eye.xyz) - v.p);
  let place = mossGround(v.p, n);
  let cover = moss.crust.x * v.ground.y * v.ground.x;
  let hold = crustHold(v.p, n, place.y, cover);
  if (hold <= 0.) {
    discard;
  }
  let kind = lichenKindAt(v.p, n, place.y);
  let damp = g.fx.x * max(g.weather.z * .83, 1. - smoothstep(.0, .3, v.p.y - poolStage()));
  var s = lichenSkin(kind, v.p, n, damp, moss.kind.w, hold, .42 * moss.crust.y, moss.crust.w, pixel);
  if (s.cover < .02) {
    discard;
  }
  // The close detail: plates and fruit, wrinkles, or open discs.
  let layer = select(select(6u, 7u, kind == SUNBURST), 5u, kind == MAPPED);
  let near = 1. - smoothstep(.0009, .0036, pixel);
  if (near > 0.) {
    let width = select(select(.1, .05, kind == SUNBURST), .12, kind == MAPPED);
    let texel = width / f32(textureDimensions(mossTiles).x);
    let turn = 6.28 * s.seed;
    let spin = mat2x2f(cos(turn), sin(turn), -sin(turn), cos(turn));
    let tile =
      textureSampleLevel(
        mossTiles,
        linear,
        spin * s.place / width + s.seed * 7.,
        layer,
        max(0., log2(pixel * 1.1 / texel)),
      );
    let k = tile.ba * 2. - 1.;
    let tilt = (k / max(.2, 1. - length(k))) * spin;
    let up = mossUp(n);
    s.normal = normalize(s.normal - (cross(n, up) * tilt.x + up * tilt.y) * .5 * near * moss.crust.w);
    s.color *=
      mix(
        1.,
        select(
          (.4 + .85 * tile.r) * (.66 + .6 * tile.g),
          smoothstep(.06, .5, tile.r) * (.35 + .95 * tile.g) * 1.25,
          kind == MAPPED,
        ),
        near * select(.85, .95, kind == MAPPED),
      );
  }
  s.color = mossHue(s.color, moss.crust.z);
  let shade = shadow(v.p + n * .006);
  let sun = max(0., dot(s.normal, g.sun.xyz));
  let sky = g.ambient.x * skyTint() * (.2 + .19 * s.normal.y) + vec3f(.01, .024, .022);
  var lit =
    s.color * (sky
      + lightColor() * shade * .4 * sun
      + lightColor() * max(0., dot(s.normal, normalize(vec3f(-.4, .9, .2)))) * .07);
  lit += lightColor() * shade * ggx(s.normal, view, s.rough, .04) * mix(.12, .6, damp);
  lit += s.glow * lightColor() * shade * pow(sat(dot(-view, g.sun.xyz)), 4.) * moss.tone.z;
  if (g.style.w == 2.) {
    lit *= .34;
  }
  if (finishShare(5.) > 0.) {
    lit += lavaBounce(v.p, s.normal, view, s.color, s.rough) * finishShare(5.);
  }
  if (g.style.w == 12.) {
    lit += sluiceLight(v.p, s.normal, view, s.color, s.rough, false);
  }
  lit +=
    rig(v.p, s.normal, view, s.color, .9)
      + strike(v.p, s.normal, view, s.color)
      + fireLight(v.p, s.normal, view, s.color, .9);
  let snow = unmelted(v.p) * g.ice.z * smoothstep(.31, .93, n.y);
  if (modelView()) {
    lit = modelSurface(v.p, s.normal, view, s.color, lit, vec3f(1.));
  }
  if (g.neon.y > 0.) {
    lit = neonBanks(lit, v.p, pixel);
  }
  lit = atmospheric(v.p, gradeTarget(lit, g.plantGrade));
  return gradeSample(vec4f(lit, s.cover * (1. - snow)), Z_PLANTS, v.p.y, damp, 0., v.pos.xy);
}

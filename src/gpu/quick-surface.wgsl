// For airborne beads sample the mean release surface instead of evaluating
// the full ribbon twice more per vertex. Keep the release clock, flow,
// gravity, gusts, bead drag, spray banks and lens exposure.
fn releasePoint(s: vec4f, x: f32, t: f32, flow: f32) -> vec3f {
  let h = t * t;
  let span = s.y * g.cascade.y * mix(.13 + .87 * flow, 1., g.ice.x) * (.94 + g.cascadePhase.w * h);
  let reach = (1.48 + .75 * flow) * g.impactAxis.w;
  let p = vec3f(s.x + span * x + (.19 + .38 * g.jetFlight.x) * h, s.z * (1. - h), s.w + t * reach);
  if (g.fallShape.x > 0.) {
    return siteFlight(sculptFall(p, s, x, t, span), x, t, flow);
  }
  return p;
}

fn detach(lane: u32, x: f32, depart: f32, history: f32) -> DetachedBead {
  let s = stream(lane);
  let age = depart + history;
  let flow = sqrt(runoffFlow(age) * releasePulse(releaseSeconds(age)) / 10.5);
  let step = .002;
  let at = releasePoint(s, x, depart, flow);
  let prior = releasePoint(s, x, depart - step, flow);
  return DetachedBead(at, (at - prior) / (step * g.physics.z));
}

// Gorge daylight or a clear photographic panorama, without distant terrain.
// Use the same clouds, forest, color transform and solar disc as scene.wgsl.
fn skyRadiance(dir: vec3f, rough: f32) -> vec3f {
  let sun = sat(dot(dir, g.sun.xyz));
  var color = vec3f(0.);
  if (g.horizon.x > 0.) {
    color = photoSky(panoramaCoord(dir), rough);
  } else {
    let uv = dir.xz / (abs(dir.y) + .17);
    let cloud = smoothstep(.39, .81, fbm(uv * 2.3 + g.eye.w * .016));
    color = mix(skyTint() * .98, skyTint() * vec3f(.20, .42, .63), sat(dir.y * 1.7));
    color += cloud * skyTint() * .74;
    if (g.grove.w > 0.) {
      let leaves =
        woodland(dir, .48 + rough * 6. + g.skyGrade.z) * mix(
          vec3f(.98, 1., 1.06),
          vec3f(1., .65, .44),
          g.scene.y,
        );
      color = mix(leaves, color, smoothstep(.33, .86, dir.y) * .54);
    }
  }
  var opening = 1.;
  if (g.stormSky.x > 0.) {
    let bank = stormBank(dir, color, true);
    color = bank.rgb;
    opening = (1. - bank.a) * (1. - g.stormSky.y);
  }
  let luminance = dot(color, vec3f(.2126, .7152, .0722));
  color = max(vec3f(0.), mix(vec3f(luminance), color, g.skyGrade.y));
  color *= g.horizon.w * pow(clamp(luminance / .18, .025, 3.), g.skyGrade.x - 1.);
  let disc = smoothstep(1. - .0004 * g.ambient.z * g.ambient.z, 1. - .00005 * g.ambient.z * g.ambient.z, sun);
  return
    gradeTarget(color, g.skyTintGrade) + opening
      * lightColor()
      * (g.airOptics.w * (pow(sun, 8.) * .21 + pow(sun, 170.) * 1.7) + disc * 15. * exp(-rough * 32.));
}

fn distantTerrain(dir: vec3f, background: vec3f, pixel: vec2f) -> DistantSample {
  return DistantSample(background, 1., postGate(24., 0., 0.));
}

// Keep the original attachment tags so the normal post and picking passes work.
// The caller requests the complete pass before any shared grade is enabled.
// Keep zone corrections and physical coverage in gradeCoverage.
fn sharedGrade(
  rgb: vec3f,
  zone: u32,
  height: f32,
  wet: f32,
  speed: f32,
  pixel: vec2f,
  coverage: f32,
) -> vec3f {
  return rgb;
}

@fragment
fn fallsFS(r: Ribbon) -> ZonePixel {
  let t = sat(r.coords.z);
  let discharge = runoffFlow(t + r.ledge.x) * releasePulse(r.coords.y);
  let toe = select(r.localY, r.world.y, g.detail.z > 0.);
  if (discharge <= .01 || toe < -.22 || g.ice.x > .999) {
    discard;
  }
  // Streaks follow the release time, so paused and reversed water agree with the solver.
  let flight = fallFlight(releaseLane(r.coords.y));
  let track = r.source.y * 5. + r.layer * 36.;
  let spacing = select(14., select(10., 6., surgeKinds), surges);
  let broad = noise(vec2f(track * .57, clockCells(flight, 5., 0.)));
  let envelope = noise(vec2f(track, clockCells(flight, spacing, 0.)));
  let thread = noise(vec2f(6.4 * track + .84 * envelope, clockCells(flight, 54., 0.)));
  let grains = .24 * broad + .31 * envelope + .45 * thread;
  let edge = 1. - smoothstep(.25 + .21 * grains, .5, abs(r.coords.x));
  let skin = r.layer > .5;
  let foam = smoothstep(.21, .78, grains + .07 * t + .05 * r.tongue);
  let weight = select(.13 + .74 * foam, .32 * smoothstep(.36, .81, grains), skin);
  var alpha = weight * edge * smoothstep(.01, .24, discharge);
  if (r.source.x > .5) {
    alpha *= .62 * (1. - smoothstep(.32, .87, g.fallShape.x * g.fallPath.w));
  }
  if (alpha < .005) {
    discard;
  }
  let sun = lightColor() * shadow(r.world);
  let light = skyTint() * .57 + (.1 + .23 * grains) * sun;
  let body = mix(g.tint.rgb * .46, vec3f(.82, .9, 1.), .36 + .64 * foam);
  let color = body * light * mix(.77, 1.16, grains);
  return gradeSample(vec4f(color, alpha), Z_SHEET, r.world.y, 1., discharge, r.pos.xy);
}

@fragment
fn poolFS(v: Pool) -> ZonePixel {
  let uv = v.pos.xy / vec2f(textureDimensions(opaque));
  let z = readDepth(uv);
  if (v.foam.x < 0. || z < v.pos.z || (g.checkTone.y > 0. && v.film < .0001)) {
    discard;
  }
  let below = textureLoad(opaque, vec2i(v.pos.xy), 0);
  let view = normalize(g.eye.xyz - v.world);
  let q = v.world.xz * vec2f(9., 18.);
  let ripple = textureSampleLevel(grain, linear, (q + vec2f(.5, -1.) * g.subTravel.w) / 512., 0.).rg - .5;
  let n = normalize(v.normal + vec3f(ripple.x, 0., ripple.y) * .2 * g.waves.z);
  let thickness = min(10., distance(point(uv, z), v.world));
  let transmission = exp(-thickness * g.tint.w * vec3f(1.8, .84, .65));
  let fresnel = sat((.16 + .76 * pow(1. - sat(dot(view, n)), 3.)) * g.waves.w * g.surface.w);
  let foam = sat((v.foam.x + .55 * v.roller.x + .43 * abs(v.foam.y)) * (.7 + .95 * ripple.x) * g.fx.y);
  let daylight = lightColor() * shadow(v.world);
  let light = skyTint() * .55 + daylight * (.15 + .35 * sat(dot(n, g.sun.xyz)));
  let under = mix(g.tint.rgb * .4 * light, below.rgb, transmission);
  let glint = pow(sat(dot(reflect(-view, n), g.sun.xyz)), 92.);
  let sampleUV = clamp(mirrorUV(uv + n.xz * vec2f(.044, .13)), vec2f(.002), vec2f(.998));
  var reflection: vec3f;
  if (g.sampling.w < 0.) {
    reflection = compactReflection(sampleUV, v.world).rgb;
  } else {
    reflection = mirrorAt(sampleUV);
  }
  let reflected = mix(under, reflection, fresnel) + glint * daylight;
  let tag = select(1. + .25 * max(foam, fresnel), below.a, below.a >= 44. && below.a < 64.);
  let color = mix(reflected, light, foam);
  return gradeSample(vec4f(color, tag), Z_POOL, v.world.y, 1., abs(v.riseSpeed), v.pos.xy);
}

fn quickStone(c: vec3f, p: vec3f, n: vec3f, wet: f32) -> vec3f {
  let uv = vec2f(p.x + .4 * p.z, p.z + p.y);
  let lichen = .66 * noise(uv * 2.) + .34 * noise(uv * 19.);
  let moss = sat(smoothstep(.38, .81, lichen + .16 * n.y) * g.guild.z);
  let stone = c * mix(vec3f(.56, .53, .42), vec3f(.37, .48, .11), moss);
  return stone * (.62 + .8 * lichen) * (1. - .34 * wet);
}

@fragment
fn rockFS(v: Varyings) -> ZonePixel {
  if (g.detail.z > 0. && v.world.y < poolStage()) {
    discard;
  }
  let kind = i32(v.kind.x + .5);
  let plant = kind == 1 || kind == 2 || kind == 3 || kind >= 7;
  let n = normalize(v.normal);
  let uv = select(v.world.xz, vec2f(v.world.x + .47 * v.world.z, -v.world.y), abs(n.y) < .62);
  let lod = log2(max(.0001, 2048. * .38 * g.style.z * g.sampling.x * length(fwidth(v.world))));
  let scan = material(uv * .38 * g.style.z, 0, lod).rgb;
  let wet = sat(1. - v.world.y) * g.fx.x;
  let base = select(quickStone(scan, v.world, n, wet), vec3f(.13, .29, .06) * (.7 + .35 * v.kind.y), plant);
  let light = skyTint() * (.39 + .15 * n.y) + .78 * lightColor() * sat(dot(n, g.sun.xyz)) * shadow(v.world);
  let tag = select(1., 10. + f32(kind), plant);
  return
    gradeSample(
      vec4f(base * light, tag),
      select(Z_STONE, Z_PLANTS, plant),
      v.world.y,
      wet,
      v.motion,
      v.pos.xy,
    );
}

@fragment
fn scanFS(v: Scan) -> ZonePixel {
  let id = i32(round(v.data.x));
  let plant = id >= 7;
  let lod = log2(max(.0001, 2048. * g.sampling.x * max(length(dpdx(v.uv)), length(dpdy(v.uv)))));
  let tex = material(v.uv, id, lod);
  if (tex.a < .41 || (g.detail.z > 0. && v.p.y < poolStage())) {
    discard;
  }
  let n = normalize(v.n);
  let wet = sat(1. - v.p.y) * g.fx.x;
  let light = skyTint() * (.39 + .15 * n.y) + .78 * lightColor() * sat(dot(n, g.sun.xyz)) * shadow(v.p);
  let base = select(quickStone(tex.rgb, v.p, n, wet), tex.rgb * .73, plant);
  let tag = select(1., 20. + f32(id), plant);
  return
    gradeSample(vec4f(base * light, tag), select(Z_STONE, Z_PLANTS, plant), v.p.y, wet, v.motion, v.pos.xy);
}

@fragment
fn particleFS(v: SprayParticle) -> ZonePixel {
  let r2 = dot(v.uv, v.uv);
  if (v.attrs.y < .0001 || r2 >= 1. || (g.detail.z > 0. && v.world.y < poolStage())) {
    discard;
  }
  let shell = 1. - r2;
  let color = skyTint() * .63 + lightColor() * (.075 + .12 * shell);
  let soft = v.attrs.x == SPRAY_HAZE || v.attrs.x == SPRAY_TUFT;
  let fleck = noise(4. * v.uv + v.grain.w);
  let opacity = sat(v.attrs.y) * shell * shell * select(.67, .07 + .3 * fleck, soft);
  return gradeSample(vec4f(color, opacity), Z_SPRAY, v.world.y, 1., v.speed, v.pos.xy);
}

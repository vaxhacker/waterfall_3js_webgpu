// Only the panorama pass and direct sky view evaluate the full sky.
fn woodland(dir: vec3f, lod: f32) -> vec3f {
  let uv =
    vec2f(
      fract(0.53 + (atan2(dir.x, -dir.z) + g.horizon.y) / (2. * PI)),
      0.5 - asin(clamp(dir.y, -1., 1.)) / PI + g.horizon.z,
    );
  let coord = vec2f(clamp(fract(2. * uv.x), .001, .999), clamp(uv.y, .001, .999));
  let tex = material(coord, 10 + i32(uv.x * 2.), lod).rgb;
  return pow(tex, vec3f(2.2)) * (0.95 + 1.55 * smoothstep(.7, 1., tex.g));
}

// A stable angular grid with a pixel-sized Gaussian footprint. Quiet at
// grazing latitudes and energy limited when the viewport gets very small.
fn starField(uv: vec2f) -> f32 {
  let grid = uv * vec2f(360., 180.);
  let cell = floor(grid);
  let seed = cell.x + cell.y * 367.;
  let magnitude = hash(seed);
  let center = .23 + .54 * vec2f(hash(seed + 72.1), hash(seed + 672.3));
  let delta = (fract(grid) - center) * vec2f(max(.24, sin(PI * uv.y)), 1.);
  let pixels = g.screen.y * .016;
  let width = .61 + .37 * pow(magnitude, 19.) + pixels * .014;
  return
    exp(-dot(delta, delta) * pixels * pixels / (width * width))
      * smoothstep(.67, 1., magnitude)
      * (.19 + 1.7 * pow(magnitude, 18.))
      * smoothstep(.6, 5., pixels)
      * g.celestial.y;
}

// Sample the same bank in a direct view and in the reflection pyramid.
// The lower deck moves with the crosswind. Shear between the two decks
// slowly remakes the edges even in still air. Integer harmonics keep the
// grain sampler continuous as each component of the wind clock wraps.
fn stormBank(dir: vec3f, background: vec3f, day: bool) -> vec4f {
  let cover = g.stormSky.x;
  let high = max(0., dir.y);
  let wind = g.stormSky.zw;
  let p = dir.xz * (2.36 / (high + .26)) - wind;
  let upper = noise(p + vec2f(wind.y, 0.));
  let billow = noise(2. * p + .63 * upper);
  let fold = vec2f(upper, billow) - .5;
  let q = 4. * p + fold * 1.31;
  let edge = noise(q) + .51 * noise(2. * q + .41 * billow);
  var depth = .43 * upper + .27 * billow + .16 * edge;
  if (g.post.w > .5) {
    depth += .045 * noise(4. * q + edge) + .024 * noise(8. * q);
  } else {
    depth += .0345;
  }
  // A thinner patch toward the light leaves a rim on the thicker cloud.
  let offset = g.sun.xz - dir.xz * g.sun.y;
  let toward = .66 * noise(p + vec2f(wind.y, 0.) + .34 * offset) + .34 * noise(q + .57 * offset);
  let sun = pow(sat(dot(dir, g.sun.xyz)), 4.);
  let rim = sat((depth - toward) * 2.5);
  let bank = smoothstep(.62 - .5 * cover, .94 - .5 * cover, depth);
  let snow = g.storm.x >= 5.;
  let sky = skyTint();
  let grey = vec3f(dot(sky, vec3f(.21, .72, .07)));
  let scatter = mix(sky, grey, .43) * select(.29, 1., day);
  let base = select(.62, .94, snow) - .51 * depth + .16 * rim;
  let glow = lightColor() * (.016 + .06 * sun) * (.29 + rim);
  let lit = scatter * base + glow;
  // Keep photographed ridges and low branches legible. Alien and digital
  // skies take a thinner veil so their own light sources remain visible.
  let distant = g.horizon.x > 0. || g.grove.w > 0.;
  let upperSky = smoothstep(-.08, select(.13, .31, distant), dir.y);
  let opacity =
    sat(cover * (.55 + .95 * bank)) * upperSky * select(1., .39, g.horizon.x > 6. || g.scene.z > 0.);
  let overcast = mix(background, lit, opacity);
  // At the horizon, streaks merge into distant curtains below the bank.
  let lean = (g.storm.z + select(0., 6., g.storm.x == 3. || g.storm.x == 6.)) * .08;
  let column = (dir.xz + vec2f(lean * dir.y, 0.)) * 12. - wind;
  let bands = noise(column) + .36 * noise(column * 3.);
  let low = smoothstep(-.24, .04, dir.y) * (1. - smoothstep(.045, .36, dir.y));
  let curtain = cover * low * (.18 + .56 * smoothstep(.43, 1., bands));
  return vec4f(mix(overcast, scatter * .46 + glow, curtain), 1. - (1. - opacity) * (1. - curtain));
}

// Panoramas and distant terrain stay available to the next landscape.
// Leave the planetarium, veil and city sky out until they are needed.
fn otherSkies() -> bool {
  return true;
}

fn panoramaCoord(dir: vec3f) -> vec2f {
  return
    vec2f(
      fract(.5 + (atan2(dir.x, -dir.z) + g.horizon.y) / (2. * PI)),
      clamp(.5 - asin(clamp(dir.y, -1., 1.)) / PI + g.horizon.z, .002, .998),
    );
}

fn photoSky(coord: vec2f, rough: f32) -> vec3f {
  let tex = material(coord, 12 + i32(g.horizon.x), .4 + rough * 6. + g.skyGrade.z).rgb;
  return pow(tex, vec3f(2.2)) * (.94 + smoothstep(.72, 1., tex.r) * .93);
}

fn skyRadiance(dir: vec3f, rough: f32) -> vec3f {
  let day = g.scene.y < 2. && (g.orrery.x == 0. || g.sun.y > -.06);
  let sun = sat(dot(dir, g.sun.xyz));
  // A panorama completely replaces the procedural sky underneath it.
  // Keep the cloud mask only for flashes that also light the panorama.
  var cloud = 0.;
  if (g.horizon.x == 0. || g.flash.x > .0001) {
    let uv = dir.xz / (abs(dir.y) + 0.17);
    cloud = smoothstep(0.39, 0.81, fbm(uv * 2.3 + g.eye.w * 0.016));
  }
  var color = vec3f(0.);
  if (g.horizon.x == 0.) {
    color = mix(skyTint() * 0.98, skyTint() * vec3f(0.20, 0.42, 0.63), sat(dir.y * 1.7));
    color += cloud * skyTint() * 0.74;
    if (day && g.scene.z == 0. && g.grove.w > 0. && !atLake()) {
      let leaves =
        woodland(dir, .48 + rough * 6. + g.skyGrade.z) * mix(
          vec3f(.98, 1., 1.06),
          vec3f(1., .65, .44),
          g.scene.y,
        );
      color = mix(leaves, color, smoothstep(.33, .86, dir.y) * .54);
    }
    if (!day) {
      let stars = starField(angles(dir)) * (1. - smoothstep(.0, .22, rough));
      color = color * (0.05 + 0.65 * pow(cloud, 3.)) + stars;
    }
    if (g.scene.z > 0.) {
      let center = normalize(vec3f(-0.28, 0.42, -1.));
      let dist = length(dir - center);
      let ring = vec3f(0.6, 0.86, 1.0) * exp(-abs(dist - 0.19) * 78.);
      color += ring * 4.;
      if (dist < 0.183) {
        color = skyTint() * (0.02 + pow(dist / 0.183, 8.)) * select(1., 0.07, g.scene.z == 3.);
      }
    }
    if (g.style.w >= 7. && g.style.w <= 9.) {
      let coord = vec2f(atan2(dir.x, -dir.z), asin(clamp(dir.y, -1., 1.)));
      let stars = starField(angles(dir)) * (1. - smoothstep(.0, .22, rough));
      let nebula = fbm(coord * 4. + fbm(coord * 8.));
      color = vec3f(.002, .004, .012) + stars + skyTint() * pow(nebula, 5.) * g.air.w;
    }
  } else {
    let coord = panoramaCoord(dir);
    if (g.horizon.x >= 13.) {
      color = digitalSky(coord, rough);
    } else if (g.horizon.x <= 6.) {
      color = photoSky(coord, rough);
    } else {
      let night = fbm(coord * vec2f(11., 32.) + fbm(coord * 16.) * 3.4);
      color = vec3f(.001, .005, .017) + starField(coord) * (1. - smoothstep(.0, .22, rough));
      if (g.horizon.x == 7.) {
        let a = coord.x * PI * 2.;
        let curtain =
          coord.y - .32 + .081 * sin(5. * a + g.eye.w * .13) + .038 * sin(11. * a - .24 * g.eye.w);
        let fibers = .44 + .74 * noise(vec2f(coord.x * 680., g.eye.w * .41));
        color +=
          mix(vec3f(.26, .063, .67), vec3f(.024, .94, .52), sat(1. + curtain * 8.))
            * exp(-abs(curtain) * 12.)
            * fibers
            * night;
      } else if (g.horizon.x == 12.) {
        let tone = smoothstep(.13, .51, coord.y);
        color += mix(vec3f(.044, .009, .115), vec3f(.69, .22, .29), tone);
        for (var i = 0; i < 4; i++) {
          let x = f32(i);
          let ridge = .446 + .047 * x - .115 * fbm(vec2f(coord.x * (24. + x * 13.), x + 8.));
          color =
            mix(
              color,
              vec3f(.16, .04, .235) * exp(-x * .94),
              smoothstep(ridge - .001, ridge + .001, coord.y),
            );
        }
      } else if (g.horizon.x >= 9.) {
        let angle = g.galaxy.y;
        let rotated =
          vec3f(dir.x * cos(angle) - dir.y * sin(angle), dir.x * sin(angle) + dir.y * cos(angle), dir.z);
        let uv =
          vec2f(
            fract(.5 + (atan2(rotated.x, -rotated.z) + g.horizon.y) / (2. * PI)),
            clamp(.5 - asin(clamp(rotated.y, -1., 1.)) / PI + g.horizon.z, .002, .998),
          );
        var dust = vec3f(.13, .13, .23) * pow(night, 2.);
        if (textureDimensions(milkyWay).x >= 2048u) {
          // Match the angular footprint of the 8K map on its 2K counterpart.
          let bias = f32(13u - textureNumLevels(milkyWay));
          let image =
            textureSampleLevel(milkyWay, linear, uv, max(0., .28 + g.skyGrade.z + rough * 8. - bias)).rgb;
          let panorama = pow(max(vec3f(0.), image - .044), vec3f(2.32));
          dust = mix(panorama, dust, g.skyGrade.w);
        }
        color += dust * g.galaxy.x + g.galaxy.z * vec3f(.64, .11, .93) * pow(night, 4.);
        if (g.horizon.x >= 10.) {
          let red = vec3f(1., .012, .026);
          color = red * (dot(color, vec3f(.6, .93, .36)) + .48 * pow(night, 3.)) + vec3f(.029, .002, .034);
          if (g.horizon.x == 10. && g.orrery.x == 0.) {
            let disk = length(dir - normalize(vec3f(-.16, .25, -1.))) / (.133 * g.galaxy.w);
            color += red * (exp(-abs(disk - 1.) * 5.) * (1. + 1.5 * night) + .056);
            color += vec3f(2., .8, .29) * exp(-abs(disk - 1.) * 85.);
            color = mix(vec3f(.001, .0001, .002), color, smoothstep(.983, 1., disk));
          }
        }
      } else {
        color +=
          mix(vec3f(.09, .19, .52), vec3f(.47, .095, .27), noise(coord * 6.))
            * pow(night, 4.8)
            * (1.1 + 1.3 * fbm(coord * 117.));
      }
    }
  }
  var opening = 1.;
  if (g.stormSky.x > 0.) {
    let bank = stormBank(dir, color, day);
    color = bank.rgb;
    opening = (1. - bank.a) * (1. - g.stormSky.y);
    cloud = max(cloud, bank.a);
  }
  let luminance = dot(color, vec3f(.2126, .7152, .0722));
  color = max(vec3f(0.), mix(vec3f(luminance), color, g.skyGrade.y));
  color *= g.horizon.w * pow(clamp(luminance / .18, .025, 3.), g.skyGrade.x - 1.);
  if (g.flash.x > .0001) {
    let cone = pow(sat(dot(dir, normalize(vec3f(g.arcs.x, 9., -5.) - g.eye.xyz))), 8.);
    color += boltTint() * g.flash.x * g.flash.w * (.09 + cloud * .37 + cone * (.51 + cloud * 3.6));
  }
  if (g.orrery.x > 0. && g.horizon.x > 0. && g.horizon.x <= 6.) {
    color *= mix(vec3f(.016, .035, .09), vec3f(1.), smoothstep(-.16, .1, g.sun.y) * (.07 + .93 * g.orrery.z));
  }
  color += companionSky(dir);
  if (otherSkies()) {
    color = planetariumLight(dir, rough, color);
  }
  color = planetariumSky(dir, rough, color);
  if (otherSkies()) {
    if (g.lunarDisc.x > 0. || g.veilSky.x > 0.) {
      color = moonfallSky(dir, rough, color);
    }
    color = foundryClouds(dir, rough, color);
  }
  if (g.halo.x + g.halo.y + g.iceLight.z + g.iceLight.w > 0.) {
    color += iceOptics(dir, rough);
  }
  if (g.moonAir.y + g.moonAir.z > 0.) {
    color += lunarAir(dir, rough);
  }
  if (modelView()) {
    let level = round(sat(abs(dir.y) * 1.77) * g.vrSky.w) / g.vrSky.w;
    let wash = .5 + .49 * cos(g.vrSky.z + vec3f(0., -2.0944, 2.0944));
    let zenith = select(wash * .28, wash.zyx * .05, dir.y < 0.);
    color = mix(color, mix(.4 + wash * .76, zenith, sqrt(level)), g.vrSky.y);
  }
  // The striped disc stands in for the visible highlight, leaving sun illumination intact.
  if (g.neon.x > 0. || g.neonSun.x > 0.) {
    color = neonSky(color, dir);
  }
  if (g.orrery.x > 0.) {
    return gradeTarget(color, g.skyTintGrade);
  }
  return
    gradeTarget(color, g.skyTintGrade) + opening
      * (1. - g.neonSun.x)
      * lightColor()
      * (g.airOptics.w * (pow(sun, 8.) * 0.21 + pow(sun, 170.) * 1.7) + smoothstep(
        1. - .0004 * g.ambient.z * g.ambient.z,
        1. - .00005 * g.ambient.z * g.ambient.z,
        sun,
      )
        * 15.
        * exp(-rough * 32.));
}

@fragment
fn captureSky(q: Quad) -> @location(0) vec4f {
  let azimuth = (q.uv.x - .5) * 2. * PI;
  let elevation = (.5 - q.uv.y) * PI;
  let dir = vec3f(sin(azimuth) * cos(elevation), sin(elevation), -cos(azimuth) * cos(elevation));
  return vec4f(skyRadiance(dir, 0.), 1.);
}

@fragment
fn filterSky(q: Quad) -> @location(0) vec4f {
  return vec4f(textureSampleLevel(radianceMap, linear, q.uv, 0.).rgb, 1.);
}

@fragment
fn atmosphere(q: Quad) -> ZonePixel {
  var dir = ray(q.uv);
  dir.y *= 1. - 2. * g.detail.z;
  let skyColor = gradeLayer(skyRadiance(dir, 0.), Z_SKY, 24., 0., 0., q.pos.xy);
  let far = distantTerrain(dir, lakeHorizon(dir, skyColor, q.pos.xy), q.pos.xy);
  return
    ZonePixel(
      vec4f(far.rgb, 1.),
      vec4f(far.sky, 1. - far.sky, 0., 1.),
      vec4f(0., 0., 0., 1.),
      vec4f(far.gate, 0., 0., 1.),
    );
}

struct Geometry {
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) kind: vec2f,
}

struct Varyings {
  @builtin(position) pos: vec4f,
  @location(0) world: vec3f,
  @location(1) normal: vec3f,
  @location(2) kind: vec2f,
  @location(3) local: vec3f,
  @location(4) @interpolate(linear) tri: vec3f,
  @location(5) motion: f32,
}

// One optional diffuse scan. Project it in metres so different meshes meet
// at the same grain. Keep the scene's lighting, moss, normals and wet film.
@group(1) @binding(13) var geologyMap: texture_2d<f32>;

fn mineral(p: vec3f, normal: vec3f, footprint: f32, base: vec3f) -> vec3f {
  let scale = .38 * g.style.z;
  let q = p * vec3f(scale, -scale, scale);
  let w = rockWeights(normal);
  let lod = max(0., log2(max(.0001, footprint * scale * f32(textureDimensions(geologyMap).x))));
  let rgb =
    textureSampleLevel(geologyMap, linear, q.zy, lod).rgb * w.x
      + textureSampleLevel(geologyMap, linear, q.xz, lod).rgb * w.y
      + textureSampleLevel(geologyMap, linear, q.xy, lod).rgb * w.z;
  let scan = pow(rgb, vec3f(2.2));
  let replacement = min(scan / g.geometry.w, vec3f(3.)) * (.75 * base + .025);
  return mix(base, replacement, .64 * g.cinemaSurface.x * (1. - smoothstep(.025, .12, footprint)));
}

// The optional scan carries colour only. Estimate small-scale relief from
// neighbouring grain, using the same planar projections and mip as its dye.
// A bounded slope prevents a dark stripe becoming a deep crack.
fn mineralGradient(uv: vec2f, lod: f32, d: f32) -> vec2f {
  let x = vec2f(d, 0.);
  let y = vec2f(0., d);
  let dx =
    textureSampleLevel(geologyMap, linear, uv + x, lod).rgb - textureSampleLevel(
      geologyMap,
      linear,
      uv - x,
      lod,
    ).rgb;
  let dy =
    textureSampleLevel(geologyMap, linear, uv + y, lod).rgb - textureSampleLevel(
      geologyMap,
      linear,
      uv - y,
      lod,
    ).rgb;
  let value = vec3f(.24, .67, .09);
  return clamp(vec2f(dot(dx, value), dot(dy, value)), vec2f(-.24), vec2f(.24));
}

fn mineralNormal(p: vec3f, face: vec3f, n: vec3f, footprint: f32, wet: f32) -> vec3f {
  let gain =
    g.cinemaSurface.w * g.cinemaSurface.x * g.finishDetail.x * (1. - smoothstep(.006, .042, footprint));
  if (gain <= 0.) {
    return n;
  }
  let scale = .38 * g.style.z;
  let q = p * vec3f(scale, -scale, scale);
  let w = rockWeights(face);
  let side = f32(textureDimensions(geologyMap).x);
  let d = max(1. / side, footprint * scale);
  let lod = log2(d * side);
  let x = mineralGradient(q.zy, lod, d) * w.x;
  let y = mineralGradient(q.xz, lod, d) * w.y;
  let z = mineralGradient(q.xy, lod, d) * w.z;
  let slope = vec3f(y.x + z.x, -x.y - z.y, x.x + y.y);
  let tangent = slope - n * dot(n, slope);
  return normalize(n - tangent * (1.52 - .76 * sat(wet)) * gain);
}

// OpenGL normals point toward negative texture V. Each projection has
// its own tangent frame. Blend their slopes in world space, not UV space.
fn stoneSlope(q: vec3f, w: vec3f, lod: f32) -> vec3f {
  let x = material(q.zy, 1, lod).rg * 2. - 1.;
  let y = material(q.xz, 1, lod).rg * 2. - 1.;
  let z = material(q.xy, 1, lod).rg * 2. - 1.;
  return vec3f(0., x.y, x.x) * w.x + vec3f(y.x, 0., -y.y) * w.y + vec3f(z, 0.) * w.z;
}

// Use the analytic velocity of the two gust harmonics, tip flutter
// and travel along the stem. This keeps speed uniform at pause and
// independent of the display refresh rate. The fan adds steady bend.
fn windSample(p: vec3f, bend: f32, phase: f32) -> vec4f {
  let t = paceCome(g.breeze.x * g.cycle.x, PACE_SWAY);
  let axis = vec2f(cos(g.breeze.y), sin(g.breeze.y));
  let offset = dot(p.xz, axis) * 4.6 / g.flex.y;
  let front = 2. * PI * paceCome(g.breeze.x * g.cycle.x / g.breeze.w, PACE_GUSTS) - offset * .43;
  let gust = 1. + g.breeze.z * sin(front);
  let motion = sin(t * 1.67 - offset + phase * .21) + .31 * sin(t * 2.71 + p.z + phase);
  let flutter = .32 * g.flex.x * sin(t * 7.3 + p.x * 4.35 + phase * 2.);
  let bendScale = g.forest.w * bend * (.032 + abs(g.physics.y) * .033);
  let d = axis * bendScale * (motion * gust + flutter + .48 * g.physics.y);
  let delta =
    vec3f(d.x, bendScale * flutter, d.y + .18 * bendScale * sin(t + phase)) + .025 * bend * fanVelocity(p);
  var speed = 0.;
  let range = g.gradeRange[2].xy;
  if
    ((g.gradeMaster.x > 0. && g.gradeMode.z == 4.) || ((range.x > 0. || range.y < 30.) && (g.gradeMaster.x > 0.
      || g.coverage.y > 0.
      || g.revealOptics.y > 0.)))
  {
    let freq = 2. * PI / g.breeze.w;
    let swell = g.breeze.z * freq * cos(front);
    let flex = 1.67 * cos(t * 1.67 - offset + phase * .21) + .31 * 2.71 * cos(t * 2.71 + p.z + phase);
    let tip = .32 * 7.3 * g.flex.x * cos(t * 7.3 + p.x * 4.35 + phase * 2.);
    let v = axis * (flex * gust + motion * swell + tip);
    speed = abs(g.breeze.x * g.cycle.x * bendScale) * length(vec3f(v.x, tip, v.y + .18 * cos(t + phase)));
  }
  return vec4f(delta, speed);
}

fn windBend(p: vec3f, bend: f32, phase: f32) -> vec3f {
  return windSample(p, bend, phase).xyz;
}

// Ferns, shrubs and grass shrink away from falling water and come back when it
// moves. Follow the steady flow, so a pulse doesn't pump the plants.
fn clearOfFalls(p: vec3f) -> f32 {
  return smoothstep(.05, .35, fallsAway(p, 0.));
}

// How far a place lies from water that comes down, in meters. The room behind
// the water counts as wet as far back as asked, and there the sheet widens
// from the lip to the pool.
fn fallsAway(p: vec3f, back: f32) -> f32 {
  if (g.fluid.x <= 0. || g.pattern.x != 0. || p.y > 6.2) {
    return 9.;
  }
  let flow = sqrt(g.fluid.x / 10.5);
  let reach = g.impactAxis.w * (1.48 + .75 * flow);
  // Compare each height with the part of the sheet that passes it.
  let drop = sqrt(1. - max(0., p.y) / 6.48);
  let q =
    landing(p.xz + vec2f(0., reach * (1. - drop)), g.jetFlight.x, flow, g.ice.x, g.impactSpan, g.impactAxis);
  let rim = landingRadius(flow, g.ice.x, g.impactSpan);
  let wide = select(rim, mix(min(rim, 1.9 * g.cascade.y), rim, drop), back > 0.);
  var away = max(abs(q.x) * rim - wide, max(q.y * g.impactAxis.z, -q.y * g.impactAxis.z - back) - .45);
  if (g.plunging.z == 0. && g.entrain.w > .05) {
    for (var i = 1u; i < 5u; i++) {
      // The side streams run down the rock and clear their whole chute.
      let jet = freeOutlet(i);
      let fall = 1. - max(0., p.y) / jet.z;
      if (fall <= 0.) {
        continue;
      }
      let side =
        abs(p.x - mix(jet.x, BRINK.x, g.fallShape.x * g.fallPath.w) - .19 * fall) - .5 * jet.y * g.cascade.y;
      away = min(away, max(side, max(jet.w - p.z - back, p.z - jet.w - reach * sqrt(fall) - .35)));
    }
  }
  return away;
}

// Plants make room for a Christmas tree and what lies under it.
fn clearOfTrees(p: vec3f) -> f32 {
  var room = 1.;
  for (var i = 0u; i < 7u && g.treeLamps[2u * i].w > 0.; i++) {
    room =
      min(room, smoothstep(1.15, 1.4, distance(p.xz, g.treeLamps[2u * i].xz) / g.treeLamps[2u * i + 1u].w));
  }
  return room;
}

// Share the live section with the falling sheet in every camera and shadow.
fn waterwayPoint(p: vec3f, bank: bool) -> vec3f {
  let d = max(0., -p.z) * select(1., g.channel.x, bank);
  var bed = vec3f(BRINK.x, 1.95 * g.cascade.y, BRINK.y);
  if (g.channel.x > 0.) {
    bed = channelSection(d);
  }
  let u = clamp(p.x, -1., 1.);
  let x = bed.x + u * bed.y + (p.x - u) + siteCrest(.5 * u, d).x;
  var y = p.y;
  if (bank && p.y < 0. && p.y >= -1.7) {
    y *= max(.12, channelDraft(d)) / 1.18;
  }
  if (!bank && g.hall.x > 0.) {
    y = min(y, y * clamp((g.hall.w - 6.51) / 2.65, .08, 1.));
  }
  return vec3f(x, bed.z + y, channelZ(x, d) + max(0., p.z));
}

// A continuous world-space offset keeps coincident UV seams together.
// Each axis stays within the scan culler's 2 cm allowance. Taper at the
// nominal waterline (y=0). Floods and tides move independently of the rock.
fn weathered(p: vec3f) -> vec3f {
  if (g.geometry.z == 0.) {
    return p;
  }
  let beds = dot(p, vec3f(2.7, 18.3, -3.8)) + sin(p.x * 5.1 + p.z * 4.3);
  let split = abs(sin(beds)) - .5;
  let chips = sin(p.zxy * vec3f(19., 13., 23.) + p.yzx * 9.7);
  return p + (.017 * split + .009 * chips) * g.geometry.z * smoothstep(.02, .19, abs(p.y));
}

fn displace(v: Geometry, speed: ptr<function, f32>) -> vec3f {
  // The hidden stone of a gorge only stops the water. Neither the eye nor the sun meets it.
  if (inGorge() && v.kind.x == 0. && v.kind.y == 1.) {
    return vec3f(0., -900., 0.);
  }
  // Most bank vertices are fixed stone. Its position is already final
  // in unwarped space, unless a negative shade marks a river bank.
  if (v.kind.x == 0. && v.kind.y >= 0. && g.pattern.x == 0. && g.scene.z < 2.) {
    return weathered(v.p);
  }
  var p = v.p;
  if
    ((v.kind.x == RELIEF && (u32(g.museum.w) & (1u << (u32(
      v.kind.y,
    ) >> 21u))) == 0u) || (v.kind.x == RELIEF_SETTING && (u32(g.museum.w) & 8u) == 0u))
  {
    // No image or disabled by the artist. Collapse the fitted stone in
    // all passes, exposing the original unbroken wall underneath it.
    return vec3f(0., -80., 0.);
  }
  // Only the original fret at the center of the gallery moves aside.
  // The finish IDs still round to carved stone (5) and jade (12).
  if ((u32(g.museum.w) & 1u) != 0u && (v.kind.x == 6. + 5.25 / 256. || v.kind.x == 6. + 12.25 / 256.)) {
    return vec3f(0., -80., 0.);
  }
  if (v.kind.x == 5.15625 || v.kind.x == 5.1875) {
    return warp(waterwayPoint(p, v.kind.x == 5.15625));
  }
  if (v.kind.y < 0.) {
    p = riverBank(p);
  }
  if (v.kind.x == 0.) {
    p = weathered(p);
  }
  let kind = floor(v.kind.x);
  if (hasRegionalObjects() && kind == 11.) {
    return bambooPoint(v, speed);
  }
  if (kind >= 7.) {
    let density = select(select(g.forest.y, g.forest.x, kind == 7. || kind == 12.), g.forest.z, kind == 10.);
    if (fract(v.kind.x) >= density) {
      return vec3f(0., -80., 0.);
    }
    // Exclude the same tuft in the view, mirror and sun whenever the
    // free outlets are present, independent of pulses, wind and ice.
    if ((kind == 8. || kind == 9.) && v.kind.y >= 8388608. && g.plunging.z == 0.) {
      return vec3f(0., -80., 0.);
    }
    let sprout = plantProgress(select(p, v.n, kind == 10.), fract(v.kind.x) * 731.);
    if (sprout <= 0.) {
      return vec3f(0., -80., 0.);
    }
    if (kind == 10.) {
      if (g.hemp.x > 0.) {
        let code = u32(v.kind.y);
        let side = (code >> 16u) & 3u;
        if (code >= 8388608u) {
          if (g.hemp.y == 0.) {
            return vec3f(0., -80., 0.);
          }
          p -= bractOffset(code) * vec3f(.81, .75, .81) * (1. - g.hemp.y);
        } else if (side != 3u && g.hemp.x != 1.) {
          let arm = hempAxis(code);
          let w = f32((code >> 5u) & 31u) * .002 * (g.hemp.x - 1.) * (f32(side) - 1.);
          p += vec3f(-arm.y, 0., arm.x) * w;
        }
      }
      // Scale detailed plants about the surface, keeping the collar
      // steady across growth and live height changes. See groundPlants.
      let pivot = v.n + vec3f(0., select(0., .074, g.hemp.x > 0.), 0.);
      p = pivot + (p - pivot) * vec3f(g.grove.y, g.grove.x, g.grove.y) * sprout;
    }
    if (kind == 8. || kind == 9.) {
      let h = max(.0, length(v.n) - 1.);
      p += rimRoot(p - vec3f(0., h, 0.));
      // Sink a tuft and its plumes under falling water. Its corners must stay together.
      p.y -=
        h * (1. - sprout) + (1.5 * h + .12) * (1. - clearOfFalls(p - vec3f(0., h, 0.)) * clearOfTrees(p));
    }
  }
  // A tree of the gorge says at each place how far the wind moves it.
  if (inGorge() && (kind == 1. || kind == 2.)) {
    let sample = windSample(p, fract(v.kind.x), 0.);
    *speed = sample.w;
    return warp(p + sample.xyz);
  }
  if (kind >= 7. || kind == 3. || kind == 1.) {
    let blade = kind == 8. || kind == 9.;
    let rooted = select(sat(p.y * .83), sat(length(v.n) - 1.), blade);
    let stalk = kind == 10.;
    let bend = select(rooted, smoothstep(.056, .97, p.y - v.n.y), stalk);
    let amount = select(select(1., g.flex.w, kind == 8. || kind == 9.), g.leaves.x, kind == 10.);
    var at = p;
    if (stalk) {
      // Keep a whole ring and the bases of its leaves in phase.
      let d = p.xz - v.n.xz;
      let arm = d * smoothstep(.006, .048, dot(d, d));
      at = vec3f(v.n.x + arm.x, p.y, v.n.z + arm.y);
    }
    let sample = windSample(at, bend, fract(v.kind.x) * 5.);
    p += sample.xyz * amount;
    *speed = sample.w * abs(amount);
    // Independent tip torsion. Weight goes to zero at the petiole, and
    // folded edges have the same phase in the mirror and sun cameras.
    if (kind == 10. && g.hemp.x > 0. && g.flex.x > 0.) {
      let code = u32(v.kind.y);
      let side = (code >> 16u) & 3u;
      if (code < 8388608u && side != 3u) {
        let u = f32(code >> 18u) / 24.;
        let rate = g.breeze.x * g.cycle.x * 9.7;
        let phase =
          9.7 * paceCome(g.breeze.x * g.cycle.x, PACE_SWAY) + f32((code >> 10u) & 63u) * .612 + 2.1 * u;
        let wave = .007 * g.flex.x * g.forest.w * amount * bend * u * u * (.77 + .23 * f32(side));
        p.y += wave * sin(phase);
        *speed += abs(rate * wave * cos(phase));
      }
    }
  }
  if (hasRegionalObjects() && v.kind.x == 6.4375) {
    p.y -= courseLoss(v.kind.y);
  }
  if (v.kind.x == 5.125 && v.kind.y >= 170. && v.kind.y < 171.) {
    p = weldSpark(p, v.kind.y);
  }
  if (v.kind.x == 5.125 && v.kind.y >= 92. && v.kind.y <= 95.) {
    let id = i32(v.kind.y);
    if (id == 95) {
      // A normalised station on the quay. Bend it with the live river.
      let u = p.z;
      let d = u * select(2.49, g.channel.x, g.channel.x > 0.);
      var bed = vec3f(BRINK.x, 1.95 * g.cascade.y, BRINK.y);
      if (g.channel.x > 0.) {
        bed = channelSection(d);
      }
      let x = bed.x + sign(p.x) * (bed.y + abs(p.x) - 1. - .061);
      p = vec3f(x, bed.z + p.y, channelZ(x, d));
    } else {
      p.y += g.skyPort.y * 5.98 * select(1., 0., id == 94 && p.y > 8.);
    }
  }
  if (v.kind.x == 5.) {
    if (g.scene.z == 0.) {
      return vec3f(0., -100., 0.);
    }
    p.y += sin(g.eye.w * 0.53 + p.x) * 0.6;
  }
  if (v.kind.x >= 5.25 && v.kind.x < 6.) {
    p = waterfrontMotion(p, v.kind.x, true);
  }
  if (v.kind.x >= 6. + 17. / 256. && v.kind.x <= 6. + 19. / 256.) {
    p = forgeMotion(p, v.kind.x, true);
  }
  return warp(p);
}

@vertex
fn shadowVS(v: Geometry) -> @builtin(position) vec4f {
  var ignore = 0.;
  return g.light * vec4f(displace(v, &ignore), 1.);
}

// Use the pool tessellation for the substrate as well as the film.
// Identical sample positions keep a sub-millimetre film above the bed.
@vertex
fn floorVS(@builtin(vertex_index) id: u32) -> Varyings {
  let n = u32(g.detail.x);
  let ij = vec2f(f32(id % (n + 1u)), f32(id / (n + 1u)));
  let coord = (ij / f32(n) - .5) * g.pool.x + vec2f(0., g.pool.y);
  let p = vec3f(coord.x, floorSample(coord).x, coord.y);
  let grad = floorGradient(coord, 0.);
  let normal = normalize(vec3f(-grad.x, 1., -grad.y));
  let world = warp(p);
  return Varyings(clip(world), world, normal, vec2f(-2., 1.), p, vec3f(1.), 0.);
}

@vertex
fn rockVS(v: Geometry, @builtin(vertex_index) vid: u32) -> Varyings {
  var speed = 0.;
  var p = displace(v, &speed);
  // Unindexed procedural terrain is stored as triples. Project barycentric
  // weights linearly in screen space to keep wires a constant pixel width.
  let tri = select(vec3f(0.), vec3f(1.), vec3u(vid % 3u) == vec3u(0u, 1u, 2u));
  let id = select(floor(v.kind.x), v.kind.x, floor(v.kind.x) == 6. || (atLake() && v.kind.x < 1.));
  var normal = v.n;
  var shade = abs(v.kind.y);
  if (hasRegionalObjects() && id == 11.) {
    return bambooVertex(v, p, tri, speed);
  }
  if (id == 0.) {
    if (v.kind.y > 2.) {
      let code = u32(v.kind.y);
      shade = f32(code & 4095u) / 2048.;
      if (photoLook() && bankBed() <= 1.) {
        let slope = shootNormal(vec2f(f32((code >> 12u) & 63u), f32(code >> 18u)) / 63.);
        normal = normalize(mix(v.n, slope, select(.68, .84, bankBed() == 1.)));
      }
    }
    if (inGorge() && v.kind.x > 0. && gorgeCold() > 0.) {
      let ice = gorgeGrown(v.p, v.n, shade);
      p += ice.p - v.p;
      normal = ice.n;
    }
    return Varyings(clip(p), p, normal, vec2f(id, shade), v.p, tri, speed);
  }
  if (hasRegionalObjects() && v.kind.x == 6. && v.kind.y == 10. && g.style.w == 12.) {
    p.z -= .19 * stationRecess(v.p);
  }
  if (v.kind.x >= 5.25 && v.kind.x < 6.) {
    normal = waterfrontMotion(normal, v.kind.x, false);
  }
  if (v.kind.x >= 6. + 17. / 256. && v.kind.x <= 6. + 19. / 256.) {
    normal = forgeMotion(normal, v.kind.x, false);
  }
  if (id == 6.1875) {
    // Flutes of the ruins. Flatten them toward a round shaft as they
    // shrink to a few pixels, before their edges can shimmer.
    let pixel = 2. * clip(p).w * g.sampling.x / (g.screen.y * length(vec3f(g.vp[0].y, g.vp[1].y, g.vp[2].y)));
    let keep = 1. - .8 * smoothstep(.004, .028, pixel);
    let lean = floor(shade * .5) - 1.;
    shade = (shade - 2. * lean - 2.) * mix(.94, select(1.08, .8, lean == 0.), keep);
    let turn = .55 * lean * keep;
    normal =
      vec3f(normal.x * cos(turn) + normal.z * sin(turn), 0., normal.z * cos(turn) - normal.x * sin(turn));
  }
  var local = v.p;
  // Keep the courses of a worn pyramid level.
  if (hasRegionalObjects() && id == 6.4375) {
    local.y -= courseLoss(shade);
    shade = coursePlace(shade);
  }
  if (id == RELIEF) {
    let code = u32(v.kind.y);
    local = vec3f(vec2f(f32(code & 1023u), f32((code >> 10u) & 1023u)) / 1023., f32((code >> 20u) & 1u));
    shade = f32(code >> 21u);
  }
  if (id == 8. || id == 9. || id == 10.) {
    let stalk = id == 10.;
    let code = u32(shade);
    let across = (code >> 16u) & 3u;
    let stem = across == 3u;
    shade = f32(code & 65535u) / 32768.;
    local = vec3f(f32((code >> 18u) & 31u) / 24., f32(across) - 1., select(shade, -1., stem));
    let h = select(sat(length(v.n) - 1.), sat(v.p.y - v.n.y), stalk);
    let dir = v.p - v.n;
    if (!stalk) {
      // Never thinner than a pixel, or a blade seen from its edge breaks
      // into dashes. Widen it across the line of sight.
      let pixel =
        2. * g.sampling.x * clip(p).w / (g.screen.y * length(vec3f(g.vp[0].y, g.vp[1].y, g.vp[2].y)));
      let out = normalize(v.n.xz);
      let side = normalize(cross(scenePoint(g.eye.xyz) - p, v.n));
      let facing = dot(side, vec3f(-out.y, 0., out.x));
      p +=
        side
          * select(-1., 1., facing > 0.)
          * local.y
          * max(0., max(.55 * pixel, .0015) - .003 * (1. - local.x) * abs(facing));
      normal = normalize(vec3f(.45 * out.x, .85, .45 * out.y));
      // Darken it by the share of the pixel it doesn't fill, like the gaps
      // around it, or the thin ends sparkle as the camera moves.
      shade *= mix(.58, 1., min(1., .004 * (1.15 - local.x) / (.55 * pixel)));
    } else {
      normal = normalize(vec3f(dir.x, select(.4, .001, stem), dir.z));
    }
    if (stem) {
      local.y = dot(normal.xz, vec2f(.78, .62));
      local.z = -1. - hash(dot(v.n, vec3f(371., 73., 511.)));
    }
    if (id == 10. && g.hemp.x > 0.) {
      if (code >= 8388608u) {
        let part = (code >> 21u) & 3u;
        let offset = bractOffset(code);
        normal = normalize(vec3f(offset.x, .004 + offset.y * .17, offset.z));
        // Keep the full rest position. The stems stand less than a metre
        // from the root, so each part fits its own interval on the Z axis.
        local = vec3f(dir.xy, dir.z - 4. * f32(max(part, 1u)));
        shade = select(.75, 1.11, part != 0u);
        if (part == 3u) {
          local = sugarLocal(code);
          normal = normalize(vec3f(offset.x, .09, offset.z));
          shade = .73 + .28 * local.x;
        }
      } else {
        shade = f32(code & 31u) / 24.;
        if (stem) {
          let axis = hempAxis(code);
          let up = (f32((code >> 5u) & 31u) - 16.) / 15.;
          let flat = axis * sqrt(max(0., 1. - up * up));
          normal = normalize(vec3f(flat.x, up * g.grove.y / g.grove.x, flat.y));
          local.y = dot(axis, vec2f(.78, .62));
        } else {
          local = fanLocal(code);
          normal = fanNormal(code, local.x);
          shade = .85 + .16 * local.x + .23 * (local.z - .5) * g.living.z;
        }
      }
    }
    shade *= exp(-1.03 * g.living.y * (1. - smoothstep(.0, .36, h)));
    shade *= 1. + g.living.z * (hash(fract(v.kind.x) * 827.) - .5) * .56;
  }
  return Varyings(clip(p), p, normal, vec2f(id, shade), local, tri, speed);
}

// Weathering follows world coordinates so veins stay on the stone during camera motion.
fn patina(c: vec3f, p: vec3f, n: vec3f, plant: bool) -> vec3f {
  let uv = (p.xy + p.z * vec2f(.58, .73)) * g.style.z;
  let mineral = fbm(uv * 2.4);
  let wear = fbm(uv * 14. + mineral * 5.);
  let luminance = dot(c, vec3f(.24, .68, .08));
  let gold = vec3f(1., .53, .088);
  if (plant) {
    let aged = smoothstep(.16, .82, mineral + .23 * n.y);
    return mix(c, (.016 + 1.7 * luminance) * mix(vec3f(.31, .33, .18), gold, aged), sat(.85 * g.game.z));
  }
  let seam = 1. - smoothstep(.006, .033, abs(mineral + .13 * wear - .58));
  let edge = pow(sat(n.y + .14), 4.) * smoothstep(.43, .72, wear);
  let gilt = (seam * .48 + edge * .72) * smoothstep(.25, .6, wear) * g.game.z;
  return mix(c, vec3f(.67, .76, .8) * luminance, .67) + gold * gilt * (.18 + luminance);
}

// A world-space grain keeps cut layers aligned across boulders and scanned stone.
fn modelSurface(p: vec3f, n: vec3f, view: vec3f, base: vec3f, lit: vec3f, tri: vec3f) -> vec3f {
  let facet = cross(dpdx(p), dpdy(p));
  let normal = facet * inverseSqrt(max(1e-16, dot(facet, facet)));
  let side = select(-1., 1., dot(normal, view) > 0.);
  let f = normalize(mix(n, normal * side, g.workstation.x) + vec3f(0., 1e-6, 0.));
  let spec = pow(sat(dot(reflect(-view, f), view)), g.workstation.w);
  let head = sat(dot(f, view));
  let fill = sat(dot(f, g.sun.xyz));
  let tone = round(dot(base, vec3f(2.3, 5.8, .8)) + .64 * round(p.y));
  let scale = select(.64, .31, g.style.x == POLYGON);
  let color = .55 + .47 * cos(g.modeler.z + tone * 1.51 + vec3f(0., -2.094395, 2.094395));
  let pigment = mix(base, color * scale, g.modeler.y);
  let diffuse = .14 + .83 * fill + .64 * g.workstation.y * head;
  var result = mix(lit, pigment * diffuse, g.wire.w) + .83 * g.workstation.z * spec;
  let d = length(p - g.eye.xyz);
  let mist = 1. - exp(-.079 * g.vrSky.x * d);
  let horizon = .43 + .36 * cos(g.vrSky.z + vec3f(0., -2.0944, 2.0944));
  result = mix(result, horizon, mist);
  let bary = tri / max(fwidth(tri) * g.sampling.x, vec3f(.00001));
  let near = min(bary.x, min(bary.y, bary.z));
  let line = 1. - smoothstep(g.wire.y * .45 - .46, g.wire.y * .45 + .46, near);
  let wire = .72 + .71 * cos(g.wire.z + vec3f(0., -2.0944, 2.0944));
  return mix(result, wire, g.wire.x * line * (1. - mist));
}

// Placed rocks supply their own material and moss in placed-stone.wgsl.
fn bankBed() -> f32 {
  return g.scene.x;
}

fn bankMoss() -> f32 {
  return g.carpet.x;
}

fn stoneDye() -> vec4f {
  return vec4f(0.);
}

fn millBed() -> bool {
  return bankBed() >= 14. && bankBed() < 22.;
}

fn stoneFinish(p: vec3f, c: vec3f, eye: vec3f, n: vec3f, footprint: f32) -> vec4f {
  let uv = vec2f(p.x + .63 * p.z, p.y - .27 * p.x) * g.style.z;
  let node = fbm(uv * 2.3);
  let face = 1. - abs(dot(n, eye));
  let mineral = .5 + .5 * cos(vec3f(0., -2.09, 2.09) + 10. * node + face * 6.);
  let stripe = abs(sin(uv.y * 6. + node * 12.));
  let vein = 1. - smoothstep(.015, .14, stripe);
  let grain = noise(uv * 93.);
  var base = vec3f(.14, .27, .42);
  var polish = .31;
  switch i32(bankBed()) {
    case 6: {
      base = vec3f(.24, .335, .37) + mineral * (.39 + .4 * grain);
      polish = .15;
    }
    case 7: {
      base = mix(vec3f(.57, .181, .055), vec3f(.046, .242, .191), smoothstep(.42, .62, node + .12 * grain));
      polish = .22;
    }
    case 8: {
      // Bends finer than a hand cut a vein into black dots. Below a pixel it widens and pales.
      let bend = .62 * noise(uv * 1.1) + .3 * noise(uv * 2.6) + .08 * noise(uv * 6.3);
      let width = .07 + .42 * smoothstep(.3, .9, noise(uv * 1.7 + 31.));
      let soft = width + min(.6, 9. * footprint * g.style.z);
      let seam =
        (1. - smoothstep(0., soft, abs(sin(uv.y * 3.2 + bend * 11.))))
          * width
          / soft
          * (.55 + .45 * smoothstep(.2, .7, noise(uv * 2.9 + 77.)));
      base = mix(vec3f(.63, .616, .57), vec3f(.055, .083, .12), sat(seam + .27 * node));
      polish = .26;
    }
    case 9: {
      base = mix(vec3f(.007, .078, .034), vec3f(.1, .42, .29), node * .92) + .085 * vein;
      polish = .19;
    }
    case 10: {
      base =
        mix(vec3f(.27, .038, .47), vec3f(.83, .31, .039), smoothstep(.42, .64, node)) * (.58 + .47
          * floor(stripe * 3.)
          / 2.);
      polish = .14;
    }
    case 11: {
      base = vec3f(.047, .039, .036) * (.46 + node) + vec3f(.89, .091, .003) * vein * grain;
      polish = .76;
    }
    case 12: {
      base = mix(vec3f(.19, .049, .014), vec3f(.53, .172, .049), node) * (.8 + .32 * grain);
      polish = .64;
    }
    default: {
      // Uneven beds of slate, split into thin leaves. They fade before they are finer than a pixel.
      let far = smoothstep(.02, .09, footprint);
      let bed = 1.5 * node + 4.5 * mix(fbm(vec2f(.5 * uv.x + node, 5. * uv.y + 2. * node)), .5, far);
      let leaf = fbm(vec2f(1.1 * uv.x, 17. * uv.y + 3. * node)) - .5;
      base = vec3f(.083, .129, .17) * (.45 + .2 * mix(floor(bed), bed - .5, far) + .5 * leaf * (1. - far));
      polish = .47;
    }
  }
  let damp = (1. - smoothstep(0., 1.84, p.y)) * g.fx.x;
  return
    vec4f(mix(c, base * (.51 + node * .7 + .21 * grain), .86) * (1. - damp * .32), mix(polish, .127, damp));
}

fn canyonStrata(p: vec3f, base: vec3f) -> vec3f {
  let layer = p.y * 1.3 + .13 * p.x + .051 * p.z + .18 * noise(p.xz * .64);
  let bands = fract(layer);
  let color = mix(vec3f(.314, .066, .028), vec3f(.75, .317, .125), hash(floor(layer)));
  let seam = 1. - smoothstep(.017, .09, abs(bands - .22));
  let grain = fbm(vec2f((p.x + p.z) * 5., p.y * 12.));
  let shelf = .24 + .23 * noise(vec2f(layer * 31., p.x * .49)) + .36 * seam + .83 * grain;
  return mix(base, base * .46 + color * shelf, .59);
}

fn bedColor() -> vec3f {
  if (bankBed() == 5.) {
    return vec3f(.74, .51, .233);
  }
  if (bankBed() == 1.) {
    return vec3f(0.53, 0.82, 0.98);
  }
  if (bankBed() == 2.) {
    return vec3f(0.51, 0.19, 0.066);
  }
  if (bankBed() == 3.) {
    return vec3f(0.033, 0.023, 0.04);
  }
  if (bankBed() == 4.) {
    return vec3f(0.56, 0.58, 0.62);
  }
  return vec3f(0.125, 0.135, 0.123);
}

@group(0) @binding(6) var<storage, read> moisture: array<vec4f>;

// The solver stores values at grid vertices. Reconstruct them continuously
// across the rock instead of stamping a square wet patch per impact.
fn wetSample(id: i32) -> vec4f {
  let sample = moisture[id];
  return vec4f(sample.xyz, rockWetness(sample.w));
}

fn waterField(p: vec2f) -> vec4f {
  let n = i32(g.detail.x);
  let uv = (p - vec2f(0., g.pool.y)) / g.pool.x + .5;
  let q = clamp(uv * g.detail.x, vec2f(0.), vec2f(g.detail.x - 1.));
  let cell = min(vec2i(q), vec2i(n - 2));
  let id = cell.y * n + cell.x;
  let f = q - vec2f(cell);
  let a = mix(wetSample(id), wetSample(id + 1), f.x);
  let b = mix(wetSample(id + n), wetSample(id + n + 1), f.x);
  return mix(a, b, f.y);
}

// Back-project sunlight from a rock to the mean water plane. Estimate
// the area of the ray bundle there from the local wave curvature. The
// reflected bundle climbs nearby banks, the transmitted one lights the bed.
fn bankCaustic(p: vec3f, n: vec3f) -> f32 {
  let h = p.y - poolStage();
  if (g.fx.w < 2. || g.focusRays.x <= 0. || g.sun.y < .08 || abs(h) > 3. || g.ice.x >= 1.) {
    return 0.;
  }
  let up = vec3f(0., 1., 0.);
  let eta = 1. / max(1., g.fluid.w);
  let ray = select(refract(-g.sun.xyz, up, eta), reflect(-g.sun.xyz, up), h > 0.);
  let facing = sat(-dot(n, ray));
  if (facing <= 0.) {
    return 0.;
  }
  let distanceToWave = h / ray.y;
  let source = p.xz - ray.xz * distanceToWave;
  let dx = g.pool.x / g.detail.x;
  if (any(abs(source - vec2f(0., g.pool.y)) > vec2f(.5 * g.pool.x - 2. * dx))) {
    return 0.;
  }
  let v = waterField(source);
  if (v.z < 0.) {
    return 0.;
  }
  let d = vec2f(dx, 0.);
  let x = waterField(source + d);
  let y = waterField(source + d.yx);
  let left = waterField(source - d);
  let back = waterField(source - d.yx);
  if (min(min(x.z, y.z), min(left.z, back.z)) < 0.) {
    return 0.;
  }
  let bend = select(eta - 1., 2. * g.sun.y, h > 0.) * g.waves.x * distanceToWave / (dx * dx);
  let area = 1. - bend * vec2f(x.x + left.x - 2. * v.x, y.x + back.x - 2. * v.x);
  let gain = max(0., 1. / max(.28, abs(area.x * area.y)) - 1.);
  let fade = (1. - smoothstep(1., 3., abs(h))) * (1. - g.ice.x) * (1. - sat(v.z * g.fx.y));
  return gain * fade * facing * g.sun.y * g.focusRays.x * select(.23, .085, h > 0.);
}

// Each slot packs two consecutive heights, with an exposed stone and
// a sheltered pore at each height. Interpolate before shading so a slow
// drawdown never exposes the 6 cm sample grid as horizontal steps.
fn floodBand(i: u32) -> vec2f {
  let bands = g.highWater[i >> 1u];
  return select(bands.xy, bands.zw, (i & 1u) != 0u);
}

// Wet rock and shore life cost time even when skipped, so a dry scene's
// passes are compiled without them.
override flooding: bool = false;

fn retainedWater(p: vec3f, face: vec3f, broad: f32, fine: f32, pixel: f32) -> vec3f {
  if (p.y < poolStage() - .08 || p.y > 2.07) {
    return vec3f(0.);
  }
  let edge = .5 * g.pool.x - max(abs(p.x), abs(p.z - g.pool.y));
  if (edge <= 0.) {
    return vec3f(0.);
  }
  // Capillary fringe follows the same pits as the rock material. The
  // narrow detail fades with distance to keep a steady edge in motion.
  let detail = 1. - smoothstep(.011, .094, pixel);
  let wick = .012 + .11 * broad + .077 * (fine - .5) * detail;
  let h = clamp((p.y - wick + .24) / .06, 0., 35.);
  let i = min(u32(h), 34u);
  let levels = mix(floodBand(i), floodBand(i + 1u), h - f32(i));
  let shelter = smoothstep(.33, .76, .71 * broad + .29 * mix(.5, fine, detail));
  let ledge = smoothstep(.32, .81, face.y);
  let damp = mix(levels.x, levels.y, sat(shelter + .37 * ledge));
  // Stone dries in patches. Raised faces in the sun turn pale while much
  // water is left, and cracks stay dark until the last of it.
  let raised = sat(1.05 - shelter + .35 * (fine - .5) * detail) * (.55 + .45 * sat(dot(face, g.sun.xyz)));
  let wet = smoothstep(.03 + .27 * raised, .5 + .38 * raised, damp);
  let mask =
    smoothstep(0., .36, edge)
      * smoothstep(-.08, -.01, p.y - poolStage())
      * (1. - smoothstep(1.87, 2.04, p.y - wick));
  // Moss takes the damp hollows first. More of it spreads over the face.
  let clump =
    mix(
      .5,
      .5 * faceNoise(p, face, 6.3, 0.) + .3 * faceNoise(p, face, 27., 4.) + .2 * faceNoise(p, face, 110., 8.),
      1. - smoothstep(.03, .12, pixel),
    );
  let tuft =
    .45 * broad
      + .33 * clump
      + .22 * mix(.5, fine, detail)
      + .13 * ledge
      + .12 * detail * (faceNoise(p, face, 190., 3.) - .5);
  let growth =
    smoothstep(0., .3, g.flood.z)
      * smoothstep(.71 - .34 * g.flood.z, .765 - .32 * g.flood.z, tuft)
      * smoothstep(.04, .6, levels.y)
      * smoothstep(-.45, .1, face.y);
  return mask * vec3f(wet * g.flood.y, growth, ledge * shelter * levels.y * g.flood.y);
}

// Water fills the pores, so less light comes back and its color deepens.
// Pale porous stone loses the most. Strongly colored stone keeps more of
// its light, or red rock would turn black. The film also darkens by .31 later.
fn floodStain(base: vec3f, memory: vec3f, fine: f32) -> vec3f {
  let light = dot(base, vec3f(.3, .59, .11));
  let high = max(base.r, max(base.g, base.b));
  let vivid = smoothstep(.55, .88, 1. - min(base.r, min(base.g, base.b)) / max(high, .001));
  let deep = max(vec3f(0.), mix(vec3f(light), base, mix(1.24, 1.1, vivid)));
  let stone = mix(base, deep * mix(mix(.76, .6, smoothstep(.04, .36, light)), .8, vivid), memory.x);
  let moss = mix(vec3f(.012, .036, .007), vec3f(.1, .2, .034), smoothstep(.22, .8, fine));
  return mix(stone, moss * (.8 + .35 * light), .88 * memory.y);
}

// Smooth where a film covers the pits, and soft where moss covers the film.
fn floodRough(rough: f32, memory: vec3f) -> f32 {
  let film = mix(rough, min(rough, .16), .85 * memory.x);
  return mix(mix(film, .12, memory.z), .74, .9 * memory.y);
}

// The film mirrors the sky and tightens the sun's highlight. This is what
// shows on rock that is already too dark to darken.
fn floodShine(n: vec3f, view: vec3f, rough: f32, light: f32, memory: vec3f) -> vec3f {
  let film = memory.x * (1. - .85 * memory.y);
  if (film <= 0.) {
    return vec3f(0.);
  }
  let ray = reflect(-view, n);
  let sky = environment(ray, rough) * schlick(.04, sat(dot(n, view))) * sat(ray.y + .3);
  return film * (1.1 * sky + .55 * light * lightColor() * ggx(n, view, max(.1, .8 * rough), .04));
}

// A fresh film fills the pits just above a wave crest. Spray reaches
// farther up the face and drains back slowly with the solver's wetness.
fn shoreFilm(p: vec3f, face: vec3f, broad: f32, fine: f32, pixel: f32) -> f32 {
  let amount = g.fx.x * openWater();
  let bank = p.y - poolStage();
  if (amount <= 0. || bank < -.56 || bank > 1.1 || g.scene.z >= 2. || g.pattern.x != 0.) {
    return 0.;
  }
  let edge = g.pool.x * .5 - max(abs(p.x), abs(p.z - g.pool.y));
  if (edge <= 0.) {
    return 0.;
  }
  // Reach one cell out from the solid side to sample the reflected wave.
  let sampleAt = p.xz + face.xz * min(.19, g.pool.x / g.detail.x);
  let wave = waterField(sampleAt);
  let rise = sat(wave.y * .53) * g.waves.x;
  var level = (poolSwell(p.xz - .1 * face.xz).x + wave.x) * g.waves.x + whirlSurface(p.xz).x;
  if (g.checkTone.y > 0.) {
    let cell = floorSample(sampleAt);
    if (cell.y < .0001) {
      return 0.;
    }
    level = cell.x + cell.y;
  }
  let wick = .032 + .115 * broad + .092 * (fine - .5) + .19 * wave.w + .055 * rise;
  let fade = .036 + .62 * min(pixel, .13);
  let height = p.y - level;
  let film = (1. - smoothstep(wick - fade, wick + fade, height)) * smoothstep(-.42, -.035, height);
  return amount * film * smoothstep(0., .26, edge) * (1. - smoothstep(.62, 1.1, bank));
}

// Darken the stone beneath the crown and the attached part of the
// redirected jet. Test distance in 3-D so a detached thread doesn't
// project a wet stripe across the rock behind it.
fn shelfFilm(p: vec3f, fine: f32, pixel: f32) -> f32 {
  if
    (g.fx.x <= 0.
      || p.y < 0.
      || p.y > 4.7
      || p.z < -3.4
      || p.z > 1.9
      || g.rockLand[0].z + g.rockLand[1].z + g.rockLand[2].z <= 0.)
  {
    return 0.;
  }
  var wet = 0.;
  for (var jet = 0u; jet < 3u; jet++) {
    if (g.rockLand[jet].z <= 0.) {
      continue;
    }
    let base = jet * 30u + 12u;
    let hit = g.rockTrace[base];
    let width = g.rockTrace[base + 1u].w;
    if (width <= 0. || abs(p.x - hit.x) > 1.6 || p.y > hit.y + .38) {
      continue;
    }
    let flow = arrivalFlow(hit.w) * flowPulse(-hit.w * g.fallPace.z);
    let breadth = .17 + .46 * freeOutlet(jet + 1u).y * g.cascade.y * min(1., sqrt(flow / 10.5));
    let aspect = vec3f(.28 / breadth, 1., 1.);
    var distance2 = 1.;
    var a = hit.xyz;
    for (var k = 1u; k < 5u; k++) {
      let b = g.rockTrace[base + k].xyz;
      let v = (b - a) * aspect;
      let q = (p - a) * aspect;
      let r = q - v * sat(dot(v, q) / max(.0001, dot(v, v)));
      distance2 = min(distance2, dot(r, r));
      a = b;
    }
    let film = 1. - smoothstep(.095, .32 + min(.1, pixel), sqrt(distance2) + .12 * (fine - .5));
    wet = max(wet, film * width * smoothstep(.005, 1.3, flow));
  }
  return g.fx.x * sat(g.entrain.w * 1.6) * wet;
}

// Wetting and short-range occlusion at the upper waterline. The pool
// moisture grid does not reach this far up. Locate the actual shaped rim
// first so a narrow pour does not lacquer the entire face of the cliff.
fn sillFilm(p: vec3f, broad: f32, fine: f32, pixel: f32) -> vec2f {
  let liquid = openWater();
  let reach0 = select(2.51, -g.channel.x, g.channel.x < 0.);
  if
    (liquid <= 0.
      || p.y < 5.38
      || p.y > 7.26 + .3 * (reach0 - 2.51)
      || p.z < -3.33 - reach0
      || p.z > .76
      || abs(p.x - BRINK.x) > 6.74
      || g.scene.z >= 2.
      || g.pattern.x != 0.)
  {
    return vec2f(0.);
  }
  let rim = crestAt(p.x);
  let river = g.channel.x > 0.;
  let z = select(BRINK.z, sillZ(p.x - rim.x, 0.), river) + rim.z;
  let advance = p.z - z;
  if (advance < -reach0 || advance > .84) {
    return vec2f(0.);
  }
  let d = max(0., -advance);
  var section = runSection(d);
  if (river) {
    section = channelSection(d);
  }
  let width = section.y + siteCrest(.5, d).x;
  let margin = width - abs(p.x - section.x);
  let high = sillGroove(p.x);
  let edge = .19 * (broad - .5) + .12 * (fine - .5);
  let head = section.z + .054 * g.jetEdge.x * high;
  let feed = arrivalFlow(0.) * flowPulse(0.);
  let flow = smoothstep(.01, 1.4, feed);
  let reach = g.cascade.z * (1.48 + .75 * sqrt(feed / 10.5));
  let t = max(0., advance - .093 * high) / max(.2, reach);
  let h = p.y - head + g.jetSection.y * t * t;
  let fade = .042 + .52 * min(.13, pixel);
  let height = 1. - smoothstep(.065 + edge - fade, .17 + edge + fade, h);
  let drain = smoothstep(-1.03, -.19, p.y - head + .39 * (broad - .5) + .16 * (fine - .5));
  var shoulder = smoothstep(-.22, .1, margin + edge);
  // The short feeder can also spill through the three upper notches.
  // Match stream() and gather. The fourth notch is on the lower shelf.
  if (!river && g.style.w != 12. && g.plunging.z == 0. && margin < .26) {
    let gather = g.fallShape.x * g.fallPath.w;
    let side = sat(g.entrain.w) * (1. - smoothstep(.32, .87, gather));
    for (var i = 1u; i <= 3u; i++) {
      let slot = freeOutlet(i);
      let arm = runArm(mix(slot.x, BRINK.x, gather), d);
      let gap = .5 * slot.y * g.cascade.y * arm.y - abs(p.x - arm.x);
      shoulder = max(shoulder, side * smoothstep(-.15, .09, gap + edge));
    }
  }
  let spring = 1. - smoothstep(reach0 - .94, reach0 - .04, d);
  let strip = liquid * flow * shoulder * spring * (1. - smoothstep(.48, .83, advance));
  let film = g.fx.x * strip * drain * height;
  // Absorb skylight under a wet overhang, keeping a broken bright rim
  // on the cap stone where the meniscus reaches its exposed face.
  let contact =
    strip * (1. - smoothstep(.02, .23, abs(h - edge * .47))) * smoothstep(-.07, .09, advance + .1);
  return vec2f(film, contact);
}

// A broad pool emitter plus the vertical cascade. Preserve the scanned
// surface occlusion and roughness instead of adding orange to every rock.
fn lavaBounce(p: vec3f, n: vec3f, view: vec3f, base: vec3f, rough: f32) -> vec3f {
  let edge = vec3f(clamp(p.x, -1.6, 1.6), -.14, clamp(p.z, -1.4, 7.));
  let fall = vec3f(-.38, clamp(p.y, .33, 5.9), -1.73);
  let v = edge - p + vec3f(0., .001, .002);
  let w = fall - p + vec3f(.001, 0., .002);
  let flick = .74 + .29 * noise(p.xz * .74 + g.eye.w * .18);
  let hot = max(.0, dot(n, normalize(v))) / (1. + .33 * dot(v, v));
  let air = max(.0, dot(n, normalize(w))) / (1. + .18 * dot(w, w));
  let sheen = pow(sat(dot(reflect(-view, n), normalize(w))), mix(30., 4., rough));
  let lava =
    vec3f(1., .163, .018)
      * g.river.z
      * flick
      * ((base + .022) * (hot * 3.8 + air * 2.8 + .37 * exp(-abs(p.y))) + .31 * sheen * (1. - rough));
  if (g.lavaFire.x <= 0.) {
    return lava;
  }
  return lava + lavaFireLight(p, n, view, base, rough);
}

// Flames stand above the crust, so they reach ledges the lava cannot see.
// Neighbouring stones waver apart from each other and never together.
fn lavaFireLight(p: vec3f, n: vec3f, view: vec3f, base: vec3f, rough: f32) -> vec3f {
  let rise = .45 * g.lavaFire.y;
  let a = vec3f(clamp(p.x, -1.9, 1.5), poolStage() + rise, clamp(p.z, -1.2, 6.)) - p;
  let b = vec3f(-.5, clamp(p.y + rise, .5, 5.6), -1.5) - p;
  let da = dot(a, a) + .12;
  let db = dot(b, b) + .3;
  let la = a * inverseSqrt(da);
  let lb = b * inverseSqrt(db);
  let waver = .7 + .6 * noise(p.xz * .83 + p.y * .6 + g.eye.w * vec2f(1.3, -1.9));
  let flood = sat(.12 + dot(n, la)) / (1. + .55 * da) + .45 * sat(.08 + dot(n, lb)) / (1. + .4 * db);
  let spec = pow(sat(dot(n, normalize(la + view))), mix(70., 6., rough)) * (1. - rough) / (1. + .4 * da);
  return
    vec3f(1., .33, .055)
      * waver
      * g.lavaFire.x
      * sqrt(max(.05, g.lavaFire.y))
      * g.river.z
      * ((base + .018) * flood * 4. + spec * .5);
}

// Stone wetted by plasma glows. The wet ground stops about eight metres out, so
// the glow has to thin out on the way there.
fn plasmaGlow(p: vec3f, wet: f32) -> vec3f {
  return finishTint() * .48 * wet * finishShare(4.) * (1. - smoothstep(3.5, 8., length(p.xz)));
}

// Broaden a narrow wet reflection where a grazing footprint crosses
// many small normal variations. Preserve face-on detail and dry stone.
fn wetLobe(rough: f32, wet: f32, n: vec3f, view: vec3f, pixel: f32, variance: f32) -> f32 {
  let grazing = 1. - smoothstep(.04, .62, abs(dot(n, view)));
  let unresolved = smoothstep(.002, .046, pixel);
  let strength = sat(wet) * g.stability.z * unresolved * (.22 + .78 * grazing);
  return min(1., sqrt(rough * rough + strength * min(.088, .018 + .093 * variance)));
}

// Water caught on the sill contributes to the film and the contact shadow.
// A slide uses the distance to the stream instead (slide-stone.wgsl).
struct BankWater {
  wet: f32,
  film: f32,
  shadow: f32,
  soaked: f32,
}

fn bankWater(cap: vec2f, damp: f32, away: f32, p: vec3f, blotch: f32, fine: f32) -> BankWater {
  return BankWater(max(damp, cap.x * .81), cap.x, cap.y, 0.);
}

// Reuse each bank pipeline for the depth fill and final color. Keep the
// reflected waterline discard identical before either branch.
@group(1) @binding(0) var<uniform> bankDepthOnly: u32;

@fragment
fn rockFS(v: Varyings) -> ZonePixel {
  return bankLook(v, i32(v.kind.x + 0.5));
}

fn bankLook(v: Varyings, kind: i32) -> ZonePixel {
  let p = v.world;
  let sheet = cross(dpdx(p), dpdy(p));
  let ds = dpdx(v.local.xy);
  let dt = dpdy(v.local.xy);
  let across = dpdy(p) * ds.x - dpdx(p) * dt.x;
  let footprint = max(length(dpdx(p)), length(dpdy(p))) * g.sampling.x;
  if (inGorge() && abs(v.kind.x - BRIDGE_RAIL) < .001) {
    discard;
  }
  if (g.detail.z > 0. && p.y < poolStage()) {
    discard;
  }
  if (hasRegionalObjects() && v.kind.x > 11.005 && v.kind.x < 11.5 && bambooGap(v)) {
    discard;
  }
  if (inGorge() && gorgeGap(i32(v.kind.x + .5), v.kind.y, v.tri, vec2f(dpdx(v.tri.z), dpdy(v.tri.z)))) {
    discard;
  }
  if (bankDepthOnly != 0u) {
    return zonePixel(vec4f(0.), Z_STONE);
  }
  if (atLake() && kind == 1 && lakeLeafGap(v.tri, v.local, footprint)) {
    discard;
  }
  if (atLake() && kind == 1 && g.ice.z > 0. && leafDown(v.kind.y, v.local)) {
    discard;
  }
  let glacier = kind == 0 && glacialBed();
  let terrace = kind == 6 && v.kind.x > 6.011 && v.kind.x < 6.106;
  let relief = terrace && abs(v.kind.x - RELIEF) < .001;
  let atStation =
    hasRegionalObjects() && !terrace && g.style.w == 12. && (kind == 4 || kind == 6) && p.z < 0.;
  let finish = i32(round(v.kind.y));
  let fixture = atStation;
  let eye = select(g.eye.xyz, scenePoint(g.eye.xyz), fixture || (kind == 10 && g.hemp.x > 0.));
  let view = normalize(eye - p);
  let plant = kind == 1 || kind == 2 || kind == 3 || kind >= 7;
  let ribbon = kind >= 8 && kind <= 11 && photoLook();
  let hemp = kind == 10 && g.hemp.x > 0.;
  let flower = hemp && v.local.z < -2.5;
  let fan = hemp && v.local.z >= 0. && g.living.w > 0.;
  var fanScan = vec4f(.5);
  var leafLod = 0.;
  if (fan) {
    leafLod = fanLod(ds, dt, g.sampling.x);
    fanScan = textureSampleLevel(fanMaps, linear, fanUV(v.local, leafLod), 0, leafLod);
    if (fanScan.a < fanThreshold(leafLod)) {
      discard;
    }
  }
  let part = round(-.25 * v.local.z);
  let culm = hasRegionalObjects() && kind == 11 && v.local.z < 0.;
  var n = normalize(v.normal);
  var uv = vec2f(p.x + p.z * 0.72, p.y + p.z * 0.58 - p.x * 0.16);
  if (hasRegionalObjects() && kind == 6 && !terrace && g.style.w == 11.) {
    uv = pyramidSheet(p, n);
  }
  var fine = .5;
  var blotch = .5;
  var skin = vec3f(0.);
  var rockRelief = 0.;
  let bloom = flower && g.living.w > 0. && ribbon && part == 1.;
  if (bloom) {
    let pos = vec3f(v.local.xy, v.local.z + 4.);
    let facet = sheet * inverseSqrt(max(1.e-20, dot(sheet, sheet)));
    skin = bractTile(pos, mix(n, select(-facet, facet, dot(n, facet) > 0.), .34), footprint);
    fine = skin.r;
    blotch = bractGrain(pos * 73.);
  } else if (flower) {
    let pos = vec3f(v.local.xy, v.local.z + 4. * part);
    fine = mix(.5, bractGrain(pos * 662.), 1. - smoothstep(.0007, .0038, footprint));
    blotch = .66 * bractGrain(pos * 218.) + .34 * bractGrain(pos * 71.);
  } else if (fan) {
    fine = fanScan.r;
    blotch = .45 + .11 * v.local.x;
  } else if (ribbon) {
    // Keep pigmentation attached while a leaf bends. The third component
    // identifies the stalk or carries the individual blade's variation.
    let seed = v.local.z;
    let grainScale = select(vec2f(12., 3.), vec2f(1.3, 7.5), seed < 0.);
    let surface = v.local.xy * grainScale + vec2f(seed * 111., seed * 71.);
    fine = noise(surface * 3.26);
    blotch = noise(surface + .35 * fine);
  } else {
    fine = fbm(uv * 12.);
    blotch = fbm(uv * 1.6 + fine * 0.42);
  }
  let splatter = waterField(p.xz).w;
  var cap = vec2f(0.);
  if (!plant) {
    cap = sillFilm(p, blotch, fine, footprint);
  }
  if (kind == 0 || kind == 4) {
    cap.x = max(cap.x, shelfFilm(p, fine, footprint));
  }
  let damp =
    g.fx.x * max(
      max(g.weather.z * .83, splatter),
      (1. - smoothstep(0.05, 1.65 + blotch * 1.3, p.y)) * sat((8. - length(p.xz)) * 0.8 + 0.3),
    );
  let water = bankWater(cap, damp, v.local.x, p, blotch, fine);
  let soaked = water.soaked;
  var wet = water.wet;
  if (kind < 0) {
    wet = g.fx.x * smoothstep(.0, .003, floorSample(v.local.xz).y);
  }
  var color = bedColor();
  var rough = mix(0.8, 0.17, wet);
  var metallic = 0.;
  var resin = 0.;
  var translucence = 1.;
  if (plant) {
    color = select(vec3f(0.056, 0.135, 0.035), vec3f(0.074, 0.145, 0.016), kind == 3);
    if (kind == 7) {
      color =
        mix(
          vec3f(0.081, 0.16, 0.018),
          mix(vec3f(0.98, 0.46, 0.024), vec3f(0.71, 0.033, 0.007), smoothstep(0.43, 0.68, blotch)),
          smoothstep(0.42, 0.94, g.grove.z + blotch * 0.42),
        );
    }
    if (kind == 8) {
      color = mix(vec3f(0.13, 0.22, 0.038), vec3f(0.53, 0.32, 0.095), g.grove.z);
    }
    if (kind == 9) {
      color = vec3f(.55, .42, .19) * (.41 + .86 * fine);
    }
    if (kind == 10) {
      color = vec3f(0.068, 0.225, 0.023);
    }
    if (hasRegionalObjects() && kind == 11) {
      color = vec3f(0.042, 0.15, 0.052);
    }
    if (kind == 2 || kind == 12) {
      color = vec3f(0.075, 0.046, 0.025);
    }
    if (flower) {
      let facet = sheet * inverseSqrt(max(1e-20, dot(sheet, sheet)));
      let face = select(facet, -facet, dot(facet, view) < 0.);
      let bumps = vec3f(fine - .5, blotch - .5, .49 - .7 * fine - .3 * blotch);
      let away = select(face, -face, dot(face, n) < 0.);
      n = normalize(mix(n, away, select(.26, .085, part == 2.)) + .25 * bumps);
      var tint = vec4f(0.);
      if (bloom) {
        tint = bloomPigment(skin, blotch);
        translucence = .26;
      } else {
        tint = flowerPigment(part, fine, blotch, footprint, ribbon);
      }
      color = tint.rgb;
      resin = tint.w;
      rough = .55 - .21 * resin - .15 * wet;
    } else if (fan && ribbon) {
      let w = across * inverseSqrt(max(1e-20, dot(across, across))) * sign(ds.x * dt.y - ds.y * dt.x);
      let facet = sheet * inverseSqrt(max(1e-20, dot(sheet, sheet)));
      let leaf = fanSurface(v.local, fanScan, n, w, facet, view, wet, leafLod);
      n = leaf.n;
      color = leaf.pigment;
      rough = leaf.rough;
      translucence = leaf.translucence;
      if (v.local.z > 2.) {
        let clear = 1. - smoothstep(1.8, 5.7, leafLod);
        let grains = noise(v.local.xy * vec2f(91., 17.));
        resin =
          sat((.054 + clear * .41 * smoothstep(.67, .89, grains)) * (1. - v.local.x) * g.hemp.y * g.hemp.z);
        color = mix(color, vec3f(.52, .48, .3), resin);
      }
    } else if (ribbon) {
      let span = max(abs(ds), abs(dt)) * g.sampling.x;
      color = bankPigment(v.local, kind, span, fine, blotch);
      rough = .51 - .19 * wet;
      if (v.local.z >= 0.) {
        // Fold around the midrib using the moving width vector. The UV
        // determinant keeps its direction consistent on both faces.
        let w = across * inverseSqrt(max(1e-20, dot(across, across))) * sign(ds.x * dt.y - ds.y * dt.x);
        let facet = sheet * inverseSqrt(max(1e-20, dot(sheet, sheet)));
        let face = select(facet, -facet, dot(facet, view) < 0.);
        let fold = clamp(3. * v.local.y, -1., 1.);
        // Parallel veins stay attached as grass bends. Suppress them
        // before their spacing falls below two pixels.
        let veins = g.geometry.y * (1. - smoothstep(.018, .064, span.y));
        let ridge = veins * sin(44. * v.local.y + 1.3 * blotch);
        color *= 1. + .055 * ridge;
        let rolled =
          normalize(face + w * (.31 * fold + .09 * (fine - .5) + .105 * ridge) + vec3f(0., .32, 0.));
        let unresolved = select(smoothstep(.43, 1.43, span.y), smoothstep(.2, .8, span.y), kind == 11);
        n = normalize(mix(rolled, n, select(.17, .75, kind <= 9 || kind == 11) * unresolved));
      } else if (hemp) {
        let fiber = noise(vec2f(v.local.y * 19., v.local.x * 1.42 + v.local.z * 51.));
        let clear = 1. - smoothstep(.014, .17, span.y);
        color *= 1. + clear * g.hemp.w * (fiber - .45) * .84;
      }
    }
    if (hasRegionalObjects() && culm) {
      color = bambooWood(v.local, max(abs(ds), abs(dt)) * g.sampling.x, &n, wet, &rough);
    } else if (hasRegionalObjects() && kind == 11 && ribbon) {
      let span = max(abs(ds), abs(dt)) * g.sampling.x;
      let blade = sat((v.local.z - .66) * 2.5);
      let bladeNormal = normalize(v.normal);
      let face = dot(bladeNormal, view);
      // Keep the arch in the lighting even when a soft edge faces the camera.
      n = normalize(mix(n, select(-bladeNormal, bladeNormal, face > 0.), .41));
      let dew = bambooDew(v.local, span, across * sign(ds.x * dt.y - ds.y * dt.x), wet, &n);
      let underside = 1. - smoothstep(-.2, .2, face);
      color *= mix(vec3f(1.12, .92, .73), vec3f(1.49, 1.12, .79), blade);
      color = mix(color, vec3f(.18, .31, .113), .26 * underside);
      let dry = smoothstep(.91, .995, v.local.x + .049 * (blotch - .5)) * (1. - smoothstep(.13, .42, blade));
      color = mix(color, vec3f(.44, .325, .107), dry);
      color *= 1. - .18 * wet - .24 * dew;
      rough = .46 + .13 * underside - .15 * wet - .16 * dew;
      translucence = 1.27 + .31 * blade - .41 * dew;
    }
    if (hemp && !flower) {
      color *= g.hempTone.rgb;
    }
    if (bankBed() == 1.) {
      color = mix(color, bedColor(), 0.75);
    }
    if (!culm && !ribbon) {
      n = normalize(n + vec3f(fine - 0.5, 0.2, blotch - 0.5));
    }
  } else if (!fixture && !glacier && !relief) {
    let layers = fbm(vec2f(uv.x * 2., (p.y - p.x * 0.132 - p.z * 0.06) * 11. * g.wild.w) + blotch * 2.);
    let vein = smoothstep(0.06, 0.23, abs(layers - 0.54));
    let spots = textureSampleLevel(grain, linear, uv * .093, 0.).rgb - .5;
    var patches = blotch;
    if (g.carpet.y != 1.) {
      patches = fbm(uv * 1.6 / g.carpet.y + fine * .42);
    }
    let moss =
      carpetSite(p, n)
        * f32(bankBed() == 0.)
        * smoothstep(.51, .7, patches * .84 + fine * .21 + n.y * .26)
        * smoothstep(-.1, .39, p.y);
    let stone = fbm(uv * 48. + layers * 2.);
    let seams = smoothstep(0.01, 0.064, abs(layers + fine * 0.1 - 0.50));
    color *=
      max(
        0.1,
        0.12 + 1.28 * layers + vein * 0.51 + spots.b * 0.42 + (stone - 0.5) * 1.6,
      ) * (0.54 + 0.46 * seams);
    color = mix(color, carpetTint() * (.08 + fine + stone * .83 + spots.r * .72), moss);
    color *= 1. - 0.52 * wet;
    n =
      normalize(
        n + (spots * 0.56 + vec3f(fine - 0.5, layers - 0.5, blotch - 0.5)) * (0.68 + .69 * g.carpet.w * moss),
      );
    if (g.style.x >= 2.) {
      let scale = g.style.z / 3.;
      var q = p * vec3f(scale, -scale, scale);
      if (g.style.x == CONSOLE) {
        q = (floor(q * 64.) + .5) / 64.;
      }
      let lod = max(0., log2(max(.0001, 1910. * scale * footprint)));
      let w = rockWeights(v.normal);
      var base = pow(triplanar(q, w, 0, lod), vec3f(2.2));
      if (g.geometry.w > 0. && kind == 0) {
        base = mineral(p, v.normal, footprint, base);
      }
      let arm = triplanar(q, w, 2, lod);
      var tangent = stoneSlope(q, w, lod);
      let photo = photoLook() && kind == 0 && !atLake();
      var fracture = .5;
      // Blue in the normal map holds a second scan, at outcrop scale.
      // The small startup sheet has only the original two normal channels.
      if (photo && (u32(g.materials.x) & 2u) != 0u && textureDimensions(rockMaps).x > 256u) {
        let bed = q * vec3f(.39, .55, .39) + vec3f(.17, .21, .62) + .043 * (blotch - .5);
        fracture = triplanar(bed, w, 1, lod - 1.1).b;
        let cleft = smoothstep(.16, .5, fracture);
        rockRelief = (.014 * cleft + .012 * fracture) * g.finishDetail.x * (1. - .85 * moss);
      }
      if (g.style.x == 4. || g.style.x == FANTASY) {
        // Offset the secondary grain in each axis. Preserve the original
        // stone hue and break up tiled cracks with a larger mineral layer.
        let detailQ = q * 3.63 + vec3f(.52, .36, .82);
        let gain = g.finishDetail.y * (1. - smoothstep(4.5, 7.2, lod));
        let micro = triplanar(detailQ, w, 0, lod + 1.86);
        // The boulder scan is a UV atlas with black gutters, not a tile.
        let strata = triplanar(q * .32 + .13, w, 0, lod - 1.64);
        tangent += .46 * gain * stoneSlope(detailQ, w, lod + 1.86);
        color *= max(vec3f(.45), 1. + gain * (micro - .32));
        color *= mix(vec3f(1.), .75 + .8 * strata, .48 * g.finishDetail.y);
      }
      tangent -= n * dot(n, tangent);
      n = normalize(n + tangent * .84 * g.finishDetail.x * (1. - .52 * smoothstep(3., 6., lod)));
      if (kind == 0 && g.geometry.w > 0.) {
        n = mineralNormal(p, v.normal, n, footprint, wet);
      }
      let reflectance =
        base * (bedColor() * 5.6 + 0.21) * mix(vec3f(1.), color / max(.025, dot(color, vec3f(.333))), .11);
      let growth = carpetTint() * vec3f(.71, .88, .62) * smoothstep(0.18, 0.65, base.g + 0.21);
      // Moss keeps off the stone that water runs over.
      let skinColor = mix(reflectance, growth, moss * (0.83 - .6 * soaked));
      color = mix(color, skinColor * arm.r * (1. - wet * 0.48) * (1. - .34 * soaked), 0.8);
      rough = mix(max(0.35, arm.g), .18 + .17 * smoothstep(2., 6., lod), wet);
      if (photo) {
        let open = smoothstep(.16, .52, fracture);
        let weather = vec3f(1.1, 1., .88) * (.58 + .83 * fracture);
        color *= mix(weather * mix(.32, 1.09, open), vec3f(1.), moss * .85);
        rough = mix(rough, .68, .45 * (1. - open));
      }
      if (photoLook() && moss > 0.) {
        let mat = carpetPile(p, w, footprint, patches, fine);
        // Running water scours the slide. Fade both the pile and its relief.
        let pileCover = moss * (1. - soaked);
        color = mix(color, mat.rgb * arm.r * (1. - .42 * wet), pileCover);
        // Fade height with coverage before taking derivatives in wetNormal.
        // Bare rock retains the fracture relief computed above.
        rockRelief += pileCover * mat.a;
        n = normalize(mix(n, normalize(v.normal), .48 * pileCover));
        rough = mix(rough, .84 - .24 * wet, pileCover);
      }
    }
    if (bankBed() == 4. || bankBed() == 3. || bankBed() == 1.) {
      rough = 0.12 + 0.13 * fine;
      metallic = select(0.25, 0.85, bankBed() == 4.);
    }
    if (kind == 6) {
      let limestone = fbm(vec2f(p.x * .55 + p.z * .39, p.y * 4. + blotch + sin(p.x * 1.3) * .5));
      let chert =
        mix(
          vec3f(.055, .062, .076),
          vec3f(.31, .254, .181),
          smoothstep(.26, .74, limestone + .22 * (fine - .5)),
        );
      color = mix(color, chert * (.5 + blotch), .44);
      rough = max(rough, .38);
    }
    if (g.style.w >= 7. && g.style.w <= 9.) {
      let d = abs(blotch - .53);
      color =
        vec3f(dot(color, vec3f(.4, .55, .24)) + .03) * (1. + g.celestial.z
          * (smoothstep(.055, .09, d) - .5)
          * .41);
    }
    if (g.style.w == 10.) {
      color = mix(color, vec3f(.61, .5, .37), g.celestial.w * smoothstep(.26, .75, blotch));
    }
    if (p.y < poolStage() && kind >= 0) {
      color *= stoneCaustic(p.xz);
    }
  }
  if (!plant && g.style.w < 7. && g.grove.w > .5 && bankBed() == 0.) {
    let distant = smoothstep(12., 25., length(p.xz)) * smoothstep(-.1, 1., p.y);
    let scrub = fbm(p.xz * .8 + fine * .64);
    let heath = mix(vec3f(.013, .032, .006), vec3f(.11, .16, .034), scrub * scrub * 1.9);
    color = mix(color, heath * (.38 + fine * 1.21), distant * .94);
  }
  if (g.style.x == FANTASY) {
    color = patina(color, p, n, plant);
  }
  if (g.style.x == CONSOLE) {
    n = normalize(mix(n, v.normal, .62));
  }
  var snow = 0.;
  if (glacier) {
    let frost = glacierSurface(p, v.normal, footprint);
    color = frost.base;
    n = frost.normal;
    rough = frost.rough;
    snow = frost.snow;
    if (p.y < poolStage()) {
      color *= stoneCaustic(p.xz);
    }
  } else {
    snow =
      unmelted(p)
        * smoothstep(.59, .91, n.y * .47 + blotch * .65 + g.ice.z * .54 - .18)
        * g.ice.z
        * smoothstep(-.01, .34, p.y);
    color = mix(color, vec3f(.79, .89, 1.), snow);
  }
  if (g.style.x == 7. && !plant) {
    let cell = floor(p * 12. / g.paint.w);
    let chips = hash(dot(cell, vec3f(7.1, 21.2, 3.16)));
    n = normalize(v.normal);
    let grass = select(bedColor(), vec3f(.098, .31, .046), n.y > .9 && bankBed() == 0. && p.y > 0.);
    color = grass * (.65 + floor(4. * chips) * .21);
    rough = .81;
  }
  var sunned = 1.;
  if (hasRegionalObjects() && !terrace && kind == 6 && g.style.w == 11.) {
    let stone =
      pyramidStone(
        v.local,
        v.kind.x - 6.,
        v.kind.y,
        n,
        normalize(v.normal),
        view,
        length(sheet) * g.sampling.x * g.sampling.x,
        fine,
        blotch,
        wet,
      );
    color = stone.color;
    n = stone.normal;
    rough = stone.rough;
    metallic = stone.gold;
    sunned = stone.sun;
  } else if (!terrace && kind == 6 && g.style.w == 6.) {
    let code = fract(v.kind.x);
    let face = normalize(v.normal);
    let erosion = g.masonry.y;
    let block = max(.4, g.masonry.x);
    let side = select(p.x, p.z, abs(face.x) > abs(face.z));
    // Local courses, staggered joints and a softer chipped arris on each
    // cut face. Reduce their contrast below the projected pixel footprint.
    let planar = select(vec2f(side, p.y), p.xz, abs(face.y) > .7);
    let units = planar / (vec2f(1.06, .45) * block);
    let worn = units + erosion * vec2f(.045, .084) * (fine - .5);
    let bond = worn + vec2f(.5 * floor(worn.y), 0.);
    // Only the footings of the ruins are coursed. The rest are single stones.
    let coursed = abs(code - .125) < .01;
    let index = select(.5, hash(dot(floor(bond), vec2f(17.1, 31.7))), coursed);
    let edge = abs(fract(bond) - .5);
    let joint = select(0., smoothstep(.448 - .047 * erosion, .5, max(edge.x, edge.y)), coursed);
    let grain = fbm(vec2f(p.x + p.z * .7, p.y * 6.8 + blotch * .48));
    let pits = smoothstep(.62 - .16 * erosion, .82, fine * .75 + blotch * .34);
    let relief = 1. - smoothstep(.09, .42, footprint / block);
    let trim = abs(code - .375) < .01;
    let inlay = trim && abs(face.y) < .4;
    let groove = select(0., smoothstep(.29, .42, abs(fract(side * 4. / block) - .5)), inlay);
    let gold = g.masonry.z * select(groove * .88, 1., abs(code - .25) < .01);
    let faceLight = sat(dot(face, normalize(vec3f(-.84, .47, .48))));
    let marble = mix(vec3f(.287, .245, .197), vec3f(.51, .432, .31), grain);
    let tint = select(1., .47, bankBed() == 3.);
    color = marble * tint * (.74 + .37 * index + .18 * grain) * (.71 + .29 * faceLight);
    color *= 1. - relief * (joint * .3848 + .37 * erosion * pits + .36 * groove);
    if (face.y > .7 && bankBed() == 0.) {
      // Moss settles on the ledges of the ruins.
      let moss =
        carpetSite(p, n) * smoothstep(.51, .7, blotch * .84 + fine * .21 + .26) * smoothstep(-.1, .39, p.y);
      color = mix(color, carpetTint() * (.5 + fine), .8 * moss);
    } else {
      // Rain draws dark streaks down their walls.
      color *= 1. - .4 * smoothstep(.5, .8, noise(vec2f(side * 11., p.y * .7 + 2. * blotch)));
    }
    color *= 1. - .44 * wet;
    if (g.style.x == 7.) {
      color = floor(color * 13. + .5) / 13.;
    }
    color = mix(color, vec3f(.92, .52, .087), gold);
    rough = mix(.73 - .35 * wet, .19, gold);
    metallic = gold;
    n = normalize(mix(face, n, .13 + .17 * erosion * pits));
  }
  var terraceGlow = vec3f(0.);
  if (relief) {
    let down = across * sign(ds.x * dt.y - ds.y * dt.x);
    let skin =
      reliefFinish(
        v.local,
        finish,
        normalize(v.normal),
        down,
        max(length(ds), length(dt)),
        wet,
        fine,
        blotch,
      );
    color = skin.base;
    n = skin.normal;
    metallic = skin.metalness;
    rough = skin.rough;
    terraceGlow = skin.glow;
  } else if (terrace) {
    let skin = terraceFinish(p, normalize(v.normal), n, v.kind, fine, blotch, wet, footprint);
    color = skin.base;
    n = skin.normal;
    metallic = skin.metalness;
    rough = skin.rough;
    terraceGlow = skin.glow;
  }
  if (g.style.x == GUILD) {
    n = normalize(mix(n, normalize(v.normal), g.guild.x));
    color = guildPaint(color, p, plant);
  }
  rough = clamp(rough + g.finish.w, .06, 1.);
  if (!plant && !fixture && millBed() && kind != 6) {
    let skin = millSurface(p, normalize(v.normal), n, wet, footprint);
    color = skin.color;
    rough = skin.rough;
    n = skin.n;
    metallic = skin.metal;
  } else if (!plant && !fixture && bankBed() >= 22. && kind != 6) {
    let skin = mineralSkin(p, normalize(v.normal), n, view, color, wet, footprint);
    color = skin.color;
    rough = skin.rough;
    n = skin.normal;
    metallic = .035;
  } else if (!plant && !fixture && bankBed() >= 6. && kind != 6) {
    let finish = stoneFinish(p, color, view, n, footprint);
    color = finish.rgb;
    rough = clamp(finish.a + g.finish.w, .06, 1.);
    metallic = select(.035, .78, bankBed() == 7.);
  }
  if (!plant && g.style.w == 13.) {
    color = canyonStrata(p, color);
  }
  let cliff = atLake() && !plant && kind == 0;
  // Shade 2 identifies the beach mesh. Keep the photographic Rippled sand
  // material when selected, otherwise leave the user's stone on the cliff.
  if (atLake() && cliff && abs(v.kind.y - 2.) < .0001 && bankBed() != 26.) {
    let sand = beachSand(p, normalize(v.normal), fine, footprint, water.film);
    color = sand.base;
    n = sand.normal;
    rough = clamp(sand.rough + g.finish.w, .06, 1.);
    metallic = .01;
  } else if (atLake() && cliff && bankBed() == 0.) {
    let stone = lakeCliffStone(p, v.kind, normalize(v.normal), n, color, fine, blotch, wet, footprint);
    color = stone.base;
    n = stone.normal;
    rough = clamp(stone.rough + g.finish.w, .06, 1.);
  }
  // The wall and the stone under a slide share a material, including on
  // slate. Keep the beach, ice and the separate mineral scans intact.
  if (atLake() && cliff && abs(v.kind.y - 2.) >= .0001 && !glacier && bankBed() < 22.) {
    let outcrop = cliffFinish(p, normalize(v.normal), color, rough, wet, soaked, fine, blotch, footprint);
    color = outcrop.color;
    rough = outcrop.rough;
    rockRelief += outcrop.height;
  }
  if (inGorge() && kind == 6 && !terrace && g.scene.x == 0.) {
    cap = vec2f(0.);
    let bridge =
      bridgeConcrete(
        v.local,
        normalize(v.normal),
        fine,
        blotch,
        wet,
        footprint,
        abs(v.kind.x - BRIDGE_STONE) < .001,
      );
    color = bridge.base;
    n = bridge.normal;
    rough = clamp(bridge.rough + g.finish.w, .06, 1.);
    snow = bridge.snow;
  }
  if (atLake() && (kind == 1 || kind == 2)) {
    color = lakeTree(p, kind, v.kind.y, fine, blotch);
    n = normalize(mix(n, normalize(v.normal), .6));
  }
  if (inGorge() && kind == 0 && g.scene.x == 0.) {
    let stone = gorgeStone(p, v.local, v.kind.y, v.normal, wet, footprint);
    color = stone.base;
    n = stone.normal;
    rough = clamp(stone.rough + g.finish.w, .06, 1.);
    snow = stone.snow;
    // These two run along one slope, and would smear on the others.
    fine = .5;
    blotch = .5;
    cap = vec2f(0.);
    wet = stone.wet;
  }
  if (inGorge() && (kind == 1 || kind == 2)) {
    n = normalize(v.normal);
    color = gorgePlant(p, kind, v.kind.y, v.tri, n, fine, blotch);
  }
  // The cliff and its trees take their colors last, and snow lies on them.
  if (atLake() && g.ice.z > 0. && bankBed() == 0.) {
    if (cliff) {
      let lying = cliffSnow(p, v.kind, normalize(v.normal), blotch, fine, footprint);
      snow = lying.amount;
      n = normalize(mix(n, lying.normal, snow));
    }
    if (kind == 1 || kind == 2) {
      snow = max(snow, g.ice.z * smoothstep(.1, .6, n.y + .5 * (fine - .5)) * select(.8, .95, kind == 1));
    }
    color = mix(color, vec3f(.92, .9, .87), snow);
    rough = mix(rough, .9, snow);
  }
  var film = 0.;
  var flooded = vec3f(0.);
  if (!plant) {
    let face = normalize(v.normal);
    if (kind >= 0) {
      film = max(water.film, shoreFilm(p, face, blotch, fine, footprint)) * (1. - metallic) * (1. - snow);
    }
    // Seen edge on, the stone of a cave faces more stone and not the sky.
    if (atLake() && cliff) {
      film *= sat(3. * dot(face, view));
    }
    if (flooding && g.flood.w > 0. && (kind == 0 || kind == 4)) {
      let memory = retainedWater(p, face, blotch, fine, footprint) * (1. - snow) * (1. - metallic);
      color = floodStain(color, memory, fine);
      film = max(film, memory.x * (1. - memory.y));
      wet = max(wet, memory.x * (1. - .8 * memory.y));
      rough = floodRough(rough, memory);
      flooded = memory;
    }
    color *= 1. - .31 * film;
    n = normalize(mix(n, face, .32 * film));
    rough = mix(rough, max(.14, rough * .56), film);
  }
  if (!plant && (kind == 0 || kind == 4)) {
    let crust = evaporite(p, n, view, footprint);
    var lime = vec4f(crust.rgb, .53);
    if (flooding && g.flood.w > 0.) {
      lime = vec4f(floodStain(lime.rgb, flooded, fine), floodRough(lime.w, flooded));
    }
    color = mix(color, lime.rgb, crust.a);
    rough = mix(rough, lime.w, crust.a);
  }
  var stationEmission = vec3f(0.);
  if (hasRegionalObjects() && atStation) {
    let span = clamp(sqrt(ds * ds + dt * dt) * g.sampling.x, vec2f(.0004), vec2f(.38));
    let surface =
      stationFinish(v.local, normalize(v.normal), view, finish, footprint, span, wet, fine, blotch);
    color = mix(surface.base, vec3f(.79, .89, 1.), snow * sat(v.normal.y));
    n = surface.normal;
    rough = surface.rough;
    metallic = surface.metalness;
    stationEmission = surface.glow;
  }
  var livingGlow = vec3f(0.);
  var wetHeight = select(0., .0019 * (skin.r + .34 * skin.b * sat(g.hemp.z)), bloom);
  if ((kind == 0 || kind == 4 || kind == 6) && (!atStation || finish < 4 || finish == 5)) {
    // Where mossBank leaves out the coat of a new kind, the stain stays.
    let bare = kind == 6 && (terrace || g.style.w == 12.);
    let garden =
      colonize(p, n, view, wet, footprint, kind != 0, select(g.lichens.x, g.support.z, bare), color, rough);
    color = garden.base;
    n = garden.normal;
    rough = garden.rough;
    livingGlow = garden.glow;
    if (g.wetPattern.x > 0.) {
      let coat =
        wetCoat(p, normalize(v.normal), max(wet, film), footprint, kind != 0, blotch, fine, color, rough);
      color = mix(color, coat.base, 1. - snow);
      rough = mix(rough, coat.rough, 1. - snow);
      livingGlow += coat.glow * (1. - snow);
      wetHeight = coat.height * (1. - snow);
    }
  }
  var glisten = vec3f(0.);
  if (flooding && g.flood.w > 0. && !plant && (kind == 0 || kind == 4) && metallic < .5) {
    let shore = shoreDress(p, normalize(v.normal), n, view, footprint, blotch, fine, flooded, color, rough);
    color = shore.base;
    n = shore.normal;
    rough = shore.rough;
    glisten = shore.glint * (1. - snow);
  }
  // A rotated 2.6 × 1.4 m slab sweeps a radius of 1.48 m. Limit this
  // wider footprint to the sculpture's stone tag, keeping the bank bare.
  let shrine =
    g.nocturne.w > 0.
      && kind == 4
      && select(
        abs(p.z - 3.14) < 1. && abs(p.x + .52) < 1.4,
        v.kind.y >= 2. && v.kind.y < 3. && all(abs(p.xz - vec2f(-.52, 3.14)) < vec2f(1.5)),
        g.slab[5].w > .5,
      );
  var altarGlow = vec3f(0.);
  var tintStrength = v.kind.y;
  if (hasObjects() && shrine) {
    let stone =
      altarSurface(
        p,
        normalize(v.normal),
        v.kind.y,
        footprint,
        fine,
        blotch,
        snow,
        color,
        n,
        rough,
        metallic,
      );
    color = stone.base;
    n = stone.normal;
    rough = stone.rough;
    metallic = stone.metal;
    altarGlow = stone.glow;
    if (v.kind.y >= 2.) {
      tintStrength = fract(v.kind.y);
    }
  }
  // A fitted fragment and the adjoining courses share the same fine
  // limestone pores. Fade the extra samples before they go subpixel.
  var dressing = 0.;
  if (kind == 6 && g.museum.w > 0. && g.style.x >= 2. && footprint < .022) {
    let layer = u32(g.museum.w);
    let wall = terrace && (layer & 7u) != 0u;
    let stone = !terrace && (layer & 24u) != 0u;
    if ((relief || wall || stone) && metallic < .2) {
      dressing = g.museum.x * (1. - smoothstep(.004, .022, footprint));
      let detail = dressedStone(p, normalize(v.normal), n, color, footprint, dressing, relief, stone, wet);
      color = detail.base;
      n = detail.normal;
    }
  }
  if (g.wetPigments.w > 0. || g.living.w > 0. || photoLook()) {
    n = wetNormal(p, n, wetHeight + rockRelief * (1. - snow));
  }
  // Unresolved facets on the distant ice rim should share a broad lobe.
  // Approach the geometric normal as a pixel outgrows the crystal grain.
  if (kind == 0 && bankBed() == 1. && g.style.x == FANTASY) {
    let icePixel = smoothstep(.015, .087, footprint) * smoothstep(11., 24., length(p.xz));
    n = normalize(mix(n, normalize(v.normal), .7 * icePixel));
    rough = sqrt(rough * rough + .184 * icePixel);
    fine = mix(fine, .5, .78 * icePixel);
  }
  let l =
    shadow(p + select(normalize(v.normal), n, ribbon) * mix(.019, .005, g.stability.w))
      * (1. - .41 * water.shadow * g.detail.w)
      * sunned
      * sprayTransmission(p);
  let light = select(sat(dot(n, g.sun.xyz)), 0.22 + 0.68 * abs(dot(n, g.sun.xyz)), plant && !culm);
  var skyFill = g.ambient.x;
  // Two-sided leaves keep the same sky direction from either camera.
  if (kind == 0 || plant) {
    skyFill = bankSkyFill(p, select(n, normalize(v.normal), plant));
  }
  let ambient = skyFill * skyTint() * (0.19 + 0.17 * n.y) + vec3f(0.015, 0.043, 0.047);
  // Integrate normal variance over the screen footprint. Bound the added
  // roughness so glints on wet rock soften without erasing the material.
  let variance = (dot(dpdx(n), dpdx(n)) + dot(dpdy(n), dpdy(n))) * g.sampling.x * g.sampling.x;
  if (photoLook()) {
    rough = sqrt(rough * rough + min(.11, variance * .13) + .062 * smoothstep(.003, .074, footprint));
    if (!plant) {
      rough = wetLobe(rough, max(wet, film), n, view, footprint, variance);
    }
  }
  // Wet stone beside a falling sheet catches a broad reflection of its
  // white face. Break the film over exposed grains and in dry patches.
  var washLight = vec3f(0.);
  let waterLight = cascadeDetail();
  if (kind == 0 && bankBed() == 0. && g.fx.x > 0. && waterLight > 0. && p.y < 6.2) {
    let near = 1. - smoothstep(.0, 2.65, fallsAway(p, .7));
    let spray = sat(g.fx.z * g.fx.x) * near;
    let splash = near * sat(max(wet, spray)) * waterLight * (1. - snow) * (1. - smoothstep(5.4, 6.2, p.y));
    let pores = smoothstep(.19, .74, .59 * blotch + .41 * fine);
    let glaze = splash * (.28 + .72 * pores);
    rough = mix(rough, max(.12, .64 * rough), glaze);
    color *= 1. - .45 * glaze;
    let reach = g.impactAxis.w * (1.48 + .75 * sqrt(max(0., g.fluid.x) / 10.5));
    let sheet = vec3f(BRINK.x + .38 * g.jetFlight.x, p.y, BRINK.z + reach * sqrt(sat(1. - p.y / BRINK.y)));
    let ray = sheet - p;
    let toward = ray * inverseSqrt(max(.01, dot(ray, ray)));
    let face = sat(dot(n, toward));
    let shine = pow(sat(dot(reflect(-view, n), toward)), 6.);
    let fill = paleLight(skyTint() + .18 * l * lightColor());
    washLight = glaze * face * fill * (.27 * color + shine * (.055 + .19 * schlick(.04, sat(dot(n, view)))));
  }
  let rim = pow(1. - sat(dot(n, view)), 3.);
  var lit = vec3f(0.);
  if (glacier) {
    lit = iceLight(color * mix(1., tintStrength, .43), n, view, l, rough, max(wet, film), snow);
  } else {
    // Obsidian mirrors the sky, but the sun on it glints as on glass, not on metal.
    let spec = ggx(n, view, rough, select(mix(0.04, 0.66, metallic), .043, bankBed() == 3. && kind == 0));
    if (!fixture && !relief) {
      let tone = max(.08, .94 + 1.5 * (blotch - .5) + .7 * (fine - .5));
      // On the courses of a pyramid the finish is a place, not a tint.
      color *=
        select(tintStrength, 1., cliff || abs(v.kind.x - 6.4375) < .01) * select(
          mix(tone, 1., .73 * dressing),
          1.,
          ribbon,
        );
    }
    let reflectedLight = max(0., dot(n, normalize(vec3f(-0.4, 0.9, 0.2))));
    let warmth = pow(sat(fbm(p.xz * 0.6 + p.y * 0.12) + 0.21), 4.);
    // Sun against shade takes from the fill where the sun does not reach.
    let fill = reflectedLight * warmth * mix(1., .45 + .55 * l, g.bounce.w);
    lit =
      color * lightColor() * fill * 0.38
        + rim * skyTint() * 0.026
        + color * (ambient * (1. - .1 * g.bounce.w) + lightColor() * (light
          * l
          * 0.34
          * (1. + .85 * g.bounce.w)))
        + lightColor() * l * spec * 0.74 * (1. + .4 * g.bounce.w);
    lit += washLight;
    if (g.cinemaSurface.y > 0. && kind == 0 && wet > 0.) {
      let opening = sat(columnWeight(p)) * sat(wet) * (1. - snow);
      lit += solarColor() * opening * l * (.085 * light * color + .26 * spec);
    }
    if (!plant && !fixture) {
      lit += color * lightColor() * l * bankCaustic(p, n);
    }
    if (atLake() && cliff) {
      lit += color * lakeSun(light, l, fill, n.y);
    }
    if (inGorge() && kind == 0 && g.scene.x == 0.) {
      lit = gorgeLight(lit, color, n, length(v.normal));
    }
    if (inGorge() && kind == 6 && g.scene.x == 0.) {
      lit = gorgeLight(lit, color, n, 1.);
    }
    if (!plant && (!atStation || finish != 4)) {
      let reflectedDir = reflect(-view, n);
      lit *= 1. - .17 * water.shadow * g.post.y;
      let angle = max(0., reflectedDir.y + 0.3 + .3 * soaked);
      let sheen = schlick(0.04 + .07 * soaked, dot(view, n));
      lit += environment(reflectedDir, rough) * angle * sheen * (0.48 * wet + metallic + .33 * film);
      if (flooding && g.flood.w > 0.) {
        lit += floodShine(n, view, rough, l, flooded) + glisten * (.3 + .7 * l);
      }
      if (finishShare(4.) > 0.) {
        lit += plasmaGlow(p, wet);
      }
    }
    if (atLake() && cliff && g.ice.z > 0.) {
      lit = mix(lit + color * snowFill(n), iceSnow(skyOn(n), lightColor() * l, dot(n, g.sun.xyz)), snow);
    }
  }
  if (plant && !culm) {
    let diffuseSky = skyTint() * (select(.19, .237, ribbon) + .17 * sat(n.y * .5 + .5)) * skyFill;
    let sunlit =
      lightColor()
        * l
        * (1. + .45 * g.bounce.w)
        * (.26 * sat(dot(n, g.sun.xyz)) + translucence * leafGlint(n, view));
    let leaf = color * select(max(.14, v.kind.y), 1., ribbon) * (diffuseSky + sunlit);
    lit = mix(lit + lightColor() * color * leafGlint(n, view) * l, leaf, select(.12, .79, photoLook()));
    if (fan && ribbon) {
      let sheen = pow(sat(dot(n, normalize(view + g.sun.xyz))), mix(49., 12., sat(rough)));
      lit += lightColor() * l * sheen * (.016 + .009 * wet) * (1. - smoothstep(4., 7., leafLod));
      lit += skyTint() * (.002 + .016 * rim) * g.ambient.x;
    }
    if (bloom) {
      lit += color * (.044 * g.ambient.x + lightColor() * .027 * sat(-dot(n, g.sun.xyz)));
    }
    if (resin > 0.) {
      let gloss =
        pow(sat(dot(n, normalize(view + g.sun.xyz))), mix(78., 19., smoothstep(.001, .01, footprint)));
      lit += lightColor() * l * resin * (.158 * gloss + .024 * rim);
    }
    if (g.style.x >= 3. && kind >= 7 && kind <= 11) {
      let dew = pow(sat(dot(n, normalize(view + g.sun.xyz))), 48.) * l * wet;
      lit += lightColor() * (dew * select(.15, .042, ribbon) + pow(rim, 2.) * select(.012, .003, ribbon));
    }
  }
  // Leaves let the light of the sky through, so they get it from both sides.
  if (inGorge() && (kind == 1 || kind == 2)) {
    lit = gorgeLight(lit, color * select(1., 2.2, kind == 1), n, v.kind.y);
  }
  if (hasRegionalObjects() && g.style.w == 12.) {
    lit += stationEmission + sluiceLight(p, n, view, color, rough, false);
    if (p.y > 5.8 && p.y < 12.45 && p.z < -2.6 && (!atStation || finish != 4)) {
      lit += stationSpill(stationBay(select(v.local, p, kind >= 8 && kind <= 11)), n, color);
    }
  }
  if (hasRegionalObjects() && atStation && finish == 11 && g.roofShift.x > 0.) {
    lit *= roofContact(v.local);
  }
  if (hasObjects() && shrine) {
    lit = lit * (.64 + .25 * snow) + altarGlow;
  }
  if (g.style.w == 2.) {
    lit *= 0.34;
  }
  lit += livingGlow + terraceGlow;
  if (finishShare(5.) > 0. && !plant) {
    lit += lavaBounce(p, n, view, color, rough) * finishShare(5.);
  }
  lit += rig(p, n, view, color, rough) + strike(p, n, view, color) + fireLight(p, n, view, color, rough);
  if (modelView()) {
    lit = modelSurface(p, n, view, color, lit, v.tri);
  }
  if (g.checkTone.y > 0. && g.checkArc.w > 0.) {
    let board = checkerBoard(v.local.xz) * (.46 + .35 * skyTint() + .26 * l * lightColor());
    if (kind < 0) {
      lit = mix(lit, board * (1. - .24 * wet), g.checkArc.w);
    }
  }
  if (kind < 0 && g.checkBall.w > 0.) {
    lit *= checkerShadow(p.xz);
  }
  if (g.neon.y > 0. && kind <= 0) {
    lit = neonBanks(lit, p, footprint);
  }
  var tag = select(1., 10. + f32(kind), plant);
  if (kind < 0) {
    tag = 91.;
  }
  if (terrace) {
    tag = 90.;
  }
  return
    gradeSample(
      vec4f(atmospheric(p, gradeTarget(lit, select(g.stoneGrade, g.plantGrade, plant))), tag),
      select(Z_STONE, Z_PLANTS, plant),
      p.y,
      wet,
      v.motion,
      v.pos.xy,
    );
}

// Estimate the reach of spray along the main sheet, including the
// delayed feed and the shaped sill. The pool grid misses the teeth.
fn maskFilm(p: vec3f, blotch: f32, pixel: f32) -> f32 {
  let liquid = g.fx.x * openWater();
  if (liquid <= 0. || p.y > BRINK.y + .56 || p.y < 0.) {
    return 0.;
  }
  let fall = sqrt(sat(1. - p.y / BRINK.y));
  let feed = arrivalFlow(fall) * flowPulse(-fall * g.fallPace.z);
  let spray = sprayDistance(p, fall, feed);
  let shoulder = 1. - smoothstep(.13, .56, p.y - BRINK.y);
  let spread = .96 + .69 * g.cascade.w + .43 * blotch;
  let film = (1. - smoothstep(.15, spread, spray)) * smoothstep(.03, 1.82, feed) * shoulder;
  let tracks =
    noise(
      vec2f(
        14. * p.x - 8.9 * p.z + .39 * blotch,
        clockCells(fallSeconds(0.), .88, 1.92 * p.y + .39 * blotch),
      ),
    );
  let detail = 1. - smoothstep(.016, .08, pixel);
  return liquid * film * mix(.72, .46 + .54 * smoothstep(.32, .78, tracks), detail);
}

// One optional pipeline for the architectural range in the terrain
// buffer. A forest or a plain river never pays to compile these materials.
fn builtMaterial(v: Varyings, n: vec3f, view: vec3f, finish: i32, wet: f32, px: f32) -> FoundrySurface {
  let p = v.world;
  if (finish <= 3) {
    let grain = noise(p.xy * 3. + p.z) * .46 + .58;
    let base =
      select(
        select(vec3f(.21, .185, .15), vec3f(.042, .143, .083), finish == 2),
        vec3f(.12, .065, .031),
        finish == 3,
      );
    return FoundrySurface(base * grain, n, .84, .0, vec3f(0.));
  }
  if (finish < 10) {
    return FoundrySurface(vec3f(.122, .113, .09), n, .66, .1, vec3f(0.));
  }
  if (finish < 32) {
    let s = waterfrontFinish(v.local, p, n, view, finish, v.kind.y - f32(finish), wet, px);
    return FoundrySurface(s.base, s.normal, s.rough, s.metalness, s.glow);
  }
  if (finish < 100) {
    return foundryFinish(v.local, p, n, view, finish, wet, px);
  }
  if (finish < 114) {
    return hallMaterial(p, n, view, finish, px);
  }
  if (finish < 120) {
    return resortMaterial(p, n, view, finish, px);
  }
  if (finish < 220) {
    return machineFinish(v.local, p, n, view, finish, wet, px);
  }
  if (finish >= 240) {
    return palaceFinish(p, n, view, finish, wet, px);
  }
  return maskFinish(v.local, n, v.kind.y, wet, px);
}

@fragment
fn builtFS(v: Varyings) -> ZonePixel {
  let p = v.world;
  let footprint = max(length(dpdx(p)), length(dpdy(p))) * g.sampling.x;
  if (g.detail.z > 0. && p.y < poolStage()) {
    discard;
  }
  let finish = i32(round(v.kind.y));
  if (finish == 25 && v.kind.y < 25.2 && clearGlass(p, v.normal, footprint)) {
    discard;
  }
  if (bankDepthOnly != 0u) {
    return zonePixel(vec4f(0.), Z_STONE);
  }
  let eye = scenePoint(g.eye.xyz);
  let view = normalize(eye - p);
  let uv = vec2f(p.x + p.z * .72, p.y + p.z * .58 - p.x * .16);
  let grain = fbm(uv * 12.);
  let blotch = fbm(uv * 1.6 + grain * .42);
  let splatter = waterField(p.xz).w;
  var wet =
    g.fx.x * max(
      max(g.weather.z * .83, splatter),
      (1. - smoothstep(.05, 1.65 + blotch * 1.3, p.y)) * sat((8. - length(p.xz)) * .8 + .3),
    );
  if (finish >= 220 && finish < 240) {
    wet = max(wet, maskFilm(v.local, blotch, footprint));
  }
  var surface = builtMaterial(v, normalize(v.normal), view, finish, wet, footprint);
  var flooded = vec3f(0.);
  if (flooding && g.flood.w > 0.) {
    let memory = retainedWater(p, normalize(v.normal), blotch, grain, footprint) * (1. - surface.metalness);
    flooded = memory;
    let film = memory.x * (1. - memory.y);
    surface.base = floodStain(surface.base, memory, grain) * (1. - .31 * film);
    wet = max(wet, film);
    surface.rough = floodRough(surface.rough, memory);
  }
  // Same fixed masonry and timber as branchSupport() in branch-field.ts.
  let support =
    finish == 10
      || finish == 14
      || finish == 17
      || finish == 21
      || finish == 32
      || finish == 100
      || finish == 101
      || finish == 155
      || finish == 220;
  if (g.lichens.w > 0. && support) {
    let garden =
      colonize(p, surface.normal, view, wet, footprint, true, g.support.z, surface.base, surface.rough);
    surface.base = garden.base;
    surface.normal = garden.normal;
    surface.rough = garden.rough;
    surface.glow += garden.glow;
  }
  var glisten = vec3f(0.);
  if (flooding && g.flood.w > 0. && surface.metalness < .5) {
    let shore =
      shoreDress(
        p,
        normalize(v.normal),
        surface.normal,
        view,
        footprint,
        blotch,
        grain,
        flooded,
        surface.base,
        surface.rough,
      );
    surface.base = shore.base;
    surface.normal = shore.normal;
    surface.rough = shore.rough;
    glisten = shore.glint;
  }
  let n = surface.normal;
  let snow =
    unmelted(p)
      * smoothstep(.59, .91, n.y * .47 + blotch * .65 + g.ice.z * .54 - .18)
      * g.ice.z
      * smoothstep(-.01, .34, p.y);
  let color = mix(surface.base, vec3f(.79, .89, 1.), snow * sat(v.normal.y));
  var rough = surface.rough;
  let metallic = surface.metalness;
  let l = shadow(p + normalize(v.normal) * mix(.019, .005, g.stability.w)) * sprayTransmission(p);
  let light = sat(dot(n, g.sun.xyz));
  let ambient = g.ambient.x * skyTint() * (0.19 + 0.17 * n.y) + vec3f(0.015, 0.043, 0.047);
  // Integrate normal variance over the screen footprint. Bound the added
  // roughness so glints on wet rock soften without erasing the material.
  let variance = (dot(dpdx(n), dpdx(n)) + dot(dpdy(n), dpdy(n))) * g.sampling.x * g.sampling.x;
  if (photoLook()) {
    rough = sqrt(rough * rough + min(.11, variance * .13) + .062 * smoothstep(.003, .074, footprint));
  }
  let spec = ggx(n, view, rough, mix(0.04, 0.66, metallic));
  let rim = pow(1. - sat(dot(n, view)), 3.);
  let reflectedLight = max(0., dot(n, normalize(vec3f(-0.4, 0.9, 0.2))));
  let warmth = pow(sat(fbm(p.xz * 0.6 + p.y * 0.12) + 0.21), 4.);
  var lit =
    color * lightColor() * reflectedLight * warmth * 0.38 * mix(1., .45 + .55 * l, g.bounce.w)
      + rim * skyTint() * 0.026
      + color * (ambient * (1. - .1 * g.bounce.w) + lightColor() * (light
        * l
        * 0.34
        * (1. + .85 * g.bounce.w)))
      + lightColor() * l * spec * 0.74 * (1. + .4 * g.bounce.w);
  {
    let reflectedDir = reflect(-view, n);
    lit +=
      environment(reflectedDir, rough)
        * max(0., reflectedDir.y + 0.3)
        * schlick(0.04, dot(view, n))
        * (0.48 * wet + metallic);
    if (flooding && g.flood.w > 0.) {
      lit += glisten * (.3 + .7 * l) * (1. - snow);
    }
    if (finishShare(4.) > 0.) {
      lit += plasmaGlow(p, wet);
    }
  }

  if (g.style.w == 12.) {
    lit += sluiceLight(p, n, view, color, rough, false);
  }
  if (g.style.w == 2.) {
    lit *= .34;
  }
  lit += surface.glow;
  if (finishShare(5.) > 0.) {
    lit += lavaBounce(p, n, view, color, rough) * finishShare(5.);
  }
  lit += rig(p, n, view, color, rough) + strike(p, n, view, color) + fireLight(p, n, view, color, rough);
  if (modelView()) {
    lit = modelSurface(p, n, view, color, lit, v.tri);
  }
  var tag = select(85., 86., finish >= 32);
  if (finish >= 64 && finish < 92) {
    tag = 87.;
  }
  if (finish >= 100) {
    tag = select(88., 89., finish == 104 || finish == 105);
  }
  if (finish >= 114) {
    tag = 93.;
  }
  if (finish >= 120) {
    tag = select(91., 92., finish >= 140);
  }
  if (finish >= 220) {
    tag = 94.;
  }
  if (finish >= 240) {
    tag = 111.;
  }
  return
    gradeSample(vec4f(atmospheric(p, gradeTarget(lit, g.stoneGrade)), tag), Z_STONE, p.y, wet, 0., v.pos.xy);
}

struct Instance {
  @location(3) x: vec4f,
  @location(4) y: vec4f,
  @location(5) z: vec4f,
  @location(6) data: vec4f,
}

struct Scan {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) uv: vec2f,
  @location(3) data: vec4f,
  @location(4) motion: f32,
}

fn scanPoint(v: Geometry, i: Instance, speed: ptr<function, f32>) -> vec3f {
  let q = vec4f(v.p, 1.);
  var p = vec3f(dot(i.x, q), dot(i.y, q), dot(i.z, q));
  if (i.data.x >= 7.) {
    let threshold = select(g.forest.x, g.pool.w, i.data.y < 0.);
    if (abs(i.data.y) > threshold) {
      return vec3f(0., -140., 0.);
    }
    let base = vec3f(i.x.w, i.y.w, i.z.w);
    p =
      base + (p - base)
        * clearOfFalls(base)
        * clearOfTrees(base)
        * plantProgress(base, i.data.w)
        * (1. + .51 * g.living.z * (hash(i.data.w) - .5));
    let weight = smoothstep(.052, .85, length(p - base));
    let sample = windSample(p, weight, i.data.w);
    let amount = select(1., g.flex.z, i.data.x == 7.);
    p += sample.xyz * amount;
    // In the way of the water nothing of it may stay, however tall it is.
    let moved = rimRoot(base);
    p = mix(base, p, sat(1. + moved.y)) + moved;
    *speed = sample.w * abs(amount);
  } else {
    p = weathered(p);
  }
  return warp(p);
}

fn scanVertex(v: Geometry, i: Instance) -> Scan {
  var speed = 0.;
  let p = scanPoint(v, i, &speed);
  let n =
    normalize(
      vec3f(
        dot(cross(i.y.xyz, i.z.xyz), v.n),
        dot(cross(i.z.xyz, i.x.xyz), v.n),
        dot(cross(i.x.xyz, i.y.xyz), v.n),
      ),
    );
  var shade = i.data;
  if (i.data.x >= 7.) {
    shade.z *= exp(-g.living.y * (1. - smoothstep(.0, .49, length(p - vec3f(i.x.w, i.y.w, i.z.w)))));
  }
  return Scan(clip(p), p, n, v.kind, shade, speed);
}

@vertex
fn scanVS(v: Geometry, i: Instance) -> Scan {
  return scanVertex(v, i);
}

@vertex
fn scanSun(v: Geometry, i: Instance) -> Scan {
  var speed = 0.;
  let p = scanPoint(v, i, &speed);
  return Scan(g.light * vec4f(p, 1.), p, v.n, v.kind, i.data, 0.);
}

@fragment
fn cutout(v: Scan) {
  let span = 2048. * max(length(dpdx(v.uv)), length(dpdy(v.uv)));
  if (v.data.x >= 7.) {
    // Anchor coverage to the light grid. Moving the camera never changes
    // the gaps in the canopy. Filter at the actual shadow-map scale.
    let stable = g.stability.y;
    let lod = mix(1., clamp(log2(max(.5, span)), 0., 7.), stable);
    let xy = floor(v.pos.xy);
    let threshold = .44 + stable * .78 * (fract(52.982 * fract(dot(xy, vec2f(.06711056, .00583715)))) - .5);
    if (material(v.uv, i32(round(v.data.x)), lod).a < threshold) {
      discard;
    }
  }
}

fn coreOpacity() -> f32 {
  return .41 + .41 * g.stability.y;
}

// Whether the line from the eye through a leaf meets the pool beyond it.
fn poolBehind(p: vec3f) -> bool {
  let ray = p - g.eye.xyz;
  // The leaf is at 1 along this line. Find the local water near the level.
  let at = g.eye.xz + ray.xz * (poolStage() - g.eye.y) / ray.y;
  let edge = abs(at - vec2f(0., g.pool.y));
  return (isleWater(at) - g.eye.y) / ray.y > 1. && max(edge.x, edge.y) < .5 * g.pool.x;
}

// A photographic fern or shrub has many strands thinner than a pixel.
// Only the partially covered texels go through the second, depth-tested
// draw, with no depth or material-tag writes. Solid geometry stays sharp.
@fragment
fn leafEdgesFS(v: Scan) -> ZonePixel {
  return leafEdge(v);
}

// The edges leave no depth, so the pool covers those in front of it. Draw
// them again there. With the depth of the water behind each leaf, the depth
// test passes only where the pool is in view.
@vertex
fn poolLeavesVS(v: Geometry, i: Instance) -> Scan {
  var leaf = scanVertex(v, i);
  let ray = leaf.p - g.eye.xyz;
  let water = clip(g.eye.xyz + ray * (poolStage() - g.eye.y) / ray.y);
  leaf.pos.z = leaf.pos.w * water.z / water.w;
  return leaf;
}

@fragment
fn poolLeavesFS(v: Scan) -> ZonePixel {
  if (!poolBehind(v.p)) {
    discard;
  }
  return leafEdge(v);
}

fn leafEdge(v: Scan) -> ZonePixel {
  let lod = log2(max(.0001, 2048. * g.sampling.x * max(length(dpdx(v.uv)), length(dpdy(v.uv)))));
  let tex = material(v.uv, i32(round(v.data.x)), lod);
  let a = tex.a;
  let low = mix(.41, .035, g.stability.y);
  if (a <= low || a >= coreOpacity()) {
    discard;
  }
  let view = normalize(g.eye.xyz - v.p);
  let n = normalize(v.n) * select(-1., 1., dot(v.n, view) > 0.);
  let sky =
    bankSkyFill(v.p, normalize(v.n))
      * skyTint()
      * (.25 + .42 * (.48 + .38 * n.y))
      * (.42 + .58 * g.droplet.w);
  let direct = lightColor() * (sat(dot(n, g.sun.xyz)) * .32 + leafGlint(n, view)) * shadow(v.p + n * .006);
  let pigment = mix(vec3f(.815, .99, .57), vec3f(2.7, .42, .22), smoothstep(.44, .94, g.grove.z));
  let c = pow(tex.rgb, vec3f(2.2)) * v.data.z * pigment * (sky + direct);
  return
    gradeSample(
      vec4f(atmospheric(v.p, gradeTarget(c, g.plantGrade)), smoothstep(low, coreOpacity(), a)),
      Z_PLANTS,
      v.p.y,
      gradeRain(v.p.y),
      v.motion,
      v.pos.xy,
    );
}

fn surfaceNormal(dx: vec3f, dy: vec3f, ds: vec2f, dt: vec2f, n: vec3f, tangent: vec3f) -> vec3f {
  let u = cross(dy, n);
  let v = cross(n, dx);
  let t = u * ds.x + v * dt.x;
  let b = u * ds.y + v * dt.y;
  let scale = inverseSqrt(max(1.e-12, max(dot(t, t), dot(b, b))));
  let flip = select(-1., 1., dot(dx, u) > 0.);
  return normalize(n * tangent.z + (t * tangent.x - b * tangent.y) * scale * flip);
}

@fragment
fn scanFS(v: Scan) -> ZonePixel {
  return stoneLook(v);
}

fn stoneLook(v: Scan) -> ZonePixel {
  let p = v.p;
  let id = i32(round(v.data.x));
  // Derivatives need the full quad. Only surviving stone uses the
  // tangent map. Foliage and glacier surfaces provide their own normal.
  let dx = dpdx(p);
  let dy = dpdy(p);
  let ds = dpdx(v.uv);
  let dt = dpdy(v.uv);
  let lod = log2(max(.0001, 2048. * g.sampling.x * max(length(ds), length(dt))));
  let footprint = max(length(dx), length(dy)) * g.sampling.x;
  let fieldLod = log2(max(.0001, 2048. * g.style.z * footprint));
  var tex: vec4f;
  if (g.style.x == CONSOLE) {
    tex = material((floor(v.uv * 128.) + .5) / 128., id, 4.);
  } else {
    tex = material(v.uv, id, lod);
  }
  var n: vec3f;
  let threshold = select(.41, coreOpacity(), id >= 7 && g.sampling.z > 0. && g.detail.z == 0.);
  if (tex.a < threshold || (g.detail.z > 0. && p.y < poolStage())) {
    discard;
  }
  let view = normalize(g.eye.xyz - p);
  let plant = id >= 7;
  let glacier = !plant && glacialBed();
  let sillRock = !plant && v.data.y < -1.5;
  var lipWet = 0.;
  var snow = 0.;
  let uv = p.xz + p.y * vec2f(.41, .77);
  var wet = gradeRain(p.y);
  var albedo = pow(tex.rgb, vec3f(2.2)) * v.data.z;
  var relief = 1.;
  var pileHeight = 0.;
  let fine = fbm(uv * 13.);
  let broad = fbm(uv * 1.7 + vec2f(v.data.w));
  var rough = mix(.76, .23, wet);
  if (plant) {
    n = normalize(v.n) * select(-1., 1., dot(v.n, view) > 0.);
    let hue = mix(vec3f(.49, .86, .48), vec3f(1.14, 1.12, .66), broad);
    albedo *= mix(hue, vec3f(2.7, .42, .22), smoothstep(.44, .94, g.grove.z + .6 * (fine - .5)));
    rough = .42;
    // Trace the ridges in the actual leaf photograph. Fade them as the
    // source texels get smaller and ignore samples across cutout edges.
    let close = g.geometry.y * (1. - smoothstep(.002, .012, footprint));
    if (close > 0.) {
      let stepUV = exp2(max(0., lod)) / 2048.;
      let right = material(v.uv + vec2f(stepUV, 0.), id, lod);
      let up = material(v.uv + vec2f(0., stepUV), id, lod);
      let ridge = (tex.gg - vec2f(right.g, up.g)) * vec2f(right.a, up.a);
      n = surfaceNormal(dx, dy, ds, dt, n, vec3f(ridge * close * 1.8, 1.));
      let spray = maskFilm(p, broad, footprint);
      let damp = close * sat(max(wet, spray));
      albedo *= 1. - .14 * damp;
      rough = mix(rough, .18, damp);
      wet = max(wet, close * spray);
    }
  } else if (glacier) {
    wet = max(wet, shelfFilm(p, fine, footprint));
    let frost = glacierSurface(p, v.n, footprint);
    albedo = frost.base;
    n = frost.normal;
    rough = frost.rough;
    snow = frost.snow;
  } else {
    if (g.geometry.w > 0.) {
      albedo = mineral(p, v.n, footprint, albedo);
    }
    let tangent = material(v.uv, min(id + 1, 6), lod).rgb * 2. - 1.;
    let microRelief = 1. + .55 * g.geometry.y * (1. - smoothstep(.001, .014, footprint));
    let bump =
      vec3f(tangent.xy * g.finishDetail.x * microRelief * (1. - .58 * smoothstep(3., 6., lod)), tangent.z);
    n = surfaceNormal(dx, dy, ds, dt, normalize(v.n), bump);
    if (g.geometry.w > 0.) {
      n = mineralNormal(p, v.n, n, footprint, wet);
    }
    if (sillRock) {
      lipWet = sillFilm(p, broad, fine, footprint).x;
    }
    wet = max(wet, max(lipWet, shelfFilm(p, fine, footprint)));
    rough = mix(.76, .23, wet);
    let lichen = ridges(uv * 8.);
    albedo *= 1. + .22 * (g.wild.w - 1.) * (fbm(vec2f(uv.x, p.y * 11. * g.wild.w) + fine) - .5);
    var patches = broad;
    if (g.carpet.y != 1.) {
      patches = fbm(uv * 1.7 / g.carpet.y + vec2f(v.data.w));
    }
    var carpet =
      carpetSite(p, n) * smoothstep(
        .37,
        .66,
        patches * .6 + fine * .27 + sat(n.y) * .34 + g.fractal.x * (lichen - .5),
      );
    // The saturated flank stays dark and polished below a broken moss cap.
    if (sillRock) {
      let tuft = smoothstep(.35, .65, .38 * patches + .62 * fine);
      carpet *= smoothstep(-.12, .71, v.n.y + .27 * (fine - .5)) * (1. - .81 * lipWet) * (.22 + .78 * tuft);
    }
    var moss =
      (vec3f(.012, .013, .018) + leafPigment(g.carpet.z) * vec3f(.164, .104, .104)) * (.45
        + fine
        + g.fractal.x * lichen);
    if (photoLook() && bankBed() == 0. && bankMoss() > 0.) {
      // Keep the scan's crevices and flecks visible through a moss patch.
      // Thin it out at the waterline and on steep faces, retaining some
      // damp growth where the rock itself is dark.
      let slope = smoothstep(-.27, .74, v.n.y);
      let value = smoothstep(.09, .51, dot(tex.rgb, vec3f(.33, .53, .14)));
      let spread = smoothstep(.29, .72, patches * .57 + fine * .34 + .18 * (1. - value));
      carpet *= smoothstep(-.08, .34, p.y) * (.27 + spread * .48 + .26 * slope);
      if (carpet > 0.) {
        let mat = carpetPile(p, rockWeights(v.n), footprint, patches, fine);
        carpet = smoothstep(.02, .76, carpet);
        moss = mat.rgb * (.53 + .7 * value);
        // The boulder scan already has a bump normal. Ease it toward the
        // mesh under the mat so the new leaf relief can catch the light.
        pileHeight = carpet * mat.a;
        n = normalize(mix(n, normalize(v.n), carpet * .56));
        rough = mix(rough, .84 - .24 * wet, carpet);
      }
    }
    albedo = mix(albedo * vec3f(.61, .73, .78), moss, carpet * .84);
    n = normalize(n + (.25 * carpet * (g.carpet.w - .65)) * bump);
    if (g.style.w >= 7. && g.style.w <= 9.) {
      albedo = vec3f(dot(albedo, vec3f(.6, .7, .35)) + .05);
    }
    // Another bed colors the scan and keeps its cracks and pale faces.
    if (bankBed() > 0.) {
      relief =
        clamp(1.1 * pow(13. * dot(pow(tex.rgb, vec3f(2.2)), vec3f(.3, .59, .11)), .6), .4, 1.7) * max(
          .3,
          .94 + 1.1 * (broad - .5) + .7 * (fine - .5),
        );
      albedo = mix(albedo, bedColor() * relief, .78);
    }
    if (bankBed() == 3. || bankBed() == 4.) {
      rough = .145;
    }
    albedo *= 1. - wet * .36;
    if (g.style.x == 4. || g.style.x == FANTASY) {
      let gain = g.finishDetail.y * (1. - smoothstep(4.5, 7., fieldLod));
      let grainUV = uv * g.style.z;
      let grit = material(grainUV, 1, fieldLod).xy - .5;
      let fissure = material(grainUV, 2, fieldLod).rg;
      let fleck = material(grainUV * .43, 0, fieldLod - 1.22).rgb;
      albedo *= clamp(1. + gain * (.54 * (fleck - .31) + .42 * (fissure.x - .91)), vec3f(.35), vec3f(1.6));
      n = normalize(n + vec3f(grit.x, grit.y, 0.) * .48 * gain * g.finishDetail.x);
      rough = clamp(rough + gain * .18 * (fissure.y - .54), .19 + .12 * smoothstep(2., 6., lod), .94);
    }
  }
  if (g.style.x == FANTASY) {
    albedo = patina(albedo, p, n, plant);
  }
  // All looks share a terrain, roots and silhouettes. Quantize the
  // material on the world grid so voxel chips stay fixed while orbiting.
  if (g.style.x == 7.) {
    let cell = floor(p / g.paint.w);
    let chip = floor(p * 12. / g.paint.w);
    let variation = hash(dot(cell, vec3f(17., 13.73, 7.1)));
    let d = hash(dot(chip, vec3f(7.1, 21.2, 3.16)));
    let face = abs(v.n);
    let major = max(face.x, max(face.y, face.z));
    if (!plant) {
      n = normalize(sign(v.n) * step(vec3f(major), face));
      let cap = vec3f(.085, .219, .045);
      albedo = select(bedColor(), cap, n.y > .9 && bankBed() == 0. && p.y > .08) * (.64 + .58 * variation);
    }
    albedo = floor(albedo * 24. + .5) / 24. * (.76 + .13 * floor(d * 4.));
    rough = .78;
  } else if (g.style.x < 2.) {
    n = normalize(mix(n, normalize(v.n), .74));
    albedo = floor(sqrt(albedo) * 11. + .5) / 11.;
    albedo *= albedo;
  }
  if (g.style.x == CONSOLE && !plant) {
    n = normalize(v.n);
  }
  if (g.style.x == GUILD) {
    let face = cross(dpdx(p), dpdy(p));
    let flat = face * inverseSqrt(max(1e-18, dot(face, face)));
    n = normalize(mix(n, select(flat, -flat, dot(n, flat) < 0.), g.guild.x));
    albedo = guildPaint(albedo, p, plant);
  }
  rough = clamp(rough + g.finish.w, .06, 1.);
  var millMetal = 0.;
  if (!plant && millBed()) {
    let skin = millSurface(p, normalize(v.n), n, wet, footprint);
    albedo = skin.color;
    rough = skin.rough;
    n = skin.n;
    millMetal = skin.metal;
  } else if (!plant && bankBed() >= 22.) {
    let skin = mineralSkin(p, normalize(v.n), n, view, albedo, wet, footprint);
    albedo = skin.color * mix(1., relief, .25);
    rough = skin.rough;
    n = skin.normal;
  } else if (!plant && bankBed() >= 6.) {
    let finish = stoneFinish(p, albedo, view, n, footprint);
    albedo = finish.rgb * relief;
    rough = clamp(finish.a + g.finish.w, .06, 1.);
  }
  if (!plant && g.style.w == 13.) {
    albedo = canyonStrata(p, albedo) * mix(1., relief, .6);
  }
  let dye = stoneDye();
  if (dye.w > 0.) {
    albedo = dye.rgb * (.7 + .6 * broad);
    rough = dye.w;
  }
  var film = 0.;
  var flooded = vec3f(0.);
  if (!plant) {
    let face = normalize(v.n);
    film = max(lipWet, shoreFilm(p, face, broad, fine, footprint)) * (1. - snow);
    if (flooding && g.flood.w > 0.) {
      let memory = retainedWater(p, face, broad, fine, footprint) * (1. - snow) * (1. - millMetal);
      albedo = floodStain(albedo, memory, fine);
      film = max(film, memory.x * (1. - memory.y));
      wet = max(wet, memory.x * (1. - .8 * memory.y));
      rough = floodRough(rough, memory);
      flooded = memory;
    }
    // The waterline already darkened the exposed cut with the wet scan.
    albedo *= 1. - .31 * film * (1. - lipWet);
    n = normalize(mix(n, face, .32 * film));
    rough = mix(rough, max(.14 + .13 * smoothstep(.004, .054, footprint), rough * .56), film);
  }
  if (!plant) {
    let crust = evaporite(p, n, view, footprint);
    var lime = vec4f(crust.rgb, .53);
    if (flooding && g.flood.w > 0.) {
      lime = vec4f(floodStain(lime.rgb, flooded, fine), floodRough(lime.w, flooded));
    }
    albedo = mix(albedo, lime.rgb, crust.a);
    rough = mix(rough, lime.w, crust.a);
  }
  var livingGlow = vec3f(0.);
  var wetHeight = 0.;
  var wetGlow = vec3f(0.);
  if (!plant) {
    let garden = colonize(p, n, view, wet, footprint, false, g.lichens.x, albedo, rough);
    albedo = garden.base;
    n = garden.normal;
    rough = garden.rough;
    livingGlow = garden.glow;
    if (g.wetPattern.x > 0.) {
      let moisture = max(max(wet, film), g.fx.x * waterField(p.xz).w);
      let coat = wetCoat(p, normalize(v.n), moisture, footprint, false, broad, fine, albedo, rough);
      albedo = coat.base;
      rough = coat.rough;
      wetGlow = coat.glow;
      wetHeight = coat.height;
    }
  }
  var glisten = vec3f(0.);
  if (flooding && g.flood.w > 0. && !plant && millMetal < .5) {
    let shore = shoreDress(p, normalize(v.n), n, view, footprint, broad, fine, flooded, albedo, rough);
    albedo = shore.base;
    n = shore.normal;
    rough = shore.rough;
    glisten = shore.glint;
  }
  if (!glacier) {
    snow = unmelted(p) * g.ice.z * smoothstep(.31, .93, n.y + fine * .42);
  }
  if (g.wetPattern.x > 0.) {
    livingGlow += wetGlow * (1. - snow);
  }
  // Evaluate the combined height across the whole pixel quad, including
  // uncovered neighbours. A branch on pileHeight would split edge quads.
  if (g.wetPigments.w > 0. || photoLook()) {
    n = wetNormal(p, n, (wetHeight + pileHeight) * (1. - snow));
  }
  let shade = shadow(p + normalize(v.n) * mix(.012, .004, g.stability.w)) * sprayTransmission(p);
  let nl = sat(dot(n, g.sun.xyz));
  let hemi = .48 + .38 * n.y;
  let skyLight =
    bankSkyFill(p, select(n, normalize(v.n), plant))
      * skyTint()
      * (.25 + .42 * hemi)
      * (.42 + .58 * g.droplet.w);
  let leafLight = select(vec3f(0.), leafGlint(n, view), plant);
  if (!glacier) {
    albedo = mix(albedo, vec3f(.76, .85, .92), snow);
  }
  let variance = (dot(dpdx(n), dpdx(n)) + dot(dpdy(n), dpdy(n))) * g.sampling.x * g.sampling.x;
  if (photoLook()) {
    let blur =
      select(
        min(.14, variance * .14),
        min(.11, variance * .13) + .062 * smoothstep(.003, .074, footprint),
        glacier,
      );
    rough = sqrt(rough * rough + blur);
    if (!plant) {
      rough = wetLobe(rough, max(wet, film), n, view, footprint, variance);
    }
  }
  var c = vec3f(0.);
  if (glacier) {
    c = iceLight(albedo, n, view, shade, rough, max(wet, film), snow);
  } else {
    let spec = ggx(n, view, rough, .043);
    c =
      albedo * (skyLight + lightColor() * (nl * .32 + leafLight) * shade) + lightColor() * spec * shade * .48;
    if (!plant) {
      c += albedo * lightColor() * shade * bankCaustic(p, n);
      let dir = reflect(-view, n);
      let fresnel = schlick(.04, sat(dot(n, view)));
      c += environment(dir, rough) * fresnel * (.035 + .63 * wet + .33 * film) * sat(dir.y + .25);
      // The dark side of a wet boulder faces the pool. Its broad lower
      // reflection falls away with height and breaks over bare grains.
      if (g.cinemaSurface.w > 0. && bankBed() == 0. && p.y > poolStage()) {
        let height = p.y - poolStage();
        let coat = sat(max(wet, film)) * (1. - snow) * exp(-1.4 * height);
        let facing = smoothstep(-.04, .72, -dir.y);
        let water = poolTint(poolPigment(finishTint()));
        let radiance = water * (skyLight + .09 * shade * lightColor());
        c += g.cinemaSurface.w * coat * facing * min(.47, fresnel) * radiance * (.42 + .87 * fine);
      }
      // Below the horizon the wet flanks reflect the moving whitewater.
      // Use the same source as the sheet, and leave dry faces alone.
      if (lipWet > 0.) {
        let current = smoothstep(0., .68, abs(g.lipFlow.z));
        let froth = current * sat(g.lipFlow.w * select(g.upstream.z, g.fx.y, g.channel.x < 0.));
        let below = 1. - smoothstep(-.43, .19, dir.y);
        let water = (skyLight + lightColor() * (.07 + .12 * shade)) * (.38 + .46 * froth);
        c += water * min(.32, fresnel) * below * lipWet * (1. - snow) * (.62 + .72 * fine);
      }
      if (flooding && g.flood.w > 0.) {
        c += floodShine(n, view, rough, shade, flooded) + glisten * (.3 + .7 * shade) * (1. - snow);
      }
      if (bankBed() == 4.) {
        c = mix(c, environment(dir, rough) * .82, .71);
      }
      if (bankBed() == 7.) {
        c += albedo * environment(dir, rough) * .64;
      }
      if (millMetal > 0.) {
        c += environment(dir, rough) * albedo * millMetal * .56;
        c += lightColor() * ggx(n, view, rough, .48) * shade * .45 * millMetal;
      }
    }
  }
  if (g.style.w == 2.) {
    c *= .29;
  }
  if (finishShare(5.) > 0. && !plant) {
    c += lavaBounce(p, n, view, albedo, rough) * finishShare(5.);
  }
  if (g.style.w == 12.) {
    c += sluiceLight(p, n, view, albedo, rough, false);
  }
  c +=
    livingGlow
      + rig(p, n, view, albedo, rough)
      + strike(p, n, view, albedo)
      + fireLight(p, n, view, albedo, rough);
  if (modelView()) {
    c = modelSurface(p, n, view, albedo, c, vec3f(1.));
  }
  if (!plant && g.neon.y > 0.) {
    c = neonBanks(c, p, footprint);
  }
  return
    gradeSample(
      vec4f(
        atmospheric(p, gradeTarget(c, select(g.stoneGrade, g.plantGrade, plant))),
        select(1., 20. + f32(id), plant),
      ),
      select(Z_STONE, Z_PLANTS, plant),
      p.y,
      wet,
      v.motion,
      v.pos.xy,
    );
}

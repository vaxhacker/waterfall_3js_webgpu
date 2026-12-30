// Conductor Fresnel from the complex IOR. The material uses one measured
// wavelength as a neutral approximation. Both polarizations tend to 1
// at grazing incidence. There is no transmitted bed under pure metal.
fn metalPower(cosine: f32) -> f32 {
  let c = sat(abs(cosine));
  let sin2 = 1. - c * c;
  let eta = g.fluid.w;
  let k = g.quicksilver.x;
  let u = eta * eta - k * k - sin2;
  let ab = sqrt(u * u + 4. * eta * eta * k * k);
  let x = 2. * c * sqrt(max(0., (ab + u) * .5));
  let y = ab + c * c;
  let z = c * c * ab + sin2 * sin2;
  return sat(.5 * (y - x) / (y + x) * (1. + (z - x * sin2) / (z + x * sin2)));
}

// Keep the same lamp reflections on the pool, falling cords and free drops.
fn silverLight(p: vec3f, n: vec3f, v: vec3f, rough: f32, radiance: vec3f, visibility: f32) -> vec3f {
  let surf = select(-n, n, dot(n, v) > 0.);
  let f = metalPower(dot(surf, v));
  let lit = ggx(surf, v, max(.056, rough), metalPower(1.)) * lightColor() * visibility;
  let incident = radiance + fixtureReflection(p, reflect(-v, n), rough);
  return g.quicksilver.z * (incident * f + min(vec3f(14.), lit));
}

fn silverBead(p: vec3f, n: vec3f, v: vec3f, visibility: f32) -> vec3f {
  let rough = g.quicksilver.y;
  return silverLight(p, n, v, rough, environment(reflect(-v, n), rough), visibility);
}

// The bow is evaluated on individual airborne droplets. A reflected
// light cone intersects the eye only along a narrow band. cos(a+d) ≈
// cos(a) − sin(a) d avoids acos for each sampled fragment.
fn bowLobe(mu: f32, axis: vec3f) -> vec3f {
  let width = g.bowTrim.x * sqrt(max(vec3f(.001), 1. - axis * axis));
  // In these units an offset of one width leaves exp(−½) ≈ .607 of peak light, even
  // as the cone radius changes.
  let d = (mu - axis) / width;
  return exp(-.5 * d * d);
}

fn bowPair(mu: f32) -> vec3f {
  // Each channel holds the cosine of a cone radius. For a missing ray,
  // sim/water-light.ts sends 4. No unit direction can put mu closer than 3 to that
  // value, so the Gaussian falls to zero.
  let one = bowLobe(mu, g.bowOne.xyz);
  let d =
    (mu - g.bowTwo.xyz) / (g.prismAir.z
      * g.bowTrim.x
      * sqrt(max(vec3f(.001), 1. - g.bowTwo.xyz * g.bowTwo.xyz)));
  let two = exp(-.5 * d * d);
  return one + g.bowTwo.w * two;
}

fn spraySpectrum(view: vec3f, visibility: f32) -> vec3f {
  return sprayOwnSpectrum(view, visibility);
}

fn sprayOwnSpectrum(view: vec3f, visibility: f32) -> vec3f {
  let gain = g.bowOne.w * bowFluid();
  if (gain <= .0001) {
    return vec3f(0.);
  }
  let sun = solarColor() * g.droplet.w * visibility * smoothstep(0., .1, g.sun.y);
  var l = sun * bowPair(dot(view, g.prismSource.xyz)) * .42;
  if (g.bowStars[0].w + g.bowStars[1].w > 0.) {
    for (var i = 0u; i < 2u; i++) {
      let source = g.bowStars[i];
      if (source.w <= 0.) {
        continue;
      }
      l += 1.68 * g.stars[3u * i + 1u].rgb * source.w * bowPair(dot(view, source.xyz));
    }
  }
  if (g.bowTrim.y > 0. && g.bounce.x > 0. && g.moon.z > 0.) {
    let moon = vec3f(sin(g.moon.y) * cos(g.moon.z), sin(g.moon.z), -cos(g.moon.y) * cos(g.moon.z));
    let arc = bowPair(dot(view, moon));
    // Preserve a faint color separation in low light.
    let tint = mix(vec3f(dot(arc, vec3f(.21, .71, .08))), arc, .52);
    l += tint * vec3f(.69, .81, 1.) * g.moonTone.rgb * g.bounce.x * g.bowTrim.y;
  }
  return l * gain;
}

// A sphere of radius r subtends sin²(a) = r² / distance². Approximate its
// filtered solid angle at the mirror direction and conserve its energy as
// the material roughens. Use the actual lamp positions, cones and colors.
fn fixtureReflection(p: vec3f, ray: vec3f, rough: f32) -> vec3f {
  var sum = vec3f(0.);
  for (var j = 0u; j < 3u; j++) {
    let src = g.lamps[j * 3u];
    if (src.w <= 0.) {
      continue;
    }
    let aim = g.lamps[j * 3u + 1u];
    let style = g.lamps[j * 3u + 2u];
    let diff = lampVector(j, p);
    let d2 = max(.0001, dot(diff, diff));
    let l = diff * inverseSqrt(d2);
    let cone =
      select(smoothstep(aim.w, aim.w + (1. - aim.w) * style.w, dot(aim.xyz, -l)), 1., aim.w < -.99999);
    let tint = g.lampWhite[j].rgb;
    let r2 = style.z * style.z;
    let sigma2 = sat(r2 / d2) + rough * rough * .93;
    let energy = min(32., src.w / max(.0001, d2 * sigma2));
    let halfWidth = .5 * sigma2;
    let response = 1. - smoothstep(.42 * halfWidth, 1.46 * halfWidth, 1. - dot(ray, l));
    sum += tint * cone * energy * response;
  }
  return sum;
}

// The lamps illuminate the water volume independently of the visible
// fixture, lens flare and aerial mist. Use the same liquid index as
// fallsFS, including spatially stirred blends. Mercury is opaque.
fn beamTransmission(liquid: f32) -> f32 {
  if (liquid == 0. || liquid == 7. || liquid == 9.) {
    return 1.;
  }
  if (liquid == 1. || liquid == 16.) {
    return .64;
  }
  if (liquid == 3. || liquid == 6. || liquid == 15.) {
    return .19;
  }
  if (liquid == 10. || liquid == 13. || liquid == 14.) {
    return .11;
  }
  return 0.;
}

fn phaseTransmission(w: vec4f) -> f32 {
  let a = beamTransmission(g.scene.w);
  let b = beamTransmission(g.ingredient.w);
  if (!dosed()) {
    return mix(a, b, w.y);
  }
  return dot(w, vec4f(a, b, beamTransmission(g.ingredientC.w), beamTransmission(g.ingredientD.w)));
}

fn backlitCurtain(
  p: vec3f,
  view: vec3f,
  air: f32,
  depth: f32,
  clump: f32,
  strands: f32,
  pixel: f32,
  pigment: vec3f,
) -> vec3f {
  let focus = g.lampWater.z;
  let contrast = g.lampWater.w * (1. - smoothstep(.04, .72, pixel));
  let fold = max(.23, 1. + contrast * ((clump - .5) * 1.25 + (strands - .5) * 1.15));
  let span = clamp(depth * fold, .016, .76);
  let tau = g.lampWater.y * (.93 + 6.28 * air) * span;
  let scattered = (1. - exp(-tau)) * exp(-.53 * tau);
  var tint = exp(-span * g.tint.w * max(vec3f(.018), 1.08 - pigment));
  if (stained()) {
    tint *= stainClear(span);
  }
  var sum = vec3f(0.);
  for (var j = 0u; j < 3u; j++) {
    let src = g.lamps[j * 3u];
    if (src.w <= 0.) {
      continue;
    }
    let aim = g.lamps[j * 3u + 1u];
    let trim = g.lamps[j * 3u + 2u];
    let diff = lampVector(j, p);
    let d2 = max(.0001, dot(diff, diff));
    let incoming = -diff * inverseSqrt(d2);
    let through = dot(incoming, view);
    if (through <= 0.) {
      continue;
    }
    let aperture =
      select(smoothstep(aim.w, aim.w + (1. - aim.w) * trim.w, dot(aim.xyz, incoming)), 1., aim.w < -.99999);
    // Henyey–Greenstein forward lobe. The finite source radius
    // broadens the phase function near the water and caps irradiance.
    let range = d2 + trim.z * trim.z;
    let g0 = focus * sqrt(d2 / range);
    let phase = (1. - g0 * g0) / (12.56637 * pow(max(.01, 1. + g0 * g0 - 2. * g0 * through), 1.5));
    sum += g.lampWhite[j].rgb * (src.w * aperture / range) * phase * smoothstep(0., .36, through);
  }
  return g.lampWater.x * sum * scattered * tint * fold;
}

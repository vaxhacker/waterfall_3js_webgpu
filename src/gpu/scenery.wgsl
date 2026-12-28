// Three terrain rings beyond the near geometry. Project the ray onto each
// cylinder in world space so a moving camera separates the layers and the
// reflected pass sees the same horizon. The input is a unit direction.
struct DistantSample {
  rgb: vec3f,
  sky: f32,
  gate: f32,
}

fn distantTerrain(dir: vec3f, background: vec3f, pixel: vec2f) -> DistantSample {
  var gate = postGate(24., 0., 0.);
  let style = g.ranges.x;
  if (style < .5 || dir.y > .87) {
    return DistantSample(background, 1., gate);
  }
  let h = max(.001, length(dir.xz));
  let ground = dir.xz / h;
  let eye = scenePoint(g.eye.xyz);
  let rot = vec2f(cos(g.ridge.y), sin(g.ridge.y));
  let turn = mat2x2f(rot, vec2f(-rot.y, rot.x));
  let sun = normalize(g.sun.xz + vec2f(.0001));
  let light = lightColor();
  let haze = skyTint();
  let sunward = pow(sat(dot(ground, sun)), 5.);
  let edge = clamp(1.55 / g.screen.y, .0004, .006);
  var view = background;
  var sky = 1.;
  for (var layer = 2; layer >= 0; layer--) {
    let f = f32(layer);
    let radius = (46. + f * (50. + 42. * f)) * g.ranges.w;
    let distance = max(8., radius - dot(eye.xz, ground));
    let bearing = turn * normalize(eye.xz + ground * distance + vec2f(.001));
    let x = vec2f(19. + f * 38., 128. + f * 19.) + bearing * (3.86 + f * .7);
    let y = (eye.y - 2.) / distance + dir.y / h;
    let slopeScale = g.ridge.x;
    let ridge = noise(x);
    let ridge2 = noise(x * 2.16 + .84);
    let rib = noise(x * 6.51 + 2.1);
    let crag = noise(x * 18. + 2.42);
    let grain = noise(x * 56.3);
    let erosion = ((rib - .5) * .083 + (crag - .5) * .024 + (grain - .5) * .009) * slopeScale;
    let valley = 1. - smoothstep(.24, .76, ridge);
    var top = .11 + .34 * ridge + .09 * ridge2 + erosion;
    var albedo = vec3f(.095, .163, .091);
    switch i32(style) {
      case 1: {
        top = .09 + .21 * ridge + .055 * ridge2 + erosion * .5 + .011 * noise(x * 170.);
        albedo = vec3f(.037, .105, .055);
      }
      case 2: {
        top = .15 + .45 * (1. - abs(ridge * 2. - 1.)) + .21 * ridge2 + erosion;
        albedo = vec3f(.132, .156, .165);
      }
      case 3: {
        let plateau = smoothstep(.32, .61, ridge + .11 * (ridge2 - .5));
        top = .068 + .13 * smoothstep(.11, .31, ridge) + .29 * plateau + .032 * ridge2 + erosion * .51;
        albedo = vec3f(.42, .143, .066);
      }
      case 4: {
        top = .052 + .23 * ridge + .045 * ridge2 + erosion * .09;
        albedo = vec3f(.68, .38, .146);
      }
      case 5: {
        top = .08 + .52 * sqrt(smoothstep(.44, .92, .74 * ridge + .52 * ridge2)) + .07 * rib + erosion;
        albedo = vec3f(.065, .144, .079);
      }
      default: {
        top = .21 + .48 * (1. - abs(2. * ridge - 1.)) + .22 * ridge2 + erosion * 1.22;
        albedo = vec3f(.26, .31, .35);
      }
    }
    let height = g.ranges.y * select(.354, .49, style == 1. || style == 4.);
    top = (top - .067 + .056 * f) * height;
    let coverage = 1. - smoothstep(top - edge, top + edge, y);
    if (coverage <= 0.) {
      continue;
    }
    let delta = top - y;
    let lightSide = dot(vec2f(-ground.y, ground.x), sun);
    // Follow the aspect of a slope down from the skyline. Project a
    // 2-D face at this bearing so fine detail also changes with elevation.
    let local = mat2x2f(bearing, vec2f(-bearing.y, bearing.x));
    let cut = x + local * vec2f(y * 5.8, .85 * y + .31 * delta);
    let facets = noise(cut * 3.53 + f);
    let slope = cut * 6.84 + vec2f(.68, 1.2) * facets;
    let bands = noise(slope);
    let edgeLight = noise(slope + local * vec2f(.13, .34));
    let cracks = noise(slope * 3.22 + bands * .52);
    let weather = noise(slope * 7.61 + vec2f(cracks, facets));
    let sunMask =
      sat(
        .48
          + (bands - edgeLight) * lightSide * 2.73
          + .59 * (facets - .5)
          + .53 * (cracks - .5)
          - 1.17 * delta,
      );
    if (style == 3.) {
      let strata = sin(174. * y + ridge * 3.1 + .8 * bands);
      albedo *= .89 + .14 * strata + .07 * sin(53. * y);
    }
    if (style == 6. || style == 2.) {
      let cap = smoothstep(.31, .52, y / height + .12 * facets + .19 * (cracks - .5) - .62 * delta);
      albedo = mix(albedo, vec3f(.79, .84, .91), cap * select(.36, 1., style == 6.));
    }
    let details =
      clamp(.46 + .19 * facets + .28 * bands + .34 * cracks + .24 * weather - .14 * valley, .28, 1.38);
    let groundLight = albedo * details * (haze * g.ambient.x * .58 + light * (.021 + .24 * sunMask));
    let thickness = .14 + .26 * f + .64 * sat(delta * 2.3);
    let mist = 1. - exp(-g.ranges.z * thickness * sqrt(g.ranges.w));
    let scattering = haze * .46 + light * (.016 + .052 * sunward);
    let stone = gradeLayer(mix(groundLight, scattering, mist), Z_STONE, 2. + y * distance, 0., 0., pixel);
    view = mix(view, stone, coverage);
    sky *= 1. - coverage;
    gate = mix(gate, postGate(2. + y * distance, 0., 0.), coverage);
  }
  return DistantSample(view, sky, gate);
}

// A porous mineral crust follows the last waterline and exposed fracture
// planes. Sample in world space so camera motion never slides the coating.
fn evaporite(p: vec3f, n: vec3f, eye: vec3f, pixel: f32) -> vec4f {
  if (g.minerals.x <= 0. || p.y < -.18 || p.y > g.minerals.z + .7) {
    return vec4f(0.);
  }
  let uv = vec2f(p.x + .69 * p.z, p.y - .32 * p.z) / g.minerals.y;
  let fracture = fbm(uv * 2.71);
  let line = p.y - g.minerals.z + .5 * (fracture - .5);
  let crust = exp(-abs(line) * 4.3) + .61 * smoothstep(.2, .87, fracture);
  let coverage =
    g.minerals.x
      * smoothstep(-.18, .06, p.y)
      * (1. - smoothstep(.0, .55, line))
      * sat(crust * (.83 + .34 * n.y));
  let facets = noise(uv * 167.);
  let resolved = 1. - smoothstep(.0015, .017, pixel / g.minerals.y);
  let glint = pow(sat(dot(n, normalize(g.sun.xyz + eye))), 19.) * smoothstep(.73, .95, facets);
  let salt = vec3f(.79, .75, .63) * (.58 + .5 * fracture + resolved * .24 * (facets - .5));
  return vec4f(salt + glint * resolved * g.minerals.w, coverage);
}

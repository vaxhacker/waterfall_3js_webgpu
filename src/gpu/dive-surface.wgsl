// Inner surface of the existing moving mesh. Cosines are measured on
// the liquid side. Above the critical angle the refracted ray vanishes.
fn internalInterface(cosine: f32, ior: f32) -> vec2f {
  let ci = clamp(cosine, 0., 1.);
  let ratio = max(1., ior);
  if (ratio == 1.) {
    return vec2f(0., ci);
  }
  // Snell gives sin(exit) = ratio × sin(incidence). Subtract its square from 1 to
  // get cos²(exit). A negative value leaves no direction in air.
  let transmitted = 1. - ratio * ratio * (1. - ci * ci);
  if (transmitted <= 0.) {
    return vec2f(1., 0.);
  }
  let ct = sqrt(transmitted);
  // The two polarizations reflect different amplitudes. Square each before
  // averaging power. With Water (1.333) the reflected share is 2.04% head-on,
  // 91.4% at 48.60° and 100% at 48.61°.
  let rs = (ratio * ci - ct) / (ratio * ci + ct);
  let rp = (ci - ratio * ct) / (ci + ratio * ct);
  return vec2f(.5 * (rs * rs + rp * rp), ct);
}

// Follow rays out of the current field of view gracefully. Waterfalls
// and nearby objects can supply the light until the ray leaves the screen.
// The scene sky or scattered bed light fills the missing directions.
fn interfaceScene(origin: vec3f, direction: vec3f, above: bool, fallback: vec3f) -> vec3f {
  var near = 0.;
  var travel = .055;
  // Stop at comparable world distances on both budgets. Six coarse
  // steps stopped at 6.5 m, losing the crest and tall arches on Low.
  // After n increments, tₙ = aⁿ t₀ + b(aⁿ−1)/(a−1) for t ← a t + b. The last
  // samples land at 15.44 and 16.51 m. Four bisections narrow those last intervals
  // to 56 and 44 cm respectively.
  let steps = select(7, 10, g.post.w > 0.);
  for (var j = 0; j < steps; j++) {
    let q = origin + direction * travel;
    let clip = g.vp * vec4f(q, 1.);
    if (clip.w < .07 || clip.z > clip.w || any(abs(clip.xy) > vec2f(clip.w))) {
      break;
    }
    let uv = .5 + clip.xy / clip.w * vec2f(.5, -.5);
    if (readDepth(uv) < clip.z / clip.w) {
      var far = travel;
      for (var step = 0; step < 4; step++) {
        let t = .5 * (near + far);
        let p = origin + direction * t;
        let lookup = project(p);
        let delta = point(lookup, readDepth(lookup)) - g.eye.xyz;
        if (dot(delta, delta) < dot(p - g.eye.xyz, p - g.eye.xyz)) {
          far = t;
        } else {
          near = t;
        }
      }
      let hit = origin + direction * far;
      let s = project(hit);
      let surface = point(s, readDepth(s));
      let edge = min(s, 1. - s);
      let accept = select(origin.y - surface.y, surface.y - origin.y, above);
      let trust =
        smoothstep(.0, .07, min(edge.x, edge.y))
          * smoothstep(-.05, .06, accept)
          * (1. - smoothstep(.14, .58, distance(hit, surface) / (.6 + far)));
      let color = textureSampleLevel(opaque, linear, s, 0.).rgb;
      if (above) {
        return mix(fallback, color, trust);
      }
      let absorption = vec3f(1.52, .58, .43) * g.tint.w / max(.045, g.surface.y);
      if (stainedPool()) {
        return
          mix(
            fallback,
            color * mix(vec3f(1.), stainClear(far), g.stainForm.w),
            trust * exp(-far * absorption),
          );
      }
      return mix(fallback, color, trust * exp(-far * absorption));
    }
    near = travel;
    travel = travel * select(2.36, 1.73, g.post.w > 0.) + .047;
  }
  return fallback;
}

fn belowSurface(v: Pool, n: vec3f, view: vec3f, pixel: f32) -> ZonePixel {
  let p = v.world;
  let incident = -view;
  let normal = normalize(mix(v.normal, n, .76));
  // The facet must face into the arriving ray even at a grazing crest.
  let cosine = sat(dot(incident, normal));
  let optical = internalInterface(cosine, g.fluid.w);
  let reflected = reflect(incident, -normal);
  let pigment = poolPigment(pouredTint());
  let bed = (.23 * poolTint(pigment) + poolTint(vec3f(.014, .051, .048))) * (.34 + .66 * g.droplet.w);
  let bounced = interfaceScene(p, reflected, false, bed);
  var color = bounced;
  if (optical.x < 1.) {
    // Scaling the whole ray gets the tangential component right. Remove the scaled
    // normal component and put back the transmitted cosine to restore unit length.
    let exit = incident * g.fluid.w + normal * (optical.y - g.fluid.w * cosine);
    let outside = interfaceScene(p, exit, true, sky(exit));
    color = mix(outside, bounced, optical.x);
  }
  let coverage = sat(max(v.foam.x * .83, v.roller.x * .91) * g.fx.y);
  let cell = ripples(p.xz * 31. + p.y * 6. - v.foamVelocity * .34);
  let bubbles = smoothstep(.17, .86, coverage + (.2 * cell - .08) * (1. - smoothstep(.013, .082, pixel)));
  let cold = g.ice.x * (1. - .48 * g.ice.w);
  var scatter = vec3f(.76, .9, .93) * (.14 + .42 * g.droplet.w);
  if (stained()) {
    scatter *= stainFoam(.6);
  }
  let rim = pow(1. - cosine, 3.);
  color = mix(color, scatter * (.82 + .35 * cell), sat(bubbles + cold));
  color = mix(color, bed * 1.82, sat(.12 * rim + .61 * (1. - openWater()) * (1. - g.ice.x)));
  return gradeSample(vec4f(color, 1. + .25 * bubbles), Z_POOL, p.y, 1., length(v.foamVelocity), v.pos.xy);
}

// One instance is one palm: a trunk, then every frond as a midrib and
// separate leaflets. Keep the counts in step with props.ts.
struct Palm {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) uv: vec3f, // across, along the trunk or leaflet, height of the trunk or place on the frond
  @location(3) @interpolate(flat) leaf: vec3f, // age, dice, 0 trunk 1 midrib 2 leaflet
}

fn palmHeight(tree: u32) -> f32 {
  return (2.8 + 1.7 * hash(13.71 * f32(tree) + .7)) * g.wild.y;
}

fn palmGust(tree: u32) -> f32 {
  let time = g.eye.w * g.frond.w;
  return
    (sin(time * 1.85 + 13.71 * f32(tree) + .7) + .47 * sin(4.3 * time + g.roots[tree].z))
      * g.forest.w
      * g.frond.z;
}

// Palm roots draw their own trunk over this one. See trunkPoint.
fn palmAxis(tree: u32, t: f32) -> vec3f {
  let root = g.roots[tree];
  let h = palmHeight(tree);
  let p =
    root.xyz + vec3f(
      -root.w * h * g.wild.z * (t - .65 * g.trunk.z * t * (1. - t)) + .07 * palmGust(tree) * t * t,
      h * t,
      .31 * sin(4. * t + 13.71 * f32(tree) + .7) * t,
    );
  return p + fanVelocity(p) * .0106 * t;
}

fn palmRadius(t: f32) -> f32 {
  return g.trunk.x * (.146 * (1. - g.trunk.y * t) + .084 * exp(-12. * t));
}

fn palmTrunk(id: u32, tree: u32) -> Palm {
  let uv = (vec2f(f32(id / 6u % 12u), f32(id / 72u)) + corner(id)) / vec2f(12., 16.);
  let t = pow(uv.y, 1.6);
  let ring = vec3f(cos(2. * PI * uv.x), 0., sin(2. * PI * uv.x));
  // The last ring closes the top.
  let p = palmAxis(tree, t) + ring * palmRadius(t) * step(uv.y, .99);
  return Palm(vec4f(0.), p, ring, vec3f(uv.x, t, palmHeight(tree)), vec3f(0.));
}

fn palmFrond(id: u32, tree: u32, stem: f32) -> Palm {
  let age = stem / g.crown.x;
  let time = g.eye.w * g.frond.w;
  let sway = g.forest.w * g.frond.z;
  let gust = palmGust(tree);
  let angle = 13.71 * f32(tree) + .7 + stem * 2.39996 + g.leafColor.w;
  let dice = hash(angle);
  let axis = vec3f(cos(angle), 0., sin(angle));
  let side = vec3f(-axis.z, 0., axis.x);
  let reach = g.crown.y * g.wild.y * (1.18 + .43 * dice + .83 * age);
  // Older fronds leave the trunk below the young ones.
  let foot = 1. - .05 * age;
  let origin = palmAxis(tree, foot) + axis * .6 * palmRadius(foot);
  let rise = axis * reach + vec3f(0., g.wild.y * (1.95 - .67 * age), 0.);
  let fall =
    vec3f(
      .14 * gust,
      .1 * sin(angle + time * 3.) * sway - g.wild.y * g.crown.w * (.96 + 1.48 * age),
      .084 * gust,
    ) + side * reach * .3 * (fract(dice * 7.) - .5);
  let q = corner(id);
  let rib = id < 144u;
  let leaflet = (id - 144u) / 12u;
  let hand = select(-1., 1., (leaflet & 1u) == 1u);
  // Leaflets stand a little out of step on the two sides of the rib.
  let x = select((f32(leaflet / 2u) + .5 + .2 * hand) / g.frond.y, (f32(id / 18u) + q.y) / 8., rib);
  let t = select(.13 + .87 * x, x, rib);
  let run = rise + 2. * t * fall;
  let T = normalize(run);
  let S = normalize(side - T * dot(side, T));
  let U = cross(S, T);
  let center = origin + t * (rise + t * fall);
  let px = 2. * clip(center).w / (length(vec3f(g.vp[0].y, g.vp[1].y, g.vp[2].y)) * g.screen.y);
  let drift = fanVelocity(center) * .028 * t;
  if (rib) {
    // The stalk clasps the trunk and narrows into the midrib.
    let turn = 2. * PI * (f32(id / 6u % 3u) + q.x) / 3.;
    let e = S * cos(turn) - U * sin(turn);
    let wide = max(.6 * px, mix(.013, .75 * palmRadius(1.), exp(-22. * t)) * (1. - .7 * t));
    return Palm(vec4f(0.), center + drift + e * wide, e, vec3f(q.x, t, t), vec3f(age, dice, 1.));
  }
  let pick = hash(angle * 5. + f32(leaflet));
  let s = (f32(id / 6u % 2u) + q.y) / 2.;
  // Drawn looks ink every gap they find, so there a frond stays nearly whole.
  let drawn = g.style.x == 8. || (g.style.x >= CARTOON && g.style.x <= ANIME);
  let split = min(g.frond.x, select(1., .25, drawn));
  // Wide open near the stalk, swept forward at the tip. The youngest frond
  // is still folded, young ones hold their leaflets up, old ones let them hang.
  let open = mix(1.3, .4, x) * mix(.3, 1., smoothstep(.05, .35, age));
  let lift = mix(.5, -.15, age) + .5 * split * (pick - .5);
  let long = g.crown.z * (.46 + .2 * age) * sin(PI * mix(.16, .92, sqrt(x)));
  let d = (T * cos(open) + (S * hand * cos(lift) + U * sin(lift)) * sin(open)) * long;
  let sag = long * ((.12 + .5 * age) * g.crown.w + .09 * sway * sin(5.1 * time + 9. * x + 4. * angle + hand));
  let run2 = d - vec3f(0., 2. * sag * s, 0.);
  // At zero split the leaflets join side by side into one smooth blade.
  let W0 = normalize(run - run2 * dot(run, run2) / dot(run2, run2) * split);
  let N0 = normalize(cross(run2, W0)) * hand;
  let tilt = split * (.15 + .35 * pick);
  let W = W0 * cos(tilt) - N0 * sin(tilt);
  // Tips fan apart. A split frond may show that, a whole one may not.
  let pitch = (.87 * length(run) * mix(1., sin(open), split) + 2. * (1. - split) * s * long) / g.frond.y;
  let blade = min(.58 * pitch / (1. + .25 * select(g.frond.x, 0., drawn)), .12 * long / max(split, .01));
  let wide = (1. - split * s * s) * max(.5 * px, blade);
  let p = center + drift + d * s - vec3f(0., sag * s * s, 0.) + W * wide * (2. * q.x - 1.);
  return Palm(vec4f(0.), p, N0 * cos(tilt) + W0 * sin(tilt), vec3f(q.x, s, t), vec3f(age, pick, 2.));
}

fn palmPoint(id: u32, tree: u32) -> Palm {
  var v: Palm;
  if (id < 1152u) {
    v = palmTrunk(id, tree);
  } else {
    let each = 144u + 24u * u32(g.frond.y);
    v = palmFrond((id - 1152u) % each, tree, f32((id - 1152u) / each + 1u));
  }
  let root = g.roots[tree].xyz;
  v.p = warp(root + (v.p - root) * plantProgress(root, 13.71 * f32(tree) + .7));
  return v;
}

@vertex
fn palmVS(@builtin(vertex_index) id: u32, @builtin(instance_index) tree: u32) -> Palm {
  var v = palmPoint(id, tree);
  v.pos = clip(v.p);
  return v;
}

@fragment
fn palmFS(v: Palm) -> ZonePixel {
  let view = normalize(scenePoint(g.eye.xyz) - v.p);
  var n = normalize(v.n);
  let s = v.uv.y;
  let t = v.uv.z;
  let dice = v.leaf.y;
  let trunk = v.leaf.z == 0.;
  let leaflet = v.leaf.z == 2.;
  var albedo: vec3f;
  var open = 1.;
  // Noise on the ring's own circle has no seam.
  let phase = s * t * 8.5 + .35 * noise(v.n.xz * 1.6 + vec2f(9. * t, s * 31.));
  let pitch = fwidth(phase) * g.sampling.x;
  if (trunk) {
    // Leaf scars: a proud lower edge over a dark groove, then worn wood.
    let ring = fract(phase);
    let clear = g.trunk.w * (1. - smoothstep(.2, .7, pitch));
    let groove = exp(-9. * ring);
    n = normalize(n + vec3f(0., clear * (.8 * groove - .5 * ring), 0.));
    let grain = noise(v.n.xz * 5. + vec2f(9. * t, s * 19.));
    albedo = vec3f(.38, .245, .125) * (.7 + .6 * grain) * (1. + clear * (.35 * (1. - ring) - .85 * groove));
    albedo = mix(albedo, vec3f(.12, .075, .03), smoothstep(.93, 1., s));
    open = mix(.35, 1., smoothstep(0., .12, s)) * mix(1., .45, smoothstep(.9, 1., s));
  } else {
    n = select(-n, n, dot(n, view) > 0.);
    let tone = sat(.12 + .3 * sqrt(t) + .3 * dice + .25 * (1. - v.leaf.x) + .12 * s);
    albedo = mix(vec3f(.016, .094, .008), vec3f(.18, .37, .026), tone);
    if (!leaflet) {
      albedo = mix(albedo, vec3f(.36, .4, .1), .7);
    }
    let tint = g.leafColor.x;
    albedo *= vec3f(1. - .63 * tint, 1., max(.1, 1. + 1.69 * tint));
    let dry =
      smoothstep(1.07 - g.leafColor.y * .91, 1.18 - g.leafColor.y * .63, t + .1 * s + .12 * (dice - .5));
    albedo = mix(albedo, vec3f(.38, .174, .023) * (.5 + .6 * dice), dry);
    // Little light reaches the heart of the crown.
    open = mix(.5, 1., smoothstep(0., .4, t));
  }
  let light = shadow(v.p + n * .02) * open;
  var lit =
    albedo * (skyTint() * (.24 + .16 * n.y) * open + lightColor()
      * light
      * .34
      * sat(dot(g.sun.xyz, n))) + lightColor() * light * ggx(n, view, select(.42, .8, trunk), .036);
  // Sunlit ground throws some warm light back on the shaded side of a trunk.
  if (trunk) {
    lit += albedo * lightColor() * .07 * open * (.5 + .5 * dot(n, g.sun.xyz));
  }
  if (leaflet) {
    lit +=
      albedo * lightColor() * (light * leafGlint(n, view) + .22 * g.leafColor.z * sat(dot(-n, g.sun.xyz)));
  }
  if (g.neonPalm.x > 0.) {
    // Leaflet tips together draw the edge of the frond.
    let width = g.neonPalm.w;
    let bark =
      sat(1.4 - 3.9 * abs(dot(n, view)) / width) + .32 * g.neonPalm.z * wireStroke(phase, pitch, .5 * width);
    let line =
      select(
        select(.7, .5 * s * s + .48 * g.neonPalm.z * (1. - abs(2. * v.uv.x - 1.)), leaflet),
        bark,
        trunk,
      );
    let ink = mix(phosphor(g.neonPalm.y), phosphor(g.neonHue.y), select(0., .5 * s * s, leaflet));
    lit = luminous(lit, ink, .62 * sat(line), g.neonPalm.x);
  }
  return
    gradeSample(
      vec4f(
        atmospheric(
          v.p,
          gradeTarget(lit, g.plantGrade)
            + rig(v.p, n, view, albedo, .42)
            + fireLight(v.p, n, view, albedo, .42),
        ),
        select(35., 34., trunk),
      ),
      Z_PLANTS,
      v.p.y,
      gradeRain(v.p.y),
      0.,
      v.pos.xy,
    );
}

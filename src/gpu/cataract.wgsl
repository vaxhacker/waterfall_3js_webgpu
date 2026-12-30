// The off-camera image is a filtered radiance capture. Its alpha holds
// inverse distance. Follow the smooth lip first, then distort the reflected
// ray along moving filaments. Air pockets broaden and finally erase it.
@group(1) @binding(1) var sheetWorld: texture_cube<f32>;

fn sheetReflection(
  p: vec3f,
  skyRay: vec3f,
  wrinkle: vec3f,
  rough: f32,
  foam: f32,
  footprint: f32,
  fallback: vec3f,
) -> vec3f {
  if (g.sheetMirror.w <= 0. || g.detail.z > 0.) {
    return fallback;
  }
  let scatter = sat(foam * g.sheetFinish.z);
  let weight = g.sheetMirror.w * (1. - scatter) * (1. - .76 * scatter);
  if (weight < .0005) {
    return fallback;
  }
  let bend = (g.sheetFinish.y - 1.) * (1. - smoothstep(.06, .58, footprint));
  let direction = normalize(skyRay + bend * wrinkle);
  let blur = sat(rough + .58 * g.sheetFinish.x + .4 * scatter);
  let cone = min(.23, .063 * footprint + .021 * scatter);
  let local = reflectedScene(sheetWorld, p - g.sheetMirror.xyz, direction, blur, cone);
  return mix(fallback, local * g.sheetFinish.w, weight);
}

// Coherent moving folds in a normalized falling coordinate. The normal
// acceleration stretches them into long streaks near the bottom. Displace
// before space warping so the reflected sheet follows the original.
fn currentFold(u: f32, t: f32, progress: Fallen, layer: f32, seed: f32) -> vec3f {
  let xy =
    layerScaled(
      FallCells((u + seed) * 4.13, clockLater(clockPaced(progress, 5.36), layer * 1.76)),
      1. / g.breakupFlow.w,
      MESH_FOLDS,
    );
  let bulge = fallNoise(fallMoved(xy, vec2f(0., 1.73))) - .5;
  let trough = noise(vec2f(clockCells(xy.y, 1.24, 2.4 * bulge), xy.x * 2.79 + 2.4 * bulge)) - .5;
  let roll = sin(clockAngle(xy.y, 1.3, 6.28 * (xy.x * .29 + bulge * .28))) * .43;
  let toe = smoothstep(.25, .95, t);
  let choppy = (g.breakup.y * bulge + g.breakupFlow.x * roll * .47) * toe;
  let edge = (.7 + 1.81 * abs(u)) * trough * toe * g.breakup.z;
  let brink = g.brinkLight.x * (1. - smoothstep(.08, .36, t));
  let up = mix(.18 * trough, .41 * bulge, .42);
  return
    vec3f(
      .18 * choppy + .21 * edge,
      up * brink + .16 * choppy,
      .37 * choppy + .27 * edge + .21 * brink * trough,
    );
}

// Snell refraction of the image behind the clear head. Distance through
// the sheet is bounded near grazing angles, then Beer attenuation takes
// over. Fade near the viewport edges where the off-screen scene is unknown.
fn transmittedSheet(p: vec3f, v: vec3f, n: vec3f, thickness: f32, fallback: vec3f, pigment: vec3f) -> vec3f {
  if (g.brinkLight.z <= 0. || g.detail.z > 0.) {
    return fallback;
  }
  let rayIn = refract(-v, select(n, -n, dot(n, v) < 0.), 1. / max(1.001, g.fluid.w));
  let distance = thickness / max(.26, abs(dot(n, rayIn)));
  var screen = project(p + rayIn * distance * g.brinkLight.z);
  // Continue through the back face of a locally parallel sheet. Reject
  // displaced rays that would pick up a foreground rock. The probe retains
  // nearby scenery when the refracted ray leaves the solid camera.
  var outside = fallback;
  if (g.fx.w >= 2.) {
    let at = p + rayIn * distance * g.brinkLight.z;
    let size = vec2f(textureDimensions(solidDepth));
    let away = refract(rayIn, select(n, -n, dot(n, v) < 0.), g.fluid.w);
    if (dot(away, away) > .5) {
      for (var i = 0; i < select(2, 4, g.fx.w >= 3.); i++) {
        if (any(abs(screen - .5) >= vec2f(.499))) {
          break;
        }
        let z = textureLoad(solidDepth, vec2i(screen * size), 0);
        let h = g.inv * vec4f(screen * vec2f(2., -2.) + vec2f(-1., 1.), z, 1.);
        if (z >= 1. || abs(h.w) < .00001) {
          break;
        }
        let travel = dot(h.xyz / h.w - at, away);
        if (travel < 0.) {
          screen = project(p);
          break;
        }
        let path = at + min(16., travel) * away;
        screen = project(path);
      }
      if (g.sheetMirror.w > 0. && any(abs(screen - .5) > vec2f(.47))) {
        outside = reflectedScene(sheetWorld, at - g.sheetMirror.xyz, away, .08, .01);
      }
    }
  }
  let edge = min(screen, 1. - screen);
  let inside = smoothstep(.001, .029, min(edge.x, edge.y));
  let bg = textureSampleLevel(backdrop, linear, clamp(screen, vec2f(.001), vec2f(.999)), 0.).rgb;
  let absorption = exp(-distance * g.tint.w * max(vec3f(.02), 1.06 - pigment));
  return mix(outside, bg * absorption + pigment * (1. - absorption), inside);
}

// Liquid distance in metres and the fraction of background surviving
// bubble scattering. The surface film contributes even on a short chord.
// Extinction per metre is calibrated to the rendered sheet. Hand the
// clear path to the plume when the impact fan opens.
fn corePath(down: f32, chord: f32, voids: f32, air: f32, entrained: f32, lane: f32) -> vec2f {
  let distance = chord * (1. - .55 * voids);
  let extinction = 1.06 * air + 2.38 * entrained + 13.7 * voids;
  let gas = (.26 * air + chord * extinction) * (.17 + 1.91 * lane);
  return vec2f(distance, exp(-gas) * (1. - smoothstep(.73, .93, down)));
}

// Air rolls through a continuous sheet once it leaves the sill. Let
// deliberate gaps and the landing keep their own lighting.
fn crestRoll(age: f32, gap: f32, spread: f32) -> f32 {
  let run = smoothstep(.008, .147, age) * (1. - smoothstep(.59, .87, age));
  return run * (1. - smoothstep(.1, .2, gap)) * smoothstep(0., .016, spread);
}

struct Cataract {
  color: vec3f,
  coverage: f32,
  white: f32,
}

fn cataract(
  v: Ribbon,
  view: vec3f,
  old: vec3f,
  uv: vec2f,
  footprint: f32,
  visibility: f32,
  scattered: f32,
  clump: f32,
  air: f32,
  entrained: f32,
  section: vec2f,
  faceNormal: vec3f,
  speed: f32,
  thickness: f32,
  discharge: f32,
  pigment: vec3f,
) -> Cataract {
  let down = v.coords.z;
  let upper = 1. - smoothstep(.01, .64, down);
  let falling = smoothstep(.24, .93, down);
  let spray = g.cascade.w * min(1.3, g.fallMotion.y) * (1. - g.ice.x);
  let face = uv * vec2f(.51, 3.84) / g.breakupFlow.w;
  let turbulence = flowNoise(carried(face + vec2f(clump, 2.31 * clump), FACE)) - .5;
  let twist = g.breakupFlow.x * turbulence * (.34 + 1.73 * down);
  let pocket = flowNoise(carried(face * vec2f(.86, 1.54) + vec2f(twist, twist * .57), POCKETS));
  let filament =
    thread(carried((face + vec2f(twist, pocket * .33)) * vec2f(11.36, 2.41), FILAMENTS), footprint * 4.83);
  let granules = thread(carried((face + pocket * .53) * vec2f(26., 12.), GRANULES), footprint * 14.);
  let bulge = .52 * pocket + .28 * filament + .2 * clump;
  let flume = (bulge - .5) * g.breakup.y;
  let profile = (.43 - filament) * g.breakup.w + .36 * flume;
  // A rippling, cylindrical face follows the bend of the ballistic arc.
  let side = (filament - .5) * .67 + (clump - .5) * .51 + twist * .47;
  let normal =
    normalize(vec3f(side, .16 + upper * upper + .28 * turbulence, .39 + down + .24 * upper * bulge));
  // A low-frequency normal from the projected geometry rotates around a
  // curved or twisted brink. Fade tiny unresolved lobes into roughness.
  let geom = faceNormal * inverseSqrt(max(1e-16, dot(faceNormal, faceNormal)));
  let facet = select(-geom, geom, dot(geom, normal) > 0.);
  let mip = smoothstep(.045, .54, footprint);
  let n =
    normalize(
      normal
        + facet * g.jetEdge.w * (.36 + .63 * upper)
        + vec3f(granules - .5, .23 * (filament - .5), 0.) * .43 * (1. - mip),
    );
  let f0 = pow((g.fluid.w - 1.) / (g.fluid.w + 1.), 2.);
  let fres = schlick(f0, sat(abs(dot(n, view))));
  let glint = ggx(n, view, .089 + .21 * entrained + .12 * mip, f0) * lightColor() * visibility;
  let ray = reflect(-view, n);
  let roughness = .092 + .27 * entrained;
  let wrinkle = vec3f(side, .2 * (filament - .5), .17 * turbulence) * (.78 + .16 * falling);
  let bubbles = sat((.7 * air + .49 * entrained + .3 * section.y) * (.34 + .66 * falling));
  var reflected =
    sheetReflection(v.world, ray, wrinkle, roughness, bubbles, footprint, environment(ray, roughness));
  if (g.sheetMirror.w > 0. && g.detail.z == 0.) {
    let rimLight = fixtureReflection(v.world, ray, roughness + .23 * g.sheetFinish.x);
    reflected += rimLight * g.sheetMirror.w * (1. - bubbles * g.sheetFinish.z);
  }
  let film = max(.17, 1.26 + 1.18 * flume - down * .96);
  let core = min(.68, section.x) * (.39 + .67 * bulge);
  let nominal = mix(g.breakup.x * film, core * g.breakup.x / .118, g.jetSection.w);
  // A resolved main jet has two interfaces. Its optical depth follows
  // their separation, discounting part of the expanded bubble envelope.
  // Small discharges and films on the rocks retain the thin-film model.
  let volume = smoothstep(2., 6., discharge) * smoothstep(.03, .22, thickness);
  let bulk = volume * openWater() * sat(1.6 * g.jetSection.w) * (1. - clearJetAt(down));
  let resolved = select(0., bulk, v.source.x < .5 && g.reveal.x != 1.);
  let chord = sectionChord(v.coords.x) * thickness * sqrt(g.breakup.x / .118);
  // Coarse pockets are carried into the impact fan. Smaller folds shear
  // along the lane clock, so the same roll acquires fine white threads.
  let phase = releaseLane(v.coords.y);
  let ridge = waterRidge(v.source.y, phase);
  var run = .5;
  if (resolved > 0.) {
    let size = max(.62, sqrt(g.breakupFlow.w));
    let comb = vec2f(v.source.y * 14.6 * g.striae.x, phase * 3.18) / size;
    let curl = vec2f(.72 * ridge.y + .39 * twist + .11 * clump, .41 * ridge.x + .13 * pocket);
    run = thread(carried(comb + curl, COMB), footprint * 3.1 / size);
  }
  let pockets = .55 * (v.tongue - .5) + .32 * ridge.x + .71 * (run - .5) + .13 * (filament - .5);
  let lane = smoothstep(-.24, .24, pockets * g.entrain.y * (1. - .78 * mip));
  let optics = corePath(down, chord * (.89 + .28 * bulge), section.y, air, entrained, lane);
  // Only the two faces of the water volume enclose this full path.
  let sheet = select(0., resolved, v.layer < .5);
  let d = mix(nominal, optics.x, sheet);
  let base = mix(pigment * skyTint() * .28, old, .49);
  var color = old;
  let clearFilm = upper * g.brinkLight.y * (1.04 - air * .75);
  let strength = sat(mix(clearFilm, g.brinkLight.y * optics.y, sheet));
  if (upper > .001 || (sheet > 0. && strength > .005)) {
    let clear = transmittedSheet(v.world, view, n, d, base, pigment);
    color = mix(color, mix(clear, reflected, fres), strength);
  }
  // Expose only clear paths through the sheet. The reflection and
  // aerated filaments still belong to this water, even at full reveal.
  if (g.reveal.x == 1.) {
    let w = zoneStrength(Z_SHEET, v.world.y, 1., speed) * (1. - .87 * air);
    if (w > 0.) {
      let normal = select(n, -n, dot(n, view) < 0.);
      let inRay = refract(-view, normal, 1. / max(1.001, g.fluid.w));
      let span = d / max(.26, abs(dot(normal, inRay)));
      let hit = project(v.world + inRay * span);
      let clear = partnerLight(windowUV(v.pos.xy), hit);
      let body = exp(-span * g.revealOptics.x * g.tint.w * max(vec3f(.02), 1.06 - pigment));
      color = mix(color, mix(mix(pigment, clear, body), reflected, fres), w);
    }
  }
  color += g.brinkLight.w * (.65 * min(glint, vec3f(1.18)) + .4 * fres * reflected) * (.22 + upper * .78);
  let path = smoothstep(.19, .79, bulge);
  let airLight = lightColor() * pow(sat(dot(-view, g.sun.xyz)), 6.) * visibility;
  let rim = g.breakupFlow.z * (.08 + down * .15) * path * (1. - air * .77);
  color += rim * (airLight + .34 * skyTint()) * g.whitewater.x;
  let fold =
    clamp(
      1. + (1.68 * flume - .72 * profile + .41 * g.breakup.w * (granules - .5)) * (.51 + falling),
      .28,
      1.61,
    );
  let hollow = g.breakupFlow.y * (1. - smoothstep(.19, .51, pocket)) * .63;
  color *= max(.18, fold * (1. - hollow));
  // Transport the pale air cells in the same material coordinates as
  // the underlying strands. Their optical coverage is a volume estimate.
  let cells =
    thread(carried(face * vec2f(18.5, 9.7) + vec2f(3.4 * twist, 4.6 * pocket), AIR_CELLS), footprint * 7.);
  let silver = smoothstep(.32, .78, cells + .24 * (filament - .5));
  let cloud = section.y * g.jetAir.y * (.24 + .72 * falling) * (1. - .6 * mip);
  color *= max(.31, 1. + (silver - .46) * .91 * cloud);
  let fringe = smoothstep(.27, .49, abs(v.coords.x));
  let escape = sat((.29 + fringe) * section.y * 1.89);
  let sheen = .55 * escape + .39 * smoothstep(.35, .8, filament);
  color +=
    g.jetAir.x
      * sheen
      * visibility
      * (.12 + .88 * entrained)
      * (airLight * .119 + skyTint() * .125)
      * (.5 + silver);
  // Multiscattering in an aerated film. The optical path shortens at the
  // tips and near the edges. Keep the thin paths bright in transmission
  // and let diffuse skylight fill thick troughs without erasing the crest.
  let density = g.scatterBody.x * sat(.16 + entrained * .58 + section.y * 1.24);
  let shear = vec2f(twist, pocket + .43 * turbulence);
  let packetUV = (face + shear) * vec2f(2.9, 2.13) / g.scatterBody.y;
  let eddy =
    thread(carried(packetUV + vec2f(.48 * filament, .3 * clump), EDDIES), footprint * 1.9 / g.scatterBody.y);
  let billow = smoothstep(.18, .81, .59 * eddy + .21 * filament + .20 * bulge);
  let cosine = max(.36, abs(dot(n, view)));
  let depth = clamp(d * (.65 + .73 * pocket) * (1. - .64 * fringe) / cosine, .001, .92);
  let start = smoothstep(.025, .48, down + .1 * (bulge - .5));
  // Air-rich lanes scatter light sooner. Adjacent clear lanes retain
  // the colour of the transmitting core through the steeper descent.
  let body = resolved * (lane - .5) * sat(g.whitewater.z * g.fx.y);
  let tau =
    depth
      * density
      * (1.36 + 6.82 * section.y + 4.1 * entrained)
      * (.56 + .8 * billow)
      * start
      * g.whitewater.y
      * (1. + 1.57 * body);
  let opaque = 1. - exp(-tau);
  let absorption = exp(-depth * g.tint.w * max(vec3f(.04), 1.14 - pigment));
  let albedo =
    mix(
      pigment,
      vec3f(.91, .98, 1.),
      sat(.09 + (.06 + .46 * air + .93 * entrained + .56 * body) * g.whitewater.z),
    );
  let occluded =
    .49 + .27 * billow + .19 * bulge + .13 * sat(dot(n, g.sun.xyz)) + (.19 + .32 * falling) * body;
  let diffuse =
    albedo * (skyTint() * (.72 + .12 * silver) + scattered * lightColor() * (.021 + .073 * billow));
  // Sum escape at successive scattering orders. Each encounter can
  // escape the sheet, be absorbed by its pigment, or scatter again.
  // The coefficients sum to at most one even in opaque white water.
  let retained = opaque * sat(.14 + .55 * entrained + .24 * air);
  let exitFraction = 1. - retained;
  var energy = diffuse * occluded;
  var multiple = vec3f(0.);
  for (var order = 0; order < 4; order++) {
    multiple += exitFraction * energy;
    energy *= retained * albedo * absorption;
    // The directional lobe loses contrast at each collision.
    energy = mix(energy, vec3f(dot(energy, vec3f(.213, .715, .072))), .18);
  }
  let radiant = (multiple + energy) * mix(vec3f(1.), absorption, .39);
  let fill = (1. - .48 * mip) * .72;
  color = mix(color, radiant, opaque * fill);
  // The longest air seams descend with the moving material coordinate.
  // Split the foot into uneven lobes before it disappears into the pool.
  let seam = smoothstep(.58, .96, down + .173 * (billow - .5) + .17 * (eddy - .5) + .16 * body);
  let veil = sat(g.bubbleSkin.y * g.bubbleSkin.x * openWater() * g.bubbleFeed.x * g.fx.y);
  let pearl = smoothstep(.26, .83, .41 * pocket + .34 * filament + .26 * eddy + .073 * granules);
  let rimFoam = .12 + .66 * pearl + .22 * billow;
  let froth =
    (skyTint() * (.56 + .27 * silver) + scattered * .063 * lightColor())
      * (.41 + .58 * rimFoam + .13 * entrained)
      * g.bubbleLight.z;
  color = mix(color, froth, veil * seam * rimFoam * (1. - .51 * mip));
  // The resolved core reuses the filtered thread that placed the air.
  // Crossfade the two samples only where the volume becomes a thin film.
  // Blending UVs here would make a pulse slide sideways across the jet.
  let needleUV = carried((face + vec2f(twist * .43 + .11 * eddy, .18 * pocket)) * vec2f(28.6, 1.38), NEEDLES);
  var micro = run;
  if (resolved < 1.) {
    micro = mix(thread(needleUV, footprint * 9.23), run, resolved);
  }
  let boundary = smoothstep(.55, .93, micro) * (.23 + .77 * silver);
  let threadsLight = g.scatterBody.z * start * (.32 + .68 * billow) * (1. - mip) * boundary;
  let diffuseEdge = .044 * lightColor() * scattered + .46 * skyTint();
  color += threadsLight * diffuseEdge * (.47 + entrained) * g.whitewater.x;
  let through = sat(dot(-view, g.sun.xyz));
  let direct = scattered * (.041 * pow(through, 2.) + .59 * pow(through, 11.));
  let thin = (.19 + .72 * fringe + .26 * escape + .26 * (1. - billow)) * exp(-2.74 * depth);
  color += g.scatterBody.w * direct * thin * (.4 + .6 * silver) * absorption * lightColor() * g.whitewater.x;
  // A crest carries thicker aerated water, while the hollow alongside
  // it retains the colour of the clear core. Let the sun pick out the
  // rolled face on the side facing the light.
  let roll = sat(g.breakup.y * spray * (.73 + .27 * section.y));
  let weight = roll * start * (1. - smoothstep(.86, 1., down));
  let relief = .98 * ridge.x + .31 * ridge.z + .32 * (filament - .5) + .26 * (clump - .5);
  let recess = g.breakupFlow.y * (1. - smoothstep(-.44, .04, relief));
  let edgeLight = smoothstep(.04, .42, relief) * (.79 + .38 * scattered + .47 * g.sun.x * ridge.y);
  let veilShade = mix(vec3f(1.), hollowTint(vec3f(.25, .46, .52)), sat(.78 * recess));
  color *= mix(vec3f(1.), veilShade * (.93 + .47 * edgeLight + .36 * ridge.z), weight);
  color +=
    weight
      * edgeLight
      * g.jetAir.y
      * (.22 + .76 * silver)
      * (.27 * skyTint() + scattered * .04 * lightColor());
  // On the near side of a roll, fine entrained air rides just under
  // the clear film. Integrate it out as the strands approach pixel size.
  let detail = 1. - smoothstep(.036, .15, footprint);
  var beads = vec2f(.5);
  if (detail > 0.) {
    let track = vec2f(v.source.y, phase) * vec2f(42. * g.striae.x, 61.);
    let trace = track + vec2f(1.94 * ridge.y + .58 * turbulence, 1.71 * ridge.z + .87 * pocket);
    let bead = textureSampleLevel(grain, linear, carried(trace, BEADING) / 512., 0.).rg;
    let braid =
      textureSampleLevel(
        grain,
        linear,
        carried(trace * vec2f(2.28, 3.14) + bead * 1.46, BRAIDS) / 512.,
        0.,
      ).rg;
    let filmGrain = mix(bead, braid, .49 * detail);
    beads = filmGrain;
    let wet = detail * sat(g.breakup.w * g.jetAir.y) * (1. - g.ice.x) * (.29 + .71 * start);
    let rimlet = smoothstep(.59, .91, filmGrain.x + .13 * (filament - .5));
    color *= 1. + wet * (.56 * filmGrain.y + .32 * filmGrain.x - .49);
    color +=
      wet
        * rimlet
        * (.71 + .62 * silver)
        * (.64 * skyTint() + scattered * .09 * lightColor())
        * g.whitewater.x;
  }
  // The resolved body already excludes side streams, clear jets, films
  // and the reveal lens. Keep stained water and open columns separate.
  let rollLight = crestRoll(down, g.fallRibbons.y * g.fallShape.x, g.jetSection.z);
  let foamLight = sat(g.whitewater.z * g.fx.y * g.jetAir.x) * (1. - g.realClump.x) * (1. - whiteIce());
  let rolling = select(0., rollLight * resolved * foamLight, !stained() && g.fallSite.y == 0.);
  var white = 0.;
  let airy = whiteLight();
  if (airy > 0.) {
    let behind = transmittedSheet(v.world, view, n, d, base, pigment) * (1. - fres);
    let far = 1. - mip;
    let fine =
      dot(vec3f(pocket, clump, eddy) - .5, vec3f(.9, 1.3, 1.5))
        + far * dot(vec3f(filament, cells, granules) - .5, vec3f(3.7, 3.8, 2.4))
        + 4. * detail * (beads.x + beads.y - 1.);
    let incident = mix(smoothstep(.25, .85, scattered), scattered, .81 * rolling);
    let body =
      whiteWater(
        v,
        behind,
        fres * reflected + min(glint, vec3f(2.)),
        phase,
        ridge.x,
        fine,
        log2(max(.01, realNow.z)),
        1. - .94 * clearJetAt(down),
        incident,
        d,
        rolling,
      );
    color = mix(color, body.color, airy);
    white = body.cover;
  }
  // Let passing air pockets spread diffuse light across the grooves.
  // Use the existing surface clocks and the same grain limits as the jet.
  if (rolling > 0.) {
    let churn = .62 * (pocket - .5) + .58 * ridge.x + .48 * (eddy - .5) + .22 * (granules - .5);
    let lobe = smoothstep(.14, .85, .51 + churn);
    let kept = sat(.31 * g.breakup.y + .25 * g.breakup.w + .27 * g.breakupFlow.y);
    let scatter = max(.075, .39 + kept * (.56 * (lobe - .5) + .28 * (silver - .5) + .13 * (billow - .5)));
    let caught = smoothstep(0., .35, air + entrained + .43 * section.y);
    let litFoam = skyTint() * vec3f(.92, 1., 1.04) + lightColor() * (.026 + .033 * scattered);
    let bounced = mix(litFoam, diffuse, .18);
    color = mix(color, bounced * scatter, .87 * rolling * caught);
  }
  let tear = g.jetEdge.z * (.15 + .85 * escape) * (.36 + .64 * falling) * (1. - .56 * mip);
  let holes = smoothstep(.17, .6, .48 * pocket + .34 * filament + .18 * cells + .02);
  let threads = mix(1., holes, sat(tear * (.3 + fringe + v.layer * .18)));
  let rip = smoothstep(.18, .52, bulge + .35 * (granules - .5));
  let coverage = mix(1., rip, sat((.24 + fringe) * falling * g.breakup.z * spray));
  let lace = sat(g.jetEdge.z * spray) * smoothstep(.15, .71, down) * fringe;
  let broken = smoothstep(-.3, .23, relief + .41 * (cells - .5));
  return Cataract(color, coverage * threads * mix(1., .08 + .92 * broken, lace), white);
}

// Round ribbons contract into separate ligaments. A travelling capillary
// perturbation modulates both the projected radius and the surface slope.
// Filter the silhouette where less than a strand fits inside each pixel.
fn silverSection(across: f32, t: f32, phase: Fallen) -> vec4f {
  let at = clockBetween(phase, clockPaced(beadFlight(min(1., t)), 1.18), smoothstep(.82, 1., t));
  return silverAt(across, t, at);
}

// Begin the flare above the raised collar, so the last curve stays
// visible even when the pool climbs high enough to hide its base.
fn silverFlare(height: f32) -> f32 {
  let rise = g.metalFoot.y * (1. - g.ice.x) * sat(5. * abs(g.cascadePhase.z));
  return 1. - smoothstep(.0, .31 + rise, height);
}

fn silverAt(across: f32, t: f32, at: Fallen) -> vec4f {
  let pull = g.quicksilver.w * sqrt(sat(g.fluid.z / 485.)) * smoothstep(.012, .8, t * g.physics.z);
  let profile = silverWidth(across, at, g.bowTrim.z, g.bowTrim.w, pull);
  let height = g.jetSection.y * (1. - min(t * t, 1.));
  let connect = silverFlare(height);
  let bell = connect * connect * g.metalFoot.x * min(.65, .4 * profile.y + .14) * min(1., pull * 2.);
  return vec4f(profile.x, min(max(1., profile.y), profile.y + bell), profile.zw);
}

fn silverCord(r: Ribbon, phase: Fallen, pixel: f32) -> vec3f {
  let section = silverSection(r.coords.x, r.coords.z, phase);
  let x = section.x;
  let radius = section.y;
  let pull = section.z;
  let pulse = section.w;
  let extent = 1. - smoothstep(radius - .027 - pixel, radius + .027 + pixel, abs(x));
  let exposed = mix(extent, sat(radius), smoothstep(.26, .74, pixel));
  let side = clamp(x / radius, -.995, .995);
  let shoulder = mix(.31 * sin(3.14159 * x), side, sat(1.17 * pull));
  let coarse = 1. - smoothstep(.2, .76, pixel);
  return vec3f(shoulder * coarse, .38 * pull * cos(pulse) * coarse, exposed);
}

fn liquidMetal(
  r: Ribbon,
  cord: vec3f,
  v: vec3f,
  geom: vec3f,
  visibility: f32,
  pixel: f32,
  clump: f32,
  swirl: f32,
) -> vec3f {
  let t = r.coords.z;
  let base = normalize(vec3f(0., 1.3, 7. * t));
  let facet = geom * inverseSqrt(max(1e-16, dot(geom, geom)));
  let strength = mix(.19, .48, smoothstep(.0, .34, pixel));
  let axis = normalize(base + strength * select(-facet, facet, dot(facet, base) > 0.));
  let right = normalize(vec3f(.0001, 0., 0.) + cross(vec3f(0., axis.z, -axis.y), axis));
  let roll = g.bowTrim.w * (1. - .65 * pixel);
  let direction = axis * sqrt(max(.034, 1. - cord.x * cord.x)) + right * (cord.x + roll * (clump - .5));
  let forward = cross(right, axis);
  // Turn the reflection with the flare, relative to the pool's own level.
  let bend = g.metalFoot.x * silverFlare(r.localY - poolStage());
  let n = normalize(direction + forward * (cord.y + .86 * roll * (swirl - .5)) + vec3f(0., 1.25 * bend, 0.));
  let ray = reflect(-v, n);
  let rough = min(.8, g.quicksilver.y + .18 * pixel);
  let radiance = environment(ray, rough);
  var incident = radiance * (.48 + .65 * smoothstep(-.44, .02, ray.y));
  if (g.detail.z <= 0. && g.brinkLight.z > 0.) {
    // The camera image supplies local stone and bank reflections only
    // for rays which actually turn back into the visible landscape.
    let screen = project(r.world + ray * min(2.38, .62 * distance(r.world, g.eye.xyz)));
    let edge = min(screen, 1. - screen);
    let surface = textureSampleLevel(backdrop, linear, clamp(screen, vec2f(.003), vec2f(.997)), 0.).rgb;
    let visible = smoothstep(-.26, .35, dot(ray, -v)) * smoothstep(.0, .076, min(edge.x, edge.y));
    incident = mix(incident, surface, visible * (1. - rough) * .91);
  }
  let rolling = right * (clump - .5) + forward * (swirl - .5);
  incident = sheetReflection(r.world, ray, .67 * rolling, rough, 0., pixel, incident);
  return silverLight(r.world, n, v, rough, incident, visibility);
}

// Subpixel air. The detailed lens below fades as its footprint grows.
// For U uniform on [0,1], E[U^k] = 1/(k+1). Integrate the same radius
// distribution for the mean projected area of a cell. The transition uses
// the area-weighted radius E[r³]/E[r²] so the largest lenses resolve first.
fn airCoverage(pixel: f32, air: f32, bias: f32, fine: f32) -> f32 {
  let a = .22;
  let b = .78;
  let m1 = 1. / (1. + bias);
  let m2 = 1. / (1. + 2. * bias);
  let m3 = 1. / (1. + 3. * bias);
  let area = a * a + 2. * a * b * m1 + b * b * m2;
  let cube = a * a * a + 3. * a * b * (a * m1 + b * m2) + b * b * b * m3;
  let size = pixel * area / (.268 * cube);
  let one = 3.14159265 * .268 * .268 * area * (.86 * air + .04) * min(1., air * 5.5);
  let large = one * smoothstep(.47, 2.3, size);
  let small = one * fine * smoothstep(.47, 2.3, size * 3.43);
  return large + (1. - large) * small;
}

// Gas inside a denser liquid acts as a diverging lens. The critical
// angle separates the central window from a band of total reflection.
// Evaluate its projected shape in the carried, stretching fluid frame.
// The environment is a filtered probe at infinity, not a second scene pass.
fn trappedGas(
  base: vec3f,
  v: vec3f,
  face: vec3f,
  through: vec3f,
  uv: vec2f,
  pixel: f32,
  amount: f32,
) -> vec3f {
  let cell = vec2i(floor(uv)) & vec2i(511);
  let seed = textureLoad(grain, cell, 0);
  let density = hash(f32(cell.x) + 521. * f32(cell.y) + 251.);
  let chance = min(1., g.sugar.y * .86 + .04);
  let gate = smoothstep(1. - chance - .06, 1. - chance + .06, density);
  if (gate < .001) {
    return base;
  }
  let radius = .268 * mix(.22, 1., pow(seed.z, g.syrupCells.y));
  let offset = fract(uv) - .5 - (seed.xy - .5) * (.88 - 2. * radius);
  let r = length(offset);
  let aa = max(.002, pixel * .47);
  if (r > radius + aa) {
    return base;
  }
  let mask = 1. - smoothstep(radius - aa, radius + aa, r);
  let weight =
    sat(amount * gate * mask * min(1., g.sugar.y * 5.5) * (1. - smoothstep(.47, 2.3, pixel / radius)));
  let coord = offset / radius;
  let r2 = dot(coord, coord);
  let mu = sqrt(max(.0001, 1. - r2));
  let tilt = normalize(vec3f(1., .01, 0.) - v * v.x);
  let vertical = cross(v, tilt);
  let n = normalize(mu * v + coord.x * tilt + coord.y * vertical);
  let ray = reflect(-v, n);
  let wander = ray + .39 * face;
  let lod = sat(.059 + .33 * pixel / radius);
  let sky = environment(normalize(wander), lod);
  let crit = radius / g.fluid.w;
  let fir = smoothstep(crit - aa, crit + aa, r);
  let neck = 1. - smoothstep(.0, .034 * radius + aa, abs(r - crit));
  let rim = 1. - smoothstep(.0, .085 * radius + aa, abs(r - .93 * radius));
  let tint = mix(vec3f(1., .71, .22), sqrt(max(vec3f(0.), through)), .64);
  let bounce = sat(dot(g.sun.xyz, ray));
  let glint = pow(bounce, mix(286., 37., lod));
  let band = exp(-29. * pow(abs(dot(ray, vec3f(0., .96, .28)) - .71), 2.));
  let inner = mix(base * (.64 + .27 * mu), through, .31 * sat(.46 + coord.y));
  let side = base * (.15 + .35 * sat(ray.y)) + .047 * tint;
  let luster = sky * (.14 + .87 * fir) + lightColor() * (.9 * glint + .14 * band);
  let lit =
    g.syrupCells.w * (luster * tint + (.19 * neck + .59 * rim) * tint * (.54 + .46 * sat(.5 - coord.y)));
  return mix(base, mix(inner, side, fir) + lit, weight);
}

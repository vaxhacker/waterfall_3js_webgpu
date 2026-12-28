// A shared envelope of aged copper and local stone. Filter the two
// scales of ornament against the pixel footprint in primary and mirror.
fn palaceFinish(p: vec3f, n: vec3f, view: vec3f, finish: i32, wet: f32, px: f32) -> FoundrySurface {
  let fine = 1. - smoothstep(.024, .13, px);
  let q = vec2f(select(p.z, p.x, abs(n.z) > abs(n.x)), p.y) + p.zx * .037;
  let stain = noise(q * 1.39) + .41 * noise(q * vec2f(8.3, 1.3));
  let flecks = noise(q * 43.) - .5;
  let roughness = vec3f(flecks, noise(q * 61.) - .5, noise(q * 37.) - .5);
  let normal = normalize(n + .07 * fine * roughness);
  let gold = vec3f(.91, .48, .113);
  let lamp = vec3f(1., .422, .102) * g.palace.y;
  if (finish == 244) {
    let heat = .58 + .5 * noise(vec2f(floor(p.x * 1.04) + 3.5 * floor(p.z), floor(p.y * .51)));
    let lead = .43 * fine * (1. - smoothstep(.0, .074, abs(fract(p.y * 3.74) - .5)));
    let glass =
      mix(
        lamp,
        vec3f(.23, .76, .89) * g.palace.y,
        smoothstep(.52, 1.28, noise(q * .61) + .5 * noise(q * 4.7)),
      );
    return FoundrySurface(gold * .22, n, .23, .14, glass * heat * (.89 + .18 * stain - lead));
  }
  if (finish == 242 || finish == 246) {
    let rubbed = mix(gold * .39, gold, sat(1.18 * stain + .45 * flecks));
    let sheen = select(.055, .32, finish == 246) + .07 * pow(1. - sat(dot(view, n)), 2.);
    return FoundrySurface(rubbed, normal, .26, .68, rubbed * sheen);
  }
  if (finish == 243) {
    let sheet = vec2f(q.x * 3.8, q.y * 4.3);
    let seam = abs(fract(sheet + vec2f(.5 * floor(sheet.y), 0.)) - .5);
    let lock = smoothstep(.41, .49, max(seam.x, seam.y)) * fine;
    let moss = clamp(1.47 * g.palace.x + .31 * stain - .35, 0., 1.);
    let red = mix(vec3f(.144, .031, .012), vec3f(.38, .14, .045), sat(stain));
    let aged = mix(vec3f(.012, .068, .103), vec3f(.044, .311, .267), sat(stain));
    let panel = mix(red, aged, moss) * (1.03 - .46 * lock + .17 * fine * flecks);
    return FoundrySurface(panel, normal, .31 - .11 * wet, .46, vec3f(0.));
  }
  let stone = mix(vec3f(.067, .088, .146), vec3f(.63, .526, .398), g.palace.z);
  let course = floor(p.y * 3.86);
  let block = vec2f(q.x * 1.74 + course * .5, p.y * 3.86);
  let edge = abs(fract(block) - .5);
  let grout = smoothstep(.437, .5, max(edge.x, edge.y)) * fine;
  let joints = noise(floor(block) * 12.47);
  let k = select(select(1., .29, finish == 241), .045, finish == 245);
  let limestone =
    stone * k * (.635 + .29 * stain + .24 * joints + .17 * fine * flecks - .39 * grout) * (1. - .33 * wet);
  return FoundrySurface(limestone, normal, .68 - .32 * wet, .035, vec3f(0.));
}

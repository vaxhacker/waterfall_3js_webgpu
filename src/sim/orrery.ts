import { defineDials } from './dials'
import type { Settings } from './settings'

// Positions are measured on an invented day zero. Signs and units match
// the visible controls. All three clocks advance from simulation seconds.
export const orrery = defineDials({
  orreryLunarTrack: [
    1, 'Great moon tracking', -2, 2, 0.01, '×',
    'Turn the large Moonfall disc with the observer. Zero fixes it to the horizon. Negative reverses it.',
  ],
  orreryDay: [
    0,
    'Orrery day',
    -365,
    365,
    0.001,
    'd',
    'Scrub the starting day of the model. Set Clock rate to zero to hold that day as water keeps flowing.',
  ],
  orreryRate: [
    0.0005,
    'Clock rate',
    -0.1,
    0.1,
    0.0001,
    'd/s',
    'Days per simulation second since the shot began. Negative runs backward. Zero returns to the selected day.',
  ],
  orreryHour: [
    72,
    'Local meridian',
    -180,
    180,
    0.1,
    '°',
    'Turn the observer around the polar axis on day zero. With Season at zero, zero puts the Sun on the meridian.',
  ],
  orrerySpin: [
    1.00274,
    'Sidereal spin',
    -4,
    4,
    0.00001,
    'd⁻¹',
    'Turn the observer this many times per model day against the stars. Negative spin reverses rising and setting.',
  ],
  orreryLatitude: [
    28,
    'Observer latitude',
    -90,
    90,
    0.1,
    '°',
    'Move the observer from the south pole through the equator to the north pole.',
  ],
  orreryBearing: [
    48,
    'North bearing',
    -180,
    180,
    0.1,
    '°',
    'Aim geographic north around the pool. At zero, north points behind the falls. Drag the compass to turn it.',
  ],
  orreryTilt: [
    23.44,
    'Axial tilt',
    -90,
    90,
    0.01,
    '°',
    'Incline the equator to the annual orbit. Larger angles lengthen polar days and nights.',
  ],
  orreryYear: [
    365.256,
    'Year length',
    1,
    90000,
    0.001,
    'd',
    'Duration of one circuit around the Sun. In solar orbit mode this also sets the scale of the planet track.',
  ],
  orrerySeason: [
    0,
    'Season angle',
    -180,
    180,
    0.1,
    '°',
    'Set solar longitude at day zero. For positive tilt, zero is the March equinox and 90° is northern summer.',
  ],
  orrerySun: [
    1.6,
    'Solar radius',
    0.01,
    9,
    0.001,
    '°',
    'Set the angular radius used for the solar disc and its eclipses. Sunlight still sets brightness.',
  ],
  orreryTide: [
    0,
    'Pool tide',
    0,
    0.4,
    0.001,
    'm',
    'Peak height of the ideal lunar and solar tide in an open pool. Hard floor keeps its own water volume. Gravity stays independent.',
  ],
  orreryShadow: [
    0.95,
    'Host shadow',
    0,
    12,
    0.01,
    '°',
    'Angular radius of the observing world seen from the Moon at mean distance. It shades the full Moon during an eclipse. Zero removes the shadow.',
  ],
  orreryMoonPeriod: [
    27.322,
    'Moon period',
    0.1,
    400,
    0.001,
    'd',
    'Time for one lunar revolution against the stars. The Moon takes longer to catch the moving Sun.',
  ],
  orreryMoonMean: [
    46,
    'Moon mean anomaly',
    -180,
    180,
    0.01,
    '°',
    'Set the Moon’s starting position in time around its ellipse. Zero starts at its nearest point.',
  ],
  orreryMoonEcc: [
    0.055,
    'Moon eccentricity',
    0,
    0.8,
    0.001,
    '',
    'Stretch the lunar orbit. The Moon moves faster and appears larger as it approaches. Zero makes a circle.',
  ],
  orreryMoonInclination: [
    42,
    'Moon inclination',
    0,
    180,
    0.01,
    '°',
    'Tilt the Moon’s path out of the annual plane. Above 90° the Moon orbits backward.',
  ],
  orreryMoonNode: [
    -43,
    'Moon ascending node',
    -180,
    180,
    0.1,
    '°',
    'Turn the point where the Moon crosses the annual plane going north. Align it with the Sun to allow an eclipse.',
  ],
  orreryMoonPeri: [
    0,
    'Moon periapsis',
    -180,
    180,
    0.1,
    '°',
    'Rotate the closest point along the lunar orbit, measured from the ascending node.',
  ],
  orreryMoonRadius: [
    3.1,
    'Lunar radius',
    0,
    20,
    0.001,
    '°',
    'Moon radius at one semimajor axis. Its visible size follows distance up to 20°. Zero hides the disc and bounce. Tides remain independent.',
  ],
  orreryPlanetPeriod: [
    15.945,
    'Planet period',
    0.1,
    90000,
    0.001,
    'd',
    'One circuit of the companion around the observer, or around the Sun with Solar orbit on.',
  ],
  orreryPlanetMean: [
    61,
    'Planet mean anomaly',
    -180,
    180,
    0.01,
    '°',
    'Set the planet’s starting position in time along its orbit. Zero starts at periapsis.',
  ],
  orreryPlanetEcc: [
    0.029,
    'Planet eccentricity',
    0,
    0.8,
    0.001,
    '',
    'Stretch the planet orbit. A larger value makes the apparent speed and size vary more.',
  ],
  orreryPlanetInclination: [
    89,
    'Planet inclination',
    0,
    180,
    0.01,
    '°',
    'Tilt the planet orbit relative to the annual plane. Beyond 90° reverses orbital motion.',
  ],
  orreryPlanetNode: [
    10,
    'Planet ascending node',
    -180,
    180,
    0.1,
    '°',
    'Turn the line where the planet crosses the annual plane.',
  ],
  orreryPlanetPeri: [
    0,
    'Planet periapsis',
    -180,
    180,
    0.1,
    '°',
    'Turn the closest approach to the focus along the planet orbit, starting at the ascending node.',
  ],
  orreryPlanetRadius: [
    7.2,
    'Companion radius',
    0,
    32,
    0.001,
    '°',
    'Planet radius at one semimajor axis. Its visible size follows distance up to 32°. Zero hides the disc and bounce.',
  ],
})

export const orrerySwitches = {
  orreryEnabled: 'Orrery',
  orrerySolar: 'Solar orbit',
  orreryPhaseLock: 'Manual phases',
}
export const orreryDefaults = { orreryEnabled: false, orrerySolar: false, orreryPhaseLock: false, ...orrery.defaults }
export const orreryAdvice = {
  ...orrery.advice,
  orreryEnabled:
    'Drive the Sun, Moon, planet and pool tide from the model. Off restores manual disc positions, sizes and phases.',
  orreryPhaseLock: 'Keep the lighting angles from the manual sky as the discs move. Switch off for phases and lunar shadows calculated from the Sun.',
  orrerySolar:
    'Orbit the planet around the Sun and observe it from a moving world. Off uses a nearby companion orbit around the observer.',
}
export type Orrery = typeof orreryDefaults

const rad = Math.PI / 180
const clamp = (x: number, lo = -1, hi = 1) => Math.min(hi, Math.max(lo, x))
export function wrapDegrees(x: number) {
  const a = x % 360
  return a < -180 ? a + 360 : a >= 180 ? a - 360 : a
}
export const advance = (start: number, cycles: number) => wrapDegrees(start + 360 * (cycles % 1))

export type Axis = readonly [number, number, number]
const dot = (a: Axis, b: Axis) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const subtract = (a: Axis, b: Axis): Axis => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const scale = (v: Axis, k: number): Axis => [v[0] * k, v[1] * k, v[2] * k]
const unit = (v: Axis): Axis => scale(v, 1 / Math.max(1e-12, Math.sqrt(dot(v, v))))
export const separation = (a: Axis, b: Axis) => 2 * Math.asin(clamp(Math.hypot(...subtract(a, b)) / 2))

// M = E - e sin E. Range reduction keeps time reversal and long shots
// stable. E is in radians, a is one. See JPL's orbital-plane transform
// https://ssd.jpl.nasa.gov/planets/approx_pos.html
export function kepler(mean: number, e: number) {
  const m = wrapDegrees(mean) * rad
  let E = m + e * Math.sin(m)
  for (let i = 0; i < 10; i++) {
    const delta = (E - e * Math.sin(E) - m) / (1 - e * Math.cos(E))
    E -= delta
    if (Math.abs(delta) < 1e-13) break
  }
  const x = Math.cos(E) - e,
    y = Math.sqrt(1 - e * e) * Math.sin(E)
  return { E, x, y, distance: 1 - e * Math.cos(E), anomaly: Math.atan2(y, x) / rad }
}

type Track = 'Moon' | 'Planet'
export function orbitAt(s: Orrery, body: Track, day: number) {
  const mean = advance(s[`orrery${body}Mean`], day / s[`orrery${body}Period`])
  const solution = kepler(mean, s[`orrery${body}Ecc`])
  const u = (solution.anomaly + s[`orrery${body}Peri`]) * rad
  const i = s[`orrery${body}Inclination`] * rad,
    n = s[`orrery${body}Node`] * rad
  const x = Math.cos(u),
    y = Math.sin(u) * Math.cos(i)
  const axis: Axis = [
    Math.cos(n) * x - Math.sin(n) * y,
    Math.sin(n) * x + Math.cos(n) * y,
    Math.sin(u) * Math.sin(i),
  ]
  return { ...solution, mean, axis }
}

// Equatorial observer basis. +X is east, +Y up, -Z north before bearing.
// Building it once keeps poles well defined even on the solstices.
export function observer(s: Orrery, day: number) {
  const equinox = advance(s.orrerySeason, day / s.orreryYear)
  const meridian = advance(s.orreryHour, day * s.orrerySpin)
  const l = meridian * rad,
    tilt = s.orreryTilt * rad,
    f = s.orreryLatitude * rad,
    b = s.orreryBearing * rad
  const sl = Math.sin(l),
    cl = Math.cos(l),
    sf = Math.sin(f),
    cf = Math.cos(f)
  const st = Math.sin(tilt),
    ct = Math.cos(tilt),
    sb = Math.sin(b),
    cb = Math.cos(b)
  function horizontal([x, y, z]: Axis): Axis {
    const dec = st * y + ct * z,
      along = cl * x + sl * (ct * y - st * z)
    const east = -sl * x + cl * (ct * y - st * z),
      north = cf * dec - sf * along
    return [cb * east + sb * north, sf * dec + cf * along, sb * east - cb * north]
  }
  const sun = horizontal([Math.cos(equinox * rad), Math.sin(equinox * rad), 0])
  return { horizontal, sun, meridian, equinox }
}

function apparent(axis: Axis, radius: number) {
  const altitude = Math.asin(clamp(axis[1])) / rad
  const azimuth = Math.atan2(axis[0], -axis[2]) / rad
  return { axis, radius, altitude, azimuth }
}
function radiusAt(angle: number, distance: number, cap: number) {
  return Math.asin(clamp(Math.sin(rad * angle) / Math.max(distance, 1e-12), 0, Math.sin(cap * rad))) / rad
}

// Fraction of the source's apparent area behind a dark circular disc.
// Separate the nested/tangent cases before evaluating the lens formula.
export function coverage(source: number, mask: number, gap: number) {
  if (source <= 0 || mask <= 0 || gap >= source + mask) return 0
  if (gap <= Math.abs(source - mask)) return Math.min(1, (mask / source) ** 2)
  const a = Math.acos(clamp((gap * gap + source * source - mask * mask) / (2 * gap * source)))
  const b = Math.acos(clamp((gap * gap + mask * mask - source * source) / (2 * gap * mask)))
  return clamp(
    (a - Math.sin(a) * Math.cos(a) + (b - Math.sin(b) * Math.cos(b)) * (mask / source) ** 2) / Math.PI,
    0,
    1,
  )
}

// Double occultation is rare. Integrate only the common area on the Sun's
// tangent plane, so two aligned masks cannot subtract the same light twice.
function overlap(a: number, b: number, c: number, ab: number, ac: number, bc: number) {
  const x = coverage(a, b, ab),
    y = coverage(a, c, ac)
  if (!x || !y || bc >= b + c) return Math.min(1, x + y)
  if (x === 1 || y === 1 || bc <= Math.abs(b - c)) return Math.max(x, y)
  const cx = ab > 1e-10 ? clamp((ab * ab + ac * ac - bc * bc) / (2 * ab), -ac, ac) : ac
  const cy = Math.sqrt(Math.max(0, ac * ac - cx * cx))
  const lo = Math.max(-a, ab - b, cx - c),
    hi = Math.min(a, ab + b, cx + c)
  let area = 0
  if (hi > lo) {
    const dx = (hi - lo) / 96
    for (let j = 0; j < 96; ++j) {
      const t = lo + dx * (j + 0.5)
      const h = Math.sqrt(Math.max(0, Math.min(a * a - t * t, b * b - (t - ab) ** 2)))
      const k = Math.sqrt(Math.max(0, c * c - (t - cx) ** 2))
      area += dx * Math.max(0, Math.min(h, cy + k) - Math.max(-h, cy - k))
    }
  }
  return clamp(x + y - area / (Math.PI * a * a), Math.max(x, y), 1)
}

// Ideal equilibrium tide, host-centred and intentionally separate from
// gravity and the conserved hard-floor film. The lunar amplitude is
// normalized at pericentre and the Sun contributes a fixed 46% as much.
// https://oceanservice.noaa.gov/education/tutorial_tides/tides02_cause.html
function level(s: Orrery, sunY: number, moonY: number, distance: number) {
  const P2 = (cosine: number) => (3 * cosine * cosine - 1) / 2
  const ratio = (1 - s.orreryMoonEcc) / distance
  return (s.orreryTide * (P2(moonY) * ratio ** 3 + 0.46 * P2(sunY))) / 1.46
}
export function poolTide(s: Orrery & Pick<Settings, 'hardFloor'>, seconds: number) {
  if (!s.orreryEnabled || !s.orreryTide || s.hardFloor) return 0
  const day = s.orreryDay + seconds * s.orreryRate
  const site = observer(s, day),
    moon = orbitAt(s, 'Moon', day)
  return level(s, site.sun[1], site.horizontal(moon.axis)[1], moon.distance)
}

type Disc = ReturnType<typeof apparent>
function horizon(disc: Disc) {
  if (!disc.radius) return 0
  const y = clamp(disc.altitude / disc.radius)
  return (Math.acos(-y) + y * Math.sqrt(1 - y * y)) / Math.PI
}
function companion(axis: Axis, light: Axis, radius: number, gain: number) {
  const body = apparent(axis, radius)
  const phase = clamp((1 - dot(axis, light)) / 2, 0, 1)
  const bounce = gain * Math.sin(radius * rad) ** 2 * phase * horizon(body)
  return { ...body, light, phase, bounce }
}

// Manual sky and orbital sky share azimuth (clockwise from -Z) and altitude.
// Matching the shot has an analytic solution. Place the observer on the
// equator at equinox, then project each disc onto the inverse observer basis.
// A circular polar orbit can pass through any unit vector, including a pole.
export function skyAxis(azimuth:number, elevation:number): Axis {
  const a = azimuth * rad, h = elevation * rad
  return [Math.sin(a)*Math.cos(h),Math.sin(h),-Math.cos(a)*Math.cos(h)]
}
function discPhase(phase:number, latitude:number) {
  return .5+.5*Math.cos(phase*rad)*Math.cos(latitude*rad)
}

export function manualSky(s: Settings, seconds:number) {
  const star=apparent(skyAxis(s.sun,s.elevation),s.sunRadius*.015/rad)
  const moon=apparent(skyAxis(s.moonX+s.moonSpeed*seconds,s.moonY),s.moon)
  const planet=apparent(skyAxis(s.longitude+s.orbitSpeed*seconds,s.latitude),s.planet)
  return {
    star, moon:{...moon,phase:discPhase(s.moonPhase,s.worldSunHeight)},
    planet:{...planet,phase:discPhase(s.planetPhase,s.worldSunHeight)},
    meridian:star.azimuth, day:0, hidden:0, eclipse:0, tide:0
  }
}

export function matchCurrentSky(s: Settings, seconds:number): Orrery & Pick<Settings, 'sunBTrack' | 'sunCTrack'> {
  const {star,moon,planet} = manualSky(s,seconds)
  // Orbit begins at this frame. Zero the model day at the handoff so
  // the companion suns and large moon also start at their visible angles.
  const maxRate = 365 / Math.max(1, Math.abs(seconds))
  const clock = clamp(s.orreryRate || orreryDefaults.orreryRate,-maxRate,maxRate)
  const day = 0, orrerySpin = s.orrerySpin || orreryDefaults.orrerySpin
  // The Sun climbs on a slant to its noon and sets on the other side, as it
  // does in the middle latitudes. Overhead its bearing would stand still for
  // hours and then flip half a turn. A higher Sun starts at its noon.
  const orreryLatitude = Math.min(45, 90 - Math.abs(star.altitude)), slant = orreryLatitude * rad
  const hour = -Math.sign(clock * orrerySpin) * Math.acos(clamp(Math.sin(star.altitude * rad) / Math.cos(slant)))
  const north = star.azimuth - Math.atan2(-Math.sin(hour), -Math.sin(slant) * Math.cos(hour)) / rad
  const patch = {
    ...orreryDefaults, orreryEnabled:true, orreryPhaseLock:true, orreryDay:-seconds*clock,
    sunBTrack:s.sunBPower && !s.sunBTrack ? 1 : s.sunBTrack,
    sunCTrack:s.sunCPower && !s.sunCTrack ? 1 : s.sunCTrack,
    orreryLunarTrack:s.orreryLunarTrack,
    orreryRate:clock, orreryTilt:s.orreryTilt, orrerySpin, orreryYear:s.orreryYear,
    orreryMoonPeriod:s.orreryMoonPeriod, orreryPlanetPeriod:s.orreryPlanetPeriod,
    orreryLatitude, orreryBearing:wrapDegrees(north),
    orrerySeason:advance(0,-day/s.orreryYear),
    orreryHour:advance(hour/rad,-day*orrerySpin),
    orrerySun:clamp(star.radius,.01,9)
  }
  const {horizontal} = observer(patch,day)
  const x=horizontal([1,0,0]), y=horizontal([0,1,0]), z=horizontal([0,0,1])
  for (const body of ['Planet','Moon'] as const) {
    const {axis,radius} = body==='Planet'?planet:moon
    // The highest or lowest point of a path that leans no more than it has
    // to, so the body sets off sideways and a drag takes it that way too.
    const lean = Math.asin(clamp(dot(axis,z)))/rad, end = lean < 0 ? -90 : 90
    patch[`orrery${body}Radius`] = radius
    patch[`orrery${body}Ecc`] = 0
    patch[`orrery${body}Peri`] = 0
    patch[`orrery${body}Node`] = wrapDegrees(Math.atan2(dot(axis,y),dot(axis,x))/rad-end)
    patch[`orrery${body}Inclination`] = Math.abs(lean)
    patch[`orrery${body}Mean`] = advance(end,-day/patch[`orrery${body}Period`])
  }
  return patch
}

export function orreryAt(
  s: Orrery & Pick<Settings, 'hardFloor' | 'sunlight' | 'moonLight' | 'planetLight' | 'worldPower' | 'moonPhase' | 'planetPhase' | 'worldSunHeight'>,
  seconds: number,
) {
  const day = s.orreryDay + seconds * s.orreryRate
  const { horizontal, sun, meridian, equinox } = observer(s, day)
  const star = apparent(sun, s.orrerySun)
  const m = orbitAt(s, 'Moon', day),
    p = orbitAt(s, 'Planet', day)
  const axis = horizontal(m.axis)
  const moon = companion(axis, sun, radiusAt(s.orreryMoonRadius, m.distance, 20), s.moonLight)
  // For a heliocentric planet, Kepler's third law gives the ratio of
  // semimajor axes. Subtract the observer position before projecting.
  // A coincident point has no bearing, so suppress the disc at contact.
  const planetAxis = horizontal(p.axis)
  const scaleAU = (s.orreryPlanetPeriod / s.orreryYear) ** (2 / 3)
  const position = s.orrerySolar ? subtract(sun, scale(planetAxis, -p.distance * scaleAU)) : planetAxis
  const distance = Math.hypot(...position)
  const coincident = distance < 1e-10
  const planet = companion(
    coincident ? planetAxis : unit(position),
    s.orrerySolar ? scale(planetAxis, -1) : sun,
    coincident ? 0 : radiusAt(s.orreryPlanetRadius, s.orrerySolar ? distance / scaleAU : p.distance, 32),
    s.planetLight * s.worldPower,
  )
  const behindSun = s.orrerySolar && distance >= 1
  const solarGap = separation(moon.axis, sun) / rad
  const planetGap = separation(planet.axis, sun) / rad
  const hidden = overlap(
    star.radius,
    moon.radius,
    behindSun ? 0 : planet.radius,
    solarGap,
    planetGap,
    separation(moon.axis, planet.axis) / rad,
  )
  // An artist-lit disc keeps the phase that was visible at the handoff.
  // Angular sizes, motion, solar occultation and tides still follow the clock.
  if (s.orreryPhaseLock) {
    moon.phase=discPhase(s.moonPhase,s.worldSunHeight)
    planet.phase=discPhase(s.planetPhase,s.worldSunHeight)
    moon.bounce=s.moonLight * Math.sin(moon.radius*rad)**2 * moon.phase * horizon(moon)
    planet.bounce=s.planetLight * s.worldPower * Math.sin(planet.radius*rad)**2 * planet.phase * horizon(planet)
  }
  const shadow = s.orreryPhaseLock ? 0 : radiusAt(s.orreryShadow, m.distance, 80)
  const lunarGap = 180 - solarGap
  // Disc-average bounce uses the umbra plus half the penumbra in area.
  // The fragment shader resolves the moving penumbra on the actual face.
  const eclipse = shadow
    ? 0.5 *
      (coverage(moon.radius, Math.max(0, shadow - star.radius), lunarGap) +
        coverage(moon.radius, shadow + star.radius, lunarGap)) *
      Math.min(1, (shadow / star.radius) ** 2)
    : 0
  moon.bounce *= 1 - eclipse
  // A partial phase can be above the horizon even if the center is below.
  const available = horizon(star)
  const daylight = available * (1 - hidden)
  const tide = s.hardFloor ? 0 : level(s, sun[1], axis[1], m.distance)
  return {
    day,
    meridian,
    equinox,
    star,
    moon,
    planet,
    behindSun,
    hidden,
    eclipse,
    shadow,
    solarGap,
    planetGap,
    tide,
    daylight,
    sunlight: s.sunlight * daylight,
    moonOrbit: m,
    planetOrbit: p,
  }
}

export type OrreryFrame = ReturnType<typeof orreryAt>

// A distant point stays at its day-zero declination. Rotate the user's
// horizontal vector about the local pole, opposite the observer's spin.
// This remains regular at both geographic poles and through the zenith.
export function distantStar(
  s: Orrery,
  azimuth: number,
  altitude: number,
  radius: number,
  tracking: number,
  frame?: OrreryFrame,
) {
  const az = azimuth * rad, alt = altitude * rad
  let axis: Axis = [Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt)]
  if (frame && tracking && frame.day && s.orrerySpin) {
    const north = s.orreryBearing * rad, lat = s.orreryLatitude * rad
    const pole: Axis = [Math.sin(north) * Math.cos(lat), Math.sin(lat), -Math.cos(north) * Math.cos(lat)]
    const angle = -advance(0, frame.day * s.orrerySpin * tracking) * rad
    const c = Math.cos(angle), k = Math.sin(angle), d = dot(pole, axis) * (1 - c)
    const [a, b, h] = pole, [x, y, z] = axis
    axis = [
      c * x + k * (b * z - h * y) + d * a,
      c * y + k * (h * x - a * z) + d * b,
      c * z + k * (a * y - b * x) + d * h,
    ]
  }
  const star = apparent(axis, radius)
  // Both bodies are in front of a distant companion, including the
  // planet when it passes behind the primary star.
  const available = horizon(star)
  const hidden = frame && available ? overlap(
    radius,
    frame.moon.radius,
    frame.planet.radius,
    separation(frame.moon.axis, axis) / rad,
    separation(frame.planet.axis, axis) / rad,
    separation(frame.moon.axis, frame.planet.axis) / rad,
  ) : 0
  return { ...star, daylight: available * (1 - hidden) }
}

export function orreryUniforms(s: Settings, frame?: OrreryFrame) {
  if (!frame) return [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
  return [
    frame.star.radius * rad,
    s.sunlight,
    frame.daylight,
    frame.tide,
    ...(s.orreryPhaseLock ? [0,0,0] : frame.planet.light),
    +frame.behindSun,
    ...(s.orreryPhaseLock ? [0,0,0] : frame.moon.light),
    frame.shadow * rad,
  ]
}

// Place the Moon on its ascending node at the chosen elongation now.
// Invert the true-anomaly transform so this still works on eccentric,
// tilted and retrograde tracks. Keep the user's speed and ellipse.
export function alignMoon(s: Orrery, seconds: number, elongation: number) {
  const day = s.orreryDay + seconds * s.orreryRate
  const longitude = advance(s.orrerySeason, day / s.orreryYear)
  const v = -s.orreryMoonPeri * rad,
    e = s.orreryMoonEcc
  const E = Math.atan2(Math.sqrt(1 - e * e) * Math.sin(v), e + Math.cos(v))
  return {
    orreryMoonMean: advance((E - e * Math.sin(E)) / rad, -day / s.orreryMoonPeriod),
    orreryMoonNode: wrapDegrees(longitude + elongation),
  }
}

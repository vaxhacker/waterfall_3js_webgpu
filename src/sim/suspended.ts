import { Vector3 } from 'three'
import type { Body } from '@waterfallsim/studio/scene/dynamics'
import { dripMoment, dripPace, dripPlaces, dripThickness, hangingDrop, maxDripPlaces } from '@waterfallsim/studio/scene/drips'
import { RibbonProfile, beadNoise, formDials, maxFlyingBeads, sphereShapes } from '@waterfallsim/studio/scene/liquid-forms'
import { riverAt, riverPoint, riverYaw } from '@waterfallsim/studio/scene/channel'
import type { OrbResponse } from '@waterfallsim/studio/scene/sphere-contacts'
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import type { Settings } from '@waterfallsim/studio/scene/settings'

// One geometry model feeds the fixed-step solver, the pointer tools and
// the GPU instance table. Rendering can skip the optical merge in previews.
export const primaries = 32
export const satellites = 64
export const sphereLimit = primaries + satellites

// Scene links address controls by position. Keep this block in its
// original slot and append the new shape controls at the end of settings.
export const originalSuspension = defineDials({
  ...formDials,
  orbCount: [
    0,
    'Suspended spheres',
    0,
    primaries,
    1,
    '',
    'Set the total number of floating forms. Ribbon count turns the first few into loops. Zero removes the group.',
  ],
  orbRadius: [
    0.82,
    'Sphere radius',
    0.04,
    3.6,
    0.01,
    'm',
    'Radius of the largest sphere before the pulse. A diameter of one metre uses a radius of 0.5.',
  ],
  orbSeed: [
    16,
    'Sphere seed',
    1,
    999,
    1,
    '',
    'Choose a repeatable arrangement, size order and starting phases.',
  ],
  orbSatellites: [
    0,
    'Satellite beads',
    0,
    satellites,
    1,
    '',
    'Distribute smaller drops around the main spheres. Each bead bends light and carries its own reflection.',
  ],
  orbBead: [
    0.17,
    'Satellite scale',
    0.02,
    0.6,
    0.01,
    '×',
    'Set the size of the smaller drops relative to their host sphere.',
  ],
  orbGap: [
    0.6,
    'Satellite gap',
    -0.45,
    3,
    0.01,
    '×',
    'Bring beads close enough to merge or move them out on a wide orbit. Measured in host radii.',
  ],
  orbSpread: [
    0.54,
    'Sphere size spread',
    0,
    0.94,
    0.01,
    '',
    'Vary the radii. Zero makes every main sphere equally large.',
  ],
  orbLead: [
    1,
    'Center sphere',
    0,
    1,
    0.01,
    '',
    'Bring the first sphere to the group center. Turn down for an unbroken ring.',
  ],
  orbAnchor: [
    0,
    'Anchor blend',
    0,
    2,
    0.01,
    '',
    'Zero uses pool coordinates. One follows the shaped lip. Two follows the river, or the lip when the river is off. Values in between travel smoothly.',
  ],
  orbAlong: [
    4.5,
    'Distance upstream',
    0,
    20,
    0.01,
    'm',
    'Measure along the river from its lip. The group stops at the channel source if the river is shorter.',
  ],
  orbAcross: [
    0,
    'Across channel',
    -100,
    100,
    0.1,
    '%',
    'Cross the real channel from left bank through its center to the opposite bank. Follows bends and changes in width.',
  ],
  orbClear: [
    1.9,
    'Height over water',
    0,
    12,
    0.01,
    'm',
    'Height of the orbit center over the lip or river. Individual beads stay above the local surface.',
  ],
  orbBend: [
    1,
    'Follow bends',
    0,
    1,
    0.01,
    '',
    'Turn the orbit with the river centerline. Reduce this to face a fixed camera as the channel bends.',
  ],
  orbRide: [
    0,
    'Ride the current',
    -1,
    1,
    0.01,
    '×',
    'Use the river travel clock to shuttle between the source and the lip. Flip the sign to set off upstream.',
  ],
  orbContact: [
    1,
    'Sphere contact',
    0,
    1,
    0.01,
    '',
    'Transfer pressure from poured water, splashes, thrown stones and objects. Zero lets them pass through without moving the lenses.',
  ],
  orbTether: [
    1.14,
    'Tether frequency',
    0.18,
    5,
    0.01,
    'Hz',
    'Control how quickly a displaced sphere springs back to its orbit after a hit.',
  ],
  orbSettle: [
    0.45,
    'Tether damping',
    0.08,
    1.5,
    0.01,
    '',
    'Damp the return spring. Low values ring after a hit. At one the sphere returns without overshoot.',
  ],
  orbPush: [
    1.45,
    'Impact recoil',
    0,
    5,
    0.01,
    '×',
    'Scale motion of the whole sphere when mass strikes the surface. Small satellites yield more readily.',
  ],
  orbRebound: [
    0.46,
    'Sphere rebound',
    0,
    1,
    0.01,
    '',
    'Return this fraction of incoming normal speed on a firm hit. Viscous liquids and the global bounce control modify the response.',
  ],
  orbPierce: [
    14,
    'Breakthrough speed',
    0.5,
    80,
    0.1,
    'm/s',
    'Fast solids can punch through the film. Surface tension raises the threshold. Dense stones break through more easily than cork.',
  ],
  orbWaves: [
    1,
    'Contact ripples',
    0,
    3,
    0.01,
    '×',
    'Spread a damped circular pulse away from the most recent impact. Light refracts and reflects across the moving wave.',
  ],
  orbCapture: [
    0.67,
    'Catch the pour',
    0,
    1,
    0.01,
    '',
    'Volume of each striking drop captured by the liquid lens. The remaining water is shed as smaller droplets.',
  ],
  orbDrain: [
    2.6,
    'Drain half-life',
    0.1,
    28,
    0.01,
    's',
    'Time for half of the additional liquid volume to drain away. The original sphere returns to its normal size.',
  ],
  orbSplash: [
    1,
    'Sphere spray',
    0,
    3,
    0.01,
    '×',
    'Scale the number of droplets ejected by impacts and draining beads. Zero removes the secondary spray.',
  ],
  orbX: [0, 'Sphere center X', -12, 12, 0.01, 'm', 'Move the whole arrangement from bank to bank.'],
  orbY: [
    2.7,
    'Sphere height',
    0,
    12,
    0.01,
    'm',
    'Raise the group above the pool. Low beads skim the surface.',
  ],
  orbZ: [
    2.4,
    'Sphere center Z',
    -27,
    34,
    0.01,
    'm',
    'Positive values bring the group downstream, toward the usual camera. Negative values take it into the fall.',
  ],
  orbWidth: [
    3.4,
    'Orbit width',
    0,
    10,
    0.01,
    'm',
    'Horizontal distance from the center to the edge of the arrangement.',
  ],
  orbHeight: [
    1.75,
    'Orbit height',
    0,
    10,
    0.01,
    'm',
    'Vertical distance to the top and bottom of the orbit before rotation.',
  ],
  orbDepth: [
    0.84,
    'Orbit depth',
    0,
    8,
    0.01,
    'm',
    'Spread the spheres between the camera and the waterfall.',
  ],
  orbRing: [
    0.52,
    'Ring alignment',
    0,
    1,
    0.01,
    '',
    'Pull the cloud into an equally spaced ellipse. Center sphere reserves one place inside it.',
  ],
  orbYaw: [0, 'Orbit yaw', -180, 180, 0.1, '°', 'Turn the arrangement about the vertical axis.'],
  orbRoll: [0, 'Orbit tilt', -180, 180, 0.1, '°', 'Tilt the arrangement within its own plane.'],
  orbPhase: [
    0,
    'Sphere phase',
    0,
    360,
    0.1,
    '°',
    'Rotate the pattern around the ellipse, including while paused.',
  ],
  orbOrbit: [
    0.014,
    'Orbit speed',
    -0.4,
    0.4,
    0.001,
    'Hz',
    'Revolutions per second. Negative speeds reverse the orbit.',
  ],
  orbDrift: [
    0.23,
    'Sphere drift',
    0,
    2.5,
    0.01,
    'm',
    'Give each sphere a separate swaying path. Its period follows Drift rate.',
  ],
  orbRate: [
    0.079,
    'Sphere drift rate',
    0,
    1.5,
    0.001,
    'Hz',
    'Drive the sway and the motion of satellite beads.',
  ],
  orbPulse: [
    0.04,
    'Sphere pulse',
    0,
    0.65,
    0.01,
    '',
    'Expand and contract the lenses around their resting radii.',
  ],
  orbTempo: [
    0.21,
    'Pulse rate',
    0,
    4,
    0.001,
    'Hz',
    'Set the frequency of the radius pulse. Assign a beat envelope to Sphere radius for independent audio control.',
  ],
  orbStretch: [
    1,
    'Vertical stretch',
    0.38,
    2.8,
    0.01,
    '×',
    'Stretch a drop into a vertical lens or flatten it into a disk. The cross section compensates to keep its volume.',
  ],
  orbElastic: [
    0.1,
    'Sphere wobble',
    0,
    1,
    0.01,
    '',
    'Animate the lowest shape mode of an isolated drop. The period responds to density, radius and liquid surface tension.',
  ],
  orbTension: [
    1,
    'Sphere tension',
    0.01,
    12,
    0.01,
    '×',
    'Scale the liquid’s surface tension for these suspended drops only. Higher values restore a round profile more quickly.',
  ],
  orbMerge: [
    0.24,
    'Coalescence',
    0,
    1,
    0.01,
    '',
    'Form a rounded liquid neck between touching neighbors. Zero keeps individual surfaces.',
  ],
  orbRipple: [
    0.026,
    'Sphere ripples',
    0,
    0.6,
    0.001,
    '',
    'Disturb the reflected horizon with capillary waves moving over the skin.',
  ],
  orbIOR: [
    1.333,
    'Sphere IOR',
    1,
    2.5,
    0.001,
    '',
    'Set the index of refraction at the two liquid interfaces. One passes rays straight through.',
  ],
  orbRefraction: [
    4.2,
    'Refraction distance',
    0.12,
    22,
    0.01,
    'm',
    'Distance from the rear surface to the image of the waterfall. Increase to invert more of the view.',
  ],
  orbDispersion: [
    0.012,
    'Sphere dispersion',
    0,
    0.22,
    0.001,
    '',
    'Separate red and blue rays at the exit surface. Turn down for neutral lenses.',
  ],
  orbMirror: [
    0,
    'Silver coating',
    0,
    1,
    0.01,
    '',
    'Blend from a clear lens to a reflective conductor. Surface roughness controls the spread of the reflection.',
  ],
  orbRough: [
    0.046,
    'Sphere roughness',
    0.015,
    0.85,
    0.001,
    '',
    'Blur the reflected scene and soften the glints from studio lights.',
  ],
  orbTint: [
    0.36,
    'Sphere dye',
    0,
    1,
    0.01,
    '',
    'Tint transmitted light and the silver coating. At zero the drops are neutral.',
  ],
  orbHue: [
    185,
    'Sphere hue',
    0,
    360,
    0.1,
    '°',
    'Choose the brightest wavelength of the dye and the inner glow.',
  ],
  orbShift: [
    12,
    'Sphere hue spread',
    -180,
    180,
    0.1,
    '°',
    'Spread the color around the selected hue. The center drop retains the original hue.',
  ],
  orbAbsorb: [
    0.33,
    'Sphere absorption',
    0,
    6,
    0.01,
    '/m',
    'Set the optical density of the liquid. Thick paths absorb more light than the edges.',
  ],
  orbFilm: [
    0.09,
    'Sphere iridescence',
    0,
    1,
    0.01,
    '',
    'Add a rainbow to the surface reflection. The hue changes with angle and thickness.',
  ],
  orbFilmDepth: [
    420,
    'Film thickness',
    40,
    1400,
    1,
    'nm',
    'Set the optical film thickness in nanometres. Changes near a visible wavelength give a strong color shift.',
  ],
  orbGlow: [
    0.02,
    'Sphere glow',
    0,
    4,
    0.01,
    '×',
    'Light the inside of each drop in its own color. Increase bloom to spread it into the air.',
  ],
  orbLight: [1, 'Sphere light', 0, 4, 0.01, '×', 'Scale the reflected sky, Sun and studio lamps.'],
  orbCaustic: [
    0.64,
    'Light beneath spheres',
    0,
    2,
    0.01,
    '×',
    'Project the four largest primary lenses onto the ripples below. Silver shades the water. Clear drops concentrate sunlight.',
  ],
  orbMaterial: [
    0,
    'Follow liquid',
    0,
    100,
    1,
    '%',
    'Borrow the current liquid’s optical index, pigment, absorption and metal share. At zero the lenses have their own finish.',
  ],
})

export const suspension = {
  defaults: { ...originalSuspension.defaults, ...sphereShapes.defaults },
  controls: { ...originalSuspension.controls, ...sphereShapes.controls },
  advice: { ...originalSuspension.advice, ...sphereShapes.advice },
}

export const sphereRecipes = {
  Clear: {
    orbCount: 1,
    orbRadius: 1.18,
    orbTint: 0,
    orbFilm: 0,
    orbGlow: 0,
    orbAbsorb: 0.04,
    orbRipple: 0.011,
  },
  Archipelago: {
    orbCount: 9,
    orbSatellites: 23,
    orbRing: 0.15,
    orbRoll: 18,
    orbSeed: 32,
    orbTint: 0.44,
    orbRadius: 1.1,
    orbSpread: 0.78,
  },
  Necklace: {
    orbCount: 12,
    orbLead: 0,
    orbRing: 1,
    orbDepth: 0.22,
    orbWidth: 2.6,
    orbHeight: 2.6,
    orbSpread: 0,
    orbRadius: 0.48,
    orbDrift: 0.04,
    orbFilm: 0.5,
    orbShift: 150,
  },
  'Dripping mercury': {
    orbCount: 3, orbSatellites: 5, orbRadius: 1.12, orbSpread: .54, orbY: 3.44,
    orbWidth: 2.5, orbZ: 2, orbMirror: 1, orbRough: .052, orbRipple: .009, orbTint: .03,
    orbDrip: 4.8, orbDripSites: 5, orbDripLength: 1.52, orbDripRadius: .076,
    orbShimmer: .31, orbShimmerSize: .075, orbDripSpread: .67, orbDripVar: .47,
  },
  'Möbius · mercury': {
    orbCount: 1, orbRibbons: 1, orbRadius: 1.95, orbY: 3.23, orbZ: 2,
    orbMirror: 1, orbRough: .049, orbRipple: .009, orbTint: .015, orbFilm: .025,
    orbElastic: .065, orbPulse: .028, orbBandWidth: .355, orbBandDepth: .32, orbBandTilt: 54,
    orbBandPhase: 55, orbBandYaw: -28, orbDrip: 3.2, orbDripSites: 3, orbDripLength: 1.88,
    orbDripRadius: .086, orbShimmer: .22, orbShimmerSize: .083, orbDripSpread: .56,
  },
  'Glass torus': {
    orbCount: 1, orbRibbons: 1, orbRadius: 1.68, orbY: 3, orbZ: 2,
    orbHalfTurns: 0, orbBandDepth: 1, orbBandWidth: .25, orbBandTilt: 42,
    orbTint: .08, orbRipple: .012, orbDispersion: .026, orbDrip: 2, orbDripSites: 2,
  },
  'Alien bloom': {
    orbCount: 1, orbRadius: 1.14, orbY: 3.12, orbZ: 2, orbSpikes: 100, orbSpikeCount: 11,
    orbMorphHz: .22, orbBandTurn: .064, orbBandTilt: 28, orbMirror: .89, orbRough: .085,
    orbHue: 172, orbTint: .68, orbGlow: .18, orbFilm: .64, orbRipple: .008,
  },
  'Thorn halo': {
    orbCount: 1, orbRibbons: 1, orbRadius: 1.58, orbY: 3.12, orbZ: 2, orbHalfTurns: 0,
    orbBandDepth: 1, orbBandWidth: .31, orbBandTilt: 63, orbBandTurn: .039,
    orbSpikes: 94, orbSpikeCount: 15, orbMorphHz: .105, orbMirror: .82, orbRough: .065,
    orbHue: 288, orbTint: .59, orbFilm: .46, orbGlow: .16, orbRipple: .008,
  },
  Chrome: {
    orbCount: 5,
    orbSatellites: 20,
    orbRadius: 1.12,
    orbMirror: 1,
    orbRough: 0.06,
    orbTint: 0.08,
    orbFilm: 0.07,
    orbElastic: 0.3,
    orbMerge: 0.7,
  },
  Soap: {
    orbCount: 4,
    orbSatellites: 15,
    orbFilm: 0.95,
    orbTint: 0.07,
    orbRough: 0.11,
    orbIOR: 1.13,
    orbAbsorb: 0.08,
    orbLight: 1.65,
    orbFilmDepth: 610,
    orbRipple: 0.08,
  },
  Division: {
    orbCount: 2,
    orbLead: 1,
    orbRing: 1,
    orbRadius: 1.2,
    orbSpread: 0,
    orbDepth: 0.1,
    orbWidth: 3.45,
    orbHeight: 1.16,
    orbOrbit: 0.055,
    orbDrift: 0,
    orbElastic: 0.22,
    orbMerge: 0.93,
    orbTint: 0.82,
    orbGlow: 0.13,
  },
  'Crest pearls': {
    orbAnchor: 1,
    orbCount: 5,
    orbRadius: 0.43,
    orbWidth: 1.75,
    orbClear: 1.08,
    orbHeight: 0.52,
    orbSatellites: 8,
    orbFilm: 0.84,
    orbGap: 0.48,
    orbPush: 1.8,
  },
  'Follow a bend': {
    orbAnchor: 2,
    riverEnabled: true,
    orbAlong: 5,
    orbRide: 0.38,
    orbCount: 1,
    orbLead: 1,
    orbRadius: 0.76,
    orbSatellites: 10,
    orbClear: 1.4,
    orbDrift: 0.075,
    orbMirror: 0.43,
    orbFilm: 0.46,
  },
  'Punch through': {
    orbCount: 1,
    orbLead: 1,
    orbRadius: 1.15,
    orbY: 2.15,
    orbPierce: 4.2,
    orbPush: 2.8,
    orbWaves: 1.42,
    orbSplash: 1.72,
    orbTether: 0.74,
    orbSettle: 0.3,
  },
  'Feed a lens': {
    orbCount: 1,
    orbRadius: 0.71,
    orbLead: 1,
    orbDrift: 0,
    orbElastic: 0.1,
    orbPulse: 0,
    orbCapture: 1,
    orbDrain: 10,
    orbMirror: 0.22,
    orbRipple: 0.015,
  },
  'As poured': {
    orbCount: 6,
    orbSatellites: 14,
    orbMaterial: 100,
    orbRing: 0.8,
    orbRipple: 0.012,
    orbFilm: 0,
  },
  Off: { orbCount: 0 },
} satisfies Record<string, Partial<Settings>>

const tau = 2 * Math.PI
const radians = Math.PI / 180
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** Inviscid Rayleigh l=2 mode, with mN/m converted to N/m. The animated
 * shape also receives the drift drive so a human-scale sphere can
 * still be animated over the duration of a shot. */
export function capillaryHz(s: Settings, radius = s.orbRadius) {
  return Math.sqrt((0.008 * s.tension * s.orbTension) / (s.density * radius ** 3)) / tau
}

export function sphereOptics(s: Settings) {
  const t = s.orbMaterial * 0.01
  const ior = lerp(s.orbIOR, s.ior, t)
  const mirror = lerp(s.orbMirror, shareOf(s, 'Liquid metal'), t)
  return { ior, mirror, absorption: lerp(s.orbAbsorb, s.absorption, t), normal: ((ior - 1) / (ior + 1)) ** 2 }
}

/** Integer hash gives a stable layout independent of frame rate and of the
 * number of satellites present. Avoid the global random stream on replay. */
function random(seed: number, i: number, lane: number) {
  let n = Math.imul(seed, 0x21f0aaad) ^ Math.imul(i + 1, 0x735a2d97) ^ Math.imul(1 + lane, 0x9e3779b9)
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

export function sphereAnchor(s: Settings, travel = 0) {
  const amount = Math.min(1, s.orbAnchor)
  if (!amount) return { x: s.orbX, y: s.orbY, z: s.orbZ, yaw: 0, distance: 0 }
  const length = s.riverLength
  const offset = Math.min(length, s.orbAlong) - travel * s.orbRide
  // Reflect travel at both ends. Never wrap across a whole waterfall.
  const loop = ((offset % (2 * length)) + 2 * length) % (2 * length)
  const distance = s.riverEnabled ? Math.max(0, s.orbAnchor - 1) * Math.min(loop, 2 * length - loop) : 0
  const point = riverPoint(s, distance, s.orbAcross * 0.005)
  const yaw = s.orbBend ? riverYaw(s, distance) * s.orbBend : 0
  return {
    x: lerp(s.orbX, point.x, amount),
    y: lerp(s.orbY, point.y + s.orbClear, amount),
    z: lerp(s.orbZ, point.z, amount),
    distance,
    yaw,
  }
}

// Each instance holds a center and equatorial radius, polar radius,
// tint and phase, a link to a touching neighbor, and a surface impulse.
export const sphereStride = 16
export const headerLength = 44
// Each hanging drop also has a row for its neck, after all the instances.
export const neckStride = 12
export const neckStart = headerLength + (sphereLimit + maxDripPlaces + maxFlyingBeads) * sphereStride
export const sphereFloats = neckStart + maxDripPlaces * neckStride
export const shadeCount = 4

export class SuspendedField {
  readonly data = new Float32Array(sphereFloats)
  readonly shades = new Float32Array(4 + 4 * shadeCount)
  private readonly nearest = new Int16Array(sphereLimit)
  private readonly gaps = new Float32Array(sphereLimit)
  private readonly second = new Float32Array(sphereLimit)
  private readonly casts = new Int16Array(shadeCount)
  count = 0
  ribbons = 0
  segments = 0
  sides = 0
  private time = 0
  /** Rows of the table before the first drop. */
  forms = 0
  /** Drops that hang. Their rows come next. */
  hung = 0
  /** The form that the last place asked for is on. */
  host = 0
  readonly profile = new RibbonProfile()
  private readonly bead = new Vector3()

  update(
    s: Settings,
    time: number,
    preview = false,
    impacts?: readonly (OrbResponse | undefined)[],
    travel = 0,
  ) {
    const primary = Math.max(0, Math.min(primaries, Math.round(s.orbCount)))
    this.time = time
    this.shades.fill(0)
    // Mesh instances come first. A zero ribbon count leaves a round
    // base for spikes, and satellites always keep their analytic lenses.
    const selected = Math.min(primary, Math.round(s.orbRibbons))
    this.ribbons = s.orbMorph ? selected : 0
    if (s.orbMorph && s.orbSpikes && !selected) this.ribbons = primary
    if (!primary) {
      this.count = 0
      return
    }
    const n = primary + Math.max(0, Math.min(satellites, Math.round(s.orbSatellites)))
    const a = this.data
    this.count = n
    const { ior, mirror, absorption } = sphereOptics(s)
    const seed = Math.round(s.orbSeed)
    const anchor = sphereAnchor(s, travel)
    const roll = s.orbRoll * radians,
      yaw = s.orbYaw * radians + anchor.yaw
    const cr = Math.cos(roll),
      sr = Math.sin(roll),
      cy = Math.cos(yaw),
      sy = Math.sin(yaw)
    const orbit = s.orbOrbit * time * tau + s.orbPhase * radians
    const clock = s.orbRate * tau * time
    const pulse = s.orbTempo * tau * time
    const quality = preview ? 0 : s.quality === 'Low' ? 1 : s.quality === 'High' ? 2 : 3
    const band = this.profile.update(s,time)
    // An even number of sides closes an odd half twist exactly. Allocate
    // a bounded number of triangles across a large collection of bands.
    const scale=Math.sqrt(Math.max(1,this.ribbons/3))
    this.segments=Math.max(48,Math.ceil([72,104,192,256][quality]!/scale))
    this.sides=2*Math.max(7,Math.ceil([8,12,18,24][quality]!/scale))
    if (band.spikes) {
      // Put vertices exactly on each tip and each half-pitch between
      // tips, including on the coarsest mesh in a crowded group.
      const pitch = 2 * band.points
      this.segments = pitch * Math.max(3, Math.ceil(this.segments / pitch))
      this.sides = 12 * Math.max(3, Math.ceil(this.sides / 8))
    }
    a.set([
      ior,
      mirror,
      absorption,
      s.orbMaterial * 0.01,
      s.orbHue / 360,
      s.orbShift / 360,
      s.orbTint,
      s.orbGlow,
      s.orbRough,
      s.orbRipple,
      s.orbLight,
      s.orbRefraction,
      quality > 1 ? s.orbDispersion : 0,
      s.orbFilm,
      s.orbFilmDepth,
      quality,
      n,
      s.orbCaustic,
      this.ribbons,
      band.twist,
      band.width, band.thickness, band.phase % tau, band.major,
      band.ct, band.st, band.cy, band.sy,
      this.segments, this.sides, s.orbShimmer, s.orbShimmerSize,
      s.orbShimmerHz, 0, 0, 0,
      0,0,0,0,
      band.spikes, band.points, band.arc, band.reach,
    ])
    this.casts.fill(-1)
    for (let i = 0; i < n; i++) {
      const k = headerLength + i * sphereStride
      const phase = tau * random(seed, i, 1)
      let x: number, y: number, z: number, r: number
      if (i < primary) {
        // Keep one central lens available without leaving a gap on the ring.
        const lead = s.orbLead
        const slot = primary === 1 ? 0 : (i - lead) / (primary - lead)
        const angle = orbit + tau * slot + (1 - s.orbRing) * phase
        const extent =
          (i === 0 ? 1 - lead : 1) * lerp(0.22 + 0.78 * Math.sqrt(random(seed, i, 2)), 1, s.orbRing)
        const u = extent * s.orbWidth * Math.cos(angle)
        const v = extent * s.orbHeight * Math.sin(angle)
        const depth = extent * s.orbDepth * Math.cos(2 * angle + phase * (1 - s.orbRing))
        const tangent = u * cr - v * sr
        x = anchor.x + tangent * cy - depth * sy + s.orbDrift * Math.cos(phase + 0.79 * clock)
        y = anchor.y + v * cr + u * sr + s.orbDrift * Math.sin(phase + clock)
        z = anchor.z + tangent * sy + depth * cy + 0.54 * s.orbDrift * Math.cos(phase + 0.61 * clock)
        r =
          s.orbRadius *
          (1 - s.orbSpread * (i === 0 ? 0 : Math.sqrt(random(seed, i, 0)))) *
          (1 + s.orbPulse * Math.sin(phase + pulse))
      } else {
        const p = headerLength + ((i - primary) % primary) * sphereStride
        const turn = phase + clock * (0.42 + random(seed, i, 2) * 0.39)
        const elevation = 2 * random(seed, i, 3) - 1
        const radial = Math.sqrt(1 - elevation * elevation)
        // A spike changes the bounding box, not the satellite's radius or orbit.
        const parent = Math.cbrt(a[p + 3]! ** 2 * a[p + 4]!)
        const radius = p < headerLength + this.ribbons * sphereStride ? parent / band.reach : parent
        r = radius * s.orbBead * (0.36 + 0.64 * random(seed, i, 4))
        const separation = radius * (1 + s.orbGap) + r
        x = a[p]! + Math.cos(turn) * separation * radial
        y = a[p + 1]! + elevation * separation
        z = a[p + 2]! + Math.sin(turn) * separation * radial
      }
      r = Math.max(0.004, r)
      const contact = s.orbContact && impacts?.[i]
      let stretch = 1
      if (contact) {
        x += contact.offset.x
        y += contact.offset.y
        z += contact.offset.z
        r = Math.cbrt(r * r * r + contact.volume / (i<this.ribbons?band.volumeFraction:1))
        stretch += 0.18 * contact.wave * Math.sin(contact.age * 22)
      }
      const spring = Math.min(8, capillaryHz(s, r)) * tau * time
      const shape =
        stretch *
        s.orbStretch *
        Math.exp(
          (0.42 * s.orbElastic * Math.sin(phase + spring + 0.47 * clock)) /
            Math.sqrt(0.74 + 0.26 * s.orbTension),
        )
      const bound = i < this.ribbons ? r * band.reach : r
      const equator = bound / Math.sqrt(shape),
        pole = bound * shape
      a[k] = x
      const base = s.orbAnchor
        ? (riverAt(s, x, z)?.height ?? (s.orbAnchor <= 1 ? 6.48 : 0)) * Math.min(1, s.orbAnchor)
        : 0
      a[k + 1] = Math.max(y, base + pole + 0.018)
      a[k + 2] = z
      a[k + 3] = equator
      a[k + 4] = pole
      a[k + 5] = i === 0 ? 0 : random(seed, i, 5) * 2 - 1
      a[k + 6] = phase
      a[k + 7] = r
      a[k + 8] = a[k + 9] = a[k + 10] = a[k + 11] = 0
      a[k + 12] = a[k + 13] = a[k + 14] = a[k + 15] = 0
      if (contact) {
        a[k + 10] = contact.age
        a[k + 12] = contact.normal.x
        a[k + 13] = contact.normal.y
        a[k + 14] = contact.normal.z
        a[k + 15] = contact.wave * s.orbWaves
      }
      if (i >= this.ribbons && i < primary && s.orbCaustic > 0) {
        for (let j = 0; j < shadeCount; j++) {
          const id = this.casts[j]!
          if (id < 0 || a[id + 7]! < r) {
            this.casts.copyWithin(j + 1, j)
            this.casts[j] = k
            break
          }
        }
      }
    }
    if (s.orbMerge > 0 && quality > 0 && n > 1) this.link(s.orbMerge)
    const shade = this.shades
    shade.set([s.orbCaustic, mirror, Math.min(primary-this.ribbons, shadeCount), ior])
    for (let i = 0; i < shadeCount; i++) {
      const p = this.casts[i]!
      if (p < 0) break
      const k = 4 + i * 4
      shade[k] = a[p]!
      shade[k + 1] = a[p + 1]!
      shade[k + 2] = a[p + 2]!
      shade[k + 3] = a[p + 7]!
    }
  }

  /** The lowest wet place of a form, `out` of it by a share of its spread and
   * towards an angle. Where another form covers that place, its own lowest one. */
  attach(i: number, out: number, angle: number, point: Vector3) {
    const a = this.data, k = headerLength + i * sphereStride
    if (i < this.ribbons) this.profile.underside(out * Math.cos(angle), point)
    else {
      const radial = 0.5 * out
      point.set(radial * Math.cos(angle), -Math.sqrt(1 - radial * radial), radial * Math.sin(angle))
    }
    this.host = i
    return point.set(a[k]! + point.x * a[k + 3]!, a[k + 1]! + point.y * a[k + 4]!, a[k + 2]! + point.z * a[k + 3]!)
  }

  /** The place that drop number `event` leaves from. Places stay where they
   * are on a form, so that one drop after another comes from the same one. */
  private seat(s: Settings, event: number, point: Vector3) {
    const forms = Math.round(s.orbCount), places = dripPlaces(s)
    const place = (event - 1) % places, i = place % forms, seat = Math.floor(place / forms)
    const seats = Math.floor((places - 1 - i) / forms) + 1
    const near = beadNoise(s.orbSeed + 3, place), turn = beadNoise(s.orbSeed + 4, place) - 0.5
    if (i < this.ribbons) {
      const along = seats > 1 ? (2 * (seat + 0.5 + 0.7 * turn)) / seats - 1 : turn
      return this.attach(i, along * s.orbDripSpread, 0, point)
    }
    // One place at the bottom, the others round it.
    const out = s.orbDripSpread * (seat ? 0.75 + 0.25 * near : 0.3 * near)
    this.attach(i, out, (tau * (seat + 0.6 * turn)) / seats + tau * beadNoise(s.orbSeed + 5, i), point)
    const a = this.data
    for (let j = this.ribbons; j < forms; j++) {
      const k = headerLength + j * sphereStride
      const inside = Math.hypot((point.x - a[k]!) / a[k + 3]!, (point.y - a[k + 1]!) / a[k + 4]!, (point.z - a[k + 2]!) / a[k + 3]!) < 1
      if (j !== i && inside) return this.attach(j, 0, 0, point)
    }
    return point
  }

  /** Drop number `event` as it hangs at a reading of the drip clock. The point
   * is its place on the wet surface, `host` the form that has it. */
  hanging(s: Settings, event: number, phase: number, point: Vector3) {
    this.seat(s, event, point)
    return hangingDrop(s, event, phase, this.data[headerLength + this.host * sphereStride + 7]!)
  }

  /** Rendering-only shapes go after the physical contact table: a row for each
   * hanging drop, then those in the air. */
  appendBeads(s: Settings, phase: number, bodies: readonly Body[], dt: number) {
    const a = this.data
    let next = this.count
    this.forms = next
    this.hung = 0
    if (!next) return 0
    if (s.orbDrip > 0) {
      // The small ones that float along are drops as well, and swing like them.
      for (let i = Math.round(s.orbCount); i < this.forms; i++) {
        const k = headerLength + i * sphereStride
        if (a[k + 8]) continue
        const swing = Math.sin((6 + 7 * beadNoise(s.orbSeed + 8, i)) * this.time + a[k + 6]!) * (1 - dripThickness(s))
        a[k + 3]! /= Math.sqrt(1 + 0.15 * swing)
        a[k + 4]! *= 1 + 0.15 * swing
      }
      const places = dripPlaces(s), first = Math.floor(phase)
      for (let event = Math.max(1, first); event <= first + places + 1; event++) {
        if (dripMoment(s, event) <= phase || dripMoment(s, event - places) > phase || this.hung === maxDripPlaces) continue
        const point = this.bead, drop = this.hanging(s, event, phase, point)
        const n = neckStart + this.hung++ * neckStride, k = headerLength + next * sphereStride
        a.set([point.x, point.y, point.z, drop.foot, drop.top, drop.end, drop.flare, this.host, ...drop.beads], n)
        const long = 1 + 0.12 * drop.gone
        this.writeBead(next++, point.x, point.y - drop.reach, point.z, drop.radius / Math.sqrt(long), drop.radius * long,
          a[headerLength + this.host * sphereStride + 5]!)
        a.set([0, 0, 0.05 + 0.19 * drop.gone, 0.75 * drop.gone ** 3, drop.fillet], k + 8)
        a[k + 6] = event % 64
      }
    }
    a[33] = this.hung
    a[34] = this.forms
    let flying = 0
    const thick = dripThickness(s), usual = 0.5 * s.orbDripRadius, exposure = Math.min(1, s.timeScale) / 90
    for (const b of bodies) {
      if (b.suspended === undefined || b.kind !== 'drop') continue
      if (flying === maxFlyingBeads) break
      const age = b.age + dt, speed = b.v.length(), k = headerLength + next * sphereStride
      const pace = dripPace(s, b.radius), calm = Math.exp((-pace * age * (0.05 + 1.2 * thick)) / 3)
      // Drawn out by its own speed during an exposure, and thinner for it.
      const blur = Math.min(1.3 * b.radius, 0.5 * speed * exposure), r = b.radius * (1 + blur / b.radius) ** -0.3
      this.writeBead(next++, b.p.x + b.v.x * dt, b.p.y + b.v.y * dt, b.p.z + b.v.z * dt, r, b.radius ** 3 / r ** 2, b.suspended)
      a.set([0, pace * age, (b.radius > usual ? 0.24 : 0.32) * calm, b.radius > usual ? 0.75 * Math.exp(-0.9 * pace * age) : 0], k + 8)
      a.set(speed > 1e-4 ? [b.v.x / speed, b.v.y / speed, b.v.z / speed, blur] : [0, -1, 0, 0], k + 12)
      a[k + 6] = (b.radius * 7919) % 1 * 64
      flying++
    }
    this.count = next
    a[16] = next
    return flying
  }

  private writeBead(i: number, x: number, y: number, z: number, r: number, h: number, tint: number) {
    this.data.set([x, y, z, r, h, tint, 0, r], headerLength + i * sphereStride)
  }

  // Form symmetric pairs. Each draw has at most two implicit surfaces.
  // No frame history or ordering dependency survives a scrub or recall.
  private link(strength: number) {
    const a = this.data
    this.nearest.fill(-1)
    this.gaps.fill(Infinity)
    this.second.fill(Infinity)
    for (let i = this.ribbons; i < this.count; i++) {
      const p = headerLength + i * sphereStride
      for (let j = i + 1; j < this.count; j++) {
        const q = headerLength + j * sphereStride
        const r = Math.min(a[p + 7]!, a[q + 7]!)
        const dx = a[p]! - a[q]!,
          dy = a[p + 1]! - a[q + 1]!,
          dz = a[p + 2]! - a[q + 2]!
        const sq = dx * dx + dy * dy + dz * dz
        const extent = Math.max(a[p + 3]!, a[p + 4]!) + Math.max(a[q + 3]!, a[q + 4]!) + r * strength
        if (sq > extent * extent || sq < 1e-10) continue
        const distance = Math.sqrt(sq)
        const y = dy / distance
        const cut = (k: number) => 1 / Math.sqrt((1 - y * y) / a[k + 3]! ** 2 + (y * y) / a[k + 4]! ** 2)
        const gap = (distance - cut(p) - cut(q)) / r
        if (gap > strength || gap < -1.92) continue
        const cost = Math.abs(gap + 0.48)
        this.consider(i, j, cost)
        this.consider(j, i, cost)
      }
    }
    for (let i = 0; i < this.count; i++) {
      const j = this.nearest[i]!
      if (j <= i || this.nearest[j] !== i) continue
      const p = headerLength + i * sphereStride
      const q = headerLength + j * sphereStride
      // A third drop can win by a fraction of a millimetre. Ease the neck
      // to zero as the two costs meet, before it moves to the new partner.
      // Costs are measured in radii of the smaller drop, independent of age.
      const margin = Math.min(this.second[i]! - this.gaps[i]!, this.second[j]! - this.gaps[j]!)
      const t = Math.min(1, margin / 0.16)
      const softness = strength * Math.min(a[p + 7]!, a[q + 7]!) * t * t * (3 - 2 * t)
      if (softness < 0.00001) continue
      a[p + 8] = j + 1
      a[p + 9] = softness
      a[q + 8] = -1
    }
  }

  private consider(i: number, j: number, cost: number) {
    if (cost < this.gaps[i]!) {
      this.second[i] = this.gaps[i]!
      this.gaps[i] = cost
      this.nearest[i] = j
    } else if (cost < this.second[i]!) this.second[i] = cost
  }
}

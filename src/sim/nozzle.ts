import { defineDials } from '@waterfallsim/sdk/parameters/dials'

export const nozzle = defineDials({
  laminar: [
    0,
    'Laminar flow',
    0,
    100,
    1,
    '%',
    'Smooth the falling sheet into a clearer jet. Rocks still separate and redirect the stream.',
  ],
  laminarReach: [
    76,
    'Clear length',
    0,
    100,
    1,
    '%',
    'Move the end of the smooth core down the fall. Breakup returns gradually below this point.',
  ],
  laminarRipple: [
    18,
    'Capillary ripple',
    0,
    100,
    1,
    '%',
    'Raise fine rings on the clear jet near its breakup point. Surface tension and viscosity change their spacing and strength.',
  ],
  sputter: [
    0,
    'Sputter',
    0,
    100,
    1,
    '%',
    'Interrupt the feed with timed bursts. Full depth shuts the flow between bursts.',
  ],
  sputterHz: [
    2.3,
    'Burst rate',
    0.1,
    12,
    0.01,
    'Hz',
    'Set bursts per second before irregularity. Travel delay carries the pattern from the lip toward the pool.',
  ],
  sputterDuty: [
    45,
    'Open time',
    5,
    95,
    1,
    '%',
    'Keep the valve open for this fraction of each cycle. Lower values deliver shorter spurts.',
  ],
  sputterDrift: [
    12,
    'Irregularity',
    0,
    100,
    1,
    '%',
    'Vary the spacing and length of the bursts over time. Zero locks the rhythm.',
  ],
  jetSpray: [
    0,
    'Spray amount',
    0,
    100,
    1,
    '%',
    'Break off a spray from the moving water. The valve, flow and ice fraction control how much water leaves.',
  ],
  jetRelease: [
    9,
    'Release height',
    0,
    96,
    1,
    '%',
    'Place the spray source this far from the lip toward the pool.',
  ],
  jetSpeed: [
    3.2,
    'Launch speed',
    0,
    15,
    0.05,
    'm/s',
    'Set the outward speed before gravity and air resistance bend the spray.',
  ],
  jetAim: [0, 'Aim', -180, 180, 1, '°', 'Turn the spray left or right. Zero aims away from the cliff.'],
  jetLift: [
    12,
    'Elevation',
    -85,
    85,
    1,
    '°',
    'Positive angles send the spray above the outlet. Negative angles aim it toward the water.',
  ],
  jetCone: [
    34,
    'Fan angle',
    0,
    90,
    1,
    '°',
    'Spread droplets away from the aim direction. Zero concentrates the stream.',
  ],
  jetAspect: [
    35,
    'Fan height',
    0,
    100,
    1,
    '%',
    'Flatten the spray into a thin fan or expand it into a circular cone.',
  ],
  jetRim: [
    12,
    'Hollow core',
    0,
    100,
    1,
    '%',
    'Move droplets toward the edge of the spray cone. Full strength leaves an open middle.',
  ],
})
export type Nozzle = typeof nozzle.defaults

const smooth = (v: number) => {
  const t = Math.max(0, Math.min(1, v))
  return t * t * (3 - 2 * t)
}

// Continuous phase modulation, with no mutable random state. The maximum
// drift derivative is below one, so the valve never reverses or double-fires.
export function sputterValve(time: number, s: Nozzle) {
  if (!s.sputter) return 1
  const x = time * s.sputterHz
  const a = x + 0.01 * s.sputterDrift * (0.183 * Math.sin(1.17 * x) + 0.136 * Math.sin(3.09 * x))
  const duty = s.sputterDuty * 0.01
  const edge = Math.min(0.046, 0.48 * duty, 0.48 * (1 - duty))
  const dist = Math.abs(a - Math.floor(a + 0.5))
  return 1 - 0.01 * s.sputter * smooth((dist - 0.5 * duty + edge) / (2 * edge))
}

export function clearCore(h: number, s: Nozzle) {
  return 0.01 * s.laminar * (1 - smooth((h - s.laminarReach * 0.01) / 0.17))
}

// Local elliptical cone. Yaw zero points out into the pool, positive pitch
// lifts the centreline. Area sampling is uniform on the full round cone.
export function sprayDirection(
  azimuth: number,
  aperture: number,
  s: Nozzle,
): readonly [number, number, number] {
  const rad = Math.PI / 180
  const yaw = s.jetAim * rad,
    pitch = s.jetLift * rad
  const hollow = s.jetRim * 0.01
  const c = 1 - (1 - Math.cos(s.jetCone * rad)) * (hollow * hollow + (1 - hollow * hollow) * aperture)
  const r = Math.sqrt(Math.max(0, 1 - c * c))
  const u = r * Math.cos(azimuth),
    v = r * Math.sin(azimuth) * s.jetAspect * 0.01
  const w = Math.sqrt(Math.max(0, 1 - u * u - v * v))
  const z = w * Math.cos(pitch) - v * Math.sin(pitch)
  return [
    u * Math.cos(yaw) + z * Math.sin(yaw),
    v * Math.cos(pitch) + w * Math.sin(pitch),
    z * Math.cos(yaw) - u * Math.sin(yaw),
  ]
}

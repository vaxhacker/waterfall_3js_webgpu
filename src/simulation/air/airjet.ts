/**
 * The wind machine: its settings, its presets, and the push of its air on a
 * point. The shaders use the same cone.
 */
import { defineDials } from '../settings/dials'
import type { Settings } from '../settings/settings'

export const airjet = defineDials({
  fanPower: [
    0,
    'Wind machine',
    0,
    32,
    0.05,
    'm/s',
    'Push airborne drops, foliage, objects and fine particles in a local cone of air. Zero disables the fan.',
  ],
  fanX: [-4, 'Fan X', -14, 14, 0.05, 'm', 'Move the fan across the banks.'],
  fanY: [1.8, 'Fan height', 0, 14, 0.05, 'm', 'Raise the cone to catch the crown or aim it at the surface.'],
  fanZ: [1, 'Fan Z', -12, 20, 0.05, 'm', 'Move the fan from upstream to the foreground.'],
  fanYaw: [
    0,
    'Fan direction',
    -180,
    180,
    1,
    '°',
    'Point across the scene at zero. A quarter turn points downstream.',
  ],
  fanTilt: [
    6,
    'Fan tilt',
    -85,
    85,
    1,
    '°',
    'Lift the air stream, or aim downward to press mist toward the water.',
  ],
  fanLength: [10, 'Throw distance', 0.25, 32, 0.05, 'm', 'Set where the jet loses its forward speed.'],
  fanRadius: [0.9, 'Fan radius', 0.05, 6, 0.01, 'm', 'Set the width at the outlet, before the air spreads.'],
  fanSpread: [
    16,
    'Air cone',
    0,
    55,
    0.1,
    '°',
    'Open the cone as the air travels. The outer edge fades smoothly.',
  ],
  fanPulse: [
    0.28,
    'Fan pulse',
    0,
    1,
    0.01,
    '',
    'Vary local air speed from a constant breeze to separated gusts.',
  ],
  fanHz: [0.34, 'Gust frequency', 0, 8, 0.005, 'Hz', 'Set the rate of local gusts on simulation time.'],
  fogClouds: [
    0,
    'Fog machine',
    0,
    2048,
    1,
    '',
    'Set how many soft, moving billows the nozzle emits. Zero skips the draw.',
  ],
  fogJetX: [-3, 'Nozzle X', -14, 14, 0.05, 'm', 'Slide the fog source across the waterfall.'],
  fogJetY: [
    0.36,
    'Nozzle height',
    0,
    14,
    0.05,
    'm',
    'Place fog near the pool, among the branches or high above the lip.',
  ],
  fogJetZ: [-0.44, 'Nozzle Z', -12, 20, 0.05, 'm', 'Move the source upstream or out toward the camera.'],
  fogYaw: [
    0,
    'Fog direction',
    -180,
    180,
    1,
    '°',
    'Rotate the nozzle from across the pool toward the foreground.',
  ],
  fogTilt: [2, 'Fog tilt', -85, 85, 1, '°', 'Point the stream up or down independently of the fan.'],
  fogJetSpeed: [
    2.65,
    'Fog launch',
    0,
    14,
    0.05,
    'm/s',
    'Set initial nozzle speed. The fan and the prevailing breeze bend the plume after launch.',
  ],
  fogJetLife: [
    4.4,
    'Fog hang time',
    0.2,
    15,
    0.05,
    's',
    'Let puffs drift a little longer before they disperse.',
  ],
  fogLift: [
    0.13,
    'Fog buoyancy',
    -0.7,
    2,
    0.01,
    'm/s',
    'Warm vapor rises and cool vapor settles toward the surface.',
  ],
  fogSpread: [0.48, 'Plume width', 0, 3, 0.01, 'm/s', 'Spread puffs sideways as they age.'],
  fogExpansion: [0.66, 'Billow size', 0.03, 2.2, 0.01, 'm', 'Set how large each expanding cloud becomes.'],
  fogJetOpacity: [
    0.33,
    'Fog output',
    0,
    2,
    0.01,
    '×',
    'Raise the optical density without changing the number of puffs.',
  ],
  fogHz: [
    0.37,
    'Fog cycle',
    0,
    6,
    0.005,
    'Hz',
    'Set the number of bursts per second. Zero leaves the nozzle open.',
  ],
  fogDuty: [
    0.68,
    'Fog duty',
    0.04,
    1,
    0.01,
    '',
    'Set how long the nozzle stays open per cycle. Existing puffs drift on between bursts.',
  ],
  fogTint: [204, 'Vapor hue', 0, 360, 1, '°', 'Color the light scattered by the plume.'],
  fogColor: [
    0.18,
    'Vapor color',
    0,
    1,
    0.01,
    '',
    'Blend from scene lighting alone to strongly colored vapor.',
  ],
  fogLamp: [
    0.26,
    'Vapor glow',
    0,
    4,
    0.01,
    '×',
    'Scatter extra light inside the plume for a backlit stage effect.',
  ],
})

export const airRecipes = {
  'Cross breeze': {
    fanPower: 9,
    fanRadius: 1.45,
    fanSpread: 22,
    fanTilt: 13,
    fanZ: 0.12,
    fanPulse: 0.51,
    fanHz: 0.21,
  },
  'Dry ice': {
    fogClouds: 262,
    fogLift: -0.12,
    fogJetY: 0.19,
    fogExpansion: 0.92,
    fogJetLife: 6.4,
    fogJetSpeed: 3.9,
    fogTilt: 3,
    fogColor: 0.15,
    fogDuty: 1,
  },
  'Stage left': {
    fanPower: 7.2,
    fanZ: -1.1,
    fanTilt: 28,
    fanPulse: 0.69,
    fogClouds: 172,
    fogLift: 0.45,
    fogJetLife: 3.32,
    fogJetOpacity: 0.61,
    fogDuty: 0.44,
    fogHz: 0.49,
    fogColor: 0.83,
    fogLamp: 1.2,
    fogTint: 291,
  },
  Off: { fanPower: 0, fogClouds: 0 },
} satisfies Record<string, Partial<Settings>>

/** Whether the wind, or a wind machine that pulses, keeps plants moving. */
export const plantsSway = (s: Settings) => !!(s.sway || (s.fanPower && s.fanPulse && s.fanHz))

const radians = Math.PI / 180
function direction(yaw: number, tilt: number) {
  const h = Math.cos(radians * tilt)
  return [h * Math.cos(radians * yaw), Math.sin(radians * tilt), h * Math.sin(radians * yaw)] as const
}
// Evaluate the pulse and the two angles only once per physics step. The
// shader uses the same falloff, orientation and simulation clock.
export function fanField(s: Settings, t: number) {
  const [x, y, z] = direction(s.fanYaw, s.fanTilt)
  const pulse = s.fanHz ? 1 - s.fanPulse * (0.5 - 0.5 * Math.cos(2 * Math.PI * s.fanHz * t)) : 1
  return { x, y, z, speed: pulse * s.fanPower, spread: Math.tan(s.fanSpread * radians) }
}
export function fanSpeed(s: Settings, f: ReturnType<typeof fanField>, x: number, y: number, z: number) {
  const dx = x - s.fanX,
    dy = y - s.fanY,
    dz = z - s.fanZ
  const d = dx * f.x + dy * f.y + dz * f.z
  if (d < 0 || d >= s.fanLength) return 0
  const size = s.fanRadius + f.spread * d
  const radius2 = Math.max(0, dx * dx + dy * dy + dz * dz - d * d)
  if (radius2 >= size * size) return 0
  const taper = 1 - (d * d) / (s.fanLength * s.fanLength)
  return f.speed * taper * taper * (1 - radius2 / (size * size)) ** 2
}
export function airjetUniforms(s: Settings, t: number) {
  const f = fanField(s, t)
  return [
    s.fanX,
    s.fanY,
    s.fanZ,
    f.speed,
    f.x,
    f.y,
    f.z,
    s.fanLength,
    s.fanRadius,
    f.spread,
    s.fogSpread,
    s.fogExpansion,
    s.fogJetX,
    s.fogJetY,
    s.fogJetZ,
    s.fogJetSpeed,
    ...direction(s.fogYaw, s.fogTilt),
    s.fogLift,
    s.fogJetLife,
    s.fogJetOpacity,
    s.fogHz,
    s.fogDuty,
    s.fogTint / 360,
    s.fogColor,
    s.fogLamp,
    0,
  ]
}

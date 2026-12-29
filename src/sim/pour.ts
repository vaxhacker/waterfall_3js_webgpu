import { syrupDrag } from '@waterfallsim/studio/scene/syrup'
import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { Vector3 } from 'three'

export const nozzles = ['Stream', 'Fan', 'Shower', 'Helix', 'Fountain'] as const
export const pourDefaults = {
  nozzle: 'Stream' as (typeof nozzles)[number],
  pourLocked: false,
  pourX: 0,
  pourZ: 4,
  pourHeight: 3.2,
  pourSpeed: 2.2,
  pourWidth: 0.06,
  pourTilt: 0,
  pourHeading: 0,
  pourSpread: 3,
  pourSpin: 0.6,
  pourJets: 5,
  pourPulse: 0,
  pourRate: 1,
  pourSize: 1,
  pourWobble: 0.05,
}
export const pourControls = {
  pourX: ['Source X', -10, 10, 0.05, 'm'],
  pourZ: ['Source Z', -24, 15, 0.05, 'm'],
  pourHeight: ['Nozzle height', 0.25, 10, 0.05, 'm'],
  pourSpeed: ['Exit speed', 0.1, 14, 0.1, 'm/s'],
  pourWidth: ['Nozzle radius', 0.01, 1, 0.01, 'm'],
  pourTilt: ['Jet tilt', 0, 170, 1, '°'],
  pourHeading: ['Bearing', -180, 180, 1, '°'],
  pourSpread: ['Cone angle', 0, 65, 1, '°'],
  pourSpin: ['Swirl speed', -3, 3, 0.01, 'Hz'],
  pourJets: ['Outlet count', 1, 18, 1, ''],
  pourPulse: ['Pulse depth', 0, 1, 0.01, ''],
  pourRate: ['Pulse rate', 0.05, 6, 0.05, 'Hz'],
  pourSize: ['Drop scale', 0.1, 2, 0.01, '×'],
  pourWobble: ['Jet breakup', 0, 1, 0.01, ''],
} as const
export const pourAdvice: Record<keyof typeof pourDefaults, string> = {
  nozzle: 'Choose a round jet, flat fan, shower head, twisted strands or fountain.',
  pourLocked: 'Keep pouring from a fixed nozzle. Drag across the scene with Pour to move the source.',
  pourX: 'Place a continuous pour left or right of the pool centre.',
  pourZ: 'Place the pour along the river or pool. Negative values reach upstream.',
  pourHeight: 'Set the height of the outlet above water or exposed rock.',
  pourSpeed: 'Increase the speed at which drops leave the nozzle.',
  pourWidth: 'Change the opening of the nozzle or the radius of the outlet ring.',
  pourTilt: 'Zero points down. At 90° the jet leaves horizontally. Fountain uses the opposite tilt.',
  pourHeading: 'Aim the tilted nozzle around the vertical axis. Zero points toward the falls.',
  pourSpread: 'Open the angle between outer spray paths and the centre.',
  pourSpin: 'Spin helix and fountain outlets in either direction.',
  pourJets: 'Divide the stream between this many shower, helix or fountain outlets.',
  pourPulse: 'Rhythmically vary discharge. Full modulation briefly shuts off the jet.',
  pourRate: 'Set pulses per second of simulation time.',
  pourSize: 'Scale the drop radius distribution for this nozzle.',
  pourWobble: 'Increase velocity scatter. Tension and viscosity keep streams together.',
}
export const pourRecipes = {
  Silk: { discharge: 1.3, pourWidth: 0.04, pourSpread: 1, pourWobble: 0.02, pourSize: 1.25 },
  Rainhead: {
    nozzle: 'Shower',
    pourWidth: 0.68,
    pourJets: 16,
    pourSpeed: 1.5,
    pourSize: 0.48,
    pourSpread: 9,
    discharge: 1.7,
  },
  Curtain: {
    nozzle: 'Fan',
    pourWidth: 0.85,
    pourTilt: 20,
    pourSpeed: 4,
    pourSpread: 24,
    discharge: 2.4,
    pourSize: 0.69,
  },
  'Double helix': {
    nozzle: 'Helix',
    pourWidth: 0.36,
    pourHeight: 5,
    pourSpeed: 2.6,
    pourSpin: 0.92,
    pourJets: 2,
    pourSpread: 3,
    discharge: 1.7,
  },
  Lotus: {
    nozzle: 'Fountain',
    pourWidth: 0.24,
    pourHeight: 0.38,
    pourSpeed: 6.6,
    pourSpin: 0.17,
    pourJets: 7,
    pourSpread: 24,
    pourPulse: 0.55,
    pourRate: 0.48,
    discharge: 2.2,
    pourSize: 0.76,
  },
} satisfies Record<string, Partial<Settings>>

const tau = 2 * Math.PI
export const pourRate = (s: Settings, time: number) =>
  560 * s.discharge * (1 - s.pourPulse * (0.5 - 0.5 * Math.cos(tau * time * s.pourRate)))

export function pourDrop(s: Settings, time: number, sequence: number, origin: Vector3, random: () => number) {
  const a = (s.pourHeading * Math.PI) / 180
  const theta = ((s.nozzle === 'Fountain' ? 180 - s.pourTilt : s.pourTilt) * Math.PI) / 180
  const axis = new Vector3(Math.sin(a) * Math.sin(theta), -Math.cos(theta), -Math.cos(a) * Math.sin(theta))
  const side = new Vector3(Math.cos(a), 0, Math.sin(a))
  const up = new Vector3().crossVectors(axis, side)
  const ring = s.nozzle === 'Helix' || s.nozzle === 'Fountain'
  const angle = ring
    ? tau * (sequence / s.pourJets + time * s.pourSpin)
    : s.nozzle === 'Shower'
      ? sequence * 2.39996323
      : random() * tau
  const radius = ring
    ? 1
    : s.nozzle === 'Shower'
      ? Math.sqrt((sequence + 0.5) / s.pourJets)
      : Math.sqrt(random())
  const u = s.nozzle === 'Fan' ? random() * 2 - 1 : Math.cos(angle) * radius
  const v = s.nozzle === 'Fan' ? (random() - 0.5) * 0.048 : Math.sin(angle) * radius
  const radial = side.clone().multiplyScalar(u).addScaledVector(up, v)
  const position = origin.clone().addScaledVector(radial, s.pourWidth)
  const scatter = s.pourWobble / (1 + Math.log10(1 + s.viscosity) * 0.45 + s.tension * 0.003)
  const velocity = axis
    .addScaledVector(radial, Math.tan((s.pourSpread * Math.PI) / 180))
    .addScaledVector(side, scatter * (random() - 0.5))
    .addScaledVector(up, scatter * (random() - 0.5))
    .normalize()
    .multiplyScalar(s.pourSpeed / Math.sqrt(syrupDrag(s)))
  return { position, velocity }
}

/** Only a coarse, fast contact raises a resolvable rim. The ordinary wave
 * impulse still runs for fine spray. Use the normal speed and diameter for
 * Weber and Reynolds numbers, converting mN/m and mPa·s to SI. The roll-off
 * and size limits are visual approximations for the shared crown mesh. */
export function pourCrown(s: Settings, radius: number, speed: number) {
  if (speed < .5 || speed * radius < .12 || s.freeze >= 100) return 0
  const rhoUD = s.density * speed * (2 * radius)
  const weber = rhoUD * speed / (.001 * s.tension)
  const reynolds = rhoUD / (.001 * s.viscosity)
  const mobile = (1 - s.freeze / 100) * (1 - shareOf(s, 'Sand'))
  const size = mobile * Math.min(.36, 1.4 * speed * radius) / (1 + 80 / weber + 500 / reynolds)
  return size >= .1 ? size : 0
}

/** One crown for the cluster of parcels striking the same patch. Keep the
 * birth point and time fixed while it opens. Manual wakes have priority.
 * Use simulation time even when a display frame fills the pressure queue. */
export function pourWakeSlot(s: Settings, rings: Float32Array, pourMask: number, time: number, p: Vector3) {
  let oldest = -1, slot = -1
  for (let i = 0; i < rings.length; i += 4) {
    const size = rings[i + 3] ?? 0
    const age = size ? time - (rings[i + 2] ?? 0) : Infinity
    if (age < .32) {
      const dx = p.x - (rings[i] ?? 0), dz = p.z - (rings[i + 1] ?? 0)
      if (dx * dx + dz * dz < .55 ** 2) return -1
    }
    if (age <= oldest) continue
    // Match crownVS. A busy outlet must let another jet's crown finish.
    const lifetime = .46 * Math.sqrt(size * s.crown * 9.81 / s.gravity)
    const hold = pourMask & (1 << (i / 4)) ? .6 : 2.6 * Math.max(1, s.rippleDecay)
    if (age >= Math.max(hold, lifetime)) {
      oldest = age
      slot = i / 4
    }
  }
  return slot
}

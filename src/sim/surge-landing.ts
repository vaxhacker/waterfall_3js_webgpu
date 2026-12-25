import { landedShare } from './boil-away'
import type { CascadeTransit } from './cascade'
import { designSurface, smooth } from './designer-flow'
import { shareOf } from './liquid-mix'
import { fallTime, LIP } from './nappe'
import { outlet } from './rock-contact'
import type { Settings } from './settings'
import { surgeLooks } from './surge-kinds'
import { Surges } from './surges'
import type { Terrain } from './terrain'

/** Recent water contacts in world metres. Time is the end of the simulation
 * tick, strength is in [0,1] and across is the original place on the lip. */
export interface SurgeLanding {
  readonly time: number
  readonly x: number
  readonly z: number
  readonly strength: number
  readonly radius: number
  readonly across: number
  /** The splash clock at contact and its conversion to seconds at that instant. */
  readonly splash: number
  readonly secondsPerFlight: number
}

const lifetime = 5
const historyLimit = 32
// A rock can sit in the middle of a broad push, with narrow channels on
// either side. Sample those at contact only. The triangular weights sum
// to (slices + 1)² even when the samples over dry ground contribute zero.
const slices = 8

/** Sample across the push, so a narrow slit through its middle need not
 * swallow the whole thing. Follow the projected sheet through the actual
 * bend, spread, wind and delayed flow. Strike the nearest wet sample if
 * the centre of mass would fall on a bank. */
export function landSurges(history: SurgeLanding[], surges: Surges, s: Settings, transit: CascadeTransit,
  time: number, dt: number, level: number, terrain?: Terrain) {
  while (history.length && time - history[0]!.time >= lifetime) history.shift()
  if (s.realSurges <= 0 || s.realHeight <= LIP || s.hardFloor || s.freeze >= 30 ||
    s.look !== 'Photorealistic' && s.look !== 'Ultra photorealistic') return
  const pushes = surges.arriving(s, dt)
  if (!pushes?.length) return
  // Match surgeAmount, whiteIce and the mean at the bottom of surgeDust.
  const tall = Math.min(1, .31 * Math.log2(s.realHeight / LIP))
  const water = shareOf(s, 'Water') * (1 - smooth(4, 94, s.freeze)) * (1 - smooth(0, 30, s.freeze))
  const dust = surgeLooks[s.surgeKind].dust ?? 0
  const whole = Math.max(0, 1 - 1.5 * (dust + (1 - dust) * s.surgeBreak))
  const amount = s.realSurges * tall * water * whole * landedShare(s)
  if (amount <= 0) return
  const surface = designSurface(s, time, transit), row = surface.station(1)
  if (row.speed <= .01 || transit.discharge(0) === 0) return
  // Splash families run on drawn flights, even when the sheet falls more slowly.
  // Only a forward crossing can reach here, so its speed is strictly positive.
  const flight = fallTime(s)
  const splash = transit.paceUniforms(s, time, flight)[1]!
  const secondsPerFlight = flight / s.fallDirection
  const wet = (x: number, z: number) => !terrain || terrain.at(x, z) <= level
  const half = (s.riverEnabled || s.region === 'Power station' ? 1.95 : 1.815) * s.lip
  for (const [across, , size] of pushes) {
    let x = 0, z = 0, mass = 0
    const lanes = []
    for (let i = -slices; i <= slices; i++) {
      // Metres along the lip, as in surgeSent and rock-contact.ts.
      const along = 1.7 * across * s.lip + .62 * size * i / slices
      if (Math.abs(along) > half) continue
      const lane = surface.filament(along / (3.63 * s.lip))(row)
      const px = outlet.x + lane.x, pz = outlet.z + lane.z + .12
      if (lane.cover <= 0 || !wet(px, pz)) continue
      const weight = lane.cover * (slices + 1 - Math.abs(i))
      mass += weight
      x += px * weight
      z += pz * weight
      lanes.push({ x: px, z: pz })
    }
    if (!mass) continue
    x /= mass
    z /= mass
    if (!wet(x, z)) {
      const distance = (p: { x: number, z: number }) => (p.x - x) ** 2 + (p.z - z) ** 2
      const nearest = lanes.reduce((a, b) => distance(a) < distance(b) ? a : b)
      x = nearest.x
      z = nearest.z
    }
    const strength = Math.min(1, amount * row.speed * size * mass / (slices + 1) ** 2 * Math.min(1.5, s.fallDirection))
    if (strength < .001) continue
    const radius = Math.min(.72, .18 + .23 * size * row.span / s.lip)
    history.push({ time, x, z, strength, radius, across, splash, secondsPerFlight })
    if (history.length > historyLimit) history.shift()
  }
}

/** Most recent first. Empty slots end the shader loop. Never consume the
 * history while rendering a reflection, another exposure or a paused frame. */
export function writeSurgeLandings(data: Float32Array, start: number, history: readonly SurgeLanding[],
  time: number, splash: number) {
  const clocks = start + Surges.most * 4
  const end = clocks + Surges.most * 2
  let at = start, clock = clocks
  for (let i = history.length - 1; i >= 0 && at < clocks; i--) {
    const hit = history[i]!, age = time - hit.time
    if (age < 0 || age >= lifetime) continue
    data[at++] = hit.x
    data[at++] = hit.z
    data[at++] = age
    data[at++] = hit.strength
    // Subtract before rounding to f32 so a long-running scene keeps short delays.
    data[clock++] = splash - hit.splash
    data[clock++] = hit.secondsPerFlight
  }
  data.fill(0, at, clocks)
  data.fill(0, clock, end)
  return end
}

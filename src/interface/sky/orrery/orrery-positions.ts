import { wrapDegrees } from '../../../simulation/sky/orrery/orrery'
import type { Settings } from '../../../simulation/settings/settings'
import type { Body } from '../../../simulation/sky/orrery/sky-edit'
import { inFrame, skyAt, type Sky, type SkyCamera } from '../../../simulation/sky/orrery/sky-state'

export const bodyColors = { sun: '#ffcb6a', moon: '#ecf0fa', planet: '#7fe0c8', B: '#ff9e60', C: '#adcaff', lunar: '#ffcded' }
/** A signed reading with a true minus and no negative zero. */
export function signed(n: number, digits = 1) {
  const text = Math.abs(n).toFixed(digits)
  return (n < 0 && Number(text) ? '−' : '+') + text
}
const order = ['sun', 'moon', 'planet', 'B', 'C', 'lunar'] as const
const faces = new Set(['Gas giant', 'Ocean', 'Ember', 'Ice', 'Cratered'])

export type BodyState = 'Light off' | 'Radius off' | 'At observer' | 'Below horizon' | 'Out of frame' | 'In frame' | 'Up'

/** Names and states for the readings, shared by the dial, the window on
 * the sky and the table beneath them. */
export function skyMarks(s: Settings, sky: Sky, camera?: SkyCamera) {
  return order.map((id: Body) => {
    const body = sky.bodies[id]
    const star = id === 'sun' || id === 'B' || id === 'C'
    const name = id === 'sun' ? 'Sun' : id === 'lunar' ? 'Great Moon'
      : id === 'moon' ? faces.has(s.moonType) ? 'Moon' : s.moonType
      : id === 'planet' ? faces.has(s.planetType) ? 'Planet' : s.planetType : `Sun ${id}`
    const label = id === 'planet' ? `Planet · ${s.planetType}` : id === 'moon' ? `Moon · ${s.moonType}` : name
    const state: BodyState = !body.on ? star ? 'Light off' : 'Radius off'
      : !body.radius ? 'At observer'
      : body.altitude <= -body.radius ? 'Below horizon'
      : !camera ? 'Up' : inFrame(camera, body.axis, body.radius) ? 'In frame' : 'Out of frame'
    return { ...body, star, name, label, state, color: bodyColors[id] }
  })
}
export type SkyMark = ReturnType<typeof skyMarks>[number]
/** The size each body has out of the box, where its model looks normal. */
const usual = { sun: .86, moon: 3, planet: 7, B: 3.1, C: 1.8, lunar: 9 }
const starTone = (hue: number, tint: number) => `hsl(${hue} ${(tint * 90).toFixed(0)}% ${(96 - tint * 16).toFixed(0)}%)`

/** What the small model of a body shows of the real one: its style, color,
 * size, the lit side and the shape. */
export function bodyModel(s: Settings, mark: SkyMark, sky: Sky) {
  const { id } = mark
  const free = !!sky.orbit && !s.orreryPhaseLock && id !== 'lunar'
  const phase = id === 'planet' ? s.planetPhase : id === 'moon' ? s.moonPhase : s.lunarPhase
  const planet = id === 'planet'
  return {
    surface: planet ? s.planetType : id === 'moon' ? s.moonType : 'Cratered',
    tone: id === 'B' ? starTone(s.sunBHue, s.sunBTint) : id === 'C' ? starTone(s.sunCHue, s.sunCTint) : '#fffdf2',
    // Light from the orbits comes from the side the Sun is on.
    right: free ? wrapDegrees(sky.bodies.sun.azimuth - mark.azimuth) > 0 : phase > 0,
    flat: planet ? s.worldFlattening : 0, turn: planet ? s.earthLongitude + 180 : 0,
    tilt: planet ? s.earthTilt : id === 'lunar' ? s.lunarRoll : 0, rings: planet ? s.rings : 0, clouds: planet && s.planetType === 'Earth' ? s.earthClouds : 0,
    tint: planet && s.worldTint > .02 ? `hsl(${s.worldHue} 70% 50% / ${s.worldTint})` : id === 'lunar' ? `hsl(${s.lunarHue} 50% 60% / .35)` : undefined,
    scale: 1 + .24 * Math.log((mark.radius + .4) / (usual[id] + .4)),
  }
}

export const readSky = (s: Settings, seconds: number, camera?: SkyCamera) => {
  const sky = skyAt(s, seconds)
  return { sky, marks: skyMarks(s, sky, camera) }
}

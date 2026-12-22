import type { Settings } from '../sim/settings'
import type { Body } from '../sim/sky-edit'
import { inFrame, skyAt, type Sky, type SkyCamera } from '../sim/sky-state'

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
    const name = id === 'sun' ? 'Sun' : id === 'lunar' ? 'Great moon'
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
export const readSky = (s: Settings, seconds: number, camera?: SkyCamera) => {
  const sky = skyAt(s, seconds)
  return { sky, marks: skyMarks(s, sky, camera) }
}

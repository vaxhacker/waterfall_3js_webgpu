import { manualSky, orreryAt } from '../sim/orrery'
import type { Body } from '../sim/sky-edit'
import type { Settings } from '../sim/settings'
import { companionAt } from '../sim/suns'
import { greatMoonAt } from '../sim/veil'

const colors = { sun: '#ffcb6a', moon: '#ecf0fa', planet: '#7df1d7', B: '#ff9e60', C: '#adcaff', lunar: '#ffcded' }
const rad = Math.PI / 180
const faces = new Set(['Gas giant', 'Ocean', 'Ember', 'Ice', 'Cratered'])

/** Azimuth is always the tip of the pointer. Park each handle partway
 * down its own hand. During a conjunction, stagger the handles along the
 * stem, then fan them to either side with a short leader if necessary. */
function layout() {
  const used: { x: number, y: number }[] = []
  return (angle: number, altitude: number) => {
    const radius = Math.min(105, Math.max(46, 105 - .7 * altitude))
    for (const offset of [0, 23, -23, 46, -46, 69, -69, 92, -92]) {
      const a = (angle + offset) * rad
      for (const r of [radius, 105, 66, 46, 86]) {
        const point = { x: r * Math.sin(a), y: -r * Math.cos(a) }
        if (used.every(p => Math.hypot(p.x - point.x, p.y - point.y) >= 37)) {
          used.push(point)
          return { ...point, offset }
        }
      }
    }
    return { x: 0, y: -105, offset: 0 }
  }
}

export function positions(s: Settings, seconds: number, selected: Body) {
  const orbit = s.orreryEnabled ? orreryAt(s, seconds) : undefined
  const frame = orbit ?? manualSky(s, seconds)
  const marks = layout()
  const item = (id: Body, name: string, disc: typeof frame.star, light: number, on: boolean) => {
    const { azimuth, altitude, radius } = disc
    const below = altitude <= -radius
    const status = !on ? id === 'sun' || id === 'B' || id === 'C' ? 'Light off' : 'Radius off'
      : below ? 'Below horizon' : !radius ? 'At observer' : light < .005 ? 'Unlit' : ''
    const label = id === 'planet' ? `Planet · ${s.planetType}` : id === 'moon' ? `Moon · ${s.moonType}` : name
    const handle = marks(azimuth, altitude)
    return { id, name, label, azimuth, altitude, radius, light, status, handle, color: colors[id] }
  }
  const { star, planet, moon } = frame
  const bodies = [
    item('sun', 'Sun', star, 1 - frame.hidden, s.sunlight > 0),
    item('moon', faces.has(s.moonType) ? 'Moon' : s.moonType, moon, moon.phase, !!moon.radius),
    item('planet', faces.has(s.planetType) ? 'Planet' : s.planetType, planet, planet.phase,
      !!(orbit ? s.orreryPlanetRadius : s.planet)),
  ]
  for (const id of ['B', 'C'] as const) {
    const on = s[`sun${id}Power`] > 0
    if (!on && selected !== 'B' && selected !== 'C') continue
    const disc = companionAt(s, id, orbit)
    bodies.push(item(id, `Sun ${id}`, disc, disc.daylight, on))
  }
  if (s.lunarRadius || selected === 'lunar') {
    const disc = greatMoonAt(s, orbit)
    const phase = .5 + .5 * Math.cos(s.lunarPhase * rad)
    bodies.push(item('lunar', 'Great moon', disc, phase, !!s.lunarRadius))
  }
  const active = bodies.find(b => b.id === selected)
  if (!active) throw Error('Missing celestial body')
  return { frame, bodies, active }
}
export type SkyMark = ReturnType<typeof positions>['active']

import { svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { sputterValve } from '@waterfallsim/studio/scene/nozzle'
import { LIP } from '@waterfallsim/studio/scene/nappe'
import { defaults, type Settings } from '@waterfallsim/studio/scene/settings'
import { designSurface } from '@waterfallsim/studio/scene/designer-flow'
import { designerBanks, designerKeys } from '@waterfallsim/studio/ui/designer-programs'
import { home, projection } from '@waterfallsim/studio/ui/designer-view'

export type Diagram = 'Waterfall' | 'Profile' | 'Nozzle' | 'Ribbons' | 'Direction'
export type DesignPreview = { name: string; patch: Partial<Settings> }
const catalog = new Map<string, ReturnType<typeof draw>>()
const fields = {
  Waterfall: designerKeys,
  Profile: ['waterfallShape'],
  Nozzle: [...designerBanks.Nozzle, ...designerBanks.Spray],
  Ribbons: designerBanks.Ribbons,
  Direction: ['fallDirection'],
} as const satisfies Record<Diagram, readonly (keyof Settings)[]>

/** A fixed-time sample gives each program a stable silhouette. Profile and
 * ribbon comparisons share a neutral feed. Hovering uses the live sheet. */
function draw(group: Diagram, s: Settings) {
  const surface = designSurface(s, 1.8)
  const nozzle = group === 'Nozzle'
  const { project } = projection(64, nozzle ? 38 : 48, {
    ...home,
    zoom: 1.02,
    yaw: group === 'Profile' ? 4 : home.yaw,
  })
  const coord = (point: { x: number; y: number; z: number }) => {
    const { x, y } = group === 'Ribbons' ? { x: 34 + point.x * 11, y: 4 + point.y * 6.2 } : project(point)
    return `${x.toFixed(1)} ${y.toFixed(1)}`
  }
  const rows = Array.from({ length: 19 }, (_, j) => surface.station(j / 18))
  const sections = rows.map(() => '')
  const wet = rows.map(() => false)
  let lines = ''
  const count = group === 'Ribbons' ? 40 : 22
  for (let i = 0; i <= count; i++) {
    const trace = surface.filament(i / count - 0.5)
    let joined = false
    rows.forEach((row, j) => {
      const p = trace(row)
      if (p.cover < 0.28) {
        wet[j] = joined = false
        return
      }
      const point = coord(p)
      lines += (joined ? 'L' : 'M') + point
      joined = true
      if (j % 3 === 0) {
        sections[j] += (wet[j] ? 'L' : 'M') + point
        wet[j] = true
      }
    })
  }
  let accent = sections[0] ?? ''
  if (group === 'Waterfall') {
    for (const rock of surface.stones) accent += 'M' + rock[0]!.map(coord).join('L')
  }
  if (s.jetSpray) {
    const cone = surface.cone()
    for (let i = 0; i < 9; i++) {
      for (let j = 0; j <= 18; j++) {
        const p = cone.trace((2 * Math.PI * i) / 9, 1, (j * cone.duration) / 18)
        if (p.y > LIP) break
        accent += (j ? 'L' : 'M') + coord(p)
      }
    }
  }
  const direction = group === 'Direction'
  // Native option.textContent is the program name. Keep whitespace out of
  // the SVG too, since it belongs to the same text node collection.
  const paths = [
    svg`<path stroke="#93cace" stroke-width=".7" opacity=".65" d="M7 5v38M4 5h6M4 43h6M5 14h2M5 24h3M5 34h2"/>`,
    svg`<path d=${lines} stroke="currentColor" stroke-width=".9" opacity=${nozzle ? 0.35 + 0.004 * s.laminar : 0.73}/>`,
    svg`<path d=${sections.join('')} stroke="#d4ffff" stroke-width=".65" opacity=".65"/>`,
    svg`<path d=${accent} stroke="#ffc982" stroke-width="1.4"/>`,
  ]
  if (nozzle) {
    const signal = Array.from(
      { length: 61 },
      (_, i) => `${i + 2},${(46 - 7 * sputterValve(i / 60, s)).toFixed(1)}`,
    )
    paths.push(svg`<polyline points=${signal.join(' ')} stroke="#ffce90" stroke-width="1.5"/>`)
  }
  if (direction)
    paths.push(svg`<path transform=${s.fallDirection < 0 ? 'rotate(180 54 24)' : ''}
    d=${s.fallDirection ? 'M54 11V37M48 31L54 37L60 31' : 'M48 20H60M48 28H60'} stroke="#ffce90" stroke-width="3"/>`)
  return svg`<svg class="diagram" aria-hidden="true" viewBox="0 0 64 48" fill="none" stroke-linejoin="round">${paths}</svg>`
}

export function diagram(group: Diagram, name: string, patch: Partial<Settings>) {
  // Custom readouts change only with the controls of their own bank.
  // In particular, a nozzle edit must never redraw a custom ribbons tile.
  if (!name) {
    const keys = fields[group]
    return guard(
      keys.map((key) => patch[key]),
      () => {
        const values = Object.fromEntries(keys.map((key) => [key, patch[key]]))
        return draw(group, { ...defaults, ...values })
      },
    )
  }
  const key = `${group}/${name}`
  let result = catalog.get(key)
  if (!result) {
    result = draw(group, { ...defaults, ...patch })
    catalog.set(key, result)
  }
  return result
}

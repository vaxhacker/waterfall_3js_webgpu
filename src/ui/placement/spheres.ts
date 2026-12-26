import { html, svg } from 'lit'
import { reservations } from '../../placement/scene'
import { rotateBounds } from '../../placement/feel'
import { cm, type Point, World } from '../../placement/world'
import { riverAt, riverPoint } from '../../sim/channel'
import { floodLimit } from '../../sim/flood-memory'
import { outlet } from '../../sim/rock-contact'
import type { Settings } from '../../sim/settings'
import { headerLength, sphereAnchor, sphereStride, SuspendedField } from '../../sim/suspended'
import { room } from '../../placement/orbit'
import type { SphereFeed } from '../spheres-layout'
import type { Board } from './map'

const spheres = new SuspendedField()
export type Lift = 'Follow' | 'Fixed' | 'Water'
/** Validate inspector edits at their actual anchor. Preserve travel and allow
 * contact with the water. A rejected fader move must leave the scene alone. */
export function sphereFits(s: Settings, sim: ReturnType<SphereFeed>) {
  if (!sim.terrain) return false
  const anchor = sphereAnchor(s, sim.riverTravel)
  const world = new World(sim.terrain, floodLimit(s), reservations(s, sim.terrain, 'orbit').select())
  return world.free(anchor, anchor.y, rotateBounds(room(s), anchor.yaw), s.orbAnchor >= 1)
}

export function sphereBoard(s: Settings, sim: ReturnType<SphereFeed>, mode: Lift, owner?: object): Board | undefined {
  const { terrain, riverTravel } = sim
  if (!terrain) return
  spheres.update(s, sim.time, false, sim.spheres.responses, riverTravel)
  const here = sphereAnchor(s, riverTravel), box = room(s)
  const water = floodLimit(s) + (s.orreryEnabled && !s.hardFloor ? s.orreryTide : 0)
  const world = new World(terrain, water, reservations(s, terrain, 'orbit').select())
  const channel = s.orbAnchor === 2 && s.riverEnabled
  const area = channel ? { x: -13, z: -24, across: 26 } : { x: -12, z: -6, across: 24 }
  const length = Math.min(s.riverLength, 20)
  const stations = channel ? Array.from({ length: 41 }, (_, i) => length * i / 40) : []
  const edge = (u: number) => stations.map(d => {
    const p = riverPoint(s, d, u)
    return `${p.x},${p.z}`
  })
  const floor = (p: Point) => Math.max(water, world.floor(p, box)) + box.high
  const clearance = Math.max(0, cm(here.y - floor(here)))
  const start = { orbX: s.orbX, orbY: s.orbY, orbZ: s.orbZ, orbAnchor: s.orbAnchor, orbRide: s.orbRide, orbCount: s.orbCount,
    orbAcross: s.orbAcross, orbAlong: s.orbAlong, orbClear: s.orbClear }
  // Open orbit positions remain continuous between visible berths.
  const sites = channel ? [0, .25, .5, .75, 1].map(f => riverPoint(s, f * length)) :
    [outlet, { x: 0, z: 0 }, { x: 0, z: 4 }, { x: 0, z: 8 },
      ...[-1, 1].flatMap(sign => [{ x: sign * 4, z: 2 }, { x: sign * 6, z: 6 }, { x: sign * 4, z: 10 }])]
  function stationAt(x: number, z: number) {
    const station = riverAt(s, x, z)
    if (!station || station.d > length) return
    const orbAlong = cm(station.d), orbAcross = Math.round(station.u * 2000) / 10
    const anchor = riverPoint(s, orbAlong, orbAcross / 200)
    const before = riverPoint(s, Math.max(0, orbAlong - .08))
    const after = riverPoint(s, Math.min(s.riverLength, orbAlong + .08))
    const yaw = Math.atan2(after.x - before.x, before.z - after.z) * s.orbBend * Math.min(1, orbAlong)
    const rotated = rotateBounds(box, yaw)
    return { orbAlong, orbAcross, anchor, rotated }
  }
  const { wide, deep } = box
  return {
    start, terrain, owner, opening: s.opening, area, selected: 0, select() {}, sites, socket: 'orbit', snap: 12, glide: 14,
    context: [mode, channel, wide, deep, box.high, s.orbPhase, s.orbYaw, s.deer, s.xmasTrees, s.fungi, s.mushroomPatches].join(),
    maskKey: [wide, deep, box.high, mode, water, channel ? s.orbClear : mode === 'Follow' ? clearance : here.y,
      s.fungi, s.mushroomPatches, s.deer, s.deerKind, s.deerSize, s.xmasTrees, s.xmasKind, s.xmasWidth,
      channel, s.riverLength, s.riverGrade, s.riverWidth, s.meander, s.lip, s.waterfallShape, s.fallStrength, s.orbBend,
      channel && mode === 'Fixed' ? here.y : ''].join(),
    resolve(point) {
      const x = cm(point.x), z = cm(point.z), p = { x, z }
      const orbCount = s.orbCount < .5 ? 1 : s.orbCount
      if (channel) {
        const pose = stationAt(x, z)
        if (!pose) return
        const { orbAlong, orbAcross, anchor, rotated } = pose
        const bottom = world.floor(anchor, rotated, true)
        const raised = Math.ceil((bottom + box.high - anchor.y) * 100) / 100
        const orbClear = mode === 'Fixed' ? cm(here.y - anchor.y) :
          mode === 'Follow' ? Math.max(raised, s.orbClear) : s.orbClear
        if (orbClear < Math.max(0, raised) || orbClear > 12) return
        return { x: anchor.x, z: anchor.z, value: { ...start, orbCount, orbAlong, orbAcross, orbClear, orbRide: 0 } }
      }
      if (Math.abs(x) > 12 || z < -27 || z > 34) return
      const y = mode === 'Follow' ? Math.ceil((floor(p) + clearance) * 100) / 100 : cm(here.y)
      if (!(y >= 0 && y <= 12) || (mode !== 'Follow' && !world.free(p, y, box))) return
      return { x, z, value: { ...start, orbX: x, orbY: y, orbZ: z, orbAnchor: 0, orbRide: 0, orbCount } }
    },
    footprint: box, volumes: [...world.objects, ...(terrain.rocks ?? []).map(r => ({
      x: (r.left + r.right) / 2, z: r.z, layer: 'rock', bottom: 0, top: r.top, radius: Math.max(r.deep,(r.right-r.left)/2),
    }))],
    blocker(point) {
      const p = { x: cm(point.x), z: cm(point.z) }
      if (!channel) return world.blocker(p, mode === 'Follow' ? 12 - clearance : here.y, box)
      const pose = stationAt(p.x, p.z)
      if (!pose) return
      const { anchor, rotated } = pose
      const y = mode === 'Fixed' ? here.y : anchor.y + (mode === 'Follow' ? 12 : s.orbClear)
      return world.blocker(anchor, y, rotated, true)
    },
    pieces: [{ ...here, id: 0, label: 'Move sphere group', art: html`<svg viewBox="0 0 32 32" aria-hidden="true">
      <defs><radialGradient id="chrome" cx=".3" cy=".23" r=".8"><stop stop-color="white"/><stop offset=".38" stop-color="#cdc4ff"/>
        <stop offset=".72" stop-color="#302055"/><stop offset=".97" stop-color="#f9efee"/></radialGradient></defs>
      <circle cx="16" cy="16" r="14" fill="url(#chrome)" stroke="#1a142a"/></svg>` }],
    overlay: html`<svg viewBox=${[area.x, area.z, area.across, area.across].join(' ')} aria-hidden="true" fill="none" stroke="currentColor" stroke-width=".07">
      ${channel ? svg`<polygon points=${[...edge(-.5), ...edge(.5).reverse()].join(' ')} fill="#648fcd66"/>
        <polyline points=${edge(0).join(' ')} stroke-dasharray=".2 .2"/>` :
        svg`<path d="M-12 0H12M0 -6V18" opacity=".48" stroke-dasharray=".13 .22"/>`}
      <g transform=${`rotate(${here.yaw * 180 / Math.PI} ${here.x} ${here.z})`}>
      <rect x=${here.x-wide} y=${here.z-deep} width=${2*wide} height=${2*deep} rx=".28" stroke-dasharray=".22 .16" fill="#d7ccff25"/>
      ${s.orbOrbit ? svg`<ellipse cx=${here.x} cy=${here.z} rx=${wide} ry=${deep} opacity=".65"/>` : ''}
      </g>
      ${s.orbCount ? Array.from({length: spheres.count}, (_, i) => {
        const k = headerLength + i * sphereStride
        return svg`<circle cx=${spheres.data[k]} cy=${spheres.data[k+2]} r=${spheres.data[k+3]} fill="#a792ff77"/>`
      }) : ''}
    </svg>`,
  }
}

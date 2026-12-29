import { html, svg } from 'lit'
import { channelSites } from '@waterfallsim/studio/placement/channel'
import { occupied } from '@waterfallsim/studio/placement/scene'
import { cm, type Point, World } from '@waterfallsim/studio/placement/world'
import { riverAt, riverPoint, riverReach } from '@waterfallsim/studio/scene/channel'
import { floodLimit } from '@waterfallsim/studio/scene/flood-memory'
import { outlet } from '@waterfallsim/studio/scene/rock-contact'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { headerLength, sphereAnchor, sphereStride, SuspendedField } from '@waterfallsim/studio/scene/suspended'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { room } from '@waterfallsim/studio/ui/sphere-choices'
import type { SphereFeed } from '@waterfallsim/studio/ui/spheres-layout'
import type { Board } from '@waterfallsim/studio/ui/placement/map'

const spheres = new SuspendedField()
export type Lift = 'Follow' | 'Fixed' | 'Water'
/** One resolver per gesture. Both precise controls and the map use the
 * same limits and the same stationary or swept volume. */
export function sphereMoves(s: Settings, terrain: Terrain, mode: Lift, riverTravel = 0) {
  const here = sphereAnchor(s, riverTravel), box = room(s)
  const water = floodLimit(s) + (s.orreryEnabled && !s.hardFloor ? s.orreryTide : 0)
  const world = new World(terrain, water, occupied(s, terrain))
  const length = Math.min(s.riverLength, 20)
  const floor = (p: Point) => Math.max(water, world.floor(p, box)) + box.high
  const clearance = Math.max(0, cm(here.y - floor(here)))
  const start = { orbX: s.orbX, orbY: s.orbY, orbZ: s.orbZ, orbAnchor: s.orbAnchor, orbRide: s.orbRide, orbCount: s.orbCount,
    orbAcross: s.orbAcross, orbAlong: s.orbAlong, orbClear: s.orbClear }
  const orbCount = s.orbCount < .5 ? 1 : s.orbCount
  const site = channelSites(s, terrain, box, s.orbBend, world.objects)
  function river(orbAlong: number, orbAcross: number, height?: number) {
    if (orbAlong < 0 || orbAlong > length || (!s.riverEnabled && orbAlong) || Math.abs(orbAcross) > 100) return
    const { point, minimum } = site(orbAlong, orbAcross / 200)
    const orbClear = height ?? (mode === 'Fixed' ? cm(here.y - point.y) :
      mode === 'Follow' ? Math.max(minimum, s.orbClear) : s.orbClear)
    if (!(orbClear >= minimum && orbClear <= 12)) return
    return { x: point.x, z: point.z, value: { ...start, orbAnchor: orbAlong ? 2 : 1, orbCount, orbAlong, orbAcross, orbClear, orbRide: 0 } }
  }
  function pool(x: number, z: number, height?: number) {
    if (Math.abs(x) > 12 || z < -27 || z > 34) return
    const p = { x, z }
    const follow = mode === 'Follow' && height === undefined
    const y = height ?? (follow ? Math.ceil((floor(p) + clearance) * 100) / 100 : cm(here.y))
    if (!(y >= 0 && y <= 12) || (!follow && !world.free(p, y, box))) return
    return { x, z, value: { ...start, orbX: x, orbY: y, orbZ: z, orbAnchor: 0, orbRide: 0, orbCount } }
  }
  return { start, here, water, clearance, length, box, river, pool, site }
}

export function sphereBoard(s: Settings, sim: ReturnType<SphereFeed>, mode: Lift, owner?: object): Board | undefined {
  const { terrain, riverTravel } = sim
  if (!terrain) return
  spheres.update(s, sim.time, false, sim.spheres.responses, riverTravel)
  const { start, here, water, clearance, length, box, river, pool } = sphereMoves(s, terrain, mode, riverTravel)
  const channel = s.orbAnchor >= 1 && s.riverEnabled
  const reach = channel ? riverReach(s) : undefined
  const area = channel ? { x: -13, z: -24, across: 26 } : { x: -12, z: -6, across: 24 }
  const stations = channel ? Array.from({ length: 41 }, (_, i) => length * i / 40) : []
  const edge = (u: number) => stations.map(d => {
    const p = riverPoint(s, d, u)
    return `${p.x},${p.z}`
  })
  const sites = channel ? [0, .36, .86].map(f => riverPoint(s, f * length)) : [outlet, { x: outlet.x, z: outlet.z + 3 }, { x: 0, z: 0 }]
  const { wide, deep } = box
  return {
    start, terrain, owner, opening: s.opening, area, selected: 0, select() {}, sites, snap: 7,
    maskKey: [wide, deep, box.high, mode, water, channel ? s.orbClear : mode === 'Follow' ? clearance : here.y,
      s.deer, s.deerKind, s.deerSize, s.xmasTrees, s.xmasKind, s.xmasWidth,
      channel, s.riverLength, s.riverGrade, s.riverWidth, s.meander, s.lip, s.waterfallShape, s.fallStrength, s.orbBend,
      s.riverDepth, s.riverRiffles, s.rapids, reach?.lip, reach?.flow, reach?.lift, reach?.velocity,
      channel && mode === 'Fixed' ? here.y : ''].join(),
    resolve(point) {
      const { x, z } = point
      if (channel) {
        const station = riverAt(s, x, z)
        if (!station || station.d > length) return
        const orbAlong = cm(station.d), orbAcross = Math.round(station.u * 2000) / 10
        return river(orbAlong, orbAcross)
      }
      return pool(cm(x), cm(z))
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

import type { CascadeTransit } from '../sim/cascade'
import { riverFlow } from '../sim/discharge'
import { poolFlow } from '../sim/pool-flow'
import { poolStage } from '../sim/ripples'
import { canStrikeRock, contactLanes, type RockContact } from '../sim/rock-contact'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { waterSpace } from '../sim/water-boundary'
import { contactsFor } from '../sim/water-contacts'

/** The sketch uses the real lane fractions and normals. The plan below
 * it is in world metres and shows the actual landing positions. */
export function survey(s: Settings, terrain: Terrain, transit: CascadeTransit, time: number) {
  if (!waterSpace(s)) return
  const level = poolStage(s, time)
  const flow = poolFlow(s, transit, time, terrain)
  const falling = transit.flowing(s, riverFlow(s)) && s.freeze < 100 && s.fallDirection !== 0
  const water = falling && canStrikeRock(s) ? contactsFor(s, terrain, transit, level) : undefined
  const contact = water?.main.active ? water.main : undefined
  let hits = 0
  if (contact) for (let k = 1; k < contact.lanes.length; k += 4) if (contact.lanes[k]) hits++
  const status = !falling ? 'No moving fall' : !canStrikeRock(s) ? 'Pool current'
    : hits ? hits + ' of ' + contactLanes + ' paths hit rock' : 'Main fall clears the rock'
  return { terrain, level, flow, falling, contact, side: water?.sides.land, status, time, spray: s.rockSpray }
}
export type Survey = NonNullable<ReturnType<typeof survey>>

/** Fixed 12 m by 4 m window centred on the toe. The waterline is sampled
 * more finely than the arrows so narrow channels remain visible. */
export function drawPlan(canvas: HTMLCanvasElement, view: Survey) {
  const c = canvas.getContext('2d')
  if (!c) return
  const { terrain, flow, level, contact, side } = view
  const w = 432, h = 144, x0 = -6.5, z0 = -2.5
  c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
  c.fillStyle = '#123d49'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#a85b42'
  for (let row = 0; row < h; row += 3) {
    const z = z0 + row / 36
    for (let col = 0; col < w; col += 3) {
      if (terrain.blocked(x0 + col / 36, z, level)) c.fillRect(col, row, 3.1, 3.1)
    }
  }
  c.strokeStyle = '#9ff3e4'
  c.lineWidth = 1.5
  c.beginPath()
  for (let y = 9; y < h; y += 18) for (let x = 9; x < w; x += 18) {
    const { vx, vz } = flow.velocity(x0 + x / 36, z0 + y / 36)
    const speed = Math.hypot(vx, vz)
    if (speed < .01) continue
    const a = vx / speed, b = vz / speed, r = Math.min(7, 2 + 4 * speed)
    const u = x + r * a, v = y + r * b
    c.moveTo(x - r * a, y - r * b)
    c.lineTo(u, v)
    c.moveTo(u - 4 * a + 3 * b, v - 4 * b - 3 * a)
    c.lineTo(u, v)
    c.lineTo(u - 4 * a - 3 * b, v - 4 * b + 3 * a)
  }
  c.stroke()
  const marks = (points: Float32Array, power: number) => {
    for (let i = 0; i < points.length; i += 4) {
      const strength = points[i + power]!
      if (strength <= 0) continue
      c.beginPath()
      c.arc((points[i]! - x0) * 36, (points[i + 1]! - z0) * 36, 3 + 4 * Math.min(1, strength), 0, 2 * Math.PI)
      c.fillStyle = '#ffd079'
      c.fill()
      c.strokeStyle = '#38252a'
      c.stroke()
    }
  }
  if (contact) marks(contact.strikes, 2)
  if (side) marks(side, 3)
}

export function drawFall(c: CanvasRenderingContext2D, view?: Survey) {
  if (view && !view.falling) return
  const rock: RockContact | undefined = view?.contact
  const seconds = view?.time ?? 0
  c.save()
  c.lineCap = 'round'
  for (let i = 0; i < contactLanes; i++) {
    const k = 4 * i, x = 330 + i * 2.2, edge = x + (x - 365) * .62
    const cover = rock?.lanes[k + 1] ?? 0
    const t = cover ? rock!.lanes[k]! : 1
    const a = x + (edge - x) * t, b = 156 + 110 * t * t
    const runoff = cover ? rock!.runs[k]! : 0
    const turn = cover ? 18 * rock!.lanes[k + 2]! * cover + Math.sign(x - 365) * 7 * runoff : 0
    const end = edge + turn, trapped = cover && rock!.runs[k + 2]! >= 1
    c.beginPath()
    c.moveTo(x, 156)
    c.quadraticCurveTo(x, 173, a, b)
    if (!trapped) c.quadraticCurveTo(a + turn, Math.min(264, b + 4), end, 268)
    c.strokeStyle = i % 4 ? '#addbd6' : '#5d9caa'
    c.lineWidth = 4
    c.stroke()
    c.setLineDash([5 + i % 9, 13 + i % 5])
    c.lineDashOffset = -seconds * (60 + i % 7 * 6) - 11 * i
    c.strokeStyle = '#fffbe3cd'
    c.lineWidth = 1.6
    c.stroke()
    c.setLineDash([])
    if (cover) {
      c.beginPath()
      c.arc(a, b, 1.5 + cover * (1 + 3 * view!.spray), 0, 2 * Math.PI)
      c.fillStyle = '#ffe0a6'
      c.fill()
    }
    if (trapped) continue
    c.beginPath()
    c.arc(end, 265, 7 + 5 * Math.sin(i * 73 + seconds * 5), 0, 2 * Math.PI)
    c.fillStyle = '#d6f5ea73'
    c.fill()
  }
  c.restore()
}

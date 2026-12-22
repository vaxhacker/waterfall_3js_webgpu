import type { Family } from '../sim/mote-air'
import { PIT } from '../sim/hearth'
import type { Settings } from '../sim/settings'
import { type ChamberAir, stride } from './dryft-air'

/** Both views share one width in metres, so a bank in the plan stands under
 * the same bank in the profile. */
export const field = { left: -12.5, width: 25, sky: 10.6, bed: 0.9, back: -6.4, front: 14.4 } as const
export const profileRatio = field.width / (field.sky + field.bed)
export const planRatio = field.width / (field.front - field.back)
export type View = 'profile' | 'plan'
const tau = 2 * Math.PI

export function project(view: View, w: number) {
  const k = w / field.width
  return {
    k,
    x: (x: number) => (x - field.left) * k,
    y: view === 'plan' ? (_y: number, z: number) => (z - field.back) * k : (y: number, _z: number) => (field.sky - y) * k,
  }
}
export type Projection = ReturnType<typeof project>

// Repeatable scatter for the engraving and the billows. No clock, no seed.
function scatter(seed: number) {
  let n = seed
  return () => {
    n = (n * 16807) % 2147483647
    return n / 2147483647
  }
}

/** A few overlapping soft discs, so that a billow has shoulders. */
function billow(seed: number, tint: string) {
  const size = 96, c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d'), next = scatter(seed)
  if (!g) return c
  for (let i = 0; i < 9; i++) {
    const turn = next() * tau, reach = 21 * Math.sqrt(next()), r = 15 + 14 * next()
    const x = size / 2 + Math.cos(turn) * reach, y = size / 2 + Math.sin(turn) * reach
    const shade = g.createRadialGradient(x, y, 0, x, y, r)
    shade.addColorStop(0, `rgb(${tint} / .34)`)
    shade.addColorStop(0.55, `rgb(${tint} / .15)`)
    shade.addColorStop(1, `rgb(${tint} / 0)`)
    g.fillStyle = shade
    g.fillRect(0, 0, size, size)
  }
  return c
}
let billows: Record<'fog' | 'mist', HTMLCanvasElement[]> | undefined
const vapour = () => (billows ??= {
  fog: [11, 29, 47].map((n) => billow(n, '196 203 216')),
  mist: [13, 31, 53].map((n) => billow(n, '222 238 246')),
})

function puffs(g: CanvasRenderingContext2D, at: Projection, view: View, family: 'fog' | 'mist', list: Float32Array) {
  const images = vapour()[family]
  for (let i = 0; i < list.length; i += stride) {
    const alpha = list[i + 5] ?? 0
    if (alpha < 0.004) continue
    // Half-sizes. From above a strand is as deep as it is wide.
    const w = (list[i + 3] ?? 0) * at.k * 1.25
    const h = view === 'plan' ? w * 0.86 : (list[i + 4] ?? 0) * at.k * 1.35
    const x = at.x(list[i] ?? 0), y = at.y(list[i + 1] ?? 0, list[i + 2] ?? 0)
    const image = images[(i / stride) % images.length]
    if (!image) continue
    g.globalAlpha = Math.min(1, alpha * 2.1)
    g.drawImage(image, x - w, y - h, 2 * w, 2 * h)
  }
  g.globalAlpha = 1
}

const inks: Record<Exclude<Family, 'fog' | 'mist'>, (s: Settings, detail: number) => string> = {
  ash: (s, d) => `hsl(30 5% ${22 + 58 * s.ashLight * (0.5 + 0.5 * d)}%)`,
  fireAsh: (s, d) => `hsl(24 14% ${24 + 52 * s.ashLight * (0.5 + 0.5 * d)}%)`,
  pollen: (s, d) => `hsl(${s.pollenHue} 82% ${58 + 14 * d}%)`,
  glitter: (s, d) => `hsl(${s.glitterHue + 360 * s.glitterSpread * (d - 0.5)} 78% ${46 + 46 * d}%)`,
  flies: (s, d) => (s.flyGlow ? `hsl(74 96% ${26 + 44 * d}%)` : '#8d8674'),
  embers: (_, d) => `hsl(${10 + 32 * d} 100% ${38 + 34 * d}%)`,
}
const glows: Partial<Record<Family, string>> = { embers: '255 120 40', flies: '190 255 70' }

/** Specks are too small to see at this scale. Keep their order of size and
 * give each at least a pixel. */
function specks(g: CanvasRenderingContext2D, at: Projection, s: Settings, family: Exclude<Family, 'fog' | 'mist'>, list: Float32Array) {
  const ink = inks[family]
  const halo = family === 'flies' && !s.flyGlow ? undefined : glows[family]
  for (let i = 0; i < list.length; i += stride) {
    const alpha = list[i + 5] ?? 0
    if (alpha < 0.01) continue
    const x = at.x(list[i] ?? 0), y = at.y(list[i + 1] ?? 0, list[i + 2] ?? 0), d = list[i + 6] ?? 0
    const r = 0.55 + Math.min(1.5, (list[i + 3] ?? 0) * 26)
    g.globalAlpha = Math.min(1, alpha * (halo ? 1 : 0.85))
    if (halo && d > 0.12) {
      g.fillStyle = `rgb(${halo} / ${(0.2 * d).toFixed(2)})`
      g.beginPath()
      g.arc(x, y, r * 3.4, 0, tau)
      g.fill()
    }
    g.fillStyle = ink(s, d)
    g.beginPath()
    if (family === 'ash' || family === 'fireAsh') g.ellipse(x, y, r * 1.25, Math.max(0.5, r * 0.7), d * tau, 0, tau)
    else g.arc(x, y, r, 0, tau)
    g.fill()
  }
  g.globalAlpha = 1
}

/** Rock beside and behind the falls, engraved. It is scenery for scale. */
export function cliff(g: CanvasRenderingContext2D, view: View, w: number, h: number) {
  const at = project(view, w), next = scatter(977)
  const base = g.createLinearGradient(0, 0, 0, h)
  if (view === 'plan') {
    base.addColorStop(0, '#17131a')
    base.addColorStop(0.2, '#0f1319')
    base.addColorStop(1, '#0b1016')
  } else {
    base.addColorStop(0, '#0c0b13')
    base.addColorStop(0.55, '#14151f')
    base.addColorStop(1, '#101820')
  }
  g.fillStyle = base
  g.fillRect(0, 0, w, h)
  const crest: [number, number][] = []
  for (let x = field.left; x <= field.left + field.width + 0.5; x += 0.5) {
    const lip = Math.min(1, Math.max(0, (Math.abs(x + 0.72) - 2.1) / 2.6))
    crest.push([x, view === 'plan'
      ? -3.35 + lip * (0.5 * Math.sin(x * 1.9) + 0.32 * Math.sin(x * 4.3) + 0.5)
      : 6.42 + lip * (0.75 + 0.55 * Math.sin(x * 1.13 + 1) + 0.3 * Math.sin(x * 3.1))])
  }
  const edge = (v: number) => (view === 'plan' ? at.y(0, v) : at.y(v, 0))
  g.beginPath()
  g.moveTo(0, view === 'plan' ? 0 : at.y(0, 0))
  for (const [x, v] of crest) g.lineTo(at.x(x), edge(v))
  g.lineTo(w, view === 'plan' ? 0 : at.y(0, 0))
  g.closePath()
  const stone = g.createLinearGradient(0, 0, 0, view === 'plan' ? at.y(0, -2.6) : at.y(0, 0))
  stone.addColorStop(0, view === 'plan' ? '#2b2526' : '#3a3233')
  stone.addColorStop(1, view === 'plan' ? '#3b3130' : '#1b191f')
  g.fillStyle = stone
  g.fill()
  g.save()
  g.clip()
  g.lineWidth = 0.7
  for (let i = 0; i < 420; i++) {
    const x = field.left + next() * field.width
    const v = view === 'plan' ? -6.5 + 4 * next() : 7.8 * next()
    const long = 0.25 + 0.9 * next(), lean = view === 'plan' ? 0.05 : 0.16
    g.strokeStyle = i % 3 ? '#0a090d66' : '#d8b98a1c'
    g.beginPath()
    const y = view === 'plan' ? at.y(0, v) : at.y(v, 0)
    g.moveTo(at.x(x), y)
    g.lineTo(at.x(x + (view === 'plan' ? long : lean * long)), y + (view === 'plan' ? lean : long) * at.k)
    g.stroke()
  }
  g.restore()
  g.strokeStyle = '#d9b67a55'
  g.lineWidth = 1
  g.beginPath()
  crest.forEach(([x, v], i) => { if (i) g.lineTo(at.x(x), edge(v)); else g.moveTo(at.x(x), edge(v)) })
  g.stroke()
  if (view === 'profile') {
    const pool = g.createLinearGradient(0, at.y(0, 0), 0, h)
    pool.addColorStop(0, '#29444b')
    pool.addColorStop(1, '#0c181d')
    g.fillStyle = pool
    g.fillRect(0, at.y(0, 0), w, h)
    g.fillStyle = '#b9dfe088'
    g.fillRect(0, at.y(0, 0), w, 0.8)
  } else {
    // Contour strokes stand for open water. They mark no shoreline.
    g.strokeStyle = '#9cc7d016'
    for (let z = -1.6; z < field.front; z += 1.1) {
      g.beginPath()
      for (let x = 0; x <= w; x += 6) {
        const y = at.y(0, z) + 1.6 * Math.sin(x * 0.045 + z * 2.3) + Math.sin(x * 0.11 - z)
        if (x) g.lineTo(x, y); else g.moveTo(x, y)
      }
      g.stroke()
    }
  }
  scale(g, view, at, w, h)
}

/** Engraved divisions at every metre, longer at every fifth. */
function scale(g: CanvasRenderingContext2D, view: View, at: Projection, w: number, h: number) {
  g.fillStyle = '#e0c08a'
  g.font = '10px Georgia, serif'
  g.textBaseline = 'middle'
  const [from, to] = view === 'plan' ? [-6, 14] : [0, 10]
  for (let v = from; v <= to; v++) {
    const y = view === 'plan' ? at.y(0, v) : at.y(v, 0)
    const major = v % 5 === 0
    g.globalAlpha = major ? 0.75 : 0.32
    g.fillRect(0, y - 0.4, major ? 9 : 5, 0.8)
    g.fillRect(w, y - 0.4, major ? -9 : -5, 0.8)
    if (major && y > 9 && y < h - 6) g.fillText(`${v}`.replace('-', '−'), 12, y)
  }
  for (let x = -12; x <= 12; x++) {
    const major = x % 5 === 0
    g.globalAlpha = major ? 0.75 : 0.32
    const y = view === 'plan' ? 0 : h
    g.fillRect(at.x(x) - 0.4, y, 0.8, (major ? 7 : 4) * (view === 'plan' ? 1 : -1))
  }
  g.globalAlpha = 1
}

/** The mean sheet, cut from the same surface as Waterfall Designer. Dashes
 * run at the speed of the falling water and stop with the clock. */
export function falls(g: CanvasRenderingContext2D, air: ChamberAir, w: number) {
  const { surface } = air, s = air.live, at = project('profile', w), ice = s.freeze / 100
  const rows = Array.from({ length: 13 }, (_, i) => surface.station(i / 12))
  g.save()
  g.globalCompositeOperation = 'lighter'
  g.lineCap = 'round'
  for (let lane = 0; lane < (surface.side ? 5 : 1); lane++) {
    const count = lane ? 5 : 26
    for (let i = 0; i <= count; i++) {
      const trace = surface.filament(i / count - 0.5, lane)
      const path = new Path2D()
      let open = false, cover = 0
      for (const row of rows) {
        const p = trace(row)
        if (p.cover < 0.04 && !ice) { open = false; continue }
        cover = Math.max(cover, p.cover)
        const x = at.x(p.x - 0.72), y = at.y(6.48 * (1 - p.y / 6.4), 0)
        if (open) path.lineTo(x, y); else path.moveTo(x, y)
        open = true
      }
      const strength = Math.max(ice * 0.8, cover)
      if (!strength) continue
      const width = (lane ? 0.17 : 0.15) * at.k
      g.strokeStyle = `rgb(${ice > 0.5 ? '150 200 235' : '150 188 208'} / ${(0.2 * strength).toFixed(3)})`
      g.lineWidth = width * 1.7
      g.setLineDash([])
      g.stroke(path)
      if (ice >= 1) continue
      const k = at.k * (0.35 + 0.8 * Math.abs(Math.sin(i * 7.7 + lane)))
      g.setLineDash([k, k * 1.4])
      g.lineDashOffset = -(surface.cycles * 14 * at.k * 0.45 + i * 5.3) % (k * 2.4)
      g.strokeStyle = `rgb(232 246 250 / ${(0.42 * strength * (1 - ice)).toFixed(3)})`
      g.lineWidth = Math.max(0.6, width * 0.45)
      g.stroke(path)
    }
  }
  g.restore()
}

/** Where the active ribbons strike. Dry parts of the lip leave no mark. */
export function landings(g: CanvasRenderingContext2D, air: ChamberAir, view: View, w: number) {
  const at = project(view, w)
  for (const { x, z, cover } of air.landings) {
    if (cover < 0.05) continue
    g.globalAlpha = 0.35 + 0.65 * cover
    g.fillStyle = '#f7e3b4'
    const px = at.x(x), py = at.y(0, z)
    g.beginPath()
    if (view === 'plan') g.arc(px, py, 1.7, 0, tau)
    else { g.moveTo(px, py + 1); g.lineTo(px - 2.2, py + 5.5); g.lineTo(px + 2.2, py + 5.5) }
    g.fill()
  }
  g.globalAlpha = 1
}

export function hearth(g: CanvasRenderingContext2D, air: ChamberAir, view: View, w: number, burn: number) {
  const s = air.live
  if (!s.fire) return
  const at = project(view, w), x = at.x(PIT.x), y = at.y(PIT.y, PIT.z)
  if (burn) {
    const r = (view === 'plan' ? 1.3 : 0.9 + 0.6 * s.flame) * at.k
    const glow = g.createRadialGradient(x, y, 0, x, y, r * 1.4)
    glow.addColorStop(0, `rgb(255 164 72 / ${0.55 * burn})`)
    glow.addColorStop(1, 'rgb(255 110 30 / 0)')
    g.fillStyle = glow
    g.fillRect(x - r * 1.5, y - r * 1.5, r * 3, r * 3)
  }
  if (view === 'plan') {
    g.fillStyle = burn ? '#ffc171' : '#55494a'
    g.strokeStyle = '#b48f5d'
    g.lineWidth = 1.2
    g.beginPath()
    g.arc(x, y, Math.max(2.6, s.flameRadius * at.k), 0, tau)
    g.fill()
    g.stroke()
    return
  }
  const h = s.flame * at.k * burn, r = Math.max(2, s.flameRadius * at.k)
  if (h > 1) {
    const flame = g.createLinearGradient(0, y, 0, y - h)
    flame.addColorStop(0, '#ffd98c')
    flame.addColorStop(0.5, '#ff9b3d')
    flame.addColorStop(1, '#e2541c22')
    g.fillStyle = flame
    g.beginPath()
    g.moveTo(x - r, y)
    g.bezierCurveTo(x - r * 1.2, y - h * 0.45, x - r * 0.2, y - h * 0.6, x, y - h)
    g.bezierCurveTo(x + r * 0.5, y - h * 0.6, x + r * 1.2, y - h * 0.4, x + r, y)
    g.fill()
  }
  g.strokeStyle = burn ? '#5b3b27' : '#4d4648'
  g.lineWidth = Math.max(1.6, at.k * 0.13)
  g.beginPath()
  g.moveTo(x - r * 1.3, y + 1.5)
  g.lineTo(x + r * 1.3, y - 0.5)
  g.moveTo(x - r * 1.3, y - 0.5)
  g.lineTo(x + r * 1.3, y + 1.5)
  g.stroke()
}

export function atmosphere(g: CanvasRenderingContext2D, air: ChamberAir, view: View, w: number) {
  const at = project(view, w), s = air.live
  puffs(g, at, view, 'mist', air.particles('mist'))
  puffs(g, at, view, 'fog', air.particles('fog'))
  for (const family of ['ash', 'pollen', 'fireAsh', 'glitter', 'embers', 'flies'] as const)
    specks(g, at, s, family, air.particles(family))
}

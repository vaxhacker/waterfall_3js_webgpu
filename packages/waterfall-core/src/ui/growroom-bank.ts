import type { Settings } from '@waterfallsim/studio/scene/settings'
import { clamp, mix, smooth } from '@waterfallsim/studio/ui/growroom-ink'
import { plate, stand } from '@waterfallsim/studio/ui/growroom-glass'
import { sequence, turn, type Brush } from '@waterfallsim/studio/ui/growroom-leaf'
import { plantShape, type PlantPicture } from '@waterfallsim/studio/ui/growroom-plant'
import type { ShrubLook } from '@waterfallsim/studio/ui/growroom-shrubs'

/** The beds are six rows deep. Each row is one layer, so it can lean on its own. */
export const rows = [4.9, 3.5, 2.5, 1.85, 1.38, 1.04] as const
type Kind = 'hemp' | 'shrubs' | 'grass' | 'foreground'
export interface Site {
  kind: Kind
  row: number
  /** Distance from the middle of the stream. */
  x: number
  /** It appears above this density. */
  from: number
  seed: number
}

const groves = [[0, -1.5], [1, 1.3], [2, -1.05], [3, 1.2], [4, -0.95], [5, 1.12], [1, -2.1], [3, 1.9]] as const

function hempSites(pattern: Settings['plantLayout'], rand: () => number): Site[] {
  const sites: Site[] = []
  const site = (row: number, x: number) => sites.push({ kind: 'hemp', row, x, from: 0, seed: sites.length + 3 })
  if (pattern === 'Cultivated') for (const line of [0.72, 1.2, 1.7]) for (const side of [-1, 1]) for (let row = 0; row < 6; row++) site(row, side * line)
  else if (pattern === 'Waterside') for (let row = 0; row < 6; row++) for (const side of [-1, 1]) for (let k = 0; k < 2; k++) site(row, side * (0.56 + k * 0.3 + rand() * 0.16))
  else if (pattern === 'Grove') for (const [row, x] of groves) for (let k = 0; k < 4; k++) site(clamp(row + (k & 1), 0, 5), x + (k - 1.5) * 0.24 + (rand() - 0.5) * 0.12)
  else for (let i = 0; i < 34; i++) site(i % 6, (i % 12 < 6 ? -1 : 1) * (0.62 + (0.35 * rand() + 0.65 * ((i * 0.618) % 1)) * (i % 6 < 3 ? 2.6 : 1.5)))
  // Fill the whole bank thinly before any part of it is full.
  for (const [i, item] of sites.entries()) item.from = 96 * ((i * 0.618034) % 1)
  return sites
}

/** Where everything stands. It depends on the pattern alone, never on the width of the window. */
export function bankSites(pattern: Settings['plantLayout']): readonly Site[] {
  const rand = sequence(pattern.length * 101)
  const sites = hempSites(pattern, rand)
  for (const [kind, count, close, wide] of [['shrubs', 22, 0.62, 2.3], ['grass', 26, 0.5, 2], ['foreground', 18, 0.5, 1.5]] as const)
    for (let i = 0; i < count; i++) {
      const row = kind === 'foreground' ? 3 + i % 3 : i % 6
      sites.push({ kind, row, x: (rand() < 0.5 ? -1 : 1) * mix(close, wide, rand()), from: 96 * (i / count), seed: 100 + sites.length })
    }
  return sites
}

/** Relative height. Every step of the slider moves the tops, tall forms included. */
export const stature = (s: Settings) => 0.56 * (plantShape(s.hempForm).height * s.hempHeight) ** 0.62

interface Planting extends Site { size: number; vary: number }
export interface Row {
  z: number
  /** Edges of the drawing in the plate, and the line where stems meet soil. */
  top: number
  bottom: number
  soil: number
  plants: readonly Planting[]
}

/** What one row holds at these settings, back edge first. */
export function bankRow(s: Settings, row: number, sites: readonly Site[]): Row {
  const z = rows[row]!, [unit, soil] = stand(0, 1, -1, z)
  const plants: Planting[] = []
  let high = 0
  for (const site of sites) if (site.row === row && s.foliage) {
    const level = site.kind === 'foreground' ? s.foreground * 100 : s[site.kind]
    // A plant grows in over a few percent. None ever appears whole.
    const size = smooth(site.from, site.from + 9, level)
    if (!size) continue
    const vary = 1 + (sequence(site.seed * 7)() - 0.5) * s.plantVariation * 1.1
    plants.push({ ...site, size, vary })
    high = Math.max(high, vary * (site.kind === 'hemp' ? stature(s) * 1.42 : 0.74))
  }
  plants.sort((a, b) => Math.abs(b.x) - Math.abs(a.x))
  return { z, soil, plants, top: Math.max(0, soil - high * unit), bottom: Math.min(plate, soil + unit * 0.1) }
}

/** Paint one row. Draw the plate's own units, with the row's top edge at zero. */
export function paintRow(c: Brush, axis: number, width: number, { z, top, bottom, soil, plants }: Row, s: Settings, hemp: readonly PlantPicture[], shrubs: ShrubLook) {
  const [across] = stand(0, 1, 0, z), tall = stature(s) * across
  c.save()
  c.translate(0, -top)
  for (const { kind, x, seed, size, vary } of plants) {
    const at = axis + x * across, reach = kind === 'hemp' ? tall * 0.34 : across * 0.2
    if (at < -across || at > width + across) continue
    // The soil darkens only under what really grows there.
    c.fillStyle = `rgba(2,14,10,${(0.62 * s.rootShade * size).toFixed(3)})`
    c.beginPath()
    c.ellipse(at, soil, reach * vary, reach * 0.17, 0, 0, turn)
    c.fill()
    c.save()
    c.translate(at, soil)
    c.scale(seed & 1 ? -1 : 1, 1)
    c.globalAlpha = clamp(size * 3)
    if (kind === 'hemp') {
      const { image, foot, stem } = hemp[seed % hemp.length]!, scale = tall * vary * mix(0.3, 1, size) / stem
      c.drawImage(image, -image.width * scale / 2, -foot * scale, image.width * scale, image.height * scale)
    } else shrubs[kind](c, across * vary * mix(0.35, 1, size))
    c.restore()
  }
  // One glaze lights the crowns and sets the row back in the mist.
  const far = 1 - rows.findIndex(depth => depth === z) / 5
  const glaze = c.createLinearGradient(0, soil - tall * 1.15, 0, soil)
  glaze.addColorStop(0, `rgba(255,236,170,${mix(0.2, 0.1, far)})`)
  glaze.addColorStop(0.5, `rgba(120,190,160,${0.3 * far})`)
  glaze.addColorStop(1, `rgba(6,38,34,${mix(0.5, 0.34, far)})`)
  c.globalCompositeOperation = 'source-atop'
  c.fillStyle = glaze
  c.fillRect(0, top, width, bottom - top)
  c.restore()
}

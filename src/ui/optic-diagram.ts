import type { MoonbeamKey } from '@waterfallsim/studio/scene/moonlight'
import { dot, ray, ring, share, stroke } from '@waterfallsim/studio/ui/moon-guides'
import { sequence } from '@waterfallsim/studio/ui/lunar-disc'

const lit = '#ffb65f', dim = 'rgba(248,167,82,.43)', TAU = Math.PI * 2
const quarter = Math.PI / 2

/** The amber display: a small cross section of the light a setting shapes,
 * drawn at its value. 82 by 49 units, on a canvas of twice that. */
export function paintDiagram(c: CanvasRenderingContext2D, key: MoonbeamKey, value: (key: MoonbeamKey) => number) {
  const v = share(key, value(key))
  c.setTransform(2, 0, 0, 2, 0, 0)
  c.clearRect(0, 0, 82, 49)
  c.shadowColor = 'rgba(255,137,33,.48)'
  c.shadowBlur = 4
  switch (key) {
    case 'moonShafts': case 'moonBeamWidth': case 'moonBeamReach': case 'moonBeamShade': {
      const width = .386 + share('moonBeamWidth', value('moonBeamWidth')) * .996, length = key === 'moonBeamReach' ? 15 + v * 26 : 37
      for (let i = -7; i <= 7; i++) {
        const cut = key === 'moonBeamShade' && (i + 7) % 3 === 1 ? 1 - .76 * v : 1
        ray(c, 41, 5, 7, length * cut, quarter + width * i / 7, key === 'moonShafts' && Math.abs(i) > v * 7 ? dim : lit, 1.05)
      }
      ring(c, 41, 5, 40, dim, 1, quarter - width, quarter + width)
      dot(c, 41, 6, 3.4, lit)
      break
    }
    case 'moonBeamSoftness': case 'moonWarmth':
      for (let i = 0; i < 24; i++) {
        const t = i / 23, tone = key === 'moonWarmth'
        const ink = tone ? `rgb(${Math.round(136 + 119 * t)},${Math.round(200 - t * 32)},${Math.round(255 - t * 158)})` : lit
        c.globalAlpha = tone ? 1 : 1 / (1 + Math.exp((Math.abs(t - .5) - .23) * 65 / (1 + 6 * v)))
        stroke(c, 8 + i * 2.84, 12, 8 + i * 2.84, 35, ink, 2.1)
      }
      c.globalAlpha = 1
      if (key === 'moonWarmth') dot(c, 8 + 65 * v, 41, 2.8, lit)
      break
    case 'moonLight': case 'moonRing': case 'moonCorona':
      if (key === 'moonCorona') {
        const glow = c.createRadialGradient(41, 24, 0, 41, 24, 12 + 11 * v)
        glow.addColorStop(0, lit)
        glow.addColorStop(.52, dim)
        glow.addColorStop(1, 'transparent')
        c.fillStyle = glow
        c.fillRect(17, 0, 48, 49)
      }
      ring(c, 41, 24, 11, lit, 1.6)
      if (key === 'moonRing') {
        c.globalAlpha = .27 + v * .73
        ring(c, 41, 24, 20, lit, 1 + v * 2)
        c.globalAlpha = 1
      } else if (key === 'moonLight') for (let j = 0; j < 28; j++) ray(c, 41, 24, 15, 16 + v * 7, j / 28 * TAU, lit, 1.3)
      break
    case 'moonBeamMist': {
      const random = sequence(53)
      for (let i = 0; i < 18 + v * 94; i++) {
        const x = random() * 60 - 30, y = (random() - .5) * (39 - Math.abs(x) * .62)
        dot(c, 41 + x, 24 + y, .35 + random() * .95, lit)
      }
      break
    }
    case 'bowMoon':
      for (let j = 0; j < 7; j++) ring(c, 41, 41, 33 - 3 * j, j <= 6 * v ? lit : dim, 1.3, Math.PI * 1.036, Math.PI * 1.964)
      break
    case 'moonGlint':
      for (let j = 0; j < 9; j++) {
        const w = 7 + v * (8 + 5 * Math.cos(j * 13.9))
        stroke(c, 41 - w, 7 + j * 4, 41 + w, 7 + j * 4, lit, 1.6)
      }
  }
}

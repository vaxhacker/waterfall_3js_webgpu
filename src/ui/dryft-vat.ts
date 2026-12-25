import type { Settings } from '../sim/settings'
import type { Mote } from './particle-motion'

const turn = 2 * Math.PI
const noise = (n: number) => Math.abs(Math.sin(n * 127.1) * 43758.5453) % 1

/** Every tube feeds the same two curling streams. Sample them by seed and
 * particle number so adding more grains leaves the others on their paths.
 * The scene motion stirs each grain inside the current. */
export function vatFlow(width: number, height: number, s: Settings, seconds: number, windShift: number) {
  const wind = seconds * s.wind * s.moteWind + windShift
  const phase = seconds * .23 + .06 * wind
  const rx = width * .47, ry = height * .41
  const unit = Math.min(48, Math.max(26, Math.sqrt(width * height) / 14))

  function stream(r: number, offset: number, lift: number) {
    const angle = 6.8 * r - phase + .32 * Math.sin(3 * r + seconds * .37) + offset
    const x = r * Math.cos(angle), z = r * Math.sin(angle)
    const wave = .09 * s.moteTurbulence * Math.sin(5 * x + seconds * .51)
    return {
      x: width / 2 + rx * x,
      y: height * .48 + ry * (.84 * z - wave - .17 * x - lift),
      angle: Math.atan2(ry * (.84 * x + .17 * z), -rx * z),
      depth: z,
    }
  }

  function grain(layer: number, i: number, m: Mote) {
    const seed = s.moteSeed * 47.13 + layer * 719 + i
    const a = noise(seed + .13), b = noise(seed + .72), c = noise(seed + .44)
    const beat = turn * c + seconds * (.34 + b * .25)
    const radius = .07 + .89 * Math.sqrt(a)
    const r = radius + .35 * radius * (1 - radius) * Math.sin(beat + .5 * m.z)
    const offset = (i % 2) * Math.PI + (b - .5) * (.64 + 2.7 * c ** 4)
      + .09 * s.moteTurbulence * Math.cos(beat + 2 * r) + .1 * Math.sin(m.x + m.z * .4)
    const lift = .24 * Math.sin(beat + m.y * .48) * (.25 + c)
    const at = stream(r, offset, lift)
    return { ...at, px: unit * (.86 + .29 * at.depth + .52 * (c - .5)) }
  }

  /** Threads of reflected light make the current visible between grains.
   * Draw these behind the particles, with the same scene clock. */
  function currents(c: CanvasRenderingContext2D, strength: number) {
    c.save()
    c.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 64; i++) {
      const arm = i % 2, spread = noise(i + .84) - .5
      const begin = .06 + .48 * noise(i + .17), beat = i * 13 + seconds * .46
      c.beginPath()
      for (let j = 0; j <= 48; j++) {
        const r = begin + .44 * j / 48
        const offset = Math.PI * arm + .38 * spread + .09 * Math.sin(7 * r + beat)
        const lift = .09 * Math.cos(beat + 6 * r) + .045 * Math.sin(19 * r + beat)
        const at = stream(r, offset, lift)
        c.lineTo(at.x, at.y)
      }
      c.lineWidth = i % 3 ? .8 : 8
      c.strokeStyle = arm ? '#8f6afc' : '#578ce1'
      c.globalAlpha = strength * (i % 3 ? .105 : .022)
      c.stroke()
    }
    c.restore()
  }
  return { grain, currents }
}

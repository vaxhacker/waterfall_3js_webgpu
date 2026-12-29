import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Mote } from '@waterfallsim/studio/ui/particle-motion'

const turn = 2 * Math.PI
const noise = (n: number) => Math.abs(Math.sin(n * 127.1) * 43758.5453) % 1

/** Light curls around the sources. Open-air grains move through the
 * current at their own speed, including when stopped. */
export function vatFlow(width: number, height: number, s: Settings, seconds: number, windShift: number) {
  const wind = seconds * s.wind * s.moteWind + windShift
  const phase = seconds * .23 + .06 * wind
  const rx = width * .47, ry = height * .41

  function stream(r: number, offset: number, lift: number, clock: number) {
    const angle = 6.8 * r - clock + .32 * Math.sin(3 * r + clock * 1.6) + offset
    const x = r * Math.cos(angle), z = r * Math.sin(angle)
    const wave = .09 * s.moteTurbulence * Math.sin(5 * x + clock * 2.2)
    return {
      x: width / 2 + rx * x,
      y: height * .48 + ry * (.84 * z - wave - .17 * x - lift),
    }
  }

  function grain(id: 'ash' | 'pollen' | 'flies', i: number, m: Mote) {
    const seed = s.moteSeed * 47.13 + id.charCodeAt(0) * 719 + i
    const a = noise(seed + .13), b = noise(seed + .72), c = noise(seed + .44)
    // Keep gravity and crosswind pointing the right way. Bias each
    // falling path toward a fixed point on the spiral so its own speed
    // still determines how quickly the flake moves.
    const clock = id === 'flies' ? .42 * m.y + .18 * m.x + .12 * m.z : turn * c
    const radius = .07 + .89 * Math.sqrt(a)
    const r = radius + .35 * radius * (1 - radius) * Math.sin(clock + turn * c)
    const offset = (i % 2) * Math.PI + (b - .5) * .84
    const at = stream(r, offset, .18 * Math.sin(turn * c + clock), clock)
    const mix = id === 'flies' ? .78 : .51
    return { x: at.x * mix + width * (1 - mix) * (.5 + m.x / 18), y: at.y * mix + height * (1 - mix) * (1 - m.y / 9) }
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
        const at = stream(r, offset, lift, phase)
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

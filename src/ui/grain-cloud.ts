import type { AudioDesign } from '@waterfallsim/studio/scene/audio-design'
import { grainWindow } from '@waterfallsim/studio/scene/grain-score'

/** Projection of the grain envelope. The front profile follows the DSP
 * window exactly. Nested traces illustrate scatter and the change from
 * random arrivals to a burst roll. Measured capture has its own strip. */
export function drawCloud(canvas: HTMLCanvasElement, s: AudioDesign) {
  const pen = canvas.getContext('2d')
  if (!pen) return
  // BPM/15 is the number of sixteenths per second. At 120 BPM, a roll of four
  // every two steps gives 16 grains/s at full burst.
  const density = s.audioDensity * (1 - s.audioGrainBurst / 100)
    + s.audioGrainBurst / 100 * s.audioTempo * s.audioGrainRoll / (15 * s.audioGrainStride)
  // The drawing uses 2 × count + 1 outlines. Raising the density from 4 to 16
  // grains/s gives 29 then 39 outlines. The square root compresses the visual
  // change as the sound gets denser.
  const count = Math.round(9 + 2.4 * Math.sqrt(density))
  const spread = s.audioSpread / 100
  const width = 488 - spread * 118
  const profile = Array.from({ length: 161 }, (_, i) => grainWindow(s, i / 160))
  // Fixed particles keep edits coherent and leave playback randomness alone.
  let seed = 719
  const hash = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  pen.setTransform(2, 0, 0, 2, 0, 0)
  pen.clearRect(0, 0, 600, 92)
  pen.globalCompositeOperation = 'lighter'
  for (let row = -count; row <= count; row++) {
    const z = row / count
    const centre = 300 + z * (30 + 73 * spread)
    const baseline = 76 + z * 10
    const height = 62 - 32 * z * z
    const intensity = 1 - 0.72 * Math.abs(z)
    const size = width * (1 + z * 0.05)
    const start = centre - size / 2
    pen.beginPath()
    for (let i = 0; i < profile.length; i++) {
      const x = start + size * i / (profile.length - 1)
      const y = baseline - height * (profile[i] ?? 0)
      pen.lineTo(x, y)
    }
    pen.strokeStyle = row === 0 ? '#fff7b7' : row > 0 ? '#ff902c' : '#ff430f'
    pen.lineWidth = row === 0 ? 1.6 : 0.7
    pen.globalAlpha = row === 0 ? 1 : 0.56 * intensity
    pen.stroke()
    const glow = pen.createLinearGradient(0, baseline - height, 0, baseline)
    glow.addColorStop(0, '#fc660f')
    glow.addColorStop(0.15, '#dd3200')
    glow.addColorStop(1, '#150400')
    pen.globalAlpha = 1.1 * intensity / count
    pen.fillStyle = glow
    pen.fill()
    pen.fillStyle = row % 4 === 0 ? '#ffea91' : '#ff6a15'
    pen.globalAlpha = 0.43 + 0.37 * intensity
    for (let spark = 0; spark < 74; spark++) {
      const phase = hash()
      const level = profile[Math.round(phase * (profile.length - 1))] ?? 0
      const x = start + size * phase + (hash() - 0.5) * spread * 110
      const y = baseline - height * level + (hash() - 0.5) * (8 + 70 * hash() ** 3)
      const radius = 0.5 + hash() ** 4 * 1.4
      pen.fillRect(x, y, radius, radius)
    }
  }
}

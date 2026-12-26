import { chantFormants } from '../../../simulation/instruments/chant/chant'

type Brush = CanvasRenderingContext2D

// Cross sections at oo, oh, ah, eh and ee. Each section describes the
// outer curve and the airway, so a glide can round and part the lips.
const widths = [65, 92, 114, 125, 139]
const heights = [55, 59, 62, 50, 36]
const gaps = [24, 52, 78, 90, 111]
const openings = [24, 34, 39, 23, 11]
function section(values: number[], vowel: number) {
  const t = vowel / 25
  const i = Math.min(3, Math.floor(t))
  const a = values[i] ?? 0, b = values[i + 1] ?? a
  return a + (b - a) * (t - i)
}

function halo(g: Brush) {
  g.lineWidth = 0.8
  for (const r of [73, 77, 96, 98, 128, 160]) {
    g.beginPath()
    g.arc(0, 0, r, 0, 2 * Math.PI)
    g.strokeStyle = r === 77 || r === 96 ? '#ffca873f' : '#dd9ef127'
    g.stroke()
  }
  g.beginPath()
  for (let i = 0; i < 144; i++) {
    const a = i * Math.PI / 72
    const r = i % 6 ? 88 : 81
    g.moveTo(Math.cos(a) * r, Math.sin(a) * r)
    g.lineTo(Math.cos(a) * 93, Math.sin(a) * 93)
  }
  g.strokeStyle = '#ffda8e5c'
  g.stroke()
}

// The same four centre frequencies that drive the filters set the
// spacing of the strands on either side of the mouth.
function strands(g: Brush, edge: number, vowel: number, harmonics: number, breath: number) {
  const frequencies = chantFormants(vowel)
  const colour = g.createLinearGradient(0, 0, edge, 0)
  colour.addColorStop(0, '#ff594a')
  colour.addColorStop(0.34, '#ffb676')
  colour.addColorStop(0.6, '#ed7dbe')
  colour.addColorStop(0.84, '#c6bfff')
  colour.addColorStop(1, '#7d75fe00')
  g.strokeStyle = colour
  g.lineWidth = 0.8
  for (const [i, hz] of frequencies.entries()) {
    const amplitude = (31 + harmonics * i * 0.056) * (i % 2 ? 1 : -1)
    for (let j = 0; j < 7; j++) {
      g.beginPath()
      const phase = 0.21 * j + i + vowel / 43
      for (let x = 0; x < edge + 3; x += 3) {
        const t = x / edge
        const width = Math.sin(Math.PI * t)
        const signal = Math.sin(phase + (0.026 + hz * 0.00001) * x) + 0.4 * Math.sin(17 * t + i)
        g.lineTo(x, amplitude * width * signal + (j - 3) * (breath * 0.04) * t)
      }
      g.globalAlpha = j === 0 ? 0.8 : 0.31
      g.stroke()
    }
  }
  g.globalAlpha = 1
}

function lips(g: Brush, vowel: number, aperture: number) {
  const width = section(widths, vowel)
  const height = section(heights, vowel) * (0.55 + 0.45 * aperture)
  const gap = section(gaps, vowel)
  const open = section(openings, vowel) * aperture
  const round = Math.max(0, 1 - vowel / 32)
  // Trace from corner to corner. The upper ridge has a shallow bow, the
  // lower rim curves under the opening and both meet at a fine crease.
  function contour(upper: boolean, t: number) {
    const w = gap + (width - gap) * t
    const h = open + (height - open) * t
    const corner = -Math.min(3, h * 0.14) - t * vowel * 0.034
    const pucker = round * (1 - 0.55 * t)
    const reach = w * (0.67 + 0.33 * pucker)
    const lift = h * (0.16 + 0.47 * pucker)
    const bow = h * (0.89 - 0.13 * t)
    const roll = h * (1.15 + 0.17 * t)
    g.moveTo(-w, corner)
    if (upper) {
      g.bezierCurveTo(-reach, -lift, -w * 0.44, -roll, -w * 0.11, -bow * 1.09)
      g.bezierCurveTo(-w * 0.046, -bow, w * 0.046, -bow, w * 0.11, -bow * 1.09)
      g.bezierCurveTo(w * 0.44, -roll, reach, -lift, w, corner)
    } else {
      g.bezierCurveTo(-reach, lift, -w * 0.63, h * 1.05, 0, h * 1.05)
      g.bezierCurveTo(w * 0.63, h * 1.05, reach, lift, w, corner)
    }
  }
  const metal = g.createLinearGradient(-width, 0, width, 0)
  metal.addColorStop(0, '#ff7636')
  metal.addColorStop(0.13, '#ffcc79')
  metal.addColorStop(0.27, '#fff1a8')
  metal.addColorStop(0.43, '#ff865b')
  metal.addColorStop(0.54, '#ffbc87')
  metal.addColorStop(0.68, '#ffedf1')
  metal.addColorStop(0.85, '#ffa5b3')
  metal.addColorStop(1, '#d85a8d')
  const enamel = g.createLinearGradient(0, -height, 0, height)
  enamel.addColorStop(0, '#9d345a')
  enamel.addColorStop(0.26, '#53162c')
  enamel.addColorStop(0.52, '#100819')
  enamel.addColorStop(0.66, '#35132f')
  enamel.addColorStop(0.8, '#9f3945')
  enamel.addColorStop(1, '#290f28')
  g.beginPath()
  contour(true, 1)
  contour(false, 1)
  g.shadowBlur = 14
  g.shadowColor = '#ff794b7a'
  g.fillStyle = enamel
  g.fill()
  g.shadowBlur = 0
  g.strokeStyle = metal
  g.lineWidth = 0.84
  for (const upper of [true, false]) {
    for (let i = 0; i <= 18; i++) {
      const t = i / 18
      g.beginPath()
      contour(upper, t)
      g.globalAlpha = 0.25 + 0.7 * (Math.cos((t - (upper ? 0.27 : 0.54)) * 4.3) ** 2)
      g.stroke()
    }
  }
  g.globalAlpha = 1
  g.beginPath()
  contour(true, 0)
  contour(false, 0)
  g.fillStyle = '#0f0717'
  g.fill()
  g.shadowColor = '#ff9d67'
  g.shadowBlur = 7
  g.stroke()
  g.shadowBlur = 0
}

export function drawSinger(canvas: HTMLCanvasElement, vowel: number, harmonics: number, breath: number, aperture: number) {
  const g = canvas.getContext('2d')
  const w = canvas.clientWidth, h = canvas.clientHeight
  if (!g || !w || !h) return
  const ratio = Math.min(devicePixelRatio || 1, 2)
  const width = Math.round(w * ratio), height = Math.round(h * ratio)
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }
  g.clearRect(0, 0, width, height)
  const scale = Math.min(height / 174, width / 372)
  g.save()
  g.setTransform(scale, 0, 0, scale, width / 2, height / 2)
  halo(g)
  g.save()
  strands(g, width / (2 * scale), vowel, harmonics, breath)
  g.scale(-1, 1)
  strands(g, width / (2 * scale), vowel, harmonics, breath)
  g.restore()
  lips(g, vowel, aperture)
  g.restore()
}

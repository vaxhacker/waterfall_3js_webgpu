import type { AudioDesign } from '@waterfallsim/studio/scene/audio-design'
import type { VoiceReading } from '@waterfallsim/studio/scene/voice'

// The same margins drive the artwork and the touch surface. Leave enough
// room to see the entire marker even at minimum pressure or at either end.
export function mouthBounds(w: number, h: number) {
  const side = Math.min(38, w * 0.12)
  return { left: side, top: 23, width: w - 2 * side, height: h - 56 }
}

const tau = 2 * Math.PI
const vowels = ['OO', 'OH', 'AH', 'EH', 'EE']

/** Look into the open tube. Engraved rings surround the editable mouth.
 * The rim takes its flare from Bore, the ripples from lip tension and
 * voiced roughness. Brightness reacts to measured, pre-mixer energy. */
export function drawMouth(canvas: HTMLCanvasElement, s: AudioDesign, voice?: VoiceReading) {
  const g = canvas.getContext('2d')
  const w = canvas.clientWidth, h = canvas.clientHeight
  if (!g || w < 1 || h < 1) return
  const ratio = Math.min(2, window.devicePixelRatio)
  const width = Math.ceil(w * ratio), height = Math.ceil(h * ratio)
  if (width !== canvas.width || height !== canvas.height) {
    canvas.width = width
    canvas.height = height
  }
  g.setTransform(ratio, 0, 0, ratio, 0, 0)
  g.clearRect(0, 0, w, h)
  const bounds = mouthBounds(w, h)
  const air = s.audioDidgeridooBreath / 100, vowel = s.audioDidgeridooVowel / 100
  const cx = bounds.left + bounds.width * vowel
  const cy = bounds.top + bounds.height * (1 - air)
  const level = Math.min(1, (voice?.level ?? 0) * 6)
  const hit = voice?.phase ?? 0
  const time = voice?.time ?? 0
  const lips = s.audioDidgeridooLips / 100
  const bore = s.audioDidgeridooBore / 100
  const grit = s.audioDidgeridooVoice / 100
  const radius = Math.min(w * 0.32, h * 0.66)
  const breath = 1 + hit * 0.16 + level * 0.09
  const halo = g.createRadialGradient(cx, cy, 0, cx, cy, radius * 1.6)
  halo.addColorStop(0, '#101517')
  halo.addColorStop(0.16, '#542d27')
  halo.addColorStop(0.38, '#db6a3732')
  halo.addColorStop(1, '#9d351000')
  g.fillStyle = halo
  g.fillRect(0, 0, w, h)

  // A sheaf of longitudinal streamlines fans out from the opening.
  const foil = g.createLinearGradient(0, 0, w, 0)
  foil.addColorStop(0, '#a7ecec')
  foil.addColorStop(vowel * 0.74 + 0.13, '#ffd484')
  foil.addColorStop(1, '#f7935f')
  g.lineWidth = 0.8
  g.strokeStyle = foil
  for (let i = -18; i <= 18; i++) {
    const f = i / 18
    g.beginPath()
    const mote = (i * i * 5.3 + 224 + w + time * 41) % w
    for (let x = 0; x <= w + 4; x += 5) {
      const u = (x - cx) / radius
      const spread = 1 - Math.exp(-u * u * 1.4)
      const swirl = Math.sin(3 * u - time + 3 * f) + 0.6 * Math.sin(5 * u + f - time * 0.65)
      const y = (cy - h * 0.49) * (1 - spread) + h * 0.49
        + f * radius * (0.09 + spread * (0.55 + bore * 0.26))
        + swirl * radius * 0.085 * spread * breath
      g.lineTo(x, y)
      if (Math.abs(mote - x) <= 2.5) {
        g.globalAlpha = (0.44 + level * 0.42) * spread
        g.fillStyle = '#ffc378'
        g.fillRect(x, y, 1.7 + hit * 3, 1.45)
      }
    }
    g.globalAlpha = (i % 5 === 0 ? 0.43 : 0.18) * (0.6 + air)
    g.stroke()
  }

  // A slightly different centre for every contour makes the inner boundary
  // legible against the outer rings as the player moves to a corner.
  g.save()
  g.translate(cx, cy)
  const light = g.createLinearGradient(-radius, radius * 0.5, radius, -radius * 0.5)
  light.addColorStop(0, '#ff7140')
  light.addColorStop(0.26, '#ffab57')
  light.addColorStop(0.42, '#ffebae')
  light.addColorStop(0.61, '#ffd384')
  light.addColorStop(0.86, '#e2794d')
  light.addColorStop(1, '#a6533f')
  g.strokeStyle = light
  g.globalCompositeOperation = 'lighter'
  for (let ring = 0; ring < 42; ring++) {
    const z = ring / 41
    const r = 20 + radius * (0.8 + bore * 0.5) * z ** 1.63 * breath
    const shine = (1 + Math.cos(tau * (z * 2.8 - time * 0.43))) / 2
    g.globalAlpha = (0.22 + 0.53 * shine + 0.19 * level) * (1 - z ** 3) * (0.66 + z)
    g.lineWidth = ring % 7 === 0 ? 1.45 : 0.91
    g.beginPath()
    for (let j = 0; j < 96; j++) {
      const a = (j / 96) * tau
      const ripple = Math.sin(a * 3 + 4.7 * z + time * 0.44) * 0.083
        + Math.cos(a * 5 - 7 * z - time * 0.53) * 0.067 * lips
        + Math.sin(a * 11 + 13 * z + time * 0.6) * 0.046 * grit
      const depth = r * (1 + ripple)
      g.lineTo(depth * Math.cos(a) * (1.12 + z * (0.44 + bore)) + z * (w * 0.5 - cx) * 0.6,
        depth * Math.sin(a) * (0.48 + 0.45 * air) + z * (h * 0.52 - cy) * 0.68)
    }
    g.closePath()
    g.stroke()
  }
  g.restore()

  // Project the handle onto both scales. Preserve a dark border under the
  // symbols so an extreme does not disappear into an illuminated contour.
  g.globalAlpha = 1
  g.lineWidth = 1
  g.strokeStyle = '#fff3ca62'
  g.setLineDash([2, 4])
  g.beginPath()
  g.moveTo(14, cy)
  g.lineTo(w - 14, cy)
  g.moveTo(cx, 6)
  g.lineTo(cx, h - 21)
  g.stroke()
  g.setLineDash([])
  g.fillStyle = '#e4c6a685'
  for (let i = 0; i <= 20; i++) {
    const size = i % 5 === 0 ? 7 : 3
    const y = bounds.top + i * bounds.height / 20
    g.fillRect(6, y, size, 1)
    g.fillRect(w - 6 - size, y, size, 1)
  }
  const shade = g.createLinearGradient(0, h - 29, 0, h)
  shade.addColorStop(0, '#120f1000')
  shade.addColorStop(0.58, '#120f10d9')
  g.fillStyle = shade
  g.fillRect(0, h - 29, w, 29)
  g.textAlign = 'center'
  g.font = '600 11px system-ui'
  for (const [i, syllable] of vowels.entries()) {
    const x = bounds.left + i * bounds.width / 4
    g.fillStyle = Math.round(vowel * 4) === i ? '#fff4c2' : '#c7ab97'
    g.fillText(syllable, x, h - 7)
  }
  g.fillStyle = '#ffe198'
  g.fillRect(cx - 8, h - 2, 16, 2)
  g.fillRect(4, cy - 1, 11, 3)
  g.fillRect(w - 15, cy - 1, 11, 3)
  g.beginPath()
  g.arc(cx, cy, 10.5, 0, tau)
  g.fillStyle = '#150f12'
  g.fill()
  g.lineWidth = 1.5
  g.strokeStyle = '#fff1c4'
  g.stroke()
  g.beginPath()
  g.arc(cx, cy, 4.5 + hit * 2, 0, tau)
  g.fillStyle = '#a4f4ec'
  g.shadowColor = '#9dfff2'
  g.shadowBlur = 5
  g.fill()
  g.shadowBlur = 0
}

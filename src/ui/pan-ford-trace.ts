import type { FordNote } from '../sim/pan-ford-score'

export const traceNames = ['reed', 'deep', 'tail'] as const
export type TraceName = (typeof traceNames)[number]

/** Where each wave sits in the glass, as a share of the radius, how much of
 * a second it shows and how many cycles a second it travels. */
const lines = {
  reed: { y: -0.4, height: 0.15, seconds: 0.044, travel: 0.42, color: '#c4fbe4' },
  deep: { y: 0.0, height: 0.24, seconds: 0.06, travel: 0.17, color: '#7ff0d0' },
  tail: { y: 0.42, height: 0.15, seconds: 0.086, travel: 0.06, color: '#5cb9c9' },
} as const satisfies Record<TraceName, object>
export const traceLines = lines

const quietest = -57
/** Height of a trace from 0 to 1, on a decibel scale. */
export const traceHeight = (rms: number) =>
  rms > 0 ? Math.max(0, Math.min(1, 1 - 20 * Math.log10(rms * Math.SQRT2) / quietest)) : 0

export interface TraceFrame {
  steps: number
  notes: readonly FordNote[]
  rate?: number
  /** Audio clock. It moves the waves, so they stand still when it does. */
  time?: number
  phase?: number
  traces?: Partial<Record<TraceName, Float32Array>>
}

/** A steady window on recent samples: start where the wave rises through
 * zero, then let it travel by a slow, even slip of one period. */
export function traceWindow(samples: Float32Array, rate: number, seconds: number, slip: number) {
  const length = Math.min(samples.length, Math.round(rate * seconds))
  const latest = samples.length - length - 1
  let first = -1, second = -1
  for (let i = 1; i < latest; i++) {
    if (samples[i - 1]! < 0 && samples[i]! >= 0) {
      if (first < 0) first = i
      else if (i - first > rate / 400) {
        second = i
        break
      }
    }
  }
  if (first < 0) return { from: 0, length }
  const period = second > 0 ? second - first : 0
  return { from: Math.min(latest, first + Math.round(period * slip)), length }
}

const turn = 2 * Math.PI
const angle = (share: number) => share * turn - turn / 4

/** One revolution of the rim is one phrase. The waves inside are samples of
 * the voice and its tail. Nothing here moves unless the instrument does. */
export function drawGlass(
  pen: CanvasRenderingContext2D, size: number, picture: CanvasImageSource | undefined, frame: TraceFrame,
) {
  const c = size / 2, rim = c - 4, radius = c * 0.8
  const time = frame.time ?? 0
  pen.clearRect(0, 0, size, size)
  pen.save()
  pen.beginPath()
  pen.arc(c, c, radius, 0, turn)
  pen.clip()
  pen.fillStyle = '#020b10'
  pen.fillRect(0, 0, size, size)

  const levels = {} as Record<TraceName, number>
  for (const name of traceNames) {
    const samples = frame.traces?.[name]
    let sum = 0
    if (samples) for (let i = 0; i < samples.length; i += 4) sum += samples[i]! ** 2
    levels[name] = samples ? traceHeight(Math.sqrt(4 * sum / samples.length)) : 0
  }
  if (picture) {
    // The bass bends the falls by a few pixels, and only while it sounds.
    const bands = 36, sway = size * 0.012 * levels.deep
    const start = c - radius, side = 2 * radius, step = side / bands
    const { width, height } = picture as HTMLImageElement
    pen.globalAlpha = 0.78 + 0.22 * levels.deep
    for (let i = 0; i < bands; i++) {
      const shift = sway * Math.sin(i * 0.62 - time * 2.1) * (0.35 + 0.65 * i / bands)
      pen.drawImage(picture, 0, i * height / bands, width, height / bands,
        start - 6 + shift, start + i * step, side + 12, step + 0.6)
    }
    pen.globalAlpha = 1
  }
  // Darken the glass behind the waves and towards its edge.
  const depth = pen.createRadialGradient(c, c * 0.9, radius * 0.1, c, c, radius)
  depth.addColorStop(0, '#0210161f')
  depth.addColorStop(0.62, '#02101670')
  depth.addColorStop(1, '#010609f5')
  pen.fillStyle = depth
  pen.fillRect(0, 0, size, size)

  pen.lineWidth = 1
  pen.strokeStyle = '#8fe9d51f'
  for (const share of [0.33, 0.66]) {
    pen.beginPath()
    pen.arc(c, c, radius * share, 0, turn)
    pen.stroke()
  }

  if (frame.phase !== undefined) {
    const at = angle(frame.phase)
    const wake = pen.createConicGradient(at, c, c)
    wake.addColorStop(0, '#74f2d300')
    wake.addColorStop(0.86, '#74f2d300')
    wake.addColorStop(1, '#74f2d32e')
    pen.fillStyle = wake
    pen.fillRect(0, 0, size, size)
    pen.strokeStyle = '#a4ffe366'
    pen.beginPath()
    pen.moveTo(c + Math.cos(at) * radius * 0.08, c + Math.sin(at) * radius * 0.08)
    pen.lineTo(c + Math.cos(at) * radius, c + Math.sin(at) * radius)
    pen.stroke()
  }

  for (const name of traceNames) {
    const line = lines[name], y = c + radius * line.y
    const half = Math.sqrt(1 - line.y ** 2) * radius * 0.95
    const samples = frame.traces?.[name], tall = levels[name]
    pen.strokeStyle = line.color
    if (!samples || !tall || !frame.rate) {
      pen.globalAlpha = 0.34
      pen.lineWidth = 1.2
      pen.beginPath()
      pen.moveTo(c - half, y)
      pen.lineTo(c + half, y)
      pen.stroke()
      pen.globalAlpha = 1
      continue
    }
    const { from, length } = traceWindow(samples, frame.rate, line.seconds, (time * line.travel) % 1)
    let peak = 1e-6
    for (let i = from; i < from + length; i++) peak = Math.max(peak, Math.abs(samples[i]!))
    const points = Math.round(half * 1.2), gain = radius * line.height * tall / peak
    pen.beginPath()
    for (let i = 0; i <= points; i++) {
      const share = i / points, place = from + share * (length - 2), k = Math.floor(place)
      const value = samples[k]! + (samples[k + 1]! - samples[k]!) * (place - k)
      // Pinch both ends into the glass, so no wave is cut off by the rim.
      pen.lineTo(c - half + 2 * half * share, y - value * gain * Math.sin(Math.PI * share) ** 0.6)
    }
    pen.lineJoin = 'round'
    // A dark edge keeps the line readable over white water.
    pen.strokeStyle = '#010b0f'
    pen.globalAlpha = 0.62
    pen.lineWidth = name === 'deep' ? 10 : 8
    pen.stroke()
    pen.strokeStyle = line.color
    pen.globalAlpha = 0.2
    pen.lineWidth = name === 'deep' ? 8 : 5.5
    pen.stroke()
    pen.globalAlpha = 0.62 + 0.38 * tall
    pen.lineWidth = name === 'deep' ? 2.3 : 1.5
    pen.stroke()
    pen.globalAlpha = 1
  }
  pen.restore()

  // The rim: numbered bars, the beats between them, and the notes.
  const bars = frame.steps / 16, marks = bars * 4
  const digits = Math.max(9, Math.min(12, size / 30)), every = bars > 8 ? 2 : 1
  pen.font = `600 ${digits}px "DIN Alternate", Bahnschrift, "Roboto Condensed", "Arial Narrow", sans-serif`
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  for (let i = 0; i < marks; i++) {
    const at = angle(i / marks), x = Math.cos(at), y = Math.sin(at)
    if (i % 4 === 0 && (i / 4) % every === 0) {
      pen.fillStyle = '#c3d8d3'
      pen.fillText(String(i / 4 + 1), c + x * (rim - digits / 2), c + y * (rim - digits / 2) + 0.5)
      continue
    }
    pen.strokeStyle = i % 4 ? '#6d8a85' : '#c3d8d3'
    pen.lineWidth = 1
    pen.beginPath()
    pen.moveTo(c + x * (rim - 2), c + y * (rim - 2))
    pen.lineTo(c + x * (rim - (i % 4 ? 5 : 9)), c + y * (rim - (i % 4 ? 5 : 9)))
    pen.stroke()
  }
  const lane = radius + 6
  for (const { step, stroke } of frame.notes) {
    const from = step / frame.steps, share = (stroke === 'full' ? 3 : 1) / frame.steps
    const place = frame.phase === undefined ? -1 : (frame.phase - from + 1) % 1
    const sounding = place >= 0 && place < Math.max(share, 0.5 / bars / 4)
    pen.strokeStyle = pen.fillStyle = sounding ? '#c8ffee' : '#3d9d8f'
    pen.lineWidth = sounding ? 3.5 : 2.5
    pen.lineCap = 'round'
    pen.beginPath()
    pen.arc(c, c, lane, angle(from), angle(from + Math.max(0.0005, share)))
    pen.stroke()
    pen.lineCap = 'butt'
    pen.beginPath()
    pen.arc(c + Math.cos(angle(from)) * lane, c + Math.sin(angle(from)) * lane, sounding ? 4.4 : 3.4, 0, turn)
    pen.fill()
  }
}

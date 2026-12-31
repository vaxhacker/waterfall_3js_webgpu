import type { KeyMap } from '@waterfallsim/studio/scene/insert-design'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { combChords, echoHeads, transport } from '@waterfallsim/studio/scene/space-design'

type Surface = CanvasRenderingContext2D
export const noteHz = (note: number) => 440 * 2 ** ((note - 69) / 12)

// The rack option and the moving handle use the same 64 × 26 outline.
export const shipOutline = 'M32 2Q35 5 36 12L43 20V22L35 19H29L21 22V20L28 12Q29 5 32 2Z'
let hull: Path2D | undefined
export function ship(c: Surface, x: number, y: number, level: number) {
  hull ??= new Path2D(shipOutline)
  c.save()
  c.translate(x - 32, y - 13)
  c.fillStyle = '#83f8ed'
  c.fillRect(30, 19, 4, 2 + 4 * level)
  c.fillStyle = '#ffb66f'
  c.strokeStyle = '#081b29'
  c.lineWidth = 1.25
  c.fill(hull)
  c.stroke(hull)
  c.fillStyle = '#102635'
  c.beginPath()
  c.arc(32, 11, 2, 0, 2 * Math.PI)
  c.fill()
  c.restore()
}

/** Each ring represents a room path or a drone voice. */
export function orbits(c: Surface, w: number, h: number, machine: boolean, size: number, level: number, top = 0) {
  const count = machine ? 5 : 4
  const cx = w * .5, cy = (h + top) * .5
  const halo = c.createRadialGradient(cx, cy, 1, cx, cy, w * .42)
  halo.addColorStop(0, machine ? '#be7844' : '#70d4be')
  halo.addColorStop(.07, machine ? '#673f36' : '#226360')
  halo.addColorStop(.55, machine ? '#332940' : '#123537')
  halo.addColorStop(1, '#071819')
  c.fillStyle = halo
  c.fillRect(0, 0, w, h)
  for (let i = 1; i <= 185; i++) {
    c.fillStyle = i % 3 ? '#b2d7eb77' : '#ffedb5'
    c.fillRect((i * i * 41.73) % w, (i * 79.3) % h, i % 4 ? 1 : 2, 1)
  }
  c.save()
  c.translate(cx, cy)
  // Stars reach behind the title. The paths fit the playable part below it.
  const room = h - top
  c.rotate(-.42 * room / w)
  for (let j = 1; j <= count; j++) {
    const radius = j / count * (.62 + size * .0038)
    const x = w * .46 * radius, y = room * .37 * radius
    c.lineWidth = 1 + level
    c.strokeStyle = machine ? '#ffdca599' : '#b1ffeb99'
    c.beginPath()
    c.ellipse(0, 0, x, y, 0, 0, Math.PI * 2)
    c.stroke()
    c.fillStyle = machine ? '#ffbf80' : '#adf8eb'
    c.beginPath()
    c.arc(x * Math.cos(j * 4), y * Math.sin(j * 4), 2 + 2 * level, 0, Math.PI * 2)
    c.fill()
  }
  c.restore()
}

/** Timing guide in units of the head clock. The first pass is amber.
 * For later returns, combine all paths arriving at the same instant.
 * This is a routing diagram, before saturation, drift and filtering. */
export function repeats(mode: number, feedback: number) {
  const heads = echoHeads(mode)
  const taps = new Float32Array(13)
  // For each active head h, a path to tick n comes from a direct hit at n = h or a
  // return at n−h. With heads 1 and 2 at 50% feedback, tick 1 gets ½. Tick 2 gets
  // (1 + ½ × ½)/2 = 0.625, louder in this model than tick 1.
  for (let n = 1; n < taps.length; n++) {
    let total = 0
    for (const delay of heads) {
      if (n === delay) total++
      else if (n > delay) total += taps[n - delay]! * feedback / 100
    }
    taps[n] = total / (heads.length || 1)
  }
  return { heads, taps }
}

// Only the preview needs a list. The worklet keeps each delay as a
// scalar and uses the identical conversion from the transport factory.
export function headPositions(s: Settings, k: KeyMap) {
  const mode = s[k.audioEchoDistance]
  if (mode < .5) return undefined
  const ips = s[k.audioEchoSpeed], free = mode >= 1.5
  return [
    transport.seconds(s[k.audioEchoInch1], ips, free ? s[k.audioEchoTime] : undefined),
    transport.seconds(s[k.audioEchoInch2], ips, free ? s[k.audioEchoTime2] : undefined),
    transport.seconds(s[k.audioEchoInch3], ips, free ? s[k.audioEchoTime3] : undefined),
  ]
}

export function tape(c: Surface, w: number, h: number, mode: number, feedback: number, spring: number, distances?: readonly number[]) {
  const { heads, taps } = repeats(mode, feedback)
  const gap = w / taps.length
  if (mode >= 4 && spring > 0) {
    const height = h * (heads.length ? .15 : .44) * spring / 100
    c.strokeStyle = '#93caff'
    c.lineWidth = 1.5
    c.beginPath()
    for (let x = 10; x < w - 10; x++) {
      const t = (x - 10) / (w - 20)
      c.lineTo(x, h * (heads.length ? .71 : .5) + height * Math.sin(t * 40 * Math.PI) * Math.exp(-2 * t))
    }
    c.stroke()
  }
  if (!heads.length) return
  c.textAlign = 'center'
  c.font = 'bold 11px monospace'
  const base = h - 19
  if (distances) {
    // Off-grid heads can arrive in any order. Draw actual first arrivals
    // on separate rows, without predicting repeats on a fictitious grid.
    const scale = (w - 40) / Math.max(...distances)
    for (const [i, time] of distances.entries()) {
      const x = 18 + time * scale, y = 15 + i * (base - 20) / 3
      c.fillStyle = heads.includes(i + 1) ? '#ffba6e' : '#87a9a4'
      c.fillRect(6, y + 4, x - 6, 1)
      c.fillText('H' + (i + 1), x, y)
    }
    return
  }
  for (let i = 1; i < taps.length; i++) {
    const x = Math.round(i * gap), direct = heads.includes(i)
    const width = Math.max(3, Math.floor(gap * .26))
    const height = Math.min(1, taps[i]!) * (base - 8)
    const color = direct ? '#ffba6e' : '#6debcd'
    c.fillStyle = '#b4f6d71c'
    c.fillRect(x, 6, 1, base - 6)
    c.fillStyle = color + '99'
    c.fillRect(x - width / 2, base - height, width, height)
    c.fillStyle = color
    if (height) c.fillRect(x - width / 2, base - height, width, 2)
    if (i <= 3) {
      c.fillStyle = direct ? color : '#87a9a4'
      c.fillText('H' + i, x, h - 5)
    }
  }
}

/** Show one row per voice on the same linear frequency scale. Negative
 * feedback shifts the peaks by half a period. This omits stereo detune. */
export function teeth(c: Surface, w: number, h: number, voice: number, note: number, ring: number) {
  if (w <= 22) return
  const chord = combChords[voice] ?? combChords[0]
  const row = (h - 12) / chord.length
  // A round trip of T seconds reinforces frequencies n/T. Negative feedback adds
  // half a turn, so constructive returns fall at (n + ½)/T. At A440 the first
  // plotted peak moves from 440 to 220 Hz.
  const sign = ring < 0 ? .5 : 1
  const strength = Math.abs(ring) / 100
  // Span six octaves of fundamentals without losing the first tooth at the top.
  const range = noteHz(96)
  for (let j = 0; j < chord.length; j++) {
    const y = h - 6 - j * row
    const hz = noteHz(note + chord[j]!)
    const gap = (w - 22) * hz / range
    c.fillStyle = '#a0d7ff33'
    c.fillRect(10, y, w - 20, 1)
    c.fillStyle = ring < 0 ? '#ffbf81' : j % 2 ? '#aaa6fc' : '#81e4df'
    for (let x = 10 + sign * gap; x < w - 8; x += gap)
      c.fillRect(Math.floor(x), y, Math.max(1, Math.min(4, gap / 3)), -(row - 4) * strength)
  }
}

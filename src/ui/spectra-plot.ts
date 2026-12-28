import type { SpectraReading } from '../sim/meter-tap'
import { bands, decibels, hzAt, hzPosition, intensity, type SpectraFrame } from '../sim/spectra'
import type { Display } from './spectra-display'

export const views = {
  'Waterfall': 'The brighter the stream, the louder the frequency. The current spectrum flows down over the older sound.',
  'Curtains': 'The crest of each fall measures the stronger channel at that frequency. Ripples carry its history from crest to pool.',
  'Ridges': 'Each contour shows the stronger channel at every frequency. The nearest ridge is the newest.',
  'Spectrogram': 'Frequency runs from bass at the bottom to treble at the top. The newest spectrum enters from the right.',
  'Spectrum': 'Left and right FFT peaks on a logarithmic frequency scale. A full-scale sine centred on a bin measures 0 dBFS.',
  'Stereo bands': 'Peak levels for forty logarithmic bands. Left rises above the centre line and right extends below it.',
  'Sunburst': 'Low to high frequencies run clockwise above the centre for left and counterclockwise below it for right. Length shows level.',
  'Waveform': 'Simultaneous left and right sample amplitudes. Both traces share the same automatic vertical scale.',
  'Mid / Side': 'Mid is half the sum of both channels. Side is half the difference. Mono produces no side signal.',
  'Stereo field': 'Phase scope. Mono is vertical and opposing channels are horizontal. Diagonals show hard left and right. The scale follows peak amplitude.',
  'Level history': 'Left and right sample peaks over time. The filled contour shows stereo RMS. Gaps indicate missing samples.',
  Levels: 'The solid bars show the average level in each ear. The thin marks catch the highest peaks.',
  Loudness: 'Compare the last 400 milliseconds with a slower three-second trace. The dashed line shows the average for this pass.',
}
export type SpectraView = keyof typeof views

export const palettes = {
  'Jade falls': ['#051828','#123e59','#008e93','#72f8cc','#ffd06c','#fffcdb'],
  'Firefall': ['#231730','#643058','#cc4751','#ff874b','#ffdf7b','#fffde7'],
  'Blue hour': ['#0e2041','#353f8d','#387ceb','#70ecfd','#c5baff','#f4f6ff'],
  'Moss garden': ['#0a241b','#1b5a39','#52a957','#b5e968','#ffe58d','#feffe9'],
  'Ghost orchid': ['#21173c','#493c88','#9662dc','#fd9bd6','#ffdc9d','#fff7fd'],
  'Glacier': ['#152534','#245471','#5094b4','#85d6f2','#d9fcff','#ffffff'],
} as const
export type SpectraPalette = keyof typeof palettes

type Ink = CanvasRenderingContext2D
type Ramp = typeof palettes[SpectraPalette]
export type Probe = { x: number, y: number }

/** The trace excludes the axis labels. Use layout pixels for both painting
 * and picking, even when the window is being scaled on screen. */
export function plotArea(canvas: HTMLCanvasElement) {
  const width = canvas.clientWidth, height = canvas.clientHeight
  const x0 = 40, y0 = 12
  const w = width - x0 - 19, h = height - y0 - 29
  return { width, height, x0, y0, w, h, visible: w > 0 && h > 0 }
}

// Concentrate colour changes in the narrowband range of ordinary mixes.
// The on-screen legend uses these same dB positions.
const stops = [0, .37, .54, .64, .74, 1]
export function paletteKey(palette: SpectraPalette) {
  return palettes[palette].map((color, i) => color + ' ' + stops[i]! * 100 + '%').join(',')
}
const pi = Math.PI
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const formatHz = (hz: number) => hz >= 1000 ? hz / 1000 + 'k' : String(hz)
const formatDb = (db: number) => Number.isFinite(db) ? db.toFixed(1) : '−∞'
const axis = '#c6dbd2'
const grid = '#b0ddd02e'
const chooseTicks = (size: number) => size < 252 ? [20, 100, 1000, 20000] :
  size < 420 ? [20, 100, 500, 2000, 10000, 20000] : [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000]

function line(c: Ink, x: number, y: number, u: number, v: number, color = grid) {
  c.strokeStyle = color
  c.lineWidth = 1
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(u, v)
  c.stroke()
}
function label(c: Ink, x: number, y: number, text: string, align: CanvasTextAlign = 'center', color = axis) {
  c.fillStyle = color
  c.textAlign = align
  c.fillText(text, x, y)
}
function wash(c: Ink, y: number, bottom: number, ...ink: string[]) {
  const ramp = c.createLinearGradient(0, y, 0, bottom)
  for (const [i, col] of ink.entries()) ramp.addColorStop(i / (ink.length - 1), col)
  return ramp
}
function contour(c: Ink, count: number, width: number, y: (i: number) => number,
  base: number, stroke: string | CanvasGradient, fill: string | CanvasGradient, weight = 1.3) {
  c.beginPath()
  c.moveTo(0, y(0))
  for (let i = 0; i < count; i++) c.lineTo((i + .5) * width / count, y(i))
  c.lineTo(width, y(count - 1))
  c.strokeStyle = stroke
  c.lineWidth = weight
  c.stroke()
  c.lineTo(width, base)
  c.lineTo(0, base)
  c.closePath()
  c.fillStyle = fill
  c.fill()
}

// 81 rows span 80 intervals. Four seconds then give exactly 50 ms between targets,
// including both now and four seconds ago.
const steps = 81
type Rows = ReturnType<SpectraFrame['history']['rows']>

/** Reuse one small raster. The same calibrated data can flow vertically
 * over the lip or horizontally through the time-frequency display. */
export class SpectraPlot {
  private readonly raster = document.createElement('canvas')
  private readonly cells = new ImageData(bands, steps)
  private readonly colors = new Uint8ClampedArray(256 * 4)
  private ramp?: Ramp

  private rasterize(rows: Rows, ink: Ramp, range: number) {
    if (ink !== this.ramp) {
      this.ramp = ink
      this.raster.width = bands
      this.raster.height = steps
      const rgb = ink.map(col => Number.parseInt(col.slice(1), 16))
      for (let i = 0; i < 256; i++) {
        const k = stops.findIndex(db => db >= i / 255) || 1
        const p = (i / 255 - stops[k - 1]!) / (stops[k]! - stops[k - 1]!)
        for (let j = 0; j < 3; j++) {
          const a = (rgb[k - 1]! >> (16 - j * 8)) & 255, b = (rgb[k]! >> (16 - j * 8)) & 255
          this.colors[4 * i + j] = a + p * (b - a)
        }
        // Opacity reaches 255 at index 43. At −80 dB the computed index before
        // rounding is 42.49999999999999, so the pixel still gets alpha 252. A
        // level just above −80 dB can already be opaque.
        this.colors[4 * i + 3] = Math.min(255, i * 6)
      }
    }
    const pixels = this.cells.data
    for (let y = 0; y < steps; y++) {
      const row = rows[y]
      if (!row) {
        pixels.fill(0, y * bands * 4, (y + 1) * bands * 4)
        continue
      }
      for (let x = 0; x < bands; x++) {
        const offset = Math.round(intensity(row.bins[x]!, range) * 255) * 4
        const i = 4 * (y * bands + x)
        pixels[i] = this.colors[offset]!
        pixels[i + 1] = this.colors[offset + 1]!
        pixels[i + 2] = this.colors[offset + 2]!
        pixels[i + 3] = this.colors[offset + 3]!
      }
    }
    this.raster.getContext('2d')!.putImageData(this.cells, 0, 0)
    return this.raster
  }

  draw(canvas: HTMLCanvasElement, area: ReturnType<typeof plotArea>, view: SpectraView,
    palette: SpectraPalette, display: Display, frame?: SpectraFrame, meters?: SpectraReading,
    probe?: Probe, reduced = false) {
    const c = canvas.getContext('2d')!
    const { width, height, x0, y0, w, h } = area
    if (!width || !height) return ''
    const ratio = Math.min(2, devicePixelRatio || 1)
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
    }
    c.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
    c.clearRect(0, 0, width, height)
    if (!area.visible) return ''
    c.font = '11px ui-monospace, monospace'
    c.lineJoin = 'round'
    c.textBaseline = 'middle'
    const ink = palettes[palette], left = ink[3], right = ink[4]
    // Each row borrows the nearest measurement within the tolerance. With just two
    // measurements four seconds apart, .066 s fills rows 0, 1, 79 and 80. The
    // transparent gap preserves the missing time.
    const seconds = view === 'Loudness' ? display.duration : display.history
    const depth = view === 'Levels' || view === 'Loudness' ? display.levels : display.range
    const strength = (db: number) => intensity(db, depth)
    const history = view === 'Waterfall' || view === 'Ridges' || view === 'Curtains' ||
      view === 'Spectrogram' || view === 'Level history'
    const rows = history ? frame?.history.rows(steps, reduced ? .17 : .066, seconds) : undefined
    const a = probe?.x ?? .5, b = probe?.y ?? .5
    const bin = Math.min(bands - 1, Math.floor(a * bands))
    const hz = Math.round(hzAt((bin + .5) / bands))
    let readout = '', probeY = b * h
    const age = (n: number) => (n * seconds / (steps - 1)).toFixed(2) + 's  '
    c.save()
    c.translate(x0, y0)

    function tick(y: number, text: string, color = axis) {
      line(c, 0, y, w, y)
      label(c, -7, y, text, 'right', color)
    }
    function division(x: number, text: string) {
      line(c, x, 0, x, h)
      label(c, x, h + 16, text)
    }
    function frequency() {
      for (const k of chooseTicks(w)) division(w * hzPosition(k), formatHz(k))
      label(c, -19, h + 16, 'Hz', 'right')
    }
    function ago(fraction: number) {
      return fraction ? '−' + fraction * seconds + 's' : 'Now'
    }
    function time() {
      const count = Math.min(seconds, w < 225 ? 2 : 4)
      for (let i = 0; i <= count; i++) division(w * (1 - i / count), ago(i / count))
    }

    if (view === 'Waterfall' || view === 'Ridges') {
      const falls = view === 'Waterfall'
      const lip = h * (falls ? .29 : .34)
      if (falls) {
        if (rows) {
          c.save()
          c.translate(0, lip)
          c.drawImage(this.rasterize(rows, ink, depth), 0, 0, w, h - lip)
          c.restore()
        }
        tick(0, '0')
        tick(lip / 2, '−' + depth / 2)
        tick(lip, '−' + depth)
        if (frame) {
          const ramp = c.createLinearGradient(0, lip, 0, 0)
          for (const [i, color] of ink.entries()) ramp.addColorStop(stops[i]!, color)
          contour(c, bands, w, i => lip * (1 - strength(frame.history.current.bins[i]!)), lip,
            ink[5], ramp, 1.5)
        }
      } else if (rows) {
        // Draw the furthest silhouettes first. Brightness follows height.
        const ramp = wash(c, 0, h, ink[3] + '75', ink[3], ink[4])
        for (let j = steps - 1; j >= 0; j -= 4) {
          const row = rows[j]
          if (!row) continue
          const base = h - j / (steps - 1) * (h - lip)
          const fill = wash(c, base - lip, base, ink[3] + 'f2', ink[2], ink[1], '#06161a')
          contour(c, bands, w, i => base - lip * strength(row.bins[i]!), base, j ? ramp : ink[5], fill, j ? 1.15 : 1.7)
        }
      }
      const marks = Math.min(4, seconds)
      for (let i = 0; i <= marks; i++) {
        const offset = i / marks * (h - lip)
        if (i || !falls) tick(falls ? lip + offset : h - offset, ago(i / marks))
      }
      frequency()
      if (probe && rows) {
        const p = clamp((b * h - lip) / (h - lip))
        let index = Math.round(p * (steps - 1))
        if (falls) {
          // A newly held trace may have less history than the cursor requests.
          // Snap the readout and reticle to the oldest measured row.
          while (index > 0 && !rows[index]) index--
          probeY = lip + index / (steps - 1) * (h - lip)
        } else {
          let nearest = Infinity
          for (let i = 0; i < steps; i += 4) {
            const row = rows[i]
            if (!row) continue
            const y = h - i / (steps - 1) * (h - lip) - lip * strength(row.bins[bin]!)
            const distance = Math.abs(y - b * h)
            if (distance < nearest) {
              nearest = distance
              index = i
              probeY = y
            }
          }
        }
        const row = rows[index]
        if (row) readout = age(index) + hz + ' Hz  ' + formatDb(row.bins[bin]!) + ' dB'
      }
    } else if (view === 'Curtains') {
      frequency()
      for (let i = 0; i <= 6; i++) tick(h * i / 6, String(-depth * i / 6))
      if (frame && rows) {
        const bins = frame.history.current.bins
        const crest = (i: number) => h * (1 - strength(bins[i]!))
        const raster = this.rasterize(rows, ink, depth)
        const dx = w / bands
        // Stretch the same measured history over the distance to the
        // pool. The water has no independent particle or animation clock.
        c.save()
        c.globalCompositeOperation = 'screen'
        for (let i = 0; i < bands; i++) {
          const y = crest(i)
          if (y >= h) continue
          const x = i * dx
          c.drawImage(raster, i, 0, 1, steps, x, y, dx + .15, h - y)
          const contrast = Math.max(0, (bins[i]! - (rows[3]?.bins[i] ?? bins[i]!)) / 20)
          const light = Math.min(1, contrast + .16 * strength(bins[i]!))
          c.globalAlpha = light
          c.fillStyle = ink[5]
          c.fillRect(x, y, Math.max(.65, dx * .48), h - y)
          c.globalAlpha = 1
        }
        c.restore()
        const fill = wash(c, 0, h, ink[4] + '88', ink[3] + '42', ink[2] + '12', ink[1] + '24', ink[3] + '98')
        contour(c, bands, w, crest, h, ink[5], fill, 1.45)
        if (probe) readout = hz + ' Hz  ' + formatDb(bins[bin]!) + ' dB'
      }
    } else if (view === 'Spectrogram') {
      if (rows) {
        c.save()
        // The raster starts with bass at x = 0 and the newest row at y = 0. After
        // scaling to h by w, (x,y) → (w−y,h−x) puts that corner at bottom right.
        // Picking runs the same swap and reversals backwards.
        c.transform(0, -1, -1, 0, w, h)
        c.drawImage(this.rasterize(rows, ink, depth), 0, 0, h, w)
        c.restore()
        let index = Math.round((1 - a) * (steps - 1))
        // Over a gap, the probe searches toward now. A pointer 2 s back can report
        // the row marked 0.05 s even though its own pixel is transparent.
        while (index > 0 && !rows[index]) index--
        const row = rows[index]
        const k = Math.min(bands - 1, Math.floor((1 - b) * bands))
        if (probe && row)
          readout = age(index) + Math.round(hzAt((k + .5) / bands)) + ' Hz  ' + formatDb(row.bins[k]!) + ' dB'
      }
      for (const f of chooseTicks(h)) tick(h * (1 - hzPosition(f)), formatHz(f))
      label(c, -19, h + 16, 'Hz', 'right')
      time()
    } else if (view === 'Spectrum' || view === 'Stereo bands') {
      const split = view === 'Stereo bands'
      const baseline = split ? h / 2 : h
      const range = split ? baseline : h
      if (split) {
        for (const i of [-2, -1, 0, 1, 2]) tick(baseline + i * h / 4, String(depth * (Math.abs(i) / 2 - 1)))
      } else for (let i = 0; i <= 6; i++) tick(h * i / 6, String(-depth * i / 6))
      frequency()
      for (const [values, sign, color] of [[frame?.r, split ? 1 : -1, right], [frame?.l, -1, left]] as const) {
        if (!values) continue
        const fill = wash(c, baseline, baseline + sign * range, color + '09', color + '55', color + 'f0')
        if (split) {
          const dx = w / 40
          for (let i = 0; i < 40; i++) {
            // Each bar takes the loudest of ten adjacent log bands. The label is
            // their geometric centre, regardless of which band won. A narrow peak
            // anywhere in columns 200–209 lights the same 689 Hz bar.
            const peak = Math.max(...values.subarray(i * 10, i * 10 + 10))
            const size = strength(peak) * range * sign
            if (!size) continue
            c.fillStyle = fill
            c.fillRect(i * dx + 1, baseline, dx - 2, size)
            c.fillStyle = color
            c.fillRect(i * dx + 1, baseline + size, dx - 2, -2 * sign)
          }
        } else {
          contour(c, bands, w, i => h * (1 - strength(values[i]!)), h, color, fill)
        }
      }
      if (probe && frame) {
        const i = Math.floor(bin / 10) * 10
        const db = (values: Float32Array) => formatDb(split ? Math.max(...values.subarray(i, i + 10)) : values[bin]!)
        readout = (split ? Math.round(hzAt((i + 5) / bands)) : hz) + ' Hz   L ' + db(frame.l) + '  R ' + db(frame.r)
      }
    } else if (view === 'Levels') {
      levels(c, ink, w, h, depth, meters?.levels)
    } else if (view === 'Loudness') {
      time()
      for (let i = 0; i <= 6; i++) tick(h * i / 6, String(-depth * i / 6))
      readout = loudness(c, ink, w, h, depth, seconds, meters?.loud, probe)
    } else if (view === 'Level history') {
      time()
      for (let i = 0; i <= 6; i++) tick(h * i / 6, String(-depth * i / 6))
      if (rows) {
        const fill = wash(c, 0, h, ink[3] + 'cc', ink[2] + '1a')
        for (const [key, color] of [['rms',ink[2]], ['peakR', right], ['peakL', left]] as const) {
          let drawing = false
          c.beginPath()
          for (let i = 0; i < steps; i++) {
            const row = rows[i]
            if (!row) {
              drawing = false
              continue
            }
            const x = w * (1 - i / (steps - 1)), y = h * (1 - strength(decibels(row[key])))
            if (key === 'rms') {
              c.fillStyle = fill
              c.fillRect(Math.max(0, x - w / (steps - 1)), y, w / (steps - 1), h - y)
            }
            if (drawing) c.lineTo(x, y)
            else c.moveTo(x, y)
            drawing = true
          }
          c.strokeStyle = color
          c.lineWidth = 1.5
          c.stroke()
        }
        const row = rows[Math.round((1 - a) * (steps - 1))]
        if (probe && row)
          readout = 'L ' + formatDb(decibels(row.peakL)) + '  R ' + formatDb(decibels(row.peakR)) + ' dB'
      }
    } else if (view === 'Sunburst' || view === 'Stereo field') {
      c.translate(w / 2 - 10, h / 2 + 7)
      circular(c, view, ink, w, h, display, frame, meters)
    } else {
      const mid = view === 'Mid / Side'
      const scale = autoScale(frame) / display.zoom
      const limit = scaleLabel(scale)
      for (let i = 0; i <= 4; i++) division(i * w / 4, i === 4 ? 'Now' : '−' + (4 - i) * display.sweep / 4)
      label(c, -19, h + 16, 'ms', 'right')
      for (let j = 0; j < 2; j++) {
        const base = (.25 + .5 * j) * h, color = j ? right : left
        const name = mid ? j ? 'S' : 'M' : j ? 'R' : 'L'
        tick(base, name, color)
        tick(base - .22 * h, '+' + limit)
        tick(base + .22 * h, '−' + limit)
        if (!frame) continue
        const n = Math.min(frame.left.length, Math.round(frame.rate * display.sweep / 1000))
        const sample = (i: number) => {
          const k = frame.left.length - n + i
          const l = frame.left[k]!, r = frame.right[k]!
          return mid ? (l + (j ? -r : r)) / 2 : j ? r : l
        }
        c.save()
        c.beginPath()
        c.rect(0, base - h / 4, w, h / 2)
        c.clip()
        contour(c, n, w, i => base - sample(i) / scale * .22 * h, base, color, color + '56', 1.12)
        c.restore()
        if (probe) readout += ' ' + name + ' ' + sample(Math.round((n - 1) * a)).toFixed(4)
      }
    }
    if (probe && frame && view !== 'Sunburst' && view !== 'Stereo field' && view !== 'Levels') {
      const px = a * w, py = probeY
      line(c, px, 0, px, h, '#ffffffb0')
      if (view === 'Waterfall' || view === 'Ridges' || view === 'Spectrogram')
        line(c, 0, py, w, py, '#ffffffa0')
      const text = readout || '—'
      const size = Math.min(c.measureText(text).width + 12, width - 8)
      const x = Math.max(4 - x0, Math.min(w - size, Math.max(0, px - size / 2)))
      const y = py < h / 2 ? h - 27 : 4
      c.fillStyle = '#041419ee'
      c.fillRect(x, y, size, 23)
      c.fillStyle = '#fffce9'
      c.textAlign = 'left'
      c.fillText(text, x + 6, y + 12, size - 12)
    }
    c.restore()
    return readout
  }
}

function scaleLabel(value: number) {
  return String(Number(value.toPrecision(2))).replace(/^0\./, '.')
}

function autoScale(frame?: SpectraFrame) {
  // The 1, 2, 5 steps keep the scale still across small peak changes. A rise from
  // .20 to .21 jumps the full scale from .2 to .5, so a louder signal can draw
  // shorter.
  const peak = frame?.rangePeak || 1
  return [.001, .002, .005, .01, .02, .05, .1, .2, .5, 1, 2, 5].find(p => p >= peak) ?? Math.ceil(peak)
}

// The phase display uses equal physical scales for (R−L)/2 and (L+R)/2.
// A wider window leaves space for the two component waveforms alongside it.
function circular(c: Ink, view: SpectraView, ink: Ramp, w: number, h: number, display: Display,
  frame?: SpectraFrame, meters?: SpectraReading) {
  const burst = view === 'Sunburst'
  const radius = Math.min(h, w) * .43
  const span = burst ? w * .46 : radius
  const left = ink[3], right = ink[4]
  const scale = autoScale(frame) / display.zoom
  const gauge = (fraction: number) => burst ? .16 + .84 * fraction : fraction
  for (let i = 0; i <= 4; i++) {
    const t = gauge(i / 4)
    c.beginPath()
    c.ellipse(0, 0, span * t, radius * t, 0, 0, pi * 2)
    c.strokeStyle = i === 4 ? '#97c7b99c' : grid
    c.lineWidth = 1
    c.stroke()
  }
  if (burst) {
    for (const hz of chooseTicks(w)) {
      const angle = pi * (1 - hzPosition(hz))
      const x = Math.cos(angle) * span, y = Math.sin(angle) * radius
      line(c, x, y, 0, 0)
      line(c, x, -y, 0, 0)
      const side = x < -.7 * span ? -13 : x > .7 * span ? 13 : 0
      label(c, x + side, -y - 11, formatHz(hz))
    }
    label(c, 0, 0, 'Hz')
    for (let j = 0; j < 2; j++) {
      const sign = j ? 1 : -1, col = j ? right : left, values = j ? frame?.r : frame?.l
      label(c, -span, sign * radius, j ? 'R' : 'L', 'left', col)
      if (!values) continue
      const n = Math.min(120, Math.round(w / 4))
      const fill = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      fill.addColorStop(0, ink[1])
      fill.addColorStop(.65, col)
      fill.addColorStop(1, ink[5])
      c.save()
      c.scale(span, sign * radius)
      c.fillStyle = fill
      for (let i = 0; i < n; i++) {
        // Sharing the rounded boundary between adjacent wedges covers each band
        // once. This still holds when n does not divide 400.
        const first = Math.floor(i * bands / n), last = Math.floor((i + 1) * bands / n)
        const r = gauge(intensity(Math.max(...values.subarray(first, last)), display.range))
        const start = pi * (1 - (i + .88) / n), end = pi * (1 - (i + .12) / n)
        c.beginPath()
        c.arc(0, 0, r, start, end)
        c.arc(0, 0, .16, end, start, true)
        c.closePath()
        c.fill()
      }
      c.restore()
    }
    label(c, span, radius, '0 dB', 'right')
    return
  }

  line(c, 0, -radius, 0, radius)
  line(c, -radius, 0, radius, 0)
  label(c, 0, -radius - 12, 'Mono')
  label(c, 0, radius + 13, '±' + scaleLabel(scale))
  for (const sign of [-1, 1]) {
    const diag = radius / Math.SQRT2
    const color = sign < 0 ? left : right
    line(c, sign * diag, -diag, -sign * diag, diag, color + '70')
    label(c, sign * (diag + 10), -diag - 10, sign < 0 ? 'L' : 'R', 'center', color)
    label(c, sign * (radius + 15), 0, 'Side')
    if (w > 480) {
      const room = (w / 2 - radius - 55) / 2
      const x = sign * (radius + room + 38)
      label(c, x, -radius - 10, sign < 0 ? 'L' : 'R', 'center', color)
      c.save()
      c.translate(x, -radius)
      c.rotate(pi / 2)
      line(c, 0, 0, radius * 2, 0)
      if (frame) {
        const samples = sign < 0 ? frame.left : frame.right
        contour(c, samples.length - frame.start, 2 * radius,
          i => Math.max(-1, Math.min(1, samples[frame.start + i]! / scale)) * room, 0, color, color + '67', .8)
      }
      c.restore()
    }
  }
  if (!frame) return
  c.beginPath()
  c.arc(0, 0, radius, 0, pi * 2)
  c.clip()
  // Before the screen's y flip, x = (R−L)/2 and y = (L+R)/2. Squaring and adding
  // cancels the cross terms, so radius² in signal units is (L²+R²)/2. A hard-left
  // sample reaches 1/√2 of the radius of the same sample in both ears. The Mid /
  // Side trace uses the opposite sign for Side.
  const k = radius / (scale * 2)
  // Use measured points in audio order. A repaint, resize or palette change
  // while held cannot darken or age the image.
  const trail = meters?.trail
  if (trail && display.trail) {
    c.lineWidth = 1
    c.strokeStyle = left
    for (let age = Math.min(trail.length, Math.round(display.trail * 20)); age > 0; age--) {
      const points = trail[trail.length - age]
      if (!points) continue
      c.beginPath()
      for (let i = 0; i < points.length; i += 2) {
        const l = points[i] ?? 0, r = points[i + 1] ?? 0
        c.lineTo(k * (r - l), -k * (l + r))
      }
      c.globalAlpha = .34 * Math.exp(-age / (display.trail * 8))
      c.stroke()
    }
    c.globalAlpha = 1
  }
  c.beginPath()
  for (let i = frame.start; i < frame.left.length; i++) {
    const l = frame.left[i]!, r = frame.right[i]!
    c.lineTo(k * (r - l), -k * (l + r))
  }
  c.globalCompositeOperation = 'lighter'
  c.strokeStyle = left + '25'
  c.lineWidth = 3.6
  c.stroke()
  c.strokeStyle = left + 'b2'
  c.lineWidth = .85
  c.stroke()
}

function levels(c: Ink, ink: Ramp, w: number, h: number, depth: number, frame: SpectraReading['levels']) {
  const divisions = w < 370 ? 4 : 6
  const bar = h * .26
  for (let i = 0; i <= divisions; i++) {
    const x = w * i / divisions
    line(c, x, 0, x, h)
    label(c, x, h + 16, String((i - divisions) * depth / divisions))
  }
  for (const i of [0, 1] as const) {
    const ear = frame?.ears[i]
    const y = h * (.25 + i * .5), color = i ? ink[4] : ink[3]
    label(c, -16, y, i ? 'R' : 'L', 'center', color)
    const ramp = c.createLinearGradient(0, 0, w, 0)
    ramp.addColorStop(0, ink[1])
    ramp.addColorStop(.7, color)
    ramp.addColorStop(.92, color)
    ramp.addColorStop(1, ink[5])
    const width = (db: number) => intensity(db, depth) * w
    const average = ear ? width(ear.rms) : 0
    const peak = ear ? width(ear.bar) : 0
    c.fillStyle = '#0210139c'
    c.fillRect(0, y - bar / 2, w, bar)
    c.fillStyle = ramp
    c.fillRect(0, y - bar / 2, average, bar)
    c.globalAlpha = .32
    c.fillRect(average, y - bar / 2, Math.max(0, peak - average), bar)
    c.globalAlpha = 1
    c.fillStyle = '#021013a8'
    for (let x = 0; x < w; x += Math.max(4, w / 100)) c.fillRect(x, y - bar / 2, 1, bar)
    if (average) line(c, average, y - bar / 2, average, y + bar / 2, color)
    if (ear && ear.held > -depth) {
      const mark = width(ear.held)
      line(c, mark, y - bar * .63, mark, y + bar * .63, ear.held > 0 ? '#ff7667' : ink[5])
    }
  }
}

function loudness(c: Ink, ink: Ramp, w: number, h: number, depth: number, span: number,
  rows: SpectraReading['loud'] | undefined, probe?: Probe) {
  const latest = rows?.at(-1)
  if (!rows || !latest) return ''
  const y = (db: number) => h * (1 - intensity(db, depth))
  const steps = span * 20
  const x = (i: number) => w * (1 - (rows.length - 1 - i) / steps)
  for (const key of ['momentary', 'short'] as const) {
    const fast = key === 'momentary'
    // A partial window has no reading yet, even for a silent source.
    const warmup = fast ? .4 : 3
    if (latest.time < warmup) continue
    const visible = Math.min(steps, Math.round((latest.time - warmup) * 20))
    const first = Math.max(0, rows.length - 1 - visible)
    c.beginPath()
    for (let i = first; i < rows.length; i++) {
      const row = rows[i]
      if (row) c.lineTo(x(i), y(row[key]))
    }
    c.strokeStyle = fast ? ink[3] : ink[4]
    c.lineWidth = fast ? 1.5 : 2
    c.stroke()
    if (fast) {
      c.lineTo(w, h)
      c.lineTo(x(first), h)
      c.fillStyle = wash(c, 0, h, ink[3] + 'b0', ink[2] + '65', ink[1] + '0a')
      c.fill()
    }
  }
  if (latest.integrated > -depth) {
    const at = y(latest.integrated)
    c.setLineDash([5, 5])
    line(c, 0, at, w, at, ink[5] + 'aa')
    c.setLineDash([])
  }
  if (!probe) return ''
  const age = Math.round((1 - probe.x) * steps)
  const row = rows[rows.length - 1 - age]
  if (!row) return '—'
  const fast = row.time >= .4 ? formatDb(row.momentary) : '—'
  const slow = row.time >= 3 ? formatDb(row.short) : '—'
  return (age / 20).toFixed(2) + 's  ' + fast + ' / ' + slow + ' LUFS'
}

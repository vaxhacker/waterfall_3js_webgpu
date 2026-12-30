import type { Damage, Receiver } from '@phosphor/sdk/programs'
import type { Motion } from '@phosphor/sdk/music'

const wrap = (x: number, n: number) => ((x % n) + n) % n
const unit = (x: number) => Math.max(0, Math.min(1, x))
const ordered = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const luma = (rgb: Uint8ClampedArray, i: number) =>
  0.299 * rgb[i]! + 0.587 * rgb[i + 1]! + 0.114 * rgb[i + 2]!
// Damage is keyed to a scan line or packet, never to render count.
function hash(n: number) {
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

function drift(
  src: Uint8ClampedArray,
  past: Uint8ClampedArray,
  w: number,
  h: number,
  x: number,
  y: number,
  dx: number,
  dy: number,
) {
  const centre = 4 * (Math.min(h - 2, y + (dy >> 1)) * w + Math.min(w - 2, x + (dx >> 1)))
  const gx = (luma(src, centre + 4) - luma(src, centre - 4)) / 255
  const gy = (luma(src, centre + w * 4) - luma(src, centre - w * 4)) / 255
  const change = (luma(src, centre) - luma(past, centre)) / 255
  const scale = change / (gx * gx + gy * gy + 0.002)
  const distance = (g: number) => Math.max(-1, Math.min(1, g * scale * 0.5))
  return Math.round(dx * distance(gx)) + w * Math.round(dy * distance(gy))
}

/** A scanline / block implementation of Glitch & Bash. Packet hold and
 * motion estimation read only this insert's own previously processed frame. */
export function corrupt(
  source: ImageData,
  out: ImageData,
  prev: ImageData | undefined,
  s: Damage,
  m: Motion,
  t: number,
) {
  const { data: src, width: w, height: h } = source,
    dst = out.data,
    past = prev?.data
  const packet = s.glitchSeed + Math.floor(t * s.scramble)
  const dx = Math.max(4, Math.round((24 * s.bashWidth * w) / 800))
  const dy = Math.max(2, Math.round((s.bashHeight * h) / 540))
  const split = Math.round((s.split * (1 + m.split) * w) / 1250)
  const levels = 2 ** s.bashBits - 1,
    flip = Math.round(255 * s.bashFlip)
  const bits = s.bashPlane,
    grain = 2 ** (1 + Math.floor(6 * (1 - s.bashDither))) - 1
  const stride = Math.max(1, Math.round(s.bashWidth * 1.5))
  const sorted = new Int32Array(8)
  let i = 0
  for (let y = 0; y < h; y++) {
    const group = Math.floor(y / dy),
      line = hash(group * 17 + packet * 331)
    const tear = line < 0.38 ? s.tear * (hash(group * 43 + packet * 7) - 0.5) : 0
    const slip =
      s.bashJitter * (0.072 * Math.sin((y * 16) / h + t * 2) + 0.009 * (hash(y + packet * 51) - 0.5))
    const shift = Math.round((tear + slip) * w)
    const mask = 1 << (3 + Math.floor(11 * hash(group * 37 + packet)))
    const word = y * w
    let held = false,
      loss = false,
      misread = false,
      vector = 0
    for (let x = 0; x < w; x++, i += 4) {
      if (x % dx === 0) {
        const random = hash(x * 53 + group * 137 + packet * 317)
        held = !!past && random < s.bashHold
        loss = random < s.blockLoss * 0.78
        misread = random < s.bashBus
        if (past && s.bashMosh) vector = drift(src, past, w, h, x, y - (y % dy), dx, dy)
      }
      if (held && past) {
        dst[i] = past[i]!
        dst[i + 1] = past[i + 1]!
        dst[i + 2] = past[i + 2]!
        dst[i + 3] = 255
        continue
      }
      const raw = word + wrap(x + shift + (loss ? dx * 3 : 0), w)
      const sample = 4 * (misread ? (raw ^ mask) % (w * h) : raw)
      if (s.bashSort && x % (8 * stride) === 0) {
        for (let k = 0; k < 8; k++) {
          const next = 4 * (word + Math.min(w - 1, x + k * stride))
          let j = k
          while (j > 0 && luma(src, sorted[j - 1]!) > luma(src, next)) {
            sorted[j] = sorted[j - 1]!
            j--
          }
          sorted[j] = next
        }
      }
      for (let c = 0; c < 3; c++) {
        const at = split ? 4 * (word + wrap((sample >> 2) + (1 - c) * split, w)) : sample
        let value = src[at + (loss ? (c + 2) % 3 : c)]!
        if (s.bashTrail) value += (src[4 * (word + wrap(x - dx, w)) + c]! - value) * s.bashTrail * 0.65
        if (s.bashSort) value += (src[sorted[Math.floor(x / stride) % 8]! + c]! - value) * s.bashSort
        if (s.bashBits < 8 || flip)
          value = Math.round((Math.round((value * levels) / 255) * 255) / levels) ^ flip
        if (bits) value = ((value << bits) | (value >>> (8 - bits))) & 255
        if (s.bashDither) {
          const bias = (ordered[(x & 3) + 4 * (y & 3)]! - 7.5) / 16
          value += ((255 * Math.round((value * grain) / 255 + bias)) / grain - value) * s.bashDither
        }
        if (past && s.bashMosh)
          value += (past[4 * wrap(word + x + vector, w * h) + c]! - value) * s.bashMosh * 0.97
        dst[i + c] = value
      }
      dst[i + 3] = 255
    }
  }
}

// Reflect a driven signal at each rail, like VideoRack's Thorns circuit.
function fold(value: number, drive: number) {
  const a = (value / 255 - 0.5) * 0.5 * drive + 0.25
  return 255 * (1 - Math.abs((a - Math.floor(a)) * 2 - 1))
}

/** Analog VideoRack. Delay and rotate the I/Q signal separately from luma,
 * slip the receiver timebase, add multipath, then regenerate the wet return. */
export function receive(
  source: ImageData,
  out: ImageData,
  prev: ImageData | undefined,
  s: Receiver,
  m: Motion,
  t: number,
  step: number,
) {
  const { data: src, width: w, height: h } = source,
    dst = out.data,
    past = prev?.data
  const bend = (s.rackBend * (1 + m.bend)) / 100,
    snow = s.rackSnow / 100
  const delay = Math.round(((1 + m.split) * s.rackBleed * w) / 7200)
  const ghost = s.rackGhost / 100,
    offset = 3 + Math.round(Math.abs(ghost) * w * 0.046)
  const phase = (s.rackPhase * Math.PI) / 180,
    co = Math.cos(phase),
    si = Math.sin(phase)
  const tilt = s.rackSpin * (1 + m.spin) * 0.00122 * step
  const scale = 1 - Math.abs(tilt) * 0.8,
    cx = Math.cos(tilt) * scale,
    cy = Math.sin(tilt) * scale
  const gain = past ? Math.min(0.97, (s.rackReturn / 100) * (1 + m.return)) ** step : 0
  const tick = Math.floor(t * 30)
  let i = 0
  for (let y = 0; y < h; y++) {
    const scan = wrap(y + Math.round(t * s.rackRoll * h * 0.001), h)
    const line = hash(y + tick * 131 + 67)
    const phase = (scan * 16) / h - t * 1.3
    const hum = 0.055 * Math.sin(phase + 0.36 * Math.sin(phase * 2.3))
    const lock =
      s.rackWire === 5 ? 0.09 * Math.sin(t * 2 + (scan * 95) / h) + 0.14 * Math.max(0, line - 0.6) : 0
    const pull = Math.max(0, Math.cos(phase * 0.5)) ** 12 * (line - 0.5)
    const slip = Math.round((hum + 0.18 * pull + 0.005 * (line - 0.5) + lock) * bend * w)
    const seam = scan < 2 && s.rackRoll ? 0.3 : 1
    let bx = -w * 0.5 * cx - (y - h * 0.5) * cy + w * 0.5,
      by = -w * 0.5 * cy + (y - h * 0.5) * cx + h * 0.5
    for (let x = 0; x < w; x++, i += 4, bx += cx, by += cy) {
      const pos = wrap(x + slip, w)
      const a = 4 * (scan * w + pos),
        b = 4 * (scan * w + wrap(pos - delay, w))
      const echo = 4 * (scan * w + wrap(pos - offset, w))
      const y0 = luma(src, a)
      const r = src[b]!,
        g = src[b + 1]!,
        blue = src[b + 2]!
      const inPhase = 0.596 * r - 0.274 * g - 0.322 * blue
      const quad = 0.211 * r - 0.523 * g + 0.312 * blue
      const u = inPhase * co - quad * si,
        v = quad * co + inPhase * si
      const carrier = s.rackCarrier * 0.01
      const grit = snow ? hash(x + y * 217 + tick * 51) * 255 : 0
      const old =
        4 * (Math.max(0, Math.min(h - 1, Math.round(by))) * w + Math.max(0, Math.min(w - 1, Math.round(bx))))
      const edge = s.rackEdge * 0.014
      const drive = 1 + s.rackFold * 0.01 * (5 + (s.rackWire === 2 ? (2 * y0) / 255 : 0))
      for (let c = 0; c < 3; c++) {
        let value =
          y0 + (c === 0 ? 0.956 * u + 0.621 * v : c === 1 ? -0.272 * u - 0.647 * v : -1.106 * u + 1.703 * v)
        value += ghost * 0.68 * (src[echo + c]! - value * 0.65)
        value += snow * (grit - value)
        if (past && gain) value += (past[old + c]! - value) * gain * 0.89
        value +=
          edge *
          (2 * src[a + c]! -
            src[4 * (scan * w + Math.max(0, pos - 2)) + c]! -
            src[4 * (scan * w + Math.min(w - 1, pos + 2)) + c]!)
        if (s.rackFold) value += (fold(value, drive) - value) * unit(s.rackFold * 0.03)
        if (carrier) {
          const wave = 0.5 + 0.5 * Math.sin((6.2831853 * s.rackPitch * (x + y * 0.28)) / h + c * 2.094 + t)
          value += (wave * 255 - value) * carrier * (s.rackWire === 4 ? unit(y0 / 120) : 1)
        }
        dst[i + c] = value * seam * (y % 2 ? 0.94 : 1)
      }
      dst[i + 3] = 255
    }
  }
}

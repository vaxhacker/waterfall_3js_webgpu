// Optional texture authoring step. The web and offline builds ship the
// finished WebP. Only this script needs ImageMagick and the original scan.
// node build/hemp-map.mjs .cache/hemp-leaf.jpg
// G.prügel, CC0. https://commons.wikimedia.org/wiki/File:Hemp_Leaf_High_Resolution.jpg
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const input = process.argv[2]
assert.ok(input, 'Pass the 9996 × 13358 original Hemp Leaf High Resolution JPEG')
const output = fileURLToPath(new URL('../packages/waterfall-core/src/materials/hemp/fan.webp', import.meta.url))
const dir = mkdtempSync(join(tmpdir(), 'cascade-hemp-'))
const raw = join(dir, 'source.raw')
const w = 1024, h = 256
const rgba = Buffer.alloc(w * h * 8)
const sat = (x) => Math.min(1, Math.max(0, x))
const put = (i, r, g, b, a) => {
  rgba[4 * i] = Math.round(255 * sat(r))
  rgba[4 * i + 1] = Math.round(255 * sat(g))
  rgba[4 * i + 2] = Math.round(255 * sat(b))
  rgba[4 * i + 3] = Math.round(255 * sat(a))
}

// Follow the scanned midrib. Stop at paper on both sides of every row so
// no neighbouring leaflet, cast shadow or white fringe enters the map.
function leaflet() {
  execFileSync('convert', [
    '-define', 'jpeg:size=4900x6570', input, '-resize', '5120x', '-crop', '1200x4064+1760+300',
    '+repage', '-depth', '8', `rgb:${raw}`,
  ], { stdio: 'inherit' })
  const source = readFileSync(raw)
  assert.equal(source.byteLength, 1200 * 4064 * 3)
  // Control points on a 1280-wide contact print, from petiole to tip.
  const line = [
    [1066, 594], [1030, 591], [977, 588], [913, 586.5], [821, 585.1], [754, 585],
    [679, 585.7], [615, 586.4], [568, 588], [509, 590.5], [444, 594], [389, 597.5],
    [335, 601.5], [279, 608], [236, 612], [180, 620], [133, 629.5], [83, 642.5],
  ]
  const tone = new Float32Array(w * h), alpha = tone.slice(), ridge = tone.slice()
  let k = 0
  for (let x = 0; x < w; x++) {
    for (let dx = 0; dx < 4; dx++) {
      const t = (x + (dx + 0.5) / 4) / w
      const y = 1066 - 983 * t
      while (line[k + 1][0] > y) k++
      const [y0, x0] = line[k], [y1, x1] = line[k + 1]
      const mid = Math.round(4 * (x0 + (x1 - x0) * (y - y0) / (y1 - y0) - 440))
      const origin = 1200 * Math.round((y - 75) * 4) + mid
      for (const side of [-1, 1]) {
        let gap = 0
        for (let d = 0; d < h * 2; d++) {
          const i = x + w * (side < 0 ? h / 2 - 1 - (d >> 2) : h / 2 + (d >> 2))
          const u = 3 * (origin + side * Math.round((d + 0.5) * 400 / (2 * h)))
          const r = source[u], g = source[u + 1], b = source[u + 2]
          if (g - b < 17 || g - r < 12 || g > 152) {
            if (++gap >= 8) break
            continue
          }
          gap = 0
          // Remove most of the low-frequency scanner lamp gradient.
          // Yellow-green ribs have higher red and less blue than the blade.
          const vein = sat((r - b - 13 - 25 * (1 - t) ** 3) / 23)
          const luminance = 0.67 * g + 0.33 * r
          alpha[i] += 1 / 16
          tone[i] += sat(0.46 + (luminance - 81 - 12 * (1 - t) ** 3) / 76 + vein * 0.28) / 16
          ridge[i] += (0.31 * vein + (luminance - 82) / 113) / 16
        }
      }
    }
  }
  // Bake slopes into the other two channels. Coverage-weighted mips
  // filter the vectors and the pigment together, including narrow tips.
  for (let i = 0; i < tone.length; i++) {
    if (!alpha[i]) continue
    const z = (j) => (alpha[j] ? ridge[j] / alpha[j] : ridge[i] / alpha[i])
    const slope = (s) => (z(i - s) - z(i + s)) * 0.66 + (z(i - 3 * s) - z(i + 3 * s)) * 0.33
    put(i, tone[i] / alpha[i], 0.5 + slope(1), 0.5 + slope(w), alpha[i])
  }
}

// A second, seamless layer supplies the fine relief between the raised
// bracts. Keep the copper threads and pale resin independent of pigment,
// light and flower maturity. Generate once, never in the frame loop.
function flowers() {
  const size = w * h
  const relief = new Float32Array(size), silk = relief.slice(), resin = relief.slice()
  let seed = 5797
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const wrap = (x, y) => (x & (w - 1)) + w * (y & (h - 1))
  function dot(target, x, y, r, power) {
    for (let j = Math.floor(y - r); j <= y + r; j++) {
      for (let i = Math.floor(x - r); i <= x + r; i++) {
        const at = wrap(i, j)
        target[at] = Math.max(target[at], power * sat(r - Math.hypot(i - x, j - y)))
      }
    }
  }
  for (let k = 0; k < 600; k++) {
    const cx = w * random(), cy = h * random()
    const width = 5 + 11 * random(), length = 10 + 14 * random()
    const slope = random() - 0.5, value = 0.47 + 0.53 * random()
    for (let j = -24; j <= 24; j++) {
      const t = j / length
      const swing = t * (0.5 * width * t + length * slope)
      for (let i = -26; i <= 26; i++) {
        const u = (i - swing) / (width * (1 - 0.33 * t))
        const z = sat(1 - t * t - u * u)
        const at = wrap(Math.round(cx) + i, Math.round(cy) + j)
        const fold = 0.08 * Math.cos(7.7 * u + t)
        relief[at] = Math.max(relief[at], z ** 0.55 * (1 + fold + 0.13 * t) * value)
      }
    }
    if (random() > 0.39) continue
    const angle = (random() - 0.5) * 1.8
    const rad = 1.15 + random() * 1.7
    const arc = (random() - 0.5) * 4.1
    let x = cx, y = cy
    for (let i = 0; i < 50; i++) {
      const t = i / 50
      const a = angle + arc * t + 0.46 * Math.cos(t * 7 + cx)
      x += Math.sin(a) * 0.73
      y += Math.cos(a) * 0.73
      dot(silk, x, y, rad * (1 - 0.64 * t), 0.63 + 0.36 * t)
    }
  }
  for (let k = 0; k < 17000; k++) {
    const x = w * random(), y = h * random()
    const r = 0.65 + 1.39 * random()
    dot(resin, x, y, r, 0.21 + 0.79 * random())
  }
  for (let i = 0; i < size; i++) {
    put(size + i, 0.084 + 0.8 * relief[i] + 0.14 * random(), silk[i], resin[i], 1)
  }
}

try {
  leaflet()
  flowers()
  writeFileSync(raw, rgba)
  execFileSync('convert', [
    '-size', `${w}x${h * 2}`, '-depth', '8', `rgba:${raw}`, '-strip',
    '-define', 'webp:method=5', '-quality', '96', output,
  ], { stdio: 'inherit' })
} finally {
  rmSync(dir, { recursive: true })
}

import type { Settings } from '@waterfallsim/studio/scene/settings'
import { calderaLandscape, calderaRandom } from '@waterfallsim/studio/ui/caldera-landscape'

export const frame = { width: 960, height: 340, lip: 83, pool: 270 } as const
const { width, height, lip, pool } = frame
const unit = (x: number) => Math.min(1, Math.max(0, x))
const wave = (x: number) => Math.sin(x) * .5 + .5
const tile = (x: number, y: number) => (Math.floor(x) & 255) + ((Math.floor(y) & 255) << 8)

/** A 256² repeatable patch in material space. Warp the plate boundaries
 * with the same noise that gives the exposed rock its incandescent grain.
 * The expensive part is independent of the dials and of the scene clock. */
function makeField() {
  const seam = new Uint8Array(65536)
  const grain = new Uint8Array(65536)
  const values = new Float32Array(65536)
  const random = calderaRandom(1949)
  for (let i = 0; i < values.length; i++) values[i] = random()
  function noise(x: number, y: number, cells: number) {
    const mask = cells - 1
    const i = Math.floor(x), j = Math.floor(y)
    const row = (j & mask) << 8, next = ((j + 1) & mask) << 8
    const a = i & mask, b = (i + 1) & mask
    const dx = x - i, dy = y - j
    const u = dx * dx * (3 - 2 * dx), v = dy * dy * (3 - 2 * dy)
    return (1 - v) * ((1 - u) * (values[row + a] ?? 0) + u * (values[row + b] ?? 0)) +
      v * ((1 - u) * (values[next + a] ?? 0) + u * (values[next + b] ?? 0))
  }
  for (let i = 0; i < values.length; i++) {
    const x = (i & 255) / 32, y = (i >> 8) / 32
    const dx = noise(x, y, 8) - .5, dy = noise(x + 5, y - 2, 8) - .5
    const grain1 = noise(x * 4 - dy, y * 4 + dx, 32) - .5
    const grain2 = noise(16 * x, 16 * y, 128) - .5
    const u = x + .62 * dx + .16 * grain1 + .04 * grain2
    const v = y + .62 * dy - .16 * grain1 + .04 * grain2
    const col = Math.floor(u), row = Math.floor(v)
    let first = 5, second = 5
    for (let a = row - 1; a <= row + 1; a++) for (let b = col - 1; b <= col + 1; b++) {
      const k = ((a & 7) << 8) + (b & 7)
      const h = b + (values[k] ?? 0) - u, w = a + (values[k + 128] ?? 0) - v
      const d = h * h + w * w
      if (d < first) {
        second = first
        first = d
      } else if (d < second) second = d
    }
    seam[i] = 255 * unit((Math.sqrt(second) - Math.sqrt(first)) * 1.3)
    grain[i] = 255 * unit(.5 + dx * .61 + dy * .4 + grain1 * .46 + grain2 * .28)
  }
  return { seam, grain, strips: rows(), colors: palette() }
}

function palette() {
  const stops = [
    [10, 10, 19], [38, 32, 46], [74, 47, 54], [142, 28, 20], [211, 29, 7], [246, 50, 5],
    [255, 83, 4], [255, 122, 10], [255, 170, 22], [255, 207, 48], [255, 239, 122], [255, 255, 229],
  ]
  // Pack RGBA in the canvas' own byte order for one write per sample.
  const colors = new Uint32Array(256)
  const rgb = new Uint8ClampedArray(colors.buffer).fill(255)
  for (let i = 0; i < 256; i++) {
    const t = i / 255 * (stops.length - 1), j = Math.min(stops.length - 2, Math.floor(t))
    for (let c = 0; c < 3; c++) {
      rgb[i * 4 + c] = (stops[j]?.[c] ?? 0) * (1 - t + j) + (stops[j + 1]?.[c] ?? 255) * (t - j)
    }
  }
  return colors
}
let field: ReturnType<typeof makeField> | undefined

// Four surfaces meet in the cutaway. The flow turns over the brink, stretches
// down the cliff, then fans out into the pool. The rock face exposes its core.
type Surface = 'river' | 'core' | 'fall' | 'pool'
type Row = { y: number, from: number, to: number, surface: Surface, depth: number, u: number, v: number }
function rows() {
  const result: Row[] = []
  for (let y = 51; y < lip; y++) {
    const t = (y - 51) / (lip - 51)
    result.push({ y, from: 0, to: Math.round(491 + 109 * Math.sqrt(t)), surface: 'river', depth: -1, u: y * 5, v: t })
  }
  for (let y = lip; y < pool; y++) {
    const t = (y - lip) / (pool - lip)
    const bend = Math.sqrt(t)
    const from = Math.round(261 + 105 * bend + 2 * Math.sin(t * 18))
    if (y < lip + 52) result.push({ y, from: 0, to: from, surface: 'core', depth: -1, u: y * 3, v: (y - lip) / 52 })
    result.push({ y, from, to: Math.round(595 + 86 * bend + 20 * t),
      surface: 'fall', depth: t, u: 330 / (334 - 19 * bend + 20 * t), v: 224 * Math.sqrt(t + .06) })
  }
  for (let y = pool - 12; y < height; y++) {
    const t = (y - pool) / (height - pool)
    result.push({ y, from: Math.round(335 - 253 * t + Math.sin(17 * t) * 24), to: width,
      surface: 'pool', depth: 1 + t * .32, u: y * 2, v: t })
  }
  return result
}
function impact(ctx: CanvasRenderingContext2D) {
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 208)
  glow.addColorStop(0, '#ff863165')
  glow.addColorStop(.72, '#fc421530')
  glow.addColorStop(1, '#fa320000')
  return glow
}

function ember(ctx: CanvasRenderingContext2D, glow: CanvasGradient, time: number, heat: number) {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.globalAlpha = Math.min(1, .64 * heat)
  ctx.translate(532, pool)
  ctx.scale(1.5, .47)
  ctx.fillStyle = glow
  ctx.fillRect(-210, -210, 420, 420)
  ctx.restore()
  ctx.fillStyle = '#fff5ac'
  for (let i = 0; i < 104; i++) {
    const t = (i * .017 + time * .76) % 1
    const x = 520 + 202 * Math.sin(31 * i) + 16 * t
    const y = pool - t * (20 + 96 * wave(i * 17))
    ctx.globalAlpha = unit((1 - t) * heat)
    ctx.fillRect(x, y, .65 + wave(i), 1 + wave(i) * 2.2)
  }
  ctx.globalAlpha = 1
}

// Seats of the flames: on the pool, down the sheet and along the brink.
const seats = Array.from({ length: 52 }, (_, i) => {
  const a = (i * .618034) % 1, b = (i * .754878 + .3) % 1
  if (i % 4 === 1) {
    const t = .04 + .84 * b, bend = Math.sqrt(t)
    return { x: 272 + 105 * bend + a * (300 - 19 * bend + 20 * t), y: lip + (pool - lip) * t, size: .62 }
  }
  if (i % 4 === 2) return { x: 30 + a * 545, y: 60 + 22 * b, size: .55 }
  const t = .02 + .9 * b * b
  return { x: 350 - 240 * t + a * (560 + 220 * t), y: pool + (height - pool) * t, size: .7 + .75 * t }
}).sort((a, b) => a.y - b.y)

/** Tongues of fire in the grain and colors of the lava they stand on. */
function burn(pixels: Uint32Array, grain: Uint8Array, colors: Uint32Array, s: Settings, time: number) {
  const fire = s.magmaFire / 100
  for (const [i, seat] of seats.entries()) {
    const breath = wave(time * (.5 + .4 * wave(i * 7)) + i * 2.4)
    const strength = unit((fire * 1.25 - ((i * .381966) % 1) + .12) * 5) * (.5 + .5 * breath)
    const tall = strength * seat.size * (34 + 46 * wave(i * 3.7)) * Math.sqrt(s.magmaFlame)
    if (tall < 3) continue
    const wide = 4 + tall * .24
    // 8% of the flames burn clear blue at the foot.
    const clean = (i * .2938) % 1 < .08
    for (let up = 0; up < tall; up++) {
      const t = up / tall, y = Math.round(seat.y) - up
      if (y < 0 || y >= height) continue
      const sway = ((grain[tile(i * 37, up * 1.6 - time * 62)] ?? 128) - 128) * .09 * t * seat.size
      const half = wide * Math.sqrt(t + .12) * (1 - t) ** .8 * 1.7
      const middle = seat.x + sway
      for (let x = Math.max(0, Math.round(middle - half)); x <= Math.min(width - 1, middle + half); x++) {
        const edge = Math.abs(x - middle) / (half + .5)
        const lick = (grain[tile(x * 3 + i * 11, y * 1.5 + time * 96)] ?? 128) / 255
        const heat = 1.12 - edge * .8 - t * .72 + (lick - .5) * .8
        if (heat < .32) continue
        const at = y * width + x
        const foot = clean ? unit(1 - t * 5) * unit(heat * 2 - 1.1) * .6 : 0
        pixels[at] = mix(pixels[at] ?? 0, colors[Math.min(250, 62 + heat * 176) | 0] ?? 0, unit(heat * 2.2 - .5))
        if (foot > 0) pixels[at] = mix(pixels[at] ?? 0, 0xffff8a3c, foot)
      }
    }
  }
}
// Blend packed pixels two channels at a time.
function mix(from: number, to: number, amount: number) {
  const k = Math.round(amount * 256), rest = 256 - k
  const even = (((from & 0xff00ff) * rest + (to & 0xff00ff) * k) >>> 8) & 0xff00ff
  const odd = ((((from >>> 8) & 0xff) * rest + ((to >>> 8) & 0xff) * k) & 0xff00)
  return (0xff000000 | even | odd) >>> 0
}

/** Each open instrument reuses one working image and its fixed backdrop.
 * Only the moving surfaces need shading after the first paint. */
export function calderaRenderer(ctx: CanvasRenderingContext2D) {
  field ??= makeField()
  const { seam, grain, strips, colors } = field
  calderaLandscape(ctx, width, height)
  const splash = impact(ctx)
  const image = ctx.getImageData(0, 0, width, height)
  const pixels = new Uint32Array(image.data.buffer)
  const background = pixels.slice()
  return (s: Settings, time: number, distance: number) => {
    pixels.set(background)
    const heat = Math.sqrt(s.magmaHeat) * 88 - 88
    const size = 2.38 / (.85 + s.magmaPlate * .038)
    const slip = .72 + Math.log1p(s.viscosity) * .046
    const pulse = s.magmaPulse / 100
    const front = s.magmaFront / 100
    const gap = .01 + s.magmaFracture * .00185
    const stretch = (1.42 - .36 * s.fluidity) / slip
    for (const { y, from, to, surface, depth, u, v } of strips) {
      const fall = surface === 'fall', core = surface === 'core', river = surface === 'river'
      const surge = pulse * wave(time * 2.7 - depth * 5)
      const cooling = depth < 0 ? .72 : unit((depth - front) * 5 + .52)
      const b = fall ? v * stretch - distance : u
      const drift = distance * (river ? .6 : .36)
      const x0 = 2.5 * Math.sin(y * .04 + time * .31)
      const skin = s.crust * cooling
      const fracture = gap + (1 - skin) ** 3
      let out = y * width + from
      for (let x = from; x < to; x++, out++) {
        const a = fall ? (x - from) * u + x0 : x - drift
        const warp = tile(a * .31 + b * .15, b * .54 - a * .09)
        const grainX = (grain[warp] ?? 0) - 128, grainY = (grain[warp ^ 0x8080] ?? 0) - 128
        if (river && v < .23 + grainY * .0016) continue
        const sample = tile(a * size + grainX * .082, b * size + grainY * .066)
        const detail = tile(a * (fall ? 1.93 : .71), b * (fall ? .44 : 1.52))
        const noise = (grain[detail] ?? 0) / 255, rock = (grain[sample] ?? 0) / 255
        if (fall && Math.min(x - from, to - x) * .055 + rock * .8 < .57) continue
        const grainHeat = 46 + noise * 178 + rock * 65 + grainY * .31 + heat
        let glow = grainHeat + surge * 44 - skin * 43
        if (skin > 0) {
          const edge = (seam[sample] ?? 0) / 255, fault = (seam[detail] ?? 0) / 255
          const joint = Math.min(edge, fault + .19 + grainX * .0018) - fracture - (noise - .5) * .24
          if (joint > 0) {
            const rim = Math.max(0, 1 - joint * 9)
            glow = Math.min(glow, 2 + 24 * noise + 18 * rock + rim * (63 + surge * 70) + 14 * unit(1 - joint * 4))
          } else glow += Math.max(0, 1 + joint * 6) * (24 + surge * 42)
        }
        if (core) {
          const layer = v + (noise - .5) * .15 + grainY * .0016
          if (layer > .13 + s.crust * .12) glow = grainHeat + 53 - (layer - .14) * 175
          if (layer > .76 + rock * .16) continue
        }
        if (surface === 'pool') {
          const spread = (x - 534) / 214
          const d = spread * spread + (v + .05) * v * 3.1
          if (v < -.14 + d * .07 + noise * .12 && v < .07) continue
          const foam = unit(1.23 - d + grainX * .004)
          glow += (grainHeat + 34 - glow) * foam
        }
        pixels[out] = colors[Math.max(0, Math.min(255, glow)) | 0] ?? 0
      }
    }
    if (s.magmaFire > 0) burn(pixels, grain, colors, s, time)
    ctx.putImageData(image, 0, 0)
    ember(ctx, splash, time, s.magmaHeat)
  }
}

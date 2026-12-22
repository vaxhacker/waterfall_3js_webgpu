import { airborne, effectKey, effectState, moonColor, type MoonEffect, type MoonState } from '../sim/moonlight'
import type { Settings } from '../sim/settings'
import { grain, paintDisc, sequence, type Tint } from './lunar-disc'

// The picture in the Moonbeamz window. Units are the 640 × 440 drawing.
export const scene = { width: 640, height: 440, horizon: 232, pool: 352, disc: 96 } as const
export interface Look {
  tint: Tint
  /** Light the moon gives to the air and the ground, 0 to 1. */
  light: number
  beams: number
  mist: number
  corona: number
  ring: number
  glint: number
  bow: number
}

/** How strongly each effect shows in the drawing. It uses the renderer's
 * own gain, so nothing is drawn that the scene could not contain. */
export function lookFor(s: Settings, state: MoonState): Look {
  const light = 1 - Math.exp(-1.7 * state.gain)
  const body = moonColor(s)
  const shows = (id: MoonEffect) => effectState(s, state, id).reason ? 0 : s[effectKey[id]]
  const bow = shows('bow') * Math.min(1, s.bowGain)
  return {
    tint: [.35 + .65 * body[0], .35 + .65 * body[1], .35 + .65 * body[2]],
    light,
    beams: 1.15 * light * shows('beams') / 100,
    mist: shows('mist') * (1 - Math.exp(-2.4 * airborne(s))),
    corona: light * shows('glow'),
    ring: light * shows('ring'),
    glint: shows('glint'),
    bow: light * bow / (bow + 2),
  }
}

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const color = (tint: Tint, scale = 1, alpha = 1) =>
  `rgba(${tint.map(n => Math.round(255 * clamp(n * scale))).join()},${alpha})`

/** Where the disc stands. It climbs with altitude, and its bearing moves it
 * to the side. It has fully set once it is its own radius below the horizon. */
export function discAt({ altitude, azimuth, radius }: Pick<MoonState, 'altitude' | 'azimuth' | 'radius'>) {
  const { horizon, disc, width } = scene
  const climb = altitude < 0 ? altitude * disc / Math.max(1, radius) : 122 * (1 - Math.exp(-altitude / 13))
  return { x: width / 2 + 128 * Math.sin(azimuth * Math.PI / 180), y: Math.min(horizon + 148, horizon - climb), r: disc }
}

function layer(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const c = canvas.getContext('2d', { willReadFrequently: width < 200 })
  if (c) draw(c)
  return canvas
}

const detail = 2
const full = (draw: (c: CanvasRenderingContext2D) => void) => layer(scene.width * detail, scene.height * detail, c => {
  c.scale(detail, detail)
  draw(c)
})
const noise = grain(88)

const cliffTop = (x: number) => {
  const gorge = Math.exp(-(((x - 320) / 74) ** 4))
  const wall = 219 - 24 * smooth(60, 250, x) * (1 - smooth(390, 590, x)) + 19 * noise(x * .021, 3, 4) + 7 * noise(x * .16, 7, 2)
  return wall + gorge * (246 - wall)
}
function ridge(c: CanvasRenderingContext2D, at: (x: number) => number) {
  c.beginPath()
  c.moveTo(-2, 442)
  for (let x = -2; x <= 642; x += 1.5) c.lineTo(x, at(x))
  c.lineTo(642, 442)
  c.closePath()
}
/** A conifer built from drooping boughs, not a triangle. */
function conifer(c: CanvasRenderingContext2D, x: number, foot: number, height: number, random: () => number) {
  c.lineWidth = Math.max(.7, height * .018)
  c.beginPath()
  c.moveTo(x, foot)
  c.lineTo(x + (random() - .5) * 2, foot - height)
  c.stroke()
  const rows = Math.round(height / 3.1)
  for (let i = 1; i < rows; i++) {
    const t = i / rows, y = foot - height * (1 - t * .93), reach = height * (.035 + .21 * t) * (.72 + random() * .5)
    for (const side of [-1, 1]) {
      const span = reach * (.8 + random() * .4), droop = span * .36
      c.beginPath()
      c.moveTo(x, y - 1.4)
      c.quadraticCurveTo(x + side * span * .55, y - .4, x + side * span, y + droop)
      c.quadraticCurveTo(x + side * span * .4, y + droop * .85, x, y + 2.3)
      c.fill()
    }
  }
}
function woods(c: CanvasRenderingContext2D, seed: number, count: number, spec: (r: () => number) => [number, number, number]) {
  const random = sequence(seed)
  for (let i = 0; i < count; i++) conifer(c, ...spec(random), random)
}

/** Weathered rock from a height field. The first pass is the face in
 * shadow. The second is only the light it catches from the gorge. */
function rockFace(lit: boolean) {
  const w = 640, h = 172
  const relief = (x: number, y: number) => {
    const warp = noise(x * .012, y * .02, 2) * 26
    const columns = 1 - Math.abs(noise((x + warp) * .046, y * .011, 3)) * 2
    const ledges = noise(x * .02, (y + warp * .5) * .085, 3)
    return columns * 6 + ledges * 5 + noise(x * .17, y * .13, 3) * 2.4
  }
  return layer(w, h, c => {
    const image = c.createImageData(w, h)
    for (let i = 0; i < w * h; i++) {
      const x = i % w, y = Math.floor(i / w), here = relief(x, y)
      const slope = (relief(x + 1, y) - here) * (x < 320 ? -1 : 1), step = here - relief(x, y - 1)
      const near = Math.exp(-Math.abs(x - 320) / 150), depth = y / h
      const j = i * 4
      const facing = clamp(.42 + slope * .5 + step * .45)
      if (lit) {
        image.data[j] = 196
        image.data[j + 1] = 216
        image.data[j + 2] = 255
        image.data[j + 3] = 255 * clamp((facing - .4) * (.18 + 1.1 * near) * (1 - .55 * depth))
      } else {
        const tone = .35 + 1.1 * facing
        image.data[j] = 15 * tone
        image.data[j + 1] = 27 * tone
        image.data[j + 2] = 50 * tone
        image.data[j + 3] = 255
      }
    }
    c.putImageData(image, 0, 0)
  })
}

function build() {
  const { width, height, horizon, pool } = scene
  const random = sequence(77)
  const sky = full(c => {
    const air = c.createLinearGradient(0, 0, 0, horizon + 30)
    air.addColorStop(0, '#040818')
    air.addColorStop(.5, '#091634')
    air.addColorStop(1, '#17315a')
    c.fillStyle = air
    c.fillRect(0, 0, width, height)
  })
  const stars = full(c => {
    for (let i = 0; i < 620; i++) {
      const x = random() * width, y = random() * (horizon + 10), size = .35 + random() ** 9 * 1.5
      c.globalAlpha = (.2 + .8 * random() ** 2) * (1 - .6 * y / horizon)
      c.fillStyle = i % 9 ? '#dbe7ff' : '#ffe6c2'
      c.beginPath()
      c.arc(x, y, size, 0, 7)
      c.fill()
    }
  })
  const far = full(c => {
    ridge(c, x => 214 - 30 * Math.exp(-(((x - 120) / 120) ** 2)) - 38 * Math.exp(-(((x - 560) / 110) ** 2)) + 26 * noise(x * .014, 41, 5))
    const rock = c.createLinearGradient(0, 170, 0, 260)
    rock.addColorStop(0, '#1c3356')
    rock.addColorStop(1, '#142647')
    c.fillStyle = rock
    c.fill()
  })
  const land = full(c => {
    ridge(c, cliffTop)
    c.save()
    c.clip()
    const rock = c.createLinearGradient(0, 190, 0, pool)
    rock.addColorStop(0, '#0f1c33')
    rock.addColorStop(1, '#0a1324')
    c.fillStyle = rock
    c.fillRect(0, 0, width, height)
    c.drawImage(rockFace(false), 0, 190, width, 172)
    c.restore()
    c.globalAlpha = 1
    c.fillStyle = c.strokeStyle = '#070f1d'
    woods(c, 12, 74, r => {
      const side = r() < .5 ? -1 : 1, x = 320 + side * (62 + r() ** .8 * 262)
      return [x, cliffTop(x) + 4 + r() * 7, 12 + r() * 25]
    })
  })
  // Light caught by the rock faces that look toward the water and the sky.
  const rim = full(c => {
    ridge(c, cliffTop)
    c.clip()
    c.drawImage(rockFace(true), 0, 190, width, 172)
  })
  const water = full(c => {
    const lip = 247
    c.beginPath()
    c.moveTo(286, lip)
    c.bezierCurveTo(300, lip - 4, 340, lip - 4, 355, lip)
    c.bezierCurveTo(362, 290, 364, 330, 371, pool + 4)
    c.lineTo(270, pool + 4)
    c.bezierCurveTo(277, 330, 280, 290, 286, lip)
    c.save()
    c.clip()
    c.fillStyle = '#5f7fae80'
    c.fillRect(260, 230, 120, 130)
    c.lineCap = 'round'
    const path = (across: number, y: number) => {
      const fall = clamp((y - lip) / (pool - lip))
      return 320.5 + (across - .5) * (69 + 33 * fall ** 1.4) + (1 + 3 * fall) * noise(across * 17, y * .03, 2)
    }
    for (let i = 0; i < 3400; i++) {
      const across = random(), top = lip - 2 + random() ** 1.35 * 108, run = 5 + random() ** 2 * 46
      // Broad bands from the lip, split into threads as they accelerate.
      const band = noise(across * 9, 5, 2) + .75 * noise(across * 46, top * .012, 2) + .35 * noise(across * 12, top * .06, 2)
      c.globalAlpha = clamp(.13 + Math.abs(band) * .75) * (.55 + .45 * random())
      c.strokeStyle = band > -.05 ? '#eef5ff' : '#142a50'
      c.lineWidth = .35 + random() ** 2 * 1.25
      c.beginPath()
      c.moveTo(path(across, top), top)
      c.quadraticCurveTo(path(across, top + run / 2), top + run / 2, path(across, top + run), top + run)
      c.stroke()
    }
    // Foam where the sheet strikes the pool.
    for (let i = 0; i < 420; i++) {
      const x = 320 + (random() + random() - 1) * 62, y = pool + 3 - random() ** 2.4 * 24
      c.globalAlpha = .09 + random() * .22
      c.fillStyle = '#f4f8ff'
      c.beginPath()
      c.ellipse(x, y, 1 + random() * 4, .8 + random() * 2, 0, 0, 7)
      c.fill()
    }
    c.restore()
  })
  const pond = full(c => {
    const deep = c.createLinearGradient(0, pool - 6, 0, height)
    deep.addColorStop(0, '#16305a')
    deep.addColorStop(.4, '#0c1f41')
    deep.addColorStop(1, '#050d20')
    c.fillStyle = deep
    c.beginPath()
    c.moveTo(-2, 360)
    for (let x = -2; x <= 642; x += 6) c.lineTo(x, 349 + 5 * noise(x * .03, 60, 3) + 13 * smooth(150, 0, Math.min(x, width - x)))
    c.lineTo(642, 442)
    c.lineTo(-2, 442)
    c.fill()
  })
  const near = full(c => {
    c.fillStyle = c.strokeStyle = '#02050d'
    ridge(c, x => 440 - 92 * smooth(170, -20, x) - 82 * smooth(476, 660, x) + 13 * noise(x * .035, 80, 4))
    c.fill()
    woods(c, 31, 11, r => {
      const left = r() < .55
      return left ? [r() * 92 - 16, 398 + r() * 40, 110 + r() * 115] : [566 + r() * 90, 402 + r() * 40, 95 + r() * 110]
    })
  })
  return { sky, stars, far, land, rim, water, pond, near }
}

// One coarse mask of everything that stops a beam, and a buffer for the
// rays. Both have the proportions of the picture.
const rayWidth = 160, rayHeight = 110
function obstacles(layers: ReturnType<typeof build>) {
  const mask = new Float32Array(rayWidth * rayHeight)
  layer(rayWidth, rayHeight, c => {
    for (const part of [layers.far, layers.land, layers.water, layers.near]) c.drawImage(part, 0, 0, rayWidth, rayHeight)
    const { data } = c.getImageData(0, 0, rayWidth, rayHeight)
    for (let i = 0; i < mask.length; i++) mask[i] = 1 - (data[i * 4 + 3] ?? 0) / 255
  })
  return mask
}
type Assets = ReturnType<typeof build> & { open: Float32Array; rays: HTMLCanvasElement }
let assets: Assets | undefined

const cloud = (x: number, y: number) => {
  const foot = Math.exp(-(((x - 320) / 128) ** 2) - ((y - 338) / 37) ** 2)
  const fall = Math.exp(-(((x - 320) / 66) ** 2)) * smooth(238, 330, y) * smooth(372, 340, y)
  return Math.min(1, foot + .55 * fall)
}

/** The same steps as post.wgsl:moonShafts, on a small buffer. */
function traceRays({ rays, open }: Assets, s: Settings, look: Look, moon: { x: number; y: number }) {
  const c = rays.getContext('2d')
  if (!c) return
  const image = c.createImageData(rayWidth, rayHeight)
  const unit = scene.width / rayWidth
  const clearness = 1 - s.moonBeamShade, moonRadius = scene.disc / scene.height
  for (let i = 0; i < rayWidth * rayHeight; i++) {
    const px = i % rayWidth, py = Math.floor(i / rayWidth)
    const x = (px + .5) * unit, y = (py + .5) * unit
    const dx = (moon.x - x) / scene.height, dy = (moon.y - y) / scene.height
    const distance = Math.hypot(dx, dy), fan = 1 / (s.moonBeamWidth * Math.max(.001, distance))
    let gaps = .5 + noise(125 + dx * fan * 6.2, 14 + dy * fan * 6.2) * .82 + noise(175 + dx * fan * 13.5, 214 + dy * fan * 13.5) * .5
    gaps = clamp(.5 + (gaps - .5) / s.moonBeamSoftness)
    const density = .58 + (.16 + 1.05 * gaps * gaps - .58) * smooth(.04, .2, distance)
    let seen = 0
    for (let step = 0; step < 14; step++) {
      const k = (step + .5) / 14
      const qx = Math.floor(px + (moon.x / unit - px) * k * .79), qy = Math.floor(py + (moon.y / unit - py) * k * .79)
      const sky = qx < 0 || qy < 0 || qx >= rayWidth || qy >= rayHeight ? 1 : open[qy * rayWidth + qx] ?? 1
      seen += Math.max(clearness, sky) * (1 - k)
    }
    seen /= 7
    const air = Math.exp(-distance * 2.1 / s.moonBeamReach)
    const mist = look.mist * cloud(x, y) * Math.exp(-distance * .9)
    // The bright disc hides the thin light in front of its face.
    const face = .16 + .84 * smooth(moonRadius - .012, moonRadius + .03, distance)
    const value = clamp(look.beams * density * seen * (air + mist) * face)
    const j = i * 4
    image.data[j] = 255 * clamp(.72 * look.tint[0] + .1)
    image.data[j + 1] = 255 * clamp(.86 * look.tint[1] + .06)
    image.data[j + 2] = 255 * clamp(look.tint[2])
    image.data[j + 3] = 255 * value
  }
  c.putImageData(image, 0, 0)
}

let disc: { canvas: HTMLCanvasElement; key: string } | undefined
function moonPicture(state: MoonState, tint: Tint) {
  const key = [...state.sun, state.shadow, state.star, state.radius, ...tint].map(n => n.toFixed(3)).join()
  disc ??= { canvas: document.createElement('canvas'), key: '' }
  if (disc.key !== key) {
    paintDisc(disc.canvas, state, tint)
    disc.key = key
  }
  return disc.canvas
}

/** Where the moonbow stands in this picture, opposite the moon. */
export function bowAt(moon: { x: number }) {
  return { x: 640 - moon.x + (moon.x >= 320 ? -26 : 26), y: 396, r: 108 }
}

function reflection(c: CanvasRenderingContext2D, s: Settings, look: Look, moonX: number) {
  const { pool, height } = scene, random = sequence(5)
  // Rough water spreads the column. A still pool keeps it narrow.
  const spread = 20 + 46 * clamp(s.ripple / 100)
  const strength = look.light * look.glint
  if (strength <= 0) return
  for (let i = 0; i < 330; i++) {
    const t = random() ** .85, y = pool + 2 + t * (height - pool), off = (random() + random() + random() - 1.5) / 1.5
    const x = moonX + (320 - moonX) * .12 + off * spread * (.45 + 1.5 * t)
    const shimmer = clamp(.3 + 1.5 * noise(i * .37, y * .2, 2))
    c.globalAlpha = clamp(strength * .62 * shimmer * (1 - off * off * .7))
    c.fillStyle = color(look.tint, 1.02)
    c.beginPath()
    c.ellipse(x, y, (2.5 + 15 * random()) * (.35 + t), .45 + 1.35 * t * random(), 0, 0, 7)
    c.fill()
  }
}

function moonbow(c: CanvasRenderingContext2D, s: Settings, look: Look, moon: { x: number }) {
  const at = bowAt(moon)
  const bands = ['#ff8b86', '#ffc58b', '#f7f5b5', '#a8efc9', '#8fc8ff', '#b2a3ff']
  c.save()
  c.beginPath()
  c.rect(0, 206, 640, 160)
  c.clip()
  c.lineWidth = 2.6 * clamp(s.bowWidth, .5, 2.4)
  bands.forEach((band, i) => {
    const fade = c.createLinearGradient(0, at.y - at.r, 0, 366)
    fade.addColorStop(0, band)
    fade.addColorStop(.62, band)
    fade.addColorStop(1, band + '00')
    c.strokeStyle = fade
    c.globalAlpha = look.bow * .34
    c.beginPath()
    c.arc(at.x, at.y, at.r - i * c.lineWidth * .82, Math.PI, 2 * Math.PI)
    c.stroke()
  })
  c.restore()
}

export function paintScene(canvas: HTMLCanvasElement, s: Settings, state: MoonState, look: Look) {
  const { width, height } = scene
  const c = canvas.getContext('2d')
  if (!c) return
  if (!assets) {
    const layers = build()
    assets = { ...layers, open: obstacles(layers), rays: layer(rayWidth, rayHeight, () => {}) }
  }
  const { sky, stars, far, land, rim, water, pond, near, rays } = assets
  const moon = discAt(state), { x, y, r } = moon
  const place = (part: HTMLCanvasElement, alpha = 1) => {
    c.globalAlpha = clamp(alpha)
    c.drawImage(part, 0, 0, width, height)
  }
  c.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
  c.globalCompositeOperation = 'source-over'
  place(sky)
  place(stars, .95 - .6 * look.light)
  const glow = (radius: number, alpha: number, stops: [number, number][]) => {
    if (alpha <= 0) return
    const g = c.createRadialGradient(x, y, r * .9, x, y, radius)
    for (const [t, a] of stops) g.addColorStop(t, color(look.tint, .95, a))
    c.globalAlpha = clamp(alpha)
    c.fillStyle = g
    c.fillRect(0, 0, width, height)
  }
  c.globalCompositeOperation = 'lighter'
  // The night air always carries a little moonlight.
  glow(420, .34 * look.light, [[0, .5], [.3, .16], [1, 0]])
  glow(r + 34 + 44 * Math.sqrt(look.corona), .62 * Math.sqrt(look.corona), [[0, 1], [.24, .52], [.6, .15], [1, 0]])
  if (look.ring > 0) {
    const radius = r * .78 + s.haloRadius * 4.1, thick = 3 + s.haloWidth * 3.4, spread = 1.1 * s.dispersion
    for (const [shift, tone] of [[-1, '#ff9e8c'], [0, '#fff4cf'], [1, '#9fd0ff']] as const) {
      c.globalAlpha = clamp(.24 * look.ring)
      c.strokeStyle = tone
      c.lineWidth = thick
      c.beginPath()
      c.arc(x, y, radius + shift * (1.6 + spread), 0, 7)
      c.stroke()
    }
  }
  c.globalCompositeOperation = 'source-over'
  c.globalAlpha = 1
  if (state.radius && y - r < scene.horizon + 20) {
    // The dark side still hides the stars behind it.
    c.fillStyle = '#081231'
    c.beginPath()
    c.arc(x, y, r - .5, 0, 7)
    c.fill()
    c.globalCompositeOperation = 'lighter'
    c.drawImage(moonPicture(state, [1, .985, .95]), x - r, y - r, 2 * r, 2 * r)
    c.globalCompositeOperation = 'source-over'
  }
  place(far)
  place(land)
  c.globalCompositeOperation = 'lighter'
  place(rim, .12 + .95 * look.light)
  c.globalCompositeOperation = 'source-over'
  place(pond)
  place(water, .24 + .76 * look.light)
  c.globalCompositeOperation = 'lighter'
  reflection(c, s, look, x)
  const amount = clamp(airborne(s) * 1.6)
  if (amount) {
    for (const [mx, my, mr, a] of [[320, 350, 74, .5], [278, 356, 52, .3], [366, 356, 56, .3], [320, 326, 48, .26]] as const) {
      const g = c.createRadialGradient(mx, my, 2, mx, my, mr)
      g.addColorStop(0, color(look.tint, .72, a))
      g.addColorStop(1, color(look.tint, .72, 0))
      c.globalAlpha = amount * (.12 + .7 * look.light)
      c.fillStyle = g
      c.fillRect(mx - mr, my - mr, 2 * mr, 2 * mr)
    }
  }
  if (look.bow > 0) moonbow(c, s, look, moon)
  if (look.beams > 0) {
    traceRays(assets, s, look, moon)
    place(rays, .92)
  }
  c.globalCompositeOperation = 'source-over'
  place(near)
  const edge = c.createRadialGradient(320, 200, 210, 320, 220, 430)
  edge.addColorStop(0, '#02050f00')
  edge.addColorStop(1, '#02050fb8')
  c.globalAlpha = 1
  c.fillStyle = edge
  c.fillRect(0, 0, width, height)
  if (state.radius && state.altitude <= 0) {
    // Say where the moon went instead of leaving an unexplained dark sky.
    c.setLineDash([3, 5])
    c.strokeStyle = '#a9c6f5b0'
    c.lineWidth = 1.2
    c.beginPath()
    c.arc(x, Math.max(y, scene.horizon + 6 + r * .9), r, 0, 7)
    c.stroke()
    c.setLineDash([])
  }
}

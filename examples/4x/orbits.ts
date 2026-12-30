import { colonyPanel, governor } from '@4xsimulator/sdk/colony-ui'
import { localSummary } from '@4xsimulator/sdk/realm'
import { tabletop } from '@4xsimulator/sdk/board'
import { type Graphics, resolution } from '@4xsimulator/sdk/graphics'
import { starTypes } from '@4xsimulator/sdk/model'
import { reticle, star } from '@4xsimulator/sdk/stellar'
import { climateStatus } from '@4xsimulator/sdk/works'
import { css, html, LitElement } from 'lit'
import { rangeInput, selectField, toggleButton } from '@waterfallsim/sdk/controls'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import type { Desk, Planet, System } from '@4xsimulator/sdk/model'

import { defence } from '@4xsimulator/sdk/fleet'

type Context = CanvasRenderingContext2D
const tau = 2 * Math.PI
const starColors = {
  Amber: '#fe7238',
  Pulsar: '#72fbff',
  Binary: '#fff095',
  Gold: '#ffd881',
  Blue: '#72caff',
  Red: '#ff7255',
  White: '#e1ecff',
}
const mass = { Amber: 2.6, Pulsar: 1.4, Binary: 2, Gold: 1, Blue: 4, Red: 0.4, White: 1.6 }
const palettes = {
  Forest: ['#052f39', '#135641', '#589645', '#8ac462', '#fcffc5'],
  Tundra: ['#273e48', '#4b5a55', '#829a92', '#bacccc', '#fffaff'],
  Crystal: ['#301061', '#5c298e', '#9359d7', '#d48dff', '#bcffff'],
  Toxic: ['#331934', '#61404e', '#9c844a', '#bfcd41', '#edee9b'],
  Ocean: ['#021630', '#063362', '#155e92', '#1ea4bc', '#a9fbea'],
  Desert: ['#44202b', '#904039', '#c56136', '#eea24f', '#fff0ba'],
  Garden: ['#092041', '#145b91', '#14989a', '#34825f', '#b9c98a'],
  Ice: ['#131d55', '#195283', '#68bcce', '#c7e4f1', '#ffffff'],
  Volcanic: ['#150e23', '#3f2132', '#703b43', '#ff5a16', '#ffea79'],
  'Gas giant': ['#432a4f', '#95678c', '#bd7369', '#f5b374', '#ffe4c6'],
  Barren: ['#1b1d30', '#45465a', '#706877', '#a1908f', '#efd4b9'],
}
function period(s: System, p: Planet) {
  return Math.sqrt(p.orbit ** 3 / mass[s.star])
}
function clamp(v: number, lo = 0, hi = 1) {
  return Math.max(lo, Math.min(v, hi))
}

function stars(c: Context, w: number, h: number, seed: number) {
  const background = c.createLinearGradient(0, 0, 0.28 * w, h)
  background.addColorStop(0, '#071329')
  background.addColorStop(0.32, '#10253c')
  background.addColorStop(0.55, '#0c1229')
  background.addColorStop(1, '#030714')
  c.fillStyle = background
  c.fillRect(0, 0, w, h)
  const next = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < 235; i++) {
    const size = next() ** 5 * 1.35 + 0.4
    const x = next() * w,
      y = next() * h
    c.fillStyle = i % 8 === 0 ? '#ffe2b5ac' : '#c9edff86'
    c.fillRect(x, y, size, size)
    if (size > 1.65) {
      c.fillStyle = '#95ceff47'
      c.fillRect(x - 2, y + 0.5, 6, 0.65)
      c.fillRect(x + 0.5, y - 2, 0.65, 6)
    }
  }
}

interface Target {
  x: number
  y: number
  index: number
  label?: { x: number; y: number }
}

// Light each world from the star. The signed depth of the orbit controls the
// terminator ellipse, from the far side's full disc to a near-side crescent.
function satellite(c: Context, p: Planet, r: number, angle: number, depth: number) {
  const shades = palettes[p.climate]
  const ring = (start: number) => {
    if (p.climate !== 'Gas giant') return
    c.beginPath()
    c.ellipse(0, 0, 1.6 * r, 0.32 * r, -0.3, start, start + Math.PI)
    c.strokeStyle = start ? '#977b70' : '#ffd9ad'
    c.lineWidth = 2
    c.stroke()
  }
  ring(Math.PI)
  c.save()
  c.rotate(angle)
  const surface = c.createRadialGradient(r * 0.48, 0, 0, 0, 0, r)
  surface.addColorStop(0, shades[4]!)
  surface.addColorStop(0.43, shades[3]!)
  surface.addColorStop(0.88, shades[1]!)
  surface.addColorStop(1, shades[2]!)
  c.fillStyle = surface
  c.beginPath()
  c.arc(0, 0, r, 0, tau)
  c.fill()
  c.beginPath()
  c.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, true)
  c.ellipse(0, 0, r * Math.abs(depth) * 0.78, r, 0, Math.PI / 2, -Math.PI / 2, depth >= 0)
  c.fillStyle = '#02071bc9'
  c.fill()
  c.beginPath()
  c.arc(0, 0, r, -1.4, 1.4)
  c.strokeStyle = shades[4]!
  c.lineWidth = 1
  c.stroke()
  c.restore()
  ring(0)
}

function solar(c: Context, w: number, h: number, d: Desk, years: number, tilt: number, glow: boolean) {
  const s = d.game.systems[d.system]!
  const color = starColors[s.star]
  const cx = w * 0.5,
    cy = h * 0.5
  const topDown = Math.sin((tilt * Math.PI) / 180)
  const toward = Math.cos((tilt * Math.PI) / 180)
  const radius = Math.max(1, Math.min(w * 0.435, w * 0.5 - 22, (h * 0.5 - 27) / topDown))
  const axis = s.planets.map(p => Math.sqrt(p.orbit)).sort((a, b) => a - b)
  const targets: (Target & { depth: number })[] = []
  s.planets.forEach((p, i) => {
    // Compress astronomical distances while preserving the order and equal radii.
    const distance = Math.sqrt(p.orbit)
    const spacing = (axis.indexOf(distance) + 1) / axis.length
    const r = radius * (0.15 + 0.85 * (spacing * 0.72 + (0.28 * distance) / axis.at(-1)!))
    c.beginPath()
    c.ellipse(cx, cy, r, r * topDown, 0, 0, tau)
    const selected = i === d.planet
    const track = c.createLinearGradient(0, cy - r * topDown, 0, cy + r * topDown)
    track.addColorStop(0, selected ? '#86f8de69' : '#92bce535')
    track.addColorStop(1, selected ? '#86f8ded2' : '#92bce586')
    c.strokeStyle = track
    c.lineWidth = selected ? 1.5 : 1
    c.stroke()
    const phase = (p.phase + (years * tau) / period(s, p)) % tau
    // Show up to one month of travel behind each planet.
    const start = phase - Math.min(1.4, tau / (12 * period(s, p)))
    const x = cx + Math.cos(phase) * r,
      y = cy + Math.sin(phase) * r * topDown
    const trail = c.createLinearGradient(cx + Math.cos(start) * r, cy + Math.sin(start) * r * topDown, x, y)
    const ink = selected ? '#baffee' : palettes[p.climate][3]!
    trail.addColorStop(0, ink + '00')
    trail.addColorStop(1, ink)
    c.lineWidth = selected ? 3 : 2
    c.strokeStyle = trail
    c.beginPath()
    c.ellipse(cx, cy, r, r * topDown, 0, start, phase)
    c.stroke()
    targets.push({ x, y, index: i, depth: Math.sin(phase) * toward })
  })
  const size = Math.min(radius * 0.43, 95)
  if (glow) c.drawImage(star(s.star), cx - size, cy - size, size * 2, size * 2)
  else {
    c.beginPath()
    c.arc(cx, cy, size / 9, 0, tau)
    c.fillStyle = color
    c.fill()
  }
  const rings = s.planets.map(p => 5 + p.size * 0.65)
  for (const { x, y, index, depth } of targets.sort((a, b) => a.depth - b.depth)) {
    const p = s.planets[index]!
    const r = rings[index]!
    c.save()
    c.translate(x, y)
    satellite(c, p, r, Math.atan2(cy - y, cx - x), depth)
    c.restore()
    if (p.owner >= 0) {
      c.strokeStyle = d.game.factions[p.owner]!.color
      c.beginPath()
      c.arc(x, y, r + 3, 0, tau)
      c.lineWidth = 1.5
      c.stroke()
    }
  }
  const active = targets.find(t => t.index === d.planet)
  if (active) reticle(c, active, rings[d.planet]! + 7, false, 0)
  c.font = 'bold 12px ui-monospace, monospace'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const occupied = targets.map(({ x, y, index }) => ({
    x,
    y,
    r: rings[index]! + (index === d.planet ? 8 : 2),
  }))
  occupied.push({ x: cx, y: cy, r: size / 6 })
  for (const target of targets) {
    const { x, y, index } = target
    const selected = index === d.planet
    const offset = rings[index]! + (selected ? 18 : 12)
    const where = [
      { x, y: y - offset },
      { x, y: y + offset },
      { x: x + offset, y },
      { x: x - offset, y },
    ].find(
      q =>
        q.x > 6 &&
        q.y > 7 &&
        q.x < w - 6 &&
        q.y < h - 7 &&
        !occupied.some(o => Math.hypot(o.x - q.x, o.y - q.y) < o.r + 7),
    ) ?? { x, y: Math.max(8, y - offset) }
    target.label = where
    occupied.push({ ...where, r: 7 })
    const label = String(index + 1)
    c.lineWidth = 4
    c.strokeStyle = '#05131f'
    c.strokeText(label, where.x, where.y)
    c.fillStyle = selected ? '#9affdf' : '#d2e9ff'
    c.fillText(label, where.x, where.y)
  }
  c.textBaseline = 'alphabetic'
  return targets
}

// Each camera row has a fixed latitude. Bake it directly at that latitude so
// the equator retains full detail and the poles do not stretch into stripes.
const width = 512
const water = 180,
  lava = 230,
  settlement = 255
function surface(p: Planet, seed: number, size: number) {
  const noise = new Float32Array(256 * 256)
  for (let n = 0; n < noise.length; n++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    noise[n] = seed / 4294967296
  }
  function field(x: number, y: number, f: number) {
    x *= f
    y *= f
    const i = Math.floor(x),
      j = Math.floor(y)
    const u = x - i,
      v = y - j
    const tx = u * u * (3 - 2 * u),
      ty = v * v * (3 - 2 * v)
    const a = i & (f - 1),
      b = (i + 1) & (f - 1)
    const l = (j & 255) * 256,
      r = ((j + 1) & 255) * 256
    return (
      (noise[l + a]! * (1 - tx) + noise[l + b]! * tx) * (1 - ty) +
      (noise[r + a]! * (1 - tx) + noise[r + b]! * tx) * ty
    )
  }
  const colors = palettes[p.climate].map(hex => Number.parseInt(hex.slice(1), 16))
  const data = new Uint8ClampedArray(width * size * 4)
  const storm = noise[21]!
  const stormLat = noise[22]! * 0.36 - 0.18
  for (let row = 0; row < size; row++) {
    const lat = Math.asin((2 * row + 1) / size - 1) / Math.PI
    for (let col = 0; col < width; col++) {
      const i = 4 * (row * width + col)
      const u = col / width
      const v = lat * 0.5 + 0.25
      const x = u + 0.07 * field(u, v, 8)
      const y = v + 0.06 * field(u, v + 2, 8)
      const h =
        field(x, y, 8) * 0.45 +
        field(x, y, 16) * 0.22 +
        field(x, y, 32) * 0.14 +
        field(x, y, 64) * 0.1 +
        field(x, y, 128) * 0.06 +
        field(x, y, 256) * 0.03
      const turbulence =
        field(x + 0.2 * h, y + 3, 32) * 0.48 + field(x, y + 3, 64) * 0.3 + field(x, y + 3, 128) * 0.22
      const ridge = 1 - Math.abs(turbulence * 2 - 1)
      let a = (h - 0.24) * 2 + 0.17 * (ridge - 0.8)
      let cloud = 0
      if (p.climate === 'Gas giant') {
        // A storm displaces the cloud belts on each side of its eye.
        const dx = (((u - storm + 1.5) % 1) - 0.5) * 19
        const dy = (lat - stormLat) * 22
        const eye = dx * dx + dy * dy + 0.24 * (turbulence - 0.5)
        const bend = lat * 95 + (h - 0.5) * 6 + (turbulence - 0.5) * 0.9 - dy * 4 * clamp(1 - eye / 2)
        a = 0.52 + 0.24 * Math.sin(bend) + 0.15 * Math.cos(bend * 2.7) + 0.09 * Math.cos(bend * 7.1)
        if (eye < 1) a += (0.36 + 0.42 * eye + 0.11 * Math.cos(eye * 21) - a) * clamp((1 - eye) * 5)
      } else if (p.climate === 'Garden' || p.climate === 'Ocean' || p.climate === 'Forest') {
        const sea = p.climate === 'Ocean' ? 0.65 : p.climate === 'Garden' ? 0.52 : 0.41
        const coast = h - sea
        a =
          coast < 0
            ? 0.29 + coast * 1.25 + 0.25 * clamp(1 + coast * 21)
            : (p.climate === 'Forest' ? 0.31 : 0.71) + coast * 1.25 + (ridge - 0.8) * 0.22
        const bank = turbulence + 0.13 * Math.sin(lat * 30 + h * 9)
        cloud = clamp((bank - 0.54) * 3.7) + clamp((Math.abs(lat) - 0.41 + h * 0.08) * 15)
        if (coast < 0 && cloud < 0.55) data[i + 3] = water
        else if (p.population && coast >= 0 && coast < 0.09 && bank < 0.5 && (h * 190) % 1 < 0.13)
          data[i + 3] = settlement
      } else if (p.climate === 'Volcanic') {
        a = 0.13 + h * 0.47 + 0.87 * clamp(1 - Math.abs(h - 0.5) * 69) * (turbulence + 0.15)
        if (a > 0.6) data[i + 3] = lava
      } else if (p.climate === 'Desert') {
        a += Math.sin((y + 0.1 * h) * 510) * 0.048
      } else if (p.climate === 'Ice' || p.climate === 'Tundra') {
        cloud = clamp((Math.abs(lat) - 0.39 + h * 0.24) * 9)
      } else if (p.climate === 'Crystal') {
        a += 0.36 * clamp(1 - Math.abs(h * 13 - Math.round(h * 13)) * 10)
      }
      const band = clamp(a) * 3.999
      const low = colors[Math.floor(band)]!,
        high = colors[Math.floor(band) + 1]!
      const mix = band % 1
      for (let n = 0; n < 3; n++) {
        const shift = 16 - 8 * n
        const channel = ((low >> shift) & 255) * (1 - mix) + ((high >> shift) & 255) * mix
        data[i + n] = channel + (255 - channel) * clamp(cloud) * 0.92
      }
    }
  }
  if (p.climate === 'Barren') {
    for (let n = 0; n < 205; n++) {
      const centerX = noise[n + 10]! * width,
        centerY = noise[n + 300]! * size
      const radius = 2 + noise[n + 520]! ** 5 * 12
      const aspect = Math.max(0.1, ((size * Math.PI) / width) * (1 - ((2 * centerY) / size - 1) ** 2))
      for (let y = Math.floor(centerY - radius * aspect); y < centerY + radius * aspect; y++) {
        if (y < 0 || y >= size) continue
        for (let x = Math.floor(centerX - radius); x < centerX + radius; x++) {
          const dy = (y - centerY) / aspect
          const r = Math.hypot(x - centerX, dy) / radius
          if (r > 1) continue
          const j = 4 * (y * width + (x & (width - 1)))
          const relief = ((x - centerX + dy) / radius) * (r > 0.8 ? -40 : 28)
          for (let k = 0; k < 3; k++) data[j + k] = data[j + k]! + relief
        }
      }
    }
  }
  return data
}

const air = {
  Garden: '#6dc7ff',
  Ocean: '#67d4ff',
  Forest: '#95deff',
  Tundra: '#8cc2ff',
  'Gas giant': '#ffcf99',
  Volcanic: '#ff7744',
  Desert: '#ffb672',
  Toxic: '#deff73',
  Ice: '#a8f2ff',
  Crystal: '#cf8dff',
  Barren: '#887c83',
}

// Cache inverse projection and normals. Flying changes both the sampled
// longitude and the sun vector, so crossing the terminator reveals city lights.
class Globe {
  readonly image = document.createElement('canvas')
  private readonly size: number
  private readonly uv: Uint32Array
  private readonly nx: Float32Array
  private readonly ny: Float32Array
  private readonly nz: Float32Array
  private readonly rim: Float32Array
  private readonly pixels: ImageData
  private readonly land: Uint8ClampedArray
  private readonly tint: number
  constructor(p: Planet, seed: number, size: number) {
    this.size = size
    this.pixels = new ImageData(size, size)
    this.uv = new Uint32Array(size ** 2)
    this.nx = new Float32Array(size ** 2)
    this.ny = new Float32Array(size ** 2)
    this.nz = new Float32Array(size ** 2)
    this.rim = new Float32Array(size ** 2)
    this.land = surface(p, seed + (p.subtype ?? 0) * 3821, size)
    this.tint = Number.parseInt(air[p.climate].slice(1), 16)
    this.image.width = this.image.height = this.size
    for (let i = 0; i < this.size ** 2; i++) {
      const x = (2 * ((i % this.size) + 0.5)) / this.size - 1
      const y = (2 * (Math.floor(i / this.size) + 0.5)) / this.size - 1
      const distance = 1 - x * x - y * y
      const coverage = clamp(0.5 + (distance * size) / 4)
      if (!coverage) continue
      const z = Math.sqrt(Math.max(0, distance))
      this.nx[i] = x
      this.ny[i] = y
      this.nz[i] = z
      this.rim[i] = (1 - z) ** 3 * (p.climate === 'Barren' ? 0.25 : 1)
      // Keep eight fractional bits of longitude, including at zero speed.
      const row = Math.floor(i / size)
      this.uv[i] = (row + 0.5 + Math.atan2(x, z) / tau) * width * 256
      this.pixels.data[4 * i + 3] = 255 * coverage
    }
  }

  draw(longitude: number, sunAngle: number) {
    const offset = Math.floor((width * 256 * longitude) / tau)
    const sx = 0.925 * Math.sin(sunAngle),
      sz = 0.925 * Math.cos(sunAngle)
    const pixels = this.pixels.data
    const red = this.tint >> 16,
      green = (this.tint >> 8) & 255,
      blue = this.tint & 255
    for (let i = 0; i < this.uv.length; i++) {
      if (!pixels[4 * i + 3]) continue
      const uv = this.uv[i]!
      const row = (uv >>> 8) & -width,
        col = (uv + offset) >>> 8
      const j = 4 * (row + (col & (width - 1)))
      const k = 4 * (row + ((col + 1) & (width - 1)))
      const blend = ((uv + offset) & 255) / 256
      const left = this.land[j + 3]!,
        right = this.land[k + 3]!
      const z = this.nz[i]!
      const lit = sx * this.nx[i]! - 0.38 * this.ny[i]! + sz * z
      const day = Math.sqrt(Math.max(0, lit))
      const light = 0.063 + 1.08 * day
      const edge = this.rim[i]! * (0.14 + 0.98 * day)
      const sunset = Math.max(0, 1 - Math.abs(lit) * 8) * (1 - z * 0.75)
      const reflection = 2 * lit * z - sz
      const gleam =
        (blend < 0.5 ? left : right) === water && lit > 0 && reflection > 0.82 ? reflection ** 32 * 135 : 0
      const city =
        ((left === settlement ? 1 - blend : 0) + (right === settlement ? blend : 0)) * clamp(-lit * 9)
      const a = (left === lava ? Math.max(0.95, light) : light) * (1 - blend),
        b = (right === lava ? Math.max(0.95, light) : light) * blend
      pixels[4 * i] = this.land[j]! * a + this.land[k]! * b + edge * red + gleam + city * 245 + sunset * 39
      pixels[4 * i + 1] =
        this.land[j + 1]! * a + this.land[k + 1]! * b + edge * green + gleam + city * 180 + sunset * 16
      pixels[4 * i + 2] = this.land[j + 2]! * a + this.land[k + 2]! * b + edge * blue + gleam + city * 61 + 6
    }
    this.image.getContext('2d')!.putImageData(this.pixels, 0, 0)
    return this.image
  }
}

function planet(
  c: Context,
  w: number,
  h: number,
  p: Planet,
  globe: Globe,
  angle: number,
  zoom: number,
  sunAngle: number,
) {
  const r = (Math.min(w, h) * zoom) / 100
  c.save()
  c.translate(0.5 * w, 0.5 * h)
  c.rotate(-0.27)
  const sunX = Math.sin(sunAngle)
  if (p.climate !== 'Barren') {
    const color = air[p.climate]
    const halo = c.createRadialGradient(0, 0, r * 0.93, sunX * r * 0.23, -0.09 * r, r * 1.3)
    halo.addColorStop(0, color + 'b0')
    halo.addColorStop(0.18, color + '42')
    halo.addColorStop(0.36, color + '20')
    halo.addColorStop(1, color + '00')
    c.fillStyle = halo
    c.fillRect(-1.6 * r, -1.6 * r, 3.2 * r, 3.2 * r)
  }
  const ring = (start: number) => {
    if (p.climate !== 'Gas giant') return
    const light = c.createLinearGradient(-r * 1.84, 0, r * 1.84, 0)
    light.addColorStop(0, '#f8d4b2')
    const shadow = 0.5 - sunX * 0.2
    light.addColorStop(shadow - 0.12, '#997e73')
    light.addColorStop(shadow, '#423547')
    light.addColorStop(shadow + 0.12, '#80626c')
    light.addColorStop(1, '#fff1c6')
    c.strokeStyle = light
    for (let j = 0; j < 28; j++) {
      if (j === 18 || j === 19) continue
      const outer = r * (1.19 + j * 0.024)
      c.beginPath()
      c.ellipse(0, 0, outer, outer * 0.28, 0, start, start + Math.PI)
      c.globalAlpha = j % 4 === 0 ? 0.46 : j < 5 || j > 24 ? 0.54 : 0.88
      c.lineWidth = (j % 3 === 0 ? 0.012 : 0.023) * r
      c.stroke()
    }
    c.globalAlpha = 1
  }
  ring(Math.PI)
  c.drawImage(globe.draw(angle, sunAngle), -r, -r, 2 * r, 2 * r)
  ring(0)
  c.restore()
  c.fillStyle = '#d0f3ff'
  c.font = '11px ui-monospace, monospace'
  c.textAlign = 'left'
  const longitude = 'LON  ' + (((((angle / tau) * 360) % 360) + 360) % 360).toFixed(1) + '°'
  c.lineWidth = 3
  c.strokeStyle = '#030917bf'
  c.strokeText(longitude, 12, h - 13)
  c.fillText(longitude, 12, h - 13)
}

type Optics = {
  detail: boolean
  sunLock: boolean
  playing: boolean
  speed: number
  view: number
  offset: number
}
interface Scene {
  graphics: Graphics
  d: Desk
  optics: Optics
}

class OrbitView extends LitElement {
  static override properties = { scene: { attribute: false } }
  static override styles = css`
    :host{display:block;width:100%;position:relative;aspect-ratio:1.46;min-height:190px;max-height:min(49dvh,450px);border-radius:9px;overflow:hidden;box-shadow:0 0 0 1px #98deff40}
    canvas{position:absolute;inset:0;width:100%;height:100%;cursor:crosshair}
    canvas[data-detail]{touch-action:none;cursor:grab}
    canvas[data-detail]:active{cursor:grabbing}
    canvas:focus-visible{outline:2px solid #98ffee;outline-offset:-3px}
  `
  declare scene: Scene
  private visible = false
  private frame = 0
  private last = 0
  private targets: Target[] = []
  private key = ''
  private globe: Globe | undefined
  private drag: { id: number; x: number } | undefined
  private readonly resize = new ResizeObserver(() => this.schedule())
  private readonly visibility = new IntersectionObserver(([entry]) => {
    this.visible = !!entry?.isIntersecting
    this.last = 0
    if (this.visible) this.schedule()
  })
  override connectedCallback() {
    super.connectedCallback()
    this.resize.observe(this)
    this.visibility.observe(this)
  }
  override disconnectedCallback() {
    this.visibility.disconnect()
    this.resize.disconnect()
    cancelAnimationFrame(this.frame)
    this.frame = this.last = 0
    this.visible = false
    this.drag = undefined
    super.disconnectedCallback()
  }
  protected override updated() {
    this.schedule()
  }
  private schedule() {
    if (this.isConnected && this.visible && !this.frame) this.frame = requestAnimationFrame(this.paint)
  }
  private readonly paint = (now: number) => {
    this.frame = 0
    const canvas = this.renderRoot.querySelector('canvas')
    if (!canvas || !this.visible || !this.isConnected) return
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    const { d, optics, graphics } = this.scene
    const { detail, playing, speed, view } = optics
    const s = d.game.systems[d.system]!
    const p = s.planets[d.planet]!
    if (playing && !this.drag) {
      this.schedule()
      if (this.last && now - this.last < Math.max(1000 / 60, graphics.interval) - 1) return
      const dt = this.last ? clamp((now - this.last) / 1000, 0, 0.15) : 0
      this.last = now
      optics.offset += dt * speed
    } else this.last = 0
    const pixels = resolution(w, h, devicePixelRatio, graphics.limits)
    if (canvas.width !== pixels.width) canvas.width = pixels.width
    if (canvas.height !== pixels.height) canvas.height = pixels.height
    const c = canvas.getContext('2d')!
    c.setTransform(pixels.width / w, 0, 0, pixels.height / h, 0, 0)
    const seed = d.game.seed + d.system * 7451
    stars(c, w, h, seed)
    if (detail) {
      const key = [graphics.globeSize, seed, d.planet, p.climate, p.subtype, p.population > 0].join('/')
      if (!this.globe || this.key !== key) {
        this.globe = new Globe(p, seed + d.planet * 3547, graphics.globeSize)
        this.key = key
      }
      const travel = (optics.offset * tau) / 360
      planet(c, w, h, p, this.globe, p.phase + travel, view, optics.sunLock ? -1.05 : -1.05 - travel)
    } else {
      this.targets = solar(c, w, h, d, d.game.turn / 12 + optics.offset / 365.25, view, graphics.glow)
      c.fillStyle = '#aad7ea'
      c.font = '11px ui-monospace, monospace'
      c.textAlign = 'left'
      c.fillText('+' + Math.round(optics.offset) + ' d', 11, h - 11)
    }
  }
  private readonly choose = (e: MouseEvent) => {
    const { d, optics } = this.scene
    if (optics.detail) return
    const rect = (e.currentTarget as HTMLCanvasElement).getBoundingClientRect()
    const x = e.clientX - rect.left,
      y = e.clientY - rect.top
    let best = 22,
      index = -1
    for (const t of this.targets) {
      const label = t.label && Math.hypot(t.label.x - x, t.label.y - y)
      const distance = Math.min(
        Math.hypot(t.x - x, t.y - y),
        label !== undefined && label < 9 ? label : Infinity,
      )
      if (distance < best) {
        best = distance
        index = t.index
      }
    }
    if (index >= 0 && index < d.game.systems[d.system]!.planets.length) d.inspect(index)
  }
  private readonly rotate = (e: PointerEvent) => {
    const { optics } = this.scene
    if (!optics.detail) return
    const canvas = e.currentTarget as HTMLCanvasElement
    if (e.type === 'pointerdown' && !this.drag && e.button === 0) {
      this.drag = { id: e.pointerId, x: e.clientX }
      canvas.setPointerCapture(e.pointerId)
    }
    if (e.pointerId !== this.drag?.id) return
    if (e.type === 'pointermove') {
      optics.offset += ((this.drag.x - e.clientX) * 180) / Math.max(1, canvas.clientWidth)
      this.drag.x = e.clientX
    } else if (e.type !== 'pointerdown') this.drag = undefined
    this.schedule()
  }
  private readonly keydown = (e: KeyboardEvent) => {
    if (!this.scene.optics.detail || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return
    e.preventDefault()
    e.stopPropagation()
    this.scene.optics.offset += e.key === 'ArrowLeft' ? -10 : 10
    this.schedule()
  }
  protected override render() {
    const detail = this.scene.optics.detail
    return html`<canvas ?data-detail=${detail} tabindex=${detail ? 0 : -1}
      aria-label=${detail ? 'Orbital camera. Drag or use the arrow keys to rotate.' : 'Orbital diagram. Select a planet on the map or by number below.'}
      @click=${this.choose} @pointerdown=${this.rotate} @pointermove=${this.rotate}
      @pointerup=${this.rotate} @pointercancel=${this.rotate} @lostpointercapture=${this.rotate}
      @keydown=${this.keydown}></canvas>`
  }
}

customElements.define('four-x-orbits', OrbitView)

function instrumentation(d: Desk, detail: boolean, graphics: Graphics) {
  const home = () => ({
    detail,
    sunLock: true,
    playing: !matchMedia('(prefers-reduced-motion: reduce)').matches,
    speed: detail ? 6 : 8,
    view: detail ? 37 : 39,
    offset: 0,
  })
  const optics: Optics = home()
  function dial(key: 'speed' | 'view', label: string, unit: string, min: number, max: number, tip: string) {
    const value = optics[key]
    return html`<label>${label} · ${value}${unit}
      ${rangeInput({
        label,
        value,
        min,
        max,
        step: 1,
        unit,
        tip,
        change: value => {
          optics[key] = value
          d.refresh()
        },
      })}
    </label>`
  }
  return () => html`
    <four-x-orbits .scene=${{ d, optics, graphics }}></four-x-orbits>
    <div class="row">
      ${toggleButton(
        {
          text: optics.playing ? 'Pause' : 'Play',
          label: detail ? 'Camera flight' : 'Orbit preview',
          pressed: optics.playing,
        },
        () => {
          optics.playing = !optics.playing
          d.refresh()
        },
      )}
      <button @click=${() => {
        Object.assign(optics, home(), { playing: false })
        d.refresh()
      }}>${detail ? 'Reset view' : 'Sync to turn'}</button>
      ${
        detail
          ? toggleButton(
              {
                text: 'Sun lock',
                pressed: optics.sunLock,
                hint: 'Keep the sun fixed relative to the orbital camera. Release to fly over the night side.',
              },
              () => {
                optics.sunLock = !optics.sunLock
                d.refresh()
              },
            )
          : html`<small>Preview only</small>`
      }
    </div>
    <div class="grid">
      ${
        detail
          ? dial('speed', 'Flyover', '°/s', 1, 36, 'Camera travel around the equator')
          : dial('speed', 'Speed', ' d/s', 1, 120, 'Preview days per second, independent of the campaign')
      }
      ${
        detail
          ? dial('view', 'Magnification', '%', 21, 90, 'Planet radius as a share of the short edge')
          : dial('view', 'Elevation', '°', 15, 90, 'Camera elevation above the orbital plane')
      }
    </div>`
}

export function orbitApps(d: Desk, graphics: Graphics): DesktopApp[] {
  const diagram = instrumentation(d, false, graphics)
  const board = tabletop(d, diagram)
  const camera = instrumentation(d, true, graphics)
  return [
    {
      id: 'system',
      title: 'Star System',
      icon: 'atom',
      width: 624,
      description: 'Move formations between planets and landmarks. Inspect orbits or open a planet.',
      view: () => {
        const s = d.game.systems[d.system]!
        const surveyed = s.surveyed.includes(d.game.player)
        return html`<section class="instrument" data-panel="system" style="--mark:#9ae1ff;--plate:#142c49">
          <div>
            <h2>${s.name}</h2>
            <p>${starTypes[s.star]} · ${s.planets.length} ${s.planets.length === 1 ? 'planet' : 'planets'} · ${surveyed ? 'Surveyed' : 'Unsurveyed'}</p>
          </div>
          <div class="row"><button @click=${() => d.open?.('system-works')}>System Works · ${s.works?.length ?? 0}</button>
          <button @click=${() => {
            d.ship = d.game.fleets.find(v => v.at === d.system)?.id ?? -1
            d.open?.('starships')
          }}>Starships · ${d.game.fleets.filter(v => v.at === d.system).length}</button><small>Height ${Math.round(s.z * 100)}</small></div>
          ${board()}
          <h3>Select a planet to enter orbit</h3>
          <div class="grid">
            ${s.planets.map(
              (p, i) => html`
              <button style="text-align:left;display:grid;justify-content:stretch;gap:2px;overflow-wrap:anywhere"
                data-planet=${i} aria-pressed=${d.planet === i}
                @click=${() => d.inspect(i)}>
                <span><strong>${i + 1}</strong> · ${p.name}</span>
                <small>${p.climate} · ${+p.orbit.toFixed(4)} AU</small>
                <small>${climateStatus(p, d.game.factions[p.owner] ?? d.game.factions[d.game.player], s)} · ${p.works?.length ?? 0} buildings</small>
                <small>${d.game.factions[p.owner]?.name ?? 'Unclaimed'} · ${p.population} pops</small>
                ${p.troops.some(Boolean) ? html`<small>Soldiers · ${p.troops.reduce((n, v) => n + v, 0).toLocaleString()}</small>` : null}
              </button>`,
            )}
          </div>
          <small>Star mass · ${mass[s.star]} M☉. Circular orbits with distances compressed for visibility.</small>
        </section>`
      },
    },
    {
      id: 'orbit',
      title: 'Planet Orbit',
      icon: 'focus',
      width: 450,
      description: 'Fly over a rotating world and inspect its climate and settlement.',
      view: () => {
        const s = d.game.systems[d.system]!
        const p = s.planets[d.planet]!
        return html`<section class="instrument" data-panel="orbit" style="--mark:#ffc991;--plate:#352740">
          <label>${s.name} · ${p.climate}
            ${selectField(
              { label: 'Planet in orbit' },
              s.planets.map(
                (planet, i) => html`
              <option .selected=${i === d.planet} value=${i}>${planet.name}</option>`,
              ),
              value => d.select(d.system, Number(value)),
            )}
          </label>
          <div class="row"><button @click=${() => d.open?.('planet-works')}>Planet Works · ${p.works?.length ?? 0}</button>${climateStatus(p, d.game.factions[p.owner] ?? d.game.factions[d.game.player], s)}</div>
          ${governor(d)}
          ${camera()}
          <small>Drag to rotate. Release Sun lock to fly over the night side.</small>
          <div class="card">
            <strong>${d.game.factions[p.owner]?.name ?? 'Unclaimed'}</strong>
            <div class="grid">
              <span>Orbit · ${+p.orbit.toFixed(4)} AU</span>
              <span>Year · ${Math.round(period(s, p) * 365.25).toLocaleString()} d</span>
              <span>Size · ${p.size}/10</span><span>Richness · ${p.richness}/5</span>
              <span>Population · ${p.population}</span><span>Level · ${p.level}</span>
              <span>Soldiers · ${p.troops.reduce((n, v) => n + v, 0).toLocaleString()}</span><span>Defence · ${defence(p, s)}</span>
            </div>
            ${p.owner >= 0 ? html`<small>Colony focus · ${p.focus}</small>` : null}
            ${localSummary(d)}
            <div class="row"><button @click=${() => d.open?.('landing')}>Planet Battle</button>
            <button @click=${() => d.open?.('garrisons')}>Garrisons</button></div>
            ${p.troops.map((n, k) => (n ? html`<small>${d.game.factions[k]!.name} · ${n} troops</small>` : null))}
            ${colonyPanel(d)}
          </div>
        </section>`
      },
    },
  ]
}

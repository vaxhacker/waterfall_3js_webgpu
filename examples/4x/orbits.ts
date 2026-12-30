import { colonyPanel, governor } from '@4xsimulator/sdk/colony-ui'
import { localSummary } from '@4xsimulator/sdk/realm'
import { tabletop } from '@4xsimulator/sdk/board'
import { type Graphics, resolution } from '@4xsimulator/sdk/graphics'
import { starTypes } from '@4xsimulator/sdk/model'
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

function glow(c: Context, x: number, y: number, r: number, color: string) {
  const halo = c.createRadialGradient(x, y, 0, x, y, r)
  halo.addColorStop(0, color)
  halo.addColorStop(0.35, color + '68')
  halo.addColorStop(1, color + '00')
  c.fillStyle = halo
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}

function stars(c: Context, w: number, h: number, seed: number) {
  const background = c.createLinearGradient(0, 0, 0.2 * w, h)
  background.addColorStop(0, '#091b31')
  background.addColorStop(0.66, '#05111e')
  background.addColorStop(1, '#050817')
  c.fillStyle = background
  c.fillRect(0, 0, w, h)
  const next = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < 235; i++) {
    const size = next() ** 4 * 1.3 + 0.35
    c.fillStyle = i % 8 === 0 ? '#fff3c6ad' : '#c9edff77'
    c.fillRect(next() * w, next() * h, size, size)
  }
}

interface Target {
  x: number
  y: number
  index: number
}

function solar(c: Context, w: number, h: number, d: Desk, years: number, tilt: number) {
  const s = d.game.systems[d.system]!
  const color = starColors[s.star]
  const cx = w * 0.5,
    cy = h * 0.5
  const topDown = Math.sin((tilt * Math.PI) / 180)
  const radius = Math.min(w * 0.435, (h * 0.5 - 27) / topDown)
  const axis = s.planets.map(p => Math.sqrt(p.orbit)).sort((a, b) => a - b)
  const targets: Target[] = []
  s.planets.forEach((p, i) => {
    // Compress astronomical distances while preserving the order and equal radii.
    const distance = Math.sqrt(p.orbit)
    const spacing = (axis.indexOf(distance) + 1) / axis.length
    const r = radius * (0.15 + 0.85 * (spacing * 0.72 + (0.28 * distance) / axis.at(-1)!))
    c.beginPath()
    c.ellipse(cx, cy, r, r * topDown, 0, 0, tau)
    c.strokeStyle = i === d.planet ? '#9bfcdfaa' : '#8bbce54d'
    c.lineWidth = i === d.planet ? 1.4 : 1
    c.stroke()
    const phase = (p.phase + (years * tau) / period(s, p)) % tau
    // Show up to one month of travel behind each planet.
    c.lineWidth = 2
    c.strokeStyle = palettes[p.climate][3] + '85'
    c.beginPath()
    c.ellipse(cx, cy, r, r * topDown, 0, phase - Math.min(1.4, tau / (12 * period(s, p))), phase)
    c.stroke()
    targets.push({ x: cx + Math.cos(phase) * r, y: cy + Math.sin(phase) * r * topDown, index: i })
  })
  glow(c, cx, cy, 66, color)
  c.fillStyle = '#fff9e9'
  c.beginPath()
  c.arc(cx, cy, 10, 0, tau)
  c.fill()
  const flare = c.createLinearGradient(cx - 70, 0, cx + 70, 0)
  flare.addColorStop(0, color + '00')
  flare.addColorStop(0.5, '#fffffff0')
  flare.addColorStop(1, color + '00')
  c.fillStyle = flare
  c.fillRect(cx - 70, cy - 0.75, 140, 1.5)
  c.font = 'bold 11px ui-monospace, monospace'
  c.textAlign = 'center'
  for (const { x, y, index } of targets.sort((a, b) => a.y - b.y)) {
    const p = s.planets[index]!
    const shades = palettes[p.climate]
    const r = 5 + p.size * 0.65
    const k = (0.48 * r) / Math.max(1, Math.hypot(x - cx, y - cy))
    const surface = c.createRadialGradient(x + (cx - x) * k, y + (cy - y) * k, 0, x, y, r)
    surface.addColorStop(0, '#fff')
    surface.addColorStop(0.35, shades[3]!)
    surface.addColorStop(0.87, shades[0]!)
    surface.addColorStop(1, shades[2]!)
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    c.fillStyle = surface
    c.fill()
    if (p.climate === 'Gas giant') {
      c.beginPath()
      c.ellipse(x, y, 1.55 * r, 0.3 * r, -0.3, 0, Math.PI)
      c.strokeStyle = '#ffddb5'
      c.lineWidth = 2
      c.stroke()
    }
    const selected = index === d.planet
    if (selected || p.owner !== -1) {
      c.strokeStyle = d.game.factions[p.owner]?.color ?? '#8dffe5'
      c.beginPath()
      c.arc(x, y, r + 3, 0, tau)
      c.lineWidth = selected ? 2 : 1
      c.stroke()
    }
    const label = String(index + 1)
    c.lineWidth = 3
    c.strokeStyle = '#05131f'
    c.strokeText(label, x, y - r - 5)
    c.fillStyle = selected ? '#9affdf' : '#d2e9ff'
    c.fillText(label, x, y - r - 5)
  }
  return targets
}

// A periodic equirectangular terrain field. Sampling both ends of every octave
// from the same lattice lets the camera fly around the entire world.
const width = 512
function surface(p: Planet, seed: number) {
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
  const data = new Uint8ClampedArray(((width * width) / 2) * 4)
  for (let row = 0; row < width / 2; row++) {
    const lat = (2 * row) / width - 0.5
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
      let a = clamp((h - 0.24) * 2)
      let cloud = 0
      if (p.climate === 'Gas giant') {
        const bend = lat * 95 + (h - 0.5) * 6 + (turbulence - 0.5) * 0.9
        a = 0.52 + 0.24 * Math.sin(bend) + 0.15 * Math.cos(bend * 2.7) + 0.09 * Math.cos(bend * 7.1)
      } else if (p.climate === 'Garden' || p.climate === 'Ocean') {
        const sea = p.climate === 'Ocean' ? 0.65 : 0.52
        a = h < sea ? clamp((h - sea) * 1.55 + 0.43) : clamp(0.66 + (h - sea) * 1.7)
        cloud = clamp((turbulence - 0.52) * 4) + clamp((Math.abs(lat) - 0.38 + h * 0.08) * 13)
        if (h < sea) data[i + 3] = 180
        else if (p.population && turbulence < 0.39 && h < sea + 0.06 && (h * 190) % 1 < 0.13)
          data[i + 3] = 255
      } else if (p.climate === 'Volcanic') {
        a = 0.13 + h * 0.47 + 0.75 * clamp(1 - Math.abs(h - 0.5) * 80) * turbulence
        if (a > 0.6) data[i + 3] = 230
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
        centerY = noise[n + 300]! * width * 0.5
      const radius = 2 + noise[n + 520]! ** 5 * 12
      for (let y = Math.floor(centerY - radius); y < centerY + radius; y++) {
        if (y < 0 || y >= width / 2) continue
        for (let x = Math.floor(centerX - radius); x < centerX + radius; x++) {
          const r = Math.hypot(x - centerX, y - centerY) / radius
          if (r > 1) continue
          const j = 4 * (y * width + (x & (width - 1)))
          const relief = ((x - centerX + y - centerY) / radius) * (r > 0.8 ? -40 : 28)
          for (let k = 0; k < 3; k++) data[j + k] = data[j + k]! + relief
        }
      }
    }
  }
  return data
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
  constructor(p: Planet, seed: number, size: number) {
    this.size = size
    this.pixels = new ImageData(size, size)
    this.uv = new Uint32Array(size ** 2)
    this.nx = new Float32Array(size ** 2)
    this.ny = new Float32Array(size ** 2)
    this.nz = new Float32Array(size ** 2)
    this.rim = new Float32Array(size ** 2)
    this.land = surface(p, seed + (p.subtype ?? 0) * 3821)
    this.image.width = this.image.height = this.size
    for (let i = 0; i < this.size ** 2; i++) {
      const x = (2 * ((i % this.size) + 0.5)) / this.size - 1
      const y = (2 * (Math.floor(i / this.size) + 0.5)) / this.size - 1
      const z = Math.sqrt(1 - x * x - y * y)
      if (!Number.isFinite(z)) continue
      this.nx[i] = x
      this.ny[i] = y
      this.nz[i] = z
      this.rim[i] = (1 - z) ** 3
      const lat = Math.floor((0.25 + Math.asin(y) / tau) * width)
      this.uv[i] = lat * width + Math.floor((0.5 + Math.atan2(x, z) / tau) * width)
      this.pixels.data[4 * i + 3] = 255
    }
  }

  draw(longitude: number, sunAngle: number) {
    const offset = (width * longitude) / tau,
      step = Math.floor(offset)
    const blend = offset - step
    const sx = 0.925 * Math.sin(sunAngle),
      sz = 0.925 * Math.cos(sunAngle)
    const pixels = this.pixels.data
    for (let i = 0; i < this.uv.length; i++) {
      if (!pixels[4 * i + 3]) continue
      const uv = this.uv[i]!
      const j = 4 * ((uv & -width) + ((uv + step) & (width - 1)))
      const k = 4 * ((uv & -width) + ((uv + step + 1) & (width - 1)))
      const material = this.land[j + 3]!
      const lit = sx * this.nx[i]! - 0.38 * this.ny[i]! + sz * this.nz[i]!
      const light = 0.072 + 1.1 * Math.sqrt(Math.max(0, lit))
      const level = material === 230 ? Math.max(0.9, light) : light
      const edge = this.rim[i]! * (0.35 + 0.65 * light)
      const gleam = material === 180 && lit > 0 ? Math.max(0, 2 * lit * this.nz[i]! - sz) ** 32 * 130 : 0
      const city = material === 255 && light < 0.1 ? 1 : 0
      const a = level * (1 - blend),
        b = level * blend
      pixels[4 * i] = this.land[j]! * a + this.land[k]! * b + edge * 98 + gleam + city * 245
      pixels[4 * i + 1] = this.land[j + 1]! * a + this.land[k + 1]! * b + edge * 185 + gleam + city * 180
      pixels[4 * i + 2] = this.land[j + 2]! * a + this.land[k + 2]! * b + edge * 260 + gleam + city * 53 + 6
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
  const ring = (start: number) => {
    if (p.climate !== 'Gas giant') return
    for (let j = 0; j < 28; j++) {
      const outer = r * (1.19 + j * 0.024)
      c.beginPath()
      c.ellipse(0, 0, outer, outer * 0.28, 0, start, start + Math.PI)
      c.strokeStyle = j === 18 || j === 19 ? '#1f192f60' : j % 4 === 0 ? '#ffdab580' : '#e9bf8cba'
      c.lineWidth = 0.013 * r
      c.stroke()
    }
  }
  glow(c, 0, 0, r * 1.36, palettes[p.climate][3]!)
  ring(Math.PI)
  c.drawImage(globe.draw(angle, sunAngle), -r, -r, 2 * r, 2 * r)
  ring(0)
  c.restore()
  c.fillStyle = '#b6e2ec'
  c.font = '11px ui-monospace, monospace'
  c.textAlign = 'left'
  c.fillText('LON  ' + (((((angle / tau) * 360) % 360) + 360) % 360).toFixed(1) + '°', 12, h - 13)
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
      this.targets = solar(c, w, h, d, d.game.turn / 12 + optics.offset / 365.25, view)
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
      const distance = Math.hypot(t.x - x, t.y - y)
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

import { luminous } from '@4xsimulator/sdk/pigments'
import { lattice } from '@4xsimulator/sdk/landforms'
import { createSky } from '@4xsimulator/sdk/sky'
import type { Layer, SurfaceMap } from '@4xsimulator/sdk/surface'

export interface View {
  lon: number
  lat: number
  zoom: number
  flat: boolean
}

const tau = 2 * Math.PI
const degree = Math.PI / 180
const clamp = (v: number) => Math.max(0, Math.min(1, v))

// Radius in canvas heights. X points east, Y north, Z toward the observer.
// Both the probe and the rasterizer trace this same orthographic ray.
class Globe {
  readonly radius: number
  readonly sin: number
  readonly cos: number
  readonly center: number
  u = 0
  v = 0

  constructor(view: View) {
    this.radius = 0.455 * view.zoom
    this.sin = Math.sin(view.lat * degree)
    this.cos = Math.cos(view.lat * degree)
    this.center = 0.5 + view.lon / 360
  }

  locate(x: number, y: number, z: number) {
    const east = this.center + Math.atan2(x, z * this.cos - y * this.sin) / tau
    this.u = east - Math.floor(east)
    this.v = 0.5 - Math.asin(Math.max(-1, Math.min(1, y * this.cos + z * this.sin))) / Math.PI
  }
}

export function pickRegion(map: SurfaceMap, view: View, u: number, v: number): number {
  if (!(u >= 0 && v >= 0 && u <= 1 && v <= 1)) return -1
  if (!view.flat) {
    const globe = new Globe(view)
    const x = (2 * u - 1) / globe.radius
    const y = (0.5 - v) / globe.radius
    const depth = 1 - x * x - y * y
    if (depth < 0) return -1
    globe.locate(x, y, Math.sqrt(depth))
    u = globe.u
    v = globe.v
  }
  const col = Math.min(map.width - 1, Math.floor(u * map.width))
  const row = Math.min(map.height - 1, Math.floor(v * map.height))
  return row * map.width + col
}

// Keep one sky and one reusable pixel buffer per visible instrument.
interface Raster {
  context: CanvasRenderingContext2D
  image: ImageData
  sky?: HTMLCanvasElement
  seed?: number
}
const rasters = new WeakMap<HTMLCanvasElement, Raster>()
function raster(canvas: HTMLCanvasElement, w: number, h: number) {
  let r = rasters.get(canvas)
  if (!r) {
    const context = document.createElement('canvas').getContext('2d')!
    r = { context, image: context.createImageData(w, h) }
    rasters.set(canvas, r)
  }
  if (r.image.width !== w || r.image.height !== h) r.image = r.context.createImageData(w, h)
  const tile = r.context.canvas
  if (tile.width !== w) tile.width = w
  if (tile.height !== h) tile.height = h
  return r
}

// Thin fronts follow the rain field and drift with the campaign clock. Keep
// them on the natural globe only so the atlas always reveals the terrain.
const fronts = new WeakMap<SurfaceMap, Uint8Array>()
function cloudCover(map: SurfaceMap) {
  const { cells, width, height, env } = map
  const saved = fronts.get(map)
  if (saved) return saved
  const mask = new Uint8Array(cells.length)
  // Warp a spherical field with zonal wind. Rainfall determines the local
  // opacity, while slower high-latitude air stretches the fronts into arcs.
  const noise = lattice(env.seed ^ 0x1c02e5)
  const phase = (env.turn % 120) * 3 * degree
  for (let row = 0; row < height; row++) {
    const lat = Math.PI * ((row + 0.5) / height - 0.5)
    const y = Math.sin(lat)
    const span = Math.cos(lat)
    const wind = 0.22 * Math.sin(8 * lat + phase) + phase
    for (let col = 0; col < width; col++) {
      const i = row * width + col
      const rain = cells[i]!.rain
      if (!rain) continue
      const lon = (tau * (col + 0.5)) / width + wind
      const x = span * Math.cos(lon),
        z = span * Math.sin(lon)
      const swirl = 0.16 * noise(x, y, z, 6, 426) + 0.04 * noise(x, y, z, 19, 242)
      const u = x + swirl,
        v = y * 1.8 - swirl,
        w = z - swirl
      const front =
        noise(u, v, w, 7, 715) +
        0.53 * noise(u, v, w, 17, 82) +
        0.3 * noise(u, v, w, 38, 657) +
        0.19 * noise(u, v, w, 74, 113)
      mask[i] = 205 * Math.sqrt(clamp(rain / 135)) * clamp(1.35 * front - 0.08)
    }
  }
  fronts.set(map, mask)
  return mask
}

function globeFrame(
  c: CanvasRenderingContext2D,
  map: SurfaceMap,
  rgba: Uint8ClampedArray,
  globe: Globe,
  layer: Layer,
) {
  const { width: w, height: h } = c.canvas
  const { width, height, env } = map
  // Bound software rendering work at high zoom and on high density displays.
  const rows = Math.min(360, h)
  const radius = globe.radius * rows
  const cols = Math.min(rows * 2, 2 * Math.ceil(radius + 1))
  const r = raster(c.canvas, cols, rows)
  if (!r.sky || r.seed !== env.seed) {
    r.sky = createSky(env.seed, 240)
    r.seed = env.seed
  }
  c.drawImage(r.sky, 0, 0, w, h)
  c.fillStyle = '#02091c55'
  c.fillRect(0, 0, w, h)

  const surface = layer === 'Surface'
  const clouds = surface && env.water && env.pressure ? cloudCover(map) : undefined
  const air = Math.min(1.25, Math.sqrt(env.pressure / 100))
  const built = surface && (env.climate === 'Machine' || env.climate === 'Ecumenopolis')
  const warm =
    env.climate === 'Tomb' ||
    env.climate === 'Ecumenopolis' ||
    env.climate === 'Gas giant' ||
    env.climate === 'Volcanic' ||
    env.climate === 'Desert'
  const red = warm ? 250 : 91
  const green = env.climate === 'Toxic' ? 233 : 180
  const blue = warm ? 106 : 255
  // Slightly offset the outer halo toward the light. Airless moons have no halo.
  if (air > 0) {
    const size = globe.radius * h
    const halo = c.createRadialGradient(
      w / 2,
      h / 2,
      size * 0.99,
      w / 2 - size * 0.06,
      h / 2 - size * 0.03,
      size * 1.16,
    )
    const color = 'rgba(' + red + ',' + green + ',' + blue + ','
    halo.addColorStop(0, color + 0.68 * air + ')')
    halo.addColorStop(0.14, color + 0.18 * air + ')')
    halo.addColorStop(1, color + '0)')
    c.fillStyle = halo
    c.fillRect(0, 0, w, h)
  }

  const out = r.image.data
  const sx = -0.64
  const sy = 0.34 + Math.sin(env.season * degree) * 0.19
  const sz = Math.sqrt(1 - sx * sx - sy * sy)
  for (let row = 0; row < rows; row++) {
    const y = (rows / 2 - row - 0.5) / radius
    for (let col = 0; col < cols; col++) {
      const x = (col + 0.5 - cols / 2) / radius
      const depth = 1 - x * x - y * y
      const offset = (row * cols + col) * 4
      if (depth < -1 / radius) {
        out[offset + 3] = 0
        continue
      }
      const z = Math.sqrt(Math.max(0, depth))
      globe.locate(x, y, z)

      // Bilinear texel centers, wrapping longitude across the date line.
      const u = globe.u * width - 0.5
      const v = Math.max(0, Math.min(height - 1, globe.v * height - 0.5))
      const left = Math.floor(u)
      const top = Math.floor(v)
      const tx = u - left
      const ty = v - top
      const west = left < 0 ? width - 1 : left
      const a = 4 * (top * width + west)
      const b = west === width - 1 ? 4 * top * width : a + 4
      const step = top < height - 1 ? width * 4 : 0

      // Keep analytical colors faithful to their legends. The natural image
      // gets diffuse illumination, a cool shadow and a narrow ocean reflection.
      const dot = sx * x + sy * y + sz * z
      const day = Math.sqrt(Math.max(0, dot + 0.045))
      const illuminated = built && luminous(map.cells[Math.round(v) * width + (Math.round(u) % width)]!)
      const light = surface ? Math.max(illuminated ? 0.94 : 0, 0.145 + 0.95 * day) : 1
      const limb = 1 - z
      const rim = surface ? air * (0.025 + 0.77 * limb * limb * limb) * (0.22 + day) : 0
      const cloud = clouds
        ? ((clouds[a / 4]! * (1 - tx) + clouds[b / 4]! * tx) * (1 - ty) +
            (clouds[(a + step) / 4]! * (1 - tx) + clouds[(b + step) / 4]! * tx) * ty) /
          255
        : 0
      const reflection = 2 * dot * z - sz
      let glint = 0
      if (surface && reflection > 0.78) {
        const cell = map.cells[Math.round(v) * width + (Math.round(u) % width)]!
        if (cell.ocean && !cell.ice) glint = 142 * reflection ** 42 * (1 - cloud)
      }
      for (let k = 0; k < 3; k++) {
        const above = rgba[a + k]! * (1 - tx) + rgba[b + k]! * tx
        const below = rgba[a + step + k]! * (1 - tx) + rgba[b + step + k]! * tx
        const base = ((above * (1 - ty) + below * ty) * (1 - cloud) + 248 * cloud) * light
        const haze = k === 0 ? red : k === 1 ? green : blue
        const shadow = surface ? (1 - day) * k * 5 : 0
        out[offset + k] = base * (1 - rim * 0.6) + haze * rim + glint + shadow
      }
      out[offset + 3] = 255 * clamp(0.5 + depth * radius * 0.5)
    }
  }
  r.context.putImageData(r.image, 0, 0)
  const span = (cols * w) / (2 * rows)
  c.drawImage(r.context.canvas, (w - span) / 2, 0, span, h)
}

function probe(c: CanvasRenderingContext2D, map: SurfaceMap, globe: Globe | undefined, index: number) {
  const { width: w, height: h } = c.canvas
  const u = ((index % map.width) + 0.5) / map.width
  const v = (Math.floor(index / map.width) + 0.5) / map.height
  let x = u * w
  let y = v * h
  if (globe) {
    const lat = (0.5 - v) * Math.PI
    const lon = (u - globe.center) * tau
    const north = Math.sin(lat)
    const front = Math.cos(lat) * Math.cos(lon)
    if (front * globe.cos + north * globe.sin < 0) return
    x = w * (0.5 + 0.5 * globe.radius * Math.cos(lat) * Math.sin(lon))
    y = h * (0.5 - globe.radius * (north * globe.cos - front * globe.sin))
  }
  const unit = Math.max(1, w / Math.max(300, Math.min(560, c.canvas.clientWidth || w)))
  c.translate(x, y)
  c.scale(unit, unit)
  c.beginPath()
  c.arc(0, 0, 6, 0, tau)
  for (let i = 0; i < 4; i++) {
    c.moveTo(4, 0)
    c.lineTo(10, 0)
    c.rotate(Math.PI / 2)
  }
  c.lineWidth = 3.5
  c.strokeStyle = '#081225'
  c.stroke()
  c.lineWidth = 1.6
  c.strokeStyle = '#fff8c1'
  c.stroke()
}

export function drawSurface(
  canvas: HTMLCanvasElement,
  map: SurfaceMap,
  rgba: Uint8ClampedArray,
  view: View,
  layer: Layer,
  selected: number,
): void {
  const c = canvas.getContext('2d')
  if (!c || !canvas.width || !canvas.height) return
  const globe = view.flat ? undefined : new Globe(view)
  c.save()
  c.resetTransform()
  if (globe) {
    globeFrame(c, map, rgba, globe, layer)
  } else {
    const r = raster(canvas, map.width, map.height)
    r.image.data.set(rgba)
    r.context.putImageData(r.image, 0, 0)
    c.drawImage(r.context.canvas, 0, 0, canvas.width, canvas.height)
  }
  if (selected >= 0 && selected < map.width * map.height) probe(c, map, globe, selected)
  c.restore()
}

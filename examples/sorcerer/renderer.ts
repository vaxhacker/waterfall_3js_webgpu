import { feature, glow, masonry, monster, staff, surface } from '@sorcerersimulator/sdk/art'
import { at } from '@sorcerersimulator/sdk/rules'
import {
  eye,
  projection,
  layout,
  trace,
  wall,
  type Layout,
  type Lens,
  type Camera,
} from '@sorcerersimulator/sdk/projection'
import { createGPU, type DungeonGPU } from '@sorcerersimulator/sdk/gpu'
import type { Book } from '@sorcerersimulator/sdk/project'
import type { Tile } from '@sorcerersimulator/sdk/world'

/** Carve each bay only once, in the stone atlas shared by both renderers. */
function arcade() {
  const g = surface(),
    block = g.createImageData(128, 128)
  block.data.set(masonry(56))
  g.putImageData(block, 0, 0)
  g.beginPath()
  g.moveTo(7, 107)
  g.lineTo(7, 51)
  g.quadraticCurveTo(12, 22, 64, 7)
  g.quadraticCurveTo(116, 22, 121, 51)
  g.lineTo(121, 107)
  for (const [width, color] of [
    [24, '#0c0e1b74'],
    [17, '#141425'],
    [13, '#a67a43'],
    [11, '#443741'],
    [8, '#8c8787'],
    [5, '#434159'],
    [1, '#ecc37c'],
  ] as const) {
    g.lineWidth = width
    g.strokeStyle = color
    g.stroke()
  }
  for (const x of [0, 112]) {
    for (const y of [46, 98]) {
      g.fillStyle = '#171424'
      g.fillRect(x, y, 16, 10)
      g.fillStyle = '#7a5337'
      g.fillRect(x, y + 2, 16, 5)
      g.fillStyle = '#efc987'
      g.fillRect(x, y + 1, 16, 1)
      g.fillRect(x + 3, y + 5, 10, 1)
    }
  }
  function keystone() {
    g.save()
    g.translate(64, 14)
    g.scale(0.67, 1)
    g.rotate(Math.PI / 4)
    for (const [radius, color] of [
      [10, '#161625'],
      [9, '#c9914c'],
      [7, '#422931'],
      [5, '#52bcb7'],
      [2, '#fff4bf'],
    ] as const) {
      g.fillStyle = color
      g.fillRect(-radius, -radius, radius * 2, radius * 2)
    }
    g.restore()
  }
  keystone()
  const stone = g.getImageData(0, 0, 128, 128).data
  g.globalCompositeOperation = 'destination-out'
  g.beginPath()
  g.moveTo(14, 56)
  g.quadraticCurveTo(18, 28, 64, 16)
  g.quadraticCurveTo(110, 28, 114, 56)
  g.fill()
  g.globalCompositeOperation = 'source-over'
  keystone()
  return { stone, arch: g.getImageData(0, 0, 128, 56).data }
}

/** Span a passage only where its two supporting walls open out into a wider room. */
function vaults(g: CanvasRenderingContext2D, l: Layout, c: Lens, depths: number[], arch: Uint8ClampedArray) {
  const spans = []
  for (let y = 1; y < l.height - 1; y++) {
    for (let x = 1; x < l.width - 1; x++) {
      if (wall(l, x, y)) continue
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        if (wall(l, x + dy, y + dx) !== 1 || wall(l, x - dy, y - dx) !== 1) continue
        const a = x + dx,
          b = y + dy
        if (wall(l, a, b) || (wall(l, a + dy, b + dx) && wall(l, a - dy, b - dx))) continue
        const u = x + 0.5 + dx * 0.5 - c.x,
          v = y + 0.5 + dy * 0.5 - c.y,
          z = u * c.dx + v * c.dy
        const lateral = Math.abs(v * c.dx - u * c.dy)
        if (z > -0.5 && z < 12 && lateral < 0.5 + ((z + 0.5) * c.width) / (2 * c.focal))
          spans.push({ u, v, z, vertical: dx !== 0 })
      }
    }
  }
  if (g.canvas.width !== c.width) g.canvas.width = c.width
  if (g.canvas.height !== Math.ceil(c.horizon)) g.canvas.height = Math.ceil(c.horizon)
  if (!spans.length) {
    g.clearRect(0, 0, c.width, g.canvas.height)
    return
  }
  const frame = g.createImageData(c.width, g.canvas.height)
  for (const plane of spans.sort((a, b) => b.z - a.z)) {
    for (let x = 0; x < c.width; x++) {
      const side = (x + 0.5 - c.width / 2) / c.focal,
        rx = c.dx - side * c.dy,
        ry = c.dy + side * c.dx,
        t = plane.vertical ? plane.u / rx : plane.v / ry
      if (!(t > 0 && t < depths[x]!)) continue
      const across = plane.vertical ? t * ry - plane.v : t * rx - plane.u
      if (Math.abs(across) >= 0.5) continue
      const scale = c.focal / t,
        top = c.horizon - 0.72 * scale,
        row = (1.26 * scale) / 128,
        col = Math.floor((0.5 + across) * 128),
        exposure = (1.45 * l.light) / (1 + 0.24 * t)
      for (let y = Math.max(0, Math.ceil(top - 0.5)); y + 0.5 < top + row * 56; y++) {
        const j = (Math.floor((y + 0.5 - top) / row) * 128 + col) * 4,
          i = (y * c.width + x) * 4
        if (!arch[j + 3]) continue
        for (let k = 0; k < 3; k++) {
          frame.data[i + k] = arch[j + k]! * exposure * (l.tint[k]! + 0.28 * l.fire[k]!)
        }
        frame.data[i + 3] = 255
      }
    }
  }
  g.putImageData(frame, 0, 0)
}

function software(g: CanvasRenderingContext2D, l: Layout, c: Lens, maps: Uint8ClampedArray[]) {
  const { width: w, height: h } = c,
    frame = g.createImageData(w, h),
    dst = frame.data,
    depths: number[] = []
  for (let x = 0; x < w; x++) {
    const ray = trace(l, c, x),
      bay = Math.floor(ray.side ? c.x + ray.t * ray.rx : c.y + ray.t * ray.ry),
      sconce = ray.k === 1 && bay % 3 === 0
    depths.push(ray.t)
    for (let y = 0; y < h; y++) {
      const slope = (y + 0.5 - c.horizon) / c.focal,
        sky = slope < 0,
        t = (sky ? -0.72 : 0.54) / slope
      let u = ray.u,
        v = (0.72 + slope * ray.t) / 1.26,
        layer = ray.k === 1 ? 0 : ray.k,
        shade = ray.side ? 1.12 : 0.88,
        lamp = 0
      if (t < ray.t) {
        u = c.x + ray.rx * t
        v = c.y + ray.ry * t
        layer = 1
        shade = sky ? 0.42 : 0.96
        const col = Math.floor(u),
          row = Math.floor(v),
          dx = u - col - 0.5,
          dy = v - row - 0.5,
          ex = 0.5 - Math.abs(dx),
          ey = 0.5 - Math.abs(dy),
          wx = wall(l, col + Math.sign(dx), row),
          wy = wall(l, col, row + Math.sign(dy))
        shade *= 0.54 + 0.46 * Math.min(1, 7 * Math.min(wx ? ex : 1, wy ? ey : 1))
        if (row % 3 === 0 && wx === 1) lamp += (1 - 2 * ex) / (1 + 8 * (ex * ex + dy * dy))
        if (col % 3 === 0 && wy === 1) lamp += (1 - 2 * ey) / (1 + 8 * (ey * ey + dx * dx))
        lamp *= sky ? 0.4 : 0.92
      } else {
        const du = u - 0.5,
          dv = (v - 0.39) * 1.26
        lamp = (sconce ? 1.55 : 0.24) / (1 + 13 * (du * du + dv * dv))
        shade *= 0.48 + 0.52 * Math.min(1, 6 * Math.min(v, 1 - v))
      }
      const source = maps[layer]!,
        j = (((v * 128) & 127) * 128 + ((u * 128) & 127)) * 4
      const dist = Math.min(ray.t, t),
        a = 1 / (1 + dist * 0.19 + dist * dist * 0.042)
      const mist = (1 - a) * (18 + 34 / (1 + 20 * slope * slope))
      for (let k = 0; k < 3; k++) {
        const lit = l.tint[k]! * (0.92 + dist * 0.14) + l.fire[k]! * (lamp + 0.26 / (1 + dist))
        dst[4 * (y * w + x) + k] = (source[j + k]! * shade * lit * 1.47 * a + mist * l.tint[k]!) * l.light
      }
      dst[4 * (y * w + x) + 3] = 255
    }
  }
  g.putImageData(frame, 0, 0)
  return depths
}

function torch(g: CanvasRenderingContext2D, x: number, y: number, size: number, time: number, fire: string) {
  g.save()
  g.translate(x, y)
  g.scale(size / 64, size / 64)
  const pulse = 1 + 0.045 * Math.sin(time * 11) + 0.04 * Math.sin(time * 7)
  g.globalAlpha = 0.55
  glow(g, 0, -11, 74 * pulse, fire)
  g.globalAlpha = 1
  // The brass cradle stands proud of a kite-shaped iron backplate.
  g.beginPath()
  g.moveTo(-8, 6)
  g.lineTo(8, 6)
  g.lineTo(10, 22)
  g.lineTo(0, 39)
  g.lineTo(-10, 22)
  g.closePath()
  g.fillStyle = '#18131e'
  g.fill()
  g.strokeStyle = '#a86a43'
  g.lineWidth = 1.5
  g.stroke()
  g.fillStyle = '#6a3b30'
  g.fillRect(-3, 10, 6, 18)
  g.fillStyle = '#ffe4a3'
  g.fillRect(-2, 11, 1, 14)
  for (let i = 0; i < 3; i++) {
    const radius = 13 - 3 * i
    g.fillStyle = '#271621'
    g.fillRect(-radius, 4 * i, radius * 2, 5)
    g.fillStyle = '#b5763b'
    g.fillRect(1 - radius, 4 * i, radius * 2 - 2, 3)
    g.fillStyle = '#fff1b7'
    g.fillRect(1 - radius, 4 * i, radius * 2 - 2, 1)
  }
  g.fillStyle = fire
  g.fillRect(-2, 25, 4, 5)
  g.fillStyle = '#fffce0'
  g.fillRect(-1, 25, 2, 2)
  for (let i = 0; i < 5; i++) {
    const h = (26 - i * 2) * pulse + 4 * Math.sin(time * 8 + i * 9)
    g.fillStyle = i === 4 ? '#fffde4' : i % 2 ? '#fff9e282' : fire
    g.beginPath()
    g.moveTo(-9 + i * 2, 0)
    g.lineTo(-10 + i * 2, -12)
    g.lineTo(-5 + i, -9)
    g.lineTo(4 * Math.sin(time * 7 + i), -h)
    g.lineTo(10 - i * 2, -12)
    g.lineTo(9 - i * 2, 0)
    g.fill()
  }
  for (let i = 0; i < 11; i++) {
    const a = (i * 13 + time * 23) % 42
    g.fillStyle = i % 2 ? '#fff1ab' : fire
    g.fillRect(Math.sin(i * 90 + a * 0.12) * (a * 0.25 + 3), -14 - a, 1.4, 2)
  }
  g.restore()
}

/** The GPU casts the hall. The transparent pass projects animated, wall-clipped sprites. */
export class Renderer {
  private bay = arcade()
  private arches = surface()
  private depths: number[] = []
  private maps = [
    this.bay.stone,
    masonry(77, true),
    ...(['door', 'lock'] as const).map(
      k => feature(k, '#ff8844').getContext('2d')!.getImageData(0, 0, 128, 128).data,
    ),
  ]
  private sprites = new Map<string, HTMLCanvasElement>()
  private gpu: DungeonGPU | undefined
  private closed = false
  private before: Camera | undefined
  private when = 0
  private doc: Book | undefined
  private scene: Layout | undefined
  private lastView = ''
  private impact = 0
  constructor(
    private base: HTMLCanvasElement,
    private overlay: HTMLCanvasElement,
    private status: (mode: string, detail: string) => void,
  ) {
    const canvas = document.createElement('canvas')
    void createGPU(canvas, this.maps, msg => this.fallback(msg))
      .then(gpu => {
        if (this.closed) {
          gpu.destroy()
          return
        }
        this.gpu = gpu
        this.base.replaceWith(canvas)
        this.base = canvas
        this.status('WebGPU', '')
      })
      .catch(e => this.fallback(String(e)))
  }
  private fallback(message: string) {
    if (this.closed) return
    if (this.gpu) {
      this.gpu.destroy()
      this.gpu = undefined
      const canvas = document.createElement('canvas')
      this.base.replaceWith(canvas)
      this.base = canvas
    }
    this.lastView = ''
    this.status('Canvas', message)
  }
  destroy() {
    this.closed = true
    this.gpu?.destroy()
    this.sprites.clear()
  }
  private sprite(key: string, draw: () => HTMLCanvasElement) {
    if (!this.sprites.has(key)) {
      if (this.sprites.size > 96) this.sprites.clear()
      this.sprites.set(key, draw())
    }
    return this.sprites.get(key)!
  }
  draw(b: Book, time: number, reduced = false) {
    const { world: w, run: r } = b,
      f = w.floors[r.z]!,
      cam = eye(w, r)
    if (b !== this.doc) {
      const prev = this.doc
      this.before = prev && prev.world === w && r.z === prev.run.z ? eye(w, prev.run) : undefined
      if (
        prev &&
        prev.run.turn !== r.turn &&
        prev.run.log[0] !== r.log[0] &&
        /hits|falls|heals/.test(r.log[0]!)
      )
        this.impact = time
      this.when = time
      this.doc = b
      this.scene = layout(w, r)
      this.lastView = ''
    }
    const from = this.before
    if (from && !reduced && w.stride && Math.hypot(from.x - cam.x, from.y - cam.y) < 1.1) {
      const t = Math.min(1, (time - this.when) / (w.stride * 3)),
        k = 1 - t * t * (3 - 2 * t)
      cam.x += (from.x - cam.x) * k
      cam.y += (from.y - cam.y) * k
      const a = from.angle - cam.angle
      cam.angle += Math.atan2(Math.sin(a), Math.cos(a)) * k
    }
    const l = this.scene!,
      aspect = this.overlay.clientWidth / Math.max(1, this.overlay.clientHeight)
    const width = Math.max(1, Math.round(Math.min(this.gpu ? 800 : 512, aspect * (this.gpu ? 640 : 400))))
    const height = Math.max(1, Math.round(width / Math.max(0.1, aspect)))
    const c = projection(cam, width, height)
    for (const canvas of [this.base, this.overlay]) {
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== height) canvas.height = height
    }
    const seconds = reduced ? 0 : time / 1000
    if (this.gpu) {
      try {
        this.gpu.draw(l, c, seconds)
      } catch (e) {
        this.fallback(String(e))
        return
      }
    }
    const view = [width, height, cam.x, cam.y, cam.angle].join()
    if (this.lastView !== view) {
      this.depths = this.gpu
        ? Array.from({ length: width }, (_, i) => trace(l, c, i).t)
        : software(this.base.getContext('2d')!, l, c, this.maps)
      vaults(this.arches, l, c, this.depths, this.bay.arch)
      this.lastView = view
    }
    const g = this.overlay.getContext('2d')!
    g.clearRect(0, 0, width, height)
    g.imageSmoothingEnabled = false
    g.drawImage(this.arches.canvas, 0, 0)
    const depths = this.depths
    const queue: { z: number; paint: () => void }[] = []
    const project = (x: number, y: number) => {
      const a = x - c.x,
        b = y - c.y,
        z = c.dx * a + c.dy * b
      return { z, s: c.focal / z, u: width / 2 + ((b * c.dx - a * c.dy) * c.focal) / z }
    }
    for (let i = 0; i < f.cells.length; i++) {
      const x = (i % f.width) + 0.5,
        y = Math.floor(i / f.width) + 0.5
      if (Math.abs(x - c.x) + Math.abs(y - c.y) > 12) continue
      if (l.grid[i] === 1) {
        for (const [a, h] of [
          [0.51, 0],
          [-0.51, 0],
          [0, 0.51],
          [0, -0.51],
        ] as const) {
          if (Math.floor(a ? y : x) % 3 !== 0 || wall(l, Math.floor(x + a), Math.floor(y + h))) continue
          if ((c.x - x) * a + (c.y - y) * h <= 0.26) continue
          const { z, s, u } = project(x + a, y + h)
          if (z < 0.42 || u < 0 || u >= width || depths[Math.floor(u)]! < z - 0.03) continue
          queue.push({ z, paint: () => torch(g, u, c.horizon - 0.09 * s, s * 0.23, seconds + i, w.torch) })
        }
        continue
      }
      let { kind, ref } = at(w, r, i)
      if (kind === 'floor' && r.ground.some(v => v.z === r.z && v.p === i)) kind = 'cache'
      if (kind === 'floor' && r.outposts[r.z]![i]) kind = 'market'
      if (['floor', 'wall', 'door', 'lock'].includes(kind)) continue
      const { z, s, u } = project(x, y)
      if (z < 0.32 || u < -s || u > width + s) continue
      const enemy = kind === 'enemy' ? w.enemies[ref] : undefined
      const key = enemy ? JSON.stringify(enemy) : kind + w.torch
      const art = this.sprite(key, () => (enemy ? monster(enemy) : feature(kind as Tile, w.torch)))
      const size = s * (enemy ? 1.02 : kind === 'trap' ? 0.65 : kind === 'key' ? 0.47 : 0.86)
      queue.push({
        z,
        paint: () => {
          const floor = c.horizon + 0.54 * s,
            top = floor - size + (enemy ? Math.sin(seconds * 2 + i) * s * 0.018 : 0)
          g.save()
          g.beginPath()
          let begin = -1
          for (
            let j = Math.max(0, Math.floor(u - size * 0.7));
            j <= Math.min(width, Math.ceil(u + size * 0.7) + 1);
            j++
          ) {
            const visible = j < width && depths[j]! > z
            if (visible && begin < 0) begin = j
            if (!visible && begin >= 0) {
              g.rect(begin, 0, j - begin, height)
              begin = -1
            }
          }
          if (begin >= 0) g.rect(begin, 0, u + size * 0.7 - begin, height)
          g.clip()
          g.fillStyle = '#030511af'
          g.beginPath()
          g.ellipse(u, floor, size * 0.41, size * 0.055, 0, 0, Math.PI * 2)
          g.fill()
          if (kind === 'event') {
            // Flatten the encounter seal into the flagstones so creatures beyond it stay visible.
            g.translate(u, floor)
            g.scale(size * 0.4, size * 0.4 * Math.min(0.5, 0.54 / z))
            glow(g, 0, 0, 1.22, w.torch)
            g.strokeStyle = '#ffe0a1'
            g.lineWidth = 0.022
            for (const radius of [1, 0.87, 0.35]) {
              g.beginPath()
              g.arc(0, 0, radius, 0, Math.PI * 2)
              g.stroke()
            }
            g.rotate(seconds * 0.22)
            for (let n = 0; n < 8; n++) {
              g.rotate(Math.PI / 4)
              g.beginPath()
              g.moveTo(-0.28, 0.24)
              g.lineTo(0, 0.87)
              g.lineTo(0.28, 0.24)
              g.stroke()
              g.fillStyle = '#ffefc5'
              g.fillRect(-0.026, 0.92, 0.052, 0.052)
            }
            g.restore()
            return
          }
          if (enemy) {
            // Short, broken reflections in the polished floor, inside the same wall clip.
            if (floor < height && size > 40) {
              const strip = size * Math.min(0.03, 0.09 / z)
              g.save()
              g.translate(u, floor)
              g.scale(1, -1)
              for (let band = 0; band < 7; band++) {
                const drift = 0.016 * size * Math.sin(seconds * 1.6 + band * 8.1)
                g.globalAlpha = 0.24 - band * 0.035
                g.drawImage(
                  art,
                  0,
                  112 - band * 16,
                  128,
                  16,
                  drift - size / 2,
                  -(band + 1) * strip,
                  size,
                  strip,
                )
              }
              g.restore()
            }
            g.globalAlpha = 0.45
            glow(g, u, floor - size * 0.1, size * 0.42, enemy.color)
            g.globalAlpha = 1
          }
          g.globalAlpha = Math.min(1, 4 / z)
          g.drawImage(art, Math.round(u - size / 2), Math.round(top), size, size)
          g.restore()
        },
      })
    }
    queue
      .sort((a, b) => b.z - a.z)
      .forEach(v => {
        v.paint()
      })
    for (let n = 0; n < 44; n++) {
      g.fillStyle = n % 2 ? '#fff4b781' : '#9afee886'
      const p = n * 89.78
      g.fillRect(
        (Math.sin(p) + 1) * width * 0.5 + Math.cos(seconds + p) * 6,
        (n * 73.3 + height - ((seconds * 7) % height)) % height,
        1,
        1,
      )
    }
    const color = w.spells[r.party[r.active]!.spell]!.color
    const wand = this.sprite('staff' + color, () => staff(color))
    const force = reduced || !this.impact ? 0 : Math.max(0, 1 - (time - this.impact) / 320)
    const h = Math.min(height * 0.63, width * 0.63)
    g.drawImage(
      wand,
      width * 0.83 - h * 0.36 - force * h * 0.22,
      height - h * 0.9 + Math.sin(seconds * 2) * h * 0.009 + force * h * 0.12,
      h,
      h,
    )
    if (force > 0) {
      g.globalAlpha = force
      glow(g, width / 2, c.horizon, width * 0.32, color)
      g.globalAlpha = 1
    }
  }
}

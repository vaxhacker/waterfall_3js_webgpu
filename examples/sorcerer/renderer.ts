import { feature, glow, masonry, monster, staff } from '@sorcerersimulator/sdk/art'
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

function software(g: CanvasRenderingContext2D, l: Layout, c: Lens, maps: Uint8ClampedArray[]) {
  const { width: w, height: h } = c,
    frame = g.createImageData(w, h),
    dst = frame.data
  for (let x = 0; x < w; x++) {
    const ray = trace(l, c, x)
    for (let y = 0; y < h; y++) {
      const slope = (y + 0.5 - c.horizon) / c.focal,
        sky = slope < 0,
        t = (sky ? -0.72 : 0.54) / slope
      let u = ray.u,
        v = (0.72 + slope * ray.t) / 1.26,
        layer = ray.k === 1 ? 0 : ray.k,
        shade = ray.side ? 1.1 : 0.88
      if (t < ray.t) {
        u = c.x + ray.rx * t
        v = c.y + ray.ry * t
        layer = sky ? 0 : 1
        shade = sky ? 0.36 : 0.87
      }
      const source = maps[layer]!,
        j = (((v * 128) & 127) * 128 + ((u * 128) & 127)) * 4
      const dist = Math.min(ray.t, t),
        a = 1 / (1 + dist * 0.19 + dist * dist * 0.042)
      const lamp = t < ray.t ? 0.12 : 1 / (1 + 14 * ((u - 0.5) ** 2 + (v - 0.43) ** 2))
      for (let k = 0; k < 3; k++) {
        const lit = l.tint[k]! * (0.92 + dist * 0.14) + l.fire[k]! * (lamp + 0.26 / (1 + dist))
        dst[4 * (y * w + x) + k] = source[j + k]! * shade * lit * 1.4 * l.light * a + (1 - a) * (12 + 10 * k)
      }
      dst[4 * (y * w + x) + 3] = 255
    }
  }
  g.putImageData(frame, 0, 0)
}

function torch(g: CanvasRenderingContext2D, x: number, y: number, size: number, time: number, fire: string) {
  g.save()
  g.translate(x, y)
  g.scale(size / 64, size / 64)
  const pulse = 1 + 0.06 * Math.sin(time * 11 + x)
  g.fillStyle = '#110f18'
  g.fillRect(-6, -4, 12, 41)
  g.fillStyle = '#7b452a'
  g.fillRect(-3, 4, 5, 28)
  for (let i = 0; i < 3; i++) {
    g.fillStyle = i === 1 ? '#d79553' : '#251724'
    g.fillRect(-10 + i, 4 * i, 20 - i * 2, 4)
  }
  g.globalCompositeOperation = 'lighter'
  glow(g, 0, -10, 65 * pulse, fire)
  g.globalCompositeOperation = 'source-over'
  for (let i = 0; i < 5; i++) {
    const h = (26 - i * 2) * pulse + 4 * Math.sin(time * 8 + i * 9)
    g.fillStyle = i < 2 ? fire : i < 4 ? '#ffcf54' : '#fffde4'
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
  private maps = [
    masonry(56),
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
  private lastSoftware = ''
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
    this.lastSoftware = ''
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
      this.lastSoftware = ''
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
    } else {
      const key = [width, height, cam.x, cam.y, cam.angle].join()
      if (this.lastSoftware !== key) {
        software(this.base.getContext('2d')!, l, c, this.maps)
        this.lastSoftware = key
      }
    }
    const g = this.overlay.getContext('2d')!
    g.clearRect(0, 0, width, height)
    g.imageSmoothingEnabled = false
    const depths = Array.from({ length: width }, (_, i) => trace(l, c, i).t)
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
          if (z < 0.55 || u < 0 || u >= width || depths[Math.floor(u)]! < z - 0.03) continue
          queue.push({ z, paint: () => torch(g, u, c.horizon - 0.09 * s, s * 0.23, seconds, w.torch) })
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
            g.globalAlpha = 0.45
            glow(g, u, floor - size * 0.1, size * 0.42, enemy?.color ?? w.torch)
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

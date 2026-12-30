import { brush, noise, type Surface } from '@waterfallsim/studio/ui/plate-brush'
import { dimensions, drawing, type Shape } from '@calastudio/sdk/art'
import { sourceCell, side, type Design } from '@calastudio/sdk/document'

const k = Math.PI / 2
export type Finish = 'ceramic' | 'flat'
export type Lift = Readonly<{ cell: number; angle: number; height: number }>

/** Painter caches belong to the caller. It never creates windows, starts a render
 * loop or reads the editor. Size the destination in physical pixels before drawing. */
export class TilePainter {
  private readonly paths = new Map<string, Path2D>()
  private texture: HTMLCanvasElement | undefined
  private stamp(mark: string) {
    let path = this.paths.get(mark)
    if (!path) {
      if (this.paths.size >= 240) this.paths.clear()
      path = new Path2D(mark)
      this.paths.set(mark, path)
    }
    return path
  }
  private grain() {
    if (this.texture) return this.texture
    const sheet = document.createElement('canvas')
    const n = 176
    sheet.width = sheet.height = n
    const c = sheet.getContext('2d')!
    const pixels = c.createImageData(n, n)
    const { rnd } = brush(c, 35764)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const value =
          8 * noise(x / 32, y / 30) + 6 * noise(x / 7, y / 7) + 8 * noise(x / 2, y / 2) + 19 * (rnd() - 0.5)
        const i = 4 * (y * n + x)
        pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = value > 0 ? 255 : 0
        pixels.data[i + 3] = Math.abs(value) * 1.45
      }
    c.putImageData(pixels, 0, 0)
    this.texture = sheet
    return sheet
  }
  /** Paint an upright 100-unit tile about the centre in the active coordinate system. */
  tile(c: Surface, design: Design, angle: number, finish: Finish = 'ceramic', seed = 23) {
    const { colors, grout } = design
    const glazed = finish === 'ceramic'
    const { lin, rad, rnd, rand, dot } = brush(c, seed * 9137 + 132)
    c.save()
    c.translate(50, 50)
    c.scale(1 - grout / 100, 1 - grout / 100)
    c.translate(-50, -50)
    c.beginPath()
    c.roundRect(0, 0, 100, 100, glazed ? 2.4 : 0)
    c.clip()
    c.fillStyle = colors.Field
    c.fillRect(0, 0, 100, 100)
    c.save()
    c.translate(50, 50)
    c.rotate(angle * k)
    c.translate(-50, -50)
    for (const { ink, width, d, round } of drawing(design)) {
      const path = this.stamp(d)
      if (width) {
        c.lineWidth = width
        c.lineCap = round ? 'round' : 'butt'
        c.lineJoin = round ? 'round' : 'miter'
        c.strokeStyle = colors[ink]
        c.stroke(path)
      } else {
        c.fillStyle = colors[ink]
        c.fill(path)
      }
    }
    c.restore()
    if (glazed) {
      // Light falls across the wall from the upper left. It stays there when a tile turns.
      c.save()
      c.translate(50, 50)
      c.rotate(Math.floor(rnd() * 4) * k)
      c.drawImage(this.grain(), -50, -50, 100, 100)
      c.restore()
      const bright = rand(-0.043, 0.056)
      c.fillStyle = bright > 0 ? `rgba(255,239,200,${bright})` : `rgba(32,20,4,${-bright})`
      c.fillRect(0, 0, 100, 100)
      c.fillStyle = lin(2, 0, 57, 114, '#f9fcff29', [0.25, '#ffffff04'], [0.57, '#fff0'], '#24171a11')
      c.fillRect(0, 0, 100, 100)
      c.fillStyle = rad(rand(8, 74), rand(8, 58), rand(12, 45), '#fffffd18', '#fffffd00')
      c.fillRect(0, 0, 100, 100)
      for (let i = 0; i < 12; i++)
        dot(rand(4, 96), rand(4, 96), rand(0.15, 0.64), i % 3 ? '#2b160b3a' : '#fff9d4ab')
      // Pooling glaze and a small fired lip at each edge.
      const stops = [
        '#100d1644',
        [0.013, '#fff8df9a'],
        [0.03, '#fff8df29'],
        [0.052, '#3a261902'],
        [0.935, '#30171d00'],
        [0.982, '#28101240'],
        '#210c1362',
      ] as const
      c.fillStyle = lin(0, 0, 100, 0, ...stops)
      c.fillRect(0, 0, 100, 100)
      c.fillStyle = lin(0, 0, 0, 100, ...stops)
      c.fillRect(0, 0, 100, 100)
    }
    c.restore()
  }

  paint(c: Surface, design: Design, shape: Shape = 'wall', finish: Finish = 'ceramic', lift?: Lift) {
    this.restore(c, design, shape, finish, undefined, lift?.cell)
    if (lift) this.raise(c, design, shape, finish, lift)
  }

  /** Update a subset of stationary tiles. Integer pixel sizes make the joins exact. */
  restore(
    c: Surface,
    design: Design,
    shape: Shape,
    finish: Finish,
    changed?: ReadonlySet<number>,
    skip?: number,
  ) {
    const [w, h] = dimensions(shape)
    const { width, height } = c.canvas
    c.save()
    c.setTransform(width / (w * 100), 0, 0, height / (h * 100), 0, 0)
    const ground = (x: number, y: number, width: number, height: number) => {
      c.fillStyle = design.grout ? design.colors.Grout : design.colors.Field
      c.fillRect(x, y, width, height)
      if (finish === 'ceramic') {
        c.fillStyle = '#301a1940'
        c.fillRect(x, y, width, height)
      }
    }
    if (!changed) ground(0, 0, w * 100, h * 100)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const cell = sourceCell(x, y)
        if (changed && !changed.has(cell)) continue
        if (changed) ground(x * 100, y * 100, 100, 100)
        if (skip === cell) continue
        c.save()
        c.translate(x * 100, y * 100)
        this.tile(c, design, design.turns[cell]!, finish, y * 13 + x)
        c.restore()
      }
    c.restore()
  }
  /** Draw the airborne tiles over an image with those positions left empty. */
  raise(c: Surface, design: Design, shape: Shape, finish: Finish, lift: Lift) {
    const [w, h] = dimensions(shape)
    c.save()
    c.setTransform(c.canvas.width / (w * 100), 0, 0, c.canvas.height / (h * 100), 0, 0)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const cell = sourceCell(x, y)
        if (lift.cell !== cell) continue
        c.save()
        // Clip in wall coordinates before rotating. Otherwise the corners
        // and shadow temporarily cover the pipes on four stationary tiles.
        c.beginPath()
        c.rect(x * 100, y * 100, 100, 100)
        c.clip()
        c.translate(50 + x * 100, 50 + y * 100)
        c.rotate(lift.angle * k)
        c.scale(1 + lift.height * 0.055, 1 + lift.height * 0.055)
        c.fillStyle = `rgba(22,14,20,${lift.height * 0.29})`
        c.fillRect(-47, -43, 100, 100)
        c.translate(-50, -50)
        this.tile(c, design, design.turns[cell]!, finish, y * 13 + x)
        c.restore()
      }
    c.restore()
  }
  clear() {
    this.texture = undefined
    this.paths.clear()
  }
}

/** One reusable raster per active sheet. An ordinary turn repaints only its six
 * positions. Keep a separate instance for each size or simultaneous animation. */
export class SheetImage {
  private readonly paint = new TilePainter()
  private canvas: HTMLCanvasElement | undefined
  private previous: Design | undefined
  private skip: number | undefined
  private finish: Finish | undefined
  private shape: Shape | undefined

  source(design: Design, size: number, shape: Shape = 'wall', finish: Finish = 'ceramic', skip?: number) {
    if (!Number.isSafeInteger(size) || size < 1 || size > 400)
      throw new RangeError('Use 1–400 pixels per square.')
    this.canvas ??= document.createElement('canvas')
    const image = this.canvas
    const [w, h] = dimensions(shape)
    const before = this.previous
    const same = image.width === size * w && image.height === size * h
    if (!same) {
      image.width = size * w
      image.height = size * h
    }
    const stable =
      before &&
      same &&
      this.finish === finish &&
      this.shape === shape &&
      Object.isFrozen(design) &&
      before.colors === design.colors &&
      before.strokes === design.strokes &&
      before.motif === design.motif &&
      before.grout === design.grout
    let changed: Set<number> | undefined
    if (stable) {
      changed = new Set()
      if (before.turns !== design.turns)
        for (let i = 0; i < side * side; i++) {
          if (before.turns[i] !== design.turns[i]) changed.add(i)
        }
      if (this.skip !== skip) {
        if (this.skip !== undefined) changed.add(this.skip)
        if (skip !== undefined) changed.add(skip)
      }
    }
    if (!changed || changed.size)
      this.paint.restore(image.getContext('2d')!, design, shape, finish, changed, skip)
    this.skip = skip
    this.previous = design
    this.shape = shape
    this.finish = finish
    return image
  }
  draw(
    c: Surface,
    design: Design,
    size: number,
    shape: Shape = 'wall',
    finish: Finish = 'ceramic',
    lift?: Lift,
  ) {
    const image = this.source(design, size, shape, finish, lift?.cell)
    c.save()
    c.resetTransform()
    c.drawImage(image, 0, 0, c.canvas.width, c.canvas.height)
    if (lift) this.paint.raise(c, design, shape, finish, lift)
    c.restore()
  }
  clear() {
    this.paint.clear()
    this.canvas = undefined
    this.previous = undefined
  }
}

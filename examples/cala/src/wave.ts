import type { FrameTime } from '@calastudio/sdk/clock'

/** Ripples in a shallow fixed grid. Step time is independent of browser
 * refresh rate. A damped wave stencil keeps the square CFL ratio below 1/2. */
export class Basin {
  readonly width: number
  readonly height: number
  private previous: Float32Array
  private values: Float32Array
  private next: Float32Array
  private time = 0
  private last = 0
  private drops = 0
  constructor(width = 176, height = 34) {
    if (
      !Number.isInteger(width) ||
      !Number.isInteger(height) ||
      width < 4 ||
      height < 4 ||
      width > 1024 ||
      height > 512
    )
      throw RangeError('Invalid basin size')
    this.width = width
    this.height = height
    this.previous = new Float32Array(width * height)
    this.values = new Float32Array(width * height)
    this.next = new Float32Array(width * height)
  }
  disturb(x: number, y: number, force: number) {
    if (![x, y, force].every(Number.isFinite) || x < 0 || x > 1 || y < 0 || y > 1 || Math.abs(force) > 24)
      throw RangeError('Invalid disturbance')
    const a = Math.round(x * (this.width - 3)) + 1,
      b = Math.round(y * (this.height - 3)) + 1
    this.values[b * this.width + a] = force
  }
  step() {
    const { values: v, previous: p, next: n, width: w, height: h } = this
    const c = 0.324
    for (let y = 1; y < h - 1; y++)
      for (let i = y * w + 1; i < (y + 1) * w - 1; i++) {
        n[i] =
          (0.988 * (v[i]! - p[i]!) +
            v[i]! +
            c * (v[i + 1]! + v[i - 1]! + v[i - w]! + v[i + w]! - 4 * v[i]!)) *
          0.993
      }
    this.previous = v
    this.values = n
    this.next = p
  }
  sample() {
    return this.values.slice()
  }
  /** Lighting along individual wave crests, painted over the actual reflection. */
  animate(ctx: CanvasRenderingContext2D, now: FrameTime, where: number, power: number) {
    const w = this.width,
      h = this.height
    this.time += Math.max(0, Math.min(0.1, now.seconds - this.last))
    this.last = now.seconds
    this.drops += power
    if (this.drops >= 1) {
      this.disturb(Math.max(0, Math.min(1, where)), 0.07, 6)
      this.drops %= 1
    }
    const dt = 1 / 48
    while (this.time >= dt) {
      this.time -= dt
      this.step()
    }
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    ctx.save()
    ctx.scale(ctx.canvas.width / w, ctx.canvas.height / h)
    const v = this.values
    for (let y = 1; y < h - 1; y++)
      for (let i = y * w + 1; i < (y + 1) * w - 1; i++) {
        const delta = v[i - w]! - v[i + w]!
        if (Math.abs(delta) < 0.048) continue
        ctx.globalAlpha = Math.min(0.57, Math.abs(delta) * 0.42)
        ctx.fillStyle = delta > 0 ? '#fff9cf' : '#005579'
        ctx.fillRect((i % w) - 0.83, y, 2.46, 0.58)
      }
    ctx.restore()
  }
}

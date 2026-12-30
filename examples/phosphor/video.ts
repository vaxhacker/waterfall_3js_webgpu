import { videoEffectUniforms, type VideoEffectValues } from '@waterfallsim/studio/scene/video-effects'
import { fractals, digital, analog, toaster, type Flow } from '@phosphor/sdk/programs'
import type { Scene } from '@phosphor/sdk/model'
import type { Motion } from '@phosphor/sdk/music'
import { OrbitPass } from '@phosphor/sdk/orbit-pass'
import { refract } from '@phosphor/sdk/fractal'
import { corrupt, receive } from '@phosphor/sdk/signal'

const limit = (v: number) => Math.max(0, Math.min(1, v))

// The archived presets frequently vary feedback over a mesh. Evaluate
// the angular and radial terms once per corner, then interpolate within
// each cell. Coordinates are in picture heights to keep circles round.
const columns = 48,
  rows = 36
const stride = 2 * (columns + 1)
function warp(mesh: Float32Array, w: number, h: number, flow: Flow, m: Motion, t: number, step: number) {
  const amp = flow.pull * step * (1 + m.zoom + 0.36 * m.ripple)
  const turn = flow.spin * step * (1 + m.spin + 0.6 * m.angle)
  const time = t * flow.speed
  let at = 0
  for (let j = 0; j <= rows; j++) {
    const y = j / rows - 0.5
    for (let i = 0; i <= columns; i++) {
      const x = ((i / columns - 0.5) * w) / h
      const r = Math.hypot(x, y)
      const phase = flow.petals * Math.atan2(y, x) + r * flow.rings + time
      const wave = Math.sin(phase)
      const radial = amp * wave
      const theta = turn * Math.cos(phase + r * 4)
      const dx = flow.cross * Math.sin(14 * y + time) * step
      const dy = flow.cross * Math.cos(14 * x - time) * step
      let du = radial * x - theta * y + dx,
        dv = radial * y + theta * x + dy
      if (flow.fall) {
        // Backtrace the preceding sheet. A fast middle and a quiet
        // shoulder make the return stretch as it leaves the crest.
        const depth = limit((y + 0.36) / 0.8)
        const weight = 1 / (1 + 6 * x * x)
        const speed = flow.fall * step * (0.0036 + depth * (0.005 + 0.019 * weight)) * (1 + 0.34 * m.size)
        dv -= Math.min(0.068, speed)
        du += speed * 0.16 * Math.cos(7 * x + time + depth * 3)
      }
      if (flow.whirl) {
        for (let k = 0; k < 3; k++) {
          const cx = 0.44 * Math.cos(time * (k + 1) * 0.61 + k * 2.1)
          const cy = 0.26 * Math.sin(time * (k + 1) * 0.42 + k * 2.1)
          const u = x - cx,
            v = y - cy
          const influence = limit(1 - 5.4 * (u * u + v * v))
          const pull = flow.whirl * influence ** 2 * step * (k === 1 ? -1 : 1) * (1 + m.spin)
          du -= v * pull
          dv += u * pull
        }
      }
      mesh[at++] = h * (du * (1 + m.reverse) - dv * m.swivel)
      mesh[at++] = h * (dv * (1 + m.reverse) + du * m.swivel)
    }
  }
}

const luminance = (data: Uint8ClampedArray | Float32Array, i: number) =>
  (data[i]! + 2 * data[i + 1]! + data[i + 2]!) / 1020

// Keep the feedback between frames in floating point. A value of 20
// multiplied by .98 rounds back to 20 in an eight-bit image, forever.
class ReturnFrames {
  past: Float32Array | undefined
  private spare: Float32Array | undefined
  next(length: number) {
    return this.spare ?? new Float32Array(length)
  }
  swap(fresh: Float32Array) {
    this.spare = this.past
    this.past = fresh
  }
  clear() {
    this.past = this.spare = undefined
  }
}

// TOASTER's mixer works in picture-height units. The brighter channel wins
// in the feedback loop, so an arbitrarily long show can't burn out to white.
function finish(
  source: ImageData,
  out: ImageData,
  previous: Float32Array | undefined,
  fresh: Float32Array | undefined,
  patch: VideoEffectValues,
  m: Motion,
  step: number,
  mesh?: Float32Array,
  dispersion = 0,
) {
  const { width: w, height: h, data: src } = source,
    dst = out.data,
    past = previous
  const u = videoEffectUniforms(
    {
      ...patch,
      vtZoom: patch.vtZoom * (1 + m.zoom),
      vtTurn: patch.vtTurn * (1 + m.spin),
      vtFeedback: Math.min(98, patch.vtFeedback * (1 + 0.06 * m.return)),
    },
    w / h,
    step,
  )
  const distance = dispersion * Math.min(3, step) * (1 + m.split + 0.55 * m.tint)
  const tile = u[0] ? Math.max(1, Math.round(h / u[0])) : 1
  const paint = u[1]!,
    keep = u[2]!,
    chroma = u[10]!
  const co = Math.cos(u[5]!) / u[4]!,
    si = Math.sin(u[5]!) / u[4]!
  const tint = Math.sin(u[6]!) / Math.sqrt(3),
    gray = (1 - Math.cos(u[6]!)) / 3
  const aa = 1 - 2 * gray,
    ab = gray - tint,
    ac = gray + tint
  let at = 0
  for (let y = 0; y < h; y++) {
    let bx = co * (-w / 2) + si * (y - h / 2) + w / 2,
      by = co * (y - h / 2) + (si * w) / 2 + h / 2
    const py = (y * rows) / h,
      my = Math.floor(py),
      fy = py - my
    const row = w * Math.min(h - 1, y - (y % tile) + (tile >> 1))
    for (let x = 0; x < w; x++, at += 4, bx += co, by -= si) {
      const sample = tile === 1 ? at : 4 * (row + Math.min(w - 1, x - (x % tile) + (tile >> 1)))
      const luma = 0.2126 * src[sample]! + 0.7152 * src[sample + 1]! + 0.0722 * src[sample + 2]!
      const gain = paint ? (Math.round((luma * paint) / 255) * 255) / (paint * Math.max(0.001, luma)) : 1
      let ox = bx,
        oy = by
      if (mesh) {
        const px = (x * columns) / w,
          mx = Math.floor(px),
          fx = px - mx
        const a = my * stride + mx * 2,
          b = a + stride
        const l = (1 - fx) * (1 - fy),
          r = fx * (1 - fy),
          l2 = (1 - fx) * fy,
          r2 = fx * fy
        ox += mesh[a]! * l + mesh[a + 2]! * r + mesh[b]! * l2 + mesh[b + 2]! * r2
        oy += mesh[a + 1]! * l + mesh[a + 3]! * r + mesh[b + 1]! * l2 + mesh[b + 3]! * r2
      }
      const inside = past && keep && ox >= 0 && ox < w && oy >= 0 && oy < h
      const ix = Math.floor(ox),
        iy = Math.floor(oy)
      const old = 4 * (ix + w * iy)
      // The previous picture supplies its own edge map. Send red and
      // blue along opposite normals and carry green along the tangent.
      let dx = 0,
        dy = 0
      if (inside && distance && ix > 0 && ix < w - 1 && iy > 0 && iy < h - 1) {
        dx = (luminance(past, old + 4) - luminance(past, old - 4)) * distance
        dy = (luminance(past, old + 4 * w) - luminance(past, old - 4 * w)) * distance
      }
      // Bilinear return samples move small positive and negative offsets
      // by equal amounts. Clamp each neighbour within its own scanline.
      let red = 0,
        green = 0,
        blue = 0
      if (inside) {
        for (let c = 0; c < 3; c++) {
          const x = Math.max(0, Math.min(w - 1, ox + (c === 0 ? dx : c === 1 ? -dy : -dx)))
          const y = Math.max(0, Math.min(h - 1, oy + (c === 0 ? dy : c === 1 ? dx : -dy)))
          const u = Math.floor(x),
            v = Math.floor(y),
            fx = x - u,
            fy = y - v
          const a = 4 * (u + w * v) + c,
            b = u + 1 < w ? a + 4 : a,
            below = v + 1 < h ? 4 * w : 0
          const light =
            (past[a]! * (1 - fx) + past[b]! * fx) * (1 - fy) +
            (past[a + below]! * (1 - fx) + past[b + below]! * fx) * fy
          if (c === 0) red = light
          else if (c === 1) green = light
          else blue = light
        }
      }
      for (let c = 0; c < 3; c++) {
        const newLight = (luma + chroma * (src[sample + c]! - luma)) * gain
        const echo =
          c === 0
            ? aa * red + ab * green + ac * blue
            : c === 1
              ? aa * green + ab * blue + ac * red
              : aa * blue + ab * red + ac * green
        const light = Math.min(255, Math.max(0, newLight, keep * echo))
        if (fresh) fresh[at + c] = light
        dst[at + c] = light
      }
      dst[at + 3] = 255
    }
  }
}

// Read the newly stored return without writing the display treatment
// back to it. This keeps a reflection from generating another reflection.
function display(input: ImageData, out: ImageData, flow: Flow, t: number, m: Motion) {
  const { width: w, height: h, data: src } = input
  const dst = out.data
  const sunX = Math.cos(t * 0.63 + m.angle),
    sunY = Math.sin(t * 0.63 + m.angle)
  for (let y = 0; y < h; y++) {
    const row = y * w
    for (let x = 0; x < w; x++) {
      const i = 4 * (row + x)
      if (flow.mirror) {
        const j = flow.mirror === 'vertical' ? 4 * ((h - y - 1) * w + x) : 4 * (row + w - 1 - x)
        for (let k = 0; k < 3; k++) dst[i + k] = src[i + k]! * 0.6 + src[j + k]! * 0.4
      } else if (flow.relief) {
        const l = 4 * (row + Math.max(0, x - 2)),
          r = 4 * (row + Math.min(w - 1, x + 2))
        const t = 4 * (Math.max(0, y - 2) * w + x),
          b = 4 * (Math.min(h - 1, y + 2) * w + x)
        const dx = luminance(src, r) - luminance(src, l)
        const dy = luminance(src, b) - luminance(src, t)
        const highlight = (dx * sunX + dy * sunY) * flow.relief
        const gain = 1 + 0.85 * highlight
        const shine = 255 * limit(1.9 * highlight) ** 3 * (1 + m.light)
        const u = Math.min(w - 1, Math.max(0, Math.round(x + dx * 6)))
        const v = Math.min(h - 1, Math.max(0, Math.round(y + dy * 6)))
        const j = 4 * (v * w + u)
        for (let k = 0; k < 3; k++) dst[i + k] = src[j + k]! * gain + shine
      }
      dst[i + 3] = 255
    }
  }
}

class Memory {
  private image?: ImageData | undefined
  read() {
    return this.image
  }
  write(source: ImageData) {
    this.image ??= new ImageData(source.width, source.height)
    this.image.data.set(source.data)
  }
  clear() {
    this.image = undefined
  }
}

/** All passes share one bounded readback. Memories are independent. A
 * bypassed insert is dry even if a model is peaking on every band. */
export class Video {
  resolution = ''
  private readonly orbitPass = new OrbitPass()
  private surface = document
    .createElement('canvas')
    .getContext('2d', { alpha: false, willReadFrequently: true })!
  // Bound the work of stacked CPU effects independently of stage pixels.
  private insertScale = 1
  private slow = 0
  private fast = 0
  private tuneInserts(ms: number, pixels: number) {
    this.slow = ms > 17 ? this.slow + 1 : 0
    this.fast = ms < 6 ? this.fast + 1 : 0
    if (this.slow >= 4 && pixels > 80000) {
      this.insertScale *= 0.75
      this.slow = 0
    } else if (this.fast >= 120 && this.insertScale < 1) {
      this.insertScale = Math.min(1, this.insertScale / 0.75)
      this.fast = 0
    }
  }
  private scratch?: ImageData
  private row = new Float32Array()
  private packets = new Memory()
  private broadcast = new Memory()
  private copies = new ReturnFrames()
  private mesh = new Float32Array(stride * (rows + 1))
  private previousField = new Float32Array(this.mesh.length)
  private transition: { from: Flow; age: number; inward: boolean } | undefined
  private before?: Scene
  rest() {
    this.orbitPass.rest()
  }
  clear() {
    this.orbitPass.clear()
    this.clearInserts()
  }
  private clearInserts() {
    this.packets.clear()
    this.broadcast.clear()
    this.copies.clear()
    this.transition = undefined
  }
  // Both fields keep evolving as a feathered ring crosses the mesh. The
  // single return follows their blended motion, even on a silent input.
  private blend(flow: Flow, w: number, h: number, m: Motion, t: number, step: number, dt: number) {
    const turn = this.transition
    warp(this.mesh, w, h, flow, m, t, flow.referenceHz === 30 ? step * 0.5 : step)
    if (!turn) return
    turn.age += dt
    if (turn.age >= 1.7) {
      this.transition = undefined
      return
    }
    warp(this.previousField, w, h, turn.from, m, t, turn.from.referenceHz === 30 ? step * 0.5 : step)
    const radius = Math.hypot(w, h) * 0.5
    const edge = (1.22 * turn.age) / 1.7
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= columns; i++) {
        const r = Math.hypot(w * (i / columns - 0.5), h * (j / rows - 0.5)) / radius
        const x = limit((edge - (turn.inward ? 1 - r : r)) / 0.22)
        const a = x * x * (3 - 2 * x)
        for (let k = 0; k < 2; k++) {
          const p = j * stride + i * 2 + k
          this.mesh[p] = this.mesh[p]! * a + this.previousField[p]! * (1 - a)
        }
      }
    }
  }
  draw(
    ctx: CanvasRenderingContext2D,
    s: Scene,
    m: Motion,
    t: number,
    dt: number,
    detail: number,
    stage = false,
  ) {
    const { canvas } = ctx
    const orbit = fractals[s.fractal]!.value
    const bash = digital[s.bash]!.value
    const rack = analog[s.rack]!.value
    const program = toaster[s.toaster]!
    const mixer = program.value
    const flow = 'flow' in program ? program.flow : undefined
    const before = this.before
    this.before = s
    if (
      !dt ||
      !before ||
      before.form !== s.form ||
      before.palette !== s.palette ||
      before.fractal !== s.fractal ||
      before.bash !== s.bash ||
      before.rack !== s.rack ||
      before.model !== s.model ||
      (!!before.strength && !s.strength)
    )
      this.clear()
    else if (before.toaster !== s.toaster) {
      const last = toaster[before.toaster]!
      if (flow && 'flow' in last && this.copies.past && before.send && s.send) {
        this.transition = { from: last.flow, age: 0, inward: s.toaster < before.toaster }
      } else this.clear()
    }
    if (!s.damage) this.packets.clear()
    if (!s.wet) this.broadcast.clear()
    if (!s.send) {
      this.copies.clear()
      this.transition = undefined
    }
    this.resolution = ''
    const orbitMix = limit(s.mix * 0.01 * (1 + m.orbit))
    let software = orbit && s.mix ? orbit : null
    if (!software) this.orbitPass.rest()
    if (stage && software && this.orbitPass.draw(ctx, software, s, m, t, orbitMix, dt)) {
      this.resolution = 'WebGL 2 · ' + canvas.width + ' × ' + canvas.height
      software = null
    } else this.orbitPass.clear()

    const surface = this.surface
    // A downstream wet insert samples the newly composited native frame.
    // Leave the dry portion and the fractal at full resolution.
    const uhd = Math.max(canvas.width, canvas.height) >= 3840 && detail === 1
    const inserts = Number(!!(bash && s.damage)) + Number(!!(rack && s.wet)) + Number(!!(mixer && s.send))
    if (
      !before ||
      before.rack !== s.rack ||
      before.toaster !== s.toaster ||
      before.bash !== s.bash ||
      !!before.damage !== !!s.damage ||
      !!before.wet !== !!s.wet ||
      !!before.send !== !!s.send ||
      !dt ||
      !inserts
    ) {
      this.slow = this.fast = 0
      this.insertScale = 1
    }
    if (!software && !inserts) return
    const timed = stage && dt > 0 && !software && inserts > 0
    const began = timed ? performance.now() : 0
    const budget = uhd
      ? !dt
        ? 1920 * 1080
        : software
          ? 720 * 405
          : 1280 * 720
      : !dt && software
        ? 256000
        : (software ? 184000 / (1 + (s.depth * 9 + software.orbitBudget) / 92) : 294000) * detail ** 1.45
    const basis = Math.min(budget, canvas.width * canvas.height)
    const relative = timed ? Math.min(1, Math.max(this.insertScale, Math.sqrt(50000 / basis))) : 1
    const scale = Math.min(1, Math.sqrt(budget / (canvas.width * canvas.height))) * relative
    const w = Math.max(8, Math.round(canvas.width * scale)),
      h = Math.max(8, Math.round(canvas.height * scale))
    this.resolution += (this.resolution ? ' · FX ' : 'CPU · ') + w + ' × ' + h
    if (!this.scratch || this.scratch.width !== w || this.scratch.height !== h) {
      surface.canvas.width = w
      surface.canvas.height = h
      this.scratch = new ImageData(w, h)
      this.row = new Float32Array(w)
      this.clearInserts()
    }
    surface.drawImage(canvas, 0, 0, w, h)
    let source = surface.getImageData(0, 0, w, h)
    let out = this.scratch
    // Composite each wet image over the previous output at stage resolution.
    // Give the following insert the same blend in its smaller working raster.
    let left = [software, bash && s.damage, rack && s.wet, mixer && s.send].filter(Boolean).length
    const commit = (mix: number, mosaic = false) => {
      surface.putImageData(out, 0, 0)
      ctx.save()
      ctx.globalAlpha = mix
      ctx.imageSmoothingEnabled = !mosaic
      ctx.drawImage(surface.canvas, 0, 0, canvas.width, canvas.height)
      ctx.restore()
      if (!--left) return
      if (mix < 1) {
        const a = source.data,
          b = out.data
        for (let i = 0; i < a.length; i++) b[i] = a[i]! + (b[i]! - a[i]!) * mix
      }
      const temp = source
      source = out
      out = temp
    }
    const step = Math.max(0.1, Math.min(6, dt * 60))
    if (software) {
      refract(source, out, this.row, software, s, m, t)
      commit(orbitMix)
    }
    if (bash && s.damage) {
      corrupt(source, out, this.packets.read(), bash, m, t)
      if (dt && (bash.bashHold || bash.bashMosh)) this.packets.write(out)
      commit(limit(s.damage * 0.01 * bash.glitch * (1 + m.damage)))
    }
    if (rack && s.wet) {
      receive(source, out, this.broadcast.read(), rack, m, t, step)
      if (dt && rack.rackReturn) this.broadcast.write(out)
      commit(limit(s.wet * 0.01 * (1 + m.bend * 0.35)))
    }
    if (mixer && s.send) {
      const elapsed = flow?.referenceHz === 30 ? step * 0.5 : step
      if (flow) this.blend(flow, w, h, m, t, step, dt)
      const fresh = dt && mixer.vtFeedback ? this.copies.next(out.data.length) : undefined
      finish(
        source,
        out,
        this.copies.past,
        fresh,
        mixer,
        m,
        elapsed,
        flow ? this.mesh : undefined,
        flow?.dispersion,
      )
      if (fresh) this.copies.swap(fresh)
      if (flow?.mirror || flow?.relief) {
        display(out, source, flow, t, m)
        out = source
      }
      commit(limit(s.send * 0.01 * (1 + m.return * 0.4)), !!mixer.vtMosaic)
    }
    if (timed) this.tuneInserts(performance.now() - began, w * h)
  }
}

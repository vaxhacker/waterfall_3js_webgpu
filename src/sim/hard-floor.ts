import { landedShare } from '@waterfallsim/studio/scene/boil-away'
import { worksRunning } from '@waterfallsim/studio/scene/headworks-design'
import { transportWeight } from '@waterfallsim/studio/scene/transit-tube'
import { sheetWind } from '@waterfallsim/studio/scene/decompression'
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { besideScale, designerUniforms } from '@waterfallsim/studio/scene/designer'
import { outfallContacts } from '@waterfallsim/studio/scene/foundry'
import { landingShape } from '@waterfallsim/studio/scene/landing-shape'
import { envelope, type CascadeTransit } from '@waterfallsim/studio/scene/cascade'
import { riverFlow } from '@waterfallsim/studio/scene/discharge'
import { fallTime, LIP } from '@waterfallsim/studio/scene/nappe'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { sideSprings } from '@waterfallsim/studio/scene/side-springs'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'

export const floorDials = defineDials({
  floorErosion: [
    0, 'Hydraulic erosion', 0, 100, 1, '%',
    'Fast currents lift grains from the floor. Slow water drops them downstream. Stop erosion at zero to hold the bed.',
  ],
  seasonStrength: [
    0, 'Seasonal runoff', 0, 100, 1, '%',
    'Store winter runoff as snow, freeze the water, then raise the pool as the snow melts in spring.',
  ],
  seasonLength: [
    120, 'Year length', 12, 600, 1, 's',
    'Simulated seconds per year, starting in midwinter. Turn up Seasonal runoff to see the cycle.',
  ],
  debrisRate: [
    0, 'Floating debris', 0, 60, 1, '/min',
    'Set the base release rate for DEBRIS. Choose materials and position the outlets in the app. Zero stops automatic releases.',
  ],
  floorDrain: [
    100, 'Floor drains', 0, 100, 1, '%',
    'Open the drains across the hard floor. At zero the water collects until it spills over. Leave the drains open and stop the flow to dry the floor.',
  ],
  floorRelief: [
    6, 'Low spots', 0, 22, 1, 'cm',
    'Deepen shallow hollows in the hard floor. The water runs downhill and gathers there. Zero levels the floor.',
  ],
})

// One field for contacts, depth and refraction, even on a Low mesh.
// Cell centers are half a cell inside the pool. Units are metres, seconds
// and volume flux per metre of width. The two fluxes are also momenta per
// unit area divided by density.
export const FLOOR_SIDE = 80
export const FLOOR_RIM = 1.5
const N = FLOOR_SIDE
const length = N * N * 4
const maxSpeed = 6
const dry = 1e-9
const mobileBed = Math.fround(.1)

export class HardFloor {
  // floor elevation, depth, depth * velocity X, depth * velocity Z
  readonly cells = new Float32Array(length)
  private readonly work = new Float32Array(length)
  private readonly wall = new Uint8Array(N * N)
  private readonly hollows = new Float32Array(N * N)
  private terrain: Terrain | undefined
  // Signed bed displacement and suspended volume per unit area, in metres.
  private grains?: Float32Array
  private transport?: Float32Array
  private relief = -1
  private dx = 0
  private halfStep = false

  configure(s: Settings, terrain?: Terrain) {
    if (s.space === 'Klein bottle' || s.space === 'Möbius strip') terrain = undefined
    const dx = s.basin / N
    if (this.terrain === terrain && this.dx === dx && this.relief === s.floorRelief) return
    if (this.dx === dx && this.terrain === terrain) {
      this.relief = s.floorRelief
      for (let i = 0; i < N * N; i++) this.cells[4 * i] = this.relief * this.hollows[i]! + (this.grains?.[2 * i] ?? 0)
      return
    }
    if (this.dx && this.dx !== dx) this.resize(dx)
    this.terrain = terrain
    this.dx = dx
    this.relief = s.floorRelief
    for (let j = 0; j < N; j++) {
      const z = (j + 0.5) * dx - 12
      for (let i = 0; i < N; i++) {
        const x = (i + 0.5 - N / 2) * dx
        const k = j * N + i
        // A continuous broad undulation with a shorter cross slope. Store
        // this surface once for both the drawn mesh and the flux stencil.
        const hollow = 0.5 + 0.29 * Math.sin(1.07 * x + 0.37 * z) * Math.cos(1.29 * z)
          + 0.21 * Math.cos(1.71 * x - 0.93 * z)
        this.hollows[k] = -0.01 * hollow
        this.cells[k * 4] = this.relief * this.hollows[k]! + (this.grains?.[2 * k] ?? 0)
        this.wall[k] = Number((terrain?.at(x, z) ?? 0) > 0)
        if (this.wall[k]) this.cells.fill(0, k * 4 + 1, k * 4 + 4)
      }
    }
  }

  // The span changes around x=0 with a fixed upstream end at z=-12.
  // Integrate each old column over its overlap with the new grid. Newly
  // exposed ground starts dry and water outside the new bounds leaves.
  private resize(dx: number) {
    const scale = this.dx / dx
    const src = this.cells
    const grains = this.grains
    const resized = grains && new Float32Array(grains.length)
    const dst = this.work
    dst.fill(0)
    for (let j = 0; j < N; j++) {
      const z = j * scale
      for (let i = 0; i < N; i++) {
        const index = 4 * (j * N + i)
        if (!src[index + 1] && !grains?.[index / 2] && !grains?.[index / 2 + 1]) continue
        const x = (i - N / 2) * scale + N / 2
        for (let b = Math.floor(z); b < Math.min(N, z + scale); b++) {
          const height = Math.min(b + 1, z + scale) - Math.max(b, z)
          for (let a = Math.max(0, Math.floor(x)); a < Math.min(N, x + scale); a++) {
            const area = height * (Math.min(a + 1, x + scale) - Math.max(a, x))
            const k = 4 * (b * N + a)
            if (resized && grains) {
              for (let n = 0; n < 2; n++) {
                const target = k / 2 + n
                resized[target] = resized[target]! + grains[index / 2 + n]! * area
              }
            }
            for (let n = 1; n < 4; n++) dst[k + n] = dst[k + n]! + src[index + n]! * area
          }
        }
      }
    }
    src.set(dst)
    if (resized) this.grains = resized
  }

  // Extend the free surface one cell into impermeable banks for drawing
  // only. Interpolating against an empty wall column would turn a flat pond
  // into a string of little falls just short of the actual rock geometry.
  displayField() {
    if (!this.terrain) return this.cells
    const c = this.cells
    const dst = this.work
    dst.set(c)
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const k = j * N + i
        if (!this.wall[k]) continue
        let level = 0, weight = 0
        for (let v = Math.max(0, j - 1); v <= Math.min(N - 1, j + 1); v++)
          for (let u = Math.max(0, i - 1); u <= Math.min(N - 1, i + 1); u++) {
            const at = (v * N + u) * 4
            if (c[at + 1]! <= 0) continue
            const w = u === i || v === j ? 2 : 1
            level += (c[at]! + c[at + 1]!) * w
            weight += w
          }
        if (weight) dst[k * 4 + 1] = Math.max(0, level / weight - c[k * 4]!)
      }
    }
    return dst
  }

  get spacing() { return this.dx }

  // Same bilinear coordinate convention as floorSample in common.wgsl.
  sample(x: number, z: number, channel: 0 | 1 | 2 | 3) {
    const u = Math.max(0, Math.min(N - 1, x / this.dx + N / 2 - 0.5))
    const v = Math.max(0, Math.min(N - 1, (z + 12) / this.dx - 0.5))
    const i = Math.min(N - 2, Math.floor(u))
    const j = Math.min(N - 2, Math.floor(v))
    const k = (j * N + i) * 4 + channel
    const c = this.cells
    const a = c[k]! + (c[k + 4]! - c[k]!) * (u - i)
    const b = c[k + N * 4]! + (c[k + N * 4 + 4]! - c[k + N * 4]!) * (u - i)
    return a + (b - a) * (v - j)
  }
  // A marker may move only through the connected wet part of the physical
  // field. displayField extends water into rock for drawing, so never use it
  // for transport. Keep stranded pigment in place until the film returns.
  private wet(i: number, j: number) {
    if (i < 0 || j < 0 || i >= N || j >= N) return false
    const k = j * N + i
    return !this.wall[k] && this.cells[4 * k + 1]! > 0.0001
  }

  moveMarker(p: { x: number; z: number }, seconds: number) {
    if (!(seconds > 0 && this.dx > 0)) return
    // At 120 Hz with drift up to 3, even the fastest flow travels at most
    // half a cell. Preserve the same bound for longer calls.
    const steps = Math.max(1, Math.ceil(2 * seconds * maxSpeed / this.dx))
    const c = this.cells
    for (let n = 0; n < steps; n++) {
      const u = p.x / this.dx + N / 2, v = (p.z + 12) / this.dx
      const i = Math.floor(u), j = Math.floor(v)
      if (!this.wet(i, j)) return
      const dx = u - i - .5, dz = v - j - .5
      const ix = i + Math.sign(dx), jz = j + Math.sign(dz)
      const a = Math.abs(dx), b = Math.abs(dz)
      // Interpolate discharge and depth together before division. Do not
      // draw velocity diagonally across a dry or blocked corner.
      const k = 4 * (j * N + i), kx = 4 * (j * N + ix), kz = 4 * (jz * N + i)
      const kd = 4 * (jz * N + ix)
      const w = (1 - a) * (1 - b)
      const wx = this.wet(ix, j) ? a * (1 - b) : 0
      const wz = this.wet(i, jz) ? (1 - a) * b : 0
      const wd = wx && wz && this.wet(ix, jz) ? a * b : 0
      const sample = (channel: number) => w * c[k + channel]!
        + (wx ? wx * c[kx + channel]! : 0) + (wz ? wz * c[kz + channel]! : 0)
        + (wd ? wd * c[kd + channel]! : 0)
      const scale = seconds / (steps * sample(1))
      const x = Math.fround(p.x + scale * sample(2))
      const z = Math.fround(p.z + scale * sample(3))
      const nextI = Math.floor(x / this.dx + N / 2), nextJ = Math.floor((z + 12) / this.dx)
      const openX = this.wet(nextI, j) && (this.terrain?.at(x, p.z) ?? 0) <= 0
      const openZ = this.wet(i, nextJ) && (this.terrain?.at(p.x, z) ?? 0) <= 0
      if (openX && openZ && this.wet(nextI, nextJ) && (this.terrain?.at(x, z) ?? 0) <= 0) {
        p.x = x
        p.z = z
      } else if (openX && (!openZ || Math.abs(x - p.x) >= Math.abs(z - p.z))) p.x = x
      else if (openZ) p.z = z
    }
  }

  level(x: number, z: number) {
    return this.sample(x, z, 0) + this.sample(x, z, 1)
  }
  get volume() {
    let sum = 0
    for (let i = 1; i < length; i += 4) sum += this.cells[i]!
    return sum * this.dx * this.dx
  }

  // Share one impact among the centres around its true point of contact.
  // Return the signed volume that reached wettable cells after limits and
  // Float32 rounding. A spray event can only carry this much. The normal
  // impulse fans out while the incoming horizontal impulse survives.
  land(x: number, z: number, volume: number, vx: number, vz: number, spread: number) {
    const u = x / this.dx + N / 2 - 0.5
    const v = (z + 12) / this.dx - 0.5
    const a = Math.floor(u)
    const b = Math.floor(v)
    // Volume divided by cell area gives depth. A litre at the common corner of
    // four half-metre cells adds 1 mm to each. At a basin corner only one of those
    // weights survives, so the grid takes just 250 mL.
    const amount = volume / (this.dx * this.dx)
    let change = 0
    const c = this.cells
    for (let j = Math.max(0, b); j <= Math.min(N - 1, b + 1); j++) {
      for (let i = Math.max(0, a); i <= Math.min(N - 1, a + 1); i++) {
        if (this.wall[j * N + i]) continue
        const k = (j * N + i) * 4
        const added = Math.min(FLOOR_RIM - c[k + 1]!, amount * (1 - Math.abs(i - u)) * (1 - Math.abs(j - v)))
        const depth = c[k + 1]!
        if (added < 0) {
          // A reversed sheet withdraws only what is present, with its local
          // momentum. A save can occur before the next transport sweep.
          if (!depth) continue
          const remaining = Math.max(0, depth + added)
          const fraction = remaining / depth
          c[k + 1] = remaining
          change += c[k + 1]! - depth
          c[k + 2] = c[k + 2]! * fraction
          c[k + 3] = c[k + 3]! * fraction
          continue
        }
        const h = depth + added
        c[k + 1] = h
        // In a 0.5 m square cell with 1 m of water, adding 10 µL at the centre
        // rounds away in Float32. Adding 20 µL instead advances one step, about
        // 29.8 µL. Subtracting after storage captures that difference.
        change += c[k + 1]! - depth
        const bound = h * maxSpeed
        c[k + 2] = Math.max(-bound, Math.min(bound, c[k + 2]! + added * (vx + spread * (i - u))))
        c[k + 3] = Math.max(-bound, Math.min(bound, c[k + 3]! + added * (vz + spread * (j - v))))
      }
    }
    return change * this.dx * this.dx
  }

  // A submerged impact pushes the existing water away from the body.
  // Add momentum without creating water. The finite-volume sweep carries
  // it through the wet cells and the capillary solver adds finer ripples.
  push(x: number, z: number, radius: number, speed: number) {
    const u = x / this.dx + N / 2 - 0.5
    const v = (z + 12) / this.dx - 0.5
    const r = Math.max(1.5, 1.8 * radius / this.dx)
    const c = this.cells
    for (let j = Math.max(0, Math.ceil(v - r)); j <= Math.min(N - 1, v + r); j++)
      for (let i = Math.max(0, Math.ceil(u - r)); i <= Math.min(N - 1, u + r); i++) {
        const k = (j * N + i) * 4
        const h = c[k + 1]!
        if (!h) continue
        const distance = ((i - u) ** 2 + (j - v) ** 2) / (r * r)
        if (distance >= 1) continue
        const force = Math.min(h, radius) * speed * (1 - distance) / r
        const bound = maxSpeed * h
        c[k + 2] = Math.max(-bound, Math.min(bound, c[k + 2]! + force * (i - u)))
        c[k + 3] = Math.max(-bound, Math.min(bound, c[k + 3]! + force * (j - v)))
      }
  }

  // Integrate the signed, delayed discharge rather than the number of
  // rendered particles. Match the axis, reach, arc and pitch of landing().
  private feed(s: Settings, transit: CascadeTransit, dt: number, arrival?: number) {
    const tap = riverFlow(s)
    const flight = fallTime(s)
    const flow = landedShare(s) * (arrival ?? (tap + (transit.profile[15]! - tap) * transportWeight(s)) * envelope(transit.seconds - flight * transit.stretch, s))
    if (flow <= 0 || s.fallDirection === 0) return
    const shape = designerUniforms(s)
    const [span, arc, broad, site, ax, az, width, reach] = landingShape(s, shape)
    const jet = Math.sqrt(flow / 10.5)
    const radius = Math.max(0.19, span * (1 + (0.87 * jet - 0.87) * (1 - s.freeze / 100))
      + 0.48 * broad + 0.41 * arc + 0.11)
    const distance = reach * (1.48 + 0.75 * jet)
    const z = -3.14 + distance + (3.02 - distance) * site
    const x = -0.53 + 0.38 * sheetWind(s)
    const count = Math.max(16, Math.ceil(4 * radius / this.dx))
    const force = Math.min(6, Math.sqrt(s.plunge) * 0.33 * 2 * LIP / flight)
    const velocity = Math.min(3, distance / flight)
    const volume = arrival === undefined ? flow * dt * s.fallDirection : flow * dt
    const side = Math.min(0.32, 0.23 * sideSprings(s) * (1 - shape[0] * shape[11]))
    for (let i = 0; i < count; i++) {
      const lane = (i + 0.5) / count
      const pitch = lane * shape[4]
      const fraction = lane + shape[0] * shape[5] * Math.sin(2 * Math.PI * pitch) / (2 * Math.PI * shape[4])
      const along = 2 * fraction - 1
      const alongX = (radius - 0.11) * along
      const across = 0.62 * arc * (1 - Math.cos(1.365 * along)) + 0.13 * broad * Math.sin(6 * along)
        + ax * shape[0] * shape[7] * Math.cos(2 * Math.PI * pitch)
      for (let k = -2; k <= 2; k++) {
        const offset = across + k * 0.26 * width
        const speed = velocity + k * 0.61 * force
        this.land(x + ax * alongX - az * offset, z + az * alongX + ax * offset,
          volume * (1 - side) / (5 * count), -az * speed, ax * speed, force)
      }
    }
    if (side) {
      const scale = (1 - shape[0] * shape[11]) * (1 + shape[0] * (besideScale(Math.min(2.5, shape[1]), shape[11], shape[0]) - 1))
      // Distribute the side share among the four free outlets by width.
      for (const [offset, dz, size] of branches) {
        this.land(x + ax * offset * scale, z + az * offset * scale + dz,
          volume * side * size / 3.04, 0, velocity, force)
      }
    }
  }

  // Dimensionally split local Lax-Friedrichs flux. Reconstruct both
  // columns above the higher bed and subtract each face's own hydrostatic
  // pressure so a level pond stays still, including along a dry bank.
  private sweep(step: number, normal: number, along: number, g: number, dt: number) {
    const c = this.cells
    const dst = this.work
    const t = 0.5 * dt / this.dx
    dst.set(c)
    for (let line = 0; line < N; line++) {
      let a = line * (step === 4 ? 4 * N : 4)
      for (let i = 1; i < N; i++, a += step) {
        const b = a + step
        const da = c[a + 1]!, db = c[b + 1]!
        if (da + db === 0 || this.wall[a / 4] || this.wall[b / 4]) continue
        const rise = c[b]! - c[a]!
        // Two still columns can have different depths and the same surface. With
        // beds at 0 and .25 and depths 1 and .75, both sides expose .75 above the
        // step. The flux and pressure differences then vanish.
        const h = Math.max(0, da - Math.max(0, rise))
        const k = Math.max(0, db + Math.min(0, rise))
        if (h + k === 0) continue
        const u = h ? c[a + normal]! / da : 0
        const v = k ? c[b + normal]! / db : 0
        const speed = Math.max(Math.abs(u) + Math.sqrt(g * h), Math.abs(v) + Math.sqrt(g * k))
        // For face speed a the depth transfer is Δt/(2 Δx) × [hu + kv + a(h − k)].
        // The first two terms carry water with the flow. The last spreads a jump
        // even if both columns start at rest.
        const left = (speed + u) * h * t
        const right = (speed - v) * k * t
        const momentum = left * u - right * v
        // Hydrostatic pressure integrates to gh²/2 per unit density and width.
        // Both cells feel the same pressure slope. For h > k this term is
        // negative, so subtracting it accelerates both towards the shallower side.
        const pressure = 0.5 * g * t * (k * k - h * h)
        const cross = (h ? left * c[a + along]! / da : 0) - (k ? right * c[b + along]! / db : 0)
        dst[a + 1] = dst[a + 1]! - (left - right)
        dst[b + 1] = dst[b + 1]! + (left - right)
        dst[a + normal] = dst[a + normal]! - momentum - pressure
        dst[b + normal] = dst[b + normal]! + momentum - pressure
        dst[a + along] = dst[a + along]! - cross
        dst[b + along] = dst[b + along]! + cross
      }
    }
    // Bounded depth and speed keep (|u|+sqrt(gh))*dt/dx below 0.7
    // even at 25 m/s² and a 24 m basin. Overflow leaves the model.
    for (let a = 0; a < length; a += 4) {
      const h = dst[a + 1]!
      if (h <= dry) {
        c[a + 1] = c[a + 2] = c[a + 3] = 0
        continue
      }
      const depth = Math.min(h, FLOOR_RIM)
      c[a + 1] = depth
      const bound = maxSpeed * depth
      c[a + 2] = Math.max(-bound, Math.min(bound, dst[a + 2]!))
      c[a + 3] = Math.max(-bound, Math.min(bound, dst[a + 3]!))
    }
  }

  tick(s: Settings, transit: CascadeTransit, seconds: number) {
    const dt = seconds * (1 - s.freeze / 100)
    // HEADWORKS has already transported the bulk delivery at the
    // selected speed. The pulse and ice only affect its appearance and
    // the floor's response. Count each physical tick of arrivals once.
    const arrival = worksRunning(s) ? transit.discharge(0) : undefined
    if (arrival !== undefined) this.feed(s, transit, seconds, arrival)
    if (!dt) return
    if (arrival === undefined) this.feed(s, transit, dt)
    if (s.outfallCount && s.outfallFlow) {
      const volume = dt * Math.PI * (s.outfallWidth / 2) ** 2 * s.outfallFlow
      for (const { x, z } of outfallContacts(s)) this.land(x, z, volume, 0, 0, 3)
    }
    this.halfStep = !this.halfStep
    if (this.halfStep) return
    // At 120 Hz two ticks last 1/60 s. For the smallest cells (24/80 m) the
    // largest travel per sweep is (6 + √(25 × 1.5)) / (60 × .3) ≈ .674 cells.
    const step = 2 * dt
    this.sweep(4, 2, 3, s.gravity, step)
    this.sweep(4 * N, 3, 2, s.gravity, step)
    if (s.floorErosion) this.erode(step, s.floorErosion / 100)
    // Distributed outlets, with a viscous tail as the film thins.
    // Remove the same fraction of local momentum as of water.
    const drag = (0.24 + Math.log10(1 + s.viscosity) * 0.56) / s.fluidity
    const opening = step * 0.00062 * s.floorDrain * Math.sqrt(2 * s.gravity)
    const c = this.cells
    for (let a = 0; a < length; a += 4) {
      const h = c[a + 1]!
      if (h === 0) continue
      if (opening && h < 1e-7) {
        c[a + 1] = c[a + 2] = c[a + 3] = 0
        continue
      }
      // A depth h loses a fraction A/(1+A) where A = opening/√(h + .014). The .014
      // m offset limits fractional loss in a thin film. Dividing momentum by the
      // new depth cancels remain, leaving only drag to slow the water.
      const remain = 1 / (1 + opening / Math.sqrt(h + 0.014))
      const damp = remain / (1 + drag * step * (1 + 0.024 / (h + 0.009)))
      c[a + 1] = h * remain
      c[a + 2] = c[a + 2]! * damp
      c[a + 3] = c[a + 3]! * damp
    }
  }

  // Exchange with the bed first, then move each parcel at most one
  // cell. The Courant bound applies to both directions together.
  private erode(dt: number, strength: number) {
    this.grains ??= new Float32Array(2 * N * N)
    this.transport ??= new Float32Array(N * N)
    const grains = this.grains, moved = this.transport
    const c = this.cells
    moved.fill(0)
    for (let i = 0; i < N * N; i++) {
      if (this.wall[i]) continue
      const h = c[4 * i + 1]!
      const bed = grains[2 * i]!
      const load = grains[2 * i + 1]!
      if (h <= dry && !load) continue
      const u = h > dry ? c[4 * i + 2]! / h : 0
      const v = h > dry ? c[4 * i + 3]! / h : 0
      const capacity = .018 * h * Math.max(0, Math.sqrt(u * u + v * v) - .18)
      const exchange = (capacity - load) * Math.min(1, dt * strength * (capacity > load ? 1.2 : 3))
      const lift = Math.min(bed + mobileBed, Math.max(bed - mobileBed, exchange, -load))
      grains[2 * i] = bed - lift
      c[4 * i] = this.relief * this.hollows[i]! + grains[2 * i]!
      const suspended = load + lift
      grains[2 * i + 1] = suspended
      if (!suspended || (!u && !v)) continue
      // The two outgoing shares add to at most .9 because both use |u| + |v|. For
      // an equal diagonal at that limit each neighbour gets 45%. A blocked share
      // stays here.
      const factor = suspended * Math.min(dt / this.dx, .9 / (Math.abs(u) + Math.abs(v)))
      const x = i + Math.sign(u), z = i + N * Math.sign(v)
      const across = Math.floor(x / N) === Math.floor(i / N) && !this.wall[x] ? Math.abs(u) * factor : 0
      const along = z >= 0 && z < N * N && !this.wall[z] ? Math.abs(v) * factor : 0
      if (across) moved[x] = moved[x]! + across
      if (along) moved[z] = moved[z]! + along
      moved[i] = moved[i]! - across - along
    }
    for (let i = 0; i < N * N; i++) grains[2 * i + 1] = Math.max(0, grains[2 * i + 1]! + moved[i]!)
  }

  // Average optical path through the pool. Use the same water volume
  // as the solver, and never divide by a dry cell or exceed the dial.
  clarity(clearWater: number, haze = 1) {
    const solids = haze && haze * this.sediment
    return solids ? Math.max(.25, clearWater / (1 + 45 * solids / Math.max(.01, this.volume))) : clearWater
  }

  get sediment() {
    let suspended = 0
    if (this.grains) for (let i = 1; i < this.grains.length; i += 2) suspended += this.grains[i]!
    return suspended * this.dx ** 2
  }

  fork() {
    const floor = new HardFloor()
    floor.cells.set(this.cells)
    if (this.grains) floor.grains = this.grains.slice()
    floor.wall.set(this.wall)
    floor.hollows.set(this.hollows)
    floor.dx = this.dx
    floor.relief = this.relief
    floor.terrain = this.terrain
    floor.halfStep = this.halfStep
    return floor
  }

  // Bit 1 extends the legacy wet-cell format with displacement and
  // suspended load. Deposits also survive on a drained floor.
  snapshot() {
    const stride = this.grains ? 22 : 14
    const bytes = new Uint8Array(N * N * stride + 1)
    const view = new DataView(bytes.buffer)
    bytes[0] = +this.halfStep + (this.grains ? 2 : 0)
    let end = 1
    for (let i = 0; i < length; i += 4) {
      if (!this.cells[i + 1] && !this.grains?.[i / 2] && !this.grains?.[i / 2 + 1]) continue
      view.setUint16(end, i / 4)
      for (let j = 1; j < 4; j++) view.setFloat32(end + 4 * j - 2, this.cells[i + j]!)
      if (this.grains) {
        view.setFloat32(end + 14, this.grains[i / 2]!)
        view.setFloat32(end + 18, this.grains[i / 2 + 1]!)
      }
      end += stride
    }
    let data = ''
    for (let i = 0; i < end; i += 4096) data += String.fromCharCode(...bytes.subarray(i, Math.min(i + 4096, end)))
    return btoa(data)
  }

  static read(data: unknown) {
    const invalid = () => Error('Invalid hard floor')
    if (typeof data !== 'string' || !data.length || data.length > 4 * Math.ceil((N * N * 22 + 1) / 3))
      throw invalid()
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
    const stride = bytes[0]! & 2 ? 22 : 14
    if (bytes[0]! > 3 || (bytes.length - 1) % stride !== 0) throw invalid()
    const floor = new HardFloor()
    floor.halfStep = !!(bytes[0]! & 1)
    if (stride === 22) floor.grains = new Float32Array(2 * N * N)
    const view = new DataView(bytes.buffer)
    let previous = -1
    for (let i = 1; i < bytes.length; i += stride) {
      const k = view.getUint16(i)
      const h = view.getFloat32(i + 2)
      const qx = view.getFloat32(i + 6)
      const qz = view.getFloat32(i + 10)
      if (k <= previous || k >= N * N || !(h >= 0 && h <= FLOOR_RIM) ||
          !(Math.max(Math.abs(qx), Math.abs(qz)) <= h * (maxSpeed + 0.00001))) throw invalid()
      if (floor.grains) {
        const bed = view.getFloat32(i + 14), load = view.getFloat32(i + 18)
        if (!(Math.abs(bed) <= mobileBed + 1e-6 && load >= 0 && load <= N * N * .101) || !(bed || load || h)) throw invalid()
        floor.grains.set([bed, load], k * 2)
      } else if (!h) throw invalid()
      floor.cells.set([h, qx, qz], k * 4 + 1)
      previous = k
    }
    return floor
  }
}

// Local X, Z offset and width from freeOutlet in landing.wgsl.
const branches = [[-3.14, 0.01, 0.78], [2.35, -0.02, 0.69], [-1.7, 0.09, 0.52], [-3.14, 0.68, 1.05]] as const

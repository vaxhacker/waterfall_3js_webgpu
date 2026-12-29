import { liquidShare } from '@waterfallsim/studio/scene/boil-away'
import { transportWeight } from '@waterfallsim/studio/scene/transit-tube'
import { riverFlow } from '@waterfallsim/studio/scene/discharge'
import { sheetWind } from '@waterfallsim/studio/scene/decompression'
import { envelope, type CascadeTransit } from '@waterfallsim/studio/scene/cascade'
import { besideScale, designerUniforms } from '@waterfallsim/studio/scene/designer'
import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import { fallTime, jetReach, LIP } from '@waterfallsim/studio/scene/nappe'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { sideSprings } from '@waterfallsim/studio/scene/side-springs'
import { faceHeight, type Terrain } from '@waterfallsim/studio/scene/terrain'

// Same upper slots (x, breadth, height, z) as freeOutlet in landing.wgsl.
// Slot 4 starts *inside* the left buttress. Let that spring keep its own
// flight where it emerges below the rim.
const upper = [
  [-3.86, .78, 6.39, -3.25],
  [1.63, .69, 6.32, -3.28],
  [-2.42, .52, 6.43, -3.17],
] as const
const lanes = 5
const knots = 6
// Prefer an open shoulder. If the bank blocks it, turn more of the
// flow forward, then try the narrow channels before dropping into a gap.
const routes = [
  { spread: 1, forward: false, sink: false },
  { spread: .46, forward: true, sink: false },
  { spread: 0, forward: false, sink: false },
  { spread: 0, forward: true, sink: false },
  { spread: 0, forward: false, sink: true },
] as const
const step = 1 / 32 // in units of fallTime, so acceleration is 2 * LIP
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
const mix = (a: number, b: number, f: number) => a + (b - a) * f
function smooth(lo: number, hi: number, n: number) {
  const t = clamp((n - lo) / (hi - lo), 0, 1)
  return t * t * (3 - 2 * t)
}

/** A few streamlines across each free jet. No per-pixel intersection
 * loop, frame readback, or dependency on a previous camera or draw. */
export class RockImpact {
  // Per outlet: average pool x,z, intercepted fraction, remaining impulse.
  readonly land = new Float32Array(upper.length * 4)
  // Six points at equal time intervals per lane. The first three w
  // channels are contact time, intercepted fraction and excess delay.
  // The other three fit the stone between this lane and the next.
  readonly trace = new Float32Array(upper.length * lanes * knots * 4)
  private readonly trail = new Float32Array(49 * 3)
  private readonly previous = new Float32Array(lanes * 4)
  private readonly hits = new Float32Array(lanes * 4)
  private readonly depths = new Float32Array(lanes)
  active = false

  update(s: Settings, terrain: Terrain, transit: CascadeTransit, seconds: number) {
    this.land.fill(0)
    this.trace.fill(0)
    this.active = false
    const face = terrain.face
    // The ledge field belongs to the bank geometry. A material switch or a
    // temporary quality reduction must not teleport a jet through its ledge.
    if (!face || s.hardFloor || s.space !== 'Gorge' || s.pattern !== 'None' ||
        !sideSprings(s) || s.fallDirection <= 0 ||
        (!transit.flowing(s, riverFlow(s)) && !transit.runoff.some(q => q * transportWeight(s) > .001))) return
    const shape = designerUniforms(s)
    const blend = shape[0]
    // Follow the bank with both mobile water and lava. The quantity that
    // adheres to the ledge is independent of foam and aeration downstream.
    const mobile = shareOf(s, 'Water') + shareOf(s, 'Magma')
    const liquid = Math.min(1, mobile) * (1 - smooth(.04, .94, s.freeze / 100))
    const fraction = liquid * (1 - smooth(.06, .55, blend * shape[11]))
    if (!fraction) return
    const flight = fallTime(s)
    const reach = jetReach(s) * (1 - .48 * Math.sqrt(s.freeze / 100))
    // A pulse gates the stream, but the wet route over a ledge is set by
    // discharge averaged over that cycle. Otherwise a tiny change flips
    // between neighbouring facets and teleports a whole waterfall strand.
    // Each smoothstep ramp integrates to half its duration. The pressure
    // profile still carries valve, LFO and user flow changes down the jet.
    // On a ramp, smoothstep(u) + smoothstep(1 − u) = 1. The missing share is
    // therefore pulse/100 × 1/2 × the fraction of time spent ramping, giving .005.
    const mean = 1 - .005 * s.pulse * (s.attack+s.decay)/(s.attack+s.hold+s.decay)
    const discharge = (t: number) => {
      const cell = Math.min(31, t * 15)
      const a = Math.floor(cell)
      const q = a > 15 ? transit.runoff[a - 16]! : transit.profile[a]!
      const r = a > 14 ? transit.runoff[Math.min(a - 15, 15)]! : transit.profile[a + 1]!
      return mix(riverFlow(s), mix(q, r, cell - a), transportWeight(s)) * liquidShare(s, t)
    }

    for (let jet = 0; jet < upper.length; jet++) {
      const [x0, width, height, z0] = upper[jet]!
      // A cross-section of sculptFall. Evaluate shared terms once per
      // flight station, leaving the moving fine relief on the GPU.
      this.hits.fill(0)
      this.depths.fill(0)
      const count = 26
      for (let row = 0; row <= count; row++) {
        const t = .35 + row * .025
        const flow = Math.sqrt(discharge(t) * mean / 10.5)
        const h = t * t
        const span = width * s.lip * mix(.13 + .87 * flow, 1, s.freeze / 100) * (.94 + h * s.fallSpread)
        const scale = Math.min(2.5, 1 + (shape[2] - 1) * smooth(0, shape[3], h)
          + (shape[1] - shape[2]) * smooth(shape[3], 1, h))
        const spread = smooth(0, .34, h)
        const turn = Math.PI * 2 * shape[6] * h
        const bend = 4 * h * (1 - h)
        const center = -.72 + (.19 + .38 * sheetWind(s)) * h
        const side = shape[8] * bend + shape[10] * Math.sin(2 * Math.PI * h)
        // Half a skin spacing towards the two outer aerated layers.
        const z = z0 + t * (1.48 + .75 * flow) * reach + .09 * liquid
        const y = height * (1 - h)
        for (let lane = 0; lane < lanes; lane++) {
          const a = lane / (lanes - 1) - .5
          const phase = 2 * Math.PI * (a + .5) * shape[4]
          const fold = Math.sin(phase) * shape[5] * spread / (2 * Math.PI * shape[4])
          const away = (x0 + .72) * (1 - blend * shape[11])
          const dx = away + a * span
          const drift = (a + fold) * span * scale + away * besideScale(scale, shape[11], blend)
          const bow = shape[9] * bend + width / 3.63 * shape[7] * spread * Math.cos(phase)
          const px = center + mix(dx, side + drift * Math.cos(turn), blend)
          const pz = z + blend * (bow + 1.36 * Math.tanh(.72 * drift * Math.sin(turn)))
          const depth = faceHeight(face, px, pz - y) - y
          const k = lane * 4, prev = this.previous
          if (row && depth >= 0 && prev[k + 3]! < 0 && !this.hits[k + 3]) {
            // Resolve the first crossing inside the coarse flight step.
            let lo = 0, hi = 1
            for (let j = 0; j < 6; j++) {
              const f = .5 * (lo + hi)
              const h = mix(prev[k + 1]!, y, f)
              const rock = faceHeight(face, mix(prev[k]!, px, f), mix(prev[k + 2]!, pz, f) - h)
              if (rock < h) lo = f
              else hi = f
            }
            this.hits[k] = mix(prev[k]!, px, lo)
            this.hits[k + 1] = mix(prev[k + 1]!, y, lo)
            this.hits[k + 2] = mix(prev[k + 2]!, pz, lo)
            this.hits[k + 3] = t - (1 - lo) * .025
          }
          prev[k] = px
          prev[k + 1] = y
          prev[k + 2] = pz
          prev[k + 3] = depth
          if (this.hits[k + 3]) this.depths[lane] = Math.max(depth, this.depths[lane]!)
        }
      }
      const base = jet * 4
      let captured = 0, x = 0, z = 0, power = 0
      for (let lane = 0; lane < lanes; lane++) {
        const i = (jet * lanes + lane) * knots * 4
        const m = lane * 4
        const hit = this.hits[m + 3]!
        const y = this.hits[m + 1]!
        const cover = hit ? fraction * smooth(.005, .077, this.depths[lane]!)
          * smooth(.46, .85, y) * (1 - smooth(3.65, 4, y)) : 0
        if (!cover) continue
        const speed = Math.sqrt(discharge(hit) * mean / 10.5)
        const delay = this.drain(terrain, face, lane, speed, i)
        if (!delay) continue
        this.trace[i + 7] = cover
        // Adjacent paths can land on opposite sides of a projecting facet.
        // Record the intervening ridge at quarter intervals, in the same
        // oblique projection as the collision field. Ignore dry neighbours.
        const left = i - knots * 4
        if (lane && this.trace[left + 7]) {
          for (let k = 1; k <= 3; k++) {
            const t = k * .25
            const px = mix(this.trace[left]!, this.trace[i]!, t)
            const py = mix(this.trace[left + 1]!, y, t)
            const pz = mix(this.trace[left + 2]!, this.trace[i + 2]!, t)
            this.trace[left + 11 + k * 4] = clamp(faceHeight(face, px, pz - py) - py, 0, .26)
          }
        }
        // Trapezoid weights, including both sides of a partially wet jet.
        const w = cover * (lane === 0 || lane === lanes - 1 ? .5 : 1) / (lanes - 1)
        const end = i + (knots - 1) * 4
        x += w * this.trace[end]!
        z += w * this.trace[end + 2]!
        captured += w
        const travel = 1 + delay
        power += w * Math.sqrt(y / height) * discharge(travel) * envelope(seconds - travel*flight*transit.stretch,s) / 10.5
      }
      if (captured > 0) {
        this.active = true
        this.land[base] = x / captured
        this.land[base + 1] = z / captured
        this.land[base + 2] = captured
        this.land[base + 3] = power
        this.seatPressure(terrain, base)
      }
    }
  }

  private seatPressure(terrain: Terrain, i: number) {
    // Two threads can straddle a rock, putting their mean in a dry
    // solver cell. Move the pressure centre to the nearest wet cell
    // across or downstream within the spray fan. Never move the sheet.
    const x = this.land[i]!, z = this.land[i + 1]!
    if (terrain.at(x, z) <= 0) return
    const step = terrain.spacing
    const radius = Math.ceil(.65 / step)
    let best = Infinity
    for (let j = 0; j <= radius && j * j < best; j++) {
      for (let k = -radius; k <= radius; k++) {
        const d = j * j + k * k
        if (d >= best || d > radius * radius || terrain.at(x + k * step, z + j * step) > 0) continue
        best = d
        this.land[i] = x + k * step
        this.land[i + 1] = z + j * step
      }
    }
    if (best === Infinity) this.land[i + 3] = 0
  }

  private drain(terrain: Terrain, face: Float32Array, lane: number, speed: number, i: number) {
    const m = 4 * lane
    const x = this.hits[m]!, y = this.hits[m + 1]!, z = this.hits[m + 2]!, hit = this.hits[m + 3]!
    // For F = y - face(x,z-y), grad F = (-fx,1+fd,-fd).
    const d = z - y
    const nx = (faceHeight(face, x - .05, d) - faceHeight(face, x + .05, d)) * 10
    const nz = (faceHeight(face, x, d - .05) - faceHeight(face, x, d + .05)) * 10
    const ny = 1 - nz
    // In flight-time units the incident velocity is v = (0, −2 LIP × hit, 1.7).
    // Projecting out its inward component needs max(0, −v·n) / (n·n) copies of n
    // because this gradient has no unit-length guarantee. The turn and fan below
    // shape the resulting flow.
    const impulse = Math.max(0, 2 * LIP * hit * ny - 1.7 * nz) / (nx * nx + ny * ny + nz * nz)
    // A trickle clings to the rock. At higher flow, redirect some of the
    // arrested fall across the crown, keeping the thick centre together.
    const side = lane / (lanes - 1) - .5
    const turn = .49 * side + clamp(impulse * nx * .1, -.145, .145)
    const push = side * (.5 + Math.abs(side)) * .23 * clamp(impulse * ny, 3, 9)
    const fan = smooth(.2, .84, speed)
    const vy = clamp(impulse * ny - 2 * LIP * hit, -5, 0)
    const vz = clamp(1.55 + .47 * speed + .31 * impulse * nz, 1.35, 3.5)
    for (const { spread, forward, sink } of routes) {
      if (!fan && spread) continue
      const across = spread * fan
      const vx = turn * (forward ? .5 : 1) + push * across
      const duration = this.follow(face, m, vx, vy, forward ? Math.max(3, vz) : vz, across, sink)
      if (!duration) continue
      if (across && terrain.onBank(this.at(duration, 0), this.at(duration, 2))) continue
      for (let j = 0; j < knots; j++) {
        const p = duration * j / (knots - 1)
        for (let k = 0; k < 3; k++) this.trace[i + j * 4 + k] = this.at(p, k)
      }
      const delay = clamp(hit + step * duration - 1, .001, 16 / 15)
      this.trace[i + 3] = hit
      this.trace[i + 11] = delay
      return delay
    }
    return 0
  }

  private at(time: number, axis: number) {
    const a = Math.max(0, Math.ceil(time) - 1)
    const i = 3 * a + axis
    return mix(this.trail[i]!, this.trail[i + 3]!, time - a)
  }

  private follow(face: Float32Array, m: number, side: number, vy: number, vz: number, fan: number, sinks: boolean) {
    let x = this.hits[m]!, y = this.hits[m + 1]!, z = this.hits[m + 2]!, vx = side
    const trail = this.trail
    let n = 0, low = y, sunk = false
    while (true) {
      trail[3 * n] = x
      trail[3 * n + 1] = y
      trail[3 * n + 2] = z
      if (y <= 0) break
      if (n === 48) return 0
      x += vx * step / (1 + step * n * 2.4)
      z += vz * step
      y += step * (vy - LIP * step)
      vy -= 2 * LIP * step
      const rise = sunk ? 0 : faceHeight(face, x, z - y) + .041 - y
      // Water does not climb out of a gap onto the next rock. When no way
      // leads around, it drops into the gap and that rock hides the rest.
      if (rise > 0 && (rise > .38 || y + rise > low + .26)) {
        if (!sinks) return 0
        sunk = true
        vz = 0
      } else if (rise > 0) {
        // Follow the cross-slope while in contact. Once airborne each
        // strand keeps its momentum instead of tracking the next face.
        if (fan) {
          const across = faceHeight(face, x - .12, z - y) - faceHeight(face, x + .12, z - y)
          vx += .16 * (side + fan * .6 * clamp(across / .24, -1, 1) - vx)
        }
        y += rise
        z += rise
        vy = Math.min(.24, vy + rise / step)
      }
      low = Math.min(low, y)
      n++
    }
    const last = trail[3 * n - 2]!
    return n - 1 + last / (last - y)
  }
}

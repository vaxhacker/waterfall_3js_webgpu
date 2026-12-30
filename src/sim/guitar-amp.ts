import type { triode } from '@waterfallsim/studio/audio/triode'
import type { RigFrame } from '@waterfallsim/studio/scene/guitar-design'
import type { RigFilter } from '@waterfallsim/studio/scene/guitar-filter'
import type { solveLadder } from '@waterfallsim/studio/scene/vintage-network'

// Fixed topology, four reactive histories. Pots alter resistors only, so
// the two plans can start from identical inductor and capacitor states.
export function ampTone(rate: number, solve: typeof solveLadder) {
  let bass = -1, mid = -1, treble = -1
  let next: Float64Array | undefined
  function bank() {
    let h = new Float64Array(5), z = new Float64Array(5)
    return {
      matrix: new Float64Array(25) as Float64Array,
      copy(other: Float64Array) { h.set(other) },
      get state() { return h },
      tick(x: number) {
        h[0] = x
        const p = this.matrix
        for (let r = 0; r < 5; r++) {
          const k = 5 * r
          z[r] = p[k]! * x + p[k + 1]! * h[1]! + p[k + 2]! * h[2]! + p[k + 3]! * h[3]! + p[k + 4]! * h[4]!
        }
        const tmp = z
        z = h
        h = tmp
        return h[0]!
      },
    }
  }
  let live = bank(), spare = bank(), fade = 1
  function set(b: number, m: number, t: number) {
    if (bass === b && mid === m && treble === t) return
    const matrix = solve({ makeup: 1, steps: [
      { feed: [{ slot: 0, r: 12000, c: 22e-9 }], ground: [{ slot: 1, r: 17000 + 2030 * b }] },
      { feed: [{ slot: 2, r: 47000 }, { slot: 3, r: 1000 + 1400 * (100 - t), c: 1e-9 }],
        ground: [{ slot: 4, r: 7500 + 920 * m, c: 10e-9, l: 4.7 }, { slot: 5, r: 100000 }] },
    ] }, rate).values
    if (bass < 0) live.matrix = matrix
    else next = matrix
    bass = b
    mid = m
    treble = t
  }
  function tick(x: number) {
    if (next && fade >= 1) {
      spare.copy(live.state)
      spare.matrix = next
      next = undefined
      fade = 0
    }
    const y = live.tick(x)
    if (fade >= 1) return y
    const z = spare.tick(x)
    fade = Math.min(1, fade + 1 / (.006 * rate))
    if (fade === 1) {
      const old = live
      live = spare
      spare = old
    }
    return y + fade * (z - y)
  }
  return { set, tick }
}

// At the secondary of the virtual output transformer, eliminate cone speed
// from the coupled coil and mass/spring equations. Trapezoidal companion
// voltages/forces keep both paths passive for a fixed set of controls.
export function speakerLoad(rate: number) {
  const zL = 2 * rate * .00036, zM = 2 * rate * .030, bl = 7.2, re = 6.4
  let coil = 0, mass = 0, spring = 0, current = 0
  function tick(volts: number, source: number, stiffness: number) {
    const zK = stiffness / (2 * rate)
    const mechanical = 1.8 + zM + zK
    const history = mass + spring
    current = (volts - coil + bl * history / mechanical) / (re + source + zL + bl * bl / mechanical)
    const speed = (bl * current - history) / mechanical
    coil = -coil - 2 * zL * current
    mass = -mass - 2 * zM * speed
    spring += 2 * zK * speed
    return volts - source * current
  }
  return { tick, get current() { return current } }
}

export function ampStage(rate: number, f: RigFilter, valve: ReturnType<typeof triode>,
  tone: ReturnType<typeof ampTone>, speaker: ReturnType<typeof speakerLoad>) {
  const { section, smooth, db } = f
  const input = section('high'), presence = section('treble'), leakage = section('low')
  const master = smooth(), follow = smooth(), rail = smooth(), source = smooth(), stiffness = smooth()
  const attack = -Math.expm1(-1 / (.004 * rate)), release = -Math.expm1(-1 / (.105 * rate))
  const core = -Math.expm1(-2 * Math.PI * 75 / rate)
  let envelope = 0, draw = 0, flux = 0
  function update(s: RigFrame) {
    const voice = Math.round(s.audioAmpVoice)
    valve.set(1 + Math.round(s.audioAmpValve), s.audioAmpGrid, s.audioAmpCathode / 100, s.audioAmpSag / 100)
    input.set([60, 105, 28][voice]!)
    tone.set(s.audioAmpBass, s.audioAmpMid, s.audioAmpTreble)
    follow.set(s.audioAmpFollow / 100)
    master.set(db(s.audioAmpMaster))
    rail.set([1.35, .62, .88][voice]!)
    presence.set([3300, 2300, 1450][voice]!, .71, db(s.audioAmpPresence))
    leakage.set(15500)
    source.set(s.audioAmpLoad)
    stiffness.set(.03 * (2 * Math.PI * [115, 94, 54][voice]!) ** 2)
  }
  function tick(x: number) {
    const v = input.tick(x), level = Math.abs(v)
    envelope += (level > envelope ? attack : release) * (level - envelope)
    const depth = follow.tick() * Math.min(1, 3 * envelope)
    const pre = valve.tick(v * (1 + .86 * depth))
    const demand = 2.45 * presence.tick(tone.tick(pre)) * master.tick()
    // Balanced, biased pair with finite swing and a separately recovering
    // power supply. The following low-frequency flux term colors the iron.
    const headroom = rail.tick() / (1 + .58 * draw)
    const u = demand / headroom
    const pair = .56 * headroom * (Math.tanh(u + .34) + Math.tanh(u - .34))
    flux += core * (pair - flux)
    const secondary = leakage.tick(pair + .32 * (.5 * Math.tanh(2 * flux) - flux))
    const terminal = speaker.tick(secondary, source.tick(), stiffness.tick())
    const load = Math.min(2, 12 * Math.abs(speaker.current))
    draw += (load > draw ? attack : release) * (load - draw)
    return terminal
  }
  return { update, tick }
}

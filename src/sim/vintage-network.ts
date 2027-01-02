// A ladder runs from a Thevenin source into a resistive load. At each
// step the feed paths are in parallel, as are the paths down to ground.
// An arm is a series combination in ohms, henries and farads.
// Each physical branch has a fixed slot for manufacturing tolerances. A
// disconnected branch keeps its slot, even when the next one is a shunt.
export type Arm = { slot: number; r: number; l?: number; c?: number }
export type Step = { feed: Arm[]; ground: Arm[] }
export type Ladder = { steps: Step[]; makeup: number }

export type Matrix = { size: number; values: Float64Array }

/** Trapezoidal companions. A resistor in series with each stored voltage
 * leaves a small, purely resistive system. Build its linear map once per
 * edit, including the current drawn by every following section. Each row
 * maps [input, old history...] to [output, new history...]. */
export function solveLadder({ steps }: Ladder, rate: number): Matrix {
  let size = 1
  const arm = ({ r, l, c }: Arm) => {
    const zl = l ? 2 * rate * l : 0,
      zc = c ? 1 / (2 * rate * c) : 0
    return { g: 1 / (r + zl + zc), zl, zc, il: l ? size++ : 0, ic: c ? size++ : 0 }
  }
  const stages = steps.map((s) => ({ feed: s.feed.map(arm), ground: s.ground.map(arm) })).reverse()
  const values = new Float64Array(size * size)
  for (let col = 0; col < size; col++) {
    const history = (a: ReturnType<typeof arm>) => (col === 0 ? 0 : +(a.il === col) + +(a.ic === col))
    function current(a: ReturnType<typeof arm>, volts: number) {
      const i = a.g * (volts - history(a))
      if (a.il) values[a.il * size + col] = -Number(a.il === col) - 2 * a.zl * i
      if (a.ic) values[a.ic * size + col] = Number(a.ic === col) + 2 * a.zc * i
      return i
    }
    // Walk from load to source. The required input is affine in Vout.
    function input(v: number) {
      let i = 0
      for (const s of stages) {
        for (const a of s.ground) i += current(a, v)
        let g = 0,
          bias = 0
        for (const a of s.feed) {
          g += a.g
          bias += a.g * history(a)
        }
        const drop = (i + bias) / g
        for (const a of s.feed) current(a, drop)
        v += drop
      }
      return v
    }
    const zero = input(0),
      slope = input(1) - zero
    values[col] = (Number(col === 0) - zero) / slope
    input(values[col]!)
  }
  return { size, values }
}

export type Dials = Record<string, number>
export function calibratedTreble(id: string, p: Dials) {
  return id === 'programEx' && p.calibration && p.recover &&
    (!p.peak || p.peakMode !== 2) && (!p.shelf || p.shelfMode !== 1)
}
export function network(id: string, p: Dials, rate: number): Ladder {
  const steps: Step[] = []
  // Source and load occupy 0 and 7. Pads use 1 and 2. The four reactive
  // arms occupy 3–6 in front-panel order on each independent board.
  const R = (slot: number, r: number) => ({ slot, r })
  const load = p.load!,
    source = p.source!
  const w = (f: number) => 2 * rate * Math.tan(Math.PI * Math.min(0.46, f / rate))
  const add = (feed: Arm[], ground: Arm[] = []) => {
    steps.push({ feed, ground })
  }
  const end = (reference: number) => {
    steps.at(-1)!.ground.push(R(7, load))
    return { steps, makeup: p.recover ? reference : 1 }
  }
  // Relative pot travel, not an invented calibration in dB.
  const tank = (slot: number, hz: number, z: number, r: number) => ({ slot, r, l: z / w(hz), c: 1 / (z * w(hz)) })
  const pot = (x: number, floor: number) => floor + 1600 * (10 / x - 1)
  if (id === 'line') {
    // Doubly terminated high- and low-pass sections. One or two poles.
    const hp = p.rumble!,
      lp = p.hiss!,
      second = p.slope === 12
    const z = 600 * (second ? Math.SQRT2 : 2)
    add([R(0, source)])
    if (hp) add([{ slot: 3, r: 6, c: 1 / (z * w(hp)) }], second ? [{ slot: 4, r: 18, l: 600 / Math.SQRT2 / w(hp) }] : [])
    if (lp)
      add(
        [{ slot: 5, r: 18, l: z / w(lp) }],
        second ? [{ slot: 6, r: 6, c: Math.SQRT2 / (600 * w(lp)) }] : [],
      )
    return end(1 + source / load)
  }
  const extended = id === 'programEx'
  const calibrated = extended && p.calibration && p.recover
  // The bass bypass and the terminating load change the impedance seen
  // by this capacitor. Its marked corner is for the neutral 150/1200 Ω line.
  add([extended && p.hp ? { slot: 0, r: source, c: 1 / (4950 * w(p.hpHz!)) } : R(0, source)])
  if (id === 'program' || extended) {
    const feed: Arm[] = [R(1, 3600)],
      shunt: Arm[] = []
    // Bypass a lossy pad with an RL arm at the bottom and a damped
    // resonator at the top. The low cut and roll-off draw from that pad.
    // Calibrated EX uses a joint bass response after the loaded network.
    // Leave the original arms in place only for the original curve.
    if (!extended || (p.bassIn && !calibrated)) {
      if (p.lift) feed.push({ slot: 3, r: pot(p.lift, 270), l: 4200 / w(p.bass!) })
      if (p.dip) shunt.push({ slot: 4, r: pot(p.dip, 420), l: 1280 / w(p.bass! * 2.8 * 2 ** p.shift!) })
    }
    const signed = (x: number, mode: number) => (mode === 2 ? -x : mode ? x : 0)
    const peak = extended ? signed(p.peak!, p.peakMode!) : p.peak!
    const shelf = extended ? signed(p.shelf!, p.shelfMode!) : p.shelf!
    const mid = extended ? signed(p.mid!, p.midMode!) : 0
    // Keep the EX mid coil in the unused socket of the original program ladder.
    if (mid) {
      const z = mid > 0 ? 4200 : 1500
      ;(mid > 0 ? feed : shunt).push(tank(2, p.midHz!, z, pot(Math.abs(mid), 240 + p.midWidth! * 215)))
    }
    const fitted = calibratedTreble(id, p)
    if (peak && !fitted) {
      const boost = peak > 0
      let z = boost ? 3700 : 980
      let r = pot(Math.abs(peak), 160 + p.width! * 215)
      if (extended && boost && shelf < 0) {
        // Gang the treble attenuator to the resonator. At resonance the
        // tank is a resistor. For the nominal line solve |1 + Z(G+jB)|²
        // for the series Z that retains the unshelved center voltage.
        // Real terminations and the other branches still load this tap.
        const rs = pot(-shelf, 390), xc = 1150 * w(p.roll!) / w(p.air!)
        const g = 1 / 1200 + rs / (rs * rs + xc * xc), b = xc / (rs * rs + xc * xc)
        const loss = 1 + (150 + 3600 * r / (3600 + r)) / 1200
        const t = loss * loss - 1
        const pad = Math.max(50, t / (g + Math.sqrt(g * g + t * (g * g + b * b))) - 150)
        // Finite wiper travel keeps zero boost open. A higher L/C ratio
        // narrows the shoulders without retuning the center frequency.
        r = Math.max(0.2 * r, 3600 * pad / (3600 - pad))
        z *= 1 - 0.07 * shelf
      }
      ;(boost ? feed : shunt).push(tank(5, p.air!, z, r))
    }
    if (shelf && !fitted) {
      const up = shelf > 0
      ;(up ? feed : shunt).push({ slot: 6, r: pot(Math.abs(shelf), 390), c: 1 / ((up ? 4000 : 1150) * w(p.roll!)) })
    }
    add(feed, shunt)
    return end(1 + (source + 3600) / load)
  }
  if (id === 'mid') {
    const low: Arm[] = [R(1, 2700)],
      high: Arm[] = [R(2, 2700)],
      reject: Arm[] = []
    if (p.chest) low.push(tank(3, p.body!, 4100, pot(p.chest, 175)))
    if (p.scoop) reject.push(tank(4, p.hollow!, p.sharp ? 6100 : 1950, pot(p.scoop, 270)))
    if (p.bite) high.push(tank(5, p.edge!, 3150, pot(p.bite, 200)))
    add(low, reject)
    add(high)
    return end(1 + (source + 5400) / load)
  }
  // Four inductive bands sharing the same bridge and return. Neighboring
  // boosts compete for the pad. Shunts compete for the terminating load.
  const bridge: Arm[] = [R(1, 4700)],
    ground: Arm[] = []
  for (const [i, k] of ['a', 'b', 'c', 'd'].entries()) {
    const amount = p[k]!
    if (!amount) continue
    const up = amount > 0,
      z = up ? 5000 : 1400
    ;(up ? bridge : ground).push(tank(3 + i, p[k + 'Hz']!, z * p[k + 'Q']!, pot(Math.abs(amount), 310)))
  }
  add(bridge, ground)
  return end(1 + (source + 4700) / load)
}

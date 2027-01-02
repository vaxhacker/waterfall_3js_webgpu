import type { Arm, Ladder } from '@waterfallsim/studio/scene/vintage-network'
import type { Section } from '@waterfallsim/studio/scene/vintage-filter'
import type { triode } from '@waterfallsim/studio/audio/triode'

// Original normalized line stages. Full scale drives one model volt at
// unity. The parameters below describe designs, not measurements of gear.
type Cell = 'valve' | 'pair' | 'classA' | 'servo'
type Board = {
  name: string
  cell: Cell
  iron: number
  headroom: number
  current: number
  slew: number
  recovery: number
  feedback: number
  input: boolean
}
function board(
  name: string,
  cell: Cell,
  iron: number,
  headroom: number,
  current: number,
  slew: number,
  recovery: number,
  feedback: number,
  input = false,
) {
  return { name, cell, iron, headroom, current, slew, recovery, feedback, input }
}
// Magnetic knee, available swing, supply resistance factor, slew in
// V/ms, reservoir time in ms, local feedback and transformer location.
export const boards: Record<string, Board> = {
  program: board('Single triode · line output', 'valve', 1.2, 1.38, 0.36, 92, 145, 0.12),
  programEx: board('Common cathode · output iron', 'valve', 0.86, 1.6, 0.27, 105, 120, 0.2),
  mid: board('Iron input · cathode follower', 'valve', 1.46, 1.6, 0.31, 126, 87, 0.37, true),
  line: board('600 Ω line driver · push-pull', 'pair', 1.7, 2.45, 0.13, 174, 111, 0.32, true),
  bridge: board('Four tanks · Class A recovery', 'classA', 1.1, 1.8, 0.25, 106, 122, 0.22),
  classic: board('Mic iron · Class A', 'classA', 1.37, 1.45, 0.27, 91, 105, 0.15, true),
  classicEx: board('Class A · output iron', 'classA', 1.18, 1.72, 0.24, 103, 119, 0.21),
  american: board('Discrete pair · output iron', 'pair', 0.95, 1.7, 0.17, 180, 77, 0.35),
  tracking: board('Biased transistor · fast rail', 'classA', 0, 1.21, 0.22, 160, 48, 0.43),
  module: board('Line iron · discrete pair', 'pair', 1.22, 1.94, 0.18, 97, 112, 0.1, true),
  bells: board('Differential amplifier · current limit', 'servo', 0, 1.95, 0.09, 125, 69, 0.51),
  console: board('Balanced IC · servo', 'servo', 0, 2.3, 0.07, 230, 45, 0.66),
  soft: board('Valve buffer · wide output iron', 'valve', 0.74, 1.93, 0.19, 141, 165, 0.48),
  tilt: board('Class A · high feedback', 'classA', 0.53, 2, 0.1, 172, 95, 0.65),
  master: board('High headroom · DC servo', 'servo', 0, 3, 0.04, 300, 31, 0.83),
}
export interface Electronics {
  board: Board
  ladder?: Ladder
  sections: Section[]
  bias: number
  spread: number
  wear: number
  core: number
  drive: number
  pre: boolean
  socket?: { model: number; cathode: number; sag: number }
  line?: { sim: boolean; trim: number; saturate: boolean }
}

// Self-contained for the worker source. All memory belongs to one ear.
// Trapezoidal companion histories stay separate for L and C in a tank.
export function circuitChannel(rate: number, s: Electronics, valve: typeof triode) {
  const b = s.board
  const drift = s.wear,
    tolerance = s.spread
  const line = s.line
  // Reserve three offsets per socket, including the empty L or C position.
  // If we counted only the connected parts, switching in a 35 Hz coil
  // would also retune a 10 kHz coil and move the output stage's bias.
  const error = (part: number) => tolerance * Math.sin(part * 23.789)
  const stage = s.ladder ? 24 : 0
  const arm = ({ slot, r, l, c }: Arm) => {
    const resistance = r * (1 + 0.013 * error(3 * slot + 1) + 0.016 * drift)
    const zl = l ? 2 * rate * l * (1 + 0.042 * error(3 * slot + 2) - 0.03 * drift) : 0
    const zc = c ? 1 / (2 * rate * c * (1 + 0.05 * error(3 * slot + 3) - 0.12 * drift)) : 0
    const copper = l ? (5 + 18 * drift) * s.core : 0
    return { r: resistance + copper, zl, zc, z: zl, g: 1 / (resistance + copper + zl + zc), h: 0, vc: 0, vl: 0, i: 0 }
  }
  const steps =
    s.ladder?.steps
      .map((step) => ({ feed: step.feed.map(arm), shunt: step.ground.map(arm), a: 0, b: 0, c: 0, d: 0 }))
      .reverse() ?? []
  type Branch = ReturnType<typeof arm>
  const sat = (1 + drift) * s.core * 1900
  function prepare(a: Branch) {
    if (a.zl) {
      // Differential inductance at the previous branch current. Maintain
      // the voltage history when the slope changes at the magnetic knee.
      const j = a.i * sat,
        knee = (j * j) / (1 + j * j)
      a.z = a.zl * (1 - 0.52 * s.core * knee)
      a.g = 1 / (a.r + a.zc + a.z + 7 * knee)
    }
    a.h = a.vc - a.vl - a.z * a.i
  }
  function advance(a: Branch, v: number) {
    const i = (v - a.h) * a.g
    if (a.zl) a.vl = a.z * (i - a.i) - a.vl
    if (a.zc) a.vc += 2 * a.zc * i
    a.i = i
  }
  const makeup = s.ladder?.makeup ?? 1
  // Each branch current is G * (voltage - history). Accumulate the
  // affine source equation once, then commit every state at its solution.
  const ladder = (x: number, load: number) => {
    let va = 1,
      vb = 0,
      ia = load,
      ib = 0
    for (let j = 0; j < steps.length; j++) {
      const step = steps[j]!
      step.a = va
      step.b = vb
      for (let k = 0; k < step.shunt.length; k++) {
        const a = step.shunt[k]!
        prepare(a)
        ia += a.g * va
        ib += a.g * (vb - a.h)
      }
      let g = 0,
        h = 0
      for (let k = 0; k < step.feed.length; k++) {
        const a = step.feed[k]!
        prepare(a)
        g += a.g
        h += a.g * a.h
      }
      step.c = ia / g
      step.d = (ib + h) / g
      va += step.c
      vb += step.d
    }
    const y = (x - vb) / va
    for (let j = 0; j < steps.length; j++) {
      const step = steps[j]!
      for (let k = 0; k < step.shunt.length; k++) advance(step.shunt[k]!, step.a * y + step.b)
      for (let k = 0; k < step.feed.length; k++) advance(step.feed[k]!, step.c * y + step.d)
    }
    return y * makeup
  }
  const pole = (hz: number) => -Math.expm1((-2 * Math.PI * hz) / rate)
  const magnet = pole(84 * (1 + 0.08 * error(stage + 1))),
    leak = pole(26500 * (1 - 0.24 * drift)),
    dc = pole(6)
  const iron = b.iron * s.core * (1 + 0.28 * drift)
  let flux = 0,
    memory = 0,
    eddy = 0
  function transformer(x: number) {
    if (!iron) return x
    flux += magnet * (x - flux)
    // A bounded play operator retains the last reversal within a
    // coercive band. Remove static remanence at the coupling capacitor.
    const field = flux * iron,
      width = 0.031 + 0.049 * drift
    memory = Math.max(field - width, Math.min(field + width, memory))
    const v = x + 0.44 * ((Math.tanh(field) + 0.19 * Math.min(1, iron) * Math.tanh(memory - field)) / iron - flux)
    eddy += leak * (v - eddy)
    return v + (0.21 + 0.31 * drift) * Math.min(1, iron) * (eddy - v)
  }
  const state = new Float64Array(2 * s.sections.length)
  const knee = b.headroom * (1 + 0.023 * error(stage + 2) - 0.12 * drift)
  const bias = s.bias * 0.38 + 0.016 * error(stage + 3) - 0.07 * drift
  const slew = ((b.slew * 1000) / rate) * (1 - 0.28 * drift)
  const attack = pole(47),
    release = -Math.expm1(-1000 / (rate * b.recovery * (1 + 0.5 * drift))),
    biasRate = pole(10)
  let supply = 0,
    block = 0,
    output = 0,
    offset = 0
  function filter(x: number) {
    if (steps.length) x = ladder(x, supply * b.current * 0.00018)
    for (let j = 0; j < s.sections.length; j++) {
      const q = s.sections[j]!,
        k = j * 2,
        y = q[0] * x + state[k]!
      state[k] = q[1] * x - q[3] * y + state[k + 1]!
      state[k + 1] = q[2] * x - q[4] * y
      // Each active cell draws on the same supply. Limit the incremental
      // voltage demanded by a band, outside its linear pole recursion.
      const delta = y - x,
        swing = (3 * knee) / (1 + supply * b.current)
      if (steps.length || (line && !line.sim)) x = y
      else x += delta / Math.sqrt(1 + (delta / swing) ** 2)
    }
    return x
  }
  // Available input current limits how quickly the driver can charge its
  // capacitance. Estimate the voltage excursion, with slower recovery when
  // a loud note ends. The second pole keeps rectifier ripple out of the
  // control. Below half the headroom the extra loading is zero.
  const charge = pole(1100),
    drain = pole(22),
    margin = 0.5 * knee,
    chargingTime = 1.5 / slew
  let envelope = 0,
    excursion = 0,
    capacitor = 0
  const singleIdle = Math.tanh(0.28 + bias),
    pairIdle2 = Math.tanh(0.41 + 0.4 * bias) ** 2
  function amp(x: number) {
    const level = Math.abs(x)
    envelope += (level > envelope ? charge : drain) * (level - envelope)
    excursion += charge * (envelope - excursion)
    if (excursion > margin) {
      // RC time in internal samples. Solve (1-g)/g² = tau² for the
      // positive one-pole coefficient, preserving low-frequency droop.
      const tau = (excursion - margin) * chargingTime
      x = capacitor + (2 * (x - capacitor)) / (1 + Math.sqrt(1 + 4 * tau * tau))
    }
    capacitor = x
    const rail = knee / (1 + supply * b.current)
    const u = x / rail,
      z = bias - block
    let current: number
    if (b.cell === 'valve') {
      const idle = Math.max(0.23, 1 + z),
        grid = Math.max(0, idle + u)
      const plate = (grid * Math.sqrt(grid) - idle * Math.sqrt(idle)) / (1.5 * Math.sqrt(idle))
      current = Math.tanh(plate)
      block += biasRate * (Math.min(0.5, 0.18 * Math.max(0, grid - 1.4)) - block)
    } else if (b.cell === 'classA') {
      // tanh addition identities. Apply the fixed operating point after
      // the one nonlinear evaluation, including for the opposed devices.
      const t = Math.tanh(u)
      current = t / (1 + t * singleIdle)
    } else if (b.cell === 'pair') {
      const t = Math.tanh(u)
      current = t / (1 - t * t * pairIdle2)
    } else {
      const asym = u > 0 ? 1 + z * 0.3 : 1 - z * 0.3
      const squared = (u / asym) ** 2
      current = u / Math.sqrt(Math.sqrt(1 + squared * squared))
    }
    // Finite feedback linearizes the knee. A bounded current sink and
    // slow reservoir recovery retain the effect of a previous loud note.
    const command = rail * 1.55 * Math.tanh((current + b.feedback * (u - current)) / 1.55)
    output += Math.max(-slew, Math.min(slew, command - output))
    const draw = Math.min(3, (output / rail) ** 2 + 0.12 * Math.abs(command - output))
    supply += (draw > supply ? attack : release) * (draw - supply)
    return output
  }
  if (s.socket) {
    // The whole board is already oversampled. Run the shared grid, plate
    // and reservoir solve at that rate without a second resampling delay.
    const tube = valve(rate)
    tube.set(s.socket.model, 0, s.socket.cathode, s.socket.sag)
    // Pad the high-gain AX harder to keep the grid out of deep overload
    // on bright peaks. Restore the pad loss before the line transformer.
    // The valve includes its own coupling capacitors.
    const pad = s.socket.model === 1 ? 0.3 : 0.75
    return (sample: number) => {
      const x = filter(sample * s.drive)
      return transformer(tube.tick(pad * x) / pad) / s.drive
    }
  }
  if (line) {
    // The output pot is between the Class A driver and the winding. The
    // independent soft knee sees the actual outgoing level, after trim.
    return (sample: number) => {
      let x = filter(sample * s.drive)
      if (line.sim) {
        x = transformer(amp(x) * line.trim)
        offset += dc * (x - offset)
        x = (x - offset) / s.drive
      } else x *= line.trim
      if (!line.saturate) return x
      const square = x * x
      return x / Math.sqrt(Math.sqrt(1 + square * square))
    }
  }
  return (sample: number) => {
    let x = sample * s.drive
    if (b.input) x = transformer(x)
    x = s.pre ? filter(amp(x)) : amp(filter(x))
    if (!b.input) x = transformer(x)
    offset += dc * (x - offset)
    return (x - offset) / s.drive
  }
}

// Passive network solver from vintage-network. Only the amp supplies a circuit here.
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

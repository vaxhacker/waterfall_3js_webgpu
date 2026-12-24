import type { Settings } from './settings'

type Push = { across: number; size: number; launch: number }

/** Heavy pushes of water sent over the lip by hand. Each remembers when it
 * left on the water's own clock, in flights, so pause holds it and reverse
 * lifts it back. Like drops in the air, they are not saved with a scene. */
export class Surges {
  /** The ninth takes the place of the oldest. */
  static readonly most = 8
  /** Flights between the river's own surges, small and large, as in surge.wgsl. */
  static readonly spacing = [.06, .14] as const
  private readonly sent: Push[] = []
  private readonly data = Array<number>(8 + 4 * Surges.most).fill(0)
  clear() {
    this.sent.length = 0
  }
  copy(other: Surges) {
    this.sent.splice(0, Infinity, ...other.sent)
  }
  send(across: number, size: number, launch: number) {
    this.sent.push({ across: Math.max(-1, Math.min(1, across)), size: Math.max(.5, Math.min(2, size)), launch })
    if (this.sent.length > Surges.most) this.sent.shift()
  }
  /** The two settings and the clock, then four numbers for each push in the
   * air, oldest first: place on the lip, flights since it left, size and a
   * seed. A size of 0 ends the list. The shader counts in short floats, which
   * step visibly after hours, so it gets the clock without its long whole part.
   * The noise repeats every 512, and so may the clock. */
  uniforms(s: Settings, cycles: number) {
    const { data } = this
    const whole = (x: number) => [Math.floor(x), x - Math.floor(x)]
    const head = [s.surgeSize, s.surgeRate, cycles - 512 * Math.floor(cycles / 512), 0,
      ...Surges.spacing.flatMap((spacing) => whole(cycles / spacing))]
    data.fill(0)
    head.forEach((value, i) => { data[i] = value })
    let end = head.length
    for (const { across, size, launch } of this.sent) {
      const flown = cycles - launch
      // The tail has left the falls after another flight and a half.
      if (flown <= 0 || flown > 2.5) continue
      for (const value of [across, flown, size, (Math.abs(launch) * 397 + across * 53 + 53) % 512]) data[end++] = value
    }
    return data
  }
}

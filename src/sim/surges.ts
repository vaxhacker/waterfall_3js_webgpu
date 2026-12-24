import { fallTime } from './nappe'
import type { Settings } from './settings'
import { surgeLook, surgeLooks, surgeSeconds } from './surge-kinds'

type Push = { across: number; size: number; launch: number }

/** Heavy pushes of water sent over the lip by hand. Each remembers when it
 * left on the water's own clock, in flights, so pause holds it and reverse
 * lifts it back. Like drops in the air, they are not saved with a scene. */
export class Surges {
  /** The ninth takes the place of the oldest. */
  static readonly most = 8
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
  /** Size, pace and the clock, then four numbers for each push in the air,
   * oldest first: place on the lip, flights since it left, size and a seed. A
   * size of 0 ends the list. The numbers of the chosen kind come last. The
   * shader counts in short floats, which step visibly after hours, so it gets
   * the clock without its long whole part. The noise repeats every 512, and so
   * may the clock. A kind that falls slower than the water counts in its own time. */
  uniforms(s: Settings, cycles: number, seconds: number) {
    const { data } = this
    const { small, large } = surgeLooks[s.surgeKind]
    const own = surgeSeconds(s), water = fallTime(s)
    const clock = own > water ? seconds / own : cycles
    // Flights of the water in flights of the kind.
    const pace = water / own
    const whole = (x: number) => [Math.floor(x), x - Math.floor(x)]
    const head = [s.surgeSize, s.surgeRate, clock - 512 * Math.floor(clock / 512), 0,
      ...[small, large].flatMap(([spacing]) => whole(clock / spacing))]
    data.fill(0)
    head.forEach((value, i) => { data[i] = value })
    let end = head.length
    for (const { across, size, launch } of this.sent) {
      const flown = (cycles - launch) * pace
      // The tail has left the falls after another flight and a half.
      if (flown <= 0 || flown > 2.5) continue
      for (const value of [across, flown, size, (Math.abs(launch) * 397 + across * 53 + 53) % 512]) data[end++] = value
    }
    return [...data, ...surgeLook(s)]
  }
}

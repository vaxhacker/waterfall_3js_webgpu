import { airTime } from './nappe'
import type { Settings } from './settings'
import { calmPattern, pushesApart } from './surge-pattern'
import { calmSurges, surgeLook, surgeLooks, surgeSeconds } from './surge-kinds'

/** A push in the air: place on the lip, flights since it left, size and a seed. */
type Flying = [across: number, flown: number, size: number, seed: number]
type Push = { across: number; size: number; launch: number }
type Pattern = ReturnType<typeof calmPattern>

/** Heavy pushes of water sent over the lip by hand. Each remembers when it
 * left on the water's own clock, in flights, so pause holds it and reverse
 * lifts it back. Like drops in the air, they are not saved with a scene. */
export class Surges {
  /** The ninth takes the place of the oldest. */
  static readonly most = 8
  /** Seconds between two at one place. */
  static readonly apart = pushesApart
  private readonly sent: Push[] = []
  /** Rounds of the repeating pattern since the scene began. The rest after the
   * point is how far the present one has come. */
  turn = 0
  /** Falls of the chosen kind since the scene began, each as long as it took then. */
  private flights = 0
  private seconds = 0
  private readonly data = Array<number>(8 + 4 * Surges.most).fill(0)
  clear() {
    this.sent.length = this.turn = this.flights = this.seconds = 0
  }
  /** Follows the clock of the falls, which stops with pause and runs back in
   * reverse. Counting rounds and falls keeps the water in place while the round
   * or the time of a fall changes. */
  advance(s: Settings, seconds: number) {
    this.turn += (seconds - this.seconds) / calmPattern(s.surgePattern, s.surgeRound).round
    this.flights += (seconds - this.seconds) / surgeSeconds(s)
    this.seconds = seconds
  }
  copy(other: Surges) {
    this.sent.splice(0, Infinity, ...other.sent)
    this.turn = other.turn
    this.flights = other.flights
    this.seconds = other.seconds
  }
  /** Fronts that follow each other too fast at one place flicker. So a second
   * push within `apart` flights waits for its turn, and while one waits there
   * the place takes no more. Another place is at least `beside` away. */
  send(across: number, size: number, launch: number, apart = 0, beside = 0) {
    const place = Math.max(-1, Math.min(1, across))
    const near = this.sent.filter((push) => Math.abs(push.across - place) < beside && Math.abs(push.launch - launch) < apart)
    if (near.some((push) => push.launch > launch)) return
    if (this.sent.length === Surges.most) this.sent.shift()
    const start = near.reduce((last, push) => Math.max(last, push.launch + apart), launch)
    // Oldest first, so it goes before those that wait longer.
    const later = this.sent.findIndex((push) => push.launch > start && push.launch <= launch + apart)
    this.sent.splice(later < 0 ? this.sent.length : later, 0, { across: place, size: Math.max(.5, Math.min(2, size)), launch: start })
  }
  /** Size, pace and the clock, then four numbers for each push in the air,
   * oldest first: place on the lip, flights since it left, size and a seed. A
   * size of 0 ends the list. The numbers of the chosen kind come last. The
   * shader counts in short floats, which step visibly after hours, so it gets
   * the clock without its long whole part. The noise repeats every 512, and so
   * may the clock. A kind that falls slower than the water counts in its own
   * time. Sliders, an LFO, a macro or a saved scene can ask for more than is
   * calm, and all of it passes here. */
  uniforms(s: Settings, cycles: number, seconds: number) {
    const { data } = this
    const { small, large, seconds: least } = surgeLooks[s.surgeKind], { surgeSize, surgeRate, surgeTail } = calmSurges(s)
    const own = surgeSeconds(s), water = airTime(s)
    const clock = least ? this.flights + (seconds - this.seconds) / own : cycles
    // The clock runs on between two steps, and a saved scene may open paused.
    const pattern = calmPattern(s.surgePattern, s.surgeRound), turn = this.turn + (seconds - this.seconds) / pattern.round
    // Flights of the water in flights of the kind.
    const pace = water / own
    const whole = (x: number) => [Math.floor(x), x - Math.floor(x)]
    const head = [surgeSize, surgeRate, clock - 512 * Math.floor(clock / 512), 0,
      ...[small, large].flatMap(([spacing]) => whole(clock / spacing))]
    data.fill(0)
    head.forEach((value, i) => { data[i] = value })
    let end = head.length
    for (const push of this.flying(pattern, surgeSize, cycles, turn, pace, own)) for (const value of push) data[end++] = value
    return [...data, ...surgeLook(s, surgeTail)]
  }
  /** The pushes in the air, oldest first. */
  private flying({ pushes, round: length }: Pattern, surgeSize: number, cycles: number, turn: number, pace: number, own: number) {
    // The tail has left the falls after another flight and a half.
    const last = 2.5
    const list = this.sent.map(({ across, size, launch }): Flying =>
      [across, (cycles - launch) * pace, size, (Math.abs(launch) * 397 + across * 53 + 53) % 512])
      .filter(([, flown]) => flown > 0 && flown <= last)
    if (!pushes.length) return list
    // The same place and moment comes down in every round. What is in the air
    // follows from the clock alone, so a photo and a saved scene show it too.
    const size = Math.max(.5, Math.min(2, surgeSize))
    pushes.forEach(({ across, moment }, i) => {
      for (let round = Math.floor(turn - moment / 100); ; round--) {
        const flown = (turn - moment / 100 - round) * length / own
        if (flown > last) break
        if (flown > 0) list.push([across / 100, flown, size, Math.abs(round * 31 + i * 97 + 53) % 512])
      }
    })
    list.sort((a, b) => b[1] - a[1]).splice(0, list.length - Surges.most)
    const waits = Math.min(...pushes.map(({ moment }) => Math.ceil(turn - moment / 100) - turn + moment / 100))
    this.fadeOldest(list, waits * length / own, last)
    return list
  }
  /** The next push of the pattern takes the place of the oldest. On tall falls
   * that one may still be in sight, so it dwindles before it goes. */
  private fadeOldest(list: Flying[], next: number, last: number) {
    const [oldest] = list
    if (!oldest || list.length < Surges.most) return
    if (oldest[1] + next < last) oldest[2] *= Math.max(.01, Math.min(1, next / Math.min(.35, list.at(-1)![1] + next)))
  }
}

import { airTime } from './nappe'
import type { Settings } from './settings'
import { calmRepeat, pushesApart } from './surge-pattern'
import { calmSurges, surgeLook, surgeLooks, surgeSeconds } from './surge-kinds'

/** A push in the air: place on the lip, flights since it left, size and a seed. */
type Flying = [across: number, flown: number, size: number, seed: number]
type Push = { across: number; size: number; launch: number }
/** What the repeating pushes keep time with: a round, and one of their falls in seconds. */
type Beat = ReturnType<typeof calmRepeat> & { text: string; own: number }
/** A push of the pattern in one of the rounds, the nth at its place, with the
 * flights since it left and a seed. */
type Repeating = { across: number; round: number; nth: number; flown: number; seed: number }
/** Those that left before the turn `since`, as they fall on after a change. */
type Carried = { since: number; pushes: readonly Repeating[] }
const nothing: Carried = { since: -Infinity, pushes: [] }
const beatOf = (s: Settings): Beat => ({ ...calmRepeat(s), text: s.surgePattern, own: surgeSeconds(s) })
/** Flights until a push has left the falls, its tail included. */
const last = 2.5

/** In any order, because another round can bring them in another one. */
const places = ({ pushes }: Beat) => pushes.map(({ across }) => across).sort((a, b) => a - b).join()
const samePlaces = (a: Beat, b: Beat) => places(a) === places(b)
/** They are remembered for a round longer than they are seen, because what they
 * hold back, up to a round behind them, is in the air as long. */
const fallOn = (pushes: readonly Repeating[], { round, own }: Beat, seconds: number) =>
  pushes.map((push) => ({ ...push, flown: push.flown + seconds / own })).filter(({ flown }) => flown <= last + round / own)
const nthAt = (pushes: Beat['pushes'], i: number) => pushes.filter(({ across }, j) => j < i && across === pushes[i]!.across).length
/** Whether a push leaves in that round. A shorter round gives some a later
 * moment. One that had left before the change does not leave again then, and
 * none follows too soon on those that had. */
const leaves = ({ pushes, round: length, own, speed }: Beat, before: readonly Repeating[], turn: number, i: number, round: number) => {
  const { across, moment } = pushes[i]!, flown = (turn - moment / 100 - round) * length / own
  return !before.some((push) => {
    const away = Math.abs(push.flown - flown) * own / speed
    return away > 1e-6 && away < pushesApart - 1e-6 || push.round === round && push.across === across / 100 && push.nth === nthAt(pushes, i)
  })
}
/** The same place and moment comes down in every round: those that are still in
 * the air, and before them what falls on from before a change. */
function repeating(beat: Beat, turn: number, { since, pushes: before }: Carried) {
  const { pushes, round: length, own } = beat, list = [...before]
  pushes.forEach(({ across, moment }, i) => {
    for (let round = Math.floor(turn - moment / 100); round + moment / 100 > since; round--) {
      const flown = (turn - moment / 100 - round) * length / own
      if (flown > last) break
      if (flown > 0 && leaves(beat, before, turn, i, round))
        list.push({ across: across / 100, round, nth: nthAt(pushes, i), flown, seed: Math.abs(round * 31 + i * 97 + 53) % 512 })
    }
  })
  return list
}

/** Heavy pushes of water sent over the lip by hand. Each remembers when it
 * left on the water's own clock, in flights, so pause holds it and reverse
 * lifts it back. Like drops in the air, they are not saved with a scene. */
export class Surges {
  /** The ninth takes the place of the oldest. */
  static readonly most = 8
  /** Seconds on screen between two at one place. */
  static readonly apart = pushesApart
  private readonly sent: Push[] = []
  /** Rounds of the repeating pattern since the scene began. The rest after the
   * point is how far the present one has come. */
  turn = 0
  /** Falls of the chosen kind since the scene began, each as long as it took then. */
  private flights = 0
  private seconds = 0
  private beat?: Beat | undefined
  private carried = nothing
  private readonly data = Array<number>(8 + 4 * Surges.most).fill(0)
  clear() {
    this.sent.length = this.turn = this.flights = this.seconds = 0
    this.beat = undefined
    this.carried = nothing
  }
  /** Follows the clock of the falls, which stops with pause and runs back in
   * reverse. Counting rounds and falls keeps the water in place while the round
   * or the time of a fall changes. */
  advance(s: Settings, seconds: number) {
    const beat = beatOf(s), passed = seconds - this.seconds, { since, pushes } = this.carry(beat)
    this.turn += passed / beat.round
    this.flights += passed / beat.own
    this.seconds = seconds
    this.beat = beat
    // Reverse has lifted all of them back over the lip by then. Forwards they
    // are gone after a while, and what they held back too. From then on the
    // clock knows them all again, also for a later reverse.
    const over = this.turn < since || (this.turn - since - 1) * beat.round > last * beat.own
    this.carried = over ? nothing : { since, pushes: fallOn(pushes, beat, passed) }
  }
  copy(other: Surges) {
    this.sent.splice(0, Infinity, ...other.sent)
    this.turn = other.turn
    this.flights = other.flights
    this.seconds = other.seconds
    this.beat = other.beat
    this.carried = other.carried
  }
  /** The clock alone says where the repeating pushes are, so a photo and a
   * saved scene show the same ones. But where a round or a fall takes another
   * time from now on, those in the air would jump. They fall on from where they
   * were instead, and the clock has only the later ones. */
  private carry(beat: Beat): Carried {
    const { beat: before, turn, carried } = this
    // Pushes that are put somewhere else show there at once.
    if (!before || before.text !== beat.text && !samePlaces(before, beat)) return nothing
    if (before.round !== beat.round || before.own !== beat.own || before.speed !== beat.speed) return { since: turn, pushes: repeating(before, turn, carried) }
    return before.text === beat.text ? carried : nothing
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
    const beat = beatOf(s), { own } = beat, water = airTime(s), passed = seconds - this.seconds
    const clock = least ? this.flights + passed / own : cycles
    // The clock runs on between two steps, and a saved scene may open paused.
    const turn = this.turn + passed / beat.round, { since, pushes } = this.carry(beat), before = fallOn(pushes, beat, passed)
    const again = repeating(beat, turn, { since, pushes: before })
    // Flights of the water in flights of the kind.
    const pace = water / own
    const whole = (x: number) => [Math.floor(x), x - Math.floor(x)]
    const head = [surgeSize, surgeRate, clock - 512 * Math.floor(clock / 512), 0,
      ...[small, large].flatMap(([spacing]) => whole(clock / spacing))]
    data.fill(0)
    head.forEach((value, i) => { data[i] = value })
    let end = head.length
    for (const push of this.flying(beat, before, again, surgeSize, cycles, turn, pace)) for (const value of push) data[end++] = value
    return [...data, ...surgeLook(s, surgeTail)]
  }
  /** The pushes in the air, oldest first. */
  private flying(beat: Beat, before: readonly Repeating[], again: readonly Repeating[], surgeSize: number, cycles: number, turn: number, pace: number) {
    const { pushes, round: length, own } = beat
    const list = this.sent.map(({ across, size, launch }): Flying =>
      [across, (cycles - launch) * pace, size, (Math.abs(launch) * 397 + across * 53 + 53) % 512])
      .filter(([, flown]) => flown > 0 && flown <= last)
    if (!pushes.length) return list
    const size = Math.max(.5, Math.min(2, surgeSize))
    for (const { across, flown, seed } of again) if (flown > 0 && flown <= last) list.push([across, flown, size, seed])
    list.sort((a, b) => b[1] - a[1]).splice(0, list.length - Surges.most)
    const waits = Math.min(...pushes.map(({ moment }, i) => {
      let round = Math.ceil(turn - moment / 100)
      while (!leaves(beat, before, turn, i, round)) round++
      return round - turn + moment / 100
    }))
    this.fadeOldest(list, waits * length / own)
    return list
  }
  /** The next push of the pattern takes the place of the oldest. On tall falls
   * that one may still be in sight, so it dwindles before it goes. */
  private fadeOldest(list: Flying[], next: number) {
    const [oldest] = list
    if (!oldest || list.length < Surges.most) return
    if (oldest[1] + next < last) oldest[2] *= Math.max(.01, Math.min(1, next / Math.min(.35, list.at(-1)![1] + next)))
  }
}

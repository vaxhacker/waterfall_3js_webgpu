import type { CascadeTransit } from './cascade'
import type { Settings } from './settings'
import { calmRepeat, pushesApart } from './surge-pattern'
import { calmSurges, surgeLook, surgeLooks, surgeSeconds } from './surge-kinds'

/** A push in the air: place on the lip, flights since it left, size and a seed. */
type Flying = [across: number, flown: number, size: number, seed: number]
/** One sent by hand, and the count of falls at which it leaves. */
type Push = { across: number; size: number; launch: number; seed: number }
/** What the repeating pushes keep time with: a round, and one of their falls in seconds. */
type Beat = ReturnType<typeof calmRepeat> & { text: string; own: number }
/** A push of the pattern in one of the rounds, the nth at its place, with the
 * flights since it left and a seed. */
type Repeating = { across: number; round: number; nth: number; flown: number; seed: number }
/** Those that left before the turn `since`, as they fall on after a change, or
 * climb back in reverse. */
type Carried = { since: number; pushes: readonly Repeating[] }
/** A count of rounds, and the moments whose pushes keep to it. */
type Clock = { turn: number; after: number; until: number }
const nothing: Carried = { since: -Infinity, pushes: [] }
const beatOf = (s: Settings): Beat => ({ ...calmRepeat(s), text: s.surgePattern, own: surgeSeconds(s) })
/** Flights until a push has left the falls, its tail included. */
const last = 2.5

/** In any order, because another round can bring them in another one. */
const places = ({ pushes }: Beat) => pushes.map(({ across }) => across).sort((a, b) => a - b).join()
const samePlaces = (a: Beat, b: Beat) => places(a) === places(b)
/** They are remembered for a round longer than they are seen, because what they
 * hold back, up to a round behind them, is in the air as long. The one that
 * landed last always stays, so that reverse knows where the others are. */
function fallOn(pushes: readonly Repeating[], { round, own }: Beat, seconds: number) {
  const all = pushes.map((push) => ({ ...push, flown: push.flown + seconds / own }))
  const landed = Math.min(...all.map(({ flown }) => flown > last ? flown : Infinity))
  return all.filter(({ flown }) => flown <= Math.max(last + round / own, landed))
}
const nthAt = (pushes: Beat['pushes'], i: number) => pushes.filter(({ across }, j) => j < i && across === pushes[i]!.across).length
/** The turn at which the pattern sends a push over the lip. */
const leftAt = ({ pushes }: Beat, { across, round, nth }: Repeating) => round + pushes.filter((push) => push.across / 100 === across)[nth]!.moment / 100
const oldest = (pushes: readonly Repeating[]) => pushes.reduce((a, b) => b.flown > a.flown ? b : a)
/** The turn at which this push is where it is. */
const turnOf = (beat: Beat, push: Repeating) => leftAt(beat, push) + push.flown * beat.own / beat.round
/** After a change the clock of the falls has the later pushes. The ones that had
 * landed by then come back in reverse, behind the oldest that is remembered. */
function clocks(beat: Beat, turn: number, { since, pushes }: Carried): Clock[] {
  const clock = { turn, after: since, until: Infinity }
  if (!pushes.length) return [clock]
  const before = oldest(pushes)
  return [clock, { turn: turnOf(beat, before), after: -Infinity, until: leftAt(beat, before) }]
}
/** The i-th push of the pattern in that round, wherever it is at this turn. */
const pushAt = ({ pushes, round: length, own }: Beat, turn: number, i: number, round: number): Repeating => {
  const { across, moment } = pushes[i]!
  return { across: across / 100, round, nth: nthAt(pushes, i), flown: (turn - moment / 100 - round) * length / own, seed: Math.abs(round * 31 + i * 97 + 53) % 512 }
}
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
 * the air or landed within a round, and before them what falls on from before a
 * change. */
function repeating(beat: Beat, now: number, carried: Carried) {
  const { pushes, round: length, own } = beat, { pushes: before } = carried, list = [...before]
  for (const { turn, after, until } of clocks(beat, now, carried)) pushes.forEach(({ moment }, i) => {
    for (let round = Math.floor(Math.min(turn, until) - moment / 100); round + moment / 100 > after; round--) {
      const push = pushAt(beat, turn, i, round)
      if (push.flown > last + length / own) break
      if (push.flown > 0 && round + moment / 100 < until && leaves(beat, before, turn, i, round)) list.push(push)
    }
  })
  return list
}
/** The next ones to leave, in reverse as if the water fell again. More than one
 * when they leave at the same moment. */
function nextOnes(beat: Beat, now: number, carried: Carried) {
  const { pushes } = beat, { pushes: before } = carried, waiting = before.filter(({ flown }) => flown <= 0)
  for (const { turn, after, until } of clocks(beat, now, carried)) pushes.forEach(({ moment }, i) => {
    let round = Math.ceil(Math.max(turn, after) - moment / 100)
    while (round + moment / 100 <= after || round + moment / 100 < until && !leaves(beat, before, turn, i, round)) round++
    if (round + moment / 100 < until) waiting.push(pushAt(beat, turn, i, round))
  })
  const { flown } = oldest(waiting)
  return waiting.filter((push) => push.flown > flown - 1e-6)
}

/** Heavy pushes of water sent over the lip by hand. Each remembers when it left
 * by the count of falls, so pause holds it, reverse lifts it back, and it keeps
 * its place when a fall takes another time. Like drops in the air, they are not
 * saved with a scene. */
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
  /** The same for the pushes sent by hand. A scene that is opened has run for a
   * while, so those sent before its first step count from the second it had. */
  private falls = 0
  private opened = 0
  private seconds = 0
  private beat?: Beat | undefined
  private carried = nothing
  private readonly data = Array<number>(8 + 4 * Surges.most).fill(0)
  clear() {
    this.sent.length = this.turn = this.flights = this.falls = this.opened = this.seconds = 0
    this.beat = undefined
    this.carried = nothing
  }
  /** Follows the clock of the falls, which stops with pause and runs back in
   * reverse. Counting rounds and falls keeps the water in place while the round
   * or the time of a fall changes. */
  advance(s: Settings, seconds: number) {
    const beat = beatOf(s), passed = seconds - this.seconds, { turn, since, pushes } = this.carry(beat, passed)
    this.turn = turn + passed / beat.round
    this.flights += passed / beat.own
    this.falls = this.fallsAt(seconds, beat.own)
    this.seconds = seconds
    this.beat = beat
    this.carried = { since, pushes: fallOn(pushes, beat, passed) }
    this.forget(beat)
  }
  private fallsAt(seconds: number, own: number) {
    return this.falls + (seconds - (this.beat ? this.seconds : this.opened)) / own
  }
  /** The leading edges that crossed the foot on this forward tick. Use the
   * same eight pushes as the sheet, including waiting, carried and fading
   * ones. The half-open interval gives an exact crossing to just one tick. */
  arriving(s: Settings, dt: number) {
    const { beat, sent, falls } = this
    if (!beat || s.fallDirection <= 0 || !sent.length && !beat.pushes.length) return
    const span = dt * s.fallDirection / beat.own
    const crossed = (flown: number) => flown >= 1 - 1e-9 && flown < 1 - 1e-9 + span
    if (!beat.pushes.length && !sent.some(push => crossed(falls - push.launch))) return
    const list = this.flying(beat, this.carried, beat.pushes.length ? calmSurges(s).surgeSize : 0, falls, this.turn)
    return list.filter(([, flown]) => crossed(flown))
  }
  /** After a while those from before a change have landed, and what they held back
   * too. Or reverse has lifted all of them over the lip, and the clock goes on
   * from the ones that climb behind them. From then on it knows every push. */
  private forget(beat: Beat) {
    const { turn, carried: { since, pushes } } = this
    if (!pushes.length) return
    const before = oldest(pushes)
    if (before.flown <= 0) this.turn = turnOf(beat, before)
    else if ((turn - since - 1) * beat.round <= last * beat.own || pushes.some(({ flown }) => flown <= last)) return
    this.carried = nothing
  }
  copy(other: Surges) {
    this.sent.splice(0, Infinity, ...other.sent)
    this.turn = other.turn
    this.flights = other.flights
    this.falls = other.falls
    this.opened = other.opened
    this.seconds = other.seconds
    this.beat = other.beat
    this.carried = other.carried
  }
  /** The clock alone says where the repeating pushes are, so a photo and a
   * saved scene show the same ones. But where a round or a fall takes another
   * time from now on, those in the air would jump. They fall on from where they
   * were instead, and the clock has only the later ones. */
  private carry(beat: Beat, passed: number): Carried & { turn: number } {
    const { beat: before, turn, carried } = this
    // Pushes that are put somewhere else show there at once.
    if (!before?.pushes.length || before.text !== beat.text && !samePlaces(before, beat)) return { ...nothing, turn }
    if (before.round === beat.round && before.own === beat.own && before.speed === beat.speed) return { ...before.text === beat.text ? carried : nothing, turn }
    const all = repeating(before, turn, carried)
    if (passed < 0) {
      // In reverse the last ones that went over the lip stay the next. The clock
      // keeps to them, and has only those that come after them.
      const next = nextOnes(before, turn, carried), since = leftAt(beat, next[0]!)
      return { turn: turnOf(beat, next[0]!), since, pushes: [...new Set([...all, ...next])].filter((push) => push.flown > 0 || leftAt(beat, push) <= since) }
    }
    // When the water falls again, it comes down first.
    return { turn, since: Math.max(turn, ...all.filter(({ flown }) => flown <= 0).map((push) => leftAt(beat, push))), pushes: all }
  }
  /** Fronts that follow each other too fast at one place flicker. So a second
   * push within `apart` flights waits for its turn, and while one waits there
   * the place takes no more. Another place is at least `beside` away. The water
   * has flown so many `cycles` by now, and flies `pace` in one fall of the kind. */
  send(across: number, size: number, { seconds, cycles }: Pick<CascadeTransit, 'seconds' | 'cycles'>, pace = 1, apart = 0, beside = 0) {
    if (!this.beat) this.opened = seconds
    const { falls: launch } = this, place = Math.max(-1, Math.min(1, across))
    const near = this.sent.filter((push) => Math.abs(push.across - place) < beside && Math.abs(push.launch - launch) < apart)
    if (near.some((push) => push.launch > launch)) return
    if (this.sent.length === Surges.most) this.sent.shift()
    const start = near.reduce((last, push) => Math.max(last, push.launch + apart), launch)
    // Oldest first, so it goes before those that wait longer.
    const later = this.sent.findIndex((push) => push.launch > start && push.launch <= launch + apart)
    this.sent.splice(later < 0 ? this.sent.length : later, 0, { across: place, size: Math.max(.5, Math.min(2, size)), launch: start,
      seed: (Math.abs(cycles + (start - launch) * pace) * 397 + place * 53 + 53) % 512 })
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
    const beat = beatOf(s), { own } = beat, passed = seconds - this.seconds
    const clock = least ? this.flights + passed / own : cycles
    // The clock runs on between two steps, and a saved scene may open paused.
    const { turn: from, since, pushes } = this.carry(beat, passed), turn = from + passed / beat.round, carried = { since, pushes: fallOn(pushes, beat, passed) }
    const whole = (x: number) => [Math.floor(x), x - Math.floor(x)]
    const head = [surgeSize, surgeRate, clock - 512 * Math.floor(clock / 512), 0,
      ...[small, large].flatMap(([spacing]) => whole(clock / spacing))]
    data.fill(0)
    head.forEach((value, i) => { data[i] = value })
    let end = head.length
    for (const push of this.flying(beat, carried, surgeSize, this.fallsAt(seconds, own), turn)) for (const value of push) data[end++] = value
    return [...data, ...surgeLook(s, surgeTail)]
  }
  /** The pushes in the air, oldest first. */
  private flying(beat: Beat, carried: Carried, surgeSize: number, falls: number, turn: number) {
    const list = this.sent.map(({ across, size, launch, seed }): Flying => [across, falls - launch, size, seed])
      .filter(([, flown]) => flown > 0 && flown <= last)
    if (!beat.pushes.length) return list
    const size = Math.max(.5, Math.min(2, surgeSize))
    const falling = repeating(beat, turn, carried).filter(({ flown }) => flown > 0 && flown <= last)
    for (const { across, flown, seed } of falling) list.push([across, flown, size, seed])
    list.sort((a, b) => b[1] - a[1]).splice(0, list.length - Surges.most)
    this.fadeOldest(list, nextOnes(beat, turn, carried), Math.min(...falling.map(({ flown }) => flown)))
    return list
  }
  /** The next pushes of the pattern take the places of the oldest, one each. On
   * tall falls those may still be in sight, so they dwindle before they go. Each
   * begins when the last of the pattern left, or a later one sent by hand put it
   * in line. */
  private fadeOldest(list: Flying[], next: readonly Repeating[], left: number) {
    const wait = -next[0]!.flown, gone = Math.max(0, list.length + next.length - Surges.most)
    for (const [i, push] of list.slice(0, gone).entries()) {
      const since = Math.min(left, list.at(i - gone)![1])
      if (push[1] + wait < last) push[2] *= Math.max(.01, Math.min(1, wait / Math.min(.35, since + wait)))
    }
  }
}

/** The order in which a tap on the shelf fills the places. */
const best = [0, 6, 1, 4, 5, 2, 7, 3]

interface Hand<T> {
  piece: T
  /** What stood where before the hand took this one. */
  before: readonly (T | null)[]
  /** The place it came from, or null for one from the shelf. */
  home: number | null
  over: number | null
}

/** What stands in each place, and how a boulder in the hand changes it.
 * Whatever it shows is what stays when the hand lets go. */
export class BoulderPile<T extends object> {
  at: (T | null)[]
  hand: Hand<T> | null = null
  /** `far(a, b)` is how far two places are from each other. */
  constructor(count: number, private readonly far: (a: number, b: number) => number) {
    this.at = Array.from({ length: count }, () => null)
  }
  get list() { return this.at.filter((q): q is T => !!q) }
  place(piece: T) { return this.at.indexOf(piece) }
  /** The free places in the order a tap fills them. */
  get open() { return best.filter(i => i < this.at.length && !this.at[i]) }

  /** The pile with a boulder set down in a place, and nothing else touched.
   * Whoever stands there steps aside into the place the boulder came from, so
   * two have traded and nothing else has moved. One from the shelf has no
   * place to give, so the nearest free one serves. With all eight taken the
   * other leaves for the shelf. */
  with(piece: T, place: number) {
    const before = this.hand?.before ?? this.at, home = before.indexOf(piece), at = before.map(q => q === piece ? null : q), other = at[place]
    const open = home < 0 ? at.flatMap((q, i) => q || i === place ? [] : [i]) : [home]
    if (other && open.length) at[open.reduce((a, b) => this.far(place, b) < this.far(place, a) ? b : a)] = other
    at[place] = piece
    return at
  }

  lift(piece: T) {
    const place = this.place(piece), home = place < 0 ? null : place
    this.hand = { piece, before: this.at, home, over: home }
  }
  /** The hand is over a place. What it only passed is back as soon as it has gone by. */
  over(place: number) {
    const { hand } = this
    if (!hand || hand.over === place) return false
    hand.over = place
    this.at = this.with(hand.piece, place)
    return true
  }
  /** The hand is off the falls: the others stand where they stood. */
  away() {
    const { hand } = this
    if (!hand) return
    this.at = hand.before.map(q => q === hand.piece ? null : q)
    hand.over = null
  }
  cancel() {
    if (this.hand) this.at = [...this.hand.before]
    this.hand = null
  }
  drop() { this.hand = null }
  remove(piece: T) { this.at = this.at.map(q => q === piece ? null : q) }
}

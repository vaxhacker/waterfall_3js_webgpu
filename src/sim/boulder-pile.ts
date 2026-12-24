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
  private free(near: number) {
    const open = this.at.flatMap((q, i) => q || i === near ? [] : [i])
    return open.length ? open.reduce((a, b) => this.far(near, b) < this.far(near, a) ? b : a) : null
  }
  /** The place a tap fills next, or null when all are taken. */
  next() { return best.find(i => i < this.at.length && !this.at[i]) ?? null }

  lift(piece: T) {
    const place = this.place(piece), home = place < 0 ? null : place
    this.hand = { piece, before: this.at, home, over: home }
  }
  /** The hand is over a place. Whoever stands there steps aside into the
   * place the boulder came from, and is back as soon as the hand has passed:
   * wherever it lets go, two have traded and nothing else has moved. One from
   * the shelf has no place to give, so the nearest free one serves. With all
   * eight taken the other leaves for the shelf. */
  over(place: number) {
    const { hand } = this
    if (!hand || hand.over === place) return false
    this.away()
    hand.over = place
    const other = this.at[place], to = hand.home ?? this.free(place)
    if (other && to !== null) this.at[to] = other
    this.at[place] = hand.piece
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

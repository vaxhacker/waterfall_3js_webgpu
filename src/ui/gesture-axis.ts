/** One axis of a multi-axis gesture. Repeated coordinates
 * leave other editors alone. Undo only a value this axis still owns. */
export class GestureAxis {
  private last: number | undefined
  private before: number

  constructor(readonly start: number) {
    this.before = start
  }

  tracks(current: number) { return (this.last ?? this.start) === current }

  move(value: number, current: number) {
    if (value === (this.last ?? this.start)) return current
    if (this.last === undefined || this.last !== current) this.before = current
    this.last = value
    return value
  }

  cancel(current: number) {
    return this.last === current ? this.before : current
  }
}

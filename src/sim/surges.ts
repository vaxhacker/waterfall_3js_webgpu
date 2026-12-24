type Push = { across: number; size: number; launch: number }

/** Heavy pushes of water sent over the lip by hand. Each remembers when it
 * left on the water's own clock, in flights, so pause holds it and reverse
 * lifts it back. Like drops in the air, they are not saved with a scene. */
export class Surges {
  /** The ninth takes the place of the oldest. */
  static readonly most = 8
  private readonly sent: Push[] = []
  private readonly data = Array<number>(4 * Surges.most).fill(0)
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
  /** Four numbers for each push in the air, oldest first: place on the lip,
   * flights since it left, size and a seed. A size of 0 ends the list. */
  uniforms(cycles: number) {
    const { data } = this
    let end = 0
    data.fill(0)
    for (const { across, size, launch } of this.sent) {
      const flown = cycles - launch
      // The tail has left the falls after another flight and a half.
      if (flown <= 0 || flown > 2.5) continue
      for (const value of [across, flown, size, (Math.abs(launch) * 397 + across * 53 + 53) % 512]) data[end++] = value
    }
    return data
  }
}

/** A bounded lookahead gain constraint and its normalized smoothing windows.
 * Each gain contributing to a delayed sample must already know about it.
 * Feed one request per frame. Smoothing never exceeds the delay budget. */
export function gainWindow(ahead: number, maxHold: number) {
  const size = 2 ** Math.ceil(Math.log2(ahead + maxHold + 2)), mask = size - 1
  const wanted = new Float64Array(size), frames = new Float64Array(size)
  let first = 0, end = 0, frame = 0
  function minimum(want: number, hold: number) {
    // A later, deeper cut outlives any shallower cut it displaces.
    while (end > first && wanted[(end - 1) & mask]! >= want) end--
    wanted[end & mask] = want
    frames[end & mask] = frame
    end++
    const oldest = frame++ - ahead - hold
    while (frames[first & mask]! < oldest) first++
    return wanted[first & mask]!
  }
  // Two running averages in a row make a smooth, triangular fade that spans
  // the lookahead exactly. A running sum that subtracts the departing
  // value can lose a very small gain under the ones already in the line.
  // The error then gets multiplied by the very peak we meant to catch.
  //
  // Instead, split the window at a fixed boundary. Once per width, add
  // up the previous group from the right. Read its shrinking suffix as
  // we write the new samples from the left. Only positive terms meet.
  // One array, no per-sample allocations, fewer than two extra additions
  // per sample even at 192 kHz.
  function average(width: number) {
    const line = new Float64Array(width + 1).fill(1, 0, width)
    let at = width, sum = 0
    return (value: number) => {
      if (at === width) {
        for (let i = width - 2; i > 0; i--) line[i] = line[i]! + line[i + 1]!
        at = 0
        sum = 0
      }
      line[at++] = value
      sum += value
      return (sum + line[at]!) / width
    }
  }
  // Two windows of lengths near and far cover near + far − 1 samples,
  // including the current sample. Select widths for the available attack.
  function attack(frames: number) {
    const near = (frames >> 1) + 1
    const first = average(near), second = average(frames + 2 - near)
    return (value: number) => second(first(value))
  }
  return { minimum, attack }
}

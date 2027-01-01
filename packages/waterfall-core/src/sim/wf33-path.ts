/**
 * The way of the WF-33's stick, and how it blends the four corners. The
 * audio thread runs a copy of both functions made from their source, so neither
 * may use anything from outside itself.
 */

/** Where a path is at `phase`, from 0 to 1, as [right, up] from -1 to 1. Every
 * path ends where it began. Writes into `at`, so that nothing is allocated. */
export function wf33Way(path: number, phase: number, at: Float64Array) {
  const turn = 2 * Math.PI * phase
  if (path === 1) {
    at[0] = Math.sin(turn)
    at[1] = Math.cos(turn)
  } else if (path === 2) {
    at[0] = Math.sin(turn)
    at[1] = Math.sin(2 * turn)
  } else if (path === 3) {
    // Clockwise from the top left. A jump takes the last eighth of each stay.
    const place = (phase * 4) % 4
    const corner = Math.floor(place)
    // Each corner gets ¼ of a cycle. The move takes its last ⅛, hence 1/32 of the
    // whole path. On the first move the stick leaves (−1,1) at phase 7/32, crosses
    // (0,1) at 15/64 and arrives at (1,1) at ¼.
    const gone = Math.max(0, (place - corner) * 8 - 7)
    const ease = gone * gone * (3 - 2 * gone)
    const x = corner === 1 || corner === 2 ? 1 : -1
    const y = corner < 2 ? 1 : -1
    const nextX = corner < 2 ? 1 : -1
    const nextY = corner === 0 || corner === 3 ? 1 : -1
    at[0] = x + (nextX - x) * ease
    at[1] = y + (nextY - y) * ease
  } else if (path === 4) {
    at[0] = 0.62 * Math.sin(turn + 0.4) + 0.38 * Math.sin(3 * turn + 2.1)
    at[1] = 0.58 * Math.sin(2 * turn + 1.3) + 0.42 * Math.sin(5 * turn + 0.2)
  } else {
    at[0] = 0
    at[1] = 0
  }
}

/** How much of each corner sounds at a place: top left, top right, bottom left,
 * bottom right. In a corner only that one sounds. The sum of the squares is
 * always 1, so the blend keeps its loudness on the way. */
export function wf33Blend(x: number, y: number, gains: Float64Array) {
  const right = (Math.max(-1, Math.min(1, x)) + 1) / 2
  const up = (Math.max(-1, Math.min(1, y)) + 1) / 2
  // The squared gains factor as ((1−right)+right)·(up+(1−up)) = 1. That fixes
  // expected power for unrelated inputs. At centre each gain is .5, so four
  // identical, phase-aligned signals add to twice one signal.
  gains[0] = Math.sqrt((1 - right) * up)
  gains[1] = Math.sqrt(right * up)
  gains[2] = Math.sqrt((1 - right) * (1 - up))
  gains[3] = Math.sqrt(right * (1 - up))
}

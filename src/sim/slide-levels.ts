import { landingsAt, lanesAt, maxLandings, maxRows, slideFloats, slideLanes, type SlideFlow } from '@waterfallsim/studio/scene/slide-flow'

// A strand that leaves a ledge a little sooner lands somewhere else, so with a
// moving flow the lanes solved for each frame would hop from side to side. The
// lanes are solved for a few flows only, evenly spread by their roots. What
// runs now lies between two of them, and glides.
const least = .45, step = .5, most = 6.5
/** Levels a second, at most. Water needs a moment to find another way down. */
const pace = 3
/** The place of a flow between the levels. */
export const levelOf = (flow: number) => (Math.min(most, Math.max(least, Math.sqrt(Math.max(0, flow)))) - least) / step
const flowAt = (level: number) => (least + step * level) ** 2

interface Level {
  data: Float32Array
  depth: Float32Array
  /** From each vertex of the stone to the water, in metres. */
  away: Float32Array
}

/** The table of a slide for a flow that moves. */
export class SlideLevels {
  readonly data = new Float32Array(slideFloats)
  /** The level that the table shows now. Below zero there is none yet. */
  place = -1
  /** Whether water reaches the pool clear of the stone, with the pool behind it. */
  clear = false
  /** Counts the solutions, for the tests. */
  solved = 0
  private asked = 0
  private seconds = 0
  private readonly depth = new Float32Array(maxRows * slideLanes)
  private readonly kept = new Map<number, Level>()
  constructor(private readonly flow: SlideFlow, private stone: Float32Array) {}
  /** Start again on another rock. */
  reset(stone: Float32Array) {
    this.stone = stone
    this.kept.clear()
    this.place = -1
  }
  private level(k: number) {
    let level = this.kept.get(k)
    if (!level) {
      this.flow.solve(flowAt(k))
      this.solved++
      level = { data: this.flow.data.slice(), depth: this.flow.depth.slice(), away: this.flow.away(this.stone) }
      this.kept.set(k, level)
    }
    return level
  }
  /** Go on to this flow. Returns whether the table is new. */
  follow(flow: number, seconds: number) {
    const to = levelOf(flow), passed = seconds - this.seconds, before = this.place, still = passed === 0
    if (before >= 0 && still && flow === this.asked) return false
    this.asked = flow
    this.seconds = seconds
    // A new scene, a seek or a hand on a paused scene shows its water at once.
    const far = before < 0 || passed <= 0 || passed > .5 ? Infinity : pace * passed
    this.place = Math.abs(to - before) <= far ? to : before + Math.sign(to - before) * far
    if (this.place === before) return false
    this.lay()
    return true
  }
  private lay() {
    const { data, depth, place } = this, k = Math.floor(place), f = place - k
    const low = this.level(k), high = f ? this.level(k + 1) : low, a = low.data, b = high.data
    for (let i = 0; i < landingsAt; i++) data[i] = a[i]! + (b[i]! - a[i]!) * f
    // The row where the pool begins, and the places that throw spray, can't lie
    // between two others. One place after another changes over.
    data[3] = (f < .5 ? a : b)[3]!
    data[8] = flowAt(place)
    data[9] = a[9] || b[9] ? maxLandings : 0
    for (let i = 0; i < maxLandings; i++) {
      const from = (i * .618034) % 1 < f ? b : a, at = landingsAt + 4 * Math.floor((i + .5) / maxLandings * from[9]!)
      for (let part = 0; part < 4; part++) data[landingsAt + 4 * i + part] = from[9] ? from[at + part]! : 0
    }
    if (f) {
      for (let i = 0; i < depth.length; i++) depth[i] = low.depth[i]! + (high.depth[i]! - low.depth[i]!) * f
      this.flow.seat(data, depth)
    }
    this.clear = false
    for (let i = 0; i < slideLanes; i++) this.clear ||= data[lanesAt + 8 * (data[3]! * slideLanes + i) + 2]! > .03
  }
  /** Write how far each vertex of the stone is from the water that runs now. */
  wet(vertices: Float32Array) {
    const k = Math.floor(this.place), f = this.place - k, a = this.level(k).away, b = f ? this.level(k + 1).away : a
    for (let i = 0; i < a.length; i++) vertices[8 * i + 7] = a[i]! + (b[i]! - a[i]!) * f
  }
}

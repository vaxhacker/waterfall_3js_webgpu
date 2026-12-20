// Stable edge objects matter. SceneClock uses identity to distinguish a
// new pickup from a later frame of the same trigger.
export class SensorPlayback {
  #cue
  #level = new Map()
  #edges = new Map()
  #last = -1
  value = 0

  constructor(survey, readTick, detectorLanes) {
    this.survey = survey
    this.readTick = readTick
    this.detectorLanes = detectorLanes
  }

  frame(cue, seconds) {
    if (!this.survey) return
    const { rate, traces } = this.survey
    const frame = Math.max(0, Math.round(seconds * rate))
    if (cue !== this.#cue || frame < this.#last) {
      this.#level.clear()
      this.#edges.clear()
      this.#cue = cue
    }
    this.#last = frame
    for (const track of traces[cue]) {
      const index = Math.min(frame * 3, track.values.length - 3)
      const depth = track.values[index + 2]
      this.#level.set(track.level, { raw: track.values[index], depth })
      this.#level.set(track.trigger, { raw: track.values[index + 1], depth })
      const edge = this.#edges.get(track.trigger) ?? { count: 0, age: Infinity, cursor: 0 }
      while (edge.cursor < track.fires.length && track.fires[edge.cursor][0] <= frame) edge.cursor++
      if (edge.cursor) {
        const [start, count, age] = track.fires[edge.cursor - 1]
        edge.count = count
        edge.age = age + (frame - start) / rate
      }
      this.#edges.set(track.trigger, edge)
    }
  }

  lane(id) {
    const channel = this.#level.get(id)
    return channel ? channel.raw * channel.depth : 0
  }

  key = (source) => this.#level.get(this.detectorLanes[source])?.raw
  trigger = (id) => this.#edges.get(id)
}

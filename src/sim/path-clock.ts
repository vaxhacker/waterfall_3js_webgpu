import { duration, Flight, pose, type Track } from './pathfinder'

// A visit is a single stop, even if two adjacent stops share the same scene.
// The tour owns time. Only a standalone scene advances and wraps its own clock.
export class PathClock {
  watch?: () => void
  touring = false
  private visit?: object
  private stopped = false
  private elapsed = 0
  private exiting = false
  private frozen: Flight | undefined
  private incoming: Flight | undefined
  current: Flight | undefined

  release(visit: object) {
    this.visit = visit
    this.stopped = true
    this.exiting = false
    this.current = this.frozen = this.incoming = undefined
  }
  private sample(track: Track, seconds: number) {
    const flight = this.current?.track === track ? this.current : new Flight({ ...track[0]! }, track)
    const time = Math.min(duration(track), seconds)
    if (flight.playing && flight.time === time) return flight
    flight.time = time
    flight.eye = pose(track, flight.time)
    flight.playing = true
    return flight
  }
  update(visit: object, track: Track | undefined, dt: number, cueTime?: number) {
    const changed = this.visit !== visit
    if (changed) {
      this.stopped = false
      this.visit = visit
      this.elapsed = 0
    }
    this.exiting = false
    this.frozen = this.incoming = undefined
    if (this.stopped || !track) {
      this.current = undefined
      return
    }
    if (!changed && cueTime === undefined && this.current?.track === track)
      this.elapsed = (this.elapsed + dt) % duration(track)
    this.current = this.sample(track, cueTime ?? this.elapsed)
  }
  // A skip moves the tour clock straight to the exit. Keep the frame that
  // was actually shown. Only an explicit seek samples the end of the hold.
  transition(next: Track | undefined, swapped: boolean) {
    if (!this.exiting) {
      this.exiting = true
      this.frozen = this.current
      this.incoming = next ? new Flight({ ...next[0]! }, next) : undefined
      if (this.incoming) this.incoming.playing = true
    }
    this.current = swapped ? this.incoming : this.frozen
    return this.incoming?.eye
  }
}

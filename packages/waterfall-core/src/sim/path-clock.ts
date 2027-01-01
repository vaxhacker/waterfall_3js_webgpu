import { duration, Flight, pose, type Track } from '@waterfallsim/studio/scene/pathfinder'

// A visit is a single stop, even if two adjacent stops share the same scene.
// The tour owns time. Only a standalone scene advances and wraps its own clock.
export class PathClock {
  watch?: () => void
  touring = false
  private visit?: object
  private stopped = false
  private exiting = false
  private frozen: Flight | undefined
  private incoming: Flight | undefined
  private manualArrival = false
  current: Flight | undefined

  /** The actual pinned cameras matter. A scene can have a recording on
   * disk even after the pilot has taken over one side of a transition. */
  get joiningPaths() {
    return !!this.frozen?.track && !!this.incoming?.track && this.frozen.track !== this.incoming.track
  }
  owns(visit: object) { return this.visit === visit }
  released(visit: object) { return this.owns(visit) && this.stopped }

  release(visit: object, arriving = false) {
    if (this.owns(visit) && this.exiting) {
      // When a fade has already swapped, keep that hand on the camera
      // as the arrival becomes a normal hold.
      if (arriving) {
        this.incoming = undefined
        this.manualArrival = true
      } else this.frozen = undefined
    } else this.cancelJoin()
    this.visit = visit
    this.stopped = true
    this.current = undefined
  }
  leavePilot(visit: object, flight: Flight) {
    this.release(visit)
    this.current = flight
  }
  // Discard a destination that never got to the screen. The visible
  // camera (including a manual takeover) belongs to the next handoff.
  cancelJoin() {
    this.exiting = this.manualArrival = false
    this.frozen = this.incoming = undefined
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
    const changed = !this.owns(visit)
    if (changed) {
      this.stopped = false
      this.visit = visit
    }
    this.cancelJoin()
    // Pin the recording for this visit, including when a write fails and
    // storage falls back to the previous take for subsequent visits.
    const previous = !changed ? this.current : undefined
    const active = previous?.track ?? track
    if (this.stopped || !active) {
      this.current = undefined
      return
    }
    // Stopping a tour hands the last displayed time to standalone playback.
    // In particular a paused last frame must not wrap to zero.
    this.current = this.sample(active, cueTime ?? (!previous ? 0 :
      dt > 0 ? (previous.time + dt) % duration(active) : previous.time))
  }
  // A completion can immediately feed another transition in the same
  // callback. Promote the new visit before honoring a queued Next or tour.
  arrive(visit: object, track: Track | undefined, cueTime?: number) {
    const manual = this.manualArrival
    this.update(visit, this.incoming?.track ?? track, 0, cueTime)
    if (manual) this.release(visit)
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
    // Stop can land on B before the fade finishes. Steering A must not
    // disable B, but steering B must survive the end of the fade.
    if (swapped) this.stopped = this.manualArrival
    this.current = swapped ? this.incoming : this.frozen
    return this.incoming?.eye
  }
}

import type { PilotAction, PilotControls } from '@waterfallsim/studio/controls/pilot'
import { duration, type Flight, type Frame, type Track } from '@waterfallsim/studio/scene/pathfinder'
import type { AchievementProgress } from '@waterfallsim/studio/achievements/progress'

function moved(a: Frame, b: Frame) {
  return Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) >= .1 ||
    Math.abs(Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw))) >= .04 ||
    Math.abs(b.pitch - a.pitch) >= .04 || Math.abs(b.roll - a.roll) >= .04 || Math.abs(b.fov - a.fov) >= 1
}
function moving(track: Track) {
  return duration(track) >= 1 && track.some(frame => moved(track[0]!, frame))
}

/** One manual pilot session. Automatic scene and tour playback never enter here. */
export class FlightTrials {
  private recording?: { track: Track; round: number; folded: boolean; from?: Frame }
  private replay?: { track: Track; round: number }
  constructor(private readonly progress: Pick<AchievementProgress, 'round' | 'reach'>) {}

  observe(flight: Flight, folded: boolean) {
    const { take, track, playing, time } = flight
    if (take) {
      if (this.recording?.track !== take) this.recording = { track: take, round: this.progress.round, folded: false }
      const attempt = this.recording
      if (!folded) delete attempt.from
      else if (!attempt.folded) {
        const current = take[take.length - 1]!
        attempt.from ??= current
        if (moved(attempt.from, current)) attempt.folded = true
      }
    } else if (this.recording && track !== this.recording.track) delete this.recording
    if (playing && track) this.replay ??= { track, round: this.progress.round }
    else if (this.replay) {
      if (track && track === this.replay.track && time === duration(track) && moving(track))
        this.progress.reach('pilotReplay', 1, this.replay.round)
      delete this.replay
    }
  }

  /** Capture the exact attempt before the IndexedDB transaction. Another
   * recording, window close or progress reset can happen before it settles. */
  saving(track: Track) {
    const attempt = this.recording
    delete this.recording
    if (!attempt || attempt.track !== track || !moving(track)) return
    return () => {
      this.progress.reach('pilotRecord', 1, attempt.round)
      if (attempt.folded) this.progress.reach('pilotFold', 1, attempt.round)
    }
  }

  steer(pad: PilotControls, flight: Flight) {
    if (pad.testing || flight.playing || !pad.device.hasPad) return
    const { drive, strafe, lift, turn, tilt } = flight.input
    const steering = (amount: number, positive: PilotAction, negative: PilotAction) =>
      Math.abs(amount) > .01 && pad.device.level(pad.source(amount > 0 ? positive : negative)) >= .2
    const fly = steering(drive, 'Forward', 'Reverse') || steering(strafe, 'Right', 'Left') || steering(lift, 'Climb', 'Descend')
    const orbit = steering(turn, 'Look right', 'Look left') ||
      steering(pad.inverted ? -tilt : tilt, 'Look up', 'Look down')
    if (fly && orbit) this.progress.reach('padFly', 1)
  }
}

import type { feedbackSettings } from '@waterfallsim/studio/scene/controller-feedback'
import type { RGB, SenseOutput } from '@waterfallsim/studio/controls/sense-types'

type OutputSettings = typeof feedbackSettings.defaults

// Keep signal strengths in [0, 1] until each port applies its local limits.
// Read the already modulated frame once, without inspecting its routes.
export interface FeedbackFrame extends SenseOutput {
  rumble?: number
  fine?: number
}

const unit = (percent: number) => Math.max(0, Math.min(1, percent / 100))

function lightColor(hue: number, level: number, automatic: RGB): RGB {
  const part = (offset: number) => Math.round(255 * level *
    Math.max(0, Math.min(1, Math.abs((hue / 60 + offset) % 6 - 3) - 1)))
  if (hue > 0) return [part(0), part(4), part(2)]
  if (level === 1) return automatic
  return [Math.round(level * automatic[0]), Math.round(level * automatic[1]), Math.round(level * automatic[2])]
}

export function applySceneOutput(frame: FeedbackFrame, live: OutputSettings, statusLight: boolean) {
  frame.rumble = unit(live.padRumble)
  frame.fine = unit(live.padFine)
  frame.cue = unit(live.padCue)
  frame.left = Math.round(frame.left * unit(live.padLeftForce))
  frame.right = Math.round(frame.right * unit(live.padRightForce))
  if (frame.light && !statusLight)
    frame.light = lightColor(live.padHue, unit(live.padLight), frame.light)
}

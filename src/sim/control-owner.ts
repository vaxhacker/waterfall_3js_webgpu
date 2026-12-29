import type { Settings } from '@waterfallsim/studio/scene/settings'

// A morph emits a new settings object per frame. Its discrete controls (and
// feedback network) still belong to one endpoint. Keep the two clocks separate,
// including when both sides were loaded from the same preset.
const owners = new WeakMap<Settings, Settings>()
/** Editor samples, temporary rock views and blended frames keep the
 * routing and control ownership of the endpoint that produced them. */
export function controlOwner(surface: Settings) {
  return owners.get(surface) ?? surface
}
export function sameControls(a: Settings, b: Settings) {
  return a === b || controlOwner(a) === controlOwner(b)
}
export function carryFeedback(surface: Settings, frame: Settings) {
  if (surface.px24?.on || surface.octopus?.targets.length || surface.octopus?.mix || Object.keys(surface.routes).length)
    owners.set(frame, controlOwner(surface))
  return frame
}

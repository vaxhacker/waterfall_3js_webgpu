import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'

// A scene describes portable signals. Its values never select a physical
// controller, request access, or change a player's output limits.
const dials = defineDials({
  padRumble: [0, 'Rumble', 0, 100, 1, '%',
    'Drive the strong motor on active controllers. Try Impact trigger on SC, or add a slow pulse with LFO A.'],
  padFine: [0, 'Fine vibration', 0, 100, 1, '%',
    'Drive the lighter motor. Try Spray level on SC. A single motor plays the stronger of the two signals.'],
  padLeftForce: [100, 'Left trigger resistance', 0, 100, 1, '%',
    'Scale the left adaptive trigger from free travel to the resistance set in KEYBINDINGZ.'],
  padRightForce: [100, 'Right trigger resistance', 0, 100, 1, '%',
    'Scale the right adaptive trigger. Set it low and map a sensor to raise resistance on contact.'],
  padHue: [0, 'Light bar hue', 0, 360, 1, '°',
    'Zero follows the scene. Choose a color from 1 to 360 degrees. Recording and loading keep their status colors.'],
  padLight: [100, 'Light bar brightness', 0, 100, 1, '%',
    'Dim the scene light on supported controllers. Enable the light bar in KEYBINDINGZ first.'],
  padCue: [0, 'Speaker cue', 0, 100, 1, '%',
    'Play one short knock when this rises from zero. Return to zero to rearm. Enable sound cues and choose an output in KEYBINDINGZ.'],
})

export const feedbackSettings = settingGroup({
  dials,
  lock: 'Modulation',
  words: 'haptics controller gamepad dualsense feedback',
})
export const feedbackKeys = Object.keys(dials.controls) as (keyof typeof dials.controls)[]

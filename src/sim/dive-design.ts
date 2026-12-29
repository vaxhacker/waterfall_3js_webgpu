import { defineDials } from '@waterfallsim/sdk/parameters/dials'

export const diveDials = defineDials({
  diveHeight: [
    -.85, 'Waterline height', -6, 8, .01, 'm',
    'Move the lens above or below the mean waterline. Flood and tide move the whole path. Negative values dive. Passing waves can cover the lens near zero. The camera stays above the basin floor.',
  ],
  diveEase: [
    3.2, 'Dive duration', 0, 18, .1, 's',
    'Ease from the current camera path into a waterline shot. Zero starts at the requested height. The height control remains direct after entry.',
  ],
  divePeriod: [
    12, 'Dive period', 2, 90, .1, 's',
    'Time for a full rise and return. The oscillator starts at the low point and eases through both turns.',
  ],
  diveTravel: [
    1.65, 'Surface travel', 0, 8, .01, 'm',
    'Distance from the low point to the top of a repeating dive. Add enough travel to lift the lens through the surface.',
  ],
  diveBubbles: [
    42, 'Bubble density', 0, 100, 1, '%',
    'Set the density of bubbles seen from below the surface.',
  ],
  diveWet: [
    62, 'Wet lens', 0, 100, 1, '%',
    'Set the strength of water on the glass as the camera comes back into air.',
  ],
  diveDry: [
    4.5, 'Drip drying', 0, 30, .1, 's',
    'Time for water to drain from the lens after surfacing. Zero clears the lens immediately.',
  ],
  diveMuffle: [
    85, 'Underwater muffle', 0, 100, 1, '%',
    'Blend in a low-pass filter as the listener submerges. Zero keeps the original mix at every depth.',
  ],
  diveCutoff: [
    720, 'Underwater low-pass', 90, 8000, 10, 'Hz',
    'Lower the cutoff to soften more of the submerged mix. The dry signal returns as the camera rises.',
  ],
})

export const diveSwitches = {
  diveEnabled: 'Waterline camera',
  diveLoop: 'Repeat dive',
}
export const diveAdvice = {
  diveEnabled: 'Descend into the pool from the current shot. Switch off to return to the original path. Hard floors limit travel to the water that has collected.',
  diveLoop: 'Rise after entry and return to the chosen height. Switching off finishes the current cycle. Reduced motion holds the chosen height.',
  ...diveDials.advice,
}
export const diveDefaults = { diveEnabled: false, diveLoop: false, ...diveDials.defaults }
export const diveKeys = Object.keys(diveDefaults) as (keyof typeof diveDefaults)[]

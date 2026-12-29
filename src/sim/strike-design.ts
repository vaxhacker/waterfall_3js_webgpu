import { defineDials } from '@waterfallsim/sdk/parameters/dials'

// Performance routing survives a local timbre change. A scene stores the
// connections and chosen notes but never a latched edge or a queue of hits.
export const strikeHigh = 3
export const strikeLow = 1
const edge = `Map A–D or SC. One attack as the signal rises to ${strikeHigh}%. Return to ${strikeLow}% to rearm. SC also catches fresh peaks after a clear dip. Hold a socket for options.`
export const strikes = defineDials({
  audioDidgeridooStrike: [
    0, 'Didgeridoo accent strike', 0, 100, 0.1, '%',
    `${edge} Plays the tongue even with automatic Accents at zero.`,
  ],
  audioSteelStrike: [
    0, 'Steel pan strike', 0, 100, 0.1, '%',
    `${edge} Tap the pan to choose a note. Set Hits per bar to zero to stop the automatic rhythm.`,
  ],
  audioSteelNote: [
    0, 'Steel pan strike note', 0, 24, 1, 'st',
    'Note for the next mapped strike, in semitones above the lowest plate. With Strike connected, tap a plate to select it.',
  ],
  audioSankyokuStrike: [
    0, 'Sankyoku koto strike', 0, 100, 0.1, '%',
    `${edge} Tap a string to select it. Works with Koto Pulses at zero.`,
  ],
  audioSankyokuString: [
    1, 'Sankyoku strike string', 1, 13, 1, '',
    'String for the next mapped koto pluck. With Strike connected, touch a string to select it.',
  ],
  audioMacawStrike: [
    0, 'Macaw strike', 0, 100, 0.1, '%',
    `${edge} Chance applies to each trigger. Choose Flock trigger in Sens0R to follow bird crossings.`,
  ],
  audioHammerStrike: [
    0, 'Belfry hammer strike', 0, 100, 0.1, '%',
    `${edge} Set the volume with Forge hammer. Map the Forge trigger in Sens0R to follow a working forge.`,
  ],
  audioPanFordStrike: [
    0, 'PAN•FORD kick, splash or LFO plays a note', 0, 100, 0.1, '%',
    `${edge} Plays one note at Pitch, even with Notes per loop at zero. The loop carries on.`,
  ],
})

import { defineDials } from './dials'

// The sweep and carrier stay above DC even at maximum depth and minimum
// Root (55 Hz × 2, with the existing 84 Hz vibrato).
export const metalCenter = 1300
export const metalDials = defineDials({
  audioMetalDepth: [
    990, 'Metal sweep depth', 0, 1250, 1, 'Hz',
    'Swing the noise filter this far above and below 1300 Hz. Zero holds the filter steady.',
  ],
  audioMetalRate: [
    .41, 'Metal sweep rate', .05, 2, .01, 'Hz',
    'Set the number of filter sweeps per second. Raise Sweep depth to hear the motion.',
  ],
  audioMetalFocus: [
    2.4, 'Metal filter focus', 1, 12, .1, 'Q',
    'Narrow the band of noise before ring modulation. Higher Q makes a thinner, quieter whistle.',
  ],
  audioMetalRatio: [
    4.7, 'Metal ring ratio', 2, 12, .1, '×',
    'Multiply the shared Root pitch to tune the triangle wave that shifts the noise up and down in pitch.',
  ],
})

import { defineDials } from '@waterfallsim/sdk/parameters/dials'

/** One image for the whole mix. The EQ's width still applies to its wet
 * signal alone, with the range used by existing automation. */
export const stereoizer = defineDials({
  audioImageBypass: [1, 'Master · Stereoizer bypass', 0, 1, 1, '',
    'Leave the stereo image and level unchanged, including the Stereoizer trim.'],
  audioImageWidth: [100, 'Master · Stereoizer width', 0, 200, 1, '%',
    'Zero folds the mix to mono. 100% keeps the original Side. 200% doubles it. Watch the peaks before the limiter.'],
  audioImageCreate: [0, 'Master · Stereoizer create', 0, 100, 1, '%',
    'Spread a centered sound using short reflections. Their opposite polarities cancel in mono. Width scales them too.'],
  audioImageTrim: [0, 'Master · Stereoizer trim', -18, 0, .1, 'dB',
    'Leave room for wider peaks. A pure Side signal gains about 6 dB at 200% width.'],
})

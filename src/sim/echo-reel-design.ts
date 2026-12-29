import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { tapeHeadDials as head } from '@waterfallsim/studio/scene/tape-design'

/** Keep the record and playback controls identical to the main Tape panel.
 * Echo owns its clock, head positions, wear and stereo routing. */
export const coilNames = ['Original', 'Three springs'] as const
export const echoReel = defineDials({
  audioEchoStock: head.Stock,
  audioEchoSpeed: head.Speed,
  audioEchoSaturation: head.Saturation,
  audioEchoBias: head.Bias,
  audioEchoBump: head.Bump,
  audioEchoRecordValve: head.RecordValve,
  audioEchoPlayValve: head.PlayValve,
  audioEchoTubePre: head.TubePre,
  audioEchoTubePost: head.TubePost,
  audioEchoValveBias: head.ValveBias,
  audioEchoValveSag: head.ValveSag,
  audioEchoCoils: [0, 'Spring type', 0, 1, 1, '',
    'Select the original spring or the three dispersive paths from Reverb. Choose head modes 5–12 and raise Spring to hear it.'],
  audioEchoDecay: [2.1, 'Spring decay', .3, 12, .1, 's',
    'Adjust the decay of Three springs. Age increases motion and damping. The spring is independent of tape feedback.'],
})
export const reelPresets = {
  'Reel · Crossing': {
    audioEchoMode: 7, audioEchoClock: 2, audioEchoFeedback: 58, audioEchoCross: 87, audioEchoDrive: 18,
    audioEchoRecordValve: 1, audioEchoPlayValve: 2, audioEchoTubePre: 13, audioEchoTubePost: 7,
    audioEchoStock: 1, audioEchoSpeed: 15, audioEchoSaturation: 42, audioEchoBias: 8, audioEchoValveSag: 65,
    audioEchoCoils: 1, audioEchoSpring: 23,
  },
  'Reel · Distant bank': {
    audioEchoMode: 9, audioEchoClock: 4, audioEchoFeedback: 70, audioEchoAge: 12, audioEchoDrive: 10,
    audioEchoRecordValve: 2, audioEchoTubePre: 9, audioEchoStock: 2, audioEchoSpeed: 30,
    audioEchoTreble: 9600, audioEchoSaturation: 26, audioEchoValveBias: 117,
    audioEchoCoils: 1, audioEchoSpring: 55, audioEchoDecay: 5.8,
  },
  'Reel · Amber slap': {
    audioEchoMode: 0, audioEchoModel: 2, audioEchoClock: 0, audioEchoTime: 96, audioEchoFeedback: 49,
    audioEchoDrive: 31, audioEchoStock: 1, audioEchoSaturation: 61, audioEchoSpeed: 7.5, audioEchoBump: 3,
    audioEchoPlayValve: 1, audioEchoTubePost: 17, audioEchoValveSag: 80,
  },
}

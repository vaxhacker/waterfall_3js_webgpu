import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import archive from './apollo-tapes.json'

export const apolloTapes = archive.map(({ file, day, title, from, to, calls, mission = 11 }) => ({
  file, day, title, from, duration: to - from, mission,
  calls: calls.map(([start, stop, name]) => ({
    start: Number(start) - from, stop: Number(stop) - from, name: String(name),
  })),
}))
// Keep the old reel numbers and modulation range. Apollo 8 has its own
// source switch so even a full sweep of the Apollo 11 dial stays on 11.
export const genesisReel = apolloTapes.findIndex(t => t.mission === 8)
export const apolloReels = apolloTapes.slice(0, genesisReel)

export const apollo = defineDials({
  audioApollo: [0, 'APOLLO level', 0, 100, 1, '%',
    'Send the mission receiver to the APOLLO strip. Raise Level with Master audio on to hear the archive.'],
  audioApolloGenesis: [0, 'APOLLO mission', 0, 1, 1, '',
    'Switch between twelve Apollo 11 reels and the Apollo 8 Christmas Eve reading. Keeps the receiver effects. Use the Apollo 8 · Genesis preset for clean playback.'],
  audioApolloReel: [0, 'APOLLO starting reel', 0, apolloReels.length - 1, 1, '',
    'Tune to a NASA Apollo 11 flight recording. This saves the starting reel. Playback continues through all twelve in order.'],
  audioApolloCall: [0, 'APOLLO starting call', 0, 5, 1, '',
    'Seek to a marked exchange on the waveform. The scene remembers this entry point while the receiver advances.'],
  audioApolloScan: [0, 'APOLLO scan mode', 0, 1, 1, '',
    'Flight plays whole reels with every recorded pause. Scan plays just the marked exchanges in order. Switching retunes at the current call.'],
  audioApolloGap: [7, 'APOLLO radio gap', 0, 90, 1, 's',
    'Add silence between reels in Flight or between exchanges in Scan. Recorded pauses stay intact. Static continues through the gap.'],
  audioApolloNudge: [0, 'APOLLO beat nudge', 0, 24, 1, 'ms',
    'Ease the next automatic start a little toward the nearest beat, up to this many milliseconds. Zero runs free. Speech speed never changes.'],
  audioApolloBass: [140, 'APOLLO low cut', 80, 780, 10, 'Hz',
    'Filter out low rumble. Higher values thin the voices like a small communications speaker.'],
  audioApolloTreble: [4100, 'APOLLO high cut', 1200, 5200, 50, 'Hz',
    'Lower the cutoff to soften high hiss and make the link sound more distant.'],
  audioApolloTones: [0, 'APOLLO keying tones', -18, 3, 1, 'dB',
    'Shape the narrow band around the original Quindar tones. Cutting this band also softens nearby consonants.'],
  audioApolloNoise: [9, 'APOLLO static', 0, 100, 1, '%',
    'Blend in a soft receiver hiss and mains hum between and behind calls. Zero leaves the original recording noise.'],
  audioApolloFade: [7, 'APOLLO signal fade', 0, 100, 1, '%',
    'Let the strength of the recorded signal drift slowly over the steady radio noise. Zero holds the signal steady.'],
})
export type ApolloDesign = typeof apollo.defaults

export function startingReel(s: ApolloDesign) {
  return s.audioApolloGenesis >= .5 ? genesisReel : Math.round(s.audioApolloReel)
}

const { audioApollo: _level, audioApolloReel: _reel, audioApolloCall: _call,
  audioApolloGenesis: _mission, ...sound } = apollo.defaults
function program(name: string, description: string, patch: Partial<typeof sound>) {
  return { name, description, patch: { ...sound, ...patch } }
}
export const apolloPresets = [
  program('Open circuit', 'Continuous flight audio with a faint receiver hum.', {}),
  program('Tracking room', 'Whole reels with a clear voice band and softer keying tones.', {
    audioApolloBass: 210, audioApolloTreble: 3400, audioApolloTones: -9,
    audioApolloNoise: 0, audioApolloFade: 0, audioApolloGap: 2,
  }),
  program('Lunar shadow', 'A distant, fading signal on a narrow band.', {
    audioApolloBass: 480, audioApolloTreble: 2200, audioApolloTones: -2,
    audioApolloNoise: 43, audioApolloFade: 80, audioApolloGap: 19,
  }),
  program('Radio watch', 'Individual exchanges separated by half a minute of quiet.', {
    audioApolloScan: 1, audioApolloGap: 30, audioApolloTones: -5, audioApolloNoise: 14, audioApolloFade: 28,
  }),
  program('Short passes', 'Scan the marked calls with short breaks and crisp keying tones.', {
    audioApolloScan: 1, audioApolloGap: 4, audioApolloBass: 320, audioApolloTreble: 3550,
    audioApolloTones: 2, audioApolloNoise: 21, audioApolloFade: 14,
  }),
]
export const apolloGenesis = {
  name: 'Apollo 8 · Genesis',
  description: 'Christmas Eve 1968. Hear Anders, Lovell and Borman from the start with only the recorded radio noise.',
  patch: {
    ...sound, audioApolloGenesis: 1, audioApolloCall: 0, audioApolloBass: 80, audioApolloTreble: 5200,
    audioApolloNoise: 0, audioApolloFade: 0, audioApolloGap: 30,
  },
}

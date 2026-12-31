import { modules } from '../music-dsp.mjs'

// Share a single build, including the processor registered by the insert rack.
export const { engine, map, live, state, inserts, audio } = await modules({
  engine: 'constellation/riffle-kernel',
  map: 'constellation/riffle-map',
  live: 'constellation/rifflelive',
  state: 'devices/riffle-state',
  inserts: 'constellation/inserts',
  audio: '@waterfallsim/sdk/audio/module',
})

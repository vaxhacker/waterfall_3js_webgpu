/** Numeric Music models for independent hosts. Keep the original device objects
 * so multibar processing uses the same timing rules as the workstation. */
export {
  controlLimit,
  inputNotes,
  noteLimit,
  type AudioFrame,
  type Control,
  type Device,
  type Dial,
  type Hit,
  type Patch,
  type Score,
  type Source,
  type Stereo,
} from '@waterfallmusic/sdk/devices/types'
export { deviceBank, defaultsFor, patchFor, processDevice, startFor } from '@waterfallmusic/sdk/devices/bank'
export {
  editMidiChain,
  emptyMidiChain,
  midiControls,
  midiDevices,
  processChain,
  readMidiChain,
  type MidiChain,
  type MidiChainEdit,
} from '@waterfallmusic/sdk/midi-effects'

// Track generators use straight sixteenths and carry per-hit overrides.
export type {
  Dial as GeneratorDial,
  Generator,
  Hit as GeneratorHit,
  Patch as GeneratorPatch,
} from '@waterfallmusic/sdk/generators/types'
export {
  checkedGenerator,
  generate,
  generateForTrack,
  generatorDefaults,
  generatorIds,
  generatorInput,
  generators,
  type GeneratorId,
  type GeneratorState,
} from '@waterfallmusic/sdk/generators/bank'

// Rack identifiers have their own namespace. In particular, millwheel is a
// channel generator and a separate Constellation effect.
export type {
  Attack,
  Dial as ConstellationDial,
  Frame as ConstellationFrame,
  Module as ConstellationDevice,
  NoteGrid,
  Patch as ConstellationPatch,
  Processor as ConstellationProcessor,
} from '@waterfallmusic/sdk/constellation/types'
export {
  defaultsFor as constellationDefaults,
  destinations as rackDestinations,
  devices as constellationDevices,
  fresh as freshSlot,
  ids as constellationIds,
  latestAttack,
  readRack,
  rhythmLevel,
  rhythms as rackRhythms,
  routed,
  sources as rackSources,
  type Id as ConstellationId,
  type Rack,
  type Slot,
} from '@waterfallmusic/sdk/constellation/bank'
export {
  deviceProgram as constellationProgram,
  readDevicePatch as readConstellationPatch,
} from '@waterfallmusic/sdk/constellation/parameters'
// Only graph hosts need to provide Web Audio nodes.
export { StripProcessors } from '@waterfallmusic/sdk/constellation/inserts'
export { createRack } from '@waterfallmusic/sdk/constellation/host'

// Standalone DSP factories. Each instance owns its stream history.
export { liftKernel } from '@waterfallmusic/sdk/constellation/foreverfalls'
export { createFrostKernel } from '@waterfallmusic/sdk/constellation/frosthold'
export { cavernKernel, circuit as cavernCircuit } from '@waterfallmusic/sdk/constellation/cavern'
export { mistKernel, roomPlan } from '@waterfallmusic/sdk/constellation/highmist'
export { riceKernel, ricePlan } from '@waterfallmusic/sdk/constellation/wildrice'
export { spillwayCue, spillwayKernel } from '@waterfallmusic/sdk/constellation/spillway'
export { guitarRig, rigPrograms, type RigEffect, type RigFrame } from '@waterfallmusic/sdk/guitar/design'
export {
  createProcessor as createGuitarProcessor,
  readPatch as readGuitarPatch,
  renderEffect as renderGuitarEffect,
  type StereoFrame,
} from '@waterfallmusic/sdk/guitar/kernel'

export { oneWave } from '@waterfallmusic/sdk/devices/one-wave'
export { renderWave } from '@waterfallmusic/sdk/devices/one-engine'
export { type WaveAudio, initialWave, normalizeWave } from '@waterfallmusic/sdk/devices/one-model'
export { toneAudio, toneRate, waveTones } from '@waterfallmusic/sdk/devices/one-tones'

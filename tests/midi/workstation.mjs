import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { policy } from '../../build/sdk-check.mjs'
import { ownElements } from './shared-process.mjs'

// One Music instance per process. Use the public package map for both peers,
// so the controller, project, renderer and song reader see the same classes.
const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/sdk'), manifest('src'))
export const sdkAlias = Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)]))
const { outputFiles } = await build({
  stdin: {
    contents: ['chain-place', 'chain-signal', 'channel-title', 'controllers', 'documents', 'gates', 'midi-meter', 'midi-output', 'project', 'receiver', 'returns', 'return-strips', 'sampler', 'script', 'devices/stereo-pan', 'devices/audio', 'track-devices', 'transport']
      .map(name => "export * from '@waterfallmusic/sdk/" + name + "'")
      .concat(
        "export { programSource, stepProgram, forgetPrograms } from '@waterfallmusic/sdk/programs'",
        "export { instruments } from '@waterfallsim/studio/ui/instrument-catalog'",
        "export { MidiInputs } from '@waterfallsim/studio/controls/midi-input'",
        "export { deviceBank } from '@waterfallmusic/sdk/devices/bank'",
        "export { generators } from '@waterfallmusic/sdk/generators/bank'",
        "export { devices as constellation, fresh } from '@waterfallmusic/sdk/constellation/bank'",
        "export { busAudible, checkedReturns, createMixer, mixerBuses, mixKey } from '@waterfallsim/studio/scene/mixer'",
        "export { loopCeiling, loopKnee, loopLimit, returnSendTop } from '@waterfallsim/studio/scene/return-loop'",
        "export { mixTiming } from '@waterfallsim/studio/scene/audio-timing'",
        "export { avenueDefaults } from '@waterfallsim/studio/scene/avenue'",
        "export { audioNodes } from '@waterfallsim/sdk/audio/nodes'",
        "export { defaults } from '@waterfallsim/studio/scene/settings'",
        "export { findDevices, indexDevices, synonyms } from '@waterfallmusic/sdk/device-finder'",
        "export { availableEffects } from '@waterfallsim/studio/scene/effect-chains'",
        "export { vintageUnits } from '@waterfallsim/studio/scene/vintage-design'",
        "export { appDirectory } from '@waterfallsim/studio/ui/app-directory'",
      )
      .join('\n'),
    resolveDir: resolve('examples/mixer'),
  },
  alias: sdkAlias,
  bundle: true, write: false, platform: 'node', format: 'esm', banner: ownElements,
  loader: { '.css': 'text' },
  footer: { js: '//# sourceURL=midi-workstation.js' },
})
export const {
  addable, addTo, canBypass, canRemove, isSource, programSource, stepProgram, forgetPrograms, instruments, mixKey,
  loopCeiling, loopKnee, loopLimit, resetSends, returnSendTop, returnState, returnStrips, sendsOf, stripState,
  spareStrips, createMixer, checkedReturns, mixTiming, audioNodes, avenueDefaults, defaults,
  StepSequence, MusicProject, MusicTransport, MusicDocuments, MidiSampler, Wf33Receiver,
  createMusicControllers, MidiGates, gateEnvelope, MidiInputs, MidiOutput, MusicScript, midiPan, panGains,
  renderDevices, blendSeam, renderOn, renderParts, catalog, trackDevices, addDevice, noteSources, silence, ChainLevels, deviceApp, devicesOn, placeExists,
  placeLabel, laneOf, stripOf, songDevices, stripDevices, addStripDevice, addableDevices, deviceBank,
  generators, constellation, fresh, mixerBuses, availableEffects, vintageUnits, appDirectory, findDevices,
  indexDevices, synonyms, busAudible, canMoveTo, deviceOutput,
  channelTitle, channelHeading, stripTitle, stripHeading, players, TrackLevels, audioTrackLimit, renderSong,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

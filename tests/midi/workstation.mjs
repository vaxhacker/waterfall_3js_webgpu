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
    contents: ['chain-place', 'chain-signal', 'channel-title', 'controllers', 'device-launcher', 'documents', 'gates', 'midi-meter', 'midi-output', 'project', 'receiver', 'returns', 'return-strips', 'sampler', 'script', 'devices/stereo-pan', 'devices/audio', 'track-devices', 'transport']
      .map(name => "export * from '@waterfallmusic/sdk/" + name + "'")
      .concat(
        "export { MusicHistory } from '@waterfallmusic/sdk/history'",
        "export { takeOff } from '@waterfallmusic/sdk/device-removal'",
        "export { programSource, programsFor, stepProgram, forgetPrograms } from '@waterfallmusic/sdk/programs'",
        "export { presetSheet, presetTags, presetWords } from '@waterfallmusic/sdk/preset-tags'",
        "export { instruments } from '@waterfallsim/studio/ui/instrument-catalog'",
        "export { MidiInputs } from '@waterfallsim/studio/controls/midi-input'",
        "export { deviceBank } from '@waterfallmusic/sdk/devices/bank'",
        "export { generators } from '@waterfallmusic/sdk/generators/bank'",
        "export { devices as constellation, fresh } from '@waterfallmusic/sdk/constellation/bank'",
        "export { busAudible, checkedMixRouting, checkedReturns, createMixer, mixerBuses, mixKey } from '@waterfallsim/studio/scene/mixer'",
        "export { loopCeiling, loopKnee, loopLimit, returnSendTop } from '@waterfallsim/studio/scene/return-loop'",
        "export { mixTiming } from '@waterfallsim/studio/scene/audio-timing'",
        "export { audioNodes } from '@waterfallsim/sdk/audio/nodes'",
        "export { defaults } from '@waterfallsim/studio/scene/settings'",
        "export { findDevices, indexDevices, presetFinder, synonyms } from '@waterfallmusic/sdk/device-finder'",
        "export { deviceStories } from '@waterfallmusic/sdk/device-stories'",
        "export { availableEffects } from '@waterfallsim/studio/scene/effect-chains'",
        "export { vintageUnits } from '@waterfallsim/studio/scene/vintage-design'",
        "export { appDirectory } from '@waterfallsim/studio/ui/app-directory'",
      )
      .join('\n'),
    resolveDir: resolve('examples/mixer'),
  },
  alias: sdkAlias,
  // An export starts from a copy of the song and closes every way to Main but one.
  // Both are private, and need no audio device to be checked.
  plugins: [{
    name: 'export-plan',
    setup({ onLoad }) {
      onLoad({ filter: /waterfallmusic[\\/]transport\.ts$/ }, ({ path }) => ({
        loader: 'ts',
        contents: readFileSync(path, 'utf8') + `
export function exportPlan(project: MusicProject, only?: Bus) {
  const song = snapshot(project)
  try {
    return { song: song.describe(), ...(only && onlyStrip(song, only)) }
  } finally {
    song.close()
  }
}
`,
      }))
    },
  }],
  bundle: true, write: false, platform: 'node', format: 'esm', banner: ownElements,
  loader: { '.css': 'text' },
  footer: { js: '//# sourceURL=midi-workstation.js' },
})
export const {
  MusicHistory, studioApp, takeOff, savedPatch,
  addable, addTo, canBypass, canRemove, isSource, programSource, programsFor, stepProgram, forgetPrograms, instruments,
  presetSheet, presetTags, presetWords,
  loopCeiling, loopKnee, loopLimit, resetSends, returnSendTop, returnState, returnStrips, sendsOf, stripState,
  spareStrips, createMixer, checkedMixRouting, checkedReturns, mixerBuses, mixKey, mixTiming, audioNodes, defaults,
  StepSequence, MusicProject, MusicTransport, MusicDocuments, MidiSampler, Wf33Receiver,
  createMusicControllers, MidiGates, gateEnvelope, MidiInputs, MidiOutput, MusicScript, midiPan, panGains,
  renderDevices, catalog, trackDevices, effectCount, addDevice, noteSources, ownSound, ChainLevels, deviceNames, devicesOn, placeExists,
  placeLabel, laneOf, stripOf, songDevices, stripDevices, addStripDevice, addableDevices, deviceBank,
  generators, constellation, fresh, availableEffects, vintageUnits, appDirectory, findDevices,
  indexDevices, presetFinder, synonyms, deviceStories, busAudible, canMoveTo, deviceOutput,
  channelTitle, channelHeading, stripTitle, stripHeading, players, TrackLevels, audioTrackLimit, renderSong, onlyStrip,
  exportPlan,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

/** Synchronous unit edits use look() at the boundaries where the desk releases a key. */
export function songHistory(t, source) {
  const transport = source instanceof MusicDocuments ? undefined : new MusicTransport(source)
  const docs = transport ? new MusicDocuments(source, transport) : source
  const history = new MusicHistory(docs)
  t.after(() => {
    history.close()
    transport?.close()
  })
  return history
}

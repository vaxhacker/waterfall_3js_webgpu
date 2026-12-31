import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { policy } from '../../build/sdk-check.mjs'

// One Music instance per process. Use the public package map for both peers,
// so the controller, project, renderer and song reader see the same classes.
const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/sdk'), manifest('src'))
const { outputFiles } = await build({
  stdin: {
    contents: ['controllers', 'documents', 'gates', 'midi-output', 'project', 'receiver', 'sampler', 'script', 'returns', 'track-devices', 'transport']
      .map(name => "export * from '@waterfallmusic/sdk/" + name + "'")
      .concat("export { createMixer, checkedReturns, mixerBuses, mixKey } from '@waterfallsim/studio/scene/mixer'")
      .concat("export { mixTiming } from '@waterfallsim/studio/scene/audio-timing'")
      .concat("export { audioNodes } from '@waterfallsim/sdk/audio/nodes'")
      .concat("export { defaults } from '@waterfallsim/studio/scene/settings'")
      .concat("export { MidiInputs } from '@waterfallsim/studio/controls/midi-input'")
      .join('\n'),
    resolveDir: resolve('examples/mixer'),
  },
  alias: Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)])),
  bundle: true, write: false, platform: 'node', format: 'esm',
  loader: { '.css': 'text' },
  footer: { js: '//# sourceURL=midi-workstation.js' },
})
export const {
  spareStrips, createMixer, checkedReturns, mixerBuses, mixKey, mixTiming, audioNodes, defaults,
  StepSequence, MusicProject, MusicTransport, MusicDocuments, MidiSampler, Wf33Receiver,
  createMusicControllers, MidiGates, gateEnvelope, MidiInputs, MidiOutput, MusicScript, catalog, trackDevices, addDevice,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

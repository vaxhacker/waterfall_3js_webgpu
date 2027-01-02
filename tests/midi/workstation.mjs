import { pathToFileURL } from 'node:url'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { workerBundle } from '../gpu-command-bundle.mjs'
import { policy } from '../../build/sdk-check.mjs'
import { ownElements } from './shared-process.mjs'

// One Music instance per process. Use the public package map for both peers,
// so the controller, project, renderer and song reader see the same classes.
const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/sdk'), manifest('src'))
export const sdkAlias = Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)]))
const compile = async () => (await build({
  stdin: {
    contents: ['automation', 'chain-place', 'chain-signal', 'channel-title', 'controllers', 'device-launcher', 'documents', 'gates', 'midi-meter', 'project', 'receiver', 'returns', 'return-strips', 'script', 'devices/stereo-pan', 'devices/audio', 'track-devices', 'transport']
      .map(name => "export * from '@waterfallmusic/sdk/" + name + "'")
      .concat(
        "export { MusicHistory } from '@waterfallmusic/sdk/history'",
        "export { liveInput, padOutput } from '@waterfallmusic/sdk/live-input'",
        "export { renderLive } from '@waterfallmusic/sdk/live-render'",
        "export { programSource, programsFor, stepProgram, takeOff } from '@waterfallmusic/sdk/programs'",
        "export { presetSheet, presetTags, presetWords } from '@waterfallmusic/sdk/preset-tags'",
        "export { instruments } from '@waterfallsim/studio/ui/instrument-catalog'",
        "export { MidiInputs } from '@waterfallsim/studio/controls/midi-input'",
        "export { deviceBank } from '@waterfallmusic/sdk/devices/bank'",
        "export { generatorInput, generators } from '@waterfallmusic/sdk/generators/bank'",
        "export { devices as constellation, fresh } from '@waterfallmusic/sdk/constellation/bank'",
        "export { busAudible, checkedMixRouting, checkedReturns, createMixer, mixerBuses, mixKey } from '@waterfallsim/studio/scene/mixer'",
        "export { loopCeiling, loopGrowth, loopKnee, loopLimit, returnSendTop } from '@waterfallsim/studio/scene/return-loop'",
        "export { createInsert } from '@waterfallsim/studio/scene/insert'",
        "export { mixTiming } from '@waterfallsim/studio/scene/audio-timing'",
        "export { holeName } from '@waterfallsim/studio/scene/blkhole'",
        "export { ownSounds, soundShelf } from '@waterfallsim/studio/scene/held-sound'",
        "export { freezeName } from '@waterfallsim/studio/scene/ir-lab'",
        "export { audioNodes } from '@waterfallsim/sdk/audio/nodes'",
        "export { HistoryTree } from '@waterfallsim/sdk/history/tree'",
        "export { defaults, controls } from '@waterfallsim/studio/scene/settings'",
        "export { deviceKeys } from '@waterfallsim/studio/scene/insert-design'",
        "export { avenueDials } from '@waterfallsim/studio/scene/avenue'",
        "export { midiControls } from '@waterfallmusic/sdk/midi-effects'",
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
export function exportPlan(project: MusicProject, only?: Bus, trace = false, printed?: ReadonlySet<Bus>) {
  const song = snapshot(project)
  try {
    const { alone, routing } = exportRouting(song, only, printed)
    return { song: song.describe(), ...alone, routing, ...(trace && { frame: song.frame(0, true, true) }) }
  } finally {
    song.close()
  }
}
/** The plan of the whole mix and those of a set of files. They read the song itself, without a copy. */
export function stemPlans(project: MusicProject, printed: readonly Bus[]) {
  const frame = project.frame(0, true, true)
  return [undefined, ...printed].map(only => {
    const { alone, routing } = exportRouting(project, only, new Set(printed))
    return { ...alone, routing, frame }
  })
}
`,
      }))
    },
  }],
  bundle: true, write: false, platform: 'node', format: 'esm', banner: ownElements,
  loader: { '.css': 'text' },
  footer: { js: '//# sourceURL=midi-workstation.js' },
})).outputFiles[0].contents
const file = await workerBundle('workstation.mjs', compile)
export const {
  musicAutomation, musicCommands, musicSongCommands, MusicHistory, studioApp, takeOff, savedPatch,
  addable, addTo, canBypass, canRemove, canShowSource, deviceReader, isSource, programSource, programsFor, stepProgram, instruments,
  presetSheet, presetTags, presetWords,
  loopCeiling, loopGrowth, loopKnee, loopLimit, resetSends, returnSendTop, returnState, returnStrips, sendsOf, stripState,
  spareStrips, createInsert, createMixer, checkedMixRouting, checkedReturns, mixerBuses, mixKey, mixTiming, audioNodes, defaults,
  controls, deviceKeys, avenueDials, midiControls, holeName, freezeName, ownSounds, soundShelf,
  StepSequence, MusicProject, MusicTransport, MusicDocuments, SongFiles, Wf33Receiver,
  liveInput, padOutput, renderLive, createMusicControllers, MidiGates, gateEnvelope, MidiInputs, MusicScript, midiPan, panGains,
  renderDevices, blendSeam, renderOn, renderParts, catalog, trackDevices, effectCount, addDevice, noteSources, ownSound, ChainLevels, deviceNames, devicesOn, placeExists,
  placeLabel, stripPlaces, laneOf, stripOf, stripDevices, addStripDevice, addableDevices, deviceBank,
  generatorInput, generators, constellation, fresh, availableEffects, vintageUnits, appDirectory, findDevices,
  indexDevices, presetFinder, synonyms, deviceStories, busAudible, canMoveTo, deviceOutput,
  channelTitle, channelHeading, stripTitle, stripHeading, players, TrackLevels, audioTrackLimit, renderSong, renderStrips, onlyStrip,
  exportPlan, stemPlans, mixWait, returnGraph, HistoryTree,
} = await import(file ? pathToFileURL(file) : 'data:text/javascript;base64,' + Buffer.from(await compile()).toString('base64'))

/** A graph with enough Web Audio to follow a signal from a strip to Main. */
export function mixerGraph(stripOutputs = true, sampleRate = 48000) {
  let gains = 0
  const param = () => {
    const set = function (x) { this.value = x }
    return { value: 1, cancelScheduledValues() {}, setTargetAtTime: set, setValueAtTime: set, linearRampToValueAtTime: set }
  }
  const node = extra => ({
    context: ctx, targets: new Set(), ...extra,
    connect(to) { this.targets.add(to); return to },
    disconnect(to) { if (!to) this.targets.clear(); else if (!this.targets.delete(to)) throw Error('Missing mixer connection') },
  })
  const ctx = {
    state: 'running', currentTime: 0, sampleRate,
    createGain() { gains++; return node({ gain: param() }) },
    createStereoPanner: () => node({ pan: param() }),
    createDelay: () => node({ delayTime: param() }),
    createBiquadFilter: () => node({ frequency: param(), Q: param() }),
    createWaveShaper: () => node({}),
    createConstantSource: () => node({ offset: param(), start() {}, stop() {} }),
  }
  ctx.destination = node()
  const seen = []
  // The rack itself needs a browser. These keep its order: effects, pan, level.
  const aux = () => {
    const post = node({}), balance = node({}), output = node({ gain: param() })
    post.connect(balance).connect(output).connect(main)
    return { input: node(), post, balance, output, insert: { align() {}, whenRetimed() {} } }
  }
  const main = node()
  const tape = { a: aux(), b: aux(), solo: s => s.audioTapeASolo || s.audioTapeBSolo, update: (_, ...sent) => seen.push(sent) }
  const mixer = createMixer(audioNodes(ctx), main, tape.b.input, ctx.destination, tape, undefined, stripOutputs)
  return { ctx, mixer, main, a: tape.a.input, b: tape.b.input, seen, tape, initialGains: gains }
}
// Measure at the output of the tap, including its own fader. Store whole
// sample frames to catch roundoff between stages.
export function signalPaths(from, to) {
  const paths = []
  const seen = new Set()
  function follow(node, frames, gain) {
    if (seen.has(node)) throw Error('Feedback in a direct audio route')
    gain *= node.gain?.value ?? 1
    if (!gain) return
    frames += Math.round((node.delayTime?.value ?? 0) * node.context.sampleRate)
    if (node === to) {
      paths.push([frames, gain])
      return
    }
    seen.add(node)
    for (const next of node.targets) follow(next, frames, gain)
    seen.delete(node)
  }
  follow(from, 0, 1)
  return paths.sort(([i, x], [j, y]) => i - j || x - y)
}

/** Synchronous unit edits use look() at the boundaries where the desk releases a key. */
/** Make an edit, such as taking a device off, and return the Undo of the bottom toolbar for it. */
export function undoOf(t, source, edit) {
  const history = songHistory(t, source)
  edit()
  return () => {
    if (!history.undo()) throw Error('There is nothing to undo')
  }
}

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

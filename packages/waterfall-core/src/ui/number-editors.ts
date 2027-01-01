import { studioPortOptions } from '@waterfallsim/studio/ui/studio-options'
import { analogKeys, analogModels } from '@waterfallsim/studio/scene/analog-design'
import { apolloReels } from '@waterfallsim/studio/scene/apollo-design'
import { bassWaves } from '@waterfallsim/studio/scene/bass-waves'
import { holeModels } from '@waterfallsim/studio/scene/blkhole-design'
import { signs } from '@waterfallsim/studio/scene/beat-devil-design'
import { drumScores } from '@waterfallsim/studio/scene/break-score'
import { brinScales } from '@waterfallsim/studio/scene/brin-design'
import { chantStyles } from '@waterfallsim/studio/scene/chant-score'
import { bands, eqKey, eqModes, filterChoices } from '@waterfallsim/sdk/audio/eq/bands'
import { fieldRecordings } from '@waterfallsim/studio/scene/field-design'
import { capsules, micKey, rooms as micSpaces, stands, tracks } from '@waterfallsim/studio/scene/field-mic-design'
import { sweepWaves, ventRoutes, ventShapes } from '@waterfallsim/studio/scene/fumarole-design'
import { limiterOptions } from '@waterfallsim/studio/scene/limiter-design'
import { lookaheads } from '@waterfallsim/studio/scene/glue-design'
import { grainFigures } from '@waterfallsim/studio/scene/grain-score'
import { loops, loopSpeeds } from '@waterfallsim/studio/scene/infinity-design'
import { channelIds, insertOwners, type DeviceKey } from '@waterfallsim/studio/scene/insert-design'
import { moods } from '@waterfallsim/studio/scene/mood-design'
import { figures, tails } from '@waterfallsim/studio/scene/pan-ford-design'
import { irModes, rooms } from '@waterfallsim/studio/scene/reverb-design'
import { laneKey, lanes, percussion } from '@waterfallsim/studio/scene/rhythm'
import { tunings } from '@waterfallsim/studio/scene/sankyoku-design'
import { detectorLanes, sensorLabel } from '@waterfallsim/studio/scene/scene-signals'
import { noiseColors, noiseShapes, noiseTargets } from '@waterfallsim/studio/scene/noise-machine-design'
import { scriptureCadences, scriptureCollections, scriptureCuts, scriptureLandings, scriptureModes,
  scriptureTimings } from '@waterfallsim/studio/scene/scripture-design'
import { synthPatterns } from '@waterfallsim/studio/scene/sequencer'
import { controls, type Parameter } from '@waterfallsim/studio/scene/settings'
import { accentTargets } from '@waterfallsim/studio/scene/tekher-design'
import { rackVoices, rackWires } from '@waterfallsim/studio/scene/video-rack'
import { worldEditions, worldFinishes } from '@waterfallsim/studio/scene/vr-world'
import { wf33Paths, wf33Sounds } from '@waterfallsim/studio/scene/wf33-design'
import { wfSounds } from '@waterfallsim/studio/scene/wf2080-design'
import { birdRecordings, songNames } from '@waterfallsim/studio/scene/wildlife'

/** Numeric codes use their device's option order. An insert on any track
 * inherits the definition of the device port it was made from. */
type Port = Parameter | DeviceKey
const starts = ['Now', 'Next bar']
const inputs = ['Self', 'Mix', 'Bass / Crest', 'Midrange / Impact', 'Treble / Spray']
export const placementOptions = {
  hallCut: ['Share banks', 'Fit to banks', 'Replace land'],
  resortReplace: ['Fit to banks', 'Replace land'],
} as const
export const eqEngines = ['Classic', 'Minimum phase', 'Linear · STD', 'Linear · High', 'Linear · Max',
  'Minimum phase · Matched', 'Linear · STD · Matched', 'Linear · High · Matched', 'Linear · Max · Matched', 'Natural phase'] as const
export const eqOversampling = ['Off', '2×'] as const
// Show the automation code beside its label in Explorer.
const numbered = (values: readonly string[]) => values.map((name, i) => i + ' · ' + name)
const names: Partial<Record<Port, readonly string[]>> = {
  audioEqEngine: numbered(eqEngines),
  audioEqOversample: numbered(eqOversampling),
  ...placementOptions,
  ...limiterOptions,
  rackVoice: rackVoices.map(([name]) => name),
  rackWire: rackWires.map(([name]) => name),
  audioSongType: [...songNames, ...birdRecordings.map(({ name }) => name)],
  audioNoiseMachineColor: noiseColors,
  audioNoiseMachineAShape: noiseShapes,
  audioNoiseMachineATarget: noiseTargets,
  audioNoiseMachineBShape: noiseShapes,
  audioNoiseMachineBTarget: noiseTargets,
  audioFieldRigListen: ['Mix', ...stands.map(n => 'Mic ' + n)],
  audioFieldRigSpace: micSpaces,
  audioFieldTake: fieldRecordings.map(({ name }) => name),
  audioRoom: rooms.map(({ name }) => name),
  audioIRMode: irModes,
  audioIRTarget: rooms.slice(0, 20).map(({ name }) => name),
  audioReturnEchoMode: ['Stereo', 'Multitap'],
  audioReturnEchoPingPong: ['Off', 'On'],
  audioReturnEchoStereo: ['Fold', 'Balance'],
  audioReturnEchoLoopTone: ['Output only', 'Each pass', 'Tape'],
  audioGlueSource: detectorLanes.map(id => inputs[id + 1] ?? sensorLabel(id)),
  audioGlueLookahead: lookaheads.map(ms => ms ? ms + ' ms' : 'Off'),
  audioHoleModel: holeModels,
  audioVentShapeA: ventShapes,
  audioVentShapeB: ventShapes,
  audioVentRoute: ventRoutes,
  audioVentWave: sweepWaves,
  audioApolloGenesis: ['Apollo 11', 'Apollo 8 · Genesis'],
  audioApolloScan: ['Flight', 'Scan'],
  audioApolloReel: apolloReels.map(({ title }) => title),
  audioApolloCall: apolloReels[0]!.calls.map((_, i) => 'Call ' + (i + 1)),
  audioInfinityLoop: loops,
  audioInfinitySpeed: loopSpeeds.map(speed => speed + '×'),
  audioPanFordInterval: figures.map(({ name }) => name),
  audioPanFordSync: ['Seconds', 'Beats'],
  audioPanFordTail: tails,
  audioMood: ['Off', ...moods.map(({ name }) => name)],
  audioBeatDevil: signs.map(([symbol, name]) => symbol + ' · ' + name),
  audioTekherRoute: accentTargets,
  audioWf2080Sound: wfSounds.map(({ name }) => name),
  audioWf33Sound: wf33Sounds.map(({ name }) => name),
  audioWf33Path: wf33Paths.map(({ name }) => name),
  audioBreakKit: ['Synth', 'Legowelt · Punch', 'Legowelt · Mutant'],
  audioBreakPattern: drumScores.map(({ name }) => name),
  audioPadEnter: starts,
  audioBrinEnter: starts,
  audioBrinScale: brinScales.map(({ name }) => name),
  audioChantStyle: chantStyles.map(({ name }) => name),
  audioGrainFigure: grainFigures.map(({ name }) => name),
  audioSankyokuTuning: tunings,
  audioSynthPattern: synthPatterns.map(({ name }, i) => `${i} · ${name}`),
  audioSynthWave: bassWaves.map(({ source }) => source),
  audioScriptureCollection: scriptureCollections.map((name, i) => i === 0 ? 'All books' : name),
  audioScriptureCut: scriptureCuts.map(({ title }) => title),
  audioScriptureTiming: scriptureTimings,
  audioScriptureMode: scriptureModes,
  audioScriptureCadence: scriptureCadences,
  audioScriptureLand: scriptureLandings,
}
for (const { form, finish, choices } of Object.values(worldEditions)) {
  names[form] = choices
  names[finish] = worldFinishes
}
const mics = capsules.map(({ name }) => name)
for (const n of stands) {
  names[micKey(n, 'Model')] = mics
  names[micKey(n, 'Rail')] = tracks
}
for (const lane of lanes) names[laneKey(lane, 'Voice')] = percussion
const filters = filterChoices.map(([name]) => name)
for (const bus of ['chain', 'audio'] as const) {
  names[eqKey(bus, 'Mode')] = eqModes
  for (const { id } of bands) {
    names[eqKey(bus, `${id}Type`)] = filters
    names[eqKey(bus, `Side${id}Type`)] = filters
  }
}
for (const track of [...channelIds, 'Master'] as const) names[analogKeys(track).Model] = analogModels

// Between two seeds there is no intermediate look or sound to scrub to.
// Use the same validated exact-value editor that sliders offer on demand.
const entry = new Set<Port>([
  'terrainSeed', 'citySeed', 'tubeSeed', 'pondSeed', 'patternSeed', 'orbSeed', 'moteSeed', 'toastSeed',
  'pineSeed', 'palmSeed', 'redwoodSeed', 'glitchSeed', 'rackSeed', 'audioNatureSeed', 'audioCricketSeed', 'audioTekherSeed',
  'audioSankyokuSeed', 'audioBrinSeed', 'audioSynthSeed', 'audioBreakSeed',
  'audioTapeShellSeed', 'audioTapeAShellSeed', 'audioTapeBShellSeed',
])

export function numberEditor(key: Parameter) {
  const port = insertOwners.get(key)?.key ?? key
  const options = studioPortOptions(port) ?? names[port]
  if (options) return { kind: 'indexed', key, options } as const
  if (port === 'audioFlightPattern') return { kind: 'steps', key } as const
  if (entry.has(port)) return { kind: 'number', key } as const
  const [, min, max, step] = controls[key]
  if (min === 0 && max === 1 && step === 1) return { kind: 'switch', key } as const
  return { kind: 'slider', key } as const
}

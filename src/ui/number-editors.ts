import { hardware, interpolation, datRates } from '../sim/hardware'
import { analogKeys, analogModels } from '../sim/analog-design'
import { apolloReels } from '../sim/apollo-design'
import { warmModels } from '../sim/audiowarmer-color'
import { bassWaves } from '../sim/bass-waves'
import { holeModels } from '../sim/blkhole-design'
import { signs } from '../sim/beat-devil-design'
import { drumScores } from '../sim/break-score'
import { brinScales } from '../sim/brin-design'
import { chantStyles } from '../sim/chant-score'
import {
  clocks, converterBanks, converterFilters, noiseTypes, quantizers, valvePositions,
} from '../sim/converter-design'
import { echoTimes, flightModes } from '../sim/flight-design'
import { tapeIds, tapeKey, tapeStocks } from '../sim/tape-design'
import { valveModels } from '../sim/valve-design'
import { bands, eqKey, eqModes, filterChoices } from '../sim/equalizer'
import { fieldRecordings } from '../sim/field-design'
import { capsules, micKey, rooms as micSpaces, stands, tracks } from '../sim/field-mic-design'
import { sweepLengths, sweepWaves, ventRoutes, ventShapes } from '../sim/fumarole-design'
import { lookaheads } from '../sim/glue-design'
import { grainFigures } from '../sim/grain-score'
import { loops, loopSpeeds } from '../sim/infinity-design'
import { channelIds, insertOwners, type DeviceKey } from '../sim/insert-design'
import { moods } from '../sim/mood-design'
import { tapGrids } from '../sim/multitap-design'
import { figures, tails } from '../sim/pan-ford-design'
import { irModes, rooms } from '../sim/reverb-design'
import { laneKey, lanes, percussion } from '../sim/rhythm'
import { tunings } from '../sim/sankyoku-design'
import { detectorLanes, sensorLabel } from '../sim/scene-signals'
import { scriptureCadences, scriptureCollections, scriptureCuts, scriptureLandings, scriptureModes, scriptureNoteNames,
  scriptureTimings } from '../sim/scripture-design'
import { synthPatterns } from '../sim/sequencer'
import { controls, type Parameter } from '../sim/settings'
import { combVoices, dubModels, echoClocks, echoModels, echoModes } from '../sim/space-design'
import { accentTargets } from '../sim/tekher-design'
import { rackVoices, rackWires } from '../sim/video-rack'
import { worldEditions, worldFinishes } from '../sim/vr-world'
import { wf33Paths, wf33Sounds } from '../sim/wf33-design'
import { wfSounds } from '../sim/wf2080-design'
import { birdRecordings, songNames } from '../sim/wildlife'

/** Numeric codes use their device's option order. An insert on any track
 * inherits the definition of the device port it was made from. */
type Port = Parameter | DeviceKey
const starts = ['Now', 'Next bar']
const inputs = ['Self', 'Mix', 'Bass / Crest', 'Midrange / Impact', 'Treble / Spray']
export const placementOptions = {
  hallCut: ['Share banks', 'Fit to banks', 'Replace land'],
  resortReplace: ['Fit to banks', 'Replace land'],
} as const
const names: Partial<Record<Port, readonly string[]>> = {
  ...placementOptions,
  rackVoice: rackVoices.map(([name]) => name),
  rackWire: rackWires.map(([name]) => name),
  audioSongType: [...songNames, ...birdRecordings.map(({ name }) => name)],
  audioNightBank: ['Original', 'Marsh radio'],
  audioFieldRigListen: ['Mix', ...stands.map(n => 'Mic ' + n)],
  audioFieldRigSpace: micSpaces,
  audioFieldTake: fieldRecordings.map(({ name }) => name),
  audioRoom: rooms.map(({ name }) => name),
  audioIRMode: irModes,
  audioIRTarget: rooms.slice(0, 20).map(({ name }) => name),
  audioReturnEchoMode: ['Stereo', 'Multitap'],
  audioReturnEchoPingPong: ['Off', 'On'],
  audioReturnEchoGrid: tapGrids,
  audioReturnEchoLoopTone: ['Output only', 'Each pass', 'Tape'],
  audioFlightBank: flightModes,
  audioFlightValve: valveModels,
  audioFlightLeft: echoTimes,
  audioFlightRight: echoTimes,
  ...hardware,
  audioConverterReplay: interpolation,
  audioConverterBank: converterBanks,
  audioConverterNoise: noiseTypes,
  audioConverterCapture: converterFilters,
  audioConverterRestore: converterFilters,
  audioConverterValve: valveModels,
  audioConverterSockets: valvePositions,
  audioConverterClock: clocks,
  audioConverterQuantizer: quantizers,
  audioGlueSource: detectorLanes.map(id => inputs[id + 1] ?? sensorLabel(id)),
  audioGlueLookahead: lookaheads.map(ms => ms ? ms + ' ms' : 'Off'),
  audioHoleModel: holeModels,
  audioWarmBands: ['One band', 'Three bands'],
  audioWarmModel: warmModels,
  audioCombVoice: combVoices,
  audioDubModel: dubModels,
  audioEchoModel: echoModels,
  audioEchoMode: echoModes,
  audioEchoClock: echoClocks,
  audioVentShapeA: ventShapes,
  audioVentShapeB: ventShapes,
  audioVentRoute: ventRoutes,
  audioVentLength: sweepLengths.map(([name]) => name),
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
  audioScriptureLeftNote: scriptureNoteNames,
  audioScriptureRightNote: scriptureNoteNames,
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
for (const deck of tapeIds) {
  names[tapeKey(deck, 'RecordValve')] = valveModels
  names[tapeKey(deck, 'PlayValve')] = valveModels
  names[tapeKey(deck, 'Machine')] = hardware.audioTapeMachine
  names[tapeKey(deck, 'Digital')] = datRates
  names[tapeKey(deck, 'Stock')] = tapeStocks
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
  'pineSeed', 'palmSeed', 'redwoodSeed', 'glitchSeed', 'rackSeed', 'audioNatureSeed', 'audioTekherSeed',
  'audioSankyokuSeed', 'audioBrinSeed', 'audioSynthSeed', 'audioBreakSeed',
])

export function numberEditor(key: Parameter) {
  const port = insertOwners.get(key)?.key ?? key
  const options = names[port]
  if (options) return { kind: 'indexed', key, options } as const
  if (port === 'audioFlightPattern') return { kind: 'steps', key } as const
  if (entry.has(port)) return { kind: 'number', key } as const
  const [, min, max, step] = controls[key]
  if (min === 0 && max === 1 && step === 1) return { kind: 'switch', key } as const
  return { kind: 'slider', key } as const
}

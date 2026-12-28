import { hardware, interpolation, datRates } from '../sim/hardware'
import { mistbankOptions } from '../sim/mistbank-design'
import { undertowButtons, undertowOptions } from '../sim/undertow-design'
import { riptideOptions } from '../sim/riptide-design'
import { rotorSpeeds } from '../sim/rotor-design'
import { warmModels } from '../sim/audiowarmer-color'
import { tapeStocks } from '../sim/coating-design'
import {
  clocks, converterBanks, converterFilters, noiseTypes, quantizers, valvePositions,
} from '../sim/converter-design'
import { glueModels } from '../sim/glue-models'
import { coilNames } from '../sim/echo-reel-design'
import { echoBeats, flightModes } from '../sim/flight-design'
import { sweepLengths } from '../sim/fumarole-design'
import { frequency } from '../sim/modulation'
import { returnSeconds } from '../sim/pan-ford-design'
import { gridBeats } from '../sim/multitap-design'
import { echoTime as returnTime } from '../sim/return-design'
import { inTime, scriptureNotes, timedEchoes } from '../sim/scripture-design'
import { deviceKeys, insertOwners, type DeviceKey } from '../sim/insert-design'
import { channels, controls, type Channel, type Parameter, type Settings } from '../sim/settings'
import { combVoices, dubModels, echoTime, echoModels, echoModes, spaceControls } from '../sim/space-design'
import { serviceChoices } from '../sim/tape-service-design'
import { tapeIds, tapeKey } from '../sim/tape-design'
import { valveModels } from '../sim/valve-design'
import { tankNames } from '../sim/vintage-room-design'
import { beatLengths, beatScale, type BeatScale } from './beat-scale'

const flight = beatScale(echoBeats)
const scripture = beatScale(scriptureNotes.map(([, steps]) => steps / 4), 'In ms')
const ticks = Array.from({ length: 17 }, (_, i) => i / 8)
const lengths: Partial<Record<Parameter | DeviceKey, BeatScale>> = {
  audioReturnEchoBeats: beatScale(ticks, 'Offset only'),
  audioDelayBeats: beatScale(ticks.slice(0, 9), 'Off'),
  audioReturnEchoGrid: beatScale(gridBeats),
  audioVentLength: beatScale(sweepLengths.map(([, steps]) => steps / 4)),
  audioScriptureLeftNote: scripture,
  audioScriptureRightNote: scripture,
  audioFlightLeft: flight,
  audioFlightRight: flight,
  // At 60 BPM the first head's time in seconds is also its length in beats.
  audioEchoClock: beatScale(Array.from({ length: spaceControls.audioEchoClock[2] + 1 }, (_, clock) => echoTime(0, clock, 60) / 1000)),
}

// The LFO and Spring store a duration in beats, not a menu index.
const cycles = beatLengths(controls.divisionA[2])
const repeats = beatLengths(controls.audioPanFordBeats[2])
const voices = new Map<Parameter, Channel>(channels.map(id => [`division${id}`, id]))

export function studioBeats(key: Parameter) {
  if (key === 'audioPanFordBeats') return repeats
  if (voices.has(key)) return cycles
  return lengths[insertOwners.get(key)?.key ?? key]
}

/** Read the device's clock, including its offset, free time or delay limit. */
export function beatTime(key: Parameter, scale: BeatScale, s: Settings) {
  if (key === 'audioPanFordBeats') {
    if (s.audioPanFordTail < .5 || s.audioPanFordSync < .5) return
    return 1000 * returnSeconds(s, s.audioTempo)
  }
  const id = voices.get(key)
  if (id) return s[`sync${id}`] ? 1000 / frequency(s, id) : undefined
  if (key === 'audioReturnEchoBeats') return returnTime(s) * 1000
  if (scale === scripture) {
    if (!inTime(s)) return
    const times = timedEchoes(s)
    return key === 'audioScriptureLeftNote' ? times.audioScriptureLeft : times.audioScriptureRight
  }
  const owner = insertOwners.get(key)
  if (owner?.key === 'audioEchoClock')
    return echoTime(s[deviceKeys(owner.id).audioEchoTime], s[key], s.audioTempo, Math.round(s[deviceKeys(owner.id).audioEchoMachine]))
  return 60000 * (scale.beats[Math.round(s[key])] ?? 0) / s.audioTempo
}

/** Indexed audio controls keep their numeric setting and automation routes.
 * Resolve a local strip back to the same options as the device face. */
const names: Partial<Record<Parameter | DeviceKey, readonly string[]>> = {
  ...riptideOptions, ...mistbankOptions, ...undertowOptions,
  audioRotorSpeed: rotorSpeeds,
  audioConverterClock: clocks,
  audioConverterQuantizer: quantizers,
  audioConverterBank: converterBanks,
  audioConverterNoise: noiseTypes,
  audioConverterCapture: converterFilters,
  audioConverterRestore: converterFilters,
  audioConverterSockets: valvePositions,
  audioConverterValve: valveModels,
  audioFlightBank: flightModes,
  audioFlightValve: valveModels,
  ...hardware,
  audioGlueMachine: ['Off', ...hardware.audioGlueMachine.slice(1)],
  audioConverterReplay: interpolation,
  audioGlueModel: glueModels,
  audioWarmBands: ['One band', 'Three bands'],
  audioWarmModel: warmModels,
  audioWarmValve: valveModels,
  audioWarmStock: tapeStocks,
  audioTankModel: tankNames,
  audioTankValve: valveModels,
  audioCombVoice: combVoices,
  audioDubModel: dubModels,
  audioEchoDistance: ['Clock', 'Inches', 'Milliseconds'],
  audioEchoMode: echoModes,
  audioEchoModel: echoModels,
  audioEchoRecordValve: valveModels,
  audioEchoPlayValve: valveModels,
  audioEchoStock: tapeStocks,
  audioEchoCoils: coilNames,
}
for (const lane of tapeIds) {
  names[tapeKey(lane, 'RecordValve')] = valveModels
  names[tapeKey(lane, 'PlayValve')] = valveModels
  names[tapeKey(lane, 'Machine')] = hardware.audioTapeMachine
  names[tapeKey(lane, 'Digital')] = datRates
  names[tapeKey(lane, 'Stock')] = tapeStocks
  for (const field of Object.keys(serviceChoices) as (keyof typeof serviceChoices)[]) {
    names[tapeKey(lane, field)] = serviceChoices[field]
  }
}

export function studioOptions(key: Parameter) {
  return studioPortOptions(insertOwners.get(key)?.key ?? key)
}

export function studioPortOptions(port: Parameter | DeviceKey) {
  return lengths[port]?.names ?? names[port]
}

export function studioValue(key: string, value: unknown) {
  if (typeof value !== 'number') return
  const scale = studioBeats(key as Parameter)
  if (scale?.stepsPerBeat) return scale.names[value * scale.stepsPerBeat - 1]
  if (!Number.isInteger(value)) return
  const port = insertOwners.get(key)?.key
  if (port && undertowButtons.has(port)) return ['Off', 'On'][value]
  return studioOptions(key as Parameter)?.[value]
}

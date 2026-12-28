import { warmModels } from '../sim/audiowarmer-color'
import { tapeStocks } from '../sim/coating-design'
import {
  clocks, converterBanks, converterFilters, filterPositions, filterTypes, noiseTypes, quantizers, valvePositions,
} from '../sim/converter-design'
import { coilNames } from '../sim/echo-reel-design'
import { echoBeats, flightModes } from '../sim/flight-design'
import { sweepLengths } from '../sim/fumarole-design'
import { gridBeats } from '../sim/multitap-design'
import { echoTime as returnTime } from '../sim/return-design'
import { inTime, scriptureCadences, scriptureLandings, scriptureNotes, scriptureTimings, timedEchoes } from '../sim/scripture-design'
import { deviceKeys, insertOwners, type DeviceKey } from '../sim/insert-design'
import type { Parameter, Settings } from '../sim/settings'
import { combVoices, dubModels, echoTime, echoModels, echoModes, spaceControls } from '../sim/space-design'
import { tapeIds, tapeKey } from '../sim/tape-design'
import { valveModels } from '../sim/valve-design'
import { tankNames } from '../sim/vintage-room-design'
import { beatScale, type BeatScale } from './beat-scale'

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

export function studioBeats(key: Parameter) {
  return lengths[insertOwners.get(key)?.key ?? key]
}

/** Read the device's clock, including its offset, free time or delay limit. */
export function beatTime(key: Parameter, scale: BeatScale, s: Settings) {
  if (key === 'audioReturnEchoBeats') return returnTime(s) * 1000
  if (scale === scripture) {
    if (!inTime(s)) return
    const times = timedEchoes(s)
    return key === 'audioScriptureLeftNote' ? times.audioScriptureLeft : times.audioScriptureRight
  }
  const owner = insertOwners.get(key)
  if (owner?.key === 'audioEchoClock')
    return echoTime(s[deviceKeys(owner.id).audioEchoTime], s[key], s.audioTempo)
  return 60000 * (scale.beats[Math.round(s[key])] ?? 0) / s.audioTempo
}

/** Indexed audio controls keep their numeric setting and automation routes.
 * Resolve a local strip back to the same options as the device face. */
const names: Partial<Record<Parameter | DeviceKey, readonly string[]>> = {
  audioScriptureTiming: scriptureTimings,
  audioScriptureCadence: scriptureCadences,
  audioScriptureLand: scriptureLandings,
  audioConverterClock: clocks,
  audioConverterQuantizer: quantizers,
  audioConverterFilter: filterTypes,
  audioConverterPosition: filterPositions,
  audioConverterBank: converterBanks,
  audioConverterNoise: noiseTypes,
  audioConverterCapture: converterFilters,
  audioConverterRestore: converterFilters,
  audioConverterSockets: valvePositions,
  audioConverterValve: valveModels,
  audioFlightBank: flightModes,
  audioFlightValve: valveModels,
  audioWarmBands: ['One band', 'Three bands'],
  audioWarmModel: warmModels,
  audioWarmValve: valveModels,
  audioWarmStock: tapeStocks,
  audioTankModel: tankNames,
  audioTankValve: valveModels,
  audioCombVoice: combVoices,
  audioDubModel: dubModels,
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
  names[tapeKey(lane, 'Stock')] = tapeStocks
}

export function studioOptions(key: Parameter) {
  const local = insertOwners.get(key)?.key ?? key
  return lengths[local]?.names ?? names[local]
}

export function studioValue(key: string, value: unknown) {
  if (typeof value !== 'number' || !Number.isInteger(value)) return
  return studioOptions(key as Parameter)?.[value]
}

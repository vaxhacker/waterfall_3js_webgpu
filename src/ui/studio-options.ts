import { warmModels } from '../sim/audiowarmer-color'
import { tapeStocks } from '../sim/coating-design'
import {
  clocks, converterBanks, converterFilters, filterPositions, filterTypes, noiseTypes, quantizers, valvePositions,
} from '../sim/converter-design'
import { coilNames } from '../sim/echo-reel-design'
import { echoTimes, flightModes } from '../sim/flight-design'
import { insertOwners, type DeviceKey } from '../sim/insert-design'
import type { Parameter } from '../sim/settings'
import { combVoices, dubModels, echoClocks, echoModels, echoModes } from '../sim/space-design'
import { tapeIds, tapeKey } from '../sim/tape-design'
import { valveModels } from '../sim/valve-design'
import { tankNames } from '../sim/vintage-room-design'

/** Indexed audio controls keep their numeric setting and automation routes.
 * Resolve a local strip back to the same options as the device face. */
const names: Partial<Record<Parameter | DeviceKey, readonly string[]>> = {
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
  audioFlightLeft: echoTimes,
  audioFlightRight: echoTimes,
  audioFlightValve: valveModels,
  audioWarmBands: ['One band', 'Three bands'],
  audioWarmModel: warmModels,
  audioWarmValve: valveModels,
  audioWarmStock: tapeStocks,
  audioTankModel: tankNames,
  audioTankValve: valveModels,
  audioCombVoice: combVoices,
  audioDubModel: dubModels,
  audioEchoClock: echoClocks,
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
  return names[insertOwners.get(key)?.key ?? key]
}

export function studioValue(key: string, value: unknown) {
  if (typeof value !== 'number' || !Number.isInteger(value)) return
  return studioOptions(key as Parameter)?.[value]
}

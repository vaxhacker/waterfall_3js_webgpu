import { warmModels } from '../sim/audiowarmer-color'
import { tapeStocks } from '../sim/coating-design'
import {
  clocks, converterBanks, converterFilters, filterPositions, filterTypes, noiseTypes, quantizers, valvePositions,
} from '../sim/converter-design'
import { coilNames } from '../sim/echo-reel-design'
import { echoTimes, flightModes } from '../sim/flight-design'
import { sweepLengths } from '../sim/fumarole-design'
import { tapGrids } from '../sim/multitap-design'
import { scriptureNoteNames } from '../sim/scripture-design'
import { insertOwners, type DeviceKey } from '../sim/insert-design'
import type { Parameter } from '../sim/settings'
import { combVoices, dubModels, echoClocks, echoModels, echoModes } from '../sim/space-design'
import { serviceChoices } from '../sim/tape-service-design'
import { tapeIds, tapeKey } from '../sim/tape-design'
import { valveModels } from '../sim/valve-design'
import { tankNames } from '../sim/vintage-room-design'

export const turnNames = sweepLengths.map(([name]) => name)
const divisions = new Set<readonly string[]>([turnNames, echoTimes, echoClocks, tapGrids, scriptureNoteNames])
export const isBeatList = (options: readonly string[]) => divisions.has(options)

/** Indexed audio controls keep their numeric setting and automation routes.
 * Resolve a local strip back to the same options as the device face. */
const names: Partial<Record<Parameter | DeviceKey, readonly string[]>> = {
  audioReturnEchoGrid: tapGrids,
  audioVentLength: turnNames,
  audioScriptureLeftNote: scriptureNoteNames,
  audioScriptureRightNote: scriptureNoteNames,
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
  names[tapeKey(lane, 'Stock')] = tapeStocks
  for (const field of Object.keys(serviceChoices) as (keyof typeof serviceChoices)[]) {
    names[tapeKey(lane, field)] = serviceChoices[field]
  }
}

export function studioOptions(key: Parameter) {
  return names[insertOwners.get(key)?.key ?? key]
}

export function studioValue(key: string, value: unknown) {
  if (typeof value !== 'number' || !Number.isInteger(value)) return
  return studioOptions(key as Parameter)?.[value]
}

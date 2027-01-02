import { effectOrder, type RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import { glueModels } from '@waterfallsim/studio/scene/glue-models'
import { deviceKeys, isReturn, type DeviceKey, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { anySolo, busAudible, mixerBuses, mixKey } from '@waterfallsim/studio/scene/mixer'
import { hasTaps, tapKey, tapNumbers } from '@waterfallsim/studio/scene/multitap-design'
import { hostEnabled } from '@waterfallsim/studio/scene/processor-routing'
import { isPictureLane, isTrigger, pictureTarget, sensorIndex } from '@waterfallsim/studio/scene/scene-detectors'
import { channels, lfoBit } from '@waterfallsim/studio/scene/lfo-sources'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { contributing } from '@waterfallsim/studio/scene/signal-mix'
import { echoHeads } from '@waterfallsim/studio/scene/space-design'
import { fallsStrip } from '@waterfallsim/studio/scene/strip-catalog'
import { towBands, towSplits } from '@waterfallsim/studio/scene/undertow-design'
import type { Vintage } from '@waterfallsim/studio/scene/vintage-design'
import { tankNames } from '@waterfallsim/studio/scene/vintage-room-design'

/** What the Audio Engineer goals measure. Each one is the best score reached in
 * a single scene. SPECTRASCOPE sends meterHold itself, in seconds measured. */
export const engineerFeats = [
  'fallsTrio', 'wetOnly', 'meterHold', 'wfDuo', 'panSpring', 'sensorMix', 'clockMix',
  'stereoBounce', 'rippleSwing', 'ripplePan', 'areaRoom', 'mistPulse', 'mistSides',
  'dubHeads', 'dubSpring', 'rotorRatio', 'ripFilters', 'towTypes', 'warmBands', 'valveSag',
  'eventHorizon', 'wideClock', 'parallelGlue', 'linearGlass', 'glassWidth', 'headGaps',
  'tapeCodec', 'stripOrder',
] as const
type EngineerFeat = (typeof engineerFeats)[number]
// These three lists share the shelf "studio" in the saved progress. The names
// are saved, so a renamed circuit or tank would have to be collected again.
/** The Glue circuits after Clean. */
export const circuits = glueModels.slice(1, 7)
/** The vintage spaces after Impulse. */
export const tanks = tankNames.slice(1, 5)
/** Spillway EX and Albion EX. */
export const boards = ['programEx', 'classicEx'] as const
/** Position 6 of a Tape's Recorder menu, the PCM-R500. It is digital, so the
 * heads, the encoder and the tape speed do nothing. */
const digitalRecorder = 6

/** Only new, non-flat connections to sound controls. Repeated destinations
 * of a single sensor or oscillator still use just one source. */
function patchCords(s: Settings, start: Settings) {
  const sensors = new Set<number>(), clocks = new Set<number>()
  const { mix, source, targets } = s.octopus
  const audioArms = targets.filter(t => t.key.startsWith('audio') && t.low !== t.high)
  for (const key of Object.keys(s.routes) as Parameter[]) {
    // Octopus can carry one shared sidechain into several audio arms.
    // A route on an arm itself has the arm's ordinary setting address.
    const direct = key.startsWith('audio')
    // With its own signal mixer the Octopus no longer listens to that input.
    const arms = key === source && !mix ? audioArms : []
    if (!direct && !arms.length) continue
    const fresh = (bit: number) => {
      const range = s.routeRanges[key]?.[bit]
      if (range && range.min === range.max) return false
      const amount = (scene: Settings) => (scene.routes[key] ?? 0) & bit ? scene.routeAmounts[key]?.[bit] ?? 1 : 0
      return amount(s) && (amount(s) !== amount(start) || (bit === 16 && s.chainLanes[key] !== start.chainLanes[key]))
    }
    const lane = s.chainLanes[key] ?? 0
    const allowed = !isPictureLane(lane) || (pictureTarget(key) && (direct || arms.some(t => pictureTarget(t.key))))
    if (s.sceneDepth && sensorIndex(lane) >= 0 && !isTrigger(lane) && allowed && fresh(16)) sensors.add(lane)
    for (const [i, id] of channels.entries()) {
      if (s[`sync${id}`] && s[`depth${id}`] && fresh(lfoBit(id))) clocks.add(i)
    }
  }
  // The signal mixer holds up to three sensors or LFOs and drives every arm.
  if (mix && !mix.bypass && audioArms.length) for (const [i, { lane, weight }] of mix.sources.entries()) {
    const before = start.octopus.mix?.sources.some(row => row.lane === lane && row.weight === weight)
    if (!weight || before || !contributing(mix, i) || lane === 'Manual') continue
    if (typeof lane === 'string') {
      if (s[`sync${lane}`] && s[`depth${lane}`]) clocks.add(channels.indexOf(lane))
    } else if (s.sceneDepth && sensorIndex(lane) >= 0 && !isTrigger(lane) &&
      (!isPictureLane(lane) || audioArms.some(t => pictureTarget(t.key)))) sensors.add(lane)
  }
  return { sensorMix: sensors.size, clockMix: clocks.size }
}

/** Follow the saved strip paths once per check, without opening a meter or
 * reading modulated values. Keep the best single rack, never combine knobs
 * on different copies of a device. */
export function engineerProgress(s: Settings, start: Settings) {
  const scores: Partial<Record<EngineerFeat, number>> = {}
  const studio = new Set<string>()
  const best = (name: EngineerFeat, count = 1) => {
    if (count > (scores[name] ?? 0)) scores[name] = count
  }
  const changed = (key: keyof Settings) => s[key] !== start[key]
  const solo = anySolo(s)
  const sources = mixerBuses.filter(({ id, sources }) => busAudible(s, id, solo) && sources.some(key => s[key] > 0))
  const returnsOnly = !!(s.audioTapeASolo || s.audioTapeBSolo)
  const echo = !s.audioReturnEchoBypass && (!s.audioReturnEchoMode || hasTaps(s))
  const room = !s.audioReturnReverbBypass
  const a = echo && !s.audioTapeAMute && s.audioTapeALevel > -60 && (!returnsOnly || s.audioTapeASolo)
  const b = room && !s.audioTapeBMute && s.audioTapeBLevel > -60 && (!returnsOnly || s.audioTapeBSolo)
  const paths = new Set<TrackId>()
  for (const { id } of sources) {
    const sendA = mixKey(id, 'TapeA'), sendB = mixKey(id, 'TapeB'), dry = mixKey(id, 'Dry')
    const toA = a && s[sendA] > -60, toB = b && s[sendB] > -60
    if (toA) paths.add('TapeA')
    if (toB) paths.add('TapeB')
    if (toA && toB && s[dry] === -60 && changed(dry) && changed(sendA) && changed(sendB)) best('wetOnly')
    if (toA || toB || (!returnsOnly && s[dry] > -60)) paths.add(id)
  }
  if (!paths.size) return { scores, studio }
  paths.add('Master')
  Object.assign(scores, patchCords(s, start))
  if (paths.has('Falls')) best('fallsTrio', fallsStrip.sources.filter(key => changed(key) && s[key] > 0).length)
  if (paths.has('Wf33') && paths.has('Wf2080') && changed('audioMixWf33Pan') && changed('audioMixWf2080Pan') &&
    s.audioMixWf33Pan * s.audioMixWf2080Pan < 0) best('wfDuo')
  if (paths.has('PanFord') && s.audioPanFordTail === 1 && s.audioPanFordEcho && s.audioPanFordSpace &&
    s.audioPanFordSync && changed('audioPanFordBeats') && s.audioPanFordBeats === .75) best('panSpring')

  if (paths.has('TapeA')) {
    if (s.audioReturnEchoMode) {
      if (s.audioReturnEchoGrid === 1 && changed('audioReturnEchoSwing') && s.audioReturnEchoSwing >= 20) best('rippleSwing')
      if (s.audioReturnEchoPingPong && s.audioReturnEchoRegen) best('ripplePan', tapNumbers.filter(n =>
        s[tapKey(n, 'Level')] && s[tapKey(n, 'Feedback')] && changed(tapKey(n, 'Pan')) && Math.abs(s[tapKey(n, 'Pan')]) >= 50).length)
    } else if (changed('audioReturnEchoCross') && s.audioReturnEchoCross === 100 &&
      changed('audioReturnEchoBeats') && s.audioReturnEchoBeats === 4 && s.audioReturnEchoFeedback) best('stereoBounce')
  }
  function tank(model: number, blend: number, area: number, tuned: boolean) {
    const name = tankNames[model]
    if (name && model && blend && area < 100 && tuned) studio.add(name)
  }
  if (paths.has('TapeB')) {
    tank(s.audioTankModel, s.audioTankBlend, s.audioArea, changed('audioTankModel') || changed('audioTankDecay'))
    if (s.audioArea === 50 && changed('audioArea') && changed('audioPredelay') && s.audioPredelay > 0 && !s.audioDelayBeats)
      best('areaRoom')
  }
  function board(v: Vintage | undefined, before: Vintage | undefined) {
    if (!v?.on || !boards.some(id => id === v.id)) return
    const old = v.id === before?.id ? before.values : undefined
    const { drive = 0, trim = 0 } = v.values
    if (drive > 0 && trim < 0 && drive !== old?.drive && trim !== old?.trim)
      studio.add(v.id)
  }
  for (const id of paths) {
    const keys = deviceKeys(id), order = effectOrder(s, id)
    // The tape heads of the returns are always fully wet and have no Mix.
    type Dial = Exclude<DeviceKey, 'audioTapeMix'>
    const value = (key: Dial) => s[keys[key]]
    const moved = (key: Dial) => changed(keys[key])
    /** In the rack, switched on and with its Mix above zero. */
    const active = (effect: RackEffect) => order.includes(effect) && hostEnabled(id, effect)(s)
    board(s.vintageEQ?.[id], start.vintageEQ?.[id])
    const fitted = s.vintageFX?.[id]
    if (fitted) for (const name of order) {
      if (fitted[name]?.on && active(name)) board(fitted[name], start.vintageFX?.[id]?.[name])
    }
    if (active('Reverb')) tank(value('audioTankModel'), value('audioTankBlend'), value('audioArea'),
      moved('audioTankModel') || moved('audioTankDecay'))
    if (active('MISTBANK')) {
      if (value('audioMistClock') && value('audioMistFeel') === 1 && moved('audioMistClock')) best('mistPulse')
      if (value('audioMistMode') && value('audioMistEarlyLevel') > -60 && value('audioMistLateLevel') > -60 &&
        moved('audioMistEarlyBalance') && moved('audioMistLateBalance') &&
        value('audioMistEarlyBalance') <= -50 && value('audioMistLateBalance') >= 50) best('mistSides')
    }
    if (active('SPACEDUB') && value('audioDubModel') === 2 && value('audioEchoMachine') !== 7 && !value('audioDubCut')) {
      const mode = value('audioEchoMode')
      if (echoHeads(mode).length === 3 && value('audioEchoDistance') === 2) {
        const times = ['audioEchoTime', 'audioEchoTime2', 'audioEchoTime3'] as const
        if (times.every(moved) && value(times[1]) === 2 * value(times[0]) && value(times[2]) === 3 * value(times[0])) best('dubHeads')
      }
      if (mode >= 4 && value('audioEchoCoils') && value('audioEchoSpring') && moved('audioEchoDecay') &&
        value('audioEchoDecay') >= 4) best('dubSpring')
    }
    if (active('ROT0R') && value('audioRotorSpeed') === 2 && !value('audioRotorHold') &&
      moved('audioRotorHornFast') && moved('audioRotorDrumFast') &&
      2 * value('audioRotorHornFast') === 3 * value('audioRotorDrumFast')) best('rotorRatio')
    if (active('RIPTIDE')) best('ripFilters', (['A', 'B', 'C'] as const).filter(band =>
      value(`audioRip${band}Mode`) && value(`audioRip${band}Level`) > -60 && moved(`audioRip${band}Hz`)).length)
    if (active('UNDERTOW')) {
      const edges = towSplits({ audioTowLow: value('audioTowLow'), audioTowMid: value('audioTowMid'), audioTowHigh: value('audioTowHigh') })
      const bands = towBands.filter(n => edges[n] > (edges[n - 1] ?? 0))
      const solo = bands.some(n => value(`audioTow${n}Solo`))
      const types = new Set<number>()
      for (const n of bands) {
        if (solo ? !value(`audioTow${n}Solo`) : value(`audioTow${n}Mute`)) continue
        const key = `audioTow${n}Type` as const
        if (moved(key) && value(key) && value(`audioTow${n}Mix`) && value(`audioTow${n}Level`) > -60) types.add(value(key))
      }
      best('towTypes', types.size)
    }
    if (active('AUDIOWARMER')) {
      if (value('audioWarmBands')) best('warmBands', (['Low', 'Mid', 'High'] as const).filter(band =>
        moved(`audioWarm${band}Bend`) && value(`audioWarm${band}Bend`) > 0).length)
      if (value('audioWarmModel') === 2 && value('audioWarmValve') && value('audioWarmGrid') > 0 &&
        moved('audioWarmGrid') && moved('audioWarmSag') && value('audioWarmSag') >= 75) best('valveSag')
    }
    if (active('FUMAR0LE') && active('BLKH0LE') && order.indexOf('FUMAR0LE') < order.indexOf('BLKH0LE') &&
      moved('audioVentHzA') && moved('audioHoleGravity') && value('audioHoleGravity') < 0) best('eventHorizon')
    if (active('Converter') && value('audioConverterBank') && !value('audioConverterClock') &&
      moved('audioConverterWideHz') && value('audioConverterWideHz') <= 8000 &&
      moved('audioConverterProtect') && value('audioConverterProtect') > 0) best('wideClock')
    if (active('Glue')) {
      // A Hardware choice replaces the circuit, so only a circuit that plays counts.
      const model = value('audioGlueMachine') ? 0 : value('audioGlueModel'), circuit = glueModels[model]
      if (model && circuit && (moved('audioGlueModel') || moved('audioGlueColor'))) studio.add(circuit)
      if (moved('audioGlueMix') && value('audioGlueMix') === 50 &&
        moved('audioGlueRatio') && value('audioGlueRatio') >= 4 && value('audioGlueRange')) best('parallelGlue')
    }
    if (active('EQ') && value('audioEqEngine')) {
      if (value('audioEqEngine') >= 2 && value('audioEqOversample') && moved('audioEqLowCut') && value('audioEqLowCut') > 0)
        best('linearGlass')
      if (value('audioEqMode') === 1 && moved('audioEqWidth') && value('audioEqWidth') >= 120 &&
        moved('audioEqTrim') && value('audioEqTrim') < 0) best('glassWidth')
    }
    if (isReturn(id) || !active('Tape') || value('audioTapeMachine') === digitalRecorder) continue
    if (value('audioTapeProfile') === 1 && !value('audioTapeMediumOff') && moved('audioTapeWriteGap') &&
      // Gaps in µm. Both dials move in steps of 0.1 µm, so half a step absorbs only rounding.
      moved('audioTapeReadGap') && Math.abs(value('audioTapeWriteGap') - 2 * value('audioTapeReadGap')) < .05) best('headGaps')
    if (value('audioTapeEncode') && moved('audioTapeEncode') && (value('audioTapeDecode') === 6 ||
      value('audioTapeDecode') === value('audioTapeEncode')) && moved('audioTapeRecord') && value('audioTapeRecord') > 0) best('tapeCodec')
    if (active('Gate') && value('audioGateFloor') < 0 && active('Glue') && moved('audioGateThreshold') &&
      moved('audioGlueAttack') && moved('audioTapeSpeed') && order.indexOf('Gate') < order.indexOf('Glue') &&
      order.indexOf('Glue') < order.indexOf('Tape')) best('stripOrder')
  }
  return { scores, studio }
}

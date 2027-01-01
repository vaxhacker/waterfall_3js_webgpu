import { html } from 'lit'
import { guard } from 'lit/directives/guard.js'
import type { RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import { deckFields, deviceKeys, eqFields, glueFields, isReturn, reverbFields, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { converterKeys } from '@waterfallsim/studio/scene/converter-design'
import { holeFields } from '@waterfallsim/studio/scene/blkhole-design'
import { isSpace, spaceFields } from '@waterfallsim/studio/scene/space-design'
import { ventFields } from '@waterfallsim/studio/scene/fumarole-design'
import { warmFields } from '@waterfallsim/studio/scene/audiowarmer-catalog'
import { colorFields } from '@waterfallsim/studio/scene/color-catalog'
import { riptideFields } from '@waterfallsim/studio/scene/riptide-design'
import { mistbankFields } from '@waterfallsim/studio/scene/mistbank-design'
import '@waterfallsim/studio/ui/riptide-device'
import '@waterfallsim/studio/ui/mistbank-device'
import { undertowFields } from '@waterfallsim/studio/scene/undertow-design'
import '@waterfallsim/studio/ui/undertow-device'
import '@waterfallsim/studio/ui/color-device'
import '@waterfallsim/studio/ui/wavefolder-device'
import { gateFields } from '@waterfallsim/studio/scene/gate-design'
import { linkDependencies } from '@waterfallsim/studio/scene/edit-links'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { insertBlock } from '@waterfallsim/studio/ui/channel-status'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { returnStatus } from '@waterfallsim/studio/ui/return-status'
import { equalizerAddress } from '@waterfallsim/studio/ui/eq-address'
import '@waterfallsim/studio/ui/vintage-panel'
import '@waterfallsim/studio/ui/equalizer'
import type { EQPeer } from '@waterfallsim/studio/ui/equalizer'
import '@waterfallsim/studio/ui/master-compressor'
import '@waterfallsim/studio/ui/converter-device'
import '@waterfallsim/studio/ui/tape'
import '@waterfallsim/studio/ui/reverb-device'
import '@waterfallsim/studio/ui/blkhole-device'
import '@waterfallsim/studio/ui/space-device'
import '@waterfallsim/studio/ui/fumarole-device'
import '@waterfallsim/studio/ui/audiowarmer-device'
import '@waterfallsim/studio/ui/gate-device'
import '@waterfallsim/studio/ui/rotor-device'

const fields = {
  ...colorFields, ...spaceFields, RIPTIDE: riptideFields, MISTBANK: mistbankFields, UNDERTOW: undertowFields,
  EQ: eqFields, Tape: deckFields, Glue: glueFields, Reverb: reverbFields, BLKH0LE: holeFields, FUMAR0LE: ventFields, AUDIOWARMER: warmFields, Gate: gateFields,
}

/** One view of one strip's settings. The faces only read it, and report
 * every edit as a bubbling `tune` patch. */
export interface EffectFace {
  /** The settings that sound now, with modulation. */
  settings: Settings
  /** The authored settings underneath. */
  base: Settings | undefined
  /** `preview` draws a silent picture for a picker. */
  enabled: boolean | 'preview'
  paused: boolean
  sampleRate: number | undefined
  /** Identifies the scene, so an unfinished edit never lands in another one. */
  visit: object | undefined
  /** Keep the same function between renders. */
  readAuthored: (visit: object | undefined) => Settings | undefined
  pins: readonly Field[] | undefined
  folded?: boolean
  stripName?: string | undefined
  stripKeys?: import('@waterfallsim/studio/ui/chain-lane').StripKeys
  /** The strips that this one's EQ can be compared with. */
  peers?: readonly EQPeer[] | undefined
  /** A waterfall for AUDIOWARMER, from hosts that ship one. */
  warmFalls?: string | undefined
}

// Compare both sets of dials. Edits on other strips replace the whole
// authored scene, and a route can mask a genuine edit on this device.
/** The instrument face of one effect on a strip. The host draws its bar. */
export function effectFace(track: TrackId, device: RackEffect, view: EffectFace) {
  const { settings, base, enabled, paused, sampleRate: rate, visit, stripName, peers } = view
  if (device === 'EQ+') {
    const s = base ?? settings
    return html`<vintage-panel inline .track=${track} .scene=${visit} .rate=${rate}
      .effect=${s.vintageEQ?.[track] ? undefined : device}
      .rack=${s.vintageEQ} .fx=${s.vintageFX}></vintage-panel>`
  }
  const pins = enabled === 'preview' ? undefined : view.pins
  const render = () => face(track, device, enabled === true, pins, view)
  if (!base) return render()
  // A folded device retains its controls, while its header continues
  // to meter independently. Refresh the live dials on the reveal tick.
  const folded = enabled !== 'preview' && !!view.folded
  const s = folded ? base : settings
  const keys = deviceKeys(track)
  // The return tape heads have a bypass switch but no mix dial.
  const dials = (device === 'Converter' ? converterKeys : fields[device])
    .map(key => keys[key]).filter(key => key !== undefined)
  // Converter binds its controls to the authored settings and shows
  // separate live readouts. Other effects bind their controls directly.
  const source = device === 'Converter' ? base : s
  // These say on their face why nothing comes through.
  const tells = device === 'UNDERTOW' || device === 'RIPTIDE' || device === 'MISTBANK' || isSpace(device) || device === 'BLKH0LE' || device === 'FUMAR0LE' || device === 'AUDIOWARMER' || device === 'Gate' || device === 'ROT0R'
  const path = device === 'Tape' || device === 'Reverb' || tells
  return guard([
    track, device, enabled, rate, paused, pins, folded, visit,
    source.routes, source.routeAmounts, source.routeRanges, source.chainLanes,
    source.depthA, source.depthB, source.depthC, source.depthD, source.chainDepth, source.sceneDepth,
    ...(device === 'EQ' ? [stripName, peers?.map(peer => peer.name).join(), ...linkDependencies(base, equalizerAddress('audio', track).members)] : []),
    device === 'Glue' && s.senseFalls,
    view.stripKeys?.selected, ...(view.stripKeys?.choices.flatMap(({ id, label }) => [id, label]) ?? []),
    (device === 'Reverb' || device === 'SPACEDUB' || device === 'TURBULENCE' || device === 'FUMAR0LE' || device === 'MISTBANK') && s.audioTempo,
    path && !!s.audioLevel,
    path && (isReturn(track) ? returnStatus(s, track) : insertBlock(s, track)),
    ...dials.map(key => s[key]), ...dials.map(key => base[key]),
  ], render)
}
/** The vintage circuit in the same device. EQ+ is one already. */
export function vintageFace(track: TrackId, device: RackEffect, { settings, base, visit, sampleRate }: EffectFace) {
  return device === 'EQ+' ? null : html`<vintage-panel .track=${track} .scene=${visit} .rate=${sampleRate}
    .effect=${device} .fx=${(base ?? settings).vintageFX}></vintage-panel>`
}
function face(track: TrackId, device: RackEffect, enabled: boolean, pins: EffectFace['pins'],
  { settings: s, base, paused, sampleRate, visit, readAuthored, stripName, peers, warmFalls, stripKeys }: EffectFace) {
  const running = enabled && !paused
  switch (device) {
    case 'EQ':
      return html`<eq-studio bus="audio" floating .stripName=${stripName} .peers=${peers} .settings=${s} .authored=${base} .scene=${visit} .track=${track}
      .readAuthored=${readAuthored} .pins=${pins} .sampleRate=${sampleRate} .running=${running}></eq-studio>`
    case 'Glue':
      return html`<master-compressor .track=${track} .stripKeys=${stripKeys} .base=${base} .settings=${s} .running=${running} .pins=${pins}></master-compressor>`
    case 'Tape':
      return html`<tape-studio .base=${base} .settings=${s} .track=${track} .pins=${pins} .running=${running}></tape-studio>`
    case 'BLKH0LE':
      return html`<blkhole-device .editVisit=${visit} .track=${track} .settings=${s} .base=${base}
        .running=${running} .pins=${pins}></blkhole-device>`
    case 'Comb':
    case 'SPACEDUB':
      return html`<space-device .editVisit=${visit} .effect=${device} .track=${track} .settings=${s} .base=${base}
        .running=${running} .pins=${pins}></space-device>`
    case 'FUMAR0LE':
      return html`<fumarole-device .editVisit=${visit} .track=${track} .settings=${s} .base=${base}
        .running=${running} .pins=${pins}></fumarole-device>`
    case 'AUDIOWARMER':
      return html`<audiowarmer-device .editVisit=${visit} .track=${track} .settings=${s} .base=${base}
        .running=${running} .pins=${pins} .picture=${warmFalls}></audiowarmer-device>`
    case 'RIPTIDE':
      return html`<riptide-device .editVisit=${visit} .track=${track} .settings=${s} .base=${base}
        .running=${running} .pins=${pins}></riptide-device>`
    case 'UNDERTOW':
      return html`<undertow-device .editVisit=${visit} .track=${track} .settings=${s} .base=${base}
        .running=${running} .pins=${pins}></undertow-device>`
    case 'MISTBANK':
      return html`<mistbank-device .editVisit=${visit} .track=${track} .settings=${s} .base=${base}
        .running=${running} .pins=${pins}></mistbank-device>`
    case 'ROT0R':
      return html`<rotor-device .editVisit=${visit} .track=${track} .settings=${s} .base=${base}
        .running=${running} .pins=${pins}></rotor-device>`
    case 'Gate':
      return html`<gate-device .editVisit=${visit} .track=${track} .settings=${s} .base=${base}
        .running=${running} .pins=${pins}></gate-device>`
    case 'Reverb':
      return html`<reverb-device .editVisit=${visit} .track=${track} .settings=${s} .authored=${base}
        .enabled=${enabled} .paused=${paused} .pins=${pins}></reverb-device>`
    case 'Wavefolder':
      return html`<wavefolder-device .editVisit=${visit} .track=${track} .settings=${s} .base=${base}
        .running=${running} .pins=${pins}></wavefolder-device>`
    case 'TURBULENCE':
    case 'Spectrum':
    case 'Trails':
    case 'Peak':
    case 'Dotted':
    case 'Drive':
      return html`<color-device .editVisit=${visit} .track=${track} .effect=${device} .settings=${s} .base=${base}
        .running=${running} .pins=${pins}></color-device>`
    case 'Converter':
      return html`<converter-device .track=${track} .settings=${base ?? s} .live=${s} .running=${running} .pins=${pins}></converter-device>`
  }
}

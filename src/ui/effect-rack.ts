import { html, nothing, type TemplateResult } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { guard } from 'lit/directives/guard.js'
import { availableEffects, type RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import { deckFields, deviceKeys, eqFields, glueFields, isReturn, reverbFields, trackName, type TrackId } from '@waterfallsim/studio/scene/insert-design'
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
import type { MeterReader } from '@waterfallsim/studio/scene/mixer'
import { insertBlock } from '@waterfallsim/studio/ui/channel-status'
import { sourceIcon } from '@waterfallsim/studio/ui/app-activity'
import type { AudioStripLabel } from '@waterfallsim/studio/ui/mix-strip'
import '@waterfallsim/studio/ui/mix-strip'
import { returnStatus } from '@waterfallsim/studio/ui/return-status'
import { editRack, rackOrder, type InsertEdit } from '@waterfallsim/studio/scene/rack-edit'
import { linkDependencies } from '@waterfallsim/studio/scene/edit-links'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import type { SettingsPanel } from '@waterfallsim/studio/ui/fields'
import { effectNames } from '@waterfallsim/studio/ui/rack-add'
import { equalizerAddress } from '@waterfallsim/studio/ui/eq-address'
import type { RackDevice } from '@waterfallsim/studio/ui/rack-device'
import '@waterfallsim/studio/ui/rack-device'
import '@waterfallsim/studio/ui/vintage-panel'
import '@waterfallsim/studio/ui/equalizer'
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

export interface EffectPicker {
  (
    track: TrackId,
    name: string,
    choices: readonly RackEffect[],
    preview: (device: RackEffect) => TemplateResult,
    add: (device: RackEffect, program?: Partial<Settings>) => void,
  ): TemplateResult
  programs?(
    track: TrackId, device: RackEffect, settings: Settings, apply: (changes: Partial<Settings>) => void,
  ): TemplateResult | undefined
}

interface RackHost extends SettingsPanel {
  effectPicker?: EffectPicker
  base?: Settings
  scene?: object
  owner?: object
}

/** Shared, keyed device templates preserve live scopes, focus and folding
 * when the same channel is edited in an app or in the console. */
export class EffectRack {
  private readonly folded = new Set<string>()
  private pending: RackEffect | undefined
  private readonly collapsedStrips = new Set<TrackId>()
  private track?: TrackId
  private readonly ready = new Set<RackEffect>()
  private currentOrder: readonly RackEffect[] = []
  private frame: number | undefined
  private requested: RackEffect | undefined
  constructor(private readonly host: RackHost, private readonly stripInfo?: (track: TrackId) => AudioStripLabel | undefined) {
    host.addController({
      hostDisconnected: () => this.cancelFrame(),
      hostConnected: () => { if (this.track) host.requestUpdate() },
    })
  }

  private cancelFrame() {
    if (this.frame !== undefined) cancelAnimationFrame(this.frame)
    this.frame = undefined
  }

  // Large device faces can each create hundreds of controls. Paint the
  // strip and all headers first, then build a face at a time in rack order.
  // An explicitly added or revealed effect is always available immediately.
  private prepare(track: TrackId, order: readonly RackEffect[]) {
    if (this.track !== track) {
      this.cancelFrame()
      this.ready.clear()
      this.track = track
    }
    if (this.currentOrder !== order) {
      // Lit drops removed keys even when the instrument stays open.
      // Only the controls that survived the edit can be reused.
      this.currentOrder = order
      for (const device of this.ready) if (!order.includes(device)) this.ready.delete(device)
    }
    if (order.length <= 4) for (const device of order) this.ready.add(device)
    if (this.requested && order.includes(this.requested)) this.ready.add(this.requested)
    this.requested = undefined
    if (this.frame !== undefined || this.ready.size === order.length) return
    this.frame = requestAnimationFrame(() => {
      this.frame = undefined
      const next = this.currentOrder.find(device => !this.ready.has(device))
      if (next && this.host.isConnected && this.host.renderRoot.querySelector('rack-device[aria-busy=true]')) {
        this.ready.add(next)
        this.host.requestUpdate()
      }
    })
  }

  // Other editors can retune a child or pivot without moving a single
  // EQ dial. Keep Undo availability current for those links only.
  private readonly readAuthored = (visit: object | undefined) =>
    visit === this.visit ? this.host.base ?? this.host.settings : undefined

  // An independently selected mixer bank can differ from the scene
  // supplying a standalone app, even when their EQ numbers match.
  private get visit() { return this.host.scene ?? this.host.editVisit ?? this.host.owner }

  private order(track: TrackId) {
    return rackOrder(this.host.base ?? this.host.settings, track)
  }
  open(track: TrackId, device: RackEffect) {
    this.requested = device
    this.folded.delete(track + device)
    this.host.requestUpdate()
  }
  private change(track: TrackId, edit: InsertEdit, program?: Partial<Settings>) {
    const patch = editRack(this.host.base ?? this.host.settings, track, edit)
    if (!patch) return
    if ('add' in edit) {
      this.open(track, edit.add)
      this.pending = edit.add
    }
    emit(this.host, 'tune', program ? { ...patch, ...program } : patch)
  }
  add(track: TrackId) {
    const order = this.order(track)
    const choices = availableEffects(track).filter((key) => !order.includes(key))
    if (this.host.effectPicker) return this.host.effectPicker(track, this.stripInfo?.(track)?.name ?? trackName(track),
      choices, device => html`${this.insert(track, device, 'preview')}`, (device, program) => {
        if (this.track === track && choices.includes(device)) this.change(track, { add: device }, program)
      })
    return html`<rack-add .channel=${this.stripInfo?.(track)?.name ?? trackName(track)} .effects=${choices}
      .preview=${(device: RackEffect) => html`${this.insert(track, device, 'preview')}`}
      @add-effect=${(event: CustomEvent<RackEffect>) => this.change(track, { add: event.detail })}></rack-add>`
  }
  openStrip(track: TrackId) {
    if (this.collapsedStrips.delete(track)) this.host.requestUpdate()
  }

  /** Both hosts render this same strip between their instrument and inserts.
   * Local folding state never changes the audio graph or another view. */
  channel(track: TrackId, options: {
    localRoutes?: boolean
    /** An unspecified value preserves the default sends of the embedding strip. */
    haptics?: boolean | undefined
    scene?: unknown
    enabled: boolean
    paused: boolean
    sampleRate: number | undefined
    reader: MeterReader | undefined
  }) {
    const expanded = !this.collapsedStrips.has(track)
    const info = this.stripInfo?.(track)
    const name = info?.name ?? trackName(track)
    const toggle = () => {
      if (expanded) this.collapsedStrips.add(track)
      else this.collapsedStrips.delete(track)
      this.host.requestUpdate()
    }
    return html`<div class="channel-heading" title="Fixed channel strip and Tone. Add effects below in playback order.">
      <div class="channel-name">
        <button type="button" aria-controls="strip" aria-expanded=${expanded} @click=${toggle}>
          <span aria-hidden="true">${expanded ? '▾' : '▸'}</span>
          ${info ? nothing : sourceIcon(track, 16)}${name} · ${info ? info.input || 'Empty' : 'Channel'}
        </button>
        <stereo-meter compact .bus=${track} stage="Channel" .label=${`${name} after tone`}
          title="After tone, before inserts · L/R peak in dBFS"
          .reader=${options.enabled && !options.paused ? options.reader : undefined}></stereo-meter>
      </div>
      ${this.add(track)}
    </div>
    <mix-strip .audioStrip=${info} .haptics=${options.haptics} horizontal id="strip" role="group" aria-label=${name + ' channel controls'}
      .localRoutes=${options.localRoutes} .pins=${options.localRoutes ? this.host.pins : undefined}
      .scene=${options.scene} .sampleRate=${options.sampleRate}
      ?hidden=${!expanded} .settings=${this.host.settings} .base=${this.host.base}
      .track=${track} .reader=${expanded && options.enabled ? options.reader : undefined}
      .playback=${options.enabled} .paused=${options.paused}>
      ${track === 'Master' ? html`<div class="output" slot="summary">
        <strong>${Math.round(this.host.settings.audioTempo)}<small>BPM</small></strong>
        ${options.sampleRate && options.enabled ? html`<small>${options.sampleRate / 1000} kHz</small>` : null}
      </div>` : null}
    </mix-strip>`
  }

  // Compare both sets of dials. Edits on other strips replace the whole
  // authored scene, and a route can mask a genuine edit on this device.
  private insert(track: TrackId, device: RackEffect, enabled: boolean | 'preview', rate?: number, paused = false) {
    const { settings, base } = this.host
    if (device === 'EQ+') {
      const s = base ?? settings
      return html`<vintage-panel inline .track=${track} .scene=${this.visit} .rate=${rate}
        .effect=${s.vintageEQ?.[track] ? undefined : device}
        .rack=${s.vintageEQ} .fx=${s.vintageFX}></vintage-panel>`
    }
    const pins = enabled === 'preview' ? undefined : this.host.pins
    const render = () => this.face(track, device, enabled === true, rate, paused, pins)
    if (!base) return render()
    // A folded device retains its controls, while its header continues
    // to meter independently. Refresh the live dials on the reveal tick.
    const folded = enabled !== 'preview' && this.folded.has(track + device)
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
      track, device, enabled, rate, paused, pins, folded, this.visit,
      source.routes, source.routeAmounts, source.routeRanges, source.chainLanes,
      source.depthA, source.depthB, source.depthC, source.depthD, source.chainDepth, source.sceneDepth,
      ...(device === 'EQ' ? [this.stripInfo?.(track)?.name, ...linkDependencies(base, equalizerAddress('audio', track).members)] : []),
      device === 'Glue' && s.senseFalls,
      (device === 'Reverb' || device === 'SPACEDUB' || device === 'TURBULENCE' || device === 'FUMAR0LE' || device === 'MISTBANK') && s.audioTempo,
      path && !!s.audioLevel,
      path && (isReturn(track) ? returnStatus(s, track) : insertBlock(s, track)),
      ...dials.map(key => s[key]), ...dials.map(key => base[key]),
    ], render)
  }
  private face(track: TrackId, device: RackEffect, enabled: boolean, sampleRate: number | undefined,
    paused: boolean, pins: RackHost['pins']) {
    const running = enabled && !paused
    const { settings: s, base } = this.host
    switch (device) {
      case 'EQ':
        return html`<eq-studio bus="audio" floating .stripName=${this.stripInfo?.(track)?.name} .settings=${s} .authored=${base} .scene=${this.visit} .track=${track}
        .readAuthored=${this.readAuthored} .pins=${pins} .sampleRate=${sampleRate} .running=${running}></eq-studio>`
      case 'Glue':
        return html`<master-compressor .track=${track} .base=${base} .settings=${s} .running=${running} .pins=${pins}></master-compressor>`
      case 'Tape':
        return html`<tape-studio .base=${base} .settings=${s} .track=${track} .pins=${pins} .running=${running}></tape-studio>`
      case 'BLKH0LE':
        return html`<blkhole-device .editVisit=${this.visit} .track=${track} .settings=${s} .base=${base}
          .running=${running} .pins=${pins}></blkhole-device>`
      case 'Comb':
      case 'SPACEDUB':
        return html`<space-device .editVisit=${this.visit} .effect=${device} .track=${track} .settings=${s} .base=${base}
          .running=${running} .pins=${pins}></space-device>`
      case 'FUMAR0LE':
        return html`<fumarole-device .editVisit=${this.visit} .track=${track} .settings=${s} .base=${base}
          .running=${running} .pins=${pins}></fumarole-device>`
      case 'AUDIOWARMER':
        return html`<audiowarmer-device .editVisit=${this.visit} .track=${track} .settings=${s} .base=${base}
          .running=${running} .pins=${pins}></audiowarmer-device>`
      case 'RIPTIDE':
        return html`<riptide-device .editVisit=${this.visit} .track=${track} .settings=${s} .base=${base}
          .running=${running} .pins=${pins}></riptide-device>`
      case 'UNDERTOW':
        return html`<undertow-device .editVisit=${this.visit} .track=${track} .settings=${s} .base=${base}
          .running=${running} .pins=${pins}></undertow-device>`
      case 'MISTBANK':
        return html`<mistbank-device .editVisit=${this.visit} .track=${track} .settings=${s} .base=${base}
          .running=${running} .pins=${pins}></mistbank-device>`
      case 'ROT0R':
        return html`<rotor-device .editVisit=${this.visit} .track=${track} .settings=${s} .base=${base}
          .running=${running} .pins=${pins}></rotor-device>`
      case 'Gate':
        return html`<gate-device .editVisit=${this.visit} .track=${track} .settings=${s} .base=${base}
          .running=${running} .pins=${pins}></gate-device>`
      case 'Reverb':
        return html`<reverb-device .editVisit=${this.visit} .track=${track} .settings=${s} .authored=${base}
          .enabled=${enabled} .paused=${paused} .pins=${pins}></reverb-device>`
      case 'Wavefolder':
        return html`<wavefolder-device .editVisit=${this.visit} .track=${track} .settings=${s} .base=${base}
          .running=${running} .pins=${pins}></wavefolder-device>`
      case 'TURBULENCE':
      case 'Spectrum':
      case 'Trails':
      case 'Peak':
      case 'Dotted':
      case 'Drive':
        return html`<color-device .editVisit=${this.visit} .track=${track} .effect=${device} .settings=${s} .base=${base}
          .running=${running} .pins=${pins}></color-device>`
      case 'Converter':
        return html`<converter-device .track=${track} .settings=${base ?? s} .live=${s} .running=${running} .pins=${pins}></converter-device>`
    }
  }
  render(track: TrackId, enabled: boolean, sampleRate?: number, paused = false, reader?: MeterReader) {
    const order = this.order(track)
    const info = this.stripInfo?.(track)
    const name = info?.name ?? trackName(track)
    this.prepare(track, order)
    const added = this.pending
    if (added && order.includes(added)) {
      this.pending = undefined
      void this.reveal(added)
    }
    return repeat(
      order,
      (device) => track + device,
      (device, i) => {
        const title = device === 'Reverb' ? 'Reverb insert' : effectNames[device]
        const key = track + device
        const ready = this.ready.has(device)
        const legacy = device === 'EQ+' && (this.host.base ?? this.host.settings).vintageEQ?.[track]
        return html`<rack-device role="region" data-device=${device} ?data-long=${order.length > 4} aria-busy=${ready ? nothing : true}
        aria-label=${name + ' · ' + title} .heading=${title} .number=${i + (track === 'Master' || info ? 1 : 2)}
        .track=${track} .stage=${legacy ? 'Channel' : device} .reader=${enabled && !paused ? reader : undefined}
        .folded=${this.folded.has(key)} .offset=${i} .length=${order.length}
        @fold-device=${(e: CustomEvent<boolean>) => {
          if (e.detail) this.folded.add(key)
          else {
            this.ready.add(device)
            this.folded.delete(key)
          }
          this.host.requestUpdate()
        }}
        @remove-device=${() => this.change(track, { remove: device })}
        @move-device=${(e: CustomEvent<number>) => this.change(track, { move: device, to: e.detail })}>
        ${ready ? this.host.effectPicker?.programs?.(track,device,this.host.base??this.host.settings,
          changes=>emit(this.host,'tune',changes)):nothing}
        ${ready ? this.insert(track, device, enabled, sampleRate, paused) : nothing}
        ${!ready || device === 'EQ+' ? null : html`<vintage-panel .track=${track} .scene=${this.visit} .rate=${sampleRate}
          .effect=${device} .fx=${(this.host.base??this.host.settings).vintageFX}></vintage-panel>`}
      </rack-device>`
      },
    )
  }
  private async reveal(device: RackEffect) {
    await this.host.updateComplete
    await new Promise((resolve) => requestAnimationFrame(resolve))
    if (!this.host.isConnected) return
    const row = this.host.renderRoot.querySelector<RackDevice>(`rack-device[data-device="${device}"]`)
    row?.reveal('start')
  }
}

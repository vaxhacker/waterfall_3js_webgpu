import { html, type LitElement } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { guard } from 'lit/directives/guard.js'
import { availableEffects, type RackEffect } from '../sim/effect-chains'
import { deckFields, deviceKeys, eqFields, glueFields, isReturn, reverbFields, trackName, type TrackId } from '../sim/insert-design'
import { converterKeys } from '../sim/converter-design'
import { holeFields } from '../sim/blkhole-design'
import { isSpace, spaceFields } from '../sim/space-design'
import { ventFields } from '../sim/fumarole-design'
import { warmFields } from '../sim/audiowarmer-catalog'
import { colorFields } from '../sim/color-catalog'
import { riptideFields } from '../sim/riptide-design'
import { mistbankFields } from '../sim/mistbank-design'
import './riptide-device'
import './mistbank-device'
import { undertowFields } from '../sim/undertow-design'
import './undertow-device'
import './color-device'
import './wavefolder-device'
import { gateFields } from '../sim/gate-design'
import type { MeterReader } from '../sim/mixer'
import { insertBlock } from './channel-status'
import { sourceIcon } from './app-activity'
import './mix-strip'
import { returnStatus } from './return-status'
import { editRack, rackOrder, type InsertEdit } from '../sim/rack-edit'
import { linkDependencies } from '../sim/edit-links'
import type { Settings } from '../sim/settings'
import { emit } from './events'
import type { SettingsPanel } from './fields'
import { effectNames } from './rack-add'
import { equalizerAddress } from './eq-address'
import './rack-device'
import './vintage-panel'
import './equalizer'
import './master-compressor'
import './converter-device'
import './tape'
import './reverb-device'
import './blkhole-device'
import './space-device'
import './fumarole-device'
import './audiowarmer-device'
import './gate-device'
import './rotor-device'

const fields = {
  ...colorFields, ...spaceFields, RIPTIDE: riptideFields, MISTBANK: mistbankFields, UNDERTOW: undertowFields,
  EQ: eqFields, Tape: deckFields, Glue: glueFields, Reverb: reverbFields, BLKH0LE: holeFields, FUMAR0LE: ventFields, AUDIOWARMER: warmFields, Gate: gateFields,
}

interface RackHost extends SettingsPanel {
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
  private readonly usedOnly = new Set<TrackId>()
  constructor(private readonly host: RackHost) {}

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
    this.folded.delete(track + device)
    this.host.requestUpdate()
  }
  private change(track: TrackId, edit: InsertEdit) {
    const patch = editRack(this.host.base ?? this.host.settings, track, edit)
    if (!patch) return
    if ('add' in edit) {
      this.open(track, edit.add)
      this.pending = edit.add
    }
    emit(this.host, 'tune', patch)
  }
  add(track: TrackId) {
    const order = this.order(track)
    const choices = availableEffects(track).filter((key) => !order.includes(key))
    return html`<rack-add .channel=${trackName(track)} .effects=${choices}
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
    scene?: unknown
    enabled: boolean
    paused: boolean
    sampleRate: number | undefined
    reader: MeterReader | undefined
  }) {
    const expanded = !this.collapsedStrips.has(track)
    const name = trackName(track)
    const used = this.usedOnly.has(track)
    const help = used
      ? 'Show the A–D and sidechain buttons on every assignable control in this channel.'
      : 'Hide unused A–D and sidechain rows in this channel. Keep controls with connections visible.'
    const toggle = () => {
      if (expanded) this.collapsedStrips.add(track)
      else this.collapsedStrips.delete(track)
      this.host.requestUpdate()
    }
    return html`<div class="channel-heading" ?data-used-only=${used} title="Fixed channel strip and Tone. Add effects below in playback order.">
      <div class="channel-name">
        <button type="button" aria-controls="strip" aria-expanded=${expanded} @click=${toggle}>
          <span aria-hidden="true">${expanded ? '▾' : '▸'}</span>
          ${sourceIcon(track, 16)}${name} · Channel
        </button>
        <button class="used-routes" type="button" aria-pressed=${used} aria-label=${`Used routes only · ${name}`}
          title=${help} aria-description=${help} @click=${() => {
            if (used) this.usedOnly.delete(track)
            else this.usedOnly.add(track)
            this.host.requestUpdate()
          }}>
          <svg aria-hidden="true" width="17" height="16" viewBox="0 0 17 16" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M4 4H7C11 4 6 12 11 12H13"/><circle cx="2.5" cy="4" r="1.7"/><circle cx="14.5" cy="12" r="1.7"/>
            <path d="M1 12H5M12 4H16" opacity=".55"/>
          </svg>Used routes
        </button>
        <stereo-meter compact .bus=${track} stage="Channel" .label=${`${name} after tone`}
          title="After tone, before inserts · L/R peak in dBFS"
          .reader=${options.enabled && !options.paused ? options.reader : undefined}></stereo-meter>
      </div>
      ${this.add(track)}
    </div>
    <mix-strip horizontal id="strip" role="group" aria-label=${name + ' channel controls'}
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
    const pins = enabled === 'preview' ? undefined : this.host.pins
    const render = () => this.face(track, device, enabled === true, rate, paused, pins)
    // Return tape uses its own wet-only head instead of the insert addresses.
    if (!base || (device === 'Tape' && isReturn(track))) return render()
    // A folded device retains its controls, while its header continues
    // to meter independently. Refresh the live dials on the reveal tick.
    const folded = enabled !== 'preview' && this.folded.has(track + device)
    const s = folded ? base : settings
    const keys = deviceKeys(track)
    const dials = (device === 'Converter' ? converterKeys : fields[device]).map(key => keys[key])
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
      ...(device === 'EQ' ? linkDependencies(base, equalizerAddress('audio', track).members) : []),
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
        return html`<eq-studio bus="audio" floating .settings=${s} .authored=${base} .scene=${this.visit} .track=${track}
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
        return html`<rack-device role="region" data-device=${device}
        aria-label=${trackName(track) + ' · ' + title} .heading=${title} .number=${i + (track === 'Master' ? 1 : 2)}
        .track=${track} .stage=${device} .reader=${enabled && !paused ? reader : undefined}
        .folded=${this.folded.has(key)} .offset=${i} .length=${order.length}
        @fold-device=${(e: CustomEvent<boolean>) => {
          if (e.detail) this.folded.add(key)
          else this.folded.delete(key)
          this.host.requestUpdate()
        }}
        @remove-device=${() => this.change(track, { remove: device })}
        @move-device=${(e: CustomEvent<number>) => this.change(track, { move: device, to: e.detail })}>
        ${this.insert(track, device, enabled, sampleRate, paused)}
        <vintage-panel .track=${track} .scene=${this.visit} .rate=${sampleRate}
          .effect=${device} .fx=${(this.host.base??this.host.settings).vintageFX}></vintage-panel>
      </rack-device>`
      },
    )
  }
  private async reveal(device: RackEffect) {
    await this.host.updateComplete
    await new Promise((resolve) => requestAnimationFrame(resolve))
    if (!this.host.isConnected) return
    const row = this.host.renderRoot.querySelector<LitElement>(`rack-device[data-device="${device}"]`)
    row?.scrollIntoView({ block: 'start', inline: 'nearest', behavior: 'instant' })
    row?.shadowRoot?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true })
  }
}

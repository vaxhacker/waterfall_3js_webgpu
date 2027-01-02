import { html, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { availableEffects, type RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import { isReturn, trackName, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import type { Bus, MeterReader } from '@waterfallsim/studio/scene/mixer'
import { sourceIcon } from '@waterfallsim/studio/ui/app-activity'
import type { AudioStripLabel } from '@waterfallsim/studio/ui/mix-strip'
import '@waterfallsim/studio/ui/mix-strip'
import { editRack, rackOrder, type InsertEdit } from '@waterfallsim/studio/scene/rack-edit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { effectFace, vintageFace, type EffectFace } from '@waterfallsim/studio/ui/effect-face'
import type { EQPeer } from '@waterfallsim/studio/ui/equalizer'
import { emit } from '@waterfallsim/studio/ui/events'
import type { SettingsPanel } from '@waterfallsim/studio/ui/fields'
import { effectNames } from '@waterfallsim/studio/ui/rack-add'
import type { RackDevice } from '@waterfallsim/studio/ui/rack-device'
import '@waterfallsim/studio/ui/rack-device'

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
  private track?: TrackId
  private readonly ready = new Set<RackEffect>()
  private currentOrder: readonly RackEffect[] = []
  private frame: number | undefined
  private requested: RackEffect | undefined
  constructor(private readonly host: RackHost, private readonly stripInfo?: (track: TrackId) => AudioStripLabel | undefined,
    private readonly peers?: () => readonly EQPeer[]) {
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
    return html`<rack-add .channel=${this.stripInfo?.(track)?.name ?? trackName(track)} .effects=${choices}
      .preview=${(device: RackEffect) => html`${effectFace(track, device, this.view(track, device, 'preview'))}`}
      @add-effect=${(event: CustomEvent<RackEffect>) => this.change(track, { add: event.detail })}></rack-add>`
  }
  openStrip(track: TrackId) {
    if (this.collapsedStrips.delete(track)) this.host.requestUpdate()
  }

  /** Both hosts render this same strip between their instrument and inserts.
   * Local folding state never changes the audio graph or another view. */
  channel(track: TrackId, options: {
    mainLevel?: number | undefined
    localRoutes?: boolean
    /** An unspecified value preserves the default sends of the embedding strip. */
    haptics?: boolean | undefined
    scene?: unknown
    enabled: boolean
    paused: boolean
    sampleRate: number | undefined
    reader: MeterReader | undefined
    fed?: readonly Bus[] | undefined
    /** Only the strip. The host names it and adds the effects. */
    bare?: boolean
  }) {
    const expanded = options.bare || !this.collapsedStrips.has(track)
    const info = this.stripInfo?.(track)
    const name = info?.name ?? trackName(track)
    const toggle = () => {
      if (expanded) this.collapsedStrips.add(track)
      else this.collapsedStrips.delete(track)
      this.host.requestUpdate()
    }
    const heading = () => html`<div class="channel-heading" title="Fixed channel strip and Tone. Add effects below in playback order.">
      <div class="channel-name">
        <button type="button" aria-controls="strip" aria-expanded=${expanded} @click=${toggle}>
          <span aria-hidden="true">${expanded ? '▾' : '▸'}</span>
          ${info ? nothing : sourceIcon(track, 16)}${info?.title ?? name} · ${info && !info.letter ? info.input || 'Empty' : 'Channel'}
        </button>
        <stereo-meter compact .bus=${track} stage="Channel" .label=${`${name} after tone`}
          title="After tone, before inserts · L/R peak in dBFS"
          .reader=${options.enabled && !options.paused ? options.reader : undefined}></stereo-meter>
      </div>
      ${this.add(track)}
    </div>`
    return html`${options.bare ? nothing : heading()}
    <mix-strip .audioStrip=${info} .fed=${options.fed} .haptics=${options.haptics} horizontal id="strip" role="group" aria-label=${name + ' channel controls'}
      .localRoutes=${options.localRoutes} .pins=${options.localRoutes ? this.host.pins : undefined}
      .scene=${options.scene} .sampleRate=${options.sampleRate} .mainLevel=${options.mainLevel}
      ?hidden=${!expanded} .settings=${this.host.settings} .base=${this.host.base}
      .track=${track} .reader=${expanded && options.enabled ? options.reader : undefined}
      .playback=${options.enabled} .paused=${options.paused}>
      ${track === 'Master' ? html`<div class="output" slot="summary">
        <strong>${Math.round(this.host.settings.audioTempo)}<small>BPM</small></strong>
        ${options.sampleRate && options.enabled ? html`<small>${options.sampleRate / 1000} kHz</small>` : null}
      </div>` : null}
    </mix-strip>`
  }

  private view(track: TrackId, device: RackEffect, enabled: EffectFace['enabled'], sampleRate?: number, paused = false): EffectFace {
    const { settings, base, pins } = this.host
    return {
      settings, base, pins, enabled, paused, sampleRate, visit: this.visit, readAuthored: this.readAuthored,
      folded: this.folded.has(track + device), stripName: this.stripInfo?.(track)?.name, peers: this.peers?.(),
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
        const view = this.view(track, device, enabled, sampleRate, paused)
        const legacy = device === 'EQ+' && (this.host.base ?? this.host.settings).vintageEQ?.[track]
        return html`<rack-device role="region" data-device=${device} ?data-long=${order.length > 4} aria-busy=${ready ? nothing : true}
        aria-label=${name + ' · ' + title} .heading=${title} .number=${i + (track === 'Master' || (info && !isReturn(track)) ? 1 : 2)}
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
        ${ready ? effectFace(track, device, view) : nothing}
        ${ready ? vintageFace(track, device, view) : null}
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

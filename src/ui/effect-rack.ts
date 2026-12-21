import { html, type LitElement } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { availableEffects, type RackEffect } from '../sim/effect-chains'
import { trackName, type TrackId } from '../sim/insert-design'
import { editRack, rackOrder, type InsertEdit } from '../sim/rack-edit'
import type { Settings } from '../sim/settings'
import { emit } from './events'
import type { SettingsPanel } from './fields'
import { effectNames } from './rack-add'
import './rack-device'
import './equalizer'
import './master-compressor'
import './converter-device'
import './tape'
import './reverb-device'
import './blkhole-device'

interface RackHost extends SettingsPanel {
  base?: Settings
}

/** Shared, keyed device templates preserve live scopes, focus and folding
 * when the same channel is edited in an app or in the console. */
export class EffectRack {
  private readonly folded = new Set<string>()
  private pending: RackEffect | undefined
  constructor(private readonly host: RackHost) {}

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
    const choices = availableEffects(track).filter((key) => !this.order(track).includes(key))
    return html`<rack-add .channel=${trackName(track)} .effects=${choices}
      .preview=${(device: RackEffect) => this.face(track, device, false)}
      @add-effect=${(event: CustomEvent<RackEffect>) => this.change(track, { add: event.detail })}></rack-add>`
  }
  private face(track: TrackId, device: RackEffect, enabled: boolean, sampleRate?: number, paused = false) {
    const running = enabled && !paused
    const { settings: s, pins, base } = this.host
    switch (device) {
      case 'EQ':
        return html`<eq-studio bus="audio" floating .settings=${s} .track=${track}
        .pins=${pins} .sampleRate=${sampleRate} .running=${running}></eq-studio>`
      case 'Glue':
        return html`<master-compressor .track=${track} .settings=${s} .running=${running} .pins=${pins}></master-compressor>`
      case 'Tape':
        return html`<tape-studio .settings=${s} .track=${track} .pins=${pins} .running=${running}></tape-studio>`
      case 'BLKH0LE':
        return html`<blkhole-device .track=${track} .settings=${s} .base=${base}
          .running=${running} .pins=${pins}></blkhole-device>`
      case 'Reverb':
        return html`<reverb-device .track=${track} .settings=${s} .authored=${base}
          .enabled=${enabled} .paused=${paused} .pins=${pins}></reverb-device>`
      case 'Converter':
        return html`<converter-device .settings=${base ?? s} .live=${s} .running=${running} .pins=${pins}></converter-device>`
    }
  }
  render(track: TrackId, enabled: boolean, sampleRate?: number, paused = false) {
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
        aria-label=${trackName(track) + ' · ' + title} .heading=${title} .number=${i + 2}
        .folded=${this.folded.has(key)} .offset=${i} .length=${order.length}
        @fold-device=${(e: CustomEvent<boolean>) => {
          if (e.detail) this.folded.add(key)
          else this.folded.delete(key)
          this.host.requestUpdate()
        }}
        @remove-device=${() => this.change(track, { remove: device })}
        @move-device=${(e: CustomEvent<number>) => this.change(track, { move: device, to: e.detail })}>
        ${this.face(track, device, enabled, sampleRate, paused)}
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

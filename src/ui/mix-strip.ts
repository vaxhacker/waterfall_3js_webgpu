import { html, nothing } from 'lit'
import { busAudible, mixKey, mixerBuses, resetStrip, type MeterReader, type Strip } from '../sim/mixer'
import { emit, SettingsPanel } from './fields'
import { auxKey, tapeNames, type TapeReturn } from '../sim/tape-design'
import stripStyles from './styles/mixer-common.css'
import styles from './styles/mix-strip.css'
import './audio-fader'
import './stereo-meter'

/** The channel's dry fader, pan and three pre-fader sends stay
 * visible together. The full editor shares the same parameter keys. */
export class MixStrip extends SettingsPanel {
  static override properties = {
    strip: { attribute: false },
    selected: { type: Boolean, reflect: true },
    reader: { attribute: false },
  }
  declare strip: Strip
  declare selected?: boolean
  declare reader?: MeterReader
  static override styles = [...super.styles, stripStyles, styles]

  private gate(field: 'Mute' | 'Solo') {
    const { id, name } = this.strip
    const key = mixKey(id, field)
    const on = this.settings[key] >= 0.5
    const label = field + ' ' + name
    return html`<button class=${field.toLowerCase()} aria-pressed=${on} aria-label=${label}
      aria-description=${field === 'Mute'
        ? 'Silence the direct sound and all sends. Mute takes priority over Solo.'
        : 'Hear this channel alongside other solos. Muted channels stay silent.'}
      @click=${() => this.tune({ [key]: on ? 0 : 1 })}>${field[0]}</button>`
  }
  private selectStrip() {
    emit(this, 'select-strip', this.strip)
  }
  protected override render() {
    const { id, name, sources } = this.strip
    const s = this.settings
    const off = !sources.some((key) => s[key] > 0 && (key !== 'audioMacaw' || s.birds > 0))
    const open = busAudible(s, id)
    const get = (dial: Parameters<typeof mixKey>[1]) => s[mixKey(id, dial)]
    const blocked = !open && get('Mute') < 0.5
    const eq = get('Bypass') >= 0.5 ? [0, 0, 0] : [get('Bass'), get('Mid'), get('Air')]
    return html`
      <button class="name" aria-pressed=${!!this.selected} data-tip=${'Edit ' + name + ' EQ, sources and modulation'}
        aria-label=${'Select ' + name + ' channel'} @click=${this.selectStrip}>${name}</button>
      <button class="curve" aria-pressed=${!!this.selected} aria-label=${'Edit ' + name + ' EQ'}
        data-tip=${'Shape ' + name + ' EQ and modulation'} @click=${this.selectStrip}>
        <svg width="26" height="17" viewBox="0 0 26 17" aria-hidden="true">
          <path d="M0 8.5H26" stroke="currentColor" opacity=".34" stroke-dasharray="2 2"/>
          <polyline points=${eq.map((gain, i) => `${i * 12 + 1},${8.5 - gain * 0.4}`).join(' ')}
            fill="none" stroke="currentColor" stroke-width="1.7"/>
        </svg> EQ
      </button>
      <audio-fader mode="Pan" .strip=${this.strip} .value=${get('Pan')}></audio-fader>
      <audio-fader mode="Room" .strip=${this.strip} .value=${get('Room')}></audio-fader>
      <audio-fader mode="TapeA" .strip=${this.strip} .value=${get('TapeA')}></audio-fader>
      <audio-fader mode="TapeB" .strip=${this.strip} .value=${get('TapeB')}></audio-fader>
      <div class="level">
        <audio-fader mode="Dry" .strip=${this.strip} .value=${get('Dry')} ?muted=${!open || off}></audio-fader>
        <stereo-meter compact vertical .reader=${this.reader} .bus=${id} .label=${name + ' dry'}></stereo-meter>
      </div>
      <div class="switches">${this.gate('Mute')}${this.gate('Solo')}</div>
      ${
        off
          ? html`<button class="wake" data-tip=${'Bring in ' + name + ' at 20%'} aria-label=${'Activate ' + name + ' source'}
        @click=${() => this.tune({ [sources[0]]: 20 })}>+ In</button>`
          : html`<button class="active" aria-label=${'Edit ' + name + ' sources'}
          aria-description=${blocked
            ? 'Another channel is soloed. Solo this one too or clear solos to hear it.'
            : 'Open the channel controls, then choose Sources to adjust individual sounds.'}
          @click=${this.selectStrip}>
        ${open ? 'On' : blocked ? 'Silent' : 'Muted'}</button>`
      }
    `
  }
}
customElements.define('mix-strip', MixStrip)

export class ChannelDetail extends SettingsPanel {
  static override styles = [...super.styles, stripStyles, styles]
  static override properties = { strip: { attribute: false }, editingSources: { state: true } }
  declare strip: Strip
  declare private editingSources?: boolean
  protected override render() {
    const { id, name, sources } = this.strip
    return html`
      <div class="automation">
        ${this.slider(mixKey(id, 'Dry'), name + ' automation')}
        ${this.slider(mixKey(id, 'Pan'), 'Pan')}
        ${this.slider(mixKey(id, 'Room'), 'Room send')}
        ${this.slider(mixKey(id, 'TapeA'), 'Tape A send')}
        ${this.slider(mixKey(id, 'TapeB'), 'Tape B send')}
        ${this.slider(mixKey(id, 'Mute'), 'Mute')}
        ${this.slider(mixKey(id, 'Solo'), 'Solo')}
        <div class="grid">
          <button aria-label=${name + ' source levels'}
            aria-description="Adjust the sounds feeding this channel before its fader and sends."
            aria-expanded=${!!this.editingSources}
            @click=${() => {
              this.editingSources = !this.editingSources
            }}>Sources</button>
          <button aria-label=${'Reset ' + name + ' channel'}
            aria-description="Restore gain, pan, all sends and EQ. Clear mute and solo on this channel only."
            @click=${() => this.tune(resetStrip(id))}>Reset strip</button>
        </div>
      </div>
      ${
        this.editingSources
          ? html`<div class="automation">
        ${this.sliders(...sources)}
        ${id === 'Birds' && !this.settings.birds ? html`<small>Add macaws in Voices to hear their flybys.</small>` : nothing}
      </div>`
          : nothing
      }
    `
  }
}
customElements.define('channel-detail', ChannelDetail)

// Return channels have no tape sends. The only downstream effect send is
// to the room. The compact and full editors share the same setting keys.
class TapeReturnStrip extends SettingsPanel {
  static override properties = {
    lane: {},
    selected: { type: Boolean, reflect: true },
    reader: { attribute: false },
  }
  declare lane: TapeReturn
  declare selected?: boolean
  declare reader?: MeterReader
  static override styles = [...super.styles, stripStyles, styles]

  private gate(field: 'Mute' | 'Solo') {
    const key = auxKey(this.lane, field)
    const on = this.settings[key] >= 0.5
    return html`<button class=${field.toLowerCase()} aria-pressed=${on}
      aria-label=${field + ' ' + tapeNames[this.lane]}
      aria-description=${field === 'Mute'
        ? 'Silence this tape return and its room send. Mute takes priority over Solo.'
        : 'Hear the selected returns and their room reflections. Source solos still apply.'}
      @click=${() => this.tune({ [key]: on ? 0 : 1 })}>${field[0]}</button>`
  }

  private selectTape() {
    emit(this, 'select-tape', this.lane)
  }

  protected override render() {
    const id = this.lane, s = this.settings
    const name = tapeNames[id]
    const count = mixerBuses.filter((strip) => s[mixKey(strip.id, id)] > -60).length
    const muted = !count || s[auxKey(id, 'Mute')] >= 0.5 ||
      (Math.max(s.audioTapeASolo, s.audioTapeBSolo) >= 0.5 && s[auxKey(id, 'Solo')] < 0.5)
    return html`
      <button class="name" aria-pressed=${!!this.selected}
        aria-label=${'Select ' + name} aria-description="Edit the tape head, motion, output and source sends."
        @click=${this.selectTape}>Return ${id.slice(-1)}</button>
      <button class="curve" aria-label=${'Edit ' + name}
        aria-description="Open the tape controls for this return." @click=${this.selectTape}>Tape ${id.slice(-1)}</button>
      <audio-fader mode="Pan" .returnId=${id} .value=${s[auxKey(id, 'Pan')]}></audio-fader>
      <audio-fader mode="Room" .returnId=${id} .value=${s[auxKey(id, 'Room')]}></audio-fader>
      <span class="speed">${Number(s[auxKey(id, 'Speed')].toFixed(3))} IPS</span>
      <span class="count">${count} ${count === 1 ? 'send' : 'sends'}</span>
      <div class="level">
        <audio-fader mode="Dry" .returnId=${id} .value=${s[auxKey(id, 'Level')]} ?muted=${muted}></audio-fader>
        <stereo-meter compact vertical .reader=${this.reader} .bus=${id} .label=${name}></stereo-meter>
      </div>
      <div class="switches">${this.gate('Mute')}${this.gate('Solo')}</div>
      <button class="active" aria-label=${'Route to ' + name}
        aria-description="Adjust source sends and listen to the result on the tape return."
        @click=${this.selectTape}>${count ? 'Route' : '+ Send'}</button>
    `
  }
}
customElements.define('tape-return-strip', TapeReturnStrip)

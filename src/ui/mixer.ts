import { css, html, nothing } from 'lit'
import {
  anySolo,
  busAudible,
  clearSwitches,
  mixKey,
  mixerBuses,
  mixerDefaults,
  mixerPresets,
  resetStrip,
  type MeterReader,
  type Strip,
} from '../sim/mixer'
import { SettingsPanel } from './fields'
import './recipes'
import './stereo-meter'

const stripStyles = css`
  :host {
    display: grid;
    gap: 9px;
    min-width: 0;
  }
  [hidden] {
    display: none;
  }
  button {
    font-size: var(--ui-detail);
    min-height: 32px;
    padding: 4px;
    border: var(--ui-stroke);
  }
  button:hover {
    border-color: var(--aqua);
  }
  button:disabled {
    opacity: 0.55;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 5px;
  }
`

// A strip can be embedded on its own. Every edit, including each compact
// switch, emits the same settings patch a pin or automation slider would.
export class MixStrip extends SettingsPanel {
  static override properties = {
    strip: { attribute: false },
    reader: { attribute: false },
    expanded: { type: Boolean },
    editingSources: { state: true },
  }
  declare strip: Strip
  declare reader?: MeterReader
  declare expanded?: boolean
  declare private editingSources?: boolean

  static override styles = [
    ...super.styles,
    stripStyles,
    css`
      :host {
        background: #0002;
        border: var(--ui-stroke);
        border-radius: 12px;
        padding: 9px;
      }
      .head {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 34px 34px;
        align-items: center;
        gap: 5px;
      }
      .head button {
        font-weight: 650;
      }
      .head button:first-child {
        text-align: left;
        border: 0;
        justify-content: flex-start;
        font-size: 13px;
      }
      .head button:first-child::after {
        content: '+';
        margin-left: auto;
        color: var(--ui-muted);
      }
      .head button[aria-expanded='true']::after {
        content: '−';
      }
      .head .muted {
        color: #b2c4c8;
      }
      .head .mute[aria-pressed='true'] {
        color: #350809;
        background: #ff9299;
      }
      .head .solo[aria-pressed='true'] {
        color: #2c1c07;
        background: #ffca77;
      }
      .more,
      .sources {
        display: grid;
        gap: 9px;
        min-width: 0;
      }
      .more[hidden] {
        display: none;
      }
      details {
        font-size: var(--ui-detail);
        color: var(--ui-muted);
      }
      summary {
        padding-block: 5px;
        cursor: pointer;
      }
      details flow-slider {
        color: white;
        margin-top: 8px;
      }
      .readout {
        font-variant-numeric: tabular-nums;
        line-height: 1.4;
      }
    `,
  ]

  private gate(field: 'Mute' | 'Solo') {
    const { id, name } = this.strip
    const key = mixKey(id, field)
    const on = this.settings[key] >= 0.5
    const label = field + ' ' + name
    return html`<button
      class=${field.toLowerCase()}
      aria-pressed=${on}
      aria-label=${label}
      data-tip=${label}
      @click=${() => this.tune({ [key]: on ? 0 : 1 })}
    >
      ${field[0]}
    </button>`
  }
  protected override render() {
    const { id, name, sources } = this.strip
    const s = this.settings
    const pan = Math.round(s[mixKey(id, 'Pan')])
    const room = s[mixKey(id, 'Room')]
    const off = !sources.some((key) => s[key] > 0 && (key !== 'audioMacaw' || s.birds > 0))
    const open = busAudible(s, id)
    const status = !open
      ? s[mixKey(id, 'Mute')] >= 0.5
        ? 'Muted'
        : 'Solo excluded'
      : off
        ? 'Sources off'
        : ''
    return html`
      <div class="head">
        <button
          class=${open ? '' : 'muted'}
          aria-label=${'Edit ' + name + ' channel'}
          aria-controls="more"
          aria-expanded=${!!this.expanded}
          @click=${() => (this.expanded = !this.expanded)}
        >
          ${name}
        </button>
        ${this.gate('Mute')}${this.gate('Solo')}
      </div>
      <stereo-meter .reader=${this.reader} .bus=${id} .label=${name + ' dry'}></stereo-meter>
      ${this.slider(mixKey(id, 'Dry'), 'Dry gain')}
      <small class="readout">
        ${status ? status + ' · ' : ''}${pan ? (pan < 0 ? 'L ' : 'R ') + Math.abs(pan) : 'Centre'} · Send
        ${room <= -60 ? 'off' : room.toFixed(1) + ' dB'}
      </small>
      <div class="more" id="more" ?hidden=${!this.expanded}>
        ${this.slider(mixKey(id, 'Pan'), 'Pan')} ${this.slider(mixKey(id, 'Room'), 'Room send')}
        <div class="grid">
          <button
            aria-label=${name + ' source levels'}
            aria-expanded=${!!this.editingSources}
            @click=${() => (this.editingSources = !this.editingSources)}
          >
            Sources
          </button>
          <button aria-label=${'Reset ' + name + ' channel'} @click=${() => this.tune(resetStrip(id))}>
            Reset strip
          </button>
        </div>
        ${
          this.editingSources
            ? html`<div class="sources">
                ${this.sliders(...sources)}
                ${id === 'Birds' && !s.birds ? html`<small>Add macaws in Voices to hear their flybys.</small>` : nothing}
              </div>`
            : nothing
        }
        <details>
          <summary>Automate mute and solo</summary>
          <small>Map the switches like any other slider. At 1 the switch is on.</small>
          ${this.slider(mixKey(id, 'Mute'), 'Mute')} ${this.slider(mixKey(id, 'Solo'), 'Solo')}
        </details>
      </div>
    `
  }
}
customElements.define('mix-strip', MixStrip)

class SoundMixer extends SettingsPanel {
  static override properties = { reader: { attribute: false } }
  declare reader?: MeterReader
  static override styles = [
    ...super.styles,
    stripStyles,
    css`
      .title {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 5px;
      }
      .title strong {
        font-size: 13px;
      }
      details > summary {
        cursor: pointer;
        color: var(--aqua);
        padding-block: 6px;
      }
      details > small {
        display: block;
        margin-bottom: 8px;
      }
      .legend {
        display: flex;
        justify-content: space-between;
        margin-right: 49px;
        font:
          10px/1 ui-monospace,
          monospace;
        color: var(--ui-muted);
      }
    `,
  ]
  protected override render() {
    const s = this.settings
    return html`
      <div class="title"><strong>Master output</strong><small>Peak · dBFS</small></div>
      <stereo-meter bus="Master" label="Master" .reader=${this.reader}></stereo-meter>
      <div class="legend" aria-hidden="true">
        <span>−60</span><span>−42</span><span>−24</span><span>−6</span><span>+6</span>
      </div>
      <small
        >Open a channel for pan, room send and sources. M mutes both paths. S solos one or more
        channels.</small
      >
      <div class="grid">
        <button
          ?disabled=${!mixerBuses.some(({ id }) => s[mixKey(id, 'Mute')] >= 0.5)}
          @click=${() => this.tune(clearSwitches('Mute'))}
        >
          Clear mutes
        </button>
        <button ?disabled=${!anySolo(s)} @click=${() => this.tune(clearSwitches('Solo'))}>Clear solos</button>
      </div>
      <details>
        <summary>Balances and reset</summary>
        <small
          >Choose a balance without changing instruments, switches or effects. Unity restores all faders and
          pans.</small
        >
        <recipe-buttons
          grid
          subject="Channel balances"
          .recipes=${mixerPresets}
          .settings=${s}
        ></recipe-buttons>
        <button class="replay" @click=${() => this.tune({ ...mixerDefaults })}>
          Reset mixer and switches
        </button>
      </details>
      <small
        >Channel meters show dry peaks. Room sends are independent. Fade either path to −60 dB to turn it
        off.</small
      >
      ${mixerBuses.map(
        (strip, index) => html`
          <mix-strip
            role="group"
            aria-label=${strip.name + ' channel'}
            .strip=${strip}
            .settings=${s}
            .pins=${this.pins}
            .expanded=${index === 0}
            .reader=${this.reader}
          ></mix-strip>
        `,
      )}
    `
  }
}
customElements.define('sound-mixer', SoundMixer)

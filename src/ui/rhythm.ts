import { css, html } from 'lit'
import { beatPresets, lanes, laneKey, laneSettings, percussion, type Lane } from '../sim/rhythm'
import { SettingsPanel } from './fields'
import { ringColors, type Turn } from './pulse-rings'
import './recipes'
import './break-editor'

class RhythmStudio extends SettingsPanel {
  static override properties = { selected: { state: true }, clock: { attribute: false } }
  declare clock?: () => number
  declare private selected: Lane
  private resumeLevel = 62
  constructor() {
    super()
    this.selected = 1
  }

  static override styles = [
    ...super.styles,
    css`
      :host,
      .track {
        display: grid;
        gap: 10px;
        min-width: 0;
      }
      [hidden] {
        display: none;
      }
      .rings {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 4px;
      }
      button {
        padding: 5px 3px;
        font-size: 12px;
        border: var(--ui-stroke);
        min-height: 34px;
      }
      button:hover,
      [aria-pressed='true'] {
        color: var(--ring, var(--aqua));
        border-color: currentColor;
      }
      .rings span {
        display: block;
        font-variant-numeric: tabular-nums;
      }
      select {
        width: 100%;
        min-width: 0;
        padding: 8px;
        border: var(--ui-stroke);
        border-radius: 9px;
        background: #ffffff0d;
      }
      option {
        background: hsl(var(--tint) 11%);
      }
    `,
  ]

  private turn({ detail: { id, rotation } }: CustomEvent<Turn>) {
    this.selected = id
    this.tune({ [laneKey(id, 'Rotation')]: rotation })
  }
  private toggleRings() {
    const { audioEuclid } = this.settings
    if (audioEuclid) this.resumeLevel = audioEuclid
    this.tune({ audioEuclid: audioEuclid ? 0 : this.resumeLevel })
  }

  protected override render() {
    const s = this.settings
    const patterns = lanes.map((id) => laneSettings(s, id))
    return html`
      <strong>Euclidean beats</strong>
      <small
        >Each ring spreads its strikes evenly. Different lengths make the rhythms slip past each other.</small
      >
      <recipe-buttons
        grid
        subject="Beat presets"
        .recipes=${beatPresets}
        .settings=${s}
        hint="Load three rings, tempo, swing and drum level. Keep the other instruments and effects."
      ></recipe-buttons>
      <button aria-description="Toggle all three rings together. Classic drums keep their own level."
        aria-pressed=${!!s.audioEuclid} @click=${this.toggleRings}>
        ${s.audioEuclid ? 'Mute rings' : 'Play rings'}
      </button>
      <pulse-rings
        .patterns=${patterns}
        .selected=${this.selected}
        .clock=${s.audioEuclid ? this.clock : undefined}
        @focus-ring=${(e: CustomEvent<Lane>) => (this.selected = e.detail)}
        @turn-ring=${this.turn}
      ></pulse-rings>
      <small>Drag a ring or focus it and press the arrow keys to rotate its first strike.</small>
      <div class="rings" role="group" aria-label="Edit rhythm ring">
        ${patterns.map(
          ({ id, pulses, steps }, i) => html`
            <button
              aria-pressed=${id === this.selected}
              aria-label=${'Ring ' + id + ' · ' + pulses + ' strikes in ' + steps + ' steps'}
              aria-description="Edit this ring’s instrument, number of steps, timing and level."
              @click=${() => (this.selected = id)}
              style=${'--ring:' + ringColors[i]}
            >
              Ring ${id}<span>${pulses}/${steps}</span>
            </button>
          `,
        )}
      </div>
      ${patterns.map(
        ({ id, instrument }) => html`
          <div class="track" ?hidden=${this.selected !== id}>
            <select
              aria-label=${'Instrument on ring ' + id}
              aria-description="Change this ring’s percussion sound while keeping the rhythm."
              @change=${(e: Event) => this.tune({ [laneKey(id, 'Voice')]: (e.target as HTMLSelectElement).selectedIndex })}
            >
              ${percussion.map((voice, i) => html`<option ?selected=${instrument === voice}>${i} · ${voice}</option>`)}
            </select>
            ${this.sliders(
              laneKey(id, 'Voice'),
              laneKey(id, 'Steps'),
              laneKey(id, 'Pulses'),
              laneKey(id, 'Rotation'),
              laneKey(id, 'Pitch'),
              laneKey(id, 'Level'),
            )}
          </div>
        `,
      )}
      <strong>All rings</strong>
      ${this.sliders('audioEuclid', 'audioHumanize', 'audioAccent', 'audioPanMotion', 'audioRhythmDecay')}
      <strong>Shared clock</strong>
      ${this.sliders('audioTempo', 'audioSwing')}
      <break-editor data-panel="Drum patterns" .settings=${s} .pins=${this.pins}
        .compactSliders=${this.compactSliders} .clock=${s.audioBeat?this.clock:undefined}></break-editor>
    `
  }
}
customElements.define('rhythm-studio', RhythmStudio)

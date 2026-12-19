import { css, html, svg, nothing } from 'lit'
import {
  channels,
  destination,
  envelopeTimes,
  frequency,
  lfoEnvelope,
  oscillator,
  type Channel,
} from '../sim/modulation'
import { shapes, type Parameter } from '../sim/settings'
import { emit, lfoColors, SettingsPanel } from './fields'

export class LfoRack extends SettingsPanel {
  static override properties = { time: { type: Number }, channel: { state: true } }
  declare time: number
  declare channel: Channel
  constructor() {
    super()
    this.channel = 'A'
  }
  static override styles = [
    ...super.styles,
    css`
      :host {
        display: grid;
        gap: 12px;
        min-width: 0;
        font-variant-numeric: tabular-nums;
      }
      .bank {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 5px;
      }
      .bank button {
        display: grid;
        gap: 4px;
        padding: 6px;
        justify-content: stretch;
        color: var(--signal);
        background: #0004;
        border: 1px solid #ffffff24;
      }
      .bank button[aria-pressed='true'] {
        border-color: currentColor;
        background: color-mix(in srgb, var(--signal) 14%, #0004);
      }
      .bank svg {
        width: 100%;
        height: auto;
      }
      header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        color: var(--signal);
      }
      .scope {
        display: block;
        width: 100%;
        background: #010a10a6;
        border-radius: 7px;
        color: var(--signal);
      }
      .maplist {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      .maplist button {
        padding: 4px 7px;
        background: #ffffff12;
        font-size: 12px;
        color: var(--signal);
      }
      .maplist button:hover {
        background: #ffffff26;
      }
      .maplist:empty {
        display: none;
      }
      .env {
        border-top: 1px solid #ffffff24;
        padding-top: 8px;
        display: grid;
        gap: 10px;
      }
      .trigger {
        font-size: 12px;
        padding: 5px 8px;
        background: #ffffff15;
      }
    `,
  ]
  private wave(id: Channel, mini = false) {
    const s = this.settings,
      hz = frequency(s, id)
    const points = Array.from({ length: mini ? 33 : 129 }, (_, i) => {
      const x = i * (mini ? 8 : 2)
      return `${x},${34 - oscillator(s, id, this.time + (x - 128) / 128 / hz) * 28}`
    }).join(' ')
    return svg`<svg aria-hidden="true" class=${mini ? 'mini' : 'scope'} viewBox="0 0 256 68">
      <path d="M0 34H256 M128 0V68" stroke="#ffffff47"/>
      <polyline stroke="currentColor" fill="none" stroke-width=${mini ? 6 : 1.8} points=${points}/>
      <circle cx="128" cy=${34 - 28 * oscillator(s, id, this.time)} r=${mini ? 8 : 3} fill="currentColor"/>
    </svg>`
  }
  private envelope(id: Channel) {
    const s = this.settings
    const { attack, decay, sustain, release, duration, position } = envelopeTimes(s, id, this.time)
    const x = (seconds: number) => 6 + (244 * seconds) / duration
    const y = (value: number) => 60 - 52 * value
    const points = `6,60 ${x(attack)},8 ${x(attack + decay)},${y(sustain)} ${x(duration - release)},${y(sustain)} 250,60`
    const trigger = () => {
      const triggers = [...s.lfoClock.triggers]
      triggers[channels.indexOf(id)] = this.time
      this.tune({ lfoClock: { ...s.lfoClock, triggers } })
    }
    return html`<header>
        <span>${duration.toFixed(2)} s · ${Math.round(lfoEnvelope(s, id, this.time) * 100)}%</span>
        <button class="trigger" @click=${trigger}>Retrigger</button>
      </header>
      ${svg`<svg role="img" aria-label=${'LFO ' + id + ' amplitude envelope'} class="scope" viewBox="0 0 256 68">
        <polygon points=${points} fill="currentColor" opacity=".15"/>
        <polyline points=${points} stroke="currentColor" stroke-width="1.6" fill="none"/>
        <path d=${'M' + x(position) + ' 4V64'} stroke="#ffffff80"/>
        <circle cx=${x(position)} cy=${y(lfoEnvelope(s, id, this.time))} r="3" fill="currentColor"/>
      </svg>`}
      ${this.toggle('Loop envelope', `loop${id}`)}
      ${this.sliders(`attack${id}`, `decay${id}`, `sustain${id}`, `hold${id}`, `release${id}`)}`
  }
  protected override render() {
    const id = this.channel,
      s = this.settings
    const routes = Object.keys(s.routes) as Parameter[]
    return html`<small
        >Tap A–D beside a slider to map a signal. Try mapping a signal to its own rate or another LFO’s
        depth.</small
      >
      <div class="bank">
        ${channels.map(
          (letter) =>
            html`<button
              style=${'--signal:' + lfoColors[letter]}
              aria-label=${'Edit LFO ' + letter}
              aria-pressed=${letter === id}
              @click=${() => (this.channel = letter)}
            >
              ${letter}${this.wave(letter, true)}
            </button>`,
        )}
      </div>
      <div class="maplist">
        ${channels.map((letter, i) =>
          routes
            .filter((key) => s.routes[key]! & (1 << i))
            .map(
              (key) =>
                html`<button
                  style=${'--signal:' + lfoColors[letter]}
                  aria-label=${'Unmap ' + letter + ' from ' + destination(key)}
                  @click=${() => emit(this, 'map-lfo', { key, bit: 1 << i })}
                >
                  ${letter} → ${destination(key)} ×
                </button>`,
            ),
        )}
      </div>
      ${this.sliders('tempo')}
      <header style=${'--signal:' + lfoColors[id]}>
        <strong>LFO ${id}</strong>${frequency(s, id).toFixed(2)} Hz
      </header>
      <div style=${'--signal:' + lfoColors[id]}>${this.wave(id)}</div>
      ${this.select('Waveform', `shape${id}`, shapes)}${this.toggle('Sync to tempo', `sync${id}`)}
      ${this.sliders(s[`sync${id}`] ? `division${id}` : `rate${id}`, `depth${id}`, `phase${id}`)}
      <div class="env" style=${'--signal:' + lfoColors[id]}>
        ${this.toggle('ADSR envelope', `envelope${id}`)} ${s[`envelope${id}`] ? this.envelope(id) : nothing}
      </div>
      <button class="replay" @click=${() => this.tune({ routes: {} })}>Clear all mappings</button>`
  }
}
customElements.define('lfo-rack', LfoRack)

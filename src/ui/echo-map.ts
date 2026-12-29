import { amplitudeDb } from '@waterfallsim/sdk/audio/decibels'
import { html, LitElement, nothing, svg } from 'lit'
import { echoProjection, type EchoTest, type EchoView } from '@waterfallsim/studio/scene/echo'
import { surfaces, type AreaResponse } from '@waterfallsim/studio/scene/environmental-acoustics'
import { trackName, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { RackConnection } from '@waterfallsim/studio/ui/rack-audio'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import styles from './styles/echo-map.css'

const ms = (v: number) => (v * 1000).toFixed(1) + ' ms'
const level = (v: number) => (v > 0 ? amplitudeDb(v).toFixed(1) + ' dB' : 'Silent')

export class EchoMap extends LitElement {
  static override properties = {
    area: { attribute: false },
    track: {},
    enabled: { type: Boolean },
    view: { state: true },
    chosen: { state: true },
    message: { state: true },
  }
  static override styles = [...foundation, styles]
  declare track?: TrackId
  declare area: AreaResponse
  declare enabled: boolean
  declare private view: EchoView
  declare private chosen: number
  declare private message: string
  constructor() {
    super()
    this.view = 'Plan'
    this.chosen = -1
    this.message = ''
  }
  private ping(mode: EchoTest['mode']) {
    if (!this.enabled) {
      emit(this, 'toggle-audio', null)
      return
    }
    const audio = RackConnection.find(this)?.()
    const played = audio?.ping({ area: this.area, mode, track: this.track })
    this.message = played
      ? mode === 'mix'
        ? this.track ? trackName(this.track) + ' signal chain' : 'Room and tail'
        : mode === 'early'
          ? 'All first reflections'
          : 'One first reflection'
      : 'Resume playback to listen'
  }
  protected override render() {
    const a = this.area
    if (!a) return nothing
    const names = a.submerged ? [...surfaces.slice(0, 4), 'Surface', 'Bed'] : surfaces
    const { frame, source, listener, hits, factor } = echoProjection(a, this.view)
    const selected = a.taps[this.chosen]
    // The bars compare the six path delays against the longest audible one. The
    // labels include the shared pre-delay. Adding 15 ms moves a 5 ms label to 20
    // ms while leaving every bar the same length.
    const vmax = Math.max(0.001, ...a.taps.map((t) => (t.gain ? t.delay : 0)))
    const step = factor > 7 ? 2 : factor > 2 ? 5 : 10
    const heading = this.view === 'Plan' ? 'Top view of reflection paths' : 'Side view of reflection paths'
    return html`<section aria-label="Echo map">
      <header><strong>Echo map</strong>
        <div class="views" role="group" aria-label="Projection">
        ${(['Plan', 'Height'] as const).map(
          (v) => html`<button
          aria-pressed=${v === this.view}
          aria-description=${v === 'Plan' ? 'Look down on both banks and the listener.' : 'See a profile from spillway to far bank, including the roof and bed.'}
          @click=${() => {
            this.view = v
          }}>${v}</button>`,
        )}
        </div>
      </header>
      <svg viewBox="0 0 308 152" role="img" aria-label=${heading}>
        <defs>
          <pattern id="grid" width=${step * factor} height=${step * factor} patternUnits="userSpaceOnUse">
            <path d=${`M0 ${step * factor} V0 H${step * factor}`} fill="none" stroke="currentColor" opacity=".17"/>
          </pattern>
        </defs>
        <rect width="308" height="152" fill="url(#grid)"/>
        <rect x=${frame.x} y=${frame.y} width=${frame.width} height=${frame.height} class="room"/>
        <line x1=${source[0]} y1=${source[1]} x2=${listener[0]} y2=${listener[1]} stroke-dasharray="3 3"/>
        ${hits.map((p, i) => {
          const t = a.taps[i]!
          const active = selected && i === this.chosen
          return t.gain > 0
            ? svg`<g opacity=${selected && !active ? 0.13 : 1}>
            <path class=${active ? 'active' : 'bounce'} d=${`M${source} L${p} L${listener}`}
              stroke-width=${0.75 + Math.min(1, 3 * t.gain) * 1.6}/>
            <circle class="tap" cx=${p[0]} cy=${p[1]} r=${active ? 4.2 : 2.65}/>
          </g>`
            : nothing
        })}
        <circle class="source" cx=${source[0]} cy=${source[1]} r="4.5"/>
        <circle class="listener" cx=${listener[0]} cy=${listener[1]} r="6"/>
      </svg>
      <div class="key"><span>● Source</span><span>◯ Ear</span><span>Grid ${step} m</span></div>
      <div class="faces" role="group" aria-label="Estimated reflection times including average pre-delay">
        ${a.taps.map(
          (t, i) => html`<button class="face" aria-label=${names[i]}
          ?disabled=${!t.gain} aria-pressed=${i === this.chosen}
          aria-description=${t.gain ? 'Trace this return. ' + t.path.toFixed(2) + ' m, ' + level(t.gain) + ', ' + ms(t.delay + a.predelay) + ' including pre-delay.' : 'This surface returns no sound at the current settings.'}
          @click=${() => {
            this.chosen = i === this.chosen ? -1 : i
            this.message = ''
          }}>
          <span>${names[i]}</span>
          <span class="bar">${t.gain ? html`<i style=${'width:' + (100 * t.delay) / vmax + '%'}></i>` : nothing}</span>
          <span>${t.gain ? ms(a.predelay + t.delay) : '—'}</span>
        </button>`,
        )}
      </div>
      <p class="detail">${
        selected
          ? `${selected.path.toFixed(1)} m · ${level(selected.gain)} · ${Math.round(Math.abs(selected.pan) * 100)}% ${selected.pan < 0 ? 'L' : 'R'}`
          : `${a.distance.toFixed(1)} m direct · ${a.decay.toFixed(2)} s decay`
      }</p>
      <p>${Math.round(a.speed)} m/s · ${Math.round(a.cutoff)} Hz · ${ms(a.predelay)} pre-delay</p>
      ${
        this.enabled
          ? html`<div class="ping">
        <button aria-description=${this.track
          ? `Send a wooden click through the ${trackName(this.track)} signal chain, including its current mute, level and inserts.`
          : 'Send a single wooden click through the dry and reverb paths, including the selected impulse, area blend and late tail.'} @click=${() => this.ping('mix')}>Ping mix</button>
        <button ?disabled=${selected && !selected.gain}
          aria-description="Compare the direct click and the selected first reflections through the master. Uses the average pre-delay, with no late tail."
          @click=${() => this.ping(selected ? this.chosen : 'early')}>${selected ? 'Ping path' : 'Ping paths'}</button>
      </div>`
          : html`<button aria-description="Enable scene audio before trying the room or an isolated path." @click=${() => emit(this, 'toggle-audio', null)}>Enable sound to ping</button>`
      }
      ${this.message && this.enabled ? html`<small role="status">${this.message}</small>` : nothing}
    </section>`
  }
}
customElements.define('echo-map', EchoMap)

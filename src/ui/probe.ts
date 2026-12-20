import probeStyles from './styles/probe.css'
import { foundation } from './foundation'
import './color'
import './performance-pad'
import { mixKey, mixerBuses, type Bus } from '../sim/mixer'
import { LitElement, html, nothing } from 'lit'
import type { Reading } from '../gpu/probe'
import type { Settings } from '../sim/settings'
import { focusPatch } from '../sim/close-focus'
import { emit } from './fields'
import { icon } from './icons'

export class SceneProbe extends LitElement {
  static override properties = {
    reading: { attribute: false },
    pinned: { type: Boolean },
    settings: { attribute: false },
    listen: { attribute: false },
    playing: { type: Boolean },
    paused: { type: Boolean },
  }
  declare reading: Reading | undefined
  declare pinned: boolean
  declare settings: Settings
  declare listen: (bus: Bus) => (() => void) | undefined
  declare playing: boolean
  declare paused: boolean
  static override styles = [...foundation, probeStyles]
  private point?: { x: number; y: number }
  move(p: { x: number; y: number }) {
    this.point = p
    const x = p.x * innerWidth,
      y = p.y * innerHeight
    // Keep the box on a composited layer. Delayed GPU samples update its
    // contents only, never the cursor position.
    this.style.setProperty('--probe-x', Math.round(Math.max(6, Math.min(x + 16, innerWidth - 230))) + 'px')
    this.style.setProperty('--probe-y', Math.round(Math.max(6, Math.min(y + 19, innerHeight - 98))) + 'px')
  }
  protected override updated() {
    if (this.reading && !this.point) this.move(this.reading)
  }
  private monitor(id: NonNullable<Reading['audio']>) {
    const s = this.settings
    const channel = mixerBuses.find((strip) => strip.id === id)!
    const muted = s[mixKey(id, 'Mute')] >= 0.5
    const silent = !channel.sources.some((key) => s[key] > 0)
    const closed = s[mixKey(id, 'Room')] <= -60 && s[mixKey(id, 'Dry')] <= -60
    const hint =
      'Hear the ' +
      channel.name +
      ' channel, including its effects. Other channels fade back in when you release. The mixer keeps your mutes and solos.'
    const cause = muted ? 'muted' : silent ? 'sources at zero' : closed ? 'level and send closed' : ''
    return html`<div class="listen">
      ${
        cause
          ? html`<span>${channel.name} · ${cause}</span>`
          : this.paused
            ? html`<span>Resume to hear ${channel.name}</span>`
            : !this.playing
              ? html`<button type="button" aria-description="Enable the scene soundtrack so you can listen to ${channel.name} in isolation."
          @click=${() => emit(this, 'start-sound', null)}>${icon('sound', 15)} Enable sound</button>`
              : html`<performance-pad momentary .label=${'Hold to hear ' + channel.name} .hint=${hint} .preview=${() => this.listen(id)}></performance-pad>`
      }
      <button type="button" aria-label="Open ${channel.name} in Mixer" aria-description="Edit this channel in the Mixer."
        @click=${() => emit(this, 'open-mixer', silent ? channel.sources[0] : mixKey(id, muted ? 'Mute' : 'Dry'))}>Mixer</button>
    </div>`
  }
  protected override render() {
    const p = this.reading
    if (!p) return nothing
    const x = p.x * innerWidth
    const reading = html`<div class="reading">
      <i style="background:${p.hex}"></i><b>${p.hex}</b><span>${p.label}</span>
    </div>`
    if (this.pinned && this.settings) {
      return html` <div class="marker" aria-hidden="true" style="left:${100 * p.x}%;top:${100 * p.y}%"></div>
        <section
          class="glass pinned"
          style="--offset:${x < 355 ? x + 22 : 20}px"
          aria-label="Pinned scene probe"
        >
          <header>
            <h2>${icon('probe', 17)}Pinned color</h2>
            <button @click=${() => emit(this, 'unpin', null)}>Unpin</button>
          </header>
          <article>
            ${reading}
            <div class="detail">${p.detail} · ${p.position}</div>
            ${
              p.focalPlane === undefined
                ? nothing
                : html`<button
                    class="focus"
                    type="button"
                    aria-description="Set focus to the probed surface and stop the focus pull. Transparent layers use an estimate."
                    @click=${() => emit(this, 'tune', focusPatch(this.settings, p.focalPlane!))}
                  >
                    Focus here · ${p.focalPlane.toFixed(2)} m
                  </button>`
            }
            ${
              p.closeup
                ? html`<button class="focus" type="button"
              aria-description="Place a 100 mm lens at one eighth life size on the selected surface. Adjust Lens & bokeh to refine. Transparent surfaces use estimated depth."
              @click=${() => {
                emit(this, 'tune', p.closeup)
                emit(this, 'unpin', null)
              }}>Macro here · 1∶8</button>`
                : nothing
            }
            ${p.audio ? this.monitor(p.audio) : nothing}
            <color-studio .settings=${this.settings} .sample=${p}></color-studio>
          </article>
        </section>`
    }
    return html`<section class="glass moving" aria-label="Scene probe">
      ${reading}
      <small>${p.detail}</small><output>${p.position}</output>
      <strong>Click to pin, focus or edit color</strong>
    </section>`
  }
}
customElements.define('scene-probe', SceneProbe)

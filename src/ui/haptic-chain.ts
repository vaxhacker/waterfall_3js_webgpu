import { css, html, LitElement, nothing, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { hapticDevices, type HapticDevice, type HapticSettings } from '@waterfallsim/studio/scene/haptic-mix'
import { defaults, type Settings } from '@waterfallsim/studio/scene/settings'
import type { FallsAudio, RackAudio } from '@waterfallsim/studio/scene/sound'
import { RackConnection } from '@waterfallsim/studio/ui/rack-audio'
import { ControlScene } from '@waterfallsim/studio/ui/control-scene'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import '@waterfallsim/studio/ui/equalizer'
import '@waterfallsim/studio/ui/limiter-device'

/** A local rack owns its edits, history and metering. No events from these
 * controls should edit the scene, even though the dial schemas are shared. */
export class HapticChain extends LitElement {
  static override properties = { audio: { attribute: false }, running: { type: Boolean } }
  static override styles = [...foundation, css`
    :host { display:block; min-width:0; }
    nav, header { display:flex; gap:6px; align-items:center; flex-wrap:wrap; }
    nav { padding:5px 0 9px; }
    span { font-size:12px; color:var(--ui-muted); margin-right:auto; }
    header { border-top:var(--ui-stroke); padding:7px 0; }
    b { margin-right:auto; color:#f8ce83; font-size:13px; }
    article { margin-bottom:12px; }
    button {
      min-height:28px; padding:4px 9px; font-size:12px; border:1px solid #647278; border-radius:5px;
      background:linear-gradient(#344047,#20272b); color:#efeadb;
    }
    button:hover, button:focus-visible { color:#ffda94; border-color:#ffbc76; }
    p { margin:6px 0; font-size:13px; }
  `]
  declare audio?: FallsAudio
  declare running?: boolean
  private view?: RackAudio | undefined
  private readonly refresh = () => this.requestUpdate()
  constructor() {
    super()
    new ControlScene(this).load(this)
    RackConnection.provide(this, () => this.view)
    this.addEventListener('tune', e => {
      e.stopPropagation()
      this.audio?.haptics?.tune((e as CustomEvent<Partial<HapticSettings>>).detail)
    })
    for (const name of ['get-chain', 'focus-mix', 'map-lfo', 'get-audio', 'pin-setting'])
      this.addEventListener(name, e => e.stopPropagation())
  }
  override connectedCallback() {
    super.connectedCallback()
    this.audio?.haptics?.addEventListener('change', this.refresh)
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.audio?.haptics?.removeEventListener('change', this.refresh)
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (!changed.has('audio')) return
    changed.get('audio')?.haptics?.removeEventListener('change', this.refresh)
    const mix = this.audio?.haptics
    mix?.addEventListener('change', this.refresh)
    this.view = this.audio && mix ? Object.create(this.audio, {
      eqScope: { get: () => mix.scope },
      limiter: { get: () => mix.limiter },
    }) : undefined
  }
  protected override render() {
    const mix = this.audio?.haptics
    if (!mix) return nothing
    const settings: Settings = Object.assign(Object.create(defaults), mix.settings)
    const available = hapticDevices.filter(device => !mix.chain.includes(device))
    return html`<nav aria-label="Haptics devices">
      <span>${mix.persistent ? 'Saved on this browser' : 'Session only'} · Controller vibration only</span>
      ${available.map(device => html`<button type="button"
        @click=${() => mix.setChain([...mix.chain, device])}>+ Add ${device}</button>`)}
      <button type="button" aria-description="Restore the 45–180 Hz band-pass and limiter. Keep sends and level."
        @click=${() => mix.restore()}>Reset chain</button>
    </nav>
    ${!mix.hasSends ? html`<p>Turn up an H dial on a source to send its sound to connected controllers.</p>` : nothing}
    ${!mix.chain.length ? html`<p>Empty chain · The sends go straight to the Haptics fader.</p>` : nothing}
    ${repeat(mix.chain, device => device, (device: HapticDevice, index) => html`
      <article>
        <header>
          <b>${index + 1} · ${device}</b>
          ${mix.chain.length > 1 ? html`<button type="button" aria-label=${`Move ${device}${index ? ' up' : ' down'}`}
            @click=${() => mix.setChain([...mix.chain].reverse())}>${index ? '↑ Up' : '↓ Down'}</button>` : nothing}
          <button type="button" aria-label=${`Remove ${device}`}
            @click=${() => mix.setChain(mix.chain.filter(item => item !== device))}>Remove</button>
        </header>
        ${device === 'EQ'
          ? html`<eq-studio .localDials=${true} .settings=${settings} .authored=${settings} .scene=${mix}
              .sampleRate=${this.audio?.sampleRate} .running=${this.running}></eq-studio>`
          : html`<limiter-device .localDials=${true} .settings=${settings} .base=${settings}
              .running=${this.running}></limiter-device>`}
      </article>`)}`
  }
}
customElements.define('haptic-chain', HapticChain)

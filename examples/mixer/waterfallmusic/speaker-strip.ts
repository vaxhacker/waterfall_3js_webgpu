import { css, html, LitElement } from 'lit'
import { decibelMarks, faderStyle } from '@waterfallsim/studio/ui/audio-fader'
import { gamepad } from '@waterfallsim/studio/ui/haptic-stickers'
import { peakDb, VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { rowMenu } from '@waterfallmusic/sdk/choice'
import type { ControllerSpeaker } from '@waterfallmusic/sdk/controller-speaker'

const sources = [
  { id: 'Main mix', label: 'Main mix' },
  { id: 'Pad notes', label: 'WF-33 preview' },
]
const scale = html`<div class="marks" aria-hidden="true">
  ${decibelMarks.map(
    db => html`<span class=${db === 0 ? 'unity' : ''} style=${`top:${(-db * 100) / 60}%`}>
    ${db === -60 ? '−∞' : db}</span>`,
  )}
</div>`

/** A local output beside the patched channels. Closing the window leaves
 * the player's routing alone. Unplugging the gamepad owns the disconnect. */
export class SpeakerStrip extends LitElement {
  static override properties = { channel: { attribute: false } }
  declare channel: ControllerSpeaker
  static override styles = [
    faderStyle,
    css`
    :host { display:flex; flex-direction:column; align-items:stretch; flex:0 0 var(--strip); align-self:stretch;
      min-width:0; box-sizing:border-box; scroll-snap-align:start; padding:5px 6px;
      color:#f0f0e7; background:linear-gradient(112deg,#ffffff12,transparent 50%),#31394b;
      border-inline:1px solid #13171e; box-shadow:inset 1px 0 #ffffff28; gap:4px;
      text-align:center; font:12px/1.24 system-ui }
    strong { font:bold 13px/var(--strip-touch,26px) system-ui; border-radius:3px;
      background:#b8cfff; color:#132138; box-shadow:0 2px 3px #0005 }
    small { font-size:11px; font-weight:600; color:#ccdaf0; overflow-wrap:anywhere }
    svg { display:block; height:39px; width:100%; margin:3px auto }
    button,:is(select,music-dropdown) { border-radius:4px; font:600 12px system-ui; padding:3px;
      min-height:var(--strip-touch,26px); min-width:0; color:inherit; cursor:pointer;
      border:1px solid #64738d; background:#202737 }
    button:hover,:is(select,music-dropdown):hover { border-color:white }
    :focus-visible { outline:2px solid white; outline-offset:1px }
    .link { color:#bde8ff }
    button[aria-pressed=true] { background:#ffc372; color:#352104 }
    [role=status] { display:grid; align-content:center; min-height:2.5em; color:#ffdb98 }
    [role=status][data-on] { color:#92f1d4 }
    .level { display:grid; align-items:center; margin-block:auto; --cap:#aecbff;
      --fader-length:clamp(77px,17dvh - 56px,158px); --interval:20% }
    .track, .meter { grid-area:1/1 }
    .meter { justify-self:end; pointer-events:none; width:10px; height:calc(100% - 8px); position:relative; background:linear-gradient(#ffc972 8%,#49f3c3 25%,#17866e);
      border:1px solid #040e15; border-radius:2px }
    .meter::after { position:absolute; inset:0 0 auto; height:var(--empty,100%); content:''; background:#101a22 }
    output { font:600 12px ui-monospace,monospace; color:#c6ebff; padding-block:2px }
  `,
  ]

  private refresh = () => this.requestUpdate()
  constructor() {
    super()
    new VisibleMeter(
      this,
      50,
      () => this.channel?.active && !this.channel.muted,
      () => this.paint(this.channel.peak()),
      () => this.paint(0),
    )
  }
  override connectedCallback() {
    super.connectedCallback()
    this.channel.addEventListener('change', this.refresh)
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.channel.removeEventListener('change', this.refresh)
    super.disconnectedCallback()
  }
  private paint(peak: number) {
    const meter = this.renderRoot.querySelector<HTMLElement>('.meter')
    if (!meter) return
    const db = Math.min(0, Math.round(peakDb(peak)))
    meter.style.setProperty('--empty', (-db * 100) / 60 + '%')
    meter.setAttribute('aria-valuenow', String(db))
  }
  protected override render() {
    const s = this.channel
    const title = 'Controller ' + (s.port + 1)
    return html`<strong>DualSense</strong>
      <small>${title} · USB</small>
      ${gamepad}
      ${rowMenu(html, { label: title + ' speaker source' }, sources, s.source, value => {
        if (value === 'Pad notes' || value === 'Main mix') s.select(value)
      })}
      <button class="link" title="Choose this controller's USB audio output. Main stays on its current speaker."
        @click=${() => (s.busy || s.active ? s.close() : void s.connect())}>
        ${s.busy ? 'Cancel' : s.active ? 'Disconnect' : 'Link speaker'}</button>
      <small role="status" ?data-on=${s.active}>${s.status}</small>
      <div class="level">
        <div class="track">
          ${scale}
          <input aria-orientation="vertical" aria-valuetext=${s.level <= -60 ? 'Off' : s.level + ' dB'}
          aria-label=${title + ' speaker level'} type="range" min="-60" max="0" step="1"
          .value=${String(s.level)} @input=${(e: Event) => s.setLevel((e.currentTarget as HTMLInputElement).valueAsNumber)}
          @dblclick=${() => s.setLevel(-12)}>
        </div>
        <div class="meter" role="meter" aria-label=${title + ' speaker signal'} aria-valuemin="-60" aria-valuemax="0" aria-valuenow="-60"></div>
      </div>
      <output>${s.level === -60 ? '−∞' : s.level} dB</output>
      <button aria-pressed=${s.muted} aria-label=${'Mute ' + title + ' speaker'} @click=${() => s.setLevel(s.level, !s.muted)}>Mute</button>`
  }
}
customElements.define('music-speaker-strip', SpeakerStrip)

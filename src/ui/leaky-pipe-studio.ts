import { html, type PropertyValues } from 'lit'
import { arrival } from '../sim/arrival'
import { leakyPipePresets } from '../sim/leaky-pipe-design'
import type { Settings } from '../sim/settings'
import { emit } from './events'
import { InstrumentPanel } from './instrument-panel'
import { monitorStatus } from './monitor-status'
import { openStrip } from './open-strip'
import { VisibleMeter } from './visible-meter'
import styles from './styles/leaky-pipe.css'

class LeakyPipeStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = { impact: { state: true } }
  private declare impact: number

  constructor() {
    super()
    this.impact = 0
    this.addEventListener('tune', event =>
      this.switchOn((event as CustomEvent<Partial<Settings>>).detail, 'audioLeakyPipe', 'audioMixLeakyPipeMute'))
    new VisibleMeter(this, 40, () => this.running && this.settings.audioLeakyPipe > 0,
      () => { this.impact = this.readVoice?.()?.level ?? 0 }, () => { this.impact = 0 })
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    this.followVolume('audioLeakyPipe', this.own.audioLeakyPipe)
  }
  private openValve(sound: string | number, patch: Partial<Settings> = {}) {
    this.editOwn({
      ...patch,
      ...this.bringBack('audioLeakyPipe', 'audioMixLeakyPipeMute', sound),
      ...openStrip(this.settings, 'LeakyPipe'),
    })
    if (!this.running) emit(this, 'wake-voice', 'LeakyPipe')
  }
  private closeValve() {
    this.tune({ ...this.switchOff('audioLeakyPipe', 'audioMixLeakyPipeMute'), audioMixLeakyPipeSolo: 0 })
  }

  protected override render() {
    const s = this.settings
    const blocked = monitorStatus(s, this.running, 'LeakyPipe', 'Strip')
    const open = !!s.audioLeakyPipe && !blocked
    const selected = leakyPipePresets.find(({ patch }) =>
      (Object.keys(patch) as (keyof typeof patch)[]).every(key => patch[key] === s[key]))
    return html`<article>
      <header><h1>LEAKYPIPE</h1><output>${!s.audioLeakyPipe ? 'Valve closed' : blocked ||
        (s.audioLeakyPipeRate ? Math.round(s.audioLeakyPipeRate) + ' drips/min' : 'Manual')}</output></header>
      <div class="presets" role="group" aria-label="Leaks">
        ${leakyPipePresets.map(p => html`<button type="button" aria-pressed=${open && p === selected}
          @click=${() => this.openValve(p.name, p.patch)}>${p.name}</button>`)}
      </div>
      <section>
        <div class="tap">
          <svg viewBox="0 0 200 165" aria-hidden="true">
            <defs>
              <linearGradient id="copper" x2="0" y2="1">
                <stop stop-color="#9b4f30"/><stop offset=".26" stop-color="#ffd2a2"/>
                <stop offset=".55" stop-color="#c57949"/><stop offset=".9" stop-color="#683123"/>
                <stop offset="1" stop-color="#bd7446"/>
              </linearGradient>
            </defs>
            <g fill="url(#copper)" stroke="#361d16" stroke-width="2">
              <path d="M-3 44H114Q145 44 145 76H119Q119 68 111 68H-3"/>
              <rect x="113" y="73" width="38" height="15" rx="3"/>
              <rect x="21" y="39" width="15" height="34" rx="3"/>
              <path d="M66 45V29H78V45"/>
              <rect x="53" y="36" width="38" height="40" rx="12"/>
              <rect x="42" y="15" width="60" height="14" rx="6" fill="#e55436"/>
              <circle cx="72" cy="22" r="5"/>
            </g>
            <g fill="#83f6ed">
              <path opacity=${open ? 1 : .27} d="M132 93 Q129 101 126 105 A7 7 0 1 0 138 105 Q135 101 132 93"/>
              <ellipse cx="132" cy="142" rx="16" ry="3" opacity=".5"/>
            </g>
            <ellipse cx="132" cy="142" rx=${50 - 34 * this.impact} ry=${11 - 8 * this.impact}
              fill="none" stroke="#83f6ed" stroke-width="2" opacity=${.2 + .8 * this.impact}/>
          </svg>
          <button type="button" class="valve" aria-pressed=${open}
            @click=${() => open ? this.closeValve() : this.openValve(arrival(this.own, 'audioLeakyPipe', selected?.name))}>
            ${open ? 'Close valve' : 'Open valve'}</button>
          <button type="button" ?disabled=${!open} @click=${() => this.playNote(0)}>Drip once</button>
        </div>
        <div class="controls">
          ${this.slider('audioLeakyPipe', 'Volume')}
          ${this.slider('audioLeakyPipeRate', 'Drips per minute')}
          ${this.slider('audioLeakyPipeScatter', 'Irregularity')}
          ${this.slider('audioLeakyPipePitch', 'Plink')}
          ${this.slider('audioLeakyPipeRing', 'Pipe resonance')}
          ${this.slider('audioLeakyPipeWidth', 'Stereo width')}
        </div>
      </section>
    </article>`
  }
}
customElements.define('leakypipe-studio', LeakyPipeStudio)

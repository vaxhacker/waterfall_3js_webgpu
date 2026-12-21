import { html, svg } from 'lit'
import { demos, type Settings } from '../sim/settings'
import { demoPower, demoPrograms, radial, type Demo } from '../sim/post-programs'
import { sendKey } from '../sim/zone-effects'
import { zones } from '../sim/zones'
import { materialSends } from './zone-sends'
import { PostPanel } from './post-panel'
import { examples } from './mode-samples'
import effects from './samples/demo-modes.webp'
import presets from './samples/demo-programs.webp'
import styles from './styles/scene-exe.css'

const modes = examples<Demo>(demos, effects)
const programs = examples<string>(Object.keys(demoPrograms), presets)
const badge = html`<svg width="79" height="55" viewBox="0 0 79 55" aria-hidden="true">
  <defs>
    <linearGradient id="disc" x2="0" y2="1">
      <stop stop-color="#fff6b2"/><stop offset=".32" stop-color="#ff855c"/><stop offset="1" stop-color="#ff0a96"/>
    </linearGradient>
    <clipPath id="sun"><circle cx="41" cy="26" r="25"/></clipPath>
  </defs>
  <g clip-path="url(#sun)" fill="url(#disc)">
    <rect x="9" width="63" height="49"/>
    ${[18, 22, 26, 30, 34, 38].map((y, i) => svg`<rect x="9" y=${y} width="64" height=${1 + i * .37} fill="#251349"/>`)}
  </g>
  <path d="M1 52 23 24 34 36 49 15 78 52Z" fill="#1e1455" stroke="#74efff" stroke-width="2"/>
  <path d="M1 52 30 46 23 24 16 49 30 46 34 36 48 50 49 15 68 50 59 29 48 50 30 46 23 24M8 43 28 39M40 29 57 34 73 46M33 39 48 34 60 46 78 52" fill="none" stroke="#bc6ffd"/>
</svg>`

export class SceneExe extends PostPanel {
  static override styles = [...super.styles, styles]
  protected readonly orbit = false

  private chooseEffect(e: CustomEvent<Demo>) {
    const demo = e.detail
    const s = this.settings
    const patch: Partial<Settings> = demo === 'Off'
      ? { demo, demoBypass: false } : { ...demoPower(s, true), demo }
    if (Object.entries(patch).some(([key, value]) => s[key as keyof Settings] !== value)) this.tune(patch)
  }

  protected override render() {
    const s = this.settings, live = this.source
    const dials = radial(s.demo) || s.demo === 'Off'
    const state = live.demoBypass ? 'Bypassed' : live.demo === 'Off' ? 'Off'
      : !zones.some(z => live[sendKey('demoMix', z)]) ? 'All sends dry'
      : live.demo + ' · ' + Math.round(live.demoMix * 100) + '%'
    return html`<article class="demo" aria-label="SCENE.EXE">
      <header>
        <h2>${badge}<span>SCENE.EXE</span></h2>
        ${this.program('SCENE.EXE', demoPrograms, programs)}${this.power()}
      </header>
      <div class="bench">
        ${this.screen(state)}
        <div class="controls">
          <div class="selector">
            <div class="legend">Demoscene effect ${this.pin('demo', 'Demoscene effect')}</div>
            <face-picker frames label="Demoscene effect" setting="demo" .value=${s.demo}
              hint="Select an effect immediately. Off removes it. Power keeps the chosen mode when bypassed."
              .options=${modes.options} .preview=${modes.preview} @choose=${this.chooseEffect}></face-picker>
          </div>
          <div class="mix">${this.slider('demoMix')}${this.readout('demoMix')}</div>
          ${this.group('Motion', dials ? ['demoRate', 'demoScale', 'demoFolds'] : ['demoRate', 'demoScale'])}
        </div>
      </div>
      <footer>${materialSends('demoMix', this)}</footer>
    </article>`
  }
}
customElements.define('scene-exe', SceneExe)

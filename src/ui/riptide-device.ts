import { html, svg } from 'lit'
import { riptide, riptideBend, riptideOptions, riptidePresets, riptideRoutes, type RiptideKey } from '@waterfallsim/studio/scene/riptide-design'
import { MeteredInsert } from '@waterfallsim/studio/ui/insert-status'
import { choicePath } from '@waterfallsim/studio/ui/picture-choice'
import '@waterfallsim/studio/ui/studio-meter'
import { valveBank } from '@waterfallsim/studio/ui/valve-bank'
import chassis from './styles/valve-bank.css'
import panel from './styles/studio-inserts.css'

// Draw the actual signal path. The copper lip is Drive. A clear stream
// runs underneath only when there are parallel branches.
const routes = riptideRoutes.map(({ before, after, parallel }, i) => ({
  id: String(i), label: riptideOptions.audioRipRoute[i]!,
  picture: html`<svg viewBox="0 0 112 58" aria-hidden="true" text-anchor="middle"
    font-family="monospace" font-size="15" font-weight="bold" fill="currentColor">
    <path fill="#8c6d51" opacity=".48" d="M4 22H50L54 39L47 46H22L29 36H4Z"/>
    <path fill="#a7ebe8" d="M2 15H48Q59 15 60 26T69 34H110V38H59Q50 37 50 27T42 19H2Z"/>
    <path fill="none" stroke="#cef8ff" d="M5 21H43Q48 21 48 28T51 38M61 39Q71 41 106 40M57 11Q62 14 62 20"/>
    <path fill="var(--drive)" d="M39 17L49 7L59 17L49 27Z"/>
    <text x="22" y="13">${before}</text><text x="88" y="31">${after}</text>
    ${parallel ? svg`<path fill="none" stroke="var(--clean)" stroke-width="2" d="M3 18V50H43M69 50H108V36"/>
      <text x="56" y="55" fill="var(--clean)">${parallel}</text>` : null}
  </svg>`,
}))

const filters = [
  'M2 9H32', 'M2 5H17Q24 5 31 16', 'M2 16Q9 16 13 6T21 6Q25 16 32 16',
  'M3 16Q10 5 17 5H32', 'M2 4H10C15 4 15 16 17 16S19 4 24 4H32',
].map((line, i) => ({ id: String(i), label: riptideOptions.audioRipAMode[i]!, picture: choicePath(line) }))

// Straight through, tape reels, triode, transformer and a diode pair.
const circuits = [
  'M1 9H33M27 4L33 9L27 14',
  'M14 8a6 6 0 1 0 0 .1M32 8a6 6 0 1 0 0 .1M8 8h.1M26 8h.1M8 14H26',
  'M11 16Q5 11 10 2H24Q29 11 23 16ZM13 5H21M12 9H14M16 9H18M20 9H22M14 13H20',
  'M2 2H10C14 2 14 7 10 7C14 7 14 11 10 11C14 11 14 16 10 16H2M16 2V16M19 2V16M33 2H25C21 2 21 7 25 7C21 7 21 11 25 11C21 11 21 16 25 16H33',
  'M2 9H8M8 3V15L16 9ZM16 3V15M18 3V15M26 3V15L18 9ZM26 9H32',
].map((line, i) => ({ id: String(i), label: riptideOptions.audioRipCircuit[i]!, picture: choicePath(line) }))

// Evaluate the same transfer functions as DSP. Rebuild the six plots
// only when the live contour changes, even under unrelated automation.
function curveChoices(shape: number) {
  return riptideOptions.audioRipCurve.map((name, i) => {
    const path = Array.from({ length: 49 }, (_, j) => {
      const y = riptideBend(i, (j - 24) / 10, shape / 100)
      return (j ? 'L' : 'M') + (j + 1) + ' ' + (14 - y * 12).toFixed(2)
    }).join('')
    return {
      id: String(i), name, label: ['Tanh', 'Atan', 'Hard', 'Cross', 'Bias', 'Blend'][i]!,
      picture: choicePath(path, '0 0 50 28'),
    }
  })
}

class RiptideDevice extends MeteredInsert<RiptideKey> {
  static override styles = [...super.styles, chassis, panel]
  protected readonly design = riptide
  protected get powerKey() { return 'audioRipBypass' as const }
  protected get unit() { return this.audio?.studioEffect?.(this.track, 'RIPTIDE') }
  protected override get mix() { return this.settings[this.keys.audioRipMix] }

  private shape = -1
  private curves: ReturnType<typeof curveChoices> = []

  private branch(id: 'A' | 'B' | 'C') {
    const ports = this.keys
    const route = riptideRoutes[Math.round(this.settings[ports.audioRipRoute])]!
    const field = `audioRip${id}Mode` as const
    const mode = Math.round(this.settings[ports[field]])
    const side = route.parallel.includes(id)
    return html`<section class="section" ?data-off=${!mode} ?data-clean=${side}>
      <h3>${id} · ${side ? 'Parallel' : route.before.includes(id) ? 'Pre' : 'Post'}</h3>
      ${this.pictureMenu(field, filters)}
      <div class="dials">
        ${this.knob(`audioRip${id}Hz`, 'Cutoff')}
        ${this.knob(`audioRip${id}Width`, mode === 2 || mode === 4 ? 'Width' : 'Resonance')}
        ${this.knob(`audioRip${id}Level`, 'Level')}
      </div>
    </section>`
  }

  private outputSwitch(key: 'audioRipLimiter' | 'audioRipMakeup') {
    const state = this.writtenDials[this.keys[key]] >= .5 ? 1 : 0
    return this.latch(key, { caption: riptide.controls[key][0] + ' · ' + riptideOptions[key][state] })
  }

  protected override render() {
    const k = this.keys, s = this.settings
    const route = Math.round(s[k.audioRipRoute])
    if (this.shape !== s[k.audioRipShape]) {
      this.shape = s[k.audioRipShape]
      this.curves = curveChoices(this.shape)
    }
    const stock = Math.round(s[k.audioRipCircuit]) === 1
    return html`<section class="chassis rip">
      ${this.strip('RIPTIDE', riptidePresets)}
      <div class="screen">
        <div class="display">
          <div class="algorithm">
            ${routes[route]!.picture}
            <div><strong>Waterfall · Riptide</strong>
              <div class="readout">${riptideOptions.audioRipRoute[route]}</div>
              <small><b>◆</b> Drive · Lower stream stays clean</small>
            </div>
          </div>
          <studio-meter effect="RIPTIDE" .active=${this.active} .status=${this.status} .sample=${this.sample}></studio-meter>
        </div>
      </div>
      <div class="drive">
        <div class="dials four">${this.knobs('audioRipFlatten', 'audioRipPreamp', 'audioRipThreshold', 'audioRipShape')}</div>
        <div class="menus">
          ${this.pictureMenu('audioRipRoute', routes)}
          ${this.pictureMenu('audioRipCurve', this.curves)}
        </div>
      </div>
      <div class="filters">${this.branch('A')}${this.branch('B')}${this.branch('C')}</div>
      <section class="section">
        <h3>Drive circuit <small>${stock ? 'Studio 15 · magnetic stock' : 'Stock and bias apply to Studio 15'}</small></h3>
        <div class="dials four">
          ${this.pictureMenu('audioRipCircuit', circuits)}
          ${this.indexed(k.audioRipStock, 'Stock')}
          ${this.knob('audioRipBias')}${this.knob('audioRipFlux')}
        </div>
      </section>
      ${valveBank([{ label: 'DRIVE', model: s[k.audioRipValve], drive: s[k.audioRipGrid] }],
        s[k.audioRipCathode], s[k.audioRipSag], this.valveReader,
        this.indexed(k.audioRipValve, 'Valve'), ...this.knobs('audioRipGrid', 'audioRipCathode', 'audioRipSag'))}
      <div class="dials five">
        ${this.knobs('audioRipMix', 'audioRipTrim')}
        ${this.knob('audioRipCeiling')}
        ${this.outputSwitch('audioRipLimiter')}${this.outputSwitch('audioRipMakeup')}
      </div>
    </section>`
  }
}
customElements.define('riptide-device', RiptideDevice)

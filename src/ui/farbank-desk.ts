import { css, html, LitElement, nothing, svg, type TemplateResult } from 'lit'
import { mistfallDials } from '@waterfallsim/studio/scene/mistfall'
import { farbankStyle } from '@waterfallsim/studio/ui/farbank-style'

const defaults = mistfallDials.defaults
export type Mist = typeof defaults
type Key = keyof Mist
type Tab = 'Path' | 'Mist' | 'Drift' | 'Banks'
type Part = 'source' | 'landing' | 'outflow'
type Bank = Mist & { flow: number, wind: number, riverEnabled?: boolean, region?: string, worksEnabled?: boolean, fallDirection?: number }

const pages: Record<Tab, readonly Key[]> = {
  Path: ['mistfallSource', 'mistfallAim', 'mistfallThrow'],
  Mist: ['mistfall', 'mistfallSpeed', 'mistfallWidth', 'mistfallCurl'],
  Drift: ['mistfallHeading', 'mistfallSpread'],
  Banks: ['mistfallBankLeft', 'mistfallBankRight', 'mistfallBankWidth', 'mistfallBankHeight'],
}
const labels: Record<Key, string> = {
  mistfallSource: 'Source', mistfallAim: 'Landing', mistfallThrow: 'Throw',
  mistfall: 'Density', mistfallSpeed: 'Speed', mistfallWidth: 'Width', mistfallCurl: 'Turbulence',
  mistfallBankLeft: 'Left bank', mistfallBankRight: 'Right bank',
  mistfallBankWidth: 'Spread', mistfallBankHeight: 'Height',
  mistfallDirected: 'Directed', mistfallHeading: 'Heading', mistfallSpread: 'Reach',
}
const tabs = Object.keys(pages) as Tab[]
const keys = (Object.keys(defaults) as Key[]).filter(k => !pages.Banks.includes(k))
const curtain = Object.fromEntries(keys.map(k => [k, defaults[k]])) as Partial<Mist>
const recipe = (name: string, patch: Partial<Mist>) => ({
  name, values: { ...curtain, mistfall: 1.25, ...patch },
})
export const farbankStories = [
  recipe('Nightfall', { mistfall: 1.55, mistfallSpeed: .62, mistfallWidth: 1.22, mistfallSpread: 5.7, mistfallCurl: 1.45 }),
  recipe('Straight drop', { mistfallDirected: 1, mistfallWidth: .65 }),
  recipe('Windblown', { mistfallDirected: 1, mistfallAim: 2.6, mistfallSpeed: 1.3, mistfallHeading: 40 }),
  recipe('Cliff hugger', { mistfallDirected: 1, mistfallThrow: .55, mistfallWidth: .8, mistfallSpread: 1.2 }),
  recipe('Rolling fog', { mistfall: 1.65, mistfallSpeed: .5, mistfallSpread: 6, mistfallCurl: 1.8, mistfallHeading: -32 }),
  recipe('Wide curtain', { mistfallWidth: 2, mistfall: 1, mistfallSpeed: .86, mistfallSpread: 4 }),
]

/** Estimate for the diagram at the reference waterline. The volume uses the local water level. */
export function naturalDrift(s: Bank) {
  const flight = 6.64 / s.mistfallSpeed
  return Math.max(-4, Math.min(4, .35 * s.wind * (flight - Math.log1p(1.2 * flight) / 1.2)))
}
const limit = (key: Key, value: number) => {
  const [, lo, hi, step] = mistfallDials.controls[key]
  return +Math.max(lo, Math.min(hi, Math.round(value / step) * step)).toFixed(3)
}

export class FarbankDesk extends LitElement {
  static override styles = [farbankStyle, css`
    .chart svg { display:block;width:100%;touch-action:none;cursor:crosshair;background:#10292e }
    .chart text { font:700 9px system-ui;letter-spacing:1px;fill:#f7e1af;pointer-events:none }
    .chart circle { cursor:grab }
    .chart svg:active { cursor:grabbing }
    .chart .minor { fill:none;stroke:#7aa8a0;opacity:.33 }
    .chart .line { fill:none;stroke:#e6edc4;stroke-width:1.8;stroke-dasharray:4 3 }
    .page flow-slider { display:block;--aqua:#ffb166;--ui-text:#f9ebc7;--ui-muted:#dae0d6;color:#f9ebc7;background:#122b30;padding:4px 8px }
  `]
  static override properties = {
    settings: { attribute: false }, live: { attribute: false }, page: { state: true },
    level: { attribute: false }, undo: { attribute: false }, scene: { attribute: false },
  }
  declare settings: Bank
  declare live?: Bank
  declare scene?: object
  declare level?: (key: Key, name: string) => TemplateResult
  declare undo?: () => void
  declare page: Tab
  private drag: { id: number, part: Part, scene: object | undefined } | undefined
  private held = 1.35
  constructor() {
    super()
    this.page = 'Path'
  }

  openSetting(key: string) {
    if (key === 'mistfallDirected') this.page = 'Path'
    for (const tab of tabs) if (pages[tab].some(k => k === key)) this.page = tab
  }
  private edit(patch: Partial<Mist>, gesture = false) {
    this.dispatchEvent(new CustomEvent('farbank-edit', {
      detail: { patch, gesture }, bubbles: true, composed: true,
    }))
  }
  private direct(patch: Partial<Mist>, moving = false) {
    const s = this.settings
    this.edit({ mistfallDirected: 1, ...(!s.mistfallDirected ? { mistfallAim: limit('mistfallAim', naturalDrift(this.live ?? s)) } : {}),
      ...(!s.mistfall ? { mistfall: 1.35 } : {}), ...patch }, moving)
  }

  private chart() {
    const s = this.live ?? this.settings
    const drift = s.mistfallDirected >= .5 ? s.mistfallAim : naturalDrift(s)
    const source = 154 + s.mistfallSource * 51
    const x = source + drift * 16, y = 48 + (s.mistfallThrow - .5) * 14
    const heading = s.mistfallHeading * Math.PI / 180
    const distance = 19 + 4 * s.mistfallSpread
    const end = x + Math.sin(heading) * distance, bottom = y + Math.cos(heading) * distance
    const point = (px: number, py: number, part: Part) => svg`
      <circle cx=${px} cy=${py} r="6" fill=${part === 'landing' ? '#ff7d42' : '#ffe19a'} stroke="#0a1c1f" stroke-width="2"/>
      <circle data-part=${part} cx=${px} cy=${py} r="14" fill="transparent"/>`
    const steer = (e: PointerEvent) => {
      const surface = e.currentTarget as SVGSVGElement
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(surface.getScreenCTM()!.inverse())
      if (e.type === 'pointerdown') {
        if (!e.isPrimary || e.button !== 0) return
        const part = (e.target as SVGElement).dataset.part as Part | undefined
        this.drag = { id: e.pointerId, part: part ?? (p.y < 32 ? 'source' : p.y > 95 ? 'outflow' : 'landing'), scene: this.scene }
        surface.setPointerCapture(e.pointerId)
      }
      if (!this.drag || this.drag.id !== e.pointerId || this.drag.scene !== this.scene || !surface.hasPointerCapture(e.pointerId)) return
      const moving = e.type === 'pointermove'
      if (this.drag.part === 'source') this.edit({ mistfallSource: limit('mistfallSource', (p.x - 154) / 51) }, moving)
      else if (this.drag.part === 'landing') this.direct({
        mistfallAim: limit('mistfallAim', (p.x - source) / 16),
        mistfallThrow: limit('mistfallThrow', .5 + (p.y - 48) / 14),
      }, moving)
      else this.edit({ mistfallHeading: limit('mistfallHeading', Math.atan2(p.x - x, p.y - y) * 180 / Math.PI),
        mistfallSpread: limit('mistfallSpread', (Math.hypot(p.x - x, p.y - y) - 19) / 4) }, moving)
    }
    return html`<div class="chart">
      <svg viewBox="0 0 308 136" role="img" aria-label="Plan of source, landing and pool drift. Use sliders for precise positioning."
        @pointerdown=${steer} @pointermove=${steer} @lostpointercapture=${() => { this.drag = undefined }}>
        <path class="minor" d="M0 31H308M0 44H308M0 57H308M0 70H308M0 83H308M0 96H308M0 109H308M0 122H308M42 25V136M98 25V136M154 25V136M210 25V136M266 25V136"/>
        <path d="M0 0H308V18L270 24 246 18 207 23H104L63 18 35 24 0 19Z" fill="#965636"/>
        <path d=${`M${source} 22 Q${source} 40 ${x} ${y} L${end} ${bottom}`} fill="none" stroke="#85c7bb" stroke-opacity=".27" stroke-width=${s.mistfallWidth*17} stroke-linecap="round"/>
        <path d=${`M${source} 22 Q${source} 40 ${x} ${y} L${end} ${bottom}`} class="line"/>
        <ellipse cx=${x} cy=${y} rx="16" ry="7" stroke="#e89768" fill="none"/>
        <text x="8" y="14">LIP</text><text x="300" y="14" text-anchor="end">${s.mistfallDirected >= .5 ? 'HOLD' : 'WIND'} ${drift > 0 ? '+' : ''}${drift.toFixed(1)} M</text>
        <text x=${x > 154 ? 9 : 299} y="129" text-anchor=${x > 154 ? 'start' : 'end'}>POOL</text>
        ${point(source,22,'source')}${point(end,bottom,'outflow')}${point(x,y,'landing')}
      </svg></div>`
  }

  private shores(s: Bank) {
    const spread = s.mistfallBankWidth * 37
    const height = s.mistfallBankHeight * 30
    const cloud = (density: number, right: boolean) => svg`
      <g transform=${right ? 'translate(308 0) scale(-1 1)' : ''}>
        <g transform=${`translate(55 92) scale(${spread / 100} ${height / 100})`} opacity=${Math.min(1, density)}>
          <path fill="#68aeaa" d="M-26 0 V-54 Q-10 -125 13 -88 Q44 -116 45 -65 Q55 -80 61 -51 Q71 -76 78 -26 Q99 -36 104 0Z"/>
          <path fill="#f9edd0" opacity=${.36 + .26 * density} d="M-18 0V-47 Q4 -89 21 -47 Q32 -76 41 -45 Q61 -54 65 -16 Q73 -31 82 0Z"/>
        </g>
        <path d="M0 30L24 46L35 65L48 63L66 102H0Z" fill="#97522f"/>
        <path d="M0 30L24 46L35 65L48 63L66 102" fill="none" stroke="#f0bd7f"/>
      </g>`
    return html`<div class="chart">
      <svg viewBox="0 0 308 110" style="touch-action:auto;cursor:default" role="img"
        aria-label=${`Bank profile. Left ${s.mistfallBankLeft}×, right ${s.mistfallBankRight}×, height ${s.mistfallBankHeight} metres.`}>
        <path class="minor" d="M0 29H308M0 44H308M0 59H308M0 74H308M38 20V98M96 20V98M154 20V98M212 20V98M270 20V98"/>
        ${cloud(s.mistfallBankLeft, false)}${cloud(s.mistfallBankRight, true)}
        <path fill="#256269" d="M54 92H254L247 110H61Z"/>
        <path class="line" d="M54 92H254"/>
        <text x="9" y="14">LEFT</text><text x="299" y="14" text-anchor="end">RIGHT</text>
        <text x="154" y="14" text-anchor="middle">${s.mistfallBankHeight.toFixed(2)} M HIGH</text>
      </svg></div>`
  }

  private dial(key: Key) {
    const s = this.settings, value = s[key], label = labels[key]
    if (this.level) return this.level(key, label)
    const [, min, max, step, unit] = mistfallDials.controls[key]
    const change = (e: Event) => {
      const slider = e.target as HTMLInputElement
      const patch = { [key]: slider.valueAsNumber }
      if (key === 'mistfallAim') this.direct(patch, slider.matches(':active'))
      else this.edit(patch, slider.matches(':active'))
    }
    return html`<label class="dial"><span>${label}</span>
      <input type="range" aria-label=${label} min=${min} max=${max} step=${step} .value=${String(value)}
        data-setting=${key} @input=${change}>
      <output>${value.toFixed(step < .1 ? 2 : step < 1 ? 1 : 0)}${unit}</output></label>`
  }

  protected override render() {
    const s = this.settings
    if (!s) return nothing
    const live = this.live ?? s, directed = s.mistfallDirected >= .5
    const wind = live.wind
    const left = s.mistfallBankLeft, right = s.mistfallBankRight
    const banks = this.page === 'Banks'
    const layers = left || right ? (s.mistfall ? 'Fall + banks' : 'Banks only') : s.mistfall ? 'Mist on' : 'Mist off'
    const river = live.riverEnabled && live.region !== 'Basalt gorge'
    const gate = live.worksEnabled && (live.fallDirection ?? 1) > 0
    const supply = gate ? 'Gate supply' : live.flow > 0 ? 'Water flowing' : 'Water off'
    return html`<div class="book">
      <header class="cover"><div class="issue"><span>WaterfallSim</span><span>No. 06 · 35¢</span></div>
        <h1>Farbank</h1><p class="tagline">A tale of falling mist</p></header>
      <div class="controls">
        <div class="supply"><span>${layers} · ${supply}</span>
          <span>Wind ${wind < 0 ? '←' : wind > 0 ? '→' : '·'} ${Math.abs(wind).toFixed(1)} m/s</span></div>
        <div class="shelf">${farbankStories.map(({ name, values }) => html`
          <button class="story" aria-pressed=${keys.every(k => s[k] === values[k])} @click=${() => this.edit({ ...values })}>${name}</button>`)}</div>
        <nav class="tabs" aria-label="Farbank controls">${tabs.map(tab => html`
          <button aria-pressed=${tab === this.page} @click=${() => { this.page = tab }}>${tab}</button>`)}</nav>
        <section class="page">
          ${this.page === 'Path' ? html`
            <div class="direction">
              <div class="mode" data-setting="mistfallDirected" role="group" aria-label="Directed mistfall">
                <button aria-pressed=${!directed} @click=${() => this.edit({ mistfallDirected: 0 })}>Natural</button>
                <button aria-pressed=${directed} @click=${() => this.direct({})}>Directed</button>
              </div>
              ${this.level?.('mistfallDirected', 'Directed mistfall')}
            </div>` : nothing}
          ${this.page === 'Path' || this.page === 'Drift' ? this.chart() : nothing}
          ${banks ? html`
            ${this.shores(live)}
            <div class="aim">
              <button aria-pressed=${!!left && !right} @click=${() => this.edit({ mistfallBankLeft: left || 1, mistfallBankRight: 0 })}>Left only</button>
              <button aria-pressed=${!!left && !!right} @click=${() => this.edit({ mistfallBankLeft: left || 1, mistfallBankRight: right || 1 })}>Both banks</button>
              <button aria-pressed=${!!right && !left} @click=${() => this.edit({ mistfallBankLeft: 0, mistfallBankRight: right || 1 })}>Right only</button>
            </div>` : nothing}
          ${this.page === 'Path' ? html`<div class="aim">${['← Left','Straight','Right →'].map((name, i) => html`
            <button @click=${() => this.direct({ mistfallAim: (i - 1) * 2 })}>${name}</button>`)}</div>` : nothing}
          ${pages[this.page].map(key => this.dial(key))}
          <p class="hint">${banks ? (river ? 'Mist follows the upstream bends to the lip.' : 'With no upstream channel, mist follows the pool shores.') :
            !s.mistfall ? 'Choose a cover preset or turn on the mist.' :
            this.page === 'Mist' ? 'Width spreads the curtain around its source.' :
            this.page === 'Drift' ? 'Drag the tail to aim the low fog across the pool.' :
            directed ? 'Drag the orange landing. Speed leaves the target fixed.' : 'Wind bends the fall. Aim to hold a landing.'}</p>
        </section>
        <footer class="actions">
          ${this.undo ? html`<button @click=${this.undo}>Undo</button>` : nothing}
          ${banks ? html`
            <button @click=${() => this.edit({ mistfallBankWidth: defaults.mistfallBankWidth, mistfallBankHeight: defaults.mistfallBankHeight,
              mistfallBankLeft: 1, mistfallBankRight: 1 })}>Reset banks</button>
            <button @click=${() => this.edit({ mistfallBankLeft: 0, mistfallBankRight: 0 })}>Clear banks</button>` : html`
          <button @click=${() => this.edit({ ...curtain, mistfall: 1.35 })}>Reset mist</button>
          <button @click=${() => {
            if (s.mistfall) this.held = s.mistfall
            this.edit({ mistfall: s.mistfall ? 0 : this.held })
          }}>${s.mistfall ? 'Turn off' : 'Turn on'}</button>`}
        </footer>
      </div></div>`
  }
}
customElements.define('farbank-desk', FarbankDesk)

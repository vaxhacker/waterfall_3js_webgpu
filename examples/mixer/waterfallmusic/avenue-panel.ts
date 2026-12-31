import { css, html, LitElement, nothing } from 'lit'
import { rangeInput, toggleButton } from '@waterfallsim/sdk/controls'
import {
  avenueDefaults,
  avenueDials,
  avenueEdit,
  monitors,
  orders,
  stages,
  type AvenuePatch,
  type Stage,
} from '@waterfallsim/studio/scene/avenue'
import { AvenueStudio } from '@waterfallsim/studio/ui/avenue'
import { avenueKnob } from '@waterfallsim/studio/ui/avenue-panel'
import { peakDb } from '@waterfallsim/studio/ui/visible-meter'
import { waterfallMark } from '@waterfallsim/studio/ui/waterfall-mark'
import { choiceMenu } from '@waterfallmusic/sdk/choice'
import '@waterfallmusic/sdk/dropdown'
import type { TrackDevice } from '@waterfallmusic/sdk/track-devices'

const orderNames = orders.map(order => order.map(i => stages[i]).join(' · '))
const same = (a: AvenuePatch, b: AvenuePatch) => Object.keys(a).every(k => a[k] === b[k])

/** The strip supplies its own title, switch, programs and output. Use the
 * Studio console's knobs and faceplate, with a bank selector on each stage. */
export class MusicAvenue extends LitElement {
  static override properties = {
    device: { attribute: false },
    owner: { attribute: false },
    levels: { attribute: false },
  }
  static override styles = [
    AvenueStudio.styles,
    css`
    /* A width of its own puts it on the next line of a phone, where it can be read. */
    .tools music-dropdown { flex: 2 1 200px }
    music-dropdown {
      background: #243642; border: 1px solid #607583; border-radius: 3px; padding: 5px 8px;
      box-shadow: inset 0 1px #fff1, 0 1px 2px #0007; max-width: 100%; min-width: 0; --drop-focus: var(--gold);
      color: inherit; font: inherit; cursor: pointer
    }
    music-dropdown:hover { background: #d3eef0; color: #142833 }
    .tools music-dropdown { min-height: 28px }
    .module header, .keyrow { flex-wrap: wrap; gap: 3px }
    .module header { justify-content: space-around }
    header strong { font-size: 13px }
    .keyrow > * { flex: auto; padding: 5px 2px }
    /* In this narrow font Chrome draws a native select 2px lower than its text needs elsewhere. */
    .keyrow music-dropdown { padding-block: 4px }
    .tone-row > div { display: grid; gap: 3px }
    .tone-row button { padding: 3px 2px; width: 100% }
    .bank { grid-template-columns: repeat(2,minmax(0,1fr)); align-items: center }
    .tone-bank, .filter-bank { grid-template-columns: minmax(0,1fr) }
    .bank .keyrow, .bank .gr { grid-column: 1 / -1 }
    .gr { font: 600 11px monospace; color: var(--aqua) }
    @container (width < 500px) {
      .filter-bank { grid-template-columns: repeat(2,minmax(0,1fr)) }
    }
  `,
  ]
  declare device?: TrackDevice
  declare owner?: object
  declare levels?: Float32Array
  private right = new Set<Stage>()
  private detector = false
  private patch = avenueDefaults()
  private visit: object | undefined
  private back: AvenuePatch[] = []
  private next: AvenuePatch[] = []
  private dragging = false
  private grouped = false

  // Preset changes arrive through the titlebar. Keep them in the same undo
  // history as knob edits, but leave the switch and later strip edits alone.
  protected override willUpdate() {
    if (!this.device?.settings) return
    const patch = this.device.settings.read() as AvenuePatch
    if (this.visit !== this.owner) {
      this.visit = this.owner
      this.back = []
      this.next = []
    } else if (!same(this.patch, patch)) this.remember()
    this.patch = patch
  }
  private remember() {
    if (!this.grouped) {
      this.back.push(this.patch)
      if (this.back.length > 80) this.back.shift()
    }
    this.grouped = this.dragging
    this.next = []
  }
  private write(patch: AvenuePatch) {
    this.device?.settings?.write(patch)
    this.patch = patch
    this.requestUpdate()
  }
  private undo(from: AvenuePatch[], to: AvenuePatch[]) {
    const patch = from.pop()
    if (!patch) return
    to.push(this.patch)
    this.write(patch)
  }
  private readonly change = (key: string, value: number, group = '') => {
    if (!this.device || !Number.isFinite(value)) return
    const p = avenueEdit(this.patch, key, value, !!this.patch[group + 'Link'])
    if (same(this.patch, p)) return
    this.remember()
    this.write(p)
  }
  private readonly end = () => {
    this.dragging = false
    this.grouped = false
  }
  private button(key: string, text: string, group = '') {
    const pressed = !!this.patch[key]
    const side = /^[LR][a-z]/.test(key) && !key.startsWith('Limiter') ? key[0] + ' ' : ''
    return toggleButton({ text, label: side + avenueDials[key]!.label, pressed }, () =>
      this.change(key, Number(!pressed), group),
    )
  }
  private module(stage: Stage) {
    const p = this.patch
    const side = this.right.has(stage) ? 'R' : 'L'
    const mode = p[stage + 'Mode']!
    const knob = (key: string, label: string, color?: string) =>
      avenueKnob(p, this.change, side + key, stage, label, color)
    const button = (key: string, text: string) => this.button(side + key, text, stage)
    const bank = () => {
      if (stage === 'Input')
        return html`
        ${knob('trim', 'Input', 'silver')}${knob('tape', 'Tape EQ', 'red')}
        <div class="keyrow">${this.button(side + 'pole', 'Polarity')}${this.button('swap', 'Swap')}</div>
        ${avenueKnob(p, this.change, 'balance', '', 'Balance')}
        ${avenueKnob(p, this.change, 'phase', '', 'Phase', 'red')}`
      if (stage === 'Tone')
        return [3, 2, 1, 0].map(
          i => html`<div class="tone-row">
        <div>${button('on' + i, String(i + 1))}${button('solo' + i, 'S')}</div>
        ${knob('hz' + i, 'Freq', 'silver')}${knob('gain' + i, 'Gain')}${knob('shape' + i, 'Shape', 'silver')}
      </div>`,
        )
      if (stage === 'Filter')
        return html`${knob('lowPass', 'Low pass')}${knob('presence', 'Presence', 'silver')}
        ${knob('lift', 'Gain')}${knob('highPass', 'High pass')}`
      const reduction = this.levels?.[side === 'L' ? 5 : 6]
      return html`<div class="keyrow">${toggleButton({ text: 'Sidechain', pressed: this.detector }, () => {
        this.detector = !this.detector
        this.requestUpdate()
      })}</div>
      ${
        this.detector
          ? html`
        <div class="keyrow">${button('sc', 'Filters')}${button('listen', 'Listen')}</div>
        <div class="keyrow">${button('hpOn', 'HP')}${button('bellOn', 'Bell')}${button('lpOn', 'LP')}</div>
        ${knob('hp', 'High pass')}${knob('lp', 'Low pass')}${knob('bell', 'Centre')}${knob('boost', 'Gain')}`
          : html`${avenueKnob(p, this.change, 'style', '', 'Type', 'red')}${knob('recovery', 'Recovery')}
          ${knob('make', 'Make up')}${knob('ratio', 'Ratio')}${button('sc', 'SC filters')}${knob('mix', 'Mix', 'blue')}`
      }
      <output class="gr">GR ${reduction === undefined ? '—' : reduction.toFixed(1) + ' dB'}</output>`
    }
    return html`<section class="module ${stage}" aria-label=${stage + ' module'}>
      <header><strong>${stage}</strong>${this.button(stage + 'On', '⏻')}</header>
      <div class="keyrow">${choiceMenu(html, { label: stage + ' mode', choices: ['Stereo', 'Dual', 'M/S'] }, mode, i => this.change(stage + 'Mode', i))}</div>
      <div class="keyrow">${(mode === 2 ? ['Mid', 'Side'] : ['L', 'R']).map((text, i) =>
        toggleButton(
          {
            text,
            label: stage + ' ' + text,
            pressed: this.right.has(stage) === !!i,
          },
          () => {
            this.right[i ? 'add' : 'delete'](stage)
            this.requestUpdate()
          },
        ),
      )}${this.button(stage + 'Link', 'Link')}</div>
      <div class="bank ${stage.toLowerCase()}-bank">${bank()}</div>
      <footer><i class="screw"></i><span>WA ${11 + stages.indexOf(stage)}</span><i class="screw"></i></footer>
    </section>`
  }
  private output() {
    const p = this.patch
    return html`<section class="module Output" aria-label="Output module">
      <div class="brand"><i class="screw"></i><div>${waterfallMark}<strong>Avenue</strong></div><i class="screw"></i></div>
      ${avenueKnob(p, this.change, 'spread', '', 'Spreader', 'red')}
      <div class="monitors">${monitors.map((text, i) => toggleButton({ text, pressed: p.monitor === i }, () => this.change('monitor', i)))}</div>
      ${this.button('outLink', 'Link faders')}
      <div class="faders">${['L', 'R'].map(side => {
        const key = side + 'fader'
        return html`<label>${side}${rangeInput({
          ...avenueDials[key]!,
          label: side + ' output',
          tip: 'Output level in dB',
          value: p[key]!,
          change: value => this.change(key, value, 'out'),
        })}<output>${p[key]!.toFixed(1)}</output></label>`
      })}
        <div class="ruler">${[12, 6, 0, -6, -12, -18, -24].map(x => html`<span>${x}</span>`)}</div>
        ${[10, 11].map(i => {
          const v = this.levels?.[i]
          const db = peakDb(v)
          return html`<div class="peak"><b>${i === 10 ? 'L' : 'R'}</b><i style=${'--peak:' + ((60 + db) / 66) * 100 + '%'}></i><span>${v ? db.toFixed(1) : '—'}</span></div>`
        })}
      </div>
    </section>`
  }
  protected override render() {
    const p = this.patch
    return html`<article @pointerdown=${(e: PointerEvent) => {
      this.dragging = !!(e.target as Element).closest('.rotor,input[type=range]')
      this.grouped = false
    }} @pointerup=${this.end} @pointercancel=${this.end} @lostpointercapture=${this.end}>
      <div class="tools">
        ${
          this.device
            ? html`<button ?disabled=${!this.back.length} @click=${() => this.undo(this.back, this.next)}>Undo</button>
          <button ?disabled=${!this.next.length} @click=${() => this.undo(this.next, this.back)}>Redo</button>`
            : nothing
        }
        ${this.button('quality', p.quality ? 'Full' : 'Live')}${this.button('mono', p.mono ? 'Mono' : 'Stereo')}
        ${choiceMenu(html, { label: 'Module order', choices: orderNames }, p.order!, i => this.change('order', i))}
      </div>
      <main>${[0, ...orders[p.order!]!].map(i => this.module(stages[i]!))}${this.output()}</main>
    </article>`
  }
}

customElements.define('music-avenue', MusicAvenue)

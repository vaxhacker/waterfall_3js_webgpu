import { amplitudeDb } from '@waterfallsim/sdk/audio/decibels'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, type PropertyValues } from 'lit'
import {
  octaveCentres, octaveLabels, octaveName, octaveSource, octaveWeight, type OctaveOptions,
} from '@waterfallsim/studio/audio/third-octave'
import { audioModule } from '@waterfallsim/sdk/audio/module'
import type { EQScope } from '@waterfallsim/sdk/audio/eq/bands'
import { zoomSteps } from '@waterfallsim/studio/ui/eq-plot'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import style from './styles/third-octave.css'

const install = audioModule(octaveSource)
const sampleOffset = 2 * octaveCentres.length
const preferences = 'cascade.eq.third-octave.v1'
const choices = {
  Filters: ['Selective · 6th', 'Responsive · 2nd'],
  Mode: ['RMS', 'Peak'],
  Speed: ['250 ms', '50 ms', '1 s', 'Split · 50 ms', 'Split · 125 ms'],
  Hold: ['5 s', '1 s', 'Infinite', 'Off'],
  Weight: ['Flat', 'A', 'C'],
  Gain: ['0 dB', '+6 dB', '+12 dB', '+18 dB', '+24 dB', '−6 dB', '−12 dB'],
  Width: ['Wide', 'Narrow'],
  Style: ['Glacier', 'Copper', 'Reed', 'Lilac'],
}
type Setting = keyof typeof choices
type Preferences = Record<Setting, number>
const keys = Object.keys(choices) as Setting[]
// Each editor can switch traces without keeping the worklet or DOM alive.
// Forget its unsaved choices when the editor itself goes away.
const sessions = new WeakMap<Node, Preferences>()
function recall() {
  const prefs: Preferences = { Filters: 0, Mode: 0, Speed: 0, Hold: 0, Weight: 0, Gain: 0, Width: 0, Style: 0 }
  let zoomDb = 0
  try {
    const stored = JSON.parse(localStorage.getItem(preferences) ?? '{}')
    if (zoomSteps.includes(stored?.zoomDb)) zoomDb = stored.zoomDb
    for (const key of keys) {
      if (key === 'Gain') continue
      const value = stored?.[key]
      if (Number.isInteger(value) && value >= 0 && value < choices[key].length) prefs[key] = value
    }
  } catch { /* Storage is optional in the standalone edition. */ }
  return { prefs, zoomDb }
}

export function readEQZoom() {
  return recall().zoomDb
}

function options(p: Preferences): OctaveOptions {
  return {
    selective: p.Filters === 0, peak: p.Mode === 1,
    seconds: [.25, .05, 1, .05, .125][p.Speed]!, split: p.Speed >= 3,
    hold: [5, 1, -1, 0][p.Hold]!,
  }
}

class ThirdOctave extends LitElement {
  static override properties = {
    scope: { attribute: false }, pre: { type: Boolean }, frozen: { type: Boolean }, zoomDb: { type: Number },
  }
  static override styles = style
  declare scope?: EQScope
  declare pre?: boolean
  declare frozen?: boolean
  declare zoomDb?: number
  private prefs = recall().prefs
  private message = ''
  private failed = false
  private band = 17
  private tap: ReturnType<EQScope['tap']> | undefined
  private node: AudioWorkletNode | undefined
  private pending = false
  private discard = false
  private bars: HTMLElement[] = []
  private meters: HTMLButtonElement[] = []
  private readonly peaks = new Float32Array(2)
  private readonly levels = new Float32Array(sampleOffset + 2)
  private offsets = this.weights()

  constructor() {
    super()
    new VisibleMeter(this, 40, () => !!this.scope && !this.frozen && !this.failed,
      () => this.tick(), () => this.stop())
  }
  override connectedCallback() {
    const owner = this.getRootNode()
    if (owner instanceof ShadowRoot) {
      this.prefs = sessions.get(owner) ?? this.prefs
      sessions.set(owner, this.prefs)
      this.offsets = this.weights()
    }
    super.connectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('scope') || changed.has('pre')) {
      this.stop()
      this.failed = false
      this.levels.fill(0)
      this.peaks.fill(0)
    }
  }
  protected override updated() {
    if (!this.bars.length) {
      this.bars = Array.from(this.renderRoot.querySelectorAll<HTMLElement>('.bar'))
      this.meters = Array.from(this.renderRoot.querySelectorAll<HTMLButtonElement>('.peak'))
    }
    this.paint()
  }
  private stop() {
    if (this.node) {
      this.node.port.onmessage = null
      this.node.onprocessorerror = null
      this.node.port.postMessage('close')
      this.node.port.close()
      this.node.disconnect()
      this.node = undefined
    }
    this.tap?.close()
    this.tap = undefined
    this.pending = this.discard = false
  }
  private tick() {
    if (this.node) {
      if (!this.pending) {
        this.pending = true
        this.node.port.postMessage('read')
      }
      return
    }
    if (!this.scope || this.tap || this.failed || this.frozen) return
    if (!this.scope.tap) {
      this.failed = true
      this.requestUpdate()
      return
    }
    const tap = this.scope.tap(!!this.pre)
    this.tap = tap
    const context = tap.node.context
    const fail = () => {
      if (tap !== this.tap) return
      this.stop()
      this.failed = true
      this.requestUpdate()
    }
    void install(context).then(() => {
      if (tap !== this.tap) return
      const node = new AudioWorkletNode(context, octaveName, {
        numberOfInputs: 1, numberOfOutputs: 0, channelCount: 2, channelCountMode: 'explicit',
        processorOptions: options(this.prefs),
      })
      this.node = node
      node.onprocessorerror = fail
      node.port.onmessage = ({ data }: MessageEvent<Float32Array>) => {
        if (tap !== this.tap) return
        this.pending = false
        if (this.discard) {
          this.discard = false
          return
        }
        // Scrolling away or freezing releases the worklet. Infinite peaks
        // belong to the displayed curve until a reset or a change of source.
        if (this.prefs.Hold === 2) {
          for (let i = octaveCentres.length; i < sampleOffset; i++)
            data[i] = Math.max(data[i]!, this.levels[i]!)
        }
        for (let ear = 0; ear < 2; ear++)
          this.peaks[ear] = Math.max(this.peaks[ear]!, data[sampleOffset + ear]!)
        this.levels.set(data)
        this.paint()
      }
      tap.node.connect(node)
    }).catch(fail)
  }
  private weights() {
    const gain = [0, 6, 12, 18, 24, -6, -12][this.prefs.Gain]!
    return octaveCentres.map(hz => gain + octaveWeight(hz, choices.Weight[this.prefs.Weight]!))
  }
  private paint() {
    const db = (index: number) => amplitudeDb(this.levels[index] || 1e-10) +
      this.offsets[index % octaveCentres.length]!
    const height = (value: number) => Math.max(0, Math.min(1, (value + 72) / 72))
    for (let i = 0; i < this.bars.length; i++) {
      const bar = this.bars[i]!
      bar.style.setProperty('--level', String(height(db(i))))
      const peak = height(db(i + octaveCentres.length))
      bar.toggleAttribute('data-peak', peak > 0)
      bar.style.setProperty('--hold', peak ? `${100 * peak}%` : '-4px')
    }
    // The bars follow the latest block group. Numeric maxima and clip
    // indicators stay latched until reset, independent of display weighting.
    for (const [ear, meter] of this.meters.entries()) {
      const recent = this.levels[sampleOffset + ear]!
      meter.style.setProperty('--sample', String(height(amplitudeDb(recent))))
      const peak = this.peaks[ear]!
      const label = peak ? amplitudeDb(peak).toFixed(1) : '−∞'
      meter.toggleAttribute('data-clip', peak >= 1)
      const text = (ear ? 'R ' : 'L ') + label + (peak >= 1 ? ' CLIP' : ' dBFS')
      if (meter.textContent !== text) meter.textContent = text
    }
    const out = this.renderRoot.querySelector('.reading')
    const value = db(this.band)
    const label = octaveLabels[this.band] + ' Hz · ' +
      (this.bars[this.band]?.hasAttribute('data-muted') ? 'Above range' : value < -72 ? '≤ −72 dB' : value.toFixed(1) + ' dB')
    if (out && out.textContent !== label) out.textContent = label
    this.bars[this.band]?.setAttribute('aria-label', label)
  }
  private select(i: number) {
    if (this.band !== i) {
      const last = this.bars[this.band]!
      last.tabIndex = -1
      last.setAttribute('aria-label', octaveLabels[this.band] + ' Hz')
      this.band = i
      this.bars[i]!.tabIndex = 0
    }
    this.paint()
  }
  private move(e: KeyboardEvent) {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    e.preventDefault()
    e.stopPropagation()
    this.bars[this.band + step]?.focus()
  }
  private change(key: Setting, e: Event) {
    this.prefs[key] = (e.currentTarget as HTMLSelectElement).selectedIndex
    this.message = ''
    if (key === 'Filters' || key === 'Mode' || key === 'Speed' || key === 'Hold') {
      this.stop()
      this.failed = false
      this.levels.fill(0)
    }
    this.offsets = this.weights()
    this.requestUpdate()
  }
  private save() {
    try {
      localStorage.setItem(preferences, JSON.stringify({ ...this.prefs, Gain: undefined, zoomDb: this.zoomDb ?? 0 }))
      this.message = 'Saved for new analyzers'
    } catch { this.message = 'Storage unavailable' }
    this.requestUpdate()
  }
  private clear() {
    this.discard = this.pending
    this.node?.port.postMessage('clear')
    this.levels.fill(0, octaveCentres.length)
    this.peaks.fill(0)
    this.paint()
  }
  protected override render() {
    const rate = this.scope?.sampleRate ?? 48000
    return html`<div class="meter" data-color=${this.prefs.Style} ?data-thin=${this.prefs.Width === 1}>
      <div class="line">
        <strong>⅓ octave · ${this.pre ? 'Pre' : 'Post'} EQ</strong>
        <span class="reading"></span>
      </div>
      <div class="scale" @contextmenu=${(e: Event) => {
        e.preventDefault()
        const details = this.renderRoot.querySelector('details')
        if (details) {
          details.open = true
          details.querySelector('summary')?.focus()
        }
      }}>
        <div class="db"><span>0</span><span>−24</span><span>−48</span><span>−72</span></div>
        <div class="bands" role="group" aria-label="Third-octave levels. Use the arrow keys to move between bands." @keydown=${inputDispatcher.focused(this.move)}>
          ${octaveCentres.map((hz, i) => {
            const select = () => this.select(i)
            return html`<button type="button" class="bar" ?data-muted=${hz * 10 ** .05 >= rate / 2}
              tabindex=${this.band === i ? 0 : -1} aria-label=${octaveLabels[i] + ' Hz'}
              @pointerenter=${() => { if (!this.matches(':focus-within')) select() }} @click=${select} @focus=${select}>
              ${[1, 7, 12, 17, 22, 27].includes(i) ? html`<span>${octaveLabels[i]}</span>` : ''}
            </button>`
          })}
        </div>
      </div>
      <div class="levels">
        <button type="button" class="peak" aria-description="Left sample peak. Click to reset all peaks." @click=${this.clear}></button>
        <small>${this.failed ? 'AudioWorklet unavailable' : !this.scope ? 'Waiting for audio' : this.frozen ? 'Frozen' :
          choices.Mode[this.prefs.Mode] + ' · ' + choices.Weight[this.prefs.Weight] + ' · ' + choices.Gain[this.prefs.Gain]}</small>
        <button type="button" @click=${this.clear}>Reset peaks</button>
        <button type="button" class="peak" aria-description="Right sample peak. Click to reset all peaks." @click=${this.clear}></button>
      </div>
      <details>
        <summary>Analyzer settings</summary>
        <div class="settings">${keys.map(key => html`<label>${key}
          <select aria-label=${'Analyzer ' + key.toLowerCase()} @change=${(e: Event) => this.change(key, e)}>
            ${choices[key].map((value, i) => html`<option .selected=${this.prefs[key] === i}>${value}</option>`)}
          </select></label>`)}</div>
        <div class="line"><button type="button" aria-description="Save analyzer settings and graph zoom in this browser. Gain stays local to this editor." @click=${this.save}>Save defaults</button>
          <small role="status">${this.message}</small></div>
      </details>
    </div>`
  }
}
customElements.define('third-octave', ThirdOctave)

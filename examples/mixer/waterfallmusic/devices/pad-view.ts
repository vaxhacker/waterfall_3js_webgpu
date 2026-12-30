import { LitElement, html, svg, nothing } from 'lit'
import {
  padNote,
  padsFor,
  padSettings,
  cuts,
  detectCuts,
  fieldFor,
  response,
} from '@waterfallmusic/sdk/devices/pad-voice'
import type { Face, Patch } from '@waterfallmusic/sdk/devices/types'
import { timeControls, timeStyles } from '@waterfallmusic/sdk/devices/one-time'
import { waterfallMark } from '@waterfallsim/studio/ui/waterfall-mark'
import styles from './pad-view.css'

const tabs = ['Sample', 'Loop', 'Warp', 'Chop', 'Filter', 'Mod', 'Velocity']
const rows = [12, 8, 4, 0].flatMap(i => [i, i + 1, i + 2, i + 3])
const digits = (i: number) => String(i).padStart(2, '0')
const sources = [
  'Off',
  'LFO 1',
  'LFO 2',
  'Filter env',
  'Pitch env',
  'FM env',
  'Velocity',
  'Key',
  'Mod wheel',
  'Pressure',
  'Random',
]
const targets = ['Cutoff', 'Pitch', 'Wave position', 'FM depth', 'Volume', 'Pan', 'Resonance', 'Drive']
const colors = ['#ff9071', '#ffd078', '#6fe2d2', '#c5b5ff']
const traces = new WeakMap<AudioBuffer, Map<number, string>>()
function waveform(s: AudioBuffer, count: number) {
  let cache = traces.get(s)
  if (!cache) {
    cache = new Map()
    traces.set(s, cache)
  }
  let d = cache.get(count)
  if (d) return d
  const peaks = new Float32Array(count)
  for (let ch = 0; ch < s.numberOfChannels; ch++) {
    const data = s.getChannelData(ch)
    for (let j = 0; j < data.length; j++) {
      const x = Math.floor((j * count) / data.length)
      peaks[x] = Math.max(peaks[x]!, Math.abs(data[j]!))
    }
  }
  const top = Math.max(...peaks, 0.0001)
  d = Array.from(peaks, (v, i) => {
    const h = Math.max(1, Math.round(46 * (v / top) ** 0.68))
    return 'M' + (2 * i + 1) + ' ' + (50 - h) + 'v' + 2 * h
  }).join('')
  cache.set(count, d)
  return d
}
class LegoweltDrum extends LitElement {
  static override properties = {
    face: { attribute: false },
    kits: { attribute: false },
    labels: { attribute: false },
    sounds: { attribute: false },
  }
  static override styles = [timeStyles, styles]
  declare face: Face
  declare kits: string[]
  declare labels: string[][]
  declare sounds: AudioBuffer[]
  private pad = 0
  private tab = 'Sample'
  private playedSlice: number | undefined
  private last = ''
  private lamp?: AbortController
  private env = 0
  private lfo = 1
  private readonly keys = new Map<string, { channel: number; note: number }>()
  private get kit() {
    return this.face.patch.preset!
  }
  private get soundIndex() {
    return this.kit * 16 + this.pad
  }
  private get tone() {
    return this.sounds[this.soundIndex]!
  }
  private get p() {
    return padSettings(this.face.patch, this.soundIndex)
  }
  private get label() {
    return this.labels[this.kit]![this.pad]!
  }
  override connectedCallback() {
    super.connectedCallback()
    this.lamp = new AbortController()
    this.dispatchEvent(
      new CustomEvent('kit-monitor', {
        bubbles: true,
        composed: true,
        detail: { life: this.lamp.signal, light: this.flash },
      }),
    )
    window.addEventListener('blur', this.releaseAll, { signal: this.lamp.signal })
  }
  override disconnectedCallback() {
    this.releaseAll()
    this.lamp?.abort()
    super.disconnectedCallback()
  }
  private flash = (ch: number, note: number, vel: number, slice: number, error?: string) => {
    if (ch !== this.face.channel) return
    const pad = this.renderRoot.querySelector<HTMLElement>('[data-pad="' + (note - 36) + '"]')
    pad?.animate?.([{ filter: 'brightness(1.9)', transform: 'translateY(2px)' }, { filter: 'none' }], {
      duration: 170,
    })
    if (note === this.pad + 36 && !error) this.playedSlice = slice
    this.last =
      error ??
      'NOTE ' +
        padNote(this.face.patch, note - 36) +
        '  ·  VEL ' +
        vel +
        (this.tab === 'Chop' ? '  ·  SLICE ' + (slice + 1) : '')
    this.requestUpdate()
  }
  private releaseAll = () => {
    for (const key of this.keys.keys()) this.up(key)
  }
  private down(i: number, key: string, velocity: number) {
    if (this.keys.has(key)) return
    if (this.pad !== i) this.playedSlice = undefined
    this.pad = i
    this.requestUpdate()
    const data = { channel: this.face.channel, note: padNote(this.face.patch, i) }
    this.keys.set(key, data)
    this.dispatchEvent(
      new CustomEvent('kit-strike', { bubbles: true, composed: true, detail: { ...data, velocity, key } }),
    )
  }
  private up(key: string) {
    const data = this.keys.get(key)
    if (!data) return
    this.keys.delete(key)
    this.dispatchEvent(
      new CustomEvent('kit-strike', { bubbles: true, composed: true, detail: { ...data, key, velocity: 0 } }),
    )
  }
  private change(values: Patch, preserveCuts = false) {
    const p = this.p
    if ('slice' in values || 'pick' in values || 'chop' in values) this.playedSlice = undefined
    if (values.slice !== undefined) values.slice = Math.min(values.slice, p.chop!)
    if (values.start !== undefined) values.start = Math.min(values.start, p.end! - 1)
    if (values.end !== undefined) values.end = Math.max(values.end, p.start! + 1)
    if (values.loopStart !== undefined) values.loopStart = Math.min(values.loopStart, p.loopEnd! - 2)
    if (values.loopEnd !== undefined) values.loopEnd = Math.max(values.loopEnd, p.loopStart! + 2)
    if (values.chop !== undefined && !preserveCuts) {
      values.slice = Math.min(values.chop, p.slice!)
      for (let j = 1; j < 16; j++) values['cut' + j] = 0
    }
    this.face.change(
      Object.fromEntries(Object.entries(values).map(([key, v]) => ['p' + this.soundIndex + '.' + key, v])),
      { preset: this.kit },
    )
  }
  private slider(key: string, title?: string, unit = '') {
    const d = fieldFor(key)
    const val = this.p[key]!
    const name = title ?? d.label
    const min = key === 'end' ? this.p.start! + 1 : key === 'loopEnd' ? this.p.loopStart! + 2 : d.min
    const max =
      key === 'slice'
        ? this.p.chop!
        : key === 'start'
          ? this.p.end! - 1
          : key === 'loopStart'
            ? this.p.loopEnd! - 2
            : d.max
    return html`<label class="slider"><span>${name}</span><output>${Number(val.toFixed(2))}${unit}</output>
     <input type="range" style=${'--fill:' + (max === min ? 0 : ((val - min) * 100) / (max - min)) + '%'} aria-label=${name} min=${min} max=${max} step=${d.step} .value=${String(val)}
      @input=${(e: Event) => this.change({ [key]: (e.target as HTMLInputElement).valueAsNumber })}></label>`
  }
  private pick(key: string, name: string, items: string[], enabled = true) {
    const val = this.p[key]
    return html`<label class="pick"><span>${name}</span><select aria-label=${name} ?disabled=${!enabled}
   @change=${(e: Event) => this.change({ [key]: (e.target as HTMLSelectElement).selectedIndex })}>
   ${items.map((s, i) => html`<option .selected=${val === i} ?hidden=${key.endsWith('Target') && i === 2}>${s}</option>`)}</select></label>`
  }
  private toggle(key: string, title?: string) {
    return html`<button type="button" aria-pressed=${String(!!this.p[key])}
     @click=${() => this.change({ [key]: this.p[key] ? 0 : 1 })}>${title ?? fieldFor(key).label}</button>`
  }
  private playback() {
    return html`<div class="modes">${['One shot', 'Gate', 'Loop'].map(
      (s, i) => html`<button type="button"
    aria-label=${'Play ' + s} aria-pressed=${String(this.p.play === i)}
    @click=${() => this.change({ play: i })}>${s}</button>`,
    )}</div>`
  }
  private pads() {
    const time = this.face.now?.() ?? -1
    return html`<div class="rubber">${rows.map(i => {
      const n = padNote(this.face.patch, i),
        name = this.labels[this.kit]![i]!
      const pressed = this.face.notes.some(h => h.note === n && h.at <= time && h.at + 0.65 > time)
      const key = 'k' + i
      return html`<button type="button" style=${'--cap:' + colors[i >> 2]} aria-label=${name + ', note ' + n} data-pad=${i} data-note=${n}
        aria-pressed=${String(i === this.pad)} ?data-hit=${pressed}
        @pointerdown=${(e: PointerEvent) => {
          if (e.button !== 0) return
          const target = e.currentTarget as HTMLElement
          target.setPointerCapture(e.pointerId)
          const rect = target.getBoundingClientRect()
          const amount = e.pointerType === 'pen' ? e.pressure : 1 - (e.clientY - rect.top) / rect.height
          this.down(i, 'p' + e.pointerId, Math.min(127, Math.max(1, Math.round(amount * 127))))
        }}
        @lostpointercapture=${(e: PointerEvent) => this.up('p' + e.pointerId)}
        @pointerup=${(e: PointerEvent) => this.up('p' + e.pointerId)}
        @pointercancel=${(e: PointerEvent) => this.up('p' + e.pointerId)}
        @keydown=${(e: KeyboardEvent) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault()
            this.down(i, key, 110)
          }
        }}
        @keyup=${(e: KeyboardEvent) => {
          if (e.key === ' ' || e.key === 'Enter') this.up(key)
        }}
        @blur=${() => this.up(key)}
        @click=${(e: MouseEvent) => {
          if (!e.detail && !this.keys.has(key)) {
            this.down(i, key, 110)
            setTimeout(() => this.up(key), 220)
          }
        }}>
       <span><b>${digits(i + 1)}</b><small>${n}</small></span>
       <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d=${waveform(this.sounds[this.kit * 16 + i]!, 50)}/></svg>
       <strong>${name}</strong>
     </button>`
    })}</div>`
  }
  private scope() {
    const p = this.p,
      a = p.start!,
      b = p.end!,
      span = b - a
    const chop = this.tab === 'Chop',
      loop = this.tab === 'Loop'
    const edges = cuts(p)
    const slice = p.pick ? Math.min(p.chop! - 1, this.playedSlice ?? 0) : p.slice! - 1
    const boundaries = edges.map(v => a + (v * span) / 100)
    const lo = loop ? boundaries[slice]! : a
    const range = loop ? boundaries[slice + 1]! - lo : span
    const x = (v: number) => lo + (v * range) / 100
    const loopA = x(p.reverse ? 100 - p.loopEnd! : p.loopStart!),
      loopB = x(p.reverse ? 100 - p.loopStart! : p.loopEnd!)
    const marks = chop ? boundaries : loop ? [loopA, loopB] : [a, b]
    const l = chop ? marks[slice]! : marks[0]!,
      r = chop ? marks[slice + 1]! : marks[1]!
    const move = (e: PointerEvent) => {
      const target = e.currentTarget as SVGSVGElement
      if (!target.hasPointerCapture(e.pointerId)) return
      const bounds = target.getBoundingClientRect()
      const pos = Math.max(0, Math.min(100, ((e.clientX - bounds.left) * 100) / bounds.width))
      const j = Number(target.dataset.marker)
      const fraction = Number(Math.max(0, Math.min(100, ((pos - lo) / range) * 100)).toFixed(2))
      if (chop) {
        this.change({ ['cut' + j]: Math.min(edges[j + 1]! - 1, Math.max(edges[j - 1]! + 1, fraction)) })
      } else if (loop) {
        const start = p.reverse ? j === 1 : j === 0
        const value = Number((p.reverse ? 100 - fraction : fraction).toFixed(2))
        this.change({ [start ? 'loopStart' : 'loopEnd']: start ? Math.min(98, value) : Math.max(2, value) })
      } else this.change({ [j ? 'end' : 'start']: Number(pos.toFixed(1)) })
    }
    return html`<svg class="scope" viewBox="0 0 640 100" preserveAspectRatio="none"
     aria-label=${this.label + ' waveform'} role="img"
     @pointerdown=${(e: PointerEvent) => {
       const target = e.currentTarget as SVGSVGElement
       const bounds = target.getBoundingClientRect()
       const pos = ((e.clientX - bounds.left) * 100) / bounds.width
       if (chop && marks.length < 3) return
       const ids = marks.map((_, i) => i).filter(i => !chop || (i > 0 && i < marks.length - 1))
       const j = ids.reduce((a, b) => (Math.abs(marks[a]! - pos) < Math.abs(marks[b]! - pos) ? a : b))
       target.dataset.marker = String(j)
       target.setPointerCapture(e.pointerId)
       move(e)
     }} @pointermove=${move}>
    ${Array.from({ length: 15 }, (_, j) => svg`<path d=${'M' + 40 * (j + 1) + ' 0V100'} class="division"/>`)}
    <rect x=${6.4 * l} width=${6.4 * (r - l)} height="100" fill="currentColor" opacity=".15"/>
    <path d=${waveform(this.tone, 320)} fill="none" stroke="currentColor" stroke-width="1.5"/>
    <rect width=${6.4 * a} height="100" class="outside"/>
    <rect x=${6.4 * b} width=${6.4 * (100 - b)} height="100" class="outside"/>
    ${marks.map((v, j) => svg`<path d=${'M' + 6.4 * v + ' 0V100m0 -99h' + (j === marks.length - 1 ? -8 : 8) + 'v6'} class="marker" stroke-width="2" fill="none"/>`)}
    </svg>`
  }
  private envelope(prefix: string) {
    const key = (s: string) => (prefix ? prefix + s : s.toLowerCase())
    const p = this.p
    const peak = 13
    const sustain = 69 - p[key('Sustain')]! * 0.56
    const a = 12 + Math.sqrt(p[key('Attack')]! / 5000) * 118,
      d = a + 25 + Math.sqrt(p[key('Decay')]! / 5000) * 165
    const r = 392 + Math.sqrt(p[key('Release')]! / 10000) * 200
    return html`<svg viewBox="0 0 600 84" class="envelope" preserveAspectRatio="none"><path d=${`M6 69 L${a} ${peak} L${d} ${sustain} H380 L${r} 69 H594`} fill="none" stroke="currentColor" stroke-width="3"/>
      ${[
        [a, peak],
        [d, sustain],
        [380, sustain],
        [r, 69],
      ].map(([x, y]) => svg`<circle cx=${x} cy=${y} r="5" fill="currentColor"/>`)}</svg>
     <div class="controls four">${['Attack', 'Decay', 'Sustain', 'Release'].map(s => this.slider(key(s), s, s === 'Sustain' ? '%' : ' ms'))}</div>`
  }
  private tuning() {
    const key = 'note' + this.pad
    const n = padNote(this.face.patch, this.pad)
    return html`<div class="tuning">
      <label class="note"><span>Note</span><input type="number" aria-label="Incoming note" min="0" max="127" step="1" .value=${String(n)}
      @change=${(e: Event) => {
        const input = e.target as HTMLInputElement
        if (!input.validity.valid || !Number.isInteger(input.valueAsNumber)) {
          input.value = String(n)
          return
        }
        this.releaseAll()
        this.last = ''
        this.face.change({ [key]: input.valueAsNumber })
      }}></label>
      ${this.pick('group', 'Choke', ['Off', '1', '2', '3', '4', '5', '6', '7', '8'])}
      ${this.slider('transpose', 'Pitch', ' st')}
      </div>`
  }
  private time(p: Patch) {
    const boundaries = cuts(p)
    const i = p.pick ? Math.min(p.chop! - 1, this.playedSlice ?? 0) : p.slice! - 1
    const region = ((p.end! - p.start!) * (boundaries[i + 1]! - boundaries[i]!)) / 100
    const frames = (this.tone.length * region) / 100
    return { frames, ms: frames / 48 }
  }
  private controls() {
    const p = this.p
    switch (this.tab) {
      case 'Warp': {
        const { frames } = this.time(p)
        return html`<div class="ow-controls">${timeControls({ ...p, start: 0, end: 100, mode: p.play === 2 ? 1 : 0 }, Math.max(1, Math.round(frames)), this.face.tempo, v => this.change(v))}</div>
          <p class="hint">${['Off links speed to the pitch slider.', 'Preserve keeps the original duration as you tune.', 'Fit beats holds the chosen length as you tune.', 'Re-pitch changes speed and pitch together to fit the beat count.'][p.warp!]}</p>`
      }
      case 'Loop': {
        const { ms } = this.time(p)
        const at = (key: string) => Number(((ms * p[key]!) / 100).toFixed(2))
        return html`<div class="tools">${this.playback()}${this.toggle('pingPong')}${this.toggle('playTail', 'Release tail')}</div>
        <div class="loopRead"><b>${at('loopStart')} ms</b><span>← ${Number((at('loopEnd') - at('loopStart')).toFixed(2))} ms →</span><b>${at('loopEnd')} ms</b></div>
        <div class="controls pairs">${this.slider('loopStart', undefined, '%')}${this.slider('loopEnd', undefined, '%')}
        ${this.slider('seam', 'Crossfade', ' ms')}${this.slider('release', undefined, ' ms')}</div>
        <div class="tools">${this.toggle('snap', 'Zero crossing')}<span class="hint">${p.play === 2 ? 'Hold a pad to loop. Lift to release.' : 'Choose Loop to repeat this region.'}</span></div>`
      }
      case 'Chop':
        return html`<div class="tools"><button @click=${() => this.change({ chop: Math.max(2, p.chop!) })}>Even cuts</button>
       <button @click=${() => {
         const n = Math.max(2, p.chop!)
         this.change(
           {
             ...detectCuts(this.tone.getChannelData(0), { ...p, chop: n }),
             ...(p.chop === 1 ? { slice: 1 } : {}),
             chop: n,
           },
           true,
         )
       }}>Find attacks</button>
       ${this.pick('pick', 'Slice play', ['Fixed', 'Cycle', 'Velocity', 'Random'])}</div>
       <div class="slices">${cuts(p)
         .slice(1)
         .map(
           (_, i) =>
             html`<button aria-pressed=${String(p.pick ? (this.playedSlice ?? 0) === i : p.slice === i + 1)} @click=${() => this.change({ slice: i + 1, pick: 0 })}>${digits(i + 1)}</button>`,
         )}</div>
       <div class="controls">${this.slider('chop')}${p.pick ? this.slider('sensitivity', 'Threshold') : this.slider('slice')}${this.slider('seed')}${this.slider('jitter', undefined, '%')}${this.slider('drift', undefined, ' ct')}${this.toggle('reverse')}</div>`
      case 'Filter':
        return html`<div class="tools">${this.toggle('filter')}${this.pick('filterType', 'Type', ['Low pass', 'High pass', 'Band pass', 'Notch'])}${this.toggle('slope', '24 dB/oct')}${this.toggle('filterEnv', 'Envelope')}</div>
     <div class="controls">${this.slider('cutoff', 'Cutoff', ' Hz')}${this.slider('res')}${this.slider('drive', 'Drive', ' dB')}
     ${this.slider('filterAmount', 'Envelope depth')}${this.slider('filterVel', 'Velocity depth')}${this.slider('filterCurve', 'Curve')}</div>
      ${this.envelope('filter')}
      <div class="controls">${this.slider('crush', 'Lo-fi mix', '%')}${this.slider('bits')}${this.slider('holdFrames', 'Hold', ' smp')}</div>`
      case 'Mod': {
        const key = 'lfo' + this.lfo
        return html`<div class="tools">${[1, 2].map(
          n =>
            html`<button aria-pressed=${String(n === this.lfo)} @click=${() => {
              this.lfo = n
              this.requestUpdate()
            }}>LFO ${n}</button>`,
        )}
       ${this.pick(key + 'Shape', 'Shape', ['Sine', 'Triangle', 'Saw', 'Square', 'Sample & hold'])}${this.toggle(key + 'Sync', 'Sync')}${this.toggle(key + 'Retrig', 'Retrigger')}</div>
       <div class="controls">${p[key + 'Sync'] ? this.pick(key + 'Division', 'Division', ['1/32', '1/16', '1/8', '1/4', '1/2', '1 bar', '2 bars', '4 bars']) : this.slider(key + 'Rate', 'Rate', ' Hz')}
       ${this.slider(key + 'Depth', 'Depth', '%')}${this.slider(key + 'Fade', 'Fade', ' ms')}</div>
       <div class="matrix">${Array.from({ length: 6 }, (_, i) => {
         const k = 'route' + (i + 1)
         return html`<div data-active=${String(!!p[k + 'Source'])}><b>${i + 1}</b>
         ${this.pick(k + 'Source', 'Source ' + (i + 1), sources)}${this.pick(k + 'Target', 'Target ' + (i + 1), targets)}${this.slider(k + 'Depth', 'Amount ' + (i + 1))}</div>`
       })}</div>`
      }
      case 'Velocity':
        return html`<div class="velocity"><svg viewBox="0 0 130 106" role="img" aria-label="Velocity response">
      <path d="M1 1V104H129 M1 52H129 M65 1V104" fill="none" stroke="#475760"/>
      <path d=${Array.from({ length: 127 }, (_, i) => (i ? 'L' : 'M') + (i + 1) + ' ' + (104 - response(p, i + 1) * 0.8)).join('')} stroke="currentColor" stroke-width="2" fill="none"/></svg>
      <div class="controls">${this.slider('curve', 'Curve')}${this.slider('sensitivity', 'Threshold')}
      ${this.slider('velocity', 'To volume', '%')}${this.slider('filterVel', 'To cutoff')}
      ${this.slider('accent', 'To pitch', ' ct')}${this.slider('bitVelocity', 'To bits')}</div></div>
      <div class="tools">${this.toggle('filter')}${this.pick('pick', 'Slice play', ['Fixed', 'Cycle', 'Velocity', 'Random'])}${this.slider('voices', 'Polyphony')}</div>`
      default: {
        const prefix = ['', 'pitch', 'fm'][this.env]!
        return html`<div class="tools">${this.playback()}${this.toggle('reverse')}${this.toggle('snap', 'Zero crossing')}</div>
       <div class="controls">${this.slider('start', undefined, '%')}${this.slider('end', undefined, '%')}
       ${this.slider('fine', 'Fine', ' ct')}${this.slider('level', 'Level', '%')}${this.slider('pan')}${this.slider('ampCurve', 'Amp curve')}</div>
       <div class="tools">${['Amp', 'Pitch', 'FM'].map(
         (name, i) =>
           html`<button aria-pressed=${String(this.env === i)} @click=${() => {
             this.env = i
             this.requestUpdate()
           }}>${name}</button>`,
       )}
        ${prefix ? this.toggle(prefix === 'fm' ? 'fm' : 'pitchEnv', 'Enable ' + (prefix === 'fm' ? 'FM' : 'pitch envelope')) : nothing}
        ${this.env === 2 ? this.toggle('fmEnv', 'Envelope') : nothing}</div>
       ${prefix ? html`<div class="controls">${this.slider(prefix + 'Amount', 'Depth')}${this.env === 2 ? this.slider('fmRatio', 'Ratio') : this.toggle('pitchLoop', 'Repeat envelope')}${this.slider(prefix + 'Curve', 'Curve')}</div>` : nothing}
       ${this.envelope(prefix)}`
      }
    }
  }
  protected override render() {
    const p = this.p
    const linked = padsFor(this.face.patch, padNote(this.face.patch, this.pad)).filter(i => i !== this.pad)
    return html`<section style=${'--cap:' + colors[this.pad >> 2]}>
    <header>
     <div class="badge"><strong>DRUM<i>WELT</i></strong><span>Digital drum sampler</span></div>
     <div class="stripe" aria-hidden="true"></div>
     <label>Preset <select aria-label="Preset" @change=${(e: Event) => {
       this.releaseAll()
       this.last = ''
       this.playedSlice = undefined
       this.face.change({ preset: (e.target as HTMLSelectElement).selectedIndex })
     }}>${this.kits.map((v, i) => html`<option .selected=${this.kit === i}>${v}</option>`)}</select></label>
     <output ?data-live=${!!this.last}>${this.last || 'CH ' + digits(this.face.channel) + '  ·  16 PADS'}</output></header>
    <div class="layout"><div>${this.pads()}<footer>${waterfallMark}</footer></div>
     <div class="panel"><div class="title"><b>${digits(this.pad + 1)}</b><strong>${this.label}</strong><span>${linked.length ? 'WITH ' + linked.map(i => digits(i + 1)).join(' · ') : ''}</span>
     <span>${Math.round(this.tone.length / 48)} ms</span></div>
     ${this.tuning()}${this.scope()}
     <nav>${tabs.map(
       tab =>
         html`<button aria-pressed=${String(this.tab === tab)} @click=${() => {
           this.tab = tab
           this.requestUpdate()
         }}>${tab}${(tab === 'Warp' && p.warp) || (tab === 'Loop' && p.play === 2) || (tab === 'Filter' && p.filter) || (tab === 'Chop' && p.chop! > 1) ? ' •' : ''}</button>`,
     )}</nav>
     ${this.controls()}</div>
    </div></section>`
  }
}
customElements.define('legowelt-drum', LegoweltDrum)

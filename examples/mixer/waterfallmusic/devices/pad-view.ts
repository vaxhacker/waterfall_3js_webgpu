import { LitElement, html, svg, nothing, type PropertyValues } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import { keyed } from 'lit/directives/keyed.js'
import { guard } from 'lit/directives/guard.js'
import { Fast } from '@waterfallmusic/sdk/fast-draw'
import { rangeInput, toggleButton } from '@waterfallsim/sdk/controls'
import { rowMenu } from '@waterfallmusic/sdk/choice'
import { padLabel, padSound, padStrikePatch } from '@waterfallmusic/sdk/devices/legowelt-pads'
import { padEdit, padTargets, sampleBounds } from '@waterfallmusic/sdk/devices/sample-edits'
import { PadInput } from '@waterfallmusic/sdk/devices/pad-input'
import { toneRate } from '@waterfallmusic/sdk/devices/one-tones'
import { region, settingsFor } from '@waterfallmusic/sdk/devices/one-engine'
import { modulationSources } from '@waterfallmusic/sdk/devices/one-matrix'
import { curve } from '@waterfallmusic/sdk/devices/one-mod'
import {
  padNote,
  padsFor,
  padSettings,
  sameWarp,
  cuts,
  moveCut,
  cutBounds,
  detectCuts,
  fieldFor,
  response,
} from '@waterfallmusic/sdk/devices/pad-voice'
import type { Face, Patch } from '@waterfallmusic/sdk/devices/types'
import { timeControls, timeStyles, WarpGesture } from '@waterfallmusic/sdk/devices/one-time'
import { waterfallMark } from '@waterfallsim/studio/ui/waterfall-mark'
import { padStyle } from '@waterfallmusic/sdk/devices/pad-style'

const tabs = ['Sample', 'Loop', 'Warp', 'Chop', 'Filter', 'Mod', 'Velocity']
const rows = [12, 8, 4, 0].flatMap(i => [i, i + 1, i + 2, i + 3])
const digits = (i: number) => String(i).padStart(2, '0')
const colors = ['#ff9071', '#ffd078', '#6fe2d2', '#c5b5ff']
function columns(s: Float32Array, count: number) {
  const peaks = new Float32Array(count)
  for (let j = 0; j < s.length; j++) {
    const x = Math.floor((j * count) / s.length)
    peaks[x] = Math.max(peaks[x]!, Math.abs(s[j]!))
  }
  return peaks
}
const traces = new WeakMap<Float32Array, Map<number, string>>()
function waveform(s: Float32Array, count: number) {
  let cache = traces.get(s)
  if (!cache) {
    cache = new Map()
    traces.set(s, cache)
  }
  let d = cache.get(count)
  if (d) return d
  const peaks = columns(s, count)
  const top = Math.max(...peaks, 0.0001)
  d = Array.from(peaks, (v, i) => {
    const h = Math.max(1, Math.round(46 * (v / top) ** 0.68))
    return 'M' + (2 * i + 1) + ' ' + (50 - h) + 'v' + 2 * h
  }).join('')
  cache.set(count, d)
  return d
}
// A score usually arrives in time order. An SDK caller can also supply an
// unordered or frozen list. Never reorder the caller's notes.
function byTime(notes: Face['notes']) {
  return notes.some((hit, i) => i > 0 && hit.at < notes[i - 1]!.at)
    ? [...notes].sort((a, b) => a.at - b.at)
    : notes
}

// Seek directly to the first flash that hasn't expired. This works for a
// loop or a backwards seek as well as a clock moving forwards.
function hitLights(patch: Patch) {
  const mapping = new Map<number, number[]>()
  const settings: Patch[] = []
  return (notes: Face['notes'], time: number) => {
    if (!(time >= 0)) return 0
    let start = 0
    let end = notes.length
    while (start < end) {
      const mid = (start + end) >>> 1
      if (notes[mid]!.at + 0.65 <= time) start = mid + 1
      else end = mid
    }
    let lit = 0
    for (let j = start; j < notes.length; j++) {
      const hit = notes[j]!
      if (hit.at > time) break
      let pads = mapping.get(hit.note)
      if (!pads) {
        pads = padsFor(patch, hit.note)
        mapping.set(hit.note, pads)
      }
      for (const i of pads) {
        if (lit & (1 << i)) continue
        settings[i] ??= padSettings(patch, i)
        if (response(settings[i]!, hit.velocity)) lit |= 1 << i
      }
    }
    return lit
  }
}

class LegoweltDrum extends LitElement {
  static override properties = {
    face: { attribute: false, noAccessor: true },
  }
  static override styles = [timeStyles, padStyle]
  private snapshot!: Face
  private readonly buttons = Array.from({ length: 16 }, () => createRef<HTMLButtonElement>())
  private hits!: ReturnType<typeof hitLights>
  private ordered!: Face['notes']
  private lit = 0
  private readonly lights = new Fast(this, () => this.drawHits())
  get face() {
    return this.snapshot
  }
  set face(next: Face) {
    const previous = this.snapshot
    if (previous?.notes !== next.notes) this.ordered = byTime(next.notes)
    if (previous?.patch !== next.patch) this.hits = hitLights(next.patch)
    this.snapshot = next
    // A meter tick from the same reader only moves the lights. Keep the
    // gesture, waveform, typed values and the live preview's warp intact.
    if (
      previous &&
      previous.patch === next.patch &&
      previous.notes === next.notes &&
      previous.channel === next.channel &&
      previous.tempo === next.tempo &&
      previous.audition === next.audition &&
      previous.change === next.change
    ) {
      if (this.readAfterWarp === previous) this.readAfterWarp = next
      this.lights.mark()
    } else this.requestUpdate('face', previous)
  }
  private readonly input = new PadInput()
  private settings: Patch = {}
  private pad = 0
  private tab = 'Sample'
  private playedSlice: number | undefined
  private last = ''
  private readonly readout = createRef<HTMLOutputElement>()
  private readonly strike = new Fast(this, () => {
    const output = this.readout.value
    if (!output) return
    const text = this.last || 'NOTE ' + padNote(this.face.patch, this.pad)
    if (output.textContent !== text) output.textContent = text
    output.toggleAttribute('data-live', !!this.last)
  })
  private lamp?: AbortController
  private env = 0
  private lfo = 1
  private readonly keys = new Set<string>()
  private readonly releases = new Map<string, number>()
  private marker: { id: number; index: number } | undefined
  private readonly warpDrag = new WarpGesture(
    () => this.requestUpdate(),
    (values, expected) => {
      this.face.change(this.fields(values), { preset: this.kit, ...this.fields(expected) })
      this.readAfterWarp = this.face
    },
    ['play', 'warp', 'warpStyle'],
  )
  private readAfterWarp?: Face
  private currentFace() {
    const face = this.face
    return this.readAfterWarp === face && face.readPatch ? { ...face, patch: face.readPatch() } : face
  }
  private fields(p: Patch): Patch {
    return Object.fromEntries(Object.entries(p).map(([key, value]) => [`p${this.pad}.${key}`, value]))
  }
  private trace?: { source: Float32Array; from: number; to: number; peaks: Float32Array }
  private get kit() {
    return this.face.patch.preset!
  }
  private get tone() {
    return padSound(this.kit, this.pad)
  }
  private get p() {
    return this.settings
  }
  private get label() {
    return padLabel(this.kit, this.pad)
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    const before = changed.get('face')
    if (
      before &&
      (before.patch.preset !== this.kit ||
        before.channel !== this.face.channel ||
        before.audition?.root !== this.face.audition?.root ||
        before.audition?.events !== this.face.audition?.events)
    ) {
      this.silence()
      this.last = ''
      this.playedSlice = undefined
    }
    // A second strike can beat the rack's redraw after a marker edit.
    if (this.readAfterWarp !== this.face) delete this.readAfterWarp
    const current = this.currentFace()
    if (before) this.input.retimeOthers(this.pad, before, current)
    const settings = padSettings(current.patch, this.pad)
    this.warpDrag.preview(settings)
    if (settings.chop !== this.p.chop || settings.pick !== this.p.pick || settings.slice !== this.p.slice) {
      this.marker = undefined
      this.playedSlice = undefined
    }
    if (!sameWarp(this.p, settings) || (before && before.tempo !== this.face.tempo))
      this.input.warp(this.pad, settings, this.face.tempo)
    this.settings = settings
  }
  override connectedCallback() {
    super.connectedCallback()
    this.lamp = new AbortController()
    window.addEventListener('blur', this.blurWindow, { signal: this.lamp.signal })
  }
  override disconnectedCallback() {
    this.silence()
    this.lamp?.abort()
    super.disconnectedCallback()
  }
  private silence = () => {
    this.marker = undefined
    this.warpDrag.cancel()
    for (const timer of this.releases.values()) window.clearTimeout(timer)
    this.releases.clear()
    this.keys.clear()
    this.input.stop()
  }
  private blurWindow = () => {
    this.warpDrag.finish()
    this.silence()
  }
  private down(i: number, key: string, velocity: number) {
    if (this.keys.has(key)) return
    let face = this.currentFace()
    if (this.warpDrag.active && this.pad !== i) {
      this.warpDrag.finish()
      if (face.readPatch) face = { ...face, patch: face.readPatch() }
    }
    // A pointer press precedes the browser's usual blur. Finish any typed
    // note or warp length while its original pad still owns the field.
    const field = this.shadowRoot?.activeElement
    if (field instanceof HTMLInputElement && field.type === 'number') {
      field.blur()
      // Read the committed length and note layers before the rack redraws.
      // Standalone faces can supply just a snapshot and a change callback.
      face = this.face
      if (face.readPatch) face = { ...face, patch: face.readPatch() }
      else if (field.closest('.note') && field.valueAsNumber !== padNote(face.patch, this.pad)) {
        face = { ...face, patch: { ...face.patch, ['note' + this.pad]: field.valueAsNumber } }
      }
    }
    // A second finger can strike the selected pad repeatedly without
    // lifting the one dragging Warp. Audition the draft without saving it.
    if (this.warpDrag.active) {
      const patch = face.readPatch?.() ?? face.patch
      const draft = this.warpDrag.preview(padSettings(patch, i))
      // A live draft only applies to this strike. Keep the other layers
      // mapped to its note, without copying every setting of the kit.
      const heard = draft
        ? Object.assign(padStrikePatch(patch, padNote(patch, i)), this.fields(draft))
        : patch
      face = { ...face, patch: heard }
    }
    const selecting = this.pad !== i
    if (selecting) {
      this.playedSlice = undefined
      this.marker = undefined
      // willUpdate must compare the new pad's settings if the first strike
      // already reported its slice before Lit rendered the selection.
      this.settings = padSettings(face.patch, i)
    }
    this.pad = i
    this.keys.add(key)
    const note = padNote(face.patch, i)
    const struck = 'NOTE ' + note + '  ·  VEL ' + velocity
    this.last = struck
    this.input.down(face, note, velocity, key, (pad, slice) => {
      this.buttons[pad]?.value?.animate?.(
        [{ filter: 'brightness(1.9)', transform: 'translateY(2px)' }, { filter: 'none' }],
        { duration: 170 },
      )
      if (pad === this.pad) {
        const moved = (this.playedSlice ?? 0) !== slice
        this.playedSlice = slice
        if (this.tab === 'Chop') this.last = struck + '  ·  SLICE ' + (slice + 1)
        // The speaker can start later. Only redraw a panel that actually
        // follows the sounding slice. Other taps just update the readout.
        if (moved && this.p.pick && (this.tab === 'Chop' || this.tab === 'Loop' || this.tab === 'Warp'))
          this.requestUpdate()
        else this.strike.mark()
      }
    })
    if (selecting) this.requestUpdate()
    else this.strike.mark()
  }
  private up(key: string) {
    window.clearTimeout(this.releases.get(key))
    this.releases.delete(key)
    if (this.keys.delete(key)) this.input.up(key)
  }
  // A control can send its final input after another finger selects a pad.
  // Keep the original pad identity but include edits since the last draw.
  private edits() {
    const { pad, kit, p } = this
    return (edit: Patch | ((now: Patch) => Patch | undefined), preserveCuts = false) => {
      if (!this.isConnected || this.pad !== pad || this.kit !== kit || this.p !== p) return
      const now = this.face.readPatch ? padSettings(this.face.readPatch(), pad) : p
      const values = typeof edit === 'function' ? edit(now) : edit
      if (!values) return
      if ('slice' in values || 'pick' in values || 'chop' in values) {
        this.marker = undefined
        this.playedSlice = undefined
      }
      this.face.change(padEdit(now, pad, values, preserveCuts), { preset: kit })
    }
  }
  /** Inspector navigation must never call down(), which sounds a note. */
  openControl(key: string) {
    const item = /^(?:p(\d+)\.(.+)|note(\d+))$/.exec(key)
    if (!item || this.warpDrag.active) return
    const pad = Number(item[1] ?? item[3])
    if (pad < 0 || pad > 15) return
    if (pad !== this.pad) {
      this.pad = pad
      this.marker = undefined
      this.playedSlice = undefined
      this.last = ''
    }
    const field = item[2] ?? key
    if (/^(lfo|route)/.test(field)) {
      this.tab = 'Mod'
      if (field.startsWith('lfo')) this.lfo = field.startsWith('lfo2') ? 2 : 1
    } else if (/^(loop|pingPong|playTail|seam)/.test(field)) this.tab = 'Loop'
    else if (/^(warp|grain|stretch|sync)/.test(field)) this.tab = 'Warp'
    else if (/^(cut\d|chop|pick|slice|seed|jitter|drift)/.test(field)) this.tab = 'Chop'
    else if (/^(filter|cutoff|res|drive|slope|crush|bits|holdFrames)/.test(field)) this.tab = 'Filter'
    else if (/^(curve|sensitivity|velocity|accent|bitVelocity|voices)/.test(field)) this.tab = 'Velocity'
    else {
      this.tab = 'Sample'
      this.env = field.startsWith('fm') ? 2 : field.startsWith('pitch') ? 1 : 0
    }
    this.requestUpdate()
    return field
  }
  private slider(key: string, title?: string, unit = '') {
    const change = this.edits()
    const d = fieldFor(key)
    const val = this.p[key]!
    const name = title ?? d.label
    const { min, max } = sampleBounds(this.p, key, d)
    const fill = max === min ? 0 : ((val - min) * 100) / (max - min)
    return html`<label class="slider" data-control=${key} style=${'--fill:' + fill + '%'}><span>${name}</span><output>${Number(val.toFixed(2))}${unit}</output>
     ${keyed(key, rangeInput({ label: name, value: val, min, max, step: d.step, unit, tip: d.label, change: v => change({ [key]: v }) }))}</label>`
  }
  private pick(key: string, name: string, items: string[] | typeof padTargets) {
    const change = this.edits()
    const val = this.p[key]
    const rows = items.map((label, i) => (typeof label === 'string' ? { id: String(i), label } : label))
    // Older documents can contain an unavailable wavetable destination.
    const placeholder = key.endsWith('Target') && val === 2 ? 'Wave position (inactive)' : undefined
    return html`<label class="pick" data-control=${key}><span>${name}</span>${rowMenu(html, { label: name, placeholder }, rows, String(val), v => change({ [key]: Number(v) }))}</label>`
  }
  private toggle(key: string, title?: string) {
    const change = this.edits()
    return toggleButton({ text: title ?? fieldFor(key).label, setting: key, pressed: !!this.p[key] }, () =>
      change({ [key]: this.p[key] ? 0 : 1 }),
    )
  }
  private playback() {
    const change = this.edits()
    return html`<div class="modes" data-control="play">${['One shot', 'Gate', 'Loop'].map((text, i) =>
      toggleButton({ text, label: 'Play ' + text, pressed: this.p.play === i }, () => change({ play: i })),
    )}</div>`
  }
  private drawHits() {
    const lit = this.hits(this.ordered, this.face.now?.() ?? -1)
    const changed = this.lit ^ lit
    this.lit = lit
    if (!changed) return
    for (const i of rows)
      if (changed & (1 << i)) this.buttons[i]!.value?.toggleAttribute('data-hit', !!(lit & (1 << i)))
  }
  private pads() {
    return html`<div class="rubber">${rows.map(i => {
      const n = padNote(this.face.patch, i),
        name = padLabel(this.kit, i)
      const key = 'k' + i
      const tap = 'tap' + i
      return html`<button ${ref(this.buttons[i]!)} type="button" style=${'--cap:' + colors[i >> 2]} aria-label=${name + ', note ' + n} data-pad=${i} data-note=${n}
        aria-pressed=${String(i === this.pad)}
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
          if (e.defaultPrevented || e.isComposing) return
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault()
            if (e.repeat || (e.key === ' ' && e.shiftKey)) return
            this.up(tap)
            this.down(i, key + e.key, 110)
          }
        }}
        @keyup=${(e: KeyboardEvent) => {
          if (e.key === ' ' || e.key === 'Enter') this.up(key + e.key)
        }}
        @blur=${() => {
          this.up(key + ' ')
          this.up(key + 'Enter')
          this.up(tap)
        }}
        @click=${(e: MouseEvent) => {
          if (!e.detail && !this.keys.has(key + ' ') && !this.keys.has(key + 'Enter')) {
            this.up(tap)
            this.down(i, tap, 110)
            this.releases.set(
              tap,
              window.setTimeout(() => this.up(tap), 220),
            )
          }
        }}>
       <span><b>${digits(i + 1)}</b><small>${n}</small></span>
       <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d=${waveform(padSound(this.kit, i).left, 50)}/></svg>
       <strong>${name}</strong>
     </button>`
    })}</div>`
  }
  private scope() {
    const change = this.edits()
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
    const cut = (j: number, target: number, relative = false) =>
      change(now => {
        if (!relative) return moveCut(now, j, target)
        const range = cutBounds(cuts(now), j)
        if (range) return moveCut(now, j, range.value + target)
      })
    const marker = (v: number, j: number) => {
      const path = 'M' + 6.4 * v + ' 0V100m0 -99h' + (j === marks.length - 1 ? -8 : 8) + 'v6'
      if (!chop || j === 0 || j === marks.length - 1)
        return svg`<path d=${path} class="marker" stroke-width="2" fill="none"/>`
      const { min, max, value } = cutBounds(edges, j)!
      const nudge = (e: KeyboardEvent) => {
        if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return
        const step = e.shiftKey ? 0.01 : 1
        let next: number
        switch (e.key) {
          case 'ArrowLeft':
          case 'ArrowDown':
            next = -step
            break
          case 'ArrowRight':
          case 'ArrowUp':
            next = step
            break
          case 'Home':
            next = 0
            break
          case 'End':
            next = 100
            break
          default:
            return
        }
        e.preventDefault()
        e.stopPropagation()
        cut(j, next, e.key.startsWith('Arrow'))
      }
      return svg`<path d=${path} class="marker" stroke-width="2" fill="none" tabindex="0" role="slider"
        data-control=${'cut' + j} aria-label=${'Slice boundary ' + j} aria-valuemin=${min} aria-valuemax=${max} aria-valuenow=${value}
        aria-valuetext=${value + '% of trim'} @keydown=${nudge}/>`
    }
    const move = (e: PointerEvent) => {
      const target = e.currentTarget as SVGSVGElement
      if (!this.marker || this.marker.id !== e.pointerId || !target.hasPointerCapture(e.pointerId)) return
      const bounds = target.getBoundingClientRect()
      if (!bounds.width || !range) return
      const pos = Math.max(0, Math.min(100, ((e.clientX - bounds.left) * 100) / bounds.width))
      const j = this.marker.index
      const fraction = Number(Math.max(0, Math.min(100, ((pos - lo) / range) * 100)).toFixed(2))
      if (chop) {
        cut(j, fraction)
      } else if (loop) {
        const start = p.reverse ? j === 1 : j === 0
        const value = Number((p.reverse ? 100 - fraction : fraction).toFixed(2))
        change({ [start ? 'loopStart' : 'loopEnd']: start ? Math.min(98, value) : Math.max(2, value) })
      } else change({ [j ? 'end' : 'start']: Number(pos.toFixed(1)) })
    }
    const finish = (e: PointerEvent) => {
      if (this.marker?.id === e.pointerId) this.marker = undefined
    }
    return html`<svg class="scope" viewBox="0 0 640 100" preserveAspectRatio="none"
     aria-label=${this.label + ' waveform'} role=${chop && marks.length > 2 ? 'group' : 'img'}
     @pointerdown=${(e: PointerEvent) => {
       if (e.button !== 0 || this.marker) return
       const target = e.currentTarget as SVGSVGElement
       const bounds = target.getBoundingClientRect()
       if (!bounds.width || !target.isConnected) return
       const pos = ((e.clientX - bounds.left) * 100) / bounds.width
       if (chop && marks.length < 3) return
       const ids = marks.map((_, i) => i).filter(i => !chop || (i > 0 && i < marks.length - 1))
       const j = ids.reduce((a, b) => (Math.abs(marks[a]! - pos) < Math.abs(marks[b]! - pos) ? a : b))
       this.marker = { id: e.pointerId, index: j }
       target.setPointerCapture(e.pointerId)
       move(e)
     }} @pointermove=${move} @pointerup=${finish} @pointercancel=${finish} @lostpointercapture=${finish}>
    ${Array.from({ length: 15 }, (_, j) => svg`<path d=${'M' + 40 * (j + 1) + ' 0V100'} class="division"/>`)}
    <rect x=${6.4 * l} width=${6.4 * (r - l)} height="100" fill="currentColor" opacity=".15"/>
    <path d=${waveform(this.tone.left, 320)} fill="none" stroke="currentColor" stroke-width="1.5"/>
    <rect width=${6.4 * a} height="100" class="outside"/>
    <rect x=${6.4 * b} width=${6.4 * (100 - b)} height="100" class="outside"/>
    ${marks.map(marker)}
    </svg>`
  }
  private envelope(prefix: string) {
    const key = (s: string) => (prefix ? prefix + s : s.toLowerCase())
    const p = this.p
    const shape = p[prefix ? prefix + 'Curve' : 'ampCurve']!
    const pitch = prefix === 'pitch'
    const y = (value: number) => 69 - value * 0.56
    const initial = pitch ? y(p.pitchInitial!) : 69
    const peak = pitch ? y(p.pitchPeak!) : 13
    const sustain = y(p[key('Sustain')]!)
    const end = pitch ? y(p.pitchEnd!) : 69
    const a = 12 + Math.sqrt(p[key('Attack')]! / 5000) * 118,
      d = a + 25 + Math.sqrt(p[key('Decay')]! / 5000) * 165
    const r = 392 + Math.sqrt(p[key('Release')]! / 10000) * 200
    const segment = (x0: number, y0: number, x1: number, y1: number) => {
      if (!shape || y0 === y1) return `L${x1} ${y1}`
      let path = ''
      for (let j = 1; j <= 16; j++) {
        const t = j / 16
        path += 'L' + (x0 + t * (x1 - x0)).toFixed(2) + ' ' + (y0 + curve(t, shape) * (y1 - y0)).toFixed(2)
      }
      return path
    }
    const rise = (from: number, top: number) =>
      p[key('Attack')] ? segment(from, initial, top, peak) : `V${peak}H${top}`
    let path = 'M6 ' + initial + rise(6, a) + segment(a, peak, d, sustain)
    if (pitch && p.pitchLoop) {
      const top = d + ((a - 6) * (380 - d)) / (d - 6)
      path += 'V' + initial + rise(d, top) + segment(top, peak, 380, sustain)
    } else path += 'H380'
    path += segment(380, sustain, r, end) + 'H594'
    return html`<svg viewBox="0 0 600 84" class="envelope" preserveAspectRatio="none"><path d=${path} fill="none" stroke="currentColor" stroke-width="3"/>
      ${[
        [a, peak],
        [d, sustain],
        [380, sustain],
        [r, end],
      ].map(([x, y]) => svg`<circle cx=${x} cy=${y} r="5" fill="currentColor"/>`)}</svg>
     <div class="controls four">${['Attack', 'Decay', 'Sustain', 'Release'].map(s => this.slider(key(s), s, s === 'Sustain' ? '%' : ' ms'))}</div>`
  }
  private tuning() {
    const { pad, kit } = this
    const key = 'note' + pad
    const n = padNote(this.face.patch, pad)
    let committed = n
    const commit = (e: Event) => {
      const input = e.currentTarget as HTMLInputElement
      if (!input.isConnected || this.pad !== pad || this.kit !== kit) return
      if (!input.validity.valid || !Number.isInteger(input.valueAsNumber)) {
        input.value = String(committed)
        return
      }
      if (input.valueAsNumber === committed) return
      this.silence()
      this.last = ''
      this.face.change({ [key]: input.valueAsNumber }, { preset: kit, [key]: committed })
      committed = input.valueAsNumber
    }
    return html`<div class="tuning">
      <label class="note" data-control=${key}><span>Note</span><input type="number" aria-label="Incoming note" min="0" max="127" step="1" .value=${String(n)}
      @change=${commit} @blur=${commit}
      @keydown=${(e: KeyboardEvent) => {
        if (e.isComposing || (e.key !== 'Enter' && e.key !== 'Escape')) return
        e.preventDefault()
        e.stopPropagation()
        const input = e.currentTarget as HTMLInputElement
        if (e.key === 'Escape') input.value = String(n)
        input.blur()
      }}></label>
      ${this.pick('group', 'Choke', ['Off', '1', '2', '3', '4', '5', '6', '7', '8'])}
      ${this.slider('transpose', 'Pitch', ' st')}
      </div>`
  }
  private time(p: Patch) {
    const boundaries = cuts(p)
    const i = p.pick ? Math.min(p.chop! - 1, this.playedSlice ?? 0) : p.slice! - 1
    const { left, rate } = this.tone
    const at = (j: number) => p.start! + ((p.end! - p.start!) * boundaries[j]!) / 100
    const [from, to] = region(left, {
      ...settingsFor({ mode: p.play === 2 ? 1 : 0, snap: p.snap! }),
      start: at(i),
      end: at(i + 1),
    })
    return { from, to, ms: ((to - from) * 1000) / rate }
  }
  private warp(p: Patch) {
    const { from, to } = this.time(p)
    const { left: source, rate } = this.tone
    if (this.trace?.source !== source || this.trace.from !== from || this.trace.to !== to) {
      this.trace = { source, from, to, peaks: columns(source.subarray(from, to), Math.min(1920, to - from)) }
    }
    const change = this.edits()
    return timeControls(
      { ...p, start: 0, end: 100, mode: p.play === 2 ? 1 : 0 },
      Math.max(1, Math.round(((to - from) * toneRate) / rate)),
      edit => {
        if (this.p !== p || !this.isConnected) return
        change(edit)
      },
      this.trace.peaks,
      this.face.tempo,
      this.warpDrag.bind(p),
    )
  }
  private controls() {
    const p = this.p
    const change = this.edits()
    switch (this.tab) {
      case 'Warp': {
        return html`<div class="ow-controls">${this.warp(p)}</div>`
      }
      case 'Loop': {
        const { ms } = this.time(p)
        const at = (key: string) => Number(((ms * p[key]!) / 100).toFixed(2))
        return html`<div class="tools">${this.playback()}${this.toggle('pingPong')}${this.toggle('playTail', 'Release tail')}</div>
        <div class="loopRead"><b>${at('loopStart')} ms</b><span>← ${Number((at('loopEnd') - at('loopStart')).toFixed(2))} ms →</span><b>${at('loopEnd')} ms</b></div>
        <div class="controls pairs">${this.slider('loopStart', undefined, '%')}${this.slider('loopEnd', undefined, '%')}
        ${this.slider('seam', 'Crossfade', ' ms')}${this.slider('release', undefined, ' ms')}</div>
        <div class="tools">${this.toggle('snap', 'Zero crossing')}</div>`
      }
      case 'Chop':
        return html`<div class="tools"><button @click=${() => change({ chop: Math.max(2, p.chop!) })}>Even cuts</button>
       <button @click=${() => {
         const n = Math.max(2, p.chop!)
         change(
           {
             ...detectCuts(this.tone.left, { ...p, chop: n }),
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
             html`<button aria-pressed=${String(p.pick ? (this.playedSlice ?? 0) === i : p.slice === i + 1)} @click=${() => change({ slice: i + 1, pick: 0 })}>${digits(i + 1)}</button>`,
         )}</div>
       <div class="controls">${this.slider('chop')}${p.pick ? this.slider('sensitivity', 'Velocity gate') : this.slider('slice')}${this.slider('seed')}${this.slider('jitter', undefined, '%')}${this.slider('drift', undefined, ' ct')}${this.toggle('reverse')}</div>
       ${
         (p.chop ?? 1) > 1
           ? html`<div role="group" aria-label="Slice amp envelope">
         <div class="tools"><b>Slice amp</b>${this.slider('ampCurve', 'Curve')}</div>
         ${this.envelope('')}
       </div>`
           : nothing
       }`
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
         ${this.pick(k + 'Source', 'Source ' + (i + 1), modulationSources)}${this.pick(k + 'Target', 'Target ' + (i + 1), padTargets)}${this.slider(k + 'Depth', 'Amount ' + (i + 1))}</div>`
       })}</div>`
      }
      case 'Velocity':
        return html`<div class="velocity"><svg viewBox="0 0 130 106" role="img" aria-label="Velocity response">
      <path d="M1 1V104H129 M1 52H129 M65 1V104" fill="none" stroke="#475760"/>
      <path d=${Array.from({ length: 127 }, (_, i) => (i ? 'L' : 'M') + (i + 1) + ' ' + (104 - response(p, i + 1) * 0.8)).join('')} stroke="currentColor" stroke-width="2" fill="none"/></svg>
      <div class="controls">${this.slider('curve', 'Curve')}${this.slider('sensitivity', 'Velocity gate')}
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
     <output ${ref(this.readout)}></output></header>
    <div class="layout"><div>${guard([this.kit, this.pad, ...rows.map(i => padNote(this.face.patch, i))], () => this.pads())}<footer>${waterfallMark}</footer></div>
     ${keyed(
       [this.face.channel, this.kit, this.pad].join('/'),
       html`<div class="panel"><div class="title"><b>${digits(this.pad + 1)}</b><strong>${this.label}</strong><span>${linked.length ? 'WITH ' + linked.map(i => digits(i + 1)).join(' · ') : ''}</span>
     <span>${Math.round((this.tone.left.length * 1000) / this.tone.rate)} ms</span></div>
     ${this.tuning()}${this.scope()}
     <nav>${tabs.map(
       tab =>
         html`<button aria-pressed=${String(this.tab === tab)} @click=${() => {
           this.warpDrag.finish()
           this.marker = undefined
           this.tab = tab
           this.requestUpdate()
         }}>${tab}${(tab === 'Warp' && p.warp) || (tab === 'Loop' && p.play === 2) || (tab === 'Filter' && p.filter) || (tab === 'Chop' && p.chop! > 1) ? ' •' : ''}</button>`,
     )}</nav>
     ${this.controls()}</div>`,
     )}
    </div></section>`
  }
}
export function registerPads() {
  if (!customElements.get('legowelt-drum')) customElements.define('legowelt-drum', LegoweltDrum)
}

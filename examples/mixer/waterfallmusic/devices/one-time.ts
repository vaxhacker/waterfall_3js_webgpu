import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { css, html, nothing, type TemplateResult } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { rangeInput } from '@waterfallsim/sdk/controls'
import { toneRate } from '@waterfallmusic/sdk/devices/one-tones'
import { waveDials } from '@waterfallmusic/sdk/devices/one-model'
import type { Patch } from '@waterfallmusic/sdk/devices/types'

// Both instruments render a whole part when the host saves an edit. Let
// the timing map (and a held pad) follow both fingers until the last lift.
// A recalled patch owns the controls even if the old pointer keeps moving.
export class WarpGesture {
  private drag?: {
    start: Patch
    edit: Patch
    pointers: Map<number, string>
    events: AbortController
    cancelled: boolean
  }

  constructor(
    private readonly redraw: () => void,
    private readonly save: (values: Patch, expected: Patch) => void,
    private readonly context: readonly string[] = ['tone', 'mode', 'warp', 'warpStyle'],
  ) {}

  get active() {
    return !!this.drag
  }
  // Bind the host patch, which can differ from the trimmed display values.
  // Only the shared Warp group handles its pointer and edit events.
  bind(patch: Patch) {
    return {
      begin: (e: PointerEvent) => this.begin(e, patch),
      stage: (values: Patch) => this.stage(values),
    }
  }
  private begin(e: PointerEvent, patch: Patch) {
    const input = e.target
    if (e.button !== 0 || !(input instanceof HTMLInputElement) || input.type !== 'range') return
    const key = input.closest<HTMLElement>('.ow-time [data-field]')?.dataset.field
    if (!key) return
    if (!this.drag) {
      const events = new AbortController()
      this.drag = { start: patch, edit: {}, pointers: new Map(), events, cancelled: false }
      const options = { signal: events.signal, capture: true }
      window.addEventListener('pointerup', this.finish, options)
      window.addEventListener('pointercancel', this.finish, options)
      window.addEventListener('blur', () => this.finish(), { signal: events.signal })
    }
    this.drag.pointers.set(e.pointerId, key)
  }
  // The caller supplies a fresh, normalized copy for display only.
  preview(patch: Patch) {
    const drag = this.drag
    if (!drag || drag.cancelled) return
    const keys = [...this.context, ...drag.pointers.values(), ...Object.keys(drag.edit)]
    if (keys.some(key => patch[key] !== drag.start[key])) {
      drag.cancelled = true
      return
    }
    Object.assign(patch, drag.edit)
    return drag.edit
  }
  private stage(values: Patch) {
    const drag = this.drag
    if (!drag) return false
    const [key, ...more] = Object.keys(values)
    // A second finger can reset both markers while the first is down.
    // The saved patch may already be centered, so no host redraw is due.
    if (values.warpAnchor !== undefined && values.warpTarget !== undefined) {
      drag.cancelled = true
      this.redraw()
      return false
    }
    if (!key || more.length || !Array.from(drag.pointers.values()).includes(key)) return false
    if (!drag.cancelled) Object.assign(drag.edit, values)
    this.redraw()
    return true
  }
  cancel() {
    this.drag?.events.abort()
    delete this.drag
  }
  readonly finish = (e?: PointerEvent) => {
    const drag = this.drag
    if (!drag || (e && (!drag.pointers.delete(e.pointerId) || drag.pointers.size))) return
    this.cancel()
    const expected: Patch = {}
    const values: Patch = {}
    for (const [key, value] of Object.entries(drag.edit)) {
      const original = drag.start[key]
      if (original === undefined || original === value) continue
      expected[key] = original
      values[key] = value
    }
    if (!drag.cancelled && Object.keys(values).length) {
      // A recall can reach the rack between the last paint and pointerup.
      // Check the same fields at the instant the host accepts the edit.
      for (const key of this.context) {
        const value = drag.start[key]
        if (value !== undefined) expected[key] = value
      }
      this.save(values, expected)
    }
    this.redraw()
  }
}

const minBeats = 1 / 16,
  maxBeats = 256
const modes = ['Off', 'Preserve', 'Fit beats', 'Re-pitch', 'Stretch']
const styles = ['Tones', 'Texture', 'Beats', 'Retrig', 'Cloud', 'Mirror']
const divisions = [
  1 / 16,
  1 / 8,
  1 / 4,
  1 / 2,
  3 / 4,
  1,
  1.5,
  2,
  3,
  4,
  6,
  8,
  12,
  16,
  24,
  32,
  48,
  64,
  96,
  128,
  192,
  256,
]
const lengths = ['1/64 note', '1/32 note', '1/16 note', '1/8 note', 'Dotted 1/8', '1 beat', 'Dotted 1/4']
const snap = (v: number) => Math.max(minBeats, Math.min(maxBeats, Math.round(v * 16) / 16))
const time = (s: number) => (s <= 0 ? '—' : s < 1 ? `${Math.round(s * 1000)} ms` : `${s.toFixed(2)} s`)

// Material choices apply a single edit. No profile ID enters the
// patch, and manual changes immediately show up as Custom.
const profiles: [string, Patch][] = [
  ['Solo voice', { warpStyle: 0, grainMs: 37, warpQuality: 2, warpProtect: 42 }],
  ['Sub bass', { warpStyle: 0, grainMs: 92, warpQuality: 2, warpProtect: 18 }],
  ['Plucked string', { warpStyle: 0, grainMs: 28, warpQuality: 1, warpProtect: 72 }],
  ['Electric keys', { warpStyle: 0, grainMs: 54, warpQuality: 1, warpProtect: 50 }],
  ['Strings', { warpStyle: 1, grainMs: 84, warpQuality: 2, warpProtect: 15 }],
  ['Soft pad', { warpStyle: 1, grainMs: 115, warpQuality: 1, warpProtect: 0 }],
  ['Tape hiss', { warpStyle: 1, grainMs: 32, warpQuality: 0, warpProtect: 0 }],
  ['Kick drum', { warpStyle: 2, grainMs: 64, warpQuality: 2, warpProtect: 95 }],
  ['Snare', { warpStyle: 2, grainMs: 25, warpQuality: 1, warpProtect: 86 }],
  ['Hi-hats', { warpStyle: 2, grainMs: 12, warpQuality: 0, warpProtect: 75 }],
  ['Breaks', { warpStyle: 2, grainMs: 38, warpQuality: 2, warpProtect: 68 }],
  ['Ratchet', { warpStyle: 3, grainMs: 72, warpRepeats: 3, warpGate: 57 }],
  ['Bit roll', { warpStyle: 3, grainMs: 14, warpRepeats: 8, warpGate: 82 }],
  ['Skip', { warpStyle: 3, grainMs: 116, warpRepeats: 2, warpGate: 34 }],
  ['Mist', { warpStyle: 4, grainMs: 102, warpDensity: 7, warpSpray: 112, warpDrift: 8 }],
  ['Dust', { warpStyle: 4, grainMs: 22, warpDensity: 3, warpSpray: 65, warpDrift: 75 }],
  ['Glass', { warpStyle: 5, grainMs: 42, warpReverse: 50 }],
  ['Backscatter', { warpStyle: 5, grainMs: 110, warpReverse: 100 }],
]
const controls = new Map(waveDials.map(d => [d.key, d]))

export function mapTime(x: number, anchor: number, target: number) {
  return x <= anchor ? (x * target) / anchor : target + ((x - anchor) * (100 - target)) / (100 - anchor)
}

// Draw the actual trim in playback order. The lower trace remaps the same
// peak envelope, not synthesized audio. Inverse lookup avoids holes even
// when an interval expands to nearly the entire display.
function timeTrace(p: Patch, peaks: Float32Array | undefined, anchor: number, target: number) {
  const count = 384
  const paths = ['', '']
  if (peaks) {
    const { start = 0, end = 100 } = p
    const from = (start / 100) * peaks.length
    const width = ((end - start) / 100) * peaks.length
    const at = (x: number) => Math.min(peaks.length - 1, Math.floor(from + width * (p.reverse ? 1 - x : x)))
    for (let row = 0; row < 2; row++) {
      let previous = at(0)
      for (let i = 0; i < count; i++) {
        const x = (i + 1) / count
        const next = at(row ? mapTime(100 * x, target, anchor) / 100 : x)
        let peak = 0
        for (let j = Math.min(previous, next); j <= Math.max(previous, next); j++)
          peak = Math.max(peak, peaks[j]!)
        const y = row ? 65 : 15
        const height = Math.max(0.6, Math.round(Math.min(1, Math.sqrt(peak)) * 14))
        paths[row] += `M${i + 0.5} ${y - height}v${2 * height}`
        previous = next
      }
    }
  }
  let mesh = ''
  for (let n = 1; n < 16; n++) {
    const x = (n * count) / 16
    mesh += `M${x} 25L${mapTime(n * 6.25, anchor, target) * 3.84} 55`
  }
  return html`<div class="wt-trace" aria-hidden="true">
    <svg viewBox="0 0 384 80" preserveAspectRatio="none">
      <path d=${paths[0]} stroke="var(--wt-sky)"/>
      <path d=${paths[1]} stroke="var(--wt-amber)"/>
      <path d=${mesh} stroke="#95c7ed" opacity=".36" stroke-width=".7"/>
      <path d=${`M${anchor * 3.84} 17L${target * 3.84} 63`} stroke="#fbfcff" stroke-width="1.6" vector-effect="non-scaling-stroke"/>
    </svg>
    <i class="wt-head" aria-hidden="true"><span></span><span></span></i>
  </div>`
}

// Only the host owns tempo. Beat lengths stay in beats and free stretching stays in seconds.
export function timeControls(
  p: Patch,
  length: number,
  save: (p: Patch) => void,
  peaks?: Float32Array,
  tempo?: number,
  gesture?: ReturnType<WarpGesture['bind']>,
): TemplateResult {
  const change = (values: Patch) => {
    if (!gesture?.stage(values)) save(values)
  }
  const mode = p.warp ?? 0
  const beats = p.warpBeats ?? 4
  const source = ((length / toneRate) * ((p.end ?? 100) - (p.start ?? 0))) / 100
  const sync = mode === 2 || mode === 3
  const granular = mode === 1 || mode === 2 || mode === 4
  const clock = tempo && tempo > 0 && Number.isFinite(tempo) ? tempo : 0
  const fit = clock && source > 0 ? snap(2 ** Math.round(Math.log2((source * clock) / 60))) : 0
  const syncedLength = clock ? (beats * 60) / clock : beats
  const output = mode === 4 ? (source * (p.warpRatio ?? 100)) / 100 : sync ? syncedLength : source
  const offset = mode === 3 && fit ? 12 * Math.log2(source / output) : 0
  const beatLabel = (v: number) => Number(v.toFixed(4)) + (v === 1 ? ' beat' : ' beats')
  const duration = sync && !clock ? beatLabel : time
  const anchor = p.warpAnchor ?? 50,
    target = p.warpTarget ?? 50
  const mapped = (x: number) => (granular ? mapTime(x, anchor, target) : x)
  const start = p.linkStart ? 0 : (p.loopStart ?? 0)
  const end = p.loopEnd ?? 100
  const overlap = p.pingPong || !source ? 0 : Math.min((end - start) * 0.45, (p.seam ?? 0) / (10 * source))
  const repeat = ((mapped(end) - mapped(start + overlap)) * output * (p.pingPong ? 2 : 1)) / 100
  const style = p.warpStyle ?? 0
  const profile = profiles.findIndex(([, edit]) => Object.entries(edit).every(([k, v]) => p[k] === v))
  const slider = (key: string, label: string, unit: string, tip: string) => {
    const { min, max, step, value: base, label: name } = controls.get(key)!
    const value = p[key] ?? base
    return html`<label class="wt-grain" data-field=${key} title=${tip}>
      ${label} <b>${value}${unit}</b>
      ${rangeInput({ label: name, value, min, max, step, unit, tip, change: v => change({ [key]: v }) })}
    </label>`
  }
  const ratio = p.warpRatio ?? 100
  const stretch = (n: number) => {
    const warpRatio = Math.max(25, Math.min(800, Math.round(n * 10) / 10))
    if (warpRatio !== ratio) change({ warpRatio })
  }
  const shape = () => {
    if (style === 3)
      return html`
      ${slider('warpRepeats', 'Repeats', '×', 'Replay this slice before jumping to the next clock position')}
      ${slider('warpGate', 'Gate', '%', 'Sounding portion of each pulse')}`
    if (style === 4)
      return html`
      ${slider('warpDensity', 'Density', '×', 'Number of simultaneous grains')}
      ${slider('warpSpray', 'Spray', ' ms', 'Random shift either side of the source clock')}
      ${slider('warpDrift', 'Drift', ' ct', 'Independent pitch deviation for each grain in cents')}`
    if (style === 5) return slider('warpReverse', 'Reverse mix', '%', 'Blend forward and backwards grains')
    return html`
      ${slider('warpProtect', 'Protect', '%', 'Sensitivity to attacks. Zero disables onset detection')}
      <label class="wt-quality">Quality
        ${choiceMenu(
          html,
          {
            label: 'Alignment quality',
            choices: ['Draft', 'Normal', 'Fine'],
          },
          p.warpQuality ?? 1,
          warpQuality => change({ warpQuality }),
        )}
      </label>`
  }

  const setLength = (v: number) => {
    const rounded = snap(v)
    if (rounded !== beats) change({ warpBeats: rounded })
  }
  // Source BPM is another way to enter the trim's beat count. It never writes a tempo.
  const edit = (rate = false) => {
    const display = (v: number) => (rate ? Number(((60 * v) / source).toFixed(2)) : v)
    const title = rate
      ? 'Set the beat count from the original recording speed, rounded to the nearest 1/16 beat'
      : 'Length in quarter-note beats, adjustable in 1/16 beat steps'
    return html`<label class="wt-entry" title=${title}>${rate ? 'Source BPM' : 'Beats'}
      <input type="number" aria-label=${rate ? 'Source BPM' : 'Warp beats'} aria-description=${title}
        inputmode="decimal" required .value=${String(display(beats))} min=${display(minBeats)}
        max=${display(maxBeats)} step=${rate ? 'any' : minBeats}
        @change=${(e: Event) => {
          const field = e.currentTarget as HTMLInputElement
          const v = field.valueAsNumber
          const count = v > 0 && Number.isFinite(v) ? snap(rate ? (v * source) / 60 : v) : beats
          field.value = String(display(count))
          setLength(count)
        }}
        @keydown=${(e: KeyboardEvent) => {
          if (e.key !== 'Enter' && e.key !== 'Escape') return
          e.preventDefault()
          e.stopPropagation()
          const field = e.currentTarget as HTMLInputElement
          if (e.key === 'Escape') field.value = String(display(beats))
          field.blur()
        }}>
    </label>`
  }
  const marker = (input: boolean) => {
    const name = input ? 'Source' : 'Output'
    const key = input ? 'warpAnchor' : 'warpTarget'
    const value = input ? anchor : target
    const tip = input ? 'Pick a point in the trimmed sound' : 'Place that point in the stretched sound'
    return html`<label class="wt-point" data-field=${key} title=${tip}>
      <span>${name}</span><b>${value.toFixed(1)}%</b>
      ${rangeInput({
        label: `${name} marker`,
        value,
        min: 5,
        max: 95,
        step: 0.1,
        unit: '%',
        tip,
        change: v => change({ [key]: v }),
      })}
      <small>${input ? time((source * value) / 100) : duration((output * value) / 100)}</small>
    </label>`
  }

  return html`<div class="ow-time" role="group" aria-label="Warp" ?data-on=${mode !== 0}
      @pointerdown=${gesture?.begin}>
    <div class="wt-row">
      <label class="wt-mode"><i></i>Warp
        ${choiceMenu(
          html,
          {
            label: 'Warp mode',
            choices: modes,
          },
          mode,
          warp => change({ warp }),
        )}
      </label>
      <div class="wt-status" title="Trimmed tone and nominal playback time at the root note">
        <span>Trim <b>${time(source)}</b></span>
        <span>${mode === 3 ? 'Nominal' : 'Out'} <b>${mode ? duration(output) : 'Key speed'}</b></span>
        ${mode === 3 && fit ? html`<span>Shift <b>${offset > 0 ? '+' : ''}${offset.toFixed(1)} st</b></span>` : nothing}
        ${mode && p.mode === 1 ? html`<span title="Approximate return time, before zero-crossing snap and key speed">Repeat ≈ <b>${duration(repeat)}</b></span>` : nothing}
        ${clock ? html`<span><b>${Number(clock.toFixed(2))}</b> BPM</span>` : nothing}
      </div>
      ${
        fit
          ? html`<button type="button" class="wt-fit" aria-label="Fit to tempo"
        title=${`Fit the trim to ${beatLabel(fit)} at the project tempo`}
        @click=${() => change({ warp: mode === 3 ? 3 : 2, warpBeats: fit })}>Fit <span>${beatLabel(fit)}</span></button>`
          : nothing
      }
      ${
        mode === 4
          ? html`<div class="wt-length wt-percent">
        ${slider('warpRatio', 'Stretch', '%', 'Duration relative to the trim, independent of pitch and project tempo')}
        <button type="button" aria-label="Halve stretch" ?disabled=${ratio <= 25} @click=${() => stretch(ratio / 2)}>½</button>
        <button type="button" aria-label="Original duration" ?disabled=${ratio === 100} @click=${() => stretch(100)}>1×</button>
        <button type="button" aria-label="Double stretch" ?disabled=${ratio >= 800} @click=${() => stretch(ratio * 2)}>2×</button>
      </div>`
          : nothing
      }


      ${
        sync
          ? html`<div class="wt-sync" ?data-fit=${!!fit}>
        <div class="wt-length">
          ${edit()}
          <button type="button" aria-label="Halve beats" title="Halve beats" ?disabled=${beats <= minBeats}
            @click=${() => setLength(beats / 2)}>½</button>
          <button type="button" aria-label="Double beats" title="Double beats" ?disabled=${beats >= maxBeats}
            @click=${() => setLength(beats * 2)}>×2</button>
        </div>
        ${choiceMenu(
          html,
          {
            label: 'Musical length',
            choices: divisions.map((n, i) => lengths[i] ?? n + ' beats'),
            placeholder: 'Custom',
          },
          divisions.indexOf(beats),
          i => setLength(divisions[i]!),
        )}
        ${fit ? edit(true) : nothing}
      </div>`
          : nothing
      }
    </div>
    ${
      granular
        ? html`<div class="wt-tail">
      <div class="wt-grains">
        <div class="wt-options">
          <label>Algorithm
            ${choiceMenu(html, { label: 'Warp style', choices: styles }, style, warpStyle => change({ warpStyle }))}
          </label>
          <label>Material
            ${choiceMenu(
              html,
              {
                label: 'Stretch material',
                choices: profiles.map(([name]) => name),
                placeholder: 'Custom',
              },
              profile,
              i => change(profiles[i]![1]),
            )}
          </label>
        </div>
        <div class="wt-shape" data-style=${style}>
          ${slider('grainMs', style === 3 ? 'Slice' : 'Grain', ' ms', style === 3 ? 'Length of each pulse' : 'Length of each grain')}
          ${shape()}
        </div>
      </div>
      <div class="wt-map">
        ${guard([peaks, p.start, p.end, p.reverse, anchor, target], () => timeTrace(p, peaks, anchor, target))}
        ${marker(true)}${marker(false)}
        <button type="button" class="wt-reset" aria-label="Reset markers" title="Center both timing markers"
          ?disabled=${anchor === 50 && target === 50}
          @click=${() => change({ warpAnchor: 50, warpTarget: 50 })}>Reset</button>
      </div>
    </div>`
        : nothing
    }
  </div>`
}

export const timeStyles = css`
 .ow-time{
  --wt-sky:var(--ow-mint);--wt-amber:var(--ow-gold);
  display:grid;grid-template-columns:minmax(0,1fr);gap:4px;padding:4px 6px;margin:0 0 5px;
  background:linear-gradient(110deg,#435263,#2b3848 52%,#293543);
  border:1px solid #121e2b;border-radius:3px;box-shadow:inset 0 1px #c8d9e749,0 1px #b2d0e72b;
  font:600 11px/1.15 system-ui,sans-serif;color:#dce9f5
 }
 .wt-row,.wt-mode,.wt-status,.wt-length,.wt-entry,.wt-grains{
  display:flex;align-items:center;min-width:0;gap:5px
 }
 .wt-row{flex-wrap:wrap;gap:4px 7px}
 .wt-mode{font-weight:800;text-transform:uppercase;letter-spacing:.06em}
 .wt-mode i{width:7px;height:7px;border-radius:50%;background:#192735;box-shadow:0 1px #899aaa,inset 0 1px 2px #030c1b}
 .ow-time[data-on] .wt-mode i{background:var(--wt-amber);box-shadow:0 0 6px #ffca688f,0 0 0 1px #253137}
 .ow-controls .ow-time :is(select, music-dropdown,button,input[type=number]){
  min-height:26px;padding:3px 6px;font:600 11px/1.2 var(--ow-mono);letter-spacing:0
 }
 .ow-controls .ow-time button{flex:none}
 .ow-controls .ow-time .wt-mode :is(select, music-dropdown){color:var(--wt-amber);width:105px}
 .wt-status,.wt-trace,.ow-time input[type=number]{
  background:var(--ow-ink);border:1px solid #0d1620;border-radius:3px;
  box-shadow:inset 0 2px 4px #07101899,0 1px #e1f2ff29
 }
 .wt-status{flex:1 1 279px;justify-content:space-evenly;padding:4px 5px;gap:4px 9px;min-height:26px;
  font:600 10px/1.25 var(--ow-mono);color:#b6ccdd;flex-wrap:wrap}
 .wt-status span,.wt-entry{white-space:nowrap}
 .wt-status b,.wt-point b,.wt-grain b{color:var(--wt-amber);font:600 11px/1.2 var(--ow-mono)}
 .wt-status span:first-child b,.wt-status span:last-child b{color:var(--wt-sky)}
 .wt-sync{flex:1 1 455px;display:grid;grid-template-columns:minmax(174px,1fr) minmax(112px,.65fr);align-items:center;gap:5px}
 .wt-sync[data-fit]{grid-template-columns:minmax(174px,1fr) minmax(112px,.7fr) minmax(150px,.9fr)}
 .wt-length{gap:3px}
 .wt-entry{flex:1}
 .ow-controls .ow-time .wt-length button{min-width:32px;font-size:13px}
 .ow-controls .ow-time input[type=number]{
  color:var(--wt-amber);width:78px;flex:1;min-width:0;appearance:textfield;text-align:center;font-size:12px
 }
 .ow-time input[type=number]::-webkit-inner-spin-button{appearance:none}
 .wt-tail{display:grid;grid-template-columns:minmax(365px, .9fr) minmax(0, 1.32fr);gap:10px;
  border-top:1px solid #13202c;box-shadow:inset 0 1px #a8c6dc35;padding:7px 2px 2px}
 .wt-grains{display:grid;gap:6px;align-items:stretch;grid-template-columns:minmax(0,1fr)}
 .wt-percent{flex:1 1 320px;gap:4px}
 .wt-options,.wt-shape{display:grid;grid-template-columns:1fr 1.12fr;gap:9px;min-width:0}
 .wt-options label,.wt-quality{display:flex;align-items:center;gap:6px;min-width:0}
 .wt-options :is(select, music-dropdown),.wt-quality :is(select, music-dropdown){flex:1;min-width:0}
 .ow-controls .ow-time .wt-options label:first-child :is(select, music-dropdown){color:var(--wt-sky)}
 .wt-shape{grid-template-columns:repeat(auto-fit,minmax(90px,1fr));align-items:end}
 .wt-shape[data-style="4"]{grid-template-columns:repeat(4,minmax(0,1fr))}
 .wt-grain,.wt-quality{flex:1;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px;min-width:0}
 .wt-quality{grid-template-columns:minmax(0,1fr);gap:0}
 .wt-grain input{grid-column:1/-1}
 .wt-map{display:grid;grid-template-columns:49px minmax(0,1fr) 58px;grid-template-rows:1fr 1fr;
  position:relative;gap:0 7px;align-items:center;min-width:0;font:600 10px/1.2 var(--ow-mono)}
 .wt-point{display:contents;--pin:var(--wt-sky)}
 .wt-point[data-field=warpTarget]{--pin:var(--wt-amber)}
 .wt-point span,.wt-point b{grid-column:1;grid-row:1;position:relative;color:var(--pin)}
 .wt-point span{bottom:7px;text-transform:uppercase;letter-spacing:.07em}
 .wt-point b{top:7px;font-size:12px}
 .wt-point[data-field=warpTarget] :is(b,span,input){grid-row:2}
 .wt-point small{grid-column:3;grid-row:1;text-align:center;font:600 10px/1 var(--ow-mono);color:var(--pin);align-self:start}
 .wt-point[data-field=warpTarget] small{grid-row:2;align-self:end}
 .wt-map .wt-reset{grid-column:3;grid-row:1/3}
 .wt-trace,.wt-map input{grid-column:2;grid-row:1;min-width:0}
 .wt-trace{position:relative;grid-row:1/3;height:100%;min-height:78px;overflow:hidden;
  background:linear-gradient(90deg,#36546a78 1px,transparent 1px) 0 0 / 6.25% 100%,
   linear-gradient(90deg,#5b768e77 1px,transparent 1px) 0 0 / 25% 100%,
   linear-gradient(#143144,#07131f 46%,#07131f 55%,#302a21)}
 .wt-trace svg{position:absolute;inset:0;width:100%;height:100%;min-height:0;opacity:.88}
 /* Keep the source and output on separate transforms. Their carriers
    span the plot, so the percentages still follow its width after a resize. */
 .wt-head{display:none}
 [data-playing] .wt-head{display:contents}
 [data-playing] .wt-head span{
  position:absolute;pointer-events:none;inset:0 0 auto;height:42%;
  transform:translateX(var(--wt-source));will-change:transform
 }
 [data-playing] .wt-head span:last-child{top:auto;bottom:0;transform:translateX(var(--wt-output))}
 [data-playing] .wt-head span::before{
  content:'';position:absolute;inset-block:0;left:-1px;width:2px;
  background:#fff;box-shadow:0 0 5px #aff,0 0 11px 2px #83fbff
 }
 [data-playing] .wt-head span:last-child::before{box-shadow:0 0 5px #ffb,0 0 12px 2px #ffbb5a}
 .ow-time input[type=range]{
  position:relative;appearance:none;color:var(--pin,var(--wt-amber));width:100%;height:20px;
  padding:0;margin:0;min-width:0;background:linear-gradient(#7a8c9f,#304052) center/100% 2px no-repeat;
  cursor:ew-resize;touch-action:none
 }
 .ow-time .wt-map input[type=range]{background:none;height:100%;width:calc(90% + 12px);max-width:100%;justify-self:center}
 .ow-time input[type=range]::-webkit-slider-thumb{
   appearance:none;width:12px;height:14px;background:linear-gradient(#fff6,transparent 45%),currentColor;
   box-shadow:0 1px 2px #000a;border:1px solid #121b24;border-radius:2px
 }
 .ow-time input[type=range]::-moz-range-thumb{
   width:10px;height:12px;background:currentColor;border:1px solid #121b24;border-radius:2px
 }
 @container wave (width < 1030px){
  .wt-sync{flex:1 1 100%;grid-template-columns:1fr minmax(110px,.7fr)}
  .wt-status{flex-basis:264px}
 }
 @container wave (width < 810px){
  .wt-tail{grid-template-columns:minmax(0,1fr);gap:6px}
  .wt-map{grid-row:1}
 }
 @container wave (width < 590px){
  .wt-mode{flex:1}
  .ow-controls .ow-time .wt-mode :is(select, music-dropdown){flex:auto}
  .wt-status{order:1;flex-basis:100%}
  .wt-sync,.wt-sync[data-fit]{order:2;grid-template-columns:minmax(0,1fr)}
  .wt-length{grid-column:1/-1}
  .ow-controls .ow-time .wt-length button{min-width:38px}
  .wt-options label{display:grid;gap:2px}
  .wt-percent{order:2;flex-basis:100%}
  .wt-map{grid-template-columns:44px minmax(0,1fr) 54px;gap:0 4px}
  .wt-shape[data-style="4"]{grid-template-columns:repeat(2,minmax(0,1fr))}
 }
 @container wave (width < 370px){
  .wt-fit span{display:none}
  .wt-row{gap:4px}
  .wt-shape{gap:7px;grid-template-columns:repeat(auto-fit,minmax(80px,1fr))}
  .wt-shape[data-style="4"]{grid-template-columns:repeat(2,minmax(0,1fr))}
  .wt-grain{font-size:10px}
  .wt-status{justify-content:center}
  .ow-controls .ow-time .wt-entry input[type=number]{width:100%}
  .wt-status{gap:3px 6px}
  .wt-tail{gap:4px}
  .ow-controls .ow-time .wt-reset{font:600 10px/1.2 system-ui,sans-serif;white-space:normal;width:100%}
  .ow-controls .ow-time :is(select, music-dropdown,button,input[type=number]){padding-inline:3px}
 }
 @media(pointer:coarse){
  .ow-controls .ow-time :is(select, music-dropdown,button,input[type=number]){min-height:33px}
  .ow-time input[type=range]{height:30px}
 }
`

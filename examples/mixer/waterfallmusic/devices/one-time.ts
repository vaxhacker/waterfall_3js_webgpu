import { css, html, nothing, type TemplateResult } from 'lit'
import { indexedSelect, rangeInput, selectField } from '@waterfallsim/sdk/controls'
import type { Patch } from '@waterfallmusic/sdk/devices/types'

const minBeats = 1 / 16,
  maxBeats = 256
const modes = ['Off', 'Preserve', 'Fit beats', 'Re-pitch']
const styles = ['Tones', 'Texture', 'Beats']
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

// A trim has one musical length. Editing the source BPM sets this same length,
// rounded to the patch resolution. The transport clock is always read-only.
export function timeControls(
  p: Patch,
  length: number,
  tempo: number,
  change: (p: Patch) => void,
): TemplateResult {
  const mode = p.warp ?? 0
  const beats = p.warpBeats ?? 4
  const source = ((length / 48000) * ((p.end ?? 100) - (p.start ?? 0))) / 100
  const sync = mode === 2 || mode === 3
  const granular = mode === 1 || mode === 2
  const output = sync && tempo > 0 ? (beats * 60) / tempo : source
  const offset = output > 0 && source > 0 ? 12 * Math.log2(source / output) : 0
  const fit = snap(2 ** Math.round(Math.log2((source * tempo) / 60)))
  const bpm = (v: number) => (source > 0 ? Number(((60 * v) / source).toFixed(2)) : 0)
  const anchor = p.warpAnchor ?? 50,
    target = p.warpTarget ?? 50
  const mapped = (x: number) =>
    !granular
      ? x
      : x <= anchor
        ? (x * target) / anchor
        : target + ((x - anchor) * (100 - target)) / (100 - anchor)
  const start = p.linkStart ? 0 : (p.loopStart ?? 0)
  const end = p.loopEnd ?? 100
  const overlap = p.pingPong || !source ? 0 : Math.min((end - start) * 0.45, (p.seam ?? 0) / (10 * source))
  const repeat = ((mapped(end) - mapped(start + overlap)) * output * (p.pingPong ? 2 : 1)) / 100
  const grain = p.grainMs ?? 45
  const setLength = (v: number) => {
    const rounded = snap(v)
    if (rounded !== beats) change({ warpBeats: rounded })
  }
  const edit = (rate: boolean) => {
    const value = rate ? bpm(beats) : beats
    const title = rate
      ? 'Recording tempo sets the beat count to the nearest 1/16 beat'
      : 'Length in quarter-note beats, adjustable in 1/16 beat steps'
    return html`<label class="wt-entry" ?data-rate=${rate} title=${title}>${rate ? 'Source BPM' : 'Beats'}
      <input type="number" aria-label=${rate ? 'Source BPM' : 'Warp beats'} aria-description=${title}
        inputmode="decimal" required .value=${String(value)} min=${rate ? bpm(minBeats) : minBeats}
        max=${rate ? bpm(maxBeats) : maxBeats} step=${rate ? 'any' : minBeats}
        @change=${(e: Event) => {
          const field = e.currentTarget as HTMLInputElement
          const v = field.valueAsNumber
          const count = v > 0 && Number.isFinite(v) ? snap(rate ? (v * source) / 60 : v) : beats
          field.value = String(rate ? bpm(count) : count)
          setLength(count)
        }}
        @keydown=${(e: KeyboardEvent) => {
          if (e.key !== 'Enter' && e.key !== 'Escape') return
          e.preventDefault()
          e.stopPropagation()
          const field = e.currentTarget as HTMLInputElement
          if (e.key === 'Escape') field.value = String(value)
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
      <small>${time(((input ? source : output) * value) / 100)}</small>
    </label>`
  }

  return html`<div class="ow-time" role="group" aria-label="Warp" ?data-on=${mode !== 0}>
    <div class="wt-row">
      <label class="wt-mode"><i></i>Warp
        ${indexedSelect(
          {
            label: 'Warp mode',
            hint: 'Preserve keeps the original duration. Fit beats follows the clock. Re-pitch links pitch and speed.',
          },
          modes,
          mode,
          warp => change({ warp }),
        )}
      </label>
      <div class="wt-status" title="Trimmed recording and nominal playback time at the root note">
        <span>Trim <b>${time(source)}</b></span>
        <span>${mode === 3 ? 'Nominal' : 'Out'} <b>${mode ? time(output) : 'Key speed'}</b></span>
        ${mode === 3 ? html`<b title="Pitch shift from fitting the recording to the clock">${offset > 0 ? '+' : ''}${offset.toFixed(1)} st</b>` : nothing}
        ${mode && p.mode === 1 ? html`<span title="Approximate return time, before zero-crossing snap and key speed">Repeat ≈ <b>${time(repeat)}</b></span>` : nothing}
        <span><b>${Number(tempo.toFixed(2))}</b> BPM</span>
      </div>
      <button type="button" class="wt-fit" aria-label="Fit to tempo"
        title=${`Fit the trim to ${fit} ${fit === 1 ? 'beat' : 'beats'} at the project tempo`}
        @click=${() => change({ warp: mode === 3 ? 3 : 2, warpBeats: fit })}>Fit <span>${fit} ${fit === 1 ? 'beat' : 'beats'}</span></button>
      ${
        sync
          ? html`<div class="wt-sync">
        <div class="wt-length">
          ${edit(false)}
          <button type="button" aria-label="Halve beats" title="Halve beats" ?disabled=${beats <= minBeats}
            @click=${() => setLength(beats / 2)}>½</button>
          <button type="button" aria-label="Double beats" title="Double beats" ?disabled=${beats >= maxBeats}
            @click=${() => setLength(beats * 2)}>×2</button>
        </div>
        ${selectField(
          { label: 'Musical length', hint: 'Choose a note length or beat count' },
          html`
          ${divisions.includes(beats) ? nothing : html`<option .selected=${true} value=${beats}>Custom</option>`}
          ${divisions.map((n, i) => html`<option value=${n} .selected=${beats === n}>${lengths[i] ?? `${n} beats`}</option>`)}
        `,
          v => setLength(Number(v)),
        )}
        ${edit(true)}
      </div>`
          : nothing
      }
    </div>
    ${
      granular
        ? html`<div class="wt-tail">
      <div class="wt-grains">
        <label>Style
          ${indexedSelect({ label: 'Warp style' }, styles, p.warpStyle ?? 0, warpStyle => change({ warpStyle }))}
        </label>
        <label class="wt-grain" data-field="grainMs">
          Grain <b>${grain} ms</b>
          ${rangeInput({ label: 'Grain size', value: grain, min: 8, max: 120, step: 1, unit: 'ms', tip: 'Length of each grain', change: grainMs => change({ grainMs }) })}
        </label>
      </div>
      <div class="wt-map">
        <div class="wt-trace" aria-hidden="true">
          <svg viewBox="0 0 100 40" preserveAspectRatio="none">
            <line x1=${anchor} y1="10" x2=${target} y2="30" vector-effect="non-scaling-stroke" stroke-width="2" stroke="currentColor"/>
          </svg>
        </div>
        ${marker(true)}${marker(false)}
      </div>
      <button type="button" class="wt-reset" aria-label="Reset markers" title="Center both timing markers"
        ?disabled=${anchor === 50 && target === 50}
        @click=${() => change({ warpAnchor: 50, warpTarget: 50 })}>Reset markers</button>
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
 .wt-row,.wt-mode,.wt-status,.wt-length,.wt-entry,.wt-grains,.wt-grains>label:first-child{
  display:flex;align-items:center;min-width:0;gap:5px
 }
 .wt-row{flex-wrap:wrap;gap:4px 7px}
 .wt-mode{font-weight:800;text-transform:uppercase;letter-spacing:.06em}
 .wt-mode i{width:7px;height:7px;border-radius:50%;background:#192735;box-shadow:0 1px #899aaa,inset 0 1px 2px #030c1b}
 .ow-time[data-on] .wt-mode i{background:var(--wt-amber);box-shadow:0 0 6px #ffca688f,0 0 0 1px #253137}
 .ow-controls .ow-time :is(select,button,input[type=number]){
  min-height:26px;padding:3px 6px;font:600 11px/1.2 var(--ow-mono);letter-spacing:0
 }
 .ow-controls .ow-time button{flex:none}
 .ow-controls .ow-time .wt-mode select{color:var(--wt-amber);width:105px}
 .ow-controls .ow-time .wt-fit{min-width:42px;color:#d3f5ff}
 .wt-status,.wt-trace,.ow-time input[type=number]{
  background:var(--ow-ink);border:1px solid #0d1620;border-radius:3px;
  box-shadow:inset 0 2px 4px #07101899,0 1px #e1f2ff29
 }
 .wt-status{flex:1 1 279px;justify-content:space-evenly;padding:4px 5px;gap:4px 9px;min-height:26px;
  font:600 10px/1.25 var(--ow-mono);color:#b6ccdd;flex-wrap:wrap}
 .wt-status span,.wt-entry{white-space:nowrap}
 .wt-status b,.wt-point b,.wt-grain b{color:var(--wt-amber);font:600 11px/1.2 var(--ow-mono)}
 .wt-status span:first-child b,.wt-status span:last-child b{color:var(--wt-sky)}
 .wt-sync{flex:1 1 455px;display:grid;grid-template-columns:minmax(174px,1fr) 113px 158px;align-items:center;gap:5px}
 .wt-length{gap:3px}
 .wt-entry{flex:1}
 .ow-controls .ow-time .wt-length button{min-width:30px;font-size:13px}
 .ow-controls .ow-time input[type=number]{
  color:var(--wt-amber);width:78px;flex:1;min-width:0;appearance:textfield;text-align:center;font-size:12px
 }
 .ow-time input[type=number]::-webkit-inner-spin-button{appearance:none}
 .wt-tail{display:grid;align-items:center;grid-template-columns:minmax(240px,.7fr) minmax(0,1.4fr) auto;gap:7px}
 .wt-grains{gap:10px}
 .wt-grain{flex:1;display:grid;grid-template-columns:1fr auto;gap:2px;min-width:0}
 .wt-grain input{grid-column:1/-1}
 .wt-map{display:grid;grid-template-columns:40px 39px minmax(0,1fr) 62px;column-gap:5px;align-items:center;min-width:0}
 .wt-point{display:contents;--pin:var(--wt-sky)}
 .wt-point[data-field=warpTarget]{--pin:var(--wt-amber)}
 .wt-point b,.wt-point small{text-align:right;font:600 11px/1 var(--ow-mono);color:var(--pin)}
 .wt-point small{color:#d3e5f4}
 .wt-trace,.wt-map input{grid-column:3;grid-row:1;min-width:0}
 .wt-trace{position:relative;min-height:0;grid-row:1/3;height:100%;color:#edf8ffb8;
  background:linear-gradient(90deg,#36546a78 1px,transparent 1px) 0 0 / 6.25% 100%,
    linear-gradient(90deg,#5b768e77 1px,transparent 1px) 0 0 / 25% 100%,var(--ow-ink)}
 .ow-time .wt-trace svg{position:absolute;inset:0;width:100%;height:100%;min-height:0}
 .wt-point[data-field=warpTarget] input{grid-row:2}
 .ow-time input[type=range]{
  position:relative;appearance:none;color:var(--pin,var(--wt-amber));width:100%;height:20px;
  padding:0;margin:0;min-width:0;background:linear-gradient(#7a8c9f,#304052) center/100% 2px no-repeat;
  cursor:ew-resize;touch-action:none
 }
 .ow-time .wt-map input[type=range]{width:calc(90% + 12px);max-width:100%;justify-self:center}
 .ow-time input[type=range]::-webkit-slider-thumb{
   appearance:none;width:12px;height:14px;background:linear-gradient(#fff6,transparent 45%),currentColor;
   box-shadow:0 1px 2px #000a;border:1px solid #121b24;border-radius:2px
 }
 .ow-time input[type=range]::-moz-range-thumb{
   width:10px;height:12px;background:currentColor;border:1px solid #121b24;border-radius:2px
 }
 @container wave (width < 1030px){
  .wt-sync{flex:1 1 100%;grid-template-columns:1fr minmax(110px,.7fr) minmax(153px,1fr)}
  .wt-status{flex-basis:264px}
 }
 @container wave (width < 730px){
  .wt-tail{grid-template-columns:minmax(0,1fr) auto;gap:3px 7px}
  .wt-map{grid-column:1/-1;grid-row:2}
  .wt-grains{gap:7px}
  .wt-grains>label:first-child{display:grid;gap:2px}
 }
 @container wave (width < 590px){
  .wt-mode{flex:1}
  .ow-controls .ow-time .wt-mode select{flex:auto}
  .wt-status{order:1;flex-basis:100%}
  .wt-sync{order:2;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr)}
  .wt-length{grid-column:1/-1}
  .ow-controls .ow-time .wt-length button{min-width:52px}
  .wt-map{grid-template-columns:36px 38px minmax(0,1fr) 54px}
 }
 @container wave (width < 370px){
  .wt-row{gap:4px}
  .wt-fit span,.wt-point small{display:none}
  .wt-map{grid-template-columns:36px 38px minmax(0,1fr)}
  .wt-sync{grid-template-columns:104px minmax(0,1fr)}
  .wt-entry[data-rate]{display:grid;grid-template-columns:minmax(0,1fr);gap:1px}
  .ow-controls .ow-time .wt-entry input[type=number]{width:100%}
  .wt-status{gap:3px 6px}
  .wt-tail{gap:4px}
  .ow-controls .ow-time .wt-reset{font:600 10px/1.2 system-ui,sans-serif;white-space:normal;width:56px}
  .ow-controls .ow-time :is(select,button,input[type=number]){padding-inline:3px}
 }
 @media(pointer:coarse){
  .ow-controls .ow-time :is(select,button,input[type=number]){min-height:33px}
  .ow-time input[type=range]{height:30px}
 }
`

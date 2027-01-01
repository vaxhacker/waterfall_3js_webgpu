import { knobKey, knobTurn } from '@waterfallsim/studio/ui/knob-response'
import { html, svg, nothing } from 'lit'
import { amplitudeDb } from '@waterfallsim/sdk/audio/decibels'
import { rangeInput } from '@waterfallsim/sdk/controls/range'
import { peakDb } from '@waterfallsim/studio/ui/visible-meter'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { avenueControl, avenueDials, type AvenuePatch } from '@waterfallsim/studio/scene/avenue'

export type AvenueChange = (key: string, next: number, group?: string) => void
/** Accessible drag knob and stepped rotary switch share the same input.
 * Changes are delivered to the owner, so a panel can also be embedded in a rack. */
export function avenueKnob(
  p: AvenuePatch,
  change: AvenueChange,
  key: string,
  group: string,
  label: string,
  color = 'ink',
) {
  const control = avenueControl(p, key),
    d = avenueDials[key]!,
    v = p[control]!,
    discrete = d.step === 1 && d.max - d.min <= 8
  const edit = (value: number) => change(control, value, group)
  const angle = (x: number) => -132 + (264 * (x - d.min)) / (d.max - d.min)
  const count = discrete ? d.max - d.min : 20
  const text = d.choices?.[v] ?? (v > 1000 && d.unit === 'Hz' ? +(v / 1000).toFixed(2) + 'k' : v + d.unit)
  const full = (key[0] === 'L' || key[0] === 'R' ? key[0] + ' ' : '') + d.label
  const mark = (i: number) => {
    const value = d.min + ((d.max - d.min) * i) / count
    const a = (angle(value) * Math.PI) / 180
    const major = discrete || i % 5 === 0
    const tick = d.choices?.[value] ?? String(+value.toFixed(1))
    const print = key.endsWith('tape') ? ['7½', '15', 'FLAT', '15', '7½'][i] : tick
    return svg`<path d=${'M' + (52 + 28 * Math.sin(a)) + ' ' + (48 - 28 * Math.cos(a)) + 'l' + (major ? 6 : 3) * Math.sin(a) + ' ' + -(major ? 6 : 3) * Math.cos(a)} stroke-width=${major ? 1.8 : 1} stroke="currentColor"/>
   ${major ? svg`<text x=${52 + 40 * Math.sin(a)} y=${51 - 40 * Math.cos(a)} fill=${value === v ? '#74f5ff' : 'currentColor'} text-anchor="middle" font-size=${String(print).length > 4 ? 6.7 : 8.5}>${print}</text>` : nothing}`
  }
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return
    const el = e.currentTarget as HTMLElement
    e.preventDefault()
    el.focus({ preventScroll: true })
    el.setPointerCapture(e.pointerId)
    const turn = knobTurn(el, e, v, d)
    const scale = (d.max - d.min) / (e.shiftKey ? 1000 : 140)
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return
      const n = turn ? turn(ev) : v + (e.clientY - ev.clientY + ev.clientX - e.clientX) * scale
      if (n !== undefined) edit(n)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('lostpointercapture', () => el.removeEventListener('pointermove', move), {
      once: true,
    })
  }
  const press = (e: KeyboardEvent) => {
    if (knobKey(e.currentTarget as HTMLElement, e, v, d, edit)) return
    const step = e.shiftKey ? 10 * d.step : d.step
    const n: Record<string, number> = {
      ArrowUp: v + step,
      ArrowRight: v + step,
      ArrowDown: v - step,
      ArrowLeft: v - step,
      Home: d.min,
      End: d.max,
      PageUp: v + step * 10,
      PageDown: v - step * 10,
    }
    if (!Object.hasOwn(n, e.key)) return
    e.preventDefault()
    e.stopPropagation()
    edit(n[e.key]!)
  }
  return html`<div class="knob ${color}">
   <div role="slider" tabindex="0" class="rotor" data-control=${key} aria-label=${full} aria-valuetext=${text} aria-valuenow=${v} aria-valuemin=${d.min} aria-valuemax=${d.max}
     title=${full}
     @pointerdown=${down} @keydown=${inputDispatcher.focused(press)} @dblclick=${() => edit(d.initial)}>
     <svg viewBox="0 0 104 91" aria-hidden="true">${Array.from({ length: count + 1 }, (_, i) => mark(i))}</svg>
     <i class="handle" style=${'transform:translate(-50%,-50%) rotate(' + angle(v) + 'deg)'}><i></i></i>
   </div>
   <label>${label}
    ${
      d.choices
        ? html`<select aria-label=${full + ' selector'} @change=${(e: Event) => edit(Number((e.currentTarget as HTMLSelectElement).value))}>
      ${d.choices.map((name, i) => html`<option value=${i} .selected=${i === v}>${name}</option>`)}
     </select>`
        : html`<span><input type="number" min=${d.min} max=${d.max} step=${d.step} aria-label=${full + ' value'} .value=${String(v)}
      @change=${(e: Event) => {
        const el = e.currentTarget as HTMLInputElement
        const typed = el.valueAsNumber
        // Lit skips the write when the edit snaps back to the current value.
        el.value = String(v)
        edit(typed)
      }}/>${d.unit}</span>`
    }
   </label>
 </div>`
}

// The post-fader bridge supplies linear sample peaks. The bar stops at
// +6 dBFS, but keep the real overload visible on the numeric readout.
function outputPeak(side: string, value = 0) {
  const live = value > 0 && Number.isFinite(value)
  const db = peakDb(value), over = live && value > 1
  const reading = over ? '+' + amplitudeDb(value).toFixed(1) : live ? db.toFixed(1) : '—'
  return html`<div class="peak" role="meter" aria-label=${side + ' output peak'}
    aria-valuemin="-60" aria-valuemax="6" aria-valuenow=${db} aria-valuetext=${live ? reading + ' dBFS' : 'No signal'}>
    <b>${side}</b><i style=${'--peak:' + ((60 + db) / 66) * 100 + '%'}></i>
    <span class=${over ? 'over' : ''}>${reading}</span>
  </div>`
}

/** Both consoles use the same fader scale, link group and meter taps.
 * The host owns the patch. A meter refresh can reuse its buffer in place. */
export function avenueFaders(p: AvenuePatch, change: AvenueChange, levels?: Float32Array) {
  return html`<div class="faders">${['L', 'R'].map(side => {
    const key = side + 'fader'
    return html`<label data-control=${key}>${side}${rangeInput({
      response: 'slider',
      ...avenueDials[key]!,
      label: side + ' output',
      tip: 'Output level in dB',
      value: p[key]!,
      change: value => change(key, value, 'out'),
    })}<output>${p[key]!.toFixed(1)}</output></label>`
  })}
    <div class="ruler">${[12, 6, 0, -6, -12, -18, -24].map(x => html`<span>${x}</span>`)}</div>
    ${outputPeak('L', levels?.[10])}${outputPeak('R', levels?.[11])}
  </div>`
}

// Peaks from the same two taps as the bridge. Never infer audio from a
// knob position. At rest the pointer parks against the left-hand stop.
function needle(label: string, values: Float32Array | undefined, tap: number) {
  const db = peakDb(Math.max(values?.[tap] ?? 0, values?.[tap + 1] ?? 0))
  const angle = (d: number) => (Math.max(-48, d) + 21) * 1.8
  const reading = db <= -60 ? '—' : db.toFixed(1)
  return html`<svg class="needle" viewBox="0 0 112 68" role="meter" aria-label=${label + ' peak'}
    aria-valuemin="-60" aria-valuemax="6" aria-valuenow=${db} aria-valuetext=${reading + ' dBFS'}>
    <title>${label} • louder channel • ${reading} dBFS</title>
    <path d="M17 34 A52 52 0 0 1 95 34" stroke="#432721" fill="none"/>
    <path d="M87 26 L95 34" stroke="#d3302b" stroke-width="4"/>
    ${Array.from({ length: 19 }, (_, i) => {
      const value = i * 3 - 48
      const tick = i % 4 === 0 || i === 18
      return svg`<g transform=${'rotate(' + angle(value) + ' 56 68)'}>
        <path d=${tick ? 'M56 16v8' : 'M56 16v4'} stroke=${value >= 0 ? '#b32024' : '#422319'} stroke-width=${tick ? 1.8 : 1}/>
        ${tick ? svg`<text x="56" y="13">${value > 0 ? '+' + value : value}</text>` : nothing}
      </g>`
    })}
    <text x="56" y="44" class="tap">${label}</text>
    <text x="56" y="55">dBFS</text>
    <path d="M54 68 55.5 14H56.5L58 68Z" fill="#b61a24" transform=${'rotate(' + angle(db) + ' 56 68)'}/>
    <circle cx="56" cy="69" r="8" fill="#19141a"/>
  </svg>`
}

// Rivet the maker’s plate to the case once, matey. The meter needles
// swing on each frame, but the foundry mark stays put on both consoles.
const maker = html`<div class="maker">
  <svg viewBox="0 0 40 32" aria-hidden="true" fill="currentColor">
    <path d="M1 1h20q11 0 11 12v4q0 5 7 6h-8q-4-1-4-7v-4q0-7-7-7H1z"/>
    <path d="M1 7h18q6 0 6 6v5q0 4 3 5h-6q-2-1-2-5v-5q0-2-3-2H1z"/>
    <path d="M1 13h13q4 0 4 4v2q0 3 1 4H9q4-2 4-4v-2H1z"/>
    <path d="M2 26h36v2H2zm6 4h24v2H8z"/>
  </svg>
  <div><strong>WATERFALL HEAVY AUDIO INDUSTRIES</strong>
    <small>A subsidiary of Waterfall Co.</small></div>
</div>`

/** One painted plate for Studio and Music. Keep the paint behind the input
 * so a touch anywhere on the knob still starts the normal rotary gesture. */
export function avenueBend(
  p: AvenuePatch,
  change: AvenueChange,
  levels: Float32Array | undefined,
  toggleTurbo: () => void,
) {
  return html`<div class="bend-rail">
    <div class="painted-name"><svg class="stencil" viewBox="0 0 264 76" role="img" aria-label="Avenue">
      <g transform="translate(13 16) skewX(-10)" fill="currentColor" fill-rule="evenodd">
        <path d="M0 42 9 1H29L36 42H24L23 34H14L12 42ZM15 25H22L19 9Z"/>
        <path d="M34 0H47L51 30L57 0H69L59 42H42Z"/>
        <path d="M73 1H103V10H85V17H100V26H85V33H104V42H73Z"/>
        <path d="M108 42V0H120L131 21V0H142V42H131L119 20V42Z"/>
        <path d="M147 0H159V32H168V0H180V35L173 42H154L147 35Z"/>
        <path d="M185 1H215V10H197V17H212V26H197V33H216V42H185Z"/>
        <path d="M245 -7 220 20H233L222 45L257 11H240Z" fill="#ff3089"/>
        <path d="M-2 21 214 14 217 15 3 23ZM11 39 139 37 60 40Z" fill="#151317"/>
      </g>
      <path d="m2 68 188-8-44 5 98-2-199 10 36-6Z" fill="#fe378a"/>
      <path d="m229 15 7-12m7 12 13-9m-9 14 13-2" stroke="#f7f2da" stroke-width="2"/>
    </svg>
    <svg class="sun-tag" viewBox="0 0 134 94" aria-hidden="true">
      <path fill="#ffed74" d="M29 44Q39 6 71 8Q101 9 107 37Z"/>
      <path fill="#ffa244" d="M26 49 108 41 111 48 25 55ZM19 34l-11-8 14 3ZM37 14 34 2 42 10ZM95 11l11-9-5 14Z"/>
      <path fill="#ff398f" d="M17 60 113 52 108 59 25 66 32 63ZM4 72l128-13-87 16 44-3-3 3-14 2-2 12q-2 6-4 0V77l-49 5 23-9Z"/>
      <path fill="none" stroke="#fff4d4" stroke-width="2.6" stroke-linecap="round" d="m5 69 115-10M18 75l43-4m24 6 25-4m-28 9 10-2M33 33q26-38 57-17"/>
      <path fill="#fff4d4" d="m114 18 3 10 10 2-10 3-2 11-3-11-10-2 10-3z"/>
      <g fill="#ff398f"><circle cx="20" cy="86" r="2.6"/><circle cx="9" cy="80" r="1.8"/><circle cx="119" cy="69" r="2"/></g>
    </svg></div>
    ${maker}
    <div class="paint-stripe" aria-hidden="true"></div>
    <div class="bolt-box">${needle('IN', levels, 0)}${needle('OUT', levels, 10)}</div>
    <div class="bend-zone">
      <span class="bend-mode">${p.bend! > 52 ? 'Fold' : p.bend ? 'Drive' : 'Clean'}</span>
      ${avenueKnob(p, change, 'bend', '', 'Bend', 'pink')}
      ${avenueKnob(p, change, 'acid', '', 'Acid', 'blue')}
      <button type="button" class="turbo" aria-label="Turbo" aria-pressed=${!!p.turbo}
        title="Hot drive and a broken clock. Acid slows the clock."
        @click=${toggleTurbo}>
        <svg viewBox="0 0 60 25" aria-hidden="true">
          <path d="m8 23-5-19 15 9L29 1l11 11 17-9-7 19-8 1 8-13-12 8-9-11-10 12-11-10 6 13Z" fill="currentColor"/>
        </svg><i></i>Turbo
      </button>
    </div>
  </div>`
}

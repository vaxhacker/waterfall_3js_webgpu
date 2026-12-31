import { html, svg, nothing } from 'lit'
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
    const scale = (d.max - d.min) / (e.shiftKey ? 1000 : 140)
    const move = (ev: PointerEvent) => {
      if (ev.pointerId === e.pointerId)
        edit(v + (e.clientY - ev.clientY + ev.clientX - e.clientX) * scale)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('lostpointercapture', () => el.removeEventListener('pointermove', move), {
      once: true,
    })
  }
  const press = (e: KeyboardEvent) => {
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
   <div role="slider" tabindex="0" class="rotor" aria-label=${full} aria-valuetext=${text} aria-valuenow=${v} aria-valuemin=${d.min} aria-valuemax=${d.max}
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
        edit(el.valueAsNumber)
        el.value = String(
          Math.max(d.min, Math.min(d.max, Number.isFinite(el.valueAsNumber) ? el.valueAsNumber : v)),
        )
      }}/>${d.unit}</span>`
    }
   </label>
 </div>`
}

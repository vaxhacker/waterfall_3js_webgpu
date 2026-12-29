import { html } from 'lit'
import { rangeInput, selectField, toggleButton } from '@waterfallsim/sdk/controls'
import { dialOptions } from '@waterfallsim/sdk/parameters'
import { directionOf, lengthOf, SHAPE_IDS, SHAPES, type Term } from '@waterfallsim/donut/math'
import { rowAmount } from '@waterfallsim/donut/math/row'
import { SPREADS } from '@waterfallsim/donut/math/spreads'
import { dials, loops, paints, position, reliefs, type Scene } from '@waterfallsim/donut/scene'

export type Edit = (patch: Partial<Scene>, group?: string) => void
export interface Setting {
  key: string
  owner: string
  label: string
  reading: string
  domain: string
  control: () => ReturnType<typeof html>
}

const title = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** A single registry builds both the owning controls and the Explorer values.
 * Coordinates use the current surface domains. Rows follow IDs across reorders. */
export function settings(s: Scene, edit: Edit): Setting[] {
  const fields: Setting[] = []
  const shape = SHAPES[s.shapeId]
  function number(owner: string, key: string, label: string, value: number, min: number, max: number,
    step: number, unit: string, patch: (value: number) => Partial<Scene>, tip = label) {
    function change(next: number) {
      if (Number.isFinite(next)) edit(patch(Math.min(max, Math.max(min, next))), key)
    }
    fields.push({ owner, key, label, reading: String(+value.toFixed(6)) + unit,
      domain: tip + ' · ' + min + unit + ' to ' + max + unit + ' · slider step ' + step + unit,
      control: () => html`<div class="dial" title=${tip}>
      <span>${label}</span>${rangeInput({ label, value, min, max, step, unit, change, tip })}
      <input type="number" aria-label=${'Exact ' + label} min=${min} max=${max} step=${step}
        @keydown=${(e: KeyboardEvent) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
        .value=${String(+value.toFixed(4))} @change=${(event: Event) => {
          const input = event.target as HTMLInputElement
          if (Number.isFinite(input.valueAsNumber)) change(input.valueAsNumber)
          else input.value = String(+value.toFixed(4))
        }}><small>${unit}</small></div>` })
  }
  function choice<T extends string>(owner: string, key: string, label: string, value: T, options: readonly T[],
    patch: (v: T) => Partial<Scene>, text: (v: T) => string = title) {
    fields.push({ owner, key, label, reading: text(value), domain: options.map(text).join(' · '),
      control: () => html`<div class="choice">
      <span>${label}</span>${options.length === 2 ? options.map(v =>
        toggleButton({ text: text(v), pressed: value === v }, () => edit(patch(v)))) :
        selectField({ label }, options.map(v => html`<option value=${v} .selected=${value === v}>${text(v)}</option>`),
          v => edit(patch(v as T)))}</div>` })
  }
  fields.push({ key: 'showArc', owner: 'arc', label: 'Draw on surface', reading: s.showArc ? 'On' : 'Off',
    domain: 'On · Off', control: () => toggleButton({ text: 'Draw on surface', pressed: s.showArc },
      () => edit({ showArc: !s.showArc, ...(s.showArc ? {} : { measure: 'off' as const }) })) })
  choice('calculus', 'component', 'Function', s.component, ['x','y','length'], component => ({ component }))
  choice('pull', 'averaging', 'Average', s.averaging, ['every','finite'], averaging => ({ averaging }),
    option => option === 'every' ? 'Every position' : 'N positions')
  choice('pull', 'figure', 'Show', s.figure, ['paper','steps'], figure => ({ figure }))
  choice('scope', 'trips', 'Trips', s.trips, ['1','2','4'], trips => ({ trips }))
  choice('shape', 'shapeId', 'Surface', s.shapeId, SHAPE_IDS,
    id => ({ ...position(id, SHAPES[id].start, s.loop), loopT: s.measure === 'between' ? 1 : 0 }), id => SHAPES[id].name)
  choice('spread', 'spread', 'Spread', s.spread, SPREADS.map(p => p.id),
    spread => ({ spread, ...(spread !== 'stripes' && s.paint === 'multiplicity' ? { paint: 'direction' } : {}) }))
  choice('paint', 'paint', 'Paint', s.paint, paints.filter(v => v !== 'multiplicity' || s.spread === 'stripes'), paint => ({ paint }))
  choice('relief', 'relief', 'Lift by', s.relief, reliefs, relief => ({ relief }))
  number('relief', 'reliefSize', 'Height', s.reliefSize, 0, 3, 1, '', v => ({ reliefSize: Math.round(v) as Scene['reliefSize'] }))
  for (const [key, owner, label] of [['labels', 'paint', 'Scales and labels'], ['contours', 'paint', 'Level lines'],
    ['paintAll', 'paint', 'Four at once'], ['dark','appearance','Dark mode'],
    ['channelX','scope','Channel 1 · x'], ['channelY','scope','Channel 2 · y']] as const) {
    fields.push({ key, owner, label, reading: s[key] ? 'On' : 'Off', domain: 'On · Off', control: () => toggleButton({ text: label, pressed: s[key] }, () => edit({ [key]: !s[key] })) })
  }
  choice('probe', 'lineAxis', 'Follow', s.lineAxis, ['u', 'v'], lineAxis => ({ lineAxis }), axis => shape[axis].plain)
  choice('measure', 'measure', 'Measure', s.measure, ['off', 'between', 'loop'],
    measure => ({ measure, showArc: false, loopT: measure === 'between' ? 1 : 0 }))
  choice('measure', 'loop', 'Loop', s.loop, loops(s.shapeId), loop => ({ loop }),
    loop => loop === 'circle' ? 'Small circle' : shape[loop].plain)
  for (const [key, owner, prefix] of [['probe', 'probe', 'Dot'], ['probe2', 'measure', 'End'], ['pin', 'spread', 'Pin']] as const) {
    for (const axis of ['u', 'v'] as const) {
      const c = shape[axis]
      number(owner, key + '.' + axis, prefix + ' ' + c.short, s[key][axis], c.min, c.max,
        c.unit ? 0.1 : 0.001, c.unit, v => ({ [key]: { ...s[key], [axis]: v } }), c.plain)
    }
  }
  for (const key of Object.keys(dials.defaults) as (keyof typeof dials.defaults)[]) {
    const d = dialOptions(dials, key, s[key], () => {})
    const owners = { arcStart: 'arc', arcSweep: 'arc', pullK: 'pull', positions: 'pull', columns: 'chart', loopT: 'measure', loopSize: 'measure',
      azimuth: 'camera', elevation: 'camera', zoom: 'camera', panX:'camera', panY:'camera', tangent: 'calculus', lower: 'calculus', upper: 'calculus' }
    number(owners[key], key, d.label, d.value, d.min, d.max, d.step, d.unit,
      v => ({ [key]: d.step === 1 ? Math.round(v) : v }), d.tip)
  }
  for (const t of s.terms) {
    const key = 'terms.' + t.id
    const replace = (patch: Partial<Term>) => ({ terms: s.terms.map(row => row === t ? { ...row, ...patch } : row) })
    const amp = lengthOf(t.amount)
    const phase = directionOf(t.amount) ?? 0
    const name = 'Wave ' + t.n
    number('waves', key + '.n', name + ' · n', t.n, -99, 99, 0.01, '', n => replace({ n }))
    number('waves', key + '.amount', name + ' · size', amp, 0, Math.max(3, amp), 0.01, '',
      v => replace({ amount: rowAmount(v, phase) }))
    number('waves', key + '.phase', name + ' · start', phase, 0, 360, 0.1, '°',
      v => replace({ amount: rowAmount(amp, v) }))
  }
  return fields
}

export function fieldView(field: Setting) {
  return html`<div class="field" data-key=${field.key}>${field.control()}</div>`
}

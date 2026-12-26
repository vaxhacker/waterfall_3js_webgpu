import { html, nothing, svg } from 'lit'
import { commands, isCommand, label, movement, output, response, route, shapes, slider,
  type Route, type Shape, type Target } from '../controls/bindings'
import type { Parameter, Settings } from '../sim/settings'
import { display } from './input-routing'
import './control-path'

const common: Parameter[] = ['spray', 'flow', 'mist', 'wind', 'ripple', 'bloom', 'audioLevel', 'macro1']
const curves = {
  Linear: 'M2 34 L62 2',
  Early: 'M2 34 Q32 2 62 2',
  Late: 'M2 34 Q32 34 62 2',
  'S-curve': 'M2 34 C22 34 42 2 62 2',
  Gate: 'M2 34 H32 V2 H62',
}
export function curve(shape: Shape, level: number) {
  return svg`<svg class="curve" viewBox="0 0 64 36" aria-hidden="true">
    <path class="grid" d="M2 2V34H62M32 2V34M2 18H62"/>
    <path class="line" d=${curves[shape]}/>
    ${level ? svg`<circle cx=${2+level*60} cy=${34-32*response(shape,level)} r="4"/>` : nothing}
  </svg>`
}
// The line is the steady-state response. The dot follows the actual signal,
// including the attack, the release and the command's rearming threshold.
const traces = new WeakMap<Route, string>()
export function transfer(link: Route, level: number, signal: number) {
  let trace = traces.get(link)
  if (!trace) {
    const stepped = isCommand(link.target) || link.shape === 'Gate'
    trace = Array.from({length:101}, (_, i) => {
      const y = +(100 - output(link, i / 100) * 100).toFixed(2)
      if (!i) return `M0 ${y}`
      return stepped ? `H${i*3}V${y}` : `L${i*3} ${y}`
    }).join('')
    traces.set(link,trace)
  }
  const x = level * 300, y = 100 - signal * 100
  return html`<figure class="transfer">
    <figcaption><span>${Math.round(level*100)}% in</span><b>${Math.round(signal*100)}% out</b></figcaption>
    <svg viewBox="-6 -6 312 112" aria-hidden="true">
      <path d="M0 0H300V100H0Z M0 25H300 M0 50H300 M0 75H300 M75 0V100 M150 0V100 M225 0V100" stroke="#364b54"/>
      <path d=${trace} stroke="var(--mint)" stroke-width="2.5"/>
      <path d=${`M${x} 100V${y}H300`} stroke="var(--amber)" stroke-dasharray="3 4"/>
      <circle cx=${x} cy=${y} r="5" fill="var(--amber)" stroke="var(--ink)" stroke-width="2"/>
    </svg>
    <small>${isCommand(link.target) ? `Fires at ${link.amount}% after shaping. Release to rearm.` :
      'The dot shows the live signal. The line shows the settled response.'}</small>
  </figure>`
}

export function reading(key: Parameter, base: Settings, live: Settings) {
  return html`<span class="reading">Saved ${display(key,base[key])} · Live ${display(key,live[key])}</span>`
}

interface Editor {
  link: Route
  index: number
  routes: readonly Route[]
  input: number
  base: Settings
  live: Settings
  search: string
  matches: readonly Parameter[]
  update: (change: Partial<Route>, search?: string) => void
  remove: () => void
  cancel: () => void
  save: () => void
}

export function editOutput({link, index, routes, input, base, live, search, matches, update, remove, cancel, save}: Editor) {
  const {target, amount, attack, release, shape, mode} = link
  const key = slider(target)
  const command = isCommand(target)
  const option = (value: Target) =>
    html`<option value=${value} .selected=${value === target}>${label(value)}</option>`
  const results = search ? matches : common
  const sliders = new Set(key ? [key, ...results] : results)
  const duplicate = routes.some((r, i) => i !== index && r.target === target)
  const time = (name: 'Attack' | 'Release', ms: number) => html`<label>
    <span>${name} <b>${ms} ms</b></span>
    <input aria-label=${name} type="range" min="0" max="4000" step="10" .value=${String(ms)}
      @input=${(e: Event) => update({[name.toLowerCase()]: (e.target as HTMLInputElement).valueAsNumber})}>
  </label>`
  return html`<div class="editor">
    <input type="search" aria-label="Find a slider" placeholder="Find a slider, e.g. spray" .value=${search}
      @input=${(e: InputEvent) => update({}, (e.target as HTMLInputElement).value)}>
    ${search && !results.length ? html`<small>No matching sliders</small>` : nothing}
    <select aria-label="Destination" @change=${(e: Event) => {
      const next = (e.target as HTMLSelectElement).value as Target
      update(isCommand(next) === command && !!slider(next) === !!key ? {target:next} : route(next))
    }}>
      <optgroup label="Sliders">${[...sliders].map(k => html`${option(`+${k}`)}${option(`-${k}`)}`)}</optgroup>
      <optgroup label="Motion">${(Object.keys(movement) as Target[]).map(option)}</optgroup>
      <optgroup label="Commands">${(Object.keys(commands) as Target[]).map(option)}</optgroup>
    </select>
    ${key ? html`<div class="destination">
      <control-path link .field=${key} .scene=${base}></control-path>
      ${base ? reading(key,base,live) : nothing}
    </div>
    <div class="modes">
      ${(['Hold','Adjust'] as const).map(value => html`<button aria-pressed=${mode === value}
        @click=${() => update({mode:value})}>${value}</button>`)}
      <small>${mode === 'Hold' ? 'Returns on release' : 'Keeps the change'}</small>
    </div>` : nothing}
    <label class="strength">
      <span>${command ? 'Fire at' : key && mode === 'Adjust' ? 'Speed' : 'Amount'} <b>${amount}%</b></span>
      <input type="range" aria-label=${command ? 'Fire at' : 'Amount'} min=${command ? 1 : 0} max="100" .value=${String(amount)}
        @input=${(e: Event) => update({amount:(e.target as HTMLInputElement).valueAsNumber})}>
    </label>
    <div class="shape-label">Response curve <small>${Math.round(input*100)}% in → ${Math.round(output(link,input)*100)}% out</small></div>
    <div class="shapes" role="group" aria-label="Response curve">
      ${shapes.map(s => html`<button aria-pressed=${s === shape} @click=${() => update({shape:s})}>
        ${curve(s,input)}${s}</button>`)}
    </div>
    ${command ? html`<small>Fires once when the shaped signal reaches ${amount}%.</small>` :
      html`<div class="envelope">${time('Attack',attack)}${time('Release',release)}</div>`}
    ${duplicate ? html`<strong role="alert">This output is already connected.</strong>` : nothing}
    <div class="actions">
      ${index >= 0 ? html`<button class="remove" @click=${remove}>Unbind</button>` : nothing}
      <button @click=${cancel}>Cancel</button>
      <button class="go" ?disabled=${duplicate} @click=${save}>${index >= 0 ? 'Save' : 'Add output'}</button>
    </div>
  </div>`
}

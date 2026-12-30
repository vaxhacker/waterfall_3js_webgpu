import { deviceDefaults, deviceProgram, type DeviceDefinition } from '@waterfallsim/sdk/parameters'
import { css, html } from 'lit'
import { waterfallMark } from '@waterfallsim/studio/ui/waterfall-mark'

/** A shared enamel plate and a second, faint casting behind the controls. */
export const makerPlate = html`<div class="plate"><i></i>${waterfallMark}<i></i></div>
  <div class="casting" aria-hidden="true">${waterfallMark}</div>`

import { rangeInput } from '@waterfallsim/sdk/controls'
import type { Dial, Patch } from '@waterfallsim/studio/scene/constellation/types'

export const trim = css`
  :host { display:block; color:#ebf0ef; font:13px/1.4 system-ui,sans-serif; color-scheme:dark; min-width:0 }
  * { box-sizing:border-box }
  article { --ink:#0c1014; --rule:#414750; padding:12px 12px 35px; background:#191e24; border-radius:7px;
    box-shadow:inset 0 1px #fff2; container-type:inline-size; accent-color:var(--accent); min-width:0 }
  article { position:relative; isolation:isolate; background:
    linear-gradient(108deg,color-mix(in srgb,var(--accent) 9%,transparent),transparent 55%),
    linear-gradient(180deg,#242931,#14191f);border:1px solid #ffffff21;box-shadow:inset 0 2px #ffffff18,inset 0 -3px #0004; }
  .plate {display:flex;gap:12px;align-items:center;color:var(--accent);margin:0 0 14px}
  .plate::before,.plate::after {content:"";flex:1;height:1px;background:linear-gradient(to right,transparent,currentColor);opacity:.33}
  .plate::after {transform:scaleX(-1);order:2}
  .plate i {width:8px;height:8px;background:linear-gradient(135deg,#595e63 40%,#1d2026 41% 59%,#595e63 60%);box-shadow:0 1px 1px #fff4,0 -1px #000;border-radius:50%;order:-1}
  .plate i:last-child {order:3;transform:rotate(73deg)}
  .plate .wordmark {width:132px;filter:drop-shadow(0 1px #000)}
  .casting {position:absolute;inset:auto 0 7px;margin:auto;width:min(50%,208px);opacity:.19;pointer-events:none;color:var(--accent);z-index:-1}
  .casting svg {width:100%;display:block}
  .topline,.switches,.status,.patches {display:flex;align-items:center;flex-wrap:wrap;gap:6px}
  .topline { border-bottom:1px solid var(--rule); padding-bottom:9px; gap:10px }
  .topline strong {font-size:18px;letter-spacing:-.3px;line-height:1.1;margin-right:auto}
  .model {font:bold 10px monospace;letter-spacing:1.2px;text-transform:uppercase;color:var(--accent)}
  .switches {margin-top:10px} .sockets select {min-height:38px}
  button,select,input {font:inherit;color:inherit;max-width:100%;min-width:0}
  button,select {border:1px solid #525961; background:#272d35;min-height:32px; border-radius:4px;padding:5px 9px}
  button {cursor:pointer; box-shadow:inset 0 1px #fff1}
  button:hover,select:hover { border-color:var(--accent); color:white }
  button[aria-pressed=true],button[aria-selected=true]{color:#10151a;background:var(--accent);border-color:transparent}
  :focus-visible {outline:2px solid var(--accent);outline-offset:2px}
  .switches select {flex:1}
  .status {font:11px/1.4 monospace;color:#c5ced6;margin:8px 0}
  .status span {margin-left:auto;color:var(--accent)}
  .scope {background:var(--ink); box-shadow:inset 0 0 0 1px #fff2; border-radius:5px;overflow:auto;padding:6px; margin:10px 0; min-width:0}
  .scope svg {max-width:100%}
  .patches {border-top:1px solid var(--rule);margin-top:10px;padding-top:10px}
  .patches button {font-size:12px}
  .parameters,.sockets {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(133px,100%),1fr));gap:7px 12px; margin:10px 0}
  .parameters label {display:grid;min-width:0;gap:4px;align-content:end}
  .parameters label>span {display:flex;flex-wrap:wrap;align-items:center;gap:2px 6px;justify-content:space-between;font-size:12px}
  .parameters output {font:12px monospace;color:var(--accent)}
  .parameters input {width:100%;margin:0; height:26px}
  .sockets {grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr))}
  .sockets label {min-width:0;display:grid;gap:4px;color:#becad2;font-size:12px}
  .sockets select {width:100%;text-overflow:ellipsis}
  .scope .keys {max-width:100%}
  article > .parameters {border-top:1px solid #818c972d;padding-top:11px;column-gap:14px;row-gap:10px}
  article > .parameters label {align-content:space-between;gap:3px}
  article > .parameters label>span {line-height:16px;font-weight:500}
  article > .parameters output {font-variant-numeric:tabular-nums;white-space:nowrap}
  article > .parameters select {width:100%;text-overflow:ellipsis}
  article > .parameters input {height:32px;cursor:pointer;
    background:repeating-linear-gradient(90deg,#c8d5dd4d 0 1px,transparent 1px 10%) 50% 100% / calc(100% - 16px) 4px no-repeat}
  article > .switches > select {min-width:min(148px,100%);text-overflow:ellipsis}
  article > .switches.track > select {flex:1 1 100%;width:100%}
  article > .topline button {min-width:70px;font-weight:600;min-height:36px}
  article > .topline button::before {content:'';display:inline-block;width:7px;height:7px;background:#0d141b;
    border-radius:50%;box-shadow:inset 0 1px 2px #000,0 1px #fff4;margin-right:7px;vertical-align:2px}
  article > .topline button[aria-pressed=true]::before {background:#fefff6;box-shadow:0 0 0 1px #12191880,0 0 5px #fff}
  article > .patches {gap:7px;padding-bottom:7px}
  article > .patches button {font-weight:500}
  article > .status {font-size:12px;gap:6px 10px}
  article > .status span {font-variant-numeric:tabular-nums}
  @media (pointer:coarse) {
    article > .parameters input, article > .parameters select, article > .switches select,
    article > .topline button, article > .patches button, article > .switches button, article > button {min-height:40px}
  }
  @container (max-width:340px) {
    .parameters {grid-template-columns:repeat(2,minmax(0,1fr))}
    article > .topline {display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 8px}
    article > .topline strong {font-size:16px;grid-column:1;overflow-wrap:anywhere}
    article > .topline button {grid-column:2;grid-row:1/3}
    article > .status span {margin-left:0}
    .model {letter-spacing:0}
    button,select {min-height:36px}
  }
`

export function control(d: Dial, value: number, change: (n: number) => void) {
  const { min, max, step, label, choices } = d
  if (choices)
    return html`<label data-key=${d.key}><span>${label}</span><select aria-label=${label}
    @change=${(e: Event) => change(Number((e.currentTarget as HTMLSelectElement).value))}>
    ${choices.map((s, i) => html`<option value=${min + i * step} ?selected=${min + i * step === value}>${s}</option>`)}
  </select></label>`
  const valueText = d.display?.(value) ?? String(Number(value.toFixed(4))) + (d.unit ?? '')
  return html`<label data-key=${d.key}><span>${label}<output>${valueText}</output></span>
    ${rangeInput({ label, value, valueText, min, max, step, unit: d.unit ?? '', tip: label, change })}</label>`
}

export function parameters(dials: Dial[], patch: Patch, change: (p: Patch) => void) {
  return dials.filter(d => !d.hidden).map(d => control(d, patch[d.key]!, v => change({ [d.key]: v })))
}

export function deviceHeading(kind: string, title: string, label: string, on: boolean, toggle: () => void) {
  return html`${makerPlate}<div class="topline">
    <span class="model">${kind}</span><strong>${title}</strong>
    <button type="button" aria-pressed=${on} @click=${toggle}>${label}</button>
  </div>`
}

const factory = new WeakMap<DeviceDefinition, Patch[]>()
// Existing embeds can pass a list of partial patches. A complete device
// definition also gives us factory defaults for Reset and exact recall.
export function programs(
  source: DeviceDefinition | { name: string; patch: Patch }[],
  patch: Patch,
  load: (p: Patch) => void,
) {
  const spec = Array.isArray(source) ? undefined : source
  const presets = Array.isArray(source) ? source : source.presets
  let bank = spec && factory.get(spec)
  if (spec && !bank) {
    bank = spec.presets.map((_, i) => deviceProgram(spec, i))
    factory.set(spec, bank)
  }
  return html`<nav class="patches" aria-label="Programs">
    <span class="model">Patches</span>
    ${presets.map((p, i) => {
      const values = bank?.[i] ?? p.patch
      const pressed = spec
        ? spec.dials.every(d => patch[d.key] === values[d.key])
        : Object.entries(values).every(([key, v]) => patch[key] === v)
      return html`<button type="button" aria-pressed=${pressed}
        @click=${() => load({ ...values })}>${p.name}</button>`
    })}
    <button type="button" @click=${() => load(spec ? deviceDefaults(spec) : {})}>Reset</button>
  </nav>`
}

import { choiceMenu, keyButton } from '@waterfallmusic/sdk/choice'
import { illustratedDial } from '@waterfallmusic/sdk/illustrated'
import { css, html } from 'lit'
import { rangeInput } from '@waterfallsim/sdk/controls'
import type { Dial, Generator, Patch } from '@waterfallmusic/sdk/generators/types'

export const trim = css`
  :host { display:block; color:#ebf0ef; font:13px/1.4 system-ui,sans-serif; color-scheme:dark; min-width:0 }
  * { box-sizing:border-box }
  article {
    --rule:#ffffff24; --pad:clamp(8px,1.8%,12px);
    container-type:inline-size; min-width:0; accent-color:var(--accent);
    background:color-mix(in srgb,var(--accent) 4%,#11191e)
  }
  .device-bar,.topline,.switches,.status,.patches {display:flex;align-items:center;flex-wrap:wrap;gap:6px;min-width:0}
  article > :is(.device-bar,.topline,.switches,.status,.patches,.parameters,.sockets) {padding:7px var(--pad)}
  .device-bar {gap:6px 12px}
  .device-bar > .switches {flex:1 1 220px}
  .device-bar > .status {margin-left:auto}
  .topline strong {font-size:15px;line-height:1.2;margin-right:auto;overflow-wrap:anywhere}
  .model {font:bold 11px monospace;letter-spacing:1px;text-transform:uppercase;color:var(--accent)}
  :is(button, music-key),:is(select, music-dropdown),input {font:inherit;color:inherit;max-width:100%;min-width:0}
  :is(button, music-key),:is(select, music-dropdown) {--drop-focus:var(--accent);border:1px solid #525961;background:#272d35;min-height:32px;border-radius:4px;padding:5px 9px}
  :is(button, music-key) {cursor:pointer}
  article face-picker { width:100%; --desk-field-bg:#19272c; --aqua:var(--accent) }
  :is(button, music-key):hover,:is(select, music-dropdown):hover {border-color:var(--accent);color:white}
  :is(button, music-key):disabled {opacity:.55;cursor:default}
  :is(button, music-key)[aria-pressed=true],:is(button, music-key)[aria-selected=true]{color:#10151a;background:var(--accent);border-color:transparent}
  :is(:focus-visible, [data-ring]) {outline:2px solid var(--accent);outline-offset:2px}
  .switches :is(select, music-dropdown) {flex:1 1 100px;text-overflow:ellipsis}
  .status {font:12px/1.4 monospace;color:#c5ced6;font-variant-numeric:tabular-nums}
  .status span {margin-left:auto;color:var(--accent)}
  .scope {overflow:auto;min-width:0}
  /* Only the outside lip of an inline-styled face meets the window edges.
     The meters, keys and controls inside it keep their own finishes. */
  .scope > :is(section,div):only-child:not([role]) {border:0 !important;border-radius:0 !important;box-shadow:none !important}
  .scope svg,.scope .keys {max-width:100%}
  .patches {border-top:1px solid var(--rule)}
  .patches :is(button, music-key) {font-size:12px;overflow-wrap:anywhere}
  article > :is(button, music-key) {margin:0 var(--pad) 8px}
  .parameters,.sockets {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(133px,100%),1fr));gap:7px 12px}
  .parameters:empty {display:none}
  .parameters label {display:grid;min-width:0;gap:4px;align-content:end}
  .parameters label>span {display:flex;flex-wrap:wrap;align-items:center;gap:2px 6px;justify-content:space-between;font-size:12px;overflow-wrap:anywhere}
  .parameters output {font:12px monospace;color:var(--accent)}
  .parameters input {width:100%;margin:0;height:26px}
  .sockets {grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr))}
  .sockets label {min-width:0;display:grid;gap:4px;color:#becad2;font-size:12px}
  .sockets :is(select, music-dropdown) {width:100%;min-height:38px;text-overflow:ellipsis}
  @container (max-width:340px) {
    article > .parameters {grid-template-columns:repeat(2,minmax(0,1fr))}
    .model {letter-spacing:0}
    :is(button, music-key),:is(select, music-dropdown) {min-height:36px}
  }
  @media (pointer:coarse) {
    article > :is(.device-bar,.topline,.switches,.patches,.parameters,.sockets) :is(button, music-key, select, music-dropdown,input),
    article > :is(button, music-key) {min-height:40px}
  }
`

export function control(d: Dial, value: number, change: (n: number) => void) {
  const { min, max, step, label, choices } = d
  if (choices) {
    const picture = illustratedDial(d, value, change)
    if (picture) return html`<label data-control=${d.key}><span>${label}</span>${picture}</label>`
    return html`<label data-control=${d.key}><span>${label}</span>${choiceMenu(html, d, value, change)}</label>`
  }
  return html`<label data-control=${d.key}><span>${label}<output>${d.display?.(value) ?? Number(value.toFixed(4))}${d.unit ?? ''}</output></span>
    ${rangeInput({ response: 'slider', label, value, min, max, step, unit: d.unit ?? '', tip: label, change })}</label>`
}

export function parameters(dials: Dial[], patch: Patch, change: (p: Patch) => void) {
  return dials.filter(d => !d.hidden).map(d => control(d, patch[d.key]!, v => change({ [d.key]: v })))
}

export function programs(
  presets: Generator['presets'],
  patch: Patch,
  change: (values: Patch) => void,
  sound?: readonly string[],
  defaults: Patch = {},
) {
  // A panel without a titlebar uses the same sound dials and leaves stored takes alone.
  const keys = sound && new Set(sound)
  /** All that choosing a preset sets, with the defaults that it does not name. */
  const settings = (preset: Patch) =>
    Object.entries({ ...defaults, ...preset }).filter(([key]) => !keys || keys.has(key))
  const load = (preset: Patch) => change(Object.fromEntries(settings(preset)))
  return html`<nav class="patches" aria-label="Programs">
    <span class="model">Patches</span>
    ${presets.map(p => {
      const pressed = settings(p.patch).every(([key, v]) => (patch[key] ?? defaults[key]) === v)
      return keyButton(html, { label: p.name, pressed }, p.name, () => load(p.patch))
    })}
    ${keyButton(html, { label: 'Reset' }, 'Reset', () => load({}))}
  </nav>`
}

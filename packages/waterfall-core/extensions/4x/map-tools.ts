import { contact } from '@4xsimulator/sdk/perspective'
import { css, html, nothing } from 'lit'
import { icon } from '@waterfallsim/studio/ui/icons'
import { shield } from '@4xsimulator/sdk/court-ui'
import { type Desk, owner, starTypes } from '@4xsimulator/sdk/model'
import { overview } from '@4xsimulator/sdk/navigator'
import { defaultLayers } from '@4xsimulator/sdk/chart'
import type { Bridge } from '@4xsimulator/sdk/bridge'

// All controls here change the view. They never start a history step.
export function mapTools(d: Desk, b: Bridge) {
  const { layers } = b
  const toggle = (key: 'links' | 'borders' | 'fleets', name: string) => html`
    <button aria-pressed=${layers[key]} @click=${() => {
      layers[key] = !layers[key]
      d.refresh()
    }}>${icon('check', 15)}${name}</button>`
  return html`<div class="map-tools" role="group" aria-label="Map controls">
    <button popovertarget="map-layers" aria-haspopup="dialog" title="Map layers" aria-label="Map layers">
       ${icon('layers', 18)}<span>Layers</span></button>
    <div id="map-layers" popover="auto" role="dialog" aria-label="Map layers">
      <header><h2>Map layers</h2>
        <button popovertarget="map-layers" popovertargetaction="hide" aria-label="Close map layers">${icon('close', 16)}</button>
      </header>
      <div class="visibility">
        ${toggle('borders', 'Territories')}${toggle('links', 'Jump lanes')}${toggle('fleets', 'Fleets')}
        <button ?disabled=${b.flight} aria-pressed=${b.guides} @click=${() => {
          b.guides = !b.guides
          d.refresh()
        }}>${icon('check', 15)}Height guides</button>
      </div>
      <div class="visibility"><button @click=${() => d.open?.('borders')}>Paint borders</button>
      <button aria-pressed=${!!d.tradeOverlay} @click=${() => {
        d.tradeOverlay = !d.tradeOverlay
        d.refresh()
      }}>${icon('check', 15)}Trade routes</button></div>
      <h3>System names</h3>
      <div class="density">${(['all', 'key', 'none'] as const).map(
        (mode, i) => html`
        <button aria-pressed=${layers.labels === mode} @click=${() => {
          layers.labels = mode
          d.refresh()
        }}>${['Auto', 'Colonies', 'Off'][i]}</button>`,
      )}
      </div>
      <p>Auto shows more names as you zoom in. Highlighted lanes connect the selected or hovered star to its neighbors.</p>
      <div class="map-key"><span><i>♛</i>Capital</span><span><i>◆</i>Science ship</span>
        <span><i>➤</i>Fleet</span><span><i>⬟</i>Mining ship</span></div>
      <button @click=${() => {
        Object.assign(layers, defaultLayers)
        b.guides = false
        d.tradeOverlay = false
        d.refresh()
      }}>${icon('reset', 15)}Reset layers</button>
    </div>
    <button ?disabled=${b.flight} aria-pressed=${b.overview && !b.flight} aria-label="Galaxy overview" title=${b.flight ? 'Overview available in map view' : 'Show or hide the overview'}
      @click=${() => {
        b.overview = !b.overview
        d.refresh()
      }}>
      <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">
       <path d="m2 6 6-3 8 3 6-3v15l-6 3-8-3-6 3zM8 3v15m8-12v15"/>
      </svg>
    </button>
    ${b.overview && !b.flight ? html`<div class="overview-frame">${overview(d, b)}</div>` : nothing}
    <i class="line"></i>
    <button class="zoom" aria-label="Zoom map out" title="Zoom out" @click=${() => b.magnify(0.8)}>${icon('minus', 17)}</button>
    <button id="zoom-level" aria-label="Reset map view" title="Reset view · Home" @click=${() => b.home()}>100%</button>
    <button class="zoom" aria-label="Zoom map in" title="Zoom in" @click=${() => b.magnify(1.25)}>${icon('plus', 17)}</button>
  </div>`
}

export function selection(d: Desk, b: Bridge) {
  const g = d.game
  const s = g.systems[d.system]!
  const known = contact(g, d.system)
  const nation = known ? g.factions[owner(s)] : undefined
  const name = known ? s.name : 'Uncharted star'
  const details = nation?.name ?? (known ? starTypes[s.star] : 'Unsurveyed')
  return html`<div class="selected-system">
    <button class="readout" aria-label="Inspect selected system" title=${'Inspect ' + name + ' · ' + details}
      @click=${() => d.open?.('system')}>
      ${nation ? shield(nation, 29) : icon('star', 24)}
      <span><b>${name}</b><small>${details}</small></span>
    </button>
    <button aria-label="Locate selected star" title="Center selected star · F" @click=${() => {
      b.focus(s)
      d.refresh()
    }}>${icon('focus', 19)}</button>
  </div>`
}

export const mapStyles = css`
  .selected-system,.map-tools {display:flex;align-items:center;gap:3px}
  .selected-system {min-width:0}
  .map-tools {justify-self:end}
  .map-tools svg,.selected-system>button:last-child svg {color:#a8ccdf}
  .map-tools button[aria-pressed=true],.map-tools button:has(+ :popover-open) {color:var(--aqua);background:#62dec51a}
  .map-tools button[aria-pressed=true] svg {color:var(--aqua)}
  .readout {min-width:0;text-align:left}
  .readout span {min-width:0;display:grid;gap:2px}
  .readout :is(b,small){overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.25}
  .readout b {font-size:16px;font-weight:650}
  .readout small {font-size:12px;color:#b6cbde;font-weight:450}
  #zoom-level {font:600 12px ui-monospace,monospace;min-width:46px;padding:0;color:#d7eaff}
  footer {--overview-height:120px}
  .overview-frame {position:fixed;bottom:calc(var(--foot) + 10px);right:14px;width:192px;height:var(--overview-height);border-radius:9px;box-shadow:0 6px 22px #0008}
  #map-layers {
    position:fixed; inset:auto max(8px,env(safe-area-inset-right)) calc(var(--foot) + 8px) auto;
    margin:0; width:min(320px,100vw - 16px);padding:12px;
    border:1px solid #98c3eb54;background:linear-gradient(145deg,#122a40,#081322);
    border-radius:12px;color:#edf8ff;box-shadow:0 12px 36px #0009;
    max-height:calc(100dvh - var(--foot) - 16px);overflow:auto;overscroll-behavior:contain;scrollbar-width:thin
  }
  #map-layers:popover-open{display:grid;gap:10px}
  #map-layers header {display:flex;align-items:center;justify-content:space-between;padding-left:5px}
  #map-layers h2{font-size:16px}
  #map-layers h3{font-size:11px;text-transform:uppercase;letter-spacing:.12em;color:var(--aqua);margin:6px 0 0}
  #map-layers button{border:1px solid #aac6e332;min-height:38px;padding:0 6px}
  #map-layers button[aria-pressed=true]{border-color:#83f3df75}
  #map-layers button[aria-pressed=false] svg{opacity:0}
  #map-layers .visibility button{justify-content:flex-start}
  #map-layers p{color:#b2c6da;font-size:12px;line-height:1.5;margin:0 2px}
  #map-layers .visibility,.map-key {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
  #map-layers .density{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
  .map-key {font-size:12px;border-top:1px solid #aac6e332;padding:10px 0 2px}
  .map-key i {display:inline-block;text-align:center;width:24px;color:#ffda9d;font-style:normal}
  @media(max-width:1199px){.map-tools>button span{display:none}}
  @media(max-width:930px){.readout>svg{display:none}.readout b{font-size:14px}}
  @media(max-width:760px){
    .map-tools>.zoom,.map-tools>.line,#zoom-level,.selected-system{display:none}
    .map-tools{gap:1px}
  }
  @media(max-width:760px) and (min-height:600px) {
    footer:not(:has(.overview-frame,.orders)) .selected-system {
      display:flex;position:fixed;bottom:calc(var(--foot) + 7px);left:50%;transform:translateX(-50%);
      width:max-content;max-width:calc(100vw - 24px);padding:1px 6px;
      background:#09182beb;border:1px solid #8fbde04d;border-radius:10px;box-shadow:0 4px 16px #0006
    }
    .selected-system .readout>svg {display:block;width:23px;height:28px}
    .selected-system .readout span{gap:1px}
    .selected-system .readout small{font-size:11px}
    .selected-system>button:last-child{min-width:40px}
    .selected-system .readout{padding-inline:6px 10px}
  }
  @media(max-height:510px){footer{--overview-height:96px}.overview-frame{width:154px}.readout b{font-size:13px}}
`

// Distinct silhouettes keep pinned apps identifiable when their labels collapse.
const shortcuts: Record<string, string> = {
  factions: 'M4 21V3m0 1c6-5 10 4 16 0v10c-6 4-10-5-16 0',
  realm: 'M12 3l8 3v6q-1 6-8 9-7-3-8-9V6zM12 7v9m-4-5h8',
  dynasty: 'M8 5h8v6H8zM12 11v4m-7 3v-3h14v3M3 18h4v3H3zM17 18h4v3h-4z',
  council: 'M2 9l10-6 10 6H2zm3 3v6m5-6v6m4-6v6m5-6v6M2 21h20',
  magic: 'M3 21l13-13 3 3L6 24zM6 4v5M3.5 6.5h5M18 15v6m-3-3h6m-3-16v3m-1.5-1.5h3',
  graphics: 'M3 4h18v13H3zM8 21h8m-4-4v4M4 15l5-5 4 4 2-2 5 4M15 8h.2',
  starships: 'M12 2l9 18-9-4-9 4zM12 7v9M8 21h8',
}
export function shortcut(id: string) {
  const path = shortcuts[id]
  return path
    ? html`<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d=${path}/></svg>`
    : null
}

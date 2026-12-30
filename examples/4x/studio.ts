import { planetApp, planetStyles } from '@4xsimulator/sdk/planet-ui'
import { genealogyApp, genealogyStyles } from '@4xsimulator/sdk/genealogy'
import { shortcut, mapStyles, selection, mapTools } from '@4xsimulator/sdk/map-tools'
import { overviewStyles } from '@4xsimulator/sdk/navigator'
import { windowStyles, windowSwitcher } from '@4xsimulator/sdk/windows'
import { instrumentStyles } from '@4xsimulator/sdk/instruments'
import { beginDecade, petition } from '@4xsimulator/sdk/decade'
import { decadeApp } from '@4xsimulator/sdk/decade-ui'
import { CommandBar, commandStyles } from '@4xsimulator/sdk/command'
import { commands } from '@4xsimulator/sdk/perspective'
import { chanceryApps } from '@4xsimulator/sdk/chancery'
import { personalApps } from '@4xsimulator/sdk/personage'
import { successionApps } from '@4xsimulator/sdk/succession'
import { dietApps } from '@4xsimulator/sdk/diet-ui'
import { millApp } from '@4xsimulator/sdk/mill'
import { bourseApps } from '@4xsimulator/sdk/bourse'
import { embassyApps } from '@4xsimulator/sdk/embassy'
import { feudalApps } from '@4xsimulator/sdk/fealty-ui'
import { reconcileWars } from '@4xsimulator/sdk/fealty'
import { configurations, replaceGalaxy } from '@4xsimulator/sdk/actions'
import { courtJourneys, shield } from '@4xsimulator/sdk/court-ui'
import { expeditions } from '@4xsimulator/sdk/expedition-ui'
import { syncDomains } from '@4xsimulator/sdk/domains'
import { realmApp, followWorld } from '@4xsimulator/sdk/realm'
import { ensureFamilies } from '@4xsimulator/sdk/lineage'
import { review } from '@4xsimulator/sdk/honours'
import { orderApps, achievementApp } from '@4xsimulator/sdk/orders'
import { landingApp } from '@4xsimulator/sdk/board'
import { courtApps } from '@4xsimulator/sdk/court'
import { institutionApps } from '@4xsimulator/sdk/institutions-ui'
import { societyApps } from '@4xsimulator/sdk/society-ui'
import { financeApps, financeStyles, signed } from '@4xsimulator/sdk/finance-ui'
import { monthlyIncome } from '@4xsimulator/sdk/economy'
import { html, css, LitElement, nothing } from 'lit'
import { offerPage, scriptPanel } from '@waterfallsim/sdk/automation'
import { EventLog, logger } from '@waterfallsim/studio/scene/event-log'
import { EventViewer } from '@waterfallsim/studio/ui/event-viewer'
import { experimentsApp } from '@4xsimulator/sdk/experiments'
import { Timeline } from '@4xsimulator/sdk/timeline'
import { forcesApps } from '@4xsimulator/sdk/forces'
import { technologyApps, age } from '@4xsimulator/sdk/technology'
import { designerApp, designerStyles } from '@4xsimulator/sdk/designer'
import { rates, target, interval, deadline, monthLabel, type Target } from '@4xsimulator/sdk/chronometer'
import { signals, observed } from '@4xsimulator/sdk/watches'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import { choose, leadersApps } from '@4xsimulator/sdk/leaders'
import { selectField, toggleButton } from '@waterfallsim/sdk/controls'
import { Desktop, type DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import '@waterfallsim/studio/ui/instrument-menu'
import { collectNotes, type Galaxy, type Desk, date } from '@4xsimulator/sdk/model'
import { courtGalaxy as generate } from '@4xsimulator/sdk/genesis'
import { advance, standings } from '@4xsimulator/sdk/campaign'
import { Graphics } from '@4xsimulator/sdk/graphics'
import { operations } from '@4xsimulator/sdk/operations'
import { directOrder } from '@4xsimulator/sdk/fleet'
import { Bridge } from '@4xsimulator/sdk/bridge'
import { economyApps } from '@4xsimulator/sdk/economy-ui'
import { councilApps } from '@4xsimulator/sdk/council-ui'
import { fleetApps } from '@4xsimulator/sdk/fleet-ui'
import { designApps } from '@4xsimulator/sdk/design'
import { orbitApps } from '@4xsimulator/sdk/orbits'
import { automation } from '@4xsimulator/sdk/automation'
import { fromMap, toMap } from '@4xsimulator/sdk/exchange'

const available = new Set<never>()
// Retain the shared searchable event log, selection, exports and filters.
class RoyalChronicle extends EventViewer {
  static override styles = [
    ...EventViewer.styles,
    [
      css`
 :host{--face:#142237;--type:system-ui,sans-serif;--raised:inset 0 0 0 1px #9bb5ce45;--pressed:inset 0 0 0 1px #738fc866;--groove:none;gap:9px;color:#e2edf7;color-scheme:dark;height:clamp(300px,58vh,590px);min-height:270px;border-radius:8px;background:#0c192b}
 .table,.field,article{border-radius:7px;background:#0c1726;color:#dce7fb;box-shadow:var(--pressed)}
 button,button:hover,select,select option,search-field,.levels button[aria-pressed=true],.levels button[aria-pressed=true]:hover{color:#e0f3ff;background:#1b304b;border-radius:5px;box-shadow:var(--raised);min-height:30px;--silver-ink:#ebf5fa;--desk-mid:#a6b6d4}
 .levels button[aria-pressed=true]{color:#ffd494;background:#43334a}
 .levels button[aria-pressed=false]{opacity:.6}
 row-table{--row-hover:#23455e;--row-chosen:#3f3b54;--row-chosen-ink:#ffdfa2;--desk-paper:#1a2a40;--ui-muted:#9eb1ce;--aqua:#ffda96;color-scheme:dark;color:#d5e4f2;--ui-label:12.5px}
 row-table::part(cell){padding-block:5px;line-height:19px;user-select:text;border-bottom:1px solid #8da1d018}
 row-table::part(head-level){min-width:44px;white-space:nowrap}
 row-table::part(head){color:#ffda96;box-shadow:0 1px 0 #7f7656}
 .field,.field p,pre{user-select:text}
 row-table,.field{scrollbar-color:#426184 transparent;scrollbar-width:thin}
 copy-value{--desk-face:#dceafb;--aqua:#efc987;border-radius:6px}
 footer{color:#b1c3db}
 `,
    ],
  ]
}
customElements.define('royal-chronicle', RoyalChronicle)
const emblem = {
  glass:
    'data:image/svg+xml,' +
    encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-7 -8 114 116">
  <defs><radialGradient id="body" cx=".26" cy=".22" r=".83"><stop stop-color="#b2fff5"/><stop offset=".36" stop-color="#2babb4"/><stop offset=".74" stop-color="#104664"/><stop offset="1" stop-color="#061427"/></radialGradient></defs>
  <g transform="rotate(-30 50 50)" stroke="#ffe5ad"><ellipse cx="50" cy="50" rx="48" ry="16" fill="none" stroke-width="4"/>
  <circle cx="50" cy="50" r="34" fill="url(#body)" stroke="#c2fff7" stroke-width="2"/>
  <path d="M2 50a48 16 0 0096 0" fill="none" stroke-width="5"/></g>
  <path fill="white" d="M72 1l2 10 9 3-9 2-2 11-3-11-10-2 10-3z"/></svg>`),
}

const styles = css`
:host{
  --tint:212 48%;--opacity:.96;--blur:16px;--radius:12px;--rim:.28;--sheen:.1;
  --aqua:#86f8de;--ui-muted:#b0c6d7;--accent:var(--aqua);--dial-size:54px;
  --head:calc(62px + env(safe-area-inset-top));--foot:calc(60px + env(safe-area-inset-bottom));
  display:block;position:fixed;inset:var(--head) 0 var(--foot);
  font:14px/1.4 system-ui,sans-serif;color:#edf8ff;
}
#chart-ink{position:fixed;inset:0;width:100%;height:100%;pointer-events:none}
#wallpaper{position:fixed;inset:0;width:100%;height:100%;touch-action:none;cursor:grab}
#wallpaper:active{cursor:grabbing!important}
#wallpaper:focus-visible{box-shadow:inset 0 0 0 2px #8adff6}
.bar,footer{
  position:fixed;left:0;right:0;display:grid;align-items:center;
  grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);
  gap:10px;padding-inline:max(14px,env(safe-area-inset-left)) max(14px,env(safe-area-inset-right));
  background:linear-gradient(96deg,#0c1d31fa,#081327f5 46%,#0b1b2cfa);
  box-shadow:0 5px 24px #03081866;font-variant-numeric:tabular-nums
}
.bar{z-index:7;top:0;height:var(--head);padding-top:env(safe-area-inset-top);border-bottom:1px solid #8bbde43b}
.brand,.pins,.history,.dock{display:flex;align-items:center;gap:4px}
.brand{gap:10px;width:max-content;font-size:18px;font-weight:620;letter-spacing:-.55px}
.brand b{color:var(--aqua);font-weight:850;margin-right:3px;letter-spacing:-1px;font-style:italic}
.bar instrument-menu::after{content:"APPS";pointer-events:none;display:block;text-align:center;font-size:9px;font-weight:750;letter-spacing:.16em;color:#a8efe6;line-height:11px;margin-top:-9px}
.history{justify-self:end;gap:1px}
.bar button,footer button{padding:0 9px;font-size:13px;gap:7px;min-height:39px;font-weight:550;color:#dbe8f5;border-radius:7px;cursor:pointer}
.bar button:disabled,footer button:disabled{opacity:.42;cursor:default}
.bar button svg,.dock button svg{color:#a3cadd}
.bar button[data-open],footer button[data-open]{box-shadow:inset 0 -2px var(--aqua)}
.bar button[data-active],footer button[data-active],.bar button[aria-pressed=true]{background:#77e9df20;color:var(--aqua)}
.bar button:enabled:hover,footer button:enabled:hover{background-color:#9bd9ff1b;color:#fff}
.bar button:focus-visible,footer button:focus-visible{box-shadow:inset 0 0 0 2px var(--aqua)}
.bar .history>button{width:38px;padding:0;position:relative}
.history>button span{display:none}
.line{width:1px;height:23px;background:#9dc4e433;display:block;margin:0 5px}
footer{z-index:4;bottom:0;height:var(--foot);padding-bottom:env(safe-area-inset-bottom);
  border-top:1px solid #8bbde43b;box-shadow:0 -4px 25px #02082061}
.dock .clock{white-space:nowrap;font:650 14px ui-monospace,monospace;gap:10px;border:1px solid #7698c138;background:#030b1c99;padding-inline:13px}
.bar .history .pivot{width:auto;padding:0 9px;border:1px solid #83f3df61;color:var(--aqua);border-radius:8px}
.bar .pivot[aria-pressed=true]{background:var(--aqua);color:#072534}
.bar .design-pin button{background:#f4c67b1f;border:1px solid #f4c67b68;color:#ffdeaa}
.bar .design-pin button svg{color:#ffdc95}
.bar .design-pin button span{display:none}
.bar .design-pin button::after{content:"Design"}
.dock button.transport{background:#6ad3c51a;color:var(--aqua);min-width:34px}
.dock button.transport svg{color:var(--aqua)}
.dock .pace{font-variant-numeric:tabular-nums;font-weight:670}
.instrument .clock-speeds{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:3px}
.instrument .clock-speeds button{padding:4px 0;font-size:13px}
.instrument .run-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.instrument .run-fields :is(input,select){max-width:100%;width:100%;min-width:0}
.instrument progress{width:100%;accent-color:var(--aqua)}
.clock em{font:600 12px system-ui,sans-serif;color:#ffda93}
.clock[data-running] em{color:var(--aqua)}
.summons-stack,.toast{position:fixed;z-index:9;bottom:calc(var(--foot) + 12px);left:50%;transform:translateX(-50%);max-width:min(500px,90vw);background:#102537fa;border:1px solid #83f3df80;border-radius:9px;padding:9px 14px;overflow-wrap:anywhere;box-shadow:0 4px 18px #01061780}
.summons-stack{display:grid;justify-items:center;gap:4px;background:none;border:none;padding:0;pointer-events:none;width:max-content}
footer .orders{background:#102537fa;color:var(--aqua);min-height:32px}
footer:has(~ desktop-window:not([hidden])) .summons-stack{display:none}
@media(max-width:805px) and (min-height:600px){.summons-stack{bottom:calc(var(--foot) + 65px)}}
@media(max-width:940px){
  footer:has(.overview-frame) .summons-stack{bottom:calc(var(--foot) + var(--overview-height) + 20px)}
}
.toast{pointer-events:none}
.toast.error{border-color:#ffb697;color:#ffd1bd}
/* The desktop itself bounds drag and resize. Both toolbars stay in reach. */
desktop-window{
  position:absolute;
  --window-height:min(var(--arranged-height,100dvh),100dvh - var(--head) - var(--foot) - 16px)!important;
  border-radius:var(--radius);box-shadow:0 10px 32px #0007;
}
desktop-window[front]{box-shadow:0 16px 48px #0009,0 0 0 1px #a0f4ed67;--rim:.36}
desktop-window:not([floating]){top:8px;left:clamp(8px,var(--offset,14px),100vw - var(--window-width) - 8px)}
desktop-window[data-side=right]:not([floating]){left:max(8px,100vw - var(--window-width) - var(--offset,14px))}
.instrument{
  --mark:#86f8de;--plate:#10283d;container-type:inline-size;display:grid;
  grid-template-columns:minmax(0,1fr);align-content:start;gap:11px;padding:14px;
  background:linear-gradient(146deg,var(--plate),#081526 88%);overflow-wrap:anywhere
}
.instrument h2{font-weight:640;font-size:21px;line-height:1.24}
.instrument h3{font-size:12px;text-transform:uppercase;letter-spacing:.12em;color:var(--mark);margin:0}
.instrument strong{color:var(--mark)}
.instrument :is(p,small,.muted){margin:0;font-size:12.5px;font-weight:450;line-height:1.48;color:var(--ui-muted)}
.instrument label{display:grid;gap:4px;align-content:start;color:var(--ui-muted);font-size:13px}
.instrument :is(input,select){width:100%;min-width:0;min-height:38px;font:14px system-ui,sans-serif;background:#030d1a99;border:1px solid #b9dafe3b;padding:6px 8px;border-radius:7px;color:#e9f7ff;accent-color:var(--mark)}
.instrument input[type=range]{padding:0}
.instrument :is(input,select):focus{border-color:var(--mark)}
.instrument button{background:#bbddff0c;border:1px solid #c7e6ff32;min-height:38px;padding:7px 11px;font-weight:550;font-size:13px;gap:6px;border-radius:7px}
.instrument button:hover:enabled{background:#a3d6fc25}
.instrument button[aria-pressed=true]{color:var(--mark);border-color:var(--mark);background:color-mix(in srgb,var(--mark) 10%,transparent)}
.instrument button.primary{background:var(--mark);color:#0c1d2d;font-weight:700}
.instrument button.primary:hover:enabled{background:#ecffff;color:#0a2237}
.instrument button:disabled{opacity:.52}
.instrument .danger{color:#ffb9a7}
.instrument .card,.stack,.grid{display:grid;gap:7px;grid-template-columns:minmax(0,1fr)}
.instrument .card{background:#030d1a75;padding:10px;border-radius:9px;border:1px solid #9fc9f216}
.grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.row>*{flex:1 1 auto}
.instrument :is(.card,.stack,.grid,.row)>*,.instrument label{min-width:0}
.portrait-picker,.instrument .kin{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:9px;text-align:left}
.kin span{min-width:0;overflow-wrap:anywhere}
.kin small{display:block}
.pedigree{display:grid;grid-template-columns:minmax(0,1fr);gap:15px;background:linear-gradient(#d9bd73aa,#d9bd73aa) center/1px 100% no-repeat}
.pedigree .card,.pedigree .kin{background:#141b2d}
.pedigree .grid{position:relative}
.tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;background:radial-gradient(ellipse at 45% 25%,#254863,#061122);padding:7px;border-radius:12px}
.instrument .pictures summary,.instrument .pictures button{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:6px;text-align:left;line-height:1.3;min-width:0}
.instrument .pictures summary{grid-template-columns:auto 1fr auto;color:#f7faff;background:#07162788;padding:6px;border:1px solid #b9dafe3b;border-radius:7px;font-size:13px}
.pictures summary::-webkit-details-marker{display:none}
.pictures summary span{min-width:0}
.pictures[open] summary{border-color:var(--mark)}
.pictures>div{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,137px),1fr));gap:4px;padding-top:6px}
.instrument .pictures button{font-size:12px;padding:4px}
.instrument .tiles button{min-width:0;font-size:11px;display:flex;flex-direction:column;padding:6px 2px;gap:2px;background:linear-gradient(130deg,color-mix(in srgb,var(--faction) 20%,#11233a),#08132a);border-color:color-mix(in srgb,var(--faction) 35%,transparent)}
.tiles b,.tiles small{display:block;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tiles small{font-size:10px}
.instrument .tiles button[aria-pressed=true]{background:linear-gradient(#665232,#594136);color:#ffecbc}
.star-map g[role=button]:is(:hover,:focus-visible)>polygon{fill:#589af848;stroke:#dafaff;stroke-width:2}
.chronicle royal-chronicle{border-left:2px solid #bd9959;border-radius:5px;background:#142032}
.squares{grid-template-columns:repeat(4,minmax(0,1fr))}
.squares i{border:1px dashed #a0d8ff24;border-radius:8px}
.slots{grid-template-columns:1fr}
.instrument .slots button{display:grid;grid-template-columns:46px minmax(0,1fr) auto;justify-content:start;text-align:left;padding:2px 9px}
.mono{font:13px/1.45 ui-monospace,monospace;font-variant-numeric:tabular-nums}
.instrument summary{cursor:pointer;min-height:32px;color:var(--mark)}
.rank{display:grid;grid-template-columns:minmax(0,1fr) repeat(3,54px);font-size:13px;gap:4px;text-align:right}
.rank span:first-child{text-align:left}
event-viewer{height:min(520px,100dvh - 145px)}
.timeline{overflow:auto;max-height:40dvh;scrollbar-width:thin}
.timeline button{display:grid;justify-items:start;justify-content:stretch;text-align:left;gap:3px}
.timeline button[data-current]{border-left:4px solid var(--mark)}
.timeline button[data-off]{opacity:.73}
.changes{margin:0;white-space:pre-wrap;max-height:130px;overflow:auto;scrollbar-width:thin}
@container(max-width:315px){.instrument .rank{grid-template-columns:minmax(0,1fr) repeat(3,43px);font-size:12px}}
@media(max-width:1460px){
  .bar,.pins,.dock{gap:2px}
  .pins button,.dock button{padding-inline:7px}
  .brand{font-size:17px;gap:5px}
  .pins button{width:auto;min-width:62px;font-size:11px;flex-direction:column;gap:3px;min-height:48px}
  .pins button span{white-space:nowrap}
  .pins button svg{width:19px;height:19px}
  .dock>button span{display:none}
}
@media(max-width:1190px) and (min-width:806px){
  .brand>span{display:none}
  .dock .clock em{display:none}
}
@media(max-width:1080px){
  .bar,footer{padding-inline:max(8px,env(safe-area-inset-left)) max(8px,env(safe-area-inset-right))}
  .bar{grid-template-columns:auto 1fr auto}
  .pins{justify-content:center}
  .pins button{min-width:38px;padding-inline:6px}
  .pins button span{display:none}
  footer button{padding-inline:6px}
  .dock,.map-tools{gap:1px}
  .dock .clock{padding-inline:8px;gap:6px}
  .line{margin-inline:3px}
}
@media(max-width:805px){
  .pins button:nth-child(n+5){display:none}
  footer{display:flex;justify-content:space-evenly;gap:4px}
  .dock{flex:1;justify-content:space-between}
  .dock>.line{display:none}
  .dock .clock svg{display:none}
  .dock .clock{font-size:13px}
}
@media(max-width:702px) and (min-width:576px), (max-width:441px){.brand>span{display:none}}
@media(max-width:575px){
  .bar{display:flex;justify-content:space-between}
  .bar .history>button{width:34px}
  .pins{display:none}
  .instrument{padding:11px}
  .instrument :is(input,select){font-size:16px}
  desktop-window:not([floating]){--offset:8px}
}
@media(max-width:560px){
  .dock .clock em,.dock .line{display:none}
  .dock .pace{font-size:12px;padding:0 3px}
  .dock .clock{padding:0 5px;font-size:12px}
}
@media(max-width:435px){
  .dock button.single-step{display:none}
  footer button{min-width:31px;padding-inline:4px}
}
@media(max-width:385px){.dock .pace{display:none}}
@media(max-width:415px){
  footer button{padding-inline:4px;min-width:31px}
  .history>.line{display:none}
  .brand{font-size:16px}
}
@media(max-width:360px){
  .bar .history>button{width:31px}
  .bar{gap:0}
  .brand{gap:4px}
  .brand{font-size:14px}
  .design-pin button{padding-inline:6px}
  .dock .clock{padding-inline:4px;gap:4px;font-size:11px}
  footer button{min-width:29px;padding-inline:3px}
  .clock em{font-size:11px}
  .bar,footer{padding-inline:5px}
}
@media(max-height:510px){
  :host{--head:calc(48px + env(safe-area-inset-top));--foot:calc(46px + env(safe-area-inset-bottom))}
  .bar instrument-menu::after{display:none}
}
footer .orders.summons{color:#ffe4ab;background:#201c20ef;border:1px solid #c49959b0;border-radius:9px;padding:5px 14px;font-weight:620}
footer .orders.summons:hover{background:#483527}
footer .orders{pointer-events:auto;color:#9df5dc;overflow-wrap:anywhere;min-height:27px}
@media(pointer:coarse){.instrument :is(button,select){min-height:44px}}
`

function download(text: string, name: string) {
  const href = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const a = document.createElement('a')
  a.download = name
  a.href = href
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(href), 30000)
}

function home(g: Galaxy) {
  const id = g.systems.findIndex(s => s.planets.some(p => p.owner === g.player))
  return id < 0 ? (g.fleets.find(f => f.owner === g.player)?.at ?? 0) : id
}

export class FourXDesktop extends LitElement implements Desk {
  static override styles = [
    ...foundation,
    styles,
    financeStyles,
    instrumentStyles,
    designerStyles,
    genealogyStyles,
    planetStyles,
    mapStyles,
    overviewStyles,
    windowStyles,
    commandStyles,
  ]
  readonly command = new CommandBar(this)
  mapInset(width: number) {
    return this.brush !== undefined ? 0 : this.command.inset(width)
  }
  focusMap() {
    this.renderRoot.querySelector<HTMLCanvasElement>('#wallpaper')?.focus({ preventScroll: true })
  }
  showMap() {
    this.focusMap()
    this.brush = undefined
    this.refresh()
  }
  sendFleet(id: number, i: number) {
    const fleet = this.game.fleets.find(v => v.id === id)
    if (!fleet) return false
    if (!commands(this.game, fleet.owner)) {
      this.inform(
        'Choose ' + this.game.factions[fleet.owner]!.name + ' in Perspective to issue orders.',
        true,
      )
      return false
    }
    const sent = this.edit(g => directOrder(g, id, i), 'Orders set · ' + this.game.systems[i]!.name)
    if (sent) this.command.cancelAim()
    return sent
  }
  readonly desktop = new Desktop(this, () =>
    this.renderRoot.querySelector<HTMLElement>('instrument-menu')?.focus(),
  )
  readonly bridge = new Bridge()
  tradeOverlay = false
  get borders() {
    return this.bridge.layers.borders
  }
  set borders(enabled: boolean) {
    this.bridge.layers.borders = enabled
  }
  brush: number | undefined
  stopPainting() {
    this.brush = undefined
    this.masked = false
    this.refresh()
  }
  titleIndex = 0
  faithIndex = 0
  realm = -1
  person = -1
  ship = -1
  readonly graphics = new Graphics(event => {
    if (event) {
      this.app.info(event)
      this.refresh()
    } else if (this.desktop.isOpen('graphics')) this.requestUpdate()
  })
  readonly automation = this.createAutomation()
  private createAutomation() {
    const api = automation(this, advance)
    const run = api.run
    api.run = source => {
      try {
        const result = run(source)
        this.app.info('Ran WaterfallScript', date(this.game.turn))
        return result
      } catch (error) {
        this.app.error('WaterfallScript submission failed')
        throw error
      }
    }
    return api
  }
  readonly history: Timeline
  readonly log = new EventLog(3000)
  private readonly app = logger('App', this.log)
  private readonly events = logger('Scene', this.log)
  private masked = false
  private clock = 0
  private rate = 0
  private pace: number = 3
  private goal: Target | undefined
  private stopping = ''
  private watchRealm = -1
  private message = ''
  private error = false
  private timeout = 0
  private publish = false
  private revoke: (() => void) | undefined
  system: number
  planet = 0

  constructor(initial = generate(7329)) {
    super()
    this.history = new Timeline(initial)
    this.system = home(initial)
    this.app.info('4XSimulator ready', initial.systems.length + ' systems · Seed ' + initial.seed)
    this.record(initial)
    this.addEventListener('keydown', e => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.defaultPrevented) return
      const target = e.composedPath()[0]
      if (
        target instanceof HTMLElement &&
        (target.matches('input,select,textarea') || target.isContentEditable)
      )
        return
      if (e.key.toLowerCase() === 'z' || e.key.toLowerCase() === 'y') {
        e.preventDefault()
        this.travel(e.shiftKey || e.key.toLowerCase() === 'y' ? 'redo' : 'undo')
      }
    })
    this.desktop.artwork = emblem
    const consolePanel = scriptPanel(this.automation, 'get_status()')
    const apps: DesktopApp[] = [
      decadeApp(
        this,
        () => this.startDecade(),
        months => this.jump(months, this.game.player),
      ),
      designerApp(this, id => {
        this.watchRealm = id
      }),
      ...orbitApps(this, this.graphics),
      planetApp(this),
      ...operations(this),
      this.graphics.app(),
      ...designApps(this),
      ...fleetApps(this),
      ...economyApps(this),
      ...financeApps(this),
      ...societyApps(this),
      ...courtApps(this),
      genealogyApp(this),
      ...chanceryApps(this),
      ...personalApps(this),
      ...successionApps(this),
      ...dietApps(this),
      ...embassyApps(this),
      ...bourseApps(this),
      millApp(this),
      this.frontiers(),
      realmApp(this),
      landingApp(this),
      ...orderApps(this),
      achievementApp(this),
      ...institutionApps(this),
      ...councilApps(this),
      ...courtJourneys(this),
      ...feudalApps(this),
      expeditions(this),
      configurations(this, source => this.automation.run(source), download),
      ...leadersApps(this),
      ...technologyApps(this),
      ...forcesApps(this),
      this.historyApp(),
      {
        id: 'events',
        title: 'Event Viewer',
        icon: 'list',
        width: 668,
        description: 'Inspect and search simulation events, desktop actions and errors.',
        view: () => html`<section class="instrument chronicle" data-panel="events" style="--mark:#ffda99;--plate:#25203c">
        <div class="row" style="padding:6px 10px;background:linear-gradient(110deg,#382342,#14273c);border:1px solid #caa36370;border-radius:7px">${shield(this.game.factions[this.game.player]!, 28)}<strong>Royal chronicle · ${date(this.game.turn)}</strong><small>${this.game.wars?.filter(w => w.end < 0).length ?? 0} active wars</small></div>
        <royal-chronicle .log=${this.log}></royal-chronicle></section>`,
      },
      this.timeApp(),
      experimentsApp(this, (message, error) => (error ? this.inform(message, true) : this.app.info(message))),
      this.viewApp(),
      this.fileApp(),
      {
        id: 'script',
        title: 'WaterfallScript',
        icon: 'json',
        width: 510,
        description: 'Inspect and script your galaxy. Run help() for commands.',
        view: () => html`<section>${consolePanel}</section>`,
      },
    ]
    this.desktop.install(
      ...apps.map(app => ({
        ...app,
        closed: () => {
          app.closed?.()
          this.app.info('Closed ' + app.title)
        },
      })),
    )
  }
  private record(g: Galaxy, old?: Galaxy, batch?: readonly string[]) {
    // Only report newly committed events. A failed script or a history jump
    // must not publish its intermediate states to Event Viewer.
    const items = g.log
    let added = items.length
    if (old && old.seed === g.seed) {
      for (let i = 0; i < items.length; i++) {
        if (items[i] === old.log[0] && items.slice(i).every((line, j) => line === old.log[j])) {
          added = i
          break
        }
      }
    }
    for (const line of batch ?? items.slice(0, added).reverse()) this.events.info(line)
    if (old && old.turn !== g.turn) {
      this.events.info(
        date(g.turn) + ' · Simulation advanced',
        g.factions
          .filter(f => !f.extinct)
          .map(f => f.name + ' · ' + f.credits + ' mana · ' + f.ore + ' ore · ' + f.science + ' science')
          .join('\n'),
      )
    }
    if (old && old.seed === g.seed) {
      for (const [i, f] of g.factions.entries()) {
        const then = old.factions[i]
        if (!then) continue
        if (age(then) !== age(f)) this.events.info(f.name + ' entered ' + age(f))
        for (const key of ['credits', 'ore'] as const) {
          const unit = key === 'credits' ? 'mana' : key
          if (then[key] >= 0 && f[key] < 0)
            this.events.warn(f.name + ' ran a deficit in ' + unit, date(g.turn) + ' · ' + f[key])
          if (then[key] < 0 && f[key] >= 0)
            this.events.info(f.name + ' cleared its ' + unit + ' deficit', date(g.turn))
        }
      }
    }
  }
  get game() {
    return this.history.value
  }
  get speed() {
    return this.rate
  }
  set speed(value: number) {
    if (value && this.game.decade && petition(this.game)) {
      this.speed = 0
      void this.open('decade')
      return
    }
    clearInterval(this.clock)
    if (!value) {
      this.history.commit()
      this.goal = undefined
    } else {
      if (!this.goal) this.pace = value
      this.stopping = ''
    }
    if (this.rate !== value)
      this.app.info(
        value ? 'Simulation running at ' + value + '×' : 'Simulation paused',
        date(this.game.turn),
      )
    this.rate = value
    if (value && this.isConnected) {
      const size = Math.max(1, Math.ceil(value / 10))
      this.clock = window.setInterval(
        () => {
          if (document.hidden) return
          const events: string[] = []
          let reason = ''
          const ok = this.commit(
            g => {
              const age = g.decade ? g.turn - g.decade.start : 120
              // A high-speed frame may span the next royal audience.
              const months = age < 120 ? Math.min(size, 12 - (age % 12)) : size
              const result = interval(g, months, this.goal, 25)
              reason =
                (g.decade && petition(g)?.title) ||
                (age < 120 && age + result.advanced === 120 ? 'First Decade · Verdict' : result.reason)
              events.push(...result.events)
            },
            '',
            'playback',
            events,
          )
          if (ok && reason) {
            this.speed = 0
            this.stopping = reason
            this.events.info(reason, date(this.game.turn))
            this.inform(reason)
            if (this.game.decade && (petition(this.game) || this.game.turn - this.game.decade.start === 120))
              void this.open('decade')
          }
        },
        (1000 * size) / value,
      )
    }
    this.refresh()
  }
  private startDecade() {
    if (
      !this.edit(g => {
        const next = generate(7329)
        beginDecade(next)
        replaceGalaxy(g, next)
      }, 'First Decade · Accession')
    )
      return
    this.ship = -1
    this.watchRealm = this.game.player
    this.tradeOverlay = true
    this.bridge.home()
    this.select(home(this.game))
    this.command.dismiss()
  }
  private stepMonth() {
    this.speed = 0
    if (this.game.decade && petition(this.game)) return void this.open('decade')
    this.edit(g => advance(g, 1), 'Advanced one month')
    if (this.game.decade && (petition(this.game) || this.game.turn - this.game.decade.start === 120))
      void this.open('decade')
  }
  private changePace(by: number) {
    const current = rates.findIndex(n => n === (this.speed || this.pace))
    const value = rates[(current + by + rates.length) % rates.length]!
    if (this.speed) this.speed = value
    else {
      this.pace = value
      this.refresh()
    }
  }
  private clockKey(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.defaultPrevented) return
    switch (e.key) {
      case ' ':
        this.speed = this.speed ? 0 : this.pace
        break
      case '.':
        this.stepMonth()
        break
      case '[':
        this.changePace(-1)
        break
      case ']':
        this.changePace(1)
        break
      default:
        return
    }
    e.preventDefault()
  }
  private jump(length: number, id: number, signal = 0, threshold = 0) {
    try {
      const goal = target(this.game, id, length, signal, threshold)
      this.speed = 0
      this.goal = goal
      this.speed = 120
    } catch (e) {
      this.inform(e instanceof Error ? e.message : 'Check the time limit.', true)
    }
  }
  override connectedCallback() {
    super.connectedCallback()
    if (this.publish) this.enableWebMCP()
    if (this.hasUpdated) this.bind()
  }
  override disconnectedCallback() {
    this.speed = 0
    clearTimeout(this.timeout)
    this.message = ''
    this.bridge.disconnect()
    this.graphics.disconnect()
    this.revoke?.()
    this.revoke = undefined
    super.disconnectedCallback()
  }
  enableWebMCP() {
    this.publish = true
    if (this.isConnected) this.revoke ??= offerPage(this.automation)
  }
  dispose() {
    this.remove()
    this.automation.close()
  }
  protected override firstUpdated() {
    // Listen inside the desktop so the event target is the grip, even after tiling.
    this.renderRoot.addEventListener('size-window', e => {
      if (e.target instanceof HTMLElement)
        e.target.closest<HTMLElement>('desktop-window')?.style.removeProperty('--arranged-height')
    })
    this.bind()
  }
  private bind() {
    void this.graphics.detect()
    this.bridge.connect(
      this.renderRoot.querySelector<HTMLCanvasElement>('#wallpaper')!,
      this,
      this.graphics,
      (i, inspect) => {
        if (this.command.aiming && this.ship >= 0) this.sendFleet(this.ship, i)
        else if (inspect) this.command.pick(i)
        else {
          this.command.close()
          this.select(i)
        }
      },
      id => {
        const repeat = this.ship === id
        const fleet = this.game.fleets.find(v => v.id === id)
        if (fleet) {
          this.command.fleet(fleet)
          this.app.info('Selected ' + fleet.name)
          if (repeat && commands(this.game, fleet.owner)) void this.open('starships')
        } else this.command.close()
      },
      i => {
        if (this.ship < 0) return
        this.sendFleet(this.ship, i)
      },
    )
  }
  refresh() {
    this.bridge.invalidate()
    this.requestUpdate()
  }
  select(system: number, planet = 0) {
    if (!this.game.systems[system]?.planets[planet]) return
    this.app.info(
      'Selected ' +
        this.game.systems[system]!.name +
        ' · ' +
        this.game.systems[system]!.planets[planet]!.name,
    )
    this.system = system
    this.planet = planet
    followWorld(this)
    this.refresh()
  }
  inspect(planet: number) {
    this.select(this.system, planet)
    void this.open('orbit')
  }
  async open(id: string) {
    const isNew = !this.desktop.isOpen(id)
    this.command.dismiss()
    this.masked = false
    this.brush = undefined
    this.refresh()
    await this.desktop.open(id)
    if (isNew) this.positionWindow(id)
    this.app.info('Opened ' + (this.desktop.apps.find(a => a.id === id)?.title ?? id))
  }
  // Open the next inspector on the less crowded side. Keep the two orbit
  // inspectors opposite each other and never relocate a window on focus.
  private positionWindow(id: string) {
    const target = this.renderRoot.querySelector<HTMLElement>('#desktop-' + id)
    if (!target) return
    let right = 0,
      left = 0
    for (const other of this.renderRoot.querySelectorAll<HTMLElement>('desktop-window')) {
      if (other === target) continue
      if (other.offsetLeft + other.offsetWidth / 2 > this.clientWidth / 2) right++
      else left++
    }
    const onRight = id === 'system' || id === 'designer' || (id !== 'orbit' && id !== 'time' && left > right)
    target.dataset.side = onRight ? 'right' : 'left'
    target.style.setProperty('--offset', 12 + ((onRight ? right : left) % 5) * 26 + 'px')
  }
  private inform(message: string, error = false) {
    clearTimeout(this.timeout)
    if (error) this.app.error(message)
    this.message = message
    this.error = error
    this.timeout = window.setTimeout(
      () => {
        this.message = ''
        this.requestUpdate()
      },
      error ? 5200 : 3000,
    )
    this.requestUpdate()
  }
  private changed(old: Galaxy) {
    const g = this.game
    if (!g.fleets.some(v => v.id === this.ship)) this.ship = -1
    if (g.seed !== old.seed || g.columns !== old.columns || g.rows !== old.rows) {
      this.speed = 0
      this.ship = -1
      this.brush = undefined
      this.bridge.home()
      this.system = home(g)
      this.planet = 0
    }
    if (!g.systems[this.system]?.planets[this.planet]) this.planet = 0
    if (
      g.seed !== old.seed ||
      old.systems[this.system]?.planets[this.planet]?.owner !==
        g.systems[this.system]?.planets[this.planet]?.owner
    )
      followWorld(this)
    this.command.changed(old)
    this.refresh()
  }
  edit(action: (draft: Galaxy) => void, message = '', batch?: readonly string[]) {
    if (this.speed) this.speed = 0
    this.stopping = ''
    return this.commit(action, message, undefined, batch)
  }
  private commit(
    action: (draft: Galaxy) => void,
    message: string,
    group?: string,
    batch?: readonly string[],
  ) {
    const old = this.game
    try {
      const next = structuredClone(old)
      const emitted: string[] = []
      if (batch) action(next)
      else collectNotes(next, emitted, () => action(next))
      const events = batch ? [...batch] : emitted
      const complete = () => {
        syncDomains(next)
        reconcileWars(next)
        review(next)
      }
      // For imports and snapshot replacements use the ordinary log diff.
      if (batch || events.length) collectNotes(next, events, complete)
      else complete()
      const step = this.history.edit(next, message, group === 'playback')
      if (!step) return true
      this.record(next, old, events.length ? events : undefined)
      if (!group) this.events.info('#' + step.id + ' · ' + step.title, step.detail)
      this.changed(old)
      if (message) this.inform(message)
      return true
    } catch (e) {
      this.speed = 0
      this.inform(e instanceof Error ? e.message : 'Unable to apply this change.', true)
      return false
    }
  }
  private travel(direction: 'undo' | 'redo' | number) {
    this.speed = 0
    this.stopping = ''
    const old = this.game
    if (typeof direction === 'number') this.history.go(direction)
    else this.history[direction]()
    this.changed(old)
    const text =
      (typeof direction === 'number' ? 'Returned to' : direction === 'undo' ? 'Undo to' : 'Redo to') +
      ' step ' +
      this.history.cursor.at
    this.app.info(text, date(this.game.turn))
    this.inform(text)
  }
  private historyApp(): DesktopApp {
    const { history: h } = this
    let filter = '',
      selected = -1,
      limit = 80
    return {
      id: 'history',
      title: 'History',
      icon: 'replay',
      width: 510,
      description: 'Undo, redo and compare all branches of your simulation.',
      view: () => {
        const { at, tip } = h.cursor
        const line = new Set(h.steps.trail(tip))
        const children = h.steps.children()
        const chosen = selected < 0 ? at : selected
        const entry = h.steps.get(chosen)
        const steps = [...h.steps.values()]
          .reverse()
          .filter(
            s =>
              !filter || (s.id + ' ' + s.title + ' ' + s.detail).toLowerCase().includes(filter.toLowerCase()),
          )
        const jump = (id: number) => {
          selected = -1
          this.travel(id)
        }
        return html`<section class="instrument" data-panel="history">
        <div class="row">
          <strong>Step ${at} · ${h.steps.size} edits</strong>
          <button ?disabled=${!h.canUndo} @click=${() => {
            selected = -1
            this.travel('undo')
          }}>Undo</button>
          <button ?disabled=${!h.canRedo} @click=${() => {
            selected = -1
            this.travel('redo')
          }}>Redo</button>
        </div>
        <p>Changing an earlier step creates a branch. Every other version stays here.</p>
        <input type="search" aria-label="Search history" placeholder="Search steps and changes" .value=${filter}
         @input=${(e: Event) => {
           filter = (e.target as HTMLInputElement).value
           limit = 80
           this.refresh()
         }}>
        <div class="timeline stack">
          ${steps.slice(0, limit).map(
            s => html`<button data-step=${s.id} aria-pressed=${chosen === s.id}
             ?data-current=${at === s.id} ?data-off=${!line.has(s.id)}
             @click=${() => {
               selected = s.id
               this.refresh()
             }} @dblclick=${() => jump(s.id)}>
            <span>#${s.id} · ${s.title}</span>
            <small>${date(s.turn)} · From #${s.parent} ${(children.get(s.parent)?.length ?? 0) > 1 ? ' · Branch' : ''}
            ${s.id === at ? ' · Current' : s.id === tip ? ' · Redo target' : ''}</small>
          </button>`,
          )}
          ${
            steps.length > limit
              ? html`<button @click=${() => {
                  limit += 80
                  this.refresh()
                }}>Older steps</button>`
              : nothing
          }
          <button aria-pressed=${chosen === 0} @click=${() => {
            selected = 0
            this.refresh()
          }}>Starting galaxy · #0</button>
        </div>
        <div class="card">
          <strong>#${chosen} · ${entry?.title ?? 'Starting galaxy'}</strong>
          ${
            entry
              ? html`<small>${new Date(entry.at).toLocaleString()} · ${entry.changes.length} changes</small>
          <pre class="changes mono">${entry.detail}</pre>`
              : nothing
          }
          <button class="primary" ?disabled=${chosen === at} @click=${() => jump(chosen)}>Go to step ${chosen}</button>
        </div>
       </section>`
      },
    }
  }
  private timeApp(): DesktopApp {
    let signal = 0,
      threshold = 0,
      months = 120
    const calendar = (turn: number) => date(turn).replace(' · ', '-')
    return {
      id: 'time',
      title: 'Simulation',
      icon: 'clock',
      width: 466,
      description: 'Play, step or stop at a future date or a change in any empire.',
      view: () => {
        const g = this.game
        const id = g.factions[this.watchRealm] ? this.watchRealm : g.player
        const n = monthlyIncome(g, id)
        const goal = this.goal
        return html`<section class="instrument" data-panel="time">
     <div class="row"><h2 class="mono">${date(g.turn)}</h2><strong>${this.rate ? 'Up to ' + this.rate + ' mo / sec' : 'Paused'}</strong></div>
     <div class="clock-speeds">
      ${[0, ...rates].map(rate =>
        toggleButton({ text: rate ? rate + '×' : 'Pause', pressed: rate === this.speed }, () => {
          this.speed = rate
        }),
      )}
     </div>
     <button @click=${() => this.stepMonth()}>Advance one month ${icon('end', 16)}</button>
     ${this.stopping ? html`<div role="status" class="card"><strong>${this.stopping}</strong><small>Paused at ${date(g.turn)}. Undo to rewind the run.</small></div>` : null}
     ${
       goal
         ? html`<div class="card"><strong>${g.factions[goal.id]!.name} · ${date(goal.end)}</strong>
       <progress max=${goal.end - goal.start} value=${g.turn - goal.start} aria-label="Simulation progress"></progress>
       <small>${monthLabel(goal.end - g.turn)} remaining · ${signals[goal.signal]} ${goal.signal === 1 || goal.signal === 2 ? goal.threshold : ''}</small>
       <span>${observed(g, goal.id, goal.signal)}</span>
       <button class="primary" @click=${() => {
         this.speed = 0
       }}>Stop here</button></div>`
         : html`
     <h3>Fast forward</h3>
     <div class="row">${[12, 120, 1200].map(n => html`<button @click=${() => this.jump(n, id)}>${icon('play', 13)} ${monthLabel(n)}</button>`)}</div>
     <div class="card">
     <h3>Run an experiment</h3>
     ${choose(
       'Watch empire',
       g.factions.map(f => f.name),
       id,
       k => {
         this.watchRealm = k
         this.refresh()
       },
     )}
     ${choose('Pause when', signals, signal, k => {
       signal = k
       threshold = k === 2 ? 100 : 0
       this.refresh()
     })}
     ${
       signal === 1 || signal === 2
         ? numberField(
             signal === 1 ? 'Mana below' : 'Population target',
             threshold,
             signal === 1 ? -1e9 : 1,
             1e9,
             'Check after each month.',
             n => {
               threshold = n
               this.refresh()
             },
             true,
           )
         : null
     }
     ${signal ? html`<small>Now · ${observed(g, id, signal)}</small>` : null}
     <div class="run-fields">
     ${numberField(
       'Months ahead',
       months,
       1,
       1200,
       'From one month to 100 years.',
       n => {
         months = n
         this.refresh()
       },
       true,
     )}
     <label>Stop by<input type="month" .value=${calendar(g.turn + months)} min=${calendar(g.turn + 1)} max=${calendar(g.turn + 1200)}
       @change=${(e: Event) => {
         const input = e.currentTarget as HTMLInputElement
         const [year, month] = input.value.split('-')
         try {
           months = deadline(g.turn, Number(year), Number(month))
           this.refresh()
         } catch {
           input.value = calendar(g.turn + months)
           this.inform('Choose a future month within 100 years.', true)
         }
       }}></label></div>
     <button class="primary" @click=${() => this.jump(months, id, signal, threshold)}>${icon('play', 15)} Run until ${date(g.turn + months)}</button>
     <small>Each month is simulated. Editing pauses the clock. Undo rewinds a whole run.</small>
     </div>`
     }
     <div class="stack">
      <h3>${g.observer ? 'Observing all empires' : 'Directing ' + g.factions[g.player]!.name}</h3>
      <div class="rank muted"><span>Faction</span><span>Stars</span><span>Tech</span><span>Fleet</span></div>
      ${standings(g).map(
        r => html`<div class="rank">
       <span><b style="color:${r.faction.color}">${r.faction.emblem}</b> ${r.faction.name}</span>
       <span>${r.systems}</span><span>${r.tech}</span><span>${r.power}</span></div>`,
      )}
      <p>Stars count systems held exclusively. Tech sums the three research fields. Fleet shows total hull power.</p>
     </div>
     <div class="card">
      <strong>${g.factions[id]!.name} · Monthly forecast</strong>
      <div class="row mono"><span>${signed(n.credits)} mana</span><span>${signed(n.ore)} ore</span><span>${signed(n.science)} science</span></div>
      <small>Includes ${n.taxes} tax and ${n.tickets - n.running} transit profit, before new orders.</small>
      <strong>Map shortcuts</strong><p>Focus the map. Space plays or pauses, period steps a month, and [ or ] changes speed.</p>
      <p>Pick a world and station soldiers in Garrisons. Advance time and watch the treasury. Rewind in History and try a smaller force.</p>
      <p>Every empire can act independently. Edit their designs, resolve a crisis or leave the simulation running. Event Viewer records what happens.</p>
     </div>
    </section>`
      },
    }
  }
  private frontiers(): DesktopApp {
    let chosen: number | undefined
    return {
      id: 'borders',
      title: 'Borders',
      icon: 'layers',
      width: 390,
      description: 'Draw territorial claims, mark neutral space and inspect protected trade lanes.',
      view: () => {
        const g = this.game
        const realm = chosen !== undefined && chosen < g.factions.length ? chosen : g.player
        return html`<section class="instrument finance" data-panel="borders">
        <h2>Atlas of claims</h2>
        <p>Claims mark diplomatic frontiers. Colonies and their inhabitants keep their owners. Unpainted systems follow the local flag.</p>
        <div class="row">
         ${toggleButton({ text: 'Borders', pressed: this.borders }, () => {
           this.borders = !this.borders
           this.refresh()
         })}
         ${toggleButton({ text: 'Trade lanes', pressed: this.tradeOverlay }, () => {
           this.tradeOverlay = !this.tradeOverlay
           this.refresh()
         })}
        </div>
        <div class="grid">${g.factions.map(
          (f, i) =>
            html`<button style=${'border-left:4px solid ' + f.color} aria-pressed=${realm === i} @click=${() => {
              chosen = i
              this.refresh()
            }}>${f.name} · ${g.systems.filter(s => s.claim === i).length}</button>`,
        )}
        <button aria-pressed=${realm === -1} @click=${() => {
          chosen = -1
          this.refresh()
        }}>Neutral</button>
        <button aria-pressed=${realm === -2} @click=${() => {
          chosen = -2
          this.refresh()
        }}>Restore local flag</button></div>
        <button class="primary" @click=${() => {
          this.borders = true
          this.brush = realm
          this.masked = true
          this.bridge.flight = false
          this.bridge.pivot = false
          this.refresh()
          this.focusMap()
        }}>Paint borders</button>
        <small>Drag across systems to paint. Each stroke is one Undo step. Right-drag to orbit. Esc finishes.</small>
        <button ?disabled=${!g.systems.some(s => s.claim !== undefined)} @click=${() =>
          this.edit(g => {
            for (const s of g.systems) delete s.claim
          }, 'Restored local flags')}>Restore all local flags</button>
      </section>`
      },
    }
  }
  private viewApp(): DesktopApp {
    const b = this.bridge
    return {
      id: 'bridge',
      title: 'Camera',
      icon: 'camera',
      width: 365,
      description: 'Move and tilt the galaxy, fly between stars or center a system by name.',
      view: () => html`<section class="instrument" data-panel="bridge">
    <label>Selected star
    ${selectField(
      { label: 'Selected star' },
      this.game.systems.map(
        (s, i) => html`<option value=${i} .selected=${i === this.system}>${s.name}</option>`,
      ),
      v => this.select(Number(v)),
    )}</label>
    <div class="row">
     <button aria-label="Zoom out" @click=${() => b.magnify(1 / 1.25)}>${icon('minus', 16)}</button>
     <button class="primary" @click=${() => b.home()}>Reset view</button>
     <button aria-label="Zoom in" @click=${() => b.magnify(1.25)}>${icon('plus', 16)}</button>
    </div>
    <div class="row">
     ${toggleButton({ text: 'Galaxy map', pressed: !b.flight }, () => {
       b.flight = false
       b.pivot = false
       this.refresh()
     })}
     ${toggleButton({ text: 'Flight', pressed: b.flight }, () => {
       b.flight = true
       this.refresh()
     })}
    <button @click=${() => {
      b.focus(this.game.systems[this.system]!)
      this.refresh()
    }}>Center selected</button></div>
    ${
      !b.flight
        ? html`<div class="row">
      <button @click=${() => {
        b.map.rotate(-0.23, 0)
        this.refresh()
      }}>Turn left</button>
      <button @click=${() => {
        b.map.rotate(0.23, 0)
        this.refresh()
      }}>Turn right</button>
      <button @click=${() => {
        b.map.rotate(0, 0.16)
        this.refresh()
      }}>Tilt up</button>
      <button @click=${() => {
        b.map.rotate(0, -0.16)
        this.refresh()
      }}>Tilt down</button>
      <button @click=${() => {
        b.map.rotate(0, -b.map.tilt)
        this.refresh()
      }}>Top down</button>
      ${toggleButton({ text: 'Height guides', pressed: b.guides }, () => {
        b.guides = !b.guides
        this.refresh()
      })}
    </div>`
        : null
    }
    <div class="card"><h3>${b.flight ? 'Flight controls' : 'Map controls'}</h3>
     <p>${b.flight ? 'Drag to look around. Fly with WASD, descend or rise with Q and E, and look with the arrows.' : 'Pivot clears the windows. Drag sideways to orbit or vertically to tilt. Turn Pivot off to pan. Middle-drag, right-drag or Shift-drag also orbits. WASD pans. Q/E turns and R/V tilts. F locks the center on your selected star.'}</p>
     <p>Scroll or pinch to zoom. Hover for a quick view. Click to inspect or Shift-click to select. Press Home to reset.</p>
     <p>Select a fleet arrow or science diamond, then right-click a star to travel. Select the marker again for orders.</p>
    </div>
   </section>`,
    }
  }
  private exportFile(data: string, name: string) {
    download(data, name)
    this.app.info(
      name.startsWith('Star-chart') ? 'Exported MapSimulator chart' : 'Saved simulation and branches',
      date(this.game.turn),
    )
  }
  private fileApp(): DesktopApp {
    const load = async (e: Event, chart: boolean) => {
      const field = e.currentTarget as HTMLInputElement
      const file = field.files?.[0]
      field.value = ''
      if (!file) return
      this.speed = 0
      const before = this.game
      try {
        const text = await file.text()
        if (!this.isConnected || !this.desktop.isOpen('files')) return
        if (this.game !== before) throw Error('Campaign changed during import. Choose the file again.')
        if (chart) {
          const next = fromMap(text)
          if (!this.edit(draft => replaceGalaxy(draft, next), 'Imported MapSimulator chart')) return
        } else {
          const timeline = Timeline.read(text)
          this.history.attach(timeline)
          this.stopping = ''
          this.watchRealm = -1
          if (!this.game.archive) {
            const model = structuredClone(this.game)
            ensureFamilies(model)
            this.history.edit(model, 'Founded the original houses')
          }
          this.ship = this.person = this.realm = -1
          this.changed(before)
          this.app.info('Imported simulation with ' + timeline.steps.size + ' steps')
          this.inform('Simulation loaded')
        }
        this.select(home(this.game))
        this.brush = undefined
        this.bridge.home()
      } catch (error) {
        this.inform(error instanceof Error ? error.message : 'Invalid file.', true)
      }
    }
    return {
      id: 'files',
      title: 'Galaxy Files',
      icon: 'folder',
      width: 430,
      description: 'Save or load your simulation or exchange a star chart with MapSimulator.',
      view: () => {
        const g = this.game
        return html`<section class="instrument" data-panel="files" style="--plate:#253148;--mark:#f8d794">
     <h2>${date(g.turn)} · ${g.systems.length} systems</h2>
     <p>${g.factions.length} factions · ${g.systems.reduce((n, s) => n + s.planets.length, 0)} planets · ${g.fleets.length} fleets</p>
     <div class="card"><h3>Simulation</h3>
     <p>Save before closing. This file keeps every empire, world and history branch.</p>
     <button class="primary" @click=${() => this.exportFile(this.history.save(), '4XSimulator-' + g.seed + '-' + g.turn + '.json')}>Save simulation</button>
     <label>Load simulation<input type="file" accept=".json" @change=${(e: Event) => load(e, false)}></label></div>
     <div class="card"><h3>MapSimulator</h3>
     <p>Exchange a star chart with lanes, a city per occupied system and units for fleets. Import starts a new simulation with factions grouped by colour.</p>
     <button @click=${() => this.exportFile(toMap(g), 'Star-chart-' + g.seed + '.json')}>Export star chart</button>
     <label>Import star chart<input type="file" accept=".json" @change=${(e: Event) => load(e, true)}></label>
     <p>Choose a stars map up to 20 × 12 with up to 12 colours and no blocked stars.</p></div>
     <p>An imported simulation joins your history as a branch. Your earlier experiments stay available.</p>
    </section>`
      },
    }
  }
  private pin(id: string) {
    const app = this.desktop.apps.find(a => a.id === id)!
    return html`<button title=${app.title} aria-label=${app.title} ?data-open=${this.desktop.isOpen(id)}
    ?data-active=${!this.masked && this.desktop.active === id} @click=${() => this.open(id)}>
    ${shortcut(id) ?? icon(app.icon, 17)}<span>${app.title}</span></button>`
  }
  protected override render() {
    const ship = this.game.fleets.find(v => v.id === this.ship && commands(this.game, v.owner))
    const touch = matchMedia('(pointer:coarse)').matches
    return html`<canvas id="wallpaper" tabindex="0" @keydown=${(e: KeyboardEvent) => this.clockKey(e)} aria-label=${this.bridge.flight ? 'Flight. Drag to look, WASD to fly.' : 'Galaxy map. Drag to ' + (this.bridge.pivot ? 'pivot' : 'pan') + ', F to center, Home to reset.'}></canvas>
  <canvas id="chart-ink" aria-hidden="true"></canvas>
  <nav class="bar" aria-label="Galaxy apps">
   <instrument-menu .available=${available} .extensions=${this.desktop.apps} .artwork=${this.desktop.artwork}
     @open-extension=${(e: CustomEvent<string>) => this.open(e.detail)}></instrument-menu>
   <span class="brand"><b>4X</b>Simulator</span>
   ${this.command.header()}
   <div class="design-pin">${this.pin('designer')}</div>
   <div class="pins">${['decade', 'character', 'planet', 'economy', 'genealogy'].map(id => this.pin(id))}</div>
   <div class="history">
    <button class="pivot" aria-pressed=${this.bridge.pivot && !this.bridge.flight} title="Pivot the galaxy · Drag to rotate and tilt · F centers a star" @click=${() => {
      const b = this.bridge
      this.brush = undefined
      this.command.dismiss()
      b.pivot = b.flight || !b.pivot
      b.flight = false
      this.masked = true
      this.refresh()
      this.focusMap()
    }}>Pivot</button>
    ${this.pin('history')}
    <button title="Undo" aria-label="Undo" ?disabled=${!this.history.canUndo} @click=${() => this.travel('undo')}>${icon('undo', 17)}</button>
    <button title="Redo" aria-label="Redo" ?disabled=${!this.history.canRedo} @click=${() => this.travel('redo')}>${icon('redo', 17)}</button>
    <i class="line"></i>
    ${windowSwitcher(this, this.renderRoot, this.desktop, id => this.open(id), this.masked)}
    <button title="Hide or restore windows" aria-label="Desktop" aria-pressed=${this.masked} @click=${() => {
      this.brush = undefined
      this.command.dismiss()
      this.masked = !this.masked
      this.app.info(this.masked ? 'Hid desktop windows' : 'Restored desktop windows')
      this.requestUpdate()
    }}>
     ${icon(this.masked ? 'eye' : 'hide', 18)}<span class="wide">Desktop</span>
    </button>
   </div>
  </nav>
  <footer>
   ${selection(this, this.bridge)}
   <div class="summons-stack">
    ${
      !this.masked &&
      !this.bridge.flight &&
      !this.speed &&
      !this.desktop.isOpen('decade') &&
      !this.command.aiming &&
      this.brush === undefined &&
      !ship &&
      (!this.game.decade || petition(this.game))
        ? html`<button class="tip orders summons" @click=${() => this.open('decade')}>${this.game.decade ? 'Council waiting · ' + petition(this.game)?.title : 'Play First Decade · 1600–1610'}</button>`
        : nothing
    }
    ${this.game.factions.some((f, i) => commands(this.game, i) && f.airship?.stage === 'Audience') && !this.masked ? html`<button class="tip orders" @click=${() => this.open('audiences')}>Envoy waiting · Diplomatic Audiences</button>` : nothing}
   ${this.command.aiming && ship ? html`<button class="tip orders" @click=${() => this.command.cancelAim()}>Choose a star for ${ship.name} · Cancel</button>` : this.brush !== undefined ? html`<button class="tip orders" @click=${() => this.stopPainting()}>Painting · ${this.game.factions[this.brush]?.name ?? (this.brush === -1 ? 'Neutral' : 'Local flag')} · Finish</button>` : ship ? html`<button class="tip orders" @click=${() => this.open('starships')}>${ship.name} · ${touch ? 'Tap for orders' : 'Right-click a star to route · Open orders'}</button>` : nothing}
   </div>
   <div class="dock">
    ${this.pin('bridge')}${this.pin('graphics')}${this.pin('borders')}<i class="line"></i>
    <button class="transport run" aria-label=${this.speed ? 'Pause simulation' : 'Play simulation'} title="Play or pause · Space on map" @click=${() => {
      this.speed = this.speed ? 0 : this.pace
    }}>${icon(this.speed ? 'pause' : 'play', 16)}</button>
    <button class="single-step" aria-label="Step one month" title="Step one month · Period on map" @click=${() => this.stepMonth()}>${icon('end', 15)}</button>
    <button class="pace" aria-label="Cycle simulation speed" title="Cycle simulation speed · [ and ] on map" @click=${() => this.changePace(1)}>${this.speed || this.pace}×</button>
    <button class="clock" ?data-running=${!!this.speed} ?data-open=${this.desktop.isOpen('time')}
     aria-label="Simulation" title="Simulation · Advance or pause time" @click=${() => this.open('time')}>
     ${icon('clock', 16)} ${date(this.game.turn)} <em>${this.goal ? 'Until ' + date(this.goal.end) : this.speed ? 'Running' : 'Paused'}</em></button>
    <i class="line"></i>${this.pin('starships')}${this.pin('system')}
   </div>
   ${mapTools(this, this.bridge)}
  </footer>
  ${this.brush !== undefined ? nothing : this.command.view()}
  ${this.desktop.windows(this.masked)}
  ${this.message ? html`<div class=${this.error ? 'toast error' : 'toast'} role="status">${this.message}</div>` : nothing}`
  }
}

customElements.define('four-x-desktop', FourXDesktop)
export function mount4XSimulator(parent: HTMLElement, initial?: Galaxy) {
  const desk = new FourXDesktop(initial)
  parent.append(desk)
  return desk
}

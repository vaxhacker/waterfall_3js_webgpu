import { css, html, LitElement } from 'lit'
import { offerPage } from '@waterfallsim/studio/automation/app'
import { Desktop, type DesktopReady } from '@waterfallsim/studio/ui/desktop'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import '@waterfallsim/studio/ui/instrument-menu'
import { mapApps, mapTypes, MapSession, type Tool } from '@mapsimulator/sdk/apps'
import { mapAutomation } from '@mapsimulator/sdk/automation'
import { MapProject, type MapKind } from '@mapsimulator/sdk/model'
import { paintMap } from '@mapsimulator/sdk/paint'
import { mapScriptApp, mapScriptStyles } from '@mapsimulator/sdk/script'
import type { MapSurface } from '@mapsimulator/sdk/surface'

export const compass = {
  glass:
    'data:image/svg+xml,' +
    encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
<defs><radialGradient id="sea" cx=".35" cy=".22" r=".82"><stop stop-color="#72c7c0"/><stop offset=".66" stop-color="#225468"/><stop offset="1" stop-color="#101d32"/></radialGradient></defs>
<circle cx="48" cy="48" r="46" fill="url(#sea)" stroke="#b8a778" stroke-width="3"/>
<g fill="none" stroke="#f9edc2"><circle cx="48" cy="48" r="38" stroke-dasharray="1 4"/><circle cx="48" cy="48" r="29"/></g>
<path fill="#ffdb8d" d="M48 6 56 39 84 48 56 56 48 90 40 56 12 48 40 39Z"/>
<path fill="#fb7557" d="M48 6 56 39 48 48 40 39Z"/><path fill="#203442" d="M48 48 56 56 48 90M48 48 12 48 40 56M48 48 56 39 84 48"/>
<circle cx="48" cy="48" r="6" fill="#fff5d8" stroke="#2c4448" stroke-width="3"/></svg>`),
}
const shortcuts = ['atlas', 'terrain', 'cities', 'units', 'move', 'archive']
const available = new Set<never>()

export class MapDesktop extends LitElement {
  static override styles = [
    ...foundation,
    mapScriptStyles,
    css`
:host {
  --tint: 197 36%; --opacity:.95; --blur:18px; --radius:15px; --rim:.29; --sheen:.25;
  --aqua:#ffda8a; --ui-muted:#c1cece; --accent:#ffda8a; --dial-size:62px;
  font:14px/1.35 system-ui,sans-serif; display:block; height:100dvh; color:#fff8e8;
}
#wallpaper {position:absolute;inset:0;pointer-events:none}
nav,footer {position:fixed;display:flex;align-items:center;gap:4px;z-index:7}
nav {left:max(12px,env(safe-area-inset-left));top:max(12px,env(safe-area-inset-top));padding:4px 7px; max-width:calc(100vw - 24px)}
nav strong {padding:0 10px 0 6px;font: bold 22px Georgia,serif;letter-spacing:-.8px}
nav .separator {width:1px;height:23px;background:#f6e0bd42;margin-inline:6px}
nav button {padding:0 9px}
nav button[data-open] {box-shadow:inset 0 -2px #ffda8a6b}
nav button[data-active],nav button[aria-pressed=true] {color:var(--aqua);background:#ffd08620}
footer{z-index:1;bottom:12px;right:12px;gap:14px;font:12px ui-monospace,monospace;padding:8px 14px;pointer-events:none}
footer b{color:var(--aqua)}
desktop-window:not([floating]){top:82px;left:clamp(9px,1.4vw + var(--desktop-slot)*20px,100vw - var(--window-width) - 9px);--window-height:calc(100dvh - 95px)}
.instrument{--mark:#f8cf8c; --plate:#203443; container-type:inline-size; display:grid;gap:12px;
  padding:15px;background:linear-gradient(125deg,var(--plate),#101d25 85%);font-size:14px; line-height:1.4}
[data-panel=terrain]{--plate:#1a453e;--mark:#95ecc7}
[data-panel=units]{--plate:#482936;--mark:#ffb093}
[data-panel=cities]{--plate:#25365a;--mark:#8fd9ff}
[data-panel=move]{--plate:#1e373f;--mark:#bce789}
[data-panel=routes]{--plate:#343254;--mark:#d2baff}
.instrument strong,.instrument b {color:var(--mark)}
.instrument strong{font: bold 20px Georgia,serif;word-break:break-word}
button {display:inline-flex;gap:7px;align-items:center;justify-content:center;min-height:36px;font-weight:560}
.instrument button {padding:7px 10px; background:#eaf8ff10; border:1px solid #ffffff19;border-radius:8px}
.instrument button:hover:enabled {background:#ffffff21}
.instrument button[aria-pressed=true]{border-color:var(--mark);background:#ffdf9d11;color:var(--mark)}
.instrument .primary{font-weight:720;min-height:40px;background:var(--mark);color:#152533}
.instrument .primary:hover:enabled{background:#fff2c9}
.instrument button:disabled{opacity:.58}
.charts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
.charts button{display:grid;gap:6px;min-width:0;grid-template-columns:60px 1fr;text-align:left;padding:5px}
.chart canvas {width:60px;height:54px;border-radius:5px;object-fit:cover;box-shadow:0 0 0 1px #ffffff2f}
.chart span{font-size:13px}
small,p{display:block;margin:0;font-size:12px;font-weight:450;line-height:1.38;color:var(--ui-muted)}
.chart small{font-size:11px}
.settings {display:grid;grid-template-columns:1fr 1fr 1.3fr auto;gap:7px;align-items:end}
label {display:grid;gap:4px;color:var(--ui-muted);font-size:13px;min-width:0}
input,select{box-sizing:border-box;font:inherit;color:#fff7de;background:#0b1922;border-radius:6px; border:1px solid #c1dce141; padding:6px 8px;min-height:36px;width:100%;min-width:0}
input[type=color]{width:52px;padding:3px}
select{font-size:15px}
.split{display:grid;grid-template-columns:minmax(0,1fr) 220px;gap:16px}
.sheet{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;align-content:start;min-width:0}
.sheet map-surface{height:clamp(254px,43vh,480px); border-radius:9px; box-shadow:0 0 0 1px #c1dce143}
.sheet map-surface:focus-within{outline:2px solid var(--mark);outline-offset:2px}
.readout{font:12px ui-monospace,monospace;letter-spacing:.02em;display:flex;align-items:center;gap:8px;white-space:nowrap;overflow-x:auto}
.readout button{margin-left:auto;color:var(--mark);padding:5px 8px}
.position{display:grid;grid-template-columns:repeat(2,minmax(56px,1fr)) auto;gap:6px;align-items:end}
.position input,.position select{padding-inline:4px}
.nudges{display:flex;gap:4px}
.nudges button{padding-inline:0;width:36px}
.occupants{display:flex;align-items:center;gap:8px;white-space:nowrap;overflow:auto;height:26px;color:var(--ui-muted);font-size:12px}
.occupants span{display:flex;align-items:center;gap:6px}
.occupants i{width:8px;height:8px;border-radius:50%}
.stack{display:grid;min-width:0;gap:12px;align-content:start}
.row,.tokens,.dial-field{display:flex;gap:6px;align-items:center}
.dial-field{gap:16px}
.row>*{flex:1}
.row button{padding-inline:6px}
.row .fill{flex:1 1 0}
.row .fill+label{flex:0 0 54px}
.row input{max-width:100%}
.stack>*{min-width:0}
.stack{grid-template-columns:minmax(0,1fr)}
.instrument{grid-template-columns:minmax(0,1fr)}
.sheet map-surface {min-width:0}
.tokens button{flex:auto;font-size:20px}
.paints {display:grid;grid-template-columns:1fr 1fr;gap:5px}
.paints button {justify-content:start;text-transform:capitalize}
.paints i{border-radius:50%;width:16px;height:16px;box-shadow:0 0 0 1px #ffffff57}
.profile {height:54px;border-radius:8px;background:linear-gradient(to top,#588a75 var(--level),#122932 var(--level));border:1px solid #ffffff30}
.card,.message{background:#0b192299;padding:12px;border-radius:8px;display:grid;gap:5px}
.message{font-weight:550;color:var(--mark)}
@container(max-width:580px) {
  .split{grid-template-columns:1fr}
  .sheet map-surface {height:clamp(145px,29vh,288px)}
  .chart small{display:none}
  .charts button{grid-template-columns:44px 1fr}
  .chart canvas{width:44px;height:38px}
  .stack{gap:8px}
  .sheet{gap:6px}
  .readout{font-size:11px;gap:6px}
}
@container(max-width:305px){.nudges{gap:2px}.nudges button{width:33px}.readout{letter-spacing:0}}
@container(max-width:260px){.nudges{grid-column:1/-1}.nudges button{flex:1}.position{grid-template-columns:1fr 1fr}}
@container(max-width:310px){.charts button{grid-template-columns:1fr}.chart canvas{width:100%}.settings{grid-template-columns:1fr 1fr}}
@media(max-width:1190px){nav .shortcut span{display:none}}
@media(max-width:770px){nav .shortcut{display:none}footer{font-size:11px;gap:9px}}
@media(max-width:500px){nav strong{font-size:18px;padding:0 2px}nav button{min-width:32px;padding-inline:6px}nav .separator, nav .wide,footer span{display:none}.instrument{padding:11px}}
@media(forced-colors:active){
  .instrument button[aria-pressed=true],nav button[data-active]{outline:2px solid Highlight;outline-offset:-3px}
  .instrument button:disabled{color:GrayText}
  .paints i{forced-color-adjust:none}
}
@media(max-height:500px){nav{top:4px}desktop-window:not([floating]){top:61px;--window-height:calc(100dvh - 68px)} footer{display:none}}
`,
  ]
  readonly desktop = new Desktop(this, () =>
    this.renderRoot.querySelector<HTMLElement>('instrument-menu')?.focus(),
  )
  readonly session: MapSession
  readonly automation: ReturnType<typeof mapAutomation>
  get project() {
    return this.session.project
  }
  private showDesk = false
  private frame = 0
  private publish = false
  private revoke: (() => void) | undefined
  constructor(project = new MapProject()) {
    super()
    this.session = new MapSession(project)
    this.desktop.artwork = compass
    this.desktop.install(...mapApps(this.session))
    this.automation = mapAutomation(this.session, this)
    this.desktop.install(mapScriptApp(this.automation, this.invalidate))
  }
  /** Only the page owner opts in. Other mounted desks keep their own local commands. */
  enableWebMCP() {
    this.publish = true
    if (this.isConnected) this.revoke ??= offerPage(this.automation)
  }
  override connectedCallback() {
    super.connectedCallback()
    if (this.publish) this.enableWebMCP()
    this.session.addEventListener('change', this.invalidate)
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.revoke?.()
    this.revoke = undefined
    this.session.removeEventListener('change', this.invalidate)
    cancelAnimationFrame(this.frame)
    this.frame = 0
    super.disconnectedCallback()
  }
  dispose() {
    this.publish = false
    this.remove()
    this.automation.close()
    this.session.dispose()
  }
  private readonly invalidate = () => this.requestUpdate()
  private readonly projectFrame = (now: number) => {
    const { session: s } = this
    for (const surface of this.renderRoot.querySelectorAll<MapSurface>('map-surface')) {
      if (this.showDesk && surface.id !== 'wallpaper') continue
      surface.present(s.atlas, s.display(surface.dataset.tool as Tool | undefined, now))
    }
    this.frame = s.motion ? requestAnimationFrame(this.projectFrame) : 0
  }
  protected override updated() {
    // Render sample plates once per window opening. They never write to
    // the live document or change its undo position.
    for (const canvas of this.renderRoot.querySelectorAll<HTMLCanvasElement>(
      'canvas[data-sample]:not([data-painted])',
    )) {
      const kind = canvas.dataset.sample as MapKind
      const sample = new MapProject()
      sample.generate(kind, 173, 9, 6)
      paintMap(
        canvas.getContext('2d')!,
        { ...sample.state, units: [], cities: [] },
        { width: canvas.width, height: canvas.height, grid: true, labels: false },
      )
      canvas.dataset.painted = ''
    }
    if (!this.frame && this.isConnected) this.frame = requestAnimationFrame(this.projectFrame)
  }
  async open(id: string, ready?: DesktopReady) {
    this.showDesk = false
    this.requestUpdate()
    await this.desktop.open(id, ready)
  }
  protected override render() {
    const s = this.session,
      a = s.atlas
    return html`<map-surface id="wallpaper" aria-hidden="true" inert></map-surface>
      <nav class="glass" aria-label="Map tools">
      <instrument-menu .available=${available} .extensions=${this.desktop.apps} .artwork=${this.desktop.artwork}
        @open-extension=${(e: CustomEvent<string>) => this.open(e.detail)}></instrument-menu>
      <strong>MapSimulator</strong>
      ${shortcuts.map(id => {
        const app = this.desktop.apps.find(item => item.id === id)!
        return html`<button class="shortcut" ?data-open=${this.desktop.isOpen(id)} ?data-active=${!this.showDesk && this.desktop.active === id}
          title=${app.title} aria-label=${app.title} @click=${() => this.open(id)}>${icon(app.icon, 17)}<span>${app.title}</span></button>`
      })}
      <i class="separator"></i>
      <button aria-label="Undo" title="Undo" ?disabled=${!this.project.canUndo} @click=${() => s.run(() => this.project.undo())}>${icon('undo', 18)}</button>
      <button aria-label="Redo" title="Redo" ?disabled=${!this.project.canRedo} @click=${() => s.run(() => this.project.redo())}>${icon('redo', 18)}</button>
      <button aria-label="Desktop" title="Show or hide windows" aria-pressed=${this.showDesk}
        @click=${() => {
          this.showDesk = !this.showDesk
          this.requestUpdate()
        }}>${icon('scene', 19)}<span class="wide">Desktop</span></button>
      </nav>
      ${this.desktop.windows(this.showDesk)}
      <footer class="glass"><b>${mapTypes[a.kind].title}</b> ${a.columns} × ${a.rows} <span>${a.cities.length} cities · ${a.units.length} units</span></footer>`
  }
}
customElements.define('map-desktop', MapDesktop)

export function mountMapSimulator(parent: HTMLElement, project?: MapProject) {
  const host = new MapDesktop(project)
  parent.append(host)
  void host.open('atlas')
  return host
}

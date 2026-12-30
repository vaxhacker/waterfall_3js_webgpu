import { CommandBar, commandStyles } from '@4xsimulator/sdk/command'
import { commands } from '@4xsimulator/sdk/perspective'
import { chanceryApps } from '@4xsimulator/sdk/chancery'
import { personalApps } from '@4xsimulator/sdk/personage'
import { successionApps } from '@4xsimulator/sdk/succession'
import { dietApps } from '@4xsimulator/sdk/diet-ui'
import { millApp } from '@4xsimulator/sdk/mill'
import { bourseApps } from '@4xsimulator/sdk/bourse'
import { embassyApps } from '@4xsimulator/sdk/embassy'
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
import '@waterfallsim/studio/ui/event-viewer'
import { experimentsApp } from '@4xsimulator/sdk/experiments'
import { Timeline } from '@4xsimulator/sdk/timeline'
import { forcesApps } from '@4xsimulator/sdk/forces'
import { technologyApps, age } from '@4xsimulator/sdk/technology'
import { leadersApps } from '@4xsimulator/sdk/leaders'
import { selectField, toggleButton } from '@waterfallsim/sdk/controls'
import { Desktop, type DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import '@waterfallsim/studio/ui/instrument-menu'
import { type Galaxy, type Desk, date } from '@4xsimulator/sdk/model'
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
const emblem = {
  glass:
    'data:image/svg+xml,' +
    encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <defs><radialGradient id="body" cx=".26" cy=".22" r=".83"><stop stop-color="#b2fff5"/><stop offset=".36" stop-color="#2babb4"/><stop offset=".74" stop-color="#104664"/><stop offset="1" stop-color="#061427"/></radialGradient></defs>
  <g transform="rotate(-30 50 50)" stroke="#ffe5ad"><ellipse cx="50" cy="50" rx="48" ry="16" fill="none" stroke-width="4"/>
  <circle cx="50" cy="50" r="34" fill="url(#body)" stroke="#c2fff7" stroke-width="2"/>
  <path d="M2 50a48 16 0 0096 0" fill="none" stroke-width="5"/></g>
  <path fill="white" d="M72 1l2 10 9 3-9 2-2 11-3-11-10-2 10-3z"/></svg>`),
}

const styles = css`
:host{
  --tint:211 46%;--opacity:.94;--blur:15px;--radius:13px;--rim:.26;--sheen:.18;
  --aqua:#83f3df;--ui-muted:#b0c6d7;--accent:var(--aqua);--dial-size:54px;
  display:block;height:100dvh;font:14px/1.4 system-ui,sans-serif;color:#edf8ff;
}
#wallpaper{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab}
#wallpaper:active{cursor:grabbing!important}
#wallpaper:focus-visible{box-shadow:inset 0 0 0 2px #8adff6}
.bar,footer,.pins,.history,.dock{display:flex;align-items:center;gap:4px}
.bar{position:fixed;z-index:7;left:50%;transform:translateX(-50%);top:max(10px,env(safe-area-inset-top));width:max-content;max-width:calc(100vw - 24px);padding:4px 8px;min-height:48px;gap:9px}
.bar instrument-menu::after{content:"APPS";pointer-events:none;display:block;text-align:center;font-size:9px;font-weight:720;letter-spacing:.13em;color:#a8efe6;line-height:11px;margin-top:-6px}
.bar .brand{font-size:19px;font-weight:710;letter-spacing:-.65px;white-space:nowrap;margin-right:4px}
.brand b{color:var(--aqua);font-style:italic;margin-right:1px}
.pins,.history{border-left:1px solid #99cfec40;padding-left:8px}
.bar button,footer button{padding:0 9px;font-size:13px;gap:6px;min-height:37px;font-weight:540}
.bar button svg,.dock button svg{color:#a3cadd}
.bar button[data-open],footer button[data-open]{box-shadow:inset 0 -2px var(--aqua)}
.bar button[data-active],footer button[data-active]{background:#77e9df20;color:var(--aqua)}
.bar .history .pivot{width:auto;padding:0 9px;border:1px solid #83f3df61;color:var(--aqua);border-radius:8px}
.bar .pivot[aria-pressed=true]{background:var(--aqua);color:#072534}
@media(max-width:1430px){.pins button span{display:none}}
@media(max-width:690px){.pins button:nth-child(n+4){display:none}}
@media(max-width:420px){.bar .brand{font-size:0!important}.bar .brand b{font-size:18px}}
@media(max-width:350px){.bar .brand{display:none}}
.bar button:disabled{opacity:.4}
footer{position:fixed;z-index:2;bottom:max(11px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);flex-direction:column;max-width:97vw;width:max-content;gap:8px;pointer-events:none}
footer .tip{background:#04101ee6;border-radius:12px;padding:2px 10px;color:#d7ebf8;text-align:center;font-size:12px;letter-spacing:.035em;text-shadow:0 1px 4px #000,0 1px 8px #000}
.dock{padding:4px 7px;pointer-events:auto}
.dock .clock{font:600 14px ui-monospace,monospace;gap:12px}
.clock span{font:550 13px system-ui,sans-serif}
.clock em{font:600 12px system-ui,sans-serif;color:#ffda93}
.clock[data-running] em{color:var(--aqua)}
.dock .line{margin:0 3px}
.toast{position:fixed;z-index:9;bottom:87px;left:50%;transform:translateX(-50%);pointer-events:none;max-width:min(500px,90vw);background:#102537ef;border:1px solid #83f3df80;border-radius:9px;padding:10px 15px;overflow-wrap:anywhere}
.toast.error{border-color:#ffb697;color:#ffd1bd}
desktop-window:not([floating]){
 top:max(74px,env(safe-area-inset-top) + 60px);
 left:clamp(8px,14px + var(--desktop-slot)*14px,100vw - var(--window-width) - 8px);
 --window-height:calc(100dvh - 90px)
}
#desktop-system:not([floating]){left:max(8px,100vw - var(--window-width) - 18px)}
#desktop-orbit:not([floating]){left:14px}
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
.hexes{padding-right:8%}
.instrument .hexes button{clip-path:polygon(50% 0,100% 20%,100% 80%,50% 100%,0 80%,0 20%);padding:10px 3px 16px;border:none}
.hexes button:nth-child(6n+4),.hexes button:nth-child(6n+5),.hexes button:nth-child(6n+6){transform:translateX(21%)}
.squares{grid-template-columns:repeat(4,minmax(0,1fr))}
.squares i{border:1px dashed #a0d8ff24;border-radius:8px}
.slots{grid-template-columns:1fr}
.instrument .slots button{display:grid;grid-template-columns:46px minmax(0,1fr) auto;justify-content:start;text-align:left;padding:2px 9px}
.mono{font:13px/1.45 ui-monospace,monospace;font-variant-numeric:tabular-nums}
.instrument summary{cursor:pointer;min-height:32px;color:var(--mark)}
.rank{display:grid;grid-template-columns:minmax(0,1fr) repeat(3,54px);font-size:13px;gap:4px;text-align:right}
.rank span:first-child{text-align:left}
event-viewer{height:min(520px,100dvh - 145px)}
.history button span{display:none}
.timeline{overflow:auto;max-height:40dvh;scrollbar-width:thin}
.timeline button{display:grid;justify-items:start;justify-content:stretch;text-align:left;gap:3px}
.timeline button[data-current]{border-left:4px solid var(--mark)}
.timeline button[data-off]{opacity:.73}
.changes{margin:0;white-space:pre-wrap;max-height:130px;overflow:auto;scrollbar-width:thin}
@container(max-width:315px){.instrument .rank{grid-template-columns:minmax(0,1fr) repeat(3,43px);font-size:12px}}
@media(max-width:1170px){
 .bar button{padding:0 6px}
 .bar .brand{font-size:17px}
 .pins button span{display:none}
 .pins button{width:38px}
}
@media(max-width:810px){
 .bar{width:calc(100vw - 20px);justify-content:space-between;gap:5px}
 .pins button:nth-child(n+5),.bar .wide{display:none}
 .dock button{padding:0 7px}
}
footer .orders{pointer-events:auto;color:#9df5dc;overflow-wrap:anywhere;min-height:27px}
@media(max-width:730px){.dock button span{display:none}.dock{gap:2px}.dock .clock{gap:5px}}
@media(max-width:575px){
 .pins{display:none}
 .bar .brand{font-size:19px;margin-right:auto}
 .history{gap:0}
 .history button{width:36px}
 .dock{gap:1px}
 .dock button{min-height:40px}
 footer .tip{font-size:11px;letter-spacing:0}
 .dock button span{display:none}
 .dock .clock{gap:6px;font-size:13px}
 .instrument{padding:11px}
 .instrument :is(input,select){font-size:16px}
 desktop-window:not([floating]),#desktop-orbit:not([floating]),#desktop-system:not([floating]){left:8px;top:68px;--window-height:calc(100dvh - 78px)}
}
@media(max-width:370px){.dock button{min-width:28px!important}.dock .clock{gap:3px}.dock .clock em{font-size:10px}.bar .brand{font-size:16px}.history button{width:30px}.dock button{padding:0 4px}.dock .clock svg{display:none}.dock .line{display:none}}
@media(max-height:510px){.bar{top:4px;min-height:42px}footer .tip{display:none}footer{bottom:3px}desktop-window:not([floating]){top:55px;--window-height:calc(100dvh - 62px)}}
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
  static override styles = [...foundation, styles, financeStyles, commandStyles]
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
  borders = true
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
      ...orbitApps(this, this.graphics),
      ...operations(this),
      this.graphics.app(),
      ...designApps(this),
      ...fleetApps(this),
      ...economyApps(this),
      ...financeApps(this),
      ...societyApps(this),
      ...courtApps(this),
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
        view: () => html`<event-viewer .log=${this.log}></event-viewer>`,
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
    clearInterval(this.clock)
    this.history.commit()
    if (this.rate !== value)
      this.app.info(
        value ? 'Simulation running at ' + value + '×' : 'Simulation paused',
        date(this.game.turn),
      )
    this.rate = value
    if (value && this.isConnected) {
      this.clock = window.setInterval(() => {
        if (!document.hidden) this.commit(g => advance(g, 1), '', 'playback')
      }, 1000 / value)
    }
    this.refresh()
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
    this.command.dismiss()
    this.masked = false
    this.brush = undefined
    this.refresh()
    await this.desktop.open(id)
    this.app.info('Opened ' + (this.desktop.apps.find(a => a.id === id)?.title ?? id))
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
      action(next)
      review(next)
      const step = this.history.edit(next, message, group === 'playback')
      if (!step) return true
      this.record(next, old, batch)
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
    return {
      id: 'time',
      title: 'Simulation',
      icon: 'clock',
      width: 435,
      description: 'Run, pause or step through time and watch empires interact.',
      view: () => {
        const g = this.game
        const n = monthlyIncome(g)
        return html`<section class="instrument" data-panel="time">
     <div class="row"><h2 class="mono">${date(g.turn)}</h2><strong>${this.rate ? this.rate + ' months / second' : 'Paused'}</strong></div>
     <div class="row">
      ${[0, 1, 3, 8].map(rate =>
        toggleButton({ text: rate ? rate + '×' : 'Pause', pressed: rate === this.speed }, () => {
          this.speed = rate
        }),
      )}
     </div>
     <button class="primary" @click=${() => {
       this.speed = 0
       this.edit(g => advance(g, 1), 'Advanced one month')
     }}>Advance one month ${icon('end', 16)}</button>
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
      <strong>${g.factions[g.player]!.name} · Monthly forecast</strong>
      <div class="row mono"><span>${signed(n.credits)} mana</span><span>${signed(n.ore)} ore</span><span>${signed(n.science)} science</span></div>
      <small>Includes ${n.taxes} tax and ${n.tickets - n.running} transit profit, before new orders.</small>
      <strong>Try a deployment</strong>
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
          if (!this.edit(draft => Object.assign(draft, next), 'Imported MapSimulator chart')) return
        } else {
          const timeline = Timeline.read(text)
          this.history.attach(timeline)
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
    ${icon(app.icon, 17)}<span>${app.title}</span></button>`
  }
  protected override render() {
    const ship = this.game.fleets.find(v => v.id === this.ship && commands(this.game, v.owner))
    const touch = matchMedia('(pointer:coarse)').matches
    return html`<canvas id="wallpaper" tabindex="0" aria-label=${this.bridge.flight ? 'Flight. Drag to look, WASD to fly.' : 'Galaxy map. Drag to ' + (this.bridge.pivot ? 'pivot' : 'pan') + ', F to center, Home to reset.'}></canvas>
  <nav class="glass bar" aria-label="Galaxy apps">
   <instrument-menu .available=${available} .extensions=${this.desktop.apps} .artwork=${this.desktop.artwork}
     @open-extension=${(e: CustomEvent<string>) => this.open(e.detail)}></instrument-menu>
   <span class="brand"><b>4X</b>Simulator</span>
   ${this.command.header()}
   <div class="pins">${['character', 'economy', 'council'].map(id => this.pin(id))}</div>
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
    ${this.game.factions.some((f, i) => commands(this.game, i) && f.airship?.stage === 'Audience') && !this.masked ? html`<button class="tip orders" @click=${() => this.open('audiences')}>Envoy waiting · Diplomatic Audiences</button>` : nothing}
   ${this.command.aiming && ship ? html`<button class="tip orders" @click=${() => this.command.cancelAim()}>Choose a star for ${ship.name} · Cancel</button>` : this.brush !== undefined ? html`<button class="tip orders" @click=${() => this.stopPainting()}>Painting · ${this.game.factions[this.brush]?.name ?? (this.brush === -1 ? 'Neutral' : 'Local flag')} · Finish</button>` : ship ? html`<button class="tip orders" @click=${() => this.open('starships')}>${ship.name} · ${touch ? 'Tap for orders' : 'Right-click a star to route · Open orders'}</button>` : html`<span class="tip">${this.bridge.flight ? 'Drag to look · WASD to fly · Scroll to zoom' : this.bridge.pivot ? (touch ? 'Drag to turn and tilt · Pinch to zoom · Tap Pivot to pan' : 'Drag to turn and tilt · F centers selected star · Home resets · Click Pivot to pan') : touch ? 'Tap a star or fleet · Pinch to zoom' : 'Click a star or fleet · Drag to pan · Right-drag to pivot'}</span>`}
   <div class="glass dock">
    ${this.pin('bridge')}${this.pin('graphics')}${this.pin('borders')}<i class="line"></i>
    <button class="run" title=${this.speed ? 'Pause time' : 'Run at one month per second'} aria-label=${this.speed ? 'Pause time' : 'Start time'} @click=${() => {
      this.speed = this.speed ? 0 : 1
    }}>${icon(this.speed ? 'pause' : 'play', 15)}</button>
    <button class="clock" ?data-running=${!!this.speed} ?data-open=${this.desktop.isOpen('time')}
     aria-label="Simulation" title="Simulation · Advance or pause time" @click=${() => this.open('time')}>
     ${icon('clock', 16)}<span>Simulation</span> ${date(this.game.turn)} <em>${this.speed ? this.speed + '×' : 'Paused'}</em></button>
    <i class="line"></i>${this.pin('starships')}${this.pin('system')}
   </div>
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

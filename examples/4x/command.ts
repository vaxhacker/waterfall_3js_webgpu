import { html, css, nothing } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import { icon, type Icon } from '@waterfallsim/studio/ui/icons'
import { token } from '@4xsimulator/sdk/board'
import { face } from '@4xsimulator/sdk/court'
import { levy } from '@4xsimulator/sdk/muster'
import { signed } from '@4xsimulator/sdk/finance-ui'
import { colonize, planetAccount, settlementCost, settlementIssue } from '@4xsimulator/sdk/economy'
import {
  miningStatus,
  commander,
  directOrder,
  route,
  speedLabel,
  strength,
  travelMonths,
} from '@4xsimulator/sdk/fleet'
import { neighbours, starTypes, type Fleet, type Galaxy } from '@4xsimulator/sdk/model'
import { commands, contact, outliner, takeSeat } from '@4xsimulator/sdk/perspective'
import type { FourXDesktop } from '@4xsimulator/sdk/studio'

const full = (n: number) => n.toLocaleString('en-US')
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
const short = (n: number) => (Math.abs(n) < 10000 ? full(n) : compact.format(n))
const systemTitle = (g: Galaxy, i: number) => g.systems[i]!.name
const ownWorld = (g: Galaxy, i: number) => {
  const s = g.systems[i]!
  const own = s.planets.findIndex(p => p.owner === g.player)
  return !g.observer && own >= 0
    ? own
    : Math.max(
        0,
        s.planets.findIndex(p => p.owner >= 0),
      )
}

// The map sidebar is part of the desktop. Selection, centering and folding it
// never edit the timeline. Only a change of command or an order changes play.
export class CommandBar {
  private mode: 'system' | 'fleet' | undefined
  aiming = false
  cancelAim() {
    this.aiming = false
    this.d.refresh()
  }
  private tab = 'Planets'
  private folded = false
  private drawer = false
  private readonly list = createRef<HTMLElement>()
  private readonly sheet = createRef<HTMLElement>()
  private search = ''
  private data: ReturnType<typeof outliner> | undefined
  private source: Galaxy | undefined
  constructor(private readonly d: FourXDesktop) {}
  private get inventory() {
    if (this.source !== this.d.game || !this.data) {
      this.source = this.d.game
      this.data = outliner(this.source)
    }
    return this.data
  }
  inset(w: number) {
    return w >= 1000 && !this.folded && !this.d.bridge.flight && !this.d.bridge.pivot ? 222 : 0
  }
  // Only pan if the new panel would cover the selected star. Measure the
  // actual sheet because a phone, a tablet and a desktop dock it differently.
  private async reveal(at: number) {
    const d = this.d
    await d.updateComplete
    const panel = this.sheet.value?.getBoundingClientRect()
    const s = d.game.systems[at]
    if (!s || d.system !== at || !panel || d.bridge.flight) return
    const map = d.bridge.map
    const p = map.project(s)
    if (p.x < panel.left - 30 || p.y < panel.top - 30 || p.y > panel.bottom + 30 || p.scale <= 0) return
    const bottomSheet = panel.left < 20
    map.grab(
      p,
      bottomSheet
        ? { x: panel.left + panel.width / 2, y: (panel.top + 100) / 2 }
        : { x: (panel.left + this.inset(d.clientWidth)) / 2, y: p.y },
      s,
    )
    d.bridge.invalidate()
  }
  private focus(at: number) {
    this.d.bridge.focus(this.d.game.systems[at]!)
    this.d.bridge.pivot = false
    this.d.refresh()
    void this.reveal(at)
  }
  private resetFilter() {
    this.search = ''
    this.list.value?.scrollTo(0, 0)
  }
  close() {
    this.dismiss()
    this.d.ship = -1
    this.d.refresh()
  }
  dismiss() {
    this.aiming = false
    this.drawer = false
    this.mode = undefined
  }
  pick(i: number, planet = ownWorld(this.d.game, i), center = false) {
    this.d.ship = -1
    this.d.showMap()
    this.aiming = false
    this.drawer = false
    this.mode = 'system'
    this.d.select(i, planet)
    if (center) this.focus(i)
    else void this.reveal(i)
  }
  fleet(ship: Fleet, center = false) {
    this.d.showMap()
    this.aiming = false
    this.drawer = false
    this.mode = 'fleet'
    this.d.ship = ship.id
    this.d.select(ship.at, ownWorld(this.d.game, ship.at))
    if (center) this.focus(ship.at)
    else void this.reveal(ship.at)
  }
  changed(old: Galaxy) {
    const d = this.d,
      g = d.game
    if (
      old.seed !== g.seed ||
      old.columns !== g.columns ||
      old.rows !== g.rows ||
      old.player !== g.player ||
      old.observer !== g.observer
    ) {
      this.dismiss()
      this.resetFilter()
      d.ship = -1
      this.tab = 'Planets'
      if (g.observer) {
        if (!old.observer) d.bridge.home()
      } else {
        const first = this.inventory.worlds[0],
          ship = this.inventory.fleets[0]
        const i = first?.system ?? ship?.at ?? 0
        d.select(i, first?.planet ?? 0)
        this.focus(i)
        if (!first && ship) this.tab = 'Fleets'
      }
    }
    if (this.mode === 'fleet') {
      const f = g.fleets.find(v => v.id === d.ship)
      if (!f || !contact(g, f.at)) this.close()
      else if (f.at !== d.system) d.select(f.at, ownWorld(g, f.at))
    }
  }
  private seat(id: number) {
    const d = this.d
    if ((d.game.observer ? -1 : d.game.player) === id) return
    d.speed = 0
    const name = d.game.factions[id]?.name
    if (d.edit(g => takeSeat(g, id), name ? name + ' · Manual orders' : 'God view · All empires visible')) {
      d.showMap()
      this.folded = false
      if (name && this.inventory.worlds.length) this.pick(d.system, d.planet)
      else if (name && this.inventory.fleets.length) this.fleet(this.inventory.fleets[0]!)
    }
  }
  private metric(app: string, glyph: Icon, label: string, value: number, ink: string) {
    return html`<button class="metric" title=${label + ' · ' + full(value)} @click=${() => this.d.open(app)}>
      <span style=${'color:' + ink}>${icon(glyph, 18)}</span>
      <span>${label}<strong style=${value < 0 ? 'color:#ffac94' : ''}>${short(value)}</strong></span>
    </button>`
  }
  header() {
    const g = this.d.game,
      f = g.factions[g.player]!,
      r = this.inventory
    return html`<label class="seat" style=${'--flag:' + (g.observer ? '#97edff' : f.color)}>
      <span class="flag">${g.observer ? icon('eye', 20) : f.emblem}</span>
      <span class="seat-name">Perspective<strong>${g.observer ? 'God view' : f.name}</strong></span>
      ${icon('down', 15)}
      <select aria-label="Perspective" title="God view watches all empires. Choose one to take command." @change=${(e: Event) => this.seat(Number((e.target as HTMLSelectElement).value))}>
      <option value="-1" .selected=${g.observer}>God view · All empires</option>
      ${g.factions.map((realm, i) => html`<option value=${i} .selected=${!g.observer && g.player === i} ?disabled=${realm.extinct}>${realm.name}${realm.extinct ? ' · Fallen' : ''}</option>`)}
      </select>
    </label>
    <div class="totals" aria-label=${g.observer ? 'Galaxy totals' : f.name + ' reserves'}>
      ${
        g.observer
          ? html`
        ${this.metric('factions', 'star', 'Empires', g.factions.filter(v => !v.extinct).length, '#ffd890')}
        ${this.metric('colonies', 'layers', 'Colonies', r.worlds.length, '#83f3df')}
        ${this.metric('starships', 'onward', 'Fleets', r.fleets.length, '#aaaefa')}
      `
          : html`
        ${this.metric('treasury', 'droplet', 'Mana', f.credits, '#83f3df')}
        ${this.metric('market', 'layers', 'Ore', f.ore, '#ffc883')}
        ${this.metric('research', 'atom', 'Science', f.science, '#aba7ff')}
      `
      }
      ${this.metric('census', 'meter', 'Population', r.population, '#9ad9fd')}
    </div>`
  }
  private row(
    title: string,
    detail: string,
    stat: string,
    color: string,
    image: unknown,
    pressed: boolean,
    act: () => void,
  ) {
    return html`<button class="destination" style=${'--flag:' + color} aria-pressed=${pressed} @click=${act} title=${title + ' · ' + detail}>
      ${image}<span>${title}<small>${detail}</small></span><b>${stat}</b>
    </button>`
  }
  private fleetButton(f: Fleet, locate: boolean) {
    const g = this.d.game,
      realm = g.factions[f.owner]!
    const where = systemTitle(g, f.at)
    const detail = commands(g, f.owner)
      ? f.path.length
        ? '→ ' + systemTitle(g, f.path.at(-1)!)
        : where + ' · ' + (f.mining ? miningStatus(g, f) : f.explore ? 'Survey' : 'Idle')
      : realm.name
    return this.row(
      f.name,
      detail,
      f.mining ? 'Mine' : f.science ? 'Sci' : short(strength(g, f)),
      realm.color,
      html`<span class="flag">${icon(f.science ? 'atom' : 'onward', 19)}</span>`,
      this.d.ship === f.id,
      () => this.fleet(f, locate),
    )
  }
  private rail() {
    const d = this.d,
      g = d.game,
      r = this.inventory
    const worlds = this.tab === 'Planets'
    const query = this.search.trim().toLowerCase()
    const entries = worlds
      ? r.worlds
          .filter(({ p, system }) =>
            (p.name + ' ' + systemTitle(g, system) + ' ' + g.factions[p.owner]!.name)
              .toLowerCase()
              .includes(query),
          )
          .map(({ p, system, planet }) => {
            const realm = g.factions[p.owner]!
            return this.row(
              p.name,
              g.observer ? realm.name : systemTitle(g, system) + ' · ' + p.focus,
              p.siege ? 'Siege' : short(p.population),
              realm.color,
              token(p, planet, 32),
              d.system === system && d.planet === planet && d.ship === -1,
              () => this.pick(system, planet, true),
            )
          })
      : r.fleets
          .filter(f =>
            (f.name + ' ' + systemTitle(g, f.at) + ' ' + g.factions[f.owner]!.name)
              .toLowerCase()
              .includes(query),
          )
          .map(f => this.fleetButton(f, true))
    return html`
      <button class="glass quick-toggle" aria-expanded=${this.drawer} ?data-folded=${this.folded}
        @click=${() => {
          this.folded = false
          this.drawer = true
          this.mode = undefined
          this.aiming = false
          d.refresh()
        }}>
        ${icon('layers', 15)} Planets & fleets
      </button>
      <aside class="glass quick" aria-label="Planet and fleet quick bar" ?data-drawer=${this.drawer} ?data-folded=${this.folded}>
        <div class="quick-head">
          ${['Planets', 'Fleets'].map(
            tab =>
              html`<button aria-pressed=${this.tab === tab} @click=${() => {
                this.tab = tab
                this.resetFilter()
                d.refresh()
              }}>${tab} <span>${tab === 'Planets' ? r.worlds.length : r.fleets.length}</span></button>`,
          )}
          <button aria-label="Collapse quick bar" title="Collapse quick bar" @click=${() => {
            this.folded = true
            this.drawer = false
            d.refresh()
          }}>${icon('left', 14)}</button>
        </div>
        <div class="quick-meta"><span>${g.observer ? 'All empires' : g.factions[g.player]!.name}</span>${worlds ? 'Pops' : 'Power'}</div>
        ${
          this.search || (worlds ? r.worlds : r.fleets).length > 6
            ? html`<input type="search" placeholder="Find by name or star" aria-label="Filter quick bar" .value=${this.search}
          @input=${(e: Event) => {
            this.search = (e.target as HTMLInputElement).value
            d.requestUpdate()
          }}>`
            : nothing
        }
        <div class="quick-list" ${ref(this.list)}>${entries.length ? entries : html`<p>${query ? 'No matches' : worlds ? 'No colonies' : 'No fleets'}</p>`}</div>
      </aside>`
  }
  private shortcut(id: string, label: string, glyph: Icon) {
    return html`<button @click=${() => this.d.open(id)}>${icon(glyph, 15)}${label}</button>`
  }
  private heading(name: string, subtitle: string, detail: string, image: unknown, at: number) {
    return html`<div class="sheet-head">
      <div class="title-art">${image}</div>
      <div><small>${subtitle}</small><h2>${name}</h2><span>${detail}</span></div>
      <div class="sheet-actions"><button aria-label="Close selection" title="Close selection · Esc" @click=${() => this.close()}>${icon('close', 17)}</button>
      <button aria-label="Center selection" title="Center selection" @click=${() => this.focus(at)}>${icon('focus', 17)}</button></div>
    </div>`
  }
  private system() {
    const d = this.d,
      g = d.game,
      i = d.system,
      j = d.planet,
      s = g.systems[i]!,
      p = s.planets[j]!
    const n = neighbours(g, i)
    const seen = contact(g, i)
    const local = g.fleets.filter(f => f.at === i)
    const owner = g.factions[p.owner]
    const lens = g.factions[g.player]!
    const cost = settlementCost(lens)
    const a = seen && owner && commands(g, p.owner) ? planetAccount(g, i, j) : undefined
    const { t, ruler } = levy(g, i, j)
    const issue = settlementIssue(g, i, j)
    return html`
      ${this.heading(
        s.name,
        'Star system',
        starTypes[s.star] + ' · ' + n.length + ' lanes',
        html`<span class="sun" style=${'--sun:' + ({ Gold: '#ffd472', Amber: '#ff9d43', Blue: '#82daff', Binary: '#fff39f', Red: '#ff745b', Pulsar: '#c1aeff', White: '#fff' })[s.star]}></span>`,
        i,
      )}
      ${
        seen
          ? html`
      <div class="sheet-body">
        <div class="section-title">Planets <span>${s.planets.length}</span></div>
        <div class="orbit-strip">
          ${s.planets.map(
            (
              world,
              k,
            ) => html`<button aria-label=${'Select ' + world.name} title=${world.name + ' · ' + world.climate}
            style=${'--flag:' + (g.factions[world.owner]?.color ?? 'transparent')}
            aria-pressed=${k === j} data-world=${k} @click=${() => d.select(i, k)}>${token(world, k, 30)}${k + 1}</button>`,
          )}
        </div>
        <div class="subject" style=${'--flag:' + (owner?.color ?? '#9db9cd')}>
          ${token(p, j, 54)}
          <div><h3>${p.name}</h3><p>${p.climate} · ${+p.orbit.toFixed(2)} AU</p>
          <b>${owner?.name ?? 'Unclaimed'}</b></div>
        </div>
        ${
          owner
            ? html`
          <div class="counts"><span>Population<b>${full(p.population)}</b></span>
          <span>Garrison<b>${full(p.troops.reduce((v, count) => v + count, 0))}</b></span>
          <span>Focus<b>${p.focus}</b></span></div>
          ${
            a
              ? html`<div class="section-title">Next month <span>${signed(a.growth)} pops</span></div>
            <div class="counts"><span>Mana<b>${signed(a.credits)}</b></span>
            <span>Ore<b>${signed(a.ore)}</b></span><span>Science<b>${signed(a.science)}</b></span></div>
            ${a.colony.work.idle > 0 ? html`<p>${a.colony.work.idle} available for work</p>` : nothing}
            ${
              t && ruler
                ? html`<button class="lord" @click=${() => d.open('character')}>${face(g, t.holder, 36)}
              <span>${ruler.name}<small>${t.name}</small></span>${icon('right', 14)}</button>`
                : nothing
            }
          `
              : html`<p>${g.treaties[g.player]![p.owner]} · Foreign colony</p>`
          }
          ${(g.observer || g.player !== p.owner) && !owner.extinct ? html`<button class="take" @click=${() => this.seat(p.owner)}>Command ${owner.name}</button>` : nothing}
        `
            : html`<p>Richness ${p.richness}/5 · Size ${p.size}/10</p>
          ${
            g.observer
              ? this.shortcut('colonies', 'Settle a world', 'plus')
              : issue
                ? html`<p>${issue}</p>`
                : html`<button class="take" @click=${() => d.edit(v => colonize(v, i, j), 'Settled ' + p.name)}>Settle · ${cost.credits} mana · ${cost.ore} ore</button>`
          }
        `
        }
        <div class="sheet-grid">
          ${this.shortcut('orbit', 'Enter orbit', 'focus')}
          ${this.shortcut('system', 'System board', 'atom')}
          ${owner && a ? this.shortcut('realm', 'Realm & pops', 'layers') : nothing}
          ${commands(g, p.owner) || !owner ? this.shortcut('planet-works', 'Planet works', 'plus') : nothing}
        </div>
        ${
          local.length
            ? html`<div class="section-title">Fleets here <span>${local.length}</span></div>
          ${local.map(f => this.fleetButton(f, false))}`
            : nothing
        }
      </div>`
          : html`
      <div class="sheet-body"><div class="section-title">Unsurveyed</div>
       <p>Send a fleet here to reveal the planets and local powers.</p>
       ${this.sendOptions(i)}
      </div>`
      }
      ${
        n.length
          ? html`<div class="sheet-body"><div class="section-title">Connected stars</div><div class="neighbors">
        ${n.map(k => html`<button @click=${() => this.pick(k, ownWorld(g, k), true)}>${systemTitle(g, k)} ${icon('right', 12)}</button>`)}
      </div></div>`
          : nothing
      }
    `
  }
  private sendOptions(i: number) {
    const g = this.d.game
    const fleet = this.inventory.fleets
      .filter(f => !f.science || commander(g, f))
      .map(f => ({
        f,
        path: route(g, f.at, i),
      }))
      .filter(pair => pair.path?.length)
      .sort((a, b) => a.path!.length - b.path!.length)[0]
    if (!fleet) return html`<p>No fleet is in range.</p>`
    const f = fleet.f
    return html`<p>${f.name} · ${travelMonths(g.factions[f.owner]!, fleet.path!.length)} months</p>
      <button class="take" @click=${() => {
        if (this.d.sendFleet(f.id, i)) this.fleet(this.d.game.fleets.find(v => v.id === f.id)!)
      }}>
        Send ${f.name} to ${systemTitle(g, i)}</button>`
  }
  private formation(f: Fleet) {
    const d = this.d,
      g = d.game,
      realm = g.factions[f.owner]!
    const end = f.path.at(-1),
      chief = commander(g, f)
    const remaining = travelMonths(realm, f.path.length, f.passage)
    const ours = commands(g, f.owner)
    return html`
      ${this.heading(
        f.name,
        f.mining ? 'Mining ship' : f.science ? 'Science ship' : 'Fleet',
        realm.name,
        html`<span style=${'color:' + realm.color}>${icon(f.science ? 'atom' : 'onward', 38)}</span>`,
        f.at,
      )}
      <div class="sheet-body">
        <div class="section-title">Location</div>
        <button class="location" @click=${() => this.pick(f.at)}>${icon('star', 15)} ${systemTitle(g, f.at)} ${icon('right', 14)}</button>
        <div class="counts"><span>Hull<b>${full(f.power)}</b></span><span>Power<b>${f.mining ? '—' : full(strength(g, f))}</b></span>
        <span>Speed<b>${speedLabel(realm)}</b></span></div>
        ${
          ours
            ? html`
          <p>${f.mining ? miningStatus(g, f) : chief ? 'Led by ' + chief.name : f.science ? 'Assign a scientist in Starships.' : 'No general assigned'}</p>
          <div class="section-title">Orders<span>${end === undefined ? (f.mining ? 'Mining ship' : f.explore ? 'Surveying' : 'Holding') : remaining + ' mo left'}</span></div>
          ${end !== undefined ? html`<p>${f.path.map(i => systemTitle(g, i)).join(' → ')}</p>` : nothing}
          <button class="take" ?disabled=${!!f.science && !chief} @click=${() => {
            this.aiming = true
            d.focusMap()
            d.refresh()
          }}>${icon('focus', 16)} Choose destination on map</button>
          <select aria-label="Send fleet to" ?disabled=${!!f.science && !chief} @change=${(e: Event) => {
            const input = e.target as HTMLSelectElement
            const to = Number(input.value)
            input.value = '-1'
            if (to >= 0) d.sendFleet(f.id, to)
          }}>
            <option value="-1">Send fleet to…</option>
            ${g.systems.map((s, i) => (i !== f.at ? html`<option value=${i}>${s.name}${contact(g, i) ? '' : ' · Unsurveyed'}</option>` : nothing))}
          </select>
          <div class="sheet-grid">
            <button ?disabled=${!f.path.length && !f.explore} @click=${() => d.edit(v => directOrder(v, f.id, f.at), 'Holding at ' + systemTitle(g, f.at))}>Hold position</button>
            ${this.shortcut('starships', 'Fleet orders', 'onward')}
          </div>
        `
            : html`<p>Foreign fleet · ${g.treaties[g.player]![f.owner]}</p>
          <button @click=${() => this.seat(f.owner)}>Command ${realm.name}</button>`
        }
      </div>
    `
  }
  view() {
    const d = this.d
    const ship = d.game.fleets.find(v => v.id === d.ship)
    return html`
      ${d.bridge.flight || d.bridge.pivot ? nothing : this.rail()}
      ${
        this.mode && !this.aiming
          ? html`<aside class="glass selection" ${ref(this.sheet)} aria-label="Map selection" @keydown=${(
              e: KeyboardEvent,
            ) => {
              if (e.key === 'Escape') this.close()
            }}>
        ${this.mode === 'fleet' && ship ? this.formation(ship) : this.system()}
      </aside>`
          : nothing
      }
    `
  }
}

export const commandStyles = css`
.bar{display:flex;gap:9px;justify-content:space-between}
.bar .brand{white-space:nowrap}
.bar .pins button{white-space:nowrap}
.glass{background:#081324f0;border-radius:10px;border:1px solid #7cabb755;box-shadow:0 6px 18px #0004}
.quick-toggle{color:var(--aqua)}
@media(max-width:1750px){.bar .pins button{font-size:11px;flex-direction:column;gap:3px;padding-inline:6px}}
@media(max-width:1510px){.bar .pins button:nth-child(n+5){display:none}}
@media(max-width:1360px){.bar .pins button:nth-child(n+4){display:none}}
@media(max-width:1160px){.bar .pins{display:none}}
@media(max-width:940px){.bar .seat>svg,.bar .seat .flag{display:none}}
@media(max-width:710px){.bar .design-pin button::after{display:none}.bar .design-pin button{padding:0 5px}.bar .history>.line{display:none}}
@media(max-width:440px){.bar .seat>svg{display:none}.bar{gap:2px}.bar .seat-name{letter-spacing:0}.bar .history>button{width:27px}.bar .history .pivot{font-size:12px;padding:0 4px}}
@media(max-width:365px){.bar .design-pin{display:none}}
@media(max-width:510px){#desktop-decade ~ .toast:not(.error){display:none}}
@media(max-width:505px){.dock button[aria-label="Borders"]{display:none}}
@media(max-width:355px){.dock button[aria-label="Camera"]{display:none}}
.seat,.totals,.metric,.quick-head,.sheet-actions,.neighbors,.orbit-strip,.subject,.sheet-head,.counts,.section-title,.quick-meta{display:flex;align-items:center}
.seat{container:perspective / inline-size;position:relative;gap:10px;padding:4px 9px;min-width:0;flex:1 1 198px;max-width:250px;background:linear-gradient(100deg,color-mix(in srgb,var(--flag) 10%,transparent),#04121f8a);border-radius:8px;border:1px solid #94d9fc33}
/* Fonts and the number of pinned apps change how much of the bar is left. */
@container perspective (max-width:158px){.bar .seat>svg,.bar .seat .flag{display:none}}
.seat:hover,.seat:focus-within{border-color:var(--flag)}
.flag{color:var(--flag);display:grid;place-items:center;font-size:21px;line-height:1}
.seat-name{min-width:0;flex:1;font-size:10px;letter-spacing:.09em;text-transform:uppercase;color:#abc3d4}
.seat-name strong{letter-spacing:0;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#f4fbff;font-size:14px;text-transform:none}
.seat select{position:absolute;inset:0;width:100%;opacity:0;font-size:16px}
.totals{border-left:1px solid #91c3eb40;padding-left:6px;gap:5px;justify-content:space-evenly}
.bar .metric{gap:7px;padding:3px 10px;font-size:11px;color:#a9c0d4;text-align:left}
.metric strong{display:block;color:#edf8ff;font-size:15px;font-weight:610;line-height:1.3;font-variant-numeric:tabular-nums}
.bar .metric svg{color:inherit}
.dock .run{background:#81f1db;color:#042036;width:32px;min-height:32px;padding:0}
.dock .run svg{color:inherit}
.dock .run:hover{background:#d1fff8}
.quick,.selection,.quick-toggle{position:fixed;z-index:2;top:84px;left:14px;max-height:calc(100dvh - 198px);font-variant-numeric:tabular-nums}
.quick,.selection{border-color:#9cc9dc46;background:linear-gradient(145deg,#112337f7,#070f1ef2 80%);box-shadow:0 14px 40px #0004,inset 0 1px #ffffff0e;overflow:hidden}
.quick{width:220px;padding:5px;display:flex;flex-direction:column}
.quick-toggle{font-size:12px;padding:9px 12px;display:none;gap:7px}
.quick-toggle[data-folded]{display:flex}
.quick[data-folded]{display:none}
.quick-head{gap:2px}
.quick-head button{font-size:13px;min-height:35px;flex:1;gap:6px;font-weight:600}
.quick-head button span{font-weight:470;font-size:11px}
.quick-head button:last-child{flex:0 0 28px}
.quick-meta,.section-title,.sheet-head small{font-size:10px;text-transform:uppercase;line-height:1.35;font-weight:660;letter-spacing:.12em;color:#9ebdd4}
.quick-meta,.section-title{justify-content:space-between;gap:8px}
.quick-meta{margin:10px 8px 4px}
.quick-meta span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.quick-list,.selection{overflow:auto;scrollbar-width:thin;overscroll-behavior:contain;scrollbar-color:#437593 transparent}
.quick-list p{padding:0 10px;color:#adcadf;font-size:12px}
.quick input,.selection select{min-height:36px;color:#ecfaff;border:1px solid #aeceff30;background:#030c1b8c;border-radius:7px;padding:6px 8px;min-width:0;width:100%;font-size:13px}
.quick input{margin:3px 0;font-size:12px}
.destination,.lord{display:grid;grid-template-columns:32px minmax(0,1fr) auto;gap:6px;width:100%;text-align:left;align-items:center;border-radius:6px;min-height:48px;padding:5px 8px 5px 3px;font-weight:600;font-size:13px}
.destination{border-left:2px solid var(--flag);margin:3px 0;background:#b4dafa06}
.destination[aria-pressed=true]{background:color-mix(in srgb,var(--flag) 16%,#0e1d30);color:white}
.destination span,.destination small,.lord small,.lord span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.destination small,.lord small{color:#acc3d5;font-size:11px;font-weight:450;margin-top:1px}
.destination b{font-size:12px;font-weight:580;color:#e2f5fc}
.destination .flag{display:grid}
.selection{z-index:6;left:auto;right:14px;width:324px;max-height:calc(100dvh - 170px);overflow-wrap:anywhere}
.sheet-head{gap:10px;padding:11px 12px;background:linear-gradient(115deg,#32465985,transparent)}
.sheet-head>div:nth-child(2){flex:1;min-width:0}
.sheet-head h2{font-size:21px;font-weight:630;line-height:1.18;padding:2px 0;margin:0}
.sheet-head span,.sheet-body p{color:#bcd3e5;font-size:12px;margin:0}
.sheet-actions{flex-direction:column}
.sheet-actions button{height:31px;width:32px;color:#bed9f4}
.title-art{display:grid;place-items:center;width:50px;height:50px}
.title-art .sun{display:block;width:25px;height:25px;border-radius:100%;background:radial-gradient(circle at 40% 42%,#fff 8%,var(--sun) 70%,#fff);box-shadow:0 0 7px var(--sun),0 0 27px 3px color-mix(in srgb,var(--sun) 60%,transparent)}
.sheet-body{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;padding:13px;border-top:1px solid #819ab235}
.orbit-strip{gap:3px}
.orbit-strip button{min-width:0;flex:1;max-width:47px;border-radius:6px;flex-direction:column;gap:0;padding:2px 0 4px;font-size:11px;border-bottom:2px solid var(--flag);background:#bbdcff09}
.orbit-strip button[aria-pressed=true]{outline:1px solid #87e3de;background:#84f3df23}
.subject{gap:6px}
.subject h3{font-weight:640;font-size:18px;line-height:1.2;margin:0}
.subject b{font-weight:560;font-size:12px;color:var(--flag)}
.counts{background:#0004;padding:8px 0;border-radius:8px;font-size:11px;color:#aac5dd}
.counts span{flex:1;text-align:center}
.counts span+span{border-left:1px solid #c0d8ec29}
.counts b{display:block;font-size:13px;color:#fff;margin-top:1px}
.section-title span{color:#a4e8dd;letter-spacing:0}
.sheet-grid{display:grid;grid-template-columns:1fr 1fr;gap:5px}
.neighbors{flex-wrap:wrap;gap:5px}
.sheet-grid button,.neighbors button,.sheet-body>button:not(.lord,.destination){
 font-size:12px;gap:6px;font-weight:550;min-height:36px;border:1px solid #8cc3db3b;border-radius:7px;padding:5px 8px;background:#b8ecff0a;
}
.sheet-grid button svg,.neighbors button svg{color:#a0d6ec}
.sheet-body button.take{color:#8bffe7;background:#75f0e112;border-color:#85f5ed50}
.sheet-body button:hover:enabled,.quick button:hover{background:#a3dafe23}
.sheet-body button:disabled{opacity:.48}
.neighbors button{flex:auto}
.sheet-body .destination{margin:0}
.lord{grid-template-columns:40px minmax(0,1fr) auto;background:#ffc0800c}
.lord span{color:#ffe6af}
@media(max-width:1430px){.bar .brand{display:none}}
@media(max-width:1260px){.bar .pins button span{display:none}.bar .pins button{width:36px}.bar{gap:6px}.bar .metric{padding:4px 8px}}
@media(max-width:1050px){.bar .pins{display:none}.bar .metric{padding:4px 6px}}
@media(max-width:999px){
 .quick:not([data-drawer]){display:none}
 .quick-toggle:not([aria-expanded=true]){display:flex}
 .quick{width:243px}
 .selection{width:min(324px,45vw)}
 .bar .brand{display:none}
}
/* Reserve the perspective label first. Fit the four counters in the space
   between it and the window controls, dropping only their decorative icons. */
@media(min-width:836px){
 .bar .seat{flex:1 0 132px}
 .bar .totals{container:reserves / inline-size;flex:0 1 440px;min-width:0}
}
@container reserves (max-width:424px){
 .bar .metric>span:first-child{display:none}
 .bar .metric{padding:4px 5px}
}
@container reserves (max-width:280px){
 .bar .metric{padding-inline:2px;font-size:10px}
}
@media(max-width:835px){.totals{display:none}.seat{max-width:none}.bar{gap:5px}}
@media(max-width:640px){
 .toast{top:119px;bottom:auto;font-size:12px;width:max-content;text-align:center;padding:6px 10px}
 .selection{width:auto;right:7px;left:7px;top:auto;bottom:calc(66px + env(safe-area-inset-bottom));max-height:50dvh}
 .sheet-head{padding:6px 10px}
 .sheet-actions{flex-direction:row-reverse}
 .sheet-actions button{height:39px;width:38px}
 .sheet-body{gap:8px;padding:10px}
 .sheet-body select,.quick input{font-size:16px}
 .quick,.quick-toggle{left:9px;top:80px}
 .quick{width:min(290px,calc(100vw - 18px));max-height:calc(100dvh - 155px)}
 .quick-toggle{font-size:12px;padding:8px 10px}
 .selection button:not(.destination){min-height:40px}
 .bar .history{padding-left:3px;gap:0}
 .bar .history>button{width:29px;padding:0}
 .bar .history .pivot{padding:0 6px}
 .bar{padding:4px 6px;width:100vw;max-width:100vw}
 .seat{gap:4px;padding:5px}
 .seat .flag{display:none}
 .seat-name{font-size:9px}
 .seat-name strong{font-size:13px}
 .dock .run{width:25px;min-height:33px}
 .dock .clock svg,.dock .line{display:none}
 footer:has(~ .selection) .tip{visibility:hidden}
}
@media(max-width:394px){
 .bar .seat{padding-inline:3px}
 .bar .history>button{width:25px}
 .bar .history .pivot{font-size:12px;padding:0 4px}
 .dock{padding:4px;gap:1px}
 .dock button{padding:0 4px}
}
@media(max-width:359px){
 .bar .history>button{width:25px}
 .seat>svg{display:none}
 .seat-name{letter-spacing:0}
 .seat-name strong{font-size:12px}
 .bar instrument-menu{max-width:40px}
 .dock button{min-width:26px!important}
}
@media(max-height:510px){
 .selection,.quick,.quick-toggle{top:65px;max-height:calc(100dvh - 127px)}
 .selection{bottom:auto}
 .toast{top:71px;bottom:auto}
}
`

import { html, LitElement, nothing, svg } from 'lit'
import { Desktop } from '@waterfallsim/studio/ui/desktop'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon, type Icon } from '@waterfallsim/studio/ui/icons'
import '@waterfallsim/studio/ui/instrument-menu'
import { offerPage } from '@waterfallsim/sdk/automation'
import { automation } from '@sorcerersimulator/sdk/automation'
import { Workshop } from '@sorcerersimulator/sdk/apps'
import { Project, decode } from '@sorcerersimulator/sdk/project'
import { directions } from '@sorcerersimulator/sdk/world'
import { target, alive, at, deploy, type Move } from '@sorcerersimulator/sdk/rules'
import { sorcererStyles } from '@sorcerersimulator/sdk/style'

const shortcuts: Record<string, string> = {
  p: 'party',
  i: 'inventory',
  b: 'spellbook',
  t: 'tactics',
  m: 'map',
  j: 'journal',
  g: 'guide',
  l: 'light',
}
const keys: Record<string, Move> = {
  w: 'forward',
  arrowup: 'forward',
  s: 'back',
  arrowdown: 'back',
  a: 'left',
  arrowleft: 'left',
  d: 'right',
  arrowright: 'right',
  q: 'west',
  e: 'east',
  ' ': 'use',
  f: 'attack',
  c: 'cast',
  x: 'next',
}
const available = new Set<never>()

// A fixed card like the map. Only the enamel lance turns with the party.
const compassRose = html`<svg aria-hidden="true" viewBox="0 0 120 120">
  <defs>
    <linearGradient id="helm-brass" x2=".68" y2="1">
      <stop stop-color="#683a16"/><stop offset=".24" stop-color="#ffe8a6"/>
      <stop offset=".42" stop-color="#a76728"/><stop offset=".65" stop-color="#e5b669"/>
      <stop offset=".82" stop-color="#542c11"/><stop offset="1" stop-color="#f1ca86"/>
    </linearGradient>
    <radialGradient id="helm-ink" cx=".43" cy=".4" r=".6">
      <stop stop-color="#21534e"/><stop offset=".68" stop-color="#102425"/><stop offset="1" stop-color="#070d10"/>
    </radialGradient>
    <radialGradient id="helm-stone" cx=".3" cy=".23" r=".74">
      <stop stop-color="#fffbd1"/><stop offset=".36" stop-color="#77f3cb"/><stop offset="1" stop-color="#0c504d"/>
    </radialGradient>
  </defs>
  <circle cx="60" cy="60" r="58" fill="url(#helm-brass)" stroke="#241307" stroke-width="2"/>
  <circle cx="60" cy="60" r="54" fill="none" stroke="#5f3714"/>
  <circle cx="60" cy="60" r="50" fill="url(#helm-ink)" stroke="#2e1b0d" stroke-width="3"/>
  <circle cx="60" cy="60" r="48" fill="none" stroke="#e4b663"/>
  <circle cx="60" cy="60" r="29" fill="none" stroke="#e9c583" stroke-opacity=".45"/>
  <g stroke="#e9c583" stroke-width="1.3">
    ${Array.from({ length: 48 }, (_, i) => svg`<path transform=${'rotate(' + i * 7.5 + ' 60 60)'} d=${i % 3 ? 'M60 13v3' : 'M60 13v6'}/>`)}
  </g>
  ${directions.map(
    (_, i) => svg`<g transform=${'rotate(' + (45 + i * 90) + ' 60 60)'}>
    <path d="M60 23L68 60H52Z" fill="#8b622e" stroke="#e4c084"/>
    <path d="M60 23V60H52Z" fill="#ffe6ad"/>
    <circle cx="60" cy="5" r="3" fill="url(#helm-brass)" stroke="#3b210f"/>
    <path d="M58 6L62 4" stroke="#311708" stroke-width="1.5"/>
  </g>`,
  )}
  <g fill="#ffedbb" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="16">
    <text x="60" y="31">N</text><text x="95" y="65">E</text>
    <text x="60" y="101">S</text><text x="25" y="65">W</text>
  </g>
  <g class="needle">
    <path d="M60 33L71 64L60 60L49 64Z M60 84L54 65L60 63L66 65Z" fill="#188880" stroke="#110d09" stroke-width="4"/>
    <path d="M60 33L71 64L60 60L49 64Z" fill="#178d83" stroke="#ceffdb" stroke-width="1.6"/>
    <path d="M60 33V60L49 64Z" fill="#a1ffda"/>
    <path d="M60 84L54 65L60 63L66 65Z" fill="url(#helm-brass)" stroke="#ffda83"/>
  </g>
  <circle cx="60" cy="60" r="8" fill="url(#helm-brass)" stroke="#191007"/>
  <circle cx="60" cy="60" r="5" fill="url(#helm-stone)" stroke="#342013"/>
</svg>`

const badge = {
  glass:
    'data:image/svg+xml,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="#161a2e" stroke="#c59350" stroke-width="3"/><circle cx="32" cy="32" r="21" stroke="#ffdf87" fill="none"/><path fill="#ffc273" d="M32 4 43 33 32 60 21 33Z"/><path fill="#fff4cb" d="M32 4V35L21 33Z"/><path fill="#78dfcf" d="m9 32 19-4 4-10 4 10 19 4-19 5-4 10-4-10Z"/></svg>',
    ),
}
export interface Options {
  project?: Project
  saveKey?: string
}
export class SorcererDesktop extends LitElement {
  static override styles = [...foundation, sorcererStyles]
  readonly project: Project
  readonly workshop: Workshop
  readonly automation: ReturnType<typeof automation>
  desktop: Desktop
  private saveKey: string | undefined
  private hiddenWindows = false
  private signature = ''
  private renderer = 'Starting'
  private storageWarning = ''
  private lastDiscussion = -1
  private quarterTurns = 0
  private revoke: (() => void) | undefined
  private publish = false
  constructor(options: Options = {}) {
    super()
    this.saveKey = options.saveKey
    let saved: ReturnType<typeof decode> | undefined
    if (this.saveKey && !options.project) {
      try {
        const source = localStorage.getItem(this.saveKey)
        if (source) saved = decode(source)
      } catch {
        this.storageWarning = 'Restore failed · autosave off'
        this.saveKey = undefined
      }
    }
    this.project = options.project ?? new Project(saved)
    this.automation = automation(this.project)
    this.workshop = new Workshop(this.project, () => this.requestUpdate(), this.automation)
    this.desktop = this.makeDesktop()
  }
  private makeDesktop() {
    const desk = new Desktop(this, () => this.renderRoot.querySelector<HTMLElement>('sorcerer-view')?.focus())
    desk.artwork = badge
    desk.install(...this.workshop.apps())
    this.signature = JSON.stringify(this.workshop.w.enemies.map(e => e.name))
    return desk
  }
  private changed = () => {
    const { w, r } = this.workshop
    // Cross north by a quarter turn, including on undo and redo.
    const difference = r.d - (((this.quarterTurns % 4) + 4) % 4)
    this.quarterTurns += difference > 2 ? difference - 4 : difference < -2 ? difference + 4 : difference
    if (this.signature !== JSON.stringify(w.enemies.map(e => e.name))) {
      const old = this.desktop
      this.desktop = this.makeDesktop()
      for (const a of this.desktop.apps)
        if (old.isOpen(a.id) && old.active !== a.id) void this.desktop.open(a.id)
      if (old.active && this.desktop.apps.some(a => a.id === old.active)) void this.desktop.open(old.active)
    }
    if (this.saveKey) {
      try {
        localStorage.setItem(this.saveKey, this.project.save())
        this.storageWarning = ''
      } catch {
        this.storageWarning = 'Autosave failed · save in Chronicle'
      }
    }
    if (this.lastDiscussion !== r.discussion && r.discussion >= 0) void this.open('discussion')
    this.lastDiscussion = r.discussion
    this.requestUpdate()
  }
  enableWebMCP() {
    this.publish = true
    if (this.isConnected) this.revoke ??= offerPage(this.automation)
  }
  override connectedCallback() {
    super.connectedCallback()
    this.quarterTurns = this.workshop.r.d
    if (this.publish) this.enableWebMCP()
    this.project.addEventListener('change', this.changed)
    this.addEventListener('keydown', this.key)
    this.tabIndex = 0
    if (this.workshop.r.discussion >= 0) void this.open('discussion')
  }
  override disconnectedCallback() {
    this.revoke?.()
    this.revoke = undefined
    this.removeEventListener('keydown', this.key)
    this.project.removeEventListener('change', this.changed)
    super.disconnectedCallback()
  }
  dispose() {
    this.remove()
    this.automation.close()
  }
  async open(id: string) {
    this.hiddenWindows = false
    this.workshop.message = ''
    this.requestUpdate()
    await this.desktop.open(id)
  }
  toggle() {
    this.hiddenWindows = !this.hiddenWindows
    if (this.hiddenWindows) this.focus()
    this.requestUpdate()
  }
  private move(action: Move) {
    const r = this.workshop.r
    if (r.discussion >= 0) {
      void this.open('discussion')
      return
    }
    if (r.battle) {
      void this.open('tactics')
      return
    }
    if (!alive(r) || r.won) return
    if (action === 'forward' && target(this.workshop.w, r)) {
      this.project.edit(b => deploy(b.world, b.run))
      void this.open('tactics')
      return
    }
    this.project.move(action)
  }
  private key = (e: KeyboardEvent) => {
    if (
      e.defaultPrevented ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      e
        .composedPath()
        .some(
          v =>
            v instanceof HTMLElement && v.matches('input,select,textarea,instrument-menu,[contenteditable]'),
        )
    )
      return
    const k = e.key.toLowerCase()
    if (k === 'escape' && this.desktop.active && !this.hiddenWindows) this.desktop.close(this.desktop.active)
    else if (k === 'h') this.toggle()
    else if (e.composedPath().some(v => v instanceof HTMLElement && v.matches('desktop-window'))) return
    else if (shortcuts[k]) void this.open(shortcuts[k])
    else if (keys[k]) {
      if (k === ' ' && e.composedPath()[0] instanceof HTMLButtonElement) return
      this.move(keys[k])
    } else return
    e.preventDefault()
  }
  private step(m: Move, glyph: Icon, label: string, key: string) {
    return html`<button class="step" title=${label + ' · ' + key} aria-label=${label} @click=${() => this.move(m)}>
      ${icon(glyph, 18)}<kbd>${key}</kbd><small>${label}</small></button>`
  }
  private roster() {
    const { w, r } = this.workshop
    return html`<div class="partybar" role="group" aria-label="Choose active hero">${w.heroes.map((v, i) => {
      const { hp, mana } = r.party[i]!
      return html`<button aria-pressed=${i === r.active} ?disabled=${!hp}
        title=${v.name + ' · ' + v.role + ' · ' + hp + '/' + v.hp + ' HP · ' + mana + '/' + v.mana + ' MP'}
        @click=${() => this.project.choose(i)}>
        <span>${v.name}</span>
        <small>${hp} HP<progress aria-hidden="true" value=${hp} max=${v.hp}></progress></small>
        <small class="mana">${mana} MP<progress aria-hidden="true" value=${mana} max=${Math.max(1, v.mana)}></progress></small>
      </button>`
    })}</div>`
  }
  protected override render() {
    const { w, r } = this.workshop,
      h = r.party[r.active]!,
      spell = w.spells[h.spell]!,
      f = w.floors[r.z]!,
      foe = target(w, r, 4),
      foeHealth = foe ? Math.max(0, foe.enemy.hp - r.wounds[r.z]![foe.index]!) : 0
    const end = r.won || !alive(r),
      pending = r.discussion >= 0 ? 'discussion' : r.battle ? 'tactics' : '',
      column = (r.p % f.width) + 1,
      row = Math.floor(r.p / f.width) + 1
    return html`<sorcerer-view tabindex="0" .book=${this.project.state} @pointerdown=${(e: Event) => (e.currentTarget as HTMLElement).focus()}
      @renderer-ready=${(e: CustomEvent<{ mode: string }>) => {
        this.renderer = e.detail.mode
        this.requestUpdate()
      }}></sorcerer-view>
    <div class="veil"></div><nav aria-label="SorcererSimulator apps">
    <instrument-menu .available=${available} .extensions=${this.desktop.apps} .artwork=${badge} @open-extension=${(e: CustomEvent<string>) => this.open(e.detail)}></instrument-menu>
    <strong>SorcererSimulator</strong>
    ${this.desktop.apps.slice(0, 7).map(
      (
        a,
        i,
      ) => html`<button aria-label=${a.title} title=${a.title} aria-pressed=${this.desktop.active === a.id && !this.hiddenWindows}
      class=${i === 6 ? 'optional' : i === 4 ? 'tiny' : ''} @click=${() => this.open(a.id)}>
      ${i < 5 ? html`<relic-icon kind=${['party', 'pack', 'book', 'blade', 'map'][i]}></relic-icon>` : icon(a.icon, 19)}<span>${a.title}</span></button>`,
    )}
    <button class="lantern" aria-label="Lantern" title="Lantern · L" aria-pressed=${this.desktop.active === 'light' && !this.hiddenWindows} @click=${() => this.open('light')}>${icon('flame', 19)}<span>Lantern</span></button>
    <div class="spacer"></div>
    <button title="Undo" aria-label="Undo" ?disabled=${!this.project.canUndo} @click=${() => this.project.undo()}>${icon('undo', 18)}</button>
    <button class="wide" title="Redo" aria-label="Redo" ?disabled=${!this.project.canRedo} @click=${() => this.project.redo()}>${icon('redo', 18)}</button>
    <button title="Hide or restore windows · H" aria-label="Windows" aria-pressed=${this.hiddenWindows} @click=${() => this.toggle()}>${icon(this.hiddenWindows ? 'eye' : 'hide', 18)}</button>
    <button class="optional" title="Field Guide · G" aria-label="Field Guide" @click=${() => this.open('guide')}>${icon('keys', 18)}</button>
    </nav>
    <div class="hud"><small>Depth ${r.z + 1} · ${w.name}</small><strong>${f.name}</strong></div>
    <div class="compass" role="img" aria-label=${'Facing ' + directions[r.d] + ', column ' + column + ', row ' + row}
      style=${'--bearing:' + this.quarterTurns * 90 + 'deg;--travel:' + w.stride * 3 + 'ms'}>
      <div><span>${directions[r.d]}</span><small>${column} / ${row}</small></div>
      ${compassRose}
    </div>
    ${
      foe
        ? html`<div class="aim"><span>${foe.enemy.name}</span>
      <progress aria-label="Enemy health" value=${foeHealth} max=${foe.enemy.hp}></progress>
      <small>${foeHealth} HP · ${foe.distance} ${foe.distance === 1 ? 'step' : 'steps'}</small></div>`
        : nothing
    }
    <div class="notice">
      <div>
        ${
          r.key
            ? html`<svg role="img" aria-label="Brass key" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <circle cx="7" cy="7" r="5"/><path d="M11 11L22 22M16 16L19 13M19 19L22 16"/></svg>`
            : nothing
        }
        <relic-icon kind="gold"></relic-icon>${r.gold} gold · Turn ${r.turn}
      </div>
      <small class=${this.storageWarning ? 'warning' : ''}>${this.storageWarning || this.renderer}</small>
    </div>
    <div class="deck">
    <div class="story" role="status">${end ? html`<b>${r.won ? 'Relic recovered' : 'Company fallen'}</b>` : nothing}${r.log[0]}</div>
    ${this.roster()}
    <div class="actionbar" role="group" aria-label="Travel and combat">
    ${
      end
        ? html`<button @click=${() => this.project.restart()}>New expedition</button>`
        : pending
          ? html`<button class="primary" @click=${() => this.open(pending)}>Resume ${pending}</button>`
          : html`
      ${this.step('left', 'undo', 'Turn left', 'A')}${this.step('forward', 'up', 'Forward', 'W')}${this.step('right', 'redo', 'Turn right', 'D')}
      ${this.step('back', 'down', 'Back', 'S')}
      ${this.step('west', 'left', 'Strafe left', 'Q')}
      <button class="primary" title="Use or strike · Space" @click=${() => this.move('use')}>${foe?.distance === 1 ? 'Strike' : ['up', 'down'].includes(at(w, r).kind) ? 'Stairs' : 'Use'}<kbd>Space</kbd></button>
      <button class="spell" title=${spell.name + ' · ' + spell.cost + ' MP · C'} aria-label="Cast" @click=${() => this.move('cast')}>
        <relic-icon kind=${spell.effect} .pixels=${spell.pixels}></relic-icon>
        <span>${spell.name}</span><span class="compact">Cast</span><kbd>C</kbd></button>
      ${this.step('east', 'right', 'Strafe right', 'E')}`
    }
    </div>
    </div>
    ${this.desktop.windows(this.hiddenWindows)}`
  }
}
export function mountSorcerer(parent: HTMLElement, options: Options = {}) {
  if (!customElements.get('sorcerer-desktop')) customElements.define('sorcerer-desktop', SorcererDesktop)
  const host = new SorcererDesktop(options)
  parent.append(host)
  host.focus({ preventScroll: true })
  return host
}

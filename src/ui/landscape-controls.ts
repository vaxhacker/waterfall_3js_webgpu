import { appTitles } from '../app-titles'
import { html, LitElement, nothing, svg } from 'lit'
import { galleryPower } from '../sim/hall-programs'
import { lakeLand, oceanAmplitude } from '../sim/lake-cliff'
import { galleryOn, sceneBase } from '../sim/scene-base'
import type { Settings } from '../sim/settings'
import { destinations, entrances, match, rivers, route, routePatch, type Route } from '../sim/waterway'
import { advice } from './advice'
import './device-power'
import { emit } from './events'
import { foundation } from './foundation'
import { placementOptions } from './number-editors'
import { indexedSelect } from './select-field'
import { waterStyle } from './water-style'
import styles from './styles/landscape-controls.css'
import stylePicker from './styles/water-style.css'

// Older copies of Waterway saved complete layouts on this device. Keep
// recall separate from the individual switches, without rewriting storage.
type Saved = { name: string; route: Route }
function layouts(): Saved[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem('cascade.waterways.v1') ?? '[]')
    if (Array.isArray(saved)) return saved.filter(item =>
      typeof item?.name === 'string' && destinations.includes(item.route?.destination) &&
      ['Match', 'Hidden', ...rivers].includes(item.route.source) &&
      ['Match', ...entrances].includes(item.route.entry) &&
      [undefined, 'room', 'banks'].includes(item.route.fit))
  } catch { /* Device storage can be unavailable. */ }
  return []
}


/** One section through the actual site. The outer banks, gallery shell
 * and pool lining can all be present at once. */
function section(s: Settings) {
  const room = galleryOn(s), pool = s.resortEnabled
  const land = sceneBase(s) === 'landscape'
  const coast = land && lakeLand(s)
  const beach = coast ? s.beachWidth * 4.5 : 0
  const surf = coast ? 13 * oceanAmplitude(s) : 0
  const edge = room && s.hallCut === 1 ? 42 : pool ? 58 : 79
  const bank = svg`<path d="M0 67V13l15-9 5 11 14 5 7 12 12 4 6 11 24 8 5 12Z" fill="#447a71"/>
    <path d="M0 67V25l19-6 10 13 13 2 6 11 20 8 4 14Z" fill="#265a57"/>
    <path d="M0 13l15-9 5 11 14 5 7 12 12 4 6 11 24 8" stroke="#90c5a3" fill="none"/>`
  return svg`<svg class="profile" aria-hidden="true" viewBox="0 0 260 72">
    <defs>
      <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
        <path d="M0 10V0H10" stroke="#477091" stroke-width=".6" fill="none"/>
      </pattern>
      <clipPath id="banks"><path d=${`M0 0h${edge}v72H0Z M260 0h-${edge}v72H260Z`}/></clipPath>
    </defs>
    <rect width="260" height="72" fill="#102834"/>
    <rect width="260" height="72" fill="url(#grid)"/>
    ${land ? svg`<g clip-path="url(#banks)">${bank}<g transform="translate(260 0) scale(-1 1)">${bank}</g></g>` : nothing}
    ${beach ? svg`<g fill="#dba766" stroke="#ffdd9f">
      <path d=${`M44 41Q56 42 ${60 + beach} 52L${71 + beach} 64H44Z`}/>
      <path d=${`M216 41Q204 42 ${200 - beach} 52L${189 - beach} 64H216Z`}/>
    </g>` : nothing}
    ${room ? svg`<path d="M42 54V9H218V54M49 54V15H211V54" stroke="#bccbd0" stroke-width="2" fill="none"/>
      ${[54, 93, 132, 171].map(x=>svg`<path d=${`M${x} 53V37a17 17 0 0 1 34 0V53`} fill="#17303a" stroke="#779eaa" stroke-width="2"/>`)}
      <path d="M63 12h23m86 0h23" stroke="#fff7b6" stroke-width="3"/>` : nothing}
    <path d="M108 21h44M117 22l-6 31h38l-6-31" stroke="#96f2ec" fill="#389eae"/>
    <path d="M121 25l-3 25m8-26-1 17m8-12 1 20m5-26 2 12" stroke="#cdfcf8"/>
    <path d=${pool ? 'M69 51h122v11H69Z' : 'M53 51h154l-26 13H79Z'} fill="#2793b4"/>
    <path d="M82 56h21m5 3h12m13-2h24m8-2h13M100 51q7-8 12-3 6-9 15 0 5-4 10 0 7-6 14 3" fill="none" stroke="#c0faff" stroke-width="1.6"/>
    ${surf ? svg`<path d=${`M53 51q10 ${-2 * surf} 20 0t20 0m74 0q10 ${-2 * surf} 20 0t20 0`}
      fill="#2793b4" stroke="#cffbff" stroke-width="1.7"/>` : nothing}
    ${pool ? svg`<path d="M46 47H69V63H191V47H214" fill="none" stroke="#ffca83" stroke-width="3"/>
      <path d="M173 57V42q0-7 7-4m-14 19V42q0-7 7-4m-7 9h7m-7 5h7" stroke="#ffdca4" fill="none" stroke-width="1.5"/>` : nothing}
  </svg>`
}

// Live automation can deliver a new frame for an unrelated dial every tick.
const siteKeys = [
  'region', 'hallBays', 'hallBypass', 'hallCut', 'resortEnabled', 'resortReplace',
  'resortRail', 'resortShades', 'riverEnabled', 'waterwaySource', 'waterwayEntry',
  'beachWidth', 'oceanSwell', 'hardFloor', 'cityBasin', 'citySluice', 'machineCut',
] as const

class LandscapeControls extends LitElement {
  static override properties = {
    settings: { attribute: false },
    live: { attribute: false, hasChanged: (next: Settings, last?: Settings) =>
      !last || !next || siteKeys.some(key => next[key] !== last[key]) },
  }
  static override styles = [...foundation, stylePicker, styles]
  declare settings: Settings
  declare live: Settings
  private readonly saved = layouts()
  private tune = (patch: Partial<Settings>) => emit(this, 'tune', patch)

  private recall(event: Event) {
    const select = event.currentTarget as HTMLSelectElement
    const item = this.saved[select.selectedIndex - 1]
    select.selectedIndex = 0
    if (item) this.tune(routePatch(this.settings, item.route))
  }

  protected override render() {
    const s = this.settings, live = this.live ?? s
    const room = galleryOn(s), indoor = galleryOn(live), pool = live.resortEnabled
    const base = sceneBase(live)
    const sea = oceanAmplitude(live)
    const beach = lakeLand(live) && live.beachWidth > 0
    const shore = beach ? sea ? 'Beach & ocean' : 'Sandy beach' : sea ? 'Open ocean' : live.region
    const active = indoor ? pool ? 'Indoor pool' : 'Liminal Spaces' : pool ? 'Outdoor pool' : shore
    const terrain = base !== 'landscape' ? live.region + ' hidden' :
      indoor && !live.hallCut ? 'Sharing ' + live.region :
      indoor || pool ? 'Fitted to ' + live.region : beach || sea ? 'Lake cliff' : 'Original terrain'
    const banks = match(route(live)).source === 'Forest river' && base !== 'landscape'
    const placement = (key: 'hallCut' | 'resortReplace', label: string) =>
      indexedSelect({ label, hint: advice[key], setting: key }, placementOptions[key], s[key], value => {
        if (s[key] !== value) this.tune({ [key]: value })
      })
    return html`<div class="site">
      ${section(live)}
      <div class="readout" role="status">
        <b>${active}</b>
        <span>${terrain}</span>
      </div>
    </div>
    <div class="layers">
      <device-power label="Liminal" accessible=${appTitles.hall} field="hallBypass"
        .enabled=${room} hint="Keep the pool and the landscape when switching the room on or off."
        @power-change=${(e: CustomEvent<boolean>) => this.tune(galleryPower(s, e.detail))}></device-power>
      <label>Room placement${placement('hallCut', 'Room placement')}</label>
      <device-power label=${appTitles.resort} accessible="${appTitles.resort} pool" field="resortEnabled" .enabled=${s.resortEnabled}
        hint="Add or remove the pool. An active room stays in place."
        @power-change=${() => this.tune({ resortEnabled: !s.resortEnabled })}></device-power>
      <label>${indoor ? 'When outdoors' : 'Pool placement'}${placement('resortReplace', 'Outdoor pool placement')}</label>
      <device-power label="River" accessible="Upstream river" field="riverEnabled" .enabled=${s.riverEnabled}
        hint="Switch between direct feed and the stored upstream channel. Keep the entrance."
        @power-change=${() => this.tune({ riverEnabled: !s.riverEnabled })}></device-power>
      <span class="feed">${s.riverEnabled ? 'River channel' : 'Direct feed'}</span>
    </div>
    <div class="styles">${waterStyle('waterwaySource', s, this.tune, live)}${waterStyle('waterwayEntry', s, this.tune, live)}</div>
    ${banks ? html`<small>Built banks. Choose Fit to banks for natural terrain.</small>` : nothing}
    ${this.saved.length ? html`<label>Saved layouts
      <select aria-label="Saved Waterway layouts" @change=${this.recall}
        aria-description="Recall the saved channel, entrance and destination together.">
        <option value="">Choose a layout…</option>
        ${this.saved.map(({name, route}, i) => html`<option value=${i}>${name} · ${route.destination}</option>`)}
      </select>
    </label>` : nothing}`
  }
}
customElements.define('landscape-controls', LandscapeControls)

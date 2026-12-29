import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { keyed } from 'lit/directives/keyed.js'
import { observeSize } from '@waterfallsim/studio/ui/observe-size'
import { html, nothing, svg, type PropertyValues } from 'lit'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import { EditLinks } from '@waterfallsim/studio/scene/edit-links'
import { channels } from '@waterfallsim/studio/scene/modulation'
import { matchCurrentSky, wrapDegrees } from '@waterfallsim/studio/scene/orrery'
import { placeInSky, turnTo } from '@waterfallsim/studio/scene/orrery-plan'
import { exactValue } from '@waterfallsim/studio/scene/recipe'
import { fallsAt, wholeScene } from '@waterfallsim/studio/scene/scene-crop'
import { controls, defaults, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { cruise, dayAt, findEvent, moonWaxing, phaseName, searchDays, setClock, type SkyEvent, type SkyEventKind } from '@waterfallsim/studio/scene/sky-clock'
import { heights, moveBody, type SkyEdit } from '@waterfallsim/studio/scene/sky-edit'
import { skyAt, skyMoves, type Sky } from '@waterfallsim/studio/scene/sky-state'
import { settingScale, valueScale } from '@waterfallsim/studio/scene/value-scale'
import { settingLabel } from '@waterfallsim/studio/ui/catalog'
import '@waterfallsim/studio/ui/choice-list'
import type { Choice } from '@waterfallsim/studio/ui/choice-list'
import type { ConsoleControl } from '@waterfallsim/studio/ui/console-control'
import '@waterfallsim/studio/ui/drag-value'
import '@waterfallsim/studio/ui/drawer-button'
import { emit, focusWindow } from '@waterfallsim/studio/ui/events'
import '@waterfallsim/studio/ui/fact-list'
import type { Fact } from '@waterfallsim/studio/ui/fact-list'
import { SettingsPanel, type Field } from '@waterfallsim/studio/ui/fields'
import { overtaken } from '@waterfallsim/studio/ui/jump-line'
import '@waterfallsim/studio/ui/moved-by'
import { clockwork, findKey, light, mechanics, orreryPrograms, paces } from '@waterfallsim/studio/ui/orrery-banks'
import type { DialView } from '@waterfallsim/studio/ui/orrery-bezel'
import '@waterfallsim/studio/ui/orrery-dial'
import type { Reading } from '@waterfallsim/studio/ui/orrery-dial'
import { motionOf, orbitOf, type Motion, type Place } from '@waterfallsim/studio/ui/orrery-motion'
import { bodyModel, readSky, signed } from '@waterfallsim/studio/ui/orrery-positions'
import { stars, wordmark } from '@waterfallsim/studio/ui/orrery-wordmark'
import { lfoColors } from '@waterfallsim/studio/ui/parameter-routes'
import { matchesRecipe } from '@waterfallsim/studio/ui/preset-picker'
import { revealSetting } from '@waterfallsim/studio/ui/reveal'
import { arc, glow, jewel, metals, rotate, slope, ticks, times } from '@waterfallsim/studio/ui/round-parts'
import '@waterfallsim/studio/ui/scene-glass'
import '@waterfallsim/studio/ui/setting-bank'
import { reading, type Bank } from '@waterfallsim/studio/ui/setting-bank'
import { bearings, bodyFor, leadBody, orreryKeys, type Body } from '@waterfallsim/studio/ui/sky-bodies'
import '@waterfallsim/studio/ui/sky-body'
import '@waterfallsim/studio/ui/slide-switch'
import part from './styles/console-part.css'
import styles from './styles/orrery.css'
import '@waterfallsim/studio/ui/transport-keys'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'

const views: readonly (Choice & { id: DialView })[] = [
  { id: 'orbit', label: 'Orbit', glyph: 'orbit', help: 'See the bodies from above and move one along its path.' },
  { id: 'observatory', label: 'Observatory', glyph: 'horizon', help: 'Look at the whole sky from the pool, with the part your camera sees marked.' },
  { id: 'clock', label: 'Clock', glyph: 'clock', help: 'Run, reverse, hold or wind celestial time and find the next event.' },
]
/** What the console shows. Home is the first level. */
type Page = 'home' | 'guides' | 'select' | 'presets' | 'mechanics' | 'routes' | 'index' | 'light' | 'events'
type Used = Field | Reading
const readings: Readonly<Record<Reading, readonly [title: string, note: string]>> = {
  azimuth: ['Azimuth', '0° faces the falls'], altitude: ['Altitude', '0° is the horizon'], time: ['Time', 'One turn per day'],
}
/** The light the first mapped source has all over the app. */
const lamp = (motion: Motion | undefined) => {
  const letter = channels.find((_, i) => (motion?.sources ?? 0) & 1 << i)
  return letter ? lfoColors[letter] : motion?.sources ? '#fa91bc' : 'var(--signal)'
}
const isReading = (used: Used | undefined): used is Reading => used === 'azimuth' || used === 'altitude' || used === 'time'
const names: Readonly<Record<Body, string>> = { sun: 'Sun', moon: 'Moon', planet: 'Planet', B: 'Sun B', C: 'Sun C', lunar: 'Great Moon' }
const equivalents: Partial<Record<Field, Field>> = {
  planet: 'orreryPlanetRadius', moon: 'orreryMoonRadius', sunRadius: 'orrerySun', sun: 'orreryBearing',
  elevation: 'orreryHour', longitude: 'orreryPlanetNode', latitude: 'orreryPlanetMean', moonX: 'orreryMoonNode',
  moonY: 'orreryMoonMean', moonSpeed: 'orreryMoonPeriod', orbitSpeed: 'orreryPlanetPeriod',
  planetPhase: 'orreryPhaseLock', moonPhase: 'orreryPhaseLock', worldSunHeight: 'orreryPhaseLock', orreryShadow: 'orreryPhaseLock',
}
/** The settings that move an event. Any other edit keeps the found days. */
const causes = ['orrerySeason', 'orreryYear', 'orrerySolar', 'orreryPhaseLock', 'orreryShadow', 'orrerySun', 'orreryHour', 'orrerySpin',
  'orreryLatitude', 'orreryTilt', 'orreryBearing',
  ...['Mean', 'Period', 'Ecc', 'Inclination', 'Node', 'Peri', 'Radius'].flatMap(name => [`orreryMoon${name}`, `orreryPlanet${name}`])] as (keyof Settings)[]
type Found = { previous?: SkyEvent, next?: SkyEvent, from: number }
/** What was done, with the way back. Undo hands the keyboard back `to` a control that stays. */
type Notice = { text: string, patch: Partial<Settings>, undo: Partial<Settings>, to: string, scene: object | undefined, links: EditLinks }

const changes = (s: Settings, patch: Partial<Settings> | SkyEdit) =>
  Object.fromEntries(Object.entries(patch).filter(([key, value]) => s[key as keyof Settings] !== value)) as Partial<Settings>
const same = (a: unknown, b: unknown) => a === b || typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 1e-5
const away = (days: number) => days < 1 ? `${(days * 24).toFixed(1)} h` : days < 100 ? `${days.toFixed(2)} d` : `${days.toFixed(0)} d`
const circle = valueScale(-180, 180, .1), arch = valueScale(-90, 90, .1), days = valueScale(-9999, 9999, 1 / 1440)
const clockTime = (day: number) => {
  const seconds = Math.min(86399, Math.floor((day - Math.floor(day)) * 86400 + 1e-6))
  return [seconds / 3600, seconds % 3600 / 60, seconds % 60].map(n => String(Math.floor(n)).padStart(2, '0')).join(':')
}

/** Say what a change of motion did to the visible sky. */
function report(before: Sky, after: Sky) {
  const moves = skyMoves(before, after).map(({ id, degrees, size }) => degrees > .05
    ? `${names[id]} moved ${degrees < 10 ? degrees.toFixed(1) : degrees.toFixed(0)}°`
    : `${names[id]} is ${Math.abs(size).toFixed(1)}° ${size > 0 ? 'wider' : 'narrower'}`)
  const { orbit } = after
  if (!orbit) return moves.length ? `Manual. ${moves.join(', ')}.` : 'Manual. Nothing moved.'
  // By hand the Sun shines whatever covers it. In orbit it can be eclipsed.
  const shade = orbit.daylight < .995 && after.bodies.sun.on ? ` ${(orbit.daylight * 100).toFixed(0)}% of the sunlight gets through.` : ''
  return `In orbit. ${moves.length ? moves.join(', ') + '.' : 'Every body is where you left it.'}${shade}`
}

const faceDefs = svg`${slope('flank', [[0, '#050d16'], [13, '#07121e', .94], [19, '#07121e', .54], [30, '#0a1b2a', .05], [41, '#0a1b2a', 0], [60, '#0a1b2a', 0],
    [70, '#0a1b2a', .06], [81, '#07121e', .57], [87, '#07121e', .94], [100, '#050d16']], [0, 0, 1, 0])}
  ${slope('air', [[0, '#081626'], [16, '#0a1e34', .9], [33, '#0c253c', .52], [41, '#102842', .02], [60, '#06131e', 0], [87, '#081522', 0], [97, '#030a13', .8], [100, '#030a13']], [0, 0, 0, 1])}
  ${slope('ledge', [[0, '#08111b'], [9, '#08111b'], [22, '#08111b', 0], [75, '#08111b', 0], [98, '#08111b', .96], [100, '#08111b']], [0, 0, 0, 1])}
  ${glow('field', [[0, '#0e2c43', 0], [53, '#092238', .04], [84, '#081524', .02], [97, '#081321', .55], [100, '#030811', .94]])}
  ${glow('twinkle', [[0, '#cdefff'], [14, '#a0dcff', .28], [47, '#4b98e7', .09], [100, '#426db1', 0]])}
  ${glow('zenith', [[0, '#103053', .45], [100, '#123e65', 0]])}`
const wideGlass = svg`<svg class="veil" viewBox="0 0 1100 720" aria-hidden="true"><defs>${faceDefs}</defs>
  <rect width="1100" height="720" fill="url(#air)"/><circle cx="578" cy="206" r="310" fill="url(#zenith)"/>${stars}
  <rect width="1100" height="720" fill="url(#flank)"/><circle cx="550" cy="360" r="298" fill="url(#field)"/></svg>`
const smallGlass = svg`<svg class="veil" viewBox="0 0 390 488" aria-hidden="true"><defs>${faceDefs}</defs>
  <g transform="translate(195 288) scale(.65) translate(-550 -380)"><rect width="1100" height="720" fill="url(#air)"/>
    <circle cx="578" cy="206" r="310" fill="url(#zenith)"/>${stars}<rect width="1100" height="720" fill="url(#flank)"/></g>
  <circle cx="195" cy="288" r="164" fill="url(#field)"/><rect width="390" height="488" fill="url(#ledge)"/></svg>`

/** A pace or an orbit as a small dial. */
const miniature = (hand: number | undefined | 'orbit' | 'own') => html`<svg class="mini" viewBox="-23 -23 46 46" aria-hidden="true"><defs>${metals}</defs>
  <circle r="22" fill="#050d19" stroke="#78694d"/><circle r="19" fill="url(#enamel)"/>
  <path d=${ticks(18, times(12, i => i * 30), 2.6)} stroke="#ebc987" opacity=".8"/>
  ${hand === 'own' || hand === undefined ? svg`<path d="M-10-7H10M-10 0H10M-10 7H10" stroke="#fff3d5" stroke-width="1.3"/>${[[4, -7], [-5, 0], [3, 7]].map(([x, y]) => svg`<circle cx=${x} cy=${y} r="2.6" fill="#0a1827" stroke="#ebc987" stroke-width="1.3"/>`)}`
    : hand === 'orbit' ? svg`<ellipse rx="13" ry="5" transform="rotate(-24)" fill="none" stroke="#92dcef" stroke-width="1.3"/><circle r="3.4" fill="url(#polish)"/><circle cx="11" cy="-7" r="2.4" fill="url(#sapphire)"/>`
    : svg`<path d=${arc(13, -172, hand)} fill="none" stroke="#92dcef" stroke-width="1.8"/><path d="M0-15L2 3 0 6-2 3Z" fill="url(#metal)" transform=${rotate(hand)}/>${jewel(2.8)}`}</svg>`

export class OrreryStudio extends SettingsPanel {
  declare scene?: object | undefined
  static override properties = {
    scene: { attribute: false },
    ...super.properties, live: { attribute: false }, running: { type: Boolean }, readTime: { attribute: false },
    rig: { attribute: false }, watchVideo: { attribute: false }, compact: { type: Boolean, reflect: true },
    view: { state: true }, body: { state: true }, page: { state: true }, used: { state: true }, bank: { state: true }, chosen: { state: true },
    strip: { state: true }, notice: { state: true }, said: { state: true },
  }
  static override styles = [part, styles]
  /** Settings after mapping. */
  declare live?: Settings | undefined
  declare running?: boolean
  declare readTime?: () => number
  /** The scene camera, to mark its frame on the sky and find the falls. */
  declare rig?: CameraRig | undefined
  /** The running scene, for the falls behind the dial. */
  declare watchVideo?: VideoFeed | undefined
  /** Set from the width: the dial above and the console below it. */
  declare compact: boolean
  declare private view: DialView
  declare private body: Body
  declare private page: Page
  /** The value in use. Its mapping stands at the foot of the console. */
  declare private used: Used | undefined
  declare private bank: number
  declare private chosen: Field | undefined
  declare private notice: Notice | undefined
  /** The page of presets on show. */
  declare private strip: number
  declare private said: string
  /** The last rate of a sky that is held now, with its direction. */
  private pace = cruise
  /** A clock drag can cross the year boundary. A position drag can keep
   * a moving body in the same place. Both belong to their own hand. */
  private readonly drags = new Map<ConsoleControl, { dropped: number, hold?: () => void }>()
  private sizes: Partial<Record<Parameter, number>> = {}
  private readonly found = new Map<SkyEventKind, Found>()
  private basis: readonly unknown[] = []
  private readonly sought: { at: number, settings?: Settings } = { at: 0 }
  private status = ''
  /** The falls stand in the middle of the dial. */
  private readonly cut = (shape: number) => this.rig?.camera
    ? this.compact ? fallsAt(this.rig.camera, shape, 2.25, .5, .66) : fallsAt(this.rig.camera, shape, 2.25, .5, .59) : wholeScene

  constructor() {
    super()
    observeSize(this, entries => {
      const width = entries.at(-1)?.contentRect.width
      if (!width) return
      this.compact = width < 760
      // A tall face stops growing where the screen ends.
      const unit = this.compact ? Math.min(width / 390, Math.max(1, (innerHeight - 64) / 800)) : width / 1100
      this.style.setProperty('--u', `${unit.toFixed(4)}px`)
    })
    this.view = 'orbit'
    this.body = 'sun'
    this.page = 'home'
    this.bank = this.strip = 0
    this.compact = false
    this.said = ''
    new VisibleMeter(this, 100, () => !!this.rig || this.moving, () => {
      for (const drag of this.drags.values()) drag.hold?.()
      // The camera can turn while the sky stands still.
      if (this.moving || this.status !== this.sight().text) this.requestUpdate()
    })
  }
  override connectedCallback() {
    super.connectedCallback()
    this.addEventListener('keydown', inputDispatcher.focused(this.escape))
  }
  override disconnectedCallback() {
    this.drags.clear()
    this.removeEventListener('keydown', inputDispatcher.focused(this.escape))
    super.disconnectedCallback()
  }
  private get shown() { return this.live ?? this.settings }
  private get seconds() { return this.readTime?.() ?? 0 }
  private get orbit() { return this.settings.orreryEnabled }
  private get moving() {
    const s = this.shown
    return !!this.running && (s.orreryEnabled ? !!s.orreryRate : !!(s.orbitSpeed && s.planet || s.moonSpeed && s.moon))
  }
  private get banks(): readonly Bank[] {
    if (this.page === 'light' || this.page === 'index') return light(this.body, this.settings)?.banks ?? []
    return this.view === 'clock' ? clockwork : mechanics(this.body, this.settings, () => this.seconds)
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('scene')) {
      this.drags.clear()
      this.used = undefined
      this.notice = undefined
      this.said = ''
      this.pace = cruise
      this.sizes = {}
    }
    if (!this.hasUpdated) this.body = leadBody(this.settings)
    if (!changed.has('settings')) return
    const s = this.settings, before = changed.get('settings')
    // A later edit, preset or scene took over. Going back now would mix the two.
    if (this.notice && !this.matchesNotice(this.notice, true)) this.notice = undefined
    // The banks change with the kind of motion. Stay on the setting if it is there.
    if (before && (before.orreryEnabled !== s.orreryEnabled || before.orreryPhaseLock !== s.orreryPhaseLock) && this.page === 'mechanics') {
      const at = this.chosen && findKey(this.banks, this.chosen)
      if (at === undefined) this.open(0)
      else this.bank = at
    }
  }

  private matchesNotice({ scene, patch, links }: Notice, accept = false) {
    const s = this.settings
    if (scene !== this.scene || Object.entries(patch).some(([key, value]) => !same(s[key as keyof Settings], value))) return false
    // Only the authored result knows which arms another hand kept still.
    if (accept) links.accept(s)
    return links.matches(s)
  }
  private apply(patch: Partial<Settings> | SkyEdit, part?: ConsoleControl) {
    if (part && (!part.isConnected || part.scene !== this.scene)) return
    const s = this.settings, edit = changes(s, patch)
    if (!Object.keys(edit).length || part && !part.record(s, edit)) return
    this.tune(edit)
  }
  private readonly start = (e: Event) => {
    const part = e.currentTarget as ConsoleControl
    if (part.isConnected && part.scene === this.scene) this.drags.set(part, { dropped: 0 })
  }
  private readonly end = (e: Event) => { this.drags.delete(e.currentTarget as ConsoleControl) }
  private readonly cancel = (e: Event) => {
    const part = e.currentTarget as ConsoleControl
    if (this.drags.delete(part) && part.isConnected && part.scene === this.scene) this.apply(part.rollback(this.settings))
  }
  private turn(id: Body, azimuth: number, part: ConsoleControl) {
    const s = this.settings, seconds = this.seconds
    this.apply(turnTo(s, id, skyAt(s, seconds), azimuth, seconds), part)
  }
  /** A typed or stepped bearing. A drift is part of the number, so the body
   * turns by the difference. */
  private aim(id: Body, azimuth: number, part: ConsoleControl) {
    const s = this.settings, seconds = this.seconds
    this.apply(moveBody(s, id, seconds, wrapDegrees(azimuth - skyAt(s, seconds).bodies[id].azimuth), 0), part)
  }
  private place(id: Body, azimuth: number, altitude: number, part?: ConsoleControl) {
    const s = this.settings, seconds = this.seconds
    this.apply(placeInSky(s, id, skyAt(s, seconds), azimuth, Math.min(89.9, Math.max(-89.9, altitude)), seconds), part)
  }
  private lift(id: Body, altitude: number, part: ConsoleControl) {
    const s = this.settings, sky = skyAt(s, this.seconds)
    if (!s.orreryEnabled) {
      const [, min, max] = controls[heights[id]]
      this.apply({ [heights[id]]: Number(Math.min(max, Math.max(min, altitude)).toFixed(3)) }, part)
    } else this.place(id, sky.bodies[id].azimuth, altitude, part)
  }
  /** The orbits as they would start from the sky on show. */
  private engaged(s: Settings, seconds: number): Settings {
    return s.orreryEnabled ? s : { ...s, ...matchCurrentSky(s, seconds) }
  }
  private change(patch: Partial<Settings>, to: string, text?: string) {
    const s = this.settings, seconds = this.seconds
    const edit = changes(s, patch), links = new EditLinks()
    const keys = Object.keys(edit) as (keyof Settings)[]
    const undo = Object.fromEntries(keys.map(key => [key, s[key]])) as Partial<Settings>
    this.notice = { patch: keys.length ? edit : patch, undo, to, scene: this.scene, links,
      text: text ?? report(skyAt(s, seconds), skyAt({ ...s, ...patch }, seconds)) }
    this.said = this.notice.text
    if (keys.length) {
      links.record(s, edit)
      this.tune(edit)
    }
  }
  private engage(orbit: boolean) {
    if (orbit === this.orbit) return
    this.used = undefined
    this.change(orbit ? matchCurrentSky(this.settings, this.seconds) : { orreryEnabled: false }, '.motion')
  }
  /** Wind to a day and go on at a speed. On Manual the clock stands still. */
  private clock(day: number | undefined, rate?: number, part?: ConsoleControl) {
    const s = this.settings, seconds = this.seconds
    if (!s.orreryEnabled) return
    if (s.orreryRate) this.pace = s.orreryRate
    const drag = part && this.drags.get(part)
    const to = day === undefined ? skyAt(s, seconds).frame.day : day - (drag?.dropped ?? 0), edit = setClock(s, seconds, to, rate ?? s.orreryRate)
    if (drag && 'orrerySeason' in edit) drag.dropped += to - dayAt({ ...s, ...edit }, seconds)
    this.apply(edit, part)
  }
  /** Switch a body on or off. Its size or light comes back as it was. */
  private see(id: Body, on: boolean) {
    const key: Parameter = id === 'sun' ? 'sunlight' : id === 'B' ? 'sunBPower' : id === 'C' ? 'sunCPower' : id === 'lunar' ? 'lunarRadius'
      : id === 'moon' ? this.orbit ? 'orreryMoonRadius' : 'moon' : this.orbit ? 'orreryPlanetRadius' : 'planet'
    if (!on) this.sizes[key] = this.settings[key]
    const usual: Partial<Record<Parameter, number>> = { planet: 7, moon: 3, lunarRadius: 9, sunBPower: 1, sunCPower: 1 }
    this.apply({ [key]: on ? this.sizes[key] || usual[key] || defaults[key] || 1 : 0 })
    this.used = undefined
    this.said = `${names[id]} ${on ? 'on' : 'off'}`
  }

  private motion(of: Place) { return motionOf(this.settings, this.body, of, this.seconds) }
  /** Let go of a reading, so it stays where it is set. */
  private stop(of: Place) {
    const motion = this.motion(of)
    if (!motion) return
    this.used = undefined
    this.change(motion.release, `[data-reading="${of}"]`, [motion.carried ? `${names[this.body]} holds here.` : '', motion.freed].filter(Boolean).join(' '))
    // The pressed button is gone now.
    void this.focusOn('.notice button')
  }
  /** Hold the one clock that turns every orbit, or start it again. */
  private readonly holdSky = () => {
    const held = !this.settings.orreryRate
    this.used = undefined
    this.clock(undefined, held ? this.pace : 0)
    this.said = held ? 'The sky moves again' : 'The sky is held'
  }

  // Moving about the console never writes a setting.
  private home() {
    this.page = 'home'
    this.notice = undefined
    this.used = undefined
  }
  private open(bank: number, key?: Field) {
    this.bank = bank
    this.chosen = key ?? this.banks[bank]?.entries?.[0]?.key
  }
  private flip(page: Page, focus?: string) {
    const back = this.page === page
    this.used = this.notice = undefined
    this.page = back ? 'home' : page
    if (page === 'mechanics' && !back) this.open(0)
    if (focus) void this.focusOn(focus)
  }
  /** One level up: the mapping first, then the pages one by one. */
  private back() {
    if (this.used) this.used = undefined
    else if (this.page === 'light' && this.banks.length > 4) this.page = 'index'
    else if (this.page === 'light' || this.page === 'index') this.page = 'routes'
    else this.page = 'home'
  }
  private readonly escape = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || this.page === 'home' && !this.used) return
    e.preventDefault()
    e.stopPropagation()
    const from = this.page, used = this.used
    this.back()
    void this.focusOn(used && isReading(used) ? `[data-reading="${used}"]` : used ? 'setting-bank' : from === 'select' ? '.title' : from === 'presets' ? '.preset'
      : from === 'mechanics' ? '.fine' : from === 'events' ? '.events' : from === 'guides' ? '.guide' : '.light')
  }
  private async focusOn(selector: string) {
    await this.updateComplete
    const target = this.renderRoot.querySelector<HTMLElement>(selector)
    if (target && 'updateComplete' in target) await target.updateComplete
    const entry = target?.shadowRoot?.querySelector<HTMLElement>('[data-entry]') ?? target
    if (entry) focusWindow(entry)
  }
  private go(view: DialView) {
    this.home()
    this.view = view
  }
  private pick({ id, dragging }: { id: Body, dragging?: boolean }) {
    const again = id === this.body && this.page === 'home' && !this.used
    if (!dragging) this.home()
    else if (this.page !== 'mechanics' || id !== this.body) this.page = 'home'
    this.body = id
    if (again && !dragging) this.used = 'azimuth'
  }
  private press(spot: { id: Body, azimuth: number, altitude: number } | undefined) {
    if (this.page !== 'home' || this.used) this.home()
    else if (spot) this.place(spot.id, spot.azimuth, spot.altitude)
    else if (this.view === 'orbit') this.used = 'azimuth'
    else if (this.view === 'clock' && this.orbit) this.used = 'time'
  }
  private enter(id: string) {
    if (id !== 'own') return emit(this, 'open-instrument', id)
    this.used = undefined
    this.page = 'light'
    if (this.banks.length > 4) this.page = 'index'
    else this.open(0)
  }

  /** Turn to the view, body and page that hold a control, without an edit. */
  private turnToKey(field: Field) {
    this.home()
    if (field === 'orreryEnabled') return
    if (field === 'orreryRate') { this.view = 'clock'; return }
    if (findKey(clockwork, field) !== undefined) {
      this.view = 'clock'
      this.page = 'mechanics'
      return this.open(0, field)
    }
    const body = ['worldSunHeight', 'orreryPhaseLock', 'orreryShadow'].includes(field) ? 'moon' : field === 'orrerySeason' ? 'sun' : bodyFor(field)
    if (body) this.body = body
    if (this.view === 'clock') this.view = 'orbit'
    for (const page of ['mechanics', 'light'] as const) {
      this.page = page
      const at = findKey(this.banks, field)
      if (at === undefined) continue
      // Where the observer stands belongs to the sky, not to one body.
      if (!body) this.view = 'observatory'
      return this.open(at, field)
    }
    this.page = 'home'
  }
  async reveal(field: Field) {
    if (!orreryKeys.includes(field)) return false
    // In orbit a hand-set position has a stand-in. By hand, every orbital
    // dial waits behind the switch that engages the orbits.
    const waits = !this.orbit && field.startsWith('orrery')
    for (const key of [field, waits ? undefined : equivalents[field], 'orreryEnabled'] as const) {
      if (!key) continue
      if (overtaken(this)) return false
      this.turnToKey(key)
      await this.updateComplete
      const found = await revealSetting(this, key)
      if (!found) continue
      if (key === field) return found
      if (key === 'orreryEnabled') return `Switch ${this.orbit ? 'off' : 'on'} In orbit to set ${settingLabel(field)}.`
      if (key === 'orreryPhaseLock') return `Turn ${this.settings[key] ? 'off' : 'on'} ${settingLabel(key)} to set ${settingLabel(field)}.`
      return `In orbit, ${settingLabel(key)} sets this.`
    }
    return false
  }

  // What the console says.
  /** The chosen body where it is now, and where it is set. */
  private sight() {
    const [mark, set] = [this.shown, this.settings].map(s => readSky(s, this.seconds, this.rig?.camera).marks.find(({ id }) => id === this.body))
    if (!mark || !set) throw Error('Missing celestial body')
    const text = !mark.on ? 'Not in the sky' : mark.state + (!mark.star && mark.state !== 'Below horizon' && mark.state !== 'Out of frame' ? ` · ${(mark.light * 100).toFixed(0)}% lit` : '')
    return { mark, set, text }
  }
  /** The setting a reading stands for, if one setting carries it. */
  private param(of: Reading): Parameter | undefined {
    const id = this.body
    if (of === 'time') return this.orbit ? 'orreryDay' : undefined
    if (this.orbit && (id === 'sun' || id === 'moon' || id === 'planet'))
      return of === 'altitude' ? undefined : id === 'sun' ? 'orrerySeason' : id === 'moon' ? 'orreryMoonMean' : 'orreryPlanetMean'
    return of === 'azimuth' ? bearings[id] : heights[id]
  }
  private event(s: Settings, kind: SkyEventKind, day: number) {
    const kept = this.found.get(kind)
    const inside = kept && (kept.previous?.day ?? -Infinity) < day && day < (kept.next?.day ?? Infinity)
    // Search again after time passes an event, or a tenth of the horizon.
    if (kept && inside && Math.abs(kept.from - day) < searchDays / 10) return kept
    const previous = findEvent(s, kind, day, -1), next = findEvent(s, kind, day, 1)
    const found: Found = { from: day, ...(previous ? { previous } : {}), ...(next ? { next } : {}) }
    this.found.set(kind, found)
    return found
  }
  private facts(): readonly Fact[] {
    const s = this.engaged(this.shown, this.seconds), { orbit, bodies } = skyAt(s, this.seconds)
    if (!orbit) return []
    const basis = causes.map(key => s[key])
    // A drift or an oscillator can change these all the time. A search costs
    // too much to follow each step, so it waits two seconds for the next one.
    const edited = this.sought.settings !== this.settings, now = performance.now()
    if ((edited || now - this.sought.at > 2000) && basis.some((value, i) => !same(value, this.basis[i]))) {
      this.found.clear()
      this.basis = basis
      this.sought.at = now
    }
    this.sought.settings = this.settings
    const { day } = orbit, moonless = !s.orreryMoonRadius
    const fact = (kind: SkyEventKind, name: string): Fact => {
      const off = kind === 'meeting' ? !s.orreryPlanetRadius : moonless
      if (off) return { id: kind, name, value: kind === 'meeting' ? 'Planet off' : 'Moon off' }
      const { previous, next } = this.event(s, kind, day)
      return { id: kind, name, value: next ? `in ${away(next.day - day)}` : 'None in 2 years', help: next ? `${next.name}, ${next.detail}.${this.orbit ? ' Press an arrow to wind the clock there.' : ''}` : undefined, before: this.orbit && !!previous, after: this.orbit && !!next }
    }
    if (this.page === 'events') return [fact('new', 'New moon'), fact('full', 'Full moon'), fact('meeting', 'Conjunction'), fact('eclipse', 'Eclipse')]
    const meeting = fact('meeting', 'Conjunction'), lit = `${(bodies.moon.light * 100).toFixed(0)}%`
    const under = orbit.star.altitude <= -orbit.star.radius ? 'Below your horizon.' : undefined
    return [
      { id: 'phase', name: 'Lunar phase', value: moonless ? 'Moon off' : s.orreryPhaseLock ? `${lit} lit, by hand` : `${phaseName(bodies.moon.light, moonWaxing(s, day))} · ${lit}` },
      { id: 'eclipse', name: 'Eclipse', help: orbit.hidden ? under : undefined,
        value: orbit.hidden ? `Solar · ${(orbit.hidden * 100).toFixed(1)}% covered` : orbit.eclipse ? `Lunar · ${(orbit.eclipse * 100).toFixed(0)}% shaded` : 'None now' },
      { id: 'meeting', name: 'Conjunction', value: meeting.after ? `Planet · ${meeting.value.slice(3)}` : meeting.value, help: meeting.help },
      { id: 'tide', name: 'Tide', value: s.hardFloor ? 'Hard floor' : `${Math.abs(orbit.tide) < 5e-4 ? '0.0' : signed(orbit.tide * 100)} cm` },
    ]
  }
  private step({ id, way }: { id: string, way: -1 | 1 }) {
    const s = this.settings, { day } = skyAt(s, this.seconds).frame, found = this.event(s, id as SkyEventKind, day)
    const event = way < 0 ? found.previous : found.next
    if (!event) return
    this.clock(event.day)
    // The clock stops a hair before or after the event. Look on from there.
    this.found.clear()
    this.said = `${event.name}, ${event.detail}`
  }

  // The console, piece by piece.
  private left() {
    const s = this.settings, { page } = this
    const program = orreryPrograms.find(({ patch }) => matchesRecipe(s, patch))
    const pace = paces.find(({ rate }) => Math.abs(s.orreryRate) === rate)
    const strip = page === 'presets'
    // Three rates that keep every position, then whole skies on the next pages.
    const choices: readonly Choice[] = [...paces.map(({ name, note }, i) => ({ id: name, label: name, note, art: miniature([-145, -65, 54][i]) })),
      { id: 'Custom', label: 'Custom', note: 'Keep rate', art: miniature('own') },
      ...orreryPrograms.map(({ name, description }) => ({ id: name, label: name, note: this.compact ? undefined : description?.split(' · ')[0], help: description, art: miniature('orbit') }))]
    return html`<div class="wordmark">${wordmark}<small>Astronomical clock</small></div>
      ${strip ? html`<div class="strip"><h3>${this.strip ? 'Whole skies' : 'Time per day'}</h3>
          <choice-list class="presets" .look=${this.compact ? 'grid' : 'list'} .size=${4} .choices=${choices} .selected=${program?.name ?? pace?.name ?? 'Custom'}
            label="Orbit preset" @page-change=${(e: CustomEvent<number>) => { this.strip = e.detail }} @choose=${(e: CustomEvent<string>) => {
              e.stopPropagation()
              const next = paces.find(({ name }) => name === e.detail), orbits = orreryPrograms.find(({ name }) => name === e.detail)
              this.home()
              if (next) this.retime(next.rate * (Math.sign(s.orreryRate) || 1))
              if (orbits) this.change(orbits.patch, '.preset')
              else this.said = e.detail
              void this.focusOn('.preset')
            }}></choice-list></div>` : nothing}
      ${strip && !this.compact ? nothing : html`<choice-list class="nav" look="nav" label="Views" .wide=${this.compact} .choices=${views} .selected=${this.view}
        @choose=${(e: CustomEvent<DialView>) => this.go(e.detail)}></choice-list>`}
      <h3 class="motion-name">Motion</h3>
      <slide-switch class="motion" ?data-runs=${this.orbit && !!s.orreryRate} data-setting="orreryEnabled" label="In orbit" off="Manual" on="In orbit" .checked=${this.orbit} .held=${!s.orreryRate}
        .help=${this.orbit ? 'Return every body to its hand-placed position.' : 'Engage the orbits from the positions you see now.'}
        @switch-change=${(e: CustomEvent<boolean>) => this.engage(e.detail)}></slide-switch>
      <h3 class="preset-name">Orbit preset</h3>
      <drawer-button class="preset" glyph="layers" .label=${program?.name ?? pace?.name ?? 'Custom'} .name=${`Orbit preset, ${program?.name ?? pace?.name ?? 'Custom'}`}
        .open=${strip} help="Set how long a day takes, or load a whole sky." @click=${() => { if (strip) this.home(); else this.flip('presets') }}></drawer-button>`
  }
  private header() {
    const { mark, set, text } = this.sight(), open = this.page === 'select'
    this.status = text
    return html`<h3 class="kind">Celestial body</h3>
      <drawer-button class="title" ?data-long=${mark.name.length > 7} .label=${mark.name} .name=${`Select body, ${mark.name}`} .open=${open}
        help="Choose the body to edit, or switch bodies on and off." @click=${() => this.flip('select')}></drawer-button>
      <slide-switch class="shown" .checked=${set.on} .label=${`Show ${mark.name}`}
        @switch-change=${(e: CustomEvent<boolean>) => this.see(this.body, e.detail)}></slide-switch>
      <p class="place" ?data-seen=${mark.on && mark.state === 'In frame'}>${text}</p><hr>`
  }
  /** A reading is where the body is set, so it follows the hand and stands
   * still under an oscillator. A line below it says what moves the body. The
   * sky comes first and what can be let go after it, so each button keeps its
   * place whatever the other one does. */
  private position(of: Place) {
    const { mark, set } = this.sight(), high = of === 'altitude', value = Number(set[of].toFixed(3))
    const motion = this.motion(of), orbit = orbitOf(this.settings, this.body), held = orbit === 'held', carried = orbit === 'running' || !!motion?.carried
    const [label, note] = readings[of], direct = this.param(of), plain = !this.orbit || !['sun', 'moon', 'planet'].includes(this.body)
    const paired = !plain && (this.used === 'azimuth' || this.used === 'altitude')
    const key = plain && direct && !(this.orbit && direct) ? direct : undefined
    const text = (Math.abs(value) < .005 ? '0' : signed(value, carried || Number(value.toFixed(1)) === value ? 1 : 2).replace(/^([+−]\d+\.\d)0$/, '$1')) + '°'
    return html`<div class=${`reading ${of}`} ?data-on=${this.used === of || paired} style=${`--mover:${motion?.carried ? 'var(--signal)' : lamp(motion)}`}><h4>${label}</h4>
      ${motion && !carried ? html`<output class="now" aria-live="off">→ ${signed(mark[of], 0)}°</output>` : nothing}
      <drag-value .scene=${this.scene} .binding=${`${this.body}:${of}:${this.orbit}`} data-reading=${of} ?data-long=${text.length > 7} ?data-carried=${carried} data-setting=${plain && direct ? direct : nothing} .label=${`${mark.name} ${of}`} .value=${value} .text=${text} unit="°" .entry=${(value > 0 ? '+' : '') + value}
        .scale=${high ? arch : circle} .active=${this.used === of} .help=${`${note}. Drag it, use the arrow keys, or click to type.${plain ? '' : ' In orbit the body moves along its path, so azimuth and altitude change together.'}`}
        .parse=${(typed: string) => {
          const input = typed.trim().replace('−', '-').replace(',', '.').replace(/°$/, '')
          if (key) return exactValue(key, input)
          const n = Number(input)
          return input && Number.isFinite(n) && Math.abs(n) <= (high ? 90 : 180) ? n : undefined
        }}
        @value-input=${(e: CustomEvent<number>) => {
          const part = e.currentTarget as ConsoleControl, drag = this.drags.get(part), body = this.body
          // Exact in, exact out: a typed position by hand is stored as typed.
          if (key && !drag && motion?.carried) this.aim(body, e.detail, part)
          else if (key && !drag) this.apply({ [key]: Math.min(controls[key][2], Math.max(controls[key][1], e.detail)) }, part)
          else {
            const put = () => high ? this.lift(body, e.detail, part) : this.turn(body, e.detail, part)
            put()
            if (drag) drag.hold = put
          }
        }}
        @value-use=${() => { this.used = of }} @value-done=${() => { this.used = undefined }} @drag-start=${this.start} @drag-end=${this.end} @drag-cancel=${this.cancel}></drag-value>
      <svg viewBox="-14 -14 28 28" aria-hidden="true" fill="none" stroke="#ebc987">${high
        ? svg`<path d="M-11 6H11" stroke-width="1.2"/><g transform=${`translate(-5 6) ${rotate(90 - value)}`}><path d="M0 0V-16" stroke-width="1.6"/><circle cy="-16" r="2.2" fill="#ebc987" stroke="none"/></g>`
        : svg`<circle r="10" stroke-width="1.2"/><path d="M-3 0 0-13 3 0 0 6Z" fill="#e0b46b" stroke="none" transform=${rotate(value)}/>`}</svg>
      ${orbit ? html`<moved-by class="sky" .by=${held ? 'Sky held' : 'In orbit'} .act=${held ? 'Resume' : 'Hold sky'} ?held=${held} @stop-mover=${this.holdSky}></moved-by>` : nothing}
      ${motion ? html`<moved-by class="loose" .by=${motion.by} .value=${`${mark.name} ${of}`} @stop-mover=${() => this.stop(of)}></moved-by>` : nothing}</div>`
  }
  private bankView() {
    const subject = this.view === 'clock' && this.page === 'mechanics' ? 'Clock' : this.sight().mark.name
    return html`<setting-bank .scene=${this.scene} .settings=${this.settings} .live=${this.live} .pins=${this.pins} .banks=${this.banks} .bank=${this.bank} .chosen=${this.chosen} .subject=${subject}
      .used=${isReading(this.used) ? undefined : this.used} .size=${this.compact ? 4 : 5} .wide=${this.compact}
      @bank-change=${(e: CustomEvent<{ bank: number, key?: Field }>) => {
        const showing = !!this.used
        this.open(e.detail.bank, e.detail.key)
        this.used = showing && this.chosen && this.chosen in controls ? this.chosen : undefined
      }}
      @use-setting=${(e: CustomEvent<Field | undefined>) => { this.used = e.detail }}></setting-bank>`
  }
  private fine() {
    const clock = this.view === 'clock'
    return html`<drawer-button class="fine" deeper glyph="sliders" .label=${clock ? 'Clockwork' : 'Mechanics'} .open=${this.page === 'mechanics'}
      .help=${clock ? 'Set the day, the spin of the sky and the tide.' : 'Set its size, its path and how it turns.'}
      @click=${() => this.flip('mechanics')}></drawer-button>`
  }
  private lighting() {
    const open = this.page === 'routes' || this.page === 'light' || this.page === 'index'
    return html`<drawer-button class="light" deeper glyph="light" .label=${this.page === 'light' || this.page === 'index' ? light(this.body, this.settings)?.title ?? '' : 'Light & sky'} .open=${open}
      help="Light and surface, and the apps for the rest of the sky."
      @click=${() => {
        this.used = undefined
        if (open) this.back()
        else this.page = 'routes'
      }}></drawer-button>`
  }
  private routes(): readonly Choice[] {
    const own = light(this.body, this.settings), star = this.body === 'sun' || this.body === 'B' || this.body === 'C'
    return [...own ? [{ id: 'own', label: own.title, note: own.note, glyph: star ? 'light' as const : 'world' as const }] : [],
      ...this.body === 'moon' ? [{ id: 'moonbeamz', label: appTitles.moonbeamz + ' ↗', note: 'Moonlight & beams', glyph: 'light' as const, help: 'Open ' + appTitles.moonbeamz }] : [],
      ...star ? [{ id: 'suno', label: appTitles.suno + ' ↗', note: 'Disc, halo & flare', glyph: 'orbit' as const, help: 'Open ' + appTitles.suno }] : [],
      { id: 'beamz', label: appTitles.beamz + ' ↗', note: 'Artificial lights', glyph: 'light', help: 'Open ' + appTitles.beamz }, { id: 'skybox', label: appTitles.skybox + ' ↗', note: 'Background sky', glyph: 'horizon', help: 'Open ' + appTitles.skybox }]
  }
  private bodies(): readonly Choice[] {
    const s = this.settings, { sky, marks } = readSky(s, this.seconds)
    return (['planet', 'sun', 'moon', 'B', 'C', 'lunar'] as const).map(id => {
      const mark = marks.find(item => item.id === id)!, m = bodyModel(s, mark, sky)
      return { id, label: mark.name, on: mark.on, art: html`<sky-body .star=${mark.star} .surface=${m.surface} .tone=${m.tone} .lit=${mark.light} .right=${m.right}
        .turn=${m.turn} .tilt=${m.tilt} .rings=${m.rings} .clouds=${m.clouds} .tint=${m.tint} .off=${!mark.on}></sky-body>` }
    })
  }
  /** The mapping of the value in use, or a line on what the page shows. */
  private foot() {
    const { used, page, notice, view } = this
    if (used) {
      const entry = this.banks[this.bank]?.entries?.find(({ key }) => key === used)
      const key = isReading(used) ? this.param(used) : used
      const heading = isReading(used) ? readings[used][0] : entry?.label ?? 'Clock rate'
      if (!key || !(key in controls)) return html`<div class="foot"><b>${heading}</b><p>${used === 'altitude' ? 'Typing a height tilts its orbit through that point.'
        : entry?.note}</p></div>`
      return html`<div class="map"><b>${heading}</b>${this.routing(key as Parameter, heading)}</div>`
    }
    if (notice) return html`<div class="foot notice"><p>${notice.text}</p><button type="button" class="lit" @click=${() => {
      if (this.notice !== notice) return
      this.notice = undefined
      if (!this.matchesNotice(notice)) return
      // Include the assignments even when their pivots stayed the same.
      if (Object.keys(notice.undo).length) this.tune(notice.links.include(notice.undo))
      void this.focusOn(notice.to)
    }}>Undo</button></div>`
    const bank = this.banks[this.bank], entry = bank?.entries?.find(({ key }) => key === this.chosen) ?? bank?.entries?.[0]
    const [title, note, more] = page === 'mechanics' || page === 'light' ? [entry?.label ?? bank?.title, entry?.note ?? bank?.note]
      : page === 'select' ? ['', 'Name picks. Switch shows or hides.'] : page === 'presets' && this.compact ? ['', this.strip ? 'Each preset sets a whole sky.' : 'These change the rate and keep positions.'] : page === 'routes' ? ['Studio', '↗ opens another app'] : page === 'index' ? ['', '']
      : view === 'clock' ? page === 'events' ? ['Sky events', 'Two-body model', 'No calendar dates']
        : [!this.orbit || !this.settings.orreryRate ? 'Sky paused' : !this.running ? 'Sky waits for the water' : this.settings.orreryRate > 0 ? 'Sky forward' : 'Sky reverse', this.orbit ? 'One turn per day' : 'Set Motion to In orbit', this.running ? 'Waterfall running' : 'Waterfall paused']
      : page === 'guides' ? view === 'orbit' ? ['0° faces the falls', 'Orbits not to scale'] : ['0° is the horizon']
      : view === 'orbit' ? [names[this.body], this.orbit && ['sun', 'moon', 'planet'].includes(this.body) ? 'Drag to set both angles' : 'Drag to set azimuth']
        : [this.orbit ? 'Inspecting orbit' : 'Place in the sky', this.orbit ? 'Brackets show frame' : 'Drag to set both angles']
    const about = view !== 'clock' && (page === 'home' || page === 'guides')
    return html`<div class=${about ? 'foot about' : 'foot'} ?data-clock=${view === 'clock' && page !== 'mechanics'}><b>${title}</b>${note ? html`<p>${note}</p>` : nothing}${more ? html`<p>${more}</p>` : nothing}</div>
      ${about ? html`<drawer-button class="guide" data-no-tips deeper .glyph=${view === 'orbit' ? 'orbit' : 'horizon'} .label=${view === 'orbit' ? 'Orbit guide' : 'Sky grid'} .open=${page === 'guides'}
        @click=${() => this.flip('guides')}></drawer-button>` : nothing}`
  }
  private time() {
    const s = this.settings, sky = skyAt(s, this.seconds), day = sky.frame.day, whole = Math.floor(day)
    const rate = s.orreryRate, run = this.orbit ? Math.sign(rate) : 0, last = Math.abs(rate || this.pace)
    const fine = this.page === 'mechanics'
    return html`<h3 class="day">Day ${(whole < 0 ? '−' : '+') + String(Math.abs(whole)).padStart(3, '0')}</h3>
      <drag-value .scene=${this.scene} class="hour" data-reading="time" label="Celestial time" .value=${day} .text=${clockTime(day)} .entry=${clockTime(day)} .scale=${days} .travel=${1 / 320} .active=${this.used === 'time'} ?disabled=${!this.orbit}
        help="Hours, minutes and seconds of the model day" .parse=${(typed: string) => {
          const m = /^(\d\d?):([0-5]\d)(?::([0-5]\d))?$/.exec(typed.trim())
          return m && Number(m[1]) < 24 ? whole + (Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3] ?? 0)) / 86400 : undefined
        }}
        @value-input=${(e: CustomEvent<number>) => this.clock(e.detail, undefined, e.currentTarget as ConsoleControl)} @value-use=${() => { this.used = 'time' }} @value-done=${() => { this.used = undefined }}
        @drag-start=${this.start} @drag-end=${this.end} @drag-cancel=${this.cancel}></drag-value>
      ${fine ? html`<p class="state">${run ? 'Running' : 'Paused'} · Model time</p><hr>` : html`<transport-keys subject="the sky" .direction=${run} ?disabled=${!this.orbit} @transport=${(e: CustomEvent<number>) => {
          this.used = undefined
          this.clock(undefined, e.detail * last)
        }}></transport-keys>
        <div class="speed"><button type="button" class="lit" aria-label="Half speed" ?disabled=${!rate} @click=${() => this.retime(rate / 2)}>½×</button>
          <drag-value .scene=${this.scene} data-setting="orreryRate" label="Clock rate" .value=${rate} .text=${reading('orreryRate', rate)} unit=" d/s" .scale=${settingScale('orreryRate')} .active=${this.used === 'orreryRate'}
            @value-input=${(e: CustomEvent<number>) => this.retime(e.detail, e.currentTarget as ConsoleControl)} @value-use=${() => { this.used = 'orreryRate' }} @value-done=${() => { this.used = undefined }}
            @drag-start=${this.start} @drag-end=${this.end} @drag-cancel=${this.cancel}></drag-value>
          <button type="button" class="lit" aria-label="Double speed" ?disabled=${!rate || Math.abs(rate) >= .1} @click=${() => this.retime(rate * 2)}>2×</button></div>
        <fact-list label="The sky now" .facts=${this.facts()} @step=${(e: CustomEvent<{ id: string, way: -1 | 1 }>) => this.step(e.detail)}></fact-list>
        ${this.compact && this.used ? nothing : html`<drawer-button class="events" deeper glyph="horizon" label="Sky events" .open=${this.page === 'events'} @click=${() => this.flip('events')}></drawer-button>`}`}
      ${fine ? this.bankView() : nothing}${this.fine()}`
  }
  /** A new speed starts from the sky on show. By hand it waits for the orbits. */
  private retime(rate: number, part?: ConsoleControl) {
    if (this.orbit) this.clock(undefined, rate, part)
    else this.apply({ orreryRate: Math.min(.1, Math.max(-.1, rate)) }, part)
  }
  private right() {
    const { page, compact, view } = this
    if (compact && page === 'presets') return this.foot()
    if (view === 'clock') return html`${this.time()}${this.foot()}`
    const inside = page === 'mechanics' || page === 'light'
    return html`${compact && inside ? nothing : this.header()}
      ${inside ? this.bankView() : page === 'select' ? html`<choice-list class="bodies" label="Celestial bodies" .choices=${this.bodies()} .selected=${this.body}
          @choice-switch=${(e: CustomEvent<{ id: Body, on: boolean }>) => this.see(e.detail.id, e.detail.on)}
          @choose=${(e: CustomEvent<Body>) => {
            this.body = e.detail
            this.home()
            void this.focusOn('.title')
          }}></choice-list>` : page === 'routes' ? html`<choice-list class="routes" label="Light and sky" .wide=${this.compact} .choices=${this.routes()} @choose=${(e: CustomEvent<string>) => this.enter(e.detail)}></choice-list>`
        : page === 'index' ? html`<choice-list class="index" .label=${light(this.body, this.settings)?.title ?? ''} .size=${compact ? 8 : 7} .choices=${this.banks.map(({ title }) => ({ id: title, label: title }))}
          @choose=${(e: CustomEvent<string>) => {
            const at = this.banks.findIndex(({ title }) => title === e.detail)
            this.page = 'light'
            this.open(at)
          }}></choice-list>`
        : html`${this.position('azimuth')}${this.position('altitude')}<hr class="second">`}
      ${page === 'select' || page === 'routes' || page === 'light' || page === 'index' ? nothing : this.fine()}${page === 'select' || compact && (this.used || page === 'mechanics') ? nothing : this.lighting()}${this.foot()}`
  }

  protected override render() {
    const { page, view, used } = this
    // On a phone a hint would cover the very controls it is about.
    return html`<div class="face" ?data-no-tips=${this.compact} data-page=${page} data-view=${view} ?data-used=${!!used}
      @click=${(e: MouseEvent) => { if ((e.target as Element).closest('.veil, .face') === e.target || (e.target as Element).localName === 'scene-glass') this.home() }}>
      <scene-glass .watchVideo=${this.watchVideo} .cut=${this.cut} rate="20"></scene-glass>${this.compact ? smallGlass : wideGlass}
      <orrery-dial .scene=${this.scene} .binding=${`${view}:${this.orbit}`} .settings=${this.shown} .base=${this.settings} style=${`--azimuth-mover:${lamp(this.motion('azimuth'))};--altitude-mover:${lamp(this.motion('altitude'))}`} .selected=${this.body} .view=${view} .used=${isReading(used) ? used : undefined} .guides=${page === 'guides'} .compact=${this.compact}
        .camera=${this.rig?.camera} .running=${this.running} .readTime=${this.readTime}
        @drag-start=${this.start} @drag-end=${this.end} @drag-cancel=${this.cancel}
        @pick-body=${(e: CustomEvent<{ id: Body, dragging?: boolean }>) => this.pick(e.detail)}
        @use-reading=${(e: CustomEvent<Reading>) => { this.page = 'home'; this.used = e.detail }}
        @press-face=${(e: CustomEvent<{ id: Body, azimuth: number, altitude: number } | undefined>) => this.press(e.detail)}
        @turn-body=${(e: CustomEvent<{ id: Body, azimuth: number }>) => this.turn(e.detail.id, wrapDegrees(e.detail.azimuth), e.currentTarget as ConsoleControl)}
        @lift-body=${(e: CustomEvent<{ id: Body, altitude: number }>) => this.lift(e.detail.id, e.detail.altitude, e.currentTarget as ConsoleControl)}
        @place-body=${(e: CustomEvent<{ id: Body, azimuth: number, altitude: number }>) => this.place(e.detail.id, e.detail.azimuth, e.detail.altitude, e.currentTarget as ConsoleControl)}
        @wind-clock=${(e: CustomEvent<number>) => this.clock(e.detail, undefined, e.currentTarget as ConsoleControl)}></orrery-dial>
      ${keyed(this.scene, html`<div class="left">${this.left()}</div><div class="right" role="region" aria-label=${view === 'clock' ? 'Celestial clock' : 'Celestial body'}>${this.right()}</div>`)}
      <output class="said" aria-live="polite">${this.said}</output>
    </div>`
  }
}
customElements.define('orrery-studio', OrreryStudio)

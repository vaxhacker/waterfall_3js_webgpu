import { html, nothing } from 'lit'
import type { Parameter, Settings } from '../sim/settings'
import { cruise, findEvent, moonWaxing, phaseName, searchDays, setClock, type SkyEvent, type SkyEventKind } from '../sim/sky-clock'
import { skyAt } from '../sim/sky-state'
import './brass-gauge'
import { emit } from './events'
import './numeral-wheel'
import { signed } from './orrery-positions'
import { SkyPanel } from './sky-panel'
import { VisibleMeter } from './visible-meter'
import styles from './styles/orrery-clock.css'

const kinds: readonly { kind: SkyEventKind, title: string }[] = [
  { kind: 'new', title: 'New moon' }, { kind: 'full', title: 'Full moon' },
  { kind: 'eclipse', title: 'Eclipse' }, { kind: 'meeting', title: 'Conjunction' },
]
/** The settings that move an event. Any other edit keeps the found days. */
const causes = ['orrerySeason', 'orreryYear', 'orrerySolar', 'orreryPhaseLock', 'orreryShadow', 'orrerySun', 'orreryHour', 'orrerySpin',
  'orreryLatitude', 'orreryTilt', 'orreryBearing',
  ...['Mean', 'Period', 'Ecc', 'Inclination', 'Node', 'Peri', 'Radius'].flatMap(part => [`orreryMoon${part}`, `orreryPlanet${part}`])] as (keyof Settings)[]
type Found = { previous?: SkyEvent, next?: SkyEvent, from: number }

const minutes = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
function pace(rate: number) {
  if (!rate) return 'Time is held'
  const seconds = 1 / Math.abs(rate)
  const length = seconds < 90 ? `${seconds.toFixed(0)} s` : seconds < 5400 ? `${(seconds / 60).toFixed(0)} min` : `${(seconds / 3600).toFixed(1)} h`
  return `One day ${rate < 0 ? 'back ' : ''}every ${length}`
}
const away = (days: number) => Math.abs(days) < 1 ? `${(Math.abs(days) * 24).toFixed(1)} h` : `${Math.abs(days).toFixed(1)} d`

/** Celestial time: which day the sky shows, how fast it passes and what
 * happens next. The water keeps its own clock and none of this stops it. */
export class OrreryClock extends SkyPanel {
  static override styles = [...super.styles, styles]
  private readonly found = new Map<SkyEventKind, Found>()
  private basis: readonly unknown[] = []
  private speed = cruise

  constructor() {
    super()
    new VisibleMeter(this, 100, () => !!this.running && this.shown.orreryEnabled)
  }
  private get day() { return skyAt(this.settings, this.seconds).frame.day }
  private set(rate: number, day = this.day) {
    if (this.settings.orreryRate) this.speed = Math.abs(this.settings.orreryRate)
    const patch = setClock(this.settings, this.seconds, day, rate)
    if (Object.entries(patch).some(([key, value]) => this.settings[key as Parameter] !== value)) this.tune(patch)
  }
  /** A new speed from its own dial also starts from the sky on show. */
  private readonly retime = (e: CustomEvent<Partial<Settings>>) => {
    const rate = e.detail.orreryRate
    if (rate === undefined) return
    e.stopPropagation()
    this.set(rate)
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
  private events(s: Settings, day: number) {
    const basis = causes.map(key => s[key])
    if (basis.some((value, i) => value !== this.basis[i])) this.found.clear()
    this.basis = basis
    const go = (event: SkyEvent | undefined, title: string, direction: string) => html`<button type="button" ?disabled=${!event}
      aria-label=${`${direction} ${title.toLowerCase()}`} data-tip=${event ? `Wind the clock to day ${event.day.toFixed(3)}. ${event.name}, ${event.detail}.` : `None found within ${searchDays} days.`}
      @click=${() => { if (event) this.set(this.settings.orreryRate, event.day) }}>
      <svg viewBox="0 0 10 10" aria-hidden="true"><path d=${direction === 'Previous' ? 'M7 1 2 5l5 4Z' : 'M3 1l5 4-5 4Z'}/></svg></button>`
    return kinds.map(({ kind, title }) => {
      const hidden = kind === 'meeting' ? !s.orreryPlanetRadius : !s.orreryMoonRadius
      if (hidden) return html`<li><span>${title}</span><small>${kind === 'meeting' ? 'Planet' : 'Moon'} hidden</small></li>`
      const { previous, next } = this.event(s, kind, day)
      return html`<li>${go(previous, title, 'Previous')}
        <span>${next?.name ?? title}<small>${next ? next.detail : `None within ${searchDays / 365} years`}</small></span>
        <output aria-live="off">${next ? 'in ' + away(next.day - day) : ''}</output>${go(next, title, 'Next')}</li>`
    })
  }

  protected override render() {
    const s = this.shown
    const { orbit, bodies } = skyAt(s, this.seconds)
    if (!orbit) return html`<section aria-label="Celestial clock"><h3>Celestial clock</h3>
      <div class="rest"><p>The bodies are placed by hand, so no celestial time passes.</p>
        <button type="button" @click=${() => emit(this, 'engage-orbits', undefined)}>Engage orbits</button>
        <p>Engaging starts the clock at day zero with every body where you see it now.</p></div></section>`
    const { day, tide } = orbit, rate = this.settings.orreryRate
    const state = rate > 0 ? 'forward' : rate < 0 ? 'reverse' : 'hold'
    const key = (id: string, label: string, face: unknown, act: () => void, pressed?: boolean, idle = false) => html`<button type="button" data-key=${id} ?disabled=${idle}
      aria-label=${label} data-tip=${label} aria-pressed=${pressed ?? nothing} @click=${act}>${face}</button>`
    const icon = (path: string) => html`<svg viewBox="0 0 24 14" aria-hidden="true"><path d=${path}/></svg>`
    const last = Math.abs(rate) || this.speed
    const eclipse = orbit.hidden ? `Solar eclipse, ${(orbit.hidden * 100).toFixed(1)}% covered` + (orbit.star.altitude <= -orbit.star.radius ? ', below your horizon' : '')
      : orbit.eclipse ? `Lunar eclipse, about ${Math.round(orbit.eclipse * 100)}% shaded` : 'No eclipse now'
    const moon = bodies.moon
    const phase = !moon.on ? 'Moon hidden' : `${s.orreryPhaseLock ? 'Moon lit by hand' : phaseName(moon.light, moonWaxing(s, day)) + ' moon'}, ${(moon.light * 100).toFixed(0)}% lit`
    const range = Math.max(5, Math.ceil(s.orreryTide * 20) * 5)
    const level = signed(tide * 100) + ' cm'
    return html`<section class="time" aria-label="Celestial clock"><h3>Celestial clock</h3>
        <div class="count"><numeral-wheel .value=${day} label="Celestial day" unit="days" digits="3" decimals="2"></numeral-wheel>
          <span>Day<small>${this.running || !s.orreryRate ? pace(s.orreryRate) : 'Waits for the water'}</small></span></div>
        <div class="keys" role="group" aria-label="Celestial transport">
          ${key('reverse', 'Run backward', icon('M16 1 7 7l9 6Z'), () => this.set(-last), state === 'reverse')}
          ${key('hold', 'Hold the sky', icon('M8 1h3v12H8ZM13 1h3v12h-3Z'), () => this.set(0), state === 'hold')}
          ${key('forward', 'Run forward', icon('M8 1l9 6-9 6Z'), () => this.set(last), state === 'forward')}
          ${key('slower', 'Half speed', '½×', () => this.set(rate / 2), undefined, !rate)}
          ${key('faster', 'Double speed', '2×', () => this.set(rate * 2), undefined, !rate || Math.abs(rate) >= .1)}
        </div>
        <p class="water"><b>Waterfall time</b> ${minutes(this.seconds)}, ${this.running ? 'running' : 'paused'}.
          ${this.running ? 'Holding the sky leaves the water running.' : 'The sky waits for the water. You can still wind it by hand.'}</p>
        <div class="pair" @tune=${this.retime}>${this.knob('orreryRate', 'Clock rate', true)}${this.knob('orrerySpin', 'Spin', true)}</div>
        ${this.knob('orreryDay', 'Day offset')}
      </section>
      <section class="events" aria-label="Events"><h3>Now and next</h3>
        <p class="now"><span>${phase}</span><span>${eclipse}</span></p>
        <ul>${this.events(s, day)}</ul>
        <div class="tide"><brass-gauge .value=${tide * 100} .min=${-range} .max=${range} label="Tide" .text=${s.hardFloor ? 'Hard floor' : level}></brass-gauge>
          ${this.knob('orreryTide', 'Tide height', true)}</div>
        <p class="note">Two-body model with an invented day zero. It matches no calendar.</p>
      </section>`
  }
}
customElements.define('orrery-clock', OrreryClock)

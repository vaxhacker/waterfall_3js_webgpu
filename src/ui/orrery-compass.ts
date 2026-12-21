import { companionAt } from '../sim/suns'
import { greatMoonAt } from '../sim/veil'
import { LitElement, html, svg } from 'lit'
import { orreryAt, manualSky, wrapDegrees, type OrreryFrame } from '../sim/orrery'
import type { Settings } from '../sim/settings'
import { emit } from './events'
import { VisibleMeter } from './visible-meter'
import { foundation } from './foundation'
import styles from './styles/orrery-compass.css'

const deg = Math.PI / 180
const signed = (n: number) => (n >= 0 ? '+' : '−') + Math.abs(n).toFixed(1)
const point = (r: number, a: number) =>
  [r * Math.sin(a * deg), -r * Math.cos(a * deg)].map((x) => x.toFixed(2)).join(' ')
const rotate = (angle: number) => 'rotate(' + angle.toFixed(3) + ')'
function marks(n: number, r: number, length: (i: number) => number) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i * 360) / n
    return 'M' + point(r, a) + 'L' + point(r - length(i), a)
  }).join('')
}
function gear(n: number, r: number, depth: number) {
  const d = 360 / n
  return (
    'M' +
    Array.from({ length: n }, (_, i) =>
      [
        point(r - depth, d * (i - 0.4)),
        point(r + depth, d * (i - 0.13)),
        point(r + depth, d * (i + 0.13)),
        point(r - depth, d * (i + 0.4)),
      ].join('L'),
    ).join('L') +
    'Z'
  )
}

// Keep the engraved scale static. Only the bodies, meridian drive, Moon
// terminator and numerals change during playback.
const plate = svg`
  <defs>
    <linearGradient id="bronze" x1=".08" y1=".08" x2=".94" y2=".97">
      <stop stop-color="#66402b"/><stop offset=".17" stop-color="#f8d395"/>
      <stop offset=".39" stop-color="#b77e48"/><stop offset=".65" stop-color="#663e23"/>
      <stop offset=".84" stop-color="#d69851"/><stop offset="1" stop-color="#f3db9a"/>
    </linearGradient>
    <radialGradient id="brass"><stop stop-color="#eeca84"/><stop offset=".42" stop-color="#c99b56"/>
      <stop offset=".83" stop-color="#835025"/><stop offset=".96" stop-color="#d5a657"/>
      <stop offset="1" stop-color="#865535"/></radialGradient>
    <radialGradient id="enamel"><stop stop-color="#1e4243"/><stop offset=".74" stop-color="#112523"/>
      <stop offset="1" stop-color="#0b1718"/></radialGradient>
    <radialGradient id="pin" cx=".3" cy=".22">
      <stop stop-color="#fff5ca"/><stop offset=".54" stop-color="#ce9856"/><stop offset="1" stop-color="#542e19"/>
    </radialGradient>
  </defs>
  <circle r="171" fill="#060906" stroke="#ba8853" stroke-width="1"/>
  <circle r="167" fill="url(#enamel)" stroke="url(#bronze)" stroke-width="5"/>
  <circle r="161" fill="none" stroke="#daa65f" stroke-width=".8"/>
  <path d=${marks(180, 159, (i) => (i % 15 === 0 ? 11 : i % 5 === 0 ? 8 : 4))} stroke="#dfb074" stroke-width="1"/>
  ${Array.from(
    { length: 12 },
    (_, i) => svg`<text transform=${'translate(' + point(141, i * 30) + ')'} y="4"
    fill="#f2d6a5" font-size="12.5" text-anchor="middle">${i <= 6 ? i * 30 : i * 30 - 360}</text>`,
  )}
  <circle r="131" fill="#13211d" stroke="url(#bronze)" stroke-width="2"/>
  <circle r="122.5" fill="none" stroke="#643e23" stroke-width="15"/>
  <circle r="122.5" fill="none" stroke="url(#bronze)" stroke-width="13"/>
  <path d=${marks(180, 128, (i) => (i % 5 === 0 ? 9 : 3))} stroke="#563119" stroke-width="1.3"/>
  <circle r="115" fill="url(#enamel)" stroke="#d19c54" stroke-width=".8"/>
  <path d=${marks(24, 113, () => 58)} stroke="#b8925f" stroke-width=".5" opacity=".55"/>
  ${[112, 102, 93, 82, 69, 58].map(
    (r, i) => svg`<circle r=${r} fill="none" stroke="#d8b989"
    stroke-width=${i === 2 || i === 4 ? '1.1' : '.65'} stroke-dasharray=${i % 2 ? '2 4' : 'none'}/>`,
  )}
  <path d=${marks(72, 94, (i) => (i % 6 === 0 ? 7 : 3))} stroke="#b19060" stroke-width="1"/>
  <path d=${marks(72, 70, (i) => (i % 6 === 0 ? 6 : 3))} stroke="#b19060" stroke-width="1"/>
`
const driver = gear(48, 39, 1.9)
const pinion = gear(16, 13, 1.85)
const radial = marks(12, 33, () => 6)
const pips = marks(8, 9, () => 4)

function hand(angle: number, radius: number, color: string, hidden: boolean, symbol: string) {
  return svg`<g transform=${rotate(angle)} stroke=${color} opacity=${hidden ? '.59' : '1'}>
    <path d=${'M-2 -35L0 -' + (radius + 6) + 'L2 -35Z'} stroke="#091514" stroke-width="1" fill=${color}/>
    <g transform=${'translate(0 ' + -radius + ') ' + rotate(-angle)}>
      <circle r="9.8" fill="#071713" stroke-width="1.45" stroke-dasharray=${hidden ? '3 2' : 'none'}/>
      <g stroke-width="1.35" fill=${hidden ? 'none' : color}>${
        symbol === 'star'
          ? svg`<path d=${marks(8, 8.2, () => 2.6)}/><circle r="3.7"/>`
          : symbol === 'moon'
            ? svg`<path d="M2-6A6.3 6.3 0 1 0 5 5A7 7 0 0 1 2-6Z"/>`
            : svg`<circle r="4.8"/><ellipse rx="9" ry="2.5" transform="rotate(-26)" fill="none"/>`
      }</g>
    </g>
  </g>`
}

// Orthographic terminator. With the illuminated limb on the right,
// the signed horizontal radius of the second half-ellipse is cos α.
function moonFace(frame: OrreryFrame | ReturnType<typeof manualSky>) {
  const { moon, star } = frame
  const a = moon.azimuth * deg,
    e = moon.altitude * deg
  const [x, y, z] = star.axis
  const right = x * Math.cos(a) + z * Math.sin(a)
  const up = -x * Math.sin(a) * Math.sin(e) + y * Math.cos(e) + z * Math.cos(a) * Math.sin(e)
  const angle = -Math.atan2(up, right) / deg
  const k = 2 * moon.phase - 1
  return svg`
    <circle r="22" fill="#11191a" stroke="url(#bronze)" stroke-width="2"/>
    <circle r="18.5" fill="#263130" stroke="#6e7b72" stroke-width=".7"/>
    <path transform=${rotate(angle)} d=${'M0 -18A18 18 0 0 1 0 18A' + Math.abs(k * 18) + ' 18 0 0 ' + (k > 0 ? 1 : 0) + ' 0 -18Z'}
      fill=${frame.eclipse > 0.55 ? '#dd8153' : '#f2ebd9'}/>
  `
}

const compassHint =
  'Drag around the rim to turn north. Shift slows the turn. The scale reads scene azimuth. Dashed marks are below the horizon or hidden.'
export class OrreryCompass extends LitElement {
  static override properties = {
    settings: { attribute: false },
    bearingKey: {}, running: { type: Boolean },
    readTime: { attribute: false },
  }
  static override styles = [...foundation, styles]
  declare settings: Settings
  declare bearingKey: 'sun'|'moonX'|'longitude'|'lunarAzimuth'|'sunBAzimuth'|'sunCAzimuth'
  private get reference() { return this.settings.orreryEnabled ? 'orreryBearing' : (this.bearingKey ?? 'sun') }
  private get bearing() { return this.settings[this.reference] }
  private turn(value:number) {
    if (value!==this.bearing) emit(this,'tune',{[this.reference]:value})
  }
  declare running?: boolean
  declare readTime?: () => number
  private grab?: { id: number; angle: number; bearing: number }
  constructor() {
    super()
    new VisibleMeter(
      this,
      80,
      () => !!this.running && (this.settings.orreryEnabled ? !!this.settings.orreryRate : !!(this.settings.orbitSpeed || this.settings.moonSpeed)),
    )
  }

  private angle(e: PointerEvent) {
    const { left, top, width, height } = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const x = e.clientX - left - width / 2,
      y = e.clientY - top - height / 2
    return Math.hypot(x, y) < width * 0.085 ? undefined : Math.atan2(x, -y) / deg
  }
  private start(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return
    e.preventDefault()
    const el = e.currentTarget as HTMLInputElement
    el.focus({ preventScroll: true })
    const angle = this.angle(e)
    if (angle === undefined) return
    el.setPointerCapture(e.pointerId)
    this.grab = { id: e.pointerId, angle, bearing: this.bearing }
  }
  private move(e: PointerEvent) {
    const grab = this.grab
    if (!grab || grab.id !== e.pointerId) return
    const angle = this.angle(e)
    if (angle === undefined) return
    grab.bearing = wrapDegrees(grab.bearing + wrapDegrees(angle - grab.angle) * (e.shiftKey ? 0.1 : 1))
    grab.angle = angle
    const value = Number(grab.bearing.toFixed(1))
    this.turn(value)
  }
  private release() {
    delete this.grab
  }
  override disconnectedCallback() {
    this.release()
    super.disconnectedCallback()
  }

  protected override render() {
    const s = this.settings
    const seconds = this.readTime?.() ?? 0
    const frame = s.orreryEnabled ? orreryAt(s,seconds) : undefined
    const f = frame ?? manualSky(s,seconds)
    const extra = [
      ...(s.sunBPower ? [{...companionAt(s,'B',frame), label:'Sun B', color:'#ff9e60'}] : []),
      ...(s.sunCPower ? [{...companionAt(s,'C',frame), label:'Sun C', color:'#adcaff'}] : []),
      ...(s.lunarRadius ? [{...greatMoonAt(s,frame), label:'Great moon', color:'#ffcded'}] : []),
    ]
    const hint = frame ? compassHint : 'Drag the rim to turn the selected body. Shift for fine movement.'
    const { star, moon, planet, meridian } = f
    const inactive = (body: typeof star) => !body.radius || body.altitude < -body.radius
    const mode = !s.orreryEnabled
      ? 'Manual'
      : !this.running
        ? 'Paused'
        : !s.orreryRate
          ? 'Held'
          : s.orreryRate < 0
            ? 'Reverse'
            : 'Live'
    const row = (body: typeof star, label: string, percent: number, color: string) =>
      html`<tr style=${'--arm:' + color} ?data-low=${inactive(body)}>
        <th scope="row">${label}</th><td>${signed(body.azimuth)}°</td><td>${signed(body.altitude)}°</td>
        <td>${body.radius ? (percent * 100).toFixed(1) + '%' : 'Off'}</td>
      </tr>`
    return html`
      <div class="meter"><b>${mode}</b><span>Day ${f.day.toFixed(3)}</span>
        <span>${s.hardFloor ? 'Hard floor' : 'Tide ' + signed(f.tide * 100) + ' cm'}</span></div>
      <div class="wheel">
        <svg viewBox="-173 -173 346 346" aria-hidden="true">
          ${plate}
          <g transform=${rotate(frame ? s.orreryBearing : 0)}>
            <path d="M0 -167L-6 -151L0 -154L6 -151Z" fill="#8fe8dc" stroke="#142c28"/>
          </g>
          <g transform=${rotate(meridian)}>
            <path d=${driver} fill="url(#brass)" stroke="#412a17" stroke-width=".9"/>
            <circle r="34" fill="#58381e" stroke="#f8da9a" stroke-width=".65"/>
            <path d=${radial} stroke="#d8a459" stroke-width="3"/>
            <path d="M0 -36L-4 -25H4Z" fill="#fff0c2"/>
          </g>
          ${[0, 90, 180, 270].map(
            (a) => svg`<g transform=${'translate(' + point(52, a) + ') ' + rotate(11.25 - 3 * meridian)}>
            <path d=${pinion} fill="url(#bronze)" stroke="#58331c" stroke-width=".6"/>
            <path d=${pips} stroke="#58331c" stroke-width="2.4"/>
            <circle r="3.2" fill="url(#pin)" stroke="#563624"/>
          </g>`,
          )}
          ${hand(star.azimuth, 122, '#ffcb6a', inactive(star), 'star')}
          ${hand(planet.azimuth, 81, '#75e4cc', inactive(planet), 'planet')}
          ${hand(moon.azimuth, 102, '#ecf0fa', inactive(moon), 'moon')}
          ${extra.map((body,index)=>hand(body.azimuth,49+index*17,body.color,inactive(body),body.label==='Great moon'?'moon':'star'))}
          ${moonFace(f)}
        </svg>
        <input type="range" min="-180" max="180" step=".1" .value=${String(this.bearing)}
          aria-label="Turn sky compass" aria-valuetext=${this.bearing.toFixed(1) + (frame ? '° north bearing' : '° azimuth')}
          data-tip=${hint} aria-description=${hint}
          @input=${(e: Event) => this.turn((e.currentTarget as HTMLInputElement).valueAsNumber)}
          @pointerdown=${this.start} @pointermove=${this.move}
          @lostpointercapture=${this.release} @pointercancel=${this.release}/>
      </div>
      <div class="event">${
        f.hidden > 0
          ? 'Solar eclipse ' + (100 * f.hidden).toFixed(1) + '%'
          : f.eclipse > 0
            ? 'Lunar shadow ≈ ' + Math.round(f.eclipse * 100) + '%'
            : (frame ? 'North ' + signed(s.orreryBearing) + '°' : 'Azimuth ' + signed(this.bearing) + '°')
      }</div>
      <table aria-label="Sky positions">
        <thead><tr><th scope="col">Body</th><th scope="col">Azimuth</th><th scope="col">Altitude</th><th scope="col">Lit face</th></tr></thead>
        <tbody>
          ${row(star, 'Sun', 1 - f.hidden, '#ffcb6a')}
          ${moon.radius ? row(moon,'Moon',moon.phase,'#ecf0fa') : ''}
          ${planet.radius ? row(planet,s.planetType,planet.phase,'#75e4cc') : ''}
          ${extra.map(body=>row(body,body.label,body.daylight,body.color))}
        </tbody>
      </table>
    `
  }
}
customElements.define('orrery-compass', OrreryCompass)

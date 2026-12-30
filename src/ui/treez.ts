import { html, svg, nothing, type PropertyValues } from 'lit'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import type { PineShot, PineView } from '@waterfallsim/studio/graphics/pine-monitor'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { SceneGlass } from '@waterfallsim/studio/ui/scene-glass'
import { matchesRecipe } from '@waterfallsim/studio/ui/preset-picker'
import { pineGroups, pineKeys, pineLooks, pineStatus, type PineLook } from '@waterfallsim/studio/ui/treez-settings'
import styles from './styles/treez.css'

class PineGlass extends SceneGlass {
  static override properties = { angle: { type: Number }, focusOn: { type: String } }
  declare angle: number
  declare focusOn: PineView

  protected override look(): PineShot {
    return {
      pines: 'example',
      size: () => ({ ...this.size, density: Math.min(2, devicePixelRatio) }),
      inspect: () => ({ turn: this.angle * Math.PI / 180, view: this.focusOn }),
      failed: () => { this.failed = true },
    }
  }

  protected override updated(changes: Map<PropertyKey, unknown>) {
    super.updated(changes)
    if (changes.has('angle') || changes.has('focusOn')) this.again()
  }
}
customElements.define('pine-glass', PineGlass)

const views: PineView[] = ['Tree', 'Crown', 'Bark']
const looks = Object.keys(pineLooks) as PineLook[]
type Shape = Pick<Settings, 'pineWidth' | 'pineSkirt' | 'pineBranches' | 'pineSnow' | 'pineDroop'>

/** Small cut-paper silhouettes for the specimen labels and the static launcher. */
function print(s: Shape) {
  const n = Math.round(s.pineBranches / 6) + 3
  const sprays = Array.from({ length: n }, (_, j) => {
    const t = (j + 1) / n, y = 3 + 45 * t * (1 - s.pineSkirt)
    const r = 2 + s.pineWidth * (12 + 3 * Math.sin(j * 5)) * t
    const tip = y + r * (s.pineDroop - 1) * .28
    return svg`<path d="M20 ${y - 6} Q${20 - r * .6} ${y} ${20 - r} ${tip} l${r*.28} 1 -1 1  ${r*.46} -1 0 1 4 -2 6 2 -1 -2 L${20 + r} ${tip} Q${20 + r*.4} ${y - 1} 20 ${y - 6}"/>`
  })
  return svg`<svg aria-hidden="true" viewBox="0 0 40 54" fill="currentColor">
    <path d="M18.5 52 20 2 21.5 52Z"/><g>${sprays}</g>
    ${s.pineSnow ? svg`<g transform="translate(0 -1)" fill="#e3ece0" opacity=".78">${sprays}</g>` : nothing}
  </svg>`
}

// A print behind the real tree. Keep distant trees and slopes fixed when
// the specimen turns. The light area in the middle shows gaps in the crown.
const ridge = (x: number) => 405 - Math.abs(x - 210) * .35 + Math.sin(x * .056) * 6
const ranges = html`<svg aria-hidden="true" class="range" viewBox="0 0 420 520" preserveAspectRatio="none">
  <path fill="#a7b6a6" d="M0 192 49 158 68 166 94 133 138 180 150 175 193 212 224 200 238 204 272 172 334 128 363 157 370 150 420 199V520H0Z"/>
  <path fill="#f5edce" d="m17 180 32-22 19 8 26-33 39 42-28-19-7 5-3-15-24 34 2-8-22-9-10 18 2-10zm232 14 85-66 29 29 7-7 31 31-32-21-4 12-23-24 3 16-14-19-18 26 4-17-23 19 7-12z"/>
  <path fill="#849d91" d="M0 172 28 205 47 199 118 237 149 234 201 270 261 248 287 224 303 230 353 201 378 208 420 172V520H0Z"/>
  <path fill="#628579" d="M0 214 23 230 54 235 97 273 119 270 198 311 278 285 316 260 355 247 420 201V520H0Z"/>
  <path fill="#436d62" d="M0 239Q82 314 224 355L420 260V520H0Z"/>
  <path fill="#294e46" d="M0 340Q135 366 228 410L420 314V520H0Z"/>
  ${[0, 1, 2].map(layer => svg`<g fill=${['#628579','#416c60','#183f37'][layer]}>
    ${Array.from({ length: 108 }, (_, i) => {
      const x = i * 4, y = ridge(x) - (2 - layer) * 50
      const h = 9 + (1 + layer ** 2) * (1 + Math.sin(i * 14.73)) * (3 + Math.abs(x - 210) * .048)
      return svg`<path transform="translate(${x} ${y}) scale(${h * .01})" d="M0 -100 -6 -68 -3 -69 -12 -50 -7 -54 -15 -32 -9 -34 -21 -7 -11 -10 -22 6H21L12 -12 18 -9 8 -36 14 -33 5 -53 9 -50 3 -71 6 -68Z"/>`
    })}
  </g>`)}
  <path fill="#153f36" d="M0 337Q132 372 222 405Q322 366 420 337V520H0Z"/>
  <path fill="#0e302a" d="M0 375Q181 458 420 382V520H0Z"/>
  <path stroke="#27463d" stroke-width="1.6" fill="none" d="M304 90q7 -4 11 1 3 -8 12 -8m-35 22q5 -4 9 0 2 -5 7 -6m33 2q4 -2 8 2 4 -5 8 -5"/>
</svg>`

export class TreezStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false }, watchVideo: { attribute: false }, preview: { type: Boolean },
    turn: { state: true }, view: { state: true },
  }
  declare live?: Settings
  declare watchVideo?: VideoFeed
  declare preview?: boolean
  declare private turn: number
  declare private view: PineView
  private drag: { id: number; x: number; from: number } | undefined

  constructor() {
    super()
    this.turn = 0
    this.view = 'Tree'
  }

  protected override shouldUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('live'), { live } = this
    if (changes.size !== 1 || !previous || !live) return super.shouldUpdate(changes)
    return pineKeys.some(k => previous[k] !== live[k]) || previous.palms !== live.palms || previous.foliage !== live.foliage
  }

  private start(e: PointerEvent) {
    if (e.button !== 0 || !e.isPrimary) return
    const target = e.currentTarget as HTMLElement
    target.setPointerCapture(e.pointerId)
    this.drag = { id: e.pointerId, x: e.clientX, from: this.turn }
  }
  private rotate(e: PointerEvent) {
    if (this.drag?.id !== e.pointerId) return
    this.turn = Math.round(this.drag.from + (e.clientX - this.drag.x) * 360 / (e.currentTarget as HTMLElement).clientWidth)
  }

  protected override render() {
    const s = this.settings, sample = this.live ?? s
    const planted = s.pines > 0 && s.foliage
    return html`<article aria-label=${appTitles.treez}>
      <div class="plate">
        <div class="sun"></div>${ranges}
        <div class="specimen" @pointerdown=${this.start} @pointermove=${this.rotate}
          @lostpointercapture=${() => { this.drag = undefined }}>
          <pine-glass .watchVideo=${this.preview ? undefined : this.watchVideo} .focusOn=${this.view} .angle=${this.turn}
            label="Example pine in daylight. Drag sideways to turn.">
            <div slot="fallback" class="print">${print(sample)}</div>
          </pine-glass>
        </div>
        <header><h2>${appTitles.treez}</h2><span>Evergreen nursery</span></header>
        <div class="camera">
          <button aria-label="Turn left" title="Turn left" @click=${() => { this.turn -= 30 }}>↶</button>
          ${views.map(name => html`<button aria-pressed=${this.view === name}
            @click=${() => { this.view = name }}>${name}</button>`)}
          <button aria-label="Turn right" title="Turn right" @click=${() => { this.turn += 30 }}>↷</button>
        </div>
      </div>
      <div class="workbench">
        <div class="planting">
          <strong aria-live="polite">${pineStatus(sample)}</strong>
          ${!s.foliage ? html`<button @click=${() => this.tune({ foliage: true })}>Enable vegetation</button>`
            : html`<button ?disabled=${!planted && s.palms >= 16} title=${!planted && s.palms >= 16 ? 'Palms occupy all 16 sites' : ''}
                @click=${() => this.tune({ pines: planted ? 0 : Math.min(5, 16 - s.palms) })}>${planted ? 'Clear pines' : 'Plant pines'}</button>`}
        </div>
        <div class="looks" role="group" aria-label="Grove presets">
          ${looks.map(name => html`<button aria-pressed=${matchesRecipe(s, pineLooks[name])}
            @click=${() => this.tune({ ...pineLooks[name] })}>${print(pineLooks[name])}<span>${name}</span></button>`)}
        </div>
        ${Object.entries(pineGroups).map(([name, group]) => html`
          <section aria-label=${name}><h3>${name}</h3>
            <div class="knobs">${Object.entries(group).map(([key, title]) =>
              this.liveLevel(key as typeof pineKeys[number], { name: title, live: this.live, inPlace: true }))}</div>
          </section>`)}
      </div>
    </article>`
  }
}
customElements.define('treez-studio', TreezStudio)

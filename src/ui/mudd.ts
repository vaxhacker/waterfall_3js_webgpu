import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, type PropertyValues, svg } from 'lit'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import { iceShown } from '@waterfallsim/studio/scene/ice-cone'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import type { FaceChoice } from '@waterfallsim/studio/ui/face-picker'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { LastLook } from '@waterfallsim/studio/ui/last-look'
import type { MudGlass, VentPlace } from '@waterfallsim/studio/ui/mud-glass'
import { muddMark } from '@waterfallsim/studio/ui/mudd-letters'
import { boilHeat, bringToBoil, type MuddGroup, muddGroups, muddIdle, muddKeys, muddLooks, onScale } from '@waterfallsim/studio/ui/mudd-settings'
import { matchesRecipe } from '@waterfallsim/studio/ui/preset-picker'
import '@waterfallsim/studio/ui/boil-button'
import '@waterfallsim/studio/ui/maker-mark'
import '@waterfallsim/studio/ui/mud-glass'
import '@waterfallsim/studio/ui/program-bar'
import styles from './styles/mudd.css'

const looks: readonly FaceChoice<string>[] = Object.keys(muddLooks).map((id) => ({ id, label: id }))

/** Three stripes that come in along the picture, loop over the button and run
 * down the side. The straight parts are in the styles. */
const stripes = [['cream', 104.5], ['orange', 95.5], ['rust', 86.5]] as const
const loop = (radius: number) => `M${109 - radius} 160V109A${radius} ${radius} 0 0 1 ${109 + radius} 109A${121 - radius} ${121 - radius} 0 0 0 230 ${230 - radius}H262`
const loops = svg`<svg class="loops" viewBox="0 0 262 160" aria-hidden="true">
  <path class="inside" d=${`${loop(95.5)}V160Z`}/>${stripes.map(([name, radius]) => svg`<path class=${name} d=${loop(radius)}/>`)}</svg>`

/** What is frozen right now, in percent, also what the cold of the scene froze. */
const iceNow = (s: Settings) => Math.round(iceShown(s).freeze)
const degrees = (value: number) => String(Number(value.toFixed(1))).replace('-', '−')
const step = (from: string, to: string) => (from === to ? to : `${from} → ${to}`)

/** Settings of other windows that move the basin too. */
const basinKeys = ['wind', 'gravity', 'tension', 'viscosity', 'fluidity'] as const

/** The window of the boiling mud: a basin of its own that boils as the
 * settings say, a button that brings it to a boil, and every setting of the
 * heat, the vents, the bubbles and the mud. */
export class MuddStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = { live: { attribute: false }, watchVideo: { attribute: false }, scene: { attribute: false }, origin: { attribute: false } }
  declare live?: Settings
  declare watchVideo?: VideoFeed | undefined
  /** Stands for the scene on screen. Another one is another object. */
  declare scene?: object | undefined
  /** That scene as it was loaded. */
  declare origin?: Settings | undefined
  private readonly last = new LastLook()

  protected override willUpdate(changes: PropertyValues<this>) {
    super.willUpdate(changes)
    if (changes.has('settings') || changes.has('scene')) this.last.follow(this.settings, changes.has('scene'))
    // A drag starts from the vents of its scene, and those don't belong in another one.
    if (changes.has('scene')) this.renderRoot.querySelector<MudGlass>('mud-glass')?.drop()
  }
  protected override shouldUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('live'), { live } = this
    if (changes.size !== 1 || !previous || !live) return super.shouldUpdate(changes)
    return iceNow(previous) !== iceNow(live) || [...muddKeys, ...basinKeys].some((key) => previous[key] !== live[key])
  }

  private level(key: Parameter, name?: string) {
    return this.liveLevel(key, { ...(name && { name }), live: this.live, idle: muddIdle(key, this.settings), inPlace: true })
  }
  private group(name: MuddGroup) {
    return html`<section aria-label=${name}><h3>${name}</h3>${Object.entries(muddGroups[name]).map(([key, label]) => this.level(key as Parameter, label))}</section>`
  }
  /** What the bath and the ice are now, and what the button makes of them. */
  private outcome() {
    const s = this.settings, { temperature } = bringToBoil(s), ice = iceNow(this.live ?? s)
    return {
      bath: `${step(degrees(s.temperature), degrees(temperature))} °C`,
      ice: s.freeze ? `${step(String(Math.round(s.freeze)), '0')}%` : `${ice}%`,
      // The scene's own cold air freezes water again, whatever the button does.
      air: !s.freeze && ice > 0,
    }
  }

  protected override render() {
    const s = this.settings, now = this.live ?? s, { bath, ice, air } = this.outcome()
    const matching = looks.find(({ id }) => matchesRecipe(s, muddLooks[id] ?? {}))?.id
    return html`<article aria-label=${appTitles.mudd}>
      <div class="picture">
        <mud-glass .watchVideo=${this.watchVideo} .settings=${s} .live=${this.live}
          @place-vents=${(event: CustomEvent<VentPlace>) => this.editOwn(event.detail)}></mud-glass>
        <header>
          <h2 aria-label=${appTitles.mudd}>${muddMark}</h2>
          <program-bar label="Look" placeholder="Choose a look" .options=${looks} .value=${matching ?? this.last.name}
            .note=${matching || !this.last.name ? undefined : 'edited'} @choose=${(event: CustomEvent<string>) => this.apply(event.detail)}></program-bar>
        </header>
        <span class="hint">Drag a vent</span>
      </div>
      <div class="console">
        ${loops}
        <boil-button data-no-tips description=${`Sets the bath to ${degrees(bringToBoil(s).temperature)} °C and the ice to 0%.`} .heat=${boilHeat(now)}
          .ice=${iceNow(now) / 100} @boil=${() => this.tune(bringToBoil(this.own))}></boil-button>
        <dl class="outcome"><dt>Bath</dt><dd>${bath}</dd><dt>Ice</dt><dd>${ice}${air ? html` <small>from cold air</small>` : ''}</dd></dl>
        <section class="heat" aria-label="Heat" style=${`--boils:${onScale(now.boilingPoint)}%`}>${this.level('temperature')}${this.level('boilingPoint')}</section>
        <div class="groups">${(Object.keys(muddGroups) as MuddGroup[]).map((name) => this.group(name))}</div>
        <maker-mark></maker-mark>
      </div>
    </article>`
  }
  private apply(name: string) {
    const look = muddLooks[name] ?? {}
    this.last.apply(name, look, this.settings, this.origin)
    this.tune({ ...look })
  }
}
customElements.define('mudd-studio', MuddStudio)

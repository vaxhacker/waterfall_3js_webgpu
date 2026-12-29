import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, nothing, svg, type PropertyValues } from 'lit'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import { mossPlacements, type LichenKind, type MossKind } from '@waterfallsim/studio/scene/moss'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { advice } from '@waterfallsim/studio/ui/advice'
import type { Arc, ArcMark } from '@waterfallsim/studio/ui/arc-slider'
import type { Balance } from '@waterfallsim/studio/ui/balance-pad'
import type { FaceChoice } from '@waterfallsim/studio/ui/face-picker'
import { displayValue } from '@waterfallsim/studio/ui/parameter-help'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { LastLook } from '@waterfallsim/studio/ui/last-look'
import { lichenStones, mossStones } from '@waterfallsim/studio/ui/moss-samples'
import { growLichen, growMoss, lichenTones, mossTones, peltGroups, peltIdle, peltKeys, peltLooks, type PeltGroup } from '@waterfallsim/studio/ui/pelt-settings'
import { peltWord } from '@waterfallsim/studio/ui/pelt-word'
import { matchesRecipe } from '@waterfallsim/studio/ui/preset-picker'
import '@waterfallsim/studio/ui/arc-slider'
import '@waterfallsim/studio/ui/balance-crust'
import '@waterfallsim/studio/ui/balance-pad'
import '@waterfallsim/studio/ui/maker-mark'
import '@waterfallsim/studio/ui/moss-glass'
import '@waterfallsim/studio/ui/program-bar'
import '@waterfallsim/studio/ui/stone-picker'
import styles from './styles/pelt.css'

const looks: readonly FaceChoice[] = Object.keys(peltLooks).map(id => ({ id, label: id }))
const mossArc: Arc = { from: -48, to: -132 }, lichenArc: Arc = { from: 48, to: 132 }, spreadArc: Arc = { from: 222, to: 138 }
const marks: readonly ArcMark[] = [{ at: 0, label: '0%' }, { at: .25 }, { at: .5 }, { at: .75 }, { at: 1, label: '100%' }]
/** Fine lines around the picture, like the rings of an old colony. */
const rings = svg`<svg class="rings" viewBox="-100 -100 200 200" aria-hidden="true">${Array.from({ length: 24 }, (_, i) =>
  svg`<circle r=${(120 + i * 3.4 + i * i * .19).toFixed(1)} stroke-opacity=${(.085 - i * .003).toFixed(3)}/>`)}</svg>`
/** Moss cover runs to 2, and the diamond takes shares. */
const amount = (key: 'mossCover' | 'lichen') => ({ key, max: controls[key][2], step: controls[key][3] })
const cover = { left: amount('mossCover'), right: amount('lichen') }

/** The window for moss and lichen: a round live picture of one stone, the
 * kinds as pictures around it, and one diamond for how much of each. */
export class PeltStudio extends InstrumentPanel {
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
  }
  protected override shouldUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('live'), { live } = this
    if (changes.size !== 1 || !previous || !live) return super.shouldUpdate(changes)
    return peltKeys.some(key => previous[key] !== live[key])
  }
  /** A slider at rest says what it is for as well as why it rests. */
  private level(key: Parameter) {
    const why = peltIdle(key, this.settings)
    return this.liveLevel(key, { live: this.live, inPlace: true, idle: why && `${advice[key]} ${why}` })
  }
  private group(name: PeltGroup, heading: unknown = nothing) {
    return html`<section aria-label=${name} data-group=${name}>${heading}${peltGroups[name].map(key => this.level(key))}</section>`
  }
  private kind(key: 'mossKind' | 'lichenKind', name: string) {
    const moss = key === 'mossKind', s = this.settings
    return html`<p class="kind" data-group=${moss ? 'Moss' : 'Lichen'}><span>${name}</span>${this.pin(key, name)}</p>
      <stone-picker data-group=${moss ? 'Moss' : 'Lichen'} data-setting=${key} side=${moss ? 'left' : 'right'} .label=${name} .hint=${advice[key]}
        .options=${moss ? mossStones : lichenStones} .arc=${moss ? mossArc : lichenArc} .value=${s[key]}
        @choose=${({ detail }: CustomEvent<string>) => this.tune(moss ? growMoss(s, detail as MossKind) : growLichen(s, detail as LichenKind))}></stone-picker>`
  }
  private readonly balance = ({ detail: { left, right } }: CustomEvent<Balance>) => {
    const s = this.settings
    const mossCover = left * cover.left.max, lichen = right * cover.right.max
    if (mossCover !== s.mossCover || lichen !== s.lichen) this.tune({
      ...(mossCover !== s.mossCover ? { mossCover } : {}),
      ...(lichen !== s.lichen ? { lichen } : {}),
    })
  }
  private apply(name: string) {
    const look = peltLooks[name] ?? {}
    this.last.apply(name, look, this.settings, this.origin)
    this.tune({ ...look })
  }

  protected override render() {
    const s = this.settings, matching = looks.find(({ id }) => matchesRecipe(s, peltLooks[id] ?? {}))?.id
    const spread = displayValue('mossSpread', s.mossSpread)
    return html`<article aria-label=${appTitles.pelt}>
      ${rings}
      <h2>${peltWord}</h2>
      <program-bar label="Look" placeholder="Choose a look" .options=${looks} .value=${matching ?? this.last.name}
        .note=${matching || !this.last.name ? undefined : 'edited'} @choose=${(event: CustomEvent<string>) => this.apply(event.detail)}></program-bar>
      <div class="stage">
        <moss-glass .watchVideo=${this.watchVideo}></moss-glass>
        <arc-slider bare tabindex="-1" param="mossSpread" .scene=${this.sliderVisit} max="100" ticks="20"
          .arc=${spreadArc} .marks=${marks} .value=${s.mossSpread} .hint=${advice.mossSpread} .text=${spread}
          ?disabled=${!!peltIdle('mossSpread', s)} @arc-input=${(event: CustomEvent<number>) => this.tune({ mossSpread: event.detail })}></arc-slider>
        <div class="spread">${this.level('mossSpread')}</div>
        ${this.kind('mossKind', 'Kind of moss')}
        ${this.kind('lichenKind', 'Kind of lichen')}
      </div>
      <div class="panel">
        <div class="amount" data-group="Moss">${this.level('mossCover')}</div>
        ${this.group('Moss')}
        <div class="balance">
          <balance-pad .scene=${this.sliderVisit} .fields=${cover}
            .left=${s.mossCover / cover.left.max} .right=${s.lichen / cover.right.max}
            hint="Moss to the left, lichen to the right, both at the top" @balance=${this.balance}>
            <balance-crust .left=${mossTones[s.mossKind]} .right=${lichenTones[s.lichenKind]}></balance-crust>
          </balance-pad>
          <span aria-hidden="true">Bare stone</span>
        </div>
        <div class="amount" data-group="Lichen">${this.level('lichen')}</div>
        ${this.group('Lichen')}
        ${this.group('Place', this.select('Place', 'mossPlacement', mossPlacements))}
        <maker-mark></maker-mark>
      </div>
    </article>`
  }
}
customElements.define('pelt-studio', PeltStudio)

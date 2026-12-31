import { html, LitElement, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import type { CollisionRegion } from '@waterfallsim/sdk/audio/eq-collision'
import type { EQScope } from '@waterfallsim/sdk/audio/eq/bands'
import { indexedSelect } from '@waterfallsim/sdk/controls/select'
import { compareEQ } from '@waterfallsim/studio/scene/eq-compare'
import { emit } from '@waterfallsim/studio/ui/events'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import field from './styles/desk-field.css'
import styles from './styles/channel-compare.css'

/** A channel that can be compared with another one. */
export interface ComparePeer<T extends string = string> { id: T; name: string }
type Session = { mine: EQScope; theirs: EQScope; read: ReturnType<typeof compareEQ>; at: number }

/** Pick another channel to compare with this one. While both play, it reports
 * where they fight for the same range. Match offers the dials that give this
 * channel the tone of the other. It listens only while the panel around it is
 * in view, and does nothing to the sound by itself.
 *
 * `peers` are the channels to pick from and `own` is the one being edited,
 * which is left out. `scope` is the live equalizer of this channel and
 * `scopeOf` finds the one of a peer. A new `own` or `scene` ends a comparison.
 * `paused` holds what is there, `disabled` greys out Match. `rate` (in Hz) and
 * `engine` go to the fit. The look comes from the --desk-*, --ui-* and --aqua
 * colors around it, and --field-width for the menu.
 *
 * @fires clash-change with the ranges in both channels, none at the end
 * @fires match-tone with equalizer settings, named as for the Master channel */
export class ChannelCompare<T extends string = string> extends LitElement {
  static override properties: PropertyDeclarations = {
    peers: { attribute: false }, own: {}, scene: { attribute: false }, scope: { attribute: false }, scopeOf: { attribute: false },
    rate: { type: Number }, engine: { type: Number }, paused: { type: Boolean }, disabled: { type: Boolean },
    peer: { state: true }, ready: { state: true },
  }
  static override styles = [field, styles]
  declare peers?: readonly ComparePeer<T>[] | undefined
  declare own?: T
  declare scene?: object | undefined
  declare scope?: EQScope | undefined
  declare scopeOf?: (id: T) => EQScope | undefined
  declare rate: number
  declare engine: number
  declare paused?: boolean
  declare disabled?: boolean
  declare private peer: T | undefined
  /** Both channels have played long enough to know their balance. */
  declare private ready: boolean
  private session: Session | undefined

  constructor() {
    super()
    this.rate = 48000
    this.engine = 0
    this.ready = false
    // 80 ms is as often as the picture needs it. The clash is drawn elsewhere
    // on the panel, so follow the panel into and out of view, not this row.
    new VisibleMeter(this, 80, () => !!this.peer, this.listen, this.end, undefined, () => {
      const root = this.getRootNode()
      return root instanceof ShadowRoot ? root.host as HTMLElement : this
    })
  }
  override disconnectedCallback() {
    this.end()
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues) {
    // A return can leave the desk while it is compared, and another one take its place.
    const gone = !!this.peer && !this.others.some(({ id }) => id === this.peer)
    if (!this.hasUpdated || !(gone || changed.has('own') || changed.has('scene'))) return
    this.peer = undefined
    this.end()
  }

  private readonly end = () => {
    if (!this.session) return
    this.session.read.close()
    this.session = undefined
    this.ready = false
    emit<readonly CollisionRegion[]>(this, 'clash-change', [])
  }
  private readonly listen = () => {
    // A channel can leave the desk while it is being compared.
    const listed = this.peers?.some(({ id }) => id === this.peer)
    const mine = this.scope, theirs = listed ? this.scopeOf?.(this.peer!) : undefined
    if (this.session && (this.session.mine !== mine || this.session.theirs !== theirs)) this.end()
    if (!mine || !theirs) return
    const now = performance.now()
    if (this.paused) {
      // The picture and the balance so far stay. This time does not count.
      if (this.session) this.session.at = now
      return
    }
    this.session ??= { mine, theirs, read: compareEQ(mine, theirs), at: now }
    const { read, at } = this.session
    this.session.at = now
    emit<readonly CollisionRegion[]>(this, 'clash-change', read.read((now - at) / 1000))
    this.ready = read.ready
  }
  private match() {
    this.listen()
    if (!this.ready || this.disabled) return
    const tuning = this.session?.read.match(this.rate, this.engine)
    if (tuning) emit(this, 'match-tone', tuning)
  }

  /** Everyone but the channel itself. */
  private get others() { return this.peers?.filter(({ id }) => id !== this.own) ?? [] }
  protected override updated() { this.toggleAttribute('hidden', !this.others.length) }
  protected override render() {
    const peers = this.others
    if (!peers.length) return nothing
    return html`<label>Compare
        ${indexedSelect({ label: 'Compare with a channel', hint: 'Red shows where both channels fight for the same range.' },
          ['Off', ...peers.map(({ name }) => name)], peers.findIndex(({ id }) => id === this.peer) + 1, i => {
            this.end()
            this.peer = peers[i - 1]?.id
          })}
      </label>
      ${this.peer ? html`<button type="button" ?disabled=${!this.ready || this.disabled}
        aria-description="Replace this EQ with one that gives the channel the tone of the other one."
        @click=${this.match}>Match</button>` : nothing}`
  }
}
customElements.define('channel-compare', ChannelCompare)

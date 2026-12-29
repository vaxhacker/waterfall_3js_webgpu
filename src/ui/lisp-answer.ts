import { html, LitElement, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import type { MeterReader } from '@waterfallsim/studio/scene/mixer'
import { once } from '@waterfallsim/studio/scene/once'
import { colorOf, type SceneColor } from '@waterfallsim/studio/scene/scene-colors'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import '@waterfallsim/studio/ui/color-plane'
import type { ColorPoint } from '@waterfallsim/studio/ui/color-plane'
import type { Line } from '@waterfallsim/studio/ui/command-log'
import type { SceneVisit } from '@waterfallsim/studio/ui/encascada/scene-visit'
import { emit } from '@waterfallsim/studio/ui/events'
import type { Field } from '@waterfallsim/studio/ui/fields'
import '@waterfallsim/studio/ui/lfo-wave'
import '@waterfallsim/studio/ui/lisp-panel'
import type { LispPanel } from '@waterfallsim/studio/ui/lisp-panel'
import type { StudioHost } from '@waterfallsim/studio/ui/lisp-studio'
import { lispName, reading, settingCall } from '@waterfallsim/studio/ui/lisp-names'
import type { Shown } from '@waterfallsim/studio/ui/lisp-shown'
import { lfoParts, movedByLfo, wordingOf } from '@waterfallsim/studio/ui/lisp-things'
import '@waterfallsim/studio/ui/mix-strip'
import { SettingFeed } from '@waterfallsim/studio/ui/setting-feed'
import { moved } from '@waterfallsim/studio/ui/setting-row'
import '@waterfallsim/studio/ui/setting-row'
import styles from './styles/lisp-answer.css'
import '@waterfallsim/studio/ui/thumbnail'

interface Surroundings {
  visit: object | undefined
  sceneName: string | undefined
  running: boolean
  readTime: (() => number) | undefined
  /** Set while there is sound. */
  meters: MeterReader | undefined
  sampleRate: number | undefined
}
/** The scene that all answers show, and the clock and the meters that some of
 * them read by themselves. */
export class AnswerFeed extends SettingFeed implements Surroundings {
  visit: object | undefined
  hostApp: StudioHost | undefined
  readonly panels = new Map<number, LispPanel>()
  sceneName: string | undefined
  running = false
  readTime: (() => number) | undefined
  meters: MeterReader | undefined
  sampleRate: number | undefined

  override publish(next: Partial<Pick<SettingFeed, 'settings' | 'base' | 'pins'> & Surroundings>) {
    super.publish(next)
  }
}
type Subject<Kind extends Shown['kind']> = Extract<Shown, { kind: Kind }>

/** Answers this close to what can be seen are ready before they come into view. */
const margin = '240px'
const sight = once(() => new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) (target as LispAnswer).look(isIntersecting)
  // Inside a scrolled area only the second margin reaches past its edge.
}, { rootMargin: margin, scrollMargin: margin } as IntersectionObserverInit))
/** How tall an answer is with its controls. A window that opens again finds the
 * same answers, and they keep their places while they are away. */
const heights = new WeakMap<Line, number>()
const sizes = once(() => new ResizeObserver((entries) => {
  for (const { target, borderBoxSize: [box] } of entries) (target as LispAnswer).measured(box?.blockSize ?? 0)
}))

/** Lines of an answer as what they are about: the app's own controls for it.
 * They follow the scene while they are near what can be seen. Further away
 * there is only the text, which is always there to be copied and read aloud.
 *
 * @fires everything the controls do: tune, map-lfo, route-amount, pin-setting, hold-setting
 * @fires visit-scene the scene whose picture was pressed
 * @fires pick-line the call that makes it as it is now, for the prompt
 */
export class LispAnswer extends LitElement {
  static override styles = styles
  static override properties: PropertyDeclarations = {
    lines: { attribute: false }, feed: { attribute: false }, fresh: { type: Boolean }, awake: { state: true },
  }
  declare lines: readonly Line[]
  declare feed: AnswerFeed
  /** It was just given, so it is in view and need not wait to be seen. */
  declare fresh: boolean
  private declare awake: boolean
  private near = false
  private leave: (() => void) | undefined
  /** What the controls were drawn with last. */
  private drawn: Pick<AnswerFeed, 'settings' | 'base' | 'visit' | 'pins' | 'running' | 'meters'> | undefined

  constructor() {
    super()
    this.lines = []
    this.fresh = this.awake = false
  }
  override connectedCallback() {
    super.connectedCallback()
    sight().observe(this)
    this.addEventListener('focusout', this.rest)
  }
  override disconnectedCallback() {
    sight().unobserve(this)
    this.removeEventListener('focusout', this.rest)
    this.near = false
    this.sleep()
    super.disconnectedCallback()
  }
  /** For the observer: whether it can be seen, or soon. */
  look(near: boolean) {
    this.near = near
    if (near) this.wake()
    else this.rest()
  }
  /** For the observer: the height while it is awake. */
  measured(height: number) {
    const [first] = this.lines
    if (!height || !this.awake || !first) return
    const before = heights.get(first) ?? height
    heights.set(first, height)
    // The LFO switches open below their slider, and may be out of sight there.
    if (height > before && this.matches(':focus-within')) this.scrollIntoView({ block: 'nearest' })
  }
  private wake() {
    if (this.leave) return
    this.leave = this.feed.read(this.follow)
    sizes().observe(this)
    this.awake = true
  }
  private sleep() {
    this.leave?.()
    this.leave = undefined
    sizes().unobserve(this)
    this.awake = false
  }
  /** A control that someone is using stays, wherever they scroll. */
  private readonly rest = () => {
    // Focus that moves on inside here is not gone.
    setTimeout(() => { if (!this.near && !this.matches(':focus-within')) this.sleep() })
  }
  /** The scene moves on with every picture, and most of it is not in here. */
  private readonly follow = () => {
    const { drawn, feed } = this, before = drawn?.settings, now = feed.settings
    const oldBase = drawn?.base, base = feed.base
    if (!before || !now || drawn.visit !== feed.visit || drawn.pins !== feed.pins || drawn.running !== feed.running || drawn.meters !== feed.meters ||
      this.lines.some(({ shown }) => shown && (differs(shown, before, now) ||
        (oldBase && base && oldBase !== base && differs(shown, oldBase, base))))) this.requestUpdate()
  }

  /** The text is outside the controls, so that it is a part of the page around
   * them. At first it is what the answer said. Someone who copies it gets what
   * the scene is by then, and nobody needs to hear that again. */
  say(scene?: Settings) {
    const texts = this.lines.map((line) => (scene && words(line, scene)) ?? [line.text, line.note].filter(Boolean).join(', '))
    if (scene) this.setAttribute('aria-live', 'off')
    if (this.childElementCount !== texts.length) this.replaceChildren(...texts.map(() => document.createElement('p')))
    texts.forEach((text, i) => {
      const line = this.children[i]
      if (line && line.textContent !== text) line.textContent = text
    })
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (!changed.has('lines')) return
    this.say()
    if (!this.hasUpdated && this.fresh) this.wake()
  }

  private name(text: string, call: () => string) {
    return html`<button type="button" class="name" @click=${() => emit(this, 'pick-line', call())}>${text}</button>`
  }
  /** What a call at the prompt starts from: the values without what moves them. */
  private get base() {
    return this.feed.base ?? this.feed.settings!
  }
  private setting(field: Field, scene: Settings, name = lispName(field), call = () => settingCall(field, this.base[field]), color?: SceneColor) {
    return html`${this.name(name, call)}<div class="control">${color ? this.swatch(color, scene) : nothing}
      <setting-row inline .field=${field} .editVisit=${this.feed.visit} .settings=${scene} .pins=${this.feed.pins}></setting-row></div>`
  }
  private swatch(color: SceneColor, scene: Settings) {
    return html`<color-plane folded .subject=${color.name} .hue=${scene[color.hue]} .saturation=${scene[color.saturation]} .lightness=${scene[color.lightness]}
      @edit-color=${(e: CustomEvent<ColorPoint>) => emit(this, 'tune', color.edit(this.base, e.detail))}></color-plane>`
  }
  private lfo(shown: Subject<'lfo'>, scene: Settings) {
    const { id } = shown, { feed } = this
    const own = wordingOf(shown), synced = scene[`sync${id}`]
    const part = (field: Field, word: string) => this.setting(field, scene, word, () => own?.call(this.base, word) ?? '')
    return html`${this.name(own?.name ?? id, () => own?.call(this.base) ?? '')}<div class="control">
        <lfo-wave .channel=${id} .settings=${scene} .readTime=${feed.readTime} .running=${feed.running}></lfo-wave>
        <span class="note">moves ${movedByLfo(id, scene)}</span></div>
      ${synced ? part(`division${id}`, ':division') : part(`rate${id}`, ':rate')}${part(`depth${id}`, ':depth')}`
  }
  private strip(shown: Subject<'channel'>, scene: Settings) {
    const { feed } = this, own = wordingOf(shown)
    return html`${this.name(own?.name ?? shown.id, () => own?.call(this.base) ?? '')}<div class="strip">
      <mix-strip horizontal role="group" aria-label=${own?.name ?? shown.id} .track=${shown.id} .settings=${scene} .base=${this.base} .scene=${feed.visit ?? feed.sceneName}
        .reader=${feed.meters} .sampleRate=${feed.sampleRate} .playback=${!!feed.meters} .paused=${!feed.running}></mix-strip></div>`
  }
  private scene({ index }: Subject<'scene'>, { text, note, fill = '' }: Line) {
    return html`<div class="scene">
      <button type="button" class="picture" aria-label=${`Open ${text}`} aria-description=${note ?? nothing} data-tip=${note ?? nothing}
        @click=${() => emit<SceneVisit>(this, 'visit-scene', { index })}><scene-thumb .index=${index}></scene-thumb></button>
      ${this.name(text, () => fill)}</div>`
  }
  private draw(line: Line, scene: Settings, colors: Set<SceneColor>) {
    const { shown } = line
    switch (shown?.kind) {
      case 'setting': {
        // The parts of a color share one swatch.
        const color = colorOf(shown.field), first = color && !colors.has(color)
        if (color) colors.add(color)
        return this.setting(shown.field, scene, undefined, undefined, first ? color : undefined)
      }
      case 'lfo': return this.lfo(shown, scene)
      case 'channel': return this.strip(shown, scene)
      case 'panel': return html`<lisp-panel .feed=${this.feed} .view=${shown}></lisp-panel>`
      case 'scene': return this.scene(shown, line)
      default: return nothing
    }
  }
  protected override render() {
    const { settings, pins, running, meters } = this.feed, scene = this.awake ? settings : undefined
    this.drawn = { settings: scene, base: this.feed.base, visit: this.feed.visit, pins, running, meters }
    const colors = new Set<SceneColor>(), [first] = this.lines
    // The log around it would read every number aloud that moves.
    return html`<slot></slot>${scene ? html`<div class="answer" aria-live="off">${this.lines.map((line) => this.draw(line, scene, colors))}</div>`
      : html`<div style=${`height:${(first && heights.get(first)) ?? this.lines.length * 30}px`}></div>`}`
  }
}
customElements.define('lisp-answer', LispAnswer)

function differs(shown: Shown, before: Settings, now: Settings) {
  switch (shown.kind) {
    case 'setting': {
      const color = colorOf(shown.field)
      return (color ? [shown.field, color.hue, color.saturation, color.lightness] : [shown.field]).some((key) => moved(before, now, key))
    }
    // The strip looks for itself which of its own changed.
    case 'channel': return before !== now
    case 'lfo': return (['routes', 'routeAmounts', 'routeRanges', 'lfoClock', 'tempo'] as const).some((key) => before[key] !== now[key]) ||
      lfoParts.some((part) => before[`${part}${shown.id}`] !== now[`${part}${shown.id}`])
    case 'scene': return false
  }
}
/** What a control shows now, as text. The name of a scene stays. */
function words({ shown }: Line, scene: Settings) {
  if (shown?.kind === 'setting') return reading(shown.field, scene[shown.field])
  return shown && wordingOf(shown)?.call(scene)
}

import { html, LitElement, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { opens, type EditHistory } from '@waterfallsim/studio/scene/edit-history'
import { settingLabel } from '@waterfallsim/studio/ui/catalog'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { GrowingList } from '@waterfallsim/studio/ui/growing-list'
import '@waterfallsim/studio/ui/setting-jump'
import { pathFor } from '@waterfallsim/studio/ui/paths'
import { settingPlace } from '@waterfallsim/studio/ui/setting-place'
import { amount, describeInput, sceneName, stepTime, stepWords } from '@waterfallsim/studio/ui/step-words'
import styles from './styles/step-details.css'

/** Everything known about one step: when, where and how it was made, and each
 * setting it changed.
 *
 * @fires history-go the step to stand on
 * @fires history-morph the step to blend into
 * @fires the open events of setting-jump
 */
export class StepDetails extends LitElement {
  static override properties: PropertyDeclarations = {
    entry: { attribute: false },
    history: { attribute: false }, step: { attribute: false }, revision: { attribute: false }, past: { type: Boolean },
  }
  static override styles = [...foundation, styles]
  declare history: EditHistory
  /** An editor can supply its own heading and facts instead of a scene. */
  declare entry?: { name: string; facts: readonly [string, string][] }
  /** 0 is the start of the session. */
  declare step: number
  /** The history is one object. This tells when it has something new. */
  declare revision: number
  /** An earlier session: the scene on screen is none of its steps. */
  declare past: boolean
  private readonly growing = new GrowingList(this, 40)

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('step')) this.growing.reset()
  }
  private facts(rows: readonly [string, string][], short = false) {
    return html`<dl ?data-short=${short}>${rows.filter(([, value]) => value).map(([name, value]) => html`<div><dt>${name}</dt><dd>${value}</dd></div>`)}</dl>`
  }
  protected override render() {
    if (this.entry) return html`<header><h3>${this.entry.name}</h3></header>${this.facts(this.entry.facts, true)}`
    const { history } = this
    const step = history.step(this.step)
    const words = step && stepWords(step)
    const { visit, origin } = step ?? { visit: history.root, origin: {} }
    const from = history.children().get(this.step)?.length ?? 0
    const facts: [string, string][] = [
      ['Time', stepTime(step?.at ?? history.began)],
      ['Made in', origin.place ?? ''],
      ['Control', origin.control ?? ''],
      ['By', describeInput(origin)],
      ['Scene', sceneName(visit)],
      ['Step', step ? `${step.id}, made from ${step.parent || 'the start'}` : 'The start'],
      ['Versions from here', from > 1 ? String(from) : ''],
    ]
    const changes = [...(words?.changes ?? [])]
    const here = !this.past && this.step === history.line.at
    const go = (type: 'history-go' | 'history-morph', label: string) => html`<button type="button" aria-disabled=${here}
      @click=${() => !here && emit(this, type, this.step)}>${label}</button>`
    return html`<header><div><h3>${words?.name ?? sceneName(visit)}</h3>
      <p>${words?.effect ?? 'Session began'}</p></div>${go('history-go', 'Go to')}${go('history-morph', 'Morph to')}</header>
      ${this.facts(facts)}
      ${step && !opens(step) ? html`<h4>${amount(changes.length + (words?.structure.length ?? 0), 'change')}</h4>
        <ul>${this.growing.visible(changes).map(([key, { was, now, rewired }]) => html`<li>
          <span>${settingLabel(key)}<small>${pathFor(key)}</small></span>
          <span>${was === now ? 'Automation' : html`<s>${was}</s> → <b>${now}</b>${rewired ? ' and automation' : nothing}`}</span>
          ${settingPlace(key).window === 'explorer' ? nothing : html`<setting-jump look="compact" .field=${key}></setting-jump>`}<setting-jump look="compact" explorer .field=${key}></setting-jump></li>`)}
          ${words?.structure.map((name) => html`<li><span>${name.charAt(0).toUpperCase() + name.slice(1)}</span><span>Changed</span></li>`)}
        </ul>${this.growing.tail()}` : nothing}`
  }
}
customElements.define('step-details', StepDetails)

import { html, LitElement, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { opens, type EditHistory } from '../sim/edit-history'
import { settingLabel } from './catalog'
import { foundation } from './foundation'
import { GrowingList } from './growing-list'
import { pathFor } from './paths'
import { clockTime } from './step-list'
import { amount, describeInput, sceneName, stepWords } from './step-words'
import styles from './styles/step-details.css'

/** Everything known about one step: when, where and how it was made, and each
 * setting it changed. */
export class StepDetails extends LitElement {
  static override properties: PropertyDeclarations = {
    history: { attribute: false }, step: { attribute: false }, revision: { attribute: false },
  }
  static override styles = [...foundation, styles]
  declare history: EditHistory
  /** 0 is the start of the session. */
  declare step: number
  /** The history is one object. This tells when it has something new. */
  declare revision: number
  private readonly growing = new GrowingList(this, 40)

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('step')) this.growing.reset()
  }
  protected override render() {
    const { history } = this
    const step = history.step(this.step)
    const words = step && stepWords(step)
    const { visit, origin } = step ?? { visit: history.root, origin: {} }
    const from = history.children().get(this.step)?.length ?? 0
    const facts: [string, string][] = [
      ['Time', clockTime(step?.at ?? history.began, true)],
      ['Made in', origin.place ?? ''],
      ['Control', origin.control ?? ''],
      ['By', describeInput(origin)],
      ['Scene', sceneName(visit)],
      ['Step', step ? `${step.id}, made from ${step.parent || 'the start'}` : 'The start'],
      ['Versions from here', from > 1 ? String(from) : ''],
    ]
    const changes = [...(words?.changes ?? [])]
    return html`<h3>${words?.name ?? sceneName(visit)}</h3>
      <p>${words?.effect ?? 'Session began'}</p>
      <dl>${facts.filter(([, value]) => value).map(([name, value]) => html`<dt>${name}</dt><dd>${value}</dd>`)}</dl>
      ${step && !opens(step) ? html`<h4>${amount(changes.length + (words?.structure.length ?? 0), 'change')}</h4>
        <ul>${this.growing.visible(changes).map(([key, { was, now, rewired }]) => html`<li>
          <span>${settingLabel(key)}<small>${pathFor(key)}</small></span>
          <span>${was === now ? 'Automation' : html`<s>${was}</s> → <b>${now}</b>${rewired ? ' and automation' : nothing}`}</span></li>`)}
          ${words?.structure.map((name) => html`<li><span>${name.charAt(0).toUpperCase() + name.slice(1)}</span><span>Changed</span></li>`)}
        </ul>${this.growing.tail()}` : nothing}`
  }
}
customElements.define('step-details', StepDetails)

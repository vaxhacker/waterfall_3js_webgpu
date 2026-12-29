import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { html } from 'lit'
import type { Parameter } from '@waterfallsim/studio/scene/settings'
import '@waterfallsim/studio/ui/foam-letters'
import '@waterfallsim/studio/ui/foam-raft'
import { foamGroups, foamIdle } from '@waterfallsim/studio/ui/foam-settings'
import { LivePanel } from '@waterfallsim/studio/ui/live-panel'
import '@waterfallsim/studio/ui/maker-mark'
import '@waterfallsim/studio/ui/preset-picker'
import styles from './styles/foam-studio.css'

/** Foam: the front of a soap box over every setting of the bubbles on the
 * pool. The front stays in sight while the settings scroll. */
export class FoamStudio extends LivePanel {
  static override properties = { ...super.properties, preview: { type: Boolean, reflect: true } }
  static override styles = [...super.styles, styles]
  declare preview?: boolean

  protected override idleReason(key: Parameter) { return foamIdle(this.shown, key) }

  protected override render() {
    const { settings, live, running, readTime, preview } = this
    return html`<article aria-label=${appTitles.foam} ?inert=${preview}>
      <header>
        <foam-raft .settings=${settings} .live=${live} .running=${running} .readTime=${readTime} .preview=${!!preview}>
          <foam-letters></foam-letters></foam-raft>
        <maker-mark></maker-mark>
      </header>
      ${preview ? '' : html`<div class="page">
        <preset-picker instant compact subject=${appTitles.foam} .bank=${appBanks.foam} .settings=${settings}
          hint="Sets the bubbles on the pool. The amount of foam and the falls stay as they are."></preset-picker>
        ${foamGroups.map(({ title, keys }) => html`<section aria-label=${title}><h3>${title}</h3>
          <div class="fields">${keys.map(key => this.field(key))}</div></section>`)}
      </div>`}
    </article>`
  }
}
customElements.define('foam-studio', FoamStudio)

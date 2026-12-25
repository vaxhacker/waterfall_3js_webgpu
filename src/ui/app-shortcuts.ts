import { html, LitElement } from 'lit'
import { appIcon } from './app-activity'
import { appDirectory, families, familyOf, type AppId } from './app-directory'
import { emit } from './events'
import { foundation } from './foundation'
import styles from './styles/app-shortcuts.css'

/** The starred apps in one place. A click asks for `open-app`, and the
 * pointer over a name asks for `peek-app`. What stands inside the element
 * goes to the right end of the first line, and the names flow around it. */
export class AppShortcuts extends LitElement {
  static override properties = { apps: { attribute: false } }
  static override styles = [...foundation, styles]
  declare apps?: ReadonlySet<AppId>

  protected override render() {
    const apps = [...this.apps ?? []]
    return html`<h3 id="title">Your favorites</h3>
      <div class="names"><slot></slot>${apps.length ? html`<div role="group" aria-labelledby="title">${apps.map((id) => html`<button type="button"
          style=${`--family:${families[familyOf(id)]}`} aria-label=${'Open ' + appDirectory[id].title}
          @pointerenter=${(event: PointerEvent) => { if (event.pointerType !== 'touch') emit(this, 'peek-app', id) }}
          @click=${() => emit(this, 'open-app', id)}>${appIcon(id, 16)}${appDirectory[id].title}</button>`)}</div>`
        : html`<p>Click the star beside an app to keep it here.</p>`}</div>`
  }
}
customElements.define('app-shortcuts', AppShortcuts)

import { html, LitElement } from 'lit'
import releases from '../releases.json' with { type: 'json' }
import styles from './styles/release-notes.css'

class ReleaseNotes extends LitElement {
  static override styles = styles

  protected override render() {
    return releases.map(({ title, version, changes }) => html`
      <article>
        <small>v${version}</small>
        <h3>${title}</h3>
        <ul>${changes.map(item => html`<li>${item}</li>`)}</ul>
      </article>
    `)
  }
}
customElements.define('release-notes', ReleaseNotes)

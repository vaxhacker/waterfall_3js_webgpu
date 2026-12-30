import { LitElement, html } from 'lit'
import { brand } from '@waterfallsim/studio/app/brand'
import { logo } from '@waterfallsim/studio/ui/icons'
import '@waterfallsim/studio/ui/company-seal'
import '@waterfallsim/studio/ui/analytics-choice'
import lockup from './styles/brand.css'
import credits from './styles/credits.css'

export class BrandLockup extends LitElement {
  static override styles = lockup

  protected override render() {
    return html`<strong role="img" aria-label=${brand.name}>${logo}${brand.wordmark}</strong>
      <small>${brand.byline}</small>`
  }
}
customElements.define('brand-lockup', BrandLockup)

const staff = [
  ['Gillison G. Gullmeffer McGeffesque II, Esq.', 'Lead Feature Researcher'],
  ['Nuknuk X. Lollersons', 'Project Manager'],
  ['Dr. Dreppy Drepson McFitlytwijkldee', 'Chief of Applied Plunkology'],
  ['Her Serene Highness Princess Fenella of Upper Spill', 'Keeper of the Second Rainbow'],
  ['Basil Q. Bafflegrommet, Esq.', 'Counsel for Both Banks'],
  ['Professor Bernadette Bellowsby III', 'Chair of Experimental Reverb'],
  ['Admiral Pip K. Puddlington (Ret.)', 'Director of Shallow Water Navigation'],
  ['The Right Honourable Mavis von Drizzle', 'Inspector of Cloud Interiors'],
  ['Sir Wilbur Wickett-Wobble', 'Senior Stone Skipper, Left-Hand Division'],
  ['Countess Minna de la Mist', 'Night Supervisor, Condensation'],
  ['Dr. Purrcival P. Biscuit', 'Feline Safety Officer'],
] as const

// A standalone download can be renamed or moved without the two text files.
// Create each document once per page, when Credits first opens.
const licenseLinks = new Map<string, string>()
function licenseLink(file: string) {
  if (!licenseLinks.size) {
    const embedded = document.getElementById('cascade-licenses')?.textContent
    if (!embedded) return './' + file
    const texts: Record<string, string> = JSON.parse(embedded)
    for (const [name, text] of Object.entries(texts))
      licenseLinks.set(name, URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' })))
  }
  return licenseLinks.get(file) ?? './' + file
}

/** Help owns navigation and focus. This page is entirely presentational. */
export class CompanyCredits extends LitElement {
  static override styles = credits

  protected override render() {
    return html`<a
        class="player"
        href="https://vaxhacker.github.io/pressure-drop/"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Listen to Pressure Drop in a new tab"
      >
        <company-seal></company-seal>
      </a>
      <blockquote>${brand.slogan}</blockquote>
      ${window.waterfallAnalytics ? html`<analytics-choice></analytics-choice>` : null}
      <p>Fictional staff directory</p>
      <dl>
        ${staff.map(([name, role]) => html`<dt>${name}</dt><dd>${role}</dd>`)}
      </dl>
      <small>Every drop inspected individually.</small>
      <aside aria-label="Samples and software licenses">
        <span>Instrument and drum samples by <a href="https://www.legowelt.org/samples/" target="_blank" rel="noopener">Legowelt</a>.
          Roland JV-2080 samples by Legowelt and Elektrovolt.</span>
        <a href=${licenseLink('LICENSE.txt')} target="_blank" rel="noopener">WaterfallSim · AGPL v3</a>
        <a href=${licenseLink('THIRD-PARTY-NOTICES.txt')} target="_blank" rel="noopener">Three.js, Lit and asset licenses</a>
      </aside>`
  }
}
customElements.define('company-credits', CompanyCredits)

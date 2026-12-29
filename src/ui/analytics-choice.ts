import { LitElement, css, html, nothing } from 'lit'
import type { AnalyticsMode } from '@waterfallsim/studio/app/analytics'

const choices = ['off', 'standard', 'extended'] as const

class AnalyticsChoice extends LitElement {
  static override styles = css`
    :host { display: block; margin: 12px auto; text-align: left; max-width: 38ch; }
    fieldset { border: none; padding: 0; margin: 0; min-width: 0; }
    legend { font-weight: 650; padding: 0; margin-bottom: 7px; }
    .options { display: flex; border: 1px solid #bbe4de55; border-radius: 9px; padding: 3px; gap: 3px; }
    label { position: relative; flex: 1 1 0; }
    input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
    span { display: grid; place-items: center; min-height: 36px; border-radius: 6px; font-size: 13px; font-weight: 600; }
    input:hover + span { background: #ffffff1a; }
    input:checked + span { background: var(--aqua, #75f8df); color: #051e23; }
    input:focus-visible + span { outline: 2px solid currentColor; outline-offset: -4px; }
    small { display: block; font-size: var(--ui-detail, 13px); color: var(--ui-muted, #e3f1f2); line-height: 1.45; margin-top: 8px; }
    small:empty { display: none; }
    @media (forced-colors: active) {
      input:checked + span { outline: 2px solid Highlight; }
    }
  `
  private readonly refresh = () => this.requestUpdate()
  override connectedCallback() {
    super.connectedCallback()
    window.addEventListener('analytics-change', this.refresh)
  }
  override disconnectedCallback() {
    window.removeEventListener('analytics-change', this.refresh)
    super.disconnectedCallback()
  }
  private choose(e: Event) {
    const input = e.target as HTMLInputElement
    const state = window.waterfallAnalytics
    if (!state) return
    state.set(input.value as AnalyticsMode)
    input.checked = input.value === state.mode
  }
  protected override render() {
    const state = window.waterfallAnalytics
    if (!state) return nothing
    return html`<fieldset aria-describedby="details">
      <legend>Analytics</legend>
      <div class="options">${choices.map(mode => mode === 'extended' && !state.available ? nothing : html`
        <label><input type="radio" name="analytics" .value=${mode} .checked=${state.mode === mode} @change=${this.choose}>
          <span>${mode[0]!.toUpperCase() + mode.slice(1)}</span></label>`)}</div>
      <small id="details">${state.available
        ? 'Standard shares traffic, performance and errors with Cloudflare. Extended adds new ratings, favorites, scene choices, app launches, tours and activity.'
        : 'Standard shares site traffic and page performance with Cloudflare.'}</small>
      <small role="status">${!state.saved ? 'Could not save this choice. Check your browser’s storage settings.'
        : state.enabledAtLoad !== (state.mode !== 'off') ? 'Reload to apply this change to site traffic analytics.'
        : state.mode === 'off' ? 'Analytics is off for this site in this browser.' : ''}</small>
    </fieldset>`
  }
}
customElements.define('analytics-choice', AnalyticsChoice)

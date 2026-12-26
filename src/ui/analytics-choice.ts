import { LitElement, css, html, nothing } from 'lit'

class AnalyticsChoice extends LitElement {
  static override styles = css`
    :host { display: block; margin: 12px auto; text-align: left; max-width: 38ch; }
    label { display: flex; gap: 8px; align-items: center; min-height: 36px; cursor: pointer; font-weight: 600; }
    input { margin: 0; width: 18px; height: 18px; accent-color: var(--aqua, #75f8df); }
    small { display: block; font-size: var(--ui-detail, 13px); color: var(--ui-muted, #e3f1f2); line-height: 1.45; }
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
  protected override render() {
    const state = window.waterfallAnalytics
    if (!state) return nothing
    return html`<label><input type="checkbox" aria-describedby="details" .checked=${state.enabled}
      @change=${(e: Event) => {
        const input = e.target as HTMLInputElement
        state.set(input.checked)
        input.checked = state.enabled
      }}>Allow analytics</label>
      <small id="details">Share site usage, performance and error counts with Cloudflare. This choice applies to this site in this browser.</small>
      <small role="status">${!state.saved ? 'Could not save this choice. Check your browser’s storage settings.'
        : state.enabledAtLoad !== state.enabled ? 'Reload to apply the change to all analytics.' : ''}</small>`
  }
}
customElements.define('analytics-choice', AnalyticsChoice)

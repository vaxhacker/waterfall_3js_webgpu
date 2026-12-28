import { html } from 'lit'

/** One control for learning a target by click or finding it by name. */
export function mapButtons(name: string, armed: boolean, arm: (event: Event) => void, browse: (event: Event) => void, id = 'add') {
  return html`<div class="mapping">
  <button id=${id} class="add route-key primary" aria-pressed=${!!armed}
    aria-label=${armed ? 'Cancel mapping ' + name : 'Map ' + name}
    aria-description="Then click a dial or slider in any app. Escape cancels." @click=${arm}>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="7.5"></circle>
      <path d="M12 1v6m0 10v6M1 12h6m10 0h6"></path>
      <circle cx="12" cy="12" r="1.25" fill="currentColor"></circle>
    </svg>${armed ? 'Cancel' : 'Map'}<span hidden>${armed ? '' : ' ' + name}</span>
  </button>
  <button id=${id === 'add' ? 'browse' : id + '-browse'} class="browse route-key" aria-haspopup="listbox" aria-expanded="false"
    aria-label=${'Find a destination for ' + name} @click=${browse}>
    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6l5 5 5-5"/></svg>
  </button>
  </div>`
}

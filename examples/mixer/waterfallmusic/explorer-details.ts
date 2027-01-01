import type { MusicProject } from '@waterfallmusic/sdk/project'
import { defaults } from '@waterfallsim/studio/scene/settings'
import { advice } from '@waterfallsim/studio/ui/advice'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { valueText } from '@waterfallsim/studio/ui/setting-changes'
import { type Mover, moversOf } from '@waterfallsim/studio/ui/setting-facts'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { html, LitElement, nothing } from 'lit'

// The song editor and its focus stay put while the audio engine runs.
class LiveReading extends LitElement {
  static override properties = { project: { attribute: false }, field: {} }
  declare project: MusicProject
  declare field: Field

  constructor() {
    super()
    new VisibleMeter(this, 100, () => true)
  }

  protected override render() {
    return valueText(this.field, this.project.readLive(this.field))
  }
}
customElements.define('music-live-reading', LiveReading)

function source(project: MusicProject, { kind, name, detail }: Mover) {
  const app = kind === 'sidechain' ? 'sensor' : kind
  const bypassed = project.bypassedApps.some(id => id === app)
  return html`<li><b>${name}</b>${bypassed ? ' (bypassed)' : ''} · ${detail}</li>`
}

/** Keep the song value and assigned sources visible even when modulation is bypassed. */
export function explorerDetails(project: MusicProject, field: Field): unknown {
  const { settings } = project
  const sources = moversOf(settings, field)
  const stored = field === 'audioWf33Sound' ? project.receiver.authoredSound : settings[field]
  return html`<aside class="song-details" aria-label="Setting details"
    style="display:grid;gap:8px;margin-top:10px;font-size:var(--ui-detail);overflow-wrap:anywhere">
    <div class="muted">${advice[field]}</div>
    <div style="display:flex;flex-wrap:wrap;gap:4px 16px;font-variant-numeric:tabular-nums">
      <span>Song value <b>${valueText(field, stored)}</b></span>
      <span>Live <b><music-live-reading .project=${project} .field=${field}></music-live-reading></b></span>
      <span>Studio default <b>${valueText(field, defaults[field])}</b></span>
    </div>
    ${
      sources.length
        ? html`<div><b>Mapped sources</b>
            <ul style="margin:4px 0 0;padding-inline-start:16px">${sources.map(mover => source(project, mover))}</ul>
          </div>`
        : nothing
    }
  </aside>`
}

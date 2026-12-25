import { LitElement, html, nothing, type PropertyValues } from 'lit'
import type { SampleCard } from '../sim/local-samples'
import styles from './styles/sample-card.css'

/** Removable WAVs. The file picker and the drop target take the same path. */
export class SampleCardView extends LitElement {
  static override styles = styles
  static override properties = {
    card: { attribute: false },
    purpose: {},
    message: { state: true },
    busy: { state: true },
  }
  declare card: SampleCard
  declare purpose: string
  private declare message: string
  private declare busy: boolean
  private start = 0
  private ticket = 0
  private stop?: () => void

  private watch() {
    this.stop?.()
    this.stop = this.card.watch(() => this.requestUpdate())
  }
  override connectedCallback() {
    super.connectedCallback()
    if (this.hasUpdated) this.watch()
  }
  override disconnectedCallback() {
    this.stop?.()
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('card')) this.watch()
  }

  private pick(start?: number) {
    this.start = start ?? 0
    const input = this.renderRoot.querySelector('input[type=file]') as HTMLInputElement
    input.multiple = start === undefined
    input.click()
  }
  private async load(files: File[], start: number) {
    if (!files.length) return
    const id = ++this.ticket
    this.busy = true
    this.message = ''
    try {
      await this.card.load(files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })), start)
    } catch (error) {
      if (this.ticket === id) this.message = error instanceof Error ? error.message : 'Could not read that WAV.'
    } finally {
      if (this.ticket === id) this.busy = false
    }
  }
  private drop(event: DragEvent) {
    event.preventDefault()
    if (!event.dataTransfer?.files.length) return
    this.renderRoot.querySelector('details')!.open = true
    void this.load([...event.dataTransfer.files], 0)
  }

  private row(label: string, i: number) {
    const clip = this.card.at(i)
    return html`<div class="slot">
      <button class="pick" type="button" data-tip="Choose a WAV on this device to replace this slot." aria-label=${`Load WAV for ${label}`} @click=${() => this.pick(i)}>
        <b>${label}</b> <span title=${clip?.name ?? ''}>${clip?.name ?? 'Choose WAV…'}</span>
      </button>
      ${clip ? html`
        ${i < this.card.tunedFrom ? nothing : html`<label title=${clip.estimated ? 'Estimated source pitch. Adjust by ear.' : 'Set the original pitch of this sound.'}>
          ${clip.estimated ? html`<span aria-label="Estimated pitch">≈</span>` : nothing}
          <input type="number" aria-description="Set the frequency of the recorded note before transposition." min="30" max="2000" step="0.1" aria-label=${`${label} source pitch in Hz`}
            .value=${String(clip.pitch)} @change=${(e: Event) => {
              const box = e.target as HTMLInputElement
              if (box.validity.valid && Number.isFinite(box.valueAsNumber))
                this.card.replace(i, { ...clip, pitch: box.valueAsNumber, estimated: false })
              else box.value = String(clip.pitch)
            }}/> Hz
        </label>`}
        <button type="button" data-tip="Restore the built-in sound in this slot." aria-label=${`Remove ${label} sample`} @click=${() => this.card.replace(i)}>×</button>` : nothing}
    </div>`
  }
  protected override render() {
    const { card, busy } = this
    return html`<details @dragover=${(e: DragEvent) => e.preventDefault()} @drop=${this.drop}>
      <summary data-tip="Load WAVs from this device. Files stay in memory until you eject them or reload the page."><strong>Sample card</strong>
        <span class="lamp" ?data-lit=${!!card.loaded && !card.bypassed}></span>
        ${busy ? 'Reading…' : card.bypassed ? 'Bypassed' : card.loaded ? `${card.loaded} local` : 'Load WAVs'}
      </summary>
      <div class="tray">
        <p>${this.purpose} · Up to ${card.labels.length} files in name order. Mono or stereo, 30 s each. Stays in this tab.</p>
        <input type="file" hidden accept=".wav,audio/wav,audio/x-wav" @change=${(e: Event) => {
          const picker = e.target as HTMLInputElement
          void this.load([...(picker.files ?? [])], this.start)
          picker.value = ''
        }}/>
        ${card.labels.map((label, i) => this.row(label, i))}
        <div class="commands">
          <button type="button" data-tip="Fill slots in filename order starting at the first one." @click=${() => this.pick()}>Load set…</button>
          <button type="button" data-tip="Compare local and factory sounds without unloading any files." ?disabled=${!card.loaded} aria-pressed=${card.bypassed}
            @click=${() => card.compare()}>${card.bypassed ? 'Use card' : 'Bypass'}</button>
          <button type="button" data-tip="Unload all local sounds on this card." ?disabled=${!card.loaded && !busy}
            @click=${() => { card.eject(); this.message = '' }}>Eject</button>
        </div>
        ${this.message ? html`<p role="alert">${this.message}</p>` : nothing}
      </div>
    </details>`
  }
}
customElements.define('sample-card', SampleCardView)

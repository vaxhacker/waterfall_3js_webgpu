import { LitElement, type PropertyValues } from 'lit'
import type { StepSequence } from '@waterfallmusic/sdk/sequence'

/** Windows may be closed or moved between desktops. The song belongs to the host. */
export abstract class SequencePanel extends LitElement {
  static override properties = { sequence: { attribute: false } }
  declare sequence: StepSequence
  private rejected?: { track: number; reason: string }
  protected routeWarning(track: number) {
    return this.rejected?.track === track ? this.rejected.reason : ''
  }
  protected changeDestination(track: number, edit: () => void) {
    try {
      edit()
    } catch (error) {
      this.rejected = { track, reason: error instanceof Error ? error.message : 'Invalid destination' }
      this.requestUpdate()
    }
  }
  protected sendTo(track: number, channel: number, label: string) {
    this.changeDestination(track, () => {
      // Reset first so an invalid loop leaves the old channel visible.
      const picker = this.renderRoot.querySelector<HTMLSelectElement>('select[aria-label="' + label + '"]')
      if (picker) picker.value = String(this.sequence.track(track).channel)
      this.sequence.setTrack(track, { channel })
    })
  }
  private refresh = () => {
    delete this.rejected
    this.requestUpdate()
  }
  private listening?: StepSequence
  private listen() {
    if (this.listening === this.sequence) return
    this.listening?.removeEventListener('change', this.refresh)
    this.listening?.removeEventListener('channel-name', this.refresh)
    this.listening = this.sequence
    this.listening?.addEventListener('change', this.refresh)
    this.listening?.addEventListener('channel-name', this.refresh)
  }
  override connectedCallback() {
    super.connectedCallback()
    this.listen()
  }
  protected override willUpdate(_changed: PropertyValues<this>) {
    this.listen()
  }
  override disconnectedCallback() {
    this.listening?.removeEventListener('change', this.refresh)
    this.listening?.removeEventListener('channel-name', this.refresh)
    delete this.listening
    super.disconnectedCallback()
  }
}

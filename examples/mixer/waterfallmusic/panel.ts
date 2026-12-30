import { LitElement, type PropertyValues } from 'lit'
import type { StepSequence } from '@waterfallmusic/sdk/sequence'

/** Windows may be closed or moved between desktops. The song belongs to the host. */
export abstract class SequencePanel extends LitElement {
  static override properties = { sequence: { attribute: false } }
  declare sequence: StepSequence
  private refresh = () => this.requestUpdate()
  private listening?: StepSequence
  private listen() {
    if (this.listening === this.sequence) return
    this.listening?.removeEventListener('change', this.refresh)
    this.listening?.removeEventListener('pattern-edit', this.refresh)
    this.listening?.removeEventListener('channel-select', this.refresh)
    this.listening = this.sequence
    this.listening?.addEventListener('change', this.refresh)
    this.listening?.addEventListener('pattern-edit', this.refresh)
    this.listening?.addEventListener('channel-select', this.refresh)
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
    this.listening?.removeEventListener('pattern-edit', this.refresh)
    this.listening?.removeEventListener('channel-select', this.refresh)
    delete this.listening
    super.disconnectedCallback()
  }
}

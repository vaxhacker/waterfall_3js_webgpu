import { LitElement, type PropertyValues } from 'lit'
import type { StepSequence } from '@waterfallmusic/sdk/sequence'

/** Windows may be closed or moved between desktops. The song belongs to the host. */
export abstract class SequencePanel extends LitElement {
  static override properties = { sequence: { attribute: false } }
  declare sequence: StepSequence
  private refresh = () => this.requestUpdate()
  private listening: StepSequence | undefined
  private listen(next?: StepSequence) {
    if (this.listening === next) return
    for (const event of ['change', 'pattern-edit', 'pattern-select', 'channel-select', 'channel-name']) {
      this.listening?.removeEventListener(event, this.refresh)
      next?.addEventListener(event, this.refresh)
    }
    this.listening = next
  }
  override connectedCallback() {
    super.connectedCallback()
    this.listen(this.sequence)
    // Mixer selection and the channel name can change while an editor is closed.
    this.requestUpdate()
  }
  protected override willUpdate(_changed: PropertyValues<this>) {
    if (this.isConnected) this.listen(this.sequence)
  }
  override disconnectedCallback() {
    this.listen(undefined)
    super.disconnectedCallback()
  }
}

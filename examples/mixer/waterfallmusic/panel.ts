import { LitElement, type PropertyValues } from 'lit'
import { channelNumbers, type StepSequence } from '@waterfallmusic/sdk/sequence'
import { indexedSelect } from '@waterfallsim/sdk/controls'

const channels = channelNumbers.map(n => 'CH ' + String(n).padStart(2, '0'))

/** A one-based MIDI channel picker. Its owner decides whether to view or route the channel. */
export function midiChannelSelect(label: string, selected: number, choose: (channel: number) => void) {
  return indexedSelect({ label }, channels, selected, choose, 1)
}

/** Windows may be closed or moved between desktops. The song belongs to the host. */
export abstract class SequencePanel extends LitElement {
  static override properties = { sequence: { attribute: false } }
  declare sequence: StepSequence
  private refresh = () => this.requestUpdate()
  private listening?: StepSequence
  private listen() {
    if (this.listening === this.sequence) return
    this.listening?.removeEventListener('change', this.refresh)
    this.listening = this.sequence
    this.listening?.addEventListener('change', this.refresh)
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
    delete this.listening
    super.disconnectedCallback()
  }
}

import { html, type PropertyDeclarations } from 'lit'
import { bankNames, ZoneMemory, type ZoneBank } from '../sim/zone-bank'
import { SettingsPanel } from './fields'
import { icon } from './icons'

/** Shared by Color, Effects and the compact A/B rack. */
export abstract class ZonePanel extends SettingsPanel {
  static override properties: PropertyDeclarations = { memory: { attribute: false } }
  declare memory: ZoneMemory
  constructor() {
    super()
    this.memory = new ZoneMemory()
  }

  protected transfers(bank: ZoneBank) {
    const from = this.memory.from
    return html`<button type="button" data-tip=${'Copy all seven levels from ' + bankNames[bank] + '. Paste into Zones or Effects in this window.'}
      @click=${() => {
        this.memory.copy(this.settings, bank)
        this.requestUpdate()
      }}>${icon('copy', 15)} Copy</button>
      <button type="button" ?disabled=${!from} aria-label="Paste zone levels"
        data-tip=${from ? 'Use the percentages copied from ' + bankNames[from] + '.' : 'Copy some zone levels first.'}
        @click=${() => {
          const patch = this.memory.paste(bank)
          if (patch) this.tune(patch)
        }}>Paste</button>`
  }
}

import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { bankNames, levelKey, readLevels, soloLevel, writeLevels, ZoneMemory, type ZoneBank } from '../sim/zone-bank'
import { effectFor, effectDefaults, followKey, optics, sendKey } from '../sim/zone-effects'
import { waterZones, zoneLabels, zones } from '../sim/zones'
import type { Settings } from '../sim/settings'
import { emit } from './events'
import { foundation } from './foundation'
import styles from './styles/material-levels.css'

const scopes = [
  ['all', 'All materials'],
  ['water', 'Water only'],
  ['land', 'Stone and plants'],
  ['none', 'None'],
] as const
const memoryFor = new WeakMap<Document, ZoneMemory>()
function clipboard(doc: Document) {
  let m = memoryFor.get(doc)
  if (!m) {
    m = new ZoneMemory()
    memoryFor.set(doc, m)
  }
  return m
}

/** Bulk operations have one owner and a visible scope. A copied set of seven
 * values is shared with other open tools but never alters a source level. */
export class MaterialLevels extends LitElement {
  static override properties = {
    settings: { attribute: false }, bank: {}, water: {type:Boolean},
    commands: {type:Boolean}, choice: {state:true}, feedback: {state:true},
  }
  static override styles = [...foundation, styles]
  declare settings: Settings
  declare bank: ZoneBank
  declare water?: boolean
  declare commands?: boolean
  declare private choice?: string
  declare private feedback?: string
  private readonly memory = new ZoneMemory()

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('bank') || changed.has('water')) {
      this.choice = this.feedback = ''
      this.memory.clearSolo()
    }
  }
  private run() {
    const command = this.choice
    if (!command) return
    const bank = this.bank
    const s = this.settings
    const data = clipboard(this.ownerDocument)
    const name = bankNames[bank]
    this.choice = this.feedback = ''
    if (command === 'copy') {
      data.copy(s, bank)
      this.feedback = 'Copied seven ' + name + ' levels.'
      return
    }
    if (command === 'paste' && !data.from) {
      this.feedback = 'Copy material levels first.'
      return
    }
    const zone = zones.find((z) => z === command)
    if (!zone) this.memory.clearSolo()
    const levels = readLevels(s, bank)
    const patch = command === 'paste' ? data.paste(bank)! : zone ?
      this.memory.isolate(s, bank, zone) : writeLevels(bank, Object.fromEntries(zones.map((z) => {
        const on = command === 'all' || (command === 'water' && waterZones.includes(z)) ||
          (command === 'land' && (z === 'Stone' || z === 'Plants'))
        const reset = effectFor(bank) ? effectDefaults[sendKey(bank, z)] : 100
        return [z, command === 'reset' ? reset : on ? 100 : 0]
      })) as typeof levels)
    if (command === 'reset' && effectFor(bank))
      Object.assign(patch, bank === 'reveal' ? optics.defaults : { [followKey(bank)]: 0 })
    if (this.water)
      for (const z of zones) if (!waterZones.includes(z)) delete patch[levelKey(bank, z)]
    this.feedback = command === 'paste' ? 'Pasted ' + bankNames[data.from!] + ' levels.' : ''
    emit(this, 'tune', patch)
  }
  protected override render() {
    const bank = this.bank
    const name = bankNames[bank]
    const only = soloLevel(this.settings, bank)
    const items = this.water ? waterZones : zones
    const op = (key: string, label: string) =>
      html`<option value=${key} .selected=${this.choice === key}>${label}</option>`
    const origin = clipboard(this.ownerDocument).from
    const action = this.choice === 'copy' ? 'Copy' : !this.commands ? 'Apply'
      : this.choice === 'paste' ? 'Paste' : this.choice === 'reset' ? 'Reset'
      : only && this.choice === only ? 'Restore' : 'Set levels'
    return html`<div>
      <select aria-label=${name + ' material levels'}
        aria-description=${this.commands ? 'Choose a group edit. The adjacent command changes all seven levels.' : 'Choose a bulk edit. Only Apply changes the material levels.'}
        @focus=${() => this.requestUpdate()}
        @change=${(e: Event) => {
          this.choice = (e.currentTarget as HTMLSelectElement).value
          this.feedback = ''
        }}>
        <option value="" .selected=${!this.choice}>${this.commands ? 'Group edit · ' + (bank === 'Blend' ? 'Material mix' : name) : name + ' levels…'}</option>
        ${scopes.filter(([key]) => !this.water || key === 'water' || key === 'none').map(([key, label]) => op(key,label))}
        <optgroup label="Isolate">
          ${items.map((z) => op(z, z === only ? 'Restore levels' : 'Only ' + zoneLabels[z]))}
        </optgroup>
        <optgroup label="Transfer">
          ${op('copy','Copy seven levels')}
          <option ?disabled=${!origin} value="paste" .selected=${this.choice === 'paste'}>${origin ? 'Paste ' + bankNames[origin] + ' levels' : 'Paste levels'}</option>
        </optgroup>
        ${op('reset', effectFor(bank) ? (bank==='reveal' ? 'Reset levels and optics' : 'Reset levels and mask') : 'Reset levels')}
      </select>
      <button type="button" ?disabled=${!this.choice} aria-label=${(this.commands ? action : 'Apply') + ' ' + name + ' material operation'}
        aria-description=${'Apply the selected operation only to ' + name + ' material levels.'}
        @click=${this.run}>${action}</button>
    </div>
    ${this.feedback ? html`<small role="status">${this.feedback}</small>` : nothing}`
  }
}
customElements.define('material-levels', MaterialLevels)

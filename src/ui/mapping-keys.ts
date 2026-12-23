import { MappingRow } from './mapping-row'
import styles from './styles/mapping-keys.css'

/** A mapping-row drawn as one bank of tall keys, for a strip with a well.
 * Properties and events are those of mapping-row.
 *
 * Colors come from --key-face, --key-edge, --key-ink, --key-well and
 * --key-well-edge. The owner places the amount with --amount-left,
 * --amount-top, --amount-width and --amount-height. */
export class MappingKeys extends MappingRow {
  static override styles = [...MappingRow.styles, styles]
}
customElements.define('mapping-keys', MappingKeys)

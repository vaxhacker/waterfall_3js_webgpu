import { MappingRow } from './mapping-row'
import styles from './styles/socket-row.css'

/** A mapping row for an instrument that names the setting itself and draws
 * in its own metal. The line above the sockets is left out. The sockets take
 * --socket-size, --socket-rim, --socket-face and --socket-ink, and the same
 * three with --socket-on for a connected source. --socket-lamp: none drops
 * the light on a connected one. */
export class SocketRow extends MappingRow {
  static override styles = [...MappingRow.styles, styles]
  /** Leave the amount, as Escape inside it does. False when it is closed. */
  back() {
    if (!this.editing) return false
    this.closeAmount()
    return true
  }
}
customElements.define('socket-row', SocketRow)

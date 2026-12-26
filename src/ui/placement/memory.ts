import { html, LitElement } from 'lit'
import styles from './memory.css'

/** Two independent layout snapshots. Only an explicit Store writes anything.
 * Host callbacks own the schema and revalidate the recalled layout. */
export class PlacementMemory extends LitElement {
  static override styles = styles
  static override properties = {
    bank: {}, read: { attribute: false }, recall: { attribute: false }, armed: { state: true },
  }
  declare bank: string
  declare read: () => unknown
  declare recall: (value: unknown) => boolean
  private declare armed: boolean
  private readonly slots = new Map<string, string | null>()
  private key(id: string) { return 'cascade.placement.v1.' + this.bank + '.' + id }
  private get(id: string) {
    const key = this.key(id)
    if (!this.slots.has(key)) {
      try { this.slots.set(key,localStorage.getItem(key)) } catch { this.slots.set(key,null) }
    }
    return this.slots.get(key)
  }
  private hit(id: string, button: HTMLElement) {
    let ok = false
    if (this.armed) {
      const key = this.key(id), value = JSON.stringify(this.read())
      this.slots.set(key, value)
      try { localStorage.setItem(key, value) } catch { /* Window-local memory remains usable. */ }
      this.armed = false
      ok = true
    } else {
      const saved = this.get(id)
      if (saved) try { ok = this.recall(JSON.parse(saved)) } catch { /* Ignore a damaged slot. */ }
    }
    flash(button, ok)
  }
  protected override render() {
    return html`<button type="button" aria-label="Store layout" aria-pressed=${!!this.armed}
      @click=${() => { this.armed = !this.armed }}>● Store</button>
      ${['A', 'B'].map(id => html`<button type="button" aria-label=${(this.armed ? 'Store ' : 'Recall ') + id}
        ?data-full=${!!this.get(id)} ?disabled=${!this.armed && !this.get(id)}
        @click=${(e: Event) => this.hit(id, e.currentTarget as HTMLElement)}>${id}</button>`)}`
  }
}
export function flash(el: HTMLElement, ok: boolean) {
  el.animate([{ background: ok ? '#7effc2' : '#ff4574', color: '#151321' }, {}], { duration: 380 })
}
customElements.define('placement-memory', PlacementMemory)

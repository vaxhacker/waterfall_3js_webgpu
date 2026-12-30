import { html, LitElement } from 'lit'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { coats, pigment, shade, type Coat } from '@waterfallsim/studio/scene/felis/coat'
import styles from './library.css'

export const coatNumber = (c: Coat) => String(coats.indexOf(c) + 1).padStart(3, '0')
const perPage = 12
const key = 'felis.coats.v1'
const words = (query: string) => query.toLowerCase().trim().split(/[\s-]+/)
export function filterCoats(query: string, favourites?: Set<string>) {
  const terms = words(query)
  return coats.filter((c, i) => (!favourites || favourites.has(c.id)) && terms.every(word =>
    /^#?\d+$/.test(word) ? i + 1 === Number(word.replace('#', '')) : c.id.toLowerCase().includes(word)))
}

// A flat textile sample, including lower-leg white and dark points. Use
// the actual rest-space pattern and seed rather than an approximate CSS bar.
function swatch(canvas: HTMLCanvasElement, c: Coat) {
  if (canvas.dataset.coat === c.id) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const { width, height } = canvas
  const image = ctx.createImageData(width, height)
  for (let j = 0, k = 0; j < height; ++j) {
    const y = 26 * (1 - j / height)
    for (let i = 0; i < width; ++i) {
      const x = -18 + 44 * i / width
      const v = shade(pigment(c, { x, y, z: 5 }), 1 - .12 * j / height + .055 * Math.sin(i * 79 + j * 31))
      image.data[k++] = v >> 16
      image.data[k++] = (v >> 8) & 255
      image.data[k++] = v & 255
      image.data[k++] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  canvas.dataset.coat = c.id
}

export class FelisLibrary extends LitElement {
  static override styles = styles
  private selected = coats[0]!
  private query = ''
  private onlyStars = false
  private page = 0
  private results = coats
  private stars = new Set<string>()
  private temporary = false
  private choose?: (coat: Coat) => void
  open(current: Coat, choose: (coat: Coat) => void) {
    this.selected = current
    this.choose = choose
    try {
      const list: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
      if (Array.isArray(list) && !this.temporary)
        this.stars = new Set(coats.filter(c => list.includes(c.id)).map(c => c.id))
    } catch { this.temporary = true }
    this.query = ''
    this.onlyStars = false
    this.page = Math.floor(coats.indexOf(current) / perPage)
    this.requestUpdate()
    inputDispatcher.showModal(this.renderRoot.querySelector('dialog')!)
  }
  private filter() { this.page = 0; this.requestUpdate() }
  private favourite(c: Coat) {
    if (this.stars.has(c.id)) this.stars.delete(c.id)
    else this.stars.add(c.id)
    try { localStorage.setItem(key, JSON.stringify([...this.stars])) } catch { this.temporary = true }
    this.requestUpdate()
  }
  protected override updated() {
    if (!this.choose) return
    for (const canvas of this.renderRoot.querySelectorAll('canvas')) {
      swatch(canvas, this.results[Number(canvas.dataset.index)]!)
    }
  }
  protected override render() {
    this.results = filterCoats(this.query, this.onlyStars ? this.stars : undefined)
    const count = this.results.length
    const pages = Math.max(1, Math.ceil(count / perPage))
    this.page = Math.min(this.page, pages - 1)
    const start = this.page * perPage
    const close = () => this.renderRoot.querySelector('dialog')!.close()
    return html`<dialog aria-label="Coat library">
      <header><h2>Coat library</h2><button @click=${close}>Close</button></header>
      <div class="row">
        <input type="search" aria-label="Find a coat" placeholder="Number, pigment, pattern or white" .value=${this.query}
          @input=${(e: Event) => { this.query = (e.target as HTMLInputElement).value; this.filter() }}>
        <button aria-pressed=${this.onlyStars} @click=${() => { this.onlyStars = !this.onlyStars; this.filter() }}>★ ${this.stars.size} saved</button>
      </div>
      <nav aria-label="Coat pages"><button ?disabled=${!this.page} @click=${() => { --this.page; this.requestUpdate() }}>‹ Back</button>
        <output aria-live="polite">${count ? `${start + 1}–${Math.min(count, start + perPage)} of ${count}` : '0 matches'}</output>
        <button ?disabled=${this.page + 1 >= pages} @click=${() => { ++this.page; this.requestUpdate() }}>Next ›</button>
      </nav>
      ${count ? html`<div class="grid">${this.results.slice(start, start + perPage).map((c, i) => html`
        <article>
          <button class="pick" aria-pressed=${this.selected === c} aria-label=${`Coat ${coatNumber(c)} ${c.id}`}
            @click=${() => { this.choose?.(c); close() }}>
            <canvas aria-hidden="true" data-index=${start + i} width="160" height="66"></canvas>
            <strong>${coatNumber(c)} · ${c.tone}</strong>
            <span>${c.pattern} · ${c.marking}</span>
          </button>
          <button class="star" aria-label=${`Save ${c.id}`} aria-pressed=${this.stars.has(c.id)}
            @click=${() => this.favourite(c)}>${this.stars.has(c.id) ? '★' : '☆'}</button>
        </article>`)}</div>`
        : html`<p>${this.onlyStars ? 'Star a coat in the full library to save it here.' : 'Try a number from 1 to 288 or a pattern such as marble.'}</p>
          <button @click=${() => { this.query = ''; this.onlyStars = false; this.filter() }}>Show all coats</button>`}
      <p>Samples show pigment from back to paw. Stars ${this.temporary ? 'last until this window closes' : 'are saved in this browser'}.</p>
    </dialog>`
  }
}
customElements.define('felis-library', FelisLibrary)

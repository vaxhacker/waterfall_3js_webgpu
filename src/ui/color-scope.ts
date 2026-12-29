import { watchMeter } from '@waterfallsim/studio/ui/window-stack'
import '@waterfallsim/studio/ui/material-monitor'
import { LitElement, html, nothing, svg, type PropertyValues } from 'lit'
import type { ScopeReader, ScopeReading } from '@waterfallsim/studio/graphics/color-scope'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import styles from './styles/color-scope.css'
import slate from './styles/color-measurements.css'

/** The always-visible image meter is the sole sampler. Its current
 * histogram follows the user into either chart without rerendering the
 * surrounding controls or polling the GPU a second time. */
export class ScopeFeed extends EventTarget {
  reading: ScopeReading | undefined
  publish(data?: ScopeReading) {
    if (this.reading === data) return
    this.reading = data
    this.dispatchEvent(new Event('reading'))
  }
}

/** Only this display refreshes on GPU samples. A folded window, a hidden
 * tab or a mask preview holds the last reading without issuing new work. */
export class ColorMeasurements extends LitElement {
  static override styles = [...foundation, slate]
  static override properties = {
    reader: { attribute: false },
    feed: { attribute: false },
    picture: { type: Boolean },
    sceneKey: { attribute: false },
    reading: { state: true },
    unavailable: { state: true },
    frozen: { state: true },
  }
  declare reader?: ScopeReader
  declare feed: ScopeFeed
  declare picture?: boolean
  declare sceneKey?: object | string | number
  declare reading: ScopeReading | undefined
  declare private unavailable?: boolean
  declare private frozen?: boolean
  private ticket = 0
  private timer: number | undefined
  private visible = false
  private stopWatching?: () => void

  override connectedCallback() {
    super.connectedCallback()
    this.stopWatching = watchMeter(this, visible => {
      this.visible = visible
      this.follow()
    })
  }
  override disconnectedCallback() {
    this.stopWatching?.()
    delete this.stopWatching
    this.visible = false
    this.follow()
    super.disconnectedCallback()
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('sceneKey')) {
      this.frozen = this.unavailable = false
      this.reading = undefined
    }
  }
  protected override updated(changes: Map<PropertyKey, unknown>) {
    if (changes.has('reading') || changes.has('feed')) this.feed.publish(this.reading)
    if (changes.has('reader') || changes.has('picture') || changes.has('frozen') || changes.has('sceneKey')) this.follow()
  }

  private follow() {
    clearTimeout(this.timer)
    const ticket = ++this.ticket
    if (this.isConnected && this.visible && this.reader && !this.frozen) void this.sample(ticket)
  }

  private async sample(ticket: number) {
    try {
      const data = document.hidden ? undefined : await this.reader?.(this.picture)
      if (ticket !== this.ticket) return
      if (data) {
        this.unavailable = false
        this.reading = data
      }
    } catch {
      if (ticket === this.ticket) this.unavailable = true
    }
    if (ticket === this.ticket) {
      this.timer = window.setTimeout(() => void this.sample(ticket), this.unavailable ? 2000 : 130)
    }
  }

  protected override render() {
    if (this.picture) return html`<material-monitor .feed=${this.feed}></material-monitor>`
    const r = this.reading
    const live = !!this.reader && !this.unavailable && !this.frozen
    const state = this.frozen ? 'Held' : !this.reader ? 'Paused' : this.unavailable ? 'Offline' : r ? 'Live' : 'Waiting'
    const total = r?.samples.toLocaleString('en-US')
    const peak = r && Math.max(...r.hues)
    const center = peak ? (r!.hues.indexOf(peak) + 0.5) * 360 / r!.hues.length : undefined
    const percent = (n: number | undefined) => n === undefined ? '—' : (100 * n).toFixed(1) + '%'
    const hint = 'Graded image before film, bloom and lens effects. Hold the readings to compare as you edit.'
    return html`<div class="slate" role="group" aria-label="Whole image before film" data-tip=${hint}>
      <button type="button" class=${live && r ? 'live' : ''} ?disabled=${!r || !this.reader}
        aria-label=${(this.frozen ? 'Resume' : 'Hold') + ' image readings'} aria-pressed=${!!this.frozen}
        aria-description=${hint} @click=${() => (this.frozen = !this.frozen)}><i></i>${state}</button>
      <span class="scope"><b>Whole image</b><span> · pre-film</span></span>
      <div class="swatches" data-tip="Five image averages from shadows to highlights. Empty intervals borrow the nearest available color.">
        ${r?.swatches.map((hex) => html`<i style=${'background:' + hex} title=${hex}></i>`)}
      </div>
      <span class="peak" data-tip="Center of the most populated hue bin, excluding near grays.">
        Peak hue <b>${center === undefined ? '—' : +center.toFixed(1) + '°'}</b></span>
      <span data-tip="Samples below the Color EQ neutral threshold.">Neutral <b>${percent(r?.neutrals)}</b></span>
      <span data-tip="Samples with at least one linear channel above 1 before film and lens effects.">
        HDR <b>${percent(r?.highlights)}</b></span>
      <span class="count"><b>${total ?? '—'}</b> samples</span>
    </div>`
  }
}
customElements.define('color-measurements', ColorMeasurements)

export class ColorScopeDisplay extends LitElement {
  static override styles = [styles]
  static override properties = {
    feed: { attribute: false },
    light: { type: Boolean, reflect: true },
  }
  declare feed?: ScopeFeed
  declare light?: boolean
  private readonly refresh = () => this.requestUpdate()
  override connectedCallback() {
    super.connectedCallback()
    this.feed?.addEventListener('reading', this.refresh)
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.feed?.removeEventListener('reading', this.refresh)
    super.disconnectedCallback()
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('feed')) {
      changes.get('feed')?.removeEventListener('reading', this.refresh)
      if (this.isConnected) this.feed?.addEventListener('reading', this.refresh)
    }
  }
  get reading() { return this.feed?.reading }
  protected override render() {
    const r = this.reading
    if (!r) return nothing
    const bins = this.light ? r.light : r.hues
    const maximum = Math.max(1, ...bins)
    const n = bins.length
    const path: string[] = []
    for (const [i, count] of bins.entries()) {
      // Squaring the height ratio gives the count ratio. A bar half as high holds
      // a quarter as many samples. Counts of 1, 4 and 16 draw at 23, 46 and 92
      // when 16 is the largest bin.
      const h = 92 * Math.sqrt(count / maximum)
      path.push('M' + (i + 0.5) + ' 100v-' + h.toFixed(2))
    }
    const total = r.samples.toLocaleString('en-US')
    const gray = (100 * r.neutrals).toFixed(1)
    const bright = (100 * r.highlights).toFixed(1)
    const label = this.light ? 'Scene luminance' : 'Scene hue distribution'
    return html`<svg viewBox=${'0 0 ' + n + ' 100'} preserveAspectRatio="none"
      role="img" aria-label=${label + ' · ' + total + ' samples, ' + gray + '% neutral and ' + bright + '% above SDR white'}>
      <defs>
        <linearGradient id="light" x2="1" y2="0"><stop stop-color="#5da6ec"/><stop offset="1" stop-color="#fff"/></linearGradient>
        <linearGradient id="rainbow" x2="1" y2="0">${[0, 60, 120, 180, 240, 300, 360].map(
          (h) => svg`<stop offset=${h / 360} stop-color=${'hsl(' + h + ' 95% 70%)'}/>`,
        )}</linearGradient>
      </defs>
      <path fill="none" stroke=${this.light ? 'url(#light)' : 'url(#rainbow)'} stroke-width=".8" d=${path.join('')}/>
    </svg>`
  }
}
customElements.define('color-scope', ColorScopeDisplay)

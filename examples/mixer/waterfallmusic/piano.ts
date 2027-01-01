import type { Hit } from '@waterfallmusic/sdk/devices/types'
import { bindTransportDisplay } from '@waterfallmusic/sdk/monitor'
import { pitchName } from '@waterfallmusic/sdk/scales'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'
import { css, html, LitElement, type PropertyValues } from 'lit'

const black = new Set([1, 3, 6, 8, 10])
const names = (notes: Set<number>) =>
  [...notes]
    .sort((a, b) => a - b)
    .map(pitchName)
    .join(' ') || '–'

/** The keyboard is a view of one point in the MIDI chain. The visible range
 * belongs to this window. Even notes outside it appear in the input readout. */
export class MusicPiano extends LitElement {
  static override properties = {
    transport: { attribute: false },
    channel: { type: Number },
    first: { state: true },
  }
  declare transport: MusicTransport
  declare channel: number
  private get bypassed() {
    return !!this.transport?.project.sequence.chainLayout(this.channel).bypassed.includes('piano')
  }
  declare private first: number
  private player?: MusicTransport['piano'] | undefined
  private held = new Map<string, () => void>()
  private score?: { revision: number; lap: number; notes: readonly Hit[] } | undefined
  private input = new Set<number>()
  private local = new Set<number>()
  private frame?: number | undefined

  constructor() {
    super()
    this.first = 48
    this.channel = 1
    bindTransportDisplay(this, this.paint)
  }
  override connectedCallback() {
    super.connectedCallback()
    window.addEventListener('blur', this.releaseAll)
    document.addEventListener('visibilitychange', this.onVisibilityChange)
  }
  override disconnectedCallback() {
    this.player?.removeEventListener('change', this.paint)
    this.player = undefined
    window.removeEventListener('blur', this.releaseAll)
    document.removeEventListener('visibilitychange', this.onVisibilityChange)
    this.releaseAll()
    if (this.frame !== undefined) cancelAnimationFrame(this.frame)
    this.frame = undefined
    super.disconnectedCallback()
  }
  protected override willUpdate(changes: PropertyValues) {
    if (changes.has('transport') || changes.has('channel') || this.bypassed) {
      this.releaseAll()
      this.score = undefined
    }
    if (this.isConnected && this.player !== this.transport?.piano) {
      this.player?.removeEventListener('change', this.paint)
      this.player = this.transport?.piano
      this.player?.addEventListener('change', this.paint)
    }
  }
  private readonly onVisibilityChange = () => {
    if (document.hidden) this.releaseAll()
  }
  private readonly releaseAll = () => {
    for (const release of this.held.values()) release()
    this.held.clear()
  }
  private up(id: string) {
    this.held.get(id)?.()
    this.held.delete(id)
  }
  private down(id: string, note: number) {
    if (!this.player || this.bypassed || this.held.has(id)) return
    this.held.set(id, this.player.press(this.channel, note))
  }
  private readonly paint = () => {
    const t = this.transport
    if (!t || !this.isConnected) return
    const input = new Set<number>()
    const local = new Set<number>()
    if (!this.bypassed) {
      if (t.playing) {
        const s = t.project.sequence
        const time = t.position
        const revision = s.scheduleVersion
        const lap = s.heardLap(time)
        if (this.score?.revision !== revision || this.score.lap !== lap) {
          const notes = s.laps(() => s.score(this.channel, 'piano').notes, lap, lap)[0]!
          this.score = { revision, lap, notes }
        }
        const tick = (s.patternTime(time) * s.tempo) / 15
        for (const h of this.score.notes) {
          if (h.at > tick) break
          if (h.at + h.length > tick) input.add(h.note)
        }
      }
      this.player?.read(this.channel, input, local)
      // Delays and gates also move while a key is played with the song stopped.
      if (!t.playing && this.player?.active && this.frame === undefined)
        this.frame = requestAnimationFrame(() => {
          this.frame = undefined
          this.paint()
        })
    }
    const same = (a: Set<number>, b: Set<number>) => a.size === b.size && [...a].every(n => b.has(n))
    if (same(input, this.input) && same(local, this.local)) return
    this.input = input
    this.local = local
    this.requestUpdate()
  }
  private shift(delta: number) {
    this.releaseAll()
    this.first += delta * 12
  }
  private key(note: number, offset: number, count: number, disabled: boolean) {
    const sharp = black.has(note % 12)
    const incoming = this.input.has(note)
    const played = this.local.has(note)
    const name = pitchName(note)
    const up = (e: PointerEvent) => this.up('pointer' + e.pointerId)
    return html`<button type="button" class=${sharp ? 'black' : 'white'} data-note=${note}
      style=${'left:' + (((offset - (sharp ? 0.32 : 0)) * 100) / count) + '%'}
      aria-label=${name} title=${name + ' · ' + note} aria-pressed=${incoming || played}
      ?data-input=${incoming} ?data-played=${played} ?disabled=${disabled}
      @pointerdown=${(e: PointerEvent) => {
        if (e.button !== 0) return
        e.preventDefault()
        const key = e.currentTarget as HTMLButtonElement
        key.setPointerCapture?.(e.pointerId)
        this.down('pointer' + e.pointerId, note)
      }}
      @pointerup=${up} @pointercancel=${up} @lostpointercapture=${up}
      @keydown=${(e: KeyboardEvent) => {
        if (e.key !== 'Enter' && e.key !== ' ') return
        e.preventDefault()
        e.stopPropagation()
        if (!e.repeat) this.down(e.key, note)
      }}
      @keyup=${(e: KeyboardEvent) => {
        if (e.key !== 'Enter' && e.key !== ' ') return
        e.preventDefault()
        e.stopPropagation()
        this.up(e.key)
      }}
      @blur=${() => {
        this.up('Enter')
        this.up(' ')
      }}>${note % 12 === 0 ? name : ''}</button>`
  }
  protected override render() {
    const last = Math.min(127, this.first + 24)
    const notes = Array.from({ length: last - this.first + 1 }, (_, i) => i + this.first)
    const count = notes.filter(n => !black.has(n % 12)).length
    const disabled = this.bypassed
    let offset = 0
    return html`<header>
      <div><span>In</span><output aria-label="Incoming notes">${names(this.input)}</output></div>
      <div class="played"><span>Keys</span><output aria-label="Played notes">${names(this.local)}</output></div>
      <nav aria-label="Keyboard range">
        <button type="button" aria-label="Octave down" ?disabled=${this.first === 0} @click=${() => this.shift(-1)}>−</button>
        <b>${pitchName(this.first)}–${pitchName(last)}</b>
        <button type="button" aria-label="Octave up" ?disabled=${this.first >= 108} @click=${() => this.shift(1)}>+</button>
      </nav>
    </header>
    <div class="keys" role="group" aria-label="Piano keys" style=${'--width:' + (100 / count) + '%'}>
      ${notes.map(note => {
        const key = this.key(note, offset, count, disabled)
        if (!black.has(note % 12)) offset++
        return key
      })}
    </div>`
  }

  static override styles = css`
    :host{display:block;container-type:inline-size;padding:8px 10px 12px;background:#13272c;
      color:#eef7f6;font:600 12px/1.3 system-ui,sans-serif;user-select:none}
    header,header div,nav{display:flex;align-items:center;gap:8px}
    header{padding-bottom:8px;flex-wrap:wrap}
    header div{flex:1 1 84px;color:#83ead1;min-width:0}
    header .played{color:#ffd18b}
    span{font-size:10px;letter-spacing:1px;text-transform:uppercase}
    output{font:600 13px/1.4 monospace;overflow-wrap:anywhere}
    nav{margin-left:auto;font-variant-numeric:tabular-nums}
    button{appearance:none;cursor:pointer;font:inherit;touch-action:none;border:1px solid #101e23}
    nav button{border:1px solid #527279;background:#203d44;color:#ecfffe;border-radius:5px;
      width:34px;height:32px;font-size:19px}
    button:disabled{opacity:.55;cursor:default}
    .keys{position:relative;height:clamp(94px,21cqi,148px);background:#101a20;border-top:3px solid #a94a48}
    .keys button{position:absolute;top:0;padding:0;display:flex;align-items:end;justify-content:center;
      border-radius:0 0 4px 4px;width:var(--width);padding-bottom:9px;font-size:clamp(9px,3cqi,12px)}
    .white{height:100%;background:linear-gradient(#bdc9c9,#fffdf2 25%,#eceae1);color:#465557;box-shadow:inset 0 -5px #bbc3c0}
    .keys .black{z-index:1;height:62%;width:calc(var(--width) * .64);background:linear-gradient(95deg,#374249,#0e1419 22%,#202a32 85%,#080d10);box-shadow:inset 0 -5px #040809,inset 0 -7px #505c60}
    .keys button[data-input]{background:#83ead1;color:#0c3632;box-shadow:inset 0 -4px #309c8b}
    .keys button[data-played]{background:#ffd18b;color:#422612;box-shadow:inset 0 -4px #c28137}
    .keys button[data-played][data-input]{background:linear-gradient(#83ead1 68%,#ffd18b 68%)}
    button:focus-visible{outline:3px solid #4c8ded;outline-offset:-4px}
    @media(hover:hover){button:hover:enabled{filter:brightness(.91)}}
    @media(pointer:coarse){nav button{width:40px;height:40px}}
    @container(width < 400px){header div{flex-basis:40%}nav{margin-inline:auto}}
  `
}
if (!customElements.get('music-piano')) customElements.define('music-piano', MusicPiano)

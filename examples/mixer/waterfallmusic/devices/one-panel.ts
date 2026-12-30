import type { MidiInputs, ControlSample } from '@waterfallsim/studio/controls/midi-input'
import { css, html, LitElement, nothing, type PropertyValues } from 'lit'
import { waveState, type WaveState } from '@waterfallmusic/sdk/devices/one-state'
import { isFavorite, setFavorite } from '@waterfallmusic/sdk/devices/one-history'
import { waveControls, waveStyles } from '@waterfallmusic/sdk/devices/one-controls'
import { WavePreview } from '@waterfallmusic/sdk/devices/one-preview'
import { idFor, type WaveRow } from '@waterfallmusic/sdk/devices/one-model'
import type { StepSequence } from '@waterfallmusic/sdk/sequence'

const keys = 'awsedftgyhujk'
const size = 8
const unique = (items: string[]) => Array.from(new Set(items.filter(Boolean))).sort()

class OneWavePanel extends LitElement {
  static override properties = {
    sequence: { attribute: false },
    channel: { type: Number },
    concertA: { type: Number },
    tempo: { type: Number },
    input: { attribute: false },
  }
  declare sequence: StepSequence
  declare channel: number
  declare concertA: number
  declare tempo: number
  declare input: MidiInputs | undefined
  private unsubscribe: (() => void) | undefined
  private scope = { zoom: 1, height: 1, channel: 0 }
  private routing = false
  private audition = false
  private wheel = 0
  private bend = 0
  private readonly sustained = new Set<string>()
  private pedal = false
  private live(bend: number, wheel: number) {
    this.wheel = wheel
    this.bend = bend
    this.preview.expression(bend, wheel)
    this.requestUpdate()
  }
  private readonly center = () => this.live(0, this.wheel)
  private readonly listen = (sample: ControlSample | undefined) => {
    if (!this.audition) return
    if (!sample) {
      this.stop()
      return
    }
    const [, , part, ctl] = sample.source.split(':')
    if (Number(part) !== this.channel || !ctl || !this.state?.audio) return
    const v = sample.level
    if (ctl === 'cc120' || ctl === 'cc123') {
      this.stop()
      return
    }
    if (ctl === 'cc64') {
      this.pedal = v >= 0.5
      if (!this.pedal) {
        for (const key of this.sustained) this.preview.up(key)
        this.sustained.clear()
      }
    } else if (ctl === 'cc1') this.live(this.bend, 100 * v)
    else if (ctl === 'bend+' || ctl === 'bend-') this.live((ctl === 'bend+' ? 100 : -100) * v, this.wheel)
    else if (ctl.startsWith('note')) {
      const key = sample.source
      if (v > 0 && !this.sequence.chain(this.channel).bypassed.includes('onewave')) {
        this.sustained.delete(key)
        const midi = Number(ctl.slice(4))
        this.pressed.set(key, midi - this.state.patch.root! - 12 * this.octave)
        this.preview.down(key, midi, Math.round(127 * v))
      } else if (this.pressed.delete(key)) {
        if (this.pedal) this.sustained.add(key)
        else this.preview.up(key)
      }
      this.requestUpdate()
    }
  }
  private state: WaveState | undefined
  private readonly preview = new WavePreview()
  private query = ''
  private bank = ''
  private pack = ''
  private page = 0
  private octave = 0
  private velocity = 106
  private readonly pressed = new Map<string, number>()
  private readonly stop = () => {
    this.pressed.clear()
    this.sustained.clear()
    this.pedal = false
    this.live(0, 0)
    this.preview.stop()
    this.requestUpdate()
  }
  private readonly refresh = () => {
    const s = this.state
    if (s?.audio) this.preview.load(s.patch, s.audio, this.concertA, this.tempo)
    else this.stop()
    this.requestUpdate()
  }
  private detach() {
    this.state?.removeEventListener('change', this.refresh)
    this.state?.removeEventListener('stop', this.stop)
    this.state = undefined
    this.pressed.clear()
    this.unsubscribe?.()
    this.unsubscribe = undefined
    this.bend = this.wheel = 0
    this.pedal = this.audition = false
    this.sustained.clear()
    this.preview.close()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (!this.state || changed.has('sequence') || changed.has('channel')) {
      this.detach()
      const state = waveState(this.sequence, this.channel)
      this.state = state
      state.addEventListener('change', this.refresh)
      state.addEventListener('stop', this.stop)
      if (!state.rows.length && !state.busy) void state.hydrate()
      this.refresh()
    } else if (changed.has('concertA') || changed.has('tempo')) this.refresh()
    if (changed.has('input') || !this.unsubscribe) {
      this.unsubscribe?.()
      this.unsubscribe = this.input?.monitor(this.listen)
    }
  }
  override focus(options?: FocusOptions) {
    this.renderRoot.querySelector<HTMLElement>('.instrument')?.focus(options)
  }
  protected override firstUpdated() {
    this.dispatchEvent(new Event('one-wave-opened', { bubbles: true, composed: true }))
  }
  override connectedCallback() {
    super.connectedCallback()
    window.addEventListener('blur', this.stop)
    window.addEventListener('keyup', this.keyUp)
    this.requestUpdate()
  }
  override disconnectedCallback() {
    window.removeEventListener('blur', this.stop)
    window.removeEventListener('keyup', this.keyUp)
    this.detach()
    super.disconnectedCallback()
  }
  private down(key: string, index: number) {
    const s = this.state
    if (!s?.audio || this.pressed.has(key)) return
    this.pressed.set(key, index)
    this.preview.down(
      key,
      Math.max(0, Math.min(127, s.patch.root! + index + this.octave * 12)),
      this.velocity,
    )
    this.requestUpdate()
  }
  private up(key: string) {
    if (!this.pressed.delete(key)) return
    this.preview.up(key)
    this.requestUpdate()
  }
  private readonly keyUp = (e: KeyboardEvent) => {
    if (e.key === '[' || e.key === ']') this.center()
    this.up(e.code)
  }
  private keyboard(e: KeyboardEvent) {
    if (
      (e.target instanceof HTMLInputElement && ['search', 'number'].includes(e.target.type)) ||
      e.target instanceof HTMLSelectElement
    )
      return
    if (e.key === 'Escape') {
      e.stopPropagation()
      this.stop()
      return
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault()
      e.stopPropagation()
      void (e.shiftKey ? this.state?.redo() : this.state?.undo())
      return
    }
    if (e.altKey || e.ctrlKey || e.metaKey) return
    if (e.key === '[' || e.key === ']') {
      e.preventDefault()
      e.stopPropagation()
      this.live(e.key === '[' ? -100 : 100, this.wheel)
      return
    }
    const index = keys.indexOf(e.key.toLowerCase())
    if (index < 0) return
    e.preventDefault()
    e.stopPropagation()
    if (!e.repeat) this.down(e.code, index)
  }
  private changeFilter(e: Event) {
    const target = e.target as HTMLInputElement
    if (target.type === 'search') this.query = target.value
    else if (target.getAttribute('aria-label') === 'Pack') this.pack = target.value
    else this.bank = target.value
    this.page = 0
    this.requestUpdate()
  }
  private select(row: WaveRow | undefined) {
    if (!row) return
    this.stop()
    this.octave = 0
    void this.state?.select(row)
  }
  private keyboardRow() {
    return html`<div class="keyboard">
     <div class="row">
       <button aria-label="Octave down" ?disabled=${this.octave <= -2} @click=${() => {
         this.octave--
         this.requestUpdate()
       }}>−</button>
       <span>KEYS ${this.octave > 0 ? '+' : ''}${this.octave}</span>
       <button aria-label="Octave up" ?disabled=${this.octave >= 2} @click=${() => {
         this.octave++
         this.requestUpdate()
       }}>+</button>
       <label>Strike <input type="range" min="1" max="127" aria-label="Strike strength" .value=${String(this.velocity)}
       @input=${(e: Event) => {
         this.velocity = (e.target as HTMLInputElement).valueAsNumber
         this.requestUpdate()
       }}>${this.velocity}</label>
       <label title="Hold [ or ] to bend the preview. Release to center.">Bend
        <input aria-label="Pitch bend" type="range" min="-100" max="100" .value=${String(this.bend)}
         @input=${(e: Event) => this.live((e.target as HTMLInputElement).valueAsNumber, this.wheel)}
         @pointerup=${this.center} @pointercancel=${this.center} @blur=${this.center} @keyup=${this.center}>
         ${+((this.bend * (this.state?.patch.bendRange ?? 2)) / 100).toFixed(1)} st</label>
       <label>Mod <input type="range" min="0" max="100" aria-label="Mod wheel" .value=${String(this.wheel)}
         @input=${(e: Event) => this.live(this.bend, (e.target as HTMLInputElement).valueAsNumber)}></label>
       ${
         this.input
           ? html`<button aria-label="MIDI audition" title="Preview an enabled controller on this channel" aria-pressed=${this.audition}
        @click=${() => {
          this.stop()
          this.audition = !this.audition
          this.requestUpdate()
        }}>MIDI audition</button>`
           : nothing
       }
       <button aria-label="Stop all" class="stop" @click=${this.stop}>■ Stop all</button>
     </div>
     <div class="notes">${Array.from(keys, (letter, i) => {
       const b = 'wetyu'.includes(letter)
       const offset = Array.from(keys.slice(0, i)).filter(c => !'wetyu'.includes(c)).length
       return html`<button class=${b ? 'sharp' : 'natural'} style=${b ? 'left:' + offset * 12.5 + '%' : ''}
         aria-label=${'Play ' + letter.toUpperCase()} data-note=${i} ?data-held=${[...this.pressed.values()].includes(i)}
         @pointerdown=${(e: PointerEvent) => {
           if (e.button) return
           const el = e.currentTarget as HTMLElement
           el.setPointerCapture(e.pointerId)
           el.focus({ preventScroll: true })
           this.down('p' + e.pointerId, i)
         }}
         @lostpointercapture=${(e: PointerEvent) => this.up('p' + e.pointerId)}
         @pointerup=${(e: PointerEvent) => this.up('p' + e.pointerId)}
         @pointercancel=${(e: PointerEvent) => this.up('p' + e.pointerId)}
         @keydown=${(e: KeyboardEvent) => {
           if (e.key === 'Enter' || e.key === ' ') {
             e.preventDefault()
             if (!e.repeat) this.down(e.code, i)
           }
         }}
       >${letter.toUpperCase()}</button>`
     })}</div>
   </div>`
  }
  protected override render() {
    const s = this.state
    if (!s) return nothing
    const row = s.row,
      p = s.patch,
      rows = s.rows,
      id = idFor(p)
    const tokens = this.query.trim().toLowerCase().split(/\s+/).filter(Boolean)
    const filtered = rows.filter(
      r =>
        (!this.pack || r.pack === this.pack) &&
        (!this.bank || (this.bank === 'stars' ? isFavorite(r.id) : r.bank === this.bank)) &&
        (!tokens.length ||
          tokens.every(t =>
            (r.title + ' ' + r.pack + ' ' + r.family + ' ' + (r.bank ?? '')).toLowerCase().includes(t),
          )),
    )
    const last = Math.max(0, Math.ceil(filtered.length / size) - 1)
    const page = Math.min(this.page, last)
    const index = filtered.findIndex(r => r.id === id)
    const navigate = (delta: number) => {
      const next = index < 0 ? 0 : index + delta
      this.page = Math.floor(next / size)
      this.select(filtered[next])
    }
    return html`<section class="instrument" @keydown=${this.keyboard} tabindex="0" aria-label="One Wave sampler">
     <aside>
       <div class="row"><strong>Legowelt</strong><span class="count">${filtered.length.toLocaleString('en-US')} ${filtered.length === 1 ? 'sound' : 'sounds'}</span></div>
       <input type="search" aria-label="Search presets" placeholder="Find a sound or pack…" @input=${this.changeFilter}>
       <div class="filters">
       <select aria-label="Pack" @change=${this.changeFilter}><option value="">All packs</option>${unique(rows.map(r => r.pack)).map(x => html`<option value=${x}>${x}</option>`)}</select>
       <select aria-label="Bank" @change=${this.changeFilter}><option value="">All banks</option><option value="stars">Favorites</option>${unique(rows.map(r => r.bank ?? '')).map(x => html`<option value=${x}>${x}</option>`)}</select>
       </div>
       <div class="sounds">${filtered.slice(page * size, (page + 1) * size).map(
         r => html`<button data-id=${r.id} title=${r.title} aria-pressed=${id === r.id} @click=${() => this.select(r)}>
       <b>${isFavorite(r.id) ? '★ ' : ''}${r.title}</b><small>${r.bank}  ·  ${r.seconds.toFixed(2)} s</small></button>`,
       )}
       ${filtered.length ? nothing : html`<p>${s.busy ? 'Loading…' : 'No matching sounds'}</p>`}</div>
       <div class="row pages"><button aria-label="Previous page" ?disabled=${!page} @click=${() => {
         this.page = page - 1
         this.requestUpdate()
       }}>‹</button>
       <span>${filtered.length ? page + 1 : 0} / ${filtered.length ? last + 1 : 0}</span>
       <button aria-label="Next page" ?disabled=${page >= last} @click=${() => {
         this.page = page + 1
         this.requestUpdate()
       }}>›</button></div>
       <div class="identity"><b>ONE WAVE</b><small>[  /  ] · Bend pitch</small><small>A – K · Play notes</small><small>Esc · Stop all</small></div>
     </aside>
     <main>
      <div class="head">
       <div class="title" data-active=${s.audio ? id : nothing}><small>${row ? row.bank + '  /  ' + row.pack : 'ONE WAVE'}</small>
       <h2 title=${row?.title ?? id}>${row?.title ?? (s.busy ? 'Preparing…' : id)}</h2></div>
       <div class="row tools">
       <button aria-label="Previous sound" ?disabled=${index < 1} @click=${() => navigate(-1)}>←</button>
       <button aria-label="Next sound" ?disabled=${!filtered.length || index === filtered.length - 1} @click=${() => navigate(1)}>→</button>
       <button aria-label="Favorite" aria-pressed=${isFavorite(id)} @click=${() => {
         setFavorite(id, !isFavorite(id))
         this.requestUpdate()
       }}>${isFavorite(id) ? '★' : '☆'}</button>
       <button aria-label="Undo" ?disabled=${!s.history.canUndo || s.busy} @click=${() => s.undo()}>Undo</button>
       <button aria-label="Redo" ?disabled=${!s.history.canRedo || s.busy} @click=${() => s.redo()}>Redo</button>
       <button aria-label="Reset" ?disabled=${!s.audio} @click=${() => s.reset()}>Reset</button>
       </div>
      </div>
      ${s.error ? html`<div class="error" role="alert">${s.error} <button @click=${() => s.hydrate()}>Retry</button></div>` : s.busy ? html`<small role="status">Loading recording…</small>` : nothing}
      ${waveControls(
        p,
        s.audio,
        changes => s.edit(changes),
        this.scope,
        scope => {
          this.scope = scope
          this.requestUpdate()
        },
        this.routing,
        active => {
          this.routing = active
          this.requestUpdate()
        },
      )}
      ${this.keyboardRow()}
      <footer>${row?.credit ?? ''}${row?.pack === 'roland-juno106' ? ' · ©2012 Pacific Micro International Software' : ''} · Local library</footer>
     </main>
   </section>`
  }
  static override styles = [
    css`
 :host{display:block;flex:1 0 100%;max-width:100%;min-width:0;container-type:inline-size;color:#edf9f5;font:13px/1.34 system-ui,sans-serif;color-scheme:dark}
 *{box-sizing:border-box}button,input,select{font:inherit;min-width:0}button,select,input[type=search]{background:#183338;color:inherit;border:1px solid #36595c;border-radius:5px;padding:5px 8px;min-height:29px}
 button,select{cursor:pointer}button:hover:not(:disabled){border-color:#9ceacc}button:disabled{opacity:.4;cursor:default}
 button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid #ffcf69;outline-offset:1px}button[aria-pressed=true]{background:#93edc8;color:#0c2828}
 .instrument{display:grid;grid-template-columns:minmax(184px,19%) minmax(0,1fr);border:1px solid #36585c;border-radius:9px;background:#0d252a;overflow:hidden;outline:none}
 aside,main{padding:14px;min-width:0}aside{background:#102e32;display:flex;flex-direction:column;gap:9px;border-right:1px solid #345456}
 main{display:flex;flex-direction:column;gap:10px}
 .row,.head{display:flex;gap:5px;align-items:center;flex-wrap:wrap}.head,.pages{justify-content:space-between}.head{gap:10px}
 strong{font-size:17px;letter-spacing:-.04em}.count,.row span,footer,small,label{color:#a7c8c5;font:11px/1.45 ui-monospace,monospace}.count,.stop{margin-left:auto}
 .filters{display:grid;grid-template-columns:1fr 1fr;gap:5px}select{max-width:100%;text-overflow:ellipsis;padding:5px;font-size:12px}
 .sounds{flex:0 0 auto;display:flex;flex-direction:column;gap:2px;min-width:0}
 .sounds button{min-height:60px;text-align:left;display:block;background:none;border-color:transparent;border-bottom-color:#294749;border-radius:4px;padding:6px 8px;width:100%;line-height:1.5}
 .sounds button[aria-pressed=true]{background:#9aefce;color:#102d2c}.sounds button[aria-pressed=true] small{color:#29544b}
 .sounds b,.sounds small,h2{white-space:nowrap;overflow:hidden;display:block;text-overflow:ellipsis}
 .pages button{font-size:19px;padding:0 13px}.title{flex:1 1 170px;min-width:0}.title small{text-transform:uppercase;letter-spacing:.08em;color:#95eac9}
 h2{font-size:clamp(17px,2.3cqi,26px);margin:2px 0 0;letter-spacing:-.04em;line-height:1.2}
 .tools button{font-size:12px;padding:4px 9px}.tools button:nth-child(-n+3){font-size:17px;line-height:1}
 .keyboard{margin-top:auto;border-top:1px solid #345456;padding-top:8px}.keyboard .row{margin-bottom:8px}
 label{display:flex;align-items:center;gap:5px}label input{width:80px;accent-color:#94ecc6}
 .stop{color:#9aefce}.notes{position:relative;display:flex;height:66px;gap:2px;user-select:none}
 .notes button{display:flex;align-items:end;justify-content:center;touch-action:none;font:bold 11px monospace;border:0;padding:4px}
 .notes .natural{flex:1;color:#122a2d;background:#f0f2e6;box-shadow:inset 0 -3px #a1b9b1}
 .notes .sharp{position:absolute;top:0;height:58%;width:7.6%;transform:translateX(-50%);color:white;background:#153033;box-shadow:inset 0 -3px #030c10}
 .notes button[data-held]{background:#ffcf61;color:#102d2c}
 .identity{display:grid;gap:4px;margin-top:auto;border-top:1px solid #345456;padding:14px 2px 0}.identity b{font:700 12px/1.5 ui-monospace,monospace;letter-spacing:.14em;color:#95eac9}
 @container(width<750px){.identity{display:none}}
 footer{font-size:10px}.error{color:#ffc699}
 @container(width<750px){.instrument{grid-template-columns:1fr}aside{border-right:0;border-bottom:1px solid #345456}aside,main{padding:9px}.sounds{max-height:128px;overflow:auto}.sounds button{min-height:49px}.tools button{padding:4px 7px}.keyboard label{order:3}.notes{height:72px}}
 `,
    waveStyles,
  ]
}
customElements.define('one-wave-panel', OneWavePanel)

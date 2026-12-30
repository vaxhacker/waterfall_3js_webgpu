import type { MidiInputs, ControlSample } from '@waterfallsim/studio/controls/midi-input'
import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { waveState, type WaveState } from '@waterfallmusic/sdk/devices/one-state'
import { Programs } from '@waterfallmusic/sdk/devices/one-programs'
import { faceStyles } from '@waterfallmusic/sdk/devices/one-face'
import { RotaryDrag } from '@waterfallsim/studio/ui/rotary'
import { waveControls, waveStyles } from '@waterfallmusic/sdk/devices/one-controls'
import { WavePreview } from '@waterfallmusic/sdk/devices/one-preview'
import { type WaveRow } from '@waterfallmusic/sdk/devices/one-model'
import type { StepSequence } from '@waterfallmusic/sdk/sequence'

const keys = 'awsedftgyhujk'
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
  private watched?: StepSequence | undefined
  private canPlay = true
  private readonly onSequence = () => {
    const active = this.enabled()
    if (active !== this.canPlay) {
      this.canPlay = active
      if (!active) this.stop()
      this.requestUpdate()
    }
  }
  private unsubscribe: (() => void) | undefined
  private scope = { zoom: 1, height: 1, channel: 0 }
  private routing = false
  private audition = false
  private readonly rotary = new RotaryDrag()
  private readonly programs = new Programs(
    this,
    r => this.select(r),
    () => this.enabled(),
  )
  private enabled() {
    const part = this.sequence.channel(this.channel)
    return (
      !part.mute &&
      (part.solo || !Array.from({ length: 16 }, (_, i) => i + 1).some(n => this.sequence.channel(n).solo)) &&
      !this.sequence.chain(this.channel).bypassed.includes('onewave')
    )
  }
  private pressure = 0
  private wheel = 0
  private hardwareBend = 0
  private readonly bendKeys = new Map<string, number>()
  private get bend() {
    return [...this.bendKeys.values()].at(-1) ?? this.hardwareBend
  }
  private readonly sustained = new Set<string>()
  private pedal = false
  private express() {
    this.preview.expression(this.bend, this.wheel, this.pressure)
  }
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
    } else if (ctl === 'pressure') {
      this.pressure = v
      this.express()
    } else if (ctl === 'cc1') {
      this.wheel = 100 * v
      this.express()
    } else if (ctl === 'bend+' || ctl === 'bend-') {
      this.hardwareBend = (ctl === 'bend+' ? 100 : -100) * v
      this.express()
    } else if (ctl.startsWith('note')) {
      const key = sample.source
      if (v > 0 && this.enabled()) {
        this.sustained.delete(key)
        const midi = Number(ctl.slice(4))
        this.pressed.add(key)
        this.preview.down(key, midi, Math.round(127 * v))
      } else if (this.pressed.delete(key)) {
        if (this.pedal) this.sustained.add(key)
        else this.preview.up(key)
      }
    }
  }
  private state: WaveState | undefined
  private readonly preview = new WavePreview()
  private readonly pressed = new Set<string>()
  private readonly stop = () => {
    this.programs.cancel()
    this.pressure = 0
    this.pressed.clear()
    this.sustained.clear()
    this.pedal = false
    this.hardwareBend = this.wheel = 0
    this.bendKeys.clear()
    this.express()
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
    this.watched?.removeEventListener('change', this.onSequence)
    this.watched = undefined
    this.programs.dispose()
    this.rotary.end()
    this.pressure = 0
    this.state?.removeEventListener('change', this.refresh)
    this.state?.removeEventListener('stop', this.stop)
    this.state = undefined
    this.pressed.clear()
    this.unsubscribe?.()
    this.unsubscribe = undefined
    this.hardwareBend = this.wheel = 0
    this.bendKeys.clear()
    this.pedal = this.audition = false
    this.sustained.clear()
    this.preview.close()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (!this.state || changed.has('sequence') || changed.has('channel')) {
      this.detach()
      const state = waveState(this.sequence, this.channel)
      this.state = state
      this.watched = this.sequence
      this.canPlay = this.enabled()
      this.sequence.addEventListener('change', this.onSequence)
      state.addEventListener('change', this.refresh)
      state.addEventListener('stop', this.stop)
      if (!state.rows.length && !state.busy) void state.hydrate()
      this.refresh()
    } else if (changed.has('concertA') || changed.has('tempo')) this.refresh()
    if (changed.has('input') || !this.unsubscribe) {
      if (changed.has('input') && this.audition) {
        this.stop()
        this.audition = false
      }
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
    if (!s?.audio || this.pressed.has(key) || !this.enabled()) return
    this.pressed.add(key)
    this.preview.down(key, Math.max(0, Math.min(127, s.patch.root! + index)), 106)
  }
  private up(key: string) {
    if (!this.pressed.delete(key)) return
    this.preview.up(key)
  }
  private readonly keyUp = (e: KeyboardEvent) => {
    if (this.bendKeys.delete(e.code)) this.express()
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
      this.bendKeys.set(e.code, e.key === '[' ? -100 : 100)
      this.express()
      return
    }
    if (e.key.length !== 1) return
    const index = keys.indexOf(e.key.toLowerCase())
    if (index < 0) return
    e.preventDefault()
    e.stopPropagation()
    if (!e.repeat) this.down(e.code, index)
  }
  private select(row: WaveRow | undefined) {
    if (!row) return
    this.stop()
    void this.state?.select(row)
  }
  protected override render() {
    const s = this.state
    if (!s) return nothing
    const row = s.row,
      p = s.patch
    return html`<section class="instrument" @keydown=${this.keyboard} tabindex="0" aria-label="One Wave sampler">
     <main>
      ${this.programs.bar(s, this.concertA, this.tempo)}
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
        this.rotary,
        this.tempo,
      )}
      <footer>${row?.credit ?? ''}${row?.pack === 'roland-juno106' ? ' · ©2012 Pacific Micro International Software' : ''} · Local library
      <span class="connections">
       ${this.canPlay ? nothing : html`<small role="status">Audition muted</small>`}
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
     <button class="launch" aria-label="Open MIDI Piano" @click=${() => this.dispatchEvent(new CustomEvent('open-midi-piano', { bubbles: true, composed: true, detail: this.channel }))}>MIDI Piano ↗</button>
      </span></footer>
     </main>
   </section>`
  }
  static override styles = [waveStyles, faceStyles]
}
customElements.define('one-wave-panel', OneWavePanel)

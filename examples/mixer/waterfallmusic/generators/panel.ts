import { illustratedDial } from '@waterfallmusic/sdk/illustrated'
import { faces } from '@waterfallmusic/sdk/constellation/faces/bank'
import { instrumentSurface } from '@waterfallmusic/sdk/constellation/faces/surface'
import {
  trim as patternTrim,
  programs as patternPrograms,
} from '@waterfallmusic/sdk/constellation/faces/controls'
import { clipBytes } from '@waterfallmusic/sdk/generators/clip'
import { css, html, svg, unsafeCSS } from 'lit'
import { dialField } from '@waterfallsim/studio/ui/panel-dial'
import millraceStyles from './millrace.css'
import valley from './millrace.svg' with { type: 'text' }
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { trim, parameters, programs } from '@waterfallmusic/sdk/generators/controls'
import { channelHeading } from '@waterfallmusic/sdk/channel-title'
import { SequencePanel } from '@waterfallmusic/sdk/panel'
import type { StepSequence } from '@waterfallmusic/sdk/sequence'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'
import type { Hit, Patch } from '@waterfallmusic/sdk/generators/types'
import {
  generatorPreview,
  generatorIds,
  generators,
  generatorDefaults,
  type GeneratorId,
} from '@waterfallmusic/sdk/generators/bank'

function downloadClip(model: string, notes: Hit[], length: number, tempo: number, channel: number) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([clipBytes(notes, length, tempo, channel)], { type: 'audio/midi' }))
  a.download = model + '.mid'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}

function roll(notes: Hit[], length: number, position: number) {
  const lo = Math.min(...notes.map(n => n.note), 127)
  const range = Math.max(7, Math.max(...notes.map(n => n.note)) - lo)
  const unit = 600 / length
  return html`<svg viewBox="0 0 600 56" width="100%" aria-label=${notes.length + ' generated notes before MIDI effects'}
    role="img" style="display:block;background:#0a0d11;color:var(--accent)">
    ${Array.from({ length }, (_, i) => svg`<path d=${'M' + i * unit + ' 0v56'} stroke="#fff" opacity=${i % 4 ? 0.07 : 0.24} />`)}
    ${notes.map(
      n => svg`<rect x=${n.at * unit} y=${48 - (44 * (n.note - lo)) / range} fill="currentColor"
       width=${Math.max(1.5, n.length * unit - 1)} height="4" rx="1" opacity=${0.3 + (0.7 * n.velocity) / 127}/>`,
    )}
    ${position >= 0 ? svg`<path d=${'M' + position * unit + ' 0v56'} stroke="#fff" stroke-width="1.5"/>` : null}
  </svg>`
}

export class GeneratorPanel extends SequencePanel {
  static override styles = [
    trim,
    millraceStyles,
    css`
    .mr header {background-image:url("data:image/svg+xml,${unsafeCSS(encodeURIComponent(valley))}")}
    .generator-strip {display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px var(--pad);font:bold 12px monospace}
    .generator-strip span {overflow-wrap:anywhere}
    .generator-strip button {font-weight:600}
    .generator-strip button[aria-pressed=true] {background:#8debd4;color:#0b2824}
  `,
  ]
  static override properties = {
    sequence: { attribute: false },
    transport: { attribute: false },
    model: { attribute: false },
    channel: { attribute: false },
    track: { attribute: false },
    titled: { type: Boolean },
  }
  declare transport: MusicTransport
  declare model: GeneratorId
  /** Stay on this MIDI channel. Without one the editor follows the selected channel. */
  declare channel?: number | undefined
  /** The PX track to show, when more than one plays on the channel. */
  declare track?: number | undefined
  /** The titlebar around it shows the power and the presets. */
  declare titled?: boolean
  private preview?: {
    sequence: StepSequence
    version: number
    track: number
    model: GeneratorId
    bar: number
    input: Hit[]
    notes: Hit[]
  }
  constructor() {
    super()
    new VisibleMeter(this, 50, () => !!this.transport?.playing)
  }
  private clockChange = () => this.requestUpdate()
  override connectedCallback() {
    super.connectedCallback()
    this.sequence?.addEventListener('generator-patch', this.clockChange)
    this.transport?.addEventListener('change', this.clockChange)
    this.transport?.project.addEventListener('change', this.clockChange)
  }
  override disconnectedCallback() {
    this.sequence?.removeEventListener('generator-patch', this.clockChange)
    this.transport?.removeEventListener('change', this.clockChange)
    this.transport?.project.removeEventListener('change', this.clockChange)
    super.disconnectedCallback()
  }
  protected override render() {
    const { sequence, model, transport } = this
    const spec = generators[model]!
    if (!spec || !sequence || !transport) return html``
    const channel = this.channel ?? sequence.selectedChannel
    const track = this.track ?? sequence.sourceOn(channel)
    if (!track) return html`<p>No source assigned to MIDI channel ${channel} in this song.</p>`
    const heading = channelHeading(transport.project, channel)
    const state = sequence.generator(track)
    const active = state.active === model
    const patch = state.patches[model] ?? generatorDefaults(spec)
    const position = active && transport.playing ? transport.position : 0
    const tick = sequence.generatorPosition(position)
    const bar = patch.stepSource ? sequence.barNumber(position) - 1 : 0
    const version = sequence.version + sequence.performanceVersion
    if (
      this.preview?.sequence !== sequence ||
      this.preview.version !== version ||
      this.preview.track !== track ||
      this.preview.model !== model ||
      this.preview.bar !== bar
    ) {
      const source = { active: model, patches: { [model]: patch } }
      this.preview = {
        sequence,
        version,
        track,
        model,
        bar,
        ...generatorPreview(sequence, track, source, bar),
      }
    }
    const { notes, input } = this.preview
    const label = state.active ? generators[state.active]!.title : 'Steps'
    const change = (edits: Patch) => {
      const current = sequence.generator(track)
      current.patches[model] = { ...(current.patches[model] ?? generatorDefaults(spec)), ...edits }
      sequence.setGenerator(track, current)
      this.requestUpdate()
    }
    if (spec.integrated) {
      const source = active ? (state.layer ? 'both' : 'phrase') : (state.active ?? 'steps')
      const selectSource = (event: Event) => {
        const value = (event.currentTarget as HTMLSelectElement).value
        sequence.setGenerator(track, {
          ...sequence.generator(track),
          active: value === 'steps' ? null : model,
          layer: value === 'both',
        })
      }
      const actions = html`<div class="switches">
        <select aria-label="Pattern source" @change=${selectSource}>
          ${!active && state.active ? html`<option selected disabled>${label}</option>` : null}
          ${
            // On a track, Steps only would take this device away.
            this.titled
              ? null
              : html`<option value="steps" .selected=${source === 'steps'}>Steps only</option>`
          }
          <option value="phrase" .selected=${source === 'phrase'}>Phrase only</option>
          <option value="both" .selected=${source === 'both'}>Phrase + steps</option>
        </select>
        <button @click=${() => downloadClip(model, notes, sequence.length, sequence.tempo, channel)}>Export .mid</button>
      </div>`
      const face = spec.face({
        html,
        svg,
        illustratedDial,
        patch,
        change,
        tick,
        length: sequence.length,
        notes,
        dialField,
        playing: active && transport.playing,
        actions,
        titled: this.titled,
      })
      return html`<article style=${'--accent:' + spec.accent}><div class="scope">${face}</div></article>`
    }
    const muted = !sequence.enabled(track) || !sequence.track(track).velocityScale
    const detail = roll(notes, sequence.length, active && transport.playing ? tick : -1)
    const actions = html`<button ?disabled=${!active} aria-pressed=${active && !!state.layer}
      @click=${() => sequence.setGenerator(track, { ...state, layer: !state.layer })}>Layer steps</button>
      <button @click=${() => downloadClip(model, notes, sequence.length, sequence.tempo, channel)}>Export .mid</button>`
    const toggle = () => sequence.setGenerator(track, { ...state, active: active ? null : model })
    if (spec.sharedFace) {
      const art = spec.face({
        html,
        svg,
        illustratedDial,
        patch,
        change,
        tick,
        length: sequence.length,
        notes,
        input,
        patternFace: faces[spec.sharedFace]!,
      })
      return html`<style>${patternTrim.cssText}</style>${instrumentSurface({
        spec,
        dials: spec.dials,
        patch,
        change,
        on: active,
        toggle,
        titled: this.titled,
        art,
        alert: active && muted ? 'Muted' : '',
        inlet: html`<span>${heading}</span>`,
        programs: patternPrograms(spec, patch, change),
        performance: html`<div class="switches track">${detail}${actions}</div>`,
      })}`
    }
    return html`<article style=${'--accent:' + spec.accent}>
      <div class="generator-strip">
        <span>${heading}</span>
        ${
          this.titled
            ? null
            : html`<button aria-pressed=${active} aria-label="Generator" title=${active ? 'Return to steps' : 'Replace ' + label + ' on channel ' + channel}
          @click=${toggle}>
          ${active ? 'On' : 'Enable'}</button>`
        }
      </div>
      <div class="scope">${spec.face({ html, svg, illustratedDial, patch, change, tick, length: sequence.length, notes })}</div>
      <div class="status">${
        !active ? 'Preview · ' + label : muted ? 'Muted' : transport.playing ? 'Playing' : 'Ready'
      } · ${sequence.tempo} BPM
        <span>${notes.length} notes / ${sequence.length} steps</span>
      </div>
      ${detail}
      <div class="parameters">${parameters(spec.dials, patch, change)}</div>
      ${this.titled ? null : programs(spec.presets, patch, v => change({ ...generatorDefaults(spec), ...v }))}
      <div class="switches">${actions}</div>
    </article>`
  }
}
if (!customElements.get('music-generator')) customElements.define('music-generator', GeneratorPanel)
export function generatorApps(sequence: StepSequence, transport: MusicTransport): DesktopApp[] {
  return generatorIds.map(id => ({
    id: 'generate-' + id,
    title: generators[id]!.title,
    description: 'MIDI generator',
    icon: 'sliders',
    width: generators[id]!.width ?? 690,
    view: () =>
      html`<music-generator .model=${id} .sequence=${sequence} .transport=${transport}></music-generator>`,
  }))
}

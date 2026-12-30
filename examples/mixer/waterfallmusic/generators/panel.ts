import { dialField } from '@waterfallsim/studio/ui/panel-dial'
import { channelRouting, routingStyles } from '@waterfallmusic/sdk/midi-routing'
import { indexedSelect } from '@waterfallsim/sdk/controls'
import { clipBytes } from '@waterfallmusic/sdk/generators/clip'
import { css, html, svg, unsafeCSS } from 'lit'
import millraceStyles from './millrace.css'
import valley from './millrace.svg' with { type: 'text' }
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { trim, parameters, programs } from '@waterfallsim/studio/ui/constellation/controls'
import { SequencePanel } from '@waterfallmusic/sdk/panel'
import { channelNumbers, type StepSequence } from '@waterfallmusic/sdk/sequence'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'
import type { Hit, Patch } from '@waterfallmusic/sdk/generators/types'
import {
  generate,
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
  return html`<svg viewBox="0 0 600 56" width="100%" aria-label=${notes.length + ' generated notes before track processing'}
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
    routingStyles,
    millraceStyles,
    css`
    .mr header {background-image:url("data:image/svg+xml,${unsafeCSS(encodeURIComponent(valley))}")}

    .generator-strip {
      display:grid;
      grid-template-columns: 1fr 1fr 1.5fr 1.6fr auto;
      align-items:end;
      gap:8px;
      padding:8px var(--pad);
      background:#111e25;
    }
    .generator-strip button {font-weight:600}
    .generator-strip select {padding-inline:5px 16px;font-size:12px}
    .generator-strip button[aria-pressed=true] {background:#8debd4;color:#0b2824}
    @container (width < 525px) {
      .generator-strip {grid-template-columns:1fr 1fr auto; gap:6px}
      .generator-strip button {grid-column:3;grid-row:1 / 3;align-self:stretch}
    }
  `,
  ]
  static override properties = {
    sequence: { attribute: false },
    transport: { attribute: false },
    model: { attribute: false },
  }
  declare transport: MusicTransport
  declare model: GeneratorId
  private track?: number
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
    this.track ??= channelNumbers.find(n => sequence.generator(n).active === model) ?? 1
    const track = this.track
    const channel = sequence.track(track).channel
    const state = sequence.generator(track)
    const active = state.active === model
    const patch = state.patches[model] ?? generatorDefaults(spec)
    const notes = generate({ active: model, patches: { [model]: patch } }, sequence.length)
    const tick = active && transport.playing ? sequence.generatorPosition(transport.position) : 0
    const label = state.active ? generators[state.active]!.title : 'Steps'
    const change = (edits: Patch) => {
      const current = sequence.generator(track)
      current.patches[model] = { ...(current.patches[model] ?? generatorDefaults(spec)), ...edits }
      sequence.setGenerator(track, current)
      this.requestUpdate()
    }
    const routing = html`<div class="generator-strip">
        <label class="routing">Track
          ${indexedSelect(
            { label: 'Generator track' },
            channelNumbers.map(
              n =>
                'Track ' + String(n).padStart(2, '0') + (sequence.generator(n).active === model ? ' •' : ''),
            ),
            track,
            n => {
              this.track = n
              this.requestUpdate()
            },
            1,
          )}
        </label>
        <label class="routing">Send
          ${indexedSelect(
            { label: 'Generator send channel' },
            channelNumbers.map(n => 'CH ' + String(n).padStart(2, '0')),
            channel,
            n => sequence.setTrack(track, { channel: n }),
            1,
          )}
        </label>
        ${channelRouting(transport.project, channel, 'Generator')}
        <button aria-pressed=${active} aria-label="Generator" title=${active ? 'Return to steps' : 'Replace ' + label + ' on track ' + track}
          @click=${() => sequence.setGenerator(track, { ...state, active: active ? null : model })}>
          ${active ? 'On' : 'Enable'}</button>
      </div>`
    const actions = html`<div class="switches">
        <button ?disabled=${!active} aria-pressed=${active && !!state.layer} @click=${() => sequence.setGenerator(track, { ...state, layer: !state.layer })}>Layer steps</button>
        <button @click=${() => downloadClip(model, notes, sequence.length, sequence.tempo, channel)}>Export .mid</button>
      </div>`
    const status = !active
      ? 'Preview · ' + label
      : !sequence.enabled(track) || !sequence.track(track).velocityScale
        ? 'Muted'
        : transport.playing
          ? 'Playing'
          : 'Ready'
    const playing = active && transport.playing
    const face = spec.face({
      html,
      svg,
      dialField,
      playing,
      patch,
      change,
      tick,
      length: sequence.length,
      notes,
      host: { routing, actions, status },
    })
    return html`<article style=${'--accent:' + spec.accent}>
      ${spec.integrated ? null : routing}
      <div class="scope">${face}</div>
      ${
        spec.integrated
          ? null
          : html`<div class="status">${status} · ${sequence.tempo} BPM
        <span>${notes.length} notes / ${sequence.length} steps</span>
      </div>
      ${roll(notes, sequence.length, playing ? tick : -1)}
      <div class="parameters">${parameters(spec.dials, patch, change)}</div>
      ${programs(spec.presets, patch, v => change({ ...generatorDefaults(spec), ...v }))}
      ${actions}`
      }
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

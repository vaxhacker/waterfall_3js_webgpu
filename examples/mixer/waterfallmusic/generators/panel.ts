import { clipBytes } from '@waterfallmusic/sdk/generators/clip'
import { html, svg } from 'lit'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { trim, deviceHeading, parameters, programs } from '@waterfallsim/studio/ui/constellation/controls'
import { SequencePanel } from '@waterfallmusic/sdk/panel'
import { channelNumbers, type StepSequence } from '@waterfallmusic/sdk/sequence'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'
import type { Hit, Patch } from '@waterfallmusic/sdk/generators/types'
import {
  generatorIds,
  generators,
  generatorDefaults,
  type GeneratorId,
} from '@waterfallmusic/sdk/generators/bank'

function downloadClip(model: string, notes: Hit[], length: number, tempo: number) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([clipBytes(notes, length, tempo)], { type: 'audio/midi' }))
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
  static override styles = trim
  static override properties = {
    sequence: { attribute: false },
    transport: { attribute: false },
    model: { attribute: false },
  }
  declare transport: MusicTransport
  declare model: GeneratorId
  private track = 1
  constructor() {
    super()
    new VisibleMeter(this, 50, () => !!this.transport?.playing)
  }
  private clockChange = () => this.requestUpdate()
  override connectedCallback() {
    super.connectedCallback()
    this.sequence?.addEventListener('generator-patch', this.clockChange)
    this.transport?.addEventListener('change', this.clockChange)
  }
  override disconnectedCallback() {
    this.sequence?.removeEventListener('generator-patch', this.clockChange)
    this.transport?.removeEventListener('change', this.clockChange)
    super.disconnectedCallback()
  }
  protected override render() {
    const { sequence, model, track, transport } = this
    const spec = generators[model]!
    if (!spec || !sequence || !transport) return html``
    const state = sequence.generator(track)
    const active = state.active === model
    const patch = state.patches[model] ?? generatorDefaults(spec)
    const notes = spec.generate(patch, sequence.length)
    const tick = active && transport.playing ? sequence.generatorPosition(transport.position) : 0
    const label = state.active ? generators[state.active]!.title : 'Steps'
    const change = (edits: Patch) => {
      const current = sequence.generator(track)
      current.patches[model] = { ...(current.patches[model] ?? generatorDefaults(spec)), ...edits }
      sequence.setGenerator(track, current)
      this.requestUpdate()
    }
    return html`<article style=${'--accent:' + spec.accent}>
      ${deviceHeading('MIDI generator', spec.title, 'Generator', active, () =>
        sequence.setGenerator(track, { ...state, active: active ? null : model }),
      )}
      <div class="switches track">
        <select aria-label="Generator track" @change=${(e: Event) => {
          this.track = Number((e.currentTarget as HTMLSelectElement).value)
          this.requestUpdate()
        }}>
          ${channelNumbers.map(
            n => html`<option value=${n} ?selected=${n === track}>
            Track ${n} · CH ${sequence.track(n).channel}${sequence.generator(n).active === model ? ' · On' : ''}
          </option>`,
          )}
        </select>
        ${active ? null : html`<span>Source · ${label}</span>`}
      </div>
      <div class="scope">${spec.face({ html, svg, patch, change, tick, length: sequence.length, notes })}</div>
      <div class="status">${
        !active
          ? 'Preview only'
          : !sequence.enabled(track) || !sequence.track(track).velocityScale
            ? 'Muted'
            : transport.playing
              ? 'Playing'
              : 'Ready'
      } · ${sequence.tempo} BPM
        <span>${notes.length} notes / ${sequence.length} steps</span>
      </div>
      ${roll(notes, sequence.length, active && transport.playing ? tick : -1)}
      <div class="parameters">${parameters(spec.dials, patch, change)}</div>
      ${programs(spec, patch, change)}
      <div class="switches">
        <button ?disabled=${!active} aria-pressed=${active && !!state.layer} @click=${() => sequence.setGenerator(track, { ...state, layer: !state.layer })}>Layer steps</button>
        <button @click=${() => downloadClip(model, notes, sequence.length, sequence.tempo)}>Export .mid</button>
      </div>
    </article>`
  }
}
if (!customElements.get('music-generator')) customElements.define('music-generator', GeneratorPanel)
export function generatorPanel(id: GeneratorId, sequence: StepSequence, transport: MusicTransport) {
  if (!Object.hasOwn(generators, id)) throw RangeError('Unknown MIDI generator')
  return html`<music-generator .model=${id} .sequence=${sequence} .transport=${transport}></music-generator>`
}

export function generatorApps(sequence: StepSequence, transport: MusicTransport): DesktopApp[] {
  return generatorIds.map(id => ({
    id: 'generate-' + id,
    title: generators[id]!.title,
    description: 'MIDI generator',
    icon: 'sliders',
    width: 690,
    view: () => generatorPanel(id, sequence, transport),
  }))
}

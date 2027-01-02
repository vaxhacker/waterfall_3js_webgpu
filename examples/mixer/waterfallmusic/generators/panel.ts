import { rowMenu } from '@waterfallmusic/sdk/choice'
import { patternFaces } from '@waterfallmusic/sdk/constellation/faces/bank'
import {
  programs as patternPrograms,
  trim as patternTrim,
} from '@waterfallmusic/sdk/constellation/faces/controls'
import { instrumentSurface } from '@waterfallmusic/sdk/constellation/faces/surface'
import { illustratedDial } from '@waterfallmusic/sdk/illustrated'
import { addDevice } from '@waterfallmusic/sdk/track-devices'
import '@waterfallmusic/sdk/dropdown'
import '@waterfallmusic/sdk/key'
import '@waterfallmusic/sdk/mode-wheel'
import '@waterfallmusic/sdk/register-strip'
import '@waterfallmusic/sdk/bit-display'
import { channelHeading } from '@waterfallmusic/sdk/channel-title'
import {
  type GeneratorId,
  generatorDefaults,
  generatorIds,
  generatorPreview,
  generators,
  phraseLength,
} from '@waterfallmusic/sdk/generators/bank'
import { parameters, programs, trim } from '@waterfallmusic/sdk/generators/controls'
import type { Hit, Patch } from '@waterfallmusic/sdk/generators/types'
import {
  bindZillionInput,
  isZillionInput,
  releaseZillionInput,
} from '@waterfallmusic/sdk/generators/zillion-input'
import { releaseWheel } from '@waterfallmusic/sdk/generators/zillion-wheel'
import { SequencePanel } from '@waterfallmusic/sdk/panel'
import type { StepSequence } from '@waterfallmusic/sdk/sequence'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { dialField } from '@waterfallsim/studio/ui/panel-dial'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { css, html, svg, unsafeCSS } from 'lit'
import { live } from 'lit/directives/live.js'
import millraceStyles from './millrace.css'
import valley from './millrace.svg' with { type: 'text' }
import zillionStyles from './zillion.css'
import caseArt from './zillion.svg' with { type: 'text' }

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
    zillionStyles,
    css`
    .mr header {background-image:url("data:image/svg+xml,${unsafeCSS(encodeURIComponent(valley))}")}
    .zl-body {background-image:url("data:image/svg+xml,${unsafeCSS(encodeURIComponent(caseArt))}")}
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
  private zillionOwner: string | undefined
  private readonly zillionPanel = {
    registers: false,
    canListen: false,
    mode: 0,
    key: 0,
    degree: 1,
    refresh: () => this.requestUpdate(),
    listen: (accept?: (pitch: number) => boolean) => bindZillionInput(this.sequence, this, accept),
    listening: () => isZillionInput(this),
  }
  private preview?: {
    sequence: StepSequence
    version: number
    track: number
    model: GeneratorId
    bar: number
    elapsedBars: number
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
    releaseZillionInput(this)
    releaseWheel(this.zillionPanel)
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
    const owner = model === 'zillion' ? transport.project.trackId(track) : undefined
    if (owner !== this.zillionOwner) {
      releaseWheel(this.zillionPanel)
      releaseZillionInput(this)
      this.zillionPanel.registers = false
      this.zillionOwner = owner
    }
    const heading = channelHeading(transport.project, channel)
    const state = sequence.generator(track, true)
    const stage = state.stages?.find(s => s.id === model)
    const active = stage ? !stage.bypass : state.active === model
    if (model === 'zillion') this.zillionPanel.canListen = active
    const layer = stage?.layer ?? state.layer
    const patch = state.patches[model] ?? generatorDefaults(spec)
    const position = active && transport.playing ? transport.position : 0
    const phrase = phraseLength({ active: model, patches: state.patches })
    const length = phrase || sequence.length
    const current = sequence.barNumber(position) - 1
    const tick = (sequence.generatorPosition(position) + (phrase ? current * sequence.length : 0)) % length
    const bar = patch.stepSource || model === 'zillion' ? current : 0
    const elapsedBars = patch.stepSource ? sequence.lapNumber(transport.elapsed ?? 0) * sequence.bars : 0
    const version = sequence.version + sequence.performanceVersion
    if (
      this.preview?.sequence !== sequence ||
      this.preview.version !== version ||
      this.preview.track !== track ||
      this.preview.model !== model ||
      this.preview.bar !== bar ||
      this.preview.elapsedBars !== elapsedBars
    ) {
      const source = { active: model, patches: { [model]: patch } }
      this.preview = {
        sequence,
        version,
        track,
        model,
        bar,
        elapsedBars,
        ...generatorPreview(sequence, track, source, bar, elapsedBars),
      }
    }
    const { notes, input } = this.preview
    const label = state.active ? generators[state.active]!.title : 'Steps'
    const readPatch = () => sequence.generator(track).patches[model] ?? generatorDefaults(spec)
    const change = (edits: Patch) => {
      const current = sequence.generator(track)
      current.patches[model] = { ...(current.patches[model] ?? generatorDefaults(spec)), ...edits }
      sequence.setGenerator(track, current)
      this.requestUpdate()
    }
    const selectSource = (value: string) => {
      const current = sequence.generator(track)
      const enabled = value !== 'steps'
      if (enabled && current.active !== model && !current.stages?.some(s => s.id === model)) {
        addDevice(transport.project, channel, 'generator:' + model)
        if (value === 'on') return
      }
      const next = sequence.generator(track)
      const placed = next.stages?.find(s => s.id === model)
      if (placed) {
        placed.bypass = !enabled
        if (value !== 'on') placed.layer = value === 'both'
        sequence.setGenerator(track, next)
      } else if (next.active === model) {
        sequence.setGenerator(track, { ...next, active: enabled ? model : null, layer: value === 'both' })
      }
    }
    if (spec.integrated) {
      const source = active ? (layer ? 'both' : 'phrase') : (state.active ?? 'steps')
      const actions = html`<div class="switches">
        ${model === 'zillion' ? html`<strong>Source</strong>` : null}
        ${rowMenu(
          html,
          { label: 'Pattern source', ...(!active && state.active ? { placeholder: label } : {}) },
          [
            // On a track, Steps only would take this device away.
            ...(this.titled ? [] : [{ id: 'steps', label: stage ? 'Input only' : 'Steps only' }]),
            { id: 'phrase', label: 'Phrase only' },
            { id: 'both', label: stage ? 'Phrase + input' : 'Phrase + steps' },
          ],
          source,
          selectSource,
        )}
      </div>`
      const face = spec.face({
        html,
        svg,
        live,
        illustratedDial,
        patch,
        readPatch,
        change,
        tick,
        length,
        notes,
        dialField,
        playing: active && transport.playing,
        input,
        bar,
        tempo: sequence.tempo,
        ...(model === 'zillion' && {
          panel: this.zillionPanel,
          channel,
        }),
        actions,
        titled: this.titled,
      })
      const patches =
        model === 'zillion' && !this.titled
          ? programs(spec.presets, patch, change, spec.sound, generatorDefaults(spec))
          : null
      return html`<article style=${'--accent:' + spec.accent}><div class="scope">${face}</div>${patches}</article>`
    }
    const muted = !sequence.enabled(track) || !sequence.track(track).velocityScale
    const detail = roll(notes, length, active && transport.playing ? tick : -1)
    const toggleLayer = () => {
      const current = sequence.generator(track)
      const placed = current.stages?.find(s => s.id === model)
      if (placed ? !placed.bypass : current.active === model)
        selectSource((placed?.layer ?? current.layer) ? 'phrase' : 'both')
    }
    const actions = html`<button ?disabled=${!active} aria-pressed=${active && !!layer}
      @click=${toggleLayer}>${stage ? 'Layer input' : 'Layer steps'}</button>`
    const toggle = () => {
      const current = sequence.generator(track)
      const placed = current.stages?.find(s => s.id === model)
      const playing = placed ? !placed.bypass : current.active === model
      selectSource(playing ? 'steps' : 'on')
    }
    if (spec.sharedFace) {
      const art = spec.face({
        html,
        svg,
        live,
        illustratedDial,
        patch,
        readPatch,
        change,
        tick,
        length,
        notes,
        input,
        patternFace: patternFaces[spec.sharedFace]!,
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
        programs: this.titled ? html`` : patternPrograms(spec, patch, change),
        performance: html`<div class="switches track">${detail}${actions}</div>`,
      })}`
    }
    return html`<article style=${'--accent:' + spec.accent}>
      <div class="generator-strip">
        <span>${heading}</span>
        ${
          this.titled
            ? null
            : html`<button aria-pressed=${active} aria-label="Generator" title=${active ? 'Bypass ' + spec.title : 'Enable ' + spec.title + ' on channel ' + channel}
          @click=${toggle}>
          ${active ? 'On' : 'Enable'}</button>`
        }
      </div>
      <div class="scope">${spec.face({
        html,
        svg,
        live,
        illustratedDial,
        patch,
        readPatch,
        change,
        tick,
        length,
        notes,
        input,
        hold: edit => sequence.holdGenerator(track, model, edit),
      })}</div>
      <div class="status">${
        !active ? 'Preview · ' + label : muted ? 'Muted' : transport.playing ? 'Playing' : 'Ready'
      } · ${sequence.tempo} BPM
        <span>${notes.length} notes / ${length} steps</span>
      </div>
      ${detail}
      <div class="parameters">${parameters(spec.dials, patch, change)}</div>
      ${this.titled ? null : programs(spec.presets, patch, change, spec.sound, generatorDefaults(spec))}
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

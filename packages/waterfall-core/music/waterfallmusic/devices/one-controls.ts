import { rangeKey } from '@waterfallsim/studio/ui/knob-response'
import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { illustratedDial } from '@waterfallmusic/sdk/illustrated'
import { timeControls, timeStyles, type WarpGesture } from '@waterfallmusic/sdk/devices/one-time'
import { envelopes, envelopeStyles } from '@waterfallmusic/sdk/devices/one-envelopes'
import { modulationPanel, modulationStyles } from '@waterfallmusic/sdk/devices/one-matrix'
import { css, html, nothing, type TemplateResult } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { rangeInput, toggleButton } from '@waterfallsim/sdk/controls'
import { tableDisplay } from '@waterfallmusic/sdk/devices/one-table'
import { sampleBounds, waveEdit } from '@waterfallmusic/sdk/devices/sample-edits'
import { RotaryDrag } from '@waterfallsim/studio/ui/rotary'
import { waveDials, type WaveAudio } from '@waterfallmusic/sdk/devices/one-model'
import { region, settingsFor } from '@waterfallmusic/sdk/devices/one-engine'
import { toneRate } from '@waterfallmusic/sdk/devices/one-tones'
import type { Patch } from '@waterfallmusic/sdk/devices/types'

// A partial wheel step belongs to the dial and scale that received it.
const wheels = new WeakMap<RotaryDrag, { input: HTMLInputElement; key: string; dial: RotaryDrag }>()
function turn(rotary: RotaryDrag, event: WheelEvent, key: string) {
  const input = event.currentTarget as HTMLInputElement
  const scale = [key, input.min, input.max, input.step].join('/')
  let state = wheels.get(rotary)
  if (state?.input !== input || state.key !== scale) {
    state = { input, key: scale, dial: new RotaryDrag() }
    wheels.set(rotary, state)
  }
  state.dial.wheel(event)
}

// A removed capture target loses capture at the document. Its own
// lostpointercapture handler cannot release the panel's shared drag.
const grabbed = new WeakMap<RotaryDrag, { input: HTMLInputElement; id: number }>()
function startDial(rotary: RotaryDrag, event: PointerEvent, value: number) {
  const input = event.currentTarget as HTMLInputElement
  const previous = grabbed.get(rotary)
  if (previous && !previous.input.isConnected) rotary.end()
  rotary.start(event, value)
  // A second finger has implicit capture even if the first still owns the dial.
  if (previous?.input.isConnected && previous.input.hasPointerCapture(previous.id)) return
  if (input.hasPointerCapture(event.pointerId)) grabbed.set(rotary, { input, id: event.pointerId })
}

const filterNames = ['Low-pass', 'High-pass', 'Band-pass', 'Notch']
const slopes = ['12 dB', '24 dB']
const fmShapes = ['Sine', 'Triangle', 'Saw', 'Square']
const fields = new Map(waveDials.map(d => [d.key, d]))
const peaks = new WeakMap<WaveAudio, Map<number, { path: string; values: Float32Array }>>()

// A peak per column across both channels. Never rescan the recording on a drag.
function waveform(audio: WaveAudio, display: number) {
  const index = audio.length > 1 ? display : 0
  const stored = peaks.get(audio) ?? new Map<number, { path: string; values: Float32Array }>()
  const previous = stored.get(index)
  if (previous !== undefined) return previous
  const size = 1920
  const values = new Float32Array(size)
  for (const channel of index ? [audio[index - 1]!] : audio) {
    for (let i = 0; i < channel.length; i++) {
      const col = Math.floor((i * size) / channel.length)
      values[col] = Math.max(values[col]!, Math.abs(channel[i]!))
    }
  }
  const scale = 45 / Math.max(0.001, ...values)
  let path = ''
  for (const [i, peak] of values.entries()) {
    const v = Math.round(peak * scale * 10) / 10
    path += `M${i + 0.5} ${50 - v}V${50 + v}`
  }
  const trace = { path, values }
  stored.set(index, trace)
  peaks.set(audio, stored)
  return trace
}

function duration(seconds: number) {
  return seconds < 1 ? Math.round(seconds * 1000) + ' ms' : seconds.toFixed(2) + ' s'
}

function unitFor(key: string) {
  if (['handoff', 'seam', 'attack', 'decay', 'release'].includes(key)) return 'ms'
  if (key === 'glide') return 'ms'
  if (key === 'fmFine') return 'ct'
  if (key === 'fmRatio') return '×'
  if (key === 'drive') return 'dB'
  if (key === 'transpose') return 'st'
  if (key === 'cutoff' || key === 'fmHz') return 'Hz'
  if (['tune', 'fine', 'detune'].includes(key)) return 'ct'
  return ['res', 'root', 'pan'].includes(key) ? '' : '%'
}

function readout(key: string, value: number, unit: string) {
  switch (key) {
    case 'pan':
      return value ? Math.abs(value) + (value < 0 ? ' L' : ' R') : 'Center'
    case 'tune':
      return (value > 0 ? '+' : '') + value + ' ct'
    case 'cutoff':
      return value >= 1000 ? value / 1000 + ' kHz' : value + ' Hz'
    case 'res':
      return value.toFixed(2)
    default:
      return unit && unit !== '%' ? value + ' ' + unit : value + unit
  }
}

type Scope = { flat?: boolean; zoom: number; height: number; channel: number }
type Marker = 'start' | 'end' | 'position' | 'loopStart' | 'loopEnd'

export function waveControls(
  patch: Patch,
  audio: WaveAudio | undefined,
  onChange: (changes: Patch) => void,
  scope: Scope,
  setScope: (scope: Scope) => void,
  routing: boolean,
  setRouting: (active: boolean) => void,
  rotary = new RotaryDrag(),
  tempo?: number,
  current = () => patch,
  warp?: WarpGesture,
): TemplateResult {
  const display = (key: 'zoom' | 'height' | 'channel', title: string, options: string[]) =>
    choiceMenu(
      html,
      { class: 'ow-display', label: title, choices: options },
      key === 'channel' ? scope.channel : Math.log2(scope[key]),
      i => setScope({ ...scope, [key]: key === 'channel' ? i : 2 ** i }),
    )
  const start = patch.start!
  const end = patch.end!
  const zoomed = scope.zoom > 1
  const loop = patch.mode === 1
  const hold = patch.mode === 2
  // The markers retain the stored trim. The time map measures the region
  // the player reads, including Snap on a short or reversed sample.
  let timing = patch
  if (!hold && patch.snap && audio?.[0]?.length) {
    const [lo, hi] = region(audio[0], settingsFor(patch, tempo))
    timing = { ...patch, start: (100 * lo) / audio[0].length, end: (100 * hi) / audio[0].length }
  }
  const backwards = Boolean(patch.reverse)
  const x = (relative: number) => start + ((end - start) * (backwards ? 100 - relative : relative)) / 100
  const loopStart = patch.linkStart ? 0 : patch.loopStart!
  const a = x(loopStart)
  const b = x(patch.loopEnd!)
  const seconds = (audio?.[0]?.length ?? 0) / toneRate
  const change = (key: string, value: number) => {
    const d = fields.get(key)!
    // Another thumb or Explorer can move the opposite edge before the next draw.
    const now = current()
    const { min, max } = sampleBounds(now, key, d)
    const snapped = d.min + Math.round((value - d.min) / d.step) * d.step
    const next = Math.max(min, Math.min(max, +snapped.toFixed(4)))
    if (!Number.isFinite(next) || next === (key === 'loopStart' && now.linkStart ? 0 : now[key])) return
    onChange(waveEdit(now, key, next))
  }
  const slider = (key: string, label: string, tip = label) => {
    const d = fields.get(key)!
    const value = patch[key]!
    const { min, max } = sampleBounds(patch, key, d)
    const progress = max > min ? (100 * (value - min)) / (max - min) : 0
    const unit = d.unit ?? unitFor(key)
    return html`<label class="ow-slider" data-field=${key} title=${tip} style=${'--progress:' + progress + '%'}>
      <span>${label}</span><b aria-hidden="true">${readout(key, value, unit)}</b>
      ${rangeInput({ response: 'slider', label, value, min, max, step: d.step, unit, tip, change: v => change(key, v) })}
    </label>`
  }
  const dial = (key: string, label: string, short = label) => {
    const d = fields.get(key)!,
      v = patch[key]!,
      ratio = (v - d.min) / (d.max - d.min)
    const formatted = readout(key, v, d.unit ?? unitFor(key))
    return html`<label class="ow-knob" data-field=${key} title=${label + ' · Shift-drag for fine adjustment · Double-click to reset'}
       style=${'--turn:' + (ratio * 278 - 139) + 'deg;--fill:' + ratio * 278 + 'deg'}>
      <span>${short}</span>
      <i><em></em></i>
      <input type="range" @keydown=${rangeKey} data-knob-unit=${d.unit ?? unitFor(key)} aria-label=${label} aria-valuetext=${formatted} min=${d.min} max=${d.max} step=${d.step} .value=${String(v)}
        @pointerdown=${(e: PointerEvent) => startDial(rotary, e, v)}
        @pointermove=${(e: PointerEvent) => {
          if ((e.currentTarget as HTMLInputElement).isConnected) rotary.move(e)
        }}
        @pointercancel=${(e: PointerEvent) => rotary.end(e)}
        @lostpointercapture=${(e: PointerEvent) => rotary.end(e)}
        @wheel=${(e: WheelEvent) => turn(rotary, e, key)}
        @dblclick=${() => change(key, d.value)}
        @input=${(e: Event) => change(key, (e.currentTarget as HTMLInputElement).valueAsNumber)}>
      <b>${formatted}</b>
    </label>`
  }
  const choice = (key: string, label: string, options: string[]) => {
    const { min } = fields.get(key)!
    return (
      illustratedDial({ key, label, min, choices: options }, patch[key]!, n => change(key, n)) ??
      choiceMenu(html, { label, min, setting: key, choices: options }, patch[key]!, n => change(key, n))
    )
  }
  const toggle = (key: string, text: string, hint: string) =>
    toggleButton({ text, setting: key, hint, pressed: !!patch[key] }, () =>
      onChange({ [key]: patch[key] ? 0 : 1 }),
    )

  // Preserve the grabbed edge across Lit renders, including when two markers cross on screen.
  const drag = (e: PointerEvent) => {
    const plot = e.currentTarget as HTMLElement
    if (!audio || !e.isPrimary || !plot.isConnected) return
    const rect = plot.getBoundingClientRect()
    if (!rect.width) return
    let percent = ((e.clientX - rect.left) / rect.width) * 100
    if (e.type === 'pointerdown') {
      if (e.button !== 0) return
      const target = (e.target as Element).closest<HTMLElement>('[data-handle]')
      // A touchscreen can implicitly capture a swipe, even over bare waveform.
      // At time zoom the plot scrolls and only an explicit handle edits audio.
      if (zoomed && e.pointerType === 'touch' && !target) {
        delete plot.dataset.drag
        return
      }
      const nearest = loop
        ? Math.abs(percent - a) <= Math.abs(percent - b)
          ? 'loopStart'
          : 'loopEnd'
        : Math.abs(percent - start) <= Math.abs(percent - end)
          ? 'start'
          : 'end'
      plot.dataset.drag = target?.dataset.handle ?? (hold ? 'position' : nearest)
      plot.dataset.offset = target ? String(percent - parseFloat(target.style.left)) : '0'
      plot.setPointerCapture(e.pointerId)
      e.preventDefault()
    }
    if (!plot.hasPointerCapture(e.pointerId)) return
    const key = plot.dataset.drag
    if (!key) return
    percent -= Number(plot.dataset.offset)
    const relative = (100 * (percent - start)) / (end - start)
    change(key, key === 'start' || key === 'end' ? percent : backwards ? 100 - relative : relative)
  }
  const marker = (key: Marker, at: number, title: string) =>
    html`<i class="ow-marker" data-handle=${key} style=${'left:' + at + '%'} title=${title}></i>`

  return html`<fieldset class="ow-controls" aria-label="Sound controls" ?disabled=${!audio}>
    <div class="ow-bar">
      <div class="ow-modes" role="group" aria-label="Playback mode">
        ${['Sample', 'Loop', 'Wavetable'].map(
          (
            title,
            mode,
          ) => html`<button type="button" data-control=${mode === patch.mode ? 'mode' : nothing} data-mode=${mode}
          aria-pressed=${patch.mode === mode} @click=${() => onChange({ mode })}>${title}</button>`,
        )}
      </div>
      <div class="ow-switches">
        ${patch.mode === 0 ? toggle('gate', 'Gate', 'Release the sound on key-up') : nothing}
        ${toggle('snap', 'Snap', 'Move playback boundaries to nearby zero crossings on the first channel')}
        ${toggle('reverse', 'Reverse', 'Read the trim backwards')}
        ${toggle('retrigger', 'Retrigger', 'Replace a previous strike of the same note')}
      </div>
    </div>
    ${
      hold
        ? nothing
        : timeControls(
            timing,
            audio?.[0]?.length ?? 0,
            onChange,
            audio ? waveform(audio, 0).values : undefined,
            tempo,
            warp?.bind(patch),
          )
    }
    ${
      loop
        ? html`<div class="ow-switches ow-repeat">
      ${toggle('pingPong', 'Ping-pong', 'Alternate loop direction instead of crossfading back to the start')}
      ${toggle('linkStart', 'Link start', 'Start the loop at the beginning of the trim')}
      ${toggle('playTail', 'Play tail', 'Continue past the loop end during release')}
    </div>`
        : nothing
    }
    <div class="ow-scopes">
      <div class="ow-screen">
        <div class="ow-caption">
          ${audio?.length === 2 ? display('channel', 'Waveform channel', ['Stereo', 'Left', 'Right']) : html`<span>${audio ? 'Mono' : 'Source'}</span>`}
          <div class="ow-zoom">${display('zoom', 'Time zoom', ['1× time', '2× time', '4× time', '8× time'])}
          ${display('height', 'Level zoom', ['1× level', '2× level', '4× level', '8× level'])}</div>
          ${audio ? html`<span>${duration(seconds)}</span>` : nothing}
        </div>
        <div class="ow-viewport" tabindex=${zoomed ? 0 : nothing}
          role=${zoomed ? 'region' : nothing} aria-label=${zoomed ? 'Scroll horizontally to explore the waveform' : nothing}>
        ${keyed(
          patch.mode,
          html`<div id="wave" style=${'width:' + scope.zoom * 100 + '%'} class="ow-wave" data-wave ?data-zoomed=${zoomed} role="img" aria-label=${'Waveform from ' + start + '% to ' + end + '%'}
          @pointerdown=${drag} @pointermove=${drag} @pointerup=${drag}>
          ${
            audio
              ? html`<svg viewBox="0 0 1920 100" style=${'transform:scaleY(' + scope.height + ')'} preserveAspectRatio="none" aria-hidden="true">
            <path d=${waveform(audio, scope.channel).path} stroke="currentColor" stroke-width=".87" fill="none"></path>
          </svg>
          <i class="ow-dim" style=${'left:0;width:' + start + '%'}></i>
          <i class="ow-dim" style=${'right:0;width:' + (100 - end) + '%'}></i>
          ${
            loop
              ? html`<i class="ow-loop" style=${'left:' + Math.min(a, b) + '%;width:' + Math.abs(a - b) + '%'}></i>
            ${marker('loopStart', a, 'Loop start')}${marker('loopEnd', b, 'Loop end')}`
              : nothing
          }
          ${hold ? marker('position', x(patch.position!), 'Position') : nothing}
          ${marker('start', start, 'Start')}${marker('end', end, 'End')}
          <i class="ow-head" aria-hidden="true"></i>`
              : html`<span class="ow-empty">No waveform</span>`
          }
        </div>`,
        )}
        </div>
      </div>
      ${
        hold
          ? tableDisplay(
              audio,
              patch,
              !!scope.flat,
              () => setScope({ ...scope, flat: !scope.flat }),
              v => change('position', v),
            )
          : nothing
      }
    </div>
    <div class="ow-regions" ?data-split=${hold || loop}>
    ${
      hold || loop
        ? html`<div class="ow-row ow-behavior">
      ${
        hold
          ? html`${slider('handoff', 'Keep attack', 'Tone onset before the held cycle')}
        ${slider('position', 'Position', 'Cycle position within the trim')}${slider('motion', 'Motion', 'Scan depth around Position')}`
          : html`${patch.linkStart ? html`<span class="ow-fixed">Start linked to trim</span>` : slider('loopStart', 'Loop start', 'First repeat point within the trim')}
        ${slider('loopEnd', 'Loop end', 'Last repeat point within the trim')}${patch.pingPong ? html`<span class="ow-fixed">Reflect at edges</span>` : slider('seam', 'Crossfade', 'Blend the loop edges')}`
      }
    </div>`
        : nothing
    }
    <div class="ow-row">
      ${slider('start', 'Start')}${slider('end', 'End')}
      ${slider('root', 'Root', 'MIDI note at the original speed')}${slider('tune', 'Calibrate', 'Correct the source root in cents before extracting the held cycle')}
    </div>
    </div>
    <div class="ow-pitch" ?data-unison=${hold}>
    <div class="ow-tuning">
      <label>Octave${choice('octave', 'Octave', ['−3', '−2', '−1', '0', '+1', '+2', '+3'])}</label>
      <label>Voices${choice('voices', 'Voices', ['Mono', '2', '3', '4', '5', '6', '7', '8'])}</label>
      ${slider('transpose', 'Transpose')}${slider('fine', 'Fine tune', 'Detune the source and held pitch in cents')}
      ${slider('glide', 'Glide')}
    </div>
    ${
      hold
        ? html`<div class="ow-unison">
      <label>Unison ${choice('unison', 'Unison', ['Off', '2', '3', '4', '5'])}</label>
      ${slider('detune', 'Detune', 'Cents on each side of the central pitch')}
      ${slider('width', 'Width', 'Stereo spread of the held voices')}
    </div>`
        : nothing
    }
    </div>
    <div class="ow-tone">
      <section aria-label="Filter controls">
        <div class="ow-switches">
          ${toggle('filter', 'Filter', 'Enable the filter')}
          ${choice('filterType', 'Filter type', filterNames)}
          ${choice('slope', 'Slope', slopes)}
        </div>
        <div class="ow-dials">
         ${dial('cutoff', 'Cutoff')}${dial('res', 'Resonance')}${dial('drive', 'Drive')}${dial('keyTrack', 'Key tracking', 'Key track')}${dial('filterVel', 'Filter velocity', 'Velocity')}
        </div>
      </section>
      <section aria-label="FM controls">
        <div class="ow-switches">
          ${toggle('fm', 'FM', 'Modulate the playback frequency')}
          ${choice('fmShape', 'FM shape', fmShapes)}
          ${choice('fmFixed', 'FM tuning', ['Ratio', 'Fixed Hz'])}
        </div>
        <div class="ow-dials">
          ${dial('fmAmount', 'FM depth')}${keyed(patch.fmFixed, patch.fmFixed ? dial('fmHz', 'Frequency') : dial('fmRatio', 'Ratio'))}${dial('fmFine', 'Fine', 'Fine tune')}
        </div>
      </section>
    </div>
    <div class="ow-tabs">
      <div class="ow-modes" role="group" aria-label="Modulation controls">
        <button type="button" data-section="env" aria-pressed=${!routing} @click=${() => setRouting(false)}>Envelopes</button>
        <button type="button" data-section="mod" aria-pressed=${routing} @click=${() => setRouting(true)}>LFOs &amp; matrix</button>
      </div>
      ${slider('tracking', 'Key scale', 'Pitch response to the keyboard')}${slider('velocity', 'Velocity', 'Velocity to volume')}
      ${slider('level', 'Volume')}${slider('pan', 'Pan')}
    </div>
    ${routing ? modulationPanel(patch, onChange) : envelopes(patch, onChange)}
  </fieldset>`
}

export const waveStyles = css`
  .ow-controls {
    container: wave / inline-size;
    margin: 0; padding: 0; border: 0;
    --ow-mint: #97eccd;
    --ow-gold: #ffcf68;
    --ow-ink: #071c1e;
    --ow-line: #375454;
    --ow-mono: ui-monospace, 'SFMono-Regular', Consolas, monospace;
    min-width: 0;
    color: #f5f2df;
    font: 600 12px/1.3 system-ui, sans-serif;
    font-variant-numeric: tabular-nums;
  }
  .ow-controls *, .ow-controls *::before, .ow-controls *::after { box-sizing: border-box }
  .ow-bar, .ow-modes, .ow-switches, .ow-scopes, .ow-caption {
    display: flex;
    gap: 6px;
    align-items: stretch;
    min-width: 0;
  }
  .ow-bar { justify-content: space-between; flex-wrap: wrap; margin-bottom: 7px }
  .ow-modes { flex: 1 0 214px; gap: 0; background: #092124; border-radius: 5px }
  .ow-controls button {
    flex: 1 0 auto;
    color: #cbddda;
    font: 650 12px/1.2 system-ui, sans-serif;
    letter-spacing: 0;
    border: 1px solid #466764;
    border-radius: 5px;
    background: #1c3839;
    min-width: 0;
    min-height: 32px;
    padding: 6px 9px;
    cursor: pointer;
    box-shadow: none;
    white-space: nowrap;
  }
  .ow-modes button { background: transparent; border-radius: 0 }
  .ow-modes button + button { margin-left: -1px }
  .ow-modes button:first-child { border-radius: 5px 0 0 5px }
  .ow-modes button:last-child { border-radius: 0 5px 5px 0 }
  .ow-controls button[aria-pressed=true] {
    background: var(--ow-mint);
    border-color: var(--ow-mint);
    color: #072c28;
    position: relative;
    z-index: 1;
  }
  .ow-switches button::before {
    content: '';
    display: inline-block;
    height: 6px;
    width: 6px;
    margin-right: 6px;
    border-radius: 100%;
    background: #8ba5a1;
    vertical-align: 2px;
  }
  .ow-switches button[aria-pressed=true] { color: var(--ow-gold); border-color: #aa8c50; background: #353c30 }
  .ow-switches button[aria-pressed=true]::before { background: currentColor; box-shadow: 0 0 6px #ffcf6866 }
  .ow-controls button:hover { border-color: #fff5c9; filter: brightness(1.09) }
  .ow-controls :is(button, input):focus-visible { outline: 2px solid #fff7c9; outline-offset: 2px; z-index: 2 }
  .ow-screen {
    flex: 1;
    min-width: 0;
    background: var(--ow-ink);
    border: 1px solid var(--ow-line);
    border-radius: 5px;
    padding: 0 6px 6px;
    color: var(--ow-mint);
    box-shadow: inset 0 1px 4px #0005;
  }
  .ow-cycle { flex: 0 0 max(91px, 25%); color: var(--ow-gold) }
  .ow-caption {
    justify-content: space-between;
    font: 600 10px/22px var(--ow-mono);
    text-transform: uppercase;
    letter-spacing: .05em;
    gap: 2px;
  }
  .ow-caption span:last-child { letter-spacing: 0; color: #cedfd9 }
  .ow-wave, .ow-trace {
    position: relative;
    height: clamp(72px, 15cqi, 104px);
    background:
      linear-gradient(transparent calc(50% - .5px), #5b858488 50%, transparent calc(50% + 1px)),
      linear-gradient(to right, #29575a80 1px, transparent 1px) 0 0 / 12.5% 100%,
      linear-gradient(#29575a80 1px, transparent 1px) 0 0 / 100% 25%;
    overflow: hidden;
    user-select: none;
  }
  .ow-viewport {overflow-x:auto; scrollbar-width:thin;scrollbar-color:#557774 var(--ow-ink)}
  .ow-viewport:focus-visible {outline:2px solid var(--ow-gold);outline-offset:1px}
  .ow-zoom { display:flex;gap:5px;margin-left:auto;margin-right:6px }
  .ow-controls .ow-display {font:600 10px/1.3 var(--ow-mono);border:0;background:#153639;padding:0 3px;min-height:21px;color:#bbe6dc}
  .ow-screen .ow-caption {align-items:center;min-height:28px;flex-wrap:wrap}
  @container wave (max-width:480px){.ow-zoom{order:3;flex:1 0 100%;margin:0 0 4px}.ow-zoom :is(select, music-dropdown){flex:1}}
  .ow-wave { touch-action: none; cursor: ew-resize }
  .ow-wave[data-zoomed] { touch-action: auto }
  /* The carrier spans the waveform, so a percentage translation uses
     the full, zoomed time axis. Only its two-pixel line needs paint. */
  .ow-head { display:none }
  [data-playing] .ow-head {
    display:block;position:absolute;pointer-events:none;inset:0;
    transform:translateX(var(--ow-head));will-change:transform
  }
  [data-playing] .ow-head::before {
    content:'';position:absolute;inset-block:0;left:-1px;width:2px;
    background:#fff;box-shadow:0 0 4px #aff,0 0 9px #83fbff
  }
  .ow-controls svg { display: block; width: 100%; height: 100%; pointer-events: none }
  .ow-empty { display: grid; place-content: center; height: 100%; font-size: 11px; color: #b4cecb; text-align: center }
  .ow-dim, .ow-loop, .ow-marker { position: absolute; inset-block: 0 }
  .ow-dim { background: #041517c9 }
  .ow-loop { background: #f9c95523; border-block: 1px solid #ffc65e8a }
  .ow-marker {
    touch-action: none;
    width: 18px;
    margin-left: -9px;
    color: var(--ow-gold);
    cursor: ew-resize;
  }
  .ow-marker::before, .ow-marker::after { content: ''; position: absolute; background: currentColor }
  .ow-marker::before { inset: 0 8px; box-shadow: 0 0 0 1px #1f25266e }
  .ow-marker::after {
    bottom: 0;
    left: 2px;
    width: 14px;
    height: 12px;
    clip-path: polygon(0 52%, 50% 0, 100% 52%, 100% 100%, 0 100%);
  }
  .ow-marker[data-handle=position]::after { top: 0; transform: rotate(180deg) }
  .ow-marker:is([data-handle=start],[data-handle=end]) { color: #f7ffec; width: 28px; margin-left: -14px; bottom: 47% }
  .ow-marker:is([data-handle=start],[data-handle=end])::before { inset-inline: 13px; bottom: -89%; pointer-events: none }
  .ow-marker:is([data-handle=start],[data-handle=end])::after {
    left: 13px;
    top: 0;
    height: 14px;
    width: 12px;
    clip-path: polygon(0 0, 100% 0, 100% 6px, 0 100%);
  }
  .ow-marker[data-handle=end]::after { left: 3px; transform: scaleX(-1) }
  .ow-marker:hover { color: #fff }
  .ow-controls:disabled :is(input, button) { cursor: default; opacity: .55 }
  .ow-row {
    --ow-fill: var(--ow-mint);
    display: grid;
    grid-template-columns: repeat(4, minmax(0,1fr));
    gap: 4px clamp(10px, 2.8cqi, 24px);
    padding: 7px 1px 3px;
  }
  .ow-row + .ow-row { border-top: 1px solid var(--ow-line) }
  .ow-behavior { --ow-fill: var(--ow-gold); grid-template-columns: repeat(3,minmax(0,1fr)) }
  .ow-slider {
    min-width: 0;
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: baseline;
    gap: 0 3px;
    font-size: 12px;
    line-height: 16px;
  }
  .ow-slider b { color: var(--ow-fill); font: 600 11px/16px var(--ow-mono); white-space: nowrap }
  .ow-slider input[type=range] {
    appearance: none;
    grid-column: 1/-1;
    width: 100%;
    height: 23px;
    min-height: 0;
    min-width: 0;
    color: var(--ow-fill);
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: linear-gradient(to right, currentColor var(--progress), #476461 var(--progress)) center / 100% 3px no-repeat;
    cursor: pointer;
    box-shadow: none;
    accent-color: var(--ow-fill);
  }
  .ow-slider input::-webkit-slider-thumb {
    appearance: none;
    width: 11px;
    height: 16px;
    background: var(--ow-fill);
    box-shadow: 0 0 0 1px var(--ow-ink), 0 2px 3px #0007;
    border-radius: 3px;
  }
  .ow-slider input::-moz-range-thumb { width: 11px; height: 16px; border: 1px solid var(--ow-ink); background: var(--ow-fill); border-radius: 3px }
  .ow-slider input:hover { filter: brightness(1.15) }
  .ow-tuning, .ow-tabs, .ow-tone {
    display:grid; align-items:center; gap:5px 14px; --ow-fill:var(--ow-gold);
    grid-template-columns:repeat(2,minmax(68px,.65fr)) 1.15fr 1fr 1fr;
    padding:6px 0; border-top:1px solid var(--ow-line)
  }
  .ow-fixed{align-self:center;text-align:center;color:var(--ow-gold)}
  .ow-repeat{margin-bottom:6px;flex-wrap:wrap}
  .ow-unison{display:grid;grid-template-columns:1fr 1fr 1fr;align-items:center;gap:10px;border-top:1px solid var(--ow-line);padding:5px 0;--ow-fill:#8dd5ff}
  .ow-unison :is(select, music-dropdown){padding:3px}
  .ow-tuning label:not(.ow-slider) { display:flex; flex-wrap:wrap; gap:3px 7px; align-items:center }
  .ow-controls .ow-tuning :is(select, music-dropdown) {flex:1; min-width:61px; padding:3px}
  .ow-tabs {grid-template-columns: minmax(217px,1fr) 1fr 1fr; padding:8px 0; --ow-fill:var(--ow-mint)}
  .ow-tone { align-items:stretch; gap:8px; grid-template-columns:repeat(2,minmax(0,1fr)); border-top:0; padding:0 0 8px }
  .ow-tone section { background:#0a2426; border:1px solid var(--ow-line); padding:7px 10px 0; border-radius:6px; min-width:0 }
  .ow-tone section .ow-row { --ow-fill:var(--ow-gold); gap:10px; grid-template-columns:repeat(3,minmax(0,1fr)) }
  .ow-tone section + section .ow-row { --ow-fill:#c9b9ff }
  .ow-tone section .ow-row:last-child {grid-template-columns:repeat(2,minmax(0,1fr))}
  .ow-controls face-picker {
    flex:1 1 110px; --desk-field-bg:#172630; --desk-field-ink:#ffefd0;
    --aqua:var(--ow-fill);
  }
  .ow-tone .ow-switches { align-items:center }
  .ow-tone .ow-switches button { flex: 0 1 94px }
  @container wave (min-width: 254px) {
    .ow-tone .ow-switches {
      display:grid;
      grid-template-columns:minmax(54px,94px) minmax(97px,160px) minmax(79px,160px);
    }
  }
  .ow-tone .ow-switches :is(select, music-dropdown) {flex:1 1 auto; font:inherit; padding:3px}
  .ow-tone section + section button[aria-pressed=true] {color:#d6c4ff; border-color:#806da2; background:#332e48}
  @container wave (max-width: 787px) {
    .ow-tone { grid-template-columns:minmax(0,1fr) }
    .ow-tuning { gap:5px 10px }
  }
  @container wave (max-width: 728px) {
    .ow-tuning, .ow-tabs { grid-template-columns:repeat(2,minmax(0,1fr)) }
    .ow-tabs .ow-modes {grid-column:1/-1}
  }
  @container wave (max-width: 394px) {
    .ow-tone section {padding:5px 5px 0}
    .ow-unison .ow-slider{grid-template-columns:1fr;text-align:center}
    .ow-unison label:first-child{display:grid;gap:2px}
    .ow-switches{flex-wrap:wrap}
    .ow-tone section .ow-row:not(:last-child) .ow-slider {grid-template-columns:1fr; text-align:center}
    .ow-tone section .ow-row:not(:last-child) {gap:4px}
  }
  @container wave (max-width: 523px) {
    .ow-row:not(.ow-behavior) { grid-template-columns: repeat(2,minmax(0,1fr)) }
    .ow-controls button { padding-inline: 6px }
    .ow-switches { flex: 1 1 auto }
  }
  @container wave (max-width: 403px) {
    .ow-bar { display: grid; grid-template-columns: minmax(0,1fr) }
    .ow-slider { font-size: 11px }
    .ow-behavior .ow-slider { grid-template-columns: 1fr; text-align: center }
    .ow-slider b { font-size: 10.5px }
    .ow-caption { letter-spacing: 0; font-size: 9px }
    .ow-cycle { flex-basis: 80px }
    .ow-screen { padding-inline: 4px }
    .ow-controls button { font-size: 11px; min-height: 34px }
  }
  @container wave (max-width: 246px) {
    .ow-slider { grid-template-columns: 1fr }
    .ow-switches button::before { display: none }
    .ow-modes { flex-basis: auto }
    .ow-controls button { padding-inline: 3px }
  }
  @media (pointer: coarse) {
    .ow-slider input[type=range] { height: 32px }
    .ow-controls button { min-height: 40px }
  }
  ${envelopeStyles}
  ${modulationStyles}
  ${timeStyles}
`

import type { BitFrame } from '@waterfallmusic/sdk/bit-display'
import { choiceMenu } from '@waterfallmusic/sdk/choice'
import type { Dial, Face, Generator, Patch } from '@waterfallmusic/sdk/generators/types'
import {
  dials,
  generate,
  presets,
  scaleNotes,
  sound,
  sources,
  trace,
} from '@waterfallmusic/sdk/generators/zillion-engine'
import { wheel } from '@waterfallmusic/sdk/generators/zillion-wheel'
import { pitchName } from '@waterfallmusic/sdk/scales'

const controls = new Map(dials.map(d => [d.key, d]))
const slots = [0, 1, 2, 3]

const modes = [
  { name: 'Melody', keys: ['melody1', 'melody2', 'melody3', 'melody4'] },
  { name: 'Rhythm', keys: ['rhythm1', 'rhythm2', 'density', 'gate'] },
  { name: 'Velocity', keys: ['velocity1', 'velocity2', 'velocity3', 'velocity4'] },
  { name: 'Theme', keys: ['theme1', 'theme2', 'theme3', 'theme4'] },
  { name: 'Shift', keys: slots.map(i => 'rule' + (i + 1)), recall: 'parity' },
  { name: 'Cycle', keys: slots.map(i => 'loop' + (i + 1)), recall: 'cycle' },
  { name: 'Direction', keys: ['direction1', 'direction2', 'direction3', 'direction4'] },
  { name: 'Transpose', keys: slots.map(i => 'shift' + (i + 1)), recall: 'transpose' },
  { name: 'Scale', keys: slots.map(i => 'bank' + (i + 1)), recall: 'scale' },
  { name: 'Program', keys: ['scale', 'degree', 'pitch', 'x'] },
  { name: 'MIDI In', keys: ['stepSource'] },
  { name: 'Root', keys: ['x'] },
]
const modeNames = modes.map(mode => mode.name)
const compact = {
  Melody: 'Mel',
  Rhythm: 'Rhy',
  Transpose: 'Trans',
  Direction: 'Dir',
  Velocity: 'Vel',
  Program: 'Prog',
  'MIDI In': 'MIDI',
}
const degree: Dial = {
  key: 'degree',
  label: 'Scale note',
  min: 1,
  max: 8,
  value: 1,
  step: 1,
  choices: ['1', '2', '3', '4', '5', '6', '7', '8'],
}
const userScales: Dial = {
  ...controls.get('scale')!,
  label: 'User scale',
  min: 17,
  value: 17,
  choices: controls.get('scale')!.choices!.slice(16),
}
const labels: Record<string, string> = {
  melody4: 'Oct',
  density: 'Dens',
  gate: 'Gate',
  x: 'X',
  scale: 'Scale',
  degree: 'Note',
  pitch: 'Pitch',
  stepSource: 'Input',
}

function display(d: Dial, value: number) {
  if (d.key === 'scale' || d.key.startsWith('bank')) return value < 17 ? String(value) : 'U' + value
  if (d.key === 'parity' || d.key.startsWith('rule')) return String(value)
  if (d.key === 'stepSource') return ['Int', 'Trans', 'Scale'][value]!
  if (d.key === 'x' || d.key.startsWith('user')) return pitchName(value)
  if (d.key === 'transpose' || d.key.startsWith('shift')) return (value > 0 ? '+' : '') + value
  if (d.key.startsWith('direction')) return value ? '◀' : '▶'
  return d.choices?.[value - d.min] ?? d.display?.(value) ?? String(value)
}

// Clock digits use the seven physical strokes, clockwise from the top.
const strokes = [
  'M2 1h14l-3 3H5Z',
  'M17 2v12l-3-2V5Z',
  'M17 16v12l-3-3v-7Z',
  'M16 29H2l3-3h8Z',
  'M1 28V16l3 2v7Z',
  'M1 14V2l3 3v7Z',
  'M2 15l3-1.6h8l3 1.6-3 1.6H5Z',
]
const digits = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111]

function tempoDigits(svg: Face['svg'], bpm: number) {
  const text = String(bpm)
  const width = text.length * 20
  return svg`<svg class="zl-digits" viewBox=${'0 0 ' + width + ' 30'} aria-hidden="true">
    ${Array.from(
      text,
      (s, i) => svg`<g transform=${'translate(' + 20 * i + ' 0)'}>
      ${
        s === '.'
          ? svg`<circle cx="9" cy="27" r="2"/>`
          : strokes.map(
              (d, bit) => svg`<path d=${d} opacity=${digits[Number(s)]! & (1 << bit) ? 1 : 0.055}/>`,
            )
      }
    </g>`,
    )}
  </svg>`
}

function face({
  html,
  svg,
  patch,
  readPatch = () => patch,
  change,
  playing,
  tick,
  length,
  notes,
  input,
  actions,
  panel,
  bar,
  tempo,
  channel,
  live,
}: Face) {
  // Selection belongs to this open editor. Moving around the wheel never edits a patch.
  const view: NonNullable<Face['panel']> = panel ?? { mode: 0, key: 0, degree: 1, refresh: () => {} }
  const mode = modes[view.mode]!
  const program = mode.name === 'Program'
  const scale = patch.scale!
  const keys = mode.keys.map(key => {
    if (key === 'degree') return scale >= 17 ? degree : undefined
    if (key === 'pitch') return controls.get('user' + scale + '_' + view.degree)
    if (program && key === 'scale') return userScales
    return controls.get(key)!
  })
  const recall = mode.recall
  const value = (d: Dial, p: Patch) => (d === degree ? view.degree : p[d.key]!)
  const listening = !!view.listening?.()
  const select = (page: number, key?: number, apply = true) => {
    view.listen?.()
    view.mode = page
    const next = modes[page]!
    const current = next.recall ? readPatch() : patch
    if (apply && key !== undefined && next.recall) {
      const value = current[next.keys[key]!]!
      if (value !== current[next.recall]) change({ [next.recall]: value })
    }
    const slot = next.recall ? next.keys.findIndex(k => current[k] === current[next.recall!]) : 0
    view.key = key ?? Math.max(0, slot)
    view.refresh()
  }
  const set = (n: number) => {
    if (n < active.min || n > active.max) return
    view.listen?.()
    if (active === degree) {
      view.degree = n
      view.refresh()
    } else if (recall && active.key !== recall) {
      const current = readPatch()
      if (current[recall] !== n || current[active.key] !== n) change({ [active.key]: n, [recall]: n })
    } else if (readPatch()[active.key] !== n) {
      change({ [active.key]: n })
    }
  }
  const adjust = (direction: number) => {
    const current = value(active, readPatch())
    set(Math.max(active.min, Math.min(active.max, current + direction * active.step)))
  }
  const pad = wheel(
    view,
    modes.length,
    page => {
      if (view.mode !== page) select(page)
    },
    (key, delta) => {
      if (view.key !== key) return
      if (delta || recall) adjust(delta)
      else if (mode.name === 'Direction') set(1 - selected)
    },
    view.refresh,
  )
  // A song or preset may set a value absent from all four memories.
  // In that case +/- edits the live field until a key is explicitly chosen.
  const match =
    recall && !pad.pending && patch[mode.keys[view.key]!] !== patch[recall]
      ? mode.keys.findIndex(k => patch[k] === patch[recall])
      : view.key
  const active = keys[match] ?? (recall ? controls.get(recall)! : keys[0]!)
  const selected = value(active, patch)
  const pending = pad.pending && pad.pending.key === view.key ? pad.pending.delta : 0
  const preview = Math.max(active.min, Math.min(active.max, selected + pending * active.step))
  const listen = () => {
    if (listening) view.listen?.()
    else
      view.listen?.(pitch => {
        if (pitch < active.min || pitch > active.max) return false
        if (active.key !== 'x' && readPatch().scale !== scale) {
          view.listen?.()
          return false
        }
        set(pitch)
        return true
      })
    view.refresh()
  }
  const soundNow = trace(patch, length, tick, input, bar)
  const open = !!view.registers
  const toggleBits = (event: Event) => {
    const face = (event.currentTarget as HTMLElement).closest('.zillion')!
    view.registers = !view.registers
    view.refresh()
    requestAnimationFrame(() => {
      if (!face.isConnected) return
      const tray = face.querySelector<HTMLElement>('.zl-tray')!
      if (event.type === 'keydown') tray.querySelector('button')?.focus({ preventScroll: true })
      const target = view.registers ? tray : face
      target.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    })
  }
  const bitFrame = (): BitFrame => {
    // The source keys are low bit first. Rhythm has two, the other groups four.
    const groups = ['melody', 'rhythm', 'velocity', 'theme'] as const
    const group = groups[view.mode] ?? 'theme'
    const field = modes[groups.indexOf(group)]!
    return {
      word: soundNow.register,
      bar: (bar ?? 0) + 1,
      step: Math.floor(tick) + 1,
      running: !!playing,
      inputs: field.keys.slice(0, group === 'rhythm' ? 2 : 4).map(key => sources[patch[key]!]!),
      field: field.name,
      value: soundNow[group],
      outputs: groups.map((key, i) => [modes[i]!.name, soundNow[key]] as const),
    }
  }
  const sounding = notes.find(n => n.at <= tick && n.at + n.length > tick)
  const pitch = sounding ? pitchName(sounding.note) : 'Rest'
  const noteEditor = (active.key === 'x' && patch.stepSource !== 1) || active.key.startsWith('user')
  const field = active.choices
    ? choiceMenu(
        html,
        {
          ...active,
          setting: active === degree ? undefined : active.key,
          placeholder: active === userScales ? 'Select user scale' : undefined,
        },
        selected,
        set,
      )
    : html`<input type="range" min=${active.min} max=${active.max} step=${active.step}
        aria-label=${active.label} aria-valuetext=${display(active, selected)} data-setting=${active.key}
        .value=${live?.(String(selected)) ?? String(selected)}
        @input=${(event: Event) => set((event.currentTarget as HTMLInputElement).valueAsNumber)}>`
  const eye = (name: string, n: number) => html`<span class="zl-eye">
    <small>${name}</small>${String(n).padStart(2, '0')}
  </span>`
  return html`<section class="zillion" aria-label="Trillionaire"
    @keydown=${(event: KeyboardEvent) => {
      if (!open || event.key !== 'Escape' || event.defaultPrevented) return
      event.stopPropagation()
      event.preventDefault()
      toggleBits(event)
    }}>
    <div class="zl-body" data-wheel-area>
      <div class="zl-console">
        <div class="zl-eyes">
          ${eye('Bar', (bar ?? 0) + 1)}
          ${eye('Step', Math.floor(tick) + 1)}
          ${eye('Ch', channel ?? 1)}
        </div>
        <button type="button" class="zl-display" title=${open ? 'Hide bits' : 'Show all 32 bits'}
          aria-expanded=${open} aria-controls="zl-registers"
          aria-label=${(open ? 'Hide bits' : 'Show bits') + ' · ' + (tempo ?? '–') + ' BPM · ' + mode.name + ' · ' + pitch}
          @click=${toggleBits}>
          <div class="zl-readout">
            <div class="zl-clock" role="img" aria-label=${(tempo ?? '–') + ' BPM'}>
              ${tempo === undefined ? '–' : tempoDigits(svg, tempo)}<small>BPM</small>
            </div>
            <div class="zl-note"><strong>${mode.name}</strong><span>${pitch}</span></div>
          </div>
          <music-register-strip label="Shift register" .value=${soundNow.register}></music-register-strip>
          <div class="zl-values">
            ${slots.map(i => {
              const d = keys[i]
              return html`<span class=${active === d ? 'selected' : ''}>
                ${
                  d && active === d && pending
                    ? display(d, preview)
                    : d && value(d, patch) >= d.min
                      ? display(d, value(d, patch))
                      : '·'
                }
              </span>`
            })}
          </div>
        </button>
        <div class="zl-keys">
          ${slots.map(i => {
            const d = keys[i]
            const key = mode.keys[i]
            const label = recall ? 'Slot ' + (i + 1) : key ? (labels[key] ?? String(i + 1)) : ''
            const hint = d?.label ?? (key ? 'Choose a user scale first' : '')
            const spoken =
              d && label && !d.label.toLowerCase().includes(label.toLowerCase())
                ? label + ' · ' + d.label
                : (d?.label ?? (label || 'Unused'))
            const current = d === active ? preview : d && value(d, patch)
            const reading =
              d && current !== undefined && current >= d.min
                ? (d.choices?.[current - d.min] ?? display(d, current))
                : ''
            return html`<music-key .pressed=${active === d} ?disabled=${!d}
              label=${reading ? spoken + ' · ' + reading : spoken} hint=${hint}
              @pointerdown=${(event: PointerEvent) => {
                if (event.button !== 0 || !d) return
                select(view.mode, i, false)
                pad.start(event, i)
              }}
              @pointermove=${pad.move} @pointerup=${pad.up}
              @pointercancel=${pad.cancel} @lostpointercapture=${pad.cancel}
              @click=${(event: MouseEvent) => {
                if (!event.detail && d) {
                  select(view.mode, i)
                  if (mode.name === 'Direction') change({ [d.key]: 1 - readPatch()[d.key]! })
                }
              }}>${label}</music-key>`
          })}
        </div>
      </div>
      <music-mode-wheel style=${'--bezel-turn:' + (view.mode * 360) / modes.length + 'deg'}
        .modes=${modeNames} .compact=${compact} .selected=${view.mode} .label=${active.label}
        .atMin=${preview <= active.min} .atMax=${preview >= active.max}
        title="Drag to select a mode. Hold a soft key and drag to change its value."
        @pointerdown=${pad.start} @pointermove=${pad.move} @pointerup=${pad.up}
        @pointercancel=${pad.cancel} @lostpointercapture=${pad.cancel}
        @mode-select=${(event: CustomEvent<number>) => select(event.detail)}
        @mode-step=${(event: CustomEvent<number>) => {
          if (!pad.step((preview - selected) / active.step + event.detail)) adjust(event.detail)
        }}>
      </music-mode-wheel>
    </div>
    <div class="zl-tray">
      <button type="button" class="zl-pull" aria-controls="zl-registers" aria-expanded=${open}
        @click=${toggleBits}>
        <span class="zl-handle">
          <span class="zl-binary" aria-hidden="true">01</span>
          ${open ? 'Hide bits' : 'Show bits'}
          <span class="zl-arrow" aria-hidden="true"></span>
        </span>
      </button>
      <div id="zl-registers" class="zl-pocket" ?hidden=${!open}>
        ${open ? html`<music-bit-display .frame=${bitFrame()}></music-bit-display>` : null}
      </div>
    </div>
    <footer class="zl-band">
      <div class="zl-imprint">
        <span class="zl-led" role="img" data-lit=${!!playing && tick % 4 < 1} aria-label="Beat"></span>
        WATERFALL EXPERIMENTAL LABS / WATERFALL CO.
      </div>
      <div class="zl-fields">
        <div class="zl-extra">
          <strong>${active.label}</strong>
          ${field}
          ${
            noteEditor && view.listen
              ? html`<button type="button" aria-pressed=${listening} ?disabled=${view.canListen === false}
                title=${view.canListen === false ? 'Enable Trillionaire to listen' : 'Use the next note mapped in KEYBINDINGZ'}
                @click=${listen}>${listening ? 'Listening' : 'Listen'}</button>`
              : null
          }
        </div>
        <div class="zl-detail">
          ${mode.name === 'MIDI In' && patch.stepSource && !input?.length ? 'Waiting for track notes' : null}
          ${program && scale < 17 ? 'Choose a user scale from 17 to 99' : null}
          ${active.key === 'x' && patch.stepSource === 1 ? 'Track transpose follows the last input note' : null}
          ${
            recall === 'parity'
              ? html`<label>Random seed <input type="number" min="0" max="9999"
            step="1" data-setting="seed" .value=${String(patch.seed)}
            @change=${(event: Event) => {
              const input = event.currentTarget as HTMLInputElement
              if (input.validity.valid && Number.isInteger(input.valueAsNumber))
                change({ seed: input.valueAsNumber })
              else input.value = String(readPatch().seed)
            }}></label>`
              : null
          }
          ${
            recall && recall !== 'transpose' && (match < 0 || patch[recall] !== selected)
              ? controls.get(recall)!.label + ' ' + display(controls.get(recall)!, patch[recall]!)
              : null
          }
          ${recall === 'transpose' ? 'Transpose ' + (patch.transpose! > 0 ? '+' : '') + patch.transpose + ' st' : null}
          ${
            mode.name === 'Scale' || (program && scale >= 17)
              ? html`<span>${scaleNotes(patch).map(
                  (note, i) => html`<span
                  class=${i + 1 === soundNow.degree ? 'zl-current' : ''}>${pitchName(note)} </span>`,
                )}</span>`
              : null
          }
        </div>
        ${actions}
      </div>
    </footer>
  </section>`
}

export const generator: Generator = {
  id: 'zillion',
  title: 'Trillionaire',
  accent: '#6dc8ff',
  width: 502,
  integrated: true,
  help: 'Counters and a 32-bit shift register shape pitch, rhythm and velocity.',
  dials,
  presets,
  sound,
  generate,
  face,
}

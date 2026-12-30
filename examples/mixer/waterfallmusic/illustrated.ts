import { html, nothing, svg, type TemplateResult } from 'lit'
import type { FaceChoice } from '@waterfallsim/studio/ui/face-picker'

/** The same FacePicker used by Studio. Keep the illustration visible on
 * the trigger. Rows may also have a second, independent sample or trace. */
export function illustratedChoice(
  id: string | number,
  label: string,
  picture: TemplateResult,
  sample: TemplateResult,
  group?: string,
  thumbnail = picture,
): FaceChoice {
  return { id: String(id), label, diagram: picture, thumbnail, sample, ...(group ? { group } : {}) }
}

type Menu = {
  label: string
  value: string | number | undefined
  options: readonly FaceChoice[]
  setting?: string
  hint?: string
  placeholder?: string
  /** One small trace and its name, in the same row as the surrounding controls. */
  compact?: boolean
}

/** A controlled Lit template. Browsing, focus, typeahead, placement and
 * dismissal belong to FacePicker. Only a committed choice leaves this field. */
export function illustratedMenu(field: Menu, commit: (id: string) => void) {
  const { label, value, options, setting, hint, placeholder } = field
  // The workstation registers Studio's picker. Embedders without a
  // custom element registry can still use the same controlled component.
  if (!globalThis.customElements?.get('face-picker')) {
    return html`<select aria-label=${label} title=${hint ?? nothing}
      data-setting=${setting ?? nothing}
      @change=${(event: Event) => {
        const id = (event.currentTarget as HTMLSelectElement).value
        if (options.some(option => option.id === id)) commit(id)
      }}>
      ${value === undefined ? html`<option disabled selected>${placeholder ?? 'Select'}</option>` : nothing}
      ${options.map(option => html`<option value=${option.id} .selected=${option.id === String(value)}>${option.label}</option>`)}
    </select>`
  }
  return html`<face-picker ?compact=${field.compact}
   data-setting=${setting ?? nothing} .setting=${setting} .label=${label}
   .hint=${hint} .placeholder=${placeholder}
   .options=${options} .value=${value === undefined ? undefined : String(value)}
   @choose=${(event: CustomEvent<string>) => {
     event.stopPropagation()
     if (options.some(option => option.id === event.detail)) commit(event.detail)
   }}></face-picker>`
}

/** Numeric enumerations in a Music patch. Hosts keep the original control
 * for actions, disabled rows, sparse codes or unfamiliar vocabularies. */
export interface IllustratedDial {
  key: string
  label: string
  choices?: readonly string[]
  min?: number
  step?: number
}

const low = 'M2 6H14C21 6 20 5 24 10L31 16'
const high = 'M2 16L10 9C14 5 17 6 21 6H32'
const band = 'M2 16C10 16 11 3 17 3S24 16 32 16'
const ramp = 'M2 15L17 3V15L32 3V15'
const held = 'M2 13H6V5H10V11H14V7H18V16H22V3H26V12H30V6H32'
const straight = 'M2 16L32 2'
const forward = 'M3 15H10V11H17V7H24V3H31'
const reverse = 'M3 3H10V7H17V11H24V15H31'
const bounce = 'M2 15H7V9H12V3H22V9H27V15H32'
const paths = new Map<string, string>(
  Object.entries({
    'Low pass': low,
    'Low-pass': low,
    'High pass': high,
    'High-pass': high,
    'Band pass': band,
    'Band-pass': band,
    Notch: 'M2 5H9C15 5 13 16 17 16S19 5 25 5H32',
    'Peak +6 dB': 'M2 12H8C13 12 14 3 17 3S21 12 26 12H32',
    Ladder: 'M2 6H13L16 3L20 16M23 6H32M23 9H32M23 12H32M23 15H32',
    Bypass: 'M2 9H32',
    '12 dB': 'M2 4H10Q14 4 17 6L32 16',
    '24 dB': 'M2 4H10Q14 4 16 7L20 16',
    Sine: 'M2 9C4.5 0 7 0 9.5 9S14.5 18 17 9S22 0 24.5 9S29.5 18 32 9',
    Triangle: 'M2 9L6 3L13 15L21 3L28 15L32 9',
    Ramp: ramp,
    Saw: ramp,
    Square: 'M2 9V3H10V15H17V3H25V15H32V9',
    Random: held,
    'Sample & hold': held,
    Hold: held,
    Perlin: 'M2 10Q4 2 8 8T15 10T23 6T32 9',
    'Smooth noise': 'M2 11Q4 1 8 8T16 13T23 5T32 11',
    Straight: straight,
    Linear: straight,
    'S curve': 'M2 16C22 16 12 2 32 2',
    Log: 'M2 16Q4 3 32 2',
    Exp: 'M2 16Q28 15 32 2',
    Late: 'M2 16Q28 15 32 2',
    Early: 'M2 16Q4 3 32 2',
    Forward: forward,
    Reverse: reverse,
    Bounce: bounce,
    Alternate: 'M2 14L10 4L18 14L26 4L32 12',
    Shuffle: 'M2 14L9 4L17 11L23 2L32 8',
    Scatter: 'M3 9H5M8 3H10M13 14H15M18 8H20M23 4H25M28 13H30',
    Live: 'M2 9H6L9 3L14 16L18 4L22 12L26 6L28 9H32',
    'Series A to B': 'M1 9H4M4 5H14V13H4ZM14 9H20M20 5H30V13H20ZM30 9H33',
    Parallel: 'M1 9H5V4H11M5 9V14H11M11 1H22V7H11ZM11 11H22V17H11ZM22 4H28V14H22M28 9H33',
    Oval: 'M3 9a14 6.5 0 1 0 28 0a14 6.5 0 1 0 -28 0',
    'Figure eight': 'M17 9C-2 -14 -2 32 17 9S36 32 17 9',
    Perimeter: 'M3 3H31V15H3Z',
  }),
)

function diagram(label: string) {
  const line = paths.get(label)
  if (line)
    return svg`<svg viewBox="0 0 34 18" aria-hidden="true" fill="none" stroke="currentColor"
    stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d=${line}/></svg>`
  const stages = label.toLowerCase().split(', ')
  if (stages.length !== 3 || !stages.every(stage => ['drive', 'eq', 'echo'].includes(stage))) return
  // The order trace is only 28 px wide. Draw clipping, a bell and repeats at that scale.
  const symbols = {
    drive: 'M0 11L2 4H5L7 11',
    eq: 'M0 11C3 11 1 4 3.5 4S4 11 7 11',
    echo: 'M0 11V3M3.5 11V6M7 11V9',
  }
  return svg`<svg aria-hidden="true" viewBox="0 0 30 15" fill="none" stroke="currentColor"
    stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
    ${stages.map(
      (stage, i) =>
        svg`<path transform=${'translate(' + (i * 10 + 1) + ' 0)'} d=${symbols[stage as keyof typeof symbols]}/>`,
    )}
  </svg>`
}

// Match a complete family before assigning any art. "Hold", for example,
// means a waveform in one menu and a transport instruction in another.
const families = [
  ['Low pass', 'High pass', 'Band pass', 'Notch', 'Peak +6 dB', 'Ladder', 'Bypass'],
  ['Low-pass', 'High-pass', 'Band-pass', 'Notch'],
  ['12 dB', '24 dB'],
  ['Sine', 'Triangle', 'Saw', 'Ramp', 'Square', 'Random', 'Hold', 'Sample & hold', 'Smooth noise', 'Perlin'],
  ['Straight', 'S curve'],
  ['Linear', 'Log', 'Exp'],
  ['Linear', 'Early', 'Late'],
  ['Series A to B', 'Parallel'],
  ['Forward', 'Reverse', 'Bounce', 'Alternate', 'Shuffle', 'Scatter', 'Live', 'Random'],
  ['Oval', 'Figure eight', 'Perimeter'],
  ['Drive, EQ, echo', 'EQ, drive, echo', 'Echo, EQ, drive', 'Echo, drive, EQ'],
]
type DialArt = { min: number; step: number; options?: readonly FaceChoice[] }
const rendered = new WeakMap<readonly string[], DialArt>()

function dialOptions(names: readonly string[], min: number, step: number) {
  const cached = rendered.get(names)
  if (cached && cached.min === min && cached.step === step) return cached.options
  const entry: DialArt = { min, step }
  rendered.set(names, entry)
  if (
    names.length < 2 ||
    !families.some(group => names.includes(group[0]!) && names.every(name => group.includes(name)))
  )
    return
  const options: FaceChoice[] = []
  for (const [i, label] of names.entries()) {
    const picture = diagram(label)
    if (!picture) return
    const code = min + i * step
    if (!Number.isFinite(code) || (i && code === min + (i - 1) * step)) return
    options.push(Object.freeze({ id: String(code), label, diagram: picture, thumbnail: picture }))
  }
  entry.options = Object.freeze(options)
  return options
}

/** Use the host's normal fallback when no complete picture set is available.
 * Only option data is cached. Each render binds the current value and host. */
export function illustratedDial(
  { key, label, choices, min = 0, step = 1 }: IllustratedDial,
  value: number,
  change: (value: number) => void,
  name = label,
) {
  if (
    !choices ||
    !globalThis.customElements?.get('face-picker') ||
    !Number.isFinite(min) ||
    !Number.isFinite(step) ||
    step <= 0
  )
    return
  const options = dialOptions(choices, min, step)
  if (!options || !options.some(row => row.id === String(value))) return
  return illustratedMenu({ label: name, setting: key, options, value, compact: true }, id => {
    if (Number(id) !== value) change(Number(id))
  })
}

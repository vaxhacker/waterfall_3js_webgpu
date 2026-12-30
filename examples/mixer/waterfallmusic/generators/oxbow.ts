import type { Dial, Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

const slots = [0, 1, 2, 3, 4, 5, 6, 7]
const heads = ['A', 'B', 'C']
const rates = [12, 6, 3] // Six internal pulses per sixteenth, including exact triplets.
const repeats = [0, 30, 24, 18, 12, 8, 6, 4]
const repeatNames = ['Off', '5/16', '1/4', '3/16', '1/8', '1/8 T', '1/16', '1/16 T']
const names = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const nameOf = (n: number) => names[n % 12]! + (Math.floor(n / 12) - 1)
const banks = [
  { name: 'Minor pentatonic', degrees: [0, 7, 3, 5, 10, 7, 3, 0] },
  { name: 'Major pentatonic', degrees: [0, 4, 7, 2, 9, 4, 2, 7] },
  { name: 'Dorian', degrees: [0, 2, 7, 3, 9, 5, 10, 7] },
  { name: 'Whole tone', degrees: [0, 6, 4, 10, 8, 2, 6, 0] },
  { name: 'Lydian', degrees: [0, 4, 6, 2, 9, 11, 7, 4] },
  { name: 'Diminished', degrees: [0, 3, 6, 9, 11, 8, 5, 2] },
]
const pitchSet = (degrees: number[]): Patch => Object.fromEntries(slots.map(i => [`degree${i}`, degrees[i]!]))

/** Empty tape follows the source set. Once printed, even a zero is an absolute MIDI pitch. */
export function rewind(): Patch {
  return { locked: 0, turn: 0, ...Object.fromEntries(slots.map(i => [`memory${i}`, -1])) }
}

function program(set: number, edits: Patch): Patch {
  return {
    ...rewind(),
    ...pitchSet(banks[set]!.degrees),
    size: 8,
    root: 57,
    last: 62,
    octave: 16,
    new: 22,
    down: 1,
    up: 1,
    rate: 1,
    gate: 78,
    seed: 332,
    rateA: 0,
    tapA: 4,
    shiftA: -1,
    rateB: 0,
    tapB: 6,
    shiftB: 1,
    rateC: 0,
    tapC: 8,
    shiftC: 0,
    ...edits,
  }
}

const initial = program(0, {})
const dial = (key: string, label: string, min: number, max: number, options: Partial<Dial> = {}): Dial => ({
  key,
  label,
  min,
  max,
  step: 1,
  value: initial[key]!,
  ...options,
})
const internal = (key: string, label: string, low: number, high: number) =>
  dial(key, label, low, high, { hidden: true })

const dials = [
  dial('root', 'Source root', 36, 84, { choices: Array.from({ length: 49 }, (_, n) => nameOf(n + 36)) }),
  dial('rate', 'Spacing', 0, 2, { choices: ['1/8', '1/16', '1/32'] }),
  dial('gate', 'Gate', 5, 100, { unit: '%' }),
  dial('down', 'Octaves down', 0, 3),
  dial('up', 'Octaves up', 0, 3),
  dial('seed', 'Seed', 0, 9999),
  internal('size', 'Size', 1, 8),
  internal('last', 'Last', 0, 100),
  internal('octave', 'Octave', 0, 100),
  internal('new', 'New', 0, 100),
  internal('locked', 'Hold loop', 0, 1),
  internal('turn', 'Pulses advanced', 0, 65535),
  ...slots.flatMap(i => [
    internal(`degree${i}`, `Source ${i + 1}`, 0, 11),
    internal(`memory${i}`, `Tape ${i + 1}`, -1, 127),
  ]),
  ...heads.flatMap(h => [
    internal(`rate${h}`, `Spacing ${h}`, 0, repeats.length - 1),
    internal(`tap${h}`, `Delay ${h}`, 1, 8),
    internal(`shift${h}`, `Octave ${h}`, -2, 2),
  ]),
]

// Give each pulse separate draws for method and value so an edit never slips the random stream.
function draw(seed: number, pulse: number, lane: number) {
  let x = Math.imul(seed + 1, 0x9e3779b1) + (pulse & 65535) * 2 + lane
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

function leap(note: number, down: number, up: number, fraction: number) {
  const lower = Math.min(down, Math.floor(note / 12))
  const upper = Math.min(up, Math.floor((127 - note) / 12))
  if (lower + upper === 0) return note
  const octave = Math.floor(fraction * (lower + upper)) - lower
  return note + (octave < 0 ? octave : octave + 1) * 12
}

export interface OxbowFrame {
  at: number
  method: 'Last' | 'Octave' | 'New'
  /** Index in the source set when New was chosen. */
  source: number | null
  /** Most recent write at index zero, immediately after this pulse. */
  register: readonly number[]
}

/** Replay one pass from a validated patch. No object survives a transport seek. */
export function trace(p: Patch, length: number): OxbowFrame[] {
  let register = slots.map(i => {
    const saved = p[`memory${i}`]!
    return saved < 0 ? p.root! + p[`degree${7 - i}`]! : saved
  })
  const total = p.last! + p.octave! + p.new!
  const width = rates[p.rate!]! / 6
  const frames: OxbowFrame[] = []
  for (let at = 0; at < Math.min(24, length); at += width) {
    const pulse = p.turn! + frames.length
    const r = draw(p.seed!, pulse, 0) * total
    const value = draw(p.seed!, pulse, 1)
    const read = register[p.size! - 1]!
    let note = read
    let method: OxbowFrame['method'] = 'Last'
    let source: number | null = null
    if (!p.locked && total > 0 && r >= p.last!) {
      if (r < p.last! + p.octave!) {
        method = 'Octave'
        note = leap(read, p.down!, p.up!, value)
      } else {
        method = 'New'
        source = Math.floor(value * 8)
        note = p.root! + p[`degree${source}`]!
      }
    }
    register = [note, ...register.slice(0, 7)]
    frames.push({ at, method, source, register })
  }
  return frames
}

function printTape(register: readonly number[]): Patch {
  return Object.fromEntries(slots.map(i => [`memory${i}`, register[i]!]))
}

/** Roll back the active section by the number of writes since loop start. Replaying
 * Last then lands on exactly the printed phrase at the current transport position. */
export function catchLoop(p: Patch, frame: OxbowFrame): Patch {
  const size = p.size!
  const writes = Math.round((frame.at * 6) / rates[p.rate!]!) + 1
  const aligned = frame.register.map((n, i, tape) => (i < size ? tape[(i + writes) % size]! : n))
  return { ...printTape(aligned), locked: 1 }
}

/** Carry the end of this pass into the next one. In lock, cue one position further instead. */
export function advance(p: Patch, length: number): Patch {
  const frames = trace(p, length)
  if (!frames.length) return {}
  if (p.locked) return printTape(frames[0]!.register)
  return { ...printTape(frames[frames.length - 1]!.register), turn: (p.turn! + frames.length) & 65535 }
}

export function generate(p: Patch, length: number): Hit[] {
  const frames = trace(p, length)
  const stride = rates[p.rate!]!
  const events: Hit[] = []
  const lastOn = new Map<number, Hit>()
  const emit = (at: number, note: number, width: number, velocity: number) => {
    const previous = lastOn.get(note)
    if (previous?.at === at) return
    if (previous && previous.at + previous.length > at) previous.length = at - previous.at
    const duration = Math.min(length - at, (width * p.gate!) / 600)
    const event = { at, note, length: duration, velocity }
    lastOn.set(note, event)
    events.push(event)
  }
  for (let pulse = 0; pulse < Math.min(24, length) * 6; pulse++) {
    const index = Math.floor(pulse / stride)
    const tape = frames[index]!.register
    if (pulse % stride === 0) {
      const phase = index % p.size!
      emit(pulse / 6, tape[0]!, stride, phase === 0 ? 110 : phase % 2 ? 79 : 94)
    }
    for (const head of heads) {
      const spacing = repeats[p[`rate${head}`]!]!
      if (!spacing || pulse % spacing) continue
      const note = tape[p[`tap${head}`]! - 1]!
      const shift = p[`shift${head}`]!
      const shifted = Math.max(-Math.floor(note / 12), Math.min(Math.floor((127 - note) / 12), shift))
      emit(pulse / 6, note + shifted * 12, spacing, 67)
    }
  }
  return events
}

const mint = '#72ffcd'
const orange = '#ff8b59'
const cream = '#ffe4ae'
const ink = '#211918'
const metals = ['#fbe6b8', '#ba734a', '#ffb05f', '#c35336']
const circlePoint = (t: number) => [300 + 113 * Math.cos(t), 103 + 18 * Math.sin(t * 2)]
const river = Array.from({ length: 121 }, (_, i) => circlePoint((i * Math.PI) / 60).join(',')).join(' ')

function cartridge({ html, svg }: Face, now: OxbowFrame, phase: number, locked: boolean) {
  const spin = phase * 27
  const [x, y] = circlePoint((phase * Math.PI) / 4)
  const reel = (cx: number, angle: number) => svg`
    <g transform="translate(${cx} 71)">
      <circle r="59" stroke="#080e0f" stroke-width="6" fill="#362b29"/>
      <circle r="57" stroke="#ac9470" stroke-width="2" fill="#130f11"/>
      <circle r="52" stroke="#362524" stroke-width="7"/>
      <circle r="47" fill="#251919" stroke="#533632" stroke-dasharray="3 2" stroke-width="3"/>
      <g transform="rotate(${angle})">
        <circle r="40" fill="#7f5140" stroke="#d89861" stroke-width="2"/>
        <circle r="37" fill="#e8bf82"/>
        ${[0, 60, 120, 180, 240, 300].map(
          a => svg`
          <g transform="rotate(${a})">
            <path d="M-6 -15 Q-16 -32 -5 -34 Q8 -36 12 -27 Q14 -19 6 -15Z" fill="#47322d"/>
            <path d="M-7 -21 Q-13 -33 -2 -33 Q6 -33 10 -28 Q12 -23 6 -19Z" fill="#1b1516"/>
            <path d="M-3 -41H3" stroke=${a ? '#f5deaa' : orange} stroke-width="3"/>
          </g>`,
        )}
        <circle r="12" stroke="#745440" stroke-width="2" fill="#291c1b"/>
        <circle r="9" stroke="#f9dc9d" stroke-width="5" stroke-dasharray="4.71 4.71" fill="#0f1417"/>
      </g>
    </g>`
  return html`
    <svg viewBox="0 0 600 142" style="width:100%;display:block" role="img"
      aria-label=${`${now.method} · ${nameOf(now.register[0]!)}`} >
      <rect x="1" y="1" width="598" height="140" rx="14" fill="#382621" stroke="#9c6848" stroke-width="2"/>
      <rect x="7" y="5" width="586" height="130" rx="12" fill="#171b20" stroke="#0b1013" stroke-width="3"/>
      ${[0, 1].map(
        side => svg`
        <g transform=${side ? 'translate(600 0) scale(-1 1)' : ''}>
          ${metals.map((color, i) => svg`<path d="M8 ${50 + i * 12}H81" stroke=${color} stroke-width="10"/>`)}
          ${[18, 121].map(
            top => svg`
            <g transform="translate(20 ${top})">
              <circle r="7" stroke="#0a0f10" stroke-width="3" fill="#9f866a"/>
              <path d="M-4 3L4 -3M-3 -4L3 4" stroke="#38241f" stroke-width="2"/>
            </g>`,
          )}
        </g>`,
      )}
      <path d="M96 13H504M97 131H503" stroke="#a25b3f" stroke-width="3"/>
      <path d="M96 13H504M97 131H503" stroke="#ecb573" stroke-width="2"
        stroke-dasharray="3 15" stroke-dashoffset=${-spin / 2}/>
      <circle cx="224" cy="65" r="43" fill="#ed7442"/>
      <path d="M183 54Q192 21 225 22Q256 23 265 54Z" fill="#f8ab53"/>
      <path d="M179 56H269M179 63H269M179 71H269M179 81H269" stroke="#261c25" stroke-width="3"/>
      <path d="M140 44L159 54L178 39L204 72L222 62L246 77L280 55L306 69L351 50L376 61L410 35L464 55V129H140Z" fill="#6a3540"/>
      <path d="M140 69L171 57L205 92L227 81L267 90L292 64L344 82L396 51L425 65L471 40V129H140Z" fill="#35313d"/>
      <path d="M139 65L174 77L199 87L294 95L363 81L409 74L461 34V129H139Z" fill="#112725"/>
      ${[157, 175, 185, 368, 381, 394, 416, 431].map(
        (pos, i) => svg`
        <path transform="translate(${pos} 90) scale(${0.55 + ((i * 3) % 5) * 0.15})"
          d="M-3 1V-10H-16L-7 -25H-13L-5 -40H-10L0 -67L10 -40H5L13 -25H7L16 -10H3V1Z" fill="#111b1c"/>`,
      )}
      ${[
        [175, 28],
        [373, 30],
        [403, 23],
        [346, 63],
        [274, 72],
      ].map(
        ([cx, cy]) => svg`
        <path transform="translate(${cx} ${cy})" d="M0 -6L1 -1L5 0L1 1L0 6L-1 1L-5 0L-1 -1Z" fill=${cream}/>`,
      )}
      <rect x="209" y="25" width="182" height="41" rx="8" fill="#101a1c" stroke="#906046" stroke-width="2"/>
      <text x="300" y="54" font-family="monospace" text-anchor="middle" font-weight="bold"
        font-size="26" fill=${cream} style="text-shadow:0 0 9px #ffae5266">${locked ? '∞' : now.method}
        <tspan fill=${mint}>${nameOf(now.register[0]!)}</tspan></text>
      <polyline points=${river} fill="none" stroke="#096156" stroke-width="12" opacity=".55"/>
      <polyline points=${river} fill="none" stroke=${mint} stroke-width="4"/>
      <polyline points=${river} fill="none" stroke="#f6fff2" stroke-width="1.3"/>
      <circle cx=${x} cy=${y} r="11" fill=${mint} opacity=".3"/>
      <circle cx=${x} cy=${y} r="5" fill="#fffce9"/>
      ${reel(95, spin)}${reel(505, spin + 24)}
    </svg>`
}

const octet = 'display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:2px'
const strip = 'display:flex;justify-content:space-between;align-items:center;gap:4px;flex-wrap:wrap'
const caption = 'font:700 11px/1.3 system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase'
const selectStyle =
  'background:#271f1d;color:#ffe8bd;border:1px solid #704937;padding:2px 3px;min-width:0;min-height:32px;width:100%'
const well =
  'box-shadow:inset 0 2px 3px #0009,0 1px #ffddaa4a;background:#201b1b;padding:7px;border-radius:7px;min-width:0'

function sourceEditor({ html, patch: p, change }: Face, now: OxbowFrame) {
  const bank = banks.findIndex(b => b.degrees.every((n, i) => p[`degree${i}`] === n))
  const load = (e: Event) => {
    const selected = banks[Number((e.currentTarget as HTMLSelectElement).value)]
    if (selected) change(pitchSet(selected.degrees))
  }
  return html`
    <div style="${well};flex:1.2 1 238px">
      <div style="${strip};margin-bottom:6px">
        <span style="${caption}">Source</span>
        <select aria-label="Factory note set" @change=${load} style="${selectStyle};flex:1;width:auto;max-width:163px">
          <option value="-1" .selected=${bank < 0} disabled>Custom</option>
          ${banks.map((b, i) => html`<option value=${i} .selected=${bank === i}>${b.name}</option>`)}
        </select>
      </div>
      <div role="group" aria-label="Eight source pitches" style=${octet}>
        ${slots.map(i => {
          const key = `degree${i}`
          const value = p[key]!
          const note = nameOf(p.root! + value)
          const active = now.source === i
          const color = active ? mint : orange
          const write = (n: number) => {
            const next = Math.max(0, Math.min(11, n))
            if (next !== value) change({ [key]: next })
          }
          const pointer = (e: PointerEvent) => {
            const slider = e.currentTarget as HTMLElement
            if (e.type === 'pointerdown') {
              if (e.button !== 0 || !e.isPrimary) return
              slider.setPointerCapture(e.pointerId)
              slider.focus({ preventScroll: true })
            }
            if (!slider.hasPointerCapture(e.pointerId)) return
            const box = slider.getBoundingClientRect()
            write(Math.floor((12 * (box.bottom - e.clientY)) / box.height))
          }
          const keyboard = (e: KeyboardEvent) => {
            const steps: Record<string, number> = {
              ArrowUp: value + 1,
              ArrowRight: value + 1,
              ArrowDown: value - 1,
              ArrowLeft: value - 1,
              Home: 0,
              End: 11,
              PageUp: value + 4,
              PageDown: value - 4,
            }
            if (!Object.hasOwn(steps, e.key)) return
            e.preventDefault()
            e.stopPropagation()
            write(steps[e.key]!)
          }
          return html`
            <div style="text-align:center;min-width:0">
              <div role="slider" tabindex="0" aria-orientation="vertical" aria-label=${`Source pitch ${i + 1}`}
                aria-valuemin="0" aria-valuemax="11" aria-valuenow=${value} aria-valuetext=${note}
                title=${`Source ${i + 1} · ${note}`}
                @pointerdown=${pointer} @pointermove=${pointer} @keydown=${keyboard}
                style="height:96px;position:relative;touch-action:none;cursor:ns-resize;
                  background:repeating-linear-gradient(to top,#392f2d 0 1px,transparent 1px 8px),
                    linear-gradient(90deg,#131316 45%,#4c382c 45% 55%,#131316 55%);
                  border-radius:4px;box-shadow:inset 0 1px 3px #000">
                <div style="position:absolute;inset:auto 7% 0;height:${value * 8}px;
                  background:repeating-linear-gradient(to top,transparent 0 2px,${color}4a 2px 7px)"></div>
                <div style="position:absolute;bottom:${8 * value}px;inset-inline:2%;height:8px;
                  background:${color};border-top:1px solid #fff8;border-bottom:2px solid #0006;
                  border-radius:2px;box-shadow:0 0 7px ${color}85"></div>
              </div>
              <b style="display:block;margin-top:4px;font:700 clamp(11px,2.5cqi,13px) monospace;color:${color}">${note}</b>
            </div>`
        })}
      </div>
    </div>`
}

function weights({ html, patch: p, change }: Face, now: OxbowFrame) {
  const total = p.last! + p.octave! + p.new!
  return html`
    <div style="${well};flex:1 1 192px;display:grid;align-content:space-between;gap:2px">
      <div style="${strip};min-height:25px">
        <span style="${caption}">Weights</span>
        <span style="color:${mint}">${p.locked ? 'After release' : !total ? 'Last only' : 'Chance'}</span>
      </div>
      ${['Last', 'Octave', 'New'].map((method, i) => {
        const color = [mint, '#ffc567', orange][i]!
        const key = method.toLowerCase()
        const weight = p[key]!
        const chance = total ? Math.round((100 * weight) / total) : i ? 0 : 100
        const active = now.method === method
        return html`
          <label style="display:grid;color:${color};cursor:pointer">
            <span style="${strip};font-weight:700">
              <span><span aria-hidden="true">${active ? '●' : '○'}</span> ${method} · ${weight}</span>
              <span>${chance}%</span>
            </span>
            <input type="range" min="0" max="100" step="1" aria-label=${`${method} weight`}
              aria-valuetext=${`${weight} shares · ${chance}% chance${p.locked ? ' after release' : ''}`}
              style="accent-color:${color};margin:0;width:100%;height:27px;cursor:pointer"
              .value=${String(weight)} @input=${(e: Event) => change({ [key]: (e.currentTarget as HTMLInputElement).valueAsNumber })}/>
          </label>`
      })}
    </div>`
}

function taps({ html, patch: p, change }: Face) {
  const active = heads.filter(h => p[`rate${h}`]).length
  const pick = (key: string, label: string, items: string[], offset: number, on = false) => html`
    <select aria-label=${label} style=${selectStyle + (on ? `;color:${mint};border-color:${mint};background:#153631` : '')}
      @change=${(e: Event) => change({ [key]: Number((e.currentTarget as HTMLSelectElement).value) })}>
      ${items.map((option, i) => html`<option value=${i + offset} .selected=${p[key] === i + offset}>${option}</option>`)}
    </select>`
  return html`
    <section aria-label="Extra taps" style="${well};padding:2px 9px">
      <div style="line-height:34px;color:${cream}">
        <span style=${caption}>Extra taps</span> · ${active} of 3 on
      </div>
      <div style="display:grid;grid-template-columns:20px minmax(0,1.5fr) minmax(0,.9fr) minmax(0,1fr);gap:5px 4px;align-items:center;padding-bottom:6px">
        <span></span><b>Spacing</b><b>Cell</b><b>Octave</b>
        ${heads.map(
          h => html`
          <b style="text-align:center;line-height:20px;border-radius:50%;color:${p[`rate${h}`] ? ink : cream};background:${p[`rate${h}`] ? mint : '#3c302c'}">${h}</b>
          ${pick(`rate${h}`, `Tap ${h} spacing`, repeatNames, 0, !!p[`rate${h}`])}
          ${pick(
            `tap${h}`,
            `Tap ${h} cell`,
            slots.map(i => String(i + 1)),
            1,
          )}
          ${pick(`shift${h}`, `Tap ${h} octave`, ['−2', '−1', '0', '+1', '+2'], -2)}
        `,
        )}
      </div>
    </section>`
}

export function face(state: Face) {
  const { html, patch: p, change, tick, length } = state
  const phase = (Math.max(0, tick % length) * 6) / rates[p.rate!]!
  const now = trace(p, length)[Math.floor(phase)]!
  const locked = !!p.locked
  const canRewind = locked || p.turn! > 0 || p.memory0! >= 0
  const key = (tone: string) =>
    'min-width:0;min-height:39px;border:1px solid #271916;border-radius:5px;padding:4px 1px;' +
    'font:bold clamp(11px,2.6cqi,14px) system-ui,sans-serif;color:' +
    ink +
    ';' +
    'background:linear-gradient(#fff4,transparent 40%,#0001),' +
    tone +
    ';' +
    'box-shadow:inset 0 2px #fffa,inset 0 -3px #0002,0 3px 0 #1b1514,0 5px 4px #0006'
  return html`
    <div style="padding:clamp(6px,1.8cqi,12px);display:grid;grid-template-columns:minmax(0,1fr);gap:8px;min-width:0;border-radius:13px;color:${cream};
      border:1px solid #4e2e22;font:12px/1.25 ui-monospace,monospace;
      box-shadow:inset 0 2px 1px #ffd9a77a,inset 0 -4px 2px #1b1214a8;
      background:repeating-linear-gradient(178deg,#12070730 0 1px,transparent 2px 5px,#e190494a 6px,transparent 7px 10px),
        repeating-radial-gradient(ellipse 170% 32px at 17% 48%,transparent 0 7%,#dda45938 8%,#37190b47 10%,transparent 15%),
        linear-gradient(100deg,#623823,#a65d35 42%,#67391f 80%,#915432)">
      <div style="${well};padding:4px 5px 7px">
        ${cartridge(state, now, phase, locked)}
        <div style="${strip};${caption};margin:6px 2px">
          <span style="color:${mint}">Size ${p.size}</span>
          <span>Newest first</span>
        </div>
        <div role="group" aria-label="Tape size" style=${octet}>
          ${now.register.map((note, i) => {
            const read = i + 1 === p.size
            const color = read ? ink : i === 0 ? orange : cream
            return html`
              <button type="button" aria-pressed=${String(read)}
                aria-label=${`Set Size to ${i + 1} · ${nameOf(note)}`}
                title=${`Read ${i + 1} back · ${nameOf(note)}`}
                @click=${() => change({ size: i + 1 })}
                style="padding:3px 0;display:grid;gap:3px;min-height:43px;
                  color:${color};background:${read ? mint : '#111417'};border:1px solid ${read ? mint : '#55473a'};
                  box-shadow:${read ? '0 0 8px #72ffcd5c' : 'inset 0 2px 3px #0008'}">
                <span style="font:11px monospace">${i + 1}</span>
                <b style="font:700 clamp(10px,2.75cqi,15px) monospace">${nameOf(note)}</b>
              </button>`
          })}
        </div>
      </div>
      <div style="display:grid;gap:4px;grid-template-columns:1fr 1.23fr 1fr;padding-bottom:4px">
        <button type="button" style="${key(canRewind ? cream : '#bca586')};cursor:${canRewind ? 'pointer' : 'default'}"
          ?disabled=${!canRewind} title=${canRewind ? 'Reset tape to source' : 'At the start of the tape'}
          @click=${() => change(rewind())}>Rewind</button>
        <button type="button" style=${key(locked ? mint : orange)}
          aria-pressed=${String(locked)} title=${locked ? 'Resume weighted writes' : `Hold the last ${p.size} pitches`}
          @click=${() => change(locked ? { locked: 0 } : catchLoop(p, now))}>
          ${locked ? '∞ Release' : '∞ Catch loop'}</button>
        <button type="button" style=${key(cream)}
          title=${locked ? 'Rotate the held loop by one note' : 'Continue from the end of this pass'}
          @click=${() => change(advance(p, length))}>${locked ? 'Rotate' : 'Next pass'}</button>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:7px;min-width:0">
        ${sourceEditor(state, now)}${weights(state, now)}
      </div>
      ${taps(state)}
    </div>`
}

export const generator: Generator = {
  id: 'oxbow',
  title: 'Oxbow Rewind',
  help: 'Tap a tape cell to set Size. Last recalls it, Octave moves it and New draws from the eight sliders. Catch loop holds that history. Next pass keeps writing. Rewind starts over from the source.',
  accent: mint,
  dials,
  presets: [
    { name: 'Walnut bend', patch: initial },
    {
      name: 'Twin ferries',
      patch: program(2, {
        root: 62,
        size: 7,
        last: 48,
        octave: 12,
        new: 40,
        down: 0,
        up: 1,
        rateA: 3,
        tapA: 5,
        rateB: 5,
        gate: 48,
        seed: 971,
      }),
    },
    {
      name: 'Low water',
      patch: program(1, {
        root: 41,
        size: 4,
        last: 80,
        octave: 0,
        new: 20,
        rate: 0,
        gate: 94,
        seed: 19,
      }),
    },
    {
      name: 'Glass rapids',
      patch: program(4, {
        root: 65,
        size: 8,
        last: 31,
        octave: 36,
        new: 33,
        down: 1,
        up: 1,
        rate: 2,
        gate: 39,
        seed: 29,
      }),
    },
  ],
  generate,
  face,
}

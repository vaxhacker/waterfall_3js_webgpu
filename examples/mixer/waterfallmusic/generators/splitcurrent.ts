import type { Dial, Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

const names = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const pitchName = (n: number) => names[n % 12]! + (Math.floor(n / 12) - 1)
const scales = [
  { label: 'Minor pent.', tones: [0, 3, 5, 7, 10] },
  { label: 'Major pent.', tones: [0, 2, 4, 7, 9] },
  { label: 'Minor', tones: [0, 2, 3, 5, 7, 8, 10] },
  { label: 'Major', tones: [0, 2, 4, 5, 7, 9, 11] },
  { label: 'Dorian', tones: [0, 2, 3, 5, 7, 9, 10] },
  { label: 'Locrian', tones: [0, 1, 3, 5, 6, 8, 10] },
  { label: 'Chromatic', tones: names.map((_, i) => i) },
]
const movement = ['Forward', 'Reverse', 'Bounce']
const pulse = [0.5, 1, 2, 4]
const rhythm = ['Rest', 'Hit', 'Accent', 'Tie', 'Double']
const auxiliary = [
  {
    key: 'lift',
    label: 'Transpose A',
    min: -24,
    max: 24,
    initial: [0, 5, -3, 7, 0, -5, 12, 2],
    count: 3,
    div: 0,
  },
  {
    key: 'jump',
    label: 'Transpose B',
    min: -24,
    max: 24,
    initial: [0, 12, 0, -12, 7, 0, 12, 0],
    count: 4,
    div: 0,
  },
  {
    key: 'force',
    label: 'Velocity',
    min: 1,
    max: 127,
    initial: [96, 73, 89, 81, 106, 80, 100, 72],
    count: 5,
    div: 1,
  },
]
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const wrap = (v: number, n: number) => ((v % n) + n) % n
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const signed = (n: number) => (n > 0 ? '+' : '') + n
const maxShift = 4095

function field(key: string, label: string, min: number, max: number, value: number): Dial {
  return { key, label, min, max, step: 1, value, hidden: true }
}

function row(key: string, label: string, count: number, min: number, max: number, values: number[]) {
  return [
    field(key + 'Count', label + ' length', 1, values.length, count),
    ...values.map((v, i) => field(key + i, label + ' ' + (i + 1), min, max, v)),
  ]
}

const controls: Dial[] = [
  {
    key: 'rate',
    label: 'Rhythm grid',
    min: 0,
    max: 3,
    step: 1,
    value: 1,
    choices: ['1/32', '1/16', '1/8', '1/4'],
  },
  { key: 'transpose', label: 'Global transpose', min: -24, max: 24, step: 1, value: 0, unit: ' st' },
  { key: 'gate', label: 'Gate', min: 5, max: 100, step: 1, value: 78, unit: '%' },
  { key: 'trim', label: 'Velocity trim', min: -48, max: 48, step: 1, value: 0 },
  field('shift', 'First slot offset', 0, maxShift, 0),
  field('root', 'Root', 36, 71, 48),
  field('scale', 'Scale', 0, scales.length - 1, 0),
  field('advance', 'Pitch advance', 0, 1, 0),
  field('pitchWay', 'Pitch direction', 0, movement.length - 1, 0),
  field('beatWay', 'Rhythm direction', 0, movement.length - 1, 0),
  field('pitchStart', 'Pitch rotation', 0, 15, 0),
  field('beatStart', 'Rhythm rotation', 0, 15, 0),
  ...row('pitch', 'Degree', 5, -7, 14, [0, 3, 5, 2, 4, 7, 1, 3, 5, 2, 0, 7, 3, 8, 5, 1]),
  ...row('beat', 'Trigger', 7, 0, 4, [2, 0, 1, 1, 3, 0, 4, 1, 2, 1, 0, 1, 1, 0, 1, 0]),
  ...auxiliary.flatMap(a => [
    field(a.key + 'Div', a.label + ' slot divider', 0, 16, a.div),
    ...row(a.key, a.label, a.count, a.min, a.max, a.initial),
  ]),
]

// One patch-local A/B pocket. Save the generating lists and first slot so the
// recalled passage stays editable and can follow a new host loop length.
const dials = [
  ...controls,
  field('stage', 'Stage view', 0, 1, 0),
  field('caught', 'Captured host steps', 0, 24, 0),
  ...controls.map(d => field('saved_' + d.key, 'Stored ' + d.label, d.min, d.max, d.value)),
]

export function capture(p: Patch, length: number): Patch {
  const pocket: Patch = { caught: length }
  for (const { key } of controls) pocket['saved_' + key] = p[key]!
  return pocket
}

export function swap(p: Patch, length: number): Patch {
  if (!p.caught) return {}
  const edits = capture(p, length)
  for (const { key } of controls) edits[key] = p['saved_' + key]!
  return edits
}

function period(count: number, way: number) {
  return way === 2 && count > 1 ? 2 * count - 2 : count
}

function position(n: number, count: number, way: number, rotation: number) {
  const t = wrap(n, period(count, way))
  const i = way === 1 ? count - 1 - t : t < count ? t : 2 * count - 2 - t
  return wrap(i + rotation, count)
}

function baseNote(p: Patch, degree: number) {
  const tones = scales[p.scale!]!.tones
  return p.root! + 12 * Math.floor(degree / tones.length) + tones[wrap(degree, tones.length)]!
}

function section(p: Patch, key: string, slot: number, off: number) {
  const divisor = p[key + 'Div']!
  if (!divisor) return off
  return p[key + wrap(Math.floor(slot / divisor), p[key + 'Count']!)]!
}

const strikes = (kind: number) => kind !== 0 && kind !== 3

// Count a complete traversal and its prefix once. This allows seeking in
// on-hit mode without replaying thousands of slots or depending on transport history.
export function slotReader(p: Patch) {
  const cycle = period(p.beatCount!, p.beatWay!)
  const beatAt = (n: number) => position(n, p.beatCount!, p.beatWay!, p.beatStart!)
  const trigger = (n: number) => p['beat' + beatAt(n)]!
  const prefix = [0]
  for (let i = 0; i < cycle; i++) prefix.push(prefix[i]! + Number(strikes(trigger(i))))
  const at = (slot: number) => {
    const n = p.advance ? Math.floor(slot / cycle) * prefix[cycle]! + prefix[wrap(slot, cycle)]! : slot
    const pitch = position(n, p.pitchCount!, p.pitchWay!, p.pitchStart!)
    const beat = beatAt(slot)
    const kind = p['beat' + beat]!
    const shifts = section(p, 'lift', slot, 0) + section(p, 'jump', slot, 0)
    const note = clamp(baseNote(p, p['pitch' + pitch]!) + shifts + p.transpose!, 0, 127)
    const velocity = clamp(section(p, 'force', slot, 92) + p.trim! + (kind === 2 ? 24 : 0), 1, 127)
    return { pitch, beat, kind, note, velocity }
  }
  return { at, trigger, cycle }
}

// A double strikes the same pitch twice. The second strike owns any ties.
// Ties across the left edge re-articulate their source at zero. An all-tie
// row or a tie after a rest is silent. At most 96 hits in 24 sixteenths.
export function generate(p: Patch, length: number): Hit[] {
  const { at, trigger, cycle } = slotReader(p)
  const unit = pulse[p.rate!]!
  const start = p.shift!
  const hits: Hit[] = []
  for (let i = 0; i * unit < length; i++) {
    const slot = start + i
    let source = slot
    if (i === 0) {
      while (slot - source < cycle && trigger(source) === 3) source--
    }
    const { kind, note, velocity } = at(source)
    if (!strikes(kind)) continue
    let ties = 0
    while (ties < cycle && trigger(slot + ties + 1) === 3) ties++
    const carried = source !== slot
    const count = kind === 4 && !carried ? 2 : 1
    // A carried double started halfway through its source slot. Keep its
    // remaining release time aligned with the last half of the final tie.
    const gate = p.gate! / 100
    const tail = carried && kind === 4 ? (1 + gate) / 2 : gate / count
    for (let j = 0; j < count; j++) {
      const onset = (i + j / count) * unit
      if (onset >= length) break
      const hold = j + 1 === count ? ties : 0
      const duration = unit * (hold + tail)
      hits.push({ at: onset, length: Math.min(length - onset, duration), note, velocity })
    }
  }
  return hits
}

const lime = '#d9ff52'
const red = '#ff7164'
const ivory = '#fff4d7'
const ink = '#21182e'
const strip = 'display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0;'
const keyStyle =
  'min-width:0;padding:3px 7px;border-radius:6px;font:700 12px system-ui;box-shadow:inset 0 2px #fff4,0 2px #100a18;'
const selectStyle =
  keyStyle + 'padding:3px 1px;color:#fff4d7;border:1px solid #75627b;background:#362642;cursor:pointer;'
const checks = 'background:repeating-conic-gradient(#fff4d7 0 25%,#251732 0 50%) 0 / 12px 12px;'

function skate({ html, svg }: Face, paint: string, wheel: number, reverse: boolean) {
  return html`<svg aria-hidden="true" viewBox="0 0 68 42"
    style=${'width:52px;height:32px;max-width:none;display:block;transform:scaleX(' + (reverse ? -1 : 1) + ')'}>
    <g stroke-linejoin="round" stroke-linecap="round">
      <path stroke=${paint} stroke-width="2" d="M2 20h13M8 14h8M8 26h5"/>
      <path fill=${ivory} stroke=${ink} stroke-width="2" d="M19 2h18l2 9 7 6 12 3q6 2 5 8H17l-1-8z"/>
      <path fill=${paint} stroke=${ink} d="M18 7l18 1-3 9 10 6h16l3 4H17z"/>
      <path fill=${ink} d="M25 9l1 4 5 1-4 2 1 5-4-3-4 2 2-5-3-3 5 1z"/>
      <path stroke=${ink} stroke-width="2" d="M35 12l6-3m-3 6 5-3m-2 6 5-3M16 29h47"/>
      ${[25, 52].map(
        x => svg`<g transform=${'translate(' + x + ' 35) rotate(' + wheel + ')'}>
        <circle r="6" fill=${paint} stroke=${ink} stroke-width="1.5"/>
        <circle r="2.6" fill=${ink}/><path d="M0-4h2" stroke="white" stroke-width="1.6"/>
      </g>`,
      )}
      <path d="M57 6v9m-4-5h8" stroke=${ivory} stroke-width="1.5"/>
    </g>
  </svg>`
}

function rink(state: Face, lane: 'pitch' | 'beat', current: number) {
  const { html, svg, tick, patch: p, change } = state
  const melodic = lane === 'pitch'
  const label = melodic ? 'Pitch' : 'Rhythm'
  const paint = melodic ? lime : red
  const count = p[lane + 'Count']!
  const way = p[lane + 'Way']!
  const origin = p[lane + 'Start']! % count
  const columns = count > 8 ? Math.ceil(count / 2) : count
  const value = (n: number) => (melodic ? pitchName(baseNote(p, n)) : rhythm[n]!)
  const fieldName = (i: number) => label + ' slot ' + (i + 1)
  const selectValue = (e: Event) => Number((e.currentTarget as HTMLSelectElement).value)
  const badge = (i: number) => {
    const active = current === i
    const key = lane + i
    const n = p[key]!
    const bright = active || (!melodic && n === 2)
    const shade = bright ? paint : melodic ? '#414636' : n ? '#683443' : '#2d1f37'
    const caption = melodic ? value(n) : ['−', '●', '!', '⌒', '×2'][n]!
    return html`<div style="position:relative;display:grid;justify-items:center;min-width:0">
      <div style="height:32px;display:grid;place-items:center;width:100%;position:relative">
        ${
          active
            ? html`<span style="position:absolute;display:flex;justify-content:center;width:100%">
              ${skate(state, paint, Math.max(0, tick) * 330, way === 1)}</span>`
            : html`<span style=${'font:800 11px monospace;color:' + paint}>${String(i + 1).padStart(2, '0')}</span>`
        }
      </div>
      <div style=${
        'position:relative;display:grid;place-items:center;border:1px solid ' +
        (active ? ivory : shade) +
        ';min-width:0;width:100%;max-width:78px;height:33px;border-radius:9px;background:linear-gradient(#fff1,transparent 50%),' +
        shade +
        ';color:' +
        (bright ? ink : ivory) +
        ';box-shadow:inset 0 2px #fff3,0 3px #110c1a' +
        (active ? ',0 0 10px ' + paint + '88' : '')
      }>
        <span style=${'font:800 ' + (melodic ? 'clamp(10px,3.8cqw,15px)' : '17px') + ' system-ui;letter-spacing:-.4px'}>${caption}</span>
        ${
          !p.stage
            ? html`<select aria-label=${fieldName(i)}
          title=${fieldName(i) + ' · ' + value(n)}
          style="position:absolute;inset:0;width:100%;height:100%;min-height:0;appearance:none;cursor:pointer;background:transparent;border:0;color:transparent;padding:0"
          @change=${(e: Event) => change({ [key]: selectValue(e) })}>
          ${range(melodic ? 22 : rhythm.length).map(k => {
            const v = melodic ? k - 7 : k
            return html`<option value=${v} .selected=${n === v} style="background:#21182e;color:#fff4d7">${value(v)}</option>`
          })}
        </select>`
            : null
        }
      </div>
    </div>`
  }
  return html`<div style="display:grid;gap:6px;min-width:0">
    <div style=${strip + 'color:' + paint}>
      <strong style="font:italic 1000 clamp(12px,4.5cqw,18px) system-ui;text-transform:uppercase;letter-spacing:-.3px;margin-right:auto">${label}</strong>
      ${
        p.stage
          ? html`<span>${current + 1} / ${count} · ${movement[way]}</span>`
          : html`<select style=${selectStyle} aria-label=${label + ' length'} title=${label + ' length'}
          @change=${(e: Event) => {
            const size = selectValue(e)
            change({ [lane + 'Count']: size, [lane + 'Start']: origin % size })
          }}>
          ${range(16).map(n => html`<option value=${n + 1} .selected=${n + 1 === count}>×${n + 1}</option>`)}
        </select>
        <select style=${selectStyle} aria-label=${label + ' direction'} title=${label + ' direction'}
          @change=${(e: Event) => change({ [lane + 'Way']: selectValue(e) })}>
          ${movement.map((name, n) => html`<option value=${n} .selected=${n === way}>${name}</option>`)}
        </select>
        <button type="button" style=${keyStyle + 'color:' + paint + ';padding:3px 5px;background:#362642;border:1px solid #75627b'}
          ?disabled=${count === 1} aria-label=${'Rotate ' + label + ' by one slot, now ' + origin}
          title="Rotate one slot"
          @click=${(e: MouseEvent) => change({ [lane + 'Start']: wrap(origin + (e.shiftKey ? -1 : 1), count) })}>Rotate ${origin}</button>`
      }
    </div>
    <div style=${
      'position:relative;padding:7px clamp(8px,4cqw,26px) 11px;background:#191322;border-radius:42px;border:2px solid ' +
      paint +
      ';box-shadow:inset 0 0 13px ' +
      paint +
      '44,0 0 5px ' +
      paint +
      '44'
    }>
      <svg aria-hidden="true" viewBox="0 0 560 90" preserveAspectRatio="none"
        style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none">
        <rect x="6" y="5" width="548" height="80" fill="none" stroke=${paint} rx="40" opacity=".65"/>
        <rect x="13" y="9" width="534" height="72" fill="none" stroke=${paint} rx="36"
          stroke-width="2" opacity=".45" stroke-dasharray="7 10" stroke-dashoffset=${Math.max(0, tick) * -12}/>
        ${[0, 1].map(
          side => svg`<path d="M16 33l7 11-7 11m-7-22 7 11-7 11" stroke=${paint} fill="none"
          stroke-width="2" transform=${side ? 'translate(560 0) scale(-1 1)' : ''}/>`,
        )}
      </svg>
      <div style=${'position:relative;display:grid;gap:4px 3px;grid-template-columns:repeat(' + columns + ',minmax(0,1fr))'}>
        ${range(count).map(badge)}
      </div>
    </div>
  </div>`
}

function face(state: Face) {
  const { html, patch: p, tick, length, change, notes } = state
  const t = Math.max(0, tick) % length
  const slot = p.shift! + Math.floor(t / pulse[p.rate!]!)
  const head = slotReader(p).at(slot)
  const live = notes.find(h => h.at <= t && h.at + h.length > t)
  const stage = p.stage === 1
  const same = p.caught === length && controls.every(({ key }) => p[key] === p['saved_' + key])
  const action = (shade: string) =>
    keyStyle +
    'min-width:36px;min-height:36px;background:' +
    shade +
    ';color:' +
    ink +
    ';border:1px solid #100b1b'
  const select = (key: string, label: string, min: number, items: string[]) =>
    html`<select style=${selectStyle} aria-label=${label} title=${label}
      @change=${(e: Event) => change({ [key]: Number((e.currentTarget as HTMLSelectElement).value) })}>
      ${items.map((name, i) => html`<option value=${min + i} .selected=${p[key] === min + i}>${name}</option>`)}
    </select>`
  const stripEditor = (a: (typeof auxiliary)[number]) => {
    const size = p[a.key + 'Count']!
    const div = p[a.key + 'Div']!
    const steps = range(size)
    return html`<div style="display:grid;gap:5px;margin-top:8px;min-width:0">
      <div style=${strip}>
        <strong style="margin-right:auto">${a.label}${a.key === 'force' ? '' : ' (st)'}</strong>
        ${select(
          a.key + 'Count',
          a.label + ' length',
          1,
          range(a.initial.length).map(i => '×' + (i + 1)),
        )}
        ${select(a.key + 'Div', a.label + ' advance', 0, ['Off', ...range(16).map(i => i + 1 + (i ? ' slots' : ' slot'))])}
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(49px,1fr));gap:4px">
        ${steps.map(i => {
          const key = a.key + i
          const active = div && Math.floor(slot / div) % size === i
          return html`<input aria-label=${a.label + ' slot ' + (i + 1)} type="number"
            min=${a.min} max=${a.max} step="1" .value=${String(p[key]!)}
            style=${selectStyle + 'height:34px;text-align:center;width:100%;' + (active ? 'color:' + lime + ';border-color:' + lime : '')}
            @change=${(e: Event) => {
              const input = e.currentTarget as HTMLInputElement
              const value = Number.isFinite(input.valueAsNumber)
                ? clamp(Math.round(input.valueAsNumber), a.min, a.max)
                : p[key]!
              input.value = String(value)
              change({ [key]: value })
            }}>`
        })}
      </div>
    </div>`
  }
  const next = Math.ceil(length / pulse[p.rate!]!)
  const shift = (by: number) => change({ shift: clamp(p.shift! + by, 0, maxShift) })
  return html`<div style="container-type:inline-size;display:grid;grid-template-columns:minmax(0,1fr);gap:9px;padding:9px;
    color:#fff4d7;background:repeating-linear-gradient(113deg,#fff0 0 12px,#ffffff04 12px 14px),linear-gradient(150deg,#422441,#231932 60%,#351f39);
    border-radius:12px;border:1px solid #916074;box-shadow:inset 0 2px #ffb39355,inset 0 -3px #150e20;font:12px/1.25 system-ui">
    <div style=${strip + 'gap:7px'}>
      <span style="font:italic 1000 clamp(17px,5.6cqw,30px)/1 system-ui;text-shadow:2px 2px #191220;letter-spacing:-1px">
        <span style="color:#d9ff52">${p.pitchCount}</span> × <span style="color:#ff7164">${p.beatCount}</span>
      </span>
      <span aria-hidden="true" style=${checks + 'height:12px;flex:1;transform:skew(-16deg)'}></span>
      <span style="min-width:48px;padding:4px;color:#fff4d7;background:#100d18;border-radius:4px;font:bold 15px monospace;text-align:center"
        title="Sounding pitch including both transpose lists">${live ? pitchName(live.note) : '···'}</span>
      <button type="button" style=${action(ivory)} @click=${() => change({ stage: Number(!stage) })}>
        ${stage ? 'Edit lists' : 'Stage view'}</button>
    </div>
    ${rink(state, 'pitch', head.pitch)}
    ${
      stage
        ? null
        : html`<div style=${strip + 'justify-content:space-between'}>
      ${select(
        'root',
        'Pitch root',
        36,
        range(36).map(i => pitchName(36 + i)),
      )}
      ${select(
        'scale',
        'Pitch scale',
        0,
        scales.map(s => s.label),
      )}
      ${select('advance', 'Advance pitch', 0, ['Each slot', 'On hits'])}
    </div>`
    }
    ${rink(state, 'beat', head.beat)}
    ${
      stage
        ? null
        : html`<div style=${strip + 'justify-content:space-around;font-size:11px;color:#ffe2cf'}>
      <span>− Rest</span><span>● Hit</span><span>! Accent</span><span>⌒ Tie</span><span>×2 Double</span>
    </div>`
    }
    <section aria-label="Transpose and velocity">
      <div style="color:#fff4d7;padding:7px 4px;font-weight:650;border-block:1px solid #77516e">
        Transpose &amp; velocity · ${auxiliary.filter(a => p[a.key + 'Div']).length} active
      </div>
      ${stage ? null : auxiliary.map(stripEditor)}
    </section>
    <div style=${strip + 'justify-content:space-between;gap:7px'}>
      <div style=${strip}>
        <button type="button" title=${'Move back ' + (stage ? next : 1) + ' slots'} aria-label=${stage ? 'Previous phrase' : 'Shift back one slot'}
          ?disabled=${!p.shift} style=${action(p.shift ? lime : '#887b92')} @click=${() => shift(stage ? -next : -1)}>${stage ? 'Prev' : '−'}</button>
        <span style="min-width:56px;text-align:center;font-weight:bold">Shift ${signed(p.shift!)}</span>
        <button type="button" title=${'Move forward ' + (stage ? next : 1) + ' slots'} aria-label=${stage ? 'Next phrase' : 'Shift forward one slot'}
          ?disabled=${p.shift === maxShift} style=${action(p.shift === maxShift ? '#887b92' : lime)} @click=${() => shift(stage ? next : 1)}>${stage ? 'Next' : '+'}</button>
        <button type="button" title="Return to the first slot" ?disabled=${!p.shift}
          style=${action(p.shift ? ivory : '#887b92')} @click=${() => change({ shift: 0 })}>Rewind</button>
      </div>
      <div style=${strip}>
        <button type="button" style=${action(same ? '#887b92' : red)} ?disabled=${same}
          title="Capture current setup"
          @click=${() => change(capture(p, length))}>${same ? 'Caught' : p.caught ? 'Replace' : 'Catch'}</button>
        <button type="button" style=${action(!p.caught || same ? '#887b92' : ivory)} ?disabled=${!p.caught || same}
          title=${!p.caught ? 'No captured setup' : same ? 'Current setup matches the capture' : 'Swap current and captured setups'}
          @click=${() => change(swap(p, length))}>Swap · ${!p.caught ? 'empty' : same ? 'same' : p.caught}</button>
      </div>
    </div>
  </div>`
}

function program(name: string, edits: Patch) {
  return { name, patch: { ...Object.fromEntries(controls.map(d => [d.key, d.value])), ...edits } }
}

export const generator: Generator = {
  id: 'splitcurrent',
  title: 'Split Current Club',
  help: 'Choose a note or trigger on each pad. Shift moves the start by one slot, or a whole phrase in Stage view. Catch keeps one setup for Swap until a program change or reset.',
  accent: lime,
  dials,
  presets: [
    program('Lime wheels', {}),
    program('Velvet rope', {
      root: 41,
      scale: 4,
      advance: 1,
      pitchCount: 6,
      pitchWay: 2,
      beatCount: 8,
      rate: 2,
      gate: 96,
      pitch0: 0,
      pitch1: 4,
      pitch2: 2,
      pitch3: 6,
      pitch4: 1,
      pitch5: 7,
      beat0: 1,
      beat1: 3,
      beat2: 0,
      beat3: 2,
      beat4: 1,
      beat5: 0,
      beat6: 1,
      beat7: 3,
      liftDiv: 4,
      liftCount: 3,
      lift0: 0,
      lift1: -5,
      lift2: 2,
      forceDiv: 2,
      forceCount: 4,
    }),
    program('Disco stairs', {
      root: 50,
      scale: 1,
      pitchWay: 1,
      pitchCount: 4,
      beatCount: 9,
      beatWay: 2,
      gate: 43,
      pitch0: 0,
      pitch1: 2,
      pitch2: 6,
      pitch3: 5,
      beat0: 2,
      beat1: 1,
      beat2: 0,
      beat3: 4,
      beat4: 0,
      beat5: 1,
      beat6: 2,
      beat7: 0,
      beat8: 4,
      liftDiv: 8,
      liftCount: 2,
      jumpDiv: 3,
      jumpCount: 3,
      forceDiv: 1,
      forceCount: 7,
    }),
  ],
  generate,
  face,
}

import type { Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

const keys = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const lanes = Array.from({ length: 16 }, (_, i) => i)
const ink = (i: number) => `hsl(${329 - i * 7} 92% 73%)`
const pitch = (n: number) => keys[n % 12]! + (Math.floor(n / 12) - 1)
const mask = (...steps: number[]) => steps.reduce((m, i) => m | (1 << i), 0)

// Index randomness by voice, so muting a neighbour never re-rolls the remaining clocks.
function draw(seed: number, i: number) {
  let n = Math.imul(seed + 1, 747796405) ^ Math.imul(i + 37, 2891336453)
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

function voices(p: Patch, played?: readonly number[]) {
  const chord = played ? [...played] : keys.map((_, i) => i).filter(i => p.chord! & (1 << i))
  if (!chord.length) chord.push(0)
  if (p.order === 1) chord.reverse()
  if (p.order === 2) chord.sort((a, b) => draw(p.seed!, a) - draw(p.seed!, b))
  const divisions = [1, 2, 4, 8]
  const spread = p.spread! / 100
  return lanes.slice(0, p.count).map(i => {
    const ratio =
      p.law === 0
        ? 1 + spread * i
        : p.law === 1
          ? 1 / (1 + spread * i)
          : 1 + spread * i * (0.5 + draw(p.seed!, i + 99))
    const speed = Math.min(3, Math.max(0.25, ratio * (1 + p['rate' + i]! / 100)))
    // Preserve the end of dense patterns within the host's 512-event budget.
    const interval = Math.max(0.5, 24 / Math.floor(512 / p.count!), divisions[p.pace!]! / speed)
    const register = played ? 0 : p.base! + 12 * (Math.floor(i / chord.length) % 4)
    const noteAt = (hit: number) => register + chord[(i + hit * p.advance!) % chord.length]!
    return { i, interval, noteAt, first: i && p.opening === 0 ? 1 : 0 }
  })
}

function generate(p: Patch, length: number, played?: readonly number[]) {
  const grid = [0, 0.25, 0.5, 1, 2][p.snap!]!
  const events = new Map<string, Hit>()
  for (const { i, interval, noteAt, first } of voices(p, played)) {
    for (let hit = first; hit * interval < length; hit++) {
      const raw = hit * interval
      const at = grid ? Math.round(raw / grid) * grid : Math.round(raw * 10000) / 10000
      if (at >= length) continue
      const note = noteAt(hit)
      const velocity = Math.round(102 - i * 2 + 14 * Math.cos((hit + i) * 1.6))
      const duration = Math.min(length - at, (interval * p.gate!) / 100)
      const key = `${at}/${note}`
      const prior = events.get(key)
      if (!prior || prior.velocity < velocity) events.set(key, { at, length: duration, note, velocity })
    }
  }
  const notes = [...events.values()].sort((a, b) => a.at - b.at || a.note - b.note)
  // A snapped chord or a rotating voice can revisit a held pitch.
  const held = new Map<number, Hit>()
  for (const hit of notes) {
    const previous = held.get(hit.note)
    if (previous) previous.length = Math.min(previous.length, hit.at - previous.at)
    held.set(hit.note, hit)
  }
  return notes
}

function face({ html, svg, patch: p, tick, length, notes, change, readPatch = () => p }: Face) {
  const t = Math.max(0, tick) % length
  const parts = voices(p)
  const index = Math.min(p.edit!, parts.length - 1)
  const current = parts[index]!
  const rate = 'rate' + index
  const trim = p[rate]!
  const shade = ink(index)
  const armLength = (i: number) => 209 - i * 9
  const sweep = 1.08
  const phase = (interval: number) => t / interval
  const active = (n: number) => notes.some(hit => hit.note === n && t >= hit.at && t < hit.at + hit.length)
  const button = (color: string, on: boolean) =>
    `padding:2px;min-width:0;min-height:36px;font:600 12px monospace;color:${on ? '#141421' : color};background:${on ? color : '#232332'};border:1px solid ${on ? color : '#414056'}`
  return html`
    <div style="display:grid;gap:7px;padding:8px;background:#191824;color:#f7effa;border:1px solid #433849;border-radius:8px">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px;font:12px monospace">
        <span style="color:#ff99d7">HELD CHORD</span><span>${parts.length} arms · ${notes.length} strikes</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:3px">
        ${[0, 6].map(
          start => html`
          <div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:3px;flex:1 1 216px">
          ${keys.slice(start, start + 6).map((_, offset) => {
            const i = start + offset
            const bit = 1 << i
            const on = Boolean(p.chord! & bit)
            const name = keys[(p.base! + i) % 12]!
            return html`<button type="button" style=${button('#fc8dcd', on)}
              aria-label=${'Chord tone ' + name} aria-pressed=${on} ?disabled=${p.chord === bit}
              @click=${() => {
                const chord = readPatch().chord! ^ bit
                if (chord) change({ chord })
              }}>${name}</button>`
          })}
          </div>`,
        )}
      </div>
      <div style="background:#100f1a;border-radius:6px">
        <div style="padding:6px 10px 0;display:flex;justify-content:space-between;color:${shade};font:clamp(12px,3cqi,16px) monospace">
          <span>ARM ${index + 1}</span><span>${current.interval.toFixed(2)} × 1/16</span>
        </div>
      <svg viewBox="0 0 520 229" style="width:100%;display:block"
        role="img" aria-label="Pendulum phases and generated notes with the current play position">
        <g fill="none">
          ${parts.map(({ i }) => {
            if (i % 4 && i !== index && i !== parts.length - 1) return null
            const r = armLength(i)
            const x = r * Math.sin(sweep)
            const y = r * Math.cos(sweep)
            return svg`<path transform="translate(260 12) scale(1 .78)" d=${`M${-x} ${y} A${r} ${r} 0 0 0 ${x} ${y}`}
              stroke=${i === index ? shade : '#51475f'} opacity=${i === index ? 0.56 : 1} vector-effect="non-scaling-stroke"/>`
          })}
          <path d="M58 96 L260 12 L462 96 M260 12V181" stroke="#706581" stroke-dasharray="3 5"/>
        </g>
        ${parts.map(({ i, interval, noteAt, first }) => {
          const pos = phase(interval)
          const note = noteAt(Math.max(first, Math.floor(pos)))
          const arc = Math.cos(Math.PI * pos) * sweep
          const radius = armLength(i)
          const x = 260 - Math.sin(arc) * radius
          const y = 12 + Math.cos(arc) * radius * 0.78
          const flash = active(note) && pos >= first
          return svg`
            <path d=${`M260 12 L${x} ${y}`} stroke=${ink(i)} stroke-width=${i === index ? 2.5 : 1} opacity=${i === index ? 0.95 : 0.48}/>
            <circle cx=${x} cy=${y} r=${flash ? 13 : 8} fill=${ink(i)} opacity=".17"/>
            <circle cx=${x} cy=${y} r=${i === index ? 7 : 5} stroke=${i === index ? 'white' : ink(i)} fill=${flash ? 'white' : ink(i)}/>`
        })}
        <circle cx="260" cy="12" r="5" fill="#fff"/>
        ${Array.from({ length }, (_, i) => svg`<path d=${`M${12 + (i * 496) / length} 186v34`} stroke=${i % 4 ? '#302e45' : '#5f526c'}/>`)}
        ${notes.map(hit => svg`<rect x=${12 + (hit.at * 496) / length} y=${215 - (hit.note - p.base!) * 0.6} width=${Math.max(1, (hit.length * 496) / length)} height="3" rx="1.5" fill=${ink(Math.floor((hit.note - p.base!) / 3))}/>`)}
        <path d=${`M${12 + (t * 496) / length} 182v40`} stroke="#fff" stroke-width="2"/>
      </svg>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(49px,1fr));gap:4px">
        ${parts.map(
          ({ i, interval, noteAt, first }) => html`
          <button type="button" aria-label=${'Edit arm ' + (i + 1)} aria-pressed=${index === i}
            style=${button(ink(i), index === i)} @click=${() => change({ edit: i })}>
            ${i + 1} <span style="font-weight:400">${pitch(noteAt(Math.max(first, Math.floor(phase(interval)))))}</span>
          </button>`,
        )}
      </div>
      <label style="display:flex;gap:7px;align-items:center;font:12px monospace;color:${shade}">
        Arm ${index + 1} rate
        <input type="range" min="-40" max="40" .value=${String(trim)}
          style=${`accent-color:${shade};min-width:45px;flex:1;width:60px;height:28px`}
          @input=${(e: Event) => change({ [rate]: (e.currentTarget as HTMLInputElement).valueAsNumber })}>
        ${trim > 0 ? '+' : ''}${trim}%
      </label>
    </div>`
}

export const generator: Generator = {
  id: 'ebb',
  title: 'Ebb & Flow',
  accent: '#ff83c7',
  help: 'Up to sixteen pendulums strike a held chord at different points in their arcs.',
  dials: [
    { key: 'base', label: 'Base note', min: 36, max: 72, step: 1, value: 48 },
    { key: 'count', label: 'Arms', min: 1, max: 16, step: 1, value: 7 },
    {
      key: 'pace',
      label: 'First arm',
      min: 0,
      max: 3,
      step: 1,
      value: 2,
      choices: ['1/16', '1/8', '1/4', '1/2'],
    },
    {
      key: 'law',
      label: 'Rate spread',
      min: 0,
      max: 2,
      step: 1,
      value: 0,
      choices: ['Faster', 'Slower', 'Drift'],
    },
    { key: 'spread', label: 'Spacing', min: 0, max: 30, step: 0.5, value: 6.5, unit: '%' },
    {
      key: 'order',
      label: 'Chord order',
      min: 0,
      max: 2,
      step: 1,
      value: 0,
      choices: ['Up', 'Down', 'Shuffle'],
    },
    { key: 'advance', label: 'Tone stride', min: 0, max: 5, step: 1, value: 0 },
    {
      key: 'opening',
      label: 'First strike',
      min: 0,
      max: 1,
      step: 1,
      value: 0,
      choices: ['Lead only', 'Together'],
    },
    {
      key: 'snap',
      label: 'Snap',
      min: 0,
      max: 4,
      step: 1,
      value: 0,
      choices: ['Free', '1/64', '1/32', '1/16', '1/8'],
    },
    { key: 'gate', label: 'Gate', min: 5, max: 100, step: 1, value: 38, unit: '%' },
    { key: 'seed', label: 'Drift seed', min: 1, max: 999, step: 1, value: 76 },
    { key: 'chord', label: 'Held chord', min: 1, max: 4095, step: 1, value: mask(0, 3, 7, 10), hidden: true },
    { key: 'edit', label: 'Selected arm', min: 0, max: 15, step: 1, value: 0, hidden: true },
    ...lanes.map(i => ({
      key: 'rate' + i,
      label: 'Arm ' + (i + 1) + ' trim',
      min: -40,
      max: 40,
      step: 1,
      value: 0,
      hidden: true,
    })),
  ],
  presets: [
    { name: 'Rose current', patch: { chord: mask(0, 3, 7, 10), count: 7, spread: 6.5, pace: 2, gate: 38 } },
    {
      name: 'Glass steps',
      patch: {
        base: 55,
        chord: mask(0, 2, 7, 9),
        count: 5,
        pace: 1,
        law: 1,
        opening: 1,
        advance: 1,
        order: 1,
        spread: 18,
        snap: 3,
        gate: 55,
      },
    },
    {
      name: 'Long eclipse',
      patch: {
        base: 40,
        chord: mask(0, 5, 7, 10),
        count: 12,
        pace: 3,
        law: 2,
        order: 2,
        advance: 3,
        spread: 11,
        seed: 42,
        gate: 72,
      },
    },
  ],
  generate: (p, length) => generate(p, length),
  keys: generate,
  face,
}

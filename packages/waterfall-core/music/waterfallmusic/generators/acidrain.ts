import type { Dial, Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

const gold = '#ffbf37'
const ice = '#5de7ef'
const scales = [
  [0, 2, 3, 5, 7, 8, 10],
  [0, 1, 3, 5, 7, 8, 10],
  [0, 2, 3, 5, 7, 9, 10],
  [0, 2, 4, 5, 7, 9, 11],
  [0, 3, 5, 7, 10],
]
const banks = ['Pulse', 'Pitch', 'Accent', 'Tie']
const overrides = ['Auto', 'Rest', 'Hit', 'Accent', 'Tie']
const slots = Array.from({ length: 24 }, (_, i) => `pad${i}`)
const dial = (key: string, label: string, value: number, min = 0, max = 100): Dial => ({
  key,
  label,
  value,
  min,
  max,
  step: 1,
})
const dials: Dial[] = [
  { ...dial('style', 'Motion', 0, 0, 2), choices: ['Acid', 'Bass', 'Arpeggio'] },
  { ...dial('scale', 'Scale', 1, 0, 4), choices: ['Minor', 'Phrygian', 'Dorian', 'Major', 'Pentatonic'] },
  dial('base', 'Base note', 36, 24, 60),
  dial('span', 'Octaves', 2, 1, 3),
  dial('phrase', 'Cycle steps', 16, 1, 24),
  dial('offset', 'Rotate', 0, -23, 23),
  ...[
    dial('character', 'Character', 78),
    dial('density', 'Density', 82),
    dial('accent', 'Accent', 41),
    dial('gate', 'Gate', 68, 10),
    dial('ties', 'Ties', 22),
  ].map(d => ({ ...d, unit: '%' })),
  ...banks.flatMap((label, i) => [
    { ...dial(`seed${i}`, `${label} seed`, 17 + 31 * i, 0, 65535), hidden: true },
    { ...dial(`lock${i}`, `Keep ${label}`, 0, 0, 1), hidden: true },
  ]),
  ...slots.map((key, i) => ({ ...dial(key, `Step ${i + 1}`, 0, 0, 4), hidden: true })),
]

// Separate, position-addressed draws keep one bank stable when another is re-rolled.
function draw(seed: number, step: number, stream = 0) {
  let x = Math.imul(seed + 1, 0x45d9f3b) ^ Math.imul(step + 1, 0x27d4eb2d) ^ Math.imul(stream, 0x9e3779b9)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

function pitch(p: Patch, step: number, played?: readonly number[]) {
  const scale = scales[p.scale!]!
  const seed = p.seed1!
  const pick = draw(seed, step)
  const fifth = scale.indexOf(7)
  let degree = Math.floor(pick * scale.length)
  let octave = Math.floor(draw(seed, step, 1) * p.span!)
  if (draw(seed, step, 2) * 100 < p.character!) {
    if (p.style === 2) {
      // Fold an ascending chord into the allowed register, then retrace it.
      const last = 3 * p.span! - 1
      const index = last - Math.abs((step % (2 * last)) - last)
      degree = [0, scale.indexOf(3) < 0 ? 2 : scale.indexOf(3), fifth][index % 3]!
      octave = Math.floor(index / 3)
    } else if (p.style === 1) {
      degree = step % 2 === 0 || pick < 0.6 ? 0 : pick < 0.85 ? fifth : scale.length - 1
      if (step % 4 !== 3) octave = 0
    } else {
      degree = step % 4 === 0 || pick < 0.38 ? 0 : pick < 0.62 ? 1 : pick < 0.84 ? fifth : scale.length - 1
      if (step % 4 === 0) octave = 0
    }
  }
  if (played) return played[degree % played.length]!
  return p.base! + scale[degree]! + octave * 12
}

function generate(p: Patch, length: number, played?: readonly number[]): Hit[] {
  const period = Math.min(length, p.phrase!)
  const pulses = Array.from({ length: period }, (_, i) => ({
    i,
    weight: draw(p.seed0!, i) + (i % 4 === 0 ? 0.35 : i % 2 === 0 ? 0.12 : 0),
  }))
  pulses.sort((a, b) => b.weight - a.weight)
  const on = new Set(pulses.slice(0, Math.round((period * p.density!) / 100)).map(s => s.i))
  const hits: Hit[] = []
  for (let at = 0; at < length; at++) {
    const step = (((at + p.offset!) % period) + period) % period
    const edit = p[slots[at]!]!
    if (edit === 1 || (edit === 0 && !on.has(step))) continue
    const previous = hits.at(-1)
    const join = edit === 4 || (edit === 0 && draw(p.seed3!, step) * 100 < p.ties!)
    if (join && previous && previous.at + previous.length > at - 1) {
      previous.length = at - previous.at + p.gate! / 100
      continue
    }
    const strong = edit === 3 || (edit === 0 && draw(p.seed2!, step) * 100 < p.accent!)
    const velocity = (strong ? 112 : 74) + Math.floor(draw(p.seed2!, step, 1) * 15)
    hits.push({ at, note: pitch(p, step, played), velocity, length: p.gate! / 100 })
  }
  return hits
}

function face({ html, svg, patch: p, change, length, notes, tick }: Face) {
  const position = ((tick % length) + length) % length
  const current = Math.floor(position)
  const width = 360 / length
  const active = notes.find(hit => hit.at <= position && hit.at + hit.length > position)
  const moving = !!active
  const edited = slots.some(key => p[key])
  const unlocked = banks.some((_, i) => !p[`lock${i}`])
  function reroll() {
    const edits: Patch = {}
    banks.forEach((_, i) => {
      const key = `seed${i}`
      if (!p[`lock${i}`]) edits[key] = (p[key]! + 1) % 65536
    })
    change(edits)
  }
  return html`
    <div style="display:grid;gap:8px;background:#0d1014;border:1px solid #424950;padding:9px;border-radius:9px">
      <div style="display:grid;grid-template-columns:clamp(74px,21%,100px) 1fr;align-items:center;gap:9px">
        <button type="button" ?disabled=${!unlocked} @click=${reroll}
          title=${unlocked ? 'New variation' : 'All parts locked'}
          style="height:auto;display:grid;justify-items:center;padding:5px;background:#211d16;color:${gold};border-color:#806327;font-size:12px">
          <svg viewBox="0 0 84 76" width="100%" aria-hidden="true">
            <circle cx="42" cy="38" r="35" fill="#100f0d" stroke="#584528"/>
            ${banks.map(
              (_, i) => svg`
              <circle cx="42" cy="38" r=${31 - i * 4} fill="none" stroke-width="2.5"
                stroke=${p[`lock${i}`] ? ice : gold} stroke-dasharray="4 2"
                transform="rotate(${(position / length) * 360 + i * 20} 42 38)"/>`,
            )}
            <path d="M42 19C38 29 29 34 29 42a13 13 0 0 0 26 0c0-8-9-13-13-23Z"
              fill=${moving ? gold : '#77562e'}/>
            <path d="M35 41q0 7 7 8" fill="none" stroke="#fff1cc" stroke-width="3" stroke-linecap="round"/>
          </svg>
          ${unlocked ? 'New line' : 'Locked'}
        </button>
        <div style="min-width:0">
          <div style="display:flex;justify-content:space-between;color:#cdd4da;font:12px monospace">
            <span>${notes.length} hits</span><span style="color:${ice}">MIDI ${active?.note ?? '–'}</span>
          </div>
          <svg viewBox="0 0 360 114" width="100%" height="100" preserveAspectRatio="none" role="img"
            aria-label="Pitch and gate lengths. Gold marks accents.">
            ${Array.from(
              { length },
              (_, i) => svg`
              <rect x=${width * i} width=${width - 1} y="6" height="102"
                fill=${i === current ? '#35464b' : i % 4 === 0 ? '#222b32' : '#171d23'}/>`,
            )}
            ${[0, 1, 2, 3].map(i => svg`<path d="M0 ${15 + i * 27}h360" stroke="#364149" stroke-dasharray="2 3"/>`)}
            ${notes.map(hit => {
              const y = 96 - ((hit.note - p.base!) * 82) / (12 * p.span!)
              const x = width * hit.at
              const color = hit.velocity >= 110 ? gold : ice
              return svg`
                <rect x=${x} y=${y} width=${Math.max(2, width * hit.length)} height=${108 - y}
                  fill=${color} opacity=${hit === active ? 0.34 : 0.1}/>
                <rect x=${x} y=${y - 3} width=${Math.max(2, width * hit.length)} height="7" rx="2" fill=${color}/>
                ${hit.velocity >= 110 ? svg`<circle cx=${x + 4} cy=${y - 9} r="2.6" fill=${gold}/>` : ''}
              `
            })}
            <path d="M${position * width} 3v108" stroke="white" stroke-width="1.5"/>
          </svg>
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:4px;color:#d6d9dc;font-size:12px">
        Keep
        ${banks.map(
          (name, i) => html`
          <label style="display:flex;align-items:center;min-height:36px;gap:3px;padding-inline:clamp(0px,calc(8cqi - 20px),5px);cursor:pointer;border-radius:4px;background:${p[`lock${i}`] ? '#143d43' : 'transparent'}">
            <input type="checkbox" style="margin:0;accent-color:${ice}" .checked=${!!p[`lock${i}`]}
              aria-label="Keep ${name.toLowerCase()} when generating"
              @change=${(e: Event) => change({ [`lock${i}`]: Number((e.target as HTMLInputElement).checked) })}>
            ${name}
          </label>`,
        )}
      </div>
      <div style="display:grid;grid-template-columns:repeat(${Math.min(8, length)},minmax(0,1fr));gap:4px">
        ${slots.slice(0, length).map((key, i) => {
          const edit = p[key]!
          const canTie = notes.some(n => n.at < i && n.at + n.length > i - 1)
          const next = edit === 4 ? 0 : (edit + 1) % (canTie ? 5 : 4)
          const hit = notes.find(n => n.at <= i && n.at + n.length > i)
          const color = !hit ? '#9ba6ac' : hit.velocity >= 110 ? gold : ice
          const hint = `Step ${i + 1}, ${overrides[edit]}, next ${overrides[next]}`
          return html`
            <button type="button" title=${hint} aria-label=${hint} @click=${() => change({ [key]: next })}
              style="min-width:0;padding:3px 0;min-height:40px;font:12px/15px monospace;display:grid;justify-items:center;
                color:${color};background:${i === current ? '#35464b' : '#1c242a'};border:1px solid ${edit ? color : '#394047'}">
              ${i + 1}<span style="font-size:15px">${!hit ? '·' : hit.at !== i ? '─' : hit.velocity >= 110 ? '▲' : '●'}</span>
            </button>`
        })}
      </div>
      <div style="display:flex;align-items:center;gap:8px;color:#c0c8ce;font-size:12px">
        <span style="flex:1">${unlocked ? '· Rest  ● Hit  ▲ Accent  ─ Tie' : 'All parts locked'}</span>
        <button type="button" ?disabled=${!edited} style="opacity:${edited ? 1 : 0.55}"
          @click=${() => change(Object.fromEntries(slots.map(key => [key, 0])))}>Clear edits</button>
      </div>
    </div>
  `
}

export const generator: Generator = {
  id: 'acidrain',
  title: 'Acid Rain',
  help: 'Seeded bass lines vary pulse, pitch, accent and ties independently.',
  accent: gold,
  dials,
  presets: [
    { name: 'Amber drops', patch: { character: 78, density: 82, ties: 22 } },
    {
      name: 'Deep pocket',
      patch: {
        style: 1,
        base: 29,
        span: 1,
        scale: 4,
        character: 90,
        density: 60,
        gate: 92,
        accent: 24,
        ties: 39,
        seed0: 93,
        seed1: 17,
        phrase: 7,
      },
    },
    {
      name: 'Glass stair',
      patch: {
        style: 2,
        base: 48,
        scale: 2,
        span: 3,
        character: 96,
        density: 94,
        gate: 44,
        ties: 6,
        accent: 60,
        phrase: 11,
        offset: 2,
      },
    },
  ],
  generate: (p, length) => generate(p, length),
  keys: generate,
  face,
}

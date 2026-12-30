import type { Dial, Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

const voices = [1, 2, 3, 4, 5]
const columns = Array.from({ length: 8 }, (_, i) => i)
const names = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
const noteName = (n: number) => names[n % 12]! + (Math.floor(n / 12) - 1)
const mod = (n: number, m: number) => ((n % m) + m) % m
const signed = (v: number) => (v > 0 ? '+' : '') + v
const series = (min: number, max: number) => Array.from({ length: max - min + 1 }, (_, i) => min + i)

// Five seats, low to high. Smaller chords double selected tones in the next octave.
const chords = {
  'Minor 9': [0, 3, 7, 10, 14],
  'Major 9': [0, 4, 7, 11, 14],
  'Dom 9': [0, 4, 7, 10, 14],
  'Major 6/9': [0, 4, 7, 9, 14],
  'Minor 6/9': [0, 3, 7, 9, 14],
  'Sus 4': [0, 5, 7, 12, 17],
  Major: [0, 4, 7, 12, 16],
  Minor: [0, 3, 7, 12, 15],
  'Sus 2': [0, 2, 7, 12, 14],
  'Major 7': [0, 4, 7, 11, 12],
  'Minor 7': [0, 3, 7, 10, 12],
  'Dom 7': [0, 4, 7, 10, 12],
  'Dim 7': [0, 3, 6, 9, 12],
  Quartal: [0, 5, 10, 15, 20],
  'Open 5': [0, 7, 12, 19, 24],
}
const scales = {
  Free: [],
  Major: [0, 2, 4, 5, 7, 9, 11],
  Minor: [0, 2, 3, 5, 7, 8, 10],
  Dorian: [0, 2, 3, 5, 7, 9, 10],
  Phrygian: [0, 1, 3, 5, 7, 8, 10],
  Lydian: [0, 2, 4, 6, 7, 9, 11],
  Mixolydian: [0, 2, 4, 5, 7, 9, 10],
  'Minor pent.': [0, 3, 5, 7, 10],
  'Major pent.': [0, 2, 4, 7, 9],
}
const shapes = Object.values(chords)
const modes: number[][] = Object.values(scales)
const patterns = ['Hold', 'Up', 'Down', 'Bounce', 'Octaves', 'Skip', 'Wander']
const divisions = [0.5, 1, 1.5, 2, 3, 4, 6, 8]
const rates = ['1/32', '1/16', '1/16 ·', '1/8', '1/8 ·', '1/4', '1/4 ·', '1/2']
const grids = [0, 1, 2, 3, 4, 6, 8, 12, 16]
const rows = [
  { key: 'oct', name: 'Octave', min: -2, max: 2, data: [0, 0, 0, 0, 0, 0, 1, 0] },
  { key: 'vel', name: 'Velocity', min: 1, max: 127, data: [106, 68, 84, 71, 96, 62, 89, 76] },
  { key: 'gate', name: 'Gate %', min: 5, max: 100, data: [96, 44, 82, 65, 92, 74, 53, 80] },
]

function lane(voice: number, steps: string, rate: number, arp = 0, shift = 0): Patch {
  return {
    ['mask' + voice]: [...steps].reduce((mask, bit, i) => mask | (Number(bit) << i), 0),
    ['size' + voice]: steps.length,
    ['rate' + voice]: rate,
    ['arp' + voice]: arp,
    ['shift' + voice]: shift,
  }
}

const opening: Patch = {
  ...lane(1, '10010100', 3),
  ...lane(2, '0101010', 1, 1),
  ...lane(3, '10110', 2, 3),
  ...lane(4, '001010', 1),
  ...lane(5, '01001001', 1, 2),
}
const hidden = (key: string, label: string, min: number, max: number, value: number): Dial => ({
  key,
  label,
  min,
  max,
  step: 1,
  value,
  hidden: true,
})
const menu = (key: string, label: string, choices: string[]): Dial => ({
  key,
  label,
  min: 0,
  max: choices.length - 1,
  step: 1,
  value: 0,
  choices,
})
const dials: Dial[] = [
  menu('scale', 'Scale lock · from root', Object.keys(scales)),
  menu(
    'sync',
    'Retrigger',
    grids.map(g => (g ? `Every ${g}/16` : 'Loop only')),
  ),
  menu('out', 'Track output', ['All voices', ...voices.map(v => 'Voice ' + v)]),
  hidden('root', 'Root', 36, 71, 50),
  hidden('shape', 'Chord', 0, shapes.length - 1, 0),
  hidden('voice', 'Edit voice', 1, 5, 2),
  hidden('page', 'Rhythm page', 0, 1, 0),
  hidden('row', 'Expression lane', 0, rows.length - 1, 1),
  hidden('seed', 'Variation', 0, 65535, 19),
  ...voices.flatMap(v => [
    hidden('mask' + v, 'Gates ' + v, 0, 65535, opening['mask' + v]!),
    hidden('size' + v, 'Length ' + v, 1, 16, opening['size' + v]!),
    hidden('rate' + v, 'Division ' + v, 0, rates.length - 1, opening['rate' + v]!),
    hidden('arp' + v, 'Arpeggio ' + v, 0, patterns.length - 1, opening['arp' + v]!),
    hidden('shift' + v, 'Transpose ' + v, -24, 24, opening['shift' + v]!),
    hidden('mute' + v, 'Mute ' + v, 0, 1, 0),
  ]),
  ...rows.flatMap(({ key, name, min, max, data }) => [
    hidden(key + 'Size', name + ' length', 1, 8, 8),
    ...data.map((n, i) => hidden(key + i, name + ' ' + (i + 1), min, max, n)),
  ]),
]
const initial: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

// Stateless variations let five isolated track copies recreate exactly the same performance.
function draw(seed: number, index: number, range: number) {
  let x = Math.imul(seed + 71, 0x45763a1b) ^ Math.imul(index + 1, 0x9e3779b1)
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b)
  return ((x ^ (x >>> 16)) >>> 0) % range
}

/** Replace the rhythms and melodic walks, keeping the chord, routing, mutes and expression. */
export function shuffle(p: Patch): Patch {
  const seed = (p.seed! + 1) % 65536
  const edits: Patch = { seed, page: 0 }
  for (const v of voices) {
    const roll = (i: number, n: number) => draw(seed, v * 32 + i, n)
    const size = 4 + roll(18, 5)
    const gates = series(0, size - 1).map(i => +(roll(i, 100) < 37))
    gates[v === 1 ? 0 : roll(19, size)] = 1
    Object.assign(
      edits,
      lane(
        v,
        gates.join(''),
        v === 1 ? 3 : 1 + roll(20, 3),
        v === 1 ? 0 : roll(21, patterns.length),
        v === 1 ? -12 : [-12, 0, 0, 0, 12][roll(22, 5)]!,
      ),
    )
  }
  return edits
}

function quantize(p: Patch, offset: number) {
  const scale = modes[p.scale!]!
  if (scale.length) {
    for (let i = 0; i <= 6; i++) {
      if (scale.includes(mod(offset + i, 12))) {
        offset += i
        break
      }
      if (scale.includes(mod(offset - i, 12))) {
        offset -= i
        break
      }
    }
  }
  let note = p.root! + offset
  while (note < 0) note += 12
  while (note > 127) note -= 12
  return note
}

// Count sounding gates only. Walk adjacent chord tones from the voice's own pitch,
// including across the octave seam of an extended or doubled voicing.
function walker(p: Patch, v: number) {
  const shape = shapes[p.shape!]!
  const origin = shape[v - 1]!
  const steps = [...new Set(shape.map(x => mod(x - origin, 12)))].sort((a, b) => a - b)
  const count = steps.length
  const arp = p['arp' + v]!
  const base = origin + p['shift' + v]!
  return (attack: number, octave: number) => {
    const bounce = count - 1 - Math.abs((attack % (2 * count - 2)) - count + 1)
    const degree = [
      0,
      attack % count,
      -(attack % count),
      bounce,
      (attack % 2) * count,
      (2 * attack) % (count + 1),
      attack ? draw(p.seed!, v * 128 + attack, count) : 0,
    ][arp]!
    return quantize(p, base + steps[mod(degree, count)]! + 12 * (octave + Math.floor(degree / count)))
  }
}

function expression(p: Patch, key: string, tick: number) {
  return p[key + (Math.floor(tick) % p[key + 'Size']!)]!
}

/** One list per voice, in low-to-high seat order, before the track output selector. */
export function splitVoices(p: Patch, length: number): Hit[][] {
  if (!Number.isInteger(length) || length < 1 || length > 24) throw RangeError('Expected 1–24 steps')
  const grid = grids[p.sync!]! || length
  return voices.map(v => {
    const hits: Hit[] = []
    if (p['mute' + v]) return hits
    const step = divisions[p['rate' + v]!]!
    const size = p['size' + v]!
    const pitch = walker(p, v)
    for (let start = 0; start < length; start += grid) {
      const stop = Math.min(start + grid, length)
      let attack = 0
      for (let i = 0; start + i * step < stop; i++) {
        if (!(p['mask' + v]! & (1 << (i % size)))) continue
        const tick = i * step
        const at = start + tick
        hits.push({
          at,
          note: pitch(attack++, expression(p, 'oct', tick)),
          velocity: expression(p, 'vel', tick),
          length: Math.min(stop - at, (step * expression(p, 'gate', tick)) / 100),
        })
      }
    }
    return hits
  })
}

export function generate(p: Patch, length: number): Hit[] {
  const tracks = splitVoices(p, length)
  if (p.out) return tracks[p.out - 1]!
  // On a single MIDI channel, a late note-off can silence a different lane.
  // Merge simultaneous unisons and release each pitch before its next attack.
  const mix: Hit[] = []
  const last: Hit[] = []
  for (const hit of tracks.flat().sort((a, b) => a.at - b.at || a.note - b.note)) {
    const previous = last[hit.note]
    if (previous?.at === hit.at) {
      previous.length = Math.max(previous.length, hit.length)
    } else {
      if (previous) previous.length = Math.min(previous.length, hit.at - previous.at)
      last[hit.note] = hit
      mix.push(hit)
    }
  }
  return mix
}

// Share a score between independent receiver tracks through a user copy and paste.
// Never overwrite the destination track's voice selector or its editor focus.
const scoreFields = dials.filter(d => !['out', 'voice', 'row', 'page'].includes(d.key))
export function scoreCode(p: Patch) {
  return 'BB1.' + scoreFields.map(d => (p[d.key]! - d.min).toString(36)).join('.')
}
export function readScore(code: string): Patch | undefined {
  const [version, ...values] = code.trim().split('.')
  if (version !== 'BB1' || values.length !== scoreFields.length) return
  const edits: Patch = {}
  for (const [i, { key, min, max }] of scoreFields.entries()) {
    const token = values[i]!
    if (!/^[0-9a-z]{1,4}$/.test(token)) return
    const n = parseInt(token, 36) + min
    if (n > max) return
    edits[key] = n
  }
  return edits
}

const silk = ['#fe5446', '#69b6ff', '#ffeece', '#ff8871', '#95daff']
const ink = '#142639'
const brass = '#fdd081'
const enamel = '#fff1cf'

function pole({ html, svg, tick }: Face) {
  // A full red-and-blue repeat per beat. Only the inner sleeve moves.
  return html`<svg aria-hidden="true" viewBox="0 0 76 210" width="100%" height="210" preserveAspectRatio="none">
    <defs>
      <linearGradient id="bayBrass">
        <stop stop-color="#643218"/><stop offset=".08" stop-color="#d59450"/>
        <stop offset=".22" stop-color="#ffffca"/><stop offset=".36" stop-color="#de934a"/>
        <stop offset=".48" stop-color="#8e511d"/><stop offset=".68" stop-color="#edb761"/>
        <stop offset=".82" stop-color="#fff1bb"/><stop offset="1" stop-color="#6c3721"/>
      </linearGradient>
      <linearGradient id="bayGlass">
        <stop stop-color="#041328" stop-opacity=".72"/><stop offset=".14" stop-color="#000a18" stop-opacity=".2"/>
        <stop offset=".29" stop-color="white" stop-opacity=".36"/><stop offset=".45" stop-color="white" stop-opacity=".02"/>
        <stop offset=".7" stop-color="#003673" stop-opacity=".08"/><stop offset=".91" stop-color="#000820" stop-opacity=".52"/>
        <stop offset="1" stop-color="white" stop-opacity=".24"/>
      </linearGradient>
      <clipPath id="bayCylinder"><rect x="14" y="28" width="48" height="154"/></clipPath>
    </defs>
    <g clip-path="url(#bayCylinder)">
      <rect x="14" y="28" width="48" height="154" fill="#fff6da"/>
      <g transform=${`translate(0 ${-mod(tick, 4) * 13})`}>
        ${series(0, 5).map(
          i => svg`<g transform=${'translate(0 ' + (52 * i) + ')'}>
          <path d="M14 9 Q38 -1 62 -20v16Q38 15 14 25Z" fill="#ee3943"/>
          <path d="M14 35 Q38 25 62 6v16Q38 41 14 51Z" fill="#156ac3"/>
        </g>`,
        )}
      </g>
      <rect x="14" y="28" width="48" height="154" fill="url(#bayGlass)"/>
      <path d="M24 32V177M59 40V170" stroke="#fff" opacity=".56"/>
      <path d="M28 40V141" stroke="white" stroke-width="3" opacity=".22" stroke-linecap="round"/>
    </g>
    ${[false, true].map(
      bottom => svg`<g transform=${bottom ? 'translate(0 210) scale(1 -1)' : ''}>
      <g stroke="#281613" fill="url(#bayBrass)">
        <circle cx="38" cy="7" r="6"/>
        <path d="M15 24 Q20 10 38 10T61 24Z"/>
        <rect x="11" y="20" width="54" height="5" rx="2"/>
        <rect x="8" y="25" width="60" height="6" rx="3"/>
      </g>
      <path d="M15 26H61 M19 21H58M23 17Q28 13 36 13" stroke="#fffae0" opacity=".75" fill="none"/>
    </g>`,
    )}
    <path fill=${brass} d="M12 44l2 7 7 2-7 2-2 7-2-7-7-2 7-2zM62 147l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>
  </svg>`
}

// Each crossing is drawn in two passes so the adjacent strands alternate over and under.
function ribbons({ html, svg, patch: p }: Face) {
  return html`<svg aria-hidden="true" style="position:absolute;inset:0;pointer-events:none" width="100%" height="210"
    viewBox="0 0 800 210" preserveAspectRatio="none">
    ${[0, 1].map(pass =>
      voices.map(v => {
        const y = 21 + 42 * (v - 1)
        const path = series(-1, 7)
          .map(i => {
            if ((i + v) % 2 !== pass) return ''
            const direction = (i + v) % 2 ? 1 : -1
            const excursion = v + direction < 1 || v + direction > 5 ? 16 : 53
            return `M${i * 100 + 50} ${y}q50 ${excursion * direction} 100 0`
          })
          .join('')
        return svg`<g fill="none" opacity=${p['mute' + v] || (p.out && p.out !== v) ? 0.19 : 0.91}>
        <path d=${path} stroke="#071626" stroke-width="14"/>
        <path d=${path} stroke=${silk[v - 1]!} stroke-width="8"/>
        <path d=${path} stroke="white" opacity=".53" stroke-width="1.4" stroke-dasharray="4 5"/>
      </g>`
      }),
    )}
  </svg>`
}

const optionStyle = `width:100%;padding:2px 4px;color:${ink};background:linear-gradient(#fffbe6,#ebd7ab);
  color-scheme:light;border:1px solid #9d794d;border-radius:5px;box-shadow:0 2px 0 #61422c;
  font:700 clamp(12px,2.2cqw,14px) Georgia,serif;cursor:pointer;min-height:33px`
const field = 'display:grid;min-width:0;gap:2px;flex:1 0 88px'
const caption = 'font:bold 10px/1.5 system-ui,sans-serif;letter-spacing:.8px;text-transform:uppercase'
const darkKey = `${optionStyle};background:linear-gradient(#26587b,#14304d);color:${enamel};border-color:#2e4652`

function rhythm(state: Face, time: number) {
  const { html, change, patch: p } = state
  return voices.map(v => {
    const tone = noteName(walker(p, v)(0, 0))
    const active = p.voice === v
    const muted = !!p['mute' + v]
    const length = p['size' + v]!
    const division = divisions[p['rate' + v]!]!
    const now = Math.floor(time / division) % length
    const selected = p.out === 0 || p.out === v
    const color = silk[v - 1]!
    const mask = p['mask' + v]!
    const voiceName = `Voice ${v} · ${tone}${muted ? ' · muted' : ''}`
    return html`<button aria-pressed=${active} title=${'Edit ' + voiceName}
      aria-label=${'Edit ' + voiceName} @click=${() => change({ voice: v })}
      style=${`position:relative;display:flex;flex-wrap:wrap;gap:0 3px;align-items:center;align-content:center;justify-content:space-evenly;
        padding:1px;min-height:36px;height:36px;margin:auto 1px;border:1px solid ${active ? brass : '#48667c'};
        color:${active ? ink : color};font:bold clamp(11px,2.2cqw,14px) Georgia,serif;
        background:${active ? 'linear-gradient(#fff4c4,#e6ac5a)' : '#102337'};
        box-shadow:0 2px 2px #0009;${muted ? 'text-decoration:line-through' : ''}`}>
        <span style="font:700 11px monospace">${v}</span>${tone}
      </button>
      ${columns.map(c => {
        const i = c + 8 * p.page!
        const used = i < length
        const on = used && !!(mask & (1 << i))
        const head = i === now
        const title = `${voiceName} · step ${i + 1} · ${used ? (on ? 'remove note' : 'add note') : 'extend here and add note'}`
        const toggle = () =>
          change({
            voice: v,
            ['size' + v]: Math.max(length, i + 1),
            ['mask' + v]: used ? mask ^ (1 << i) : (mask & ((1 << length) - 1)) | (1 << i),
          })
        return html`<button aria-label=${title} title=${title} aria-pressed=${on} @click=${toggle}
          style="display:grid;place-items:center;position:relative;min-height:0;height:42px;padding:0;
            box-shadow:none;border:none;background:transparent">
          <span style=${`display:grid;place-items:center;width:min(100% - 4px,30px);aspect-ratio:1;border-radius:50%;
            border:1px solid ${used ? '#091423' : '#637d8c'};font:bold clamp(10px,2cqw,13px) monospace;
            background:${on ? `linear-gradient(#fff8,transparent 48%,#0002),${color}` : '#122538'};
            color:${on ? '#091828' : used ? '#c5d7db' : '#8699a3'};
            opacity:${(!selected || muted) && !head ? 0.68 : 1};
            box-shadow:0 0 0 2px ${head ? '#ffcb56' : '#071622'},0 3px 3px #050e17,
            inset 0 ${on ? '2px 1px #fffc,inset 0 -3px 1px #0004' : '3px 4px #020914'}`}>
            ${used ? i + 1 : '·'}
          </span>
        </button>`
      })}`
  })
}

function scoreTransfer({ html, patch, change }: Face) {
  const load = (event: Event) => {
    event.preventDefault()
    const form = event.currentTarget as HTMLFormElement
    const input = form.elements.namedItem('score') as HTMLInputElement
    const data = readScore(input.value)
    if (!data) {
      input.setCustomValidity('Invalid score · BB1 format required.')
      input.reportValidity()
      return
    }
    form.reset()
    change(data)
  }
  return html`<section aria-label="Track score" style="display:grid;grid-template-columns:minmax(0,1fr);gap:5px;padding:6px 8px;font-size:12px">
    <label style="display:grid;min-width:0;gap:3px;color:${brass}">
      <span style=${caption}>Current score</span>
      <input aria-label="Current score" readonly style="${optionStyle};min-width:0;font:12px monospace;cursor:text"
        .value=${scoreCode(patch)} @focus=${(e: Event) => (e.currentTarget as HTMLInputElement).select()}
        @click=${(e: Event) => (e.currentTarget as HTMLInputElement).select()}/>
    </label>
    <form @submit=${load} style="display:flex;flex-wrap:wrap;gap:5px">
      <input name="score" aria-label="New score" placeholder="New score"
        style="${optionStyle};min-width:0;flex:1 1 120px;font:12px monospace;cursor:text" maxlength="512" required autocomplete="off" spellcheck="false"
        @input=${(e: Event) => (e.currentTarget as HTMLInputElement).setCustomValidity('')}/>
      <button style="${darkKey};width:auto;flex:1 1 80px" type="submit">Load score</button>
    </form>
  </section>`
}

function face(state: Face) {
  const { html, patch: p, change, tick, length } = state
  const time = mod(tick, grids[p.sync!] || length)
  const voice = p.voice!
  const row = rows[p.row!]!
  const size = row.key + 'Size'
  const mute = 'mute' + voice
  const select = (key: string, name: string, choices: string[], start = 0) =>
    html`<label style=${field}>
      <span style=${caption}>${name}</span>
      <select style=${optionStyle} aria-label=${name}
        @change=${(e: Event) => change({ [key]: Number((e.currentTarget as HTMLSelectElement).value) })}>
        ${choices.map((label, i) => html`<option value=${start + i} ?selected=${start + i === p[key]}>${label}</option>`)}
      </select>
    </label>`
  const rail = `background:linear-gradient(115deg,#e2bf7e,#fff0cd 26%,#fff4d8 67%,#d9ad68);color:${ink};
    box-shadow:inset 0 0 0 2px #b88348,inset 0 0 0 3px #fff8c9;padding:8px 9px 11px;
    display:flex;flex-wrap:wrap;align-items:end;gap:5px`
  return html`<div style="border:1px solid #9a7547;border-radius:7px;background:#102337">
    <div style=${rail + ';border-radius:6px 6px 0 0'}>
      ${select('root', 'Root', series(36, 71).map(noteName), 36)}
      ${select('shape', 'Chord', Object.keys(chords))}
      <div style=${field}>
        <span style=${caption}>Steps</span>
        <div role="group" aria-label="Rhythm steps" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:3px">
          ${['1–8', '9–16'].map(
            (range, i) => html`<button aria-pressed=${p.page === i} aria-label=${'Show steps ' + range}
              style="${p.page === i ? optionStyle : darkKey};padding-inline:1px"
              aria-disabled=${p.page === i}
              @click=${p.page === i ? undefined : () => change({ page: 1 - p.page! })}>${range}</button>`,
          )}
        </div>
      </div>
      <div style=${field}>
        <span style=${caption}>Pattern</span>
        <button title="Randomize the five rhythms, shifts and arpeggios" @click=${() => change(shuffle(p))}
          style=${darkKey + ';display:flex;align-items:center;gap:4px;justify-content:center;background:linear-gradient(#bd3b3d,#8a2027);border-color:#843230'}>
          <svg aria-hidden="true" width="23" height="20" viewBox="0 0 26 20" fill="none"
            stroke="currentColor" stroke-width="1.7">
            <circle cx="5" cy="5" r="3.5"/><circle cx="5" cy="15" r="3.5"/>
            <path d="M7 7L24 18Q20 13 14 10M7 13L24 2Q20 7 14 10"/>
          </svg>Shuffle
        </button>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:clamp(12px,min(12cqi,80cqi - 192px),78px) minmax(0,1fr);align-items:center;
      padding:5px 2px 5px 0;background:radial-gradient(ellipse at 25% 60%,#204764 0%,#0a1929 80%);
      border-block:2px solid #653824;box-shadow:inset 0 3px 9px #0008">
      ${pole(state)}
      <div style="display:grid;position:relative;--voice-width:clamp(34px,13.3cqi,72px);
        grid-template-columns:var(--voice-width) repeat(8,minmax(0,1fr))">
        <div style="position:absolute;inset:0 0 0 var(--voice-width)">${ribbons(state)}</div>
        ${rhythm(state, time)}
      </div>
    </div>
    <div style=${rail}>
      <div style=${field}>
        <span style=${caption}>Voice ${voice}</span>
        <button style=${darkKey + (p[mute] ? ';background:#9b2833' : '')} aria-pressed=${!!p[mute]}
          @click=${() => change({ [mute]: 1 - p[mute]! })}>${p[mute] ? 'Unmute' : 'Mute'} V${voice}</button>
      </div>
      ${select('size' + voice, 'Steps', series(1, 16).map(String), 1)}
      ${select('rate' + voice, 'Division', rates)}
      ${select('arp' + voice, 'Arpeggio', patterns)}
      <div style="display:grid;gap:4px;flex:1 0 151px;min-width:0">
        ${select('shift' + voice, 'Shift · st', series(-24, 24).map(signed), -24)}
        ${state.sockets?.(dials.find(d => d.key === 'shift' + voice)!)}
      </div>
    </div>
    <div style="padding:7px 7px 0;border-top:2px solid #653824;background:linear-gradient(#0c1a29,#112e43)">
      <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;align-items:end">
        ${rows.map(
          ({ name }, i) => html`<button aria-pressed=${p.row === i}
          style=${(p.row === i ? optionStyle : darkKey) + ';padding-inline:1px'}
          @click=${() => change({ row: i })}>${name}</button>`,
        )}
        ${select(
          size,
          'Loop',
          columns.map(i => String(i + 1)),
          1,
        )}
      </div>
      <div style="display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:3px;margin-top:7px">
        ${columns.map(i => {
          const key = row.key + i
          const active = i === Math.floor(time) % p[size]!
          const color = active ? brass : '#9cd4fb'
          const label = row.name + ' step ' + (i + 1)
          return html`<label style=${`display:grid;justify-items:center;gap:2px;padding-block:4px;
            border-top:2px solid ${active ? brass : '#466575'};background:#091928;color:${color};
            opacity:${i < p[size]! ? 1 : 0.5};font:bold clamp(11px,2cqw,13px) monospace`}>
            <input type="range" aria-label=${label} min=${row.min} max=${row.max} step="1"
              .value=${String(p[key]!)} title=${label + ' · ' + p[key]!}
              style=${`height:48px;width:100%;margin:0;writing-mode:vertical-lr;direction:rtl;cursor:pointer;accent-color:${color}`}
              @input=${(e: Event) =>
                change({
                  [key]: (e.currentTarget as HTMLInputElement).valueAsNumber,
                  [size]: Math.max(i + 1, p[size]!),
                })}/>
            <output>${row.key === 'oct' ? signed(p[key]!) : p[key]}</output>
          </label>`
        })}
      </div>
    </div>
    ${scoreTransfer(state)}
  </div>`
}

export const generator: Generator = {
  id: 'braided',
  routable: voices.map(v => 'shift' + v),
  title: 'Barbershop Bay',
  accent: '#ffb276',
  help: 'Choose a chord. Tap a pitch to edit its rhythm, or toggle a numbered stud. Dots extend a lane. All five voices share the expression sliders.',
  dials,
  presets: [
    {
      name: 'Hot towel',
      patch: {
        ...initial,
        root: 41,
        shape: 3,
        scale: 1,
        sync: 6,
        row: 2,
        gateSize: 3,
        gate0: 94,
        gate1: 77,
        gate2: 100,
        octSize: 1,
        velSize: 4,
        ...lane(1, '1010', 5),
        ...lane(2, '1001', 3, 4),
        ...lane(3, '10001', 2),
        ...lane(4, '010', 4),
        ...lane(5, '001', 3, 2),
      },
    },
    {
      name: 'Clipper race',
      patch: {
        ...initial,
        root: 48,
        shape: 13,
        scale: 3,
        sync: 7,
        octSize: 5,
        oct2: -1,
        oct4: 1,
        velSize: 7,
        gateSize: 2,
        gate0: 39,
        gate1: 62,
        row: 0,
        ...lane(1, '100110', 1, 0, -12),
        ...lane(2, '01101010', 0, 3),
        ...lane(3, '0101', 2, 5),
        ...lane(4, '0010011', 1, 6, -5),
        ...lane(5, '10001', 2, 2),
      },
    },
    {
      name: 'Moonlit pier',
      patch: {
        ...initial,
        root: 57,
        shape: 4,
        scale: 7,
        velSize: 5,
        vel0: 79,
        vel1: 59,
        vel3: 52,
        octSize: 7,
        oct1: -1,
        oct4: -1,
        oct6: 0,
        gateSize: 1,
        gate0: 97,
        ...lane(1, '101', 6, 4, -12),
        ...lane(2, '10100', 4, 2),
        ...lane(3, '0101', 3, 0),
        ...lane(4, '0001', 2, 4, -12),
        ...lane(5, '01001', 4, 3, -12),
      },
    },
  ],
  generate,
  face,
}

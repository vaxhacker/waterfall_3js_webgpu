import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { kitDials, kitPrograms } from '@waterfallmusic/sdk/constellation/parameters'
import type { Dial, Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

// Only the host owns tempo, swing and tuning. Every row holds 24 straight sixteenths.
const pads = Array.from({ length: 16 }, (_, i) => i)
const role = [
  'Kick',
  'Snare',
  'Clap',
  'Rim',
  'Closed hat',
  'Open hat',
  'Shaker',
  'Cymbal',
  'Low tom',
  'High tom',
  'Hand drum',
  'Bell',
  'Alt kick',
  'Alt snare',
  'Blip',
  'Sweep',
]
const short = [
  'Kick',
  'Snare',
  'Clap',
  'Rim',
  'Hat',
  'Open',
  'Shake',
  'Crash',
  'Low',
  'High',
  'Hand',
  'Bell',
  'Kick II',
  'Snr II',
  'Blip',
  'FX',
]
const groups = [
  'Kicks',
  'Snares',
  'Claps & rims',
  'Hats',
  'Metal',
  'Toms',
  'Percussion',
  'Effects',
  'Low end',
  'Bright',
  'All',
  'User A',
  'User B',
  'User C',
]
const keywords = [
  /kick|bass[ _-]?drum|\bbd/i,
  /snare|\bsd/i,
  /clap|rim/i,
  /hat|\bhh/i,
  /bell|cymbal|ride|crash/i,
  /tom/i,
  /hand|bell|rim|clap|shak|tom/i,
  /blip|sweep|fx/i,
  /kick|low|bass/i,
  /shak|hat|cymbal|bell|blip/i,
  /.*/,
]
const families = [0, 1, 2, 2, 3, 3, 9, 4, 5, 5, 6, 4, 0, 1, 7, 7]
const bit = (n: number) => 1 << n
const has = (mask: number, n: number) => !!(mask & bit(n))
const keyNumber = (p: Patch, i: number) => 36 + p['wire' + i]!
const kit = kitDials('Track MIDI')
const kits = kit[0]?.choices ?? ['Track MIDI']

// Frame counts of the prepared mono cuts, indexed by pack and role. No sample
// data or file paths in the MIDI module. Unknown banks have no length metadata.
const frames: Record<string, number[]> = {
  'Silt City': [
    15992, 12480, 11200, 6720, 4000, 16000, 9920, 20800, 15680, 4000, 14720, 15040, 12480, 11200, 8000, 15920,
  ],
  'Jetty Jack': [
    5638, 4933, 11200, 6720, 3959, 16000, 9920, 16640, 4000, 10880, 14720, 15040, 11870, 5604, 8000, 15356,
  ],
  Moonspill: [
    16000, 12480, 11200, 6720, 6080, 16000, 9920, 34560, 15680, 10880, 14720, 15040, 14720, 11200, 8000,
    16000,
  ],
}
const packName = (n: number) => (kits[n] ?? 'Track MIDI').replace(/^Legowelt · /, '')
export type Cut = { name: string; pad: number; kit: number; ms?: number }
const packs = kits.map((_, k) =>
  pads.map((pad): Cut => {
    const size = frames[packName(k)]?.[pad]
    return { kit: k, pad, name: role[pad]!, ...(size ? { ms: size / 32 } : {}) }
  }),
)
const all = packs.slice(1, 4).flat()
const library = (p: Patch) => (p.voiceKit && p.pool ? all : (packs[p.voiceKit ?? 0] ?? packs[0]!))

/** A host may supply tagged filenames and measured lengths in place of the built-in role index. */
export function candidates(p: Patch, category: number, cuts: readonly Cut[] = library(p)) {
  const test = keywords[category]
  const limit = p['limit' + category]!
  return cuts.filter(c => {
    const matches = test ? test.test(c.name) : has(p['user' + category]!, c.pad)
    return matches && (!limit || (c.ms !== undefined && c.ms <= limit) || !c.kit)
  })
}

// A zero bank follows Drum kit. A nonzero bank pins a mixed draw to its pack.
// External pad notes have their own map, so choosing a local kit never edits the wire.
export function assignment(p: Patch, i: number): Cut {
  const code = p['sound' + i]!
  const bank = p.voiceKit ? Math.floor(code / 16) || p.voiceKit : 0
  const slot = bank ? code % 16 : p['wire' + i]!
  return (packs[bank] ?? packs[p.voiceKit ?? 0] ?? packs[0]!)[slot]!
}

const available = (p: Patch, i: number, list: Cut[]) => {
  if (has(p.locks!, i)) return []
  const current = assignment(p, i)
  return list.filter(c => c.kit !== current.kit || c.pad !== current.pad)
}

/** Rerolls are edits. Transport seeks, previews and cell edits never consume a draw. */
export function reroll(p: Patch, only?: number): Patch {
  const edit: Patch = {}
  let seed = p.seed!
  for (const i of pads) {
    if (only !== undefined && only !== i) continue
    const picks = available(p, i, candidates(p, p['group' + i]!))
    if (!picks.length) continue
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const pick = picks[Math.floor((seed * picks.length) / 4294967296)]!
    edit['sound' + i] = pick.pad + (p.pool ? pick.kit * 16 : 0)
    if (!p.voiceKit) edit['wire' + i] = pick.pad
  }
  if (seed !== p.seed) edit.seed = seed
  return edit
}

export function lockPad(p: Patch, i: number): Patch {
  const locks = p.locks! ^ bit(i)
  const cut = assignment(p, i)
  const patch: Patch = { locks }
  if (cut.kit) {
    if (has(locks, i)) patch['sound' + i] = cut.kit * 16 + cut.pad
    else if (!p.pool && cut.kit === p.voiceKit) patch['sound' + i] = cut.pad
  }
  return patch
}

export function generate(p: Patch, length: number): Hit[] {
  const hits: Hit[] = []
  for (let at = 0; at < length; at++) {
    for (const i of pads) {
      if (!has(p['steps' + i]!, at) || has(p.mutes!, i)) continue
      const cut = assignment(p, i)
      const weight = at % 4 === 0 ? 1 : at % 2 === 0 ? 0 : -1
      const velocity = Math.round((p.velocity! * p['level' + i]!) / 100 + weight * p.accent!)
      hits.push({
        at,
        note: keyNumber(p, i),
        velocity: Math.min(127, Math.max(1, velocity)),
        length: Math.min(length - at, p.gate! / 100),
        ...(p.voiceKit && cut.kit ? { padOverride: cut.pad, kitOverride: cut.kit } : {}),
      })
    }
  }
  return hits
}

function stride(gap: number, offset = 0) {
  let bits = 0
  for (let i = offset; i < 24; i += gap) bits |= bit(i)
  return bits
}
const beat = [
  stride(8) | stride(16, 6),
  stride(8, 4),
  stride(16, 12),
  stride(16, 15),
  stride(4) | stride(8, 2),
  stride(8, 6),
  stride(4, 3),
  0,
  stride(16, 10),
  stride(16, 11),
]
const levels = [100, 92, 57, 55, 59, 63, 52, 65, 78, 68, 71, 62, 92, 83, 56, 56]
const field = (key: string, label: string, value: number, max: number, min = 0): Dial => ({
  key,
  label,
  min,
  max,
  value,
  step: 1,
  hidden: true,
})
const recipe: Dial[] = [
  ...kit,
  field('pool', 'Use all drum kits', 0, 1),
  field('locks', 'Locked sounds', 0, 65535),
  field('seed', 'Draw seed', 831, 4294967295),
  ...groups.map((name, i) => field('limit' + i, name + ' duration limit', 0, 1200)),
  field('user11', 'User A roles', bit(0) | bit(8) | bit(12), 65535),
  field('user12', 'User B roles', bit(1) | bit(2) | bit(3) | bit(13), 65535),
  field('user13', 'User C roles', bit(6) | bit(11) | bit(14) | bit(15), 65535),
  ...pads.flatMap(i => [
    field('group' + i, 'Pad ' + (i + 1) + ' category', families[i]!, groups.length - 1),
    field('sound' + i, 'Pad ' + (i + 1) + ' sound', i, 63),
    field('wire' + i, 'Pad ' + (i + 1) + ' MIDI offset', i, 15),
  ]),
]
const dials: Dial[] = [
  ...recipe,
  { key: 'velocity', label: 'Velocity', min: 16, max: 127, step: 1, value: 102 },
  { key: 'accent', label: 'Accent', min: 0, max: 36, step: 1, value: 12 },
  { key: 'gate', label: 'Gate', min: 5, max: 100, step: 1, value: 88, unit: '%' },
  field('selected', 'Selected pad', 0, 15),
  field('mutes', 'Muted rows', 0, 65535),
  ...pads.flatMap(i => [
    field('steps' + i, 'Pad ' + (i + 1) + ' hits', beat[i] ?? 0, bit(24) - 1),
    field('level' + i, 'Pad ' + (i + 1) + ' velocity', levels[i]!, 120, 1),
  ]),
]

// A portable kit preset carries assignments, limits and locks without overwriting the groove.
export function kitCode(p: Patch) {
  return 'LC1.' + recipe.map(d => p[d.key]!.toString(36)).join('.')
}
export function readKit(text: string): Patch | undefined {
  const [version, ...data] = text.trim().split('.')
  if (version !== 'LC1' || data.length !== recipe.length) return
  const edit: Patch = {}
  for (const [i, dial] of recipe.entries()) {
    const word = data[i]!
    if (!/^[a-z0-9]{1,7}$/i.test(word)) return
    const v = parseInt(word, 36)
    if (v < dial.min || v > dial.max) return
    edit[dial.key] = v
  }
  return edit
}

function pattern(rows: number[]): Patch {
  return Object.fromEntries(pads.map(i => ['steps' + i, rows[i] ?? 0]))
}
const presets = kitPrograms<{ name: string; patch: Patch }>([
  { name: 'Dock shift', patch: {} },
  {
    name: 'Glass chimes',
    patch: {
      ...pattern([
        stride(8),
        stride(8, 4),
        0,
        stride(6, 1),
        stride(4, 2),
        0,
        stride(3),
        0,
        0,
        0,
        stride(6, 5),
        stride(5, 2),
        0,
        0,
        stride(9, 3),
      ]),
      velocity: 89,
      gate: 65,
      accent: 19,
      group6: 13,
      group11: 13,
      group14: 13,
    },
  },
  {
    name: 'Night freight',
    patch: {
      ...pattern([
        stride(4),
        stride(8, 4),
        stride(8, 4),
        stride(16, 11),
        stride(2, 1),
        stride(4, 2),
        0,
        stride(16),
        stride(16, 14),
        stride(16, 15),
        stride(8, 3),
      ]),
      velocity: 106,
      gate: 96,
      accent: 8,
      group0: 11,
      group1: 12,
      group2: 12,
    },
  },
  { name: 'Sound check', patch: { ...pattern(pads.map(i => stride(16, i))), accent: 0, gate: 100 } },
])

const brass = '#ffcb67'
const mint = '#75edc1'
const coral = '#ff9471'
const paper = '#ffefca'
const ink = '#101f28'
const colors = [
  coral,
  '#ffa879',
  brass,
  '#ffd584',
  mint,
  '#6ce0d2',
  '#93def8',
  '#85ccd6',
  '#bec1ff',
  '#b0aeec',
  '#e6a8cc',
  '#efaadc',
  coral,
  '#ffba93',
  '#b2df79',
  '#cbe998',
]
const panel =
  'background:#102730;border:1px solid #49707a;border-radius:7px;padding:8px;min-width:0;display:grid;gap:7px'
const keys = 'display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px'
const pair = 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px'
const line = 'display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap'
const cap = (active = false, color = mint) =>
  `font:700 12px system-ui;padding:3px;min-height:40px;color:${active ? ink : paper};border:1px solid ${active ? color : '#50707a'};
   box-shadow:inset 0 1px #fff3,inset 0 -3px #00121c45,0 2px 2px #001016;background:${active ? color : '#24434d'}`
const control =
  'width:100%;min-height:40px;min-width:0;color:#fff1ce;background:#14232c;border:1px solid #5a7379;border-radius:4px'
const tag = (n: number) => String(n + 1).padStart(2, '0')

// The record's label follows the selected hit. Sleeve lamps indicate all sixteen sound locks.
function sorter({ html, svg, patch: p, tick }: Face, cut: Cut) {
  const active = p.selected!
  const tint = colors[cut.pad]!
  return html`<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px;align-items:center;
    border-radius:7px;padding:4px 7px 4px 3px;border:1px solid #58777b;box-shadow:inset 0 3px 5px #0009;
    background:repeating-linear-gradient(#06191e 0 2px,#0c2229 2px 4px)">
    <svg viewBox="0 0 160 110" width="100%" aria-hidden="true" style="display:block;max-height:112px">
      <ellipse cx="75" cy="101" rx="69" ry="6" fill="#020b0e"/>
      <path d="M6 64L41 34H125L91 64Z" fill="#7e4538" stroke="#efa875" stroke-width="3"/>
      ${pads.map(
        i => svg`<path d="M${39 - i * 1.7} ${26 + 2.6 * i}l78 -5v48h-78z"
        fill=${colors[i]} stroke="#182934" stroke-width="1.6"/>`,
      )}
      <path d="M5 62H91L126 36V80L91 102H5Z" fill="#ab5130" stroke="#ffbc69" stroke-width="2"/>
      <path d="M5 62H91V103H5Z" fill="#e58a48"/>
      <path d="M5 67H91L126 41M5 78H91L126 52M5 91H91L126 65" stroke="#843c25" stroke-width="2" fill="none"/>
      ${[10, 86].map(
        x => svg`<rect x=${x} y="62" width="4" height="41" fill="#4e3b34"/>
        <circle cx=${x + 2} cy="67" r="1.5" fill="#eddbc0"/><circle cx=${x + 2} cy="98" r="1.5" fill="#eddbc0"/>`,
      )}
      <rect x="21" y="71" width="58" height="23" rx="3" fill="#192d30" stroke="#ffe8a2"/>
      ${pads.map(
        i => svg`<circle cx=${26 + (i % 8) * 6.8} cy=${78 + Math.floor(i / 8) * 9} r="2.3"
        fill=${has(p.locks!, i) ? brass : '#4a6668'}/>`,
      )}
      <g transform="translate(113 45)">
        <circle r="40" fill="#101820" stroke="#69888e" stroke-width="1.8"/>
        ${[21, 24, 27, 31, 34, 37].map(r => svg`<circle r=${r} fill="none" stroke="#334453"/>`)}
        <path fill="#e5fffc55" d="M-35 -14L-26 -28L-11 -15L-17 -6Z M35 14L26 28L11 15L17 6Z"/>
        <g transform=${'rotate(' + tick * 45 + ')'}>
          <circle r="18" fill=${tint}/><path d="M-15 -6Q0 -22 15 -6M-15 6Q0 22 15 6" fill="none" stroke="#163139" stroke-width="3"/>
          <circle cy="-34" r="2.7" fill=${tint}/><circle r="4" fill="#102730"/>
        </g>
      </g>
      <path d="M149 101V75L137 62" stroke="#f9df99" stroke-width="4" fill="none" stroke-linecap="round"/>
      <circle cx="149" cy="98" r="7" fill="#57858b" stroke="#cfe9d6" stroke-width="2"/>
      <path d="M134 56L142 65" stroke=${coral} stroke-width="8"/>
    </svg>
    <div style="display:grid;gap:2px;font:11px/1.25 monospace;overflow-wrap:anywhere">
      <b style="color:${brass}">PAD ${tag(active)} · ${keyNumber(p, active)}</b>
      <strong style="font:800 clamp(14px,3.7cqw,21px) system-ui;color:${tint}">${cut.name}</strong>
      <span>${packName(cut.kit)}</span>
      <span>${cut.ms === undefined ? 'MIDI' : Math.ceil(cut.ms) + ' ms'} · ${has(p.locks!, active) ? 'Locked' : 'Free'}</span>
    </div>
  </div>`
}

function keypad({ html, patch: p, tick, change }: Face) {
  return html`<div style="${keys};padding:7px;background:#0c2029;border-radius:8px;border:1px solid #54747a;box-shadow:inset 1px 3px 6px #05111a">
    ${pads.map(index => {
      const i = index ^ 12
      const cut = assignment(p, i)
      const tint = colors[cut.pad]!
      const chosen = i === p.selected
      const locked = has(p.locks!, i)
      const muted = has(p.mutes!, i)
      const pulse = !muted && has(p['steps' + i]!, Math.floor(tick))
      const label = 'Pad ' + (i + 1) + ', ' + cut.name + ', MIDI ' + keyNumber(p, i)
      return html`<button type="button" title=${label} aria-pressed=${chosen}
        aria-label=${label + (locked ? ', locked' : '') + (muted ? ', muted' : '')} @click=${() => change({ selected: i })}
        style="display:grid;gap:4px;align-content:center;min-height:53px;padding:4px 2px 7px;
          border:1px solid ${tint};border-radius:6px;box-shadow:inset 0 1px #fff3,inset 0 -4px #030e1959,0 2px 1px #0009;
          color:${chosen ? ink : tint};background:${chosen ? tint : 'linear-gradient(140deg,' + tint + '38,#192931)'}">
        <span style="display:flex;justify-content:space-around;align-items:center;font:700 11px monospace">
          ${tag(i)}
          ${
            locked
              ? html`<svg width="10" height="12" viewBox="0 0 10 12" aria-hidden="true">
            <path d="M2 6V4a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.8"/>
            <rect y="5" width="10" height="7" rx="1" fill="currentColor"/></svg>`
              : null
          }
          <i style="width:6px;height:6px;border-radius:50%;background:${pulse ? '#fff' : '#0a1a21'};box-shadow:${pulse ? '0 0 7px 1px ' + tint : '0 1px #fff4'}"></i>
        </span>
        <span style="font:750 11px system-ui;overflow-wrap:anywhere;text-decoration:${muted ? 'line-through' : 'none'}">${short[cut.pad]}</span>
      </button>`
    })}
  </div>`
}

function controls({ html, patch: p, change }: Face) {
  const i = p.selected!
  const group = 'group' + i
  const category = p[group]!
  const mask = 'user' + category
  const limit = 'limit' + category
  const options = groups.map((_, n) => candidates(p, n))
  const list = options[category]!
  const ready = pads.filter(r => available(p, r, options[p['group' + r]!]!).length)
  const locked = has(p.locks!, i)
  const why = locked
    ? 'Unlock this pad to reroll.'
    : !list.length
      ? 'No matches. The current sound stays.'
      : !ready.includes(i)
        ? 'Only the current sound matches.'
        : ''
  const local = !!p.voiceKit
  const disabled = 'opacity:.55;cursor:default'
  return html`<div style="${panel};align-content:start">
    <div style="${line};font:700 11px monospace;color:${brass}">
      <span>PAD ${tag(i)}</span><span>${pads.filter(n => has(p.locks!, n)).length} / 16 locked</span>
    </div>
    <div style=${pair}>
      <button type="button" style=${cap(locked, brass)} aria-pressed=${locked}
        @click=${() => change(lockPad(p, i))}>${locked ? 'Unlock' : 'Lock'} pad</button>
      <button type="button" style=${cap(has(p.mutes!, i), coral)} aria-pressed=${has(p.mutes!, i)}
        @click=${() => change({ mutes: p.mutes! ^ bit(i) })}>${has(p.mutes!, i) ? 'Unmute' : 'Mute'} row</button>
    </div>
    <label style="display:grid;gap:4px;min-width:0">
      <span style=${line}>Draw from <b style="color:${mint}">${list.length} ${list.length === 1 ? 'match' : 'matches'}</b></span>
      ${choiceMenu(
        html,
        {
          label: 'Pad category',
          style: control,
          choices: groups.map((g, n) => g + ' · ' + options[n]!.length),
        },
        category,
        n => change({ [group]: n }),
      )}
    </label>
    ${
      category < keywords.length
        ? null
        : html`<div style="display:grid;gap:5px">
      <span>${groups[category]} roles</span>
      <div style=${keys}>${pads.map(
        n => html`<button type="button" style="${cap(has(p[mask]!, n), colors[n]!)};font-size:11px;padding:1px"
        aria-label=${role[n]} title=${role[n]} aria-pressed=${has(p[mask]!, n)}
        @click=${() => change({ [mask]: p[mask]! ^ bit(n) })}>${short[n]}</button>`,
      )}</div>
    </div>`
    }
    ${
      local
        ? html`<label style="display:grid;min-width:0">
      <span style=${line}>${groups[category]} limit <output>${p[limit] ? p[limit] + ' ms' : 'Any length'}</output></span>
      <input type="range" aria-label=${groups[category] + ' duration limit'} min="0" max="1200" step="1"
        style="width:100%;height:33px;margin:0" .value=${String(p[limit])}
        @input=${(e: Event) => change({ [limit]: (e.currentTarget as HTMLInputElement).valueAsNumber })}>
    </label>`
        : null
    }
    ${
      local && kits.length > 2
        ? html`<label style="${line};min-height:39px;cursor:pointer">
      Draw from all kits
      <input type="checkbox" .checked=${!!p.pool} style="height:22px;width:22px"
        @change=${() => change({ pool: 1 - p.pool! })}>
    </label>`
        : null
    }
    <div style=${pair}>
      <button type="button" style="${cap(false)};${why ? disabled : ''}" ?disabled=${!!why}
        @click=${() => change(reroll(p, i))}>Reroll pad</button>
      <button type="button" style="${cap(true)};${!ready.length ? disabled : ''}" ?disabled=${!ready.length}
        @click=${() => change(reroll(p))}>Reroll free · ${ready.length}</button>
    </div>
    <div role="status" style="color:${why ? brass : '#b6d4d5'};font:12px/1.3 system-ui">
      ${why || (local ? 'Draws change drum sounds only.' : 'Draws remap MIDI notes.')}
    </div>
  </div>`
}

function rhythm({ html, patch: p, change, tick, length, sockets }: Face) {
  const i = p.selected!
  const steps = 'steps' + i
  const level = 'level' + i
  const color = colors[assignment(p, i).pad]!
  return html`<div style=${panel}>
    <label style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
      <b style="font:700 11px monospace;color:${color}">PAD ${tag(i)} · VELOCITY</b>
      <output>${p[level]}%</output>
      <input aria-label="Pad velocity" style="flex:1 1 100px;min-width:0;height:33px;margin:0" type="range"
        min="1" max="120" .value=${String(p[level])}
        @input=${(e: Event) => change({ [level]: (e.currentTarget as HTMLInputElement).valueAsNumber })}>
    </label>
    ${sockets?.(dials.find(d => d.key === level)!)}
    <div style="display:flex;gap:6px;flex-wrap:wrap">
      ${Array.from(
        { length: Math.ceil(length / 4) },
        (_, block) => html`<div style="${keys};flex:1 1 158px">
        ${Array.from({ length: Math.min(4, length - block * 4) }, (_, j) => {
          const step = block * 4 + j
          const on = has(p[steps]!, step)
          return html`<button type="button" aria-pressed=${on} aria-label=${'Pad ' + (i + 1) + ' step ' + (step + 1)}
            style="${cap(on, color)};border-top:3px solid ${Math.floor(tick) === step ? '#fff' : '#091d25'}"
            @click=${() => change({ [steps]: p[steps]! ^ bit(step) })}>${step + 1}</button>`
        })}
      </div>`,
      )}
    </div>
  </div>`
}

function preset({ html, patch: p, change }: Face) {
  const recall = (event: Event) => {
    const form = event.currentTarget as HTMLFormElement
    event.preventDefault()
    const input = form.querySelector('input')!
    const status = form.querySelector('output')!
    const update = readKit(input.value)
    if (update) {
      change(update)
      input.value = ''
    }
    status.textContent = update ? 'Kit recalled. Rhythm kept.' : 'Use a complete code from this drum library.'
  }
  return html`<section style="min-width:0;padding:0 6px">
    <div style="font:600 13px/32px system-ui;color:${mint}">Kit preset code</div>
    <label style="display:grid;gap:5px;min-width:0">Copy sounds, categories and locks
      <input aria-label="Current kit code" readonly style=${control} .value=${kitCode(p)}
        @focus=${(e: FocusEvent) => (e.currentTarget as HTMLInputElement).select()}>
    </label>
    <form style="display:grid;gap:6px;min-width:0;margin:6px 0" @submit=${recall}>
      <div style="display:flex;gap:6px">
        <input type="text" placeholder="Paste kit code" aria-label="Kit to recall" maxlength="600" style=${control}>
        <button type="submit" style="${cap(true)};flex:0 0 80px">Recall</button>
      </div>
      <output role="status"></output>
    </form>
  </section>`
}

function face(state: Face) {
  const { html, patch: p } = state
  return html`<section style="min-width:0;padding:7px;display:grid;gap:7px;border-radius:9px;color:${paper};font:12px system-ui;
      background:linear-gradient(140deg,#295761,#142b32 65%,#17373e);border:1px solid #49808b;
      box-shadow:inset 0 1px 1px #d9fff93d,inset 0 -4px #06191788">
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,225px),1fr));gap:7px;align-items:start">
      <div style="display:grid;gap:6px;min-width:0">
        ${sorter(state, assignment(p, p.selected!))}
        ${keypad(state)}
      </div>
      ${controls(state)}
    </div>
    ${rhythm(state)}
    ${preset(state)}
  </section>`
}

export const generator: Generator = {
  id: 'luckycrate',
  title: 'Lucky Crate',
  help: 'Pick a pad, choose a category and reroll. Locks keep favorite sounds while the other pads draw again.',
  accent: mint,
  linearPads: () => true,
  routable: pads.map(i => 'level' + i),
  dials,
  presets,
  generate,
  face,
}

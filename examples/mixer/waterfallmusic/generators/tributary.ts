import { kitDials, kitPrograms } from '@waterfallmusic/sdk/constellation/parameters'
import type { Dial, Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

const lanes = Array.from({ length: 8 }, (_, i) => i)
const steps = Array.from({ length: 16 }, (_, i) => i)
const tracks = ['Kick', 'Snare', 'Closed hat', 'Open hat', 'Clap', 'Low tom', 'Ride', 'Cowbell']
const kit = [36, 38, 42, 46, 39, 45, 51, 56]
const drumMenu = kitDials('Track MIDI')
// Same slot order as StepSequence.drumPad and the prepared drum cards. Keep
// this preview independent of the receiver and its private audio data.
const padNotes = [36, 38, 39, 37, 42, 46, 82, 49, 45, 50, 64, 56, 35, 40, 75, 51]
const padNames = [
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
  'Kick II',
  'Snare II',
  'Blip',
  'Sweep',
]
const divisions = ['1/32', '1/16 T', '1/16', '1/8 T', '1/8', '1/4', '1/2']
const ticks = [3, 4, 6, 8, 12, 24, 48] // 6 integer ticks per straight sixteenth
const modes = ['Chance', 'Fill chance', 'Velocity']
const colors = ['#ffa137', '#ff7265', '#8cd6cc']
const columns = ['main', 'alt', 'touch']
const names = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
const scales = [[0], [0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 8, 10], [0, 3, 5, 7, 10]]
const clip = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))

function control(key: string, label: string, value: number, min: number, max: number, hidden = true): Dial {
  return { key, label, value, min, max, step: 1, hidden }
}

function dialBank() {
  const dials: Dial[] = [
    control('seed', 'Take', 27, 0, 9999, false),
    control('shift', 'Transpose', 0, -24, 24, false),
    { ...control('scale', 'Note map', 0, 0, 3, false), choices: ['As set', 'Major', 'Minor', 'Minor five'] },
    control('lane', 'Selected lane', 0, 0, 7),
    control('edit', 'Edit layer', 0, 0, 2),
    control('fill', 'Play fill', 0, 0, 1),
  ]
  for (const lane of lanes) {
    const field = (name: string, label: string, value: number, min: number, max: number) =>
      control(`${name}${lane}`, `Lane ${lane + 1} ${label}`, value, min, max)
    dials.push(
      field('note', 'note', kit[lane]!, 0, 127),
      field('span', 'steps', 16, 1, 16),
      field('offset', 'offset', 0, 0, 15),
      field('rate', 'interval', 2, 0, ticks.length - 1),
      field('gate', 'length', 55, 5, 100),
      field('vary', 'velocity variation', 6, 0, 50),
      field('mute', 'mute', 0, 0, 1),
      field('solo', 'solo', 0, 0, 1),
    )
    for (const step of steps) {
      for (const [layer, key] of columns.entries()) {
        dials.push(
          control(
            `${key}${lane}_${step}`,
            `Lane ${lane + 1} step ${step + 1} ${modes[layer]}`,
            layer === 2 ? 88 : 0,
            0,
            layer === 2 ? 127 : 100,
          ),
        )
      }
    }
  }
  return dials
}

const dials = dialBank()
const base: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

// Each row is a native chance table. The last four slots get a separate
// answer in the fill table. Step velocities belong to both performances.
function groove(name: string, rows: string[], answer: string[], overrides: Patch) {
  const patch = { ...base, ...overrides }
  const chance = (token: string) => (token === 'x' ? 100 : token === '.' ? 0 : Number(token) * 10)
  for (const lane of lanes)
    for (const s of steps) {
      const k = `${lane}_${s}`
      const main = chance(rows[lane]![s]!)
      patch[`main${k}`] = main
      patch[`alt${k}`] = s < 12 ? main : chance(answer[lane]![s - 12]!)
      patch[`touch${k}`] = clip((s % 4 === 0 ? 107 : s % 2 === 0 ? 93 : 71) + 6 - lane * 3, 1, 127)
    }
  return { name, patch }
}

const presets = [
  groove(
    'Charcoal',
    [
      'x...x...x...x..3',
      '....x..2....x...',
      '..x...x...x...x.',
      '......4.......6.',
      '....5.......7...',
      '...2.....3.....4',
      'x.......4.......',
      '.....2.....3....',
    ],
    ['x.x.', 'xx6x', 'x.x.', '...x', 'x.7.', '7.x6', '.5..', '...5'],
    {},
  ),
  groove(
    'Tidal steps',
    [
      'x..7..x...x..5..',
      '....x....5..x..3',
      'x.6.x.7.x.5.x.8.',
      '...4......6.....',
      '.......x.......x',
      '..x..4...x.5....',
      'x..x..x..x..x..x',
      '....3....8....3.',
    ],
    ['x..x', 'xx.x', 'xx5x', 'x...', '..x.', 'x.x.', '5x.x', 'x...'],
    {
      seed: 213,
      span2: 13,
      rate2: 1,
      span5: 11,
      offset5: 2,
      rate6: 3,
      vary6: 22,
    },
  ),
  groove(
    'Copper reeds',
    [
      'x...7...x...4...',
      '..x...x...x...6.',
      '...6...8..x....7',
      '....x.....x.....',
      '.....8......x...',
      '......6..x....x.',
      '...3....7.....5.',
      '.......x.......7',
    ],
    ['x7.x', 'x.6.', '..x.', 'x.7.', '..x.', '...x', 'x7..', 'x...'],
    {
      scale: 3,
      seed: 83,
      shift: 5,
      note0: 36,
      note1: 43,
      note2: 48,
      note3: 51,
      note4: 53,
      note5: 55,
      note6: 58,
      note7: 60,
      gate0: 99,
      gate1: 90,
      gate3: 90,
      rate0: 4,
      rate1: 3,
      span4: 7,
      offset5: 3,
    },
  ),
]
for (const d of dials) d.value = presets[0]!.patch[d.key]!

function noteFor(p: Patch, lane: number) {
  const raw = p[`note${lane}`]!
  const pitchClass = raw % 12
  const tone = p.scale
    ? raw -
      pitchClass +
      scales[p.scale]!.reduce((best, n) =>
        Math.abs(n - pitchClass) < Math.abs(best - pitchClass) ? n : best,
      )
    : raw
  return clip(tone + p.shift!, 0, 127)
}

export function preparedPad(note: number) {
  const gm = padNotes.indexOf(note)
  return gm < 0 ? (((note - 36) % 16) + 16) % 16 : gm
}

// Report the generated note after Note map and Transpose. A track's own
// transpose and effects run later and remain free to redirect the played pad.
export function laneInfo(p: Patch, lane: number) {
  const note = noteFor(p, lane)
  const pad = p.voiceKit ? preparedPad(note) : null
  const regular = !p.scale && !p.shift && p[`note${lane}`] === kit[lane]
  const role = pad !== null ? padNames[pad]! : regular ? tracks[lane]! : `Voice ${lane + 1}`
  return { lane, note, pad, role, pitch: `${names[note % 12]}${Math.floor(note / 12) - 2}` }
}

/** A pad press changes focus only. Repeated presses visit each lane sharing
 * that sound in display order. Unused pads cannot change the MIDI map. */
export function selectPad(
  p: Patch,
  pad: number,
  mapping = lanes.map(i => laneInfo(p, i)),
): Patch | undefined {
  const mapped = mapping.filter(info => info.pad === pad).map(info => info.lane)
  if (!mapped.length) return
  return { lane: mapped[(mapped.indexOf(p.lane!) + 1) % mapped.length]! }
}

// Independent deterministic draws per lane and event keep the other seven
// parts identical when a performer edits one voice or solos it.
function draw(take: number, lane: number, index: number, stream: number) {
  let x = (take * 8 + lane) * 128 + index * 2 + stream + 1
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}
function localStep(p: Patch, i: number, index: number) {
  return (index + p[`offset${i}`]!) % p[`span${i}`]!
}
function enabled(p: Patch, i: number) {
  return !p[`mute${i}`] && (p[`solo${i}`] || !lanes.some(j => p[`solo${j}`]))
}
function part(p: Patch, lane: number, length: number) {
  const hits: Hit[] = []
  if (!enabled(p, lane)) return hits
  const rate = ticks[p[`rate${lane}`]!]!
  const note = noteFor(p, lane)
  for (let n = 0; n * rate < length * 6; n++) {
    const s = localStep(p, lane, n)
    const key = `${lane}_${s}`
    const probability = p[`${p.fill ? 'alt' : 'main'}${key}`]!
    const velocity = p[`touch${key}`]!
    if (!velocity || draw(p.seed!, lane, n, 0) * 100 >= probability) continue
    const at = (n * rate) / 6
    const variation = (2 * draw(p.seed!, lane, n, 1) - 1) * p[`vary${lane}`]!
    hits.push({
      note,
      at,
      length: Math.min(length - at, (rate * p[`gate${lane}`]!) / 600),
      velocity: clip(Math.round(velocity + variation), 1, 127),
    })
  }
  return hits
}

function generate(p: Patch, length: number) {
  return lanes.flatMap(i => part(p, i, length)).sort((a, b) => a.at - b.at || a.note - b.note)
}

const btn = 'min-height:32px;padding:4px 8px;font:600 12px system-ui;'
const form =
  'color:#f6f4ef;background:#11161b;border:1px solid #56606a;border-radius:4px;font:13px monospace;box-sizing:border-box;min-height:32px;width:100%;min-width:0;padding:3px;'
function face({ html, svg, patch: p, change, tick, length, notes }: Face) {
  const lane = p.lane!,
    layer = p.edit!
  const accent = colors[layer]!
  const active = p.fill ? 1 : 0
  const mapping = lanes.map(i => laneInfo(p, i))
  const focus = mapping[lane]!
  const playStep = (i: number) =>
    localStep(p, i, Math.floor((Math.max(0, tick) * 6) / ticks[p[`rate${i}`]!]!))
  const cells = (fn: (i: number, s: number) => number, key: string, all = false) => {
    const patch: Patch = {}
    for (const i of all ? lanes : [lane]) for (const s of steps) patch[`${key}${i}_${s}`] = fn(i, s)
    change(patch)
  }
  const copy = (all: boolean) => cells((i, s) => p[`main${i}_${s}`]!, 'alt', all)
  const input = (name: string, title: string, min: number, max: number, choices?: string[]) => {
    const key = `${name}${lane}`
    const update = (e: Event) => {
      const item = e.target as HTMLInputElement
      if (item.value) change({ [key]: clip(Math.round(Number(item.value)), min, max) })
      else item.value = String(p[key])
    }
    return html`<label style="font:11px system-ui;display:grid;gap:3px;min-width:0;color:#bfc9cd">${title}
      ${
        choices
          ? html`<select style=${form} @change=${update}>
        ${choices.map((c, i) => html`<option value=${i} .selected=${i === p[key]}>${c}</option>`)}
      </select>`
          : html`<input style=${form} type="number" min=${min} max=${max} step="1" .value=${String(p[key])} @change=${update}>`
      }
    </label>`
  }
  const toggle = (key: string, name: string) => html`<button type="button" aria-pressed=${!!p[key]}
    style="${btn}color:${p[key] ? '#191c20' : '#e4e9ef'};background:${p[key] ? '#ffab52' : '#343c45'}"
    @click=${() => change({ [key]: p[key] ? 0 : 1 })}>${name}</button>`
  return html`<div style="background:#252a30;border:1px solid #474f58;padding:7px;display:grid;gap:7px;min-width:0;border-radius:8px;color:#f2f3f4">
    <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;justify-content:space-between">
      <span style="font:600 11px monospace;letter-spacing:1px;color:${colors[active]}">${p.fill ? 'FILL' : 'MAIN'} · ${notes.length} HITS</span>
      ${toggle('fill', p.fill ? 'Play main' : 'Play fill')}
      <button style=${btn} type="button" @click=${() => change({ seed: (p.seed! + 1) % 10000 })}>Next take</button>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(max(103px,calc(25% - 3px)),1fr));gap:4px">
      ${lanes.map(i => {
        const selected = i === lane,
          sounding = enabled(p, i)
        const map = part(p, i, length)
        const { role, note, pitch, pad } = mapping[i]!
        const padLabel = pad === null ? '' : `, pad ${pad + 1}`
        return html`<button type="button" style="display:block;min-width:0;padding:4px 5px;line-height:1.3;
          border:1px solid ${selected ? accent : '#515863'};background:${selected ? '#41403d' : '#1b2027'};opacity:${sounding ? 1 : 0.65}"
          aria-pressed=${selected} aria-label="Select lane ${i + 1}, ${role}${padLabel}, MIDI ${note}, ${pitch}" @click=${() => change({ lane: i })}>
          <span style="display:flex;justify-content:space-between;font:11px system-ui;color:#f3f3f3">
            <span style="font-weight:650">${role}</span>
            <span style="font:11px monospace;color:${accent}">${p[`mute${i}`] ? 'M' : p[`solo${i}`] ? 'S' : pitch}</span>
          </span>
          <span style="display:flex;justify-content:space-between;gap:2px;font:11px/16px monospace;color:#c3ced6">
            <span>${pad === null ? `Lane ${i + 1}` : `Pad ${pad + 1}`}</span><span>MIDI ${note}</span>
          </span>
          <svg viewBox="0 0 120 16" style="display:block;width:100%;max-height:21px" aria-hidden="true">
            ${map.map(
              hit => svg`<rect x=${(120 * hit.at) / length} y=${15 - hit.velocity / 10} height=${hit.velocity / 10}
              width=${Math.max(1.6, (120 * hit.length) / length)} fill=${colors[active]}/>`,
            )}
            <path d=${`M${(120 * Math.max(0, tick)) / length} 0v16`} stroke="#fff" stroke-width="1.8"/>
          </svg>
        </button>`
      })}
    </div>
    ${
      focus.pad === null
        ? null
        : html`
      <section aria-label="Kit pad selection" style="display:grid;gap:5px;background:#11181f;padding:6px;border:1px solid #515863;border-radius:5px;min-width:0">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:3px 8px;color:#bacbd5;font:11px system-ui">
          <strong>${drumMenu[0]?.choices?.[p.voiceKit!] ?? `Kit ${p.voiceKit}`}</strong>
          <span>Before track processing</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(max(54px,calc(12.5% - 3.5px)),1fr));gap:4px">
          ${steps.map(pad => {
            const assigned = mapping.filter(info => info.pad === pad)
            const next = selectPad(p, pad, mapping)
            const selected = focus.pad === pad
            const title =
              `Pad ${pad + 1}, ${padNames[pad]} · ` +
              (next ? `Select lane ${next.lane! + 1}, MIDI ${mapping[next.lane!]!.note}` : 'No lane assigned')
            return html`<button type="button" title=${title} aria-label=${title} aria-pressed=${selected} ?disabled=${!next}
              @click=${() => {
                if (next) change(next)
              }}
              style="display:grid;align-content:center;gap:2px;min-width:0;min-height:38px;padding:3px 1px;
                font:600 11px/13px system-ui;overflow-wrap:anywhere;cursor:${next ? 'pointer' : 'default'};
                background:${selected ? accent : next ? '#313e49' : '#161f26'};
                color:${selected ? '#14191d' : next ? '#f4f6fa' : '#92a2ac'};
                border-color:${selected ? accent : next ? '#637886' : '#2f3e49'}">
              <span>${pad + 1} · ${padNames[pad]}</span>
              <span style="font:10px/12px monospace">${assigned.length ? assigned.map(i => `L${i.lane + 1}`).join(' ') : '—'}</span>
            </button>`
          })}
        </div>
        <output style="font:600 12px/16px system-ui;color:${accent}">
          Lane ${lane + 1} · MIDI ${focus.note} · Pad ${focus.pad + 1} · ${focus.role}
        </output>
      </section>`
    }
    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:space-between">
      <div style="display:grid;grid-template-columns:1fr 1.2fr 1fr;gap:4px;flex:3 1 220px">
        ${modes.map(
          (name, i) => html`<button type="button" aria-pressed=${layer === i}
          style="${btn}padding-inline:2px;background:${layer === i ? colors[i] : '#171d23'};color:${layer === i ? '#151a1f' : colors[i]}"
          @click=${() => change({ edit: i })}>${name}</button>`,
        )}
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;flex:1 1 108px">
        ${toggle(`mute${lane}`, 'Mute')}${toggle(`solo${lane}`, 'Solo')}
      </div>
    </div>
    <div style="display:flex;gap:5px;flex-wrap:wrap">
      ${[0, 8].map(
        start => html`<div style="display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:2px;flex:1 1 222px">
        ${steps.slice(start, start + 8).map(s => {
          const key = `${columns[layer]}${lane}_${s}`
          const other = layer === 2 ? active : 2
          const compare = p[`${columns[other]}${lane}_${s}`]! / (other === 2 ? 127 : 100)
          const on = playStep(lane) === s && enabled(p, lane)
          const max = layer === 2 ? 127 : 100
          const v = p[key]!
          return html`<label style="position:relative;display:grid;grid-template-rows:16px 82px 16px;gap:3px;
            color:${on ? '#fff' : accent};font:11px/16px monospace;text-align:center;
            opacity:${s < p[`span${lane}`]! ? 1 : 0.43};background:${on ? '#494a50' : s % 4 === 0 ? '#1b2127' : '#101419'}">
            <span>${v}</span>
            <svg style="width:100%;height:82px" viewBox="0 0 24 82" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 20H24 M0 40H24 M0 60H24" stroke="#465058" stroke-dasharray="2 3"/>
              <rect x="2" y=${81 - (v / max) * 80} width="15" height=${(v / max) * 80} fill=${accent}/>
              <rect x="18" y=${81 - compare * 80} width="4" height=${compare * 80} opacity=".74" fill=${colors[other]}/>
            </svg>
            <span style="border-bottom:2px solid ${on ? 'white' : 'transparent'}">${s + 1}</span>
            <input type="range" min="0" max=${max} step="1" .value=${String(v)}
              aria-label="Lane ${lane + 1}, step ${s + 1}, ${modes[layer]}"
              style="appearance:auto;position:absolute;inset:16px 0;height:88px;width:100%;margin:0;writing-mode:vertical-lr;direction:rtl;cursor:ns-resize;opacity:0.01;touch-action:none"
              @focus=${(e: FocusEvent) => {
                ;(e.target as HTMLElement).parentElement!.style.outline = '2px solid white'
              }}
              @blur=${(e: FocusEvent) => {
                ;(e.target as HTMLElement).parentElement!.style.outline = ''
              }}
              @input=${(e: Event) => change({ [key]: (e.target as HTMLInputElement).valueAsNumber })}/>
          </label>`
        })}
      </div>`,
      )}
    </div>
    <div style="display:flex;gap:10px;font:12px system-ui;color:#cbd6d8;align-items:center">
      Lane ${lane + 1}
      <span style="border-left:10px solid ${accent};padding-left:4px">${modes[layer]}</span>
      <span style="border-left:3px solid ${colors[layer === 2 ? active : 2]};padding-left:4px">${modes[layer === 2 ? active : 2]}</span>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(69px,1fr));gap:4px">
      ${input('note', 'MIDI note', 0, 127)}
      ${input('span', 'Steps', 1, 16)}
      ${input('offset', 'Offset', 0, 15)}
      ${input('rate', 'Division', 0, 6, divisions)}
      ${input('gate', 'Length %', 5, 100)}
      ${input('vary', 'Vary ±', 0, 50)}
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:4px">
      <button type="button" style=${btn} @click=${() => copy(false)}>Copy lane to fill</button>
      <button type="button" style=${btn} @click=${() => copy(true)}>Copy all to fill</button>
      <button type="button" style=${btn} @click=${() => cells(() => 0, columns[layer]!)}>Clear ${modes[layer]!.toLowerCase()}</button>
    </div>
  </div>`
}
export const generator: Generator = {
  id: 'tributary',
  title: 'Tributary',
  accent: colors[0]!,
  help: drumMenu.length
    ? 'Eight lanes share main and fill velocities. With a kit, select a pad to edit its lane. Press again to cycle shared lanes.'
    : 'Eight drum lanes share main and fill velocities. Select a lane to edit its MIDI note, chance and timing.',
  dials: [...drumMenu, ...dials],
  presets: kitPrograms(presets),
  generate,
  face,
}

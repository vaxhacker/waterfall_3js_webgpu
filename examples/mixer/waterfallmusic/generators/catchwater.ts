import { choiceMenu } from '@waterfallmusic/sdk/choice'
import type { Dial, Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

const lures = [
  { pitch: 50, weight: 86, color: '#dcff43' },
  { pitch: 57, weight: 53, color: '#ff8763' },
  { pitch: 60, weight: 34, color: '#57f5e0' },
  { pitch: 64, weight: 21, color: '#ff94d8' },
]
const divisions = [
  { top: 1, bottom: 16, weight: 59 },
  { top: 1, bottom: 8, weight: 28 },
  { top: 3, bottom: 16, weight: 15 },
]

function dial(key: string, label: string, min: number, max: number, value: number, unit = ''): Dial {
  return { key, label, min, max, value, step: 1, unit }
}

function internal(key: string, label: string, min: number, max: number, value: number): Dial {
  return { ...dial(key, label, min, max, value), hidden: true }
}

function mode(key: string, label: string, value: number, choices: string[]): Dial {
  return { ...dial(key, label, 0, choices.length - 1, value), choices }
}

// Capturing these values and the draw number reconstitutes the entire processed
// take, including velocity, gate and double strikes, without a mutable recorder.
const stream: Dial[] = [
  ...lures.flatMap(({ pitch, weight }, i) => [
    internal('pitch' + i, 'Bait ' + (i + 1) + ' pitch', 0, 127, pitch),
    internal('weight' + i, 'Bait ' + (i + 1) + ' weight', 0, 100, weight),
    internal('on' + i, 'Bait ' + (i + 1) + ' enabled', 0, 1, 1),
  ]),
  ...divisions.flatMap(({ top, bottom, weight }, i) => [
    internal('top' + i, 'Rhythm ' + (i + 1) + ' numerator', 1, 8, top),
    internal('bottom' + i, 'Rhythm ' + (i + 1) + ' denominator', 1, 16, bottom),
    internal('odds' + i, 'Rhythm ' + (i + 1) + ' weight', 0, 100, weight),
  ]),
  internal('seed', 'Cast number', 0, 65535, 27),
  dial('scale', 'Division scale', 50, 200, 100, '%'),
  dial('pair', 'Add companion', 0, 100, 35, '%'),
  dial('intervalA', 'Interval A', -24, 24, 7, ' st'),
  dial('intervalB', 'Interval B', -24, 24, 12, ' st'),
  dial('chooseB', 'Pick B over A', 0, 100, 40, '%'),
  dial('velocity', 'Velocity', 1, 127, 105),
  dial('vary', 'Velocity variation', -100, 100, -31, '%'),
  dial('mute', 'Mute chance', 0, 100, 7, '%'),
  dial('delay', 'Delay', 0, 100, 9, '%'),
  mode('randomDelay', 'Delay mode', 1, ['Fixed', 'Random up to delay']),
  dial('gate', 'Note length', 0, 100, 77, '%'),
  mode('randomGate', 'Length mode', 0, ['Fixed', 'Random up to length']),
  mode('dry', 'Dry strike', 0, ['Delayed only', 'Dry + delayed']),
]

const dials: Dial[] = [
  ...stream,
  internal('span', 'Catch length in steps (0 = loop)', 0, 24, 0),
  internal('recall', 'Memory chance', 0, 100, 0),
  internal('layer', 'Play fresh over memory', 0, 1, 0),
  { ...mode('memorySource', 'Memory source', 0, ['My catch', 'Bass figure']), extension: true },
  internal('savedLength', 'Captured steps', 1, 24, 16),
  ...stream.map(d => ({ ...d, key: 'saved_' + d.key, label: 'Caught ' + d.label, hidden: true })),
]

const initial: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

function randomStream(seed: number) {
  let state = Math.imul(seed + 1, 0x9e3779b1)
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

function draw(weights: number[], random: number) {
  let value = random * weights.reduce((sum, w) => sum + w, 0)
  for (const [i, w] of weights.entries()) {
    value -= w
    if (value < 0) return i
  }
  return -1
}

const rounded = (step: number) => Math.round(step * 1e9) / 1e9

/** Draw a take in straight sixteenth notes. A zero weight bank means silence. */
export function castPhrase(p: Patch, length: number): Hit[] {
  const roll = randomStream(p.seed!)
  const pitches = lures.map((_, i) => p['weight' + i]! * p['on' + i]!)
  const rates = divisions.map((_, i) => p['odds' + i]!)
  const hits: Hit[] = []
  // Keep the draws aligned when switching articulation modes. The shortest
  // division is 1/16 at 50%, at most 48 decisions and 192 notes per take.
  for (let at = 0, i = 0; at < length && i < 48; i++) {
    const rhythm = draw(rates, roll())
    const bait = draw(pitches, roll())
    if (rhythm < 0 || bait < 0) break
    const step = ((16 * p['top' + rhythm]!) / p['bottom' + rhythm]!) * (p.scale! / 100)
    const note = p['pitch' + bait]!
    const paired = roll() * 100 < p.pair!
    const second = note + (roll() * 100 < p.chooseB! ? p.intervalB! : p.intervalA!)
    const power = p.velocity! * (1 + (p.vary! * roll()) / 100)
    const velocity = Math.max(1, Math.min(127, Math.round(power)))
    const delayDraw = roll()
    const gateDraw = roll()
    const delay = ((step * p.delay!) / 100) * (p.randomDelay ? delayDraw : 1)
    const gate = Math.max(1 / 128, ((step * p.gate!) / 100) * (p.randomGate ? gateDraw : 1))
    if (roll() * 100 >= p.mute!) {
      const strike = (time: number) => {
        const start = rounded(time)
        if (start >= length) return
        const hit = { at: start, length: Math.min(gate, length - start), note, velocity }
        hits.push(hit)
        if (paired && second !== note && second >= 0 && second <= 127) hits.push({ ...hit, note: second })
      }
      if (p.dry && delay > 0) strike(at)
      strike(at + delay)
    }
    at += step
  }
  return hits
}

function nextCast(p: Patch) {
  return (p.seed! + 1) % 65536
}

/** Moving up from zero locks the last take and prepares a different live cast. */
export function setRecall(p: Patch, length: number, percent: number): Patch {
  const recall = Math.max(0, Math.min(100, Math.round(percent)))
  if (recall === 0) return { recall, layer: 0, memorySource: 0 }
  if (p.recall || p.memorySource) return { recall }
  const saved: Patch = { recall, savedLength: Math.min(length, p.span || length), seed: nextCast(p) }
  for (const { key } of stream) saved['saved_' + key] = p[key]!
  return saved
}

function caughtPhrase(p: Patch, length: number): Hit[] {
  // The bass figure is part of the sound, independent of a user's stored take.
  const saved: Patch = p.memorySource ? anchor : {}
  if (!p.memorySource) for (const { key } of stream) saved[key] = p['saved_' + key]!
  const span = p.memorySource ? anchor.span : Math.max(1, Math.min(24, p.savedLength!))
  const take = castPhrase(saved, span)
  const result: Hit[] = []
  for (let start = 0; start < length; start += span) {
    for (const hit of take) {
      const at = rounded(start + hit.at)
      if (at < length) result.push({ ...hit, at, length: Math.min(hit.length, length - at) })
    }
  }
  return result
}

// One decision per sixteenth keeps both pitches of a chord on the same side.
// Layering retains the live lane in every cell. Saved hits win exact duplicates.
export function generate(p: Patch, length: number): Hit[] {
  const toss = randomStream(p.seed! ^ 0xa517)
  const useMemory = Array.from({ length }, () => toss() * 100 < p.recall!)
  const stored = p.recall ? caughtPhrase(p, length).filter(n => useMemory[Math.floor(n.at)]) : []
  const fresh =
    p.recall === 100 && !p.layer
      ? []
      : castPhrase(p, length).filter(n => p.layer || !useMemory[Math.floor(n.at)])
  const result: Hit[] = []
  const previous = new Map<number, Hit>()
  for (const hit of [...stored, ...fresh].sort((a, b) => a.at - b.at)) {
    const last = previous.get(hit.note)
    if (last) {
      if (last.at === hit.at) continue
      // A second attack on the same MIDI key must release its predecessor.
      last.length = Math.min(last.length, hit.at - last.at)
    }
    result.push(hit)
    previous.set(hit.note, hit)
  }
  return result
}

const names = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const noteName = (n: number) => names[n % 12]! + (Math.floor(n / 12) - 1)
const yellow = '#dcff43'
const ink = '#082528'
const well = 'background:linear-gradient(#092529,#10373a);box-shadow:inset 0 2px 4px #0009,0 1px #ffff9d'
const grid = 'display:grid;gap:4px;min-width:0'
const rim = 'border:1px solid #051a1e;border-radius:8px'
const row = 'display:flex;align-items:center;justify-content:space-between;gap:4px'
const keycap =
  'border:1px solid #092428;border-radius:6px;padding:3px 4px;box-shadow:inset 0 2px #fff7,0 2px #05181a;color:#092428;font:900 clamp(11px,2.2cqi,13px)/1 system-ui,sans-serif'

function baitLamp({ svg }: Face, i: number, on: boolean, hot: boolean) {
  const color = lures[i]!.color
  const stripes = [
    svg`<path d="M44 9l3 10 4-11m4 0 3 10 5-9M67 11l1 7 4-4" fill="#326050"/>`,
    svg`<path d="M38 16l5-5 5 5 5-5 5 5 5-5 5 5" fill="none" stroke="#993529" stroke-width="3"/>`,
    svg`<g fill="#006b69"><circle cx="42" cy="15" r="3"/><circle cx="53" cy="13" r="4"/><circle cx="65" cy="15" r="3"/></g>`,
    svg`<path d="M42 12l6 9m4-11 7 12m4-11 5 7" stroke="#a84a7b" stroke-width="4"/>`,
  ]
  return svg`<svg viewBox="0 0 108 42" width="100%" aria-hidden="true" style="display:block;max-height:48px">
    <circle cx="9" cy="9" r="7" fill="#01181c" stroke="#527371"/>
    <circle cx="9" cy="9" r="4.6" fill=${hot ? '#fff' : on ? color : '#485453'}
      style=${on ? 'filter:drop-shadow(0 0 3px ' + color + ')' : ''}/>
    <circle cx="8" cy="7" r="1.4" fill="white" opacity=".7"/>
    <g opacity=${on ? 1 : 0.37} transform=${hot ? 'translate(2 -2)' : ''}>
      <g fill="none" stroke="#c8dbcd" stroke-linecap="round" stroke-width="1.5">
        <path d="M29 20v14c0 7-11 7-11-1l3 2m8-2c0 7 10 7 10-1l-3 2M62 25v9c0 7 10 7 10-1l-3 2"/>
        <circle cx="89" cy="19" r="3"/><path d="M92 19q7-5 13-3"/>
      </g>
      <path d="M40 16 19 9l5 9-5 10 21-8M48 10 56 3l10 8" fill=${color} stroke="#09262a"/>
      <path d="M29 18Q52-2 79 12L89 19 79 25Q54 33 29 18Z" fill=${color} stroke="#02191e" stroke-width="1.5"/>
      ${stripes[i]}
      <path d="M36 20Q55 29 83 21L73 26Q53 31 36 20" fill="#fff8d5" opacity=".88"/>
      <path d="M37 14Q52 6 70 11" stroke="white" stroke-opacity=".76" stroke-width="2" fill="none"/>
      <circle cx="77" cy="17" r="5" stroke="#052b29" fill="#fff8d5"/>
      <circle cx="78" cy="17" r="2.8" fill="#05181a"/>
      <circle cx="79" cy="16" r="1" fill="white"/>
    </g>
  </svg>`
}

function aquarium({ html, svg, notes, length, tick, patch: p }: Face) {
  const x = (time: number) => 15 + (506 * time) / length
  const pitches = notes.map(n => n.note)
  const low = Math.min(...pitches, 127)
  const range = Math.max(5, Math.max(...pitches) - low)
  const head = x(Math.max(tick, 0) % length)
  const water = 14 + Math.sin(head / 10) * 1.8
  const fishScale = Math.min(1.15, Math.max(0.45, 25 / Math.max(1, notes.length)))
  return html`<svg role="img" aria-label=${notes.length + ' notes by pitch over ' + length + ' steps'}
    viewBox="0 0 536 104" preserveAspectRatio="none" width="100%" height="104"
    style="display:block;height:clamp(74px,21cqi,121px);background:linear-gradient(#0d414a,#005b61 25%,#073235 86%,#052328);border-radius:7px;box-shadow:0 1px #679596">
    <path d="M0 16Q41 10 76 14T151 14T226 14T301 14T376 14T451 14T536 14V0H0Z" fill="#06292f"/>
    <path d="M0 16Q41 10 76 14T151 14T226 14T301 14T376 14T451 14T536 14" stroke="#67f3d1" fill="none" opacity=".67"/>
    <path d="M53 14h30L37 104H2ZM98 14h8l-45 90H44ZM386 14h64l-83 90h-95Z" fill="#9ff9cc" opacity=".045"/>
    <g stroke="#c8fbbb">
      ${Array.from(
        { length: length + 1 },
        (_, i) =>
          svg`<path d=${'M' + x(i) + ' 4v' + (i % 4 ? 4 : 8) + 'm0 7V95'} stroke-dasharray="2 4" opacity=${i % 4 ? 0.15 : 0.4}/>`,
      )}
      <path d="M0 27H536M0 52H536M0 77H536" opacity=".11" stroke-dasharray="2 3"/>
    </g>
    <path d="M0 93Q23 87 85 98T212 97T341 99T469 98T536 94V104H0Z" fill="#041e22"/>
    ${[13, 31, 79, 455, 503, 522].map(
      (left, i) =>
        svg`<g transform=${'translate(' + left + ' 100) scale(' + (0.45 + (i % 4) * 0.24) + ')'}>
        <path d="M0 0Q-16-10-12-23L-2-9Q-4-29 4-34L3-10Q8-20 16-21L6 0Z" fill="#14615b" stroke="#072f32"/>
        <circle cx="11" cy="-42" r="3.2" fill="none" stroke="#9affe2" opacity=".27"/>
        <circle cx="5" cy="-53" r="1.6" fill="#96ffc7" opacity=".37"/>
      </g>`,
    )}
    ${notes.map(hit => {
      const y = 77 - (49 * (hit.note - low)) / range
      const bait = lures.findIndex((_, i) => p['pitch' + i] === hit.note)
      const color = lures[bait]?.color ?? '#fff7ca'
      const active = tick >= hit.at && tick < hit.at + hit.length
      const size = fishScale * (0.74 + hit.velocity / 360) * (active ? 1.19 : 1)
      return svg`<g fill=${active ? '#fff' : color}>
        <rect x=${x(hit.at)} y=${y - 1.2} width=${(506 * hit.length) / length} height="2.4" opacity=".52" rx="1.2"/>
        <g transform=${'translate(' + x(hit.at) + ' ' + y + ') scale(' + size + ')'}>
          <path d="M-5 0Q2-9 11 0Q2 9-5 0L-11 4V-4Z" stroke="#052d30" stroke-width="1.1"/>
          <circle cx="5.3" cy="-.7" r="1.4" fill="#062d31"/>
          ${active ? svg`<ellipse rx="15" ry="9" fill="none" stroke=${color} stroke-width="1.5"/>` : null}
        </g>
      </g>`
    })}
    <g transform=${'translate(' + head + ' 0)'}>
      <path d="M0 0V95c0 8-8 4-7 0l2 2" stroke="#fff9ca" stroke-width="1.4" fill="none"/>
      <g transform=${'translate(0 ' + water + ')'}>
        <path d="M0-12V9" stroke="#ffc66b" stroke-width="3.2"/>
        <circle r="6" fill="#fff8c6" stroke="#132726"/>
        <path d="M-6 0A6 6 0 0 1 6 0" fill="#ff6846"/>
        <path d="M-12 3h7M5 3h11" stroke="#96eed9" stroke-linecap="round"/>
      </g>
    </g>
  </svg>`
}

function face(state: Face) {
  const { html, svg, patch: p, tick, notes, change, length } = state
  const locked = p.recall === 100 && !p.layer
  const screw = svg`<svg width="13" height="13" viewBox="0 0 14 14" aria-hidden="true">
    <circle cx="7" cy="7" r="6.2" fill="#466165" stroke="#102829"/>
    <circle cx="6.7" cy="6.5" r="5" fill="#cad3be"/>
    <path d="m4 4 6 6m-6 0 6-6" stroke="#133637" stroke-width="1.8"/>
  </svg>`
  const title = (left: string, right: string) => html`<div
    style="${row};color:${ink};padding:2px 1px;letter-spacing:.06em;font:900 clamp(10px,2.1cqi,13px)/1.4 system-ui,sans-serif">
    ${screw}<span>${left}</span>
    <span style="flex:1;height:7px;background:repeating-linear-gradient(-55deg,#223824 0 3px,transparent 3px 6px)"></span>
    <span>${right}</span>${screw}
  </div>`
  const choice = (
    key: string,
    label: string,
    min: number,
    max: number,
    text: (n: number) => string = String,
  ) =>
    choiceMenu(
      html,
      {
        label,
        min,
        choices: Array.from({ length: max - min + 1 }, (_, i) => text(min + i)),
        style: `width:100%;height:30px;min-height:30px;padding:0;cursor:pointer;text-align:center;
        appearance:none;--drop-arrow:0px;border:1px solid #558184;border-bottom:3px solid #446566;border-radius:5px;
        color:#f8ffe6;background:linear-gradient(225deg,#7cc6b0 4px,#193d40 4px);font:bold clamp(13px,2.8cqi,16px) monospace`,
      },
      p[key]!,
      n => change({ [key]: n }),
    )
  const weight = (key: string, label: string, color: string) => html`<label
    style="display:flex;align-items:center;flex-wrap:wrap;justify-content:center;width:100%;min-width:0;gap:0 4px;color:${color};font:bold 12px monospace">
      <input type="range" min="0" max="100" step="1" aria-label=${label} title=${label}
        .value=${String(p[key])} style="width:100%;height:25px;margin:0;flex:1 1 54px;accent-color:${color};cursor:pointer"
        @input=${(e: Event) => change({ [key]: (e.currentTarget as HTMLInputElement).valueAsNumber })}>
      <output style="width:3ch;text-align:center">${p[key]}</output>
    </label>`
  return html`<div style="${grid};border-radius:13px;border:2px solid #a5b540;padding:clamp(6px,1.4cqi,10px);
    background:linear-gradient(145deg,#f6ff71,#ceec38 53%,#a0ca37);
    box-shadow:inset 0 2px 1px #ffffc7,inset 0 -3px #658c31;color:${ink}">
    ${title('BAIT SWITCHES', 'PITCH + WEIGHT')}
    <div style="${grid};grid-template-columns:repeat(auto-fit,minmax(min(100%,max(52px,22%)),1fr))">
      ${lures.map(({ color }, i) => {
        const pitch = p['pitch' + i]!
        const on = !!p['on' + i]
        const hot = on && notes.some(n => n.note === pitch && tick >= n.at && tick < n.at + n.length)
        const label = 'Bait ' + (i + 1)
        const action = (on ? 'Mute ' : 'Enable ') + label + ' · ' + noteName(pitch)
        return html`<div style="${grid};${well};${rim};padding:4px;align-content:start">
          <button type="button" aria-label=${action} title=${action} aria-pressed=${on}
            @click=${() => change({ ['on' + i]: on ? 0 : 1 })}
            style="padding:1px;min-height:36px;color:${color};background:${hot ? '#396362' : '#0a2022'};
              border:1px solid ${on ? color : '#4d6062'};border-radius:5px;
              box-shadow:inset 0 -2px #001217,inset 0 2px #ffffff24">
            ${baitLamp(state, i, on, hot)}
          </button>
          ${choice('pitch' + i, label + ' pitch', 0, 127, noteName)}
          ${weight('weight' + i, label + ' weight', color)}
        </div>`
      })}
    </div>
    ${title('RHYTHM', 'DIVISION + WEIGHT')}
    <div style="${grid};grid-template-columns:repeat(auto-fit,minmax(min(100%,max(70px,30%)),1fr))">
      ${divisions.map(
        (_, i) => html`<div style="${grid};${well};${rim};padding:4px;gap:2px">
        <div style="${grid};grid-template-columns:1fr auto 1fr;color:#b6dbc9;font:bold 14px monospace;gap:2px;align-items:center">
          ${choice('top' + i, 'Rhythm ' + (i + 1) + ' numerator', 1, 8)}
          /
          ${choice('bottom' + i, 'Rhythm ' + (i + 1) + ' denominator', 1, 16)}
        </div>
        ${weight('odds' + i, 'Rhythm ' + (i + 1) + ' weight', '#9efae4')}
      </div>`,
      )}
    </div>
    <div style="${grid};${rim};${well};margin-top:3px;color:#faffdd;padding:6px;gap:7px">
      <div style="${row};flex-wrap:wrap;font:900 clamp(10px,2cqi,12px)/1.2 system-ui,sans-serif">
        <span style="font-style:italic;letter-spacing:.05em;color:${yellow}">MEMORY TANK</span>
        <span style="display:grid;text-align:center;font:bold 11px monospace;color:#a9edd6">
          <span title="Cast number">#${locked ? (p.memorySource ? initial.seed : p.saved_seed) : p.seed}</span>
          <span>${notes.length} hits</span>
        </span>
        ${
          p.recall
            ? html`<span style="line-height:30px;color:#ffbc88">${p.memorySource ? 'Bass figure' : 'Held'} · ${p.memorySource ? anchor.span : p.savedLength} steps</span>`
            : html`<span style="width:clamp(74px,20cqi,107px)">${choice('span', 'Catch length in steps', 0, 24, n => (n ? n + (n === 1 ? ' step' : ' steps') : 'Loop'))}</span>`
        }
      </div>
      ${aquarium(state)}
      <div style="${grid};grid-template-columns:repeat(3,minmax(0,1fr))">
        <button type="button" style="${keycap};background:linear-gradient(#aeffe7,#63d7c4)"
          title=${locked ? '50% new notes' : 'New variation'}
          @click=${() => change({ seed: nextCast(p), recall: locked ? 50 : p.recall! })}>
          ${locked ? 'Blend new' : 'Cast again'}</button>
        <button type="button" style="${keycap};background:linear-gradient(#ffb173,#ff8043)"
          title=${p.recall ? 'Live notes' : 'Hold current take'}
          @click=${() => change(setRecall(p, length, p.recall ? 0 : 100))}>
          ${p.recall ? 'Release' : 'Catch'}</button>
        <button type="button" style="${keycap};background:${p.layer ? yellow : '#d6e5cf'}"
          title="Layer live notes" aria-pressed=${!!p.layer}
          @click=${() => change(p.layer ? { layer: 0 } : { ...setRecall(p, length, 100), layer: 1 })}>
          ${p.layer ? 'Unstack' : 'Stack'}</button>
      </div>
      <label style="${row};font:bold 12px monospace;color:${yellow}">
        ${p.layer ? 'Keep catch' : 'Memory'}
        <input type="range" aria-label="Memory chance" min="0" max="100" step="1"
          style="flex:1;min-width:0;margin:0;height:26px;accent-color:${yellow};cursor:pointer"
          .value=${String(p.recall)}
          @input=${(e: Event) => change(setRecall(p, length, (e.currentTarget as HTMLInputElement).valueAsNumber))}>
        <output style="width:4ch;text-align:right">${p.recall}%</output>
      </label>
      <div style="text-align:center;color:#d8ebe4;font:12px/1.3 system-ui,sans-serif">
        ${
          !notes.length
            ? locked
              ? 'Silent catch'
              : 'No hits'
            : locked
              ? 'Catch locked'
              : p.layer
                ? 'Live + catch'
                : p.recall
                  ? 'Blended'
                  : 'Live'
        }
      </div>
    </div>
  </div>`
}

const anchor = {
  ...initial,
  span: 4,
  pitch0: 38,
  pitch1: 45,
  on2: 0,
  on3: 0,
  pair: 0,
  delay: 0,
  mute: 0,
  odds0: 0,
  odds2: 0,
} satisfies Patch

export const generator: Generator = {
  id: 'catchwater',
  title: 'Catchwater 4000',
  accent: yellow,
  help: 'Switch the lures on or off. Pick pitches and divisions, then slide their weights. Cast again for a variation. Catch a take and lower Memory to let new notes in.',
  dials,
  sound: dials.filter(d => !d.key.startsWith('saved')).map(d => d.key),
  presets: [
    { name: 'Glow minnows', patch: { ...initial } },
    {
      name: 'Deep trawl',
      patch: {
        ...initial,
        pitch0: 33,
        pitch1: 40,
        pitch2: 45,
        pitch3: 48,
        odds0: 13,
        odds1: 50,
        odds2: 35,
        pair: 14,
        intervalA: 12,
        intervalB: 19,
        delay: 0,
        gate: 94,
        velocity: 116,
        vary: -18,
        seed: 832,
      },
    },
    {
      name: 'Skitter shrimp',
      patch: {
        ...initial,
        pitch0: 69,
        pitch1: 72,
        pitch2: 76,
        pitch3: 83,
        bottom1: 12,
        odds0: 85,
        odds1: 26,
        odds2: 4,
        scale: 75,
        pair: 17,
        intervalA: -5,
        intervalB: 7,
        gate: 36,
        randomGate: 1,
        delay: 42,
        randomDelay: 0,
        dry: 1,
        velocity: 61,
        vary: 59,
        mute: 19,
        seed: 147,
      },
    },
    {
      name: 'Two tides',
      patch: {
        ...initial,
        memorySource: 1,
        recall: 100,
        layer: 1,
        pitch0: 62,
        pitch1: 65,
        pitch2: 69,
        pitch3: 72,
        pair: 24,
        bottom0: 12,
        delay: 17,
        mute: 23,
        randomGate: 1,
        velocity: 72,
        seed: 331,
      },
    },
  ],
  generate,
  keys: (p, length, keys) => {
    const live = { ...p }
    // Held notes use the four lure weights. Releasing a key removes its
    // candidate without changing the player's stored pitches or take.
    for (let i = 0; i < lures.length; i++) {
      if (i < keys.length) live['pitch' + i] = keys[i]!
      else live['on' + i] = 0
    }
    return generate(live, length)
  },
  face,
}

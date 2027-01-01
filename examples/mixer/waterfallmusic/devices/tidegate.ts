import type { Device, Patch, Score } from '@waterfallmusic/sdk/devices/types'

const modes = ['Join', 'Keep', 'Short']
const units = [0.25, 0.5, 2 / 3, 1, 4 / 3, 2, 4]

function scatter(seed: number, slot: number) {
  let x = Math.imul(seed + 1, 0x7feb352d) ^ Math.imul(slot + 3, 0x846ca68b)
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad)
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97)
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296
}
function spans(p: Patch, s: Score) {
  const source = s.notes.slice(0, 512)
  const order = source.map((_, i) => i).sort((a, b) => source[a]!.at - source[b]!.at)
  const onsets: number[] = []
  const group: number[] = []
  let shortest = Infinity
  // Several keys struck together share a boundary. Only distinct attacks count.
  for (const i of order) {
    const at = source[i]!.at
    const last = onsets.at(-1)
    if (last === undefined || at - last > 1e-8) {
      if (last !== undefined) shortest = Math.min(shortest, at - last)
      onsets.push(at)
    }
    group[i] = onsets.length - 1
  }
  const unit = units[Math.round(p.unit ?? 3)] ?? 1
  const offset = (unit * (p.offset ?? 0)) / 100
  const variation = (p.variation ?? 0) / 100
  const mode = Math.round(p.shape ?? 0)
  let limited = 0
  const notes = source.map((h, i) => {
    const index = group[i]!
    const room = (s.until ?? s.length) - h.at
    const next = onsets[index + 1]
    let span = h.length
    if (onsets.length > 1) {
      if (mode === 0) span = next === undefined ? (p.finish ? s.length - h.at : h.length) : next - h.at
      else if (mode === 2) span = shortest * 0.5
    }
    const draw = scatter(p.seed ?? 1, p.link ? index : i)
    const wanted = span + offset - variation * unit * draw
    // Preserve an existing grace note even when it is shorter than our safety floor.
    const floor = Math.min(h.length, 1 / 96, span)
    const length = Math.min(room, Math.max(floor, wanted))
    if (Math.abs(length - wanted) > 1e-9) limited++
    return { ...h, length }
  })
  return { notes, limited, shortest, onsets, unit }
}
export const device: Device = {
  id: 'tidegate',
  title: 'Tide Gate',
  kind: 'transform',
  surface: '#083445',
  accent: '#6be8de',
  help: 'Join holds each chord to the next attack. Keep uses recorded lengths. Short halves the tightest gap. Offset moves releases together and Variation scatters them.',
  dials: [
    { key: 'shape', label: 'Articulation', choices: modes, min: 0, max: 2, step: 1, value: 0 },
    {
      key: 'finish',
      label: 'Last join',
      choices: ['Original', 'Loop end'],
      min: 0,
      max: 1,
      step: 1,
      value: 1,
    },
    {
      key: 'unit',
      label: 'Offset grid',
      choices: ['1/64', '1/32', '1/16 triplet', '1/16', '1/8 triplet', '1/8', '1/4'],
      min: 0,
      max: 6,
      step: 1,
      value: 3,
    },
    { key: 'offset', label: 'Offset', min: -100, max: 100, step: 1, value: 0, unit: '% grid' },
    { key: 'variation', label: 'Variation', min: -100, max: 100, step: 1, value: 0, unit: '% grid' },
    { key: 'link', label: 'Variation per', choices: ['Note', 'Chord'], min: 0, max: 1, step: 1, value: 1 },
    { key: 'seed', label: 'Draw', min: 1, max: 999, step: 1, value: 73 },
  ].map(d => (['shape', 'offset', 'variation'].includes(d.key) ? { ...d, advanced: true } : d)),
  presets: [
    {
      name: 'Full tide',
      patch: { shape: 0, finish: 1, unit: 3, offset: 0, variation: 0, link: 1, seed: 73 },
    },
    {
      name: 'Skipping stones',
      patch: { shape: 2, finish: 0, unit: 1, offset: 0, variation: 26, link: 0, seed: 18 },
    },
    {
      name: 'Soft overlap',
      patch: { shape: 1, finish: 0, unit: 2, offset: 11, variation: -30, link: 1, seed: 82 },
    },
    {
      name: 'Breath marks',
      patch: { shape: 0, finish: 0, unit: 1, offset: -20, variation: 21, link: 1, seed: 9 },
    },
  ],
  process(p, s) {
    return { notes: spans(p, s).notes }
  },
  face(s) {
    const { html, svg, change, tick, patch: p } = s
    const { notes, limited, shortest, onsets, unit } = spans(p, s)
    const visible = notes.slice(0, 72)
    const pitch = [...new Set(visible.map(n => n.note))].sort((a, b) => b - a)
    const lane = 100 / Math.max(pitch.length, 1)
    const x = (value: number) => 9 + (382 * value) / s.length
    const report = Number.isFinite(shortest)
      ? `Min gap ${Number(shortest.toFixed(3))} steps`
      : !notes.length
        ? 'No incoming notes'
        : 'One attack · no gap'
    const live = tick >= 0 && tick < s.length
    const controls = ['offset', 'variation'].map((key, i) => {
      const value = p[key]!
      const label = i ? 'Variation' : 'Offset'
      const left = i ? 'Longer' : 'Shorter'
      const right = i ? 'Shorter' : 'Longer'
      const meaning = value === 0 ? 'Neutral' : value < 0 ? left : right
      return html`<label class="tg-tiller" style=${'--from:' + Math.min(50, 50 + value / 2) + '%;--to:' + Math.max(50, 50 + value / 2) + '%'}>
        <span>${label}</span><output>${value > 0 ? '+' : ''}${value}% grid</output>
        <input type="range" min="-100" max="100" step="1" .value=${String(value)}
         aria-label=${'Tide Gate ' + label} aria-valuetext=${meaning + ', ' + Math.abs(value) + ' percent of grid'}
         @input=${(e: Event) => change({ [key]: (e.currentTarget as HTMLInputElement).valueAsNumber })}>
        <small>${left}</small><small>${right}</small>
      </label>`
    })
    return html`<section class="tidegate-basin" aria-label="Tide Gate length editor">
   <style>
    .tidegate-basin{
      container-type:inline-size;min-width:0;padding:clamp(9px,1.65cqi,18px);position:relative;
      background:repeating-linear-gradient(0deg,#87d9e620 0 1px,transparent 1px 4px),
         linear-gradient(111deg,#14556a,#0e3c55 36%,#0b3249 52%,#104657 71%,#236577);
      border-radius:5px 28px 5px 28px;border:1px solid #071e30;
      box-shadow:inset 0 2px 1px #b4ebf099,inset 0 -4px 4px #061f30,0 2px 6px #041727;
      color:#e0fcf9;font:600 12px/1.35 system-ui,sans-serif
    }
    .tidegate-basin .tg-rim{
      display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:5px 10px;
      font:600 12px/1.4 ui-monospace,monospace;color:#ebfffd;
    }
    .tidegate-basin .tg-lens{
      border:2px solid #102534;background:#062837;
      border-radius:5px 18px 4px 4px;overflow:hidden;min-width:0;
      box-shadow:0 1px #adf5f290,inset 0 1px 6px #00121d
    }
    .tidegate-basin .tg-lens .tg-rim{padding:7px 11px}
    .tidegate-basin .tg-rim strong{color:#88fff0;font-size:12px}
    .tidegate-basin .tg-view{
      display:block;width:100%;height:clamp(147px,25cqi,228px);
      background:repeating-linear-gradient(0deg,#7cefe509 0 1px,transparent 1px 4px),
        linear-gradient(160deg,#061732bc,#05505ca1 51%,#081934ab),var(--cascade) center 46%/cover;
      box-shadow:inset 0 2px 11px 1px #0018208a
    }
    .tidegate-basin .tg-graphic{display:grid;grid-template-columns:minmax(0,1fr) 124px;gap:9px}
    .tidegate-basin .tg-modes{display:grid;grid-template-rows:repeat(3,minmax(0,1fr));gap:5px}
    .tidegate-basin button.tg-mode{
      display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;min-height:48px;
      min-width:0;padding:6px 2px;cursor:pointer;touch-action:manipulation;
      background:linear-gradient(#37687b,#164156 45%,#0f3045 48%,#0c2d38);
      color:#dcf6ff;border:1px solid #052337;border-radius:8px;
      box-shadow:0 2px 4px #03102299,inset 0 1px 1px #c8f4ff77,inset 0 -4px #072537;
      font:700 13px/1.3 system-ui,sans-serif;
    }
    .tidegate-basin button.tg-mode svg{color:#7de5dc}
    .tidegate-basin button.tg-mode[aria-pressed=true]{
      background:linear-gradient(#abfff0,#5ee9d0 46%,#37cfbc 49%,#79f4e2);
      color:#032e3a;border-color:#7af8ea;
      box-shadow:inset 0 2px 4px #06504f96,0 0 10px 1px #42f4db66
    }
    .tidegate-basin button.tg-mode[aria-pressed=true] svg{color:#09323d}
    .tidegate-basin button.tg-mode:hover{border-color:#fff}
    .tidegate-basin :is(button,input):focus-visible{outline:2px solid white;outline-offset:2px}
    .tidegate-basin .tg-rim button.tg-mode{
      min-height:40px;padding-inline:14px;border-radius:18px;color:#ffd9b1;
      background:linear-gradient(#4c5562,#143749);font-size:12px
    }
    .tidegate-basin .tg-rim small{
      display:inline-flex;align-items:center;gap:5px;color:#ffc099;font:600 11px/1.3 ui-monospace,monospace
    }
    .tidegate-basin .tg-rim small::before{
      content:'';display:block;border:5px solid transparent;border-bottom:7px solid currentColor;transform:translateY(-2px)
    }
    .tidegate-basin .tg-rim small+small{color:#cefffa}
    .tidegate-basin .tg-rim small+small::before{width:3px;height:12px;border:0;background:currentColor;transform:none}
    .tidegate-basin .tg-controls{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0 6px}
    .tidegate-basin .tg-tiller{
      --indicator:#6ff3dd;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));
      align-items:center;min-width:0;padding:8px 11px;border-radius:6px;
      background:linear-gradient(165deg,#093240,#042838);box-shadow:inset 0 1px 5px #001724,0 1px #a6edf473
    }
    .tidegate-basin .tg-tiller:last-child{--indicator:#ffac83}
    .tidegate-basin .tg-tiller output{
      text-align:right;font:bold 13px/1.25 ui-monospace,monospace;color:var(--indicator)
    }
    .tidegate-basin .tg-tiller small{font:600 11px/1.3 system-ui;color:#b6deea}
    .tidegate-basin .tg-tiller small:last-child{text-align:right}
    .tidegate-basin .tg-tiller input {
      grid-column:1/-1;appearance:none;min-width:0;width:100%;height:39px;cursor:ew-resize;margin:0;padding:0;
      background:linear-gradient(90deg,#05151d var(--from),var(--indicator) var(--from) var(--to),#05151d var(--to)) center/100% 7px no-repeat,
        linear-gradient(#f9fff7,#f9fff7) center/2px 30px no-repeat,
        repeating-linear-gradient(90deg,#6994a266 0 1px,transparent 1px 5%) center/100% 19px no-repeat;
    }
    .tidegate-basin .tg-tiller input::-webkit-slider-thumb {
      appearance:none;width:23px;height:31px;border-radius:9px;
      background:linear-gradient(90deg,transparent 42%,#082131 43% 56%,transparent 57%),
        linear-gradient(#f7ffff,var(--indicator) 20%,var(--indicator) 45%,#fff9 48%,var(--indicator) 58%,#426987);
      box-shadow:inset 0 1px #fff,0 2px 3px #010b1e; border:1px solid #113a4d;
    }
    .tidegate-basin .tg-tiller input::-moz-range-thumb {width:23px;height:31px;background:var(--indicator)}
    @container (width < 600px){
      .tidegate-basin .tg-graphic{grid-template-columns:minmax(0,1fr)}
      .tidegate-basin .tg-modes{grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:auto}
    }
    @container (width < 456px){
      .tidegate-basin .tg-controls{grid-template-columns:minmax(0,1fr)}
      .tidegate-basin .tg-rim{font-size:11px}
      .tidegate-basin .tg-rim button.tg-mode{min-height:44px}
    }
   </style>
   <div class="tg-graphic">
   <div class="tg-lens">
   <div class="tg-rim"><strong>${report}</strong><span>${limited ? `${limited} limited` : `${onsets.length} attacks`}</span></div>
   <svg class="tg-view" role="img" aria-label=${`${report}. Showing ${visible.length} of ${notes.length} notes. Coral marks the original release.`} viewBox="0 0 400 126" preserveAspectRatio="none">
    ${Array.from({ length: Math.floor(s.length / unit) + 1 }, (_, i) => svg`<path d=${`M${x(unit * i)} 8v110`} stroke="#bceeff" stroke-dasharray="2 4" opacity=".46"/>`)}
    ${onsets.slice(0, 72).map(t => svg`<path d=${`M${x(t)} 9v108`} stroke="#b6f7f5" stroke-opacity=".6"/><circle cx=${x(t)} cy="6" r="2" fill="#81ddd0"/>`)}
    ${visible.map((n, i) => {
      const src = s.notes[i]!
      const py = 13 + (pitch.indexOf(n.note) + 0.5) * lane
      const left = x(n.at),
        right = x(n.at + n.length),
        old = x(n.at + src.length)
      const active = live && n.at <= tick && tick < n.at + n.length
      const r = Math.max(1, Math.min(7, lane * 0.32))
      const width = Math.max(0.5, right - left)
      return svg`<g>
       <rect x=${left} y=${py - r} width=${width} height=${2 * r} rx=${r * 0.36}
         fill=${active ? '#eafff9' : '#53e8ce'} stroke="#012835" stroke-width=".85"/>
       <rect x=${left} y=${py + 0.1 * r} width=${width} height=${0.86 * r} rx=${r * 0.34}
         fill=${active ? '#9bfdff' : '#148f92'} opacity=".76"/>
       <path d=${`M${left} ${py - r + 0.52}H${right}`} stroke="#dcfff8" stroke-opacity=".84"/>
       <path d=${`M${right} ${py - r - 0.7}v${2 * r + 1.4}`} stroke="#002231" stroke-width="3"/>
       <path d=${`M${right} ${py - r - 0.5}v${2 * r + 1}`} stroke="#cefffa" stroke-width="1.7"/>
       <path d=${`M${left} ${py}H${old}`} stroke="#712e0a" stroke-width="1.8" stroke-dasharray="2 2" opacity=".55"/>
       <path d=${`M${left} ${py}H${old}`} stroke="#ffcd9c" stroke-dasharray="2 2"/>
       <path d=${`M${old} ${py - r - 5}l3.2 4.5h-6.4z`} stroke="#472007" stroke-width=".65" fill="#ffac83"/>
      </g>`
    })}
    ${live ? svg`<path d=${`M${x(tick)} 0v126`} stroke="white" stroke-width="1.4"/>` : ''}
   </svg>
   <div class="tg-rim"><small>Original release</small><small>New release</small></div>
   </div>
   <div class="tg-modes" role="group" aria-label="Gate shape">${modes.map(
     (
       m,
       i,
     ) => html`<button type="button" class="tg-mode" aria-pressed=${String(p.shape === i)} @click=${() => change({ shape: i })}>
    <svg aria-hidden="true" width="30" height="12" viewBox="0 0 30 12"><path fill="none" stroke="currentColor" stroke-width="2" d=${['M1 11V2h12v9h2V2h14v9', 'M1 11V2h8v9h6V2h11v9h4', 'M1 11V2h4v9h10V2h4v9h11'][i]}/></svg>${m}</button>`,
   )}</div>
   </div>
   <div class="tg-controls">${controls}</div>
   <div class="tg-rim"><span>${visible.length} of ${notes.length} gates</span>
   <button type="button" class="tg-mode" title="Choose another variation" @click=${() => change({ seed: 1 + (p.seed! % 999), variation: p.variation || 15 })}>${p.variation ? 'Redraw' : 'Vary 15%'}</button></div>
  </section>`
  },
}

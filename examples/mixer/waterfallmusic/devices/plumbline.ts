import type { Device, Patch, Score } from '@waterfallmusic/sdk/devices/types'

const grids = [1, 4, 2, 1, 0.5, 0.25]
const labels = ['Score step', '1/4', '1/8', '1/16', '1/32', '1/64']
function fit(p: Patch, s: Score) {
  const grid = Math.round(p.grid ?? 0)
  const spacing = (grids[grid] ?? 1) * (p.triplets ? 2 / 3 : 1)
  const amount = (p.amount ?? 65) / 100
  const bothOff = !p.start && !p.end
  const until = s.until ?? s.length
  const align = (value: number, limit: number) => {
    const quotient = value / spacing
    // Resolve halfway toward the earlier line. The right boundary is a valid release.
    const low = Math.floor(quotient) * spacing
    const high = Math.min(limit, low + spacing)
    const target = value - low <= high - value + 1e-10 ? low : high
    return amount === 1 ? target : value + (target - value) * amount
  }
  let kept = 0
  let moved = 0
  const entries = s.notes.slice(0, 512).map(src => {
    const original = { ...src }
    if (amount === 0 || bothOff) return { src, result: original, guarded: false }
    const at = p.start ? align(src.at, s.length) : src.at
    const length = p.end ? align(src.at + src.length, until) - at : src.length
    // A correction must not erase a tap or truncate a held note near the edge.
    if (length <= 1e-10 || at >= s.length || at + length > until + 1e-10) {
      kept++
      return { src, result: original, guarded: true }
    }
    if (Math.abs(src.at - at) > 1e-10 || Math.abs(src.length - length) > 1e-10) moved++
    const result = { ...src, at, length: Math.min(length, until - at) }
    return { src, result, guarded: false }
  })
  return { entries, kept, moved, spacing }
}

export const device: Device = {
  id: 'plumbline',
  title: 'Plumb Line',
  kind: 'transform',
  surface: '#302c25',
  accent: '#ffcb73',
  help: 'Pull attacks, releases or both toward the nearest line. The earlier line wins a tie. Notes that would disappear or cross the loop keep their original timing.',
  dials: [
    { key: 'grid', label: 'Grid', choices: labels, min: 0, max: 5, step: 1, value: 0 },
    {
      key: 'triplets',
      label: 'Division',
      choices: ['Straight', 'Triplets'],
      min: 0,
      max: 1,
      step: 1,
      value: 0,
    },
    { key: 'start', label: 'Attack', choices: ['Free', 'Align'], min: 0, max: 1, step: 1, value: 1 },
    { key: 'end', label: 'Release', choices: ['Free', 'Align'], min: 0, max: 1, step: 1, value: 0 },
    { key: 'amount', label: 'Pull', min: 0, max: 100, step: 1, value: 65, unit: '%' },
  ].map(d => ({ ...d, advanced: true })),
  presets: [
    { name: 'Light touch', patch: { grid: 0, triplets: 0, start: 1, end: 0, amount: 65 } },
    { name: 'Loose ends', patch: { grid: 2, triplets: 1, start: 0, end: 1, amount: 46 } },
    { name: 'Pin square', patch: { grid: 4, triplets: 0, start: 1, end: 1, amount: 100 } },
    { name: 'Third rail', patch: { grid: 3, triplets: 1, start: 1, end: 1, amount: 88 } },
  ],
  process(p, s) {
    return { notes: fit(p, s).entries.map(e => e.result) }
  },
  face(state) {
    const { html, svg, tick, change, length, patch: p } = state
    const { entries, kept, moved, spacing } = fit(p, state)
    const x = (at: number) => 10 + (at * 400) / length
    // The right edge is a valid release even for a partial final division.
    const marks = Math.ceil(length / spacing - 1e-9) + 1
    const pull = (e: Event) => change({ amount: (e.currentTarget as HTMLInputElement).valueAsNumber })
    const cursor = tick >= 0 && tick < length ? (x(tick) * 100) / 420 : -1
    const visible = entries.slice(0, 80)
    const pitches = [...new Set(visible.map(e => e.src.note))].sort((a, b) => b - a)
    const step = Math.min(18, 92 / Math.max(1, pitches.length))
    const caption = kept
      ? `${kept} kept for length`
      : entries.length
        ? `${moved} of ${entries.length} moved`
        : 'No incoming notes'
    return html`<div class="plumbline-jig">
   <style>
    .plumbline-jig{
      --gold:#ffcb73;--sky:#9af0ff;
      container-type:inline-size;min-width:0;color:#28251d;font:650 12px/1.3 system-ui;
      border-radius:7px;padding:clamp(8px,1.6cqi,18px);border:1px solid #342b1e;
      background:repeating-linear-gradient(0deg,#432e0912 0 1px,transparent 1px 3px),
          linear-gradient(123deg,#eee4c5,#b4a27d 28%,#e0d3b2 70%,#bfb291);
      box-shadow:inset 0 1px 1px #fffff1,inset 0 -4px #766646,0 2px 3px #080a10
    }
    .plumbline-jig .pl-cap{
      display:flex;align-items:center;justify-content:space-between;gap:5px 12px;flex-wrap:wrap;font:600 12px/1.3 ui-monospace,monospace;
      padding:7px 10px 5px;color:#fff3d2
    }
    .plumbline-jig .pl-cap strong{color:var(--gold)}
    .plumbline-jig .pl-grid{
      display:grid;grid-template-columns:1.55fr repeat(5,minmax(0,1fr));gap:4px;
    }
    .plumbline-jig button.pl-div,.plumbline-jig button.pl-lock{
      cursor:pointer;touch-action:manipulation;min-width:0;padding:5px 2px;
      color:#262b2b;background:linear-gradient(#fffae6,#d7d4bc 66%,#c3baa1);
      box-shadow:inset 0 1px #fff,inset 0 -3px #a99d7f,0 2px 3px #110b0580;
      border:1px solid #675b48;border-radius:5px;font:700 12px/1.2 system-ui
    }
    .plumbline-jig button.pl-div{min-height:38px}
    .plumbline-jig button.pl-div[aria-pressed=true]{
      background:linear-gradient(#331f19,#6b3527);color:#fff3cd;
      box-shadow:inset 0 2px 4px #28180f,0 1px #fff8db66
    }
    .plumbline-jig button.pl-lock{display:flex;justify-content:center;align-items:center;gap:7px;min-height:44px}
    .plumbline-jig button.pl-lock[aria-pressed=true]{
      color:#ffebbb;background:linear-gradient(#635640,#342e29);
      box-shadow:inset 0 1px 2px #1d1308,0 1px #fffbdf
    }
    .plumbline-jig button.pl-lock[aria-pressed=true] svg{color:#ffcb73;filter:drop-shadow(0 0 3px #ffb341aa)}
    .plumbline-jig .pl-reading{
      margin:10px 0 6px;border-radius:6px;overflow:hidden;background:#211f1d;
      border:2px solid #433d30;box-shadow:inset 0 2px 3px #0a0b0f,0 1px 1px #fffae4
    }
    .plumbline-jig .pl-lens{
      position:relative;background:linear-gradient(90deg,#0d2234e0,#12283597 69%,#2527269c),
        var(--cascade) center 48%/cover;
      box-shadow:inset 0 1px 12px #010b11;overflow:hidden;
    }
    .plumbline-jig .pl-board{
      display:block;width:100%;height:clamp(150px,28cqi,224px);
      filter:drop-shadow(0 1px 2px #041519)
    }
    .plumbline-jig .pl-bob{
      position:absolute;top:0;bottom:10px;width:2px;background:#fffada;
      box-shadow:0 1px 2px #1b130e;pointer-events:none
    }
    .plumbline-jig .pl-bob::before{
      content:'';position:absolute;left:-3px;top:0;width:8px;height:7px;
      background:linear-gradient(#ffe6a2,#995f2b);border-radius:0 0 3px 3px
    }
    .plumbline-jig .pl-bob::after{
      content:'';position:absolute;left:-6px;bottom:-8px;width:14px;height:17px;
      background:linear-gradient(90deg,#744419,#faab49 24%,#fff1b1 41%,#c57f2a 68%,#672f11);
      clip-path:polygon(35% 0,65% 0,100% 37%,50% 100%,0 37%)
    }
    .plumbline-jig .pl-old{color:var(--sky)}
    .plumbline-jig .pl-new{color:var(--gold);margin-right:auto}
    .plumbline-jig .pl-old::before,.plumbline-jig .pl-new::before{
      content:'';display:inline-block;height:3px;width:12px;vertical-align:middle;
      background:currentColor;margin-right:5px;border-radius:1px
    }
    .plumbline-jig .pl-scale{display:flex;gap:10px;align-items:center;padding:3px 0 6px;text-transform:uppercase;white-space:nowrap}
    .plumbline-jig .pl-scale output{
      min-width:6ch;display:block;text-align:center;padding:5px 4px;color:#ffda91;
      border-radius:4px;font:bold 14px/1.2 monospace;background:#30231c;box-shadow:inset 0 2px 3px #231707,0 1px #fffe
    }
    .plumbline-jig .pl-scale input{
      flex:1 1 0%;width:auto;min-width:0;height:42px;margin:0;cursor:ew-resize;appearance:none;
      background:linear-gradient(90deg,#914526 var(--apply),#3e311f var(--apply)) center/100% 6px no-repeat,
        repeating-linear-gradient(90deg,#443422 0 1px,transparent 1px 10%) center/100% 30px no-repeat,
        repeating-linear-gradient(90deg,#604d35 0 1px,transparent 1px 2%) center/100% 16px no-repeat
    }
    .plumbline-jig .pl-scale input::-webkit-slider-thumb{
      appearance:none;width:23px;height:32px;background:linear-gradient(90deg,#92371a,#ed7444 30%,#74220b 45%,#ffd996 47% 53%,#9e3218 54%,#ac3211);
      border:1px solid #612614;border-radius:4px;box-shadow:0 2px 4px #36220c88,inset 0 1px 2px #ffd6af
    }
    .plumbline-jig .pl-scale input::-moz-range-thumb{width:22px;height:30px;background:#c55520}
    .plumbline-jig .pl-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
    .plumbline-jig :is(button,input):focus-visible{outline:2px solid #781d09;outline-offset:1px}
    .plumbline-jig button:hover{border-color:white}
    @container (width < 430px){
      .plumbline-jig .pl-grid{grid-template-columns:repeat(3,minmax(0,1fr))}
      .plumbline-jig button.pl-lock{flex-direction:column;gap:3px}
    }
   </style>
   <div class="pl-grid" role="group" aria-label="Alignment grid">
     ${labels.map(
       (name, i) => html`<button type="button" class="pl-div" aria-pressed=${String(p.grid === i)}
       @click=${() => change({ grid: i })}>${name}</button>`,
     )}
   </div>
   <div class="pl-reading">
   <div class="pl-cap"><strong>${labels[Math.round(p.grid ?? 0)]}${p.triplets ? ' T' : ''}</strong><span>${caption}</span></div>
   <div class="pl-lens">
   <svg viewBox="0 0 420 132" class="pl-board" preserveAspectRatio="none" role="img" aria-label=${`Timing correction, ${caption}. Showing ${visible.length} notes.`}>
    ${Array.from({ length: marks }, (_, i) => {
      const position = x(Math.min(length, i * spacing))
      const accented = i % 4 === 0 || i === marks - 1
      return svg`<path d=${`M${position} 8v116`} stroke=${accented ? '#bdced4' : '#839faa'} stroke-opacity=${accented ? '.65' : '.43'} stroke-width=".8"/>
        <path d=${`M${position} 4v${accented ? 10 : 5}M${position} 128v-${accented ? 9 : 5}`} stroke="#f1c56c"/>`
    })}
    ${visible.map(({ src, result, guarded }) => {
      const py = 66 + (pitches.indexOf(src.note) - (pitches.length - 1) / 2) * step
      const ink = guarded ? '#f49482' : '#f1c56c'
      const before = x(src.at),
        after = x(result.at),
        oldEnd = x(src.at + src.length),
        newEnd = x(result.at + result.length)
      return svg`<path d=${`M${before} ${py - 4}H${oldEnd}`} stroke="#9af0ff" stroke-width="2.4"/>
      <path d=${`M${before} ${py - 4}L${after} ${py + 3}M${oldEnd} ${py - 4}L${newEnd} ${py + 3}`} stroke=${ink} opacity=".8"/>
      <path d=${`M${after} ${py + 3}H${newEnd}`} stroke=${ink} stroke-width="4" stroke-linecap="round"/>
      <circle cx=${after} cy=${py + 3} r="2.7" fill=${ink}/>`
    })}
   </svg>
   ${cursor >= 0 ? html`<i class="pl-bob" style=${`left:calc(${cursor}% - 1px)`} aria-hidden="true"></i>` : null}
   </div>
   <div class="pl-cap"><span class="pl-old">Input</span><span class="pl-new">Result</span>
    ${kept ? html`<span style="color:#ffab98">Short or overrun</span>` : null}
    ${visible.length < entries.length ? html`<span>First ${visible.length} shown</span>` : null}
   </div>
   </div>
   <label class="pl-scale">Pull
     <input type="range" min="0" max="100" step="1" aria-label="Plumb Line pull" .value=${String(p.amount)}
       style=${`--apply:${p.amount}%`} @input=${pull}>
     <output>${p.amount}%</output>
   </label>
   <div class="pl-actions">${['start', 'end', 'triplets'].map(
     (
       key,
       i,
     ) => html`<button type="button" class="pl-lock" aria-pressed=${String(!!p[key])} @click=${() => change({ [key]: p[key] ? 0 : 1 })}>
    <svg width="21" height="15" viewBox="0 0 21 15" aria-hidden="true">
     <path d=${['M2 1v13M3 7h16M5 4v6', 'M19 1v13M2 7h16M16 4v6', 'M3 4v8m7-8v8m7-8v8M3 2h14'][i]} stroke="currentColor" stroke-width="2" fill="none"/>
    </svg>${['Attack', 'Release', 'Triplets'][i]}</button>`,
   )}</div>
  </div>`
  },
}

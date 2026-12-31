import type { Device, Patch, Score } from '@waterfallmusic/sdk/devices/types'

const fields = ['at', 'note', 'length', 'velocity'] as const
const names = ['Position', 'Pitch', 'Length', 'Velocity']
const sizes = [0, 0.25, 0.5, 2 / 3, 1, 2, 4]
const wrap = (n: number, count: number) => ((n % count) + count) % count

function pack(p: Patch, score: Score) {
  const notes = score.notes.slice(0, 512)
  const count = notes.length
  const field = fields[Math.round(p.field ?? 3)] ?? 'velocity'
  const size = field === 'at' ? (sizes[Math.round(p.grid ?? 0)] ?? 0) : 0
  const slots = size ? Math.ceil(score.length / size - 1e-10) : count
  const limit = Math.max(0, slots - 1)
  const turn = Math.min(limit, Math.max(-limit, Math.round(p.turn ?? 1)))
  // Stable input indices keep simultaneous notes distinct. Move the selected value only.
  const indices = notes.map((_, i) => i)
  if (p.shuffle) {
    let x = Math.imul(Math.round(p.seed ?? 1), 0x9e3779b1) || 1
    for (let i = count - 1; i > 0; i--) {
      x = (Math.imul(x, 1664525) + 1013904223) >>> 0
      const k = Math.floor((x / 4294967296) * (i + 1))
      const tmp = indices[i]!
      indices[i] = indices[k]!
      indices[k] = tmp
    }
  }
  if (p.mirror) indices.reverse()
  const order = indices.map((_, i) => indices[size ? i : wrap(i - turn, count)]!)
  const moved = notes.map((hit, i) => {
    let value = notes[order[i]!]![field]
    if (size && turn !== 0) {
      const cell = Math.floor(value / size + 1e-10)
      const tail = Math.max(0, value - cell * size)
      value = wrap(cell + turn, slots) * size + tail
    }
    return { ...hit, [field]: value }
  })
  // Reject the whole permutation if any moved length would no longer fit.
  // Shortening just one note would lose one of the values being traded.
  const until = score.until ?? score.length
  const blocked = moved.some(h => h.at < 0 || h.at >= score.length || h.at + h.length > until + 1e-9)
  const result = blocked ? notes.map(h => ({ ...h })) : moved
  return {
    notes: result,
    order: blocked ? notes.map((_, i) => i) : order,
    field,
    turn,
    limit,
    slots,
    blocked,
    size,
  }
}

export const device: Device = {
  id: 'rucksack',
  title: 'Rucksack',
  kind: 'transform',
  surface: '#2b3223',
  accent: '#dded78',
  help: 'Trade one property between notes. Deal again reshuffles, then Mirror reverses and Turn rotates. Position can count empty grid cells. If a note would cross the end, the whole trade stays put.',
  dials: [
    { key: 'field', label: 'Trade', choices: names, min: 0, max: 3, step: 1, value: 3 },
    { key: 'shuffle', label: 'Deal', choices: ['Original', 'Shuffled'], min: 0, max: 1, step: 1, value: 0 },
    { key: 'seed', label: 'Draw', min: 1, max: 999, step: 1, value: 19 },
    { key: 'mirror', label: 'Mirror', choices: ['Off', 'On'], min: 0, max: 1, step: 1, value: 0 },
    { key: 'turn', label: 'Turn', min: -511, max: 511, step: 1, value: 1, unit: ' places' },
    {
      key: 'grid',
      label: 'Position grid',
      choices: ['Notes only', '1/64', '1/32', '1/16 triplet', '1/16', '1/8', '1/4'],
      min: 0,
      max: 6,
      step: 1,
      value: 0,
    },
  ].map(d => (['field', 'turn'].includes(d.key) ? { ...d, advanced: true } : d)),
  presets: [
    { name: 'Pocket shift', patch: { field: 3, shuffle: 0, seed: 19, mirror: 0, turn: 1, grid: 0 } },
    { name: 'Inside out', patch: { field: 1, shuffle: 0, seed: 35, mirror: 1, turn: 0, grid: 0 } },
    { name: 'Draw lots', patch: { field: 2, shuffle: 1, seed: 87, mirror: 0, turn: 0, grid: 0 } },
    { name: 'Empty seats', patch: { field: 0, shuffle: 0, seed: 5, mirror: 0, turn: 1, grid: 4 } },
  ],
  process(p, score) {
    return { notes: pack(p, score).notes }
  },
  face(state) {
    const { html, svg, patch: p, tick, change } = state
    const { notes, order, field, turn, limit, slots, blocked, size } = pack(p, state)
    const swatches = ['#cbef76', '#f5ae7c', '#79d8c1', '#aebeff', '#ef96ab']
    const shown = Math.min(notes.length, 18)
    const x = (i: number) => ((i + 0.5) * 400) / Math.max(1, shown)
    const ink = (i: number) => swatches[i % 5]!
    const fmt = (n: number) => Number(n.toFixed(2)).toString()
    // Short patterns and repeated values often give identical permutations.
    // Try a bounded number of new draws before accepting an unchanged deal.
    const deal = () => {
      let seed = Math.round(p.seed ?? 1)
      for (let attempt = 0; attempt < 24; attempt++) {
        seed = 1 + (seed % 999)
        const draw = pack({ ...p, shuffle: 1, seed }, state)
        if (!draw.blocked && draw.notes.some((n, i) => n[field] !== notes[i]![field])) break
      }
      change({ shuffle: 1, seed })
    }
    const caption = blocked
      ? 'Trade held · end overrun'
      : !notes.length
        ? 'No incoming notes'
        : `${slots} ${size ? 'cells' : 'notes'} · ${notes.filter((n, i) => n[field] !== state.notes[i]![field]).length} changed`
    const ports = (out: boolean) => html`<div class="rk-ports" ?data-out=${out}>
      ${order.slice(0, shown).map((from, i) => {
        const source = out ? from : i
        const note = out ? notes[i]! : state.notes[i]!
        const value = fmt(note[field])
        const active = tick >= note.at && tick < note.at + note.length
        return html`<span class="rk-jack" style=${'--wire:' + ink(source)}
          ?data-lit=${active} title=${(out ? 'Output ' : 'Input ') + (i + 1) + ' · ' + value}>
          <i aria-hidden="true"></i><b>${value}</b></span>`
      })}
    </div>`
    return html`<section class="rucksack-deck" aria-label="Rucksack routing">
   <style>
    .rucksack-deck{
      container-type:inline-size;isolation:isolate;min-width:0;position:relative;
      color:#fff6dd;font:650 12px/1.35 system-ui,sans-serif;border-radius:15px;padding:clamp(12px,2cqi,20px);
      background:repeating-linear-gradient(43deg,#26321723 0 2px,#fbf4cc0a 2px 4px),
        repeating-linear-gradient(135deg,#171f0c1f 0 2px,#fffbe606 2px 4px),linear-gradient(118deg,#5d693e,#303e25 60%,#576039);
      box-shadow:inset 0 2px 2px #b7c3858f,inset 0 -4px 6px #1e2310,0 4px 8px #101406;
    }
    .rucksack-deck::before{
      content:'';border:1px dashed #e5db968f;position:absolute;inset:5px;border-radius:10px;pointer-events:none;
      box-shadow:0 0 1px #130c03;
    }
    .rucksack-deck .rk-badge{
      display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap;
      margin-bottom:8px;color:#fff7d8;text-shadow:0 1px 3px #141a09;
    }
    .rucksack-deck .rk-badge strong{
      font:800 13px/1.25 ui-monospace,monospace;letter-spacing:.09em;text-transform:uppercase;
      color:#efff9b;background:#28301a;padding:6px 10px;border-radius:4px;
      box-shadow:inset 0 1px 2px #12160a,0 1px #acc98e55
    }
    .rucksack-deck .rk-case{
      height:clamp(155px,26cqi,236px);position:relative;
      border:2px solid #17200f;box-shadow:0 1px 2px #fcffb066,inset 0 2px 10px #000b;
      border-radius:9px;padding:0;
      background:
        linear-gradient(#0e1c15e6,#0e1c15f5 18%,#0f191288 31%,#12231980 70%,#0b1712f5 82%,#0e1614eb),
        var(--cascade) center/cover;
    }
    .rucksack-deck .rk-ports{
      display:grid;position:absolute;inset:0 0 auto;height:25%;z-index:2;
      grid-template-columns:repeat(var(--ports),minmax(0,1fr));
      border-bottom:2px solid #dac28c66
    }
    .rucksack-deck .rk-ports[data-out]{inset:auto 0 0;border:0;border-top:2px solid #dac28c66}
    .rucksack-deck .rk-jack{
      display:grid;place-items:center;position:relative;color:var(--wire);min-width:0;
      font:700 clamp(11px,1.8cqi,15px)/1.25 ui-monospace,monospace;
      font-variant-numeric:tabular-nums;text-shadow:0 1px 2px #000
    }
    .rucksack-deck .rk-jack b{white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}
    .rucksack-deck .rk-jack i{
      position:absolute;top:100%;left:50%;transform:translate(-50%,-50%);width:clamp(9px,50%,24px);aspect-ratio:1;border-radius:50%;
      background:radial-gradient(circle,#021006 21%,var(--wire) 24% 39%,#101a14 42% 53%,transparent 56%),
        conic-gradient(#fffae2,#725633 24%,#fff5c0 42%,#473d2e 62%,#96785a 83%,#fff7c6);
      box-shadow:0 2px 4px #000d,0 0 0 1px #11180b;
    }
    .rucksack-deck .rk-ports[data-out] i{top:0}
    .rucksack-deck .rk-jack[data-lit] i{
      box-shadow:0 0 10px 2px var(--wire),inset 0 0 8px white;
    }
    .rucksack-deck .rk-wires{
      position:absolute;top:23%;height:54%;width:100%;display:block;pointer-events:none;
      filter:drop-shadow(1px 3px 2px #001308a1)
    }
    .rucksack-deck .rk-keys{display:grid;grid-template-columns:1fr 1.85fr 1fr;gap:6px;margin-top:9px}
    .rucksack-deck button.rk-key{
      display:flex;align-items:center;justify-content:center;
      border:1px solid #141e0a;border-radius:7px;min-height:44px;font:750 13px/1.2 system-ui,sans-serif;
      color:#fff9e0;background:linear-gradient(#4a532e,#27351c);
      cursor:pointer;touch-action:manipulation;padding:3px;min-width:0;gap:4px;
      box-shadow:inset 0 1px #dceba07a,inset 0 -3px #10170469,0 2px 2px #13140799;
    }
    .rucksack-deck button.rk-key.rk-deal{
      color:#24180b;background:linear-gradient(#ffc681,#ef934c 62%,#ce712d);border-color:#613915;
      text-shadow:0 1px #fff5
    }
    .rucksack-deck .rk-fields{
      display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;
      padding:6px;background:linear-gradient(90deg,#483621,#2d2119 50%,#4b351d);border-radius:8px;
      border:1px solid #a68952;box-shadow:inset 0 2px 3px #080b00;
    }
    .rucksack-deck .rk-fields button{
      min-height:35px;font-size:12px;background:linear-gradient(#73604b,#453726);
    }
    .rucksack-deck .rk-fields button[aria-pressed=true]{
      background:linear-gradient(#f0fa9d,#c1d15d);color:#263514;border-color:#bfcd72;
      box-shadow:inset 0 1px 3px #3f340d85;
    }
    .rucksack-deck button.rk-key:disabled{opacity:.6;cursor:default}
    .rucksack-deck :is(button,input):focus-visible{outline:2px solid white;outline-offset:2px}
    .rucksack-deck button.rk-key:hover{border-color:white}
    .rucksack-deck .rk-legend{
      display:flex;flex-wrap:wrap;justify-content:space-between;gap:3px 10px;
      margin-top:7px;color:#fff2d2;font:600 11px/1.25 ui-monospace,monospace
    }
    .rucksack-deck .rk-turn{display:flex;align-items:center;gap:8px;min-height:44px}
    .rucksack-deck .rk-turn input{
      min-width:0;flex:1;appearance:none;cursor:ew-resize;margin:0;height:34px;
      background:linear-gradient(#0d1809,#203012) center/100% 6px no-repeat,
        repeating-linear-gradient(90deg,#a0ba8590 0 2px,transparent 2px 5%) center/100% 17px no-repeat
    }
    .rucksack-deck .rk-turn input:disabled{opacity:.55;cursor:default}
    .rucksack-deck .rk-turn input::-webkit-slider-thumb{
      appearance:none;width:26px;height:24px;border:1px solid #1d2812;border-radius:6px;
      background:linear-gradient(90deg,#bca778 0 10%,transparent 11% 89%,#e6c574 90%),
        repeating-linear-gradient(90deg,#533821 0 2px,#a77c51 2px 5px);
      box-shadow:inset 0 1px #eadc9e,0 2px 4px #141900
    }
    .rucksack-deck .rk-turn input::-moz-range-thumb{height:24px;width:26px;background:#bd893c}
    .rucksack-deck .rk-turn output{
      min-width:5ch;text-align:center;font:700 14px/1.4 monospace;color:#e9ff9f;
      padding:3px 4px;border-radius:4px;background:#1e2c1a
    }
    @container (width < 675px){
      .rucksack-deck .rk-case[data-tight] b{display:none}
    }
    @container (width < 340px){
      .rucksack-deck .rk-fields{grid-template-columns:repeat(2,minmax(0,1fr))}
      .rucksack-deck button.rk-key{font-size:12px}
      .rucksack-deck .rk-deal svg{display:none}
      .rucksack-deck .rk-case[data-medium] b{display:none}
    }
   </style>
   <div class="rk-badge"><strong>${names[fields.indexOf(field)]}</strong><span style=${blocked ? 'color:#ffe0b8' : ''}>${caption}</span></div>
   <div class="rk-case" style=${'--ports:' + Math.max(1, shown)} ?data-tight=${shown > 9} ?data-medium=${shown > 6}>
   ${ports(false)}${ports(true)}
   <svg class="rk-wires" viewBox="0 0 400 100" preserveAspectRatio="none" role="img"
     aria-label=${`Input above, output below. ${caption}. Showing ${shown} assignments.`}>
    ${order.slice(0, shown).map((from, to) => {
      const a = from < shown ? x(from) : 399
      const b = x(to)
      const on = notes[to]!
      const active = tick >= on.at && tick < on.at + on.length
      const wire = `M${a} 1 C${a} 55 ${b} 45 ${b} 99`
      return svg`<g fill="none" stroke-linecap="round">
        <path d=${wire} stroke="#050905" stroke-width="7" vector-effect="non-scaling-stroke"/>
        <path d=${wire} stroke=${ink(from)} stroke-width=${active ? 5.5 : 4.5} vector-effect="non-scaling-stroke"/>
        <path d=${wire} stroke="white" opacity=${active ? 1 : 0.3} stroke-width=${active ? 2 : 1} vector-effect="non-scaling-stroke"/>
      </g>`
    })}
    ${shown === 0 ? svg`<path d="M180 68V31h40v37zM180 31l20 18 20-18" stroke="#def7b5" stroke-width="2" fill="none"/>` : null}
   </svg>
   </div>
   <div class="rk-legend"><span>${notes.length > shown ? `First ${shown} notes` : 'In / out'}</span>
     <span>${p.shuffle ? `Draw ${p.seed}` : 'Ordered'}${p.mirror ? ' · mirrored' : ''}</span></div>
   <div class="rk-keys"><button class="rk-key" type="button" aria-label="Rotate one place left" ?disabled=${turn <= -limit} @click=${() => change({ turn: turn - 1 })}>−1</button>
   <button class="rk-key rk-deal" type="button" @click=${deal}>
    <svg aria-hidden="true" width="20" height="18" viewBox="0 0 20 18" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 14 1 3l9-2 1 3M7 6l10-2 2 11-10 2z"/><circle cx="13" cy="11" r="1.6"/></svg>
    Deal again</button>
   <button class="rk-key" type="button" aria-label="Rotate one place right" ?disabled=${turn >= limit} @click=${() => change({ turn: turn + 1 })}>+1</button></div>
   <label class="rk-turn">Turn
     <input type="range" aria-label="Rucksack turn" min=${-limit} max=${limit} step="1"
       .value=${String(turn)} ?disabled=${!limit}
       @input=${(e: Event) => change({ turn: (e.currentTarget as HTMLInputElement).valueAsNumber })}>
     <output>${turn > 0 ? '+' : ''}${turn}</output>
   </label>
   <div class="rk-fields" role="group" aria-label="Trade property">
     ${names.map(
       (name, i) => html`<button type="button" class="rk-key" aria-pressed=${String(fields[i] === field)}
       @click=${() => change({ field: i })}>${name}</button>`,
     )}
   </div>
  </section>`
  },
}

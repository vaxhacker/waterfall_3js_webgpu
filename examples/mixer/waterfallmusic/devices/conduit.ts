import type { Control, Device, Dial, Patch, Score } from '@waterfallmusic/sdk/devices/types'
import { stripControllers } from '@waterfallmusic/sdk/devices/types'
const sockets = 'ABCDEFGHIJKLM'
const names: Record<number, string> = {
  1: 'Wheel',
  2: 'Breath',
  4: 'Foot',
  5: 'Slide',
  8: 'Balance',
  12: 'Effect 1',
  13: 'Effect 2',
  64: 'Sustain',
  65: 'Glide',
  66: 'Sostenuto',
  67: 'Soft',
  71: 'Resonance',
  72: 'Release',
  73: 'Attack',
  74: 'Brightness',
  75: 'Decay',
  76: 'Vibrato',
  77: 'Depth',
  78: 'Delay',
  91: 'Reverb',
  93: 'Chorus',
}
const dial = (key: string, label: string, min: number, max: number, value: number, unit = ''): Dial => ({
  key,
  label,
  min,
  max,
  value,
  step: 1,
  unit,
})
const choice = (key: string, label: string, choices: string[], value = 0): Dial => ({
  ...dial(key, label, 0, choices.length - 1, value),
  choices,
})
const address = (p: Patch, id: string) => {
  const cc = Math.round(p['address' + id]!)
  return stripControllers.includes(cc) ? -1 : cc
}
const read = (p: Patch, id: string) => (id === 'A' ? (p.toggle ? p.high! : p.low!) : p['value' + id]!)

function packets(p: Patch) {
  const values = new Map<number, number>()
  if (p.wheel! >= 0) values.set(1, Math.round(p.wheel!))
  for (const id of sockets) {
    const cc = address(p, id)
    if (cc >= 0 && cc <= 119) values.set(cc, Math.round(read(p, id)))
  }
  return values
}
function valid(c: Control, length: number) {
  return (
    c.at >= 0 &&
    c.at < length &&
    Number.isInteger(c.cc) &&
    c.cc >= 0 &&
    c.cc < 120 &&
    Number.isInteger(c.value) &&
    c.value >= 0 &&
    c.value < 128
  )
}
function process(p: Patch, score: Score) {
  const incoming = score.controls
    .filter(c => valid(c, score.length))
    .slice(0, 1024)
    .map(c => ({ ...c }))
  const notes = score.notes.slice(0, 512).map(n => {
    const event = { ...n, length: Math.min(n.length, score.length - n.at) }
    if (p.enabled && n.at >= p.start!) {
      if (p.bend) event.bend = p.bend * 0.01
      if (p.pressure! >= 0) event.pressure = p.pressure!
    }
    return event
  })
  const stamps: Control[] = []
  if (p.enabled) {
    const block = packets(p)
    for (let at = p.start!; at < score.length; at += Math.max(1, p.repeat!)) {
      for (const [cc, value] of block) stamps.push({ at, cc, value })
      if (!p.repeat) break
    }
  }
  // Keep both writers. Stable order leaves the selected winner last on exact ties.
  const controls = (p.priority ? [...stamps, ...incoming] : [...incoming, ...stamps])
    .sort((a, b) => a.at - b.at)
    .slice(0, 1024)
  return { notes, controls }
}

function page(e: MouseEvent) {
  const el = e.currentTarget as HTMLButtonElement
  const face = el.closest<HTMLElement>('.conduit')
  if (!face) return
  face.dataset.bank = el.dataset.bank ?? '1'
  for (const b of face.querySelectorAll('button[data-bank]')) b.setAttribute('aria-pressed', String(b === el))
}

export const device: Device = {
  id: 'conduit',
  title: 'Conduit',
  kind: 'transform',
  surface: '#102627',
  accent: '#bcfa76',
  help: 'Schedule a controller snapshot at a step, with optional repeats. −1 disconnects a socket. Bend and pressure travel on notes. Learn copies an upstream CC into one socket.',
  dials: [
    choice('enabled', 'Send', ['Off', 'Scheduled'], 1),
    dial('start', 'Delay', 0, 23, 0, 'steps'),
    dial('repeat', 'Repeat · 0 once', 0, 24, 0, 'steps'),
    choice('priority', 'Tie winner', ['Snapshot', 'Upstream']),
    dial('wheel', 'Wheel CC 1', -1, 127, 24),
    dial('bend', 'Note bend', -2400, 2400, 0, 'ct'),
    dial('pressure', 'Note pressure', -1, 127, -1),
    choice('toggle', 'A switch', ['Low', 'High']),
    dial('low', 'A low', 0, 127, 0),
    dial('high', 'A high', 0, 127, 127),
    { ...dial('addressA', 'A destination', -1, 119, -1, 'CC'), reserved: stripControllers },
    ...[...sockets.slice(1)].flatMap((id, i) => [
      {
        ...dial('address' + id, id + ' destination', -1, 119, [74, 71][i] ?? -1, 'CC'),
        reserved: stripControllers,
      },
      dial('value' + id, id + ' value', 0, 127, [84, 30][i] ?? 64),
    ]),
  ],
  presets: [
    { name: 'Soft aperture', patch: { wheel: 24, addressB: 74, valueB: 84, addressC: 71, valueC: 30 } },
    {
      name: 'Aftertouch bloom',
      patch: {
        wheel: 47,
        pressure: 82,
        bend: 35,
        start: 1,
        repeat: 4,
        addressB: 73,
        valueB: 54,
        addressC: 72,
        valueC: 91,
      },
    },
    {
      name: 'Side pressure',
      patch: {
        wheel: 13,
        bend: -25,
        pressure: 43,
        addressB: 2,
        valueB: 64,
        addressC: -1,
        addressD: 74,
        valueD: 36,
      },
    },
    {
      name: 'Short pedal',
      patch: { addressA: 64, toggle: 0, addressB: 72, valueB: 27, addressC: 73, valueC: 35, wheel: -1 },
    },
  ],
  process,
  face({ html, svg, patch: p, controls, tick, length, change, now }) {
    const history = controls
      .filter(c => valid(c, length) && !stripControllers.includes(c.cc))
      .sort((a, b) => a.at - b.at)
    const last = history.filter(c => c.at <= tick).at(-1) ?? history.at(-1)
    const size = packets(p).size
    // A screen update can fall anywhere inside a scheduled sixteenth.
    const scheduled = (step: number) =>
      Boolean(
        p.enabled &&
          step >= p.start! &&
          step < length &&
          (p.repeat ? (step - p.start!) % p.repeat === 0 : step === p.start),
      )
    const at = Math.floor(now?.() ?? tick)
    const pulse = scheduled(at)
    const cells = ['Wheel', 'Bend', 'Pressure', ...sockets]
    const writers = new Map<number, string>()
    for (const id of sockets) if (address(p, id) >= 0) writers.set(address(p, id), id)
    const steps = Array.from({ length }, (_, i) => i)
    return html`<style>
    .conduit{container-type:inline-size;isolation:isolate;position:relative;padding:clamp(8px,1.5cqi,14px);border-radius:7px;
      color:#dbf3d5;font:600 12px/1.24 ui-monospace,monospace;border:1px solid #071311;
      background:repeating-linear-gradient(0deg,#a0e6da0b 1px 2px,transparent 2px 4px),
      linear-gradient(105deg,#58716a,#30494b 12%,#253534 51%,#415653 85%,#1a302f);
      box-shadow:inset 0 2px #e4ffed61,inset 0 -3px #0a1718,0 3px 7px #081a1bc9}
    .conduit *{box-sizing:border-box;min-width:0}
    .conduit button{border-radius:5px;border:1px solid #0c1c19;background:linear-gradient(#51635c,#304547 49%,#233435 53%,#34403e);
      color:#e5ffeb;min-height:42px;font:inherit;padding:5px 8px;cursor:pointer;
      box-shadow:inset 0 1px #effffd5e,inset 0 -3px #112524,0 2px 3px #081410c7}
    .conduit button:hover:enabled{border-color:#dbff8c}
    .conduit button:focus-visible{outline:2px solid #ffc473;outline-offset:1px}
    .conduit button[aria-pressed=true]{background:linear-gradient(#f8ffcb,#b5ed73 42%,#9bd565 55%,#bcf17c);
      color:#152309;box-shadow:inset 0 1px #fff8,inset 0 -3px #55753b,0 0 7px #c8f96280}
    .conduit .cd-top,.conduit .cd-foot{display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:space-between}
    .conduit .cd-top button{flex:0 0 auto}
    .conduit .cd-top button:last-child{display:flex;gap:6px;align-items:center}
    .conduit .cd-top button:last-child::before{content:'';display:block;width:11px;height:11px;border-radius:50%;
      border:2px solid #16291e;background:#18231c;box-shadow:0 1px #f6ffa687}
    .conduit .cd-top button:last-child[aria-pressed=true]::before{background:#e8ffac;box-shadow:0 0 5px #fff6b1}
    .conduit .cd-pulse{flex:1 1 200px;border-radius:6px;
      background:linear-gradient(95deg,#142a23 0%,#142a230f 35%,#16301dcc 100%),linear-gradient(#11412145,#233e298c),
        var(--cascade) center 52%/cover,#172d22;
      box-shadow:inset 0 2px 5px #071207,0 1px #c9eeaa5e;height:64px;
      display:flex;gap:4px;align-items:end;padding:6px 8px}
    .conduit .cd-pulse i{position:relative;flex:1;height:10px;background:#0b1b19bb;
      border:1px solid #b6dfbd69;border-radius:2px;box-shadow:inset 0 1px #000a}
    .conduit .cd-pulse i[data-send=true]{height:85%;border-color:#dcffa8;
      background:repeating-linear-gradient(#beff8d8c 0 3px,#02290877 3px 5px);box-shadow:0 0 6px #ceff9847}
    .conduit .cd-pulse i[aria-current=true]{border-color:#fff9ae;background-color:#ffbc53}
    .conduit .cd-pulse i[aria-current=true]::after{content:'';position:absolute;top:-6px;left:-1px;right:-1px;height:3px;
      border-radius:2px;background:#ffd599;box-shadow:0 0 6px #ffc512}
    .conduit .cd-grid{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:5px;margin:10px 0;
      border-radius:6px;background:#142622;box-shadow:inset 0 2px 5px #061312,0 1px #b4f9c94d;padding:6px}
    .conduit[data-bank="1"] .cd-grid:last-of-type,.conduit[data-bank="2"] .cd-grid:first-of-type{display:none}
    .conduit .cd-cell{display:grid;grid-template-rows:auto 56px auto auto 1fr auto;align-items:center;text-align:center;gap:5px;
      padding:7px 5px;border-radius:4px;background:linear-gradient(115deg,#334945,#213330 83%);border:1px solid #112420;
      box-shadow:inset 0 1px #c1faf032,0 1px 2px #0a1214}
    .conduit .cd-cell strong{font:800 21px/1.3 ui-monospace,monospace;letter-spacing:-.5px;color:#caff8d;
      text-shadow:0 0 7px #a6ff508c;background:#122319;box-shadow:inset 0 2px 3px #031509,0 1px #a5d29569;border-radius:4px;
      padding:2px 1px}
    .conduit .cd-cell span{color:#d6ebdb;overflow-wrap:anywhere;font-size:11px}
    .conduit .cd-cell span:first-child{color:#f6fadd;letter-spacing:.03em}
    .conduit .cd-cell svg{width:100%;height:14px;display:block;background:#152822;border-radius:2px}
    .conduit .cd-cell button{width:100%;padding:2px;font-size:11px;min-height:38px}
    .conduit .cd-cell button:disabled{background:#243732;color:#a6b9ad;box-shadow:inset 0 1px #e4efe41a;cursor:default}
    .conduit .cd-cell[data-off=true] strong{color:#759580;text-shadow:none}
    .conduit .cd-cell[data-over=true] strong,.conduit .cd-cell[data-over=true] span{color:#ffd28d}
    .conduit .cd-socket{position:relative;justify-self:center;width:44px;aspect-ratio:1;border-radius:50%;
      background:radial-gradient(circle,#061511 0 21%,#121c20 22% 28%,#66766b 29%,#252925 33% 36%,transparent 37% 48%,#101715 49% 51%,transparent 53%),
      conic-gradient(#95aaa1,#f6f5ca 8%,#687668 23%,#d5dac9 44%,#6b776b 58%,#b5bfbc 67%,#ecf6e9 83%,#7a887f 92%,#95aaa1);
      box-shadow:0 0 0 2px #081a19,0 2px 4px 2px #0e1b16,inset 0 2px 1px #ffffdf7d}
    .conduit .cd-cell[data-off=false] .cd-socket::before{content:'';position:absolute;inset:7px;border:2px solid #111e15;
      border-radius:50%;background:radial-gradient(circle at 45% 31%,#e5ffd1,#99db51 32%,#578029 61%,#324621);
      box-shadow:inset 0 2px #e9ffc877,0 3px 4px #132012}
    .conduit .cd-cell[data-over=true] .cd-socket::before{background:radial-gradient(circle at 45% 31%,#ffebbc,#d49147 55%,#754f31)}
    .conduit .cd-cell[data-off=false] .cd-socket::after{content:'';position:absolute;inset:15px;border-radius:50%;background:#112116;
      box-shadow:inset 0 2px #121312,0 1px #e8ff7282}
    .conduit .cd-label{display:flex;align-items:center;justify-content:center;font-size:11px;color:#d4ead8;font-weight:500;
      border-block:1px solid #9dbf9830;min-height:38px}
    .conduit .cd-foot{font-size:12px;color:#c2e2d1}
    .conduit .cd-state{background:#13291d;box-shadow:inset 0 2px 3px #081f14,0 1px #dbffb963;border-radius:3px;padding:8px;color:#ffcc89}
    .conduit .cd-foot button{min-width:81px}
    @container (width<785px){
      .conduit .cd-grid{grid-template-columns:repeat(4,minmax(0,1fr))}
      .conduit .cd-cell{grid-template-rows:auto 36px auto auto 1fr auto;gap:3px;padding:5px 3px}
      .conduit .cd-socket{width:30px}
      .conduit .cd-cell[data-off=false] .cd-socket::before{inset:5px}
      .conduit .cd-cell[data-off=false] .cd-socket::after{inset:11px}
      .conduit .cd-cell strong{font-size:17px}
      .conduit .cd-cell span{font-size:11px}}
    @container (width<530px){
      .conduit .cd-pulse{order:4;flex:1 0 100%;height:45px;gap:2px}
      .conduit .cd-top button{flex:1 0 auto;padding-inline:4px}
      .conduit .cd-top button:last-child{justify-content:center}
      .conduit .cd-foot{font-size:11px}
      .conduit .cd-grid{gap:4px;padding:4px}
      .conduit .cd-cell span{font:600 11px/1.15 system-ui,sans-serif}}
    @container (width<337px){
      .conduit .cd-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
      .conduit .cd-cell{grid-template-columns:32px 1fr;grid-template-rows:auto auto auto auto auto;column-gap:3px;padding:6px}
      .conduit .cd-cell span:first-child,.conduit .cd-cell span:last-of-type,.conduit .cd-cell svg,.conduit .cd-cell button,.conduit .cd-label{grid-column:1/-1}
      .conduit .cd-top button{font-size:11px}
      .conduit .cd-foot .cd-state{flex:1 0 100%}
      .conduit .cd-socket{width:27px}
      .conduit .cd-cell strong{font-size:15px}}
   </style>
   <section class="conduit" data-bank="1" aria-label="Controller matrix">
    <div class="cd-top"><button type="button" data-bank="1" aria-pressed="true" @click=${page}>01–08</button>
      <button type="button" data-bank="2" aria-pressed="false" @click=${page}>09–16</button>
      <div class="cd-pulse" role="img" aria-label=${
        'Scheduled steps ' +
        (steps
          .filter(scheduled)
          .map(i => i + 1)
          .join(', ') || 'none')
      }>
       ${steps.map(i => html`<i data-send=${String(scheduled(i))} aria-current=${String(i === at)}></i>`)}
      </div>
      <button type="button" aria-pressed=${!!p.enabled} @click=${() => change({ enabled: p.enabled ? 0 : 1 })}>${p.enabled ? 'Send armed' : 'Arm send'}</button></div>
    <section>
     ${[0, 8].map(
       start => html`<div class="cd-grid">
      ${cells.slice(start, start + 8).map((id, i) => {
        const slot = start + i >= 3
        const cc = slot ? address(p, id) : id === 'Wheel' ? 1 : -1
        const v = slot ? read(p, id) : id === 'Wheel' ? p.wheel! : id === 'Bend' ? p.bend! : p.pressure!
        const off = slot ? cc < 0 : id === 'Bend' ? v === 0 : v < 0
        const fill = id === 'Bend' ? (v + 2400) / 4800 : v / 127
        const title = slot ? (cc < 0 ? 'Open' : (names[cc] ?? 'Custom')) : id
        const winner = !off && cc >= 0 ? writers.get(cc) : undefined
        const shadowed = !!winner && winner !== id
        return html`<div class="cd-cell" data-off=${String(off)} data-over=${String(shadowed)}><span>${slot ? id + ' · ' + (cc >= 0 ? 'CC' + cc : '—') : id === 'Wheel' ? 'CC1' : 'Note'}</span><i class="cd-socket" aria-hidden="true"></i>
         <strong>${off ? '—' : id === 'Bend' ? (v / 100).toFixed(2) : v}</strong>
         <svg viewBox="0 0 86 12" preserveAspectRatio="none" aria-hidden="true">${Array.from({ length: 15 }, (_, j) => svg`<rect x=${j * 5.8} y="1" rx="1" width="4" height="10" fill=${off || j >= Math.round(fill * 15) ? '#355247' : j < 12 ? '#a9ed81' : '#ffc06d'}/>`)}</svg>
         <span>${shadowed ? winner + ' wins' : title}</span>
         ${
           slot
             ? html`<button type="button" ?disabled=${!last} aria-label=${'Learn CC for socket ' + id}
             title=${last ? 'Copy CC ' + last.cc + ' to ' + id : 'No upstream controller event'} @click=${() => {
               if (last)
                 change({
                   ['address' + id]: last.cc,
                   ...(id === 'A' ? { toggle: last.value >= 64 ? 1 : 0 } : { ['value' + id]: last.value }),
                 })
             }}>Learn ${id}</button>`
             : html`<div class="cd-label">${id === 'Bend' ? 'Semitones' : id === 'Wheel' ? '0 – 127' : 'Per note'}</div>`
         }
        </div>`
      })}
     </div>`,
     )}
    </section>
    <div class="cd-foot"><span class="cd-state">${!p.enabled ? 'Disarmed' : p.start! >= length ? 'Outside loop' : pulse ? 'Send · ' + size + ' CC' : size + ' CC · step ' + (p.start! + 1)}</span>
    <span>${last ? 'Learn CC ' + last.cc + ' · ' + last.value : 'No upstream CC'}</span>
    <button type="button" aria-pressed=${!!p.toggle} @click=${() => change({ toggle: p.toggle ? 0 : 1 })}>A · ${p.toggle ? 'High' : 'Low'}</button></div>
   </section>`
  },
}

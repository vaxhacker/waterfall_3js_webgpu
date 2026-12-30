import type { Device, Patch, Score } from '@waterfallmusic/sdk/devices/types'

type Dot = { id: string; x: number; y: number }
const slots = ['A', 'B', 'C', 'D']
const division = [0.25, 0.5, 1, 2, 4]
const limit = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
const pulse = (v: number) => v - Math.floor(v)
const dial = (key: string, label: string, min: number, max: number, value: number, unit = '') => ({
  key,
  label,
  min,
  max,
  step: 1,
  value,
  unit,
  advanced: /^(nodes|begin|finish|(?:at|height)[ABCD])$/.test(key),
})

function envelope(p: Patch, score: Score) {
  const dots: Dot[] = [
    { id: 'begin', x: 0, y: p.begin! },
    ...slots
      .slice(0, Math.round(p.nodes!))
      .map(id => ({ id, x: p['at' + id]! / 100, y: p['height' + id]! }))
      .sort((a, b) => a.x - b.x),
    { id: 'finish', x: 1, y: p.finish! },
  ]
  const start = Math.min(p.start!, score.length)
  const span = p.span! ? Math.min(p.span!, score.length - start) : score.length - start
  const move = p.rotate! * division[Math.round(p.division!)]!
  const phase = (time: number) => (span ? pulse(((time - start - move) * p.cycles!) / span) : 0)
  const between = (a: Dot, b: Dot, t: number) => {
    const k = t + (p.slope! / 100) * t * (1 - t)
    return a.y + (b.y - a.y) * k
  }
  const curve = (x: number) => {
    for (let i = 1; i < dots.length; i++) {
      const a = dots[i - 1]!,
        b = dots[i]!
      if (x >= b.x || a.x === b.x) continue
      return between(a, b, (x - a.x) / (b.x - a.x))
    }
    return dots[dots.length - 1]!.y
  }
  const min = Math.min(p.floor!, p.ceiling!)
  const max = Math.max(p.floor!, p.ceiling!)
  const velocity = (t: number, original: number) => {
    if (t < start || t >= start + span || !p.amount) return original
    const target = min + ((max - min) * curve(phase(t))) / 100
    return limit(Math.round(original + ((target - original) * p.amount!) / 100), 1, 127)
  }
  return { dots, start, span, move, phase, curve, velocity, between }
}

const xPos = (x: number) => 12 + 336 * x
const yPos = (y: number) => 113 - y
const name = (id: string) => (id === 'begin' || id === 'finish' ? id : 'height' + id)

export const device: Device = {
  id: 'airbrush',
  title: 'Airbrush',
  kind: 'transform',
  surface: '#21172e',
  accent: '#eb9fe4',
  help: 'Paint attack strength without moving notes. Drag the envelope points or add a point in the widest gap. Positive rotation moves accents later.',
  dials: [
    dial('floor', 'Minimum', 1, 127, 36),
    dial('ceiling', 'Maximum', 1, 127, 118),
    dial('amount', 'Blend', 0, 100, 100, '%'),
    dial('cycles', 'Repeats', 1, 8, 2),
    dial('rotate', 'Rotate', -24, 24, 0, 'steps'),
    { ...dial('division', 'Shift unit', 0, 4, 2), choices: ['1/64', '1/32', '1/16', '1/8', '1/4'] },
    dial('slope', 'Bend', -100, 100, 30, '%'),
    dial('start', 'Start offset', 0, 23, 0, 'steps'),
    dial('span', 'Span to edit', 0, 24, 0, 'steps'),
    dial('nodes', 'Inner points', 0, 4, 2),
    dial('begin', 'Opening', 0, 100, 100, '%'),
    ...slots.flatMap((id, i) => [
      dial('at' + id, id + ' position', 1, 99, [26, 62, 42, 83][i]!, '%'),
      dial('height' + id, id + ' height', 0, 100, [18, 69, 93, 22][i]!, '%'),
    ]),
    dial('finish', 'Closing', 0, 100, 4, '%'),
  ],
  presets: [
    { name: 'Wild lilac', patch: {} },
    {
      name: 'Ink wash',
      patch: { nodes: 0, begin: 5, finish: 100, cycles: 1, floor: 24, ceiling: 114, slope: -74 },
    },
    {
      name: 'Side light',
      patch: {
        nodes: 1,
        begin: 0,
        finish: 0,
        atA: 50,
        heightA: 100,
        cycles: 3,
        rotate: 1,
        division: 1,
        floor: 41,
        ceiling: 124,
        slope: 0,
      },
    },
    {
      name: 'Paper grain',
      patch: {
        nodes: 4,
        begin: 74,
        finish: 8,
        cycles: 1,
        rotate: -1,
        amount: 72,
        slope: 90,
        atA: 16,
        heightA: 94,
        atB: 56,
        heightB: 27,
        atC: 31,
        heightC: 8,
        atD: 81,
        heightD: 100,
      },
    },
  ],
  process(p, s) {
    const { velocity } = envelope(p, s)
    return { notes: s.notes.slice(0, 512).map(n => ({ ...n, velocity: velocity(n.at, n.velocity) })) }
  },
  face(state) {
    const { html, svg, patch: p, change, tick, length } = state
    const e = envelope(p, state)
    const count = Math.round(p.nodes!)
    const add = () => {
      const id = slots[count]
      if (!id) return
      let widest = 0
      let position = 0.5
      for (let i = 1; i < e.dots.length; i++) {
        const a = e.dots[i - 1]!,
          b = e.dots[i]!
        if (b.x - a.x > widest) {
          widest = b.x - a.x
          position = (a.x + b.x) / 2
        }
      }
      const at = Math.round(position * 100)
      change({ nodes: count + 1, ['at' + id]: at, ['height' + id]: Math.round(e.curve(at / 100)) })
    }
    const paint = (event: PointerEvent) => {
      const pad = event.currentTarget as HTMLElement
      if (event.type === 'pointerdown') {
        if (!event.isPrimary || event.button !== 0) return
        pad.setPointerCapture(event.pointerId)
      }
      if (!pad.hasPointerCapture(event.pointerId)) return
      const rect = pad.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const x = (360 * (event.clientX - rect.left)) / rect.width
      const y = (126 * (event.clientY - rect.top)) / rect.height
      if (event.type === 'pointerdown') {
        const distance = (d: Dot) =>
          Math.hypot(((x - xPos(d.x)) * rect.width) / 360, ((y - yPos(d.y)) * rect.height) / 126)
        pad.dataset.dot =
          (event.target as HTMLElement | null)?.dataset?.point ??
          e.dots.reduce((best, d) => (distance(d) <= distance(best) ? d : best)).id
      }
      const id = pad.dataset.dot
      if (!id) return
      const update: Patch = { [name(id)]: limit(Math.round(113 - y), 0, 100) }
      if (slots.includes(id)) update['at' + id] = limit(Math.round(((x - 12) * 100) / 336), 1, 99)
      if (Object.keys(update).some(key => update[key] !== p[key])) change(update)
    }
    // Include every point exactly, including vertical edges at tied positions.
    // Sampling a uniform raster alone can miss a narrow peak entirely.
    const line = e.dots.flatMap((a, index) => {
      const b = e.dots[index + 1]
      if (!b || a.x === b.x) return [[xPos(a.x), yPos(a.y)] as const]
      const count = Math.ceil(168 * (b.x - a.x))
      return Array.from({ length: count }, (_, i) => {
        const t = i / count
        return [xPos(a.x + (b.x - a.x) * t), yPos(e.between(a, b, t))] as const
      })
    })
    const path = line.map(([x, y]) => x + ',' + y).join(' ')
    const wash =
      'clip-path:polygon(3.333% 89.68%,' +
      line.map(([x, y]) => (x / 3.6).toFixed(3) + '% ' + (y / 1.26).toFixed(3) + '%').join(',') +
      ',96.667% 89.68%)'
    const handles = [
      e.dots[0]!,
      ...slots.slice(0, count).map(id => e.dots.find(d => d.id === id)!),
      e.dots.at(-1)!,
    ]
    const badge = (d: Dot) => (d.id === 'begin' ? 'L' : d.id === 'finish' ? 'R' : d.id)
    const nudge = (event: KeyboardEvent, d: Dot) => {
      const x = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
      const y = event.key === 'ArrowDown' ? -1 : event.key === 'ArrowUp' ? 1 : 0
      if (!x && !y) return
      event.preventDefault()
      event.stopPropagation()
      if (x && !slots.includes(d.id)) return
      const key = x ? 'at' + d.id : name(d.id)
      change({ [key]: limit(p[key]! + (x || y) * (event.shiftKey ? 10 : 1), x ? 1 : 0, x ? 99 : 100) })
    }
    const ink = e.phase(tick)
    const notes = state.notes.slice(0, 160)
    const displayed = notes.filter(n => n.at >= e.start && n.at < e.start + e.span).length
    const range = e.span ? `${e.start}–${e.start + e.span} / ${length}` : 'Outside pattern'
    return html`<section class="airbrush-ink">
     <style>
       .unit[data-model="airbrush"] .airbrush-ink{
         container-type:inline-size;min-width:0;padding:clamp(8px,1.35cqi,14px);border:1px solid #11091c;border-radius:17px;
         background:linear-gradient(141deg,#ffffff2e,transparent 25% 82%,#d898f421),
           repeating-linear-gradient(117deg,#efbbff08 0 1px,transparent 1px 3px),
           linear-gradient(175deg,#7c416d,#5b305e 42%,#301a42 58%,#542b59);
         box-shadow:inset 0 2px 1px #ffc7fa77,inset 0 -4px 4px #190f2db0,0 3px 8px #170c1eaa;
         color:#ffeffd;font:700 12px/1.3 Arial,sans-serif
       }
       .airbrush-ink *{min-width:0;box-sizing:border-box}
       .airbrush-ink .airbrush-bar{display:flex;justify-content:space-between;gap:6px;align-items:center;flex-wrap:wrap}
       .airbrush-ink .ab-heading{display:flex;gap:9px;align-items:center}
       .airbrush-ink .ab-heading strong{
         font:italic 900 18px/1.05 Arial,sans-serif;letter-spacing:-.035em;
         text-transform:uppercase;color:#fff0f9;text-shadow:0 2px #361435
       }
       .airbrush-ink .ab-heading svg{display:block;width:52px;height:27px;filter:drop-shadow(0 1px #290c1f)}
       .airbrush-ink .ab-screen{
         margin:9px 0;display:grid;gap:8px;background:linear-gradient(128deg,#2e1537,#120f24);
         padding:8px;border:1px solid #110a1b;border-radius:12px;box-shadow:inset 0 2px 5px #000a,0 1px #ffc4fd70
       }
       .airbrush-ink .airbrush-field{
         position:relative;height:clamp(180px,27cqi,275px);border-radius:6px;
         cursor:crosshair;touch-action:none;user-select:none;isolation:isolate;
         background:radial-gradient(#f4bdff46 .8px,transparent 1px) 0 0/8px 8px,
           radial-gradient(ellipse at 48% 100%,#511645,#180e2b 77%);
         box-shadow:inset 0 0 12px #0f071b,inset 0 1px #965d9855
       }
       .airbrush-ink .ab-wash{
         display:block;position:absolute;inset:0;pointer-events:none;
         background:linear-gradient(15deg,#542c99d9,#eb459861 57%,#ffb3da85),var(--cascade) center 52%/cover,#591663
       }
       .airbrush-ink .airbrush-field svg,.airbrush-ink .airbrush-strip svg{
         position:absolute;inset:0;pointer-events:none;width:100%;height:100%;display:block
       }
       .airbrush-ink .ab-handle{
         position:absolute;display:grid;place-items:center;transform:translate(-50%,-50%) rotate(45deg);
         color:#390f37;cursor:grab;font:900 13px/1 Arial,sans-serif;
         width:clamp(21px,3.55cqi,30px);aspect-ratio:1;border:1px solid #230625;border-radius:32%;
         background:linear-gradient(136deg,#fff2f9 2%,#ffb1d9 36%,#fa73b4 43%,#ef589d 65%,#ffa4c8 94%);
         box-shadow:inset 0 1px #fff6fb,inset -2px -2px #77164469,0 0 0 1px #ffd6f2,2px 2px 4px #150220
       }
       .airbrush-ink .ab-handle[data-edge]{
         border-radius:50%;color:#0c3541;
         background:linear-gradient(145deg,#f4fff6,#bbfff0 41%,#70e6cc 48%,#8ff1ed)
       }
       .airbrush-ink .ab-handle b{transform:rotate(-45deg);pointer-events:none}
       .airbrush-ink .ab-handle:hover{box-shadow:0 0 13px #ffe2f7,0 0 0 2px white;z-index:2}
       .airbrush-ink .airbrush-strip{
         position:relative;height:clamp(55px,8cqi,81px);border-radius:6px;
         background:repeating-linear-gradient(0deg,#cc9dd417 0 1px,transparent 1px 8px),#100d1e;
         box-shadow:inset 0 2px 4px #0009,0 1px #f3b4eb70;margin-bottom:7px
       }
       .airbrush-ink button{
         font:700 12px Arial,sans-serif;min-height:44px;min-width:44px;border-radius:7px;border:1px solid #230e32;
         color:#fff1fe;padding:5px 11px;background:linear-gradient(#98527d,#743c6d 44%,#542b55 51%,#582756);
         box-shadow:inset 0 1px #ffd6fc85,inset 0 -3px #2b1432,0 2px 2px #150622ab
       }
       .airbrush-ink button:hover{border-color:#ffbffa}
       .airbrush-ink :focus-visible{outline:2px solid #fff;outline-offset:3px;z-index:4}
       .airbrush-ink button:disabled{opacity:.48;cursor:default}
       .airbrush-ink output{
         font:700 12px/1.3 monospace;color:#aafaea;text-shadow:0 0 4px #4bfdd579;
         background:#1f122d;padding:5px 8px;border-radius:4px;box-shadow:inset 0 2px 3px #140719,0 1px #ffb0e84d
       }
       .airbrush-ink .ab-points{
         display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,92px),1fr));gap:5px;margin:0 0 9px
       }
       .airbrush-ink .ab-points span{display:flex;align-items:center;gap:4px;justify-content:center;
         padding:6px 0;border-radius:5px;color:#fbe4fc;font:700 12px monospace;
         background:linear-gradient(#43214b,#291934);box-shadow:inset 0 1px #13091e,0 1px #ffe0f52e
       }
       .airbrush-ink .ab-points b{color:#ffb4d3;font-size:13px}
       .airbrush-ink .ab-points span:first-child b,.airbrush-ink .ab-points span:last-child b{color:#aafaea}
       .airbrush-ink .ab-settings{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:8px}
       .airbrush-ink .ab-number{justify-self:center;font:700 12px monospace;color:#f9c4e9;white-space:nowrap}
       .airbrush-ink .ab-keys{display:flex;align-items:center;gap:6px}
       .airbrush-ink .ab-keys i{display:block;width:12px;height:3px;background:#fec4df;margin-left:4px}
       .airbrush-ink .ab-keys i+i{background:#adffeb;height:10px;width:5px}
       @container (width < 430px){
         .airbrush-ink .ab-heading svg{width:36px}
         .airbrush-ink .ab-heading strong{font-size:15px}
         .airbrush-ink .ab-screen{padding:6px}
         .airbrush-ink .ab-settings{gap:4px}
         .airbrush-ink button{padding-inline:6px}
         .airbrush-ink .ab-number{font-size:11px}
         .airbrush-ink .ab-points span{font-size:11px}
       }
     </style>
     <div class="airbrush-bar">
       <div class="ab-heading">
         <svg viewBox="0 0 62 30" aria-hidden="true">
           <path d="M3 13L26 6H34L39 10H49V16H37L12 22H3ZM23 9L18 2H30V8" fill="#ffbad8" stroke="#ffc9e4"/>
           <path d="M4 15L33 9L37 12H47M27 18Q32 29 19 29" fill="none" stroke="#fff6fb" stroke-width="2"/>
           <path d="M51 12L61 6M51 13H61M51 14L61 20" stroke="#99fff0" stroke-width="2" stroke-dasharray="2 2"/>
         </svg>
         <strong>Velocity</strong>
       </div>
       <output>${Math.min(p.floor!, p.ceiling!)}–${Math.max(p.floor!, p.ceiling!)} · ${p.cycles}×</output>
     </div>
     <div class="ab-screen">
     <div role="group" aria-label="Attack envelope" class="airbrush-field" @pointerdown=${paint} @pointermove=${paint}>
       <i class="ab-wash" style=${wash}></i>
       <svg viewBox="0 0 360 126" preserveAspectRatio="none" aria-hidden="true">
         ${[13, 38, 63, 88, 113].map(y => svg`<path d=${`M12 ${y}H348`} stroke="#fdf1ff" stroke-dasharray="2 4" opacity=".28"/>`)}
         ${Array.from({ length: 65 }, (_, i) => svg`<path d=${`M${xPos(i / 64)} 113 V${yPos(e.curve(i / 64))}`} stroke="#ffaecc" opacity=".22" stroke-width="1.1"/>`)}
         <polyline fill="none" stroke="#3f0d32" points=${path} stroke-width="4.6"/>
         <polyline fill="none" stroke="#ffb2d7" points=${path} stroke-width="2.4"/>
         ${
           e.span && tick >= e.start && tick < e.start + e.span
             ? svg`<path d=${`M${xPos(ink)} 4V122`} stroke="#a3fbe1" stroke-width="1.4"/>
           <circle cx=${xPos(ink)} cy=${yPos(e.curve(ink))} r="4" fill="#a3fbe1"/>`
             : null
         }
       </svg>
       ${handles.map(
         d => html`<div class="ab-handle" role="slider" tabindex="0" data-point=${d.id} ?data-edge=${!slots.includes(d.id)}
          style=${`left:${xPos(d.x) / 3.6}%;top:${yPos(d.y) / 1.26}%`}
          aria-label=${d.id + ' height' + (slots.includes(d.id) ? '. Left and right adjust position.' : '')}
          aria-valuemin="0" aria-valuemax="100" aria-valuenow=${d.y}
          aria-valuetext=${d.y + ' percent at ' + Math.round(d.x * 100) + ' percent'}
          @keydown=${(event: KeyboardEvent) => nudge(event, d)}><b>${badge(d)}</b></div>`,
       )}
     </div>
     <div class="ab-settings">
       <button type="button" @click=${add} ?disabled=${count >= 4}>Add point</button>
       <span class="ab-number">${count} / 4</span>
       <button type="button" @click=${() => change({ nodes: Math.max(0, count - 1) })} ?disabled=${count === 0}>Remove ${slots[count - 1] ?? 'last'}</button>
     </div></div>
     <div class="ab-points" aria-label="Position and height by point">
       ${handles.map(d => html`<span><b>${badge(d)}</b>${Math.round(d.x * 100)}% · ${d.y}%</span>`)}
     </div>
     <div class="airbrush-strip"><svg viewBox="0 0 360 50" preserveAspectRatio="none" aria-hidden="true">
       <rect x=${12 + (336 * e.start) / length} y="2" width=${(336 * e.span) / length} height="46" fill="#7a5179" opacity=".20"/>
       ${Array.from({ length: 113 }, (_, i) => {
         const time = (i / 112) * length
         const v = e.velocity(time, 0)
         return v
           ? svg`<path d=${`M${12 + 3 * i} 46v-${v * 0.32}`} stroke="#e09fc8" stroke-width="1.35" opacity=".43"/>`
           : null
       })}
       ${notes.map(n => {
         const x = 12 + (336 * n.at) / length
         return svg`<path d=${`M${x} 46v-${e.velocity(n.at, n.velocity) * 0.32}`} stroke="#adffeb" stroke-width="2.8"/>
           <path d=${`M${x - 2.4} ${46 - n.velocity * 0.32}h4.8`} stroke="#fec4df" stroke-width="1.6"/>`
       })}
       <path d=${`M${12 + (336 * tick) / length} 2V48`} stroke="#fff"/>
     </svg></div>
     <div class="airbrush-bar"><span class="ab-keys"><i></i>In<i></i>Out</span>
       <span>${range}</span><output>${displayed} attacks${state.notes.length > 160 ? ' shown' : ''}</output>
     </div>
   </section>`
  },
}

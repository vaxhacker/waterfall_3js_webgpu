import type { Device, Dial, Face, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'

const lanes = [
  { name: 'Oak', ink: '#ffd986', pulses: 4, note: 36, rotation: 0, velocity: 112 },
  { name: 'Pine', ink: '#84edd0', pulses: 3, note: 39, rotation: 3, velocity: 92 },
  { name: 'Reed', ink: '#a7c8ff', pulses: 7, note: 42, rotation: 1, velocity: 71 },
  { name: 'Flax', ink: '#ff99a4', pulses: 5, note: 46, rotation: 5, velocity: 65 },
]
const periods = [0.25, 0.5, 1, 2, 3, 4]
const knob = (key: string, label: string, min: number, max: number, value: number, unit = ''): Dial => ({
  key,
  label,
  min,
  max,
  value,
  step: 1,
  unit,
})
const dials: Dial[] = [
  knob('steps', 'Wheel size', 1, 24, 16, 'steps'),
  knob('turns', 'Turns', 1, 16, 1),
  { ...knob('division', 'Step size', 0, 5, 2), choices: ['1/64', '1/32', '1/16', '1/8', '3/16', '1/4'] },
  knob('transpose', 'All voices', -24, 24, 0, 'st'),
  knob('gate', 'Gate', 1, 100, 68, '%'),
  ...lanes.flatMap((lane, i) => [
    { ...knob('live' + i, lane.name, 0, 1, 1), choices: ['Muted', 'Playing'] },
    knob('pulses' + i, lane.name + ' hits', 0, 24, lane.pulses),
    knob('rotate' + i, lane.name + ' phase', 0, 23, lane.rotation, 'steps'),
    knob('note' + i, lane.name + ' note', 0, 127, lane.note),
    knob('velocity' + i, lane.name + ' velocity', 1, 127, lane.velocity),
  ]),
]
function resolve(p: Patch) {
  const values: Patch = {}
  for (const d of dials) {
    const v = p[d.key]
    values[d.key] =
      v !== undefined && Number.isFinite(v) ? Math.round(Math.max(d.min, Math.min(d.max, v))) : d.value
  }
  const steps = values.steps!
  const tracks = lanes.map((lane, i) => {
    const count = Math.min(steps, values['pulses' + i]!)
    const phase = values['rotate' + i]! % steps
    const note = values['note' + i]! + values.transpose!
    const enabled = Boolean(values['live' + i])
    // The accumulator crosses a pulse boundary count times per revolution.
    // Starting with a crossing at zero makes positive phases move hits later.
    const pattern = Array.from({ length: steps }, (_, j) => ((j - phase + steps) * count) % steps < count)
    return {
      ...lane,
      enabled,
      pattern,
      onsets: new Set<number>(),
      phase,
      note,
      count,
      valid: note >= 0 && note <= 127,
      velocity: values['velocity' + i]!,
    }
  })
  return {
    steps,
    tracks,
    period: periods[values.division!]!,
    turns: values.turns!,
    gate: values.gate! * 0.01,
  }
}
function schedule(p: Patch, length: number) {
  const model = resolve(p)
  const { steps, tracks, period, turns, gate } = model
  // Wrap the finite strip into the available score. Coincident strikes of
  // one MIDI pitch share a single event at the louder velocity.
  const events = new Map<number, Hit>()
  const markers = new Set<number>()
  for (let j = 0; j < steps * turns; j++) {
    const at = (j * period) % length
    const cell = j % steps
    for (const v of tracks) {
      if (!v.enabled || !v.valid || !v.pattern[cell]) continue
      const key = at * 4 * 128 + v.note
      const previous = events.get(key)
      if (!previous || previous.velocity < v.velocity) {
        events.set(key, {
          at,
          length: Math.min(length - at, period * gate),
          note: v.note,
          velocity: v.velocity,
        })
      }
      markers.add(at)
      v.onsets.add(at)
    }
  }
  const notes = Array.from(events.values()).sort((a, b) => a.at - b.at || a.note - b.note)
  // Wrapped starts can be closer than one division, even within one lane.
  const next = new Map<number, number>()
  for (let i = notes.length - 1; i >= 0; i--) {
    const h = notes[i]!
    h.length = Math.min(h.length, (next.get(h.note) ?? length) - h.at)
    next.set(h.note, h.at)
  }
  return { ...model, notes, markers }
}
function face({ html, svg, patch, tick, change, length }: Face) {
  const { steps, tracks, period, turns, notes, markers } = schedule(patch, length)
  const now = Math.max(0, tick) % length
  // The finite strip may end early or fold multiple cells onto the same
  // instant. Trace the actual source cell at each wrapped clock edge.
  let edge = -Infinity
  const positions: number[] = []
  for (let j = 0; j < steps * turns; j++) {
    const at = (j * period) % length
    if (at > now || at + period <= now || at < edge) continue
    if (at > edge) positions.length = 0
    edge = at
    if (!positions.includes(j % steps)) positions.push(j % steps)
  }
  const nextSeed = tracks.reduce((a, v) => (Math.imul(a, 31) + v.phase + 1) >>> 0, steps * 137)
  function spin() {
    let state = nextSeed
    const result: Patch = {}
    tracks.forEach((v, i) => {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0
      result['rotate' + i] =
        steps === 1 ? 0 : (v.phase + 1 + Math.floor((state / 4294967296) * (steps - 1))) % steps
    })
    change(result)
  }
  return html`<section class="millwheel" aria-label="Rhythm wheels">
  <style>
    .unit[data-model="millwheel"] .art{--mw-iron:linear-gradient(#56666b,#31454d 12%,#1e3037 60%,#33454c)}
    .millwheel{container-type:inline-size;min-width:0;padding:7px;position:relative;isolation:isolate;overflow:hidden;border-radius:7px;
     background:linear-gradient(99deg,#15252be0,#2e4145ca 30%,#17252ae3 80%),var(--cascade) center 63%/cover;
     color:#f2f3e9;box-shadow:0 3px 6px #07151799,inset 0 0 0 2px #0d171b,inset 0 0 0 3px #799094;font:700 12px/1.3 Arial,sans-serif}
    .millwheel *{min-width:0;box-sizing:border-box}
    .millwheel .mw-head,.millwheel .mw-bottom{position:relative;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;
     color:#e5eee5;letter-spacing:.04em;font:700 11px/1.22 monospace;text-transform:uppercase;border:1px solid #0f1b1d;border-radius:3px;
     background:repeating-linear-gradient(0deg,#fff0 0 2px,#a3c7ce0a 2px 3px),var(--mw-iron);box-shadow:inset 0 1px #93a5a4,0 2px 3px #031013a6;padding:6px 9px}
    .millwheel .mw-bolt{flex:none;width:12px;height:12px;border-radius:50%;background:linear-gradient(45deg,transparent 40%,#222d2f 42% 54%,#ced7d0 55% 57%,transparent 58%),radial-gradient(circle at 32% 26%,#a8b9b9,#556369 55%,#303e42);box-shadow:0 0 0 1px #0d1415,0 1px 1px 1px #a6b8bb}
    .millwheel .mw-count{display:flex;align-items:center;gap:6px}
    .millwheel .mw-count b{background:linear-gradient(#0b1819,#1b2825);box-shadow:0 1px #708789,inset 1px 2px 3px #020b0c;border-radius:3px;color:#ffe4a4;
     padding:4px 6px;font:700 17px/1 monospace;text-shadow:0 0 6px #ffac5577}
    .millwheel .mw-rows{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:7px 0}
    .millwheel .mw-voice{position:relative;display:grid;grid-template-columns:minmax(0,1fr);align-items:center;padding:6px;
      background:linear-gradient(90deg,#0c161a77,transparent 9% 91%,#0c161a77),repeating-linear-gradient(0deg,#a4c5c114 0 1px,transparent 1px 3px),var(--mw-iron);
      border-radius:5px;border:1px solid #101f22;box-shadow:inset 0 2px #829598,inset 0 -2px #112327,0 3px 5px #020e11b8;color:var(--fiber)}
    .millwheel .mw-voice[data-active]{box-shadow:inset 0 2px var(--fiber),inset 0 -2px #0b1f26,0 3px 5px #020e11b8}
    .millwheel .mw-chute{position:relative;isolation:isolate;display:grid;place-items:center;margin:6px 0;
     background:linear-gradient(#071a2095,#0d1c2430 54%,#112d3395),var(--cascade) var(--mw-view) center/cover;
     border-radius:4px;overflow:hidden;box-shadow:inset 0 4px 9px #021115,inset 0 -3px 8px #031116,0 1px #779297}
    .millwheel .mw-chute:before{content:'';position:absolute;inset:0 9%;z-index:-1;
     background:linear-gradient(90deg,transparent,#c5f9ed17 49%,transparent),repeating-linear-gradient(92deg,transparent 0 7px,#bbfff541 7px 8px,transparent 8px 12px);clip-path:polygon(18% 0,82% 0,78% 47%,100% 100%,0 100%,22% 47%)}
    .millwheel .mw-voice[data-muted] .mw-chute{opacity:.54;filter:saturate(.35)}
    .millwheel .mw-band{position:relative;width:min(100%,204px);aspect-ratio:1;margin:3px auto}
    .millwheel .mw-band:before,.millwheel .mw-band:after{content:'';position:absolute;border-radius:50%;inset:5%;background:conic-gradient(#bdc7c4,#456064,#9baaac,#34484c,#b5c8c9,#526262,#c8cfcd,#344447,#bdc7c4);box-shadow:0 4px 7px #011215,0 0 0 1px #071011}
    .millwheel .mw-band:after{inset:9%;background:linear-gradient(90deg,#060f12b5,#0c161aa1),var(--cascade) var(--mw-view) center/cover;box-shadow:inset 0 4px 9px #061217}
    .millwheel .mw-drum{display:block;position:absolute;inset:0;width:100%;height:100%;z-index:1}
    .millwheel .mw-latch,.millwheel .mw-phase{display:flex;align-items:center;justify-content:center;gap:5px}
    .millwheel button{cursor:pointer;min-width:44px;min-height:44px;padding:4px;border:1px solid #0b1819;border-radius:5px;
      background:linear-gradient(#829295 0,#516267 6%,#35484f 48%,#263940 52%,#35484d 87%,#142527 90%);
      color:#f3fcfe;text-shadow:0 1px 1px #17282e;box-shadow:inset 0 1px #c0c7bd,0 2px 3px #041115c2;
      font:700 12px/1.2 Arial,sans-serif;white-space:normal;touch-action:manipulation}
    .millwheel button:focus-visible{outline:2px solid #fff;outline-offset:2px}
    .millwheel button:hover{filter:brightness(1.18)}
    .millwheel button:active{box-shadow:inset 0 3px 4px #0007;transform:translateY(1px)}
    .millwheel .mw-latch{width:100%;text-transform:uppercase;letter-spacing:.08em;flex-wrap:wrap;
      color:#dfe9eb;background:linear-gradient(#35454c,#27393f 48%,#1a292e 52%,#26363c)}
    .millwheel .mw-latch[aria-pressed=true]{color:var(--fiber);background:linear-gradient(#283b43,#1a2c32 48%,#0c181f 52%,#17282e);
      box-shadow:inset 0 1px #91afaf,inset 0 -3px var(--fiber),0 2px 3px #041115c2}
    .millwheel .mw-latch:hover{filter:none;border-color:#d9ebed}
    .millwheel .mw-latch i{height:11px;flex:0 0 11px;border-radius:50%;background:#101b21;
      box-shadow:inset 0 0 0 2px #a2b6bc,0 0 0 1px #071114}
    .millwheel .mw-latch[aria-pressed=true] i{background:radial-gradient(circle at 38% 33%,#fff,var(--fiber) 59%);
      box-shadow:0 0 0 1px #071114,0 0 5px var(--fiber)}
    .millwheel .mw-latch small{color:inherit;font:600 10px monospace;letter-spacing:0}
    .millwheel .mw-phase button{font:bold 20px/1 monospace;flex:1}
    .millwheel .mw-state{display:flex;flex-wrap:wrap;gap:4px;justify-content:space-evenly;align-items:center;
      min-height:30px;background:#0a1519;color:var(--fiber);font:bold 12px/1.3 monospace;box-shadow:0 1px #879a98,inset 0 2px 3px #030a0d;border-radius:3px;padding:4px 1px;margin-bottom:6px}
    .millwheel .mw-state span{color:#cddbd6;font:11px/1.2 monospace}
    .millwheel .mw-scope{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px;margin:5px 0 7px;background:linear-gradient(#06181d,#0e282a);padding:6px;border-radius:3px;box-shadow:inset 0 2px 4px #000b,0 1px #879b9b}
    .millwheel .mw-names{display:grid;grid-template-rows:repeat(4,1fr);align-items:center;font:700 11px/1 monospace;letter-spacing:.06em;text-transform:uppercase}
    .millwheel .mw-roll{display:block;width:100%;height:72px}
    .millwheel .mw-bottom{font-size:11px;letter-spacing:0;text-transform:none}
    .millwheel .mw-bottom button{color:#331d0d;letter-spacing:.025em;text-shadow:0 1px #fbe9c5;padding:5px 12px;
      background:linear-gradient(#fff1c3,#e5ba75 49%,#d79850 50%,#e2ab64 88%,#845123 91%);box-shadow:0 2px 3px #071010,inset 0 1px #fff2ce}
    @container(min-width:496px){.millwheel .mw-rows{grid-template-columns:repeat(4,minmax(0,1fr))}}
    @container(max-width:365px){
      .millwheel .mw-voice{padding:5px 4px}
      .millwheel .mw-head,.millwheel .mw-bottom{padding:5px}
      .millwheel .mw-bolt{display:none}
      .millwheel .mw-rows{gap:4px}
      .millwheel .mw-count{gap:4px;font-size:10px}
      .millwheel .mw-count b{font-size:14px;padding:4px}
      .millwheel .mw-latch{letter-spacing:0;font-size:11px}
      .millwheel .mw-bottom button{padding-inline:6px}
    }
    @container(max-width:221px){.millwheel .mw-rows{grid-template-columns:1fr}}
  </style>
  <div class="mw-head">
    <i class="mw-bolt"></i>
    <span class="mw-count"><b>${steps}</b> steps</span>
    <span class="mw-count"><b>${turns}</b> ${turns === 1 ? 'turn' : 'turns'}</span>
    <span class="mw-count"><b>${notes.length}</b> hits</span>
    <i class="mw-bolt"></i>
  </div>
  <div class="mw-rows">${tracks.map((v, i) => {
    const rotate = (delta: number) => change({ ['rotate' + i]: (v.phase + delta + steps) % steps })
    const label = v.enabled ? 'On' : 'Muted'
    const active = notes.some(
      n => n.note === v.note && v.onsets.has(n.at) && n.at <= now && n.at + n.length > now,
    )
    const current = positions.find(cell => v.pattern[cell]) ?? positions[0] ?? steps - 1
    const width = Math.min(15, 338 / steps)
    const inside = Math.min(11, 183 / steps)
    return html`<div class="mw-voice" style=${'--fiber:' + v.ink + ';--mw-view:' + (i * 29 + 6) + '%'} ?data-muted=${!v.enabled} ?data-active=${active}>
      <button type="button" class="mw-latch" aria-label=${v.name + ' voice, ' + label} aria-pressed=${v.enabled} @click=${() => change({ ['live' + i]: v.enabled ? 0 : 1 })}><i></i>${v.name} <small>${label}</small></button>
      <div class="mw-chute"><div class="mw-band">
       <svg class="mw-drum" aria-hidden="true" viewBox="0 0 192 192" data-cell=${positions.length ? current : -1}>
        <circle cx="96" cy="96" r="83" stroke="#152225" stroke-width="3" fill="none"/>
        <g transform=${'rotate(' + ((-360 * current) / steps) + ' 96 96)'}>
         ${Array.from(
           { length: 8 },
           (_, k) => svg`<g transform=${'rotate(' + 45 * k + ' 96 96)'}>
           <path d="M89 64L92 25H100L103 64Z" fill="#425358" stroke="#12232c" stroke-width="2"/>
           <path d="M92 63L94 26" stroke="#aab4ae" stroke-width="2"/>
           <path d="M96 28V64" stroke="#2a383c" stroke-width="2"/>
         </g>`,
         )}
         <circle cx="96" cy="96" r="64" stroke="#0b1b21" stroke-width="7" fill="none"/>
         <circle cx="96" cy="96" r="62" stroke="#718380" stroke-width="2" fill="none"/>
         ${v.pattern.map(
           (hit, j) => svg`<g transform=${'rotate(' + (j * 360) / steps + ' 96 96)'}>
           <path d=${'M' + (96 - width * 0.56) + ' 14H' + (96 + width * 0.56) + 'L' + (96 + inside * 0.58) + ' 34H' + (96 - inside * 0.58) + 'Z'} fill="#0c181b" stroke="#081012" stroke-width="2"/>
           <path d=${'M' + (96 - width * 0.5) + ' 14H' + (96 + width * 0.5) + 'L' + (96 + inside * 0.5) + ' 32H' + (96 - inside * 0.5) + 'Z'} fill=${hit ? v.ink : '#475c5f'}/>
           <path d=${'M' + (96 - width * 0.51) + ' 15h' + width} stroke=${hit ? '#fffdeb' : '#859998'} stroke-width="2"/>
           <path d=${'M' + (96 - inside * 0.5) + ' 29h' + inside} stroke="#0e2427" opacity=".46" stroke-width="2"/>
           <circle cx="96" cy="38" r="2.4" stroke="#102125" fill=${hit ? v.ink : '#4e6767'}/>
           ${positions.includes(j) ? svg`<path d="M91 8H101L96 13Z" fill="#fff9d6"/>` : null}
         </g>`,
         )}
        </g>
        <circle cx="96" cy="96" r="39" fill="#172529" stroke="#83918c" stroke-width="2"/>
        <circle cx="96" cy="96" r="35" fill="#405155" stroke="#0d1e21" stroke-width="1.5"/>
        ${Array.from(
          { length: 8 },
          (_, k) => svg`<g transform=${'rotate(' + 45 * k + ' 96 96)'}>
          <circle cx="96" cy="64" r="2.6" fill="#1a2a2c"/><circle cx="95.5" cy="63.5" r="1.65" fill="#c6c5aa"/>
        </g>`,
        )}
        <circle cx="96" cy="96" r="28" fill=${active ? v.ink : '#061a20'} stroke=${v.ink}/>
        <text x="96" y="105" text-anchor="middle" font-size="28" font-family="monospace" font-weight="800" fill=${active ? '#132524' : v.ink}>${v.count}</text>
        <path d="M85 2H107L96 15Z" fill=${positions.length ? '#fff5c7' : '#6e7875'} stroke="#213331" stroke-width="2"/>
        <path d="M4 183Q14 175 24 183T44 183T64 183M128 183Q138 175 148 183T168 183T188 183" stroke="#a0f3e8" stroke-opacity=".65" stroke-width="1.5" fill="none"/>
        ${active ? svg`<path d="M21 169l-9-14M32 171l-3-9M37 182l-17-5M171 169l9-14M160 171l3-9M155 182l17-5" stroke="#d9fff4" stroke-linecap="round" stroke-width="3"/>` : null}
       </svg>
      </div></div>
      <div class="mw-state"><span>${v.valid ? 'Key ' + v.note : 'Out of range'}</span> +${v.phase}</div>
      <div class="mw-phase"><button type="button" title="Earlier" aria-label=${'Rotate ' + v.name + ' earlier'} @click=${() => rotate(-1)}>−</button><button type="button" title="Later" aria-label=${'Rotate ' + v.name + ' later'} @click=${() => rotate(1)}>+</button></div>
    </div>`
  })}</div>
  <div class="mw-scope">
    <div class="mw-names">${tracks.map(v => html`<span style=${'color:' + v.ink}>${v.name}</span>`)}</div>
    <svg class="mw-roll" viewBox="0 0 480 72" preserveAspectRatio="none" role="img" aria-label="Resulting rhythm across the host loop">
      ${Array.from({ length }, (_, j) => svg`<path d=${'M' + (480 * j) / length + ' 0V72'} stroke=${j % 4 ? '#22413e' : '#56716b'} stroke-width=".8"/>`)}
      ${tracks.map(
        (v, i) => svg`<path d=${'M0 ' + (9 + i * 18) + 'H480'} stroke="#2b4748"/>
      ${
        v.enabled
          ? notes
              .filter(n => v.note === n.note && v.onsets.has(n.at))
              .map(
                n => svg`<g transform=${'translate(' + (480 * n.at) / length + ' ' + (4 + i * 18) + ')'}>
        <rect width=${Math.max(1, (480 * n.length) / length)} height="10" rx="1" fill=${v.ink} opacity=${0.4 + n.velocity / 212}/>
        <rect width="1.5" height="10" fill="#fefae7"/>
      </g>`,
              )
          : null
      }`,
      )}
      ${tick >= 0 ? svg`<path d=${'M' + (480 * now) / length + ' 0V72'} stroke="#fffce1" stroke-width="1.6"/>` : null}
    </svg>
  </div>
  <div class="mw-bottom"><span>${markers.size} distinct onsets</span><button type="button" @click=${spin}>Spin all phases</button></div>
  </section>`
}
export const device: Device = {
  id: 'millwheel',
  title: 'Millwheel',
  kind: 'generator',
  accent: '#ffd986',
  surface: '#0b242b',
  help: 'Each wheel spreads its hits evenly. The centre shows hits per turn. Rotate one voice or spin all phases. Extra turns wrap into the host loop. Coincident notes keep the stronger velocity.',
  dials: dials.map(field => (/^(live|rotate)\d$/.test(field.key) ? { ...field, advanced: true } : field)),
  face,
  process: (p, score: Score) => ({ notes: schedule(p, score.length).notes }),
  presets: [
    { name: 'Estuary', patch: {} },
    {
      name: 'Seven paddles',
      patch: {
        steps: 7,
        turns: 3,
        pulses0: 2,
        pulses1: 3,
        pulses2: 5,
        pulses3: 1,
        rotate1: 2,
        rotate2: 3,
        rotate3: 6,
        division: 1,
        gate: 43,
      },
    },
    {
      name: 'Chiming gears',
      patch: {
        steps: 13,
        turns: 2,
        pulses0: 2,
        pulses1: 4,
        pulses2: 3,
        pulses3: 6,
        note0: 48,
        note1: 55,
        note2: 62,
        note3: 70,
        rotate1: 6,
        rotate3: 11,
        division: 2,
        gate: 95,
      },
    },
    {
      name: 'Slow axle',
      patch: {
        steps: 8,
        turns: 1,
        division: 3,
        pulses0: 2,
        pulses1: 3,
        pulses2: 1,
        live3: 0,
        gate: 30,
        rotate2: 5,
      },
    },
  ],
}

import type { AudioFrame, Device, Face, Hit, Patch } from '@waterfallmusic/sdk/devices/types'

const tau = Math.PI * 2
const scales = [
  [0, 7],
  [0, 3, 5, 7, 10],
  [0, 2, 4, 7, 9],
]
const classes = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']

function pitches(p: Patch) {
  return p.voicing === 4 ? classes.flatMap((_, i) => (p['bell' + i] ? [i] : [])) : scales[p.voicing! - 1]
}

type Strike = 'anchor' | 'ghost' | 'reply' | 'rest'
interface Cell {
  lane: number
  step: number
  strike: Strike
  collision: boolean
  hits: Hit[]
}

// A draw has an address. Editing one drum never advances the random stream of the other.
function draw(seed: number, lane: number, step: number, stream: number) {
  let x = Math.imul(seed, 0x9e3779b1) ^ (lane << 9) ^ (step << 4) ^ stream
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

// Mapping sources can interpolate between integer steps, including menu positions.
function controls(values: Patch) {
  const p: Patch = {}
  for (const { key, min, max, step, value } of device.dials) {
    const raw = values[key] ?? value
    p[key] = Math.min(max, Math.max(min, min + step * Math.round((raw - min) / step)))
  }
  return p
}

function pattern(p: Patch, length: number) {
  const scale = pitches(p)
  const cells: Cell[] = []
  const notes: Hit[] = []
  for (let step = 0; step < length; step++) {
    for (let lane = 0; lane < 2; lane++) {
      const period = lane ? p.backbeat! : p.pulse!
      const orbit = lane ? p.snareOrbit! : p.kickOrbit!
      const shift = lane ? p.snareShift! : p.kickShift!
      const split = lane ? p.snareSplit! : p.kickSplit!
      const level = lane ? p.snareReply! : p.kickReply!
      const anchor = period > 0 && step % period === (lane ? Math.floor(period / 2) : 0)
      const candidate = period > 0 && (step - shift) % orbit === 0
      const random = (stream: number) => draw(p.seed!, lane, step, stream)
      const cell: Cell = { lane, step, strike: 'rest', collision: anchor && candidate, hits: [] }
      cells.push(cell)
      if (anchor) cell.strike = 'anchor'
      else if (candidate && random(0) >= (split + 100) / 200) cell.strike = 'ghost'
      else if (candidate && level > 0 && (!scale || scale.length)) cell.strike = 'reply'
      else continue

      const reply = cell.strike === 'reply'
      let note = lane ? 38 : 36
      if (reply) {
        // Spread the registers outwards so simultaneous replies never share a key.
        const register = lane ? 1 + p.snareHigh! : -p.kickLow!
        note = scale
          ? 60 + 12 * (p.lift! + register) + scale[Math.floor(random(1) * scale.length)]!
          : lane
            ? 42
            : 39
      }
      const strength = anchor ? (lane ? 103 : 116) : 66 + Math.floor(random(2) * 27)
      const repeats = cell.strike === 'ghost' ? p.roll! : 1
      for (let i = 0; i < repeats; i++) {
        const hit = {
          at: step + i / repeats,
          length: (anchor ? 0.8 : 0.55) / repeats,
          note,
          velocity: Math.max(1, Math.round(strength * (reply ? level / 100 : 1) * 0.77 ** i)),
        }
        Object.assign(hit, { lane, articulation: cell.strike })
        cell.hits.push(hit)
        notes.push(hit)
      }
    }
  }
  notes.sort((a, b) => a.at - b.at || a.note - b.note)
  return { cells, notes }
}

function sound(p: Patch, frame: AudioFrame) {
  const { left, right, rate, root, opening } = frame
  left.fill(0)
  right.fill(0)
  const frames = Math.min(left.length, right.length)
  // A repeating pass rings on past its end, for at most one more pass.
  const end = opening ? 2 * frames : frames
  const wetL = opening ? new Float32Array(end) : left
  const wetR = opening ? new Float32Array(end) : right
  // Held pitch offsets follow the score clock even as a bell rings across a boundary.
  const period = (p.hold! * rate * 15) / frame.tempo
  const glide = p.slew! / 100
  const offsets = [0, 1].map(lane =>
    Array.from(
      { length: Math.ceil(frame.length / p.hold!) + 1 },
      (_, i) => 2 ** (((draw(p.seed!, lane, i, 4) * 2 - 1) * p.wander!) / 1200),
    ),
  )
  const notes = frame.scheduled ? frame.notes : pattern(p, frame.length).notes
  for (const hit of notes) {
    const reply = hit.articulation === 'reply'
    const pitched = reply && p.voicing !== 0
    const snare = hit.lane === 1
    const kick = !reply && !snare
    const motion = pitched && p.wander ? offsets[snare ? 1 : 0] : undefined
    const start = Math.round((hit.at * rate * 15) / frame.tempo)
    const duration = p.tail! * 0.001 * (pitched ? 1.35 : reply ? (snare ? 0.33 : 0.64) : snare ? 0.78 : 1)
    const count = Math.min(end - start, Math.ceil(duration * rate))
    const base = root * 2 ** ((hit.note - 69) / 12)
    const hz = Math.min(rate * 0.18, base * (kick ? 0.8 : pitched ? 1 : reply ? 2.8 : 2.25))
    const pan = (snare ? 1 : -1) * (reply ? 0.43 : 0.08)
    const amp = (hit.velocity / 127) * (reply ? 0.32 : 0.54)
    const leftGain = amp * Math.sqrt(1 - pan)
    const rightGain = amp * Math.sqrt(1 + pan)
    const noiseRate = 1 - Math.exp((-tau * (kick ? 1400 : pitched ? 3300 : 6800)) / rate)
    const hpRate = 1 - Math.exp((-tau * (snare && reply ? 4100 : 1150)) / rate)
    const sweepRate = Math.exp(-(kick ? 100 : 180) / rate)
    const phaseStep = (tau * hz) / rate
    let sweep = pitched ? 0.015 : kick ? 2.85 : 0.5
    let phase = 0
    let slow = 0
    let fast = 0
    let noise = Math.floor(draw(p.seed!, hit.lane ?? 0, Math.floor(hit.at), 3) * 4294967296)
    for (let i = 0; i < count; i++) {
      const t = i / rate
      // A fresh burst drives the head. Two low passes form a narrow noise band.
      noise = (Math.imul(noise, 1664525) + 1013904223) >>> 0
      fast += noiseRate * (noise / 2147483648 - 1 - fast)
      slow += hpRate * (fast - slow)
      const grit = fast - slow
      const skin = Math.sin(phase)
      let ratio = 1
      if (motion) {
        const clock = (start + i) / period
        const index = Math.min(Math.floor(clock), motion.length - 1)
        ratio = motion[index]!
        if (index > 0 && clock - index < glide) {
          const u = (clock - index) / glide
          ratio += (motion[index - 1]! - ratio) * (1 - u * u * (3 - 2 * u))
        }
      }
      phase += motion ? Math.min(tau * 0.18, phaseStep * (1 + sweep) * ratio) : phaseStep * (1 + sweep)
      sweep *= sweepRate
      const life = 1 - t / duration
      const envelope = life * life * Math.min(1, t * 1700, ((count - 1 - i) * 450) / rate)
      let sample: number
      if (kick) sample = skin + 0.44 * grit * sweep
      else if (pitched) sample = skin * 0.72 + Math.sin(phase * 2.61) * 0.27 * life + 0.6 * grit * life
      else if (!reply) sample = 0.62 * skin * life + grit * 1.36
      else if (snare) sample = grit * 3.4
      else {
        const burst = t < 0.028 ? 0.55 + 0.45 * Math.cos(t * tau * 88) : 0.42
        sample = (2.3 * grit + 0.25 * skin) * burst
      }
      wetL[start + i] = wetL[start + i]! + sample * envelope * leftGain
      wetR[start + i] = wetR[start + i]! + sample * envelope * rightGain
    }
  }
  // A rounded bend mixes in at the sum, with a fixed ceiling for coincident hits.
  const bend = p.bend! / 100
  const finish = (x: number) => 0.86 * Math.tanh((1 - bend) * x + bend * Math.sin(3.8 * x) * 0.69)
  for (let i = 0; i < frames; i++) {
    const l = wetL[i]!,
      r = wetR[i]!
    if (opening) {
      opening.left[i] = finish(l)
      opening.right[i] = finish(r)
    }
    left[i] = finish(opening ? l + wetL[frames + i]! : l)
    right[i] = finish(opening ? r + wetR[frames + i]! : r)
  }
}

function panel({ html, svg, patch: p, change, length, tick }: Face) {
  const { cells, notes } = pattern(p, length)
  const position = Math.floor(tick) % length
  const scale = pitches(p) ?? []
  const toggle = (degree: number) => {
    // Start editing from the notes the player hears, including factory scales.
    const patch: Patch = { voicing: 4 }
    classes.forEach((_, i) => {
      patch['bell' + i] = Number(scale.includes(i) !== (i === degree))
    })
    change(patch)
  }
  const wheel = cells.map(({ lane, step, strike, collision, hits }) => {
    const color = lane ? '#ffb776' : '#75f4e1'
    const radius = lane ? 72 : 102
    const angle = (360 * step) / length
    const active = position === step
    return svg`<g transform="rotate(${angle}) translate(0 ${-radius})">
      <circle r="8" fill="#0b222b" stroke=${active ? '#ffffff' : '#355062'} stroke-width=${active ? 2 : 1}></circle>
      ${
        strike === 'anchor'
          ? svg`<circle r="5.5" fill=${color}></circle>`
          : strike === 'reply'
            ? svg`<path d="M0 -5L5 0L0 5L-5 0Z" fill="#f9eaa4"></path>`
            : strike === 'ghost'
              ? hits.map(
                  (_, i) =>
                    svg`<rect x=${(i - (hits.length - 1) / 2) * 3 - 1} y="-4" width="2" height="8" fill=${color}></rect>`,
                )
              : null
      }
      ${collision ? svg`<path d="M-4 -11L0 -15L4 -11" fill="none" stroke=${color} stroke-width="2"></path>` : null}
    </g>`
  })
  const lanes = ['Kick', 'Snare'].map((name, lane) => {
    const orbit = lane ? p.snareOrbit! : p.kickOrbit!
    const key = lane ? 'snareShift' : 'kickShift'
    const phase = p[key]! % orbit
    const muted = lane ? !p.backbeat : !p.pulse
    const shift = (amount: number) => change({ [key]: (phase + amount + orbit) % orbit })
    return html`<div class="rainweir-lane">
      <strong>${name} accents</strong>
      <div>
        <button type="button" aria-label=${'Shift ' + name + ' accents earlier'} ?disabled=${muted || orbit === 1} @click=${() => shift(-1)}>−</button>
        <span>${muted ? 'Off' : '+' + phase + ' / ' + orbit}</span>
        <button type="button" aria-label=${'Shift ' + name + ' accents later'} ?disabled=${muted || orbit === 1} @click=${() => shift(1)}>+</button>
      </div>
    </div>`
  })
  return html`<style>
  .rainweir-face {
    container-type:inline-size;
    color:#effbf8;
    font: 13px/1.3 ui-monospace, monospace;
    font-variant-numeric:tabular-nums;
    background:radial-gradient(ellipse at 30% 45%,#173f47,#0a1926 70%);
    border:1px solid #3b6568;
    border-radius:10px;
    padding:10px;
  }
  .rainweir-face .rainweir-body {display:grid; grid-template-columns:minmax(0,1.25fr) minmax(158px,1fr); gap:12px; align-items:center}
  .rainweir-face .rainweir-scope {display:block;width:100%;max-width:292px;margin:auto;aspect-ratio:1; height:auto}
  .rainweir-face .rainweir-keys {display:grid;gap:12px;min-width:0}
  .rainweir-face .rainweir-lane {color:#75f4e1;text-align:center}
  .rainweir-face .rainweir-lane:nth-child(2) {color:#ffb776}
  .rainweir-face .rainweir-lane div {display:grid;grid-template-columns:44px 1fr 44px;gap:3px;align-items:center;margin-top:3px}
  .rainweir-face .rainweir-lane span {color:#effbf8;white-space:nowrap}
  .rainweir-face button {
    box-sizing:border-box; min-height:44px;min-width:44px; padding:0; color:inherit;
    background:linear-gradient(#274355,#142b37); border:1px solid currentColor; border-radius:6px;
    font:bold 21px ui-monospace,monospace; cursor:pointer;touch-action:manipulation
  }
  .rainweir-face button:disabled {opacity:.45;cursor:default}
  .rainweir-face button:enabled:hover {background:#325666}
  .rainweir-face button:enabled:active {background:#12202b}
  .rainweir-face button:focus-visible {outline:2px solid white;outline-offset:2px}
  .rainweir-face button.rainweir-recast {font-size:13px;color:#f9eaa4}
  .rainweir-face .rainweir-key {display:flex;gap:6px 12px;flex-wrap:wrap;justify-content:center;color:#d1e0de;font-size:12px;padding-top:9px}
  .rainweir-face .rainweir-notes {display:grid;gap:4px;grid-template-columns:repeat(6,minmax(44px,1fr));margin-top:6px}
  .rainweir-face .rainweir-notes button {font-size:14px;color:#98b0bd}
  .rainweir-face .rainweir-notes button[aria-pressed=true] {color:#16252c;background:#fae496;border-color:#fffae7}
  .rainweir-face .rainweir-notes button:hover {box-shadow:inset 0 0 0 2px #fff}
  @container(min-width:580px) {
    .rainweir-face .rainweir-notes {grid-template-columns:repeat(12,1fr)}
  }
  @container(max-width:295px) {
    .rainweir-face .rainweir-notes {grid-template-columns:repeat(4,1fr)}
  }
  @container(max-width:360px) {
    .rainweir-face .rainweir-body {grid-template-columns:1fr;gap:4px}
    .rainweir-face .rainweir-scope {max-width:212px}
    .rainweir-face .rainweir-keys {gap:8px}
    .rainweir-face .rainweir-lane div {max-width:220px;margin:3px auto 0}
  }
  </style>
  <section class="rainweir-face" aria-label="Rain Weir drum patterns">
    <div class="rainweir-body">
    <svg class="rainweir-scope" viewBox="-123 -123 246 246" role="img" aria-label=${'Kick outside and snare inside. ' + notes.length + ' strikes, ' + cells.filter(c => c.collision).length + ' overlaps'}>
      <circle r="121" stroke="#345862" fill="#081923"></circle>
      ${[102, 87, 72, 51].map(r => svg`<circle r=${r} fill="none" stroke="#2d5060" stroke-dasharray=${r === 87 ? '1 5' : 'none'}></circle>`)}
      ${position >= 0 ? svg`<path d="M-1 -55 L-7 -118 H7 L1 -55Z" fill="#d4fcf7" opacity="0.27" transform="rotate(${(360 * position) / length})"></path>` : null}
      ${wheel}
      <g text-anchor="middle" fill="#e4fdf5">
        <path d="M-29 -22Q-22 -30 -15 -22T0 -22T15 -22T29 -22" stroke="#75f4e1" stroke-width="2" fill="none"></path>
        <text y="10" font-size="28" font-weight="700">${notes.length}</text>
        <text y="28" font-size="11" letter-spacing="1.5">STRIKES</text>
      </g>
    </svg>
    <div class="rainweir-keys">${lanes}
      <button class="rainweir-recast" type="button" @click=${() => change({ seed: (p.seed! % 999) + 1 })}>Next seed · ${p.seed}</button>
    </div></div>
    <div class="rainweir-key"><span>● Pulse</span><span>┃ Accent</span><span>◆ Reply</span><span>⌃ Overlap</span></div>
    <div class="rainweir-key">${p.voicing === 0 ? 'Choose a note to switch to bells' : scale.length ? 'Bell notes' : 'Bells muted · choose a note'}</div>
    <div class="rainweir-notes" role="group" aria-label="Reply pitch classes">
      ${classes.map((name, i) => html`<button type="button" aria-pressed=${String(scale.includes(i))} aria-label=${'Bell ' + name.replace('♯', ' sharp')} @click=${() => toggle(i)}>${name}</button>`)}
    </div>
  </section>`
}

export const device: Device = {
  id: 'rainweir',
  title: 'Rain Weir',
  kind: 'generator',
  rings: true,
  surface: '#0a1926',
  accent: '#75f4e1',
  help: 'Replaces this channel’s step notes. The outer ring holds the kick and the inner ring holds the snare. Shift the accents around each pulse. Higher splits favor replies. Set Snare period to zero to mute it. Tap notes to make a custom bell scale. Wander shifts the bells every Hold interval and Slew smooths each shift.',
  dials: [
    { key: 'pulse', label: 'Kick period', min: 1, max: 16, step: 1, value: 4, unit: 'steps' },
    { key: 'kickOrbit', label: 'Kick spacing', min: 1, max: 16, step: 1, value: 7, unit: 'steps' },
    { key: 'kickShift', label: 'Kick shift', min: 0, max: 15, step: 1, value: 0, unit: 'steps' },
    { key: 'kickSplit', label: 'Kick split', min: -100, max: 100, step: 1, value: 0, unit: '%' },
    { key: 'backbeat', label: 'Snare period', min: 0, max: 16, step: 1, value: 8, unit: 'steps' },
    { key: 'snareOrbit', label: 'Snare spacing', min: 1, max: 16, step: 1, value: 4, unit: 'steps' },
    { key: 'snareShift', label: 'Snare shift', min: 0, max: 15, step: 1, value: 1, unit: 'steps' },
    { key: 'snareSplit', label: 'Snare split', min: -100, max: 100, step: 1, value: 10, unit: '%' },
    { key: 'kickReply', label: 'Kick replies', min: 0, max: 100, step: 1, value: 75, unit: '%' },
    { key: 'snareReply', label: 'Snare replies', min: 0, max: 100, step: 1, value: 75, unit: '%' },
    { key: 'roll', label: 'Accent strikes', min: 1, max: 3, step: 1, value: 1 },
    {
      key: 'voicing',
      label: 'Reply sound',
      min: 0,
      max: 4,
      step: 1,
      value: 2,
      choices: ['Clap and hat', 'Fifths', 'Minor bells', 'Major bells', 'Custom bells'],
    },
    { key: 'lift', label: 'Bell octave', min: 0, max: 2, step: 1, value: 1 },
    {
      key: 'kickLow',
      label: 'Kick bells',
      min: 0,
      max: 1,
      step: 1,
      value: 0,
      choices: ['Normal', 'Octave down'],
    },
    {
      key: 'snareHigh',
      label: 'Snare bells',
      min: 0,
      max: 1,
      step: 1,
      value: 0,
      choices: ['Normal', 'Octave up'],
    },
    { key: 'wander', label: 'Wander', min: 0, max: 200, step: 1, value: 0, unit: 'cents' },
    { key: 'hold', label: 'Hold', min: 1, max: 16, step: 1, value: 2, unit: 'steps' },
    { key: 'slew', label: 'Slew', min: 0, max: 100, step: 1, value: 35, unit: '%' },
    { key: 'seed', label: 'Seed', min: 1, max: 999, step: 1, value: 2 },
    { key: 'tail', label: 'Decay', min: 40, max: 500, step: 5, value: 220, unit: 'ms' },
    { key: 'bend', label: 'Wave bend', min: 0, max: 100, step: 1, value: 24, unit: '%' },
    ...classes.map((name, i) => ({
      key: 'bell' + i,
      label: 'Custom ' + name,
      min: 0,
      max: 1,
      step: 1,
      value: Number([0, 2, 5, 7, 11].includes(i)),
      choices: ['Off', 'On'],
    })),
  ],
  presets: [
    { name: 'Cistern', patch: { pulse: 4, kickOrbit: 7, backbeat: 8, snareOrbit: 4, voicing: 2, seed: 2 } },
    {
      name: 'Broken banks',
      patch: {
        pulse: 5,
        kickOrbit: 2,
        kickShift: 1,
        kickSplit: -35,
        backbeat: 6,
        snareOrbit: 4,
        snareShift: 0,
        snareSplit: 50,
        kickReply: 88,
        snareReply: 82,
        roll: 2,
        voicing: 0,
        seed: 92,
        tail: 110,
        bend: 48,
      },
    },
    {
      name: 'Glass reeds',
      patch: {
        pulse: 8,
        kickOrbit: 3,
        kickShift: 1,
        kickSplit: 100,
        backbeat: 0,
        kickReply: 100,
        voicing: 3,
        lift: 2,
        seed: 73,
        tail: 475,
        bend: 10,
      },
    },
    {
      name: 'Sluice',
      patch: {
        pulse: 4,
        kickOrbit: 7,
        kickSplit: -100,
        backbeat: 8,
        snareOrbit: 5,
        snareShift: 1,
        snareSplit: -50,
        kickReply: 0,
        snareReply: 0,
        roll: 3,
        voicing: 0,
        seed: 404,
        tail: 85,
        bend: 57,
      },
    },
    {
      name: 'Copper mist',
      patch: {
        pulse: 6,
        kickOrbit: 2,
        kickShift: 1,
        kickSplit: 80,
        backbeat: 8,
        snareOrbit: 3,
        snareShift: 2,
        snareSplit: 100,
        voicing: 4,
        kickLow: 1,
        snareHigh: 1,
        lift: 0,
        wander: 88,
        hold: 2,
        slew: 70,
        seed: 314,
        tail: 380,
        bend: 15,
      },
    },
  ],
  process: (patch, score) => ({ notes: pattern(controls(patch), score.length).notes }),
  render: (patch, frame) => sound(controls(patch), frame),
  face: state => panel({ ...state, patch: controls(state.patch) }),
}

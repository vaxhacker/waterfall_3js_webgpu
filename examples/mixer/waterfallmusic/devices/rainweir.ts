import { recording, readTake } from '@waterfallmusic/sdk/devices/tape'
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
    const take = recording(pitched ? 12 : reply ? (snare ? 6 : 7) : kick ? 4 : 14)
    const speed = (take.rate / rate) * (pitched ? base / 523.25 : root / 440)
    let position = 0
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
      sample = 1.5 * readTake(take, position) + 0.32 * sample
      position += speed * ratio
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
  const colors = ['#71ffde', '#ffb55d']
  const wheel = cells.map(({ lane, step, strike, collision, hits }) => {
    const color = colors[lane]!
    const radius = lane ? 72 : 102
    const angle = (360 * step) / length
    const edge = position === step ? '#ffffff' : lane ? '#b68d5e' : '#5c9e98'
    const stroke = position === step ? 2 : 1
    return svg`<g transform="rotate(${angle}) translate(0 ${-radius})">
      ${
        lane
          ? svg`<rect x="-7" y="-7" width="14" height="14" rx="2" fill="#1a1914" stroke=${edge} stroke-width=${stroke}/>`
          : svg`<circle r="8" fill="#061d1d" stroke=${edge} stroke-width=${stroke}/>`
      }
      ${
        strike === 'anchor'
          ? svg`<circle r="5.5" fill=${color}/><circle cy="-2.4" r="2.1" fill="#fff" opacity=".8"/>`
          : strike === 'reply'
            ? svg`<path d="M0 -6L5 0L0 6L-5 0Z" fill="#fff693"/>`
            : strike === 'ghost'
              ? hits.map(
                  (_, i) =>
                    svg`<rect x=${(i - (hits.length - 1) / 2) * 3 - 1} y="-4" width="2" height="8" fill=${color}/>`,
                )
              : null
      }
      ${collision ? svg`<path d="M-4 -11L0 -15L4 -11" fill="none" stroke=${color} stroke-width="2"/>` : null}
    </g>`
  })
  const lanes = ['Kick', 'Snare'].map((name, lane) => {
    const orbit = lane ? p.snareOrbit! : p.kickOrbit!
    const key = lane ? 'snareShift' : 'kickShift'
    const phase = p[key]! % orbit
    const muted = lane ? !p.backbeat : !p.pulse
    const shift = (amount: number) => change({ [key]: (phase + amount + orbit) % orbit })
    return html`<div class="rainweir-lane" style=${'--rw:' + colors[lane]}>
      <div class="rw-name"><i></i>${name} accents <small>${lane ? 'Inner' : 'Outer'}</small></div>
      <div class="rw-controls">
        <button type="button" aria-label=${'Shift ' + name + ' accents earlier'} ?disabled=${muted || orbit === 1} @click=${() => shift(-1)}>−</button>
        <div class="rw-shift">
          <output>${muted ? 'Off' : '+' + phase + ' / ' + orbit}</output>
          <div class="rw-nodes" aria-hidden="true">
          ${cells.filter(c => c.lane === lane).map(c => html`<i data-hit=${c.strike} ?data-fire=${c.step === position}></i>`)}
          </div>
        </div>
        <button type="button" aria-label=${'Shift ' + name + ' accents later'} ?disabled=${muted || orbit === 1} @click=${() => shift(1)}>+</button>
      </div>
    </div>`
  })
  return html`<style>
  .rainweir-face {
    container-type:inline-size;
    --rw:#71ffde;
    border-radius:14px;
    background:linear-gradient(120deg,#426060,#132c2d 50%,#213936 85%,#58716a);
    padding:clamp(7px,1.5cqi,16px);
    box-shadow:inset 0 1px #bad3c7,inset 0 -3px #081a19,0 4px 6px #0005;
    font:700 13px/1.3 Arial,sans-serif;
    color:#fff5db;
  }
  .rainweir-face .rainweir-body {
    display:grid;
    grid-template-columns:minmax(0,1.3fr) minmax(208px,1fr);
    background:#0d2221;
    border:1px solid #091b1a;
    box-shadow:0 1px #95ac95;
    border-radius:10px;
    overflow:hidden;
  }
  .rainweir-face .rw-basin {
    padding:14px;
    background:linear-gradient(90deg,#123a3970,transparent 48%,#0d2221de),
      linear-gradient(#02191b4d,transparent 44%,#011a1c6b),var(--cascade) center 50%/cover,#104745;
    display:grid; place-items:center; min-width:0
  }
  .rainweir-face .rainweir-scope {
    display:block; width:100%; height:auto; aspect-ratio:1;
    border-radius:50%;
    border:1px solid #1b1306;
    box-shadow:0 3px 7px 3px #001110bb,inset 0 2px #fffbce;
  }
  .rainweir-face .rw-window {
    width:min(100%,304px);
    padding:5px;
    border-radius:50%;
    background:conic-gradient(from 55deg,#bb8f5a,#47351b,#fcdfa5,#836438,#ffe2a6,#936830,#ddc885,#65482b,#bb8f5a);
    box-shadow:0 5px 14px #000c,inset 0 1px #fff3bb,inset 0 -3px #3f2a14;
  }
  .rainweir-face .rw-window svg {
    background:radial-gradient(circle at 34% 18%,#defef424,transparent 48%),radial-gradient(circle,#0d3333 0 30%,#082321 31% 68%,transparent 69%)
  }
  .rainweir-face .rainweir-keys {
    display:grid;
    gap:10px;
    align-content:center;
    padding:clamp(7px,2cqi,18px);
    background:linear-gradient(90deg,transparent,#0003),repeating-linear-gradient(#ffffff08 0 1px,transparent 1px 3px);
  }
  .rainweir-face .rw-name {
    display:flex;align-items:center;gap:7px;
    color:var(--rw);font-size:14px;letter-spacing:.03em;
  }
  .rainweir-face .rw-name i {width:10px;height:10px;border-radius:50%;border:2px solid currentColor}
  .rainweir-face .rainweir-lane:nth-child(2) .rw-name i {border-radius:2px}
  .rainweir-face .rw-name small {margin-left:auto;font:700 11px monospace;text-transform:uppercase;letter-spacing:.1em}
  .rainweir-face .rw-controls {
    display:grid;grid-template-columns:48px minmax(0,1fr) 48px;
    gap:5px;margin-top:5px;padding:4px;border-radius:24px;
    background:#031514;
    box-shadow:inset 0 2px 4px #000,0 1px #68918a;
  }
  .rainweir-face button {
    position:relative;min-width:0;min-height:46px;padding:0;
    touch-action:manipulation;cursor:pointer;
    font:900 24px Arial,sans-serif;
    color:#102120;border-radius:50%;border:1px solid #121b19;
    background:linear-gradient(#fffeea,#c0c0a7 68%,#929478);
    box-shadow:inset 0 2px #fff8,inset 0 -4px #545e50,0 2px 4px #0009;
  }
  .rainweir-face .rw-controls button {color:var(--rw);background:linear-gradient(#51706b,#1d3939 68%,#162626);box-shadow:inset 0 2px #99afa6,inset 0 -3px #051e1d}
  .rainweir-face .rw-shift {display:grid;align-content:center;gap:5px;min-width:0}
  .rainweir-face .rw-shift output {text-align:center;color:var(--rw);font:700 clamp(13px,3cqi,20px)/1 monospace;white-space:nowrap;text-shadow:0 0 6px color-mix(in srgb,var(--rw) 38%,transparent)}
  .rainweir-face .rw-nodes {display:flex;gap:2px;align-items:end;height:10px}
  .rainweir-face .rw-nodes i {flex:1;height:100%;background:var(--rw);border-radius:2px}
  .rainweir-face .rw-nodes i[data-hit=rest] {height:30%;background:#4f6661}
  .rainweir-face .rw-nodes i[data-hit=reply] {height:70%;background:#fff38f}
  .rainweir-face .rw-nodes i[data-hit=ghost] {height:55%}
  .rainweir-face .rw-nodes i[data-fire] {outline:1px solid white;outline-offset:1px}
  .rainweir-face button.rainweir-recast {
    border-radius:7px;
    background:linear-gradient(#ffebb6,#d1aa71 73%,#815329);
    color:#34260e;min-height:44px;
    font:700 13px monospace;
    margin-top:3px;
    box-shadow:inset 0 1px #fff9dd,inset 0 -3px #562f13,0 2px 5px #0009;
  }
  .rainweir-face .rainweir-key {
    display:flex;align-items:center;justify-content:center;flex-wrap:wrap;
    padding-top:9px;gap:5px 14px;
    color:#ebf9ea;font:700 12px/1.2 Arial,sans-serif;
  }
  .rainweir-face .rainweir-key b {font-size:12px;color:#fff196}
  .rainweir-face .rainweir-notes {
    display:grid;gap:4px;grid-template-columns:repeat(12,minmax(0,1fr));margin-top:9px;
    align-items:start;padding:5px;border-radius:6px;
    background:#061616;box-shadow:0 1px #58817c,inset 0 2px 4px #020c0d;
  }
  .rainweir-face .rainweir-notes button {
    min-height:56px;padding-top:11px;
    font-size:14px;border-radius:3px 3px 6px 6px;
  }
  .rainweir-face .rainweir-notes button[data-sharp] {
    color:#eff8ed;min-height:48px;background:linear-gradient(#3c4f4e,#162829);
    box-shadow:inset 0 2px #647979,inset 0 -4px #0009;
  }
  .rainweir-face .rainweir-notes button:before {
    content:"";display:block;position:absolute;top:6px;left:calc(50% - 4px);width:8px;height:8px;
    background:#1d2625;box-shadow:inset 0 2px #0008,0 1px #fff5;border-radius:50%;
  }
  .rainweir-face .rainweir-notes button[aria-pressed=true] {
    color:#301800;background:linear-gradient(#ffecab,#f5b754);
    box-shadow:inset 0 2px #fff8,inset 0 -4px #996323;
  }
  .rainweir-face .rainweir-notes button[aria-pressed=true]:before {
    background:#fffacd;box-shadow:0 0 0 2px #ae6b25,0 0 8px 3px #fffcbd
  }
  .rainweir-face button:disabled {opacity:.48;cursor:default}
  .rainweir-face button:enabled:hover {border-color:white;filter:brightness(1.1)}
  .rainweir-face button:enabled:active {transform:translateY(2px)}
  .rainweir-face button:focus-visible {outline:2px solid white;outline-offset:1px}
  @container(max-width:555px) {
    .rainweir-face .rainweir-notes {grid-template-columns:repeat(6,minmax(0,1fr))}
    .rainweir-face .rainweir-notes button {min-height:47px}
    .rainweir-face .rainweir-notes button[data-sharp] {min-height:44px}
  }
  @container(max-width:455px) {
    .rainweir-face .rainweir-body {grid-template-columns:1fr}
    .rainweir-face .rw-basin {padding:8px;background-position:center}
    .rainweir-face .rw-window {max-width:215px}
    .rainweir-face .rainweir-keys {gap:6px}
    .rainweir-face .rainweir-lane {display:grid;grid-template-columns:70px 1fr;align-items:center;gap:7px}
    .rainweir-face .rw-name {display:block;font-size:12px;letter-spacing:0}
    .rainweir-face .rw-name i {display:inline-block;vertical-align:middle;margin-right:4px}
    .rainweir-face .rw-name small {display:block;font-size:10px}
    .rainweir-face .rw-controls {margin-top:0;padding:2px;grid-template-columns:42px 1fr 42px}
    .rainweir-face .rw-controls button {min-height:42px}
  }
  @container(max-width:257px) {
    .rainweir-face .rainweir-lane {display:block}
    .rainweir-face .rw-name {display:flex}
    .rainweir-face .rw-controls {margin-top:4px}
    .rainweir-face .rainweir-notes {grid-template-columns:repeat(4,minmax(0,1fr))}
  }
  </style>
  <section class="rainweir-face" aria-label="Rain Weir drum patterns">
    <div class="rainweir-body">
      <div class="rw-basin"><div class="rw-window">
        <svg class="rainweir-scope" viewBox="-123 -123 246 246" role="img" aria-label=${'Kick outside and snare inside. ' + notes.length + ' strikes, ' + cells.filter(c => c.collision).length + ' overlaps'}>
          <circle r="120" stroke="#ffc977" fill="#041e1e" stroke-width="1.4"/>
          <circle r="115" stroke="#a39665" stroke-dasharray="1.25 4.77" stroke-width="4" fill="none"/>
          <circle r="102" stroke="#396a61" stroke-width="15" opacity=".5" fill="none"/>
          <circle r="87" stroke="#9b986c" stroke-width=".8" fill="none"/>
          <circle r="72" stroke="#77613c" stroke-width="11" opacity=".51" fill="none"/>
          <circle r="53" stroke="#dab57c" stroke-width="1.6" fill="#082d2b"/>
          <circle r="49" stroke="#729c8e" stroke-width=".7" stroke-dasharray="1 2.8" fill="none"/>
          ${position >= 0 ? svg`<path d="M-1 -55 L-7 -118 H7 L1 -55Z" fill="#d4fcf7" opacity=".33" transform="rotate(${(360 * position) / length})"/>` : null}
          ${wheel}
          <g text-anchor="middle" font-family="monospace" fill="#ebfff5">
            <path d="M-21 -31V-25 Q-19 -17 -28 -17 M-13 -31V-25 Q-13 -17 -18 -17 M-6 -31 V-18 M0 -31 V-18 M6 -31V-18 M13 -31V-25Q13 -17 18 -17 M21 -31V-25 Q19 -17 28 -17" stroke="#71ffde" fill="none" stroke-width="1.7"/>
            <text y="12" font-size="29" font-weight="700">${notes.length}</text>
            <text y="28" font-size="11" letter-spacing="1.2" fill="#fed895">STRIKES</text>
          </g>
        </svg>
      </div></div>
      <div class="rainweir-keys">${lanes}
        <button class="rainweir-recast" type="button" @click=${() => change({ seed: (p.seed! % 999) + 1 })}>Next seed · ${p.seed}</button>
      </div>
    </div>
    <div class="rainweir-key"><span>● Pulse</span><span>┃ Accent</span><span>◆ Reply</span><span>⌃ Overlap</span>
      <b>${p.voicing === 0 ? 'Clap + hat' : scale.length ? 'Bell notes' : 'Bells muted'}</b>
    </div>
    <div class="rainweir-notes" role="group" aria-label="Reply pitch classes">
      ${classes.map((name, i) => html`<button type="button" ?data-sharp=${name.includes('♯')} aria-pressed=${String(scale.includes(i))} aria-label=${'Bell ' + name.replace('♯', ' sharp')} @click=${() => toggle(i)}>${name}</button>`)}
    </div>
  </section>`
}

export const device: Device = {
  id: 'rainweir',
  title: 'Rain Weir',
  kind: 'generator',
  rings: true,
  surface: '#0c2828',
  accent: '#84f3d7',
  help: 'Replaces this channel’s step notes. Shift kick and snare accents around the rings. Raise Split for more replies. Tap the keys to choose bell notes. Set the snare period to zero to mute it.',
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
      advanced: true,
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

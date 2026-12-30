import { html, svg } from 'lit'
import type { Draw } from '@waterfallmusic/sdk/constellation/faces/types'
import type { Patch } from '@waterfallmusic/sdk/constellation/types'
import {
  cells,
  hold,
  phonemes,
  position,
  readCell,
  rest,
  shape,
  subdivision,
} from '@waterfallmusic/sdk/constellation/mouthriver'

const name = (n: number) => shape(n)?.[0] ?? (n === hold ? 'hold' : 'rest')
const caption = 'font:bold 11px system-ui;letter-spacing:1.2px;text-transform:uppercase;color:#ffe7c0'
const maroon = '#421526'
const brass = 'url(#choir-brass)'

const scenery = svg`<defs>
  <radialGradient id="choir-sky" cx=".5" cy=".75" r=".78">
    <stop stop-color="#a55078"/><stop offset=".52" stop-color="#673760"/><stop offset="1" stop-color="#19122d"/>
  </radialGradient>
  <linearGradient id="choir-velvet">
    <stop stop-color="#4e132f"/><stop offset=".22" stop-color="#b72f51"/>
    <stop offset=".4" stop-color="#64132c"/><stop offset=".65" stop-color="#d84350"/>
    <stop offset=".85" stop-color="#571327"/><stop offset="1" stop-color="#e45a50"/>
  </linearGradient>
  <linearGradient id="choir-brass" x2=".2" y2="1">
    <stop stop-color="#ffd382"/><stop offset=".27" stop-color="#fff4be"/>
    <stop offset=".58" stop-color="#eea24b"/><stop offset=".9" stop-color="#aa4e29"/>
    <stop offset="1" stop-color="#f8b851"/>
  </linearGradient>
  <linearGradient id="choir-gum" x2="0" y2="1">
    <stop stop-color="#ff9862"/><stop offset=".17" stop-color="#ff4d53"/>
    <stop offset=".43" stop-color="#bb143d"/><stop offset=".6" stop-color="#ef2245"/>
    <stop offset=".8" stop-color="#fe6464"/><stop offset="1" stop-color="#a61943"/>
  </linearGradient>
  <linearGradient id="choir-teeth" x2="0" y2="1">
    <stop stop-color="#e7b693"/><stop offset=".5" stop-color="#fff8d8"/><stop offset="1" stop-color="#fff"/>
  </linearGradient>
  <radialGradient id="choir-lamp">
    <stop stop-color="#fff"/><stop offset=".45" stop-color="#ffe38a"/>
    <stop offset="1" stop-color="#eb7c2e" stop-opacity="0"/>
  </radialGradient>
</defs>
<rect width="288" height="222" rx="9" fill="url(#choir-sky)"/>
${[-1, 1].map(
  side => svg`<g transform=${side < 0 ? 'translate(288 0) scale(-1 1)' : ''}>
  <path d="M75 5l16 1 127 183H93Z" fill="#fff6c7" opacity=".085"/>
  <path d="M101 10h5l51 160h-41Z" fill="#fff3af" opacity=".08"/>
  <path d="M0 0h84Q58 62 23 88Q44 147 42 183H0Z" fill="url(#choir-velvet)"/>
  <path d="M84 0Q58 62 23 88Q44 147 42 183" fill="none" stroke="#ffba6b" stroke-width="2.5"/>
  <path d="M0 93l27-12 4 10L0 105Z" fill=${brass}/>
  <path d="M23 88q-6 17 3 32l-5 11 12-2-7-10" fill=${brass} stroke="#edb952"/>
  <path d="M0 0h144v23Q115 54 75 23Q36 61 0 34Z" fill="url(#choir-velvet)" stroke="#ffaf4a" stroke-width="2"/>
  ${[
    [39, 62],
    [100, 65],
    [69, 130],
    [122, 48],
    [76, 46],
  ].map(
    ([x, y], i) => svg`
    <path transform=${`translate(${x} ${y}) scale(${i % 2 ? 0.67 : 1})`}
      d="M0-8Q1-1 6 0Q1 1 0 8Q-1 1-6 0Q-1-1 0-8" fill="#ffe392"/>`,
  )}
</g>`,
)}
<path d="M0 184Q144 147 288 184V222H0Z" fill="#783b41" stroke="#df7651" stroke-width="2"/>
${Array.from(
  { length: 11 },
  (_, i) => svg`<path stroke="#4a2137" stroke-width="2"
  d=${`M${34 + i * 22} ${164 + (i - 5) ** 2 * 0.42}L${-54 + i * 39.6} 222`}/>`,
)}
<path d="M0 202Q144 219 288 202V222H0Z" fill="#26142d" stroke=${brass} stroke-width="2"/>
${Array.from(
  { length: 16 },
  (_, i) => svg`
  <circle cx=${9 + 18 * i} cy=${216 - (i - 7.5) ** 2 * 0.13} r="5.5" fill="url(#choir-lamp)"/>`,
)}
<rect x="1.5" y="1.5" width="285" height="219" rx="8" fill="none" stroke=${brass} stroke-width="3"/>
<path d="M74 8h140l-8 13 8 14H74l8-14Z" fill="#74233b" stroke=${brass}/>
<rect x="89" y="5" width="110" height="34" rx="8" stroke=${brass} stroke-width="2.5" fill="#24142f"/>
${[96, 192].map(x => svg`<circle cx=${x} cy="22" r="4" fill="url(#choir-lamp)"/>`)}`

// Each mouth has a flexible jaw and a fixed row of upper teeth. The side
// singers lean into the centre and keep a smaller range of motion.
function singer(x: number, y: number, scale: number, tilt: number, jaw: number, width: number) {
  const floor = x === 144 ? 193 : 176
  const bottom = 14 + 32 * jaw
  const gum = bottom + 17
  return svg`<g>
    <ellipse cx=${x} cy=${floor + 1} rx=${41 * scale} ry=${6 * scale} fill="#220d28" opacity=".72"/>
    <path d=${`M${x} ${y}V${floor}`} stroke="#371829" stroke-width=${10 * scale}/>
    <path d=${`M${x} ${y}V${floor}`} stroke="#fbd385" stroke-width=${5 * scale}/>
    <ellipse cx=${x} cy=${floor - 2} rx=${27 * scale} ry=${5 * scale} fill=${brass} stroke="#512133"/>
    <g transform=${`translate(${x} ${y}) rotate(${tilt}) scale(${scale * width} ${scale})`}>
      <path d=${`M-74-11C-51-15-32-46-10-36Q0-30 10-36C32-46 51-15 74-11
        C60 5 48 ${gum} 0 ${gum}S-60 5-74-11Z`} fill="url(#choir-gum)" stroke="#67102e" stroke-width="3"/>
      <path d=${`M-58-10Q0-29 58-10C38-1 42 ${bottom} 0 ${bottom}S-38-1-58-10Z`}
        fill="#320b24" stroke="#920d32" stroke-width="3"/>
      <path d=${`M-28 ${bottom - 10}q13-10 28-5q15-5 28 5Q0 ${bottom + 10}-28 ${bottom - 10}`}
        fill="#ef5366"/>
      <path d=${`M-18 ${bottom - 10}q5-2 10-1`} stroke="#ff9595" stroke-width="3" stroke-linecap="round"/>
      <path d="M-51-11Q0-28 51-11Q31 5 0 4Q-31 5-51-11Z" fill="url(#choir-teeth)"/>
      <path d="M0-16V4M-19-14l2 17M19-14L17 3M-35-12l4 12M35-12L31 0"
        fill="none" stroke="#c5907d" opacity=".64" stroke-width="1.2"/>
      <path d=${`M-45-23Q-30-34-19-32M19-32q8-1 14 3M-19 ${bottom + 6}q20 7 36 1`}
        stroke="#ffd6bc" stroke-width="3.2" fill="none" stroke-linecap="round"/>
      <ellipse cx="-10" cy="-30" rx="3.5" ry="2.2" fill="#ffd6bc"/>
    </g>
  </g>`
}

function theatre(p: Patch, tick: number) {
  let current = tick > 0 ? position(p, tick) : p.cursor!
  let ties = 0
  while (readCell(p, current) === hold && ties < cells.length) {
    current = (current + cells.length - 1) % cells.length
    ties++
  }
  const note = readCell(p, current)
  const sound = shape(note)
  const phase = (tick / subdivision(p)) % 1
  const vowel = sound && !sound[5]
  const open =
    !sound || !p.bend ? 0 : vowel ? Math.min(1, sound[1] / 840) : ties ? 0 : 0.57 * (1 - phase) ** 3
  const rounded = sound && sound[2] < 1200
  const sway = Math.sin((tick * Math.PI) / 2)
  const width = rounded ? 0.72 : 0.98
  const sign = !sound ? 'REST' : name(note).toUpperCase() + ' · ' + note
  return svg`<svg viewBox="0 0 288 222" width="100%" style="display:block" aria-hidden="true">
    ${scenery}
    <text x="144" y="28" fill="#ffe09d" text-anchor="middle" font-family="monospace" font-size="17"
      font-weight="bold" letter-spacing="1">${sign}</text>
    ${singer(51, 86 + sway * 3, 0.5, -14 + sway * 5, open * 0.73, width)}
    ${singer(237, 86 - sway * 3, 0.5, 14 + sway * 5, open * 0.79, width)}
    ${singer(144, 112 + sway * 3, 1.09, sway * 5, open * (0.89 + 0.11 * Math.cos(phase * Math.PI * 2)), width)}
  </svg>`
}

const keys = phonemes.map((_, i) => i + 36)

export const face: Draw = ({ patch: p, tick, change }) => {
  const index = p.cursor!
  const selected = readCell(p, index)
  const playing = tick > 0 ? position(p, tick) : -1
  const audition = () => change({ tap: (p.tap! % 65535) + 1 })
  function pad(note: number) {
    const down = selected === note
    const extra = note === hold || note === rest
    const ink = extra ? maroon : note < 46 ? '#542418' : '#0a373d'
    const color = extra ? '#ffc1b5,#ed8d89' : note < 46 ? '#fff1c1,#f7bb6c' : '#d3f7dd,#76c6bd'
    const edge = extra ? '#a65368' : note < 46 ? '#b66835' : '#398083'
    const title = `Set step ${index + 1} to ${name(note)}${extra ? '' : ' · MIDI ' + note}`
    return html`<button type="button" title=${title} aria-label=${title} aria-pressed=${down}
      @click=${() => change({ [cells[index]!]: note })}
      style=${`font:800 clamp(11px,2.6cqw,14px)/1.15 system-ui;padding:0 0 3px;flex:1 1 max(3.1em,calc(16.66% - 4px));
        background:linear-gradient(${down ? '#91223f,#bf2c48' : color});
        color:${down ? '#fff6e8' : ink};border:1px solid ${down ? '#fff1b7' : edge};border-radius:7px;
        box-shadow:${down ? 'inset 0 3px 5px #4a0c31' : 'inset 0 1px #fff9,inset 0 -3px ' + edge + ',0 2px 3px #0b061e'}`}>
      ${extra ? (note === hold ? 'Hold' : 'Rest') : name(note)}
      ${extra ? null : html`<span style="display:block;font:700 10px/1 monospace">${note}</span>`}
    </button>`
  }
  function step(key: string, i: number) {
    const down = i === index
    const lit = i === playing
    const symbol = name(p[key]!)
    return html`<button type="button" aria-pressed=${down} aria-current=${lit ? 'step' : 'false'}
      aria-label=${`Edit step ${i + 1}, ${symbol}`} @click=${() => change({ cursor: i })}
      style=${`font:bold clamp(11px,2.5cqw,14px)/1 system-ui;padding:4px 0 5px;min-height:41px;
        color:${down ? maroon : '#fceccc'};background:${down ? 'linear-gradient(#ffca72,#ffe8ab)' : '#211831'};
        border:1px solid ${lit ? '#81ffde' : down ? '#ffe3a1' : '#725064'};border-radius:5px;
        box-shadow:inset 0 2px 4px #14071366`}>
      <span style="display:flex;align-items:center;justify-content:center;gap:3px;font:700 10px monospace;margin-bottom:3px">
        ${i + 1}<i style=${`display:block;width:6px;height:6px;border-radius:50%;
          background:${lit ? '#9fffd6' : '#503146'};box-shadow:${lit ? '0 0 0 1px #146460,0 0 6px #5affa3' : 'none'}`}></i>
      </span>${symbol}
    </button>`
  }
  return html`<section aria-label="Phoneme theatre" style="padding:9px;display:grid;gap:9px;
    grid-template-columns:minmax(0,1fr);border:1px solid #935068;border-radius:9px;
    background:linear-gradient(115deg,#773348,#33172f 57%,#321831);
    box-shadow:inset 0 2px #ffc8a52b,inset 0 -3px #130c1c">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;flex-wrap:wrap">
      <span style=${caption}>Edit step ${index + 1}</span>
      <span style="font:700 11px monospace;color:#ace6d2">LPF ${(p.wheel! / 10).toFixed(1)} kHz</span>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:6px">
      <div role="group" aria-label="Phrase"
        style="display:grid;min-width:0;flex:4 1 300px;grid-template-columns:repeat(auto-fit,minmax(min(146px,100%),1fr));gap:3px">
        ${[0, 4].map(
          start => html`<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px">
          ${cells.slice(start, start + 4).map((key, i) => step(key, i + start))}
        </div>`,
        )}
      </div>
      <div role="group" aria-label="Step timing" style="display:grid;flex:1 1 90px;grid-template-columns:1fr 1fr;gap:4px">
        ${pad(hold)}${pad(rest)}
      </div>
    </div>
    <div style="display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(212px,100%),1fr));align-items:center">
      <div style="display:grid;gap:5px;width:100%;max-width:320px;justify-self:center">
        ${theatre(p, tick)}
        <button type="button" ?disabled=${!shape(selected)} @click=${audition}
          title="Audition the selected sound while enabled during playback"
          style=${`font:700 12px system-ui;color:#ffe4a5;border-radius:6px;border:1px solid #c58357;
            background:linear-gradient(#842943,#541934);box-shadow:inset 0 1px #f37f6f,0 2px 3px #170b1e;
            ${shape(selected) ? '' : 'cursor:default;opacity:.8'}`}>
          ${
            shape(selected)
              ? 'Audition ' + name(selected) + ' · ' + selected
              : selected === hold
                ? 'Hold · no new note'
                : 'Rest · silent'
          }
        </button>
      </div>
      <div style="display:grid;gap:6px">
        <span style=${caption}>Vowels · loop</span>
        <div role="group" aria-label="Looping vowels"
          style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px">
          ${keys.slice(0, 10).map(pad)}
        </div>
        <span style=${caption}>Consonants · once</span>
        <div role="group" aria-label="One-shot consonants" style="display:flex;flex-wrap:wrap;gap:4px">
          ${keys.slice(10).map(pad)}
        </div>
      </div>
    </div>
  </section>`
}

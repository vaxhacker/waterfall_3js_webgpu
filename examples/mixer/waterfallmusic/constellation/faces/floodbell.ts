import { keyButton } from '@waterfallmusic/sdk/choice'
import { html, svg } from 'lit'
import type { Draw } from '@waterfallmusic/sdk/constellation/faces/types'
import { colors, harmonics, patterns, strikeLevel } from '@waterfallmusic/sdk/constellation/floodbell'

const hours = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
const legend = 'font:700 11px system-ui;letter-spacing:1.45px;color:#ffe2a7;text-transform:uppercase'

function hammer(pattern: number, tick: number) {
  if (tick > 0) {
    for (let i = 0; i < 4; i++) {
      const step = Math.floor(tick) + 16 - i
      const level = strikeLevel(pattern, step)
      if (!level) continue
      const age = i + (tick % 1)
      const side = step % 2 ? -1 : 1
      return {
        angle: side * level * 35 * Math.cos(age * 3.2) * Math.exp(-age * 0.96),
        glow: level * Math.exp(-age * 2),
      }
    }
  }
  return { angle: 0, glow: 0 }
}

const metal = svg`<defs>
  <linearGradient id="dam-brass">
    <stop stop-color="#875222"/><stop offset=".09" stop-color="#e7a944"/>
    <stop offset=".25" stop-color="#ffe495"/><stop offset=".34" stop-color="#fff7c0"/>
    <stop offset=".49" stop-color="#efbf5e"/><stop offset=".75" stop-color="#b96b21"/>
    <stop offset=".89" stop-color="#793c14"/><stop offset="1" stop-color="#ffd17a"/>
  </linearGradient>
  <linearGradient id="dam-rim" x2=".7" y2="1">
    <stop stop-color="#b17742"/><stop offset=".23" stop-color="#ffedac"/>
    <stop offset=".41" stop-color="#e7ae58"/><stop offset=".67" stop-color="#895326"/>
    <stop offset=".9" stop-color="#ffd893"/><stop offset="1" stop-color="#8d4e26"/>
  </linearGradient>
  <linearGradient id="dam-sky" x2="0" y2="1">
    <stop stop-color="#0c1933"/><stop offset=".62" stop-color="#226071"/>
    <stop offset="1" stop-color="#c37e57"/>
  </linearGradient>
  <radialGradient id="dam-dial">
    <stop stop-color="#348995"/><stop offset=".84" stop-color="#124857"/>
    <stop offset="1" stop-color="#081f30"/>
  </radialGradient>
  <radialGradient id="dam-jewel" cx=".34" cy=".24" r=".8">
    <stop stop-color="#ffefc5"/><stop offset=".3" stop-color="#ff7351"/>
    <stop offset="1" stop-color="#71122a"/>
  </radialGradient>
</defs>`

const tower = svg`<g>
  <rect width="260" height="226" rx="6" fill="url(#dam-sky)"/>
  ${[1, -1].map(
    sign => svg`<g transform=${`translate(${sign > 0 ? 0 : 260} 0) scale(${sign} 1)`}>
    <g fill="#ffe6ac">
      <path d="M23 19l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>
      <circle cx="13" cy="47" r="1"/><circle cx="41" cy="13" r="1.1"/>
      <circle cx="32" cy="50" r="1.3"/><circle cx="12" cy="83" r="1.2"/>
    </g>
    <path fill="#102c41" d="M0 113l13 17 14-20 19 37 18-9 31 88H0Z"/>
    <path fill="#0c2131" d="M0 143h10v-9l6-14 6 14v40h14v-18l9-22 9 22v27h50v43H0Z"/>
    <path fill="#f9c770" d="M14 139h4v15h-4zM14 160h4v6h-4zM43 160h4v16h-4z"/>
    <path fill="#071822" stroke="#bb925c" d="M0 183h21v-5h9v8h36v40H0Z"/>
    ${[6, 19, 32, 45].map(
      x => svg`<path fill="#30828b"
      d=${`M${x} 221v-23a4 4 0 0 1 8 0v23z`}/>`,
    )}
  </g>`,
  )}
  <circle cx="130" cy="105" r="101" fill="#08111b" stroke="#754024" stroke-width="2"/>
  <circle cx="130" cy="103" r="98" stroke="url(#dam-rim)" stroke-width="6" fill="#fbe2ac"/>
  <circle cx="130" cy="103" r="94" stroke="#452917" stroke-width="2" fill="#102834"/>
  <circle cx="130" cy="103" r="87" stroke="#c69556" fill="none"/>
  ${Array.from(
    { length: 60 },
    (_, i) => svg`<path transform=${`rotate(${i * 6} 130 103)`}
    d=${i % 5 ? 'M130 11v3' : 'M130 11v5'} stroke="#f8d999" stroke-width=${i % 5 ? 1 : 2.6}/>`,
  )}
  ${hours.map(
    (number, i) => svg`<text x=${130 + 76 * Math.sin((i * Math.PI) / 6)}
    y=${107 - 76 * Math.cos((i * Math.PI) / 6)} text-anchor="middle"
    fill="#ffe6af" font-family="Georgia,serif" font-size="12" font-weight="bold">${number}</text>`,
  )}
  <circle cx="130" cy="103" r="65" stroke="url(#dam-rim)" stroke-width="2" fill="url(#dam-dial)"/>
  ${Array.from(
    { length: 32 },
    (_, i) => svg`<path transform=${`rotate(${i * 11.25} 130 103)`}
    d="M130 41l2 53h-4z" fill="#8fe1cf" opacity=".18"/>`,
  )}
</g>`

const dome = svg`<g>
  <circle cx="130" cy="54" r="9" stroke="url(#dam-brass)" stroke-width="5" fill="none"/>
  <path fill="url(#dam-brass)" stroke="#653712" d="M119 59c-23 7-20 23-26 47l-12 14q-4 5 3 7h92q7-2 3-7l-12-14c-6-24-3-40-26-47z"/>
  <path fill="#fff4af" opacity=".65" d="M120 64q-14 4-18 39l8-2q1-24 10-37"/>
  <path fill="none" stroke="#723816" stroke-width="1.6"
    d="M104 74q26-8 52 0M94 104q36-8 72 0M90 110q40-9 80 0"/>
  <path fill="none" stroke="#fff0ae" d="M104 76q26-8 52 0M93 106q37-8 74 0M89 112q41-9 82 0"/>
  <rect x="116" y="56" width="28" height="6" rx="3" fill="url(#dam-brass)" stroke="#62321c"/>
  <path d="M130 75q-8 9-8 13a8 8 0 1 0 16 0q0-4-8-13" stroke="#fff1b0" fill="#90491c"/>
  <path d="M130 81q-4 5-4 7a4 4 0 1 0 8 0q0-2-4-7" fill="#ffdf83"/>
  <ellipse cx="130" cy="125" rx="51" ry="9" fill="url(#dam-brass)" stroke="#67301a"/>
  <ellipse cx="130" cy="126" rx="46" ry="5" fill="#492716" stroke="#fff2ba"/>
</g>`

function clock(pattern: number, tick: number) {
  const { angle, glow } = hammer(pattern, tick)
  return svg`<svg viewBox="0 0 260 226" width="100%" aria-hidden="true" style="display:block">
    ${metal}${tower}
    <g transform=${`rotate(${(tick % 16) * 22.5} 130 103)`}>
      <circle cx="130" cy="10" r="5" fill="url(#dam-jewel)" stroke="#ffe7a4" stroke-width="1.5"/>
    </g>
    <circle cx="130" cy="103" r="60" fill="#fac45d" opacity=${0.25 * glow}/>
    <g stroke="#fff7bd" stroke-width="2" stroke-linecap="round" fill="none" opacity=${0.25 + glow * 0.75}>
      <path d="M83 77q-8 10-7 23M89 80q-6 9-6 16M177 77q8 10 7 23M171 80q6 9 6 16"/>
    </g>
    ${dome}
    <g transform=${`rotate(${angle} 130 123)`}>
      <g data-clapper style="transform-origin:130px 123px">
        <path d="M130 125v22" stroke="#462612" stroke-width="7"/>
        <path d="M129 125v22" stroke="#f7c872" stroke-width="3"/>
        <circle cx="130" cy="148" r="10" fill="url(#dam-brass)" stroke="#532d19"/>
        <circle cx="127" cy="144" r="2.4" fill="#fff4bd"/>
      </g>
    </g>
    <path d="M52 191h156l-8 11 8 11H52l8-11z" stroke="#deb56a" fill="#652334"/>
    <rect x="71" y="188" width="118" height="29" rx="7" stroke="url(#dam-rim)" stroke-width="3" fill="#952f32"/>
    <path d="M80 202l4-4 4 4-4 4zM172 202l4-4 4 4-4 4z" fill="#ffce77"/>
    <text x="131" y="207" font-family="system-ui,sans-serif" font-weight="800" font-size="14"
      letter-spacing="2" fill="#fff3cf" text-anchor="middle">STRIKE</text>
  </svg>`
}

function roll(pattern: number, position: number) {
  return svg`<svg viewBox="0 0 105 10" width="105" aria-hidden="true" style="display:block;margin:4px auto 0">
    ${Array.from({ length: 16 }, (_, i) => {
      const loud = strikeLevel(pattern, i)
      const height = loud ? Math.round(10 * loud) : 2
      return svg`<rect x=${i * 6 + 1 + Math.floor(i / 4) * 3} y=${10 - height} width="4" height=${height} rx="1"
        opacity=${loud || i === position ? 1 : 0.36} fill=${i === position ? '#a42f23' : 'currentColor'}/>`
    })}
  </svg>`
}

export const face: Draw = ({ patch: p, change, tick }) => {
  const tone = colors[p.harmonic!]!
  const { first, second } = harmonics(p)
  function strike(event: Event) {
    const bell = (event.currentTarget as HTMLElement).querySelector('[data-clapper]')
    bell?.animate(
      [0, -44, 29, -15, 7, 0].map(a => ({ transform: `rotate(${a}deg)` })),
      { duration: 560, easing: 'ease-out' },
    )
    change({ tap: (p.tap! % 65535) + 1 })
  }
  return html`<div ?data-bell-single=${second === undefined} style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(207px,100%),1fr));
    align-items:center;gap:10px;padding:8px;border-radius:7px;border:1px solid #916f43;
    background:linear-gradient(126deg,#193744,#0d212e 60%,#173c42);box-shadow:inset 0 0 12px #020e18">
    ${keyButton(
      html,
      {
        label: 'Strike the bell',
        hint: 'Strike during playback',
        style:
          'display:block;width:100%;max-width:310px;margin:auto;padding:0;border-radius:7px;background:#0d1e34',
      },
      clock(p.pattern!, tick),
      strike,
    )}
    <div style="display:grid;grid-template-columns:minmax(0,1fr);gap:7px">
      <div style="display:flex;flex-wrap:wrap;gap:4px;justify-content:space-between;align-items:center">
        <span style=${legend}>Harmonic</span>
        <strong style="color:#ffdf9e;font:italic 700 16px Georgia,serif">${tone.name}</strong>
      </div>
      <div role="group" aria-label="FM harmonic" style="display:grid;grid-template-columns:repeat(5,1fr);gap:4px">
        ${colors.map(({ name }, i) => {
          const down = p.harmonic === i
          return keyButton(
            html,
            {
              label: `Harmonic ${i + 1}, ${name}`,
              hint: name,
              pressed: down,
              style: `font:700 17px Georgia,serif;color:#322113;padding:4px 0 7px;
              border:1px solid #4e371c;border-radius:4px 4px 7px 7px;
              background:${down ? 'linear-gradient(#be762d,#ffcc69)' : 'linear-gradient(#d5bea0,#fff5cd 74%,#e4cea0)'};
              box-shadow:${down ? 'inset 0 3px 4px #4d200a88' : 'inset 0 -4px #997448,0 3px 3px #020a0f'}`,
            },
            html`<span aria-hidden="true" style=${`display:block;width:7px;height:7px;margin:2px auto 4px;
              background:${down ? '#a32520' : '#927857'};transform:rotate(45deg)`}></span>${i + 1}`,
            () => change({ harmonic: i }),
          )
        })}
      </div>
      <div style="display:flex;flex-wrap:wrap;justify-content:space-around;gap:4px;color:#98f1dc;font:600 12px monospace;
        padding:6px 0;border:1px solid #395458;background:#07191e;border-radius:4px;box-shadow:inset 0 1px 5px #000">
        ${
          second === undefined
            ? html`<span>FM ×${first}</span>`
            : html`<span>FM 1 ×${first.toFixed(2)}</span><span>FM 2 ×${second.toFixed(2)}</span>`
        }
      </div>
      <span style=${legend}>Strike pattern</span>
      <div role="group" aria-label="Strike pattern" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px">
        ${patterns.map(({ name }, i) => {
          const active = p.pattern === i
          return keyButton(
            html,
            {
              label: name,
              pressed: active,
              style: `padding:6px;font:700 13px system-ui;box-shadow:inset 0 1px #fff3,0 2px 2px #0004;
              ${active ? '' : 'color:#d4ece8;background:#21434b;border-color:#50737a'}`,
            },
            html`${name}${roll(i, active && tick > 0 ? Math.floor(tick) % 16 : -1)}`,
            () => change({ pattern: i }),
          )
        })}
      </div>
    </div>
  </div>`
}

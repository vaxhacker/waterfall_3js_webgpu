import { keyButton } from '@waterfallmusic/sdk/choice'
import { html, svg } from 'lit'
import { rangeInput } from '@waterfallsim/sdk/controls'
import { pan, pilots, routes } from '@waterfallmusic/sdk/constellation/fourotters'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'

const suits = ['#79f6dd', '#ff9ac4', '#ffce6d', '#a9b8ff'] as const
const names = ['Pip', 'Dot', 'Sol', 'Kit'] as const
const fur = ['#a96140', '#d38955', '#815352', '#bc754e'] as const
const ink = '#221b38'
const caption = 'font:700 11px/1.4 monospace;letter-spacing:1px;text-transform:uppercase'
const bay =
  'min-width:0;padding:10px;border-radius:10px;background:linear-gradient(145deg,#322b50,#171831);box-shadow:inset 0 1px #ffffff25,0 2px #0c0d1d'

// The dots show relative read speed, with FM depth disturbing their trajectory.
// No audio meter or analysis of the picture is required.
function helmet(i: (typeof pilots)[number], { patch, tick }: Face) {
  const accent = suits[i],
    coat = fur[i]
  const speed = patch['speed' + i]!
  const fm = patch['from' + i] ? patch['depth' + i]! : 0
  const loudness = patch['level' + i]! * 4
  const tilt = [-5, 3, -3, 6][i]!
  const blink = tick > 0 && (tick + 3 * i) % 17 < 0.42
  const flow = tick * speed * 0.08
  return html`<svg viewBox="0 0 120 116" aria-hidden="true" style="display:block;width:100%;max-height:140px">
    <defs>
      <linearGradient id=${'orbit-' + i} x2="0.2" y2="1">
        <stop stop-color="white"/><stop offset=".25" stop-color=${accent}/>
        <stop offset=".78" stop-color=${accent}/><stop offset="1" stop-color="#685686"/>
      </linearGradient>
      <radialGradient id=${'visor-' + i} cx=".35" cy=".22" r=".81">
        <stop stop-color="#7079b0"/><stop offset=".75" stop-color="#231f40"/>
        <stop offset="1" stop-color=${accent}/>
      </radialGradient>
    </defs>
    ${Array.from(
      { length: 14 },
      (_, j) => svg`
      <circle cx=${((i * 31 + j * 71) % 118) + 1} cy=${((j * j * 81 + i * 51) % 98) + 3}
        fill=${j % 2 ? '#f5e6ff' : accent} r=${j % 3 ? 0.8 : 1.5} opacity=".72"/>`,
    )}
    <path d="M14 16l1.7 5.3L21 23l-5.3 1.7L14 30l-1.7-5.3L7 23l5.3-1.7Z" fill="#fff3be"/>
    <g transform="translate(104 24) rotate(-31)" stroke="#fcddfa" stroke-width="1.4">
      <circle r="6" fill="#ac80da"/><ellipse rx="11" ry="2" fill="none"/>
    </g>
    <g transform=${`translate(60 ${53 + 2 * Math.sin(tick * 0.55 + i)}) rotate(${tilt})`}
      stroke=${ink} stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
      <path d="M-25 31q-5 16 25 15t25-15Z" fill="#544779"/>
      <path d="M0-36v-9" stroke="#fff"/><circle cy="-46" r="4" fill=${accent}/>
      <circle r="41" fill=${'url(#orbit-' + i + ')'}/>
      <circle r="35" fill=${'url(#visor-' + i + ')'}/>
      ${[-1, 1].map(
        side => svg`<g transform=${`scale(${side} 1)`}>
        <rect x="36" y="-9" width="10" height="20" rx="4" fill=${accent}/>
        <path d="M41-3v7" stroke="white"/>
        <circle cx="21.5" cy="-11" r="7.5" fill=${coat}/>
        <circle cx="22" cy="-11" r="3.8" fill="#ffad93" stroke="none"/>
      </g>`,
      )}
      <path d="M-28 7C-28-14-15-22 0-22S28-14 28 7Q28 29 0 32Q-28 29-28 7Z" fill=${coat}/>
      <path d="M-25 14Q-25 5-12 6Q0-2 12 6Q25 5 25 14Q22 29 0 31Q-22 29-25 14Z" fill="#ffdbac" stroke="none"/>
      ${[-1, 1].map(
        side => svg`<g transform=${`scale(${side} 1)`}>
        ${
          blink || (i === 1 && side === 1) || i === 2
            ? svg`<path d="M10 0q4-6 8 0" fill="none"/>`
            : svg`<ellipse cx="14" cy="-1" rx="3.4" ry="4.6" stroke="none" fill=${ink}/>
              <circle cx="13" cy="-2.5" r="1.3" fill="white" stroke="none"/>`
        }
        <ellipse cx="19" cy="5" rx="4" ry="2.5" fill="#ff988a" stroke="none"/>
        <path d="M14 11l16-2m-15 6 14 2M16 18l9 4" stroke-width="1.35"/>
        <path d="M11-11l5-1" stroke="#f6bb88"/>
      </g>`,
      )}
      ${i === 0 || i === 2 ? svg`<path d="M-5 15Q0 29 5 15" fill="#f9819e"/>` : null}
      <path d="M0 8v4q-4 7-9 1m9-1q4 7 9 1" fill="none" stroke-width="1.8"/>
      <path d="M-6 6C-8 2 8 2 6 6Q0 13-6 6Z" fill=${ink}/>
      <path d="M-3 5h3" stroke="#fff" stroke-width="1.3"/>
      <path d="M-24 30Q0 40 24 30l-3 10Q0 49-21 40Z" fill=${accent}/>
      <path d="M-12 35l-4 5m12-4-3 6m15-6-3 6m13-8-4 6" stroke="white" stroke-width="4"/>
      <path d="M-25-17Q-18-27-5-29M2-29h2" stroke="white" stroke-width="4" fill="none" opacity=".69"/>
    </g>
    ${Array.from({ length: 20 }, (_, k) => {
      const u = (k / 20 + flow) % 1
      const y = 107 + Math.sin(u * 8 + i + tick * 0.6) * (2 + Math.min(3, fm * 3))
      return svg`<circle cx=${4 + u * 112} cy=${y} r=${k % 4 ? 1 + loudness : 2 + loudness}
        opacity=${0.2 + 0.8 * loudness} fill=${k % 4 ? accent : '#ffffdc'}/>`
    })}
  </svg>`
}

function selectPilot(state: Face, i: (typeof pilots)[number]) {
  const { patch, change } = state
  const active = patch.pilot === i,
    color = suits[i]
  return keyButton(
    html,
    {
      label: `Edit pilot ${i + 1}, ${names[i]}`,
      pressed: active,
      style: `display:grid;gap:2px;justify-items:center;padding:0 0 6px;background:${active ? color + '19' : '#15102e42'};
      border:1px solid ${active ? color : '#ffffff17'};border-radius:12px;color:${color};box-shadow:inset 0 -3px ${active ? color : '#ffffff0e'}`,
    },
    html`${helmet(i, state)}
    <b style="font-size:12px;letter-spacing:.3px">${i + 1} ${names[i]}</b>
    <span style="color:#ffeeca;font:600 11px monospace">
      ${patch['level' + i] ? patch['speed' + i]!.toFixed(2) + '×' : 'Muted'}
    </span>`,
    () => change({ pilot: i }),
  )
}

function pilotPanel({ patch, change }: Face) {
  const i = patch.pilot!,
    accent = suits[i]!
  const stereo = Math.round(pan(i, patch.spread!) * 100)
  const source = patch.tone ? `Tone ${patch.frequency} Hz · Use strip` : `Test tone · ${patch.frequency} Hz`
  const fader = (key: string, label: string, max: number, step: number, unit = '') => {
    const field = key + i,
      value = patch[field]!
    return html`<label style="display:grid;gap:1px;color:#fbf5ff;font-size:12px;min-width:0">
      <span style="display:flex;align-items:center;justify-content:space-between">${label}
        <output style="font:700 13px monospace;color:${accent}">${value.toFixed(step === 0.01 ? 2 : 3)}${unit}</output>
      </span>
      ${rangeInput({
        name: `Pilot ${i + 1} ${label}`,
        label,
        min: 0,
        max,
        value,
        unit,
        step,
        tip: `Adjust ${names[i]}’s ${label.toLowerCase()}`,
        change: v => change({ [field]: v }),
      })}
    </label>`
  }
  return html`<section style="${bay};display:grid;grid-template-rows:auto repeat(3,minmax(46px,1fr)) auto;gap:6px;accent-color:${accent}">
    <div style="display:flex;justify-content:space-between;align-items:center;${caption};color:${accent}">
      <span>${i + 1} · ${names[i]}</span>
      <span>${stereo ? Math.abs(stereo) + '% ' + (stereo < 0 ? 'L' : 'R') : 'Center'}</span>
    </div>
    ${fader('speed', 'Base speed', 10, 0.01, '×')}
    ${patch['from' + i] ? fader('depth', 'FM depth', 10, 0.01) : html`<div></div>`}
    ${fader('level', 'Volume', 0.25, 0.001)}
    ${keyButton(
      html,
      {
        label: source,
        pressed: !!patch.tone,
        style:
          'font-size:12px;font-weight:650;display:flex;justify-content:center;align-items:center;gap:6px;border-radius:18px',
      },
      html`<svg width="23" height="16" viewBox="0 0 23 16" aria-hidden="true">
        <path d="M1 8C5-11 8 26 12 8S19 26 22 8" fill="none" stroke="currentColor" stroke-width="2"/>
      </svg>
      ${source}`,
      () => change({ tone: patch.tone ? 0 : 1 }),
    )}
  </section>`
}

function matrix({ patch, change }: Face) {
  const badge = (i: number, source: boolean) => html`
    <b style="color:${suits[i]};font:700 12px monospace;text-align:${source ? 'left' : 'center'}">
      ${source ? `${i + 1} ${names[i]}` : i + 1}
    </b>`
  const socket = (row: number, column: number) => {
    const key = 'from' + column,
      mask = patch[key]!,
      bit = 1 << row
    const on = !!(mask & bit),
      color = suits[row]!
    const label = `${names[row]} modulates ${names[column]}’s speed (pilot ${column + 1})`
    return keyButton(
      html,
      {
        label,
        hint: label,
        pressed: on,
        style: `background:${on ? color + '26' : '#17142d'};display:grid;place-items:center;border-radius:8px;
        border:1px solid ${on ? color : '#76678e'};padding:0;box-shadow:inset 0 2px 5px #100a26`,
      },
      html`<svg aria-hidden="true" width="28" height="26" viewBox="-14 -13 28 26">
        <circle r="10" fill="#100b26" stroke="#8c7ba8"/>
        ${
          on
            ? svg`<circle r="7.5" fill=${color}/><path d="M-4 0l3 3 5-6" stroke=${ink}
              stroke-linecap="round" stroke-linejoin="round" stroke-width="2" fill="none"/>`
            : svg`<circle r="4.5" fill="#594f74"/><circle cy="1" r="3.5" fill="#241d3a"/>`
        }
      </svg>`,
      () => change({ [key]: mask ^ bit }),
    )
  }
  return html`<section aria-label="Playback speed FM matrix" style="${bay};display:grid;gap:6px">
    <div style="display:grid;grid-template-columns:44px repeat(4,minmax(0,1fr));gap:4px;align-items:center">
      <span style="${caption};grid-row:1/3;align-self:end;letter-spacing:.3px;color:#eddef8">Source</span>
      <span style="${caption};grid-column:2/-1;text-align:center;color:#eddef8">FM destination</span>
      ${pilots.map(i => badge(i, false))}
      ${pilots.map(i => html`${badge(i, true)}${pilots.map(j => socket(i, j))}`)}
    </div>
    <div style="display:grid;grid-template-columns:1fr 1.5fr;gap:5px;font-size:12px">
      ${keyButton(html, { label: 'Route FM in a ring', hint: 'Four-way ring' }, 'Ring', () =>
        change(routes([8, 1, 2, 4])),
      )}
      ${keyButton(html, { label: 'Clear all routes', hint: 'Clear all FM routes' }, 'Clear all routes', () =>
        change(routes([0, 0, 0, 0])),
      )}
    </div>
  </section>`
}

export const face: Draw = state => html`
  <div ?data-otter-strip=${!state.patch.tone} style="padding:6px;border-radius:14px;background:radial-gradient(ellipse at 70% 10%,#55386c,transparent 60%),
    linear-gradient(150deg,#2c2754,#11132a);border:1px solid #766593">
    <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px">
      ${pilots.map(i => selectPilot(state, i))}
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,214px),1fr));gap:6px;margin-top:7px">
      ${pilotPanel(state)}
      ${matrix(state)}
    </div>
  </div>
`

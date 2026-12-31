import { keyButton, rowMenu } from '@waterfallmusic/sdk/choice'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'
import { contour, head, peaks, readHopper, snow } from '@waterfallmusic/sdk/constellation/glaciermill'

const trace = Object.freeze(peaks(snow()))
const mint = '#8af3df',
  lemon = '#ffe591',
  cherry = '#ff7383'
const ink = '#11354a'
const windowNames = ['Smooth', 'Fall', 'Rise', 'Broken']
const signed = (v: number) => (v > 0 ? '+' + v : String(v))

function bolt(x: number, y: number, rotation: number) {
  return svg`<g transform="translate(${x} ${y}) rotate(${rotation})">
    <circle r="5.5" fill="#285c67"/><circle r="4.5" fill="#c6edf0"/>
    <path d="M-3 0h6" stroke="#235675" stroke-width="2"/>
  </g>`
}

function hopper({ patch: p, change, tick }: Face, points: readonly number[], length: number, name: string) {
  const set = (x: number) => change({ position: Math.min(999, Math.max(0, Math.round(x))) })
  function slide(e: PointerEvent) {
    const screen = e.currentTarget as SVGSVGElement
    if (e.type === 'pointerdown') {
      if (!e.isPrimary || e.button !== 0) return
      screen.focus()
      screen.setPointerCapture(e.pointerId)
    }
    if (!screen.hasPointerCapture(e.pointerId)) return
    const rect = screen.getBoundingClientRect()
    if (rect.width) set((((e.clientX - rect.left) / rect.width) * 400 - 22) / 0.356)
  }
  function keypress(e: KeyboardEvent) {
    const n = p.position!,
      d = e.shiftKey ? 1 : 10
    const to: Record<string, number> = {
      ArrowLeft: n - d,
      ArrowRight: n + d,
      ArrowUp: n + d,
      ArrowDown: n - d,
      Home: 0,
      End: 999,
      PageUp: n + 100,
      PageDown: n - 100,
    }
    if (!Object.hasOwn(to, e.key)) return
    e.preventDefault()
    e.stopPropagation()
    set(to[e.key]!)
  }
  const center = 22 + 356 * head(p, tick),
    mark = 22 + 0.356 * p.position!
  const radius = p.spray! * 3.56
  return html`<svg viewBox="0 0 400 123" width="100%" role="slider" tabindex="0"
    aria-label="Grain position in waveform" aria-valuemin="0" aria-valuemax="999"
    aria-valuenow=${p.position!} aria-valuetext=${((p.position! * length) / 1000).toFixed(3) + ' seconds'}
    @pointerdown=${slide} @pointermove=${slide} @keydown=${focusedKey(keypress)}
    style="display:block;cursor:crosshair;touch-action:none;outline-offset:-3px">
    <defs>
      <linearGradient id="gmGlass" x2="0" y2="100%">
        <stop stop-color="#0e3852"/><stop offset=".55" stop-color="#0d293d"/><stop offset="1" stop-color="#175065"/>
      </linearGradient>
      <linearGradient id="gmChrome" x2="0" y2="100%">
        <stop stop-color="#f7ffeb"/><stop offset=".38" stop-color="#bddfd6"/><stop offset=".6" stop-color="#6396a4"/>
        <stop offset="1" stop-color="#dfefdc"/>
      </linearGradient>
      <clipPath id="gmTrace"><rect x="22" y="35" width="356" height="63"/></clipPath>
    </defs>
    <path d="M1 123V23Q1 1 23 1H377Q399 1 399 23V123" fill="#6ac9c0" stroke="#ddfff0" stroke-width="2"/>
    <rect x="11" y="8" width="378" height="104" rx="13" fill="url(#gmChrome)" stroke="#27606c" stroke-width="2"/>
    <rect x="15" y="12" width="370" height="95" rx="10" fill="url(#gmGlass)" stroke="#152833" stroke-width="2"/>
    <g font-family="monospace" font-size="18" font-weight="bold">
      <text x="24" y="31" fill=${mint}>${name} · ${length.toFixed(1)}s</text>
      <text x="376" y="31" text-anchor="end" fill=${lemon}>${(head(p, tick) * length).toFixed(2)}s</text>
    </g>
    <g clip-path="url(#gmTrace)">
      ${Array.from(
        { length: 33 },
        (_, i) => svg`
        <path transform="translate(${22 + i * 11.125} 0)" stroke="#7dd8db"
          opacity=${i % 4 ? '.35' : '.19'} d=${i % 4 ? 'M0 96v-5' : 'M0 37v60'}/>`,
      )}
      <path d="M22 66h356" stroke="#bdeae9" opacity=".26"/>
      ${[-356, 0, 356].map(
        offset => svg`<rect x=${center + offset - radius} y="35" width=${radius * 2}
        height="63" fill="#d0ffe0" opacity=".15"/>`,
      )}
      ${points.map((value, i) => {
        const x = 22 + ((i + 0.5) * 356) / points.length,
          half = 1 + 25 * value
        const distance = Math.abs(x - center)
        const lit = Math.min(distance, 356 - distance) < Math.max(3, radius)
        return svg`<path d="M${x} ${66 - half}v${2 * half}" stroke-width="2.4" stroke-linecap="round"
          stroke=${lit ? lemon : x < center ? mint : '#86c5eb'}/>`
      })}
      <path d="M${mark} 37v60" stroke="#fafff7" stroke-width="1.5" stroke-dasharray="3 3"/>
      <path d="M${center} 36v62" stroke=${cherry} stroke-width="3"/>
    </g>
    <path d="M${mark - 7} 35h14l-7 9Z" fill="white"/>
    <path d="M${center - 7} 103h14l-7-10Z" fill=${cherry}/>
    <path d="M28 14h340l-1 1H42L19 77V25Q19 14 28 14" fill="#ffffff" opacity=".16"/>
    <rect x="0" y="115" width="400" height="8" rx="3" fill="url(#gmChrome)"/>
  </svg>`
}

function machine(p: Face['patch'], tick: number) {
  const phase = (tick * p.rate!) / (18 * p.size!)
  return html`<svg viewBox="0 0 400 140" width="100%" aria-hidden="true" style="display:block">
    <defs>
      <linearGradient id="gmPaint" x2="0" y2="100%">
        <stop stop-color="#52b4af"/><stop offset=".25" stop-color="#91e7d2"/>
        <stop offset=".88" stop-color="#65c2b6"/><stop offset="1" stop-color="#338288"/>
      </linearGradient>
      <linearGradient id="gmCup">
        <stop stop-color="#952948"/><stop offset=".27" stop-color="#ef5366"/>
        <stop offset=".6" stop-color="#ff9091"/><stop offset="1" stop-color="#bb3552"/>
      </linearGradient>
      <clipPath id="gmCone"><path d="M154 81h92l-46 47Z"/></clipPath>
    </defs>
    <path d="M1 0h398v119q0 20-20 20H21q-20 0-20-20Z" fill="url(#gmPaint)" stroke="#b9ede3" stroke-width="2"/>
    ${[0, 1].map(
      side => svg`<g transform="translate(${side * 264} 0)">
      <rect x="19" y="12" width="98" height="112" rx="15" fill="#36777c" stroke="#c7f5e6" stroke-width="2"/>
      ${bolt(11, 11, 34)}${bolt(125, 128, 65)}
    </g>`,
    )}
    <rect x="134" y="0" width="132" height="133" rx="13" fill="url(#gmChrome)" stroke="#36727b" stroke-width="2"/>
    <rect x="140" y="2" width="120" height="124" rx="10" fill="#133748" stroke="#173340" stroke-width="2"/>
    <path d="M142 111Q153 35 255 9L226 4Q162 20 142 60Z" fill="#82f4ed" opacity=".08"/>
    <path d="M155 0h90l-20 20h-50Z" fill="url(#gmChrome)" stroke="#0a2537" stroke-width="2"/>
    <rect x="172" y="15" width="56" height="10" rx="4" fill="#24495a" stroke="#9acace" stroke-width="2"/>
    ${Array.from(
      { length: 9 },
      (_, i) => svg`
      <path d="M${175 + ((i * 6 + phase * 4) % 52)} 17l-2 5" stroke="#c8eee7" stroke-width="2"/>`,
    )}
    ${Array.from({ length: 22 }, (_, i) => {
      const t = (i * 0.61 + phase * 0.4) % 1,
        x = 200 + Math.sin(i * 7) * (17 + t * 23)
      return svg`<rect x="-2" y="-2" width="4" height="5" rx="1" fill=${i % 3 ? '#f1fffe' : mint}
        transform="translate(${x} ${28 + t * t * 45}) rotate(${i * 11 + phase * 70})"/>`
    })}
    <path d="M153 83Q150 70 163 68Q160 57 176 57Q183 45 196 52Q212 42 224 59Q241 56 239 71Q252 75 247 83Z"
      fill="#9ee8f2" stroke="#eaffff" stroke-width="3"/>
    <path d="M159 75q7-3 17 0t15-9q4-13 13 0t12-2q7-6 21 9q-11-25-27-20q-9-10-21 0q-25 2-30 22"
      fill="#fffceb"/>
    ${Array.from(
      { length: 24 },
      (_, i) => svg`
      <path d="M-2 0h4" stroke=${[mint, '#fffdf9', '#268dae', cherry][i % 4]} stroke-linecap="round" stroke-width="3"
        transform="translate(${168 + ((i * 43) % 64)} ${66 + ((i * 8) % 13)}) rotate(${i * 39})"/>`,
    )}
    <path d="M154 81h92l-46 47Z" fill="url(#gmCup)"/>
    <g clip-path="url(#gmCone)" stroke="#fff4d9" stroke-width="8">
      ${[0, 1, 2, 3].map(i => svg`<path d="M139 ${99 + 17 * i}l119-44"/>`)}
    </g>
    <rect x="150" y="79" width="100" height="8" rx="4" fill="#ffe6d0" stroke="#ad384d" stroke-width="2"/>
    <path d="M131 128h138" stroke="#e4f6d9" stroke-width="5" stroke-linecap="round"/>
  </svg>`
}

function controls({ patch: p, change, tick }: Face) {
  const column =
    'position:absolute;top:10%;width:22%;height:77%;display:grid;grid-template-rows:1fr 1fr;gap:5%'
  const button = (active: boolean) =>
    'padding:0 1px;min-height:0;min-width:0;border:1px solid #215969;' +
    'font:bold clamp(11px,3.6cqi,15px)/1.1 system-ui;border-radius:8px;outline-color:#fff;letter-spacing:.2px;' +
    (active
      ? 'background:linear-gradient(#ffc762,#fff1b8);box-shadow:inset 0 3px 3px #78390e61,0 1px #cef8e7;'
      : 'background:linear-gradient(#fffdea,#cee9dc);box-shadow:inset 0 2px white,0 3px #183941;') +
    'color:' +
    ink
  return html`<div style="position:relative">
    ${machine(p, tick)}
    <div style=${column + ';left:6%'}>
      ${keyButton(html, { label: 'Hold', pressed: !p.motion, style: button(!p.motion) }, 'Hold', () =>
        change({ motion: 0 }),
      )}
      ${keyButton(html, { label: 'Scan', pressed: !!p.motion, style: button(!!p.motion) }, 'Scan', () =>
        change({ motion: 1, scan: p.scan || 7 }),
      )}
    </div>
    <div style=${column + ';right:6%'}>
      ${keyButton(
        html,
        { label: 'Grab Falls', hint: 'Grab recent Falls audio', style: button(!!p.take) },
        'Grab Falls',
        () => change({ take: (p.take! % 65535) + 1, kept: 0 }),
      )}
      ${keyButton(
        html,
        { label: 'Snow', hint: 'Seeded noise', pressed: !p.take, style: button(!p.take) },
        'Snow',
        () => change({ take: 0 }),
      )}
    </div>
  </div>`
}

function windows({ patch: p, change }: Face) {
  return html`<div role="group" aria-label="Grain window"
    style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px">
    ${windowNames.map((name, window) => {
      const value = { ...p, window }
      const path = Array.from(
        { length: 61 },
        (_, i) => (i ? 'L' : 'M') + (i + 2) + ' ' + (21 - 19 * contour(value, i / 60)).toFixed(1),
      ).join('')
      return keyButton(
        html,
        {
          label: name,
          pressed: p.window === window,
          style: 'padding:4px 1px;font:600 clamp(11px,3.4cqi,13px) system-ui;min-height:44px',
        },
        html`<svg aria-hidden="true" viewBox="0 0 64 23" width="74%" style="display:block;margin:0 auto 2px;max-height:28px">
          <path d=${path + 'Z'} fill="currentColor" opacity=".2"/>
          <path d=${path} stroke="currentColor" stroke-width="2.5" fill="none" stroke-linejoin="round"/>
        </svg>${name}`,
        () => change({ window }),
      )
    })}
  </div>`
}

function keys({ patch: p, change }: Face) {
  const key = p.key!
  return html`<div style="display:flex;justify-content:space-between;align-items:center;font-size:12px">
      <span>Key shift</span><output style="color:#ffe591;font:600 13px monospace">${signed(key)} st</output>
    </div>
    <div role="group" aria-label="Key shift in semitones"
      style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px">
      ${[-13, -12, -7, 0, 7, 12, 13].map(v => {
        const step = Math.abs(v) === 13
        const next = step ? key + Math.sign(v) : v
        const label = step ? (v < 0 ? 'Down one semitone' : 'Up one semitone') : signed(v) + ' semitones'
        const disabled = Math.abs(next) > 12
        return keyButton(
          html,
          {
            label,
            hint: label,
            disabled,
            pressed: step ? undefined : key === v,
            style:
              'padding:0;min-height:36px;font:700 clamp(11px,3.4cqi,14px) monospace;box-shadow:inset 0 -4px #0004;' +
              (disabled ? 'opacity:.5;' : ''),
          },
          step ? (v < 0 ? '−' : '+') : signed(v),
          () => {
            if (!disabled) change({ key: next })
          },
        )
      })}
    </div>`
}

export const face: Draw = state => {
  const { patch: p, change } = state
  const reading = p.take ? readHopper(p) : undefined
  async function keep(e: Event) {
    if (!reading?.keep) return
    const button = e.currentTarget as HTMLButtonElement
    const feedback = button.nextElementSibling
    button.disabled = true
    try {
      const kept = await reading.keep()
      // Never attach an asynchronous save to a replaced take or closed face.
      if (button.isConnected && readHopper(p) === reading) change({ kept })
    } catch {
      if (feedback && button.isConnected && readHopper(p) === reading) {
        feedback.textContent = 'Storage unavailable · Take in memory'
      }
    } finally {
      button.disabled = false
    }
  }
  const name = reading ? (p.kept ? 'LOCAL' : 'FALLS') : 'SNOW'
  const status = reading
    ? p.kept
      ? 'Kept locally'
      : 'In memory'
    : !p.take
      ? 'Seeded noise'
      : p.kept
        ? 'Take unavailable'
        : 'Waiting for Falls'
  return html`<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:7px;min-width:0;padding:2px 1px 4px">
    <div>${hopper(state, reading?.trace ?? trace, reading?.seconds ?? 4, name)}${controls(state)}</div>
    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px;font-size:12px">
      <label style="display:flex;align-items:center;gap:5px">Length
        ${rowMenu(
          html,
          { label: 'Grab length', style: 'padding:3px' },
          [2, 4, 8, 16].map(n => ({ id: String(n), label: n + ' s' })),
          String(p.seconds),
          n => change({ seconds: Number(n) }),
        )}
      </label>
      <span role="status" style="color:#a5d4da;margin-right:auto">${status}</span>
      ${
        p.kept && !p.take
          ? keyButton(html, { label: 'Recall', hint: 'Recall local take' }, 'Recall', () =>
              change({ take: 1 }),
            )
          : null
      }
      ${
        reading?.keep
          ? html`${keyButton(
              html,
              { label: 'Keep', hint: 'Keep in local browser storage', style: 'padding:4px 7px' },
              'Keep',
              keep,
            )}
        <span role="status" style="color:#ffbcbe"></span>`
          : null
      }
    </div>
    <div style="font-size:12px">Grain window</div>
    ${windows(state)}
    ${keys(state)}
  </div>`
}

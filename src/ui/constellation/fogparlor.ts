import { html, svg } from 'lit'
import { colors } from '@waterfallsim/studio/scene/constellation/fogparlor'
import type { Draw } from '@waterfallsim/studio/ui/constellation/types'

const aqua = '#8be9d8'
const brass = '#f4c386'
const label = 'font:600 11px/1.35 ui-monospace,monospace;letter-spacing:.08em'
const row = 'display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap'
const press = 'min-width:0;min-height:40px;padding:4px 2px;font:600 13px system-ui;border-radius:4px'
const ticks = Array.from({ length: 41 }, (_, i) => i)
const folds = Array.from({ length: 9 }, (_, i) => i)
const flecks = Array.from({ length: 34 }, (_, i) => i)

export const face: Draw = ({ patch: p, tick, change }) => {
  const wet = (p.blend! * p.space!) / 10000
  const dry = 1 - p.blend! / 100
  const step = p.shift!
  const shift = (step > 0 ? '+' : '') + step + ' st'
  const dark = p.gain === 0 || (!dry && !wet)
  const status = p.gain === 0 ? 'GAIN OFF' : !wet ? 'ROOM OFF' : !dry ? 'ROOM ONLY' : 'DIRECT + ROOM'
  const mist = p.stasis! / 1000
  const phase = tick * 0.12
  const cutoff = Math.log(p.filter! / 80) / Math.log(5000 / 80)
  const moon = 20 + p.size! * 0.24
  const rise = 84 - step * 1.5
  const seed = p.seed!
  const drift = (x: number, i: number) => {
    const slow = 0.019 * x + i * 0.83 + phase / (0.5 + mist)
    const shimmer = Math.sin(x * 0.068 - phase + i + seed)
    return 122 + i * 8 + Math.cos(slow) * (7 + 11 * wet) + shimmer * (1 - mist) * 6
  }
  return html`
    <section style="min-width:0;background:linear-gradient(140deg,#34303a,#171e29 40%,#302a31);color:#f6e5cb;
      border:1px solid #9f815c;border-radius:8px;padding:8px;box-shadow:inset 0 1px #fce3bf65,inset 0 -3px #0a101a">
      <header style="${row};${label};padding:1px 2px 8px">
        <span style="color:${aqua}">${p.filter} Hz</span>
        <span style="color:${dark ? '#f59e81' : brass}">${status}</span>
        <span style="color:#ded3ff">${shift}</span>
      </header>
      <div style="background:#101723;box-shadow:0 1px #ae9177,inset 0 2px 4px #0008;border:2px solid #0c111a;border-radius:5px;overflow:hidden">
        <svg role="img" aria-label=${`Filter position, room size and spectral shift. ${status}. Stasis ${p.stasis} milliseconds.`}
          viewBox="0 0 520 218" width="100%" style="display:block">
          <defs>
            <linearGradient id="fog-vault" x2="0" y2="1">
              <stop stop-color="#141932"/><stop offset=".51" stop-color="#5a4268"/>
              <stop offset=".76" stop-color="#ec9d79"/><stop offset="1" stop-color="#302f4f"/>
            </linearGradient>
            <linearGradient id="fog-tide" x2="0" y2="1">
              <stop stop-color="#55cec3"/><stop offset="1" stop-color="#0c273e"/>
            </linearGradient>
            <radialGradient id="fog-amber"><stop stop-color="#fff7dc"/><stop offset="1" stop-color="#ffbf77"/></radialGradient>
            <clipPath id="fog-lens"><path d="M38 194V80L86 32H434L482 80V194Z"/></clipPath>
          </defs>
          <path fill="#242535" stroke="#bd905f" stroke-width="2" d="M28 204V76L82 22H438L492 76V204Z"/>
          <g clip-path="url(#fog-lens)">
            <path fill="url(#fog-vault)" d="M36 30H484V197H36Z"/>
            <g opacity=${0.16 + 0.84 * wet}>
              ${folds.map(
                i => svg`<circle cx="260" cy=${rise} r=${moon + i * 7.4} fill="none"
                stroke="#f9ba8b" stroke-width=${i === 2 ? 2 : 0.9} opacity=${0.8 - i * 0.065}/>`,
              )}
              <circle cx="260" cy=${rise} r=${moon} fill="url(#fog-amber)"/>
              ${flecks.map(i => {
                const x = 45 + ((seed + 53 * i) % 427)
                const y = 35 + ((seed * 7 + i * 113 + tick * 1.6) % 96)
                return svg`<path transform=${`translate(${x} ${y})`} d="M-4 0H4M0 -4V4" stroke="#fff7db"
                  stroke-width="1.4" opacity=${((0.55 + 0.45 * Math.sin(i + tick)) * p.dust!) / 100}/>`
              })}
            </g>
            <path fill="#353853" d="M32 91L95 63L145 112L173 97L226 142L256 151L303 117L328 128L427 55L496 112V201H32Z"/>
            <path fill="#192f44" d="M36 108L79 85L156 143L208 129L278 163L396 85L428 109L488 84V200H36Z"/>
            ${folds.map(i => {
              const points = ticks.map(j => {
                const x = 30 + j * 11.5
                return `${x},${drift(x, i).toFixed(1)}`
              })
              return svg`<path d=${`M${points.join('L')}V210H30Z`} fill="url(#fog-tide)" fill-opacity=${0.13 + wet * 0.13}
                stroke=${i % 3 ? aqua : '#fde7bb'} stroke-width="1.05" opacity=${0.58 + dry * 0.35}/>`
            })}
            <path fill="#111c2a" fill-opacity=${dark ? 0.8 : 0.06} d="M38 30H482V194H38Z"/>
          </g>
          <g fill="none" stroke=${brass}>
            <path d="M38 194V80L86 32H434L482 80V194ZM14 189V74L78 10H442L506 74V189" stroke-width="1.8"/>
            ${[0, 1].map(
              i => svg`<g transform=${i ? 'translate(520 0) scale(-1 1)' : ''}>
              <path d="M9 172V65L62 12M20 156V82L70 32M0 198H28M42 204H230L240 212H260"/>
              <path d="M14 170L22 180L14 190L6 180Z" fill=${brass}/>
            </g>`,
            )}
            ${ticks.map(
              i => svg`<path d=${`M${92 + i * 8.4} 14v${i % 5 ? 4 : 11}`}
              opacity=${i <= cutoff * 40 ? 1 : 0.38} stroke-width="2"/>`,
            )}
            <path transform=${`translate(${92 + 336 * cutoff} 30)`} d="M-6 -9H6L0 1Z" fill=${aqua} stroke=${aqua}/>
          </g>
        </svg>
        <div style="display:flex;height:5px;background:#121720" aria-hidden="true">
          <span style="width:${100 * dry}%;background:${aqua}"></span>
          <span style="width:${p.blend}%;background:${brass};opacity:${p.space! / 100}"></span>
        </div>
      </div>
      <div style="${row};${label};margin:8px 0 5px">
        <span style="color:${aqua}">NOISE ${100 - p.sample!}%</span>
        <span style="color:${brass}">SAMPLE ${p.sample}%</span>
      </div>
      <div role="group" aria-label="Noise color" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px">
        ${colors.map((name, i) => {
          const picked = p.color === i
          const ink = ['#c0e8eb', '#f2b9c7', '#eab17d'][i]!
          return html`<button type="button" aria-pressed=${picked} @click=${() => change({ color: i })}
            style="${press};background:${picked ? ink : '#161d2b'};color:${picked ? '#171929' : ink};
            border:1px solid ${picked ? ink : '#595564'};box-shadow:inset 0 -3px #0003">${name}</button>`
        })}
      </div>
      <div style="display:grid;grid-template-columns:42px minmax(0,1fr) 42px;gap:6px;align-items:center;margin-top:7px">
        <button type="button" aria-label="Previous noise seed" style=${press}
          @click=${() => change({ seed: seed === 1 ? 999 : seed - 1 })}>−</button>
        <div style="${label};padding:10px 1px;text-align:center;background:#101923;color:${brass};border:1px solid #605452;border-radius:3px">
          SEED ${String(seed).padStart(3, '0')}
        </div>
        <button type="button" aria-label="Next noise seed" style=${press}
          @click=${() => change({ seed: (seed % 999) + 1 })}>+</button>
      </div>
    </section>
  `
}

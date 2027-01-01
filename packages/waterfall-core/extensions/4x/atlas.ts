import { html, svg } from 'lit'
import type { Desk, Planet } from '@4xsimulator/sdk/model'
import { landmarks } from '@4xsimulator/sdk/works'
import { siteOf } from '@4xsimulator/sdk/fleet'
import { deposit, scanned, luxuries } from '@4xsimulator/sdk/voyages'

const tau = Math.PI * 2
const cells = Array.from({ length: 19 * 17 }, (_, i) => {
  const r = Math.floor(i / 19) - 8,
    x = ((i % 19) - 9 + (r % 2) / 2) * 48,
    y = r * 24 * Math.sqrt(3)
  return { x, y, radius: Math.hypot(x, y) }
}).filter(c => Math.abs(c.x) < 350 && Math.abs(c.y) < 340)
// Group the fixed stars into three paths. The mesh relief sliders leave them in place.
const sky = [0.8, 1.3, 2.1].map((size, k) => {
  const dots = cells.filter((_, i) => (i % 11 === 0 ? 2 : i % 4 === 0 ? 1 : 0) === k)
  const path = dots
    .map(({ x, y }, i) => `M${(i * 233 + 6000 + x) % 640} ${Math.round((i * 143 + 880 + y) % 440)}h.1`)
    .join('')
  return svg`<path d=${path} stroke="#d8e9ff" stroke-width=${size} stroke-linecap="round" opacity=${0.44 + k * 0.16}/>`
})

function caption(name: string, max: number) {
  const letters = Array.from(name)
  if (letters.length <= max) return name
  // Preserve the distinguishing numeral in a family of long planet names.
  const numeral = name.match(/ [IV]{1,4}$/)?.[0] ?? ''
  return letters.slice(0, max - 1 - numeral.length).join('') + '…' + numeral
}

const suns = {
  Gold: '#ffd263',
  Blue: '#83beff',
  White: '#eefaff',
  Red: '#ff784c',
  Amber: '#ff9850',
  Pulsar: '#a3ffff',
  Binary: '#fff7cd',
}
export function atlas(d: Desk, token: (p: Planet | undefined, j: number, size: number) => unknown) {
  let grid = true,
    rings = true,
    relief = 55,
    angle = 0
  return (site: number, select: (i: number) => void) => {
    const g = d.game,
      s = g.systems[d.system]!,
      sun = suns[s.star],
      known = scanned(s, g.player)
    const project = (x: number, y: number) => {
      const r = Math.hypot(x, y)
      const z =
        relief * 0.01 * (Math.cos(r / 18 + s.z) * 9 + Math.sin(x / 49 + y / 62) * 8 + Math.exp(-r / 46) * 41)
      return { u: 320 + x, v: 222 + y * (1 - relief * 0.004) + z }
    }
    const point = (x: number, y: number) => {
      const { u, v } = project(x, y)
      return u.toFixed(1) + ',' + v.toFixed(1)
    }
    const hex = (x: number, y: number) =>
      Array.from({ length: 6 }, (_, i) => {
        const a = ((i + 0.5) * tau) / 6
        return point(x + (Math.cos(a) * 48) / Math.sqrt(3), y + (Math.sin(a) * 48) / Math.sqrt(3))
      }).join(' ')
    // Each contour band is one SVG path, sharing projected edges with the hit targets.
    const mesh = () => {
      const bands = ['', '', '', '', '']
      for (const { x, y, radius } of cells) {
        const slope = Math.sin(radius / 18 + s.z) * (y / (radius || 1))
        const band = Math.round(2 + slope * relief * 0.02)
        bands[band] = bands[band]! + 'M' + hex(x, y) + 'Z'
      }
      return bands.map(
        (path, i) =>
          svg`<path d=${path} stroke="#92d3ff33" stroke-width=".7" fill="#69bcf0" fill-opacity=${0.012 + i * 0.023}/>`,
      )
    }
    const star = project(0, 0)
    const available = cells
      .map(c => ({ ...c, ...project(c.x, c.y) }))
      .filter(
        c =>
          c.radius >= 78 &&
          c.u > 56 &&
          c.u < 584 &&
          c.v > 36 &&
          c.v < 394 &&
          Math.hypot(c.u - star.u, c.v - star.v) > 73,
      )
    const placed: ((typeof available)[number] & { i: number })[] = []
    const order = s.planets.map((_, i) => i).sort((a, b) => s.planets[a]!.orbit - s.planets[b]!.orbit)
    for (const i of [...order, -5, -3, -2, -1, -4]) {
      const p = s.planets[i]
      const theta = (p?.phase ?? [0, 0.45, 2.4, 4, 5.6, 3.1][-i]!) + (angle * tau) / 360
      const r = p ? 82 + (184 * (order.indexOf(i) + 0.25)) / order.length : [0, 254, 211, 171, 269, 80][-i]!
      const score = (c: (typeof available)[number]) => {
        let cost =
          Math.hypot(c.x - r * Math.cos(theta), c.y - r * Math.sin(theta)) + 2 * Math.abs(c.radius - r)
        for (const other of placed) {
          const range = Math.max(Math.abs(c.u - other.u) / 106, Math.abs(c.v - other.v) / 80)
          if (range < 1) cost += 1000 * (1 - range)
        }
        return cost
      }
      let best = available[0]!,
        value = Infinity
      for (const c of available) {
        const cost = score(c)
        if (cost < value) {
          best = c
          value = cost
        }
      }
      placed.push({ ...best, i })
    }
    const belt = placed.find(c => c.i === -3)!.radius
    const selectedOrbit = site >= 0 ? placed.find(c => c.i === site)?.radius : undefined
    const orbits = [...new Set(placed.filter(c => c.i >= 0).map(c => c.radius))]
    const press = (i: number) => {
      select(i)
      if (i >= 0) d.inspect(i)
    }
    const ring = (r: number) =>
      Array.from({ length: 97 }, (_, i) =>
        point(Math.cos((tau * i) / 96) * r, Math.sin((tau * i) / 96) * r),
      ).join(' ')
    const slider = (label: string, n: number, max: number, change: (v: number) => void) =>
      html`<label>${label}<input aria-label=${label} style="width:100%;min-width:0;accent-color:#9ae1ff" type="range" min="0" max=${max} .value=${String(n)} @input=${(
        e: Event,
      ) => {
        change(Number((e.target as HTMLInputElement).value))
        d.refresh()
      }}></label>`
    return html`<div class="row"><button aria-pressed=${grid} @click=${() => {
      grid = !grid
      d.refresh()
    }}>Hex grid</button><button aria-pressed=${rings} @click=${() => {
      rings = !rings
      d.refresh()
    }}>Rings</button>
 <small>${known ? '◆ Deposits mapped' : '◇ Send a scientist'}</small></div>
 <svg class="star-map" viewBox="0 0 640 440" aria-label="System relief map" style="width:100%;display:block;flex:none;background:#061321;border:1px solid #33536b;border-radius:9px">
 <style>
    .star-map .brief {display:none}
    .star-map g[role=button]:is(:hover,:focus-visible) .bezel {stroke:#fff;stroke-width:2.5}
    .star-map g[role=button]:is(:hover,:focus-visible) .caption {fill:#fff}
    @container(max-width:440px){
      .star-map .brief {display:inline;font-size:21px}
      .star-map .full {display:none}
      .star-map .badge {font-size:19px}
    }
 </style>
 <defs>
   <radialGradient id="atlas-sun">
     <stop stop-color="#fff"/><stop offset=".125" stop-color="#fffbe9"/>
     <stop offset=".19" stop-color=${sun}/><stop offset=".204" stop-color=${sun} stop-opacity=".7"/>
     <stop offset=".35" stop-color=${sun} stop-opacity=".23"/><stop offset="1" stop-color=${sun} stop-opacity="0"/>
   </radialGradient>
   <radialGradient id="atlas-sky" r=".65">
     <stop stop-color="#2c3c56"/><stop offset=".45" stop-color="#101e36"/><stop offset="1" stop-color="#030918"/>
   </radialGradient>
   <linearGradient id="atlas-track" x2="0" y2="1">
     <stop stop-color="#94b9e1" stop-opacity=".28"/><stop offset="1" stop-color="#a3dcfa" stop-opacity=".76"/>
   </linearGradient>
 </defs>
 <rect width="640" height="440" fill="url(#atlas-sky)"/>
 ${sky}
 ${grid ? mesh() : null}
 ${
   rings
     ? orbits.map(radius => {
         const active = radius === selectedOrbit
         const path = ring(radius)
         return svg`<g fill="none">
     ${active ? svg`<polyline points=${path} stroke="#73edd94d" stroke-width="6"/>` : null}
     <polyline points=${path} stroke=${active ? '#a6fff0' : 'url(#atlas-track)'} stroke-width=${active ? 2 : 1.4} stroke-dasharray=${active ? 'none' : '7 4'}/>
    </g>`
       })
     : null
 }
 <g fill="#efc79f">${Array.from({ length: 95 }, (_, i) => {
   const a = (i * tau) / 95,
     r = belt + Math.sin(i * 1.7) * 8
   const { u, v } = project(r * Math.cos(a), r * Math.sin(a))
   return svg`<circle cx=${u} cy=${v} r=${0.7 + (i % 4) * 0.4} opacity=${0.25 + (i % 5) * 0.12}/>`
 })}</g>
 <g transform=${`translate(320 ${star.v})`}>
   <path d="M-87 0L0 -2L87 0L0 2Z M0 -54L1.5 0L0 54L-1.5 0Z" fill=${sun} opacity=".62"/>
   <path d="M-28 -28L28 28 M-28 28L28 -28" stroke=${sun} opacity=".48"/>
   ${
     s.star === 'Binary'
       ? svg`<circle cx="-9" cy="4" r="64" fill="url(#atlas-sun)"/><circle cx="13" cy="-6" r="44" fill="url(#atlas-sun)"/>`
       : svg`<circle r=${s.star === 'Pulsar' ? 45 : 85} fill="url(#atlas-sun)"/>`
   }
 </g>
 ${placed.map(c => {
   const i = c.i,
     p = s.planets[i],
     label = p?.name ?? landmarks[-i - 1]!.name
   const mine = deposit(s, i),
     f = p ? g.factions[p.owner] : undefined
   const count = g.fleets.filter(v => v.at === d.system && siteOf(g, v) === i).length
   const active = site === i
   const ink = active ? '#99ffea' : p ? '#eefaff' : '#ffdfa8'
   const size = p ? 40 + p.size : 36
   const brief = p
     ? label.startsWith(s.name + ' ')
       ? label.slice(s.name.length + 1)
       : label
     : ['Gate', 'Abbey', 'Belt', 'Comet', 'Flare'][-i - 1]!
   const key = (e: KeyboardEvent) => {
     if (e.key === 'Enter' || e.key === ' ') {
       e.preventDefault()
       press(i)
     }
   }
   return svg`<g role="button" aria-pressed=${active} aria-label=${label} tabindex="0" data-site=${i} style="cursor:pointer" @keydown=${key} @click=${() => press(i)}>
 <title>${label} · ${f?.name ?? p?.climate ?? 'Landmark'} ${mine ? (known ? luxuries[mine.type] : 'Unexplored deposit') : ''}${count ? ' · Fleets ' + count : ''}</title>
 <polygon points=${hex(c.x, c.y)} fill=${active ? '#75ebd62b' : 'transparent'} stroke=${active ? ink : 'none'} stroke-width="1.5"/>
 <g transform=${`translate(${c.u} ${c.v - 4})`}>
   <rect x="-36" y="-31" width="72" height="72" rx="16" fill="transparent"/>
   <circle class="bezel" r="23" fill="#071125" fill-opacity=".78" stroke=${f?.color ?? (active ? ink : '#6487a479')} stroke-width=${f ? 3 : 1}/>
   ${active ? svg`<circle fill="none" r="28" stroke="#92ffed" stroke-width="3" stroke-dasharray="13 30.98" transform="rotate(32)"/>` : null}
   <g transform=${`translate(${-size / 2} ${-size / 2})`}>${token(p, i, size)}</g>
   <text class="caption" text-anchor="middle" paint-order="stroke" stroke="#030b1b" stroke-linejoin="round" stroke-width="5" font-size="15" font-weight="650" y="40" fill=${ink}><tspan class="full">${p ? caption(label, 11) : label.length > 11 ? brief : label}</tspan><tspan class="brief">${caption(brief, 6)}</tspan></text>
   <g class="badge" font-size="15" font-weight="700" stroke="#05101e" stroke-width="4" paint-order="stroke" fill="#ffe29f">
     ${mine ? svg`<text x="-32" y="-12">${known ? '◆' : '◇'}</text>` : null}
     ${count ? svg`<text x="16" y="-12">➤${count}</text>` : null}
   </g>
 </g></g>`
 })}
 </svg><div class="grid">${slider('Relief', relief, 100, v => (relief = v))}${slider('Rotation', angle, 360, v => (angle = v))}</div>`
  }
}

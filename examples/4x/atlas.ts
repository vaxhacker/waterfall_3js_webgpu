import { html, svg } from 'lit'
import type { Desk, Planet } from '@4xsimulator/sdk/model'
import { landmarks } from '@4xsimulator/sdk/works'
import { siteOf } from '@4xsimulator/sdk/fleet'
import { deposit, scanned, luxuries } from '@4xsimulator/sdk/voyages'

const tau = Math.PI * 2
const cells = Array.from({ length: 19 * 17 }, (_, i) => {
  const r = Math.floor(i / 19) - 8,
    x = ((i % 19) - 9 + r / 2) * 48,
    y = r * 24 * Math.sqrt(3)
  return { x, y, radius: Math.hypot(x, y) }
}).filter(c => Math.abs(c.x) < 350 && Math.abs(c.y) < 340)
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
    const available = cells
      .map(c => ({ ...c, ...project(c.x, c.y) }))
      .filter(c => c.radius >= 78 && c.u > 47 && c.u < 593 && c.v > 29 && c.v < 399)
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
          const range = Math.hypot((c.u - other.u) / 96, (c.v - other.v) / 73)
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
    const star = project(0, 0)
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
 <defs>
 <radialGradient id="sundisc"><stop stop-color="#fff"/><stop offset=".24" stop-color=${sun}/><stop offset=".32" stop-color=${sun} stop-opacity=".38"/><stop offset="1" stop-color=${sun} stop-opacity="0"/></radialGradient>
 <radialGradient id="velvet"><stop stop-color="#263753"/><stop offset="1" stop-color="#041021"/></radialGradient>
 </defs>
 <rect width="640" height="440" fill="url(#velvet)"/>
 ${cells.map(({ x, y }, i) => svg`<circle cx=${(i * 233 + 6000 + x) % 640} cy=${(i * 143 + 880 + y) % 440} fill="#ceebff" opacity=${0.14 + (i % 5) * 0.11} r=${i % 7 === 0 ? 1.2 : 0.6}/>`)}
 ${grid ? cells.map(({ x, y }) => svg`<polygon points=${hex(x, y)} stroke="#7ab4d64a" stroke-width=".7" fill="#5080a9" fill-opacity=${0.035 + 0.025 * Math.cos(Math.hypot(x, y) / 18 + s.z)}/>`) : null}
 ${rings ? placed.filter(c => c.i >= 0).map(c => svg`<polyline points=${ring(c.radius)} fill="none" stroke=${c.i === site ? '#ffd696' : '#96cffa77'} stroke-width=${c.i === site ? 2 : 1.2} stroke-dasharray=${c.i === site ? 'none' : '5 4'}/>`) : null}
 ${Array.from({ length: 95 }, (_, i) => {
   const a = (i * tau) / 95,
     r = placed.find(c => c.i === -3)!.radius + Math.sin(i * 1.7) * 8
   const { u, v } = project(r * Math.cos(a), r * Math.sin(a))
   return svg`<circle cx=${u} cy=${v} r=${0.7 + (i % 4) * 0.4} fill="#d4b7a789"/>`
 })}
 <circle cx="320" cy=${star.v} r="76" fill="url(#sundisc)"/>
 <path d=${'M275 ' + star.v + 'h90 M320 ' + (star.v - 44) + 'v88'} stroke="#fff8d978"/>
 ${placed.map(c => {
   const i = c.i,
     p = s.planets[i],
     label = p?.name ?? landmarks[-i - 1]!.name
   const mine = deposit(s, i),
     f = p ? g.factions[p.owner] : undefined
   const count = g.fleets.filter(v => v.at === d.system && siteOf(g, v) === i).length
   const text = label.length > 13 ? label.slice(0, 12) + '…' : label
   const size = p ? 34 + p.size : 32
   const key = (e: KeyboardEvent) => {
     if (e.key === 'Enter' || e.key === ' ') {
       e.preventDefault()
       press(i)
     }
   }
   return svg`<g role="button" aria-pressed=${site === i} aria-label=${label} tabindex="0" data-site=${i} style="cursor:pointer" @keydown=${key} @click=${() => press(i)}>
 <title>${label} · ${f?.name ?? p?.climate ?? 'Landmark'} ${mine ? (known ? luxuries[mine.type] : 'Unexplored deposit') : ''}</title>
 <polygon points=${hex(c.x, c.y)} fill=${i === site ? '#efb7604a' : 'transparent'} stroke=${i === site ? '#ffdb8c' : (f?.color ?? 'none')} stroke-width="2"/>
 <g transform=${'translate(' + c.u + ' ' + c.v + ')'}>
 <g transform=${'translate(' + -size / 2 + ' ' + (-size / 2 - 4) + ')'}>${token(p, i, size)}</g>
 <text text-anchor="middle" paint-order="stroke" stroke="#05101e" stroke-width="4" font-size="13" font-weight="600" y="30" fill=${site === i ? '#ffdd9b' : (f?.color ?? '#daebff')}>${text}</text>
 <text font-size="13" x="18" y="-11" stroke="#05101e" stroke-width="3" paint-order="stroke" fill="#ffe29f">${count ? '➤' + count : mine ? (known ? '◆' : '◇') : ''}</text>
 </g></g>`
 })}
 </svg><div class="grid">${slider('Relief', relief, 100, v => (relief = v))}${slider('Rotation', angle, 360, v => (angle = v))}</div>`
  }
}

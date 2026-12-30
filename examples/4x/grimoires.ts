import { html, svg } from 'lit'
import { codex, funds, paths, price, projects, requires, study, topics } from '@4xsimulator/sdk/culture'
import { monthlyIncome } from '@4xsimulator/sdk/economy'
import { armour, firepower, jumps } from '@4xsimulator/sdk/fleet'
import { note, type Desk, type Faction, type Galaxy } from '@4xsimulator/sdk/model'

type Branch = 0 | 1

// A discovery already learned by grant or under the other rules still counts.
// Stop at that point instead of retroactively charging for its ancestors.
export function plan(f: Faction, branch: Branch, goal: number) {
  if (!Number.isInteger(branch) || !Number.isInteger(goal) || !paths[branch]?.[goal])
    throw Error('Choose a discovery.')
  const c = codex(f)
  const known = c[topics[branch]]
  const steps = new Set<number>()
  function visit(n: number) {
    if (known.includes(n) || steps.has(n)) return
    for (const parent of requires(n, c.web)) visit(parent)
    steps.add(n)
  }
  visit(goal)
  const order = [...steps]
  return { order, cost: order.reduce((sum, n) => sum + price(n), 0) }
}

export function learnPath(g: Galaxy, id: number, branch: Branch, goal: number, funding: 'realm' | 'grant') {
  const f = g.factions[id]
  if (!Number.isInteger(id) || !f || f.extinct) throw Error('Choose a living realm.')
  if (funding !== 'grant' && funding !== 'realm') throw Error('Choose realm funds or a designer grant.')
  const { order, cost } = plan(f, branch, goal)
  if (!order.length) throw Error('Already learned.')
  const key = funds[branch]
  const c = codex(f)
  if (funding === 'realm' && c[key] < cost) throw Error('Need ' + (cost - c[key]) + ' more ' + key + '.')
  // Use the same completion as a monthly study. It clears a matching project
  // and preserves any unrelated work, including the other branch.
  for (const n of order) study(g, id, branch, n, true)
  if (funding === 'realm') f.codex![key] -= cost
  const payment = funding === 'realm' ? 'spent ' + cost + ' ' + key : 'free designer grant'
  note(g, f.name + ' · Path to ' + paths[branch][goal]![0] + ' · ' + payment)
}

// Reuse the ordinary forecast with only the proposed discoveries changed.
function consequences(g: Galaxy, id: number, branch: Branch, order: number[]) {
  const f = g.factions[id]!
  const c = codex(f)
  const key = topics[branch]
  const after = { ...f, codex: { ...c, [key]: [...c[key], ...order] } }
  const factions = [...g.factions]
  factions[id] = after
  const before = monthlyIncome(g, id)
  const projected = monthlyIncome({ ...g, factions }, id)
  const values = [
    ['Credits / month', before.credits, projected.credits],
    ['Ore / month', before.ore, projected.ore],
    ['Science / month', before.science, projected.science],
    ['Growth / month', before.growth, projected.growth],
    ['Fleet jumps', jumps(f), jumps(after)],
    ['Firepower', firepower(f) + '%', firepower(after) + '%'],
    ['Armour', armour(f) + '%', armour(after) + '%'],
  ] as const
  const changed = values.filter(([, start, end]) => start !== end)
  if (!changed.length) return null
  return html`<div class="stack">
    <h3>With the full path</h3>
    ${changed.map(
      ([name, start, end]) => html`<div class="row"><span>${name}</span>
      <b style="text-align:right;font-variant-numeric:tabular-nums">${start} → <strong>${end}</strong></b>
    </div>`,
    )}
  </div>`
}

// Small heraldic charges, drawn on a 24-unit field.
const shield = 'M12 2L21 6V11Q20 18 12 22Q4 18 3 11V6Z M12 3V21M4 10H20'
const swords =
  'M3 3L8 4L17 15L15 17L4 8ZM17 17L21 21M13 19L19 13M14 7L17 4L21 3L20 8L17 11M3 21L9 15M5 13L11 19'
const scroll =
  'M4 3H18Q22 3 21 8H17M17 19V6Q17 3 19 3M4 3V17M2 17H13Q13 21 16 21Q18 21 17 17M16 21H5Q2 21 2 17M7 8H14M7 12H12'
const tower = 'M5 21L7 9L4 7V3H8V6H10V3H14V6H16V3H20V7L17 9L19 21ZM7 10H17M10 21V17Q12 13 14 17V21'
const lyre = 'M4 3Q9 4 5 9Q2 17 12 18Q22 17 19 9Q15 4 20 3M7 7H17M9 7V16M12 7V18M15 7V16M12 18V21M7 21H17'
const charges = [
  [
    'M2 12Q12 -1 22 12Q12 25 2 12ZM12 8L14 12L12 16L10 12ZM12 2V4M12 20V22',
    'M11 2V17M10 4L3 15H10M14 5L21 15H14ZM2 18H22L18 21H6Z',
    shield,
    'M12 21V12Q11 4 2 4Q2 13 12 13Q22 13 22 4Q13 5 12 12M4 21Q12 16 20 21',
    'M14 2A10 10 0 1 0 22 16A9 9 0 0 1 14 2ZM18 3V11M14 7H22',
    'M16 9A7 7 0 1 1 2 9A7 7 0 1 1 16 9M14 14L21 21M6 9H12M9 6V12',
    'M12 2V22M3 7L21 17M3 17L21 7M9 4L12 7L15 4M9 20L12 17L15 20',
    'M2 10H22L18 14H15L17 20H7L9 14H6ZM8 14H16M12 2V6M6 4L8 7M18 4L16 7',
    'M3 21V10A9 9 0 0 1 21 10V21ZM7 21V11A5 5 0 0 1 17 11V21M12 9V13M10 11H14',
    lyre,
    tower,
    'M2 3L12 12L22 3M12 12V21M6 14L3 18L6 21L9 18ZM18 14L15 18L18 21L21 18Z',
    'M2 8H14A3 3 0 1 0 11 5M4 12H19A2 2 0 1 0 17 10M2 16H13A3 3 0 1 1 10 19',
    'M3 21L16 8M7 17Q4 5 21 2Q20 19 7 17M12 12H18M13 11V6M12 21H21',
    swords,
    'M4 5L12 2L20 5L18 16L12 22L6 16ZM12 5L14 10L18 11L14 12L12 17L10 12L6 11L10 10Z',
  ],
  [
    'M3 6L8 11L12 3L16 11L21 6L18 18H6ZM6 15H18M7 21H17',
    swords,
    scroll,
    'M4 22Q22 17 11 13Q3 10 15 9M3 8L9 2L13 6L16 3L21 8M10 22Q24 17 14 13',
    shield,
    'M2 10L6 3H18L22 10ZM4 10V21H20V10M9 3L8 10M15 3L16 10M4 16H20',
    lyre,
    'M5 22V2M5 3Q10 1 14 4Q17 6 22 4L18 9L21 13Q17 15 13 12Q10 10 5 12',
    'M2 6L12 8L22 6Q22 19 16 17L12 14L8 17Q2 19 2 6ZM6 10L9 12M18 10L15 12',
    'M2 5Q7 3 12 7Q17 3 22 5V19Q17 17 12 21Q7 17 2 19ZM12 7V21M5 9L9 10M15 10L19 9',
    tower,
    'M3 14V8Q3 2 10 2Q17 2 17 8V14ZM3 14H22M7 3V14M8 19A3 3 0 1 0 2 19A3 3 0 1 0 8 19M19 19A3 3 0 1 0 13 19A3 3 0 1 0 19 19',
    'M2 12L12 3L22 12M5 10V21H19V10M10 21V14H14V21M16 4H19V9',
    'M10 17V5L21 2V14M10 17A4 3 0 1 1 2 17A4 3 0 1 1 10 17M21 14A4 3 0 1 1 13 14A4 3 0 1 1 21 14M10 9L21 6',
    'M3 21L18 4L21 3L20 6L5 21M3 13L10 20M4 8V3H11L8 6L11 8ZM14 21V16H21V21',
    'M15 5A3 3 0 1 1 9 5A3 3 0 1 1 15 5M12 8V22M6 10H18M3 13Q4 20 12 22Q20 20 21 13M2 17L3 13L7 15M17 15L21 13L22 17',
  ],
] as const

// Leave two narrow channels between the columns for the longer links.
const rows = [[0], [1, 2, 3], [4, 5, 6], [10, 11, 12], [7, 8], [13, 9, 14], [15]]
function point(n: number) {
  const r = rows.findIndex(row => row.includes(n))
  const row = rows[r]!
  return { x: 150 + (row.indexOf(n) - (row.length - 1) / 2) * 100, y: 34 + r * 68 }
}

function link(parent: number, child: number) {
  const a = point(parent)
  const b = point(child)
  const start = 'M' + a.x + ' ' + a.y
  if (parent === 5 && child === 15) return start + 'V204H100V272H150V340H100V408H150V442'
  if (parent === 4 && child === 13) return start + 'H3V374H50'
  if (parent === 6 && child === 14) return start + 'H297V374H250'
  const bend = a.y + 34
  return start + 'V' + bend + 'H' + b.x + 'V' + b.y
}

const heavens = svg`<g fill="#ffe7aa">
    ${Array.from({ length: 76 }, (_, i) => svg`<circle cx=${(i * 43) % 300} cy=${(i * 83) % 476} r=${i % 4 ? 0.6 : 1.1} opacity=".6"/>`)}
    ${[0, 1].map(
      i => svg`<g transform=${i ? 'translate(300 0) scale(-1 1)' : ''}>
      <path d="M8 12H25M8 12V49M16 12L8 20M8 35L13 40L8 45" fill="none" stroke="#f7d396" stroke-width=".8"/>
      <path fill="#504469" d="M0 457L28 428L46 451L72 434L112 476H0Z"/>
      <path fill="#171a36" d="M0 456L15 448L25 460L45 449L63 453L77 450L104 476H0Z"/>
      <path fill="#090f24" stroke="#f5bd84" stroke-width=".6" d="M0 470L15 464V444L20 434L25 444V458H31V444H36V447H40V444H44V430L50 416L56 430V448H60V442L65 435L70 442V461L105 476H0Z"/>
      <path d="M50 416V409L62 411L50 414M48 431H51V438H48ZM48 443H51V447H48ZM19 446H21V451H19ZM64 447H66V452H64ZM34 452H37V455H34Z"/>
    </g>`,
    )}
  </g>`

function chart(f: Faction, branch: Branch, goal: number, order: number[], select: (n: number) => void) {
  const c = codex(f)
  const done = c[topics[branch]]
  const nodes = paths[branch]
  const accent = branch ? '#ffbc91' : '#c7b7ff'
  const edges = nodes.flatMap((_, n) =>
    requires(n, c.web).map(p => ({ d: link(p, n), active: order.includes(n), cross: n >= 13 && p < 7 })),
  )
  return html`<div role="group" aria-label="Choose a destination" style="position:relative;height:476px;background:radial-gradient(ellipse at 50% 55%,${branch ? '#643953' : '#343569'},#100f2b 83%);border-radius:10px;box-shadow:inset 0 0 0 1px #ecc18455">
    <svg aria-hidden="true" viewBox="0 0 300 476" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;border-radius:10px">
      ${heavens}
      <g fill="none" stroke-linejoin="round">
        ${edges.sort((a, b) => Number(a.active) - Number(b.active)).map(edge => svg`<path d=${edge.d} stroke=${edge.active ? '#ffe5a2' : '#827caa'} stroke-width=${edge.active ? 2 : 1} stroke-dasharray=${edge.cross ? '4 3' : 'none'}/>`)}
      </g>
    </svg>
    <svg aria-hidden="true" viewBox="-24 -24 48 48" fill="#ffe7aa" style="position:absolute;top:10px;left:16.67%;width:48px;transform:translateX(-50%)">
      <circle r="21" fill="none" stroke="#e7c68b" stroke-width=".6" stroke-dasharray="1 3"/>
      <path d="M5 -15A16 16 0 1 0 15 6A13 13 0 1 1 5 -15Z"/>
      <path d="M7 -9L8 -4L12 -3L8 -2L7 3L6 -2L2 -3L6 -4Z"/>
    </svg>
    <svg aria-hidden="true" viewBox="-24 -24 48 48" fill="#ffe7aa" style="position:absolute;top:10px;right:16.67%;width:48px;transform:translateX(50%)">
      <circle r="12" fill="#f1a464" stroke="#ffeab5"/>
      <circle r="9"/>
      ${Array.from({ length: 12 }, (_, i) => svg`<path transform="rotate(${i * 30})" d="M-1.6 -14L0 -22L1.6 -14Z"/>`)}
    </svg>
    ${rows.flat().map(n => {
      const { x, y } = point(n)
      const [title, effect] = nodes[n]!
      const step = order.indexOf(n) + 1
      const known = done.includes(n)
      const color = known ? '#82edcd' : step ? '#ffde9d' : accent
      const status = known ? 'Learned' : step ? 'Step ' + step : ''
      return html`<button aria-pressed=${goal === n} aria-label=${[title, status, effect].filter(Boolean).join(' · ')}
          title=${title + ' · ' + effect} @click=${() => select(n)}
          style="position:absolute;left:${x / 3}%;top:${y}px;transform:translate(-50%,-50%);
            width:29%;max-width:119px;height:54px;padding:1px;gap:1px;display:grid;grid-template-columns:minmax(0,1fr);
            justify-items:center;align-content:center;line-height:1.1;font-size:clamp(11px,3.1cqw,12px);
            white-space:normal;text-align:center;background:${goal === n ? '#594062' : known ? '#103a40' : step ? '#302344' : '#161a37'};
            border-color:${color}${step || known ? '' : '73'};
            box-shadow:${goal === n ? '0 0 0 2px #161631,0 0 0 3px #fff0bf,0 0 14px #ffdb7daa' : 'inset 0 1px 7px #dad0ff16'}">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" stroke=${color} stroke-linejoin="round" stroke-linecap="round" fill="none" stroke-width="1.7"><path d=${charges[branch][n]!}/></svg>
          <span>${title}</span>
          ${known || step ? html`<b aria-hidden="true" style="position:absolute;top:2px;right:3px;border-radius:50%;background:${color};color:#161630;font:700 11px/16px system-ui;width:16px">${known ? '✓' : step}</b>` : null}
        </button>`
    })}
  </div>`
}

export function panel(d: Desk, realm: () => number): () => unknown {
  let branch: Branch = 0
  const destinations = [9, 9]
  return () => {
    const id = realm()
    const f = d.game.factions[id]!
    const c = codex(f)
    const goal = destinations[branch]!
    const nodes = paths[branch]
    const [title, effect] = nodes[goal]!
    const { order, cost } = plan(f, branch, goal)
    const next = order[0]
    const current = c[projects[branch]]
    const key = funds[branch]
    const balance = c[key]
    const apply = (funding: 'realm' | 'grant') =>
      d.edit(
        g => learnPath(g, id, branch, goal, funding),
        (funding === 'realm' ? 'Funded' : 'Granted') + ' path to ' + title,
      )
    return html`<div class="grid" role="group" aria-label="Grimoire">
      ${([0, 1] as const).map(
        b =>
          html`<button aria-pressed=${branch === b} @click=${() => {
            branch = b
            d.refresh()
          }}>${b ? 'Traditions' : 'Magic'} · ${c[topics[b]].length}/${paths[b].length}</button>`,
      )}
    </div>
    <div>
      <small>${c.web ? 'Web' : 'Tree'} · Choose a destination. Numbers show study order. ✓ Learned</small>
      <div class="row" aria-live="polite"><strong>${title} · ${next === undefined ? 'Learned' : cost + ' ' + key}</strong><span>${effect}</span></div>
    </div>
    ${chart(f, branch, goal, order, n => {
      destinations[branch] = n
      d.refresh()
    })}
    <div class="card">
      <h2>${title}</h2>
      ${
        next === undefined
          ? html`<strong>Learned · ${balance} ${key} in reserve</strong>`
          : html`
      <div class="row"><strong>${order.length} ${order.length === 1 ? 'step' : 'steps'} · ${cost} ${key}</strong><small>${balance} available</small></div>
      ${consequences(d.game, id, branch, order)}
      ${
        c.free
          ? html`<small>Instant learning is on. Grant every numbered discovery at no cost.</small>`
          : html`
        <small>${cost > balance ? 'Need ' + (cost - balance) + ' more ' + key + ' to fund the path.' : balance - cost + ' ' + key + ' left after funding.'}</small>
        <button class="primary" ?disabled=${cost > balance} @click=${() => apply('realm')}>Fund path now · ${cost} ${key}</button>
      `
      }
      <button @click=${() => apply('grant')}>Grant path free · Designer</button>
      ${
        c.free
          ? null
          : html`
        <button ?disabled=${current === next} @click=${() => d.edit(g => study(g, id, branch, next), 'Started ' + nodes[next]![0])}>
          ${current === next ? 'Studying ' : 'Study only '}${nodes[next]![0]} · ${price(next)} ${key}
        </button>
        <small>${current >= 0 && current !== next ? 'Studying this step replaces ' + nodes[current]![0] + '. ' : ''}Study finishes at the end of the month if funds cover the cost.</small>
      `
      }
      <h3>Study order</h3>
      ${order.map(
        (
          n,
          i,
        ) => html`<div style="display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;border-top:1px solid #adc0f42b;padding-top:5px;gap:6px">
        <span><b>${i + 1}. ${nodes[n]![0]}</b><small style="display:block">${nodes[n]![1]}</small></span>
        <strong>${price(n)} ${key}</strong></div>`,
      )}
      `
      }
    </div>`
  }
}

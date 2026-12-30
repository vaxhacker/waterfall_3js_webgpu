import { illustrated, token } from '@4xsimulator/sdk/board'
import { html, svg } from 'lit'
import { iconPath } from '@waterfallsim/studio/ui/icons'
import '@waterfallsim/studio/ui/pixel-icon'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { note, climates, type Desk } from '@4xsimulator/sdk/model'
import { choose, portrait, text } from '@4xsimulator/sdk/leaders'
import { adult } from '@4xsimulator/sdk/lineage'
import {
  change,
  codex,
  traits,
  price,
  topics,
  funds,
  projects,
  requires,
  paths,
  study,
  scheme,
  missions,
  odds,
} from '@4xsimulator/sdk/culture'

const glyphs = [
  'star',
  'onward',
  'layers',
  'droplet',
  'star',
  'search',
  'atom',
  'layers',
  'eye',
  'star',
] as const
function seal(n: number, locked = false) {
  return html`<pixel-icon style="display:inline-block;width:36px;height:36px" .art=${iconPath(glyphs[n % 10]!)} .locked=${locked} .hue=${(n * 59 + 199) % 360}></pixel-icon>`
}
function picker(d: Desk) {
  const g = d.game,
    i = d.realm !== undefined && g.factions[d.realm] ? d.realm : g.player,
    f = g.factions[i]!
  return {
    g,
    i,
    f,
    c: codex(f),
    realm: choose(
      'Realm',
      g.factions.map(v => v.name),
      i,
      k => {
        d.realm = k
        d.person = -1
        d.refresh()
      },
    ),
  }
}
function tree(d: Desk, branch: 0 | 1): DesktopApp {
  let selected = 0,
    filter = 0
  const id = topics[branch],
    project = projects[branch],
    key = funds[branch],
    nodes = paths[branch]
  return {
    id,
    title: branch ? 'Traditions' : 'Magic',
    icon: branch ? 'layers' : 'atom',
    width: 590,
    description: branch
      ? 'Choose cultural traditions and inheritances.'
      : 'Research arcane schools in a web or a simple tree.',
    view: () => {
      const { i, f, c, realm } = picker(d)
      const done = c[id],
        target = c[project],
        web = c.web
      const need = requires(selected, web).filter(q => !done.includes(q))
      const highlight = new Set<number>()
      function mark(n: number) {
        if (highlight.has(n)) return
        highlight.add(n)
        for (const p of requires(n, web)) mark(p)
      }
      mark(selected)
      const filters = ['All effects', 'Available', 'Economy', 'Travel & survey', 'Battle', 'Court & culture']
      const matches = (n: number) => {
        const text = nodes[n]![1]
        if (filter === 0) return true
        if (filter === 1) return !done.includes(n) && requires(n, web).every(k => done.includes(k))
        return [
          /credits?|ore |growth|habitat|science|construction|luxury/i,
          /survey|jump|storm/i,
          /firepower|soldiers|armour/i,
          /intrigue|lore|renown|contest/i,
        ][filter - 2]!.test(text)
      }
      const point = (n: number) => {
        if (!web) {
          const rows = [[0], [1, 2, 3], [4, 5, 6], [10, 7, 11, 8, 12], [13, 9, 14], [15]]
          const level = rows.findIndex(r => r.includes(n)),
            row = rows[level]!
          return { x: level === 5 ? 280 : (560 * (row.indexOf(n) + 0.5)) / row.length, y: 34 + level * 82 }
        }
        const polar = [
          [0, 0],
          [68, -90],
          [68, 30],
          [68, 150],
          [137, -90],
          [137, 30],
          [137, 150],
          [142, -30],
          [142, 90],
          [210, 30],
          [214, -90],
          [220, 1],
          [223, 150],
          [216, -42],
          [220, 90],
          [252, 51],
        ][n]!
        const a = (polar[1]! * Math.PI) / 180
        return { x: 275 + Math.cos(a) * polar[0]!, y: 249 + Math.sin(a) * polar[0]! }
      }
      const hue = branch ? '#fed189' : '#b7afff'
      const toggle = (field: 'web' | 'free') =>
        d.edit(
          g => {
            change(g.factions[i]!)[field] = !c[field]
          },
          field === 'web' ? 'Changed learning path' : 'Changed instant learning',
        )
      const select = (n: number) => {
        selected = n
        d.refresh()
      }
      return html`<section class="instrument" data-panel=${id} style="--plate:#292244;--mark:${hue}">
      ${realm}
      <div class="row"><button aria-pressed=${web} @click=${() => web || toggle('web')}>Web</button><button aria-pressed=${!web} @click=${() => !web || toggle('web')}>Tree</button>
      <button aria-pressed=${c.free} @click=${() => toggle('free')}>Instant learning</button></div>
      <strong>${c[key]} ${key} · ${done.length}/${nodes.length} · ${target < 0 ? 'Idle' : nodes[target]![0]}</strong>
      ${choose('Highlight', filters, filter, k => {
        filter = k
        d.refresh()
      })}
      <svg viewBox="0 0 560 516" style="width:100%;flex:none;max-height:495px;background:radial-gradient(ellipse,#342953,#080e24);border-radius:12px">
        ${web ? [68, 137, 215].map(n => svg`<circle cx="275" cy="249" r=${n} fill="none" stroke="#a3a5ed30" stroke-dasharray="2 4"/>`) : null}
        ${nodes.flatMap((_, n) => requires(n, web).map(p => svg`<line x1=${point(p).x} y1=${point(p).y} x2=${point(n).x} y2=${point(n).y} stroke=${highlight.has(p) && highlight.has(n) ? '#ffe396' : done.includes(p) ? hue : '#6c6a8a'} stroke-width=${highlight.has(n) ? 3 : 1.6} stroke-dasharray=${n >= 10 ? '4 3' : 'none'}/>`))}
        ${nodes.map(
          (
            [label],
            n,
          ) => svg`<g opacity=${matches(n) ? 1 : 0.24} transform=${'translate(' + point(n).x + ' ' + point(n).y + ')'} role="button" tabindex="0" aria-label=${label} style="cursor:pointer" @click=${() => select(n)} @keydown=${(
            e: KeyboardEvent,
          ) => {
            if (e.key === 'Enter' || e.key === ' ') select(n)
          }}>
        <title>${nodes[n]![1]}</title><circle r=${n >= 10 ? 15 : 20} fill=${done.includes(n) ? '#19665d' : target === n ? '#97503c' : '#1b2039'} stroke=${selected === n ? '#fff8bd' : hue} stroke-width=${selected === n ? 3 : 1}/>
        <path transform="translate(-10 -10) scale(.82)" d=${iconPath(glyphs[n % glyphs.length]!)} stroke=${hue} stroke-width="2" fill="none"/>
        <text y="35" text-anchor="middle" fill="#f3eaff" font-size="13" stroke="#080e24" stroke-width="3" paint-order="stroke">${label}</text></g>`,
        )}
      </svg>
      <div class="card">
       <div class="portrait-picker">${seal(selected)}<div><h2>${nodes[selected]![0]}</h2><small>${selected >= 10 ? 'Specialization' : 'Branch'} · ${selected + 1} of ${nodes.length}</small><p>${nodes[selected]![1]} · ${price(selected)} ${key}</p></div></div>
       ${need.length ? html`<small>Requires ${need.map(n => nodes[n]![0]).join(' + ')}</small>` : null}
       <div class="row">
        <button class="primary" ?disabled=${f.extinct || done.includes(selected) || (!c.free && !!need.length) || target === selected} @click=${() => d.edit(g => study(g, i, branch, selected))}>${done.includes(selected) ? 'Learned' : target === selected ? 'Studying' : c.free ? 'Learn now' : 'Start study'}</button>
        <button ?disabled=${done.includes(selected) || f.extinct} @click=${() => d.edit(g => study(g, i, branch, selected, true))}>Grant directly</button>
        <button @click=${() =>
          d.edit(g => {
            const c = change(g.factions[i]!)
            c[id] = []
            c[project] = -1
          }, 'Reset ' + id)}>Reset</button>
       </div>
       <small>${branch ? 'Earn one renown per month plus one for each trade agreement.' : 'Earn two lore per month, plus one for an active scientist and one for Pilgrim road.'}</small>
      </div>
    </section>`
    },
  }
}
function species(d: Desk): DesktopApp {
  return {
    id: 'species',
    title: 'Species Designer',
    icon: 'layers',
    width: 436,
    description: 'Shape appearance, lifespan, climate adaptation and special abilities.',
    view: () => {
      const { g, i, f, c, realm } = picker(d)
      const update = (key: 'portrait' | 'climate' | 'trait', n: number) =>
        d.edit(g => {
          change(g.factions[i]!)[key] = n
          note(
            g,
            f.species +
              ' · ' +
              key +
              ' · ' +
              (key === 'trait' ? traits[n] : key === 'climate' ? climates[n] : n + 1),
          )
        })
      return html`<section class="instrument" data-panel="species">
     ${realm}
     <div class="portrait-picker">${portrait({ role: 'Governor', portrait: c.portrait }, f.color, 86)}
     ${text('Species name', f.species, n =>
       d.edit(g => {
         g.factions[i]!.species = n
       }, 'Named species ' + n),
     )}</div>
     <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px">
       ${Array.from({ length: 12 }, (_, n) => html`<button aria-label=${'Appearance ' + (n + 1)} aria-pressed=${c.portrait === n} @click=${() => update('portrait', n)}>${portrait({ role: 'Governor', portrait: n }, f.color, 47)}</button>`)}
     </div>
     ${illustrated(
       'Native climate',
       climates,
       c.climate,
       i => token({ climate: climates[i]! }, 0, 32),
       n => update('climate', n),
     )}
     <small>Native worlds support settlement without a habitat, even in an otherwise hostile climate.</small>
     <div class="portrait-picker">${seal(c.trait)}
     ${choose('Heritage', [...traits], c.trait, n => update('trait', n))}</div>
     <strong>${['Standard growth and lifespan', 'Life expectancy +20 years', '+1 monthly colony growth', '+2 ore per colony', '+2 science per colony'][c.trait]}</strong>
     <small>${g.systems.flatMap(s => s.planets).filter(p => p.climate === climates[c.climate]).length} native worlds in the galaxy. Traits apply to this realm.</small>
   </section>`
    },
  }
}
function plots(d: Desk): DesktopApp {
  let target = -1,
    agent = -1,
    kind = 0
  return {
    id: 'intrigue',
    title: 'Subterfuge',
    icon: 'eye',
    width: 444,
    description: 'Run covert court schemes, sabotage rivals and steal research.',
    view: () => {
      const { g, i, f, c, realm } = picker(d)
      const a = g.archive
      const targets = g.factions.flatMap((v, k) => (v.extinct || k === i ? [] : [k]))
      const agents = a?.people.flatMap((p, k) => (p.realm === i && adult(g, k) ? [k] : [])) ?? []
      const to = targets.includes(target) ? target : targets[0]
      const spy = agents.includes(agent)
        ? agent
        : (agents.find(k => f.leaders.some(l => l.person === k)) ?? agents[0])
      const s = c.scheme
      return html`<section class="instrument" data-panel="intrigue" style="--mark:#dac1ff;--plate:#301d41">${realm}
     <h3>Secrets obtained · ${c.secrets}</h3>
     ${
       s
         ? html`<div class="card"><strong>${missions[s.kind]} · ${g.factions[s.target]!.name}</strong>
     <p>${a?.people[s.agent]?.name} · ${s.due - g.turn} months remaining</p>
     <button @click=${() =>
       d.edit(g => {
         change(g.factions[i]!).scheme = null
       }, 'Scheme cancelled')}>Cancel scheme</button></div>`
         : !a || spy === undefined || to === undefined
           ? html`<p>Recruit adult courtiers and choose a rival realm.</p><button @click=${() => d.open?.('family')}>Family Tree</button>`
           : html`
     ${choose(
       'Target',
       targets.map(n => g.factions[n]!.name),
       targets.indexOf(to),
       n => {
         target = targets[n]!
         d.refresh()
       },
     )}
     <div class="portrait-picker">${portrait({ portrait: a.people[spy]!.portrait, role: 'Admiral' }, f.color, 48)}
       ${choose(
         'Agent',
         agents.map(n => a.people[n]!.name),
         agents.indexOf(spy),
         n => {
           agent = agents[n]!
           d.refresh()
         },
       )}
     </div>
     ${choose('Scheme', [...missions], kind, n => {
       kind = n
       d.refresh()
     })}
     <p>${['Copy their surveys.', 'Take up to 50 science.', 'Halt their fleets and remove 20% of hull.', 'Remove up to 30 rival renown and earn 15.'][kind]}</p>
     <strong>${odds(g, i, to, spy)}% success · 3 months</strong>
     <small>Exposure costs the agent 25 health and ends trade. Skilled officers, Shadow gate and Veiled court improve the odds.</small>
     <button class="primary" ?disabled=${f.extinct} @click=${() => d.edit(g => scheme(g, i, to, spy, kind))}>Begin scheme</button>`
     }
     <button @click=${() => d.open?.('diplomacy')}>Diplomacy</button>
   </section>`
    },
  }
}
export function orderApps(d: Desk) {
  return [tree(d, 0), tree(d, 1), species(d), plots(d)]
}

import '@waterfallsim/studio/ui/achievement-card'
import { type Achievement } from '@waterfallsim/studio/achievements/catalog'
import { target } from '@waterfallsim/studio/achievements/progress'
import { counts, medals } from '@4xsimulator/sdk/honours'
export function achievementApp(d: Desk): DesktopApp {
  let n = 0
  const items = medals.map(
    ([title, task, goal], i): Achievement => ({
      id: 'galaxy-' + i,
      psst: title,
      title,
      task,
      category: 'Exploring',
      tags: ['galaxy'],
      level: goal > 10 ? 'Hard' : goal === 1 ? 'Easy' : 'Medium',
      lore: [
        'Ink dries on a new chart.',
        'A busy sky greets the next traveller.',
        'A decade is written in the annals.',
        'One reign ends and another begins.',
        'An extra branch on the family tree.',
        'Even the stars keep secrets.',
        'The last rune glows.',
        'Every house knows the refrain.',
        'The fleet fills the horizon.',
        'The muster rolls are aboard.',
        'Merchants travel under three flags.',
        'The old colours remain in the archive.',
        'The gates open for the champion.',
        'No guest leaves without a story.',
        'Rare cargo glitters in the hold.',
        'Wax seals bind the houses.',
        'The envoys return with signed demands.',
        'The banners come down in peace.',
      ][i]!,
      art: i % 2 ? 'interface' : 'skybox',
      goal: { best: 'moves', goal },
    }),
  )
  return {
    id: 'awards',
    title: 'Achievements',
    icon: 'star',
    width: 435,
    description: 'Browse milestones on this branch of history.',
    view: () => {
      const g = d.game,
        item = items[n]!,
        month = g.awards?.[n] ?? -1
      const goal = target(item.goal),
        earned = (k: number) => (g.awards?.[k] ?? -1) >= 0
      return html`<section class="instrument" data-panel="awards">
   <h3>${items.filter((_, i) => earned(i)).length} of ${items.length} · Current history</h3>
   ${choose(
     'Achievement',
     items.map((v, i) => (earned(i) ? '★ ' : '') + v.title),
     n,
     k => {
       n = k
       d.refresh()
     },
   )}
   <achievement-card .item=${item} .goal=${goal} .done=${month >= 0 ? goal : Math.min(goal, counts(g)[n]!)} .unlocked=${month < 0 ? undefined : Date.UTC(1600, month, 1, 12)}></achievement-card>
   <div class="row"><button @click=${() => {
     n = (n + items.length - 1) % items.length
     d.refresh()
   }}>Previous</button><button @click=${() => {
     n = (n + 1) % items.length
     d.refresh()
   }}>Next</button></div>
   <small>Achievements follow the simulation calendar and rewind with their branch. Sandbox edits count.</small></section>`
    },
  }
}

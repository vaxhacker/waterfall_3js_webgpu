import { html, svg, css } from 'lit'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { icon, type Icon } from '@waterfallsim/studio/ui/icons'
import { choose } from '@4xsimulator/sdk/leaders'
import { addFaction } from '@4xsimulator/sdk/genesis'
import { isName } from '@4xsimulator/sdk/institutions'
import { token } from '@4xsimulator/sdk/board'
import { capital } from '@4xsimulator/sdk/domains'
import { date, type Desk } from '@4xsimulator/sdk/model'
import { shield } from '@4xsimulator/sdk/court-ui'
import { panel as cabinet } from '@4xsimulator/sdk/cabinet'
import { panel as baronies } from '@4xsimulator/sdk/baronies'
import { panel as creed } from '@4xsimulator/sdk/creed'
import { panel as grimoires } from '@4xsimulator/sdk/grimoires'
import { panel as armada } from '@4xsimulator/sdk/armada'
import { panel as publicworks } from '@4xsimulator/sdk/publicworks'
import { panel as origin } from '@4xsimulator/sdk/origin'
import { panel as ecology } from '@4xsimulator/sdk/ecology'
import { panel as frontiers } from '@4xsimulator/sdk/frontiers'
import { panel as peoples } from '@4xsimulator/sdk/peoples'
import { panel as houses } from '@4xsimulator/sdk/houses'
import { panel as neighbors } from '@4xsimulator/sdk/neighbors'
import { panel as steward } from '@4xsimulator/sdk/steward'
import { panel as decrees } from '@4xsimulator/sdk/decrees'
import { panel as patterns } from '@4xsimulator/sdk/patterns'
import { panel as futures } from '@4xsimulator/sdk/futures'
import { panel as pulse } from '@4xsimulator/sdk/pulse'

const marks = {
  crown: 'M3 7l4.5 4L12 4l4.5 7L21 7l-2 10H5ZM6 20h12M12 11v2',
  castle: 'M3 21V4h3v3h3V4h2v6h2V4h2v3h3V4h3v17H3ZM10 21v-4a2 2 0 1 1 4 0v4M6 12v2m12-2v2',
  sun: 'M12 1v4m0 14v4M1 12h4m14 0h4M4.2 4.2 7 7m10 10 2.8 2.8M4.2 19.8 7 17M17 7l2.8-2.8M12 7l4 5-4 5-4-5Z',
  book: 'M2 5q5-2 10 2 5-4 10-2v14q-5-2-10 2-5-4-10-2ZM12 7v14M5 9l4 1.5M5 13l4 1.5m7-4.5h3m-1.5-1.5v3',
  ship: 'M12 2v15M10 5l-7 9h7M14 6l6 8h-6M2 17h20l-4 4H6ZM12 2h5',
  hammer: 'M4 21l-1-3 10-10 3 3L6 21ZM9 4q5-3 8 0l3 3-5 5-5-5 2-2ZM18 10l2 2 2-2-2-2',
} as const
function mark(art: keyof typeof marks | Icon) {
  if (art in marks)
    return svg`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d=${marks[art as keyof typeof marks]}/></svg>`
  return icon(art as Icon, 20)
}
const groups = [
  ['Shape the realm', '#f2cc8f'],
  ['Govern and build', '#cfb6ff'],
  ['Run an experiment', '#87e7da'],
] as const
const tools = [
  ['Identity', 'Names, arms and rule', 'star', origin],
  ['Ruling house', 'Family and succession', 'layers', houses],
  ['Territory', 'Found frontier colonies', 'atom', frontiers],
  ['Habitat', 'Climate and adaptation', 'scene', ecology],
  ['Population', 'Distribute settlers', 'gallery', peoples],
  ['Neighbors', 'Trade and rivalries', 'swap', neighbors],
  ['Royal council', 'Plan appointments', 'crown', cabinet],
  ['Fiefs', 'Land, tax and levies', 'castle', baronies],
  ['Faith', 'Belief and doctrine', 'sun', creed],
  ['Arcana', 'Magic and traditions', 'book', grimoires],
  ['Armada', 'Commission ships', 'ship', armada],
  ['Public works', 'Plan construction', 'hammer', publicworks],
  ['Autonomy', 'Choose what the AI can do', 'meter', steward],
  ['Decrees', 'Schedule a future change', 'clock', decrees],
  ['Templates', 'Reuse an empire design', 'copy', patterns],
  ['Trends', 'Trace recent changes', 'calculator', pulse],
  ['Futures', 'Compare two outcomes', 'similar', futures],
] as const
export const designerStyles = css`
.instrument .designer-banner{position:relative;isolation:isolate;display:grid;gap:12px;grid-template-columns:auto minmax(0,1fr);align-items:center;padding:12px 14px;overflow:hidden;background:linear-gradient(110deg,#0a192b 30%,color-mix(in srgb,var(--realm-color) 31%,#14132d));border:1px solid color-mix(in srgb,var(--realm-color) 45%,#10213b);border-radius:11px}
.designer-banner .horizon{position:absolute;inset:auto 0 0 auto;width:70%;height:100%;z-index:-1;opacity:.56}
.designer-banner h2{margin:1px 0 4px;text-shadow:0 1px 4px #03101d}
.instrument .designer-banner small{color:#d5e2fa}
.designer-tools{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
.instrument .designer-tools button{display:grid;grid-template-columns:34px minmax(0,1fr);align-items:center;text-align:left;min-height:62px;padding:9px;background:#10233aae;gap:6px}
.instrument .designer-tools b{display:block;margin-bottom:2px;font-size:14px}
.instrument .designer-tools small{display:block;font-size:12px}
.designer-tools .sigil{color:var(--gold);background:color-mix(in srgb,var(--gold) 10%,transparent);padding:7px 0;text-align:center;display:grid;place-items:center;border-radius:8px}
.instrument .designer-tools button:hover:enabled{border-color:var(--gold);background:color-mix(in srgb,var(--gold) 9%,#0f1f31)}
.instrument .designer-selector{display:grid;grid-template-columns:1fr 1fr;align-items:end;gap:10px}
.instrument .designer-strip{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center}
.instrument .designer-strip small{font-variant-numeric:tabular-nums}
.instrument .designer-strip b{color:#ffdf9d}
@container (min-width:486px){
.instrument .designer-tools{grid-template-columns:repeat(3,minmax(0,1fr))}
.instrument .designer-tools button{grid-template-columns:24px minmax(0,1fr);padding:7px;gap:5px;min-height:58px}
.instrument .designer-tools .sigil{background:transparent}
.instrument .designer-tools small{font-size:11.5px;line-height:1.25}
.instrument .designer-tools b{font-size:13.5px}
}
@container (max-width:395px){
.instrument .designer-tools .sigil{padding:0;background:none}
.instrument .designer-tools .sigil svg{width:17px;height:17px}
.instrument .designer-tools button{display:grid;grid-template-columns:17px minmax(0,1fr);align-content:center;align-items:start;gap:6px;padding:7px}
.instrument .designer-tools b{font-size:13px}
.instrument .designer-tools small{font-size:11px}
.instrument .designer-banner{gap:5px;padding:9px}
}
`
function horizon() {
  return svg`<svg class="horizon" aria-hidden="true" viewBox="0 0 320 104" preserveAspectRatio="xMaxYMax slice">
 <circle cx="253" cy="52" r="36" fill="var(--realm-color)" opacity=".38"/>
 <circle cx="242" cy="53" r="36" fill="#182241" opacity=".7"/>
 <g fill="none" stroke="#cfeeff" stroke-width=".8" opacity=".6">
 <ellipse transform="rotate(-19 248 60)" cx="248" cy="60" rx="80" ry="7"/>
 <ellipse transform="rotate(-19 248 60)" cx="248" cy="60" rx="87" ry="11"/>
 </g>
 ${Array.from({ length: 34 }, (_, i) => svg`<circle r=${i % 3 === 0 ? 1 : 0.5} cx=${(i * 137) % 320} cy=${(i * 31) % 86} fill="#efefff"/>`)}
 <path fill="#091423" d="M0 104L111 95L156 82L173 86L204 74L219 87L244 77L268 90L298 67L320 79V104Z"/>
 <path fill="#020817" d="M125 104L196 93L220 97L237 89V70L240 66L243 70V78H248V60L251 47L254 60V75H259V68L262 64L265 68V84L320 93V104Z"/>
 </svg>`
}

export function designerApp(d: Desk, onSelect: (id: number) => void): DesktopApp {
  let selected = -1,
    current = -1,
    seed = -1
  let founding = false,
    name = '',
    star = -1,
    site = -1
  const realm = () => (d.game.factions[selected] ? selected : d.game.player)
  const views = tools.map(([, , , factory]) => factory(d, realm))
  const visit = (n: number, event?: MouseEvent) => {
    // A tile can be a full screen down on phones. Start the editor at its heading.
    if (event?.currentTarget instanceof HTMLElement)
      event.currentTarget.closest('section')?.scrollIntoView({ block: 'start' })
    current = n
    d.refresh()
  }
  const resetViews = () => {
    // Keep a captured template available while switching empires or galaxies.
    tools.forEach(([, , , factory], i) => {
      if (factory !== patterns) views[i] = factory(d, realm)
    })
  }
  const focusEditor = (event: FocusEvent) => {
    // A running empire may change the data behind an input mid-selection.
    if (d.speed && event.target instanceof Element && event.target.matches('input,textarea')) d.speed = 0
  }
  const clock = () => {
    onSelect(realm())
    d.open?.('time')
  }
  return {
    id: 'designer',
    title: 'Empire Designer',
    width: 574,
    icon: 'star',
    description: 'Shape one empire, schedule interventions and compare possible futures.',
    view() {
      const g = d.game
      if (seed !== g.seed || !g.factions[selected]) {
        seed = g.seed
        founding = false
        current = -1
        selected = g.factions[d.realm ?? -1] ? d.realm! : g.player
        resetViews()
      }
      const id = realm(),
        f = g.factions[id]!,
        seat = capital(g, id)
      const home = seat ? g.systems[seat[0]]!.planets[seat[1]] : undefined
      const worlds = g.systems.flatMap(s => s.planets.filter(p => p.owner === id))
      const population = worlds.reduce((total, w) => total + w.population, 0)
      const setRealm = (k: number) => {
        if (k === selected) return
        selected = k
        onSelect(k)
        resetViews()
        d.refresh()
      }
      if (founding) {
        const stars = g.systems.flatMap((s, i) => (s.planets.some(p => p.owner < 0) ? [i] : []))
        const home = stars.includes(star) ? star : stars[0]
        const system = home === undefined ? undefined : g.systems[home]
        const world =
          system?.planets[site]?.owner === -1 ? site : (system?.planets.findIndex(p => p.owner < 0) ?? -1)
        const p = system?.planets[world]
        const establish = () => {
          if (!p || home === undefined || !isName(name.trim())) return
          const id = g.factions.length
          if (
            d.edit(draft => addFaction(draft, home, world, name), 'Founded ' + name.trim() + ' on ' + p.name)
          ) {
            founding = false
            setRealm(id)
            visit(0)
          }
        }
        return html`<section class="instrument" data-panel="designer" @focusin=${focusEditor}>
        <div class="row"><button @click=${() => {
          founding = false
          visit(-1)
        }}>${icon('left', 15)} Overview</button><h2>New empire</h2></div>
        ${
          !system || !p
            ? html`<p>Every world has an owner. Open Empires to declare independence on an existing colony.</p><button @click=${() => d.open?.('factions')}>Open Empires</button>`
            : html`<label>New empire name<input type="text" maxlength="48" placeholder="Choose a name" .value=${name}
        @input=${(e: Event) => {
          name = (e.currentTarget as HTMLInputElement).value
          d.refresh()
        }}></label>
        ${choose(
          'Home system',
          stars.map(i => {
            const s = g.systems[i]!
            return s.name + ' · ' + s.star + (s.planets.some(p => p.owner >= 0) ? ' · Shared' : '')
          }),
          stars.indexOf(home!),
          i => {
            star = stars[i]!
            site = -1
            d.refresh()
          },
        )}
        <h3>Choose your capital</h3>
        <div class="grid">${system.planets.map((v, i) =>
          v.owner >= 0
            ? null
            : html`<button aria-pressed=${i === world} class="portrait-picker" @click=${() => {
                site = i
                d.refresh()
              }}>
        ${token(v, i, 38)}<span>${v.name}<small style="display:block">${v.climate}</small></span></button>`,
        )}</div>
        <div class="card"><strong>${p.name} · ${p.climate}</strong>
        <p>The founding species is native to this climate. Start with 12 residents, 300 credits, 200 ore, a court and one fleet.</p>
        <p>Design your banner, government, species and policy next. The galaxy stays paused.</p></div>
        <button class="primary" ?disabled=${!isName(name.trim())} @click=${establish}>Found empire</button>`
        }
        </section>`
      }
      const subject = choose(
        'Design empire',
        g.factions.map(v => v.name + (v.extinct ? ' · Dissolved' : '')),
        id,
        setRealm,
      )
      const active = tools[current]
      const strip = html`<div class="designer-strip">
 <small><b>${worlds.length}</b> ${worlds.length === 1 ? 'colony' : 'colonies'}</small><small><b>${population.toLocaleString()}</b> ${population === 1 ? 'pop' : 'pops'}</small><small><b style=${f.credits < 0 ? 'color:#ff9d9d' : ''}>${f.credits.toLocaleString()}</b> credits</small>
 <small>${date(g.turn)} · ${d.speed ? d.speed + '×' : 'Paused'}</small></div>`
      return html`<section class="instrument" data-panel="designer" @focusin=${focusEditor} style=${'--plate:#1e2a47;--mark:#ffdc9f;--realm-color:' + f.color}>
 ${
   active
     ? html`<div class="designer-selector">${subject}
 ${choose(
   'Design tool',
   tools.map(([name]) => name),
   current,
   visit,
 )}</div>
 <div class="row"><button @click=${() => visit(-1)}>${icon('left', 15)} Overview</button>
 <button @click=${clock}>${icon('clock', 15)} Time controls</button>
 ${
   d.speed
     ? html`<button @click=${() => {
         d.speed = 0
       }}>Pause to edit</button>`
     : null
 }</div>
 ${strip}`
     : html`<div class="designer-banner">${horizon()}${shield(f, 54)}
 <div><small>${f.government}</small><h2>${f.name}</h2><small>${home ? 'Capital · ' + home.name : 'No capital'} · ${f.species}</small></div>
 </div>
 ${strip}<div style="display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:8px">${subject}
 <button ?disabled=${g.factions.length >= 12} title=${g.factions.length >= 12 ? 'The galaxy has all 12 empires' : 'Choose a capital and design an empire'} @click=${() => {
   d.speed = 0
   name = ''
   star = d.system
   site = d.planet
   founding = true
   d.refresh()
 }}>New empire</button></div>`
 }
 ${
   f.extinct
     ? html`<p>This empire is dissolved. Choose another empire or restore it in Empires.</p>`
     : active
       ? html`<h3>${active[0]}</h3>${views[current]!()}`
       : html`
 ${groups.map(
   ([title, tint], group) => html`<h3 style=${'color:' + tint}>${title}</h3>
 <div class="designer-tools" style=${'--gold:' + tint}>${tools.slice(group * 6, (group + 1) * 6).map(
   (
     [name, detail, art],
     i,
   ) => html`<button data-tool=${group * 6 + i} aria-label=${name} @click=${(e: MouseEvent) => visit(group * 6 + i, e)}>
 <span class="sigil">${mark(art)}</span><span><b>${name}</b><small>${detail}</small></span></button>`,
 )}
 ${
   group === groups.length - 1
     ? html`<button aria-label="Time controls" @click=${clock}>
 <span class="sigil">${icon('play', 20)}</span><span><b>Time controls</b><small>Stop on a date or event</small></span></button>`
     : null
 }
 </div>`,
 )}
 <small>Design any empire without taking command. The clock controls are on the galaxy. Undo returns to the previous design.</small>`
 }
 </section>`
    },
  }
}

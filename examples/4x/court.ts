import { html } from 'lit'
import { toggleButton } from '@waterfallsim/sdk/controls'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { note, type Galaxy, type Desk, type Leader } from '@4xsimulator/sdk/model'
import { choose, portrait, text } from '@4xsimulator/sdk/leaders'
import {
  adult,
  adopt,
  children,
  citizen,
  conceive,
  death,
  divorce,
  doctrines,
  eligible,
  ensureFamilies,
  governments,
  health,
  hereditary,
  invest,
  laws,
  line,
  living,
  marry,
  spouse,
  succession,
  years,
  type Archive,
  type Person,
} from '@4xsimulator/sdk/lineage'

const roles: Leader['role'][] = ['General', 'Scientist', 'Governor', 'Admiral']
const dates = (n: number) => String(2400 + Math.floor(n / 12)) + ' · ' + String(1 + (n % 12)).padStart(2, '0')
const name = (a: Archive, k: number) => a.people[k]?.name ?? 'Vacant'
const face = (g: Galaxy, k: number, size = 44) => {
  const p = g.archive!.people[k]!
  const f = g.factions[p.realm]!
  const role = f.leaders.find(l => l.person === k)?.role ?? 'Governor'
  return portrait({ role, portrait: p.portrait }, f.color, size)
}
function personPicker(
  g: Galaxy,
  label: string,
  options: number[],
  selected: number,
  set: (k: number) => void,
) {
  const a = g.archive!
  if (!options.length) return html`<small>No eligible people</small>`
  const id = options.includes(selected) ? selected : options[0]!
  return html`<div class="portrait-picker">
   ${face(g, id)}
   ${choose(
     label,
     options.map(k => {
       const p = a.people[k]!
       return p.name + ' · ' + (living(p) ? years(g, p) : '†') + ' · ' + g.factions[p.realm]!.name
     }),
     options.indexOf(id),
     i => set(options[i]!),
   )}
 </div>`
}
function link(d: Desk, k: number, relation: string) {
  const g = d.game,
    a = g.archive!,
    p = a.people[k]!
  return html`<button class="kin" @click=${() => {
    d.person = k
    d.realm = p.realm
    d.refresh()
  }}>
   ${face(g, k, 37)}
   <span>${name(a, k)}<small>${relation} · ${living(p) ? years(g, p) : '† ' + dates(p.died!)}</small></span>
 </button>`
}
function unionRecord(a: Archive, k: number) {
  return a.unions
    .filter(u => u.a === k || u.b === k)
    .map(
      u =>
        html`<p>${name(a, u.a === k ? u.b : u.a)} · ${dates(u.from)} – ${u.end === null ? 'present' : dates(u.end) + ' · ' + u.reason}</p>`,
    )
}
export function courtApps(d: Desk): DesktopApp[] {
  let choice = -1,
    adoptee = -1,
    selectedTitle = 0,
    selectedFaith = 0,
    heir = -1,
    office = 0
  const app = (id: string, title: string, description: string): DesktopApp => ({
    id,
    title,
    description,
    icon: id === 'health' ? 'droplet' : id === 'faiths' ? 'star' : 'layers',
    width: 466,
    view: () => {
      const g = d.game,
        a = g.archive
      if (!a)
        return html`<section class="instrument"><p>This archive predates family records. Create founding families for every leader.</p><button @click=${() => d.edit(ensureFamilies, 'Founded the houses')}>Found houses</button></section>`
      const r = d.realm !== undefined && g.factions[d.realm] ? d.realm : g.player,
        f = g.factions[r]!
      const titles = a.titles.filter(t => t.realm === r)
      const t = titles[selectedTitle] ?? titles[0]!
      const locals = a.people.flatMap((p, i) => (p.realm === r ? [i] : []))
      const people = locals
        .slice()
        .sort((i, j) => Number(living(a.people[j]!)) - Number(living(a.people[i]!)))
      const k =
        d.person !== undefined && people.includes(d.person) ? d.person : (f.leaders[0]?.person ?? people[0]!)
      const p = a.people[k]!
      const all = a.people.flatMap((p, i) => (living(p) ? [i] : []))
      const select = (key: number) => {
        d.person = key
        d.realm = a.people[key]!.realm
        choice = adoptee = -1
        d.refresh()
      }
      const change = (fn: (x: Archive, v: Person, g: Galaxy) => void, message = '') =>
        d.edit(g => fn(g.archive!, g.archive!.people[k]!, g), message)
      const jump = (id: string) => {
        d.realm = r
        d.person = k
        d.open?.(id)
      }
      const person = personPicker(g, 'Person', people, k, select)
      const realm = choose(
        'Realm',
        g.factions.map(v => v.name),
        r,
        i => {
          d.realm = i
          d.person = -1
          selectedTitle = 0
          d.refresh()
        },
      )
      const route = html`<div class="row">${[
        ['family', 'Family'],
        ['dynasty', 'Titles'],
        ['health', 'Health'],
        ['faiths', 'Faiths'],
      ].map(
        ([key, label]) =>
          html`<button aria-pressed=${key === id} @click=${() => jump(key!)}>${label}</button>`,
      )}</div>`
      const modify = (fn: (v: Person) => void, label: string) => change((_, v) => fn(v), label)
      const status = html`<div class="card"><div class="portrait-picker">${face(g, k, 64)}
       <div><h2>${p.name}</h2><p>House ${p.house} · ${years(g, p)} years · ${living(p) ? (p.ill ? 'Ill' : 'Living') : 'Deceased'}</p>
       <small>${a.faiths[p.faith]!.name} · ${
         a.titles
           .filter(v => v.holder === k)
           .map(v => v.name)
           .join(' · ') ||
         f.leaders.find(l => l.person === k)?.role ||
         'Courtier'
       }</small></div>
       </div></div>`
      const family = () => {
        const mate = spouse(a, k)
        const kids = children(a, k)
        const step = mate < 0 ? [] : children(a, mate).filter(n => !kids.includes(n))
        const siblings = locals.filter(
          n => n !== k && a.people[n]!.parents.some(parent => p.parents.includes(parent)),
        )
        const matches = adult(g, k)
          ? all.filter(q => eligible(g, k, q)).sort((x, y) => Number(y === mate) - Number(x === mate))
          : []
        const partner = matches.includes(choice) ? choice : (matches[0] ?? -1)
        const younger = all.filter(
          n =>
            a.people[n]!.born - p.born >= 216 &&
            !p.parents.includes(n) &&
            !a.people[n]!.adopted.includes(k) &&
            n !== mate,
        )
        const ward = younger.includes(adoptee) ? adoptee : (younger[0] ?? -1)
        const officer = f.leaders.find(l => l.person === k)
        const stepparents = p.parents.map(q => spouse(a, q)).filter(q => q >= 0 && !p.parents.includes(q))
        return html`${person}
         <div class="pedigree">
           <div class="grid">${p.parents.map(n => link(d, n, 'Parent'))}${p.adopted.map(n => link(d, n, 'Adoptive parent'))}${stepparents.map(n => link(d, n, 'Stepparent'))}</div>
           ${status}
           ${mate >= 0 ? link(d, mate, 'Spouse') : null}
           <div class="grid">${kids.map(n => link(d, n, a.people[n]!.adopted.includes(k) ? 'Adopted' : a.people[n]!.legitimate ? 'Child' : 'Outside marriage'))}${step.map(n => link(d, n, 'Stepchild'))}</div>
           ${siblings.length ? html`<div class="grid">${siblings.map(n => link(d, n, 'Sibling'))}</div>` : null}
           ${!p.parents.length ? html`<small>Founding generation · ancestry unknown</small>` : null}
         </div>
         ${unionRecord(a, k)}
         ${p.pregnancy ? html`<strong>Expecting a child with ${name(a, p.pregnancy.other)} · Due ${dates(p.pregnancy.due)}</strong>` : null}
         ${
           !p.legitimate
             ? html`<button @click=${() =>
                 modify(v => {
                   v.legitimate = true
                 }, 'Legitimized ' + p.name)}>Legitimize child born outside marriage</button>`
             : null
         }
         ${
           adult(g, k)
             ? html`<div class="card"><h3>Marriage & children</h3>
          ${personPicker(g, 'Partner', matches, partner, n => {
            choice = n
            d.refresh()
          })}
          <div class="row">
          ${mate >= 0 ? html`<button @click=${() => d.edit(g => divorce(g, k))}>Divorce ${name(a, mate)}</button>` : html`<button ?disabled=${partner < 0 || spouse(a, partner) >= 0} @click=${() => d.edit(g => marry(g, k, partner))}>Marry</button>`}
          <button ?disabled=${partner < 0 || !!p.pregnancy} @click=${() => d.edit(g => conceive(g, k, partner))}>Start pregnancy</button></div>
          <small>Pregnancy lasts nine months. Children conceived outside marriage need adoption or legitimation to inherit.</small>
          ${personPicker(g, 'Adoption candidate', younger, ward, n => {
            adoptee = n
            d.refresh()
          })}
          <button ?disabled=${ward < 0} @click=${() => d.edit(g => adopt(g, k, ward))}>Adopt into House ${p.house}</button>
          <small>Adoption transfers legal descent. Stepchildren retain their own inheritance until adopted.</small>
          </div>`
             : null
         }
          <div class="grid">
          ${text('Name', p.name, n =>
            change((_, v, g) => {
              v.name = n
              const l = g.factions[r]!.leaders.find(l => l.person === k)
              if (l) l.name = n
            }, 'Renamed ' + p.name),
          )}
          ${text('House', p.house, n =>
            modify(v => {
              v.house = n
            }, 'Joined House ' + n),
          )}
          </div>
          ${
            adult(g, k) && !officer
              ? html`<div class="row">${choose('Commission', roles, office, n => {
                  office = n
                  d.refresh()
                })}
          <button ?disabled=${f.leaders.length >= 24 || f.extinct} @click=${() =>
            d.edit(g => {
              g.factions[r]!.leaders.push({
                name: p.name,
                person: k,
                role: roles[office]!,
                trait: 'Veteran',
                age: years(g, p),
                skill: 2,
                experience: 0,
                portrait: p.portrait,
                active: false,
              })
              note(g, p.name + ' joined the roster as ' + roles[office])
            })}>Commission leader</button></div>`
              : null
          }
          <button @click=${() => {
            let n = -1
            if (
              d.edit(g => {
                n = citizen(g, r)
                note(g, g.archive!.people[n]!.name + ' entered the court.')
              })
            )
              select(n)
          }}>Add courtier and parents</button>
          ${toggleButton({ text: 'Automatic ruling families', pressed: a.families }, () =>
            change(x => {
              x.families = !x.families
            }, 'Changed family simulation'),
          )}`
      }
      const vitality = () => html`${person}${status}
       <div class="card"><h3>Vitality · ${p.health}/100</h3><progress style="width:100%;accent-color:var(--mark)" max=100 value=${p.health}></progress>
       <small>Born ${dates(p.born)} ${p.died === null ? '' : ' · Died ' + dates(p.died)}</small>
       ${p.pregnancy ? html`<p>Pregnancy · ${p.pregnancy.due - g.turn} months remaining</p>` : null}
       ${
         living(p)
           ? html`<div class="row">
       <button @click=${() => d.edit(g => health(g, k, p.health - 20))}>Wound −20</button>
       <button @click=${() => d.edit(g => health(g, k, p.health + 30))}>Heal +30</button>
       <button @click=${() =>
         modify(
           v => {
             v.ill = !v.ill
           },
           p.name + (p.ill ? ' recovered' : ' fell ill'),
         )}>${p.ill ? 'Cure illness' : 'Inflict illness'}</button>
       <button class="danger" @click=${() => d.edit(g => death(g, k))}>Simulate death</button></div>`
           : null
       }
       <small>Illness drains health each year until recovery. Death ends commands and marriages, and opens succession.</small>
       </div>${toggleButton({ text: 'Natural illness & recovery', pressed: a.illness }, () =>
         change(x => {
           x.illness = !x.illness
         }, 'Changed health simulation'),
       )}`

      const dynasty = () => {
        const idx = a.titles.indexOf(t),
          world = g.systems[d.system]!.planets[d.planet]!
        const allowed = hereditary(f.government) && a.inheritance
        const candidates = all.filter(i => a.people[i]!.realm === r)
        const nominee = candidates.includes(heir) ? heir : (candidates.find(i => i !== t.holder) ?? -1)
        const order = allowed ? line(a, t) : []
        const claim = a.titles.find(v => v.seat === d.system && v.world === d.planet && v.realm === r)
        const holder = a.people[t.holder]
        return html`<div class="card">
          ${choose('Government', [...new Set([f.government, ...governments])], 0, n => {
            const gov = [...new Set([f.government, ...governments])][n]!
            change(
              (x, _, g) => {
                g.factions[r]!.government = gov
                for (const q of x.titles)
                  if (q.realm === r) {
                    q.law = hereditary(gov) ? 'Eldest branch' : 'Appointment'
                    if (q.seat === -1 && ['High Crown', 'First Speaker'].includes(q.name))
                      q.name = hereditary(gov) ? 'High Crown' : 'First Speaker'
                  }
              },
              f.name + ' adopted ' + gov,
            )
          })}
          ${toggleButton({ text: 'Hereditary succession', pressed: a.inheritance }, () =>
            change(x => {
              x.inheritance = !x.inheritance
            }, 'Changed inheritance across the galaxy'),
          )}
          <small>Feudal monarchies, hereditary marshalates and principalities can pass titles down. Other governments appoint active leaders.</small>
        </div>
        ${choose(
          'Title',
          titles.map(t => t.name),
          titles.indexOf(t),
          i => {
            selectedTitle = i
            d.refresh()
          },
        )}
        ${
          holder
            ? html`<button class="kin" @click=${() => {
                select(t.holder)
                d.open?.('family')
              }}>${face(g, t.holder, 55)}
           <span>${holder.name}<small>House ${holder.house} · ${years(g, holder) < 18 ? 'Regency' : holder.ill ? 'Ill' : 'Reigning'} · Since ${dates(t.reigns.at(-1)!.turn)}</small></span></button>`
            : html`<strong>Title vacant</strong>`
        }
        <div class="grid">${text('Title name', t.name, value =>
          change(x => {
            x.titles[idx]!.name = value
          }, 'Title renamed ' + value),
        )}
          ${
            allowed
              ? choose('Succession', [...laws], laws.indexOf(t.law), i =>
                  change(x => {
                    x.titles[idx]!.law = laws[i]!
                  }, 'Succession · ' + laws[i]),
                )
              : html`<p>Appointment</p>`
          }
        </div>
        <div class="card"><h3>Line of succession</h3>
        ${order.slice(0, 6).map(
          (n, i) =>
            html`<button class="kin" @click=${() => {
              select(n)
              d.open?.('family')
            }}>${face(g, n, 32)} ${i + 1} · ${name(a, n)} · ${years(g, a.people[n]!)}</button>`,
        )}
        ${order.length ? null : html`<p>${!allowed || t.law === 'Appointment' ? 'The next active officer takes office.' : 'No eligible heir. Grant the title or expand the family.'}</p>`}
        <button ?disabled=${!holder} @click=${() => change((x, _, g) => succession(g, x.titles[idx]!))}>Simulate abdication</button>
        </div>
        ${personPicker(g, 'Grant to', candidates, nominee, n => {
          heir = n
          d.refresh()
        })}
        <button ?disabled=${nominee < 0 || nominee === t.holder} @click=${() => change((x, _, g) => invest(g, x.titles[idx]!, nominee))}>Grant ${t.name}</button>
        <div class="card"><h3>Landed titles · ${world.name}</h3>
        <p>${claim ? 'Held by ' + name(a, claim.holder) : world.owner === r ? 'Create a fief at this colony. Its ruler can raise a levy here.' : 'Select a colony of this realm on the map.'}</p>
        <button ?disabled=${world.owner !== r || !!claim || nominee < 0} @click=${() => {
          if (
            change((x, _, g) => {
              x.titles.push({
                name: ('Duchy of ' + world.name).slice(0, 48),
                holder: nominee,
                realm: r,
                seat: d.system,
                world: d.planet,
                law: allowed ? 'Eldest branch' : 'Appointment',
                reigns: [{ person: nominee, turn: g.turn }],
              })
              note(g, name(x, nominee) + ' received the Duchy of ' + world.name)
            })
          ) {
            selectedTitle = titles.length
            d.refresh()
          }
        }}>Create duchy</button>
        <button @click=${() => d.open?.('landing')}>Armies & landings</button></div>
        <details><summary>Reigns · ${t.reigns.length}</summary>${t.reigns
          .slice()
          .reverse()
          .map(v => html`<p>${dates(v.turn)} · ${name(a, v.person)}</p>`)}</details>`
      }
      const faiths = () => {
        const i = a.faiths[selectedFaith] ? selectedFaith : 0,
          v = a.faiths[i]!,
          faithNames = a.faiths.map(t => t.name)
        const world = g.systems[d.system]!.planets[d.planet]!
        const flock = all.filter(n => a.people[n]!.faith === i && adult(g, n))
        const label = ['+2 credits', '+2 science', '+2 ore', '+2 credits with a garrison'][
          doctrines.indexOf(v.doctrine)
        ]
        return html`<div class="card">
       ${choose('Religion', faithNames, i, n => {
         selectedFaith = n
         d.refresh()
       })}
       <div class="grid">${text('Faith name', v.name, n =>
         change(x => {
           x.faiths[i]!.name = n
         }, 'Renamed faith ' + n),
       )}
       ${text('Office', v.office, n =>
         change(x => {
           x.faiths[i]!.office = n
         }, 'Renamed office ' + n),
       )}</div>
       ${choose('Doctrine', [...doctrines], doctrines.indexOf(v.doctrine), n =>
         change(
           x => {
             x.faiths[i]!.doctrine = doctrines[n]!
           },
           v.name + ' adopted ' + doctrines[n],
         ),
       )}
       <p>${label} per month for each colony aligned with its state religion.</p>
       ${
         v.head >= 0
           ? html`<button class="kin" @click=${() => {
               select(v.head)
               d.open?.('family')
             }}>${face(g, v.head, 54)}<span>${v.office}<small>${name(a, v.head)}</small></span></button>`
           : html`<strong>Office vacant</strong>`
       }
       ${personPicker(g, 'Elect ' + v.office, flock, v.head, n =>
         change(
           x => {
             x.faiths[i]!.head = n
           },
           v.office + ' · ' + name(a, n),
         ),
       )}
       <button ?disabled=${a.faiths.length >= 256} @click=${() => {
         if (
           change(x => {
             x.faiths.push({
               name: 'Astral Order ' + (x.faiths.length + 1),
               doctrine: 'Inquiry',
               head: -1,
               office: 'Pontiff',
             })
           }, 'Founded a religion')
         ) {
           selectedFaith = a.faiths.length
           d.refresh()
         }
       }}>Found religion</button>
       </div>
       ${choose('State religion', faithNames, a.states[r]!, n =>
         change(
           x => {
             x.states[r] = n
           },
           f.name + ' adopted ' + faithNames[n],
         ),
       )}
       ${choose('Colony · ' + world.name, ['Follow state', ...faithNames], (world.faith ?? -1) + 1, n =>
         change((_, __, g) => {
           const p = g.systems[d.system]!.planets[d.planet]!
           if (n === 0) delete p.faith
           else p.faith = n - 1
         }, 'Changed religion at ' + world.name),
       )}
       ${person}
       ${choose('Personal faith', faithNames, p.faith, n =>
         change(
           (x, v) => {
             for (const faith of x.faiths) if (faith.head === k) faith.head = -1
             v.faith = n
           },
           p.name + ' converted to ' + faithNames[n],
         ),
       )}`
      }
      return html`<section class="instrument" data-panel=${id} style="--mark:#ffdb92;--plate:#312641">${realm}${route}
       ${id === 'family' ? family() : id === 'health' ? vitality() : id === 'dynasty' ? dynasty() : faiths()}
     </section>`
    },
  })
  return [
    app('dynasty', 'Dynasty', 'Assign crowns, duchies, nobles and succession laws.'),
    app('family', 'Family Tree', 'Follow ancestry, marriages, divorce, adoption and pregnancy.'),
    app('health', 'Life & Health', 'Inspect aging, illness, recovery and death.'),
    app('faiths', 'Faiths', 'Design state religions, personal beliefs and the Space Pope.'),
  ]
}

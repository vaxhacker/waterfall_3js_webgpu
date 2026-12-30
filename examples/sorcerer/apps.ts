import { html, nothing, type TemplateResult } from 'lit'
import { live } from 'lit/directives/live.js'
import { indexedSelect } from '@waterfallsim/sdk/controls'
import { scriptPanel, type AppAutomation } from '@waterfallsim/sdk/automation'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import { defineInstruments, dial, selector } from '@sorcerersimulator/sdk/instruments'
import { defineHeraldry, plate } from '@sorcerersimulator/sdk/heraldry'
import { creatureApp } from '@sorcerersimulator/sdk/creature'
import { defineAtlas } from '@sorcerersimulator/sdk/atlas'
import { defineDominion } from '@sorcerersimulator/sdk/dominion'
import { defineGrimoire } from '@sorcerersimulator/sdk/grimoire'
import { rehearse, type Encounter } from '@sorcerersimulator/sdk/rehearsal'
import { defineInventory } from '@sorcerersimulator/sdk/inventory'
import { appendFloor, paint, type Project, type Book } from '@sorcerersimulator/sdk/project'
import { campaign, generate, blankWorld } from '@sorcerersimulator/sdk/generate'
import { toMap, fromMap } from '@sorcerersimulator/sdk/exchange'
import {
  alive,
  answer,
  choose,
  deploy,
  govern,
  holdings,
  distance,
  tactics,
  target,
  transfer,
  type Transfer,
} from '@sorcerersimulator/sdk/rules'
import {
  catalog,
  check,
  directions,
  effects,
  glyphs,
  goods,
  palettes,
  rewards,
  survey,
  tiles,
  type Tile,
} from '@sorcerersimulator/sdk/world'

type View = () => TemplateResult
type Change = (b: Book) => void
function text(label: string, value: string, fn: (s: string) => void, max = 48) {
  return html`<label>${label}<input .value=${live(value)} maxlength=${max} @change=${(e: Event) => fn((e.target as HTMLInputElement).value.trim())}></label>`
}
function pick(label: string, labels: readonly string[], index: number, fn: (n: number) => void) {
  return html`<label>${label}${indexedSelect({ label }, labels, index, fn)}</label>`
}
function save(filename: string, data: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
export class Workshop {
  z = 0
  brush: Tile | 'entrance' | 'visit' = 'floor'
  ref = 0
  event = 0
  spell = 0
  item = 0
  artwork = 0
  hero = 0
  sign = 0
  choice = 0
  seed = 317
  size = 15
  depth = 2
  message = ''
  private console: HTMLElement
  constructor(
    readonly project: Project,
    readonly refresh: () => void,
    automation: AppAutomation,
  ) {
    defineInstruments()
    defineHeraldry()
    defineInventory()
    defineAtlas()
    defineDominion()
    defineGrimoire()
    this.console = scriptPanel(automation, 'status()')
  }
  run(fn: () => void) {
    this.message = ''
    try {
      fn()
    } catch (e) {
      this.message = e instanceof Error ? e.message : String(e)
    }
    this.refresh()
  }
  edit(fn: Change, group?: string) {
    this.run(() => this.project.edit(fn, group))
  }
  get w() {
    return this.project.state.world
  }
  get r() {
    return this.project.state.run
  }
  private header(id: string) {
    const { r, w } = this,
      area = w.floors[r.z]!,
      hero = r.party[r.active]!
    if ((id === 'tactics' || id === 'discussion') && this.trials[id]?.source === this.project.state) {
      const test = this.trials[id]!.game.state.run
      return id === 'tactics'
        ? plate(id, 'Practice', test.battle?.round ?? 'Over', 'Standing', test.party.filter(m => m.hp).length)
        : plate(id, 'Test purse', test.gold + ' g', 'Test lore', test.lore)
    }
    const face = (left: string, reading: string | number, right: string, result: string | number) =>
      plate(id, left, reading, right, result)
    switch (id) {
      case 'party':
        return face(
          'Standing',
          r.party.filter(m => m.hp).length + ' / ' + r.party.length,
          'Front rank',
          r.party.filter(m => !m.rear && m.hp).length,
        )
      case 'inventory':
        return face(
          'Purse',
          r.gold + ' g',
          'In pack',
          r.bag.reduce((a, b) => a + b, 0),
        )
      case 'spellbook':
        return face(
          'Mana',
          hero.mana + ' / ' + w.heroes[r.active]!.mana,
          'Prepared',
          w.spells[hero.spell]!.name,
        )
      case 'tactics':
        return face(
          'Formation',
          r.battle ? 'Deployed' : 'Marching',
          'Standing',
          r.party.filter(m => m.hp).length + ' / ' + r.party.length,
        )
      case 'map':
        return face(
          'Bearing',
          directions[r.d]!,
          'Mapped',
          Math.round((r.seen[r.z]!.filter(Boolean).length / area.cells.length) * 100) + '%',
        )
      case 'plan':
        return face(
          'Grid',
          w.floors[Math.min(this.z, w.floors.length - 1)]!.width +
            ' × ' +
            w.floors[Math.min(this.z, w.floors.length - 1)]!.height,
          'Brush',
          this.brush,
        )
      case 'archive':
        return face('Floors', w.floors.length, 'Turn', r.turn)
      case 'realm':
        return face('Season', 1 + Math.floor(r.turn / 8), 'Income', '+' + holdings(r) * w.income + ' g')
      case 'discussion':
        return face('Purse', r.gold + ' g', 'Lore', r.lore)
      case 'journal':
        return face('Depth', r.z + 1, 'Turn', r.turn)
      case 'world':
        return face('Realm', w.name, 'Relic', w.relic)
      case 'light':
        return face('Depth', r.z + 1, 'Step', w.stride * 3 + ' ms')
      case 'heroes':
        return face('Company', w.heroes.length + ' / 6', 'Classes', new Set(w.heroes.map(v => v.role)).size)
      case 'forge':
        return face(
          'Stock',
          w.items.length,
          'Equipped',
          r.party.reduce((a, v) => a + Number(v.weapon >= 0) + Number(v.suit >= 0) + Number(v.belt >= 0), 0),
        )
      case 'magic':
        return face('Spells', w.spells.length, 'Schools', new Set(w.spells.map(v => v.effect)).size)
      case 'icons':
        return face('Canvas', '14 × 14', 'Custom', [...w.items, ...w.spells].filter(a => a.pixels).length)
      case 'events':
        return face(
          'Speakers',
          w.events.length,
          'Replies',
          w.events.reduce((n, e) => n + e.choices.length, 0),
        )
      case 'signs':
        return face(
          'Tablets',
          w.inscriptions.length,
          'Placed',
          w.floors.reduce((n, f) => n + f.cells.filter(c => c.kind === 'inscription').length, 0),
        )
      case 'bestiary':
        return face(
          'Species',
          w.enemies.length,
          'Lairs',
          w.floors.reduce((n, f) => n + f.cells.filter(c => c.kind === 'enemy').length, 0),
        )
      case 'script':
        return face('Turn', r.turn, 'Cell', r.p)
      default:
        return face('Location', area.name, 'Facing', directions[r.d]!)
    }
  }
  private app(
    id: string,
    title: string,
    icon: DesktopApp['icon'],
    width: number,
    description: string,
    view: View,
  ): DesktopApp {
    return {
      id,
      title,
      icon,
      width,
      description,
      view: () => html`<section class="sheet" data-app=${id}>${this.header(id)}
      ${this.message ? html`<div class="warning" role="status">${this.message}</div>` : nothing}${view()}</section>`,
    }
  }
  private button(label: string, fn: () => void, disabled = false) {
    return html`<button ?disabled=${disabled} @click=${() => this.run(fn)}>${label}</button>`
  }
  private active() {
    const living = this.w.heroes.flatMap((h, index) => (this.r.party[index]!.hp ? [{ h, index }] : []))
    return selector(
      'Active hero',
      living.map(({ h }) => h.name + ' · ' + h.role),
      living.findIndex(v => v.index === this.r.active),
      (n, group) => this.edit(b => choose(b.run, living[n]!.index), group),
    )
  }
  private dungeon() {
    const w = this.w,
      z = Math.min(this.z, w.floors.length - 1),
      f = w.floors[z]!,
      choices = catalog(w, this.brush as Tile),
      ref = Math.min(this.ref, Math.max(0, choices.length - 1))
    const report = survey(w)
    const apply = (cells: number[]) =>
      this.edit(b => {
        const i = cells.at(-1)!
        if (this.brush === 'entrance') {
          check(!z, 'Entrance belongs on the first floor')
          paint(b, z, i, 'floor')
          b.world.start = i
        } else if (this.brush === 'visit') {
          b.run.p = i
          b.run.z = z
          b.run.discussion = -1
          b.run.battle = null
        } else for (const index of cells) paint(b, z, index, this.brush, ref)
      })
    return html`<div class="pair">${pick(
      'Editing floor',
      w.floors.map(v => v.name),
      z,
      i => {
        this.z = i
        this.refresh()
      },
    )}
      ${text('Floor name', f.name, v =>
        this.edit(b => {
          b.world.floors[z]!.name = v
        }),
      )}</div>
      <div class="plan"><dungeon-grid .book=${this.project.state} .floor=${z} editable @cell-pick=${(e: CustomEvent<number>) => apply([e.detail])} @cell-stroke=${(e: CustomEvent<number[]>) => apply(e.detail)}></dungeon-grid>
      <div class="tools">${([...tiles, 'entrance', 'visit'] as const).map(
        k =>
          html`<button aria-pressed=${this.brush === k} @click=${() => {
            this.brush = k
            this.ref = 0
            this.refresh()
          }}>${glyphs[k as Tile] ?? (k === 'visit' ? '↗' : 'S')} ${k}</button>`,
      )}</div></div>
      ${
        choices.length
          ? pick('Place ' + this.brush, choices, ref, i => {
              this.ref = i
              this.refresh()
            })
          : nothing
      }
      <p>Tap or drag to paint. One stroke is one undo. S marks the start. Visit moves the party to clear ground. Pair Down with Up on the next floor.</p>
      <strong>${report.reachable ? 'Route to relic available' : 'No route to a relic'} · ${report.tiles} reachable tiles</strong>
      <div class="row">${this.button(
        'Add floor',
        () => {
          this.project.edit(b => appendFloor(b, f.width, f.height))
          this.z = w.floors.length
        },
        w.floors.length >= 12,
      )}
      ${this.button(
        'Remove last floor',
        () => {
          this.project.edit(b => {
            check(b.run.z < w.floors.length - 1, 'Move the party off the last floor')
            b.world.floors.pop()
            b.run.spent.pop()
            b.run.seen.pop()
            b.run.outposts.pop()
            b.run.wounds.pop()
            b.run.ground = b.run.ground.filter(v => v.z < b.world.floors.length)
          })
          this.z = 0
        },
        w.floors.length === 1,
      )}</div>`
  }
  private party() {
    const { r, w } = this,
      m = r.party[r.active]!
    return html`<party-roster .book=${this.project.state} @hero-pick=${(e: CustomEvent<number>) => this.run(() => this.project.choose(e.detail))}></party-roster>
      <b>${w.heroes[r.active]!.name} · blade +${m.blade} · armor +${m.armor}</b>
      ${this.button(
        m.rear ? 'Move to front' : 'Move to rear',
        () =>
          this.project.edit(b => {
            b.run.party[r.active]!.rear = !m.rear
          }),
        !!r.battle,
      )}
      <p>Front fighters intercept attacks on rear spellcasters in the hall. Rear melee deals half damage. Every 40 XP adds one level.</p>`
  }
  private choices: Record<Encounter, number> = { tactics: 0, discussion: 0 }
  private trials: Partial<Record<Encounter, { source: Book; game: Project }>> = {}

  private encounter(kind: Encounter) {
    const source = this.project.state,
      { world: w, run: r } = source
    const combat = kind === 'tactics'
    // Any new campaign revision retires the old cast of characters, including on load.
    if (this.trials[kind]?.source !== source) delete this.trials[kind]
    const practice = this.trials[kind]?.game
    const game = practice ?? this.project
    const { run, world } = game.state
    const opponent = target(w, r)
    const stops = combat ? w.enemies.map(e => e.name) : w.events.map(e => e.speaker)
    const index = Math.min(this.choices[kind], stops.length - 1)
    const start = () => {
      this.trials[kind] = { source, game: rehearse(source, kind, index) }
    }
    const active = combat ? !!run.battle : run.discussion >= 0
    const card = world.events[run.discussion]
    const table = active
      ? combat
        ? this.tactics(game)
        : html`
          <discussion-card .card=${card} .gold=${run.gold}
            @choose-answer=${(e: CustomEvent<number>) => this.run(() => game.edit(b => answer(b.world, b.run, e.detail)))}>
          </discussion-card>
          <small>${run.gold} gold · ${run.lore} lore · Choose a reply to continue.</small>`
      : nothing
    if (practice)
      return html`
      <aside class="rehearsal">
        <strong>${combat ? 'Practice' : 'Rehearsal'} · ${stops[index]}</strong>
        <small>Separate from your expedition. Campaign changes end this test.</small>
        <div class="row">
          ${this.button('Undo test', () => practice.undo(), !practice.canUndo)}
          ${this.button('Restart test', start)}
          ${this.button('End test', () => {
            delete this.trials[kind]
          })}
        </div>
      </aside>
      ${table}
      ${!active || !combat ? html`<p role="status">${run.log[0]}</p>` : nothing}
      ${!active ? html`<b>Test complete</b><small>${run.gold} gold · ${run.lore} lore · ${run.threat}% raid risk · ${run.key ? 'Key held' : 'No key'}</small>` : nothing}`
    if (active) return html`${table}`
    const enemy = w.enemies[index]!
    return html`
      ${
        combat
          ? html`
        <b>${opponent?.enemy.name ?? 'No adjacent opponent'}</b>
        ${
          opponent
            ? this.button(
                'Deploy party',
                () => this.project.edit(b => deploy(b.world, b.run)),
                !alive(r) || r.discussion >= 0 || r.won,
              )
            : html`<small>Face a creature one step away to deploy your party. Walking into it starts battle.</small>`
        }`
          : html`<b>Last entry</b><p>${r.log[0]}</p>`
      }
      <aside class="rehearsal">
        <strong>${combat ? 'Practice field' : 'Rehearse an event'}</strong>
        ${selector(combat ? 'Practice opponent' : 'Speaker', stops, index, n => {
          this.choices[kind] = n
          this.refresh()
        })}
        ${
          combat
            ? html`<div class="duel"><creature-portrait .creature=${enemy}></creature-portrait>
          <div><strong>${enemy.name}</strong><small>${enemy.hp} HP · ${enemy.attack} attack · ${enemy.armor} armor</small></div></div>`
            : nothing
        }
        ${this.button(combat ? 'Practice battle' : 'Rehearse discussion', start)}
        <small>Test your design with a fully rested copy of your party. Gold, turns and injuries stay here.</small>
      </aside>`
  }
  private tactics(game: Project) {
    const { world: w, run: r } = game.state,
      b = r.battle!,
      foe = target(w, r)!.enemy,
      hero = r.party[r.active]!,
      s = w.spells[hero.spell]!,
      reach = distance(b.positions[r.active]!, b.foe),
      spent = b.used[r.active]!,
      hp = foe.hp - r.wounds[r.z]![b.enemy]!
    const order = (action: Parameters<typeof tactics>[2], cell = 0) =>
      this.run(() => game.edit(v => tactics(v.world, v.run, action, cell)))
    return html`<div class="duel"><creature-portrait .creature=${foe}></creature-portrait>
      <div><strong>Round ${b.round} · ${foe.name}</strong>
      <progress aria-label="Enemy health" max=${foe.hp} value=${hp}></progress> ${hp} HP</div></div>
      <battle-grid .book=${game.state}
       @hero-pick=${(e: CustomEvent<number>) => this.run(() => game.choose(e.detail))}
       @battle-step=${(e: CustomEvent<number>) => order('move', e.detail)}></battle-grid>
      <b>${w.heroes[r.active]!.name} · ${hero.mana} MP</b>
      <div class="orders">${this.button('Strike', () => order('strike'), spent || reach > 1)}
        ${this.button(s.name + ' · ' + s.cost, () => order('cast'), spent || hero.mana < s.cost || (s.effect !== 'mend' && reach > 5))}
        ${this.button('Wait', () => order('wait'), spent)}${this.button('Withdraw', () => order('withdraw'))}</div>
      <p role="status">${r.log[0]}</p>
      <small>${spent ? 'Choose a hero who has not acted.' : 'Strike at range 1. Offensive spells reach 5 squares. The foe acts after all heroes.'}
      ${hero.mana < s.cost ? 'You need ' + s.cost + ' MP to cast.' : ''}</small>`
  }
  private heroes() {
    const i = Math.min(this.hero, this.w.heroes.length - 1),
      h = this.w.heroes[i]!
    return html`${pick(
      'Edit hero',
      this.w.heroes.map(v => v.name),
      i,
      n => {
        this.hero = n
        this.refresh()
      },
    )}
    <div class="pair">${text('Name', h.name, v =>
      this.edit(b => {
        b.world.heroes[i]!.name = v
      }),
    )}
    ${text('Class', h.role, v =>
      this.edit(b => {
        b.world.heroes[i]!.role = v
      }),
    )}
    </div><div class="bank">${(['hp', 'mana', 'might', 'focus'] as const).map(k =>
      dial(
        k,
        h[k],
        (v, group) =>
          this.edit(b => {
            b.world.heroes[i]![k] = v
            if (k === 'hp' || k === 'mana') b.run.party[i]![k] = v
          }, group),
        k === 'hp' || k === 'might' ? 1 : 0,
      ),
    )}</div>
    ${pick(
      'Starting spell',
      this.w.spells.map(s => s.name),
      h.spell,
      n =>
        this.edit(b => {
          b.world.heroes[i]!.spell = n
        }),
    )}
    ${this.button(
      'Recruit a copy',
      () => {
        this.project.edit(b => {
          b.world.heroes.push({ ...h, name: 'Recruit ' + (b.world.heroes.length + 1) })
          b.run.party.push({
            ...b.run.party[i]!,
            hp: h.hp,
            mana: h.mana,
            xp: 0,
            weapon: -1,
            suit: -1,
            belt: -1,
            blade: 0,
            armor: 0,
          })
        })
        this.hero = this.w.heroes.length - 1
      },
      this.w.heroes.length >= 6 || !!this.r.battle,
    )}
    ${this.button(
      'Dismiss hero',
      () => {
        this.project.edit(b => {
          const m = b.run.party[i]!
          check(
            [m.weapon, m.suit, m.belt].every(n => n < 0),
            'Pack that hero’s gear first',
          )
          b.world.heroes.splice(i, 1)
          b.run.party.splice(i, 1)
          b.run.active = Math.max(
            0,
            b.run.party.findIndex(v => v.hp > 0),
          )
        })
        this.hero = 0
      },
      this.w.heroes.length === 1 || !!this.r.battle,
    )}`
  }
  private spells() {
    return html`${this.active()}<rune-grimoire .book=${this.project.state}
      @prepare-spell=${(e: CustomEvent<number>) =>
        this.edit(b => {
          b.run.party[b.run.active]!.spell = e.detail
        })}
      @cast-spell=${() => this.run(() => this.project.move('cast'))}></rune-grimoire>`
  }
  private forge(magic: boolean) {
    const key = magic ? 'spells' : 'items',
      list = this.w[key],
      i = Math.min(magic ? this.spell : this.item, list.length - 1),
      t = list[i]!
    const select = (i: number) => {
      if (magic) this.spell = i
      else this.item = i
      this.refresh()
    }
    const options: readonly string[] = magic ? effects : goods
    return html`${pick(
      'Design',
      list.map(v => v.name),
      i,
      select,
    )}
      <div class="row"><relic-icon kind=${t.effect} .pixels=${t.pixels}></relic-icon>${text(
        'Name',
        t.name,
        v =>
          this.edit(b => {
            b.world[key][i]!.name = v
          }),
      )}</div>
      ${pick('Effect', options, options.indexOf(t.effect), n =>
        this.edit(b => {
          if (magic) b.world.spells[i]!.effect = effects[n]!
          else b.world.items[i]!.effect = goods[n]!
        }),
      )}
      <div class="bank">${dial(
        'Power',
        t.power,
        (v, group) =>
          this.edit(b => {
            b.world[key][i]!.power = v
            if (!magic)
              for (const m of b.run.party) {
                if (m.weapon === i) m.blade = v
                if (m.suit === i) m.armor = v
              }
          }, group),
        1,
        999,
      )}
      ${
        'cost' in t
          ? html`${dial('Mana cost', t.cost, (v, group) =>
              this.edit(b => {
                b.world.spells[i]!.cost = v
              }, group),
            )}`
          : (['price', 'weight', 'bulk'] as const).map(k =>
              dial(
                k,
                t[k],
                (v, group) =>
                  this.edit(b => {
                    b.world.items[i]![k] = v
                  }, group),
                0,
                k === 'price' ? 999 : 99,
              ),
            )
      }</div>
      ${
        'color' in t
          ? html`<label>Crystal<input type="color" .value=${t.color} @change=${(e: Event) =>
              this.edit(b => {
                b.world.spells[i]!.color = (e.target as HTMLInputElement).value
              })}></label>`
          : nothing
      }
      ${this.button(
        magic ? 'Create spell' : 'Create item',
        () => {
          this.project.edit(b => {
            if (magic) b.world.spells.push({ ...b.world.spells[i]!, name: 'New spell ' + list.length })
            else {
              b.world.items.push({ ...b.world.items[i]!, name: 'New item ' + list.length })
              b.run.bag.push(0)
            }
          })
          select(list.length)
        },
        list.length >= 32,
      )}`
  }
  private events() {
    const w = this.w,
      i = Math.min(this.event, w.events.length - 1),
      e = w.events[i]!,
      j = Math.min(this.choice, e.choices.length - 1),
      c = e.choices[j]!
    return html`${pick(
      'Encounter',
      w.events.map(v => v.speaker),
      i,
      n => {
        this.event = n
        this.choice = 0
        this.refresh()
      },
    )}
    ${text('Speaker', e.speaker, v =>
      this.edit(b => {
        b.world.events[i]!.speaker = v
      }),
    )}
    ${text(
      'Opening line',
      e.line,
      v =>
        this.edit(b => {
          b.world.events[i]!.line = v
        }),
      240,
    )}
    ${pick(
      'Response',
      e.choices.map(v => v.label),
      j,
      n => {
        this.choice = n
        this.refresh()
      },
    )}
    ${text(
      'Choice',
      c.label,
      v =>
        this.edit(b => {
          b.world.events[i]!.choices[j]!.label = v
        }),
      90,
    )}
    ${text(
      'Reply',
      c.reply,
      v =>
        this.edit(b => {
          b.world.events[i]!.choices[j]!.reply = v
        }),
      240,
    )}
    <div class="pair">${pick('Effect', rewards, rewards.indexOf(c.reward), n =>
      this.edit(b => {
        b.world.events[i]!.choices[j]!.reward = rewards[n]!
      }),
    )}
    ${(['cost', 'amount'] as const).map(k =>
      dial(
        k,
        c[k],
        (n, group) =>
          this.edit(b => {
            b.world.events[i]!.choices[j]![k] = n
          }, group),
        0,
        999,
        true,
      ),
    )}
    ${pick('Then', ['End discussion', ...w.events.map(v => v.speaker)], c.next + 1, n =>
      this.edit(b => {
        b.world.events[i]!.choices[j]!.next = n - 1
      }),
    )}</div>
    <div class="row">${this.button(
      'Add response',
      () => {
        this.project.edit(b => {
          b.world.events[i]!.choices.push({ ...c, label: 'Another way', cost: 0, next: -1 })
        })
        this.choice = e.choices.length
      },
      e.choices.length >= 6,
    )}
    ${this.button(
      'Add event',
      () => {
        this.project.edit(b => {
          b.world.events.push({ ...structuredClone(e), speaker: 'New speaker ' + w.events.length })
        })
        this.event = w.events.length
        this.choice = 0
      },
      w.events.length >= 32,
    )}</div>
    <p>Place an event on the plan. The party must have at least one free way out.</p>`
  }
  private realm() {
    return html`<realm-council .book=${this.project.state}
      @policy-pick=${(e: CustomEvent<Parameters<typeof govern>[2]>) =>
        this.edit(b => govern(b.world, b.run, e.detail))}></realm-council>`
  }
  private world() {
    const w = this.w
    return html`${(['name', 'quest', 'relic', 'ending', 'faction', 'rival'] as const).map(k =>
      text(
        k,
        w[k],
        v =>
          this.edit(b => {
            b.world[k] = v
          }),
        k === 'quest' || k === 'ending' ? 240 : 48,
      ),
    )}
      ${pick('Starting direction', directions, w.facing, n =>
        this.edit(b => {
          b.world.facing = n
        }),
      )}
      <div class="bank">${(['income', 'pressure', 'startingGold', 'hazard', 'danger'] as const).map(k =>
        dial(
          k === 'danger' ? 'Damage %' : k === 'startingGold' ? 'Gold' : k,
          w[k],
          (n, group) =>
            this.edit(b => {
              b.world[k] = n
            }, group),
          0,
          k === 'income' || k === 'pressure' ? 50 : k === 'danger' ? 300 : 999,
        ),
      )}</div>`
  }
  private archive() {
    const importFile = (map: boolean) =>
      html`<label>${map ? 'Import MapSimulator dungeon' : 'Load world or save'}<input type="file" accept=".json,application/json" @change=${async (
        e: Event,
      ) => {
        const input = e.target as HTMLInputElement,
          file = input.files?.[0]
        if (!file) return
        try {
          check(file.size < 4000000, 'File too large')
          const data = await file.text()
          this.run(() => this.project.load(map ? JSON.stringify(fromMap(data, this.w)) : data))
        } catch (err) {
          this.message = String(err)
          this.refresh()
        } finally {
          input.value = ''
        }
      }}></label>`
    return html`<b>${this.w.name}</b><div class="row">${this.button('Save expedition', () => save('expedition.json', this.project.save()))}
      ${this.button('Export world', () => save('world.json', this.project.save(true)))}</div>
      ${importFile(false)}
      ${this.button('Export current floor to MapSimulator', () => save('dungeon.json', toMap(this.project.state)))}
      ${importFile(true)}<p>A chart carries walls, foes, outposts, entry and goal. Import starts a single-floor expedition. Save the expedition to preserve every detail.</p>
      ${this.button('Restart expedition', () => this.project.restart())}
      ${this.button('Restore The Drowned Crown', () => this.project.replace(campaign()))}
      <b>Generate a dungeon</b>${numberField(
        'Seed',
        this.seed,
        0,
        4294967295,
        'World seed',
        v => {
          this.seed = v
        },
        true,
      )}
      <div class="bank">${dial(
        'Size',
        this.size,
        v => {
          this.size = v
          this.refresh()
        },
        9,
        31,
      )}
      ${dial(
        'Depth',
        this.depth,
        v => {
          this.depth = v
          this.refresh()
        },
        1,
        12,
      )}</div>
      ${this.button('Generate new world', () => this.project.replace(generate(this.seed, this.size, this.depth)))}
      ${this.button('Blank floors · keep catalogs', () => {
        this.project.replace(blankWorld(this.size, this.depth, this.w))
        this.z = 0
      })}
      <p>Undo restores the previous world. Download a save before leaving the page.</p>`
  }
  apps(): DesktopApp[] {
    const app = this.app.bind(this)
    return [
      app('party', 'Party', 'list', 396, 'Heroes, health and ranks', () => this.party()),
      app(
        'inventory',
        'Inventory',
        'folder',
        604,
        'Equipment, pack, floor and shop',
        () => html`${this.active()}<inventory-panel .book=${this.project.state}
        @transfer=${(e: CustomEvent<{ op: Transfer; i: number }>) => this.edit(b => transfer(b.world, b.run, e.detail.op, e.detail.i))}></inventory-panel>`,
      ),
      app('spellbook', 'Spellbook', 'star', 415, 'Prepare magic and cast', () => this.spells()),
      app('tactics', 'Tactics', 'focus', 438, 'Deploy the party or practice a battle', () =>
        this.encounter('tactics'),
      ),
      app(
        'map',
        'Map',
        'layers',
        432,
        'Explored tiles and holdings',
        () => html`<vault-atlas .book=${this.project.state}></vault-atlas>`,
      ),
      app('plan', 'Dungeon', 'gallery', 620, 'Paint levels, encounters and loot', () => this.dungeon()),
      app('archive', 'Chronicle', 'copy', 404, 'Save, load, exchange, generate or restart', () =>
        this.archive(),
      ),
      app('realm', 'Dominion', 'pin', 440, 'Outposts, tribute, research and diplomacy', () => this.realm()),
      app('discussion', 'Discussion', 'similar', 428, 'Talk to inhabitants or rehearse an event', () =>
        this.encounter('discussion'),
      ),
      app(
        'journal',
        'Journal',
        'list',
        396,
        'Quest and turn history',
        () =>
          html`<b>${this.w.name}</b><p>${this.w.quest}</p><turn-ledger .lines=${this.r.log}></turn-ledger>`,
      ),
      app('world', 'World', 'scene', 535, 'Story, economy and damage', () => this.world()),
      app('light', 'Lantern', 'flame', 400, 'Materials, light, color and movement', () => {
        const i = this.r.z,
          f = this.w.floors[i]!
        return html`<b>${f.name}</b>${pick('Stone', palettes, palettes.indexOf(f.palette), n =>
          this.edit(b => {
            b.world.floors[i]!.palette = palettes[n]!
          }),
        )}
        <div class="bank lamp">${dial(
          'Light %',
          f.light,
          (v, group) =>
            this.edit(b => {
              b.world.floors[i]!.light = v
            }, group),
          30,
          160,
        )}
        ${dial(
          'Step time',
          this.w.stride,
          (v, group) =>
            this.edit(b => {
              b.world.stride = v
            }, group),
          0,
          100,
        )}</div>
        <label>Flame color<input type="color" .value=${this.w.torch} @change=${(e: Event) =>
          this.edit(b => {
            b.world.torch = (e.target as HTMLInputElement).value
          })}></label>
        <div class="swatches">${Object.entries({
          Ember: '#f38936',
          Moon: '#84cdff',
          Wisp: '#7afbc1',
          Rose: '#ff7393',
          Void: '#b18cff',
        }).map(
          ([name, hue]) =>
            html`<button aria-pressed=${this.w.torch === hue} @click=${() =>
              this.edit(b => {
                b.world.torch = hue
              })}><i style=${'--flame:' + hue}></i>${name}</button>`,
        )}</div>
        <p>Drag a dial sideways, or enter a value below it. Each step unit adds 3 ms. Zero makes movement instant.</p>`
      }),
      app('heroes', 'Guild', 'plus', 482, 'Design classes and recruit heroes', () => this.heroes()),
      app('forge', 'Armory', 'probe', 486, 'Design gear and prices', () => this.forge(false)),
      app('magic', 'Spellcraft', 'atom', 390, 'Design spells', () => this.forge(true)),
      app('icons', 'Icon Studio', 'gallery', 386, 'Paint equipment and spell icons, export SVG', () => {
        const names = [
          ...this.w.items.map(t => 'Item · ' + t.name),
          ...this.w.spells.map(s => 'Spell · ' + s.name),
        ]
        const i = Math.min(this.artwork, names.length - 1)
        const choose = (world: Book['world']) => [...world.items, ...world.spells][i]!
        const t = choose(this.w)
        return html`${pick('Design', names, i, n => {
          this.artwork = n
          this.refresh()
        })}
          <icon-painter kind=${t.effect} .pixels=${t.pixels} @pixels-change=${(
            event: CustomEvent<{ pixels: string | undefined }>,
          ) =>
            this.edit(b => {
              const entry = choose(b.world)
              if (event.detail.pixels === undefined) delete entry.pixels
              else entry.pixels = event.detail.pixels
            })}></icon-painter>
          <small>Choose a color and paint. Undo reverses one stroke. Restore brings back the original design.</small>`
      }),
      app('events', 'Encounters', 'similar', 424, 'Write branching events', () => this.events()),
      app('signs', 'Inscriptions', 'tag', 415, 'Write lore and clues', () => {
        const n = Math.min(this.sign, this.w.inscriptions.length - 1)
        return html`${pick('Stone', this.w.inscriptions, n, v => {
          this.sign = v
          this.refresh()
        })}
        ${text(
          'Inscription',
          this.w.inscriptions[n]!,
          v =>
            this.edit(b => {
              b.world.inscriptions[n] = v
            }),
          240,
        )}
        ${this.button('New inscription', () => {
          this.project.edit(b => b.world.inscriptions.push('A forgotten message'))
          this.sign = this.w.inscriptions.length - 1
        })}`
      }),
      app(
        'bestiary',
        'Bestiary',
        'eye',
        360,
        'Create species and count placements',
        () => html`${this.w.enemies.map(
          (
            e,
            i,
          ) => html`<div class="entry"><creature-portrait .creature=${e}></creature-portrait><span>${e.name}<small>${e.hp} HP · ${this.w.floors.flatMap(f => f.cells).filter(c => c.kind === 'enemy' && c.ref === i).length} placed</small></span>
        ${this.button('Clone', () => this.project.edit(b => b.world.enemies.push({ ...e, name: 'Creature ' + (this.w.enemies.length + 1) })), this.w.enemies.length >= 32)}</div>`,
        )}
        <p>Each type has its own app. Clones appear in Apps with a new name.</p>`,
      ),
      ...this.w.enemies.map((_, i) =>
        creatureApp(
          'creature-' + i,
          () => this.w.enemies[i]!,
          (e, group) =>
            this.edit(b => {
              b.world.enemies[i] = e
            }, group),
        ),
      ),
      app('script', 'WaterfallScript', 'json', 460, 'Script the dungeon', () => html`${this.console}`),
      app(
        'guide',
        'Field Guide',
        'keys',
        396,
        'Controls and rules',
        () => html`<b>Walk the cloister</b><p>W / S step. A / D turn. Q / E strafe. Arrows work too. Space uses a stair, opens a door or strikes. F attacks. C casts. Tab through the toolbar or press P, I, B, T and M for Party, Inventory, Spellbook, Tactics and Map.</p>
      <p>Find the western key, follow the east passage and descend. Stand on stairs and use Space. A spring revives fallen heroes. Walk over caches to collect gear. A market lets you buy and sell.</p>
      <p>H hides or restores windows. Escape closes the front window. Undo reverses a turn or edit. Chronicle saves progress. Dungeon paints the plan. L opens Lantern. Drag knobs up or right to increase, hold Shift for fine control or type the exact value. Use Apps to browse creature editors, Guild, Armory, Spellcraft, Icon Studio, Encounters, World and Dominion.</p>`,
      ),
    ]
  }
}

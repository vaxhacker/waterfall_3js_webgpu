import { html, nothing, type TemplateResult } from 'lit'
import { live } from 'lit/directives/live.js'
import { indexedSelect, rangeField } from '@waterfallsim/sdk/controls'
import { scriptPanel, type AppAutomation } from '@waterfallsim/sdk/automation'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import { dialField } from '@waterfallsim/studio/ui/panel-dial'
import { creatureApp } from '@sorcerersimulator/sdk/creature'
import { defineInventory } from '@sorcerersimulator/sdk/inventory'
import { appendFloor, paint, Project, type Book } from '@sorcerersimulator/sdk/project'
import { campaign, generate, blankWorld } from '@sorcerersimulator/sdk/generate'
import { toMap, fromMap } from '@sorcerersimulator/sdk/exchange'
import {
  alive,
  answer,
  at,
  deploy,
  govern,
  holdings,
  policies,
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
function num(label: string, value: number, fn: (n: number) => void, min = 0, max = 999) {
  return numberField(label, value, min, max, label, fn, true)
}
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
    defineInventory()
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
  edit(fn: Change) {
    this.run(() => this.project.edit(fn))
  }
  get w() {
    return this.project.state.world
  }
  get r() {
    return this.project.state.run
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
      view: () => html`<section class="sheet" data-app=${id}>
      ${this.message ? html`<div class="warning" role="status">${this.message}</div>` : nothing}${view()}</section>`,
    }
  }
  private button(label: string, fn: () => void, disabled = false) {
    return html`<button ?disabled=${disabled} @click=${() => this.run(fn)}>${label}</button>`
  }
  private active() {
    return pick(
      'Active hero',
      this.w.heroes.map((v, i) => v.name + (this.r.party[i]!.hp ? '' : ' · down')),
      this.r.active,
      i => this.run(() => this.project.choose(i)),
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
  private tactics() {
    const { w, r } = this,
      b = r.battle,
      foe = target(w, r)
    if (!b || !foe)
      return html`<b>${foe?.enemy.name ?? 'No adjacent opponent'}</b>
      <p>Walk into a creature to deploy automatically. Or face it one step away and deploy to fight on the field. Strike and Cast in the hall resolve individual attacks directly.</p>
      ${this.button('Deploy party', () => this.project.edit(v => deploy(v.world, v.run)), !foe || !alive(r))}`
    const order = (action: Parameters<typeof tactics>[2], cell = 0) =>
      this.edit(v => tactics(v.world, v.run, action, cell))
    const s = w.spells[r.party[r.active]!.spell]!
    return html`<strong>Round ${b.round} · ${foe.enemy.name} · ${foe.enemy.hp - r.wounds[r.z]![b.enemy]!} HP</strong>
      <battle-grid .book=${this.project.state}
       @hero-pick=${(e: CustomEvent<number>) => this.run(() => this.project.choose(e.detail))}
       @battle-step=${(e: CustomEvent<number>) => order('move', e.detail)}></battle-grid><b>${w.heroes[r.active]!.name} · ${r.party[r.active]!.mana} MP</b>
      <div class="row">${this.button('Strike', () => order('strike'))}${this.button(s.name + ' · ' + s.cost, () => order('cast'))}${this.button('Wait', () => order('wait'))}${this.button('Withdraw', () => order('withdraw'))}</div>
      <p>Choose a hero or step onto a + square. Strike at range 1 or cast within 5. The foe acts after all heroes.</p><p>${r.log[0]}</p>`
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
    ${(['hp', 'mana', 'might', 'focus'] as const).map(k =>
      num(
        k,
        h[k],
        v =>
          this.edit(b => {
            b.world.heroes[i]![k] = v
            if (k === 'hp' || k === 'mana') b.run.party[i]![k] = v
          }),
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
    const { w, r } = this,
      m = r.party[r.active]!
    return html`${this.active()}${w.spells.map(
      (s, i) => html`<button class="entry" aria-pressed=${i === m.spell} @click=${() =>
        this.edit(b => {
          b.run.party[r.active]!.spell = i
        })}>
      <relic-icon kind=${s.effect} .pixels=${s.pixels}></relic-icon><span>${s.name}<small>${s.effect} · power ${s.power} · ${s.cost} MP</small></span>${m.spell === i ? 'Ready' : 'Prepare'}</button>`,
    )}
      <p>Blast and drain reach four spaces down the hall. Mend restores the whole company. Drain heals the caster for half the damage dealt.</p>
      ${this.button('Cast prepared spell', () => this.project.move('cast'), !!r.battle || r.discussion >= 0)}`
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
      ${dialField('Power', t.power, 1, 999, 'Effect magnitude', v =>
        this.edit(b => {
          b.world[key][i]!.power = v
          if (!magic)
            for (const m of b.run.party) {
              if (m.weapon === i) m.blade = v
              if (m.suit === i) m.armor = v
            }
        }),
      )}
      <div class="pair">${
        'cost' in t
          ? html`${num('Mana cost', t.cost, v =>
              this.edit(b => {
                b.world.spells[i]!.cost = v
              }),
            )}
      <label>Crystal<input type="color" .value=${t.color} @change=${(e: Event) =>
        this.edit(b => {
          b.world.spells[i]!.color = (e.target as HTMLInputElement).value
        })}></label>`
          : (['price', 'weight', 'bulk'] as const).map(k =>
              num(
                k,
                t[k],
                v =>
                  this.edit(b => {
                    b.world.items[i]![k] = v
                  }),
                0,
                k === 'price' ? 999 : 99,
              ),
            )
      }</div>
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
      num(k, c[k], n =>
        this.edit(b => {
          b.world.events[i]!.choices[j]![k] = n
        }),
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
    const { r, w } = this,
      total = holdings(r)
    return html`<b>${w.faction} · ${r.gold} gold</b><p>${total} outpost ranks · +${total * w.income} gold and +${total} lore in ${8 - (r.turn % 8)} turns</p>
    <strong>${w.rival} · ${r.threat}% threat</strong><progress max="100" value=${r.threat}></progress>
    <p>At 100% a raid costs one outpost rank or 10 gold. Research adds one damage and slows the rival by one point per season.</p>
    <b>${r.lore} lore · Research ${r.tech} / 10</b>
    ${policies.map((action, i) => this.button(['Found or upgrade outpost · 10 gold', 'Research arms · 5 lore', 'Buy truce · 5 gold', 'Recall to entrance · 4 gold'][i]!, () => this.project.edit(b => govern(b.world, b.run, action))))}
    <p>Settle clear ground to survey five by five tiles. Outposts have three ranks.</p>`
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
      <div class="pair">${(['income', 'pressure', 'startingGold', 'hazard', 'danger'] as const).map(k =>
        num(
          k === 'danger' ? 'Damage %' : k,
          w[k],
          n =>
            this.edit(b => {
              b.world[k] = n
            }),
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
      <b>Generate a dungeon</b><div class="pair">${num(
        'Seed',
        this.seed,
        v => {
          this.seed = v
        },
        0,
        4294967295,
      )}
      ${num(
        'Size',
        this.size,
        v => {
          this.size = v
        },
        9,
        31,
      )}${num(
        'Depth',
        this.depth,
        v => {
          this.depth = v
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
      app('party', 'Party', 'list', 365, 'Heroes, health and ranks', () => this.party()),
      app(
        'inventory',
        'Inventory',
        'folder',
        570,
        'Equipment, pack, floor and shop',
        () => html`${this.active()}<inventory-panel .book=${this.project.state}
        @transfer=${(e: CustomEvent<{ op: Transfer; i: number }>) => this.edit(b => transfer(b.world, b.run, e.detail.op, e.detail.i))}></inventory-panel>`,
      ),
      app('spellbook', 'Spellbook', 'star', 385, 'Prepare magic and cast', () => this.spells()),
      app('tactics', 'Tactics', 'focus', 438, 'Deploy and fight a grid battle', () => this.tactics()),
      app(
        'map',
        'Map',
        'layers',
        400,
        'Explored tiles and holdings',
        () =>
          html`<b>${this.w.floors[this.r.z]!.name}</b><dungeon-grid .book=${this.project.state} fog></dungeon-grid><p>Arrow · party　⚑ · outpost　? · event　✦ · relic</p><p>${this.w.quest}</p>`,
      ),
      app('plan', 'Dungeon', 'gallery', 620, 'Paint levels, encounters and loot', () => this.dungeon()),
      app('archive', 'Chronicle', 'copy', 404, 'Save, load, exchange, generate or restart', () =>
        this.archive(),
      ),
      app('realm', 'Dominion', 'pin', 399, 'Outposts, tribute, research and diplomacy', () => this.realm()),
      app('discussion', 'Discussion', 'similar', 410, 'Talk to the local inhabitants', () => {
        const c = this.w.events[this.r.discussion]
        return c
          ? html`<discussion-card .card=${c} .gold=${this.r.gold} @choose-answer=${(e: CustomEvent<number>) => this.edit(b => answer(b.world, b.run, e.detail))}></discussion-card>
        <small>${this.r.gold} gold · Choose a reply to resume.</small>`
          : html`<b>Conversation log</b><p>${this.r.log[0]}</p>`
      }),
      app(
        'journal',
        'Journal',
        'list',
        396,
        'Quest and turn history',
        () =>
          html`<b>${this.w.name}</b><p>${this.w.quest}</p><turn-ledger .lines=${this.r.log}></turn-ledger>`,
      ),
      app('world', 'World', 'scene', 420, 'Story, economy and damage', () => this.world()),
      app('light', 'Lantern', 'flame', 345, 'Materials, light, color and movement', () => {
        const i = this.r.z,
          f = this.w.floors[i]!
        return html`<b>${f.name}</b>${pick('Stone', palettes, palettes.indexOf(f.palette), n =>
          this.edit(b => {
            b.world.floors[i]!.palette = palettes[n]!
          }),
        )}
        ${dialField('Light %', f.light, 30, 160, 'Floor light', v =>
          this.edit(b => {
            b.world.floors[i]!.light = v
          }),
        )}
        <label>Fire<input type="color" .value=${this.w.torch} @change=${(e: Event) =>
          this.edit(b => {
            b.world.torch = (e.target as HTMLInputElement).value
          })}></label>
        ${rangeField({
          label: 'Step duration',
          value: this.w.stride,
          min: 0,
          max: 100,
          step: 1,
          unit: '× 3 ms',
          tip: 'Set to zero for immediate movement',
          change: n =>
            this.run(() =>
              this.project.edit(b => {
                b.world.stride = n
              }, 'stride'),
            ),
        })}`
      }),
      app('heroes', 'Guild', 'plus', 398, 'Design classes and recruit heroes', () => this.heroes()),
      app('forge', 'Armory', 'probe', 390, 'Design gear and prices', () => this.forge(false)),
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
          e =>
            this.edit(b => {
              b.world.enemies[i] = e
            }),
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
      <p>H hides or restores windows. Escape closes the front window. Undo reverses a turn or edit. Chronicle saves progress. Dungeon paints the plan. Use Apps to browse creature editors, Guild, Armory, Spellcraft, Icon Studio, Encounters, World and Dominion.</p>`,
      ),
    ]
  }
}

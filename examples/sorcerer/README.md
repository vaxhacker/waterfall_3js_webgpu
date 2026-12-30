# SorcererSimulator

Play a party of adventurers in a world you can edit while walking through it. The first-person hall stays behind the WaterfallSim windows. Your party begins in the Salt Cloister. Recover the Pearl of the Deep from the court below.

## Try the first encounter

1. Open Inventory with I. Equip Saltsteel and Mariner’s mail. Tap a vial and put it in the belt. Dragging works between the pack, slots, and floor. Tap equipped gear to return it to the pack.
2. Close Inventory. Press W twice to reach Mira. Her discussion pauses travel until you reply. Buy a spare key for a shorter route or take the free clue and explore west.
3. Advance into the Tide Wraith to open Tactics. Select a hero, walk one square, strike, cast, or wait. Each living hero acts once before the creature moves. Close the window and use Resume tactics to pick up the same fight. Withdraw to return to the hall. For a quick fight, cast from the hall and use Space to strike.
4. Take the eastern passage, turn north at the junction before the door and follow the passage east past the Reef Warden. The key opens the gate. Stand on the stairs and press Space. Find the pearl beyond the lower gate.

| Control               | Action                                                   |
| --------------------- | -------------------------------------------------------- |
| W / S, Up / Down      | Step forward or back                                     |
| A / D, Left / Right   | Quarter turn                                             |
| Q / E                 | Strafe left or right                                     |
| F / Space             | Strike / interact                                        |
| C / X                 | Cast / cycle living hero                                 |
| P / I / B / T / M / J | Party, Inventory, Spellbook, Tactics, Map, Journal       |
| G / H / Escape        | Field Guide, hide or restore windows, close front window |

The orb opens the searchable list of apps. Focus the hall for movement keys. On touchscreens use the bottom controls. Use the undo and redo arrows to retrace turns or reverse edits. Motion follows the system reduced-motion preference. Lantern adjusts the step duration.

## Instrument panels

Press L to open Lantern. Append `#app=light`, `#app=inventory`, `#app=magic` or `#app=creature-0` to the standalone page address to launch directly into that window. The ID must already exist in the current campaign. Drag either brass knob up or right to increase its setting. On a phone, drag sideways so you can still scroll vertically. Hold Shift for finer pointer motion. Arrow keys change by one, Shift with an arrow steps by ten, and Home and End select the limits. Click a readout to enter a whole number. Undo reverses a drag. A step unit is three milliseconds. The five flame gems change the torch color immediately.

In Inventory and Spellbook, turn the hero selector to switch among living party members. You can also pick a name from the selector’s list. The two needles in Inventory show the party’s pack weight and bulk. Equipping gear unloads it from the pack. Dominion shows raid risk and research. The carved shield in each app sits between two live readings. In each creature editor the four dials control health, attack, armor and bounty. Sentry, Leech and Reaver load combat stats in one edit. The first-strike preview uses the sample fighter at standard danger. Larger ranges give more travel to low values.

## Try an encounter

Open Tactics with T or use `#app=tactics`. Turn Practice opponent to select any creature, including one you just cloned. Press Practice battle. Click a bright plus to move, or pick a ready hero by crest. Crosses mark the enemy’s reach. A melee strike needs an adjacent square. Offensive magic reaches five squares. Each hero acts once per round.

Open Discussion with `#app=discussion`. Select a speaker and press Rehearse discussion. Check the price of a reply, follow any branches, then try a different path with Undo test. Both test modes start with a rested copy of the current party, including its equipment, spells, treasury and research. Restart test resets the copy. End test discards it. Changing the main campaign ends the test. A live encounter always takes priority.

In Map, select a charted floor, turn Zoom and inspect any tile by touch or with the arrow keys. Set pin marks an explored square temporarily. Find party returns to your current position. In Dominion, turn Seasons ahead to preview up to 24 seasons of tribute, raids and outpost losses. The forecast spends no turns or resources.

## Build and play

- In Dungeon, tap one tile or drag a brush. Undo reverses a stroke. Select an enemy, inscription, cache or event brush and choose its catalog entry. Visit moves the party to a clear test position. Entrance changes the starting tile on the first floor. Pair Down with Up on the next floor. A stair selects the first opposite stair in row order. The survey checks structural reachability with a permanent key. It ignores combat, traps and keys from dialogue.
- World edits the objective, ending, damage, treasury, guild and rival. Lantern changes each floor’s material and light. Guild edits the starting heroes, attributes and classes. Party chooses ranks. Use Spellcraft and Armory to make spells and items. Spellbook prepares a different spell per hero.
- Open Icon Studio to paint a 14×14 sprite for any item or spell. The brush dial switches between Point, Cross, Fill and Sample. Reflect flips horizontally and Spin rotates a quarter turn. Every stroke updates open apps. Undo reverses one stroke, Restore resets the icon, and Save SVG downloads a transparent vector copy. Your icons travel with the world. Components.html also offers the original 12 icons for individual download.
- Every creature type has an app. Clone a type in Bestiary to add an independent app to the launcher. Change its name, portrait, health, behavior, attack, armor or rewards. All placements of a type share the design. Each placement keeps its own wounds.
- Encounters authors the speaker, response, cost, consequence, reply and next speaker. Each event needs a free ending. An event fires once per expedition. Discussion opens when you reach it. Inscriptions are repeatable clues.
- Dominion turns gold into outposts and exploration. Each rank pays income and one lore every eight turns. Spend lore on better arms and slower rival progress. A raid removes one rank or costs ten gold. Market tiles turn the floor panel in Inventory into a shop.
- Chronicle creates blank floors with the current catalogs or generates a new maze of up to 12 floors, restarts the expedition and exports JSON. A world file omits progress. An expedition file includes combat, purchases, discoveries, outposts, event choices, and gear. The page tries to autosave locally. File storage varies by browser, so keep a downloaded save. Undo history lasts for the session.

### MapSimulator and colony exchange

Use Chronicle to export one dungeon as an editable MapSimulator chart. Wall and floor, entry, goal, enemy units and outpost cities survive. The supported overlap is 6–31 columns by 6–28 rows. Charts use zero-based row-major indices. Entry and goal markers have IDs beginning with `entry-` and `goal-`. Without these markers the importer chooses the first available floor and last available goal. Remove shortcut links and stacked units before importing. Non-wall terrain becomes floor. Imported charts start a new one-floor campaign. The complete expedition file retains all authored details.

The optional `expedition(colony)` helper derives a reproducible mission and a reward preview from a colony record. The key combines seed, columns, rows, system and planet. A report requires a completed expedition with the original world. Reports are local game data. A receiving 4X host must check ownership and prevent duplicate rewards. This example does not write to another game.

## Public SDKs

Use Node 24 and the WaterfallSim checkout. Run `npm ci --ignore-scripts`, then `npm run sorcerer`. The build packs Core, Studio, MapSimulator and SorcererSimulator, installs them into a separate consumer, checks TypeScript, and bundles only public imports. Artifacts appear under `.cache/sdk`. Use `node build/sorcerer.mjs --dev` for a source preview. SorcererSimulator.html runs the game. Components.html demonstrates the reusable elements with one shared project. Both pages work offline. WebGPU uses WaterfallSim device acquisition and allocation helpers with a custom ray-casting pipeline. A software renderer covers unsupported devices. Animated sprite and staff layers use Canvas 2D.

The TypeScript package `@sorcerersimulator/sdk` exposes the following paths to a bundler. Install the four local archives for all features, plus Lit 3, Three 0.187, @babel/parser and @babel/types. Use the Studio litStyles plugin for the component sheets. The standalone browser module `Sorcerer.js` contains its dependencies. It is also packed as `@sorcerersimulator/elements`. Load just one copy per page.

| Imports beneath @sorcerersimulator/sdk | Purpose                                                                                          |
| -------------------------------------- | ------------------------------------------------------------------------------------------------ |
| world, generate, rules                 | Data validation, connected plans, navigation, combat, trade and seasons. Independent of the DOM. |
| instruments, metal                     | Interactive brass dials, needle meters and the WaterfallSim Studio lathe profile                 |
| heraldry, finish                       | Engraved shields and shared cabinet, button and dial bank styles                                 |
| pixels                                 | Palette, iconKinds, iconPixels, validPixels and iconSvg. Independent of the DOM.                 |
| project                                | Immutable document history, transactional edits, saves and restores. Needs WaterfallSim Core.    |
| projection, art, gpu, renderer         | Camera and depth tests, original artwork, WebGPU pipeline and compositing                        |
| elements, inventory, icons, creature   | Reusable Lit elements and a creature app factory                                                 |
| atlas, dominion, grimoire              | Survey and pin tools, seasonal forecasts and prepared spells                                     |
| battle, company, parley                | Tactical field, illustrated roster and dialogue choices. Also exported by elements.              |
| rehearsal                              | Isolated practice projects with independent undo history                                         |
| apps, style, studio                    | Window factories, desktop appearance and mount function                                          |
| exchange, expedition                   | MapSimulator chart import and export, optional colony mission helper                             |
| automation                             | Local WaterfallScript and optional WebMCP tools                                                  |

### Embed without a desktop

Serve the module and this example from the same origin. Call the registration helpers once. Use the `book` property for state. A view never owns the campaign.

```html
<sorcerer-view style="height:55vh"></sorcerer-view>
<inventory-panel></inventory-panel>
<script type="module">
  import { defineElements, defineInventory, Project, transfer } from './Sorcerer.js'
  defineElements()
  defineInventory()
  const game = new Project()
  const view = document.querySelector('sorcerer-view')
  const bag = document.querySelector('inventory-panel')
  function draw() { view.book = bag.book = game.state }
  game.addEventListener('change', draw)
  bag.addEventListener('transfer', ({detail}) => {
    game.edit(({world, run}) => transfer(world, run, detail.op, detail.i))
  })
  draw()
</script>
```

### Reuse a control

The dial uses WaterfallSim Studio’s RotaryDrag and a custom spindle rendered by its hardware lathe. The event bubbles through shadow roots. Pass the dial’s gesture identifier as the second argument to Project.edit to group drag samples into one undo step. For a creature editor, the same identifier is available on the creature-change event as event.group.

```html
<brass-dial label="Light %" min="30" max="160" value="100"></brass-dial>
<brass-meter label="Light" max="160" value="100" unit="%"></brass-meter>
<script type="module">
  import { defineInstruments } from './Sorcerer.js'
  defineInstruments()
  const light = document.querySelector('brass-dial')
  const needle = document.querySelector('brass-meter')
  light.addEventListener('dial-input', e => { needle.value = e.detail })
</script>
```

Give the dial a containing block and set `--knob` for the diameter, `--jewel` for its stone and `--enamel` for the shield. Load the component playground to see the hall react to the light control. Call `defineHeraldry()` before using `guild-plate` on its own.

### Use the engine

```ts
import { generate } from "@sorcerersimulator/sdk/generate";
import { start, act } from "@sorcerersimulator/sdk/rules";
import { survey } from "@sorcerersimulator/sdk/world";

const world = generate(317, 15, 3);
const run = start(world);
act(world, run, "forward");
console.log(survey(world), run.p);
```

Rules mutate the supplied run. For immutable snapshots create a Project and call `project.move('forward')` or `project.edit(draft => { ... })`. Invalid edits throw before commit. Public helpers use zero-based indices. The display uses one-based coordinates.

| Registration         | Element           | Inputs                                       | Event detail                             |
| -------------------- | ----------------- | -------------------------------------------- | ---------------------------------------- |
| defineElements       | sorcerer-view     | book, paused                                 | renderer-ready with mode and diagnostic  |
| defineElements       | dungeon-grid      | book, floor, fog, editable                   | cell-pick index or cell-stroke indices   |
| defineElements       | battle-grid       | book                                         | hero-pick index, battle-step destination |
| defineElements       | party-roster      | book                                         | hero-pick index                          |
| defineElements       | creature-portrait | creature                                     | display only                             |
| defineElements       | discussion-card   | card, gold                                   | choose-answer index                      |
| defineElements       | turn-ledger       | lines                                        | newest string first                      |
| defineAtlas          | vault-atlas       | book                                         | local inspection and zoom only           |
| defineDominion       | realm-council     | book                                         | policy-pick with policy name             |
| defineGrimoire       | rune-grimoire     | book                                         | prepare-spell index or cast-spell        |
| defineInstruments    | brass-dial        | label, min, max, value, unit, compact, stops | dial-input with integer value            |
| defineInstruments    | brass-meter       | label, value, max, unit                      | display only                             |
| defineHeraldry       | guild-plate       | device, left, reading, right, result         | display only                             |
| defineIcons          | relic-icon        | kind, pixels                                 | display only                             |
| defineIcons          | icon-painter      | kind, pixels                                 | pixels-change with pixels or undefined   |
| defineInventory      | inventory-panel   | book                                         | transfer with op and i                   |
| defineCreatureEditor | creature-editor   | creature                                     | creature-change with revised record      |

The encounter helper works without a renderer. Keep the returned Project separate from your campaign. Bind its state to a battle-grid or pass its current event card and gold to a discussion-card.

```ts
import { rehearse } from "@sorcerersimulator/sdk/rehearsal";
import { tactics } from "@sorcerersimulator/sdk/rules";
import { Project } from "@sorcerersimulator/sdk/project";

const campaign = new Project();
const practice = rehearse(campaign.state, "tactics", 0);
practice.edit(({ world, run }) => tactics(world, run, "wait"));
practice.undo();
```

A custom icon is a 196-character row-major string. A dot is transparent. Each other character is a key of `inks`. Assign the `pixels` property to override a default `kind`. Handle `pixels-change` by saving `event.detail.pixels`, deleting the field when undefined. `iconSvg(kind, pixels)` returns a standalone SVG string. See parts.html for the shared editor and inventory example.

Use `mountSorcerer(parent, {project})` for the complete desktop. The returned host has `open(id)`, `desktop`, `project`, `automation`, `enableWebMCP()` and `dispose()`. Omit saveKey for an in-memory game. Only the standalone host opts in to browser tool registration. Example app IDs include party, inventory, spellbook, tactics, plan, events, archive and creature-0.

Open WaterfallScript and run `help()`, `help("paint")` or `status()`. The following batch is one undo step. A failed edit aborts the whole batch.

```js
paint({ floor: 0, cell: 16, kind: "cache", ref: 1 });
inspect({ floor: 0, cell: 16 });
```

### Verification

Run `node --test tests/sdk-sorcerer.test.mjs` for gameplay, saves and SDK checks. Run `node tests/sorcerer-browser.mjs` after building to check Chrome windows and touch layouts. Set CASCADE_DAWN to a local Dawn binding and run `node tests/sorcerer-wgsl.mjs` for shader compilation. Run `npm run check:sdk` to audit public imports.

### Design references

The inventory uses an original set of pixel icons. The first game's [interface walkthrough](https://shrines.rpgclassics.com/pc/castle1/howto.shtml) and [screen descriptions](https://www.mobygames.com/game/59937/castle-of-the-winds-i-a-question-of-vengeance/screenshots/) informed the drag and inspect workflow. The [second episode guide](https://gamefaqs.gamespot.com/pc/581112-castle-of-the-winds-2-lifthransirs-bane/faqs/81023) describes the pack, belt and changing ground or merchant panel. [MobyGames’ series overview](https://www.mobygames.com/game/842/castle-of-the-winds/) documents both parts and the weight and bulk limits. No game files, sprites, maps, dialogue or music are imported.

AGPL-3.0-only. See LICENSE and the accompanying third-party notices.

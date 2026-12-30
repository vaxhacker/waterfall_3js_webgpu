# MapSimulator

MapSimulator is a cartography and scenario designer. The wallpaper shows the map. Work in a live view inside each app. Close every window or press Desktop during a move to watch the unit travel.

Run `npm run test:sdk:studio -- --browser --keep` from the repository root. The result is a self-contained `.cache/sdk/map.html`. Double-click it to run offline. Use Map Files to save a JSON document before closing. A PNG is a flattened picture.

## A first map

1. In Atlas, browse the illustrated maps. Set a seed and choose Create map. This creates a new landscape with two example units and two cities. Undo restores your previous design.
2. In Landform, choose a terrain and drag across the editing map. Change the brush radius with the dial. A stroke previews on the desktop and becomes one edit on release. Use Relief for elevation or Region for territory. On a dungeon, open paths with Floor and close them with Wall.
3. Use City Designer to set a name, colour, population and area of influence. Choose a space and place the city. In Unit Designer, choose an emblem, colour, name, speed and strength. Duplicate an existing piece to reuse a design. Switch from Single to Stacks to put multiple units on one space. Separate them before switching back.
4. Choose a piece in Movement and select its destination. Inspect the proposed path and press Move unit. Replay repeats the animation without editing the map. Speed controls travel time. Strength is descriptive. The designer has no combat or turn engine.
5. In Connections, pick two endpoints to add a two-way road or jump lane. Pick the same endpoints to remove it. A road is an explicit shortcut. A wall blocks travel onto that space.
6. Projection toggles grid and label layers. Map Files exports these choices in the PNG. The JSON records the map, its pieces, links and last routes. Window positions, view switches, running animations and undo history belong to the session.

## Apps and visual language

The nine apps use Studio's native launcher, searchable directory, movable and resizable windows, focus, fold and close controls. A compass orb identifies this desktop. There are no gestures on the wallpaper.

| App ID  | Window          | Treatment and primary gesture                                                    |
| ------- | --------------- | -------------------------------------------------------------------------------- |
| atlas   | Atlas           | Brass frame, illustrated map plates and seed controls                            |
| terrain | Landform        | Green survey panel with pigment swatches, rotary brush radius and a height gauge |
| cities  | City Designer   | Blue municipal plan with a coloured city flag and influence radius               |
| units   | Unit Designer   | Burgundy token tray with emblems, strength, speed and occupancy switch           |
| move    | Movement        | Lime route display, unit manifest, destination and replay                        |
| routes  | Connections     | Violet line editor for pairs of endpoints                                        |
| view    | Projection      | Two brass switches for grid and label layers                                     |
| archive | Map Files       | Document controls, counts and image export                                       |
| script  | WaterfallScript | Green command prompt, argument reference and input history                       |

| Kind      | Surface                                                   | Movement                                          |
| --------- | --------------------------------------------------------- | ------------------------------------------------- |
| hex       | Offset hex frontier, woodcut forests and shaded mountains | Six neighbours                                    |
| square    | Square river valley                                       | Cardinal steps                                    |
| board     | Alternating tactical spaces                               | Cardinal steps, lettered files and numbered ranks |
| planet    | Continuous relief, ocean depths and polar caps            | Longitude wraps at the seam                       |
| provinces | Irregular political areas with district boundaries        | Local neighbours and authored links               |
| stars     | Scattered systems, nebulas and jump lanes                 | Only connected systems                            |
| dungeon   | Cutaway chambers and stone passages                       | Open corridors and explicitly drawn shortcuts     |

## Try WaterfallScript

Choose **WaterfallScript** in Apps. Run `get_status()` to inspect the current map. Choose a command in **Command reference** and expand **Arguments** to see the accepted fields. **Insert example** fills the prompt or adds another line. Read the example before pressing **Run**. Enter submits, Shift + Enter adds a line and ↑ or ↓ recalls single lines. **Older** and **Newer** also recall multiline input. The desk keeps 50 recent entries and the current draft when you close the window.

On a fresh map, paste these lines together to paint a forest on three empty spaces and inspect the first one.

```ts
const spaces = find_cells({ occupied: false, limit: 3 }).results;
paint_cells({
	cells: spaces.map((s) => s.cell),
	terrain: "forest",
	elevation: 0.64,
});
get_cell({ cell: spaces[0].cell });
```

Run `undo()` separately to restore all three spaces. Run `redo()` to bring them back. Within a submission, reads see earlier edits. If any operation fails, the map, view, remembered snapshot and variables stay as they were. Correct the failed input in place. Map edits share one undo step. The view, replay and memory slot stay outside map history.

For a new scenario, run `save_snapshot()` first. The following recipe replaces the entire map, places a guard on A6 and moves it to H1 along a new road. Run `restore_snapshot()` to return to the remembered map. The single memory slot lasts until reload. Use `save_snapshot({replace: true})` to overwrite it deliberately.

```ts
generate({ kind: "board", seed: 35, columns: 8, rows: 6 });
update_unit({ id: "u1", symbol: "guard", cell: 0, speed: 2 });
set_link({ from: 0, to: 47, connected: true });
move_unit({ id: "u1", to: 47 });
```

Use `preview_move` to inspect a legal route before moving. The last move in a submission animates if its route still exists. Reduced motion shows the endpoint immediately. Cell indices start at zero in the upper left and run across each row, including on ranked boards. Use `get_cell` for printed addresses and open neighbours.

## WebMCP and local commands

The standalone page offers `map_*` tools to supported browsers. The same desktop works offline without WebMCP. In the browser console, inspect the schema and issue a read-only request.

```js
const api = window.mapSimulator.automation;
console.table(api.list().map(({ name, title }) => ({ name, title })));
await api.call("map_find_pieces", { kind: "unit", limit: 5 });
await api.call("map_preview_move", { id: "u1", to: 0 });
```

| Task    | WaterfallScript functions, also available as tools with the `map_` prefix                                      |
| ------- | -------------------------------------------------------------------------------------------------------------- |
| Inspect | `get_status`, `list_kinds`, `get_cell`, `find_cells`, `find_pieces`, `get_piece`, `list_links`, `preview_move` |
| Draw    | `generate`, `paint_cells`, `set_link`, `set_view`                                                              |
| Design  | `create_unit`, `update_unit`, `create_city`, `update_city`, `remove_piece`, `set_stacking`                     |
| Travel  | `move_unit`, `replay_route`                                                                                    |
| Recover | `undo`, `redo`, `save_snapshot`, `restore_snapshot`                                                            |

Each function accepts one object, or no argument when all fields are optional. In WaterfallScript, try `help()` to list functions or `help("paint_cells")` for field names and ranges. Searches and link lists return `found`, `results` and, when more remain, `nextOffset`. Use that value as `offset` with the same filters. Pages contain 10 results by default and at most 20. Finish an active brush stroke before submitting edits. A rejected tool call returns `{error}`. A rejected `api.run(source)` throws.

`api.run(source)` shares the local console's variables. **Reset script variables** or `api.reset()` clears those bindings and keeps the map, draft and input history. Each `map_run_script` request has fresh bindings and takes `{source}`. Only external callers can use `map_list_apps` and `map_set_app` to control the launcher. The interpreter has no window controls or file operations.

## Use the SDK from another app

The installed package has seven explicit entry points. The model needs Core history and has no browser or renderer dependency. The Lit controls use the Studio style loader. The host build in `examples/waterfallsim/build.mjs` demonstrates bundling.

```text
                 @mapsimulator/sdk/studio
                   mountMapSimulator
                           │
             Studio Desktop and Apps search
                           │
                 @mapsimulator/sdk/apps
                 mapApps and MapSession
                    │              │
          actions and history    presentation and input
                    │              │
                /model          /surface
              MapProject           │
                    └──── Atlas ── /paint ─── canvas or PNG
```

```ts
import { MapProject } from "@mapsimulator/sdk/model";
import { mountMapSimulator } from "@mapsimulator/sdk/studio";

const project = new MapProject();
project.generate("board", 35, 10, 10);
project.paint([2, 3, 4], { terrain: "forest", elevation: 0.64 });
project.stacking(true);
const id = project.unit({
	name: "Cedar",
	color: "#ef8737",
	cell: 5,
	symbol: "guard",
	speed: 3,
	strength: 8,
});
const desk = mountMapSimulator(document.body, project);
await desk.open("move");
console.log(project.previewMove(id, 8));
desk.session.move(id, 8);
```

Project edits work on immutable snapshots. Addresses start at zero, in row order. Use `cellAddress(atlas, index)` for the printed coordinates. `project.addEventListener('change', listener)` observes successful edits, undo and redo. `project.move` commits immediately. `desk.session.move` also starts the animation. `desk.dispose()` disconnects the host and its project listener.

```ts
import { hitTest, paintMap } from "@mapsimulator/sdk/paint";
import { mapImage } from "@mapsimulator/sdk/apps";

const { width, height } = context.canvas;
paintMap(context, project.state, { width, height, grid: true, labels: true });
const cell = hitTest(project.state, width, height, x, y);
const png = await mapImage(project.state);
const saved = project.save();
project.load(saved);
```

When integrating just the windows, install `mapApps(session)` in a Studio Desktop. Present `session.atlas` with `surface.present(atlas, session.display(tool))` on session changes and animation frames. The reusable `map-surface` is passive by default. Editable surfaces send `map-touch` events for start, drag, finish and cancellation. The desktop implementation shows the complete lifecycle.

`mountMapSimulator` also installs the console and exposes `desk.automation`. Embedded desks stay local. The standalone page calls `desk.enableWebMCP()` once and revokes its registrations on disconnect. For custom hosts, use `mapAutomation(session)` from `@mapsimulator/sdk/automation` and `mapScriptApp(automation, refresh)` with `mapScriptStyles` from `@mapsimulator/sdk/script`. Pass an optional launcher to `mapAutomation` only when the host owns those windows. To manage registration directly, call `await automation.offer(controller.signal)` and abort the controller on teardown.

For a headless batch, call `const edit = project.beginEdit()`, issue commands on `edit.project`, then call `edit.commit()` once. Discard the batch on failure. A stale batch cannot replace newer work.

## Checks

`npm run test:examples` includes deterministic generation, shortest routes, validation, undo, SDK imports, installation from packed artifacts, strict types and offline browser journeys. The browser checks use real pointer, keyboard and emulated touch input, rendered pixels, downloaded documents and PNG decoding.

## Release input

Run `npm run sdk:hosted` from the repository root. The clean consumer writes `.cache/sdk/hosted/mapsimulator.html` for a top-level directory's `index.html`. The page runs without a server too. URL selection, site navigation and publication belong to the site release.

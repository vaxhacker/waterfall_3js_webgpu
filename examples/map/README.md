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

The eight apps use Studio's native launcher, searchable directory, movable and resizable windows, focus, fold and close controls. A compass orb identifies this desktop. There are no gestures on the wallpaper.

| App ID  | Window        | Treatment and primary gesture                                                    |
| ------- | ------------- | -------------------------------------------------------------------------------- |
| atlas   | Atlas         | Brass frame, illustrated map plates and seed controls                            |
| terrain | Landform      | Green survey panel with pigment swatches, rotary brush radius and a height gauge |
| cities  | City Designer | Blue municipal plan with a coloured city flag and influence radius               |
| units   | Unit Designer | Burgundy token tray with emblems, strength, speed and occupancy switch           |
| move    | Movement      | Lime route display, unit manifest, destination and replay                        |
| routes  | Connections   | Violet line editor for pairs of endpoints                                        |
| view    | Projection    | Two brass switches for grid and label layers                                     |
| archive | Map Files     | Document controls, counts and image export                                       |

| Kind      | Surface                                                   | Movement                                          |
| --------- | --------------------------------------------------------- | ------------------------------------------------- |
| hex       | Offset hex frontier, woodcut forests and shaded mountains | Six neighbours                                    |
| square    | Square river valley                                       | Cardinal steps                                    |
| board     | Alternating tactical spaces                               | Cardinal steps, lettered files and numbered ranks |
| planet    | Continuous relief, ocean depths and polar caps            | Longitude wraps at the seam                       |
| provinces | Irregular political areas with district boundaries        | Local neighbours and authored links               |
| stars     | Scattered systems, nebulas and jump lanes                 | Only connected systems                            |
| dungeon   | Cutaway chambers and stone passages                       | Open corridors and explicitly drawn shortcuts     |

## Use the SDK from another app

The installed package has five explicit entry points. The model needs Core history and has no browser or renderer dependency. The Lit controls use the Studio style loader. The host build in `examples/waterfallsim/build.mjs` demonstrates bundling.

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

## Checks

`npm run test:examples` includes deterministic generation, shortest routes, validation, undo, SDK imports, installation from packed artifacts, strict types and offline browser journeys. The browser checks use real pointer, keyboard and emulated touch input, rendered pixels, downloaded documents and PNG decoding.

## Release input

Run `npm run sdk:hosted` from the repository root. The clean consumer writes `.cache/sdk/hosted/mapsimulator.html` for a top-level directory's `index.html`. The page runs without a server too. URL selection, site navigation and publication belong to the site release.

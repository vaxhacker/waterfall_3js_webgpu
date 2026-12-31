# Cala

Turn ceramic tiles to guide water across a seaside courtyard. Paint a motif, change the glazes, and keep a pattern as an editable project, a print, a postcard or a moving SVG.

Open the single HTML file in a current desktop browser. The app works offline. It starts with a complete design and needs no account, device permission, server or additional files. Everything on the wall is drawn from paths, colors and a seeded brush.

## First minute

1. In Tile Bench, count two columns across and three rows down. Turn B3 once. The six linked squares B3, F3, J3, B7, F7 and J7 turn together. The stream changes from 60 bends ending at West 4 to 22 bends ending at East 1. Water can start or stop flowing across a tile even when its pipes stay still.
2. Undo. Choose **Try a route**. One turn can reach the first target. Use **Hint** to mark a solution or keep exploring. **Next** can give you goals two or three turns away. Par is the shortest solution from the starting layout. **Reset** restores that layout as a single edit.
3. Open **Wall** from the lemon orb. Choose an inlet along the rim or select its address. The triangle marks the source. The gold square marks the outlet. Try **Longest route** to see more of your work in motion.
4. Open **Painter**, choose a base, press **Fourfold** and draw one stroke. Every rotation keeps the new mark. **Glazes** changes the five pigments and the width of the joints. **Light** changes the courtyard and postcards.
5. Press **Show desktop** to watch the water. Press **Restore windows** to continue. The artwork behind the windows is a display. Use the floating tools for edits.
6. Open **Folio**. Pin a variation before you try another. Save a project to keep the current design, or save a folio to take all pins with you. **Reloading the page starts fresh.**

## Controls

| Window     | Use it for                                                                                                                                                                     |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Tile Bench | Turn a square, choose a layout, shuffle or solve a route. The four-by-four repeat appears three times across and twice down.                                                   |
| Wall       | Choose an inlet, inspect the route and reveal coordinates. Flat hides the current in this preview. A1 labels all 96 positions and marks the six copies of the selected square. |
| Pump       | Pause or play. Drag either dial vertically, use arrows or type an exact value. Speed counts bends per second. Set Glow to zero for a dry installation.                         |
| Glazes     | Pick a palette, edit a pigment with the system color chooser or set the grout width in percent.                                                                                |
| Painter    | Draw, place dots or set both ends of a line. Fourfold rotates the next mark around the center. Choose Plain for a bare surface. The tile holds 24 marks.                       |
| Light      | Preview Noon, Apricot or Twilight. Adjust how far the canopy shades the wall. Flat artwork always uses the unlit pigments.                                                     |
| Folio      | Name the design, keep up to 12 pins, recall a copy, open a chosen file or export artwork.                                                                                      |

The orb opens Studio's native Apps menu. Search by window title. Turn off the favorites filter to see the desktop tools. Drag a title to move, fold a window with its title-bar control, or resize from the lower right. Focus a title or handle and use arrows to adjust it. Home restores the original placement or size. Closing a tool keeps the design.

Use arrow keys on the repeat, then Enter or Space to turn. Hold Shift to reverse. On the wall rim, move around the perimeter with arrows and press Enter to choose a source. In Painter, use arrows to move the brush, Shift for larger steps and Enter or Space to place. Escape cancels an unfinished line or stroke.

Use Ctrl or Command with Z to undo, Shift + Z to redo and S to save a project, including a number you are still typing. Text and number fields keep their own Undo. Sliders, dials, colors and lists use the design's. A slider drag, a stroke, a palette selection and opening a file each count as one edit. A canceled preview preserves redo. With reduced motion enabled, the water starts paused and turns settle immediately.

## Files

| Choice         | What travels with it                                                                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Project        | One design as JSON, including the name, motif, strokes, repeat, colors, inlet, speed, glow, light and shade.                                                  |
| Folio          | The current design and up to 12 pinned copies as JSON.                                                                                                        |
| Wall or repeat | Flat SVG or PNG. Wall PNG is 2400 × 1600 pixels. Repeat PNG is 800 × 800.                                                                                     |
| Postcard       | A 1920 × 1200 landscape or 1200 × 1920 portrait PNG of the courtyard at the start of the loop.                                                                |
| Loop SVG       | A flat vector wall with a travelling highlight. Viewers with SVG animation play it independently of the preview transport. Set Glow above zero before export. |

Choose a file explicitly when opening. Cala accepts its own versioned JSON, up to 16 KiB per project or 256 KiB per folio. A malformed file leaves the design intact. The native Studio tools can read their menu preferences, window sizes and achievement settings from browser storage. They can save changed window sizes. The editor does not depend on that storage. While an export is running, the animation waits for the browser to encode the file. The project name, artwork, pins, window positions, challenge progress, viewing mode, clock position, pause state and undo history belong to the session. Printed artwork contains no editable history.

## Use the SDK

The launcher imports one public entry. The package exposes individual modules, including the renderer and tools. It works with a TypeScript-aware bundler. Install `@calastudio/sdk` and the matching `@waterfallsim/sdk` archive. Add `@waterfallsim/studio`, its peers and Lit for desktop UI or scene painting. For a browser bundle, register `litStyles` from `@waterfallsim/studio/styles` to process component CSS.

A headless consumer can trace a route, change the design and write the flat artwork without installing the desktop.

```ts
import { opening, Workshop, writeDesign } from "@calastudio/sdk/document";
import { portName, trace } from "@calastudio/sdk/flow";
import { vector } from "@calastudio/sdk/art";

const book = new Workshop(opening);
book.turn(9);
const { turns, inlet } = book.design;
const result = trace(turns, inlet);
console.log(portName(result.outlet), result.bends.length);
const artwork = vector(book.design);
const project = writeDesign(book.design);
book.undo();
```

For a single picture, size your canvas in physical pixels and call `drawCourtyard`. For repeated edits reuse a `CourtyardPainter` and call `clear()` when finished.

```ts
import { opening } from "@calastudio/sdk/document";
import { drawCourtyard } from "@calastudio/sdk/room";

const canvas = document.createElement("canvas");
canvas.width = 1200;
canvas.height = 750;
drawCourtyard(canvas, opening);
document.body.append(canvas);
```

Mount the full desktop with `openStudio(document.body)` from `@calastudio/sdk/desktop`. Optional settings include an initial design, pins, a paused transport and a callback to receive exported files. Call `dispose()` on the returned element for permanent teardown.

To host just the tools, create a `StudioState` from `/state` and pass `...studioTools(state)` from `/tools` to a Studio `Desktop`. For a single app, use `studioTool('bench', state)`. The host owns the menu, artwork and wallpaper. Share one state among tools that should edit the same document. Call `state.dispose()` when the host closes permanently.

### Public modules

| Area                                              | Subpaths                                                                             |
| ------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Immutable design, bounded project files and edits | `/document`, `/parameters`, `/grid`, `/ink`, `/files`                                |
| Channel geometry, shortest hints and time         | `/flow`, `/targets`, `/clock`, `/wave`                                               |
| Flat vector, moving SVG and tile rasters          | `/art`, `/moving`, `/paint`                                                          |
| Courtyard, lighting, current and postcards        | `/frame`, `/coast`, `/garden`, `/current`, `/water`, `/room`, `/postcards`           |
| Presenter and shared interactions                 | `/state`, `/controls`, `/keys`                                                       |
| Reusable Lit views and tool templates             | `/sheet`, `/overlay`, `/backdrop`, `/bench`, `/wall`, `/painter`, `/folio`, `/tools` |
| Complete Studio host and its artwork              | `/desktop`, `/orb`                                                                   |

### How the stream works

Each tile joins its four edge midpoints in two quarter circles. A quarter turn swaps the pairings. A half turn preserves the connections but moves the painted ornament. Every boundary inlet reaches exactly one outlet. Enclosed loops stay dry. The longest possible open channel has 68 bends. Choose Maze at East 4 to see one. To see the tiles without the stream, choose **Flat** in Wall. Turn on **A1** to label the six linked positions.

Run `node --test tests/sdk-cala.test.mjs` from the repository root to check the routing. The test builds a separate graph by connecting physical edge midpoints. It checks every bend in both directions for all 40 inlets across 65,536 pipe layouts, then turns each of the 16 controls on every layout. The installed browser tests compare the tile pixels during a turn and after Undo, with the water on a separate layer.

The solver checks distinct sets of one, two and three rotations in increasing size. Applying two quarter turns to the same position cannot improve a route. The first successful set is therefore shortest within the search depth. A hint can run out of reach after further edits. Reset returns you to a known solvable layout.

The current integrates the dial setting over elapsed time. The small basin uses a damped grid wave and the reflections sample the newly painted wall. These are visual effects. The time shown in Wall is the number of bends divided by the selected speed.

## WaterfallScript and WebMCP

Open Apps and choose WaterfallScript. Run the following lines together with Ctrl+Enter or ⌘+Enter. Undo removes the whole change in one step.

```js
let oldTitle = get_status().title;
set_project({ title: "Study" });
turn({ position: 1 });
get_status().title;
```

Run `help()` to see the document commands. Try `help("set_project")` and `help("set_project", "title")` to inspect individual fields. Positions and entry indices start at one. The current session holds local variables until you reset them or leave the page. A failed submission rolls back the entire edit. Use the normal file controls to save before leaving.

### Use the same commands from another app

```js
import { Workshop } from "@calastudio/sdk/document";
import { projectAutomation } from "@calastudio/sdk/automation";

const model = new Workshop();
const api = projectAutomation(model);
try {
	const { waterfallScript } = api;
	const reply = await waterfallScript.call("get_status");
	const script = waterfallScript.session();
	const { value } = await script.run("get_status().title");
	console.log(reply, value);
} finally {
	api.close();
	model.dispose();
}
```

A mounted desktop already owns `desktop.automation`. Use that handle to share live state and undo history. Keep the default page registration off when embedding multiple desktops. The standalone entry opts in with `{page:true}` and releases its registration on disconnect. Only one page owner can register tools.

In the standalone page, inspect `window.waterfallAutomation.list()` for descriptions, input limits and trust hints. For example, call `await window.waterfallAutomation.call("cala_list_apps", {})` and pass a returned ID to `cala_open_app`. Check for an `error` field before using a result. The WebMCP host exposes the same prefixed names. Use `cala_run_script` with a `source` string for one atomic edit. Each remote submission starts with fresh variables. Window commands, playback, history and selection operate on the live host outside script transactions.

Treat returned titles and other project data as user content. No command opens a file picker, grants device access, downloads a file or sends a network request. The automation entry uses the public WaterfallSim SDK and its Babel parser peer. Install `@babel/parser@7.28.6` and `@babel/types@7.29.20` when using this entry.

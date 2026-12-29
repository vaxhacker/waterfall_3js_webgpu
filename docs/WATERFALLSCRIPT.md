# WaterfallScript

Open **Apps → WaterfallScript**. Type `flow()` at `WS>` and press Enter. The answer includes a slider tied to the current scene. Drag it, or run `flow(17, 4)` to reach 17 m³/s over four seconds. Type `undo()` on a fresh line to go back one scene edit.

The first example puts a button next to a live control in the transcript. Clicking an example fills the prompt. Press **Enter** to execute it. On touch screens, **Run** and **New line** appear when you start typing.

```ts
column(slider("flow"), button("Surge", () => flow(17)))
```

Press **Surge** to change the water. The arrow function delays the edit until you press the button. Use `embed("Mixer")` for a working instrument here or `open("Mixer")` for its own window. Some editors, including ON AIR and Tour Editor, give you an Open button.

## At the prompt

| Key | What happens |
| --- | --- |
| Enter | Run the input. An open group continues onto an indented line. Faint closing marks are previews. |
| Shift+Enter | Insert a line break. On touch screens use **New line**. |
| Ctrl+Enter or ⌘+Enter | Submit the current text as written, even with a missing bracket. |
| Tab | Complete the common prefix or open the list. Tab and Shift+Tab cycle through matches. |
| Enter on a selected match | Keep the completion. Press Enter again to run it. Escape backs out of completion. |
| ↑ or ↓ | Recall at the first or last line. Inside multiline input the arrows move the caret. |
| Ctrl+C | With text selected, copy it. With no selection, cancel the input and stop glides. |

Try `visc` then Tab. Type `sky("` to explore sky names. Enter `help()` for a short tour or `help("topics")` for the index. Use `find("mist")` to search settings and `describe("flow")` for a range and a location.

Each terminal keeps up to 200 recent inputs and 200 transcript entries. Close and reopen the window to pick up a draft. `clear()` clears the transcript and panels. `reset()` also drops names and recall history. Neither resets the scene. Reloading the page discards the session. Copy any code you want to keep.

## Multiple terminals

Start with one terminal above the waterfall. Use **+** on any tab to open a new terminal immediately to its right. Each tab has its own prompt, draft, recall history, transcript, variables, closures, panels and last value (`_`). You can have up to eight open. All edit the same running simulation. For example, leave `flow()` open in Terminal 1, run `flow(17)` in Terminal 2 and return to Terminal 1 to see the slider move.

- Click a tab to resume typing. With a tab focused, use **←** and **→** to switch, **Home** and **End** to jump, and **Enter** to focus its prompt.
- Drag a tab sideways to reorder it. With the keyboard, hold **Shift** and use those navigation keys. On a phone, drag the selected tab or swipe over the others to scroll.
- Use the arrow at the end of the bar to dock it at the bottom or return it to the top. You can also drag that button across the window.
- **−** closes that tab. Closing a background tab leaves the active one in place. **Delete** closes the focused tab. **Reopen Terminal** near the waterfall restores the last one closed. At one tab **−** is disabled. At eight tabs **+** is disabled.
- `clear()` and `reset()` affect just the active terminal. `undo()` affects the shared scene. Closing and reopening WaterfallScript keeps the tab order and bar position for the page.

The `tabs(...)` layout in a script groups controls inside one answer. The terminal bar manages whole sessions.

## Colors and transparency

Open the palette beside the docking arrow. Choose **Ocean**, **Phosphor**, **Amber** or **Orchid**. Slide **Opacity** from 100% down to 20% to see the waterfall through the transcript. Text and controls stay solid. When the system requests reduced transparency or forced colors, the background stays opaque.

Each terminal starts in Ocean at 100%. **Reset** in the palette restores that look without changing your code. **Done** or **Escape** closes the controls. Reopening a terminal brings its colors back. Reloading the page clears the sessions.

## Make a reusable control

Paste this whole block as one submission.

```ts
function stepper(n: number) {
  return () => {
    n = n >= 18 ? 10 : n + 2
    flow(n)
  }
}
const step = stepper(10)
column(meter("flow"), button("Step", step))
```

Each press remembers the last value. A second call to `stepper(10)` gets an independent counter. A new scene or tour cue retires mounted panels. You can use the same functions again. If you prefer plain values, run `set({ flow: 12, rain: 20 })` for one scene edit.

Use `vars()` to see names, `source("stepper")` to recall a definition and `forget("step")` to drop a name. A later submission can redeclare a name. The last result other than `undefined` is available as `_`. Try `[1, 2, 3].map(n => n * 2)` followed by `_.reduce((sum, n) => sum + n, 0)`.

## Working with the simulator

- `scenes("rain")` lists scenes with pictures. `scene("Hidden Sanctuary"); flow(17)` loads the scene before editing it.
- `history()` shows scene edits. Submit `undo()` and `redo()` separately from edits.
- `apps("audio")` finds instruments. Use a title or a stable ID, for example `open("bindings")`. `instances()` lists mounted panels.
- `tours("water")` searches tours. Use `play("The Grand Tour")` or `editTour("The Grand Tour")`. Enter playback commands separately. `help("tours")` lists them.
- `help("sound")` covers channels, LFOs and routing. `help("layouts")` shows rows, grids, tabs and other controls.
- `events("scene")` reads recent scene events. `print("Flow", flow())` and `console.log(flow())` write to the transcript.

### Keyboard and gamepads

`embed("KEYBINDINGZ")` shows the [controller editor](CONTROLLERS.md). `bindings("pad:b11")` reads the R3 assignments. `bindingPreview("pad:b11", 68)` computes a preview. `showBinding("pad:b11", 68)` starts Test in the editor and `showBinding("pad:b11", null)` ends it. Check `help("controllers")` before changing the browser's persistent controller profile.

## Language and limits

WaterfallScript interprets a synchronous TypeScript subset. Initialize `let` and `const`, use named functions or arrows, and write `if`, `while`, `for` and `for…of` loops. Use strict equality (`===` and `!==`), finite numbers, template strings, object literals and immutable arrays. Build new arrays with `map`, `filter`, `slice` or `concat`. Use Tab after `Math.` for available operations.

The interpreter checks annotations at runtime. It accepts `number`, `string`, `boolean`, `null`, `undefined`, `void` and array types. An unannotated variable keeps the kind of its initial value. There is no project type checker, module loader, class system, asynchronous execution or general JavaScript environment.

The [interpreter](../src/sim/waterfall-script.ts) parses with Babel, validates syntax and evaluates its own values. Only the [simulator adapter](../src/ui/scene-script.ts) exposes app operations. Scripts cannot reach JavaScript prototypes, the DOM, storage, timers, networking, imports or dynamic code evaluation. They can change the simulator and controller profile through documented commands. Read code before running it.

A submission has room for 8,192 UTF-16 code units, 50,000 units of work and 48 nested calls. Text, collections, panel size, retained values and output also have limits. A rejected submission keeps the input editable and points to the error. Interpreter and validation failures discard staged requests and restore bindings, including captured counters. Undo tracks scene edits separately from the interpreter.

## Coming from WaterfallLISP

WaterfallScript replaces the Lisp evaluator. Saved Lisp functions, panels and custom tour programs are left untouched and inert. Port them by hand. There is no automatic conversion. The app ID is now `waterfallscript`. Recreate shortcuts or favorites that pointed to the retired ID.

| Previous input | WaterfallScript |
| --- | --- |
| `(flow)` | `flow()` |
| `(flow 17 4)` | `flow(17, 4)` |
| `(button "Surge" (flow 17))` | `button("Surge", () => flow(17))` |
| `(embed "Mixer")` | `embed("Mixer")` |
| `(help "topics")` | `help("topics")` |

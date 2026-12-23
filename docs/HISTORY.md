# History

Undo any change to the scene, in any window. Everything you undo is kept, so you can return to it.

| To | Do this |
| --- | --- |
| Undo | Ctrl/⌘ + Z, or the arrow beside Pause or in the toolbar |
| Redo | Ctrl/⌘ + Shift + Z or Ctrl + Y |
| Open History | Hold Undo, or **Apps → History** |

One drag is one step, however far it goes. Loading a scene, randomizing, opening a file or a link, a morph, a tour and an applied A/B mix are steps too. Undo after loading a scene returns to the one before it, with your edits. Going through scenes with ← and → counts as one step.

## Versions

Undo a few steps and change something else. That starts a new version. The steps you left are still in History, folded into one row at the point where the two part. Click the row to open it.

## The timeline

The session runs from left to right across the top, with a lane for each version. The bright line leads to the step on screen. Larger dots opened a scene. Drag along it to select a step. Pauses take more room than quick steps, up to a limit.

## The spreadsheet

The versions are on the left. On the right every step of the session has its own line, on any version: its number, time, setting, old and new value, how many settings changed, the window, the control, how it was made, the scene and the step it came from. Click a heading to sort. The settings changed by the selected step are below. On a phone the details take the place of the sheet.

## Go back, or morph

Click a step on either side to select it. **Go to** brings back every setting exactly as it was. **Morph to** blends into it from what is on screen, with the same timing as a morph between scenes. A double-click or Enter goes there at once. Redo then follows that version. Neither adds a step to the list. Undo during such a morph returns to where it started.

## What a step tells you

Each setting has two buttons. The arrow opens it where it lives and highlights the control. The streams show it in [Explorer](PARAMETERS.md#explorer).

Selecting a step leaves the scene alone. Times are to the second. A drag also says how long it took. Search finds steps by setting, scene or window.

## Good to know

- In an A/B mix each side has its own undo. **Cancel** returns to the step before the mix.
- Undo works while a tour or morph is running. It ends there and returns to the scene before it.
- The camera, open windows, image quality and output size are not part of the history.
- A text field keeps its own undo while you type in it.
- History holds 1,000 steps. After that the oldest ones are joined together. It starts again when you reload the page.

## In the code

| File | Purpose |
| --- | --- |
| [Edit history](../src/sim/edit-history.ts) | The steps and the versions. Each step keeps only the settings it changed |
| [Controller](../src/ui/edit-history-controller.ts) | Compares the scene after each update, records steps and moves between them |
| [Gesture watch](../src/ui/gesture-watch.ts) | Makes one drag one step, and notes where it was made |
| [Step words](../src/ui/step-words.ts) | Names a step |
| [Window](../src/ui/history-browser.ts), [timeline](../src/ui/step-timeline.ts) and [its layout](../src/ui/timeline-layout.ts), [list](../src/ui/step-list.ts), [sheet](../src/ui/step-sheet.ts), [rows](../src/ui/history-rows.ts), [sheet rows](../src/ui/sheet-rows.ts), [details](../src/ui/step-details.ts) | The app |

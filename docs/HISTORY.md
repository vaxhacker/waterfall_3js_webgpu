# History

Undo any change to the scene, in any window. Everything you undo is kept, so you can return to it.

| To | Do this |
| --- | --- |
| Undo | Ctrl/⌘ + Z, or the arrow beside Pause |
| Redo | Ctrl/⌘ + Shift + Z or Ctrl + Y |
| Open History | Hold Undo, or **Apps → History** |

One drag is one step, however far it goes. Loading a scene, randomizing, opening a file or a link, a morph, a tour and an applied A/B mix are steps too. Undo after loading a scene returns to the one before it, with your edits. Going through scenes with ← and → counts as one step.

## Versions

Undo a few steps and change something else. That starts a new version. The steps you left are still in History, folded into one row at the point where the two part. Click the row to open it.

Click any step to go to it. Redo then follows that version. Going to a step adds nothing to the list.

## What a step tells you

Select a step with the arrow keys to read about it without going there. You see the time, the window and control it was made with, how long a drag took, the scene, the step it was made from, and each setting before and after. Search finds steps by setting, scene or window.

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
| [Window](../src/ui/history-browser.ts), [list](../src/ui/step-list.ts), [rows](../src/ui/history-rows.ts), [details](../src/ui/step-details.ts) | The app |

# History

Undo any change to the scene, in any window. Everything you undo is kept, so you can return to it.

| To | Do this |
| --- | --- |
| Undo | Ctrl/⌘ + Z, or the arrow beside Pause or in the toolbar |
| Redo | Ctrl/⌘ + Shift + Z or Ctrl + Y |
| Open History | Hold Undo, or **Apps → History** |

One drag is one step, however far it goes. Loading a scene, randomizing, opening a file or a link, a morph, a tour and an applied A/B mix are steps too. Undo after loading a scene returns to the one before it, with your edits. Going through scenes with ← and → counts as one step.

## Versions

Undo a few steps and change something else. That starts a new version. The steps you left stay in History. The timeline shows them on a lane of their own, and in the sheet their dots are gray.

## The timeline

The session runs from left to right across the top, with a lane for each version. The bright line leads to the step on screen. Larger dots opened a scene. Drag along it to select a step. Pauses take more room than quick steps, up to a limit.

## The spreadsheet

Below the timeline every step of the session has its own line, on any version: its number, time, setting, old and new value, how many settings changed, the window, the control, how it was made, the scene and the step it came from. Click a heading to sort. The settings changed by the selected step are below. A hollow dot is a step you have undone. On a phone the sheet keeps the main columns and the details have the rest.

## Go back, or morph

Click a step to select it. **Go to** brings back every setting exactly as it was. **Morph to** blends into it from what is on screen, with the same timing as a morph between scenes. A double-click or Enter goes there at once. Redo then follows that version. Neither adds a step to the list. Undo during such a morph returns to where it started.

## Earlier sessions

The list in the lower right corner has the sessions before this one, the newest first: when, which scenes and how many steps. On a phone it is at the bottom. It appears with the first earlier session.

Click a session to see its timeline and steps. **Go to** and **Morph to** work as they do in this session. The scene opens as a new step, so Undo returns to what you had, and the earlier session stays as it was. **This session** at the top leads back.

If you open `offline.html` directly, the browser can start a new session on reload. If that happens, open **Apps → History** in the same browser, choose the earlier session and a step, then click **Go to**. This works as long as the browser kept the saved session.

A session that is open in another tab says so. **Clear** forgets the session you are looking at, unless another tab has it open.

## What a step tells you

Each setting has two buttons. The arrow opens it where it lives and highlights the control. The streams show it in [Explorer](PARAMETERS.md#explorer).

Selecting a step leaves the scene alone. Times are to the second. A drag also says how long it took. Search finds steps by setting, scene or window.

## Good to know

- In an A/B mix each side has its own undo. **Cancel** returns to the step before the mix.
- Undo works while a tour or morph is running. It ends there and returns to the scene before it. If you changed that scene during the tour, it takes your last change back.
- The camera, open windows, image quality and output size are not part of the history.
- A text field keeps its own undo while you type in it.
- History stays when you reload the page. You return to the scene, the step and the versions you had. Water and objects start fresh, and an open A/B mix goes on as the side you were editing.
- Each tab has a session of its own, kept in this browser. A new tab starts with an empty one. **Clear** forgets every step and leaves the scene alone.
- Closed sessions stay until all of them together take 50 MB, which is some hundred. Then the oldest go. A browser that is set to forget sites forgets them too.
- A scene that a later version of the app no longer has is left out of an earlier session, with the edits made in it.
- It holds 10,000 steps. After that the oldest ones are joined together.

## In the code

| File | Purpose |
| --- | --- |
| [Edit history](../packages/waterfall-core/src/sim/edit-history.ts) | The steps and the versions. Each step keeps only the settings it changed |
| [Store](../packages/waterfall-core/src/ui/history-store.ts) | Keeps each step in the browser as it is made, and the sessions of closed tabs |
| [Controller](../packages/waterfall-core/src/ui/edit-history-controller.ts) | Compares the scene after each update, records steps and moves between them |
| [Gesture watch](../packages/waterfall-core/src/ui/gesture-watch.ts) | Makes one drag one step, and notes where it was made |
| [Step words](../packages/waterfall-core/src/ui/step-words.ts) | Names a step |
| [Window](../packages/waterfall-core/src/ui/history-browser.ts), [timeline](../packages/waterfall-core/src/ui/step-timeline.ts) and [its layout](../packages/waterfall-core/src/ui/timeline-layout.ts), [sheet](../packages/waterfall-core/src/ui/step-sheet.ts), [its rows](../packages/waterfall-core/src/ui/sheet-rows.ts), [details](../packages/waterfall-core/src/ui/step-details.ts), [sessions](../packages/waterfall-core/src/ui/session-list.ts) | The app |

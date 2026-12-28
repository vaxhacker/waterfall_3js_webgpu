# Finding and playing controls in WaterfallSim

## Explorer

Press **N** or **Y** to open or close Explorer. It is one tree. **This scene**, **Changed**, **Favorites**, **Tags**, **Recent**, **My folders** and **Scene folders** come first, then a folder for every part of the scene, and each opens down to single settings. A setting shows its value, a dot if you changed it, a pin if it is a favorite, and a mark if an LFO or the sidechain moves it. A folder shows how many settings inside it changed.

Choose a folder to see its controls beside the tree, grouped by the folders inside it. Choose a setting to go straight to its control. The arrow, or a double click, only opens a branch. **Expand all below** opens every folder under the one you chose, and **Collapse all** closes the tree. The path above the controls leads back up.

In the built-in setting folders, a wide window also shows details of the setting in use. Drag the lines between the columns to resize them, or double-click one for its usual width. In a narrower window, press a setting’s name to open its details below. On a phone it always is one column.

Explorer opens where you left it, with the same folder, open branches and column widths. This browser keeps them apart from your scenes. With the keyboard, use the arrow keys, Home, End, Enter, or type a name.

**Open in …** takes you to a setting in its own window. It brings the window to the front, opens the right section, puts the keyboard on the control and rings it for a few seconds. The button is in the details, and as a small ↗ on the selected setting, on its row in the tree and beside its control. On a built-in setting row, the default shortcut is Shift + Enter. Change **Jump to control** under **KEYBINDINGZZZZZ → Keyboard → Explorer shortcuts**. A setting without an app opens here. If something else hides a control right now, the jump rings the switch or list that brings it back and says what to do. It never changes the scene.

**Search** covers every setting. The tree shows how many matches each folder has. Choose a folder to see only its matches, and **All results** to see the rest again.

**My folders** saves shortcuts in this browser. **Scene folders** saves them with the scene in files, original PNGs and full scene links. Clear **Include scene folders** in Share to omit them from the outgoing scene. Personal folders, keyboard assignments, window positions and Recent stay on this device.

In either branch and in **Recent**, choose a folder to edit its settings. On a phone, expand the folder. The same setting uses the same control in Explorer and in a panel. Drag **Flow rate** or click its value to type an exact number. **Terrain seed** takes a number directly. Choose named options from a dropdown and use switches for on and off. Layouts and sequences show a summary and open for editing in their own designers.

By default, Enter applies a number, Escape cancels it and Tab applies it and moves on. You can reassign the apply and cancel keys in **KEYBINDINGZZZZZ**.

Choose either branch and **New folder**, type a name and press Enter. Escape cancels. Use **Add settings** or drag settings from the tree. Each shortcut edits the same live setting wherever you open it. Deleting a shortcut leaves the value in place. Right-click for more actions or press the three dots in the folder. You can rename shortcuts, edit a description, choose the first folder to open in a scene, keep a copy on this device or copy a personal folder into a scene. **My folders** also imports and exports a JSON file.

Use Ctrl-click or Shift-click to select siblings. Drag onto a folder to move within the same branch, or across branches to copy. Drop on a shortcut to insert before it. The top edge of a sibling folder reorders it. Copy, Cut and Paste use Explorer’s own clipboard. Undo reverses a folder edit. On a Mac use Command for Ctrl. Under **KEYBINDINGZZZZZ → Keyboard → Explorer shortcuts**, press an assignment and type its new key. Browser shortcuts can take priority. All folder actions are also available without the keyboard.

Choose **Panel** to replace Explorer with a compact window of live controls, or right-click and choose **Open in new window** to keep Explorer open. Drag the title, resize from the corner, switch between horizontal and vertical, or use **Back to Explorer**. The two opening commands start unassigned in KEYBINDINGZZZZZ. A custom panel follows changes to its folder. Scene panels close when the scene changes. Recent, Favorites and individual tags use the list from when you opened the panel.

**Recent** remembers the last 20 distinct controls you adjusted on this device across scenes. Choose 10, 20, 50 or 100. Right-click a row and choose **Remove from Recent**, or use **Clear** for the whole list. Its order holds while you edit there. A tour or automation playing does not fill the list.

**Favorites** holds the settings you pin in any window. Select a setting to add tags with the button beside it. Everything else about tags is in the **Tags** folder: filter by any combination of them, or choose **Rename or delete**. A tag under a setting leads to its folder. The browser stores tags by setting key, so they follow a setting when it moves. Removing the last use of a tag also clears that filter. Arrow keys stay inside Explorer while its controls have focus.

**Macros** lists only the sliders connected to settings in this scene. Press **K** to edit the connections in Scene macros. An empty slot keeps its name and shows **Assign slider…**. Choose a setting to restore the fader and its saved pins and tags.

Search groups controls for a missing mixer effect under one **not in use** link per channel and effect. Follow it to preview the effect in Mixer. Choose the effect in **Add effect** to put it in the chain. Its sliders then appear in search. Removing it preserves its settings and pins for later.

**Changed** compares edits with the loaded scene. Use **Reset** beside a setting or **Reset all** for the whole scene, including macro assignments, macro presets and effect order. In A/B mix, each side keeps its own comparison point. If the page reloads during a mix, each side uses its own preset as the reference. Canceling a restored mix uses the original scene’s preset.

`node tests/explorer.mjs` checks the tree, columns, settings access, tags, filters, search, pins and resets in Chrome. The window suite also checks keyboard navigation and session restore through the app.

## Why “Audio input & sidechain”

“Audio visualizer” describes a result you can get from the six music scenes. The same panel also responds to a microphone, a file, the generated mix or water moving in silence. A sidechain uses that signal to move connected sliders. Mixer controls what you hear.

The Input folder and search offer **Open audio input & sidechain**. Searching for `audio visualizer`, `mic` or `tab audio` leads there. Opening it never starts capture. The tab picker explains **Share tab audio**, and the mic control warns that playback will stop. The hints distinguish input EQ from output EQ, explain which sources bypass compression and say what a preset keeps. A channel silenced by a solo elsewhere now says **Silent** and explains how to hear it again.

Keep recognizable studio terms where the hint can teach the action. For **Gate hysteresis**, the hint reads “Let the input dip this far below the trigger before closing the gate. Raise it to avoid repeated triggers.” Test **Gate closing margin**, **Trigger blend** for **ADSR mix**, and **Water sensors** for **Water pickup** before any broader rename. Preserve the existing terms in search if those names change.

## What fits

These measurements are of the 292 px Simulation panel, which Explorer has replaced. They and the two proposals below are the reasons for its tree. They use isolated Lit controls in Chromium at 1440 × 800, with a 618 px panel, default text, closed sections and no active audio source. Counts include fully visible items. Scroll distances bring the entire target into view from the top. They exclude adjusting the value.

| Panel width | Body height | World groups of 44 | Eight pins in one column | Scroll to Sky & sunlight | Scroll to Input trim |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 292 px | 448 px | 6 | 5 | 1,855 px | 1,020 px |
| 360 px | 448 px | 6 | 5 | 1,855 px | 964 px |
| 392 px | 477 px | 7 | 5 | 1,826 px | 840 px |
| 448 or 528 px | 477 px | 7 | 5 | 1,826 px | 821 px |

At 370 px the tabs fit on one row. The extra width helps Sound by reducing line wraps. At 1280 × 720 the compact panel shows five World groups and four pins. At 320 × 568 it shows one group and two pins.

### Proposal A · Browse World one level at a time

![The 292 px panel moves from six World categories through eight Lighting groups to the four Sky and sunlight controls.](parameters-world.png)

Today, opening **Sky & sunlight** takes two choices and 1,855 px of scrolling. **World → Lighting → Sky & sunlight** takes three choices and no scrolling in the mockup. Six categories cover all 44 groups. Keep **All 44 groups**, the standalone World controls and direct search for known names. Back should restore focus and scroll position. Test whether people look under Sky & weather for the sun.

### Proposal B · Keep eight pins in reach

![The same eight pinned controls in a compact list and a two-column Favorites view. The wider view fits all eight.](parameters-favorites.png)

The one-column list is 661 px tall in a 448 px body. Two columns at 528 px reduce slider travel from 258 to 237 px and keep input trim and master volume visible together. Make this opt-in, retain pin order across each row and return to one column on narrow screens. Keep exact value entry, routing and keyboard focus on each control.

## Other options

These are estimates. The mockups measure layout. No participant timings were collected.

| Option | What it buys and costs |
| --- | --- |
| Persistent tree | A 132 px tree leaves about 126 px of slider width. At 42 px per row it shows at most 10 of 44 groups. Prefer the category view. |
| Split Sound into inputs and playback | Keep Mixer separate. Bringing File and Mix beside the four visible sources saves one choice for a file, from three to two, at roughly one extra 39 px row. Test before moving live controls. |
| Floating windows (MDI) | A 1,120 px Mixer and 292 px panel leave 28 px at 1440 and overlap by 132 px at 1280 before margins. Avoid additional windows by default. |
| Graph paper for routing | Four LFOs and one sidechain across 1,846 destinations yield 9,230 cells. An optional view for eight assignable pins needs just 40. Keep amount and range editing nearby. |
| Spreadsheet | A 34 px header and 34 px rows show 12 values at once, about 171 pages for the full catalog. Useful for comparing exact values. Live adjustments still need sliders. |

## Where the main controls live

The Mixer owns source levels, panning, reverb sends, EQ, instruments and tempo. Input handles what comes in and how it moves the scene. Search for **Bells mid gain** to open the right channel and focus the band, or **Audio tempo** to open the shared clock. On narrow screens, fold it with the minus button or press **L** to close it.

| Area | Place to edit |
| --- | --- |
| Focal length, field of view, sensor, aperture and focus | Apps → LENS |
| Close focusing and stacking | Apps → LENS → Macro lens |
| Camera path, roll and speed | Apps → GR1PH4ND |
| Leaf fall, curl, size, swirl and autumn color | Motion → Leaf shower |
| Light through leaves | Render → Translucency & glow |

Quick controls and contextual links can point to the same setting. For example, changing the sun in Lens flare also updates Sky & sunlight. Search shows the location of the control. The [browser test](../tests/studio-windows.mjs) checks which window gets focus, folding and how a search opens a specific band.

## Coverage and approval

The 1.2.1 candidate subsequently covered 20,547 hint cases, 2,014 numeric controls and 1,879 assignable destinations. No empty, label-only or generic-only hints were reported. This checks availability and wording patterns. It cannot tell whether a musician new to the interface understands the term.

The study snapshot covered 2,045 settings across 1,981 sliders, 37 choices and 27 switches. Search distinguishes 24 repeated names such as **Channel width** in the river and lightning groups. It indexes 72 additional locations for 60 shared controls, including **Sun azimuth** in World, Fluid and Render. Every tested full path plus label ranks first.

| Issue | Before | After |
| --- | ---: | ---: |
| Missing section paths | 19 | 0 |
| Sliders missing a keyboard tooltip heading | 1,981 | 0 |
| Suppressed Tab audio hint | 1 | 0 |
| Hints repeating only a label | 112 | 0 |
| Generic show, hide or select prompts | 434 | 0 |
| Generic preset prompts | 280 | 0 |

The browser traversal compared 20,293 then 20,186 distinct combinations of component, field, element and hint. Counts change as repeated wording is consolidated. These automated checks catch known templates. They cannot judge whether a musician understands a term. Pointer and keyboard checks include large text at 568 × 320.

Run `node tests/parameters.test.mjs` and `npm run play -- --test --background --interface` to repeat the checks. Add `--write-paths` after moving controls.

**Approval requested before changing layouts or terminology.** First ask newcomers to find sunlight and connect a playing tab without opening the microphone. Ask live performers to adjust eight pins and recover a channel silenced by a solo. Compare time, wrong turns, scrolling and unintended changes against the compact panel. Repeat by keyboard and on a phone.

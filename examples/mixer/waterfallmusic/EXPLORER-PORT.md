# WaterfallMusic Explorer port checklist

The initial baseline is WaterfallSim and WaterfallMusic at f8fcb4e25. The first integration used 4492373fa. The illustrated review targets 2d26e2bf3 from release PR 977. Compare docs/PARAMETERS.md, src/ui/settings-explorer.ts, src/ui/explorer-folders.ts, src/controls/explorer-keys.ts and tests/explorer*.mjs. Check a box only with working Music behavior and evidence. Open boxes are unfinished or require separate verification.

## Parity review

Use the behavior in WaterfallSim as the reference. A visible button alone does not pass a row. Check what it opens, which setting it edits, and what survives closing the window.

| Source behavior and evidence                                                                   | What to keep or fix in Music                                                                                                                                                                                                                                                                      |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/ui/settings-explorer.ts` · `arrange`, `panes`, `body`                                     | Keep the folder visible when choosing a single control. Bring the current row into view. At 760 px use three columns, at 480 px use two. A narrow phone has one scrolling tree with the control under its row. Search replaces the tree on a phone.                                               |
| `src/ui/settings-explorer.ts` · `navigationOnly`, `listing`                                    | My folders, Song folders and Recent have their own editable shortcut list. Put folder names on the left and shortcuts in the list. Avoid duplicating shortcuts on both sides or adding an empty third pane.                                                                                       |
| `src/ui/explorer-folders.ts` · `startDrag`, `drop`, `pasteAt` and `tests/explorer-folders.mjs` | Drag a setting from the tree or its control handle. Move siblings in one library, copy between libraries. Drop on a shortcut to insert before it, or on the top 30% of a sibling folder to reorder. Keep slider drags independent. Preserve the platform modifier keys, clipboard, menu and Undo. |
| `src/ui/folder-windows.ts` and `tests/explorer-shell.mjs`                                      | Reopening the same folder raises its one panel. A different folder can open beside it. Drag the title, resize from the corner, switch orientation and return to the same folder. Persist this layout per folder, follow renames and close on deletion.                                            |
| `src/ui/settings-explorer.ts` · `results`, `spread`, `visit`                                   | Begin with all matching controls, let a folder narrow the list and restore the prior selection on clear. Collapse hidden descendants too. Return keyboard focus after a breadcrumb or cancelled Go to.                                                                                            |
| `docs/PARAMETERS.md` and `tests/explorer-rows.mjs`                                             | The owner arrow and Shift+Enter must focus the actual editable parameter. Selecting an address must never change the song. Avoid decorative jumps, placeholder meters and duplicate arrows.                                                                                                       |

### Music decisions

- Keep the requested Go to field and Ctrl+G for readable paths and copied addresses. Sim’s owner jump remains a separate action. In narrow layouts the Details button opens a separate inspector under the controls. It avoids taking over a device’s own label click. Music also keeps its pre-existing Enter and double-click behavior for devices and tracks, covered by `tests/sdk-music-explorer.test.mjs`.
- Keep the existing N shortcut, allow Y to play a note and leave custom mappings alone.
- Use song controls, actual routing, the current pattern and live values supplied by Music. Keep compound editors on the device and preserve their data. Keep Sim-only world controls and publishing features out of Music.
- Keep the existing transport. Do not add audio start, duplicate faders, duplicate export controls, or automatic insert installation to navigation.

### Visual comparison with WaterfallSim

- Open on **This song** with settings grouped by owner. Selecting a row fills the inspector. The full address belongs in **Go to**.
- Keep the search field inside the window margin, put the tree commands together and use Studio’s setting rows for labeled ranges and switches.
- Show the grip when the row is active. Dragging a grip files the shortcut. Dragging the slider changes the value.
- Check a narrow window with Details open and closed. Keep the selected row above the resize corner and the transport outside the window.

## Launch, three panes and Go to

- [x] Open next to History, from Apps and through the controller command with MIDI Mixer closed. Keep Music’s default N shortcut, leave Y available for notes and preserve saved layouts.
- [x] Show This song, Changed, Favorites, Tags, Recent edits, My folders and Song folders before the signal path.
- [x] Give the tree, live controls and details independent desktop panes. Resize both dividers with arrow keys. Persist widths, folds and the selected row after reopening.
- [x] Switch at 760 and 480 px, browse inline on phones and put search in the same space. Keep the current control’s siblings in the middle pane on desktop.
- [x] Open Details on demand in a narrow window and return focus on close. Check that closing the phone folder picker brings the new slider into view.
- [x] Measure each pane in Chrome. Drag both handles, reset by double click, check clipping, the bottom transport and volume at desktop and touch widths.
- [x] Use Ctrl+G or Go to for a copied address or readable path. Select the row, expand ancestors and transfer keyboard focus. Leave an invalid path editable and preserve the previous selection.
- [x] Check short paths, unique keys and ambiguous names, including two tracks with the same setting.
- [x] Keep arrow navigation, Home, End, type-ahead, branch folding, expand below, collapse all, activation and breadcrumb navigation. Keep search expansion separate.
- [x] Check scoped searches and returning to All results.
- [x] Show grouped editors inside a built-in branch and follow its subheading to the folder.
- [x] Open the selected control’s actual owner with a single arrow or the jump command. Target the right channel, device copy, bank, pad, step or modulation destination. Focus and ring the control. Preserve saved settings, hidden modes and playback state.
- [x] Group uninstalled Studio inserts into one preview per effect per compatible strip. Check the correct picker, unchanged song and the transition to editable settings after adding the effect.
- [ ] Inspect every inactive owner and verify its explanation. Automated coverage samples hidden modes, muted inputs and bypassed devices.

## Editing and signal path

- [x] List MIDI and audio tracks, returns, Main, devices and copies in signal order. Resolve by address and instance. Ignore late edits after a move, deletion, pattern change or replacement.
- [x] Edit authored values with units, toggles, choices, ranges and typed numbers. Reject invalid values, preserve linked controls and support remapped Apply and Cancel keys.
- [x] Cover the WF-33, generators, MIDI effects, active patterns, One Wave, DRUMWELT, RIFFLE steps, Avenue, EQ+, Constellation and independent copies.
- [x] Cover routing, taps, sends, return modes, fixed processors and both PX lanes. Reject feedback and invalid ranges.
- [x] Map LFO A–D, Sens0R and Octopus, including multiple sources, amount, limits, bypass, disconnect and save/reopen. Follow sources and destinations in both directions.
- [x] Inspect the owner path, related settings, authored and loaded values, defaults, available live readings and controller bindings. Keep holds and playback separate from authored values.
- [x] Show current values and favorite, mapping and change indicators. Count changed descendants. Compare edits from outside Explorer with the loaded song, including wiring and structural changes.
- [x] Restore one control or confirm a whole-song restore. Check Undo and Redo with changed track layout and routing.
- [x] Check that Swap back restores the right comparison point for both songs.
- [x] Sweep every picker entry with a range control through the real event handlers. Check generator patches, linked controls, packed RIFFLE patterns and sample markers after each burst.
- [x] Keep compound data in its device editor. Test that Lockstep cards, Forklight stored pattern words and Ricochet paths and snapshots stay out of scalar sliders.
- [ ] Verify all editor-only content and live readings. RIFFLE rule overlays still use their device editor. Routed Constellation patches lack a public live reading.

## Search, collections and panels

- [x] Search names, addresses, owner paths, options, aliases and tags. Keep context and counts, handle accents, show empty results and preserve selection when another track gains a match.
- [x] Pin and unpin by address. Share Music favorites with Studio instrument windows. Add tags, follow chips, combine filters, merge, rename and delete across the library.
- [x] Record direct edits from Explorer, panels and Studio fields. Preserve Recent order during editing. Support 10, 20, 50 or 100 entries, removal and clear. Exclude preset loads, automation and Undo.
- [x] Migrate flat bookmarks. Keep personal folders local. Persist song folders, descriptions, aliases and starting folder through save and reopen.
- [x] Create, nest, rename, reorder, move, copy, delete, undo, import and export folders. Reject cycles and preserve unreadable or unavailable references.
- [x] Add controls, select siblings with modifiers, drag to reorder, paste between libraries and operate the context menu. Rebind commands through the keyboard editor.
- [x] Edit collection shortcuts live, replace Explorer with a compact panel, flip orientation and go back to the same folder.
- [x] Open several panels beside Explorer. Follow custom folder changes, freeze Favorites membership on opening and close song panels on song change.
- [x] Check frozen tag and Recent membership after editing them in a separate window.
- [x] Use a pointer in Chrome to drag a control into a personal folder and reorder its shortcuts. Check mobile folder creation and the Add settings picker with touch emulation.
- [x] Open a compact panel, drag its title, resize its corner, change its orientation and verify its position and size on reopening. Test duplicate open, rename and deletion.
- [ ] Test touch-only organization and storage conflicts on physical devices. Mounted tests cover damaged personal storage and conflicting writes.

## Evidence and release checks

Mounted tests use tests/sdk-music-explorer.test.mjs and the adjacent coverage, details, folders, jumps, search, values and workspace suites. Run them with Node 24 from the repository root. The browser test uses the local Music app, a muted Chrome and no external services.

```sh
node --test --test-concurrency=1 tests/sdk-music-explorer*.test.mjs
npm run test:music-explorer -- .cache/explorer-pictures
npm run test:music-sliders
node build/sdk-check.mjs
```

- [x] Pass the combined mounted desktop tests after integration.
- [x] Check syntax, bindings and strict TypeScript diagnostics on the initial port’s 51 changed TypeScript files.
- [x] Check formatting and lint. Audit SDK imports and verify the package manifests expose the Music modules and Studio’s existing instrument jump API.
- [x] Compare before and after in a browser. Verify song equality after browsing, live controls, visible focus and owner jumps.
- [ ] Complete project-wide TypeScript, release integration, full packaging and cross-browser testing on the release candidate.

### Release integration

The release version follows the current instrument catalog, shares the focus and highlight step with WaterfallSim and observes bookmark changes across browser tabs. DRUMWELT checks for an active warp gesture before switching pads. The jump test checks the actual Cutoff field, pad 7, the Filter tab and an unchanged song.

### Initial integration results

The following counts predate the release catalog changes. Repeat the slider sweep with the shipping catalog before using these counts for release sign-off.

TypeScript 7.1.2 returned zero diagnostics on all 51 changed source files. The isolated check used the repository’s strict options and local package exports. Its 68 path rules were checked against all 3,107 original alias targets. The full project check and the separate program-wide diagnostics timed out. Neither counts as a pass.

The combined run passed 77 mounted tests, including the follow-up checks for folder and panel gestures. The integrated SDK audit checked 17,780 imports in 3,387 files with zero violations. The full slider sweep passed for 250 catalog entries. Of those, 249 have range inputs. The test dispatched 68,559 events to 22,857 distinct sliders, including 240 additional sample markers.

Chrome ran against the original desktop and phone layouts and the integrated Music app. At 1440 × 960 and 790 × 850, Explorer opened with three adjacent panes. Both divider drags moved 24 pixels and double-click restored the original widths. At 690 × 850 the settings had a second column beside the tree. At 360 × 800 and 320 × 650, emulated touch input used a single tree with controls inline. All five sizes checked the dock, toolbar, overflow, Go to, sidechain search, slider editing and the LFO owner jump. Browsing and the owner jump left the serialized song unchanged.

In the desktop run, dragging Pan by its handle created a shortcut. Reordering it with Volume changed the shortcut order. Opening the folder in a separate window left Explorer open. The title and corner moved and resized the panel. After switching to horizontal, both sliders fit in the resized panel without scrolling. Reopening through Panel restored the orientation and returned the same position and size within three pixels. The phone run created a personal folder and added Pan with the touch picker. At 690, 360 and 320 pixels, Details opened under the controls and returned focus to its button when closed.

## Product boundaries

Music uses songs and Swap back in place of scenes and A/B scene mixing. Terrain, renderer controls, world objects, tours, scene macros, PNG sharing and scene links have no Music owner. The song file carries the shared folders. Personal data stays on the device. CREED.md keeps one transport, volume and WAV export on the bottom toolbar. Session-only Tape To is outside the song. Do not count an untested Music feature as covered by a Sim test.

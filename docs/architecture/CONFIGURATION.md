# Configuration ownership

Scene and Global are the two roots. A tour is an editable document that can reference multiple scenes. The same application can have a global workspace, an open tour, and two independent edits of one scene in A/B at the same time.

| Question | Scene | Global | Tour |
| --- | --- | --- | --- |
| Who owns the value? | A visit or deck | The shell in this browser | The tour being edited |
| What is in a preset? | A named starting scene and its options | Bar positions and orb attachment or corner | Cues, transitions, timing and other show settings |
| What does an edit change? | Written settings on the chosen visit | A workspace preference | The tour document or a specific cue |
| What moves during playback? | Eligible controls can have separate live readings | The user can still move the controls | The player advances, keeping the document intact |
| What can a link change? | The scene it opens | No workspace settings | The tour it opens, including its scenes |

A catalog and an open document have different lifetimes. [ConfigHive](../../src/config-hive.ts) gives a catalog its scope, entries, name lookup and reader. It has no UI, browser storage or simulation imports. The entry type can differ from the value the reader returns. A scene card is a recipe, a saved scene has full settings, and a toolbar layout omits every automatic position.

Keep the context for applying a preset in its owner. The shell can construct separate workspaces with different storage ports or keys. A and B use the same factory catalog with different visit tokens. The existing scene readers still assume WaterfallSim's field order, migrations and factory values. Swapping in an unrelated scene schema would require separate readers and caches for it.

## Follow one change

**Moving a bar.** [DockBar](../../src/ui/dock-bar.ts) previews the gesture on the mounted element and commits the normalized position once on release. A cancelled gesture returns to the existing position. [ControlLayout](../../src/ui/control-layout.ts) fits automatic and floating bars, then rails, so one toolbar can vacate space for another. Screen size and collision avoidance affect where the bar is drawn. A resize does not rewrite the desired position.

**Recalling a layout.** The [Lit layout picker](../../src/ui/toolbar-layouts.ts) renders small SVGs from the same data for factory and personal options. [FacePicker](../../src/ui/face-picker.ts) handles browsing, touch, keyboard and cancellation. Choosing a layout replaces the position record once. Undo keeps a prior position snapshot in the workspace, even if the panel closes. App pins, button order, hidden commands, dock visibility and the eight Start here shortcuts survive recall and undo. Reset all toolbars also clears custom order and hidden commands. The Apps popup has its own position. Ordinary app windows use [WindowMotion](../../src/ui/window-motion.ts) and [WindowSize](../../src/ui/window-size.ts).

**Editing appearance.** [UI Settings](../../src/ui/interface-studio.ts) edits the [appearance fields](../../src/sim/appearance.ts) of the scene. Choosing a theme can set several values. The authored palette can match the preset while a live LFO is still changing the preview. [ControlScene](../../src/ui/control-scene.ts) associates controls with their visit. [LoadedScenes](../../src/ui/loaded-scenes.ts) keeps a baseline per owner. Replacing a settings object during undo need not start another visit.

**Playing a cue.** [Tour](../../src/sim/tours.ts) stores a scene reference and optional overrides, shot, hold and transition per cue. The document also owns its intro, fades and follow action. The player resolves each cue through the scene catalog. A saved capture can include the theme and routes. The separate shell snapshot holds the current playback position. [Tour storage](../../src/ui/tours.ts) also remembers follow preferences for factory tours. Keep the distinction between a saved show, local playback preferences and the live playhead.

## Boundaries worth testing

1. **No global edits through scene events.** The shell's tune handler participates in linked edits, automation, history and tour behavior. A global change must never send a scene patch. A numeric position does not belong in the scene dial registry. Check membership in controls before [assignable](../../src/sim/destinations.ts), which assumes a valid Parameter. File readers and WebMCP already make both checks. Leave global keys out of A–D, macro, Octopus, sidechain and script targets.
2. **Preserve the file contracts.** [Scene configuration](../../src/sim/config.ts) validates an entire file and handles previous titles and settings. URLs and A/B snapshots store differences against their named presets. Compact tour entries with overrides use format 2 and shots. Use tourEntry and readTourEntry for that format. A raw compactTour result is an intermediate representation. The display settings and master level have [personal handling](../../src/sim/listener-controls.ts) and still participate in older files. Moving them requires separate compatibility tests.
3. **Keep live frames small.** [Frames](../../src/sim/frames.ts) inherit unchanged values and use one cached ordered list of scene fields when materialized. A key outside the schema can survive a direct edit and a preset diff, disappear on copy, and fail tour validation. Registering a second ordered list in that module would affect every deck. Keep the workspace out of the simulation and renderer.
4. **Keep the view replaceable.** A Lit view receives the current data and reports user intent. Closing a view should drop its listeners, never the document. An embedded preview has no workspace writer. Reuse the SDK's parameter, history and Lit control primitives where they fit. The [scene controls](../../src/ui/fields.ts) already include scene routing. For local settings follow the ownership split in [Explorer folders](../../src/ui/explorer-folders.ts). A personal shortcut can still point to a scene value.
5. **Separate writes from storage success.** [ToolbarConfig](../../src/ui/toolbar-config.ts) reads previous position, orb, layout, pin, button and visibility records without deleting them. A versioned workspace uses stable bar IDs and one storage write per layout recall. A failed write leaves the old complete record available. Unreadable data is left intact. The panel reports visit-only edits and detects a changed record before a subsequent write.

## Remaining edges

Two tabs can still race between reading and writing a localStorage record. Strict multi-writer support would require a transactional store. Start here retains its existing shared eight-slot store and storage listener. A transfer between that store and a toolbar cannot be committed as one browser operation. Built-in command identities still rely on template order. Before changing that order, migrate the legacy indices to permanent command IDs. App pins already use application IDs.

The [workspace tests](../../tests/toolbar-config.test.mjs) exercise independent namespaces, legacy reads, failed writes, stale data and structural validation. The [browser tests](../../tests/magnetic-docks.mjs) cover the mounted controls. Run the scene, tour and preset-neutrality tests when changing a reader or a catalog.

# Configuration ownership

Scene and Global are the two roots. A tour is an editable document that can reference multiple scenes. The same application can have a global workspace, an open tour, and two independent edits of one scene in A/B at the same time.

| Question | Scene | Global | Tour |
| --- | --- | --- | --- |
| Who owns the value? | A visit or deck | The shell in this browser | The tour being edited |
| What is in a preset? | A named starting scene and its options | Bar positions and orb attachment or corner | Cues, transitions, timing and other show settings |
| What does an edit change? | Written settings on the chosen visit | A workspace preference | The tour document or a specific cue |
| What moves during playback? | Eligible controls can have separate live readings | The user can still move the controls | The player advances, keeping the document intact |
| What can a link change? | The scene it opens | No workspace settings | The tour it opens, including its scenes |

A catalog and an open document have different lifetimes. [ConfigHive](../../packages/waterfall-core/src/config-hive.ts) gives a catalog its scope, entries, name lookup and reader. It has no UI, browser storage or simulation imports. The entry type can differ from the value the reader returns. A scene card is a recipe, a saved scene has full settings, and a toolbar layout omits every automatic position.

Keep the context for applying a preset in its owner. The shell can construct separate workspaces with different storage ports or keys. A and B use the same factory catalog with different visit tokens. The existing scene readers still assume WaterfallSim's field order, migrations and factory values. Swapping in an unrelated scene schema would require separate readers and caches for it.

## What can have multiple instances?

```text
Factory scene catalog ─┬─► visit A ─► authored settings ─► live frame A
                       └─► visit B ─► authored settings ─► live frame B
                              ▲
Tour catalog ─► open tour ─► cue resolves a scene and its overrides

Layout catalog ─► workspace ─┬─► ControlLayout ─► mounted bars and orb
                             ├─► ToolbarApps and IconOrder
                             └─► versioned browser record
```

The arrows show how values reach a consumer. A cue can open a visit on either deck. A live frame cannot write a preset. The workspace has no path to a live frame. Its Lit views issue commands against the same workspace.

- **Scene.** Two visits to one preset have independent settings and route objects. They can share nested values until an edit replaces one. Use the visit as the identity for history. A title, preset number or settings object can each occur in more than one visit.
- **Global.** A host can instantiate two `ToolbarConfig` objects with different keys on one storage port. Each can save a layout with the same name. Saving and recalling copy the positions so an active layout cannot mutate a catalog entry. The production shell opens one workspace. Two objects on the same key represent competing editors of the same record.
- **Tour.** A saved tour is a document. It already provides the lifetime needed for a show's settings. A third root applied on every scene lookup would make it unclear whether changing a hold edits a show, a cue or the active scene. Keep that decision in the tour editor.

A new catalog can reuse the typed lookup and supply its own reader. Supporting two different scene *schemas* in one process would also require isolating the field order in `frames.ts`, defaults and recipe caches in `settings.ts`, and title migrations and validation in `config.ts`. Bind URLs, A/B restores and cue resolution to the same catalog before offering alternative scene packs. A useful acceptance test is two catalogs with the same title and different defaults, both surviving a save and reload.

## Mounting the controls in another Lit host

[ToolbarWorkspace](../../packages/waterfall-core/src/ui/toolbar-workspace.ts) connects the mounted bars, launcher, pins and app dock. Create one per host and pass its callbacks and a [ToolbarConfig](../../packages/waterfall-core/src/ui/toolbar-config.ts). Use a distinct storage key for each independent workspace. The existing eight Start here shortcuts still belong to the browser's shared launcher.

The [one-bar example](../../tests/toolbar-host.mjs) uses a plain launcher button and a custom Record command. It imports the foundation styles and [toolbarStyles](../../packages/waterfall-core/src/ui/toolbar-styles.ts) directly. To reuse that pattern in a Lit template, bind `workspace.layout.bind` to the launcher and `workspace.icons.utilities.bind` to its bar. Render `workspace.controls('utilities', openApps)` inside the bar and `workspace.panels()` once in the same render root. The launcher and built-in buttons stay mounted through a drag. The scene chooser can place `grip` and `pins` separately.

The [placement menu](../../packages/waterfall-core/src/ui/toolbar-arranger.ts) accepts targets with a name, visibility, dock and reset operations. The [editor](../../packages/waterfall-core/src/ui/toolbar-editor.ts) accepts a typed catalog, commands and callbacks. Both are Lit elements with their own styles. Search and slot selection stay inside the editor. [ToolbarApps](../../packages/waterfall-core/src/ui/toolbar-apps.ts) adapts the WaterfallSim catalog, handles transfers, and releases host listeners on disconnect. The [layout picker](../../packages/waterfall-core/src/ui/toolbar-layouts.ts) also works on its own with a supplied configuration.

## Evidence behind the split

The review used a disposable store and the real readers at `e9e138ebc`. These counts describe that revision.

| Probe | Observation | Design consequence |
| --- | --- | --- |
| Add a numeric toolbar field to a scene patch | The field survived patching and preset diffing. Frame copying and validation discarded it. The tour and app patch readers rejected it. | Give workspace data its own schema. Check every A–D route against scene membership. |
| Edit one scene field | The draft had one own key. A full copy had 25,294 keys. Of 18 appearance fields, 16 were eligible for modulation. | Preserve the optimized frame path and scene appearance rules. |
| Recall Low bar, then fail the ninth storage mutation while recalling Tools left | Low bar made ten changes. The next layout looked correct until reload, when the left rail was missing. | Commit the workspace in one write. On failure, keep the old record and report that edits are temporary. |
| Validate automatic placement before and after JSON serialization | Undefined bar entries failed direct validation and disappeared during serialization. | Omit automatic positions and use the same reader for in-memory and stored layouts. |
| Write and read the factory tour catalog | All 91 tours with 724 cues round-tripped through `tourEntry` and `parseTour`. | Keep the tour format and the distinction between a cue and a live visit. |

For a new editor, start with the owner, the subset of values a preset captures and the action that commits a change. Use a Lit property to supply data and an event for a completed action. Keep temporary pointer positions in the gesture. Render a preview from the same position data as the picker. A generic scene slider would bring its scene routes, edit history and field validation with it.

## Follow one change

**Moving a bar.** [DockBar](../../packages/waterfall-core/src/ui/dock-bar.ts) previews the gesture on the mounted element and commits the normalized position once on release. A cancelled gesture returns to the existing position. [ControlLayout](../../packages/waterfall-core/src/ui/control-layout.ts) fits automatic and floating bars, then rails, so one toolbar can vacate space for another. Screen size and collision avoidance affect where the bar is drawn. A resize does not rewrite the desired position.

**Recalling a layout.** The [Lit layout picker](../../packages/waterfall-core/src/ui/toolbar-layouts.ts) renders small SVGs from the same data for factory and personal options. [FacePicker](../../packages/waterfall-core/src/ui/face-picker.ts) handles browsing, touch, keyboard and cancellation. Choosing a layout replaces the position record once. Undo keeps a prior position snapshot in the workspace, even if the panel closes. App pins, button order, hidden commands, dock visibility and the eight Start here shortcuts survive recall and undo. Reset all toolbars also clears custom order and hidden commands. The Apps popup has its own position. Ordinary app windows use [WindowMotion](../../packages/waterfall-core/src/ui/window-motion.ts) and [WindowSize](../../packages/waterfall-core/src/ui/window-size.ts).

**Editing appearance.** [UI Settings](../../packages/waterfall-core/src/ui/interface-studio.ts) edits the [appearance fields](../../packages/waterfall-core/src/sim/appearance.ts) of the scene. Choosing a theme can set several values. The authored palette can match the preset while a live LFO is still changing the preview. [ControlScene](../../packages/waterfall-core/src/ui/control-scene.ts) associates controls with their visit. [LoadedScenes](../../packages/waterfall-core/src/ui/loaded-scenes.ts) keeps a baseline per owner. Replacing a settings object during undo need not start another visit.

**Playing a cue.** [Tour](../../packages/waterfall-core/src/sim/tours.ts) stores a scene reference and optional overrides, shot, hold and transition per cue. The document also owns its intro, fades and follow action. The player resolves each cue through the scene catalog. A saved capture can include the theme and routes. The separate shell snapshot holds the current playback position. [Tour storage](../../packages/waterfall-core/src/ui/tours.ts) also remembers follow preferences for factory tours. Keep the distinction between a saved show, local playback preferences and the live playhead.

## Boundaries worth testing

1. **No global edits through scene events.** The shell's tune handler participates in linked edits, automation, history and tour behavior. A global change must never send a scene patch. A numeric position does not belong in the scene dial registry. Check membership in controls before [assignable](../../packages/waterfall-core/src/sim/destinations.ts), which assumes a valid Parameter. File readers and WebMCP already make both checks. Leave global keys out of A–D, macro, Octopus, sidechain and script targets.
2. **Preserve the file contracts.** [Scene configuration](../../packages/waterfall-core/src/sim/config.ts) validates an entire file and handles previous titles and settings. URLs and A/B snapshots store differences against their named presets. Compact tour entries with overrides use format 2 and shots. Use tourEntry and readTourEntry for that format. A raw compactTour result is an intermediate representation. The display settings and master level have [personal handling](../../packages/waterfall-core/src/sim/listener-controls.ts) and still participate in older files. Moving them requires separate compatibility tests.
3. **Keep live frames small.** [Frames](../../packages/waterfall-core/src/sim/frames.ts) inherit unchanged values and use one cached ordered list of scene fields when materialized. A key outside the schema can survive a direct edit and a preset diff, disappear on copy, and fail tour validation. Registering a second ordered list in that module would affect every deck. Keep the workspace out of the simulation and renderer.
4. **Keep the view replaceable.** A Lit view receives the current data and reports user intent. Closing a view should drop its listeners, never the document. An embedded preview has no workspace writer. Reuse the SDK's parameter, history and Lit control primitives where they fit. The [scene controls](../../packages/waterfall-core/src/ui/fields.ts) already include scene routing. For local settings follow the ownership split in [Explorer folders](../../packages/waterfall-core/src/ui/explorer-folders.ts). A personal shortcut can still point to a scene value.
5. **Separate writes from storage success.** [ToolbarConfig](../../packages/waterfall-core/src/ui/toolbar-config.ts) reads previous position, orb, layout, pin, button and visibility records without deleting them. A versioned workspace uses stable bar IDs and one storage write per layout recall. A failed write leaves the old complete record available. Unreadable data is left intact. The panel reports visit-only edits and detects a changed record before a subsequent write.

## Remaining edges

Two tabs can still race between reading and writing a localStorage record. Strict multi-writer support would require a transactional store. Start here retains its existing shared eight-slot store and storage listener. A transfer between that store and a toolbar cannot be committed as one browser operation. Built-in command identities still rely on template order. Before changing that order, migrate the legacy indices to permanent command IDs. App pins already use application IDs.

The [workspace tests](../../tests/toolbar-config.test.mjs) exercise independent namespaces, legacy reads, failed writes, stale data and structural validation. The [browser tests](../../tests/magnetic-docks.mjs) cover the mounted controls. Run the scene, tour and preset-neutrality tests when changing a reader or a catalog.

Run the focused checks from the repository root.

```sh
node --test --test-concurrency=1 tests/toolbar-config.test.mjs tests/core-settings.test.mjs tests/tours.test.mjs tests/preset-neutrality.test.mjs
node tests/toolbar.mjs --docks --background
```

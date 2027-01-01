# Add a feature

[Architecture](README.md) · [What to improve](LIBRARIES.md) · [Where settings belong](../UX-PRINCIPLES.md)

Each list names every place to edit. **Quiet** marks a place where forgetting it gives no error.

[A setting](#a-setting) · [A choice](#a-choice) · [An app](#an-app) · [An instrument](#an-instrument) · [An effect](#an-effect) · [A thing in the scene](#a-thing-in-the-scene) · [A number for a shader](#a-number-for-a-shader) · [Simulation state](#simulation-state) · [Before the pull request](#before-the-pull-request)

## A setting

To tune an existing core slider, startup value or original scene, see [JSON configuration](../../packages/waterfall-core/src/sim/config/README.md). The [core settings](../../packages/waterfall-core/src/sim/core-settings.ts) keep the original saved positions and supply the same defaults, controls and hints as other dials.

Declare the number once with [`defineDials`](../../packages/waterfall-core/src/sim/dials.ts): start value, label, range, step, unit and help. In a group that exists, add the control to its app and you are nearly done. [tree-roots.ts](../../packages/waterfall-core/src/sim/tree-roots.ts) is a clean example of a new group.

A new group is one definition and one line. In short, from [palms.ts](../../packages/waterfall-core/src/sim/palms.ts):

```ts
export const palmSettings = settingGroup({
  lock: 'Plants',
  dials: palmDials,
  choices: { palmKind: ['Coconut', 'Kind of palm', palmKinds, 'Choose the palm that grows here.'] },
  ground: ['palmSide', 'palmDistance'],
  words: 'palm trees fronds coconut',
})
```

Add it at the **end** of the list in [setting-groups.ts](../../packages/waterfall-core/src/sim/setting-groups.ts). Files, links, menus, help, search, shuffling and automation follow from it. [setting-groups.test.mjs](../../tests/setting-groups.test.mjs) puts a made-up group in and checks each of them.

- `ground` names what moves the landscape, so that an LFO cannot rebuild it on every frame.
- `rolls: true` lets shuffling change the group. Old seeds then draw other scenes.
- `texts` holds a setting that is a text, with the function that reads it from a file.

Still by hand:

| File | What | If forgotten |
| --- | --- | --- |
| The app that owns the keys, see [An app](#an-app) | `keys`. If two apps list a key, the last one wins | **Quiet** |
| [setting-locations.ts](../../packages/waterfall-core/src/ui/setting-locations.ts) | Generated: `npm run play -- --test --interface --write-paths` | Search cannot jump to it |

Only if it applies:

- It changes the ground: also the matching list of terrain keys, or [`fieldKey`](../../packages/waterfall-core/src/gpu/field.ts).
- It is a hue or has a very wide range: the rules by name in [slides.ts](../../packages/waterfall-core/src/sim/slides.ts) and `logarithmicDial` in dials.ts.
- It is a switch: `defaults` in [settings.ts](../../packages/waterfall-core/src/sim/settings.ts), `laterDefaults` in [later-settings.ts](../../packages/waterfall-core/src/sim/later-settings.ts) and `switches` in [catalog.ts](../../packages/waterfall-core/src/ui/catalog.ts).

Zero, or off, should leave every old scene as it was.

## A choice

Put it under `choices` in its group. For older settings outside a group, check the reader in [config.ts](../../packages/waterfall-core/src/sim/config.ts) and the menu in [catalog.ts](../../packages/waterfall-core/src/ui/catalog.ts). The reader shares [sceneChoices](../../packages/waterfall-core/src/sim/core-settings.ts) with the JSON configuration.

## Renaming an app in code

Change the value for the app's ID in [titles.json](../../packages/waterfall-core/src/ui/config/titles.json). For the keyboard and gamepad editor, edit the value of `bindings`. Keep that key intact. Folders, favorites, controller commands, preset banks, automation and generated WaterfallScript commands use the ID. The catalog, launcher, window and help text read the title. A few apps have separate shortcut, window or alphabetical labels in [app-titles.ts](../../packages/waterfall-core/src/app-titles.ts). Check those too.

- Use `appTitles.bindings` for a direct reference from a heading, accessible name, command, achievement or error. Use `appDirectory[id].title` when the caller already has the catalog. Keep imports in the title file free of UI, audio and simulation code.
- Explorer records which app owns a control by ID. A change of name alone needs no path regeneration. Regenerate the paths when controls move between apps.
- Use `open("bindings")` and `embed("bindings")` for durable WaterfallScript references. A handwritten program can still use the current title. After a rename, edit any hand-written references to a retired title to use the ID.
- Search for the previous spelling with `git grep -inIF -- 'previous spelling' -- src tests docs public`. Inspect each match, including search keywords, prose, tests, file names and artwork. An ordinary word can refer to a different feature. Check screenshots visually. If release text changes, edit `packages/waterfall-core/src/releases.json` and run `npm run catalog`.
- Run `node --test tests/app-definitions.test.mjs tests/app-orders.test.mjs tests/setting-place.test.mjs tests/scene-script.test.mjs`. These cover normalized name and ID collisions, help text, saved links, generated Explorer locations and WaterfallScript. Run `node tests/toolbar.mjs --app-titles` to load temporary titles in Chrome and verify launcher labels, favorites and a sample of panel headings. Open the app on a phone and desktop to check the caption, wordmark and keyboard controls. Drawn letters in an SVG or a picture still need an artwork edit. Leave independent audio channel names and serialized IDs alone unless that channel is also changing.

## An app

Start with [OPIUM](../../packages/waterfall-core/src/ui/opium-app.ts). [defineApp](../../packages/waterfall-core/src/ui/app-definition.ts) joins the editor and its active state to the [Apps configuration](../../packages/waterfall-core/src/ui/config/README.md) by permanent ID.

1. Add its name to [titles.json](../../packages/waterfall-core/src/ui/config/titles.json), its icon, keywords, tags and notes to [apps.json](../../packages/waterfall-core/src/ui/config/apps.json), and its ID to one group in [menu.json](../../packages/waterfall-core/src/ui/config/menu.json). Register the editor in its group, such as [water-apps.ts](../../packages/waterfall-core/src/ui/water-apps.ts). [apps.ts](../../packages/waterfall-core/src/ui/apps.ts) collects the groups. Keep registration order stable for setting ownership. Change the menu order in JSON.
2. Import the Lit element in [instrument-studios.ts](../../packages/waterfall-core/src/ui/instrument-studios.ts). Keep element imports out of the definitions so the launcher can load before the editors.
3. Include the window in [app-windows.mjs](../../tests/app-windows.mjs). Run `node tests/app-definitions.test.mjs` and `npm run test:browser -- --toolbar`. Check both the preview and the open window.

Declare the inputs the editor reads in `needs`. For example, `['live', 'running', 'watchVideo']` supplies moving values, playback state and a preview feed. Use `windowRig`, `windowLive` or `windowRunning` when a preview should leave the camera alone or hold still. [AppHost](../../packages/waterfall-core/src/ui/app-host.ts) supplies the scene and services. [InstrumentView](../../packages/waterfall-core/src/ui/instrument-view.ts) binds the declared inputs. Sound instruments share one template for a standalone window and a Mixer strip. A `bus` supplies its own deck’s clocks, meters, visit, saved settings and live settings. Set `voice` for a playable voice or `monitor` for a readout. Request `readField` for the recording or `watchVideo` and `camera` for an instrument with a view of the falls. Editors with their own services, such as the WaterfallScript host or the lazy encyclopedia, have dedicated bindings there.

Things to know:

- **`settings` has two meanings.** Most scene apps get the scene's own values as `settings` and what they are right now as `live`. Sound apps get what they are right now as `settings` and the scene's own as `base`. Draw from the moving values. Start an edit from the scene's own. In a sound app, `editOwn` in [instrument-panel.ts](../../packages/waterfall-core/src/ui/instrument-panel.ts) does that and sends only what changed.
- An element can be removed and put back. Whatever `disconnectedCallback` lets go, `connectedCallback` has to take again.
- H and a presented tour hide a window without disconnecting it. Stop work and close readers when the window is out of sight, not only in `disconnectedCallback`.
- Draw meters through [`VisibleMeter`](../../packages/waterfall-core/src/ui/visible-meter.ts). It stops while the window is folded, covered or hidden.
- Import `emit` from [events.ts](../../packages/waterfall-core/src/ui/events.ts), not from `fields`, which brings the whole settings catalog.

### Keyboard and gamepad input

The [input dispatcher](../../packages/waterfall-core/src/controls/input-dispatcher.ts) owns the page listeners and chooses one gamepad adapter per frame. The [focus and conflict rules](../CONTROLLERS.md#which-control-receives-a-press) apply to every window, including embedded versions of apps.

- Use `@keydown=${inputDispatcher.focused(this.key)}` on the element that owns the interaction. This keeps Lit's receiver, the original event and the composed path through shadow roots. Handle only keys the control uses. Calling `preventDefault()` or `stopPropagation()` claims a press. Leave the event untouched for the parent or simulator to handle it.
- For a temporary operation outside the focused tree, use `inputDispatcher.register('drag', this.escape, signal)`. Abort on completion, cancellation and disconnect, or call the returned removal function. Use `observe` for bookkeeping and `release` for cleanup that must survive a focus change.
- Add scene targets to the [bindings router](../../packages/waterfall-core/src/controls/bindings.ts). The dispatcher sends the keyboard and pad to the same Devices instance that KEYBINDINGZZZZZ edits. During a flight, the editor can read the pilot adapter through its monitor. Keep hardware reads out of views.
- To expose existing commands in App shortcuts, add the launcher's stable app ID and action labels to [appCommands](../../packages/waterfall-core/src/controls/app-bindings.ts). Call `inputDispatcher.registerApp(element, id, handlers, enabled)` when the real app connects and call the returned function on disconnect. Use the same callbacks as the existing buttons. The dispatcher follows the innermost focused app through shadow roots. If the app stops every key at its boundary, call `inputDispatcher.appKey(event)` after native and local shortcuts and before stopping propagation, as in [Tour Editor](../../packages/waterfall-core/src/ui/tours.ts). Only assigned sources change owners.
- For a mode that needs the whole controller, pass an [InputOwner](../../packages/waterfall-core/src/controls/devices.ts) to `devices.acquire`. A busy adapter declines acquisition. Keep the returned release function and call it on exit. Supply a live validity check, adapter, key handler, suspend callback and frame update. Learn and Test borrow the device while the mode is suspended. See [PATHFINDER](../../packages/waterfall-core/src/ui/pathfinder.ts).
- Check precedence in `tests/input-dispatcher.test.mjs` and exercise the real editors with `node tests/toolbar.mjs --input-dispatch`.

### Reusing controls

- Choose [control styles](../../packages/waterfall-core/src/ui/styles/README.md#choose-the-smallest-style-set-that-fits) for fields and buttons. Reserve the full foundation for glass and desktop decoration. Keep `--desk-*` for desktop defaults, `--ui-*` for shared roles and [`--slider-*`](../../packages/waterfall-core/src/ui/styles/README.md#customize-a-slider) for an instrument's ranges. Apply theme changes through [window-theme.ts](../../packages/waterfall-core/src/ui/window-theme.ts). Set values that move every frame on the smallest element that draws them.
- Use a Lit template for controls that share their owner's labels, focus order, styles and event handlers. [Select fields](../../packages/waterfall-core/src/ui/select-field.ts), [toggle buttons](../../packages/waterfall-core/src/ui/toggle-button.ts), [sequence controls](../../packages/waterfall-core/src/ui/sequence-controls.ts) and the [sortable grid](../../packages/waterfall-core/src/ui/record-grid.ts) keep native elements in that shadow root. Pass current values and callbacks. The editor decides what an edit changes.
- Use a controller when the same behavior needs to follow different elements. Install [observeSize](../../packages/waterfall-core/src/ui/observe-size.ts) or [videoPreview](../../packages/waterfall-core/src/ui/video-preview.ts) once in the constructor. Both follow a replaced target and reconnect when Lit restores a cached window.
- Use a Lit element when a control owns state, interaction or a drawing of its own. For a drawn slider, extend [SettingHandle](../../packages/waterfall-core/src/ui/setting-handle.ts) and supply the artwork and gesture mapping. The base handles keyboard steps, accessible values and pointer events.
- For an XY control, [PadControl](../../packages/waterfall-core/src/ui/pad-control.ts) takes a projection from pointer coordinates to setting values and a keyboard step. Use [MotionPad](../../packages/waterfall-core/src/ui/motion-pad.ts) if the control also needs a metered canvas. Each axis starts its own hold when it first moves.
- For another shape, [ScenePart](../../packages/waterfall-core/src/ui/scene-part.ts) supplies the [gesture lifecycle](../../packages/waterfall-core/src/ui/scene-gesture.ts) and `SceneHands`. Its [ControlScene](../../packages/waterfall-core/src/ui/control-scene.ts) connection follows the loaded scene through nested editors and reconnects after a window is cached. Pass `.scene` explicitly when showing a particular deck. Retire a gesture when the control changes its parameter, even within one scene.
- Use [HeldSettings](../../packages/waterfall-core/src/ui/held-value.ts) with `SceneGesture` for a bank of native ranges. Pointer and keyboard holds light the same Manual indicator. For a custom drag, [GestureAxis](../../packages/waterfall-core/src/ui/gesture-axis.ts) remembers the value before each axis moved. On Escape, restore only values that the gesture still owns.
- Get instrument meters and auditions through [RackConnection](../../packages/waterfall-core/src/ui/rack-audio.ts). Read `current` when you need it so an A/B swap follows the instrument being edited. The output meter and listener volume belong to the whole mix.
- The [setting jump](../../packages/waterfall-core/src/ui/instrument-jump.ts) finds the registered editor. For a control behind a tab or a custom drawing, implement `reveal(field)` there. Return `false` to let the shared search find the native control.
- Give each native range or rotary control its own [DialGesture](../../packages/waterfall-core/src/ui/dial-gesture.ts). Share the panel’s [SceneGesture](../../packages/waterfall-core/src/ui/scene-gesture.ts) for retirement on a visit change. A late pointer release must leave the next hand alone.
- Use [PreciseValue](../../packages/waterfall-core/src/ui/precise-value.ts) for an editable reading. A relative dial starts at a valid number typed into its own field. Give `DialGesture` the conversion from setting units to range coordinates for a logarithmic dial. Custom numeric fields should use [afterInputBlur](../../packages/waterfall-core/src/ui/concealed.ts) and check that the original edit is still current. Chrome can blur a field while removing it.
- Cache sliders and dial banks with `SettingsPanel.guardControls`. Pass the extra inputs the bank reads, such as a tab or selected keys. The helper already watches the visit, displayed and written settings, pins and compact layout. Reloading a scene can reuse the exact same settings object.
- Use [sourcePower](../../packages/waterfall-core/src/sim/arrival.ts) to switch a strip off and on. Pass its saved settings and visit token. A linked view can restore the exact balance, including secondary sounds on the same strip. The shell calls `followParkedLevels` on the written settings for both decks even when every editor is closed. A standalone preview can pass the old and new settings to `copyParkedLevels`. Raising a source ends that memory, including a mute remembered by its own instrument switch. A manual fade to zero starts fresh.
- For a preset with its own Undo button, capture [levelUndo](../../packages/waterfall-core/src/sim/arrival.ts) with the visit and outgoing patch before the shell receives the edit. Apply the returned function to the final inverse and pass that object to `tune`. The shell can then restore a fitted level or a parked strip without overwriting newer choices elsewhere.
- Test shared behavior in [shared-controls.test.mjs](../../tests/shared-controls.test.mjs) and [manual-hold.test.mjs](../../tests/manual-hold.test.mjs), then try the actual interaction in a browser. Include a narrow window, a scene cut during a drag and a return to a cached editor.

## An instrument

Copy a recent one that implements `InstrumentVoice` in [voice.ts](../../packages/waterfall-core/src/sim/voice.ts), such as [WF-2080](../../packages/waterfall-core/src/sim/wf2080.ts). Everything under *A setting* and *An app* applies, and also:

- `VoiceId` in voice.ts, the builder in [voice-rack.ts](../../packages/waterfall-core/src/sim/voice-rack.ts), and a strip at the **end** of [strip-catalog.ts](../../packages/waterfall-core/src/sim/strip-catalog.ts).
- Four places in [audio-design.ts](../../packages/waterfall-core/src/sim/audio-design.ts): import, defaults, controls, advice.
- [strike-input.ts](../../packages/waterfall-core/src/sim/strike-input.ts), if other signals may play it.

Rules the code relies on:

- The level is called `audio` plus the voice ID, and the voice ID is also its strip.
- Pause calls `silence()` and later `update()`, with no new build between them.
- `pulse()` comes up to 0.22 s early. What `read()` reports must be what is heard now, so keep a short history.
- Settings frames are reused. To compare with an earlier one, copy the values.

## An effect

An effect that goes on every strip is the most expensive thing to add: about 40 places in 13 files. Search for `blkhole`, in any case, to find them all. Handle each effect explicitly in [insert-path.ts](../../packages/waterfall-core/src/sim/insert-path.ts). TypeScript checks that the builder covers every rack effect. Check the routing separately. The function `crossesFader` in [sound-morph.ts](../../packages/waterfall-core/src/sim/sound-morph.ts) decides which side of the crossfader it is on. Each dial is multiplied by 31 tracks.

The sound part has a short way. Write a kernel with `process`, `update` and `meter`, and give it to [strip-worklet.ts](../../packages/waterfall-core/src/sim/strip-worklet.ts), as [fumarole.ts](../../packages/waterfall-core/src/sim/fumarole.ts) does. It loads the worklet when the effect is first heard, lets the dry sound pass until then and closes it again. Add the name to `laterEffects` in [later-settings.ts](../../packages/waterfall-core/src/sim/later-settings.ts), or every saved scene grows. For an effect that keeps time, [score-beat.ts](../../packages/waterfall-core/src/sim/score-beat.ts) knows where the bar is.

Master's effects come after the volume. An effect whose sound depends on the level has to read `loudness`, which [insert-path.ts](../../packages/waterfall-core/src/sim/insert-path.ts) gives to its update: divide by it before the work and multiply after it, or the volume knob changes the sound too. On every other strip it is 1.

The SPACEDUB and Comb processors use `volumeStripProcessor` in [strip-worklet.ts](../../packages/waterfall-core/src/sim/strip-worklet.ts) to follow that gain. Give it a frame with `loudness`. The wrapper keeps the delay memory at a reference level and applies the fader on the way out. Use it only for a processor that needs this compensation and does not already handle it.

### Reuse the mixer controls

Start with [Gate](../../packages/waterfall-core/src/ui/gate-device.ts) for a metered panel or [the color effects](../../packages/waterfall-core/src/ui/color-device.ts) for a simple one.

- Extend [InsertDevice](../../packages/waterfall-core/src/ui/insert-device.ts) with the effect's key type. Supply the dial design and the power key. `strip` uses the existing power, preset and modulation elements. Keep presets in a stable object so each track can reuse its own bank.
- `knobs`, `choice`, `latch` and `pictures` resolve local keys on the selected track. `model` adds the illustrated [face picker](../../packages/waterfall-core/src/ui/face-picker.ts). See [the tape menus](../../packages/waterfall-core/src/ui/space-menu.ts) for an example that draws from the same data as the worklet. Browsing is silent, and the picker writes only on selection.
- For a stepped control with a small readout, use [dial-picker](../../packages/waterfall-core/src/ui/dial-picker.ts). It inherits the face picker’s keyboard, search, touch and popover behavior. Build the options once with `dialChoices(stops, formatLabel, drawSvg)`. Bind `.options`, `.label` and `.value` (a string). Commit `Number(event.detail)` on `choose`. This preserves actual values such as 0.45 and 1200 even when their labels read Broad and 1.2kΩ. The [EQ+ drawings](../../packages/waterfall-core/src/ui/vintage-dial-pictures.ts) show how to keep the artwork with the device.
- For worklet meters, extend [MeteredInsert](../../packages/waterfall-core/src/ui/insert-status.ts) and supply `unit`. Pass `sample` to an [InsertPad](../../packages/waterfall-core/src/ui/insert-pad.ts). Draw from `shown` for live modulation and drag from `settings` to edit the saved values.
- Check the panel on two tracks. Recall a sound with bypass on, then move the strip and check its settings and mapping destinations. [The rack checks](../../tests/rack-ui.mjs) exercise the shared SPACEDUB and Comb panel.

## A thing in the scene

Take the first that fits:

1. **A prop.** One entry in `propCatalog` in [props.ts](../../packages/waterfall-core/src/gpu/props.ts), a mesh and two shader functions. Compiling, drawing, the mirror and cleaning up come with it. It has no shadow.
2. **Part of the ground.** A call in [landscape.ts](../../packages/waterfall-core/src/gpu/landscape.ts) and a list of its keys, so the ground is rebuilt when they change.
3. **An object with its own buffers**, such as [poppies](../../packages/waterfall-core/src/gpu/poppy-bed.ts). Create, update and release the mesh in [SceneObjects](../../packages/waterfall-core/src/gpu/scene-objects.ts). Describe its pipeline in [scene-passes.ts](../../packages/waterfall-core/src/gpu/scene-passes.ts) and its warm-up in [scene-hints.ts](../../packages/waterfall-core/src/gpu/scene-hints.ts). Use the same prepared mesh for [camera draws](../../packages/waterfall-core/src/gpu/scenery-draw.ts) and [shadows](../../packages/waterfall-core/src/gpu/shadows.ts).

Every one needs its own **material number**, which the shader writes for the Probe. Take the next free one and name it in `identify` and `zoneForTag` in [probe.ts](../../packages/waterfall-core/src/gpu/probe.ts). A test refuses a number that two shaders share.

## A number for a shader

1. Add a field in declaration order in `Globals` in [common.wgsl](../../packages/waterfall-core/src/gpu/common.wgsl). Use `vec4f`, `mat4x4f` or a fixed array of `vec4f`. Other layouts need explicit support in the [generator](../../build/global-layout.mjs).
2. Run `npm run generate:globals`. Commit the generated [float offsets](../../packages/waterfall-core/src/gpu/frame/globals.ts) with the shader. Use `globalOffset` to access a field from a monitor or another camera.
3. Add the data to the corresponding [frame writer](../../packages/waterfall-core/src/gpu/frame). Use `row` for four scalars, `vector` for a 3D vector and a scalar, or `block` for consecutive data. A block has one named start, so test the meaning and order of its contents separately.
4. Run `npm run format:gpu`, `npm run check:gpu` and `node --test tests/frame-room.test.mjs`. Compare a real scene using [the paired tests](WEBGPU.md#stress-live-edits).

A length check misses two swapped values of the same size. Before reorganizing the writer, run
`node build/compare-shader-numbers.mjs ../reference` from the project root. Use a trusted checkout
of the same release with dependencies installed on both sides. The command checks the names,
types and byte offsets in Globals, then compares each upload for a live frame, a reflection
with four orbs and a photo of each preset. To split the work four ways, append `0/4`, `1/4`,
`2/4` or `3/4` and run all four. The audit records commands. Use the native suite for pixels.

If the number moves a shadow, include it in `casterKey` in [shadows.ts](../../packages/waterfall-core/src/gpu/shadows.ts). If it changes a cached sky, update `staticSkyKey` in [static-sky.ts](../../packages/waterfall-core/src/gpu/static-sky.ts). If it enables another pipeline, teach [scene-hints.ts](../../packages/waterfall-core/src/gpu/scene-hints.ts) when to start compilation.

## Simulation state

State outside the settings has to be in four places that nothing compares: `sceneJSON` and `restoreScene` in [config.ts](../../packages/waterfall-core/src/sim/config.ts), and `clear` and `forkForPhoto` in [dynamics.ts](../../packages/waterfall-core/src/sim/dynamics.ts). Links have a fifth, in [share.ts](../../packages/waterfall-core/src/sim/share.ts). A clock has to be capped or wrapped when it is saved, because scenes are left running for weeks.

## Before the pull request

When moving an existing editor, run `node build/compare-apps.mjs ../reference`
from the changed checkout. Use two trusted checkouts with dependencies installed.
The reference should be the same version before the move. Compare menu order,
notes, keywords, search results, setting paths and the controls that must be
enabled before a jump. Run the browser checks as well for focus and layout.

- Open an old link and an old file.
- Put an LFO on the new setting and edit the one beside it.
- Try it in an A/B mix, in a tour and paused.
- Press H twice with its window open.

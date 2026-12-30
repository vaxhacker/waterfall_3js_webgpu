# WaterfallSim UX principles

**Pick a patch of grass. Make it darker. See it change while you drag.** You should still be looking at the grass, with the same control under your pointer, and know how to put it back.

See the [UI design guide](UI-DESIGN.md) for panel layouts, dimensions, control choices and worked examples.

Use this guide to design and review changes. It describes the experience we want. The [1.3 walkthrough](audio/WORKFLOWS-13.md) records where the existing interface falls short.

## Start with a result

Write down the first thing someone wants to see or hear. Start from the scene they actually open, including its current sound, camera and device limits. Trace a short path to that result and a way back. A first-time visitor should be able to complete the task without a tutorial.

**A visible live slider should change the picture or sound as you drag.** Test the result at the output. A number moving on screen proves only that the control received input.

- Show the controls that work in this context first. If Demoscene is off, show its selector. Reveal its material amounts beside it once an effect is running. Keep the stored values when the effect is turned off.
- Keep inactive settings searchable. A result should identify its owner and explain the missing condition in place. “Orbit light needs Julia mix above zero.” Going there leaves Julia mix alone.
- If an effect has no visible coverage, a source is silent or a limit is clamping the result, say why beside the affected control. Show the relevant level or coverage when available. Never claim a change was visible from a settings write alone.
- Some changes take effect later. Label **Next throw**, **Next cue** or **On export** before the edit. Give a way to try the result. Keep deliberate preparation of a silent channel or future cue separate from live editing.
- If automation crosses zero during an edit, keep the target mounted. Show the current influence. Finish the gesture on its original target or cancel it safely.

## Give each interaction one meaning

Someone should be able to predict the effect before clicking, even in a monochrome theme. Keep the role, name and location stable. A highlighted item always needs a clear meaning.

| Intent | Control and behavior |
| --- | --- |
| Open or return | A named window launcher shows its open state. Explorer’s setting row reveals the owning control. Choose other apps through Apps or global search. Opening an editor preserves the scene, playback and input permissions. |
| Select a water tool | A tap selects the tool. A hold selects it and opens the editor. Cancel on movement, Escape or pointer loss. Opening the editor through Apps leaves the current tool alone. Perform the gesture in the tool window. Selection never arms the wallpaper. |
| Save a favorite | A star changes only the saved list for that library. Keep the menu open and the scene untouched. Tapping a star on a phone keeps the keyboard closed. |
| Change view | Tabs share one area. Mark the active tab with an underline. Selecting it again keeps it open. Give folding a separate affordance. |
| Choose what to edit | Outline the selected strip, material, band or stop. Repeat its name in the editor. Selection alone changes no picture, sound, mapping or undo history. |
| Change a value | Use a fader or knob with value, unit and precise entry. A labeled switch shows its present On or Off state. A mode field displays the current value. |
| Choose a Color or device preset | Use a compact field with a named destination. Choosing an entry immediately updates the controls and the picture or active signal. Preserve playback and permissions. If a preset powers its own effect, make that clear in the field and on the power switch. Show **Custom** after manual edits. |
| Load a scene or a broad setup | Describe all affected destinations before committing. Keep the preview separate from the explicit load or morph command. |
| Do something once | Use a verb and object such as **Connect mic**, **Clear solos** or **Load scene**. State the scope of a broad change and give it a way back. |
| Edit through a preview | Keep the preview when it carries a gesture, comparison, meter or inspection. Use the actual scene or instrument state. Show where a pointer will act and update the corresponding dial in both directions. Selecting a fixture must preserve power and aim. |
| Inspect or audition | Mark a temporary preview, how to end it and what others may hear. Release, cancellation, lost focus and leaving the view restore the prior state. |
| Report status | Use text, a meter or a trace. Keep readings passive. A separate action can explain how to resolve a problem. |

Keep tabs, presets and commands visually distinct. Reserve buttons for clear actions. Remove any shortcut that simply presses another visible control. An arrow, long press or tooltip can save time, but the ordinary path must be discoverable with a keyboard, pointer or touch.

## Keep the edit where it belongs

Every value has one owner. The title tells you **what you are editing**. The control tells you **what will change**. The adjacent feedback tells you **what happened**.

Give each app its own controls, defaults and preset library. Before adding a setting, trace every reader in the audio engine as well as every writer in the UI. The former Night glass bank in Field Recorder changed seven other instruments. Keep that pattern out of every app. Reuse samples and components with independent playback state. Test presets and edits in both directions with the other app playing. See [CREED.md](../CREED.md) for routing, Mixer and transport ownership.

| Task | Expected workflow |
| --- | --- |
| See how a scene was made | Explorer → This scene shows just the scene recipe. Show authored values, including starting points for animated controls. Keep shortcuts to other windows out of the recipe. Each preset must be reproducible from exposed settings. |
| Inspect grass | Probe shows the sample, the detected material and local adjustments. Explain that **Vegetation** includes other plants. A pixel sample cannot isolate one blade. Copying a color elsewhere requires an explicit destination. Keep unrelated surfaces and global editors out of the way. |
| Color the waterfall | Keep shared grading in Color. The seven material groups are fixed. Put direct brightness, hue and saturation on the selected material. Separate a temporary mask preview from a change to material levels. An edit to one material preserves the shared palette and the six other levels. |
| Set the sky’s share of bloom | Keep it beside Bloom. A 50% sky level scales a 20% effect to 10% strength on eligible highlights. Light can spill across edges. A sky tint changes color directly. |
| Hear Chant | Select the strip, turn the instrument on and watch the meter. State what is blocking sound. Mute silences the strip and its sends while preserving levels. Solo changes which channels can be heard. Dry leaves independent sends audible. |
| Process one channel | Keep Master pinned and one shared device editor labeled **Chant / EQ** or **Master / Tape**. Put sends on the source. A device owns its power, meters and controls. In Mid/Side mode show both curves, distinguish the editable one and give temporary listening its own state. |
| Use music to move water | In Input, select a source, connect deliberately, test silently and assign a target. Show input level, detector response and resulting motion separately. Explain silence, thresholds, missing targets and pauses. A test leaves the scene and routes intact. |
| Choose a macro preset | Keep Macros separate from Explorer. Show the target fader positions in the dropdown. Browsing keeps current values, selection changes them. Separate positions from saved setups. Show the authored value and the live result when modulation moves a control. |
| Find and play a scene | Reopen the library at the current scene. Search, filters and previews preserve the playing scene. **Load**, **Morph** and **Use as B** each say what will happen. Keep the edited A/B side visible during a blend. |
| Take a tour | Make playback easy to start. Keep editing optional. Name the cue and show loop, timing and playback state. Transitions respect the chosen cut or morph. Give audio-dependent waits a time limit and a way to advance. Preserve drafts when browsing. |

### State the reach and lifetime of a change

Name the owner precisely. **Master** means the entire audio mix in this scene. **This device** means the preference can follow you into another scene. **Side B** means an edit to that endpoint. **Preview** means temporary. Say whether a saved scene or link carries the setting.

Build a preset summary from the same resolved changes that will be applied. Include hidden lanes, resets, routing, camera, sound and visual effects when affected. Keep intentional exclusions intact. One gesture gets one undo, available after switching views. Selecting an already active value should leave playback and history untouched.

Keep automation beside the original control. Reserve room for A–D and SC under a device dial. Show the source, signed amount, range and live result. Editing a connection and removing it must be separate actions. Disconnecting restores the authored value.

## Keep the workspace still

- Use the same Lit window launcher and title-bar behavior for Explorer and its peers. Preserve selection, search, scroll and focus across hiding, moving and reopening. A title bar is a safe place to grab.
- Reserve space for the owner, navigation, editor and feedback. Scroll the detail area. Keep the selected material or strip visible. A meter, warning, longer number, mapping, preset or theme change must leave targets in place.
- Use one reusable Lit control per interaction pattern. Graphs, exact entry, search, pins and mappings share the same bounds, value, owner and change handler. Keep controls keyed by identity. Update the changing value without rebuilding the editor.
- Derive search paths, everyday synonyms, units, prerequisites, lifetime and tooltips from the [parameter catalog](PARAMETER-CATALOG-PLAN.md). Help should explain consequences. Put essential warnings on screen before the action.
- Keep precision available without nested panels. On narrow screens retain the owner, current value and exit. Draw no border around the control that has the focus. High contrast mode is the exception. The ring that shows where a jump from Explorer ended is the only other one. Arrow keys edit the focused control before they can change scenes.

## Review before release

1. **Predict.** Give a first-time tester a task such as darkening grass or hearing Chant alone. Before each consequential click, ask what they expect to change. Record wrong predictions, detours and requests for help.
2. **Trace.** Compare settings, routes, active windows, playback and capture before and after each step. Navigation writes no scene values. A local edit changes only its declared scope. Test the same choice twice, then undo after navigating away.
3. **Verify output.** Hold camera and simulation time fixed for image comparisons. Check the intended material and an unaffected reference. For audio, measure the intended channel, sends and final output, then listen. Verify intermediate drag values, silence, bypass, zero strength and restored states.
4. **Stress the layout.** Exercise desktop, small laptop, phone, zoom, long names and contrasting themes. Compare control bounds before and after switching views. Test first use and repeat use, drag, keyboard, touch, Escape, lost focus and interrupted transitions.
5. **Record the evidence.** Name the build, scene, device, steps, expected result, observed result and remaining gaps. Distinguish automated checks, expert review and observed human use. A tester who cannot predict a control has found a design problem even when the code passes.

See the [Ableton Live study](audio/ABLETON-UX.md), [audio workflows](audio/WORKFLOWS-13.md) and [settings walkthrough](UI-QA-13.md) for design evidence and examples.

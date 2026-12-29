# Designing a WaterfallSim instrument

**Put your finger on the orange gate. Pull it down. Watch the blade chase your finger and the waterfall change.** Now let go. Can you tell where you set it, where it is and how to get back?

A good panel teaches its first move that quickly. The second move should be the player's idea.

[Guiding principles](PRINCIPLES.md) · [App and signal rules](../CREED.md) · [Interaction behavior](UX-PRINCIPLES.md) · [Screenshot atlas](reviews/ui-atlas/README.md)

This is a design guide for new work and revisions. The screenshots show **1.23.0**. The drawings labeled **proposal** are design studies. Sizes below are CSS pixels. The suggested spacing, touch sizes and tolerances are review targets. They do not describe every existing panel.

## Begin with one good move

Sketch a late '90s or early 2000s VST. A player can recognize it across a rack, read the face at arm's length and get something interesting out of it on the first try. Preserve the expression in the instrument. Cutting a synthesizer down to one knob can destroy what makes it worth playing.

1. **Choose a job.** “Make this ring spread more slowly” gives you a target, a gesture and a result. If the brief also asks for a way to edit the entire river, split the work between instruments.
2. **Put the action in the app.** Reserve the middle for the pad, water model, keyboard, scope or reference that explains the job. Aiming, moving, placing and sampling happen inside the window. The wallpaper is the performance. A misplaced click outside the window must leave it alone.
3. **Show the cause and effect.** Keep the current object, live response and its fine controls together. The [Upstream River cutaway](reviews/ui-atlas/390/river.webp) puts five measurements on the part of the river they describe. [RiPPLEZ](reviews/ui-atlas/390/ripplez.webp) invites a tap on wet ground, then offers four ways to shape the rings.
4. **Let the player go deeper.** Leave the next useful control visible. Give specialized tasks their own complete views. Keep power, current target and feedback in place while switching. Avoid nested accordions and rows of closed headings. In [Campfire](reviews/ui-atlas/1420/campfire.webp), keep the flame and its two gesture axes present while trying a single set of labeled detail tabs.
5. **Make discovery safe.** Browsing, selecting an editor and dismissing a list preserve the scene. Name any activation, replacement or audible change before the gesture. One edit gets one undo. Closing a panel leaves the performance running.

Keep each task local. Describe a dependency in words. Let the player choose another app from the launcher or global search. Explorer's existing row reveal is the one exception in the [creed](../CREED.md#explorer-is-the-configuration-tree). Never add a second route from its details pane.

## Choose the control by what changes

Ask what a click will do. If the answer begins “it depends which other dropdown…”, draw the selected object and the action together before writing code.

| Player's intention | Put on the face | What the player should see |
| --- | --- | --- |
| Play or aim | Pad, key, lever, graph handle or placement map inside the app | Immediate feedback at the point of contact, with a keyboard and precise alternative |
| Turn something on | Labeled switch with current state | Power, bypass and retained values remain legible even in grayscale |
| Hold something briefly | Momentary key or pedal | Down only while held. Release on key up, cancellation, lost capture or lost focus |
| Choose one of two short modes | Two adjacent labeled choices | Both alternatives and the active one. A consequence such as engaging the gate is visible before a tap |
| Choose a named item from a long list | One named picker, with search when needed | The current name after closing. A meaningful miniature for a waveform, filter, rhythm or shape. Plain text for a list of recordings |
| Set one continuous value | Dial or fader with value, unit and exact entry | One binding. Put familiar stops directly beside it. Mark a stop only when it matches |
| Pick a beat division | A labeled rhythm strip or a stepped dial with printed divisions | The division and its current duration. Keep the master clock read-only here |
| Choose what to edit | A selectable strip, plotted point, layer key or row | The same name beside the editor. Selection alone creates no edit |
| Recall a sound or a look | One compact preset picker naming its scope | Which settings will change, an explicit indication of any activation and **Custom** after an edit |
| Run a command | A verb and its object, such as **Reset band 4** | The affected scope before pressing, the result afterward and a way back |
| Change views | A stable tab row with an active marker | One view open. Selecting it again leaves it open. Preserve focus and scroll on return |

A list earns its space when the names help someone choose. [APOLLO](reviews/ui-atlas/1420/apollo.webp) has real catalogs of reels and calls. When the reel changes, show the resulting call beside it. [RIPTIDE](reviews/ui-atlas/374/rack-riptide.webp) has eleven select or combo boxes. Limiter and Makeup each have two native options. Start by exposing those two states. Keep the circuit pictures that help people recognize a sound.

**Audit menus by role.** Mark each as a target, a value, a preset, a view or a command. Try replacing each two-option menu with an explicit pair. Remove a second target list when a visible strip already selects the same object. Never put a destructive action among ordinary values. Preserve the compact preset field where it saves room for playing.

## Lay out the face before adding decoration

Use the system window frame and its existing title controls. Inside it, either follow the system theme or carry one material, type hierarchy and lighting scheme through the entire instrument. A studio equalizer can feel like brushed metal. An illustrated river can feel like a field guide. Reuse the same control behavior under both. Keep branding quieter than the thing being played.

| Part | Starting point | Review it with |
| --- | --- | --- |
| Spacing | 4 within a control, 8 between peers, 12 between groups, 16 around the body | Rulers through the first and last usable edges. Tighten a whole group consistently if space is scarce |
| Text | Start at 14 for body, 13 for control labels, 12 for secondary detail. Use tabular digits for moving values | Long names, minus signs, decimal places, units, a full-scale reading and increased text size |
| Actions | Aim for at least 34 × 34 on desktop and 44 × 44 for touch. Count the actual hit area | Probe the center and all four corners, including the gap between adjacent keys. A painted icon can be smaller |
| Alignment | Keep intended common edges, centers and baselines within 1 px | Compare like with like. Give a bank one label height, one control row, one value line and one mapping row |
| State | Mark selection with a shape or underline as well as color. Keep focus independent | Selected, focused, pressed, disabled, bypassed, mapped, receiving signal, forced colors and a destination pulse |
| Feedback | Reserve space for the longest status and live number | Hover Next, switch scenes, activate a route and move from 9.9 to 100.0 without shifting another target |

Use the title bar for window controls. Reserve its fixed buttons first. Allow the scene name and then the title to shorten with full text available on focus and touch. In Explorer, distinguish the persistent selected row from a brief reveal pulse. Keep focus visible when the keyboard moves into details. Avoid a permanent yellow outline on ordinary windows.

### Put a ruler through the bank

![Drop with a 10.8 px socket offset, an aligned alternative and a dimensioned 270 degree dial](reviews/ui-atlas/plates/geometry.webp)

At desktop width, the LFO A centers in [Drop](reviews/ui-atlas/1420/drop.webp) are at y **302.1, 312.9 and 302.1** relative to the window. Release height wraps. Reserve two lines for the entire group or widen the bank. Avoid a one-off negative margin on the middle dial. Recheck with a longer translated label.

Compare resting controls first. Test selected and pressed states separately. The [WF-33 keys](../src/ui/styles/wf33.css) sink 2 px by design and [Video Router keys](../src/ui/styles/video-router.css) sink 3 px. Their neighbors should stay put.

The [shared rotary](../src/ui/styles/rotary.css) defaults to a 70 px square. Its wheel is 84% of the diameter. Draw the tick arc, pointer and circle about the same center. The default sweep runs from −135° to +135° in twenty 13.5° intervals. For a normalized dial position *p*, the angle is −135° + 270° × *p*. Use the control's own mapping for logarithmic ranges and musical detents. A calibrated neutral belongs at noon when the scale calls for it.

Do the same construction for a custom face. [PX-24's panel dial](../src/ui/panel-dial.ts) uses an 80-unit drawing with eleven ticks at 28° intervals from −140° to +140°. Keep this scale intact. Check both end stops, noon and the pointer's clearance from the value, pin and sockets. A larger invisible drag area must never steal the neighboring button.

For a curved slider, test the ends and the midpoint of the arc with the pointer just inside and outside the hit area. The [shared arc slider](../src/ui/styles/arc-slider.css) paints a 1 px rail and uses a 26 px hit stroke, widened to 44 px on coarse pointers. Measure those separately.

### Give actions an owner

![Measured ALT4R reset positions and proposed Shape detail with both actions on one line](reviews/ui-atlas/plates/altar.webp)

In [ALT4R's Monolith view](reviews/ui-atlas/1420/monolith.webp) the left and right commands sit at y 569 and 594.5. Both are centered in their own columns. Together they look stranded. The proposed Shape detail puts both commands beside the values they affect. **Restore proportions** restores the three default dimensions. **Reset shape** also restores Bevel, Turn and Lift. Leave Surface, Light and Motion untouched.

Center a defining control such as the [PUREMOODS](reviews/ui-atlas/390/puremoods.webp) dial or a symmetrical preview. Attach an ordinary command to its group. When four controls stop fitting, try two rows of two before accepting three plus a lonely fourth. A full-width final Mix fader can be intentional if it clearly owns the output.

## Keep one value in one place

![Tape speed selector and dial measured against a proposed 374 px transport face](reviews/ui-atlas/plates/tape.webp)

[Tape](../src/ui/tape.ts) already uses one key for the menu and dial. The problem is the distance between them. At 374 px wide their centers are 1,070.1 px apart vertically. The [full deck](reviews/ui-atlas/374/rack-tape.webp) makes the reach visible.

**Try the proposed Transport face.** Pick 7.5 IPS. Type 8. No standard stop should stay lit. Undo once. The 7.5 key and exact value must agree. Drag through intermediate speeds. The program becomes Custom. Bypass and restore the deck with speed intact. Check the result at matched levels.

Keep recorder and tape stock together with their dependent choices. Give the valves, tone and service settings complete, reachable views. Retain meter state, the bypass indication and access to routing on each view. At 304 px, five 44 px targets plus four 4 px gaps need 236 px before padding. If the labels cannot fit, use a single labeled snap action beside the dial.

## When a selector really does change a dial

![Proposed Master EQ showing Edit Side, band 4 and adjacent frequency, gain and Q](reviews/ui-atlas/plates/equalizer.webp)

The [current flat Stereo EQ](reviews/ui-atlas/944/rack-eq.webp) has Band and Gain beside the plot and Frequency among the global controls. The [older Mid/Side layout](architecture/tideglass/after-390.jpg) also shows copy and reset menus. These are different states. The drawing illustrates a proposed Mid/Side edit.

1. **Enter through Mixer.** Select Master and reveal an existing equalizer. Opening the editor preserves power, level, playback and routing. Changing processing mode is a sound edit.
2. **Choose Side, then band 4.** Use the graph or the matching numbered key. Mark the edited trace with a solid line and label the other. A selector may retarget the group only when name, value, range, unit, mapping and live result all follow the same object.
3. **Raise Gain.** Keep Frequency and Q beside it. A shelf without Q can leave a labeled space. Keep global Trim and Mix separate. Solo Side and Solo band 4 are distinct audible actions.
4. **Visit Mid and come back.** Verify the edit survived. Undo after switching views. A held gesture must finish against its original band or cancel safely. Never send its remaining motion to a new selection.
5. **Try the phone.** Stack Edit, plot and band controls above global settings. Keep the selected band visible while changing a value. Copy and swap name the affected curves. Moving focus through the choices leaves the signal alone.

The same rule applies to [WF-2080](reviews/ui-atlas/320/wf2080.webp). Select a layer, identify the parameter under Value, edit it and return to the first layer. The selected key, units and target must agree throughout.

## Make a playable diagram tell the truth

![Three proposed HEADWORKS screens showing mode selection, a moving gate and a settled blade](reviews/ui-atlas/plates/headworks.webp)

[HEADWORKS at 390](reviews/ui-atlas/390/headworks.webp) opens with a 547 px tall window. Its Gate type select starts at y 861.9 in the scrolled content. [Choosing a different type](../src/ui/headworks.ts) also enables the mechanism. Tell the player that before the tap. Keep the two modes beside the gate and preserve the opening when the selected mode changes.

The request, the physical blade and measured flow can be three different things. Label all three. Let a player use the orange drag target or the number. Once the blade settles, try raising it above the free crest in sluice mode. Explain the limit beside the measurement. The diagram belongs in the app. Leave the actual waterfall free of handles.

## Make mapping familiar everywhere

Use the [shared parameter routes](../src/ui/parameter-routes.ts). Show the base value, active source, range and live reading separately. Keep A–D and SC in the same order. Five full touch sockets need 236 px with 4 px gaps. On a narrow dial, show a visible assignment summary and a Map key that reveals the full row across the group. Keep the source and target visible while editing the range.

Offer direct mapping and destination search over the same route. A quick Source choice should never create a second mapping workflow. Use the same interaction for LFOs, sidechains, Sens0R and Octopus where applicable. Preserve their different signal types. A visual event reaches audio only through an explicit [Sens0R connection](audio/SENSOR.md).

**Check the whole journey.** Map one source, change the depth, add a second source and disconnect the first. Verify the second survives. Remove it, undo, save, reload and switch scenes. The base value, displayed owner and active connections must follow the selected scene. Respect a muted strip throughout.

## Test the edges

![Three 320 px views with collisions in Designer and PAN•FORD and narrow WF-2080 keys](reviews/ui-atlas/plates/compact.webp)

Measure the **panel** as well as the viewport. A 390 px phone often gives a 374 px window. A nested module gets less. Try each layout threshold and one pixel on either side. For example, [Tape](../src/ui/styles/tape.css) changes its layout around 678, 332 and 212 px. Use the actual component container for each rule.

- **First move.** Watch someone new find one result without coaching. Then ask a returning player to repeat it precisely. Record menu opens, unintended writes, wrong targets and time to the intended result. Ask what they would try next.
- **Pointer and touch.** Drag, make a small accidental movement, cancel, scroll past a pad and try the last item in a long list. Keep one obvious scroll owner per region. Reserve space for fixed footers and the software keyboard. Hit-test against the painted topmost element. On a [dial that allows vertical scrolling](../src/ui/rotary.ts), scroll without changing the value. Drag sideways from an exact typed value and check for a jump. Try Shift for fine adjustment.
- **Keyboard.** Tab through in visual order. Use arrows, typed values, Enter and Escape. Dismiss an already selected picker and return focus to its trigger. Keep visible labels, accessible names, units and current values consistent. Make help for disabled actions reachable.
- **Motion.** Hold a note and automate through zero. A theme change preserves focus and playback. On a scene change, finish or cancel the old gesture before rebinding the controls. Verify the incoming scene owns the next edit. Show delayed effects such as **Next throw** or **On export** before editing. Repeat with reduced motion and at increased text size.
- **Implementation.** Start with [SettingsPanel and FlowSlider](../src/ui/fields.ts), [FacePicker](../src/ui/face-picker.ts) and [StudioTabs](../src/ui/studio-tabs.ts). Bind graph, exact entry, pin, route, undo and Explorer to one registry key. Keep the authored configuration out of local view state.
- **Proof.** Pair before and after captures at the same sizes and state. Include the selector open, longest label, active mapping and final item. Compare left edges as in the [Sens0R layout test](../tests/sensor-device.mjs) and centers as in the [atlas example](reviews/ui-atlas/README.md#repeat-an-alignment-check). Then listen or watch the actual result. A screenshot cannot verify signal routing, audio quality, live rendering or input latency.

Use the [atlas](reviews/ui-atlas/README.md) to find the nearest existing example. A good review ends with a player who can explain what changed, put it back and do something surprising with it.

# What Ableton Live teaches us about editing in WaterfallSim

**Keep the thing being edited in sight.** A musician should be able to select Chant, see what feeds it, hear it, open its EQ and return to the instrument without losing the strip. A colorist should be able to do the same with Waterfall, its palette amount and a mask. Each editor needs to answer three questions before the next click.

1. **What am I editing?** Name the owner and device together, such as **Chant / EQ** or **Waterfall / Palette amount**.
2. **What will change?** Give browsing, continuous adjustments, switches and commands different appearances. Show the scope of a preset before it takes effect.
3. **Why can’t I hear or see it?** Put the signal, resulting amount and first blocking condition beside the relevant control.

This is a design study for 1.3, dated 20 December 2026. The recommendations and test targets below are proposals. I compared the Live 12 online manual with screenshots in Ableton’s [30 April 2026 PDF](https://cdn-resources.ableton.com/resources/pdfs/live-manual/12/2026-04-30/live12-manual-en.pdf#page=1), interviews, WaterfallSim source and the existing [1.3 workflow study](WORKFLOWS-13.md). PDF links identify the exact figures inspected. The online edition has different chapter numbers. This review involved no hands-on Live session, listening trial or new participant test.

[Live examples](#how-live-makes-a-dense-interface-readable) · [Interaction contract](#proposed-interaction-contract) · [Mixer](#mixer-and-device-workflows) · [Color](#color-as-a-material-mixer) · [Input](#input-as-a-signal-path) · [Explorer and Lit](#explorer-and-shared-lit-controls) · [Release checks](#release-checks)

## What the existing controls tell a first-time user

| Evidence in the 1.3 captures | Decision a person has to guess |
| --- | --- |
| [Desktop Mixer](../../reports/audio-1.3/01-mixer.png) shows Chant as a strip name and again alongside Output EQ and Mixes. The strip foot shows either **+ In** or **On**. | Which Chant opens its sound, which one brings it in, and does On mean I can hear it? |
| [Narrow Mixer](../../reports/audio-1.3/05-mixer-390.png) spends the first screen on Master, strips and five rows of section, preset, mode, command and display controls. The EQ graph is below the edge. | Which controls change the sound, and where can I see the result? |
| [Return A](../../reports/audio-1.3/04-return.png) shows a row of destinations above a similar row of source names, Solo and Clear sends. [Glue](../../reports/audio-1.3/07-glue.png) presents detector buttons, a selector and a numeric detector slider. | Will selecting Falls inspect a channel or change its send? Which detector control has priority? |
| [Color](../media/print-curve.png) puts Tone in the first row, Silver print in the second, Reset tone at its end and the global Color mix underneath the graph. | Which choice opens a page, which replaces the curve, and will the result affect a selected material or the entire picture? |
| [Simulation / Sound](../../reports/audio-1.3/06-sound.png) gives Connect mic the strongest emphasis. Two meters and Animate the falls appear before the full Test quiet audio action. | Can I test a file silently? Does a moving meter mean the water is connected? |

The [existing study](WORKFLOWS-13.md#evidence-and-limitations) counted 151 visible button centers at 1440 × 900 and 59 at 390 × 844. Those counts include legitimate repeated strip controls. The stronger evidence is the recorded sequence where the same strip led back to Output EQ, an apparent test wrote settings and routes, and commands removed the focused element. Count wrong predictions, unintended writes and lost positions before optimizing button count.

## How Live makes a dense interface readable

### The overview and the editor have different jobs

**A track is the address.** In the [Arrangement mixer figure, p. 381](https://cdn-resources.ableton.com/resources/pdfs/live-manual/12/2026-04-30/live12-manual-en.pdf#page=381), track names repeat across columns, matching controls line up horizontally and the two returns and Main occupy the right end. The [detail on p. 383](https://cdn-resources.ableton.com/resources/pdfs/live-manual/12/2026-04-30/live12-manual-en.pdf#page=383) calls out the meter, volume, pan, activation, solo and arm as distinct controls. Live’s [mixer sections](https://www.ableton.com/en/live-manual/12/the-mixer/#accessing-the-mixer) can be shown or hidden together. Preserve the horizontal comparison between channels. A single **Show sends** preference can expose the same rows across all strips.

**The detail follows the selected track.** [Device View](https://www.ableton.com/en/live-manual/12/working-with-instruments-and-effects/#device-view) belongs to a track. In the [stacked view, p. 431](https://cdn-resources.ableton.com/resources/pdfs/live-manual/12/2026-04-30/live12-manual-en.pdf#page=431), a note editor remains above the processors. The [signal meters on p. 435](https://cdn-resources.ableton.com/resources/pdfs/live-manual/12/2026-04-30/live12-manual-en.pdf#page=435) sit between devices. A person can follow the sound and find where it disappears. In WaterfallSim, keep strips, one selected device and a visible route summary. A full, freely reorderable chain would promise signal paths the engine may not support.

**Selection stays beside the graph.** Live’s [Chain List](https://www.ableton.com/en/live-manual/12/instrument-drum-and-effect-racks/#chain-list) supports moving through chains with the arrow keys. The [two zone figures on p. 467](https://cdn-resources.ableton.com/resources/pdfs/live-manual/12/2026-04-30/live12-manual-en.pdf#page=467) keep names and switches on the left while the right-hand display changes between key and velocity ranges. Borrow the alignment for materials and mask ranges. Live’s zones filter musical events. WaterfallSim’s materials identify surfaces. Live can [select a processing chain automatically](https://www.ableton.com/en/live-manual/12/instrument-drum-and-effect-racks/#auto-select). In a continuously moving waterfall, activity should light a meter and leave the user’s selection alone.

### Browsing, trying and replacing have separate meanings

The [sample preview, p. 118](https://cdn-resources.ableton.com/resources/pdfs/live-manual/12/2026-04-30/live12-manual-en.pdf#page=118), places a waveform beneath a highlighted file. The [instrument](https://cdn-resources.ableton.com/resources/pdfs/live-manual/12/2026-04-30/live12-manual-en.pdf#page=121) and [individual drum pad](https://cdn-resources.ableton.com/resources/pdfs/live-manual/12/2026-04-30/live12-manual-en.pdf#page=122) examples show a distinct swap mode and the destination in context. Live’s [current preset instructions](https://www.ableton.com/en/live-manual/12/working-with-instruments-and-effects/#hot-swapping-presets) use arrows to browse and Enter or double-click to load. Automatic replacement on selection is an optional configuration. Escape exits swap mode. It makes no promise to restore earlier loads.

There is a second precedent. Live’s [Macro Variations](https://www.ableton.com/en/live-manual/12/instrument-drum-and-effect-racks/#macro-control-variations) separate storing, selecting, launching and overwriting. The [figure on p. 476](https://cdn-resources.ableton.com/resources/pdfs/live-manual/12/2026-04-30/live12-manual-en.pdf#page=476) puts launch and overwrite at opposite ends of a named row. A prepared performance can benefit from immediate launch. A library of unfamiliar presets needs a visible destination and consequences first.

### A graphical device can expose depth in a small space

| Inspected example | Transfer to WaterfallSim |
| --- | --- |
| [EQ Eight, p. 565](https://cdn-resources.ableton.com/resources/pdfs/live-manual/12/2026-04-30/live12-manual-en.pdf#page=565) puts the selected filter’s frequency, gain and Q on the left, a plot in the center, numbers and filter shapes below, and Mode and Edit at the right. The pictured mode is Stereo. The [manual](https://www.ableton.com/en/live-manual/12/live-audio-effect-reference/#eq-eight) specifies two visible curves and one editable curve in split modes. | Give the graph priority. Keep ownership, processing mode and edit lane legible while selecting a point. One cluster of precise controls follows that point. |
| [Compressor, p. 546](https://cdn-resources.ableton.com/resources/pdfs/live-manual/12/2026-04-30/live12-manual-en.pdf#page=546) shows the drum source and filter alongside the response. [Glue, pp. 574–575](https://cdn-resources.ableton.com/resources/pdfs/live-manual/12/2026-04-30/live12-manual-en.pdf#page=574) keeps its reduction needle above threshold and makeup, with sidechain controls in an optional section. | Use the meter to answer how hard the device is working. Keep the chosen trigger, threshold, timing and blend in sight. Let a fixed detail area handle specialist controls. |
| [Envelope Follower, p. 799](https://cdn-resources.ableton.com/resources/pdfs/live-manual/12/2026-04-30/live12-manual-en.pdf#page=799) overlays a smooth line on the input trace. Its [expanded mapping list, p. 800](https://cdn-resources.ableton.com/resources/pdfs/live-manual/12/2026-04-30/live12-manual-en.pdf#page=800) pairs each destination with a range and removal control. [Modulation and Remote Control](https://www.ableton.com/en/live-manual/12/max-for-live-devices/#envelope-follower) differ in whether the original control stays editable. | Keep a small input and response display visible while editing target amounts. Distinguish a stored base value from a moving result. A moving trace alone proves no destination is connected. |

### Help, practice and the limits of this precedent

Live’s [Info View](https://www.ableton.com/en/live-manual/12/first-steps/#info-view) explains the pointed-at control in a [dedicated area, p. 29](https://cdn-resources.ableton.com/resources/pdfs/live-manual/12/2026-04-30/live12-manual-en.pdf#page=29). Its [status bar](https://www.ableton.com/en/live-manual/12/live-concepts/#the-status-bar) carries current values and errors. [Keyboard navigation](https://www.ableton.com/en/live-manual/12/accessibility-and-keyboard-navigation/#device-view---alt-4-win--option-4-mac) groups devices, then gives access to their controls. Ableton [documents accessibility gaps](https://help.ableton.com/hc/en-us/articles/11762577169948-Accessibility-in-Ableton-Live-FAQ) in complex devices. For the browser, provide a visible result, a focusable explanation and a precise alternative to every graph gesture.

Three examples help decide how much complexity to expose.

- In [Ableton’s kick and bass example](https://www.ableton.com/en/live-manual/12/live-audio-effect-reference/#sidechaining-in-dance-music), the compressor sits on the sound being reduced and the kick drives it. A low-pass filter can pick out the kick from mixed drums. Use two sentences in Glue, such as **Reducing Chant** and **Following Input · Bass**. Only offer signals the engine exposes.
- In [un ctrl’s performance account](https://www.ableton.com/en/blog/joining-forces-un-ctrls-fusion-of-dance-visuals-and-sound/), a dancer could trigger many changes with one gesture. The collaborators also deliberately isolated a single sound for parts of the piece. They used separate visual software. Start with one verifiable link, such as a beat moving Spray. Preserve explicit multi-target scenes for rehearsed work.
- [Ableton’s effects designers](https://www.ableton.com/en/blog/live-10s-new-effects-look-behind-scenes/) describe early Echo testers wanting access to subtler parameters and Drum Buss developers adjusting the controls after feedback. Keep depth reachable through a named detail section and search. These accounts describe particular projects. They provide no measured success rate for this interface.

## Proposed interaction contract

### Put each decision in one place

Keep a stable group of named window launchers for **Explorer**, **Color**, **Input**, **Mixer** and **Macros**. Separate the scene chooser and playback controls visually and structurally. A launcher reveals or focuses its window and reports whether it is open. Preserve existing shortcuts, alternate search terms and a separate close control. When space runs out, use a labeled **Tools** menu for lower-priority launchers. Keep their order predictable. A long scene title or a connection error must never push a launcher to another row.

| Intent | Appearance and input | Permitted consequence |
| --- | --- | --- |
| Navigate | An underlined tab for sibling views, a named strip header for a channel, a path link for a search jump | Select, reveal or focus. Repeating selection leaves the editor open. No playback, capture, settings patch or undo entry. |
| Select an edit target | Mark the material, band, stop or curve with an outline, name and selection state. Show effect activity separately. | Retarget the detail controls. An inactive band stays inactive. Selecting a strip never clears a mute. |
| Change a setting | A scored knob or fader with value and unit, a labeled choice field for modes, a stable switch for Mute, Solo or Bypass | Write the named field live. One drag produces one undo step. Show coupled changes before applying them. |
| Browse a preset | One inset **Preset** field per scope. A list shows a highlighted candidate and a separate current value. | Navigate candidates and inspect a proposed change. Escape cancels pending work. |
| Issue a command | A button with a verb and object, such as **Apply EQ**, **Clear solos** or **Connect mic**. Put reset and overwrite in a labeled menu apart from routine edits. | Perform the named action once. Keep focus on the action or restore it to the originating field. |
| Observe or compare | Plain text, meter or trace for status. Mark temporary controls **Hold original** or **Listen to Side**. | Monitoring has a visible end condition. It never creates a saved setting or silently becomes a persistent bypass. |

Use [tab and panel semantics](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) for true view switches, [button semantics](https://www.w3.org/WAI/ARIA/apg/patterns/button/) for commands and pressed states, and [slider conventions](https://www.w3.org/WAI/ARIA/apg/patterns/slider/) for values. Reserve selection emphasis for the current owner, a separate checked mark for a live switch and an independent focus outline. A status word such as **Muted** should never be a disguised navigation button.

### Keep controls still

In the inspected [window styles](../../packages/waterfall-core/src/ui/styles/studio-window.css), the section has a maximum height and its entire body scrolls. The [window component](../../packages/waterfall-core/src/ui/studio-window.ts) fits the window to the viewport on observed size changes. A taller device near the bottom edge can therefore move the title bar. Wrapping [mixer rows](../../packages/waterfall-core/src/ui/styles/mixer.css) can move the device without moving the window. Test both positions.

Use a viewport-bounded window size for each tool, retained while its contents change. Reserve the title, overview, device header and status line. Let detail scroll inside the remaining area with a stable scrollbar gutter. Refit for viewport changes, deliberate moves, folds or resizing. Keep a long explanation in a popover or the scrollable detail. Reserve the same height for a blocked state, an active state and an error.

| At a wide desk | At a narrow or short window |
| --- | --- |
| Scroll the strip bank horizontally, with a stationary Master on the right. Put the selected device below. Keep the meter, graph and most-used controls visible together. | Place a compact Master above the scrolling bank. Use a short strip view and a pinned owner name. Give the graph space before advanced controls. Keep the same order and values when the layout changes. |
| Keep common device controls in stable columns. Reserve the Q or gain slot with an explanation when a shape cannot use it. | Use a named device chooser and stack the graph above its selected controls. A deliberate expand action can use the detail area. At very short heights allow an intentional fold of the overview while retaining the owner. |
| Preserve a separate scroll position for each editor and strip bank. | Scroll only the minimum necessary on an explicit search jump. Do not recenter the bank after a knob edit, mapping or live meter update. |

Maintain pointer capture on the original parameter through a drag. Keep the hit area fixed even when units, negative signs or precision change. Update live values next to the control without replacing the focused node. A pending source load, a new meter peak or a different preset match cannot retarget a gesture. A scene replacement cancels stale work.

### Give every preset a visible destination

The [shared recipe component in 1.3](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/7e4e416/src/ui/recipes.ts) combines a base and patch, handles preserved fields and dispatches an edit. The [hint helper](../../packages/waterfall-core/src/ui/parameter-help.ts) summarizes example fields. Build the preview from the same resolved change the command would apply, including defaults, preserved settings, dependent edits and existing routes. Compare against authored values, outside the live modulation frame.

1. Opening the field identifies the target and current preset or **Custom**. Arrow keys, a single click and a native selector’s change event update only the candidate. The summary says what changes and what stays. Show details on demand, including exact old and new values.
2. Only **Apply** commits. Enter on the focused Apply button is equivalent. A named, temporary audition may be offered when the original state can be preserved. Mark any effect on active recording. Without a reversible audition path, use the change summary alone.
3. Bind the candidate to the scene, owner and device where browsing started. Cancel it on an owner change. If an intervening edit changes the proposal, refresh the summary before accepting it. A no-op writes nothing.
4. Commit and undo the entire change as one gesture. Preserve the undo record outside the editor across navigation and folding. Undo after leaving the editor reverses the patch without pulling focus back. Keep **Undo** and **Reset** in different positions. Scope history to the scene it belongs to.

| Candidate | Example of visible scope, verified against the 1.3 model |
| --- | --- |
| Wide banks | **Master EQ · Replaces both curves. Mid/Side, width 118%, trim −3.8 dB.** The [preset builder](../../packages/waterfall-core/src/sim/eq-presets.ts) starts with all EQ defaults, including the hidden lane. |
| Wide valley or Sunken orchard | **Channel balance · Dry, pan and room on 15 sources. Keeps EQ.** The [workflow comparison](WORKFLOWS-13.md) shows that a sound preset such as Sunken orchard can instead replace Master EQ. Flag that change explicitly and offer **Keep Master EQ** where supported. |
| Fast water | **Shared mask · Resets height and wetness, sets minimum speed to 4 m/s and feather to 2 m/s.** Include inversion and affected followers in the preview. [Mask recipes](../../packages/waterfall-core/src/sim/color-recipes.ts) begin from the full range. |
| A visual response | **Detector + picture + mappings.** Show exact target names, amounts and protected manual connections. Count destinations separately from changed settings. The [Afterimage case](WORKFLOWS-13.md) changed 43 top-level fields from the tested starting state. Recompute the count for the current scene. |

## Mixer and device workflows

### Hear one instrument, then process it

Start with the [15 source identities](../../packages/waterfall-core/src/sim/strip-catalog.ts), Return A, Return B and a pinned Master. Replace the long row of unrelated section names with a selected strip and its available devices. The strip header selects that owner. An explicit EQ target opens that owner’s EQ even on a second click. Device activation is separate. Keep global playback, tempo and sound preset scope outside the strip. Master owns final level, output meters and processing for the combined signal.

**First listen.** Open Mixer, choose Chant and see **Playback off** and **Chant level 0%** together. Start playback explicitly. Raise **Chant level** in the instrument to 20%. If another solo blocks it, show **Only Bells is soloed**. Solo Chant to join the solo group, then clear solos in the persistent solo status area. Mute Chant to silence it without discarding its level. Starting playback while using a mic must explain the conflict first. No step needs a disappearing **+ In** button.

**Routing.** Label the source fader **Dry** and its meter **Dry level**. The [mixer graph](../../packages/waterfall-core/src/sim/mixer.ts) branches to direct sound, Room and two tape sends after channel processing and pan. Dry at −60 dB still permits an audible return. Mute closes all four paths. Live’s [Pre and Post choices](https://www.ableton.com/en/live-manual/12/the-mixer/#track-sends-and-return-tracks) and [solo defaults](https://www.ableton.com/en/live-manual/12/the-mixer/#soloing-and-cueing) differ. Teach the behavior here in plain language, especially additive solo and mute taking priority.

**Tape on Falls alone.** Raise **Falls → Tape A** on its strip. Inspect the incoming source list on **Return A / Tape** before changing its sound. If another source is present, name it and explain that it will hear the change too. Choose an unused return or a dedicated Falls insert if available. Keep a single editable send amount and jump to it from the return. A temporary disconnect must remember an exact −22.4 dB send. Keep reels, needles, speed reference marks and precise continuous entry. Label the meter tap. [Master presets can engage Tape at 100% while return presets retain routing](TAPE.md). Warn before committing the former.

### Make a Side edit safe

The [1.3 channel editor](../../packages/waterfall-core/src/ui/channel-tone.ts) uses three bands. The [full EQ](../../packages/waterfall-core/src/ui/equalizer.ts) covers Output and Input. The [channel binding work](../../packages/waterfall-core/src/sim/insert-design.ts) maps historic Bass, Mid and Air settings to bands A, C and F of a local EQ. Treat a full per-channel device as available only when its own parameter binding, audio processing, meter and reset all work. A missing channel capability must never open Master as a fallback.

```text
Chant / EQ               Preset   Custom ▾             Bypass  Off
Processing   Mid/Side ▾  Edit curve   Side ▾           Listen to Side
┌──────────────────────────────────┐  Band 4 · Presence · 3.10 kHz
│  Side ━━━    Mid ┄┄┄             │  Shape     Bell ▾      On
│  gain ↑       ● 4                │  Frequency     Gain       Q
│               frequency →        │  3100 Hz       +1.6 dB    1.0
└──────────────────────────────────┘
Width 100%     Gain scale 100%     Mix 100%     Output gain 0 dB
```

This sketch uses illustrative values. Show numbers on the graph and retain A–H as searchable aliases. A band keeps its identity when dragged past a neighbor. Separate four operations.

| Operation | Result |
| --- | --- |
| Set **Processing** | Stereo shares the primary curve. Mid/Side processes the average and half-difference. Left/Right processes the two channels separately. The two split modes reuse the two stored curves. Switching to Stereo retains the secondary settings. |
| Choose **Edit curve** | Only the selected lane accepts edits. Draw it solid and name the dashed reference. A search for a stored secondary field while in Stereo says **Stored. Inactive in Stereo.** Keep playback unchanged. |
| Edit a band | Horizontal movement changes frequency. Vertical movement changes gain where supported, otherwise Q. Offer a shape menu and exact entry. Retain unused gain or Q. A disabled band requires an explicit enable or a clearly stated enable-on-edit behavior. |
| Listen temporarily | Distinguish **Listen to Side** from isolating a frequency band and from soloing a strip. Explain that Output audition reaches recordings and Input isolation affects detection. End audition on release for a hold, Escape, lost focus, owner or mode change, fold or close. Keep ordinary strip solos intact. |

These distinctions follow the local [EQ guide](EQ.md), [field model](../../packages/waterfall-core/src/sim/equalizer.ts) and [signal graph](../../packages/waterfall-core/src/sim/eq-graph.ts). With equal left and right samples, Side is silent. Tell the user **No stereo difference at this input** when measurement supports it. Avoid diagnosing a failed connection from a silent Side meter alone.

**Glue.** Put threshold and makeup around a reduction meter in dB. Keep ratio, attack, release, limit and mix within reach. Use a single **Follow** selector with Self, Input, frequency bands and available scene signals. Report **Input unavailable · compression bypassed** separately from **Input below threshold**. [Detector low cut](../../packages/waterfall-core/src/sim/glue-design.ts) applies to Self. Preserve continuous Auto release and level matching amounts when offering quick values.

## Color as a material mixer

The earlier walkthrough sent people from Effects to Mask and back. The revised [Color editor](../../packages/waterfall-core/src/ui/color-console.ts) keeps one selected material and [spatial sends](../../packages/waterfall-core/src/ui/zone-sends.ts) stay with each effect.

| Stable region | Proposed contents |
| --- | --- |
| Material strips | Keep [Sky, Stone & structures, Vegetation, Pool & river, Waterfall, Spray & drops, Props & wildlife](../../packages/waterfall-core/src/sim/zones.ts) in shader order. A strip name selects a material. A visible **Faders control** field selects All color, Color EQ, Palette or a named effect. It changes the labels and parameter bindings in place. |
| Selected material | Keep hue shift, saturation and brightness on the selected material. Show **Waterfall / Palette amount** over its value. Provide precise entry on the original fader. A scope-marked link opens the shared palette in the adjacent editor without losing Waterfall. |
| Shared device | A persistent **Shared** heading owns the palette gradient, Color EQ bands, tone curve and mask ranges. Never imply that editing a stop or band changes just the selected material. Tone applies across the image. [Tints and effect sends have separate scope](../../packages/waterfall-core/src/ui/color-console.ts). |
| Mask and result | Show Height, Wetness and Speed as aligned ranges with min, max and feather values. Name which effects follow the shared mask. Keep **Follow mask** specific to the chosen effect. The mask preview and the final picture answer different questions. |

**Color just the waterfall.** Choose Palette as the fader assignment, select Waterfall and inspect its send. With Color mix 100%, Blend 50%, Palette mix 80% and the Waterfall send 50%, show **20% before mask**. This is a control multiplier. The [shader](../../packages/waterfall-core/src/gpu/zones.wgsl) also uses coverage, mask weight and neutral response. At zero, name the blocking stage and link to it. Do not automatically raise the master while dragging a local fader.

Choosing Waterfall leaves the other six sends intact. The live preview uses temporary display state. Any future command labelled Restore previous must restore a saved mix exactly.

**Sample safely.** Capture a swatch first and retain the intended destination. The [palette helpers](../../packages/waterfall-core/src/sim/color-recipes.ts) can replace the gradient, reset all seven palette sends, restore an omitted stop and raise an unrouted zero mix to 70% depending on the operation. Show only the applicable effects, then commit together. Escape restores the editor and its focus. A gray sample for a hue band should explain the neutral threshold.

**Limit Julia by motion.** Select Julia mix, set its master and material amounts, edit the shared Speed range in place, then raise Julia’s Follow mask. Keep all seven faders and the selected Waterfall visible throughout. Warn when another effect also follows that range. Bloom can spill across a boundary. A second scene needs a compatible A/B coverage mode. Surface these prerequisites from the [effect definitions](../../packages/waterfall-core/src/sim/zone-effects.ts).

## Input as a signal path

Give Input one window reachable from the toolbar, parameter mapping, Glue and search. Opening it, selecting a source candidate and granting access are distinct events. Show what the app is measuring, what it plays and what the next action will stop. A connected source can remain in use while a replacement is being chosen.

```text
Input   Audio file ▾     Choose file…      Measuring only     Disconnect
Detector input   −23 dB       Response   44%       Targets   1
                  signal and envelope over time
From              Moves                    Amount    Range     Live
Bass              Spray                    +40%      20–95%    68%
```

The values illustrate a layout. In the [current detector](../../packages/waterfall-core/src/sim/sidechain.ts), the input reading includes processing and trim. Label it **Detector input**. A true raw level needs its own measurement. Keep an envelope trace visible while choosing a destination. Give each row a named source, target, signed amount, range, live result and removal action. Clicking a target name reveals its real control.

**First connection.** Choose File, use the explicit file action and check a silent test. A test started from a disconnected state can use a clearly labeled local example. Isolate new test data from existing mappings and Glue. **Stop test** releases only test resources. No preset, audible monitoring, scene edit or permission prompt occurs from browsing. **Use input** activates the chosen source and identifies any existing connections that will resume. Add just Spray, observe the value move, then disconnect. Retain the route for reuse.

| Condition | Tell the user what to do next |
| --- | --- |
| Mic would stop playback, or playback would disconnect the mic | State the consequence next to the action before starting. A file is analyzed silently. Tab audio continues in the original tab. [Existing source behavior](WORKFLOWS-13.md#what-the-sound-tab-does-today) |
| Cancel, denial, no audio track, ended capture or failed decode | Name the failure and the source still active. Offer Retry or another source. Keep a working source until replacement succeeds where possible. Retire rejected or late streams and discard video immediately as in [tab capture](../../packages/waterfall-core/src/sim/sidechain-capture.ts). |
| No signal or below floor | Check that the original tab is playing audio or the mic is available. Show detector dB against Noise floor. Offer trim only where useful. An example signal cannot certify a microphone. |
| Meter moves but picture stays still | Distinguish zero targets, a different source lane, zero amount, zero depth, a collapsed or clipped range and a paused simulation. State **Moving 1 target** only when a relevant live result changes. |
| Water or generated Mix selected | Water bypasses audio EQ, cuts and external compression. Mix requires playback and bypasses external compression. Keep stored values in place with the reason. Independent scene followers may still run after disconnect. [Detector controls](../../packages/waterfall-core/src/sim/sidechain-design.ts) and [signal graph](../../packages/waterfall-core/src/sim/sidechain.ts) |

The baseline **Test quiet audio** writes detector settings and proposes four routes. A useful name is **Apply quiet input response**. Keep detector presets, suggested destinations and audiovisual looks distinct. Each needs its own scope summary. Protect existing manual connections, report skipped targets, and make resetting the detector independent of removing routes.

## Explorer and shared Lit controls

Keep search and Favorites in reach at the top of Explorer. A new user can browse the folders with a short description of each group. A returning user can search **Sun azimuth**, edit the result directly or follow the path. Preserve query, scroll and focus on return. A blocked path such as river velocity while linked explains the prerequisite without unlinking anything. The [study of the panel before it](../PARAMETERS.md#what-fits) measured a long scroll to sunlight and proposed categories. Test that approach with users before extending it to every group.

### One definition per setting

Compose metadata from [dial definitions](../../packages/waterfall-core/src/sim/dials.ts), [choices and switches](../../packages/waterfall-core/src/ui/catalog.ts), [locations](../../packages/waterfall-core/src/ui/paths.ts), [advice](../../packages/waterfall-core/src/ui/advice.ts), [device bindings](../../packages/waterfall-core/src/sim/insert-design.ts) and [routing capabilities](../../packages/waterfall-core/src/sim/destinations.ts). Keep stable keys for scenes, links, pins, automation and search. A definition needs a visible name, full accessible name, owner, primary path, type, units, valid range or choices, step, default, reset scope, effect, prerequisites and mapping support. Derive current value, live result and blocked reason at display time.

| Example key | Plain label and consequence | Context the UI must supply |
| --- | --- | --- |
| `flow` | **Flow rate** changes how much water crosses the lip, 0–24 m³/s in 0.1 steps. | Quick and search address one value. Show a separate live result while mapped. [Settings](../../packages/waterfall-core/src/sim/settings.ts) |
| `chainGain` | **Input trim** raises detector sensitivity, −36 to +48 dB in 0.1 steps. | A loudness adjustment belongs in Mixer. Include the active source and whether the response is saturating. [Detector](../../packages/waterfall-core/src/sim/sidechain-design.ts) |
| `audioMixChantDry` | **Chant · Dry gain** changes direct level, −60 to +6 dB in 0.1 steps. | Off at −60 dB. List any remaining Room or Tape paths. [Mixer](../../packages/waterfall-core/src/sim/mixer.ts) |
| `zoneSheetPalette` | **Waterfall · Palette amount** sets this material’s share, 0–100% in 0.1 steps. | Report the local value, shared Palette mix, Blend and Color mix. Mention masks separately. [Zone controls](../../packages/waterfall-core/src/sim/zones.ts) |

Use the same definition for the label, precise entry, help on focus or tap, disabled reason, preset diff and search result. A preset hint should explain its consequences even when no settings differ from factory defaults. Preserve an older technical term as a search alias when the visible name changes.

### Implementation order

1. **Separate navigation and edits.** Extend [StudioWindow](../../packages/waterfall-core/src/ui/studio-window.ts) with stable header, overview, scrollable detail and status regions. Store selection by window, owner, device, lane and band or material. Use distinct selection events. Only explicit edits enter the shared settings path. Keep undo outside disposable device views.
2. **Bind controls once.** Reuse [SettingsPanel and FlowSlider](../../packages/waterfall-core/src/ui/fields.ts), [ParameterBank](../../packages/waterfall-core/src/ui/parameter-bank.ts) and [the shared style foundation](../../packages/waterfall-core/src/ui/styles/README.md). Drive strip, knob, graph and exact entry from one key. Reuse keyed Lit children so meter updates do not destroy focused controls. Stop offscreen analyzers independently of audio processing.
3. **Unify presets and mappings.** Give recipe lists one candidate and apply path. Reserve a fixed line beneath the selected knob or fader for A–D and Input. Show a readable source name and signed amount. Offer a visible edit affordance alongside any long-press shortcut. Open [range editing](../../packages/waterfall-core/src/ui/route-range.ts) without expanding the strip grid. Keep [base and mapped values](../../packages/waterfall-core/src/sim/modulation.ts) distinct.
4. **Prove complete workflows.** Start with one material, one instrument and one external target. Extend through the same bindings to the rest of the catalog. Keep direct search and Favorites working across every move, including inactive lanes and renamed groups.

## Release checks

These are proposed acceptance tests. The [earlier automated checks](../UI-QA-13.md) cover many widths and search jumps. They do not establish comprehension.

| Exercise | Pass condition and test starting point |
| --- | --- |
| Repeat a title, tab, band, device or material selection. Browse and cancel each preset type. | Zero authored-setting or route differences, zero new history entries and no playback or permission request. Focus remains identifiable. [Discovery tests](../../tests/studio-discovery.mjs) |
| Apply a preset with customized Side values and a hand-made route. Navigate away, then undo. | The preview predicts every changed field and protected route. One undo restores the exact previous values and mappings. Delayed callbacks cannot edit a new owner. [EQ tests](../../tests/eq-panel.mjs) |
| Select another strip, change EQ mode, add a route, toggle solo, show an error and run a meter. | At a fixed viewport and scroll position, compare bounding boxes before and after each action. Allow at most 1 CSS pixel of rounding drift for the window, strip headers, unchanged fader rails, device header and mapping triggers. Keep the active element connected. [Window tests](../../tests/studio-windows.mjs) |
| Shape Julia with speed. Sample Waterfall, cancel, apply and undo. | No trip to a separate mask page. Selection and scroll persist. Canceled previews leave saved and exported settings intact. Verify seven sends, shared gradient and any automatic mix change. [Color tests](../../tests/color-browser.mjs) |
| Test identical channels, opposite polarity and a single active ear. | Identical channels yield silent Side, opposite polarity yields silent Mid, and a left-only change in Left/Right leaves the right signal alone. Editing Side leaves the Mid curve and other owners unchanged. Audition always ends. [Audio checks](../GUIDE.md#check-the-sound) |
| Cancel sharing, deny access, share no audio, end a track, pause or set depth to zero. | Give the right reason and recovery. Test data never reaches speakers, recordings or live routes. Confirm that discarded tracks stop and old mappings survive disconnect. [Sidechain tests](../../tests/sidechain-browser.mjs) |

Run at 1440 × 900, 1366 × 768, 390 × 844, 320 × 568 and 568 × 320, plus 200% zoom, long labels, keyboard-only, touch and forced colors. Aim for at least 24 × 24 CSS pixels per discrete target, larger for frequent touch actions. Provide single-pointer alternatives to dragging, including precise values for plot axes and range handles. See W3C’s [target sizing exceptions](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) and [dragging guidance](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html).

Finally, ask unfamiliar listeners, visual performers and experienced mixers to predict the next change before acting. Use goals such as “Make only the spray react to this file,” “Keep the sky unchanged” and “Brighten the stereo difference on Chant.” Record the first choice, wrong-owner edits, unexpected playback or image changes, unassisted completion, recovery and time. Use the [local study’s proposed gate](WORKFLOWS-13.md#test-the-plan-before-shipping) of four out of five per relevant group and no destructive scope mistakes. Treat small groups as a release check, with human validation still pending.

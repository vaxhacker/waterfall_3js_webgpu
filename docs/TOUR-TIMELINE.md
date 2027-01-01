# A wide timeline for Tours

**WaterfallSim design study · December 2026** · [The current editor](reviews/PLAY-28.md#play-from-the-ruler) already has a seekable ruler, clips and camera moves. The expanded timeline in the [1.5 release plan](release/ROADMAP.md#15) is a design study. The mockups below describe proposed changes.

**The timeline arranges scenes.** Keep the compact editor as the default. In **Tours → Edit tour**, stretch the thumbnail strip across the bottom of the window. Show the playhead, scene order, holds and transitions. Pull a scene’s right edge to change Hold or select its striped join to shape the exit. Returning to the compact strip preserves the draft and selection.

**Motion works today.** A scene can move its own sliders with LFOs, envelopes, sidechain input and macros. Try **Macro Sessions** to see two faders move at different rates. To save movement in a tour, tune a scene and choose **+ Current settings**. That preserves its settings and routes. Live inputs depend on the source at playback. [Guide to tour cues](GUIDE.md#build-a-tour).

**One design question remains open.** A director might want mist to peak exactly five seconds into Victoria Falls. An optional envelope belonging to that one visit could do this. Keep the main timeline free of parameter lanes. The separate [envelope study](#optional-scene-envelope) explores this case. Neither editor is part of 1.4.

[![The Edit tour panel sits above a wide dock with three waterfall scenes. The selected two-second Fade has a balance handle one quarter of the way across.](TOUR-TIMELINE.webp)](TOUR-TIMELINE.webp)

*The waterfall stays paused behind [Edit tour](../renders/Sequence.webp). Moving the strip gives this 30-second tour 1,200 pixels of ruler space, up from about 460 inside the panel.*

## Arrange three falls in 30 seconds

Append a preset with **+ Scene** or a custom snapshot with **+ Current settings**. Drag the dots to an insertion line or use the existing up and down buttons. The scene takes its settings, wait and exit with it. Later scenes move to close the gap.

| Tour time | Hold | Transition after the hold |
| --- | --- | --- |
| 0–10 s | Multnomah Falls · 8 s | 1 s out + 1 s in. Soft morph crossfades two live waterfalls. |
| 10–22 s | Victoria Falls · 10 s | 0.5 s out + 1.5 s in. Fade reaches black at 20.5 s. |
| 22–30 s | Latourell Falls · 8 s | Loop is off. Keep the last exit saved but inactive. |

**Lengthen a fade.** To slow Latourell’s entrance, select the Fade on its left. Victoria owns that join. Its **Out** and **In** fields light up. Set In to 2.5 s and Latourell’s hold starts at 23 s. The show now lasts 31 s. Open [Fade controls](../packages/waterfall-core/src/ui/morph.ts) for color and curves.

**Rebalance a fade.** Undo, then drag the enlarged split to the middle. Out and In become 1 s each. Latourell still starts at 22 s. The split keeps the total fixed and each side within 0–10 s. The same fields time the two halves of a morph. Each join adds its length once. There are no implicit opening or closing fades.

**Shorten a scene.** Pull Victoria’s right grip back to 6 s. Its 2 s join stays intact. The total becomes 26 s.

## Optional scene envelope

**Research only.** Open this editor on a selected scene if the user needs exact choreography. Keep one parameter in view, local time from zero to the end of that hold, and no new tracks on the tour. The earlier wide mockup below illustrates how one parameter could change across three scenes. It is a comparison for the design study.

Select **Victoria Falls** and choose **Mist density** for its scene envelope. Keep the units and limits of the real slider. Preview its current value. Closing the editor should retain the points.

[![One Mist density lane lines up with all three scenes. The selected diamond at 15 seconds is 5 seconds into Victoria. Its editable base is 120 percent.](TOUR-AUTOMATION.webp)](TOUR-AUTOMATION.webp)

*Solid lines connect editable points. Multnomah eases from 27% to 67%. The player computes the striped joins, including the drop under black. Latourell inherits 38% from its preset.*

1. Select Victoria. Click the ruler to inspect a time without writing. At local zero choose **Add point** and set **Base** to 60%. Add 120% at 5 s and 80% at 10 s. Points belong inside a hold, including its endpoints.
2. Select a diamond to move it with **Scene time** and **Base**, or drag it between its neighbors. **To next** offers Linear, Smooth or Step. Leave both ramps linear. The peak is 15 s into the tour. Shortening Hold to 6 s moves it to 3 s in the scene and 13 s in the tour.
3. Choose **Delete point** to remove a key. Deleting the last one restores the underlying control. Undo reverses one gesture at a time.

If the first edit is away from zero, automatically pin the original base at zero too. Extend the outer values to the edges. At an occupied time, select the existing point.

The cursor previews programmed values. Water and live signals depend on earlier frames, so use **Play tour** to judge motion from the start. Restore the draft, selection and zoom on reopening Tours. **Save** stores the tour in this browser.

## Which value reaches the waterfall?

**A curve sets a slider’s base. Live routes still act on it.** Show the base in the editor and a separate measured live value in Explorer. Never feed the moving result back into a point.

| When controls meet | Proposed rule |
| --- | --- |
| Macro and child | Resolve the [macros](../packages/waterfall-core/src/sim/macros.ts) for each scene. Apply the macro curve, its routes, then its captured mapping. A curve on a linked slider replaces only that assignment. Victoria’s **Whitewater** can still move spray, foam and plume height while Mist follows its own curve. |
| LFO and sidechain | Keep the [current mixer](../packages/waterfall-core/src/sim/modulation.ts). Absolute ranges replace their share of the base. If their absolute weights total 100% or more, normalize the mix and flag **Base fully overridden**. Then apply relative routes and clamp. A silent absolute route can still select a range endpoint. |
| Envelopes and input | LFOs A–D keep their own envelopes. Editing attack or release reshapes the signal without retriggering. Only the connected Mic, Tab, File, Mix or Water supplies the sidechain. Keep its [threshold, hold and retrigger rules](../packages/waterfall-core/src/sim/sidechain-envelope.ts). Cursor edits never fire triggers or connect devices. |
| Manual performance | With **Open Macros on play**, [taking a fader](../packages/waterfall-core/src/sim/macro-sessions.ts) overrides its curve and routes for this visit. Other faders, direct child curves and child routes continue. The next visit starts clean. Ordinary scene edits still leave playback. No gestures are recorded. |

**At the peak**, suppose LFO A outputs +0.10 and Water +0.20 after depth scaling. Victoria’s custom routes use +50% and −40% respectively. Mist spans 0–200%. The live reading is `120 + 200 × (0.05 − 0.08) = 114%`. With Water silent it is 130%. The point stays at 120%.

## Navigation that works at any scale

- **Fit tour** shows one pass. **− / +** zoom around the cursor. Scroll horizontally to pan the ruler and scenes together. The four-minute *Twenty falls* gets 5 px/s here. Hide labels as space shrinks. Keep time to scale and offer Previous and Next buttons to select tiny scenes. Edit even a zero-length join through the preceding scene’s fields.
- Tab reaches the strip, [time slider](https://www.w3.org/WAI/ARIA/apg/patterns/slider/) and fields. Arrows select scenes on the strip and nudge time by 0.1 s on the ruler. Home and End reach the edges. Enter commits. Escape cancels a gesture, then hides the dock and restores focus. Keep editor shortcuts local.
- On phones keep the compact strip with the time fields for the selected scene. On short screens scroll the panel above the dock. Offer [alternatives to dragging](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) through buttons and fields. Aim for [44 px touch targets](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html). Respect reduced motion. Keep focus visible and announce the scene, time and units on commit.

## How the reference editors inform the design

| Precedent | Decision for Tours |
| --- | --- |
| Ableton Live 12 [Arrangement View](https://www.ableton.com/en/live-manual/12/arrangement-view/) puts clips, zoom and fades on a common ruler. [Automation](https://www.ableton.com/en/live-manual/12/automation/) reveals individual parameters and normally moves envelopes with clips. | Share the zoom. Keep fades separate from lanes. Always move points with scenes. Overlapping clip ends would hide the time each join adds. |
| [Live Concepts](https://www.ableton.com/en/live-manual/12/live-concepts/) separates absolute automation from relative modulation. Cubase Pro 15 can [show used parameters](https://www.steinberg.help/r/cubase-pro/15.0/en/cubase_nuendo/topics/automation/automation_show_options_c.html) and [write during touch](https://www.steinberg.help/r/cubase-pro/15.0/en/cubase_nuendo/topics/automation/automation_touch_c.html). | Separate Base and Live. Prioritize used lanes. Preserve WaterfallSim’s fader takeover through the end of the scene. |
| Macromedia [Flash MX 2004, ch. 9, p. 163](https://www.manualslib.com/manual/389854/Macromedia-Flash-Mx-2004-Using-Flash.html) marks keys and intervening spans. [After Effects CS3, p. 205](https://www.adobe.com/support/documentation/archived_content/en/aftereffects/cs3/aftereffects_cs3_help.pdf#page=210) distinguishes incoming and outgoing interpolation. [Premiere Pro CS3, pp. 110–111](https://www.adobe.com/support/documentation/archived_content/en/premierepro/cs3/premierepro_cs3_help.pdf#page=116) describes ripple trims. | Draw sparse points with one outgoing shape. Resizing a generated scene shifts the rest of the tour and stretches its own changes proportionally. |

## Implementation considerations for a future release

### 1 · Test timing with ordinary tours

Start with timing alone. Keep [TourEditor](../packages/waterfall-core/src/ui/tours.ts) responsible for one draft, selection and undo history. While expanded, place [TourSequence](../packages/waterfall-core/src/ui/tour-sequence.ts) outside the [scrolling panel](../packages/waterfall-core/src/ui/tour-library.ts). Reuse fields and thumbnails. Keep draft edits local because tuning the live scene can stop a tour.

Derive each start from the previous Hold plus [transitionDuration](../packages/waterfall-core/src/sim/transition.ts). Count the final exit only for a loop. Preserve fractional seconds. Cut is a line unless punch or flash adds Release. Hold spans 1–180 s, or 0–180 s for a nonzero morph. At zero, show an entrance marker, use the first value and retain later points for a future stretch. Test all six zero holds in *Fractal Fever*.

### 2 · If a scene envelope is chosen, protect its saved curves

Generate the picker from [numeric controls](../packages/waterfall-core/src/sim/settings.ts) filtered by [assignable](../packages/waterfall-core/src/sim/destinations.ts), including macro faders, LFO dials, detector, sound and UI. The December snapshot yielded 1,879 of 2,014 controls. [Settings paths](../packages/waterfall-core/src/ui/paths.ts) distinguished all 23 repeated [slider labels](../packages/waterfall-core/src/ui/catalog.ts), including **Mist opacity** under Waterfall mist and Rebound spray. Keep inactive lanes visible and explain Sync, listener volume protection or other prerequisites.

Store one optional lane per target per visit. Each point stores a fraction of Hold, a native value and its outgoing shape. The Mist peak is `[0.5, 120, "linear"]`. Validate target keys, shapes, bounds and strictly increasing finite times. If replacing a scene changes its macro assignments, offer remapping or removal with Undo.

[Today’s parser](../packages/waterfall-core/src/sim/tours.ts) discards unknown cue fields. Wrap automated JSON in a versioned format older readers reject. Isolate its saved entries and [share links](../packages/waterfall-core/src/sim/share.ts). Keep plain tours and built-in IDs unchanged. Test equality, reload, oversized link fallback to JSON and invalid imports without losing a draft.

### 3 · Playback checks for the envelope study

Drive curves from [TourPlayer](../packages/waterfall-core/src/sim/tours.ts) elapsed Hold, independent of physics speed and tempo. Interpolate in slider units with logarithmic viscosity, shortest-path angle wrapping and steps for discrete choices. Wait and Present start held at zero. Show **30 s + wait** and mark the stop. **T** freezes curves while LFOs continue. During a join it takes effect on arrival. **Space** pauses both clocks.

An early Next captures the current base before departure. Otherwise use the final value. Give [SlideTrack](../packages/waterfall-core/src/sim/slides.ts) that endpoint and the arrival at zero. Morph interpolates them once. Fade switches at Out. [Audio](../packages/waterfall-core/src/sim/sound-morph.ts) follows transition progress. Each world keeps its own routes and clock. The next Hold starts after the join.

Integrate changing LFO rates on the existing 120 Hz control clock. Feedback reads prior signals. Keep a stable [prepared target](../packages/waterfall-core/src/gpu/stage.ts) per visit. Compare ordinary tours against today’s player. Exercise loops, repeated presets, missing input, overridden lanes and fader takeover at 30, 60 and 120 fps.

**Usability check.** Can a new author shorten Victoria by four seconds without changing either side of the Fade, then move the peak using only the keyboard?

*Evidence includes a registry scan and local checks of timing, the Fade handoff and the 114% route example. The two static studies use [Sanctuary](../renders/Sanctuary.webp) and [World Falls](../renders/World-Falls.webp). Interaction, accessibility and frame pacing remain to be tested.*

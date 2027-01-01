# Waterfall Designer playtest

**Make the first drag open a gap in the water.** Start in [Hidden Sanctuary](https://thewaterfall.co/#p=cwmo43), open **Simulation → Fluid → Waterfall designer** and choose **Split fan**. I expected to see the mossy rock between two wings. I got seven streams.

| One click on Split fan | Same frame after two edits |
| --- | --- |
| ![Seven streams splay out across the pool](waterfall-play/split-seven.webp) | ![Two wings frame the mossy rock and open water between them](waterfall-play/split-two.webp) |
| The scene carries **Ribbon count 7** and **Gap adjustment −35%** into the new shape. | Set **Ribbon count 0** (Auto) and **Gap adjustment 0%**. Keep the scene’s bend, pleat, bow and widths. |

The nominal gap between adjacent streams grows from **16% to 58%** of their spacing. Both frames use the same landing width. Look down from the notch at the lip to the strip of open pool between the two reflections.

**Put the current shape, its actual spacing and an editable silhouette in the first screenful.** Let me pull the opening wider while looking at the reflection. The sketch should explain the result and the regular sliders should show exactly how I did it.

**Keep the ability to carry edits.** Across the 436 starting scenes I checked, selecting Split fan alone would leave 107 with more than two ribbons and nine with just one. Seven of the 26 scenes already using Split fan deliberately use three to five, including the former scene [Bonus Lagoon](SCENE-CUTS-2.md#rhythm-and-contrast). A blanket reset would lose useful shapes.

## Four shapes to play now

Start each from **Hidden Sanctuary → Reset waterfall design** at the bottom of the Designer. Choose the named shape, then click the value beside each slider to type these settings. Leave Shape mix at 100% and everything else as reset. These are hand settings using the existing controls. Reset also changes the direction and timing, so use a fresh scene.

| Hourglass | Serpentine |
| --- | --- |
| ![One narrow waist opens into a low, broad skirt](waterfall-play/hourglass.webp) | ![A stream sweeps to the right above and to the left below](waterfall-play/serpentine.webp) |
| **Waist position 61%**, **Waist width 1.50×**, **Landing width 1.48×**. The profile scales the waist to 0.18× and the foot to 1.84×. Slide the position up towards 25% and watch the skirt grow. | **Waist width 0.63×**, **Landing width 1.30×**, **Side bend −0.38 m**, **S-curve +0.55 m**. The profile adds 1.44 m for a total swing of 1.99 m. Drag S-curve to −1.44 m to take the S out and leave the sideways lean. |

| Curtain | Corkscrew |
| --- | --- |
| ![Five parallel falls with strips of dark rock visible between them](waterfall-play/curtain.webp) | ![Twin streams cross once above two separate patches of foam](waterfall-play/corkscrew.webp) |
| **Ribbon count 5**, **Gap adjustment +10%**, **Landing width 1.60×**, **Pleat depth 0.12 m**. This gives 0.36 m total pleat and a nominal opening of 64% of the spacing. Drag Gap adjustment down to −53% to close all four gaps. | **Extra twist −180°**, **Gap adjustment +10%**, **Waist width 1.30×**, **Landing width 1.86×**. The starting turn of 360° becomes 180°. Sweep Shape mix from 100% to 50% and back to bring the two landings together and split them again. |

## Where the controls lost me

- **Scroll.** In a 292 × 618 px inspector the direction preset and five flow sliders took 381 of the 393 visible pixels. No shape tile was fully visible. In the 1,939 px Designer, Ribbon count began at 1,186 px, Extra twist at 1,675 px and Reset at 1,899 px. The selected sketch stayed the same through my edits.
- **Phone.** At 390 × 844 px the panel covered the waterfall. Only the first three shapes fit. Keep a shallow editing area at the bottom during a drag so the player can watch the water above it.
- **Feedback.** A pointer drag on Hourglass sent ten waist positions from 47% through 70%. Escape canceled exact entry. After entering 0% for Gap adjustment in the app, the water and value changed but the tooltip still said “Current value −35%” until I used an arrow key. Refresh [the hint](../../packages/waterfall-core/src/ui/tip.ts) from the focused control when it opens.
- **Search.** “Split fan” found Waterfall shape. “Ribbons” only found two Screensaver controls. “Frayed edges” found **Falling water** first and **Waterfall designer** second. Following the Designer path focused the right slider without changing the scene.

| Test on a fresh Designer reset unless specified | What changed in the render | Feedback worth showing in place |
| --- | --- | --- |
| Natural, Waist position 45 → 88% | Zero pixels. The same move on Hourglass changed 31,650. | “Width stays at 1×. Narrow the waist first.” |
| Natural, Gap adjustment 0 → +65% | Zero pixels with Auto 1. | “One ribbon. Set count to 2 or more.” |
| Veil, Frayed edges 0 → 100% | Zero pixels on Auto 8. Entering **8** explicitly with the original settings changed 65,334 pixels. | “Auto 8 · joined.” Manual 8 starts at a 42% gap setting, about 38% nominal dry width. |
| Split fan, Notch pattern 0 → 127° | Zero pixels. Repeating with Uneven spacing at 90% changed 44,626. | “Open gaps and add uneven spacing or threads.” |
| Split fan, Gap adjustment +27 → +80% | Zero pixels. The profile starts at 58% and the model caps the gap setting at 85%. | “Maximum opening at +27%.” Keep the saved adjustment for other profiles. |
| Flow rate 0 from a dry start, Side bend 0 → 2 m | Zero pixels. | “No flow.” Check the actual water in flight first. Closing a running feed can leave a tail. |

**Ribbon spacing preset** was safe to browse. Escape canceled Worn lip. Applying Even after Silk rain cleared four variations and left nine ribbons at +17%. Applying Rock cleft brought Shape mix from zero to 100%. The summary showed “+5 more settings” where I needed that warning. Show the mix change before Apply. Describe Even as “Clear variation, keep count and gap.”

## Which part should I grab?

I used Hidden Sanctuary with Envelope depth at 0% to isolate these [width](../../packages/waterfall-core/src/sim/whitewater.ts) and [flow](../../packages/waterfall-core/src/sim/nappe.ts) relationships. The landing numbers are the model’s half-span before velocity and spray.

| Gesture to try | Effect of changing one setting | Recommendation |
| --- | --- | --- |
| Stretch the top edge | Lip width 1.25 → 1.50× also widened the landing from 2.74 to 3.29 m. | Label this “Whole fall”. Keep Lip width in **Lip & envelope**. A top handle could edit that same field. |
| Pinch the middle | Waist width 0.98 → 0.30× kept the lip and the 2.74 m landing. | Use the waist for taper. Leave the endpoints fixed. |
| Narrow the base | Landing width 1.14 → 1.00× reduced the landing to 2.40 m. | Use the lower edge for flare. Leave the lip fixed. |
| Push the feed up | Flow rate 6.8 → 13.6 m³/s increased the model’s throw from 2.77 to 3.10 m. | Keep **Flow rate** separate from width. A moving trace down the sketch can show the change arriving. |

I stepped that last change through the [16 flow samples](../../packages/waterfall-core/src/sim/cascade.ts) at 120 Hz. At Travel delay 0.79 and Flow smoothing 0.085 s, the pool end crossed the midpoint of 10.2 m³/s after **1.21 s**. At zero delay it jumped to full flow on the first tick. A paused scene should label this travel as waiting. Show the [actual feed](../../packages/waterfall-core/src/sim/discharge.ts) when a linked river reaches the 24 m³/s cap.

## What I’d try first

**1. Make the current shape tell the truth.** Lead with a compact shape field and one live sketch. Open the 13 illustrated choices on demand. A shape is a single setting. Show the carried result before selection, for example *Split fan · 7 ribbons · 16% open*. Choosing the active shape again should do nothing. Move the flow controls into a [disclosure](../../packages/waterfall-core/src/ui/settings-details.ts) after the shaping tools. Keep the signed speed control and label its zero point “Suspended”.

Put **Use profile spacing** in the existing [ribbon preset picker](../../packages/waterfall-core/src/ui/preset-picker.ts). Preview the difference, then apply just Ribbon count 0 and Gap adjustment 0%. For the opening example show *7 → 2 ribbons · 16 → 58% open*. Leave fray, timing, shape mix and mappings alone. If mix is zero, say so. For irregular gaps label the opening an estimate. Reuse [Live math’s nominal dry width](../../packages/waterfall-core/src/sim/equations.ts) and [the profile model](../../packages/waterfall-core/src/sim/designer.ts).

**2. Let me play the silhouette.** Start with three gestures in the inspector. Keep the drawing and handles mounted while values move. Show the regular slider for the selected handle immediately below it.

| Touch or drag | Existing settings it writes | What to watch |
| --- | --- | --- |
| Pull a seam apart | Gap adjustment only | The mossy rock appears between streams. Highlight the adjusted gap and show that all seams move together. If there is just one ribbon, focus Ribbon count. |
| Drag one waist edge in and down | Waist width and Waist position | Both sides pinch together. The neck follows the pointer vertically, measured down from the lip. |
| Pull the bottom corner sideways | Landing width | The lip stays put. Mark the 2.5× profile limit where it applies. |

Use the [EQ plot’s](../../packages/waterfall-core/src/ui/eq-plot.ts) pointer capture and arrow-key pattern with [shared sliders and exact entry](../../packages/waterfall-core/src/ui/fields.ts). Each move updates the real scene. Record one change on release. Escape, pointer cancellation or losing focus restores the starting values. Show both authored and live values if a route moves the control. Keep search, pins and mappings usable even with the gaps closed. Give “ribbons” a Designer result and distinguish **Ribbon fray** from the separate Falling water control.

**3. Draw an S in one stroke.** Trace the middle of the sketch from lip to pool. Moving both halves right makes a bow. Going right then left makes an S. Show the closest attainable line during the drag, with Side bend and S-curve beside it. The scene only saves those two values.

The [sheet shader](../../packages/waterfall-core/src/gpu/falls.wgsl) makes this possible. Sample sideways offsets from the unbent path at 25% and 75% of the drop. At full mix, divide their sum by 1.5 for Side bend. Half their difference gives total S-curve. Subtract the profile’s own curve for the editable value. The Serpentine above gives +1.705 m and −2.275 m, recovering **−0.38 m** and **+0.55 m**. For partial mix, divide both offsets by the mix fraction first. At zero, explain the bypass. Clamp to existing ranges. I recovered both sliders in 1,296 model checks across all 13 profiles. Finger accuracy still needs testing.

**4. Make a crossing playable.** Add a small overhead view of the landing below the sketch. Turn its line to wind **Extra twist**. Show total angle and keep a count of full turns. In the Corkscrew recipe the two landing axes cancel at 50% mix. The [solver](../../packages/waterfall-core/src/gpu/landing.wgsl) still gives the splash a minimum 0.19 m radius. Mark the meeting point so the player can find it again. Map a slow triangle oscillator to Shape mix over 50–100% to repeat the move using existing controls.

## Keep the view and the physics honest

- **Orbit stays available.** At −54° View azimuth, the front-facing X resolved into two streams at different depths, and a foreground boulder hid part of the left stream. Keep drags on the scene for the active tool. Draw the handles inside the inspector, especially on phones. Don’t move the camera to make a shape look good.
- **The sketch is a guide.** At Flow rate 1.4 m³/s, Envelope depth 0% and Lip projection 1.10× on the opening scene, [rock contact](../../packages/waterfall-core/src/sim/rock-impact.ts) diverted both outer jets. At Gather side jets 25% the model intercepted about 42% and 62% of them. At 55% both readings were zero. Show an estimated footprint using [landingShape](../../packages/waterfall-core/src/sim/whitewater.ts). Only mark actual contact when the renderer reports it. The side-jet test cannot certify that the main sheet clears every ledge.
- **Flag scenery changes before selection.** At Shape mix 0%, Split fan matched reset Natural pixel for pixel in this scene. Multnomah kept a bridge and Latourell kept its columns, even with Clear banks disabled to lock the view. [Site geometry](../../packages/waterfall-core/src/gpu/place-terrain.ts) outlives the water mix. A change in terrain can also lift a camera using Clear banks.

## Decisions for approval

| Proposed scope | Rough effort for one developer including focused checks |
| --- | --- |
| **Start here.** Reorder the existing Designer, show effective values and limits, fix search terms and preset summaries, add Use profile spacing with undo. | 2–3 days |
| **Next.** Replace the static selected sketch with the three gestures, keyboard and touch support, cancellation and a single undo per drag. | 3–5 days |
| **Try separately.** Add the S stroke after testing that the seam and waist handles are easy to distinguish on a phone. | 1–2 days |
| **Try separately.** Add the rotating plan view and contact feedback after testing angled views. | 2–4 days |

In Hidden Sanctuary choose Split fan, apply profile spacing, then widen the gap. Undo once to restore the two wings and again to restore the seven streams. Repeat by keyboard with the water paused. Check the same fields in **Quick** and after saving and reopening the scene. These proposals use existing scene keys and leave the renderer and authored presets intact.

### Evidence

This is an expert playtest of the local 1.3.0 snapshot on 20 December 2026. I exercised the [Lit inspector](../../packages/waterfall-core/src/ui/designer.ts) in Chrome 154, checked the paused WebGPU app, and evaluated the authored settings of 436 scenes before modulation. I rendered 86 frames, including repeat controls, with a local adaptation of [gallery-native](../../tests/gallery-native.mjs), Dawn, full material maps and High quality. Each comparison starts fresh at 1/30 s and 640 × 360 with matching camera and clock. The table counts pixels changing by more than three 8-bit levels in any RGB channel. All zeroes were byte-identical RGB. Measurements precede WebP compression. I didn’t measure hardware frame rate or run a human usability study.

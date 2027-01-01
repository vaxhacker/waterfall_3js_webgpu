# K0LORS

Open **Apps → K0LORS** or press **G**. **Color EQ** opens first. In **Hidden Sanctuary**, move the window clear of the waterfall. With **Plot** set to **Saturation**, drag the green band up or down. Watch the leaves and the moss. Select **Neutrals** to work on the white spray.

## Change one material

![Editing the falling sheet without recoloring the bank](studio/kolors.webp)

1. In **Materials**, choose **Waterfall**. Hold **Locate** to identify the falling water and release to see the scene again.
2. Pick a swatch or drag in the color plane. Adjust **Color strength**, then **Brightness**. Use **Reset** to clear just this material.
3. For a scene-wide change, try **Color EQ**, **Palette** or **Tone**. **Shared grade** blends those adjustments with the scene. **Tints** and **Materials** stay independent.

Press **P** to [inspect a particular point](PROBE.md). The scene determines which material is at that point. A material edit affects other visible pixels of the same kind. To move a splash of color with the water, [release dye](DYE.md).

## Keep texture in bright spray

Open [Hidden Sanctuary](https://thewaterfall.co/#p=cwmo43). Under **Tone**, choose **Cloud bank** and look at the tiny breaks in the white water. Try **Silver print** on the same shot. Watch the rocks beside the water while you compare the two.

![The Color window with Silver print, the three movable points and the eight tone controls](media/print-curve.png)

1. Drag the center point to set **Middle gray**. Adjust **Slope at gray** for contrast in the moss. The horizontal axis shows exposure in stops. One stop to the right doubles the input light.
2. Move the left point at −2 EV to separate dark shapes under the trees. Move the right point at +3 EV to hold detail in the mist. Tab to a point and use arrow keys for small changes, or add Shift for larger steps.
3. In a night shot try **Night glass**. Move **Bleach start** right to keep colored glints in the water. Turn up **Bleach rate** to let only the brightest lights fade toward white. **Faded slide** gently lifts the blacks.
4. Compare the fine standard line, the dashed custom curve and the solid output line. **Curve mix** blends the two. Editing a point turns up a zero mix. **Reset tone** restores the original response and leaves the palette and hue bands in place.

This choice applies across the image after the individual materials have been graded. The master **Color mix** and **Bypass** apply to it. Use the individual zone sends for differences between moss, water, stone and sky. Opening the panel on an older scene keeps its original response.

<details>
<summary>How a stop maps to a pixel</summary>

The [shader](../packages/waterfall-core/src/gpu/post.wgsl) takes the largest linear RGB component `p` and finds the stop `e = log₂(p / 0.18)`. A zero input goes to the chosen black floor. For gray level `m`, the available space `b` is the distance from gray to black on the low side or gray to white on the high side. Each side has its own bend `a` and shares slope `s` with the other.

```text
x = e × s / b
light = m + b × x / (1 + |x|ᵃ)^(1/a)
chroma retained = 2^(−bleach × max(0, e − start)²)
```

The two halves meet with a common tangent. Scaling by one peak preserves RGB ratios above the black floor until bleaching fades the highlights toward white. The [graph](../packages/waterfall-core/src/sim/print-curve.ts) shows the response of a neutral sample. A subsequent film effect, palette or display transform can still change the final pixel. The [ramp test](../tests/print-curve.test.mjs) checks the WebGPU calculation against the numerical curve.

This is an original curve. The [Khronos PBR Neutral design](https://github.com/KhronosGroup/ToneMapping/blob/main/PBR_Neutral/README.md) discusses keeping hue under highlight compression. The [Blender display guide](https://docs.blender.org/manual/en/5.0/render/color_management/displays_views.html) explains the relationship between light in the scene and the view on a display.

</details>

## Read and shape a hue

**Color EQ** shows the distribution of scene hues behind eight overlapping bands. A short peak means fewer samples of that hue. The graph scales the bar heights by the square root of the count so subtle colors stay visible. Low saturation samples go into the neutral readout. **HDR** counts samples with at least one channel above linear white. The scope reads the graded scene before film and lens effects. Click its readout to hold the samples while editing. Click again to go live. **Pick** samples the displayed image, so a film look can shift its reading.

Choose **Saturation**, **Hue shift**, **Vibrance** or **Brightness** above the graph. Move a numbered point sideways to center its hue, or vertically to change the selected correction. The tinted curves show which hues qualify. The white line sums enabled corrections for the chosen parameter at full material strength. Each band listens to the original hue, even where two curves overlap.

| Gesture | Effect |
| --- | --- |
| Click in the plot | Move the selected point there |
| Drag either lower edge or Alt-drag in the plot | Change width across the hue circle |
| Arrow keys on a point | Move by one degree, one percent or a tenth of a stop |
| Shift + arrow | Move with ten times the precision |
| Page Up or Page Down | Widen or narrow a band |
| Home | Reset the selected vertical correction or the focused edge width |
| Click a slider value | Type an exact value |
| Double-click a slider | Reset that control |

**Width** sets the full span in degrees. **Feather** sets how much of that span fades toward the edges. Raising **Q** tightens the shoulders. **Amount** scales all four corrections in one band. **Solo** works across several bands and **Bypass** mutes one. A muted band stays editable.

Try **Vibrance** to boost quieter colors first. A **Brightness** adjustment of +1 EV doubles the light. For whitewater, clouds and gray rock, select **N**. Raise **Neutral tint** to introduce a hue. **Neutral threshold** protects the least saturated samples from the bands and softens the transition into nearby colors.

## Pick a color

**Pick** clears the windows while you sample. Click the scene or press **Esc** to cancel. The destination follows the active page. **Color EQ** moves the selected band to that hue, **Palette** colors the selected stop, and **Tints** applies the color to the selected scene tint. A gray EQ sample opens Neutrals without moving a band. The regular **P** probe can also pin a sample and **Send to Color EQ**.

## Build a gradient

The **Palette** meter shows scene light from dark to bright, or the hue distribution when the source is Hue. **Use scene** samples five brightness ranges and averages their linear color. Empty ranges borrow the nearest measured swatch. The **Harmony** menu and **Build** make a coordinated set from the chosen stop.

- Drag a stop, use its arrow keys, or type a position. Stops keep their numbers when they cross. Two stops in one position make a hard cut.
- Edit a stop by picking from the scene, typing HEX, opening its color picker, adjusting the sliders, or dragging in the color field. Hold Shift to lock saturation or Alt to lock lightness.
- Remove and restore stops 2, 3 and 4. You can press Delete on a stop handle. Their values and routes remain available. Stops 1 and 5 always take part.
- Open **Copy or paste colors** to exchange two to five HEX values. Try `#111331 0%, #28a4a2 48%, #fff9d6 100%`. Positions are optional.
- **Keep light** preserves the scene's original shading. Set it to zero for the exact brightness of the palette. **Neutrals** controls how much color reaches gray surfaces.
- **Luminance** places middle gray at the midpoint. **Hue** follows the wheel. **Height**, **Wetness** and **Speed** follow the ranges on the Mask page. Adjust **Contrast** and **Midpoint** to place the colors, or **Reverse palette** to swap the direction.

## Cycle the inks

![Four color treatments on the same waterfall, with blue bands, copper highlights, three moving ranges and a two-color screen](media/paint-cycle.webp)

Open **K0LORS → Palette → Color cycling**. Start with **Delta**. The light and dark ends of the palette stay in place while the blue middle range moves across the pool. The strip shows the active inks even when another window covers the fall.

1. Set **Inks** to 16. Each pixel now falls into one of 16 positions along the gradient. **Indexed mix** fades between this print and the smooth gradient. **Palette mix** blends both with the scene.
2. Set the ends of **Range A** around the blues. A positive rate advances the inks, a negative rate reverses them. Switch on **Pendulum** for a smooth return. Align the two ends to stop a range.
3. Open **Range B** over the highlights and turn it slowly in reverse. With **Rates in beats** on, a rate of 0.125 makes one turn in eight beats. To scratch the colors by hand, set the rate to zero and move the phase.
4. Turn **Step fade** down for a hard register change. Raise **Dither** for a smoother transition. Try **Bayer**, **Checker**, **Hatch** and **Stipple** at two or three pixels per dot.
5. Lower **Palette mix** to blend the gradient with the original colors.

The [Deluxe Paint IV manual](https://amigaland.de/wp-content/uploads/2024/09/Deluxe-Paint-4-AGA-Manual-ENG.pdf#page=100) was a reference for range cycling. Here the indices come from the rendered surface. Scrolling the palette does not move geometry or retime the simulation. [Reverse Label](REVERSE-LABEL.md) uses that separation to follow the drums.

## Perform and save

Each numeric Color control accepts the usual LFO and audio sidechain assignments. Add a slider to a macro, pin it in Favorites or search by setting in Explorer. The path next to the search result opens Color at that control. Color settings travel in scene JSON, shared links, tour cues and morphs. Hues follow the short path around red. Signed shifts move continuously through zero. Preview masks, held comparisons and the latest eyedropper sample stay local to the editor.

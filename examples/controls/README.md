# Gradient Press

Build the [SDK examples](../README.md#sdk-examples) and open `.cache/sdk/controls.html` in a browser. This Lit app turns two colors and two sliders into a CSS background.

1. Choose **Lagoon** for a gradient from Cobalt to Mint.
2. Set **Angle** to 90° and **Midpoint** to 70%. Use the arrow keys on either slider for single steps. The arrow points right, and the two colors blend equally 70% of the way across the preview.
3. Turn on **Animate preview**. The background pans, but **Static CSS** stays the same.

```css
background: linear-gradient(90deg, #2843ef, 70%, #84efd0);
```

Use **Copy CSS** and paste the line into a style rule or a [Daybook](../notes/README.md) note. If the browser blocks clipboard access, the app selects the line for you. Use your device’s Copy command. **Reset** restores the Sunrise colors and stops the animation.

## Follow a slider edit

In [main.ts](main.ts), `defineDials` sets each slider’s default, bounds and step. `dialOptions` pairs that definition with the current value and a callback. Moving **Angle** calls `edit({ angle })`, which updates `design` and calls `draw()`. Lit renders the preview and the CSS from the same gradient string.

Compare the [two slider templates](../../packages/waterfall-core/src/ui/range-field.ts). **Angle** uses `rangeInput` so the app can supply its own degree readout. **Midpoint** uses `rangeField` for a built-in label and readout.

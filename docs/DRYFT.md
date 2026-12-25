# DRYFT

Open **Apps → DRYFT** to see your scene’s active particles swirl together in the **Ether vat**. Drag a tube up to add more of that layer, or down to take some away. Press the tube to change its settings.

![Fog and mist curl around ash, glowing embers, pollen, fireflies and glitter above the eight tubes](studio/dryft.webp)

**Mix all** fills the empty tubes and lights or relights the campfire. It keeps your existing amounts. If the falls are stopped or frozen, mist waits for water. A layer with zero opacity stays invisible.

The vat shows how the layers look together. Its currents follow the scene clock and stay still when paused. Opening DRYFT or switching views leaves your scene unchanged.

## Placement

Choose **Placement** to see where the layers sit relative to the falls and the campfire. The view faces the scene from the front, wherever the camera is.

| Drag | What changes |
| --- | --- |
| The violet handle | **Fog center X** and **Fog center Z** |
| Either end of the fog ring | **Fog radius** |
| The blue handle, sideways and up | **Mist fan** and **Mist lift** |
| The orange handle, sideways and up | **Ember spread** and **Ember lift** |
| The wind arrow, sideways | **Particle wind** |

A drag moves a value from where it was, so a press alone changes nothing. Hold **Shift** to drag finely. Arrow keys move the handle that has the focus. **Escape** during a drag puts the old value back.

When something is out of the picture, its handle waits at the edge. Choose **Ether vat** to return to the mix.

The wind arrow shows the wind the particles feel, which is the wind of the scene times **Particle wind**. In still air it stays at zero. The wind itself belongs to **Local Forecast**.

## The tubes

Drag a tube up or down to set an amount. The brass collar is what you **set**. The light is what is there **now**. The scale is a square one, so small amounts have room in a range that reaches 4,000.

When a layer cannot appear, its tube says why: **falls stopped**, **falls frozen**, **gate shut**, **fire off**, **fire doused** or **opacity zero**. Open the layer and press the reason to go to the control behind it.

The gauge adds up all eight layers. Its scale changes with the total you have set. It counts particles, not pressure.

The graphics card reports no counts, so DRYFT works them out from the same rules, seed and clock. Mist and the two campfire layers have members waiting to be released or already faded, and those are left out. Very near and very distant particles that the camera fades still count.

## The console

Press a tube, a name or a handle to open that layer beside the tubes. The picture stays clear. Press the same tube, the picture or **Mixer** to go back, or press **Escape**.

![Embers open in the console, with lifetime, lift, spread and rotation as brass parts](reviews/dryft/embers.webp)

- Drag a part, or use the arrow keys. Press its value to type. Double-click a part to reset it.
- The row at the bottom is for the setting in your hand: a step down or up, LFOs **A** to **D**, the sidechain **SC** and the pin. Hold a source, or press **↓** on it, to open its amount and range.
- Ground fog has a plan view. Campfire ash and embers fly on the same settings. Both kinds of ash share their flakes. The console names the layer that moves along.
- **Presets** shows what each one leaves in the tubes and applies it at once. **Reset** restores the original particles and leaves the fire and the wind of the scene alone.
- **Engine** holds wind, eddies and seed. **Sources** says whether the falls and the campfire are running and counts what they feed. When one is off, press the sentence under it to go to its setting. **Explorer** lists all eight layers and opens rain, liquid spray, city exhaust and the fog machine where they live.

On a phone the console stands under the picture and everything else is the same.

<img src="reviews/dryft/phone.webp" width="300" alt="DRYFT on a phone, with the chamber above eight tubes in two rows">

## Try it

1. Set **Impact mist** to 120 and **Ground fog** to 80. Open **World → Ice waterfall** and set **Frozen fraction** to 100%. The mist clears and the fog stays.
2. Light the fire and raise both **Falling ash** and **Campfire ash**. Open **Campfire** and douse it. Campfire ash fades over a few seconds. Falling ash carries on.
3. Choose **Placement**, open **Ground fog**, press the value of **X** and connect LFO **A**. The bank and its handle move together. The value stays where you set it.

## Drawing cost

The particles in the glass are drawn at most 30 times a second. Above 200 in a layer, fewer are drawn than the tube counts. Drawing stops when the window is folded, covered or closed. Counts are read four times a second, and a tube draws again only when its number changes.

## Tests

[Node tests](../tests/dryft.test.mjs) cover ownership, the handles from several camera angles, stopped and frozen falls, dousing, files, links, macros and LFOs. Set `CASCADE_DAWN` to a Dawn Node module to compare positions, sizes and counts with the renderer's own shader. [Browser tests](../tests/dryft-device.mjs) cover every page of the console, the gestures, mapping, the reasons and the narrow layouts.

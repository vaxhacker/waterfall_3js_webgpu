# DRYFT

Open **Apps → DRYFT** to see your scene’s active particles swirl together in the **Ether vat**. Drag a tube up to add more of that layer, or down to take some away. Press the tube to change its settings.

![Fog and mist curl around ash, glowing embers, pollen, fireflies and glitter above the eight tubes](studio/dryft.webp)

**Mix all** fills the empty tubes and lights or relights the campfire. It keeps your existing amounts. If the falls are stopped or frozen, mist waits for water. A layer with zero opacity stays invisible.

**Full vat** hides the controls and fills the DRYFT window with the glass. Press **Show mixer** or **Escape** to bring them back. The currents follow the scene clock and stay still when paused. Opening DRYFT and hiding the controls leave your scene unchanged.

## Dust in sunlight

In **Golden Hour**, open **Presets → Cathedral light**. The grains drift across the beams and brighten in direct light. Try **Pollen → Glint** for brighter sparks or lower **Pollen** to thin the dust. The same shafts catch ash, glitter and water droplets.

In **Apps → SunO)))**, adjust **Sun columns** to change the strength or set it to zero to leave only the particles. **Reset** in DRYFT clears the dust and leaves the lighting alone. In **Orrery**, raise the sun toward 75° for nearly upright columns or lower it for long slanting rays. The columns need sunlight and fade as storm clouds close in.

## Placement

Drag the named handles in the vat. **Fog** moves the bank across the ground. **Mist** shapes the spray where the waterfall lands. **Embers** shapes the flight of sparks and ash from the fire. Press a handle or tube to focus on one layer and see what each direction changes.

The glass faces the scene from a fixed angle. Fog, mist, campfire particles and glitter follow their positions in the scene. Falling ash, pollen and fireflies mix through the swirling light at their own speeds.

| Drag | What changes |
| --- | --- |
| The violet handle | **Fog center X** and **Fog center Z** |
| Either end of the fog ring | **Fog radius** |
| The blue handle, sideways and up | **Mist fan** and **Mist lift** |
| The orange handle, sideways and up | **Ember spread** and **Ember lift** |
| **Glitter → Place**, upper corner | **Radius** and **Height** |
| The wind arrow, sideways | **Particle wind** |

A drag moves a value from where it was, so a press alone changes nothing. Hold **Shift** to drag finely. Arrow keys move the handle that has the focus. **Escape** during a drag puts the old value back.

If a handle would fall outside the glass, it waits at the edge. Open **Ground fog** for a plan view that also shows distant banks.

The arrow shows the wind scale and the speed the particles feel. A scale of 2 doubles the scene wind. If the air is still, open **Motion → Scene wind** (**Wind** on a phone) to change the crosswind in **Local Forecast**.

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
- **Motion** holds wind scale, eddies and seed. **Sources** says whether the falls and the campfire are running and counts what they feed. When one is off, press the sentence under it to go to its setting. **Explorer** lists all eight layers and opens rain, liquid spray, city exhaust and the fog machine where they live.

On a phone the mixer sits under the glass. Turn a wide phone sideways to put the mixer beside it.

<img src="reviews/dryft/phone.webp" width="300" alt="DRYFT on a phone, with the chamber above eight tubes in two rows">

## Try it

1. Set **Impact mist** to 120 and **Ground fog** to 80. Open **World → Ice waterfall** and set **Frozen fraction** to 100%. The mist clears and the fog stays.
2. Light the fire and raise both **Falling ash** and **Campfire ash**. Open **Campfire** and douse it. Campfire ash fades over a few seconds. Falling ash carries on.
3. Open **Ground fog**, press the value of **X** and connect LFO **A**. The bank and its handle move together. The value stays where you set it.

## Drawing cost

The particles in the glass are drawn at most 30 times a second. Above 200 in a layer, fewer are drawn than the tube counts. Drawing stops when the window is folded, covered or closed. Counts are read four times a second, and a tube draws again only when its number changes.

## Tests

[Node tests](../tests/dryft.test.mjs) cover ownership, the handles from several camera angles, stopped and frozen falls, dousing, files, links, macros and LFOs. Set `CASCADE_DAWN` to a Dawn Node module to compare positions, sizes and counts with the renderer's own shader. [Browser tests](../tests/dryft-device.mjs) cover every page of the console, the gestures, mapping, the reasons and the narrow layouts.

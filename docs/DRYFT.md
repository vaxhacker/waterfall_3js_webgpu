# DRYFT

Open **Apps → DRYFT** to place fog and mist and to mix ash, embers, pollen, fireflies and glitter. It holds every setting that used to sit in **World → Particles & fog**. Saved scenes, links, macros and LFO routes keep working, because the settings are the same ones. Opening the app changes nothing.

![DRYFT with a fog bank over the pool, mist at the falls and embers above the fire](studio/dryft.webp)

## The glass chamber

The chamber draws the scene you are watching. The dome shows it from the front and the base shows it from above, to one scale in metres. A bank in the lower view stands directly under the same bank in the upper one.

| Do this | What changes |
| --- | --- |
| Drag in the lower view | **Fog center X** and **Fog center Z** |
| Drag the grip on the dashed circle | **Fog radius** |
| Drag the grip at the left of the upper view | **Fog height** |
| Drag up in the upper view | **Mist lift** |
| Drag away from the falls in the upper view | **Mist fan** |

A drag moves a value from where it was, so a click alone changes nothing. Arrow keys work in both views, with **Shift** for fine steps. The exact controls on the right follow every drag.

Pale marks show where the falling sheet meets the pool. The brass collar gives the wind the particles feel, the width and height the mean billow reaches in one lifetime, and how much of the lip lands. With many particles the chamber draws a sample. The counts always cover all of them.

## Eight sources

Each row has a slider for the amount you **set** and a count of what is **aloft**. Choose a name to open the controls that shape that layer. This only changes the view.

When a layer cannot appear, its row says why: **falls stopped**, **falls frozen**, **gate shut**, **fire off**, **fire doused** or **opacity zero**. Select the reason to open the control behind it. The cocks on the pipes show the same thing for the falls and the fire.

The dial adds up the eight counts on a logarithmic scale. The violet mark is the total you have set. It measures particles, not pressure.

The graphics card reports no counts, so DRYFT works them out from the same rules, seed and clock. Mist and the two campfire layers have members waiting to be released or already faded, and those are left out. Very near and very distant particles that the camera fades still count.

## Try it

1. Set **Impact mist** to 120 and **Ground fog** to 80. Turn **Flow rate** down to zero. The mist clears and the fog stays.
2. Light the fire and raise both **Falling ash** and **Campfire ash**. Choose **Open Campfire** and douse it. Campfire ash fades over a few seconds. Falling ash carries on.
3. Send an LFO to **Fog center X** with the wave button. The bank moves in the chamber and in the scene. The dashed circle stays at the value you stored.

Rain and snow are in **Local Forecast**. Liquid spray, city exhaust and the fog machine keep their own controls.

## Drawing cost

The two views redraw at most 15 times a second, stop when the scene is paused or the window is folded, and hold still when your system asks for reduced motion. They use the 2D canvas and send nothing to the renderer, so **Quality** has no effect on them. On 22 December 2026, on a busy desktop with a software canvas, redrawing both views took a median of 10 ms with 960 particles set and 22 ms with every source at its limit. An empty chamber took 3 ms.

## Tests

[Node tests](../tests/dryft.test.mjs) cover ownership, stopped and frozen falls, dousing, files, links, macros and LFOs. Set `CASCADE_DAWN` to a Dawn Node module to compare the chamber's positions, sizes and counts with the renderer's own shader. [Browser tests](../tests/dryft-device.mjs) cover the gestures, the reasons and the narrow layouts.

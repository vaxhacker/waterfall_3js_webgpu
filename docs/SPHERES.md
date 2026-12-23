# Spheres

Open **Apps → Spheres** to shape the orbs of liquid that hang in the scene. It holds the 79 settings of **Fluid → Suspended spheres**, so saved scenes, links, macros and LFO routes keep working. Opening the app changes nothing.

![Spheres with a scene's five orbs on a lavender sleeve, three pink stops around them, and the index with its settings below](studio/spheres.webp)

## The sleeve

The orbs are the scene's own: their number, size, stretch, drips and ribbons, in the places they have in the scene. The sleeve keeps the whole group in view. When the group changes, the view follows in about a second. While you hold a stop, it waits. A group you drag stays where you put it, until it would leave the sleeve.

| Drag | What changes |
| --- | --- |
| The upright arrows | **Vertical stretch** |
| The sideways arrows | **Tether frequency**, quicker away from the orb |
| The cross | **Sphere center X** and **Sphere height**. At the lip and in the river, **Across channel** and **Height over water** |

Arrow keys move the stop that has the focus, ten steps at a time with **Shift**. **Escape** during a drag puts the old value back. Press a value to type an exact one.

The rail on the left hangs the group over the pool, the lip or the river. **River** also turns the river channel on, which the small **+ channel** says until the channel is on.

A scene without orbs shows a bare sleeve. **Add the first sphere** sets **Suspended spheres** to 1.

## The index

Each line opens one group of settings. The strip at the bottom maps the setting you touched last to an LFO or the sidechain, and pins it. On a phone the index is a list.

## Cost

The sleeve draws at most 30 times a second, and not at all while nothing on it changes, while it is covered or in a paused scene. One picture took 0.3 to 0.6 ms on an RTX 4090.

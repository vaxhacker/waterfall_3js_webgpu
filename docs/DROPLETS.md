# Droplets

Open **Droplets** to shape the beads in the current scene. Try **Hourglass**, press **Apply**, then drag the right grip left to pinch the waist. Pick a large bead in the bottom row and watch its two lobes stretch. Pause the simulation to hold the current phase while you edit.

## Shape by hand

Drag the centre of the drop vertically to change **Length** or sideways to **Bend** it. The first direction of travel determines which setting changes. Each grip edits a single dial.

| Grip | Gesture | Result |
| --- | --- | --- |
| Top | Drag sideways | Both ends bend toward the drag. The centre stays on the flight path. |
| Left | Drag up or down | Up tapers the trailing end. Down tapers the leading end. |
| Right | Drag left or right | Left pinches the waist. Right fills it out again. |
| Bottom | Drag down or up | Lengthen or flatten the underlying ellipsoid. Lengthening also narrows the cross section. |

Hold **Shift** while dragging for fine adjustments. Tab to a grip and use the arrow keys to change its value. Shift and an arrow move ten steps. Home and End go to the limits. Every dial also accepts arrow keys, exact entry through its displayed value and a double-click to restore the default.

## Read the specimen

The large drop is a **5 m/s reference** travelling down the display. The preview uses the simulation profile and the scene liquid's surface tension, tint, absorption and refractive index **n**. A blend uses the effective mixture. The studio lights and curved reflections let you read the surface against a grid. The scene has its own lighting, particle speeds, source scaling, orientations and camera filtering.

- **R** is the sampled radius in millimetres after **Scale**, before stretching. **Length** and the gold bracket measure the current tip-to-tip span along the direction of flight.
- The magnifier fits the selected drop and its full oscillation. The gold scale bar spans one major grid interval. Read the bar again after changing profile or size.
- The seven beads use a common scale within the row. They sample equal percentile steps from **Fine radius** to **Coarse radius**, including the median. Choose any bead to magnify it without changing the scene. At very wide size ranges a fine bead can be smaller than a pixel. Its position still selects it.
- **Size bias** at 1 spreads radii evenly. Raising it favours fine beads. Lowering it favours coarse beads. The endpoints stay fixed. **Scale** multiplies every sampled radius.
- **Stretch** lengthens moving beads according to speed, surface tension and **Variation**. Zero variation removes speed-dependent stretch. The samples have fixed individual seeds, so you can compare changes on the same beads.
- **Pulse** changes length over time. **Rate** counts cycles per simulation second. Zero pulse leaves rate idle. Zero rate holds each bead at its starting phase. Reduced motion shows the starting phase during playback. Pause to inspect the current simulation phase.

## Recall and automate

Browse the preset list and press **Apply** to set all 12 dials together. Escape cancels a pending choice. **Falls** restores the instrument defaults. Changing one dial displays **Custom** unless the resulting settings match another preset. Recipes preserve the liquid, nozzle, camera, modulation and audio.

Use the pin beside a dial to add it to Favorites. Select **A–D** below a dial to connect an oscillator or **SC** for sidechain modulation. Hold the source or press the down arrow on it to edit the connection. The selected sample belongs to the preview. The dials and connections belong to the scene.

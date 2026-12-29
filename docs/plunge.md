# PLUNGE

Search for **PLUNGE** in Apps. Choose a line on the map or use the named route buttons, choose a swimmer, then press **Place swimmer**. Each lit ledge has room for one swimmer. To change the suit, select an occupied route, pick a color and press **Change swimmer**. **Remove** leaves the other slots intact. **Clear all swimmers** also clears saved slots that have become unavailable.

Use **Play** to rehearse the selected swimmer. The position slider, phase buttons, speed, orbit, close views and joint overlay affect only this rehearsal. Use the scene transport to run or pause the people in the waterfall. The side view unrolls the swim into a straight section. The map shows the underwater turn.

## What moves

A swimmer takes a short approach, gathers both feet, swings the arms and pushes off. The hip follows a ballistic arc under the scene gravity. The hands enter first, then the swimmer brakes, turns underwater, rises and swims front crawl. The final movement reaches for a low bank, brings the feet underneath the hips and stands. A short gap separates crossings. Changing the group restarts the sequence, with starts spaced 1.23 seconds apart.

The solver uses metres and seconds. Forward is local +X, up is +Y and the near side is +Z. The hip is the root. The 45.6 cm thigh, 44.5 cm shin, 31.2 cm upper arm and 26.3 cm forearm retain their lengths. Feet use the height under the sole. The arms and legs use two-link inverse kinematics. The crawl includes a body roll, a short breath, alternating arm recovery and a flutter kick.

## Placement and storage

The terrain search checks both sides of the walk, the launch, water depth, the outer reach through a turn, the stroke corridor, handholds and both feet on the bank. The path can bend during the glide. The renderer rotates the whole swimmer along its tangent. A route can disappear or change shape after the terrain changes. A missing slot retains its saved swimmer. A hard floor, a flooded landing or a water level more than 40 cm below normal suspends the crossing. Some scenes have no suitable exit.

The Wildlife setting `divers` is empty in earlier and unedited scenes. A nonempty value contains six digits in west-to-east slot order. Zero means empty and one through four select Coral, Pacific, Marigold and Orchid. The editor writes an empty string when the last person is removed. Scene files and share links also keep the elapsed time of the crossing, including when paused. The setting group and the optional clock are appended so older link positions stay fixed.

## Implementation and limits

- `src/sim/dive-course.ts` searches the final terrain and caches routes by terrain instance.
- `src/sim/diver.ts` gives the motion study and scene the same timed pose. `swimmer-mesh.ts` builds tapered sections, the suit, cap and goggles, with additional facial, hand and foot geometry in close inspection.
- `diving-party.ts` schedules the swimmers and water contacts. The simulation drives an entry splash and alternating wakes.
- `src/gpu/swimmers.ts` uploads the occupied slots into a shared vertex buffer. The bank shader uses a uniform pass selector, keeping terrain derivatives in uniform control flow. Unoccupied scenes allocate no swimmer buffer.
- `src/ui/plunge.ts` owns the controls. `plunge-picture.ts` and `diver-view.ts` draw the local study without advancing the world clock.

Placement works by ledge. There is no arbitrary walking destination or collision avoidance between people. The approach and recovery use a sampled height field, so a toe or hand can intersect an uneven ledge. The animation uses a prescribed entry, brake and stroke cycle. Current, clothing drag and individual wave crests do not drive the limbs. Camera close-ups show a stylized swimmer.

Run the focused test with `node --test tests/plunge.test.mjs`. It covers the setting, route selection, bends, submerged clearance, fixed-length bones, timing, party starts, surface normals, water interaction and buffer lifetime.

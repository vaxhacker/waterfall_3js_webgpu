# PLUNGE

Search for **PLUNGE** in Apps. Choose a line on the map or use the named route buttons, choose a swimmer, then press **Place swimmer**. Each lit ledge has room for one swimmer. To change the suit, select an occupied route, pick a color and press **Change swimmer**. **Remove** leaves the other slots intact. **Clear all swimmers** also clears saved slots that have become unavailable.

Use **Play** to rehearse the selected swimmer. The position slider, phase buttons, speed, orbit, close views and joint overlay affect only this rehearsal. Use the scene transport to run or pause the people in the waterfall. The side view unrolls the swim into a straight section. The map shows the underwater turn.

## Step through a crossing

Choose **Follow** for the moving view or **Course** for the whole route. **Face**, **Hands** and **Feet** give closer views. Orbit rotates the camera in all but Course. Start at **Crawl**, slow down to 0.25× and watch the returning elbow and the opposite foot. Switch on **Rig** and use **−1** or **+1** to pause and step along a 120 Hz timeline. The frame counter rounds the rehearsal time to the closest sample. Rendering can run at a different rate.

The lines join the joint centres. Arcs show the near elbow, hip and knee. To measure a different feature, choose a tool and tap the picture. The first tap freezes the pose.

- **Ruler** measures the line between two points in centimetres.
- **Angle** takes three points. Put the second point on the joint. For an elbow, tap the shoulder, elbow and wrist in order.
- **Arc** measures the distance along a circle in centimetres. Tap the start, a point on the intended sweep and the end. Three points on a straight line cannot define a circle.

Tap again to start a new measurement, or use **Clear**. Moving to a new pose or changing the view clears the marks. All picture measurements use the current camera plane. A foreshortened arm looks shorter even when its bones hold their length. Keep the orbit and frame fixed when comparing readings.

## What moves

A swimmer takes a short approach, gathers both feet, swings the arms and pushes off. The hip follows a ballistic arc under the scene gravity. The hands enter first, then the swimmer brakes, turns underwater, rises and swims front crawl. The final movement reaches for a low bank, brings the feet underneath the hips and stands. A short gap separates crossings. Changing the group restarts the sequence, with starts spaced 1.23 seconds apart.

The solver uses metres and seconds. Forward is local +X, up is +Y and the near side is +Z. The hip is the root. The 45.6 cm thigh, 44.5 cm shin, 31.2 cm upper arm and 26.3 cm forearm retain their lengths. Feet use the height under the sole. The arms and legs use two-link inverse kinematics. During the forward pike the torso folds over the legs and opens again as the arms sweep into the entry. Smooth curves connect the movement landmarks so that passing a sample need not bring a limb to rest.

In the crawl the rib cage rolls ahead of the pelvis. The swimmer turns the head for a breath, bends the elbow during recovery and points the fingers through the catch. Six alternating kicks accompany each full arm cycle. The stroke shortens near the bank as the hands reach up for support. The swimmer's suit also selects a rhythm.

| Swimmer | Stroke | Time between reaches of the same hand |
| --- | --- | --- |
| Coral | Steady crawl | 1.36 s |
| Pacific | Long glide | 1.81 s |
| Marigold | Sprint crawl | 1.17 s |
| Orchid | High recovery | 1.54 s |

## Placement and storage

The terrain search checks both sides of the walk, the launch, water depth, the outer reach through a turn, the stroke corridor, handholds and both feet on the bank. The path can bend during the glide. The renderer rotates the whole swimmer along its tangent. A route can disappear or change shape after the terrain changes. A missing slot retains its saved swimmer. A hard floor, a flooded landing or a water level more than 40 cm below normal suspends the crossing. Some scenes have no suitable exit.

The Wildlife setting `divers` is empty in earlier and unedited scenes. A nonempty value contains six digits in west-to-east slot order. Zero means empty and one through four select Coral, Pacific, Marigold and Orchid. The editor writes an empty string when the last person is removed. Scene files and share links also keep the elapsed time of the crossing, including when paused. The setting group and the optional clock are appended so older link positions stay fixed.

## Implementation and limits

- `src/sim/dive-course.ts` searches the final terrain and caches routes by terrain instance.
- `src/sim/diver.ts` gives the motion study and scene the same timed pose. `swimmer-mesh.ts` builds tapered sections, the suit, cap and goggles, with additional facial, hand and foot geometry in close inspection.
- `diving-party.ts` schedules the swimmers and water contacts. The simulation drives an entry splash and triggers a wake where a recovering hand crosses the surface.
- `src/gpu/swimmers.ts` uploads the occupied slots into a shared vertex buffer. The bank shader uses a uniform pass selector, keeping terrain derivatives in uniform control flow. Unoccupied scenes allocate no swimmer buffer.
- `src/ui/plunge.ts` owns the controls. `plunge-picture.ts` and `diver-view.ts` draw the local study without advancing the world clock.

Placement works by ledge. There is no arbitrary walking destination or collision avoidance between people. The approach and recovery use a sampled height field, so a toe or hand can intersect an uneven ledge. The animation uses a prescribed entry, brake and stroke cycle. Current, clothing drag and individual wave crests do not drive the limbs. Camera close-ups show a stylized swimmer.

## Reproduce the measurements

Run the following from the project root with dependencies installed.

```sh
node --test tests/plunge.test.mjs
node reports/evidence/plunge-motion.mjs > motion.csv
```

The test exercises placement, save data, timing, joint limits, the palm orientation, water contacts, the measurement tools and GPU buffer lifetime. The CSV samples a fixed 16 m course under gravity of 9.81 m/s². Each row represents one side of one swimmer at one time. Pair rows by suit and frame. Positions are local metres. Angle columns give the included angle in 3D and the projected angle in a side view. An empty projected angle means an axis collapsed in projection. Both sides repeat the surface event for that instant. Count it once.

For a stroke comparison, plot the near wrist height and near elbow angle between successive reaches of the same hand. Align at hand entry and compare by fraction of a cycle because the four periods differ. For a forward dive, align at takeoff and entry. The side-view movies in the draft use the same orbit and scale on each side. Source recordings, annotations and tracking estimates stay outside the application and this repository.

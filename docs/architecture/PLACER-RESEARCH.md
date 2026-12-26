# PLACER interaction research

26 December 2026 · Draft PR #362 · [Placement rules](PLACER.md) · [Playtest guide](../PLACER.md#playtest-the-controls)

**Make it easy to hit a mark, leave it by a hair and tell where the piece will land before letting go.** A player should be able to do all three with one thumb inside the app. The waterfall shows the result. Keep the camera and scene canvas out of the gesture.

This review draws on published work and repeatable input traces through the original draft at `91ac0b783` and the revised engine. The paired trials at the end still need people and physical devices. [Recorded journeys and checklists](PLACER-PLAYTEST.md) separate the browser evidence from those open questions.

## What to borrow

### Catching a target and letting it go

[Bier’s Snap-Dragging](https://www2.eecs.berkeley.edu/Pubs/TechRpts/1988/5858.html) gives selected geometry a pull. [Grossman and Balakrishnan’s Bubble Cursor](https://www.dgp.toronto.edu/papers/tgrossman_CHI2005.pdf) varies the active area with the spacing of nearby targets so exactly one is selectable. That works for picking an object. On a pool map, open water is itself a destination. Give only nearby marks a claim, show one winner and let a legal free point win when the suggested spot fails. Keep the SHROOMZ pads for caps hidden entirely behind others.

[Baudisch et al., Snap-and-go](https://www.patrickbaudisch.com/publications/2005-Baudisch-CHI05-SnapAndGo.pdf) made a target take extra hand travel to cross while preserving adjacent values. Conventional snapping was 3–14% faster in their first mouse slider experiment, depending on attractor width. That task rewarded exact alignment. A player trying to stop *just past* the mark has a different goal. Measure both.

### Showing the landing

[Oh and Stuerzlinger](https://vvise.iat.sfu.ca/pubs/oh2005moving) used the whole projected overlap to slide objects over surfaces in a 3D view. PLACER already knows the terrain and occupancy. Show the support the solver needs inside the app. A deer can lean toward the hand while its feet stay on safe ground. A sphere group in Follow can rise as its leading edge crosses a rock. In Fixed, the same crossing may fail while the center still appears clear. Keep the group outline visible through that transition.

The [Common Desktop Environment drag guidelines](https://docs.oracle.com/cd/E19683-01/816-0284/6m6phpvop/index.html) separate destination feedback, pointer feedback and drop outcome. [Vogel and Baudisch’s Shift](https://www.dgp.toronto.edu/papers/dvogel_CHI2007.pdf) exposed a covered touch target in a nearby callout and reduced small-target selection errors compared with unaided touch. Try a simpler cue here. Keep the sampled hatch quiet, outline the specific obstacle when known and put the refusal slash on the exposed rim of the ghost. A small hollow mark at the starting point can predict where an invalid release will return the piece. The last accepted preview can be somewhere else. Only the exact move result should light the landing. In a swap, light both destinations together. Preserve keyboard focus and assistive announcements without visible status text.

### Making the instrument respond

[Reason 4, Getting Started (2007), tutorials 1 and 3](https://cdn.propellerheads.se/download/files/GettingStartedReasonVersion4English.pdf) pairs a vertical drag with a rotating pan knob. Its Redrum step buttons stay lit for programmed beats while a running light shows playback. The [Korg KP3 manual, Hold and Pad Motion](https://www.korg.com/us/support/download/manual/1/118/1745/) describes a hardware pad whose LEDs show both held position and movement. The manuals document the gestures. Player preference still needs a playtest.

Keep a steady index on the accepted angle, a pressed face on each selected pad and a distinct lock shape. Let a brief glint travel with a sweep or fire once on a new catch. Leave the steady cues readable with motion off. A rejected dial turn must never light a notch the host refused. Preserve BOULDER’s throw and seat physics and the different spring returns of deer and trees.

[Ableton Live’s MIDI note editor](https://www.ableton.com/en/live-manual/12/editing-midi/) lets an off-grid note move freely until it reaches a grid line. Its temporary modifier relaxes snapping. That suggests a more useful test than “does the mark attract?” Pick up a piece that already sits on a mark and try to move it by just a little. We suppress the starting seat on lift. The player can approach it again after leaving its capture radius. A light grip should suffice on touch where no Shift key exists.

[W3C’s explanation of Dragging Movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements/) distinguishes a single-pointer alternative from keyboard operation. The maps support taps on open terrain or bank destinations. Check tap, drag and keyboard paths separately. This review makes no conformance claim for the other custom controls.

## Original study • identical inputs, two implementations

[Watch the input traces](../media/placer-input.mp4) or run `node tests/placer-study.mjs` in a clone containing the initial draft. Read `.cache/placer-study/study.json` for every input and result. The script loads the actual gesture, session and notch code from each version. It supplies controlled geometry and compares the two sets of defaults together. These traces measure response, with no browser, rendering latency or human participants.

![Equal hand travel with different pickup and capture behavior](../media/placer-input.svg)

| Task and measurement | First draft | Revised |
| --- | ---: | ---: |
| Lift off a captured cap, first movement in 1 px mouse increments | 22 px | 5 px |
| Same path with touch slack | 26 px | 9 px |
| Reach the second center, 20 target pairs spaced 6 through 25 px, 1 px increments | 9/20 | 20/20 |
| Finish an 80 px sweep parallel to a straight edge, hand 2, 5, 9 or 12 px over it | 0/16 | 16/16 |
| Refuse every sample with the hand 18 or 24 px beyond that edge | 8/8 | 8/8 |
| First rounded value past a 45° catch with half-degree increments | 52° | 46° |

The old 10 px magnet could hold its original mark through 16.5 px. That explains all 11 misses on the second center. The revised magnet permits a clearly nearer seat to take over. The test deliberately includes pairs closer than a player sees. The map also thins crowded suggestions before display. A 12 px pair in the movie isolates the engine rule. The separate [terrain sweep](PLACER-PLAYTEST.md) uses the real visible marks.

For each edge distance we sampled 41 times at 9, 16, 32 and 64 pixels per meter. The solver had to reach the end without ever accepting a point in forbidden space. We held the wall straight and the step size fixed. Corners and fast jumps may still break contact. A far refusal is deliberate so a miss cannot pull a piece across the pool.

At 45° the former 4.95° catch band held for 8.1675° on departure. The old curve predicted roughly 51° immediately after release. The first test input beyond that boundary is 53.5°, which returned 52° after rounding. The revised wheel eases from the stop, making 46° reachable on this pass. To test the feel, ask for a neighbor as often as the exact stop.

## Proposed paired trials

Compare the baseline with one change at a time on the same terrain. Alternate which comes first. Repeat each approach from both directions with a mouse and a real phone. Give the player a goal without explaining the magnets. Show a reference pose for fine-angle tasks. Have the observer check the saved angle after release so players need no numerical prompt in the app. Compare first-try success rates, corrections per attempt and unintended changes separately by input.

| Task | Keep the change only if |
| --- | --- |
| Sweep A to B in SHROOMZ, hesitate halfway, then place in open ground. | Wrong-neighbor drops fall, midpoint jitter causes no repeated switching and free drops still work. |
| Land on 45°, move to 46°, then sweep to the end stop in SPHERES. | More first attempts reach 46° without losing exact hits at 45° or either endpoint. |
| Move a deer from home to a legal preview, then over water. Predict the release before lifting. Repeat with a valid tree swap and a blocked return site. | More predictions match the landing or the return home. No failed swap changes either occupant. |
| Sweep the FRONDZ pad diagonally, pause on one axis and continue on the other. | Players identify the held axis more often without an increase in unintended catches. |
| Cross the same rock in Follow and Fixed. Repeat in grayscale with motion off. | Players foresee the lift or rejection more often. No accepted landing intersects the rock. |

Finish with a minute of free play in the full game. The isolated preview omits the live waterfall and sound. Offer both versions again and record which one people choose to keep playing and why. Faster target hits alone cannot tell us whether the instrument feels fun.

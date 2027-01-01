# WaterfallSim guiding principles

**Make a waterfall you can play.** Leave it running and a whole world performs for you. Open an app and the next moment is yours.

In [Carmine Returns](LIVING-SCORE.md), a pulse of pink dye lands on a low note. A recording of water played backwards answers it. Set **Dye feed** to **Manual**, wait for the last pulse to land and press **Dose now**. You’re playing the piece.

Use these principles to design and review changes. The [creed](../CREED.md) sets the rules for app ownership and signal routing. The [UX principles](UX-PRINCIPLES.md) cover behavior. The [UI design guide](UI-DESIGN.md) shows how to lay out a playable instrument.

## 1. The wallpaper is the show

Every task has a home in an app. Keep the camera controls, eyedropper, throwing gesture and [placement maps](PLACER.md) inside their windows. Give the player a live view there when they need to aim. The wallpaper shows the result. Even an armed tool must leave the main picture free of gestures and invisible targets.

Close every window and the performance carries on.

## 2. Give each app one irresistible thing to do

Think of a rack of inventive VSTs from the 1990s and early 2000s. Tilt the [rainstick](audio/RAINMAKER.md). Bend the river. Pull a gap in the falling sheet. Break a big system into instruments you can pick up in seconds and spend an evening mastering.

Give the whole face a distinctive, coherent theme or use the system look throughout. Space controls evenly. Keep the main gesture, its feedback and fine adjustment together, even on a phone. Avoid stacks of accordions and trips through menus. Keep familiar controls steady under the hand as values move.

## 3. Make the first move obvious. Leave the second to the player

Respond while the player moves. Explain a blocked control beside it. If someone wants haze around a frozen waterfall, [DRYFT](DRYFT.md) can tell them “Mist needs falling water. Fog works on ice.” They can reach for the fog tube without leaving the app or thawing the falls.

Keep app navigation in the desktop and shared window frame. Keep the task in the current window. Let players find other instruments through Apps, search and Explorer. Browsing leaves the scene alone. One gesture gets one undo. Make good accidents easy to save.

## 4. A setting lives once

Give every configuration value one stable address, definition and owner in the central registry. [Explorer](PARAMETERS.md#explorer) shows every setting. The owning app makes it playable.

Set **Flow rate** to 17 m³/s in Waterfall Designer. Explorer and [WaterfallScript](WATERFALLSCRIPT.md) should read the same `flow` value. Never keep a second configuration in a panel. Preserve keys across app renames, files, tours and shared links.

## 5. Learn to patch once

LFOs, sidechains (SC), Sens0R, [Octopus](audio/OCTOPUS-SC.md), macros and controllers should share a mapping system and familiar gestures. Find a target, set the range, see the source and watch the result. Keep the hand-set value visible beside the live one.

Let a kick clear the mist and lift the spray together. Give the snare a little extra spray. Disconnect the snare and the kick should still do both jobs.

In [PX-24](reviews/ui-atlas/rhythm.md), paint a lane of bars, map a destination and switch Layer on. The player should be able to hear or see the modulation, switch it off and find the original pattern and destination intact.

## 6. The graphics engine never plays a note

Graphics and simulation must never reach into WaterfallAudio. [Sens0R](audio/SENSOR.md) measures the world. Only a visible, editable, removable connection can send that reading to a specific audio input. This includes continuous changes to pitch, filters, gain, pan and effects.

A hammer can swing in silence. Patch its strike to Belfry and the bell rings. Belfry still chooses the pitch and pan. Unplug it, save and reopen. The hammer stays silent.

## 7. Make WaterfallAudio worthy of a professional studio

Meet professional DAW standards for timing, fidelity, headroom, metering, routing, recall and export. Aim to beat the best DAWs at performing a living world. Compare the same musical task at matched listening levels and watch where musicians lose time or control.

Each instrument owns its sound. Mixer owns the mix. Орбита owns tempo, swing and reference pitch. Respect zero and mute. A slow frame or a hidden editor must never steal the beat or cut off a reverb tail.

Keep monitor controls distinct from edits to the mix. [SCRUBZ and the Volume wheel](audio/TAPE-TRANSPORT.md) share the listener’s recent audio. Rewind, switch to Live, then try Back while the earlier moment is still available. The recorded mix and automation should keep moving forward.

## 8. Give every scene a moment worth playing again

Direct the water, camera, light, movement, original music, [macros](reviews/MACROS.md) and automation as one performance. Leave room for quiet. Pursue the finish of a great video game, from deliberate pixel art to [hyperreal water and rock](REALISM-REVIEW.md).

Make every factory trick available through ordinary settings and visible routes. The same scene under a different name must behave identically given the same state, inputs and device conditions. Players should be able to build it too.

## 9. Make it play well on the slowest supported machine

Aim for a playable scene in **under five seconds** on cold start and on an unseen scene change. Time [first motion](reviews/LIVE-LOADING.md), the first app gesture that changes the result and full detail separately. A moving preview only answers the first question. In the 1.21 review, all 13 tested desktop GPUs showed motion within five seconds. Full detail took up to 30.88 seconds on a switch. The playable target still needs its own measurement.

Test across graphics cards, phones, audio interfaces, sample rates and buffer sizes. Adapt rendering cost while preserving the composition, the musical clock, control response and the player’s saved settings.

## 10. Build with the tools we give other people

Could someone build WaterfallSim with the [public SDK](architecture/SDK-PLAN.md)? Expose as much as possible and prove it in a clean external app using the installed packages. If an example needs private engine code, improve the public interface.

Keep [audio, simulation, rendering and UI responsibilities](architecture/README.md) clear. Reuse small Lit components and common DOM behavior. Put tunable data in [validated JSON](../packages/waterfall-core/src/sim/config/README.md). Write readable, idiomatic, strict TypeScript in directories organized by responsibility. Comment the hard parts, especially clock conversions, signal paths, units and GPU resource lifetimes.

## 11. Sweat the details. Prove the result

Build original textures and models. Study references, compare matched A/B views in motion and bring them to review panels. Choose excellent free samples, especially Legowelt’s, and free textures where appropriate. Check permission for each intended use and distribution. Keep the [credits](../packages/waterfall-core/public/THIRD-PARTY-NOTICES.txt).

Lint, type-check and run the [full verification suite](GUIDE.md#verification). Look at the pixels. Listen to the sound. Prove what changed, what stayed untouched and what survived undo, save, upgrade and reload. Give someone a task on desktop and touch without coaching them. Watch what they try next.

**Did they keep playing after the test was over?**

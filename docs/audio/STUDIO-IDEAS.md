# Studio ideas for the WaterfallSim mixer

The two strongest additions are **distortion with a clean parallel band** and **independent movement in the early and late reflections**. Both let the player protect the attack or low end while pushing the rest of a sound much further. The next useful experiment is a short, modulated delay that works on any strip. It would bring chorus and flanging to field recordings, water and voices as well as synths.

This review covers 31 published designs, sound banks, collections and host editions as of 27 December 2026. Each has a nickname so we can discuss the feature directly. The comparisons are based on published descriptions. The listening tests below use our own instruments and effects.

The [RIPTIDE and MISTBANK guide](RIPTIDE-MISTBANK.md) describes the implemented controls and signal paths. The rest of this review identifies possible future work.

## First listening tests

| Try | Change one thing | Listen for |
| --- | --- | --- |
| Tiny Acid, then Rivet | Route a clean low-pass around a band-pass feeding a clipper, with a low-pass after it. Compare against filtering the entire distorted signal at matched output level. | The low note or kick should keep its weight while midrange harmonics break up. |
| Drops on Return B | Keep the early taps narrow and steady. Add diffusion and slow modulation to the later field. Compare at the same decay and wet level. | The first splash should stay localized. Repeated metallic echoes should merge into a smooth tail without making the attack wobble. |
| APOLLO on Return B | Feed a follower from the input of the reverb and use it to attenuate just the wet output during speech. | The words should remain clear and the room should return in the gaps. Feeding the follower from the wet signal would suppress the tail itself. |

The existing [Reverb](../../packages/waterfall-core/src/sim/reverb.ts) already has early taps, diffusion, stereo width and modulation. [BLKH0LE](BLKH0LE.md) already scatters arrivals and can sustain a tail. The valuable change is to control **when** density builds and **which** reflections move. Keep geometry, measured rooms, existing room presets and the dry path intact. A dedicated algorithm can live beside the other live tanks. Use independent early and late tone and width controls before adding more room names.

## Effects

| Nickname and feature | WaterfallSim opportunity |
| --- | --- |
| **Three Bridges** routes three resonant filters around one clipper. | RIPTIDE shows nine routes and six curves. Use the [valves](VALVES.md), germanium, iron and magnetic stages on the driven leg. Leave the parallel band clean. |
| **Drift Hall** modulates an all-pass diffusion network, with separate early and late EQ, spatial mixing and ducking. | MISTBANK gives the two stages independent motion and balance. Try a stable center for early arrivals and a wider moving field behind them. Set Mix to 100% for a wet return. |
| **Cliff Walk** pairs modeled early reflections with a generated tail and separate onset times. | Let the scene’s cliff or gorge taps establish location. Start the diffuse tail later without also moving those taps. Test the same tank in two landscapes. |
| **Ember** combines a valve stage with filtering, dynamics and EQ. | Provide an example chain with low cut before the valve and a bell after it. Swap the order using [rack editing](EFFECT-CHAINS.md) so the difference is audible at equal levels. |
| **Brass Dial** shows input and output spectra with a passive-style EQ curve. | EQ+ already models loaded networks and complementary boosts and cuts. Overlay measured input and output on demand. Distinguish the fixed response line from signal-dependent coloration. |
| **Dust** separates anti-aliasing, reconstruction, jitter and quantization. | The [Bitcrusher](CONVERTER.md) already covers these. Add a short comparison on one chime with Fold, Images and Jitter introduced individually. |
| **High Water** offers automatic makeup, selectable detection and soft clipping. | Add a level-matched audition to Peak or the new distortion. Keep automatic gain out of the fixed Master safety stage. |
| **Sixteen Steps** has individual mutes on a sixteen-step delay. | [Multitap](MULTITAP.md) already has sixteen loops and editable lanes. Add temporary mute and solo without losing tap levels or changing the feedback memory. |
| **Twin Trails** combines stereo time offset and a selectable post-filter. | Offer linked offsets in Return A’s Stereo mode. Keep the first echo centered in time as width changes. Retain the existing feedback limits. |
| **Crossing** can position the two delayed channels independently. | Let players move the first left and right returns separately from crossfeed. Reuse [SPACEDUB](SPACEDUB.md) for head and tape character. |
| **Four Streams** routes four delay lines in nine arrangements and can place a filter inside or outside the loop. | Prototype two paths in series and parallel before adding four. Demonstrate one darkening each repeat while the other applies the same tone to every repeat. |
| **Three Voices** blends three modulated bucket-brigade delay voices. | Bring the motion of WF-33 and WF-2080 to any strip. Begin with three detuned delay taps, one common rate and adjustable phase spread. Check mono fold-down on sustained tones. |
| **Undertow** uses a swept bucket-brigade delay and supports mid/side processing. | Extend the same short-delay prototype with signed feedback and a shorter sweep. Keep central bass steady by moving only the sides. Preserve the pitched Comb presets. |
| **Twin Sweep** drives a phase shifter with two oscillators. | Try a bounded all-pass chain with a slow sweep and a smaller beat-synced second movement. Compare the moving notches with the short-delay version on Falls. |
| **Carousel** combines ensemble and two filters with selectable routing and modulation. | Combine the proposed chorus with [FUMAR0LE](FUMAR0LE.md). Save two demonstrations with the order reversed and the same hit follower driving the filters. |

## Instruments

| Nickname and feature | WaterfallSim opportunity |
| --- | --- |
| **Kick Stack** layers synthesized kick bodies and samples with editable envelopes. | Give [Rivet](RIVET.md) a separately adjustable attack and body. Try a short synthesized drop over the existing kick, with polarity and onset checks before adding more layers. |
| **Pocket Kit** combines a compact seven-voice kit with articulations and expressive sequencing. | Add open, closed and choked hat choices on a single Rivet lane. Keep the existing two-bar rhythm and velocity contour. |
| **Deep Kit** gives each drum voice a mixer channel and offers two effects buses. | Let users send the snare to the room while keeping the kick dry. Try per-voice sends before expanding the main mixer. |
| **Live Kit** includes live entry, per-voice dynamics and trigger outputs. | Rivet already emits hit signals. Offer one-click mapping from kick to room ducking or hat to filter sweep, with a visible indication of the active route. |
| **Slide Bass** lets players override accents and slides during playback. | [Tiny Acid](TINY-ACID.md) already has seeded slides and accents. Add momentary overrides that release on pointer cancellation or lost focus and leave the stored phrase intact. |
| **Layer Cake** combines multiple synth layers, arpeggiation and per-layer processing. | Let players solo one [WF-2080](WF-2080.md) layer while editing its envelope, then return to the saved blend. Start with four existing parts and measure voice cost. |

## Sound banks, bundles and other formats

| Nickname | Idea for the mixer |
| --- | --- |
| **Floating Keys** | Its pad and sequence pairings suggest a [WF-33](WATERFALL-33.md) texture with a separate moving upper voice. |
| **Hard Edges** | Its aggressive textures suggest a set of original [BAD MATH](TEKHER.md) impacts through the new distortion. |
| **Wood and Wire** | Its acoustic emphasis suggests a WF-2080 collection with performance controls for attack and brightness. |
| **Moving Lights** | Its evolving sequences suggest Tiny Acid variations that keep the same phrase while switching circuit character. |
| **Pebble Kit** | A dedicated drum library suggests tagging original water strikes by attack, body and decay for Rivet. |
| **Rhythm Shelf** | Group Rivet, BAD MATH and Tiny Acid into a guided rhythm session using one shared clock. |
| **Effects Shelf** | Group effects by what the player wants to hear, such as grit, movement or distance. Reuse the same source for each comparison. |
| **Full Studio** | Give instrument, effect and mix presets the same descriptive tags, with clear labels for exactly what each recall will change. |
| **Three Bridges Mini** | This compact rack layout gives the main controls priority. Keep routing, drive and blend immediately accessible. |
| **Dust Mini** | Use the same converter settings and processing in narrow and expanded views. Keep alternate layouts on one engine. |

## Recommended order

1. **Distortion and diffusion.** Compare the two new processors on a source, a return and Master. Try both orders at matched levels. Use the [listening guide](RIPTIDE-MISTBANK.md) to isolate a single change.
2. **A small performance update.** Test tap mutes and live slide overrides. Both make the current instruments easier to play without adding another audio engine.
3. **Reusable modulation.** Measure one stereo delay implementation as chorus and flanger. Compare against the existing Comb filter and instrument ensembles at matched levels. Add a separate phaser only if its sound justifies another control surface.
4. **Demonstration patches.** Use existing recordings and synthesized sources to teach what each route changes. Defer large new sample libraries, more converter models and duplicate passive equalizers.

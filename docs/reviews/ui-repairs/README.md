# WaterfallSim instrument repairs · 1.23 to 1.24

[Current 1.25 atlas](../ui-atlas/README.md) · [Original 1.23 review](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/6b80df67f092d32ee5864966c0552cdfeb9db3af/docs/reviews/ui-atlas/README.md) · [Control counts](controls.tsv) · [Measured positions](geometry.tsv)

Try three moves. In Drop, compare the knobs and socket strips under the two-line Release height label. In Tape, press 7.5, type 8 into Speed and see that no standard key remains pressed. In ALT4R, turn the slab, restore its dimensions, then reset Shape. Only the last action should undo the turn.

| What the player sees | Width | Before | After |
| --- | ---: | ---: | ---: |
| Vertical spread of the three Drop LFO A centers | 1420 | 10.8 px | 0 px |
| Vertical distance between the two ALT4R restore button centers | 1420 | 25.5 px | 0 px |
| Vertical distance from the Tape speed dial to the standard speed choice | 304 | 1237.7 px | 121 px |
| Width of Source in Event Viewer | 320 | 61.3 px | 108 px |

## Read the comparisons

Select an instrument name to see its new capture. **Change** identifies a specific control, layout or feedback change. **Check** names an interaction or rendering property to preserve. Some of those rows have new tests. A picture by itself cannot establish that the interaction works. **Separate work** links to the released PX-24. The comparison measurements on this page retain the earlier build.

The tables cover the original 125 entries in Apps, twelve desktop and library views, the Monolith variant and 23 Mixer inserts. The desktop fixture uses the production window tree with the scene renderer stopped. Scene history uses a paused preset and an actual texture drag. Inserts use the Master chain at the stated panel width, including the area reached by scrolling. A blank live feed in this fixture says nothing about the scene on a running GPU.

The browser measured in CSS pixels at desktop 1420 × 900, touch 390 × 844 and touch 320 × 700. The matching insert widths are 944, 374 and 304. The comparison uses the original review’s counting rule. Count enabled control rectangles with at least 99% intersection, excluding the decorative rotor. Count native selects and comboboxes together. Binary means a native two-option select. Small means a measured side under 24 pixels. A cropped control can leave this count without becoming easier to use. A larger label or touch area can surround a small rectangle.

Geometry uses coordinates relative to each captured window or insert. Positions below a window’s visible height belong to scrollable content. A zero intersection means the target was outside the opening view. Compare controls serving the same job, even where two buttons replaced a picker.

## What changed in WaterfallSim 1.24

The original review used 1.23. These captures include the 1.24 desktop. On an instrument with a local strip, **Chain** brings its own controls into view. The window frame also offers Mixer. For instruments whose processing lives in Mixer, the frame shows a single **Chain ↗** action. The face no longer repeats that link. The extra title buttons are part of the measured control counts.

**SCRUBZ** arrived after the review. Compare the [desktop](1420/scrubz.webp), [390 px phone](390/scrubz.webp) and [320 px phone](320/scrubz.webp). There is no earlier capture to compare, so it has no row in the before-and-after counts.

## Three things to try

| Put a gate in motion | Inspect the patch | Check the edit |
| --- | --- | --- |
| ![HEADWORKS with the two mode keys and a warning about enabling flow](320/headworks.webp) | ![Macros with the targets of Canopy Distance next to its knob](390/macros.webp) | ![History showing Texture scale from 1 to 1.3 in one step](320/history.webp) |
| Select the other gate type. The mode change enables the gate. Press the selected key again and it should leave the settings alone. | Open Scene macros from the desktop. The last dial in the Music bank names its targets. Changing the window width must preserve those targets. | In a fresh scene, drag the surface profile in Textures. Close it and open History. In the pictured run, six pointer moves produced one edit. Undo restores the original scale. |

## Repeat the review

- Start with the [listed app windows](../../../tests/app-windows.mjs). Open each in a fresh desktop session or close it before moving to the next one. Use the three viewports above. Wait for the fonts and the panel’s first update. Include the window frame when measuring coordinates.
- Check the first view before scrolling. Compare visible labels and hit areas. Try typing a nonstandard value, step through with the keyboard, drag away from the original target and release. Open another app through Apps, return and undo. The same setting should be selected in Explorer.
- For a row of related controls, measure each center as top plus half the height. Compare the vertical spread within that row. For paired buttons, check both the baseline and the clickable rectangle. A matching center alone can miss a shorter hit area.
- Run the [tool fit checks](../../../tests/tool-fit.mjs) on the desktop fixture with an active recipe. Exercise the [binding dials](../../../tests/bindings-device.mjs), [Input and Sens0R](../../../tests/input-window.mjs), [instrument channel layout](../../../tests/audio-layout.mjs), [Tape](../../../tests/tape-panel.mjs), [Gate](../../../tests/gate-browser.mjs) and [EQ](../../../tests/eq-panel.mjs). Use the [interface runner](../../../tests/interface.mjs) and [toolbar runner](../../../tests/toolbar.mjs) for their respective fixtures.
- Repeat on live hardware for scene rendering, the camera feed, sustained audio, latency and startup time. These captures alone cannot settle those questions.

## Desktop and libraries

| Instrument | Review | What to look for |
| --- | --- | --- |
| [Toolbar](390/toolbar.webp) | Check | Keep the three scene controls on one baseline. Exercise long titles and preview hover. |
| [Apps](320/launcher.webp) | Change | Search, favorites and the view switch share one line. The category strip keeps its own row. |
| [Scene library](390/presets.webp) | Change | Give the three card actions 44 px of height in the narrow grid. The grid’s row calculation uses the same measure. |
| [Tours](390/tours.webp) | Change | The sticky bar identifies the show and duration that Play will start even while another preview is visible. |
| [Scene crossfader](320/crossfader.webp) | Change | Keep Cancel and Keep mix together when the footer wraps. Give the slider keyboard focus without covering the actions with its tooltip. |
| [Explorer](320/explorer.webp) | Change | Explain the collapsed scene root on phones. Leave the path available after expansion and during search. |
| [Macros](390/macros.webp) | Change | A lone assigned dial in a named bank uses its empty space to list its actual targets. |
| [Photo](390/photo.webp) | Change | Live and Path tracing sit together, as do Current and Ultra. Both light paths reuse the Samples setting. |
| [Randomize](390/shuffle.webp) | Change | State the sound choice beside Randomize. A seed still edits only the preview. |
| [Scene JSON](390/json.webp) | Change | Give Apply a separate row explaining replacement. Invalid input returns focus to the unchanged buffer. |
| [Share](390/share.webp) | Change | Explain the local download and GitHub clipboard handoff before the buttons, including who can read a gist. |
| [Controls](320/help.webp) | Change | Give Edit bindings its own button treatment and increase the help links’ touch height. |

## Water

| Instrument | Review | What to look for |
| --- | --- | --- |
| [Waterfall Designer](320/designer.webp) | Change | Reserve room for routes, Fold and Close before clipping the title. The move handle keeps the full name. |
| [HEADWORKS](320/headworks.webp) | Change | Both gate modes sit by the diagram. Warn that switching modes enables flow. Re-selecting the current mode has no effect. |
| [Flood Memory](320/flood.webp) | Change | Separate the grip positions using measured panel width and shorten the labels on small screens. |
| [Upstream River](390/river.webp) | Check | Keep the numbered channel cross-section and all five quantities together. |
| [WHITEWATER](320/whitewater.webp) | Change | Wrap the parameter strip and keep scene selection outside the app. |
| [Farbank](390/farbank.webp) | Change | Group path controls with their sockets. |
| [Stacks](390/stacks.webp) | Check | Retain the preview scale. Compare it against a running surge during renderer testing. |
| [Foam](390/foam.webp) | Change | Bring back the measurement on focus or drag. |
| [RiPPLEZ](390/ripplez.webp) | Check | Retain the touch pad and four independent controls. Check ring positions with a rendered puddle. |
| [Spheres](320/spheres.webp) | Change | Center the printed square, empty state and map above the placement keys, keeping both side margins. |
| [Icicle](320/icicle.webp) | Change | Reflow into three columns and stack the readouts within the glass. |
| [UNDERWATER](390/underwater.webp) | Change | Report the entry depth using the same calculation as the dive. Remove the main-view shortcut cue. |
| [FATHOMZ](390/fathomz.webp) | Change | Calculate the displayed release count from the launch settings. |
| [Mr. BOILS](320/mudd.webp) | Change | Move the vent cue into view. |
| [TOXIC](320/toxic.webp) | Change | Separate the current look from the nameplate. |
| [Hydrodynamics](390/hydro.webp) | Change | Show the running whirlpool mode and live speed. |
| [DEBRIS](390/debris.webp) | Change | Identify what Clear will remove in the current feed. |
| [TENSION](320/tension.webp) | Change | Put the view switch outside both release targets. Map ripples to the full tray and leave Liquid selection in Apps. |
| [Liquid Love](390/liquid.webp) | Change | Report the A and B base volumes together as a 100 mL pair, independent of later ingredients. |
| [Gallium](1420/gallium.webp) | Change | Share row heights across Surface and Contact while the bead remains centered. |
| [Caldera](390/caldera.webp) | Change | Report saved and live front positions during tracking. |
| [Walker House](390/walker.webp) | Change | Align socket banks and keep the Ropes measurement with the preview. |
| [Droplets](390/droplets.webp) | Check | Preserve the four handle directions and test the Profile parameters. |
| [Chroma Flow](320/chroma.webp) | Change | Lay the four tabs out in two equal rows. |
| [Riveria](390/resort.webp) | Change | Explain that a preset turns the pool on. |

## Tools

| Instrument | Review | What to look for |
| --- | --- | --- |
| [Orbit](390/orbit.webp) | Change | Label the starting view separately from the live camera. At 320 px, protect the first row of values beneath the preview. |
| [Pour](390/pour.webp) | Change | Use the shared dial bank layout so labels can wrap without separating socket rows. |
| [Splash](320/splash.webp) | Change | Place Test burst directly under the trajectory. |
| [Skip](320/skip.webp) | Change | Place Throw one near the preview. Print the release height and timing there even when laptop-sized windows need the four compact groups. |
| [Drop](1420/drop.webp) | Change | Share vertical space across all three labels, so a wrapped Release height cannot lower its knob or sockets. |
| [Loupe](390/loupe.webp) | Check | Keep the three modes and check that Split preserves magnification, size and crosshair. |
| [Time scale](390/speed.webp) | Check | Keep marked speed keys and clear the selection between marked values. |

## Scene

| Instrument | Review | What to look for |
| --- | --- | --- |
| [Boulder](320/boulder.webp) | Change | Report placement count and teach the material scroll gesture in place of outbound shortcuts. |
| [Growroom](390/growroom.webp) | Change | Explain which controls unlock each bank. |
| [OPIUM](390/opium.webp) | Change | Stagger the five stage names to keep them readable on a narrow track. |
| [FRONDZ](320/frondz.webp) | Change | Give the captions equal space. |
| [OPEN WIDE](390/openwide.webp) | Change | Show what carving has unlocked. |
| [SHROOMZ](390/shroomz.webp) | Check | Keep the selected specimen by Plant when changing pages. |
| [CLIFFZ](390/cliffz.webp) | Change | Highlight the Formation setting corresponding to the handle under adjustment. |
| [Entrances](390/entrances.webp) | Check | Keep Auto distinct from a manually selected opening. |
| [OLD GROWTH](390/oldgrowth.webp) | Check | Preserve the tree’s height in metric and imperial units beside the ruler. |
| [MOSS](320/pelt.webp) | Change | Give the active look its own place outside the branding. |
| [HUSH](320/hush.webp) | Change | Keep herd controls between portrait and map. |
| [FELIS](390/felis.webp) | Change | Use Edit coat for the editing page to tell it apart from Coat in the render menu. |
| [Hey Dude!](390/heydude.webp) | Check | Keep the selected horse synchronized with the arrows and walk controls. |
| [TINSEL](320/tinsel.webp) | Change | Keep the placement key above the map beside the framed preset. |
| [Campfire](390/campfire.webp) | Change | Offer six bank keys and an overview. A second press returns to the overview. Explorer can reveal a hidden bank. |
| [DRYFT](320/dryft.webp) | Change | Retain the invitation to start a single tube on a small vat. |
| [ALT4R](320/altar.webp) | Change | Keep the names on all six designs, Centre and Inspect. |
| [ALT4R · Monolith](1420/monolith.webp) | Change | Align the two restore commands. Describe three dimensions versus six page controls and test each separately. |
| [Beamz](390/beamz.webp) | Change | Underline the selected fixture independently of the lamp’s power indicator. |
| [LIGHTWRITER](390/lightwriter.webp) | Change | Put Pen by the numbered drawing area. Show a dashed guide with the light off. |
| [WRLDS.WRL](320/wrlds.webp) | Change | Add previous and next page controls and give all four pose readouts the same baseline. |
| [Orrery](390/orrery.webp) | Change | Highlight the angle readings during a drag. Light & sky leads straight to the local banks. Keep the clock clear of the orbit switch. |
| [SunO)))](390/suno.webp) | Change | Show separate live levels for emitter and ice halos. |
| [Moonbeamz](320/moonbeamz.webp) | Change | Keep the full Spread reading in the narrow bank. Show the moon and water readings without leaving the instrument. |
| [Local Forecast](390/forecast.webp) | Change | Light the corresponding interval of the live chart on focus and hover without seeking. |
| [SKYYB0X1000](390/skybox.webp) | Change | Move the second Haze and Digital sky pair alongside the adjustment bank on narrow screens. |
| [Liminal Spaces](390/hall.webp) | Change | Label the preview count and show the saved count separately. |

## Image

| Instrument | Review | What to look for |
| --- | --- | --- |
| [K0LORS](390/color.webp) | Change | Put the complete graph first when scrolling a narrow console. |
| [LENS](390/lens.webp) | Change | Keep aperture and focus beside their respective diagrams. |
| [GR1PH4ND](390/grip.webp) | Change | Move Replay entrance beside the Framing values, distinguishing live pose from the starting pose. |
| [Textures](390/textures.webp) | Change | Compare the scene feed with a local shaded reference. Release the feed while the reference is in use. |
| [Darkroom](320/darkroom.webp) | Change | Place gain immediately after the film frame on narrow screens. |
| [PHiLTER](320/philter.webp) | Change | Align power with display format. |

## Video

| Instrument | Review | What to look for |
| --- | --- | --- |
| [Glitch & Bash](320/bash.webp) | Change | Shorten the monitor so Bash Image and the seed stay close. |
| [SCENE.EXE](390/demo.webp) | Change | Distinguish the example from applied effects and explain the bypass state. |
| [JUL1A FRACTER](390/julia.webp) | Change | Wrap Orbit controls earlier. |
| [Screensavers](390/saver.webp) | Change | Show the warning next to the replacement choice. |
| [Video effects](390/videofx.webp) | Change | Keep fade time with the fade action. |
| [VideoRack](320/videorack.webp) | Change | Align the seed mapping controls with Wet and Dry. |
| [VIDEODUB](390/videodub.webp) | Change | Label the active spacing unit beside the taps. |
| [Video Router](390/router.webp) | Check | Check that cueing a source leaves the on-air selection unchanged. |
| [PATHFINDER](390/pathfinder.webp) | Change | Enlarge the transport and its touch cue. |

## Rhythm

| Instrument | Review | What to look for |
| --- | --- | --- |
| [PX-24](../ui-atlas/390/px24.webp) | Separate work | Both lanes use bars in 1.25. Compare [desktop](../ui-atlas/1420/px24.webp), [390 px](../ui-atlas/390/px24.webp) and [320 px](../ui-atlas/320/px24.webp). The [earlier capture](390/px24.webp) predates [#765](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/765). |
| [LFO Studio](390/lfo.webp) | Check | Keep independent wave, rate and depth for each oscillator. |
| [Octopus](390/octopus.webp) | Change | Keep Bypass by Result. Preserve the selected Mix mode in each theme and leave signal setup in its owning app. If a setting is occupied, typing its exact key should explain why it cannot be selected. |
| [Sens0R](320/sensor.webp) | Change | Align the tabs and shorten the scope on phones. Show input depth and reflection routing locally. |
| [Rivet](320/drums.webp) | Change | Place the mapping rows beneath their respective controls. |
| [∞](390/infinity.webp) | Check | Check loop and start position through a speed change. |
| [Agate](390/agate.webp) | Check | Check ring rotation against first hit and pulse count. |
| [BAD MATH](390/tekher.webp) | Change | Identify the destination at the B clock. |

## Instruments

| Instrument | Review | What to look for |
| --- | --- | --- |
| [Tiny Acid](390/synth.webp) | Change | Keep Wave and Level paired. |
| [Steel pan](320/steel.webp) | Change | Restore octave labels to the pads. |
| [Didgeridoo](390/didgeridoo.webp) | Check | Check that releasing a drag over the accent strip adds no accent. |
| [Belfry](320/bells.webp) | Change | Keep the two sources over the two handles. |
| [Rainmaker](390/rainmaker.webp) | Change | Center Tilt without changing the other controls. |
| [Sankyoku](390/sankyoku.webp) | Check | Keep string identity through rotation and scroll. |

## Voices & drones

| Instrument | Review | What to look for |
| --- | --- | --- |
| [Chant](390/chant.webp) | Change | Restore the pitch readout. |
| [Choir](390/choir.webp) | Check | Check for continuous pitch and resonance at seams. |
| [Strata](390/drone.webp) | Check | Check equal pitches, Unison and the retained drift period. |
| [Brïn Éo](320/brin.webp) | Change | Keep trace names legible when the first beat crosses the label. |
| [2815](390/city.webp) | Check | Keep a passing car at the speed it started with. |
| [Divine Moment of Truth](320/carrier.webp) | Change | Let the scene subtitle give way before the long title reaches the window buttons. |
| [WF-2080](320/wf2080.webp) | Change | Keep all four layer keys alongside Value, in a two-by-two bank. Keep Chain in the title bar and remove the second Mixer link from the panel. |
| [PAN•FORD](320/panford.webp) | Change | Give transport its own space outside the trace. Shorten the Pitch group at phone widths. Keep Chain in the title bar and remove the second Mixer link from the panel. |
| [WF-33](320/wf33.webp) | Change | Check that path selection leaves the joystick in place. Keep Chain in the title bar and remove the second Mixer link from the panel. |

## Editors

| Instrument | Review | What to look for |
| --- | --- | --- |
| [Tour Editor](390/timeline.webp) | Check | Keep cue identity, timing and thumbnail tied to the same selection when reordering. |

## Timekeeping

| Instrument | Review | What to look for |
| --- | --- | --- |
| [Орбита](320/orbita.webp) | Change | Keep milliseconds and pitch name below the units when there is no room beside them. |

## Soundscape

| Instrument | Review | What to look for |
| --- | --- | --- |
| [LEAKYPIPE](320/leakypipe.webp) | Change | Check the tap threshold and one-shot drip independently of continuous flow. Keep Chain in the title bar and remove the second Mixer link from the panel. |
| [Falls](390/falls.webp) | Check | Keep each fader paired with its reading at narrow widths. |
| [Noise Machine](390/noisemachine.webp) | Change | A new noise color changes only that setting. Ocean keeps its Wave period editor while a live modulation changes color. |
| [FireSound](390/fire.webp) | Change | Show the gesture cue beside the glass. |
| [Aviary](320/birds.webp) | Change | Put the two drag readings by the perch. |
| [Mushikago](320/crickets.webp) | Change | Move the counts closer to their controls. |
| [Field recorder](390/field.webp) | Change | Put recording choice before the dry meters. |
| [APOLLO](320/apollo.webp) | Change | Bring Level beside the prompt. |
| [SCRIPTURE](390/scripture.webp) | Change | Keep Level with audition controls. |

## Sound design

| Instrument | Review | What to look for |
| --- | --- | --- |
| [Mixer](320/mixer.webp) | Change | Put the route button on the fixed strip’s heading row. Engrave the maker’s name directly into the console. |
| [Input](320/input.webp) | Change | Align both rows on a three-column grid. Report playback and Glue status locally. Switch instruments through Apps. |
| [SPECTRASCOPE](390/spectra.webp) | Change | Dim the plot background to keep low signals distinguishable. |
| [Grains](390/grains.webp) | Check | Keep the two knobs paired and check scrubbing against the live blend. |
| [Metal](320/metal.webp) | Change | Keep Level by the dry meter. Reduce tick labels where the scale gets too short to print them all. |
| [SP1R1TB0X](390/spirit.webp) | Check | Keep both frequency handles independently reachable at minimum bandwidth. |
| [PUREMOODS](390/puremoods.webp) | Check | Preserve printed names and the agreement between pointer and selection. |
| [BEAT DEVIL](390/beatdevil.webp) | Change | Label the nine positions on the dial. |

## Educational

| Instrument | Review | What to look for |
| --- | --- | --- |
| [Encascada](320/encascada.webp) | Change | Allow the masthead to grow with the subtitle and keep the gold rule clear. |

## System

| Instrument | Review | What to look for |
| --- | --- | --- |
| [History](390/history.webp) | Check | Verify the loaded scene’s edit list with a single drag and undo. |
| [ON AIR](390/onair.webp) | Change | Show when the scene preview awaits its first frame. Separate sound inclusion from the actual audio state. |
| [Widget](320/widget.webp) | Change | Show a waiting message until timing samples arrive. |
| [Event Viewer](320/events.webp) | Change | Keep Source with the severity counters. Copy and Clear share a row with Search. |
| [ACHIEV~1.EXE](320/achievements.webp) | Change | Mirror the selected task above the list. Preserve secret tasks and the confirmation for Start over. |
| [DITT0](390/ditto.webp) | Check | Preserve soft wrapping and the distinction between a logical line and visible rows. |
| [WaterfallScript](320/waterfallscript.webp) | Change | Size the artwork to the command area so the prompt and example remain visible. |
| [UI Settings](390/interface.webp) | Change | Mark the inert miniature as a theme preview. |
| [KEYBINDINGZ](320/bindings.webp) | Change | Reserve two lines for every label in the five-knob bank. |

## Mixer inserts

| Instrument | Review | What to look for |
| --- | --- | --- |
| [Tape](374/rack-tape.webp) | Change | Put the five speed stops beside the exact speed control. Between stops, none of the five keys claims the value. |
| [EQ](944/rack-eq.webp) | Change | Separate live feedback from edit scope. Reset defaults to this band after a scene change. Audition follows the active channel. Copy and Swap name their actions. |
| [Glue](374/rack-glue.webp) | Change | Identify the stored Clean Color and leave app navigation to Apps. |
| [Converter](304/rack-converter.webp) | Change | Align the choices and keep the Range instructions near the control. |
| [EQ+](374/rack-eq-plus.webp) | Change | Show comparisons, Stage stops and direct Position keys in the inline rack. |
| [Reverb](374/rack-reverb.webp) | Check | Preserve the inactive rate position and add a regression check. |
| [BLKH0LE](374/rack-blkh0le.webp) | Change | Give Hold its own pedal. |
| [FUMAR0LE](304/rack-fumar0le.webp) | Change | Give coincident vents separate targets while retaining their underlying frequency and peak. |
| [AUDIOWARMER](304/rack-audiowarmer.webp) | Change | Keep the mode by the splits, mark inactive bands and retain Warmth in its row. |
| [Gate](374/rack-gate.webp) | Change | Report both thresholds on the graph and in the accessible reading. |
| [TURBULENCE](374/rack-turbulence.webp) | Change | Open Studio on activation and keep inspection and Explorer reveal available in Original. |
| [Spectrum](374/rack-spectrum.webp) | Change | Separate eight bands from output and identify edited bands. |
| [Trails](304/rack-trails.webp) | Change | Reflow from four columns to two. |
| [Peak](304/rack-peak.webp) | Change | Keep pins close to the controls and preserve the guard explanation. |
| [Dotted](304/rack-dotted.webp) | Change | Limit the distance between pins and their dials. |
| [Drive](304/rack-drive.webp) | Change | Use a dedicated Dry and Wet row at narrow widths. |
| [ROT0R](304/rack-rot0r.webp) | Change | Put Ramp in the transport. |
| [Wavefolder](304/rack-wavefolder.webp) | Change | Label traces and move the Mix pin closer. |
| [SPACEDUB](304/rack-spacedub.webp) | Change | Stack the preset area and center the final Mix control. |
| [Comb](304/rack-comb.webp) | Change | Pair the note and Hz readings. |
| [RIPTIDE](374/rack-riptide.webp) | Change | Use latches for Limiter and Makeup. Keep Ceiling separate and stack the signal path when narrow. |
| [MISTBANK](304/rack-mistbank.webp) | Change | Show the locked amount as a percentage. |
| [UNDERTOW](374/rack-undertow.webp) | Change | Identify the page for each band and distinguish Curve from Family. |

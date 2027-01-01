# WaterfallSim studio map

**Select a channel name to open its rack.** Mixer opens on **Active**. Choose **All** to see every source plus the two returns and Master. A strip you edit stays visible until you close Mixer, even if you turn the sound off. Each device controls the same sound in Apps and Mixer. Open **Add effect** to preview an insert. Select its name to put it in the chain. Double-click a device header to fold it. A folded device still processes audio.

Open **Apps** from the waterfall orb on desktop or phone. Look in Utilities or the corner where you placed it. Type part of a name to narrow the list. Press the arrow keys to move and Enter to launch. Escape closes the list. Choose **UI Settings → Window theme** to change the desktop. [Compare the six workstation themes](reviews/WORKSTATIONS-30.md).

**Find an app** by typing its name, its function or a keyword such as **#audio**. Hover or use the arrow keys for a live preview. Click the star beside a name to save it. Filter with the star by the search box.

**Noise Machine** has its own channel in **Soundscape**. The **White**, **Pink** and **Brown** buttons change the noise color while keeping the current level, tone and modulation. Choose **Ocean waves** or **Crosscurrents** from the preset menu to use **Wave period**, which sets the average time between breakers. For the ocean on its own, choose **Ocean waves** in the Mixer’s sound presets.

**LFO A** and **LFO B** run independently of tempo and each other. Pick a shape and a target for each, then raise **Depth**. To hear a slow change in level with a longer stereo drift, try **Crosscurrents**. Set either depth to zero to stop its effect while the other keeps running.

**[Campfire](reviews/FIELD-GUIDE-32.md#make-a-fire)** controls the fire in the scene. Pull its flame up to raise it, or sideways to change the draft. **FireSound** controls the separate sound channel.

**[Spheres](SPHERES.md)** places orbs and ribbons around the falls. Morph spheres into rings, grow spikes, set up movement and drips, or inspect the forms with live scopes.

**[DRYFT](DRYFT.md)** mixes fog, mist, ash, embers, pollen, fireflies and glitter in the ether vat. Drag the handles in the glass to move fog and shape the mist and embers. Each tube shows what is set, what is in the air and why a layer is missing.

Press **Y** to open [Explorer](PARAMETERS.md#explorer). Browse the tree or search for a setting, pin it, or tag related settings together. **Changed** lists your edits since the scene loaded.

**Bottom tools** select on tap. Hold to select and edit. Open the same editor from **Apps** to leave the selected tool alone. Drag a flight plot or turn a dial to edit the same scene values you see in Explorer. The Loupe controls affect only the inspection view.

**Morpheus** lives inside **Apps → Tour Editor**. Choose a cue and either morph transition. Shape presets affect the selected exit. Scrubbing changes where playback begins. **Follow action → Random → Morph settings** has the same panel for the change into the next tour, there and in **Tours**. [See the controls](reviews/MORPHEUS-31.md).

## What changes the scene?

| Interaction | What happens |
| --- | --- |
| Open an article or drag a diagram in Encascada | Edits stay inside the book. **Load scene** or a named scene under **See it on the set** replaces the current scene. |
| Reset one item in Explorer | Restores that setting and keeps the other edits. A macro, theme, material or camera path also moves other settings, so those return with it. |
| Open Apps, select a strip or unfold an editor | Changes the view. Audio stays as you left it. |
| Turn Source on or off | Restores or silences the generator levels on that strip. On a new silent channel, the first level starts at one that fits the mix. |
| Mute | Silences that strip and its sends. The source keeps its levels. |
| Solo | Listen to an already active source. A silent or muted source stays silent. |
| Set a device preset | Immediately recalls one device. The named owner and power state show where the change landed. |
| Choose a Sound preset | Previews the scope of a mix-wide change. Apply commits that selection. This is the one broad transaction in the mixer. |
| Change Master audio | Enables or disables playback. Generated music follows the scene, instruments and clock. Opening a rack never starts the audio context. |
| Close a window | Keeps the sound, routing, colors and water settings. |

## Four useful journeys

**Get a chant into the mix.** Enable audio and make sure the simulation is playing. Select Chant and turn its Source on. Check that the channel is unmuted and no other channel is soloed. Now the source controls shape the voice. The tall fader sets direct level. Pan and the sends stay above it. Tempo, swing and root pitch live on Master.

**Send a short pulse into space.** Start with a clearly audible sound such as a bell. Raise A Echo on that strip. The taps appear at the time shown on Return A. Raise B Reverb to hear the same source in the chosen room. The small Room knob is a shared send that bypasses the Return B channel processors. The room definition is edited once, on Return B.

**Make a parallel compressor.** Keep the source fader up. Send it to A and switch off Echo and Tape on Return A. Turn on Glue there, lower its threshold, use a high ratio, then mix that denser copy underneath the original with the Return A fader. A fully bypassed return contributes silence. Listen for level changes on the return meter. Solo the return to check the wet signal alone.

**Reach the channel on a phone.** Tap **Channel & FX** above the instrument. WF-33, WF-2080 and PAN•FORD have their own consoles. Tap **Open Mixer** to go to their strip.

**Follow the signal.** In a standalone instrument, the linked strip follows the sound source. Tone shapes a broad range. **Add effect** inserts an independent device directly after the strip. The mixer uses the same values and effect order.

**Compare a lens.** Open **Apps → LENS** and choose a [lens profile](studio/glass-picker.webp). Lens character changes distortion and falloff. The optical filter has its own strength. Return to Original and None for a direct comparison.

**Play a phrase.** In Brïn Éo, move a ridge vertically to adjust the part level and horizontally to change its cycle. The sounding note can finish. The drawing responds immediately. The [∞ break looper](studio/infinity.webp) keeps its two grooves on the drum clock.

**Find and compare an effect.** Choose a strip. If it has no Equalizer, open **Add effect → Equalizer**. Drag a point for frequency and gain. In Mid/Side mode, listen to the Side signal and adjust the edges of a stereo field. Compare with bypass.

## Signal flow

| Rack | Processing from top to bottom | Destination |
| --- | --- | --- |
| Source | Instrument → linked strip tone → ordered inserts | Pan, dry level and independent sends to A and B |
| Return A | [Echo or Multitap](audio/MULTITAP.md) → strip tone → ordered inserts | Level and pan into the mix |
| Return B | Reverb → strip tone → ordered inserts | Level and pan into the mix |
| Master | Mix → strip tone → ordered inserts → Limiter | Playback and recording |

On wide mixers A, B and Master stay in view as you move between sources. On a narrow screen scroll the strip bank sideways. Master stays pinned. Glue can use a channel’s own signal or a separate detector. Its lookahead selector trades response time for advance warning of peaks. The output guard stays in place when the editable limiter is bypassed.

## Which controls belong together?

| Owner | Job |
| --- | --- |
| Explorer → This scene | Edit the current scene’s most relevant parameters. The same values drive their full editors. |
| Explorer → Fluid → [Flood memory](reviews/FLOOD-22.md) | Raise the waterline by hand or run a cycle and watch the stone dry. |
| Explorer → World → [Flooded city](reviews/FLOOD-22.md#the-sunken-meridian) | Place stone stairs, brass gauges, galleries and a sun gate. |
| Explorer → World → [Observatory](reviews/FLOOD-22.md#observatory) | Build towers and arches over the falls, shape the roofs and light the windows. |
| Apps → [Local Forecast](REGIONAL-WEATHER.md) | Try 14 regional snapshots without changing the camera or liquid. |
| Apps → [HEADWORKS](reviews/PLAY-28.md#split-the-water) | Drag the orange gate. **Flow divider** sends a share to the falls and the rest down a bypass. **Sluice gate** holds water back for a surge. Close the spillway for a full cutoff and watch the last water reach the pool. |
| Apps → RiPPLEZ | Tap the puddle to drop a ring in the waterfall’s pool, then turn the dials. **Rings** sets their height, spacing, speed, lifetime and shape. **Swell** and **Pool waves** set the waves underneath. The strip at the top of the panel maps and pins the dial you touched last. |
| Apps → Stacks | Tap along the lip of the live falls and a heavy surge comes down there. Drag to lay several. Pick one of seven kinds by its picture, or a real fall by its name beside the height scale. Pull the edge in the big letters for how many come by themselves. Nine drawn sliders set their size, pace, width, edge and tail, the water between them, how they break up and sway, and the time the water takes to fall. **Repeat** hangs pushes over the lip that come round again: start from Zigzag, Across or Together, tap to place one, drag it to move it and tap it to take it away. **Surprise me** picks another kind and shape, and **Start over** brings the scene back. A small window keeps the other sliders under **Shape** and the names under **Falls**. In a scene without surges, **Start the surges** sets the look of a tall fall in one step. |
| Apps → [Liquid Love](reviews/HEADWORKS-27.md#mix-four-liquids) | Mix a 100 mL base plus two doses. Drag across the beaker to change the blend or up and down to adjust marbling. |
| Apps → [TENSION](GUIDE.md#surface-tension) | Pull a hanging drop to change surface tension, set the contact angle at the banks and test fine ripples in the tray or scene. |
| Apps → [Gallium](reviews/MATERIAL-29.md#shape-the-metal) | Pull the silver bead apart or squeeze it together. Stretch it upward. Set the finish, strand count and how each strand spreads at the pool. |
| Apps → [Caldera](reviews/MATERIAL-29.md#move-the-cooling-front) | Drag the cooling front. Adjust heat, plate size, fissures, pulses, viscosity, fluidity and crust. Turn up Lava fire to burn gas along the hot seams, the landing and the falls. |
| Apps → [Walker House](SYRUP.md) | Choose syrup, honey or molasses and adjust the thread and landing. |
| Apps → [Chroma Flow](DYE.md) | Place a dose upstream, read the trace and hold a print. |
| Apps → [GR1PH4ND](reviews/WATER-20.md#gr1ph4nd) | Drag the camera path, [dive through the surface](reviews/WATERLINE-23.md) or reset the framing without touching the lens. |
| Apps → [Beamz](reviews/LIGHT-21.md#beamz) | Place and aim three lamps, light the spray and set how the water catches the light. |
| Apps → [ALT4R](reviews/LIGHT-21.md#alt4r) | Turn a sculpture in front of the falls, compare its reference photo and carve a glowing seal. |
| Apps → [SCENE.EXE](reviews/LIGHT-21.md#sceneexe) | Distort the picture with a tunnel, mirrored folds, copper bars or liquid glass. |
| Apps → [JUL1A FRACTER](reviews/LIGHT-21.md#jul1a-fracter) | Pan and zoom the fractal field. Route light and refraction to materials independently. |
| Apps → [Growroom](reviews/WATER-20.md#growroom) | Change vegetation, plant layout and the leaves on the riverbank. |
| Apps → OPIUM | Plant poppies on both banks. Drag the strip from bud to dry pod and choose one of eight kinds. |
| Apps → FRONDZ | Plant palms of six kinds and choose where they stand. Shape trunks, crowns and leaves, and send wind through the grove. |
| Apps → Hydrodynamics | Steer the current of the pool and shape its whirlpool on a moving chart. Set eddies, Jet turbulence, spiral foam and the depth of the funnel. |
| Apps → OPEN WIDE | Carve the giant face that the water falls from. Pull its brow, eyes, teeth and jaw, add ribs, and choose the shade and age of the stone. |
| Apps → SHROOMZ | Grow mushrooms by the water. Shape the caps, mix colors and save your favorite looks. |
| Apps → FATHOMZ | Let reef fish, manta rays and moon jellies swim in the pool. Set their number, depth, speed, size, color and glow. |
| Apps → Mr. BOILS | Bring the pool to a boil with one button, which also clears the ice. Place and spread the vents, and shape bubbles, vapor and mud. |
| Apps → MOSS | Grow moss and lichen on the stone. Choose from seven of each, set how much and how far, and see them close by. |
| Apps → TOXIC | Pour sewage or toxic waste into the water. Set its scum and sludge, and how it glows and pulses. |
| Apps → HUSH | Place up to nine deer on the map or choose a group below it. Set poses individually and adjust appearance and movement for the herd. |
| Apps → OLD GROWTH | Grow giant redwoods around the falls. Drag the top of the tree for its height, shape bark, foot and crown, or choose one of eight looks. |
| Apps → TINSEL | Put up to seven Christmas trees on the banks by hand. Choose the tree, its lights, baubles, garland and topper, and what lies under it. |
| Apps → Droplets | Inspect drop shape, size distribution, stretch and motion. These controls also affect the shared water simulation. |
| Apps → SKYYB0X1000 | Drag the sky in the live monitor or place the light. The view uses the same sun and panorama as the water. |
| Apps → [Darkroom](VIDEO.md#darkroom) | Load a film stock or print preset, expose the camera and shape grain and halation against the live image. **Local contrast** brings out light and dark within each part of the picture. |
| Apps → [Riveria](reviews/RIVERIA-18.md) | Replace the landscape with a swimming pool or fit the deck into the banks. |
| Apps → [Liminal Spaces](VIDEO.md#liminal-spaces) | Preview a walk through the architecture, set the lighting or inspect the actual scene camera. |
| Apps → [Screensavers](VIDEO.md#screensavers) | Switch the entire effect off, choose one program, or mix layers. The other scene settings stay put. |
| Apps → [VideoRack](VIDEO.md#videorack) | Choose a preset, move the gold lead, hold a feedback frame or lift bright water into ridges with RIFT. Assign LFOs or SC under each dial. |
| Apps → [Glitch & Bash](VIDEO.md#glitch--bash) | Use the joystick and T-bar to break up the picture. Turn Distortion off to bypass the damage. |
| A/B mix or Tour Editor → [TOASTER](VIDEO.md#toaster) | Choose the effect for the live A/B fader or preview the transition to the next cue. |
| Apps → [Video effects](VIDEO.md#video-effects) | Hold, tile, flatten or echo the finished picture. |
| Apps → [PHiLTER](PHILTER.md) | Compare display formats on the same view. Turn Filter off to keep the current selection for later. |
| Apps → [APOLLO](audio/APOLLO.md) | Start from a reel or an exchange. Apollo 8 · Genesis has six cues. |
| Apps → [SCRIPTURE](audio/SCRIPTURE.md) | Scatter readings in the stereo field, or choose In time to set their words over the scene’s bars. |
| Apps → [2815](audio/2815.md) | Move cars closer, push sirens into the distance or stretch chords across a wet street. Solo 2815 to hear just the street. |
| Apps → [WF-33](audio/WATERFALL-33.md) | Press Vapor, Chimes, Engine or Brine, then drag the stick between four elements, or give it a path in time with the bars. |
| Apps → [WF-2080](audio/WF-2080.md) | Press Drone, Strings or Both on the synthesizer rack, then shape the sound with ten faders. |
| Apps → PUREMOODS | Turn one dial to put the scene’s instruments in the same scale. Off restores the original music. |
| Mixer → Add effect → [BLKH0LE](audio/BLKH0LE.md) | Duck the reflections under a voice, freeze a tail or tune the resonators. |
| Mixer → Add effect → [FUMAR0LE](audio/FUMAR0LE.md) | Drag two vents along the curve. Hits and a sweep in time with the music move them. |
| Mixer → Add effect → [AUDIOWARMER](audio/AUDIOWARMER.md) | Turn up Heat for a thick, warm sound at about the same loudness. |
| Mixer → Add effect → [Gate](audio/GATE.md) | Drag the line until only the loud parts come through. |
| Explorer → Render → Neon contours | Light the sky, palms, banks, pool and waterfall independently. Natural surfaces turns the lines off. |
| Explorer → Motion → Heat shimmer | Change the strength, direction, scale and height of the moving air. |
| Apps → [Encascada](ENCASCADA.md) | Search Contents, choose a topic or region, or open a model in Diagrams. Select a title to read the article. Reading leaves the scene alone. |
| Apps → [History](HISTORY.md) | Every step of the session, with what it changed. Click one to go to it. |
| Apps → [ACHIEV~1.EXE](ACHIEVEMENTS.md) | Achievements by category, with search. Nothing here changes the scene. |
| Apps → [Event Viewer](EVENTS.md) | What the app did and what went wrong, with search and copy. Nothing here changes the scene. |
| Apps → Tour Editor | Scenes, their order, holds and transitions. The [title](GUIDE.md#open-a-tour-with-a-title) that shows when the tour starts, in eight styles, and what follows when it ends. |
| Apps → Orrery | Place the Sun, Moon, planet and extra suns by hand or in orbit. Set celestial time, eclipse and tide. Surface gravity is independent. |
| Apps → SunO))) | Shape sunlight, rays and ice optics. **Sun against shade** and **Contact shade** make stone and plants look solid. Place suns in Orrery and choose the background in SKYYB0X1000. |
| Apps → [Moonbeamz](MOONBEAMZ.md) | Shape moonlight, its glint on water, shafts in mist, a lunar ring and the moonbow. Place the moon in Orrery. |
| Explorer → Fluid → Pressure & flight | [Change the air load and cooling](reviews/LUNAR-FLIGHT.md) without moving the sky or changing gravity. |
| Explorer → Fluid → Whitewater | Shape the flowing sheet, scattering, crest, foam and contact. |
| Apps → K0LORS | Adjust a material or tint, shape the tone curve, build a palette or edit hue bands. |
| Eyedropper | Inspect the picked surface. The preview outlines which material the controls will affect. |
| Macros | Move multiple scene controls together within the ranges of this scene’s assignments. Choose **Look** for the panel’s wallpaper, controls and labels. |
| Apps → [Sens0R](audio/SENSOR.md) | Follow ten independent scene levels or triggers, or put the combined Water signal on the shared input. |
| Input | Test a microphone or an audio tab, set detector EQ and dynamics, then assign the incoming signal to controls. |
| Mixer | Edit generative instruments, their effects, sends and output. Input permission stays in Input. |

### Sound sources

The Apps menu and mixer can display the same instrument. Both use the same settings and sound engine. The strip owns level, output processing and sends. A separate window makes sense for a playable surface, a live diagram or a tool that is useful alongside a different channel.

| Source | What to adjust first |
| --- | --- |
| Falls | Move the three faders in the ravine. Tidal swell and Wave period shape the sound of Falls. |
| Recording | Field recorder offers five stereo recordings, loop markers and edge fades. See also [four-channel sources and listening cues](audio/QUAD-SOURCES.md). |
| APOLLO | Tune the receiver and choose a mission. |
| SCRIPTURE | Choose a reading, then Timing, and set its entry and echoes. |
| Brïn Éo | Adjust the level and duration of the three phrases. |
| 2815 | Mix wet traffic, sirens and slow chords. |
| WF-33 | Press one of four sounds and drag the stick. |
| WF-2080 | Press one of three lit buttons: Drone, Strings or Both. |
| ∞ | Drag the starting slice on the waveform. Soften rounds off sharp attacks. |
| Birds | Apps → Birds · [Aviary](audio/AVIARY.md). Choose field recordings or synth calls, replies and macaw flybys. |
| Crickets | Apps → Crickets · Mushikago. Move the two cords for voices and pulses. Shape pitch, spacing and stereo width by ear. |
| Grains | [Set the grain window](audio/GRAINS.md), freeze the source or change its size, pitch and playhead. |
| Drone | Pad level, drift and detune |
| Choir | Vowel, level, drift and detune |
| Bells | Strikes, hammer and width |
| Metal | Resonant noise level |
| Drums | Breaks and the hollow pulse |
| Rings | Agate’s Euclidean rhythm, rotation and accents. Choosing a beat leaves Rivet, tempo and swing alone. |
| Chant | Vocal source, vowels and phrasing |
| Synth | [Tiny Acid](audio/TINY-ACID.md) generates a bass pattern. Adjust slide, accent, rests and filter tone. |
| Carrier | Divine Moment of Truth’s two pitches and beat offset |
| Fire | Flame, timber, embers and crackle placement |
| Steel pan | Strike a tuned note or raise the generative part |
| Didgeridoo | Breath, register, drone and articulations |
| SP1R1TB0X | Radio sweep, interference and noise |
| BAD MATH | Interacting clocks, transients and feedback |
| Rainmaker | Tilt, bead flow, shell resonance and automatic motion |
| LEAKYPIPE | Press the red wheel to open the valve, drag it to change the rate, or tap the drop to play by hand. |
| Sankyoku | Balance the Japanese ensemble and change the interlocking rhythms. |
| PAN•FORD | [Slow bass phrases](audio/PAN-FORD.md) and their long echo |

The [strip catalog](../packages/waterfall-core/src/sim/strip-catalog.ts) owns generator levels. The [instrument registry](../packages/waterfall-core/src/ui/instrument-catalog.ts) connects Apps to the same controls. [Mixer addresses](../packages/waterfall-core/src/ui/mixer-address.ts) determine search paths and the ordered rack. See the [UX principles](UX-PRINCIPLES.md) and [release checklist](release/STUDIO-CHECKLIST.md) for scope and verification.

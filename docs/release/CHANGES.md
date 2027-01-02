# WaterfallSim changes

[Play](https://thewaterfall.co/) · [Studio map](../STUDIO-MAP.md) · [Release checklist](STUDIO-CHECKLIST.md)

## 1.32.0 · 240 PX-24XXL patterns, a new transport and TAPELORD

- In WaterfallMusic, a gamepad now plays the instrument on the selected track, through its strip and effects. The computer keyboard and a MIDI keyboard do too, once you press K and set up their keys. In 1.31 they always played the WF-33. This works with 19 instruments so far, among them WF-33, One Wave, Glassfin and DRUMWELT. If a track stays silent, press K to see why. To stay on one track, pick it in Play into. For the WF-33 on its own, pick WF-33 preview there.
- DRUMWELT pads that you play by hand now go through their track’s strip in Audio Mixer.
- Record what you play in Waterfall Four. On Main in Audio Mixer, set Tape To to Tracks 1/2. Arm the tracks in Four and choose Record live. The song can stay stopped.
- Waterfall Four shows the level of each connected input before you arm it. While you record, the waveform moves past a fixed head. With playback stopped, set Listen to Tape or Both and drag a waveform to hear it.
- In WaterfallMusic, open the preset menu on PX-24XXL to choose from 240 patterns. There are 40 each for Beats, Bass, Arps, Lead, Percussion and Ambient, and each one shows how hard its steps play.
- A PX-24XXL preset replaces the slot marked EDIT, and you can change every step. To try some while your part keeps playing, turn off Follow and pick a spare slot.
- WaterfallMusic’s transport is now a compact deck with large keys. Drag the red needle along the dial to move through the song, and set the level with the wide fader.
- With the default theme, WaterfallMusic has slimmer dark steel windows, with Close on the left and Fold on the right. Open About WaterfallMusic in Apps for the credits, then choose Company history.
- Tape is now called TAPELORD and has a black deck with lit level meters. Press Needles to see needles instead. On a cassette, choose Tape, Mono or Source to check the recording. Your Tape settings and automation stay as they are.
- In UNDERTOW, drag the dashed lines in the display to choose where each band starts and ends.
- In MISTBANK, turn up Early focus to keep the first reflections clear while Buildup spreads the tail. Above 48 kHz, turn up 48 kHz match to bring the brightness and decay closer to their sound at 48 kHz. Both start at zero.
- Try Copper staircase and Floodlit nave in MISTBANK, or Tiled landing in Reverb on bright drums.
- In DSP Lab, Stereo impulses also shows when the first sound arrives and how long it takes to fade.
- In DRUMWELT, change Warp or move its markers quickly while a pad rings, and the old sound fades out instead of cutting off. With Slice Print at 0% Wet and 0 dB Gain, or Turnstile at 0% Wet level and Output on Blend, a ringing drum rings on into the next loop.
- The markers in One Wave move more often while a song plays. DRUMWELT pads and the tubes in Pedal use less processing time.
- Mixer faders, device dials and large selections in the Piano Roll follow your hand with less delay while a song plays.
- When you press Play, the first note waits until the mixer is ready. If part of it starts late, long notes that should still sound come in. If the speaker drops out meanwhile, Play lets go, so you can press it again.
- If the speaker you chose in Audio Settings is missing, WaterfallMusic pauses in place and tells you. Reconnect it and press Play, or choose another output. The sound no longer moves to the system default by itself.
- If an effect on a track or the Master limiter fails while a song plays, WaterfallMusic pauses in place and names it. If an effect fails during an export, the export stops, names it and saves no file. Exports still leave out ducking that another track controls, and dials that follow Sens0R.
- In Firefox, an export that falls behind now stops and saves no file. Start it again.
- Short exports no longer miss the first notes of Mangrove Jamboree. Opal Falls Arcade lets go of a held loop without a click.
- If the browser blocks WebAssembly, WaterfallMusic says so on the opening screen and leaves your saved song alone. Allow it for the site, then choose Reload.
- Songs saved in version 1.30.0 or earlier no longer open. WaterfallMusic leaves your files as they are. Explorer folders from those versions are gone from My folders, unless you changed one in 1.31.
- On desktop, open the simulator with ?lite=1 or ?lite=ultra at the end of the home address, and moving water can appear while the rest loads. When another scene takes longer to load, its preview fades in.

## 1.31.0 · Faster Firefox startup and smoother Drumwelt pads

- WaterfallMusic does less work while you move a fader with both mixers and LFO Studio open, while modulation or PX automation plays and while SPECTRASCOPE scrolls.
- Switch on Studio response in Field Recorder or in Cabinet’s Field Recorder setup. Aim a directional mic away to soften the treble, or move a ribbon closer for more bass. Existing scenes and songs keep their original sound.
- On Amp and Pedal, set Quality to Matched to blend the dry signal with the effect. Choose High for fewer false tones under heavy drive, or Linear when you mix in a separate dry track.
- Turn up Recovery on a tube stage to hear the next note come through sooner after a loud attack. On Pedal, choose a tube first.
- On Amp, try US narrow with the Stock preamp. Switch Grid input from Coupled to Direct and set Speaker load to Reactive to hear how the speaker changes the response of the power tubes.
- In WaterfallMusic, ask a WebMCP agent to edit a Piano Roll, route an instrument to a mixer strip or restore a step from History. The 94 tools work even with MIDI Mixer closed.
- In WaterfallMusic, add the same audio effect, MIDI processor or track instrument more than once. Try an Equalizer before and after Glue, or two Transpose devices on one track. Each copy keeps its own settings, bypass switch and position when you save the song. Undo brings one back with what it last recorded or froze.
- In Song Files, Save score downloads notes and settings. Device recordings stay in the browser. When storage allows, reload and Swap back now restore Three Weirs reels and Glacier Mill grabs. Song Files shows when the browser saved only the score or couldn’t save your changes.
- If WaterfallMusic can’t open your last song or some of its recordings are missing, it asks what to open. The saved versions stay as they are.
- In Firefox on Linux, Audio Settings skips an output latency check that could freeze the page during playback.
- Increasing Bars on a later loop keeps the playhead on the same beat. In whole-song Ping-Pong, a note delayed past the last bar plays on a later forward pass.
- In WaterfallMusic, Explorer shows the song, its controls and their details side by side. Keep controls in My folders, or in Song folders to save them with the song. Choose Panel to show just that folder. Changed lists what differs from the song you opened.
- Editing a control in a second WaterfallMusic tab keeps your Explorer pins and folders. From an LFO destination, the arrow opens the LFO that controls it.
- Open Knob Settings from the top bar or Apps to choose how far knobs and sliders travel and how big a step of the wheel or an arrow key is. Try Quick, Long or Rotary, or save your own.
- In WaterfallMusic’s Audio Settings, choose a sample rate from 32 to 96 kHz. Higher rates ask more of the computer. Exported songs stay at 48 kHz.
- Look for the waveform icon on WaterfallMusic tabs and home screens. The illustrated opening shows the version and what’s loading. If the studio can’t start, choose Reload to try again.
- Firefox starts drawing the current waterfall before preparing effects for the next scene.
- For a lighter picture on desktop, open the simulator with ?lite=quick at the end of the home address. Quick uses less detail and runs at up to 30 frames per second. Remove ?lite=quick to return to your usual settings.
- In WaterfallMusic, try eleven new Waterfall Avenue presets. Turn up Bend to fold the peaks, sweep a resonant filter with Acid or switch on Turbo for a rougher attack. Two meters show the input and output levels.
- In WaterfallMusic, new Avenue strips open with Input, Tone and Filter on. Older songs keep their settings and the new controls start at zero.
- In Ion Bath, filter sweeps sound smoother at high resonance with the compressor on. Editing a playing instrument no longer lets a brief spike through before the new sound fades in.
- In Drumwelt, hold or tap a pad while you drag the Source and Output markers apart in Warp. You can hear each move. Both Drumwelt and One Wave save the edit when you lift the last finger.
- Drumwelt leaves 6 dB more room for overlapping pad previews and keeps playing when the browser is briefly busy. With Lo-fi mix and Hold turned up in Filter, the volume fades smoothly on whole pads as well as slices.
- In Chop, set Slices to two or more to see Slice amp. Adjust Attack and Release to soften the edges of every slice on that pad. Chops in saved songs also fade at the cut, even with Lo-fi mix and Hold turned up.
- In MISTBANK, turn up Buildup to let the room fill gradually while the first reflection stays in place. Try Piano alcove on a short note or Snare gallery on a drum hit.
- In the Echo on Return A, set Echo mode to Multitap and open Edit taps. Set Tap pan to Balance to pan wide sounds without folding the two sides together. Older songs keep Fold. Try Split current or Glass steps.
- In SPACEDUB, choose Phaser · Slow crossing for a stereo sweep or Phaser · Lockstep to follow the song. Ribbon pair adds a short stereo chorus.
- Explore 21 new presets across nine devices. Try Packed gravel in Bitcrusher, Narrow spark in RIPTIDE, Copper bend in UNDERTOW, Unbroken taps in Spectrum, Close fence in Peak and Backbeat lift in the Master limiter.
- Press K in WaterfallMusic and choose Play notes. Use the face buttons and D-pad for notes, triggers for chords and shoulder buttons for octaves. Choose Bass and chords on a second controller to play together.
- In KEYBINDINGZ, open DualSense, connect the controller and choose Center gyro. Tilt to bend a held note and twist for vibrato, or set Gyro to Tone to change its brightness. Buttons still play with Gyro off.
- Plug a DualSense into USB and press a button. In Audio Mixer, choose Link speaker and select its audio output. Send Pad notes or the Main mix to it and use its own fader and mute. This needs a browser that offers the USB output.
- In WaterfallMusic, open Tape and switch from Reel to Cassette. Pick one of six decks and seven tape formulations. The picture follows the tape you choose.
- Try Side A for a fresh recording, Fast four for a double-speed bounce or Left in the sun for a worn copy. Adjust the heads, motor, hiss and dropouts, then open Calibrate to measure the result.
- In Audio Mixer, set Tape To on up to four strips, one for each tape track, or choose Tracks 1/2 on Main for stereo. Open Waterfall Four, arm the tracks and press Record. If the mixer is stopped, press Play. Stop on Four keeps the take and Cancel discards it. Listen switches between Song, Both and Tape.
- Drag one waveform to shift that track, or use Master Scrub to move all four. Mixer Sync follows the song. Press Stop once to park the tape and again to rewind.
- Choose Select and mark part of one waveform. Punch replaces that section with the armed input. Overdub adds a layer. Undo restores the previous audio.
- Each cassette holds up to two minutes and lasts for this session. Choose Export WAV in Four to keep the stereo mix. Auto dither applies to 16-bit and 24-bit WAVs. Choose 32-bit float for further editing. Song exports have the same choices under Options.
- Loop Tavern, Sluicebox Arithmetic, Falls Forever and Fog Parlor start on the beat in exported files. If one of them, Tape, Glue or a moving EQ fails during an export, WaterfallMusic names it and saves no file.
- When you edit a WF-33 part with a fixed sound and no inserts while it plays, the old notes can go on until the new ones are ready.
- WaterfallMusic uses less processing time for long reverb tails, spectral EQ, Warp, Ice Sieve, Prismist, Opal Falls Arcade, Frosthold and Fog Parlor.
- Opal Falls Arcade, Prismist and Frosthold start with the settings you chose from the first moment.
- Slow echoes of Spillway Drive-In, Opal Falls Arcade, Riffle and Sluice ring on into the start of an exported loop. Tracks with AUDIOWARMER, RIPTIDE, FUMAR0LE or Glue stay in time with the others.
- Press Undo or Redo as quickly as you like while a song plays. Sound, notes and held buttons stay together, and an instrument that comes back waits for its next note.
- Change a filter in High Mist Inn, a microphone in Cavern Clubhouse or a program in Spray Glass Disco during a note without a click. An instrument that plays by itself fades when you turn it off.
- Every Grains preset plays in a song without Falls. Default also brings back the level a sound such as Grains or Bells started with. No Output stays chosen when you open the song again.
- In History, steps show your track and device names. Escape takes back a typed number, one turn of the wheel is one Undo, and a slider you drag stays under your hand.
- When a new note cuts off a bent one in the Piano Roll, the part that is left keeps its bend. Steps through generators with swing start and stop on time, in files too. SCRIPTURE also speaks in short loops.
- Sampler and its WF-33 recording controls are gone. Instruments that used Sampler pads now play their built-in sounds.
- Rain Radar and Jungle Gym remain available as pattern generators. We removed their Mini versions, Foldwater Taffy, Darwin’s Aquarium and Eight Springs Resort.
- A song from 1.30.0 that has Amp or Pedal on a track does not open in this version. Other older songs keep their MIDI notes. Song Files lists the tracks that need a new instrument when you open a song. Keep your original files if you still use version 1.30.0 or earlier.

## 1.30.0 · Set the length, meter and loop in WaterfallMusic

- Choose the bar counter on the bottom toolbar to set the song length and time signature. Leave Bars on Auto to follow the parts, or set 1 to 16 bars. Set loop boundaries and choose Forward or Ping-Pong.
- In MIDI Mixer, choose Open in Audio Mixer to see the linked strip and edit its effects. Adding a strip effect from the MIDI picker opens it in Audio Mixer.
- In MIDI Mixer, choose Add device, then MIDI and Piano Roll. Edit notes on the track or open the editor in its own window. The first edit takes over from the pattern. Remove Piano Roll to hear the pattern again.
- Drag note generators, PX-24XXL and MIDI effects into any order. A track with MIDI From now plays its own generators alongside incoming notes. Saved songs that use both can sound different.
- WaterfallMusic keeps the song in this browser between visits. Save a file in Song Files for a separate copy. Firefox can now export WAV files. Loop exports wait for longer room pre-delays.
- In Desktop pictures, Phosphor responds to the main mix. The EQ display follows the screen refresh and SPECTRASCOPE uses a smaller drawing surface on large desktops.
- The mixers and LFO Studio do less work during playback. Rapid Bitcrusher changes at low bit depths and sample rates no longer leave a signal during silence. Waterfall Avenue eases into abrupt filter changes.
- Choose Explorer next to History on the top bar, or tap the folder icon on a phone. Browse modulators and their dials in folders and pin the controls you use most.
- Find Reverb, BLKH0LE and MISTBANK together in the mixer. In WaterfallMusic you can also find Reverb by a room name. Try the new MISTBANK and TIDEGLASS programs or the Firm knee in dynamic EQ.
- In WaterfallSim, background WebMCP commands leave the keyboard focus and open pickers in place.

## 1.29.0 · Devices on tracks and a Piano Roll for WaterfallMusic

- In WaterfallMusic, add a MIDI track and choose Add device. Search for WF-33, then open the Piano Roll to draw a melody. Choose a key to stay in scale or use Chord to draw several notes at once.
- Build a chain of instruments and effects on the track. Open a device in its own window and keep playing with the mixer closed.
- In WaterfallMusic, open DSP Lab from Apps to measure a device or the main mix. One Wave produces fewer stray tones on high notes, overlapping strikes on the same MIDI key release separately, and the Studio limiter recovers faster between hits. Quiet sends reach the vintage rooms, and High Mist keeps the first hit when you freeze it.
- In TIDEGLASS, turn Range away from zero and a band moves with the sound. Cuts go up to 96 dB per octave. Compare shows where two channels cover each other, and Match copies the tone of the other one. AUDIOWARMER has a new Original HD model with less digital harshness.
- In UNDERTOW, use Tone and Strike to shape each band. Expand lets the Gate fade down instead of shutting. Achievements has 32 new challenges for the audio studio.
- In WaterfallMusic, put Riffle after your drums to cut them into slices and draw a new order while they play. Open History to return to an earlier edit. Export WAV renders as many bars as you type. Choose Render as loop under Options to repeat them without cutting off the tail.
- Open WaterfallScript in WaterfallMusic to try ideas in up to eight tabs. Each keeps its own variables and command history while editing the same song. From the repository, run npm run music:script to edit a song offline.
- In Audio Settings, choose a smaller buffer for a quicker response or a larger one to reduce dropouts. You can also set the sample rate and choose a speaker in browsers that support it.
- In Waterfall Avenue, switch on Rounded Tone for gentler shelves. To go further, open DSP Lab, choose Waterfall Avenue and compare Stock with Next, or change the numbers behind its sound under Tuning.
- WaterfallMusic keeps MIDI inside. Play with a keyboard, turn the dials with a controller and send notes from track to track. Saving MIDI files and sending notes to outside hardware are gone.
- WaterfallMusic uses a new song format. Songs saved in 1.28.0 and earlier cannot open in this version.
- In Cala, press Escape to cancel a slider drag. Phosphor keeps your pins when you open a second tab. Donut handles morphs that could freeze the page.

## 1.28.0 · A bigger studio in WaterfallMusic

- Start with an empty mixer in /examples/waterfallmusic/. Use + and − to add and remove tracks. Choose an instrument on a MIDI track, then use Audio To to create an audio track or route to an existing one.
- Build a chain from 71 rack devices with 379 factory programs. Record a fader gesture in Abyssal Engine and play it back with your song. Try One Wave with a built-in tone, then run it through Pedal, Amp and Cabinet.
- Open Apps to try 32 track generators and 66 Constellation devices. The 14 Pluggo adaptations include Falls Forever, Otter Space and Eddy Spaghetti.
- Use the public WaterfallMusic SDK to process notes and audio without a browser or embed the same Lit controls in your own editor. The host owns playback and MIDI routing.
- WaterfallMusic plays its own sounds only. The Clips, Equalizer and History windows are gone, along with Load audio and Link folder. Your songs still open.
- The new devices live in WaterfallMusic. WaterfallSim keeps its existing instrument and effect menus.

## 1.27.0 · A magnetic dock, weathered cliffs and a galaxy to run

- Pin your favorite apps to the dock and drag it to the side of the screen. Windows snap beside one another as you move them.
- Visit Upper Whitewater Falls to see the new fractures, grain and lichen. The cliff controls work on your own lake scenes too.
- In Encascada, open Modeling to build a scale waterfall and predict where the water will land.
- Audio starts sooner. Instruments started together keep their first notes, and a queued strike stays behind when you change scenes.
- On sites with Community enabled, open Community to browse shared scenes, rate a favorite or publish one of your own.
- Open /examples/4xsimulator/ to explore a galaxy. Choose First Decade to rule an empire, then rewind a decision and try another outcome.
- WaterfallMusic now has UI settings and fifteen new desktop pictures.

## 1.26.1 · Two more apps in the examples directory

- Open /examples/ to try all thirteen SDK apps. Each one has its own page you can bookmark and open on a phone or desktop.
- In Donut Simulator, drag to turn the surface, pinch or scroll to zoom and place two pins to measure the arc between them.

## 1.26.0 · Twist a sphere, route video and try eleven SDK examples

- Open Apps → Spheres → Shape and choose Torus, Möbius or Spikes. Turn Morph amount down to 0%, then raise it slowly. Turn on Loop to keep it moving after you close the window.
- Video Router puts the effects beside the preview or below it on a phone. Set Recording source to Original to save clean video while you watch the effects. Same as screen follows your live changes.
- SCRUBZ has a walnut cabinet, a brushed dial plate and amber keys. All four knobs fit on a phone.
- At Upper Whitewater Falls the stream clears the rock at the first drop. In Soft Landing the reflection follows the falling metal into the copper pool.
- In Apps → Treez, turn a pine to inspect its branches before planting. Plants tint changes the needles and leaves the bark and snow alone.
- Gallery cards wait for the deer to appear. Search results distinguish visible subjects from controls that have no effect in the scene.
- Eight Ways to Say No keeps the stone in frame through each dissolve. In Rinse Until Blue the macaws fly past on the beat. Count Until It Lands gives the sixth echo more time to answer.
- Open /examples/ on the website to try eleven standalone apps. Shape light with music in Phosphor, plot a curve in CalculatorSimulator or plan a route in MapSimulator.
- The examples use the public SDK and expose commands through WebMCP and WaterfallScript. Choose a MIDI output in WaterfallMusic and arm the channels you want to send. Stop releases all held notes. Disarming one channel releases only its notes.

## 1.25.0 · Scrub the tape, switch scenes and keep your mix

- Turn Sensitivity in SCRUBZ to set how far a drag moves the tape. The rim, hub and Volume wheel share a range of 0.25× to 4×. Double-click to reset to 1×.
- Switch between Reel and Vinyl in SCRUBZ. Tap the counter to go live, then choose Back to return to the sound you left while it is still on tape.
- Every scene change, including a tour cue, returns the speakers to Live and clears the tape and Back. Recording starts fresh after the outgoing instruments fade away.
- Bass Fissure uses softer grains and percussion. Saved edits keep their earlier sound.
- Press Chain again to hide it. Long chains show their headings first and fill in the controls over several frames. Mixer keeps its controls when you return from Strips only.
- In PX-24, press Map A or Map B and touch a dial. Use Glide for each lane and Layer to keep its LFO and sidechain movement.
- Turning on PAN•FORD, WF-33, WF-2080 or Leaky Pipe respects Mixer levels, mutes, solos and sends. Changing PAN•FORD pitch during a rest keeps the rest silent.
- Look for controls beside the parts of the instrument they change. Moving or resizing a window also takes less work on a busy desktop.
- In WaterfallScript, choose Explore simulator commands to move the camera or tap the pool. Scripts, the public SDK and WebMCP share the same 58 Studio operations.
- Apps → Event Viewer → Export debug saves recent edits, audio decks, speaker delay and event summaries to a local file. The export leaves out recordings and console text.

## 1.24.0 · Rewind the sound in your speakers

- Hold the speaker button or focus it and press ↓. Drag the wheel left to replay up to two minutes of sound. Tap the time to return live. Recording and broadcasting continue at live speed.
- Open Apps → Sound design → SCRUBZ to adjust Torque, Inertia and Brake. Its wheel and the one in Volume share the same tape.
- Select Chain in an instrument’s title bar to reach its channel strip and Add effect menu. The sliders button opens that channel in Mixer. Chain ↗ goes straight to Mixer on instruments that keep their effects there.
- When a new scene takes a moment to load, an hourglass appears and the edge of the Apps orb pulses. With reduced motion, the ring stays steady.
- Open Sens0R → Signals in The Drowned Forge to see Forge trigger → Belfry hammer strike. Remove the connection and the hammer keeps moving while the last note rings out. Flock, Dive and Flow also have editable signals.
- BLKH0LE, Reverb and Echo process the sound you send them. The note and test click buttons are gone. Muting the speaker wheel also stops replay immediately.
- The Haptics strip lines up with Return B when scrollbars are visible. EQ+ controls fit narrow racks, and you can switch models in the rack without a dialog error.
- Look for the new brimstone symbol on the BEAT DEVIL dial and its Apps button.
- Saved mappings keep their units when a control adds a space before the unit label.
- The Studio SDK example now opens Duet, Signal desk, Pad Check and Daybook in their own windows. These four examples stay out of the regular simulator’s Apps menu.

## 1.23.0 · Shape the mix on the Pacific coast

- Open Tours → Where the Falls Meet the Pacific. Follow four imagined waterfalls from the bluffs at Torrey Pines to the shallows at La Jolla Shores. Try changing the swell as the water meets the beach.
- In Noise Machine, choose white, pink or brown noise. Try Ocean waves or Crosscurrents for breaking surf. Two independent LFOs can move the level, tone and stereo position.
- Open SPECTRASCOPE → Levels to compare estimated true peaks in dBTP with 300 ms RMS in dBFS for each channel. Loudness shows LUFS and the highest true peak for the pass. Changing the source starts a fresh measurement.
- Move the Equalizer cursor through a narrow notch. It reads the response at the frequency shown, down to the −120 dB display limit. New curves and older strip edits share the full Q range from 0.05 to 20.
- Watch filter changes scroll through Equalizer history. Add EQ+ to a rack, compare thirteen circuits and move the board before or after another processor.
- Use the Master Stereoizer to narrow the mix to mono or widen it to 200%. Reset strips and returns keeps Master effects, levels and bypass settings intact.
- Set the Master limiter while listening, then choose WAV or MP3 when exporting. The export controls keep their own settings.
- In Field recorder, move the microphones and solo one to hear its contribution. Keep a placement, compare it with another and restore it without changing the take.
- Set the distance and seed for Mushikago separately from Aviary. Older scenes start with the distance and seed the birds and crickets shared when you saved them.
- Mix three envelopes in Octopus and send the result to as many as eight controls. Each arm can also follow its own sidechain.
- Open Hidden Sanctuary to hear how flow, wind and impacts drive the mix. Inspect the connections in Sens0R or disconnect them to hear the steady waterfall.
- Use Farbank to steer mist over the river. Visit Multnomah Falls in LENS to follow both drops, then watch where logs and returning droplets meet the water.
- Look for forked antlers in HUSH and compare coats in FELIS. Open Hey Dude! to visit the horses at the Waterfall Co. Guest Ranch.
- Save controller layouts for more than one pad. On supported controllers, try speaker cues and adjust feedback in the Haptics channel.
- Find Entrances in Apps. In Explorer, follow a setting to its editor and use the keyboard focus outline to see which control will move.
- WaterfallScript replaces WaterfallLISP. Try a TypeScript expression in its console, or build an app from one of the six Studio SDK examples.

## 1.22.0 · Visit 27 North Carolina waterfalls

- Open Tours → North Carolina Waterfalls. Follow the smooth slab at Sliding Rock, the split above Linville Falls and the last drop at Window Falls. Each stop shows the same water from three angles. Pick a stop in Scenes to edit it.
- On desktop, the waterfall and pool load first. Foam, rocks and mist fill in as the preview moves. A ring around the menu shows when the full scene is still loading. In Device limits, set While loading to Auto, Light or Full only.
- In Waterfall Designer, choose Granite slide and open Course. Lower the lip for a shallow run, bend the channel or divide the flow around a rock.
- Open Apps → Video → Video Router. Cue a second view on Preview and move the T-bar halfway to blend it with Program. Press Cut to swap the two views or Auto for a two-beat dissolve.
- Hold up or down on the D-pad to tilt the camera in place. With a compatible DualSense, open KEYBINDINGZ → DualSense to set up motion aiming and adjust the trigger resistance.
- Add ROT0R to the Falls strip. Give the horn and drum different speeds to move the spray across the stereo field while the low roar turns slowly.
- Choose Compare circuits on Glue to see how two compressors react to the same signal. Drag along the curves to compare the attack and recovery.
- In Mixer → Master → Equalizer, try Tideglass · River mist. In the Vintage rack, compare the Spillway EX and Albion EX circuits.
- On Tape, choose Reel crossing. Open Flange and press Throw reel twice to hear the second pass sweep back the other way.
- Tap a pulse pattern to set the RIPPLE echo grid or MISTBANK pre-delay. The LFO and PAN•FORD timing strips follow the tempo as you work.
- PX-24 can start on the first beat without freezing the scene. A saved PATHFINDER view keeps its lens and pitch, even when you point straight up or down.
- Controller layouts and personal folders warn you when a saved copy has changed in another tab. Your local edits stay available.
- Drag a studio window over the Mixer without interrupting the meters. A second touch no longer steals a resize or drag. Long names in Apps have more room beside the meters.
- Press Tab to move to a folder while another editor opens. The window you chose keeps the keyboard.

## 1.21.0 · Hear the wind, spray and rain in the mix

- Press M for Mixer. In Sound preset → Landscape effects, choose Falls · Wind coast and switch the Falls channel on. Wind opens the rhythm in TURBULENCE and spray lifts its filter. For a different rhythm, turn on Drums and choose Drums · Tin rain.
- In Mixer, choose Add effect on a strip. Put RIPTIDE before MISTBANK to send a distorted attack into a spreading echo. Swap them to hear the tail break up. For four separate distortion bands, add UNDERTOW and try Shore break.
- Open Glue compressor and change Circuit to hear the same settings through six new compressors. Try Opto on a sustained sound or FET on a short hit. Clean keeps the original response.
- Shape three bands separately in AUDIOWARMER. Give Reverb a steel plate, springs or a gated tail, and try sending SPACEDUB repeats through tape and springs.
- Compare levels and loudness in the seven new SPECTRASCOPE panels. Instant Replay keeps the final audible samples when you stop.
- Connect a first LFO or sidechain from a compact editor or instrument strip. Use the connected view on a channel to see which controls are already moving. Illustrated menus and dial labels help you compare choices from the keyboard.
- Look to the left in Hidden Sanctuary. The upper bank leaves room for the side cascade. Along the banks, bamboo and loose stones give the water and ruined columns more room.
- Renaming a preset keeps its theme and preview framing. Edited scenes keep their own opening, and existing links keep the same control assignments.

## 1.20.0 · Cross Benson Bridge at Multnomah Falls

- Open Multnomah Falls and follow the upper drop past the bridge to the lower pool. For the same crossing in winter, try Closed Until the Thaw, the 520th scene. The eight shots in Crossing Multnomah Creek take you through both seasons.
- In Explorer → World → Basalt gorge, change Side arches or move the stone supports with Footing projection. Set Footbridge to None to see the upper pool. Choose Concrete arch to bring the bridge back.
- Open an Explorer folder or Recent. Drag Flow rate, click its value to type a number, or use Folder actions → Open as compact panel to keep the controls beside the falls. Reopening a panel on desktop restores its position.
- In Gallery, Undo now restores a switch you just changed.
- Upstream River has one scrolling area. Open the Index to see water sliders, connections and pins together. You can make your first LFO or sidechain connection there and your first microphone mapping in Field Recorder.
- In Hidden Sanctuary, hold Q over the pool to dive and E to rise. In Spheres, try Bend, then open Adjust to set the distance upstream, position across the river and lift.
- Look closely at the wet stone in Somebody Upholstered the Rocks. The moss follows the curve of the rock. Try Peat and raise Red tips with Dryness all the way up.
- Open KEYBINDINGZ → App shortcuts. Use + Learn to assign a key or gamepad button to Next cue, then focus Tour Editor and try it. App shortcuts start unassigned.
- Tiny Acid plays one bass line. Pick a pattern in its display and turn Wave to hear the new TWIN sound.
- A small change in a sidechain signal can now move a slider through its whole range. Learn the changing part of the signal, then adjust Amount to control how far the slider travels.
- In Mixer, open EQ+ to try the vintage circuits. Compare Oversample at 2× and 4× on a bright sound. Try Tape → Valve reel, then send a splash through Echo → Skipping stones on Return A.
- Try Whitewater in Bitcrusher, draw a ramp in TURBULENCE → Low flight, or open FUMAR0LE → Warm breath and move a vent while the falls play.
- TINSEL gives picture labels more room on narrow screens. Jumping to TINSEL puts focus on Add a tree. On a phone, the first jump to WF-2080 Sound keeps keyboard focus on the button.
- Open Help → Credits and select the company seal to visit Pressure Drop.

## 1.19.0 · Build an Explorer folder for your scene

- In Explorer, open My folders and choose New folder. Name it, then use Add settings to put Flow rate, Mist density and Crosswind together. You can give each shortcut a short name and add instructions.
- Use Copy to scene to include a folder in a scene file, photo or full link. Choose a starting folder for the next person who opens it. Your personal folders and keyboard assignments stay on this device.
- Recent remembers the last 20 controls you adjusted.
- In Upstream River, drag the water sideways to bend the channel. Pull either bank to change its width. The current and cutaway follow your hand.
- Watch the water below the lip in The Sunken Forum and Bamboo Downpour. Streaks in illustrated falls travel with the water. Seven scenes have smaller gaps in the sheet. Existing edited links keep their original gaps.
- Close the water supply and the mist clears from the top down. Stretched foam keeps its fine bubbles, and the lake is smoother just downwind of a bank.
- In Boat Hire Closes at Six, lava flames and embers stay outside the skiff as it turns.
- Open Apps → Educational → Encascada, then choose Calculator beside Options. Choose Free overfall and move Distance below the lip to see the sheet accelerate and thin. Try another flow without changing the scene.
- Encascada has eleven new articles on rivers and falls. Open Drawdown at the brink and unfold the calculator to try the example as you read.
- Press M or L for Mixer, Shift+M for Live math and / for A/B mix. Saved keyboard layouts keep their keys. In KEYBINDINGZ you can assign a shortcut to an Explorer folder and check whether your changes were saved.
- Choose a preset in the app that plays it. Manage saved setups in Apps → Folders. Opening a folder waits for you to choose an app. Existing music shortcuts move with the folder now called Electronigentsia.
- The standalone page includes its opening video, poster and icons, so the opening works offline.

## 1.18.0 · Move eight settings with one Octopus dial

- Open Apps → Rhythm → Octopus. Add Mist density and Crosswind, select ring 2 and press Reverse. Turn Octopus input to thicken the mist as the wind eases.
- Choose Change input → Flow rate to let the river move those settings. Close Octopus and change the flow in another window. The links stay with the scene. In Explorer, look under Moved by to follow or remove an arm.
- Grab a moving control to take it over while its neighbors keep playing. When you switch between A and B, edits stay with the scene you touched, even when both decks have the same name.
- Waterway controls are now in Explorer → World. Turn on Liminal and Riveria for an indoor pool. Switch off Liminal to take the pool outside, then Riveria to uncover the original landscape. Choose the channel in Upstream River and the entrance in Waterfall Designer.
- Give a custom tour an opening title. Turn on Lead-in beside its name in Tour Editor. Choose a look in Style, then rename the tour to change the words.
- Open KEYBINDINGZ while you fly in PATHFINDER. You can see the pilot controls move as you use the sticks and triggers. The flight leaves the scene controls alone.
- Cancel an A/B preview and your running fades keep moving. If a tour ends while you hold a slider, it stays under your hand.
- Star a goal in Achievements to keep it on a sticky note while you play. Click its title to reopen the card. Hide the note without losing the list. Your unlocks stay with you.
- Resize WF2080, Scripture or Didgeridoo to keep more of the water in view. Their labels and controls fit narrow windows more closely.
- With a rhythm playing, open Apps and choose BEAT DEVIL in the Sound group. Choose Sun to dip another strip on each hit, Mars for two dips or Salt to turn it off.
- The TOASTER button is back on the A/B fader. In Tour Editor, choose TOASTER on the outgoing cue, try Moves → Page peel and drag the playhead through the exit. Undo restores the previous transition.
- When a strip seems silent, check the mixer route in its instrument window. You can see whether a mute, a solo or the return path is responsible.
- Move a delay past another effect while it plays. Compatible repeats carry across the move. When Dotted trades places with a wet Reverb, the old sound plays until the new echo is ready. You can also switch briefly to dry and back without cutting off the next repeat.
- After a playback stall, drums, plucks and chords can pick up notes that are still due. PUREMOODS keeps Carrier within range and gives the City pad more room for distinct voices.
- Try the Headphone pair in Field recorder. A little of a sound on one side reaches the other ear slightly later. A centered source stays centered.
- Master leaves more room for loud peaks between samples. Quiet signals pass through unchanged. Loud attacks soften sooner, even with Limiter bypassed. Extreme peaks can still exceed full scale between samples.
- Add an instrument over a loud mix and it can start up to 3 dB quieter if its sound has no measured level. This leaves more room for the first attack. Saved scenes, tours and links keep their levels.

## 1.17.0 · Fly a camera path and play it back on tour

- Open Apps → Video → PATHFINDER in Hidden Sanctuary. Press R to record, fly past the falls and press R again to stop. Play follows your turns and pauses. The browser keeps one recording per scene.
- Record a flight in two scenes, then put them next to each other in Tour Editor. Choose Soft morph to blend the flights. The Camera row shows how each recording fits its stop.
- Use Apps → System → KEYBINDINGZ to test a controller, change a key or connect one input to several sliders. In Achievements, search for playtest pathfinder for three flying challenges. Turn on Show toasts to see each medal as you earn it.
- In WaterfallLISP, try (help "controllers") and (binding-preview "pad:b7" 68). Preview shows how the right trigger would move your controls. WebMCP and the controller window share the same local profile.
- In Sens0R → Matrix, choose Scene → Wind → Level. Press Map Wind level, open Explorer and click Spray. The meter shows the breeze and the live value shows how far it moves the spray. Input handles the microphone and its audio bands.
- Open WATERWAY to shape the entrance, channel and basin on one drawing. In DEBRIS, choose driftwood, drag a release point into the current and press Release one. You can place a piece while paused.
- Choose Dive in from UNDERWATER. Adjust absorption and scattering, watch the sunlight between the bubbles and check your depth as a wave passes. Exit dive brings the camera back.
- Turn on Cinematic and pick one of six camera views. Try Water level for reflections or In the spray for a close look at the falling water. Compare the light, rocks and plants from the same camera.
- In Hidden Sanctuary and Carmine Returns, moving foam breaks up the dark stripes just below the lip. Watch the syrup fold in Maple After Rain. Where lava meets an Origami lake, the falling stream now stays in contact with the surface. Sun shafts follow the pool as the camera moves.
- Press X to try the Randomizer. For a given seed, changing the sound leaves the water and scenery in place. Rerolls keep unused structures and camera filters off.
- In Glitch & Bash, choose Data bus under the monitor to reveal six more digital effects. Select Signal to go back to the first eight knobs. Both sets can work on the same frame.
- Open Apps → Rhythm → PX-24 and press Run. Track A pulses the low roar while track B moves the mist. Give each track a different length or use Glide to smooth a step.
- In Channel mixer, choose Add effect to try SPACEDUB, Comb filter or the new BLKH0LE presets. Hold freezes the reverb while you press it. Changing Drive or filter cutoff on a held note now moves smoothly between settings. Stereo trails and Spectral delay keep playing across delay changes, including a 375 ms repeat.
- Try the six Bass wave positions in Tiny Acid. Changing the Synth preset keeps your chosen wave and level.
- In Aviary, choose Keel toucan to see the shape of its call. Try the Legowelt synth mix, then change Pitch, Speed or Answer to hear how the next phrase changes.
- Listener volume stays with you when a new scene loads. Moving the A/B fader by hand cancels a waiting sweep. Undo and mixer changes follow the scene you are editing.
- Play The River Collects Rocks to compare travertine, rose granite, malachite and blue agate from a distance and up close. Where the Tide Turns follows the shadows on rippled sand.
- The gallery has 519 scenes and 88 tours. We added ten scenes and two tours and retired 25 scenes and six tours. All 22 other scenes from the retired tours open individually. Old links keep their saved edits.
- Help → Credits → Analytics lets you turn off analytics for this browser. On a device that cannot start WebGPU, the startup screen now offers steps to try and a Try again button.

## 1.16.0 · Follow the spring thaw and mix two scenes

- In Explorer, open Fluid → Pool & shoreline. Turn Seasonal runoff up to 100% and set Year length to 60 seconds. Watch the snow retreat and the spring flow peak. A saved scene or link remembers the wet shoreline.
- In Apps → Hydrodynamics, tap the pool to start a whirlpool. Tap again to move it, or drag the center. On tall phones the sliders scroll while the chart stays in view.
- In Fluorescent Headwaters, open Chroma Flow and press Dye this river. The readout tells you which channel will take the pigment, even inside a Liminal corridor.
- In A/B mix and Tour Editor, choose Morph to shape the blend or Wipes & moves to open Toaster. In Tour Editor, drag the A/B slider to preview a frame. Apply to cue saves the change. Cancel keeps the original exit.
- Edit either side of an A/B mix while the picture keeps playing. In Channel mixer, click the amber MIX light to follow a sound to the other scene. The small stereo meter shows its contribution to the mix.
- Adjust Master volume during a Match transition and both scenes keep playing. An automatic A/B pass keeps moving as you turn the volume up or down.
- Add Bitcrusher or TURBULENCE to a channel, a return or Master. In TURBULENCE, click the 16 steps to draw a rhythm. Move the effect up or down the rack to change what it processes.
- In AUDIOWARMER, keep Heat fixed and switch between Studio 15, Triode, Line Iron and Germanium to hear how each colors the same sound. Older scenes keep the Original model.
- In LEAKYPIPE, press Drip once to play a single drop. Turn the red wheel to set the rate. Choose Copper tank for a lower, longer ring. The tap has its own mixer strip and stays closed in older scenes.
- Try Program, Broadcast, Cinema and Air Coil in the strip’s Tone menu. Switch models to hear the same EQ settings through four different curves.
- In Sens0R, open Water pickup to set Mix volume and Water tone independently. On Master, expand Dry DSP to bypass drive, cutoff, echo or trails before the returns join the mix.
- In Field Recorder, choose Glass rain and open Microphones. Aim a stand and watch the four pickup bars. With Mics playing, faint waves follow the selected stand and the orange meter shows its level before Room.
- Field Recorder adds eight outdoor takes. Five have four channels, including Tay at dawn. Aim the mic toward the river, then turn it toward the birds behind you. Hidden mic meters stop measuring when nobody is watching.
- Choose Brine in WF-33 and drag the joystick between Bird, Gong, Pond and Pulse. Choose Eight, then set the Length fader to 8 bars. Press Center to return the stick without stopping its path.
- In Chant, drag across the waterfall to change the vowel, or up and down to transpose. A moving control no longer shifts the starting point of your next edit.
- The gallery now has 534 scenes. Bookmarks for the 50 retired scenes open their replacements. Edited copies keep their settings. Favorites and ratings stay with the original scene. All 92 tours keep their 667 cues.
- In ALT4R, choose Monolith for a plain black slab. In WRLDS.WRL, open Materials to pick a shape and finish for each model.
- Achievements gained 35 challenges for trying out the simulator. PELT is now called MOSS.
- Switch on Hard floor and raise Hydraulic erosion to see fast water pick up sediment and slow water deposit it. Turn up Floating debris to follow wooden crates through the current.
- Dive beneath the falls to see sun shafts bend at the moving surface. Above water, rain rings drift with the pool, wet rocks dry in the wind and the mist bow moves with gusts.
- In Performance → Graphics, set Water ray tracing to Auto. Reflections can drop in resolution as the GPU gets busy and recover when it has time to spare. On supported devices, the Performance monitor shows how long each water and lighting pass takes.
- WaterfallLISP panels stay in the answer. Use (open "Mixer") for a separate window. Both views edit the same selected bank.
- After you mute or pause a scene, a late audio device reset can no longer restart it. Both scenes now share a playback clock while keeping their own tempos.
- If the browser refuses to save a session name, History frees the unused lock. Starting a new session in that state leaves the current one intact.

## 1.15.0 · Build a control panel with WaterfallLISP

- Open WaterfallLISP in Apps and try (help "topics"). Type (embed "Mixer") to put a live mixer in the answer. Try the flow slider and Surge button in the welcome example. One Undo restores the previous flow.
- Arrange controls, buttons and instruments in your own panel with defapp. Save a route through several scenes with deftour and open a copy in Tour Editor. Seek through a paused tour without restarting playback. If you land in a transition, it finishes and holds the next scene.
- Use (vars) to see where a name lives. In WaterfallLISP, setq now creates a temporary name when a saved global has the same name. Use setf to change the existing value.
- LFO and sidechain controls share a digital display. Drag the amount or click its digits to type a percentage. Turn on Map range to set the lower and upper limits.
- Open Explorer and press the down arrow on Loupe. The controls fit beside Explorer and leave more of the magnified picture in view. On small phones the Splash button has more room for its label.
- If the scene changes while you drag a FireSound, Falls or Rainmaker control, the new scene keeps its own value. If a tour interrupts a new line in DITT0, the next letters no longer trigger shortcuts.
- Machine Garden now visits The Singing Spine, Weld Light and The Last Dry Dock. Twelve Reels Home cuts straight from the laser to the coolant loop. Old scene links open a nearby stop. Edited copies keep their other settings.
- Randomize uses the current catalog for every seed. Older seeds may produce different scenes. To keep a result, save the scene or copy its link.
- History keeps a new session protected while its tab is open, even on a slow start. In another tab, Clear becomes available once you close the original tab.

## 1.14.3 · A gentle pulse for new achievements

- When you earn an achievement, the Apps orb glows twice. The button stays in place. If you prefer reduced motion, it stays still.

## 1.14.2 · Steadier map controls and a clear orbit

- Drag a deer in HUSH or a tree in TINSEL without a second touch moving another one. Escape cancels the drag. Delete and Backspace can still remove the one you’re holding.
- See the full ring of chrome spheres pass the rebuilt pavilion in Nine Hours per Frame. Earlier edited scenes and tour stops keep their camera and pavilion settings.

## 1.14.1 · Restore the waterfall in Firefox

- Fixed a water shader that could stop Firefox at startup with a Rock spray error, even when dye was off. Saved scenes and water settings stay the same.

## 1.14.0 · Follow the Water from a hotel pool to an industrial basin

- Open WATERWAY in Apps to choose an upstream channel, a waterfall entrance and a destination. Lock one part and shuffle the others, or save a favorite combination on this device.
- Play Follow the Water in Tours. Six scenes follow a tiled canal from the hotel terrace through the old baths, past a steel floodgate and into a settling tank.
- Match destination keeps the original river when a pool or gallery fits the banks. Ribbon Candy, Still Warm keeps its natural shelves.
- Try High water ray tracing for steadier reflections. At Ultra, light can reach the pool from rocks and structures outside the camera view. Shadows from spray change with the mist.
- In Photo, choose Water lighting and Path tracing to freeze a shot. Set Indirect bounces to control how far light travels around corners. More samples reduce grain and take longer to render.
- Choose a wipe, move or layer in TOASTER and use the A/B fader to play it live. In Tour Editor, drag the preview to see a continuous transition before applying it to the cue.
- Reopen a step in History and use Reset to return to the original settings for that step.
- New seeds start with 1.14- and draw from all 588 scenes. Older seeds keep the same choices they had before Follow the Water.
- ON AIR hides pending update notices while connecting, live or retrying. When the stream stops or fails to start, you get a fresh 15 seconds before a pending update can reload the page.
- If a scene needs a library picture, the app prepares the small preview without loading shaders for a full-size view.

## 1.13.0 · Shape cliffs, place a herd and tune in to Night Glass FM

- Open CLIFFZ from Apps or BOULDER. Drag the banks to change their height, width and tilt. Raise Efflorescence to move the mineral line. Release to apply the change or press Escape to cancel.
- Victoria Falls, Gullfoss and Shoshone Falls clear the banks. Rock layers, moss and leaves have more detail. Edited links keep their old view of Straight Down the Green Wall, and herds keep their footing.
- In Ultra photorealistic mode at High or Ultra quality, look for sunlight along the spray, broken foam, deeper folds in the falling water and reflections on wet stone.
- HUSH and TINSEL mark blocked ground while you drag. SHROOMZ and SPHERES have placement maps. HUSH shows free spots sooner and keeps the antler sliders beside the portrait on wide screens.
- New Riveria pools and galleries can replace the landscape. Turn off Replace landscape to fit a pool to the banks, or set Gallery landscape to 1 to clear just the room. Older saves keep their original surroundings.
- Play Night Glass FM in Tours for seven stops with three new recordings. In Field Recorder, choose Microphones and Scene IR to hear reflections change as the stands move. Switching mics at 48 kHz no longer risks silencing the room.
- In Hydrodynamics, drag the funnel to set its depth. WHITEWATER opens with the artwork and controls together. SHROOMZ keeps Swap, Vary and saved looks and removes the Blend slider.
- Bamboo Downpour reuses plants and their shadows during small gusts. Scene cuts can prepare water effects and recordings ahead of time.
- Paused tour jumps return to the right point in a transition after the next scene loads. In WebMCP, mix_scenes waits for the fader before another edit can change a deck.

## 1.12.1 · Keep instruments on the right scene and water clear of the rocks

- In A/B mix, Turn on and Slow ford restart PAN•FORD on the side you are editing. The sound follows the same scene if you swap A and B while audio starts.
- In A School of Lanterns, the waterfall clears the grotto shelves. In The Pier Keeps Time, the lighthouse and its beams stand clear of the falling water. Saved edits keep the original framing.
- Turn on reduced motion and the notes on Brïn Éo stand still. Spectrascope refreshes four times per second. Both readouts follow your preference even if the browser misses the change.

## 1.12.0 · Place microphones, grow a grove and mix a tour

- In Field recorder, open Microphones to place up to eight virtual mics. Try Garden at dawn with the four stands in Warsaw garden. Solo one stand or compare the mix with the original take.
- TOASTER now sits in Tour Editor and A/B mix. Preview a wipe on the way out of a cue, then apply it. In A/B mix the vertical T-bar goes live. Save and Apply keep your fader choice while the second scene loads. For a single scene, open Video effects.
- In SHROOMZ, choose Honeycomb to grow morels. Turn a mushroom over in Inspect, try Black light and save a favorite. The same cap and stem shapes grow along the bank.
- In DRYFT, drag a tube to set the amount of fog, mist or glitter. Drag the handles in the glass to place it. In PELT, use Place to choose where moss and lichen grow.
- Turn the PUREMOODS disc to move existing voices into one of eight scales. Choose Off to hear the original pitches. SCRIPTURE has eight new programs, including Two banks.
- HUSH opens on the map. Place a deer, drag it to move it or turn it by the nose. Look for WF-33 in a compact rack and find the boiling controls under Mr. BOILS.
- Use Matrix in Sens0R to connect one signal to several controls. Drag a lit LFO letter on a control to change its amount, or click the letter to set a range.
- Dye and foam curl together where the waterfall hits the pool. Try Ribbon Candy. SunO))) can shade rocks and foliage where the banks block the sky.
- In Performance, try Virtualized Geometry for finer plants and boulders up close. Auto water ray tracing follows your frame target. In Photo, choose Path tracing to sample reflections and indirect light in a frozen pool view.
- History remembers its window size. Automatic updates preserve unfinished tour JSON. A move queued for the beat keeps going when a frame lands exactly on that beat.
- The gold spheres in Water Supply, Oxygen, One Gold Visor no longer cast a grid of bright spots. Radio at the Narrows and Two Signals West lose a stray side stream while older edits keep their original flow. At Niagara, the outer streams clear the rock shelves. On Jupiter, the Milky Way fades in as it loads.

## 1.11.1 · Smooth the crest of the falls

- In Hidden Sanctuary and other scenes, the water keeps its color as it rolls over the ledge. The abrupt band across the top of the falling water is gone.

## 1.11.0 · Shape the falls, mix two views and play the light

- Explore 582 scenes and 90 tours. Try The Wrong Side of the Railing for close passes by the water, or Eight Ways to Say No for eight stones with different sounds.
- Open Rapids in Waterfall Designer and use Smart placement to fit six editable rocks to the channel. Water and lava divide around ledges, passing storms shade the falls, and rain makes ripples in the pool.
- Open Hydrodynamics for a whirlpool or TENSION for tiny waves and wet banks. Water that boils away no longer fills the basin. FATHOMZ, OPEN WIDE, Mr. MUDD and TOXIC add new ways to change a scene.
- Try new framing and lighting in thirteen scenes, including Maple After Rain and Havasu Falls. In Spheres, choose Auto place or a landmark, then change the motion or drips without changing the finish.
- Deer in HUSH turn, graze and plant their feet more naturally. The HUSH and TINSEL maps keep a drag inside the scene and help find room between neighbors.
- The docked Explorer leaves room for the A/B crossfader, even on a phone. Open Mix settings above Explorer and press Escape to return to the mix.
- Mix two views in TOASTER or choose a transition for each stop in Tour Editor. ON AIR has separate speaker and stream levels and can recover from a graphics interruption.
- Choose Vapor, Chimes or Engine in WATERFALL-33 and drag the stick to blend four tones. Take the five-scene Synesthesia tour to hear how Sens0R uses the picture to move a control.
- WaterfallLISP functions can return a mixer strip or a set of controls. Editing a function keeps its channel selection. Undo now treats a command that combines an immediate change with a gradual one as a single edit.
- The opening scene sends less shader code to the graphics driver. Undo and Redo in Input stay in step with the toolbar. A full disk leaves older session histories intact, and shared links keep more of their original lighting.

## 1.10.2 · Water follows the shape of each boulder

- Turn a Wedge to send water left or right. A Tooth splits the stream, a Dome spreads it and a Block makes a curtain. Boulder shows which rocks are dry or under water.
- The Cliffs controls fold away to give you more room. The material picker tells you which stones will change.
- When all eight places are full, Boulder tells you which stone a drop would replace. Release outside the picture and shelf to cancel the move.

## 1.10.1 · App previews keep their buttons in place

- In the Apps menu, PAN•FORD shows all five control groups in two rows. Its six routing buttons sit below the knobs.
- WHITEWATER and Spheres show the same layout as their open windows.

## 1.10.0 · Rock arches, rated apps and an Undo that knows what you did

- Rock arches are now real layered rock with a rounded opening, in 42 scenes.
- SHROOMZ is a new app for the mushrooms on the banks: pick one of eight kinds or a ready-made look, and try the black light.
- Deer move like deer: they graze step by step, stop to listen, look up one after another and take turns on watch.
- Deer and Christmas trees now stand in chosen places: on firm ground, clear of the water and whole in the picture. You can still move them a little in the map of the app.
- Give apps stars in the Apps menu, list the ones you rated and export them as text. It needs a window at least 900 pixels high.
- History keeps your earlier sessions. Open one, look through its steps and go on from any of them.
- Undo takes back exactly what you did: slow changes, morphs, A/B mixes and arrow keys each count as one step. Ctrl+Z also works after picking a color and in the Input window.
- Pause now stops the drawing: the picture stands still, and you can still turn the view or start a camera move.
- Dragging the Loupe or SunO no longer repaints a large part of the page at every step.
- Boulder, WHITEWATER, WRLDS and Moonbeamz hold up the picture much less while they open.
- Side streams spring from a narrow notch, follow the rock and reach the pool.
- Splashes, drips and films of water now follow the Gravity setting, and a wall of melting ice with falls off its edge can stand on the horizon.
- Periapsis has new moonlight and a new view of its planet.
- Steam in the Cedars: the cedars stay in view while the camera rises, and the dark lines over the pool are gone.
- In narrow windows the Apps menu has its sort buttons too.
- WaterfallLISP can start and connect LFOs, set mixer channels, keep names for a whole tour and show a saved function again to edit it.
- The Macros panels of 18 scenes have a look that suits their picture. A look you saved stays.
- 15 weak scenes are gone. Old links to them open a scene that is close.

## 1.9.0 · A new Apps menu and water that breaks on boulders

- The Apps menu has categories, an order you choose (groups, A–Z or recent first) and your favorites on top. Every app is still on screen.
- WaterfallSim starts faster: on a first visit the scene was ready after about 4.1 seconds instead of 5.3 in our test.
- Water breaks on boulders in bursts, strings and drops, and runs off the stone in thin threads of foam.
- The Bell in the Leaf has real water from the lip down.
- Inside the Plume is rebuilt: real depth in the white water, rising mist and light from the side.
- Side streams fall straight instead of bending into the main falls. Milkweed at Noon shows it best.
- Palms stand clear of columns, steps and arches, as in 300% Electronica.
- Glass Harmonica has a gold rim and flickers less on phones.
- TINSEL shows its tree after a few seconds and no longer freezes the picture while it opens.
- OLD GROWTH follows its sliders without holding up the picture.
- An LFO you change while one scene of a tour blends into the next stays with its own scene.
- Morpheus settings are open to you under Follow action > Random, in the Tour Editor and in Tours.
- The Mixer's preview in the Apps menu shows the mixer alone, with larger faders.
- Sound: the volume works while a scene loads, the old scene's music plays on until the next one is ready, and the Mixer's faders and tone knobs stay under your hand while an LFO moves them.
- PAN•FORD keeps its echo and its first note, and strikes a preset once instead of twice.
- Moss and palms keep what they have grown when an LFO or a macro moves their settings.
- Achievements count only what you did yourself.
- The scene The Bronze Meridian is gone. Old links to it open The Fourteenth Mark, and copies you had edited look as they did.

## 1.8.1 · Greeting cards are gone

- Greeting cards are gone from the Share window.

## 1.8.0 · Change things while a tour plays

- A tour goes on while you change a setting. What you hold stays yours until the tour's next step takes it over, and Undo takes your change back.
- Explorer keeps a yellow box on the setting you picked. A jump still pulses.
- The Mixer brings in a scene without stopping the picture.
- HUSH and TINSEL keep all their controls in their own windows. Nothing lies over the picture any more.
- An AI agent in Chrome can now use nearly every tool of WaterfallSim, from slow changes and tours to macros, boulders and music.
- A slow change is one step in History, however long it takes.
- Encascada has 142 articles, with six more waterfalls and more on how water falls.
- Moonbeamz shows a waterfall of its own under the moon, whatever scene is on. Without a moon in the sky its disc is gray.
- Four new sliders for more depth and glow: Sun against shade and Contact shade in SunO))), Local contrast in Darkroom and Bloom reach under Render. The Only Warm Thing, River Glass and The Sunken Forum use them.
- Six scenes look better: Under the Ice Shelf, Nine Tons on the One, A Quorum of Frogs, Magnetic Coast, Temple of Tides and Sandstone Oasis. Three of them flickered too much on phones.
- Boulders, ice and lake cliffs stay in place after an A/B mix, and the sky no longer whirls while one scene flows into another.
- Lava on a rock slope burns only where it runs, and no moss hangs in the air over the pool.
- PAN•FORD's knobs go back to their default with two taps again. Orrery turns smoothly past day 365.
- More than fifty small faults are gone from the apps, tours, Explorer, WaterfallLISP and Encascada.
- History opens wider.
- A link opened in a browser that has only just started no longer stops at "WebGPU is unavailable".

## 1.7.0 · Christmas trees, redwoods, deer and the falls of Lake Superior

- TINSEL puts up to seven Christmas trees on the banks. Choose the tree, its lights, baubles, garland and topper, and lay presents and a toy train under it.
- OLD GROWTH grows giant redwoods and sequoias around the falls. Drag the top of the tree to set the height, or choose one of eight looks with fog, low sun or snow.
- HUSH brings deer to the water. Pick a herd, a buck or a doe with a fawn, and set where they stand, how they look and how watchful they are.
- PELT grows moss and lichen on the stone, from thin carpets to hanging strands.
- Four new kinds of falls: water sliding down rock steps, a striped sandstone cliff in open water, amber water, and a fall frozen into a cone of ice.
- Nine falls along Lake Superior as scenes: Bridalveil, Miners, Munising in summer and in winter, Spray, Tahquamenon, Sable, Mosquito and Chapel. The tour The Long Way to Grand Marais takes you past all nine in one year.
- Twelve new scenes and their tour, The Water Does Impressions: a candle, a leopard, a zebra, a theater curtain and eight more.
- Twelve more scenes and their tour, Lost Property: things that have turned up in the wrong place.
- Three more tours: Once Around the Power Station, The Deer Were Here First, and Bring a Coat, from running lava to a fall frozen into a cone.
- Four Christmas scenes and their tour, A Week in December: moonlight, fresh snow with a toy train, a frozen fall and northern lights.
- Encascada has 136 articles: a new chapter on magma and lava, and 92 waterfalls from seven continents and the sea floor.
- Stacked surges run in 44 more scenes.
- The rowboat, the jetty and their lamps are rebuilt.
- A new power station in 20 scenes, and new bamboo with joints, branches and hanging leaves in 23.
- Boulder shows every control without scrolling on a computer.
- Twenty-nine scenes look better, among them Cherry Rush, Boiling Mud Flats, Hemp Garden, River Glass, Fault Line, The Sunken Forum, The Singing Spine, Weld Light, The Mercurial Well and Kiln Run.
- Changing the liquid, or starting the falls from a flow of 0, no longer freezes the picture.
- The Mixer no longer freezes when a scene with large stone loads on the other side.
- Another kind of surge no longer stops the picture in a scene that moves by itself, and tall falls on a rock slope open again after saving.
- Liquid metal flickers less, so does strong white water in low or fast falls, and palms leave the falls in view.

## 1.6.1 · Palms, star ratings and a trip to the Moon

- FRONDZ grows palms by the falls. Start from one of nine looks, or shape the trunks, crowns, leaves and wind yourself.
- The Simulation panel is gone. Explorer is the window you know, and it has every setting.
- LEGEND is gone. No scene or tour puts its name over the picture by itself. If you want a title on a tour of your own, write it in the Tour Editor.
- Rate scenes with one to five stars in the library, and copy all your ratings as JSON.
- Eighteen new scenes in two new tours: The Night the Sun Went Missing, and Twelve Reels Home for the flight to the Moon.
- Orbit, Pour, Splash, Skip, Drop, Loupe and Speed show everything without scrolling on a computer.
- Boulder's rocks lie together as one pile, and you get the rock you point at.
- Scenes where the falls strike rock open much sooner on a first visit.
- The pyramids and obelisks are rebuilt, with worn courses of stone, smooth casing and sunk signs.
- Falling water, lava and sparks flicker less, most of all on upright phones.
- Mouse pointers match the interface style you choose.
- On a phone, windows follow a finger on their name. OPIUM shows its poppies in scenes with automation.
- Eleven sound faults are gone. Instant Replay keeps its sound while the page is busy, and videos sound better.

## 1.5.1 · AI agents in the browser can work the falls

- An AI agent in Chrome can load scenes, change settings, play tours and open apps for you through WebMCP, which Chrome still keeps behind a flag. Undo takes back what it changed.

## 1.5.0 · Stacks, live figures for the maths and tours that lead on

- Stacks sends surges down the falls. Tap the lip for one push, drag for several, or let them repeat. Seven kinds of surges and eight real falls to start from.
- Live math draws every topic with moving figures made from the scene's own formulas. Drag some of them to change the scene.
- Every tour has a follow action: Stop, Loop, Another tour or Random, with a morph into the next one. It takes the place of Surprise me and Play after this one.
- Press the die beside the scene arrows, or 0, for a random scene.
- SCRIPTURE can read in time with the scene. Any word can repeat, rest or land on the bar.
- LEGEND shows the names of scenes and tours over the picture and in your stream, in eight styles. ON AIR keeps reconnecting until you press Stop.
- Colors fold and curl into small eddies where they land in the pool, in Ribbon Candy, Still Warm. Chroma Flow has a tab for them.
- WaterfallLISP opens and closes apps, reads the events, goes back through the history and finishes names with Tab. Resize its window by the corner.
- OPIUM shows example poppies up close, whatever scene is running.
- Event Viewer has every category in its list. Achievements shows all you have unlocked.
- Six scenes look better: Alien Spring, Caldera, Hotline 2400, Saddle of Stars, Amber Thread and Obsidian Forge.
- Pressing Next while a tour link loads no longer makes later scenes stutter.

## 1.5.0-preview.1 · Stacked surges, slower tall falls and a library with its pictures ready

- Water comes down tall falls in stacked surges, one heavier push after another. Under Fluid, Real falls, pick Tall and heavy, or raise Height to suggest and turn on Surges.
- Tall falls can take as long to land as real ones.
- The scene and tour libraries open with every picture in place.
- Skógafoss is rebuilt around surges, white water and soft mist.
- Eight scenes look better: Missing Macaws, Mercury Loop, The Mirror Gives Way, Event Horizon, Infinite Fold, White Ribbon, Last Light and Emerald Falls.
- Event Viewer notes achievements as you unlock them, and you can resize its window by the corner.
- Tour Editor: one drag is one undo step, trimming follows the pointer while zoomed in, and the keys stay in the editor.
- Sound no longer drops out in heavy tours, and blends between scenes don't click.
- Skulls lose their hanging jawbones, and the rowboat its lantern.

## 1.4.0 · OPIUM, History and ten more instruments

- Eleven new instruments in Apps: Icicle, Spheres, RiPPLEZ, WHITEWATER, WRLDS.WRL, Foam, Boulder, Flood Memory, PAN•FORD, WF-2080 and OPIUM.
- OPIUM grows poppies on the banks, from nodding bud to dry pod, in eight kinds.
- Real falls makes falling water white, thick and lumpy. Soft mist rises from the pool, and small falls get a bright landing line. All of it starts off.
- Undo and redo any change, on branches too. The History app goes back to any earlier version of a scene.
- WaterfallLISP changes the running scene from a prompt. Event Viewer lists errors, freezes and what the app did. ON AIR streams to Twitch from the browser.
- Explorer has the A/B controls, and apps open beside it.
- Surprise me plays one tour after another. Play after this one lines up the next.
- Boulders can stand under the falls, and lava can burn.
- Macros has six new looks: Tropical, Space, Ice, Lava, Ruins and Neon.
- Better palms, macaws, basalt, ruins and bank grass, and many scenes and tours improved.
- The scene keeps running while a new effect gets ready, and while windows are open. An hourglass shows when something takes longer.
- The Apps menu shows every app, with its preview beside its name. The scene library opens faster.
- Controls no longer get a yellow border.

## 1.4.0-preview.37 · Orrery, Moonbeamz, DRYFT and Upstream River

- Four new instruments in Apps: Orrery, an astronomical clock around the live waterfall. Moonbeamz, for moonlight. DRYFT, for fog, mist and particles. Upstream River, a cutaway of the river above the falls.
- Explorer opens the control for any setting and points it out.
- The Macros panel has a slim bar and three looks.
- Mangroves and palm roots join the trees.
- Achievements and an OS/2 Warp theme.
- Falling water breaks on rocks.
- Opening a shared scene keeps your volume, your place and flash warnings.
- Apps has a compact list view, and the mouse pointer shows the active tool.

## 1.4.0-preview.36 · Mobile startup, Explorer and faster tour scrubbing

- iPhone and iPad start with smaller textures and terrain, then prepare shaders one at a time. Connecting an iPad trackpad keeps the same startup budget.
- If graphics startup is interrupted, reopening the tab within five minutes tries a temporary lighter profile. The saved device profile stays intact.
- Explorer shows the path, description, starting value, default and modulation sources for the selected setting.
- Choose a tool in Apps to select it and open its editor. Wider windows put the live display beside the controls.
- Tour Editor reuses nearby terrain and renders smaller previews while dragging. Release the ruler for the normal playback resolution.
- Public scene and tour links use https://thewaterfall.co/.
- In Apps, find Encascada under Educational, Tour Editor under Editors and the Орбита clock under Timekeeping.

## 1.4.0-preview.35 · Browse Encascada by topic or place

- Apps → Encascada opens a searchable Contents page. Browse how waterfalls work and form, or pick a region. A–Z is available under Grouped.
- Open any title in one click. Back restores your filters and position. Search by a local name such as Mosi-oa-Tunya and press Enter for the best match.
- The reader gives more space to the text, maps and diagrams. All 83 articles and eight interactive diagrams are still here.

## 1.4.0-preview.34 · Explorer and Encascada

- Press Y to open Explorer. Search settings, tag favorites and use Changed to compare an edit with the loaded scene. Reset one setting or the whole scene.
- Open Apps → Encascada for 65 waterfalls, 18 articles on how falls work and eight interactive diagrams. Play a scene inside an article or choose Load scene to put it on the main screen.
- Explorer lists only macros that move something in this scene. Press K to connect an empty slot with Assign slider…
- The web edition downloads the book on demand. The offline edition includes it.

## 1.4.0-preview.33 · Directed tours

- Drag the Tour Editor ruler to see the camera, falls and transition move in the main view. Escape cancels. Releasing a paused shot keeps it paused.
- Explore 48 new scenes and ten tours. Follow the outgoing tide in Everything Under the Boat or trace a night on the waterfront in Last Call at the Pier.
- Custom shots open on demand. Browser saves store the changed settings for each scene. Download JSON keeps a portable copy with full custom settings.

## 1.4.0-preview.32 · Campfire and the field guide

- Open Apps from the larger waterfall. Search by keyword, star favorites on this device and hover over an app for a live preview and a Waterfall Co. story.
- Campfire edits the fire in your scene. Drag the flames to change height and draft. FireSound still controls the crackle you hear.
- Tap Skip to use it. Hold to select Skip and open its editor. Apps → Skip opens it without changing tools. Tool windows stay open while you work.
- Waterfall Designer can draw moving water on a worker. Sky, glass and video previews keep their own refresh limits during live edits.

## 1.4.0-preview.31 · Morpheus

- Set a Soft morph or Cascade morph in the Tour Editor and scrub its handoff inside Morpheus. Each transition keeps its own shape and timing.
- Select a tool in the bottom bar to open its controls. Set up a pour, splash, skip or drop, zoom the Loupe or change the speed.
- The Apps launcher is a little larger. Find SunO))) by its smiling sun and three arcs in the menu, title and device.

## 1.4.0-preview.30 · Workstations

- Choose CDE, Solaris OpenWindows, Sun NeWS, OSF/Motif, NeXTSTEP or SGI IRIX under Apps → UI Settings → Window theme. The larger Apps icon and window controls follow the desktop.
- Synth and Euclidean percussion reuse output paths after a note ends, reducing the number of new audio nodes in long sessions.

## 1.4.0-preview.29 · Silver and fire

- The waterfall icon opens Apps from the top bar, including on a phone. Look for a glass orb or a pixel tile to match your desktop. Press Enter or ↓ to search.
- Stretch the silver bead in Gallium until it splits. Drag the halves together and change the reflections, droplet shape and landing ripples.
- Drag the cooling front down Caldera’s lava channel. Shape the crust, change the plate size and open glowing seams from the river to the pool.
- Gallium and Caldera share Liquid Love’s four inlets. Adjust a secondary metal or magma dose without changing the base liquid’s tension or viscosity.
- Lava bends around the side ledges in Black Transit and cracks open the cooling crust where it lands.
- Untouched audio strips start with a lighter signal path. Grains, calls and short notes reuse stereo controls after their sound ends.

## 1.4.0-preview.28 · Play from here

- Click the Tour Editor ruler to play from anywhere, including a transition. Pause and resume in place. Choose a scene from the full library. Camera move stays within the same window.
- SCRIPTURE highlights every word on the page and in its letter grid. Choose from 44 recordings, including 24 passages of four to six seconds. Trigger a phrase, time a single entrance or let the readings drift in and out.
- Mixer opens on Active and keeps edited strips in view. APOLLO, SCRIPTURE, 2815, Brïn Éo and ∞ now have their own effects, meters and faders. All shows 26 instruments plus both returns and Master.
- Drag the HEADWORKS gate to engage it. Flow divider sends a fraction of the supply to the falls. Sluice gate holds water back for a surge. Both show the last water falling through 16 stations.
- Silent timers now retire old audio routes on browsers that only process connected sources. This also keeps the hidden-tab refill running on affected WebKit versions.
- Place celestial bodies in Orrery. Shape sunlight, beams and ice halos in SunO))).
- Drag the starting slice on the ∞ waveform and soften the hits. In LFO Studio, see the six waveforms before choosing one.

## 1.4.0-preview.27 · Sweet wine and high water

- Open HEADWORKS and drag the sluice. Hold water back, watch the last parcel land and release a surge. Follow both water levels and the flow over the last minute.
- Liquid Love now has a 500 mL beaker. Meter two additions into the base, inspect the viscosity curve and follow a drop to the pool. Try Prism tide, Maple cream or Ember glass.
- SCRIPTURE plays 24 short readings on the Recording strip. Position the voice separately from the stereo echoes and let them bloom after each phrase. Try Sweet wine from Amos 9.
- APOLLO adds six indexed passages from the Apollo 8 Christmas Eve broadcast. Existing Apollo 11 settings still play the same reels.
- Find the two loops on the new ∞ sampler, follow the words in SCRIPTURE, and look for rooftop falls in 2815 and the Waterfall Co. plate on the Mixer.

## 1.4.0-preview.26 · Weather over the whole valley

- Local Forecast follows the simulation clock. Shape the build, peak, clearing and quiet interval of a storm. Snow collects and thaws on the ground and affects the water.
- Look for thicker frozen falls in First Snow, steadier water beside rocks and less sparkle on distant ridges and factory ladders. The canopy and shoreline frogs have new detail.
- Stacked Apps share a smaller glass pass. Covered meters stop sampling, and moving a channel meter no longer repaints the full Mixer.
- Field Recorder shows the actual waveform of each take in its recording list. Mixer channels have handwritten tape labels. Look for small waterfalls on the Walker House, Rainmaker, Sankyoku and SCENE.EXE panels.
- Choose DOS ASCII in UI Settings for a blue text desktop with double borders and character meters. Windows themes have updated controls and contrast.

## 1.4.0-preview.25 · Mixing picture and sound

- Mixer and SCENE.EXE share the blurred background. Hidden displays stop sampling the scene and covered meters stop reading audio. Mixer and Apps use the same channel strip after the instrument.
- Press K for eight macro presets per scene. Each bar shows a fader position. Pick a name to move them together. Music faders follow the sounds used in the scene.
- Open Tour Editor from Apps or a named tour. Move shots and trim holds or transitions on a timeline. A/B Mix now has Time per pass alongside the loop range and delay.
- Drag the BLKH0LE core to shape the reverb and try Gravity or Freeze on a sparse APOLLO transmission. Field Recorder, Sens0R, APOLLO and Reverb have new displays.
- Move the bodies in Orrery, pick a light in Beamz, drag the JUL1A fractal and change a liquid blend from the drawing in Liquid Love. Skybox displays its settings together.

## 1.4.0-preview.24 · Snow across the valley

- Snow, rain and hail fill wide and close views of the landscape. Gusts and fans bend their paths, waves meet them at the surface and flakes stay out of the water below.
- A/B Mix keeps its loop menu in place. The diagram, trim markers, scene labels and play direction stay aligned as the loop starts.
- BLKH0LE keeps APOLLO and other sources audible as Mix rises. Duck leaves more room for reflections at medium settings. Hold and long predelays still work.
- K0LORS opens on the live Color EQ. The Loupe tracks sky beneath the toolbar and marks its source when the glass moves aside.
- The app starts graphics and landscape work while the main script downloads. Search indexes scenes without creating a complete editable copy of each one.

## 1.4.0-preview.23 · Through the waterline

- Open Apps → GR1PH4ND and choose the Waterline shot to pass through the surface. Drag the curve to set height and timing, or repeat the dive.
- Look up through a moving window of sky. Bubbles follow the falling streams, water drains from the lens on the way out and sound softens with depth.
- Pool stones now sit in the bed, even when you change the basin depth, formation height or tilt.

## 1.4.0-preview.22 · After the water falls

- Flood memory raises and drains the pool. Watch damp lines fade at different speeds on exposed stone and in the cracks.
- The Sunken Meridian adds three scenes with an ibis gate, water gauges and a hillside city. Follow the tide up all fourteen marks.
- Build a stone observatory above the falls. Change the height of the towers, curve the roofs and light the windows.

## 1.4.0-preview.21 · Light the fall and bend the picture

- Open Beamz to drag a spotlight across the sheet, adjust the strip behind it or scatter moonlight in mist. Orrery still moves the Sun and Moon.
- ALT4R lets you combine four forms, five finishes and seven engravings. Turn the model to inspect it without moving the scene camera.
- SCENE.EXE and JUL1A FRACTER have their own power controls, illustrated programs and interactive monitors. Drag to stretch the effect or explore the complex plane. Switch either device off to keep the other in view.

## 1.4.0-preview.20 · Five ways to shape a shot

- Open Liquid Love to blend two materials. Walker House adds syrup presets, landing coils and a close view of the pour. Distant bubbles keep their soft glow as individual lenses get smaller than a pixel.
- Chroma Flow tracks dye from the river to the pool. Drag the source or pick it in the scene. The Pigments page keeps its eyedroppers beside the three colors.
- GR1PH4ND groups camera travel, framing and sway. Drag the plan or profile and restore the scene’s camera with Reset shot. Lens settings stay put.
- Growroom previews the banks, leaf shape and tone. The sample stays visible while vegetation is off.
- Apps groups the six water tools together. Search still understands the original Simulation names.

## 1.4.0-preview.19 · Sens0R, film and replay sound

- Apps → Sens0R shows ten live scene signals. Map a level or hit to a control and see its actual response. Input keeps the microphone, tab, file and mixer connections.
- Darkroom adds six stocks and six print presets. Blend the whole print with Film wet/dry or adjust only the stock response.
- Instant replay includes stereo simulator sound if audio is already on when you arm it and the browser supports capture. The review starts muted.
- Long illustrated dropdowns now scroll to the last option on short screens.

## 1.4.0-preview.18 · Local Forecast and Riveria

- Apps → Local Forecast puts 14 regional weather presets, wind, visibility, storms and precipitation beside a live skyline.
- Apps and Mixer skip unneeded backdrop work and meter reads behind other windows. Partly visible controls stay live.
- Drone and Brïn Éo now remember their shared levels when restored from either window. Unused meters and resting voices release audio nodes.
- Riveria fits pools into the banks and leaves space for the waterfall. Ladders, stairs, coping and lights follow the basin.

## 1.4.0-preview.17 · Shape a drop and play the pan

- Grab the label or handle in Droplets. The four grips stay still while the bead changes shape. Tap the arrows to step or press Escape to cancel a drag.
- Play the new Steel pan bowl by touch, pen or keyboard. Its four rhythm presets sit closer to the middle of the stereo image.
- New channels start with their linked strip. Add Equalizer from Add effect. Saved equalizers, older EQ adjustments and mapped bands still open with the channel.
- Audio output requests a larger buffer on computers reporting up to four logical processors. Input keeps its own timing.
- All 459 scenes have an opening and sound review. This pass revises 66, including Rain Debt, The Flooded Ballcourt and Plum Receiver.
- The ∞ tour now lines up its two breaks as it changes scenes. Free edits, tempo changes and manual A/B mixes keep their timing.
- The Rain Camera and In One Breath ease into and out of Plum Receiver with smaller changes in level.

## 1.4.0-preview.16 · Night traffic and radio silence

- Choose a named tour to hold its opening shot. Play it, edit the route or use the arrows to step through the stops. New visits open on a still camera without automatic playback.
- Hear 12 reels of Apollo 11 air-to-ground radio in APOLLO. A small timing nudge is available and starts off.
- Build a city after closing time in 2815. Passing tires, distant sirens, rooftop hum and slow chords share the Drone channel.
- Add BLKH0LE to an effects chain for a long pre-delay, a bright tail of up to four minutes and ducking under the dry signal.
- Floating glass and metal pick up their surroundings and each other in the pool reflection.
- Press 7 for Loupe. Freeze a sample or split the view to compare a held frame with the live scene.
- PHiLTER has ten illustrated display formats with a live monitor. Texture modes have matching pictures of the same waterfall.
- Strata and Brïn Éo can join the next bar. They still enter immediately by default.
- Field recorder adds four stereo recordings. Move the loop boundaries and draw the fades on the waveform.
- Power station scenes have optional roof workers with timed crossings. The walkway starts empty.

## 1.4.0-preview.15 · An instrument, a strip and a chain

- Instruments in Apps now have the same channel strip as Mixer. Choose a tone model and adjust the bass or treble. Full EQ remains an optional insert.
- Insert the digital reverb on any source, return or Master. Reordering the rack preserves an active tail.
- Play two original break loops on ∞. Four new scenes pair atmospheric drums and bass with slow-moving falls.
- Long-running sounds release expired bass notes even if the browser stops painting frames.
- Drag a ridge in Brïn Éo to adjust the level and cycle of its voice. Changes reshape the landscape even when sound is off.
- Preview the effect on its own in Add effect. Tone on the linked strip remains separate from the optional Equalizer.
- Choose interchangeable lenses, distortion and glass filters in LENS. Original and None keep the original image.
- Multiple open instruments take less work to draw. Covered panels regain their glass when brought forward.

## 1.4.0-preview.14 · Sound that carries

- Audio keeps scheduling while a tab is in the background. Returning to the page can restore interrupted playback. Mute and pause stay in effect.
- Brïn Éo layers slow bows, felt and glass. Compatible scenes can carry a held sound through the transition.
- Drag the flower in Divine Moment of Truth to bend pitch and harmonics. The generative rhythm patch is now called BAD MATH.
- Preview an effect before adding it. Open DITT0 to keep a private note for each scene in this browser.
- K0LORS has compact swatches. The Designer’s Profile and Ribbons lists open at their own fields.
- Fewer window updates, lighter modulation and faster refracted sunlight preserve the existing quality settings.

## 1.4.0-preview.13 · A closer look at the falls

- Compare Waterfall Designer profiles in the wireframe before selecting one.
- Drag loop markers directly above the A/B fader. The loop menu illustrates the playback direction.
- Edit EQ bands on the graph. Mute or solo a band on the selected source, Input or Master.

## 1.4.0-preview.12 · A live studio

- Shape scenes with LENS, Textures, the planetary Orrery and LFO Studio.
- Open an instrument in Apps or work from its mixer strip. Both views control the same sound.

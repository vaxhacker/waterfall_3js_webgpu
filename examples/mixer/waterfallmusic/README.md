# WaterfallMusic

WaterfallMusic starts silent. Use its MIDI Mixer to play patterns through local instruments, route the result in Audio Mixer and export a WAV. The desktop builds on the public WaterfallSim Core and Studio packages.

Run `npm run test:sdk:studio -- --browser --keep` from the repository root. Open `local/waterfallmusic.html` in the reported consumer directory.

Building your own app? Start with [Processors](PROCESSORS.md) for notes and sound without a UI, [Elements](ELEMENTS.md) for individual Lit controls, or [the desktop host](#use-from-another-application) for the complete workstation.

Run `npm run test:midi` from the repository root for offline checks. A virtual cable connects WaterfallMusic to WaterfallSim on all 16 channels. The suite checks hot-plugging, queued events, song recall, strip gates and the stereo samples rendered by WF-33 and the sampler. It opens no physical ports or speakers.

## Set up the desktop

Open **UI Settings** on the top bar or in **Apps**. Choose a WaterfallSim theme and lettering, then adjust the glass, window edges and tooltips. Classic themes add desktop effects. **Restore palette** returns the eight window controls to the selected theme while keeping your lettering, effects and hints.

Open **Desktop pictures** to choose one of 15 WaterfallSim scenes rendered at 3840 × 2160 or the live **SPECTRASCOPE**. Use **Show desktop** to see the picture without the windows and **Restore windows** to bring them back. The standalone file includes every picture. The hosted example fetches full-resolution pictures as you select them.

The page remembers these preferences in browser storage when available. They stay out of song files. Each embedded desk has its own session preferences. Its host can pass `pictures` as a map from labels to URLs or to `{ src, preview }` pairs. Read `desk.wallpaper.choices` and `desk.wallpaper.current`, or select a picture with `desk.wallpaper.show(name)`.

## First session

1. Open **Apps → MIDI Mixer**. Press **+** to create your first MIDI track. Press **Add device**, type `WF-33` and press Enter. It gets an audio track of its own, shown under **Audio To**.
2. **PX-24XXL** comes first in the chain of the track. Select step 1 and press **Add note**. Add a few more notes on other steps. **Rest** clears a step.
3. In the bar at the bottom, make sure **Loop** is on and press the water orb. Space pauses or resumes. S stops and rewinds. The bar stays on screen whichever windows are open. Drag the slider over the bars to move through the song. The volume there sets the overall level, the same one as **Main** in Audio Mixer. Drag a number up or down, or click it to type one. Double-click it to reset it. The key with the two sliders holds the tuning, the count-in and the sound of the metronome, and whatever a narrower window has no room for.
4. In **Song Files**, choose **Save song** to keep the arrangement. Use **Choose file** and **Load song** to open a saved song. **Swap back** exchanges the current and previous songs.
5. To keep the sound, choose **Export WAV** at the right end of the bar (behind the key with the two sliders in a narrow window) and press Enter. That saves the whole song from Main. See [Export](#export-the-song-or-its-tracks) for single tracks and loops. For a single pattern, use [Print audio](#print-a-pattern).

New songs start with zero MIDI and audio tracks. Use **+** in either mixer to add a track and **−** to remove the selected track and disconnect its routes. Main stays available. Removing a track leaves the other channel numbers unchanged. **Undo remove** brings back the last track you removed with its notes, devices and connections. Press it again for the one before. A track cannot come back once a new one takes its number or another song is loaded. External MIDI channels stay disarmed.

SDK hosts can read `project.tracks.midi` and `project.tracks.audio` and listen for `tracks` events. `project.addMidiTrack()` and `project.addAudioTrack()` return stable channel and bus IDs. Pass those IDs to `project.routeAudio(channel, bus)`, `project.removeMidiTrack(channel)` or `project.removeAudioTrack(bus)`. `project.undoRemoveTrack()` restores the last one, named in `project.removedTrack`. It returns false and leaves the song alone when the track no longer fits, with the reason in `project.undoProblem`. `controls.invoke` and `controls.set` can add the channel you name. A mapped key, stick or MIDI control only works tracks that exist. The limits are 16 MIDI and 16 audio tracks. Songs saved before track membership was recorded reopen with all 31 audio strips and keep them. Only adding another is refused.

`channelTitle(project, channel)` and `stripTitle(project, bus)` from `@waterfallmusic/sdk/channel-title` give the name each strip shows: the one the user typed, else what plays there, else MIDI 1 or Audio 1. Default names are never saved in a song. Click a name to change it. Clear it to return to the default.

Edit a strip label in either mixer to name a channel. Press Enter or leave the field to save the name. Escape cancels the edit. Clear the field to restore the channel number.

The shared Swing control ranges from 0 to 50 percent. Sixteenths alternate long and short. At eight steps per beat each half follows that same pulse. Triplets stay straight. Older songs can still load their PX-24 patterns. Legacy pattern swing never changes the transport.

## Move around the song

The position counts bars, beats and sixteenths. Drag one of its numbers, click it to type, or change it with the arrow keys. Space plays from the cursor and Shift+Space goes on from where playback last stopped.

The signature sets the length of the bar, up to 24 sixteenths. Its lower number is the beat that the position, the ruler and the metronome count. 3/4 and 6/8 are equally long and sound the same.

While **Loop** is on, two marks hang under the song slider. Drag one of them, or the line between them, to repeat a part of the song. The arrow keys move a mark by a sixteenth, with Shift by a beat, and Page Up and Page Down by a bar. Double-click a mark to repeat everything again. Changing the loop never interrupts a running song. Start behind the loop to hear the song out before it returns to the loop. The loop is for listening only. [Export](#export-the-song-or-its-tracks) has a start and a length of its own.

The metronome goes straight to the loudspeaker and is never in an export or a print. A count-in runs before Play when a track is armed. Press **Tap tempo**, the pointing hand, once for each beat. The tempo changes when the taps are even.

In the SDK these are `transport.cue(step)`, `transport.playOn()`, `sequence.setSignature(beats, unit)`, `transport.setLoopRange({ start, length })`, `transport.metronome.set(settings)` and `transport.tap()`. Places and lengths are whole sixteenths, counted from 0.

## PX-24XXL

Each MIDI channel has 17 note patterns, numbered 00–16. Songs start on 01. Leave 00 blank for a quick rest or write notes into it. The song length sets the number of steps per bar, from 1 to 24. Shortening the bar preserves the hidden steps.

- **Follow** keeps the editor on the active pattern. Select a slot to switch patterns. The mint key marks the active slot. Underlines mark stored edits. Changing slots leaves the transport alone.
- **Prepare a variation**. Select a destination and press Copy. The editor moves to the copy and turns Follow off. You can now edit the amber pattern while the mint pattern keeps playing. Press Launch to switch this channel at the current transport position. Turn Follow back on to see the running pattern again. Overwrite replaces the destination.
- **Shape the steps**. Draw velocities or type exact MIDI values into Vel. Bar 3 with Shift 1 plays on bars 2, 5, 8 and so on. Shift 0 starts on the first bar. The combined cycle of all sounding step periods can span 16 bars. Periods of 2 and 3 make a six-bar loop. Incompatible edits are rejected before launch.
- **Tune and time**. Pitch adds semitones to the pattern’s Base note. Transpose applies afterwards. Time multiplies the base duration in milliseconds. A base duration of zero uses Gate % of the swung step instead. N.Dly adds up to 499 ms per note to the channel’s 0–127 ms Delay. Delayed attacks that cross the end play on the next pass. Click a row heading to reset its visible cells. The triangle buttons rotate all note rows together.
- **Save**. Song Files keeps the running slot, the other edited patterns and channel delay. A song from PX-24M opens on 01. The two parameter lanes, routing, generator, transpose and velocity scale stay with the channel across slot changes. Lanes toggles automation. Reset and Sync affect those lanes only. An unlayered generator replaces the MIDI notes. External MIDI still requires a separately armed output.

In the SDK, `sequence.selectChannel(n)` changes editor focus without editing the song. `sequence.selectedChannel` reads that selection. Existing v1 songs and scripts keep their stored source assignments and the `track` field. If a legacy source was routed elsewhere, the editor uses a source assigned to the selected channel or shows that none is assigned. The Music SDK exposes `sequence.notePattern(track, slot)`, `setNotePattern`, `copyPattern`, `rotatePattern` and `launch`. Pass an optional fourth slot argument to `setStep` to edit another pattern. Inactive edits emit `pattern-edit` without changing the scheduled performance. Use `barTime(seconds)` for one bar and `patternTime(seconds)` for the entire cycle. `Px24M` remains an alias of `Px24XXL`.

### Reference

This is an independent implementation based on the multitrack [Monolake PX18 v7 Max archive at Cycling ’74](https://cycling74.com/tools/henke-px18). [Robert Henke credits Gerhard Behles as co-author](https://www.roberthenke.com/interviews/px-18.html). The 29 October 2001 patch `PX18_1029_1231`, its `THE_ENGINE` subpatch and `PX18v.7_manual` document 12 tracks, 16 steps, independent running and visible patterns, bar offsets and note timing. The archive and its externals are separate from the Music build. PX-24XXL uses the WaterfallMusic transport and shared swing. The original Timeline, Groove, Scramble, MIDI clock output and recording features are outside this implementation.

## Piano Roll

Open **Piano Roll** from the desktop or with the piano key in a track's device chain. It follows the selected track and shows what that track plays: its pattern, its generator, or the notes that arrive from another track. The first edit turns those into notes of its own, which then play in place of the pattern, generator and input. **×** beside **Piano Roll** in the device chain gives the track back to them.

- Drag on an empty place to draw. A click draws a note as long as the last one.
- Drag a note to move it and drag its ends to change its length. Drag its stem below for velocity.
- Right-click deletes, and so do Delete and a double-tap. Shift and drag selects several.
- The wheel scrolls, Ctrl and the wheel zooms, and Alt and the wheel changes the height of the rows. Two fingers do the same on a touch screen. The grid gets finer as you zoom in. Hold Alt while dragging to leave it.
- Drag the marker in the ruler to make the roll longer or shorter, up to 16 bars. A note drawn past the end makes it longer.
- **Key** keeps new and moved notes in a scale and lets the arrow keys climb by its notes. It leaves the notes that are there alone and is saved with the song. **Chord** draws whole chords, built from the key when one is on.

Swing, transpose, velocity and every device still apply to these notes. A track holds up to 8,192 of them.

## Export the song or its tracks

**Export WAV** in the bottom toolbar opens the Export window with the keyboard on **Export**.

- **Track** is Main, one audio track, or **All individual tracks**. Tracks are saved after their faders, all at the same length. More than one file arrives as `waterfallmusic-tracks.zip`. Tracks with nothing routed to them and silent ones are left out.
- **Start bar** and **Length in bars** cover the whole song at first. A start in the middle sounds as if you pressed Play there. A longer length keeps the song going round, and generators that change with every loop keep changing. A file lasts up to ten minutes.
- **Render as loop** adds the sound after the last bar, such as a reverb, to the start. The length stays the same and the file repeats without a gap. A sound that never dies away is faded, and the window says so.
- **Normalize** raises the highest peak of each file to full scale.
- **Include returns and main effects** plays each track alone through them. Main always includes them.

If a file clips, lower **Volume** or turn on **Normalize**. 32 bit float files never clip. You can edit the song while it renders without changing the file. The choices stay in this browser. The start and length follow the song each time.

## Send PX-24XXL to hardware

Open **Apps → MIDI Mixer → MIDI OUT**. Choose **Connect MIDI output**, pick a dedicated port, then arm just the numbered channels you want. Press Play. The audio mixer and its WAV export continue to use the local instruments. A hardware return needs its own audio recording.

Each armed channel receives Program Change, CC 7 (volume), CC 10 (pan), CC 11 (expression) and the same post-effects notes as MIDI Monitor. Mute and solo work before the send. A fader edit keeps held notes playing. Seeking into a chord restores the held notes. Pause and Stop release them. Disconnecting forgets channel grants. The MIDI mixer can be closed without silencing playback.

The browser never requests SysEx. Output selection and channel grants stay on this desk. A song file cannot select or arm a port. Loading a song into an already armed desk keeps its current routing. Use Disconnect output to revoke it. WebMCP and WaterfallScript can read `get_status().midiOutput` and edit the musical data, but cannot grant a port. A client with transport access can play an already armed desk.

A Web MIDI port with queue cancellation uses timestamped sends. A port without cancellation uses local timers so Stop can discard pending notes. A busy or background tab can delay those messages. Use a dedicated output since clearing its queue can affect other senders sharing the same port.

```ts
// Call from a user gesture. Present the list and let the musician choose.
const out = desk.transport.midi;
await out.connect();
const choices = out.ports();

// After the user selects a port and enables a channel
await out.select(chosenId);
if (out.describe().connected) out.arm(10, true);
// To release the device
out.disconnect();
```

For a custom transport, create `MidiQueue(destination, sequence, clock, channels)` with a dedicated sender and a set of 1-based channels. The clock contains the absolute audio time of score zero (`origin`), the audible `start` and the exclusive `end` (Infinity while looping). Call `schedule(context.currentTime)` at least once per 120 ms, ideally every 16 ms. Call `stop()` before replacing the schedule or closing the port. With a `LoopClock` in `loop` the queue follows a loop range and its jumps.

## History and Explorer

Use the two arrows beside **Apps** to undo and redo. Ctrl or Cmd + Z goes back, Shift with the same keys goes forward, and Ctrl + Y also goes forward. A text field keeps its own shortcuts. One drag, held key or committed track name makes one step.

**Apps → History** opens `music-history`. Search by track or edit and click a row or a dot on the timeline. Edit anywhere on the timeline to start a branch. Click the old branch to return to it. A jump releases held notes and keeps playback and surviving device windows open. Opening a file still stops playback. Local Undo buttons make steps too.

History lasts for this desk session. The desk keeps differences between songs and shares internal audio takes. There is no step count limit. Near the 64 MiB budget the oldest runs of edits combine into larger steps. If only forks remain, older inactive tips can expire. Main volume, metronome, desktop and picker state and changes to the user preset library stay out of History.

**Apps → Explorer** opens `music-explorer`. Expand a track to see its devices in signal order. Select a row to edit it. Search by track, device or control name. Enter or a double click brings up the mixer track or device window. A shared effect appears once on the audio strip that owns it.

Hosts get the same tree through `desk.history`. Use `undo()`, `redo()` and `go(id)` to travel, `line.at` to read the current step and `children()` to list versions. Synchronous changes in one turn form one edit. Call `look()` between separate commands in a turn or use `begin()` and `end()` around a longer gesture.

## Sample the current pattern

Choose a channel with notes for WF-33, then select a Sampler pad and press **Sample WF-33**. This captures a stereo take without starting playback. Use **Preview** to listen, trim the waveform by dragging either end, or set precise start and end frames. **Undo** restores the previous take and its settings. Pads last for the current session. **Stop** on the bottom toolbar also ends a pad audition.

In the SDK, call `project.sampler.audition(pad)` to listen or `project.sampler.preview(pad)` to get the buffer without opening an audio device.

**Song Files** accepts complete WaterfallMusic songs in JSON. Music rejects file drops and has no external audio, sample folder or preset bank import. WAV and MIDI export remain available. **Clips** and **Equalizer** belong to the separate Duet example.

## Shape notes with MIDI Effects

Select a channel in MIDI Mixer, press **Add device** and open **MIDI**. After transpose and velocity scaling, the note devices can filter a note range, bend the velocity response, adjust note length or shift timing in milliseconds. Bypass leaves the settings in place. Songs from older versions can have all of this in one **MIDI Effects** device. It stands at the start of the chain while a song uses it. MIDI Monitor, armed MIDI outputs, both note receivers, gate inputs and WAV export read that same event stream.

## Route a channel

Choose **MIDI To** on an empty strip to send its processed notes to a second channel. Several channels can play the same instrument. Adding an instrument changes the destination control to **Audio To**. Removing the last instrument restores the previous MIDI destination. Bypassing it keeps **Audio To** on the strip. The strip names the instrument. Click that name to show the devices of the track. MIDI effects and monitors do not convert notes to audio.

For example, send MIDI 01 to MIDI 02 and assign WF-33 to MIDI 02. Solo either strip to hear this route. An unrelated source stays silent when only MIDI 01 is soloed. A matching direct send and monitored Post FX feed deliver each note once. For a separate layer, use **MIDI From** on a third strip and choose the original channel or the PX track. A route that would make a loop stays in the menu with its path and cannot be chosen.

On a keyboard, Tab stops at the row of strips once. Left, Right, Home and End move between strips and Enter selects one. Down goes into a strip’s controls. Up and Escape come back out.

## Listen to a track or a channel

In MIDI Mixer, use **MIDI From** on the receiving strip. Choose a PX track or MIDI channel. It connects at once, after its effects. The drop-down below it switches between **Pre FX** and **Post FX**. Each source has a live level while the menu is open. PX tracks layered onto the channel are marked with × in the same list. Choose one again to remove it. A PX tap reads one track before or after its track effects. Both include transpose and velocity scaling. A channel tap reads all contributions to the channel before or after its MIDI devices. Source channel mute closes the channel’s Post FX tap. The source keeps its own output. New MIDI inputs default to Auto. Choose In to hear the incoming notes immediately.

For example, send PX 1 and PX 2 to CH 1, then add Pitch at +7 to CH 1. On MIDI 03 choose PX 02 and Post FX and set **Monitor In**. MIDI 03 now receives only PX 2, before the +7 shift. Choose CH 1 as the input to hear both tracks with the shift. Choose an instrument on MIDI 03. Its track effects and CH 3 effects process the copy. The first two tracks keep playing. A route that would send notes back to their source is refused even with monitoring off. The warning identifies the loop.

| Monitor  | When the selected input plays                                                                                          |
| -------- | ---------------------------------------------------------------------------------------------------------------------- |
| In       | Replaces the local pattern, even when unarmed. Piano Roll notes keep playing.                                          |
| Auto     | Replaces the local pattern only while armed and the whole pattern is idle. Rests inside an active pattern stay silent. |
| Off      | Plays the local pattern.                                                                                               |
| No Input | Clears the input and its arm. The local pattern stays available.                                                       |

**Arm** does not grant MIDI OUT access. **Undo** restores one MIDI routing edit, including a primary move or layer change, while retaining later mute or level edits.

### Inspect and export notes

To export a phrase, open **MIDI Monitor**, select a single track or channel and tap, then choose **Export MIDI**. The format 0 file contains notes and tempo at 480 PPQ. It leaves out setup messages, controller curves and per-note expression.

## Route and print audio

**Audio To** on a MIDI channel selects the strip that receives its instrument audio. Choose **No Output** to disconnect the whole channel while keeping its notes and instruments.

In **Audio Mixer**, each numbered strip has **Audio From**, **Monitor** and **Audio To**. The status above the input shows what feeds the strip. Direct outputs from instruments and other strips are independent of the monitor controls. Change the source’s **Audio To** to move it. Use × in the receiving strip’s signal chain to disconnect an input or return a grouped strip to Main.

For a parallel copy, choose a strip in **Audio From**, select a tap and set **Monitor** to **In**. The source keeps its original destination. Two dry paths to Main will sum, so try a fully wet insert on the receiving strip. **Off** disables monitoring. Clear the tap with **No Input**. When a direct signal is still arriving, the empty tap reads **No tap** and the strip keeps showing its source.

Use **Undo input** for the last input move. **Undo strip routing** covers the last group, listen or return mode edit. Feedback paths are disabled. Reset strip restores the mix and keeps the route. **Undo change** brings the strip back, even after later edits. New numbered strips start with both sends off.

Set **Audio To** on the source audio strip to Main, another strip or Sends Only. Routing two strips into a third sums their post-mixer signals before that strip's inserts. The original direct paths to Main close. Mute or lower the group to hear the effect. Solo the group to include its upstream strips. Solo one feeder to keep its path through the group. Each receiving strip also retains its other inputs. Use an empty strip for a dedicated submix.

A new song has returns A and B. Use **+** and **−** beside **Returns** to have up to four. Press **Returns** to hide or show them. Click a name to change it. Each track has one send for every return.

Press **Pre** or **Post** on a return to choose where all sends to it start. **Pre** uses the insert output before pan, mute and level. **Post** follows all three. **Post Pan** appears on A and B in older songs. It follows pan and mute, but not the level.

**Audio To** on a return chooses Main, a track or **Sends Only**. A route that would feed back is disabled, and so is the send of a track that a return plays into. Returns can also send to each other and to themselves. These sends are off until you press the dial. A limiter keeps what comes back below −6 dBFS, and each lap takes at least 2.7 ms. Remove an enabled send with × in the signal chain of the return.

Solo on a return silences the direct sound of every track and keeps their sends. Solo on a track leaves the returns audible. A return with no active effect stays silent to avoid adding a dry copy. Enable Echo, Reverb or an insert that changes the signal before auditioning a send. **Sends Only** removes the direct path but leaves the send levels and tap points intact.

If A plays through a track that sends to B, you can solo both returns. B still hears the track's own sound through a separate copy of its inserts. The track's meters and direct output follow A. When both signals share the strip normally, its sends take the same processed sum as its meters.

A return has already waited for the mix. A flat strip adds no delay to it. Lookahead on a receiving strip adds only that device's latency to the return. Sending the sum through another return adds that return's wait in series.

### Print a pattern

Expand **Print audio** in **Audio Mixer**. Set **Audio From** to **Main** for the mastered mix including returns. For a single strip, **Pre FX** reads the input, **Post FX** includes inserts before pan and **Post Mixer** includes pan, Dry and mute. A strip print leaves out separate return outputs.

Press **Export pattern WAV**. This renders the selected source as stereo 48 kHz, 16-bit PCM. One pattern is printed and longer tails are trimmed.

A host that passes its own clip deck to `<music-audio-print>` also gets clip outputs and two print tracks. WaterfallMusic does not.

### What a song keeps

Version 3 songs preserve patterns, piano roll notes and their key, channel names, instrument assignments, device chains, generators, Constellation slots, routes, monitoring taps, send modes, tuning and loop settings. Sampler audio, controller bindings and hardware permissions stay local.

Version 4 saves the order, track and permanent number of each placed Constellation pattern instrument or modulator without a MIDI input. Its patch, power, level and connections stay in `constellation`. Earlier builds that read up to version 3 cannot open version 4.

LFO Studio, Sens0R and Octopus keep their routes in `settings`. Songs from 1.28 play those routes immediately. Version 4 keeps the original `devices` records for these apps, including `off` when their power is off. The track number in an app record has no effect on playback. Removing a track leaves the apps and their routes alone. With no records left, the song saves as version 3.

Loading a version 1 or 2 song retains its original source connections. Keep the original if you still use an earlier build. Even a version 3 song saved here has a `soundVersion` field that WaterfallMusic 1.28 cannot read.

WaterfallMusic drops PUREMOODS and BEAT DEVIL settings and their controller mappings. Both effects remain in WaterfallSim.

## Write a part in Millrace

Select a channel in MIDI Mixer, press **Add device** and choose Millrace. It takes its place at the start of the chain, and the button in its titlebar opens it in its own window. Millrace follows the song position.

Choose Chords for triads, or Bass, Melody or Arpeggio for a single line. The chord guide stays silent for single lines. Choose Phrase only to use the part, or Phrase + steps to keep the pattern underneath it. Take Millrace off the track with × to return to the original pattern. Export .mid saves just the phrase.

Choose a key, mode and octave. Close folds triads into a common register, Root uses root position and Open lifts the third an octave. Each chord covers a share of the host loop. Short loops use up to one chord per step. Alt switches to a second editable chord in that position. Main returns to the original.

- Tap a numbered step to force an attack or a rest. Auto steps clears these edits. Density adds attacks. Offbeat shifts them between eighth notes on the loop grid. Accent follows that grid and emphasizes the start of each chord. Gate ends each note by the next attack or chord boundary. The last dial controls strum, chord-tone preference or arpeggio direction.
- Hold the spans to protect through variations and dial edits. Vary regenerates the unlocked parts under the same chords. New end also changes the last chord and leaves the rest untouched. Release all restores the current dial settings across the loop. Resizing the host loop redistributes the spans.
- Store B copies take A. Edit A and press Go to B to compare. Go to A brings back your changes. Store replaces the other take. Undo reverses one edit on the current side, including a patch change or Reset. Consecutive adjustments to the same dial count as one edit. Exchanging takes clears Undo. Songs save both takes and the selected side.

## Choose a device

**Add device** in the chain of a track offers everything that can go on it: note devices and generators, instruments, effects and modulators. Search by name or by what you want, or walk the folders. The devices belong to Music and do not change WaterfallSim settings.

| Kind           | What it does                                                                                             |
| -------------- | -------------------------------------------------------------------------------------------------------- |
| **MIDI**       | Writes or changes notes. PX-24XXL, 32 generators such as **Millrace**, and tools such as **Transpose**.  |
| **Instrument** | Plays the track’s notes or its own pattern. Try **One Wave**, **WF-33** or **Falls Forever**.            |
| **Effect**     | Changes the sound on the audio strip that the track plays into. EQs, reverbs, delays, compressors, tape. |
| **Modulator**  | Moves the controls of other devices.                                                                     |

Every device opens in a window of its own with the button in its titlebar, and so does the whole chain. **Audio Mixer** shows the effects of a strip in the same chain. A device is open in one place at a time. **Apps** holds the mixers, song-wide modulation apps, tools and Constellation devices that play for the whole song.

An instrument with its own pattern starts with Play, even on a track with no notes. Its sound follows the track’s volume, pan, mute, solo and **Audio To**. The track can still send its notes elsewhere. Pick the same instrument on another track to move it there. A pattern in an older song keeps its original output until you put it on a track.

Three entries overlap. **Rain Radar**, **Jungle Gym** and **Note Water Motel** each have a track generator and a Constellation **Mini** with a built-in voice. Choose the generator to drive your own instrument or the Mini to hear its own sound. The 66 slots also include 14 Pluggo adaptations, among them **Falls Forever**, **Otter Space** and **Eddy Spaghetti**.

Try **Rill Tide** on a channel with a pattern. It replaces the steps. Press **Layer steps** to play both, or × to return to the steps. For a chord or bass part, try [Millrace](#write-a-part-in-millrace).

### Waterfall Avenue

Choose **Effects → Dynamics → Waterfall Avenue** on a track, return or Main. Avenue always runs last on its strip. Tracks routed to that strip share one console. Choose **Cobalt lacquer** in the titlebar to hear all four stages, or start flat and switch them on individually. The order menu moves Tone, Limiter and Filter inside the console.

Use **Link** to turn paired knobs together. Switch a stage to **M/S** for separate Mid and Side controls. **Undo** and **Redo** cover the console edits. Bypass keeps the patch. Song Files and WAV export use the same strip settings.

### DRUMWELT

Choose **Instruments → Drums → DRUMWELT** on a MIDI track. Pick one of fourteen kits in the titlebar. **DX Basement**, **DX Bazaar** and **DX Furnace** are the Yamaha DX200, **FM Parlor** the PSS-795 home keyboard and **FM Toybox** tuned hits from DX synths. The sixteen pads start on notes 36–51, from the bottom left. Lower and higher notes repeat them in banks of sixteen. Press a pad near the top for a harder strike. A press gives a dry preview. Play the track to hear its effects.

Set two pads to the same **Note** to layer them. Set them to the same **Choke** group to cut one off with the other, as the hats do. Drag the waveform edges to trim a hit. **Loop**, **Chop** and **Warp** work on the selected pad. The six Stretch styles use the same reader as One Wave. Save a User preset to keep the kit and all sixteen sets of edits together.

Every pad has its own recording, 224 in all, from [Legowelt’s sample packs](https://www.legowelt.org/samples/). Sixteen come from the [rack](devices/recordings.ts) and [the rest](devices/pad-recordings.ts) are made by `build/legowelt-pads.mjs`. They are 32 kHz mono, 16-bit, and packed without loss. Songs store settings only.

The Constellation instruments with a source or drum kit menu play the same kits, plus twelve held notes such as **FM piano**, **FM bell**, **Voice** and **DX200 bass**.

Break Deck has sixteen recorded drum breaks. Set **Reels** to **Breaks** or pick a preset. Chop Marina, Loop Tavern and the other instruments with a source menu list them too, with twelve repeating sequences such as **Magic JD** and **Rowing Beat**.

#### Recording credits

The rack’s sixteen takes and six sets of spectral frames come from 21 instrument and drum samples by [Legowelt](https://www.legowelt.org/samples/). The other 248 takes use Legowelt’s Drumnibus, Drum Wizardry, Electribe ER-1, Yamaha DX200, PSS-795, SY35 and DX, Quasimidi Sirius, Kawai K4, Korg Mono/Poly, E-mu Vintage Pro, Alpha Juno, Juno-106, Jupiter-8, JD-800, Matrix 1000 and Prophet 600 packs and **Legowelt and Elektrovolt’s Roland JV-2080** pack. [The take list](devices/pad-recordings.ts) gives the source names. The original WAV files stay outside the package.

[Cabinet measurements](guitar/CAPTURES.md) lists the five Jester Dyne Productions impulse responses, their sources and CC0 dedication.

### Connect two Constellation slots

1. Choose **Add device** on a track and select **Falls Forever**.
2. Add **Cascade Eight** and set **Output 1** to **Falls Forever · Rate**.
3. Press Play. In Cascade Eight, select **Unassigned** on the same output to remove the modulation.

A Constellation modulator can move knobs on other tracks. Muting its own track leaves those connections running. Bypass stops the modulation and keeps the connections. Moving **Headwater Hi-Fi**, **Sounding Line Bait Co.** or **Fossil Record Co.** leaves its input strip in place.

On panels with **Notes**, choose **Internal** or a MIDI channel from **CH 1** through **CH 16**. To play a compatible instrument from a strip, press **Add device** on its track in MIDI Mixer. The instrument follows the channel’s **Audio To** destination. A modulator listening to that channel can follow the notes without becoming its instrument.

### Song-wide modulation

Open **LFO Studio**, **Octopus** or **Sens0R** from **Apps**, even in a song with no tracks. LFO Studio and Octopus also have toolbar shortcuts. Each app can move controls across the song. The power button in its titlebar rests all its routes and keeps every connection and amount. Use the arrows to step through presets such as **Slow tide** and **Pulse** in LFO Studio or **Blend A and B** in Octopus. Open the preset menu to save your own. Presets you saved when these apps were devices appear under **User**.

## MIDI channel chains

Select a strip in MIDI Mixer. Press **Add device** and search for it, or walk the folders. MIDI devices write and change notes, instruments play them, and effects work on the sound above them. A generator that sends only MIDI needs an instrument on the same channel. A device that the track already has cannot be added again. One that plays once for the whole song says which track it is on and moves here.

The chain names what plays its notes and, while the song plays, why a track stays silent. **↗** opens a device or the whole chain in a window that stays on its track. Closing the window puts the device back in the chain. Drag the line beside the chain to set its width and the line above it to set its height. Devices stand one under the other, all at the same width. On a wide screen the first open device stands under the channel strips and the rest continue in a second column beside the whole mixer. **Modulation** on a device shows the A–D and sidechain keys of every control. Without it a face shows only the connected ones. Double-click a line for the usual size. This browser remembers it, not the song.

Try a blank channel with **Pulse Forge**. Press Play and move a divider to change the spacing of its hits. Choose **Audio To** to hear the pattern through another audio strip.

Transpose, Note range, Velocity, Note length and Timing run from top to bottom after the source tracks meet. Transposing a note before a range check can change whether it passes. Drag a device by its handle or use the move buttons. Bypass keeps its place. Removing it keeps its settings on that channel for the next insertion.

Mint shows incoming note velocity and amber shows velocity sent by the score after channel processing. Both use 0–127 and hold short peaks for about 155 ms. The input indicator also responds to enabled controller activity. Controller messages still follow their bindings. Opening the mixer never connects a port or enables MIDI through.

Audio To sends instrument audio through the chosen audio strip's inserts, fader, sends and mute. Each MIDI channel starts on the same numbered source strip. Multiple channels can share one strip. Output selection leaves note channel numbers and external MIDI sends alone. Song files save channel devices and audio destinations.

```ts
sequence.editChain(1, { add: "pitch" });
sequence.editChain(1, { set: { semitones: 7 } });
project.routeAudio(1, "Bells");
```

### Device programs and routing

The rack carries its own programs and sounds. Pad numbers always address the built-in bank. Pads 1–3 play the full sounds. Pads 4–16 play shorter or reversed versions. Changing the standalone sampler leaves these choices alone. Instrument playback and WAV export use the same bank.

In **Overtone Mill**, send notes from a PX-24XXL track and choose **Cedar Light**, **Felt Bass** or **Chapel Air**. Draw a ridge across the 24 levels. Pin a band to keep it steady while the three motion lanes shift the rest.

In Soundings, choose **Dry Circuit** for drums, **Glass Current** for struck tones or **Night Air** for sustained sounds. Start the transport. Each set supplies three voices without loading a file. Change a single lane with its source menu, or choose **Pads 1–3** to return to the rack sounds. Switching sources leaves the pattern and wash intact.

Select a channel and add an installed device from the rack. Choose a program to replace its settings, or Reset to restore its starting values. Programs belong to that channel. Some panels let you draw a sequence or store a memory directly. Open **Advanced values** to inspect their encoded numbers.

The channel score collects notes after track effects. MIDI processors see that score in rack order. Instruments receive the final score. Their audio joins any local receiver on the same channel. An audio processor acts on the sound accumulated above it. Put a sound source above an audio processor. While the pattern repeats, a ringing instrument carries the end of each pass into the next. The first pass after Play starts clean. A free-running sampler can follow the transport with no MIDI notes. Use Bypass or channel mute to silence it.

Timed controller changes repeat with the pattern. For an armed MIDI 1.0 output, slide uses CC 74, pressure uses channel pressure and pitch curves use a two-semitone bend range. Overlapping gestures share the channel. The last attack has priority until it ends. An external receiver must support those messages.

Devices that send controllers cannot choose CC 7, 10 or 11. Volume, pan and expression belong to the channel strip. A song that saved one of them in a device opens with that destination off.

#### Abyssal Engine

Add **Instruments → Abyssal Engine** on an empty channel and press Play. **Continuous** sustains a texture at the selected root. Select **Keys** to follow the last held note after channel processing. Releasing it brings back any earlier note that is still held. The effect tail can ring after the last release.

Choose one of eight recordings for each bank and for Tape. A and B each play four pitched strands. Scan moves their reading positions and Shape changes how long a grain lasts. **Bank blend** moves from addition to ring modulation. At full Ring, both banks need level to make sound. Tape has its own level, pitch, trim and direction.

Each of the 32 faders has a manual value and a separate 16-point curve. Select the name above a fader to edit its motion. Drag across the graph, move a point with the arrow keys or hold **REC** and drag vertically. Release to loop the gesture. The length is in sixteenths at 1×. **Motion rate** scales all the curves together. Moving a fader by hand pauses its loop and keeps the curve. **Loop** switches between manual and automated playback.

Try **Blue Descent** with one Drift A switch lit. Add Drift B to the same strand to combine their pitch offsets. Then route either motion to Tape or the chord resonators. The waterfall models the source spectrum relative to the played pitch, before the effects. Try **False Echo** for stereo repeats and **Hatch Pulse** for a rhythmic contour.

The rack renders one pass of the song and repeats it. A gesture longer than that pass restarts with the song. To hear the whole gesture, shorten its length or raise Motion rate. Programs and saved songs retain the curves, recording choices and routing.

## Map a PX-24XXL lane

Choose the strip in MIDI Mixer and open PX-24XXL. **Lanes** turns the lanes on.
To edit them while they are off, open **Modulation** in the titlebar.
This also shows inactive controls on effects, such as the individual bands
in AUDIOWARMER. Jumping to a control opens its bank and keeps the current sound.

Press Map A, then touch a compatible instrument dial.
Click the destination name to search instead. Mapping keeps the dial value and its existing
routes. Escape or a track change cancels an unfinished assignment.

Use A–D or SC beside the destination to edit its shared modulation. Check Layer to
apply those connections to the step values on this lane. Leave it clear to play
the original steps. Other tracks keep their own assignments and Layer switches.
If two tracks write the same dial, the higher enabled track wins.

Switching PAN•FORD, WF-33, WF-2080 or Leaky Pipe on leaves the mix intact.
If a part is silent, check its Mixer mute, fader, solo and returns.

## KEYBINDINGZ

WaterfallMusic accepts controller input and can play speaker cues. It leaves the vibration motors and adaptive triggers off, even when you recall a controller preset. The H channel and vibration sends live in WaterfallSim.

With the default keyboard bindings, K opens **KEYBINDINGZ**, M opens **Audio Mixer** and the 1 and 2 keys toggle mute on the corresponding MIDI channels once those tracks exist. The **Two hands** gamepad program controls pan and volume on those channels. **Crossfade** trades volume between them. Keyboard and controller transport bindings work with any window in front.

When you reopen an older Music profile, recognized bindings for retired Duet controls are removed. Other assignments on the same input survive. If none remain, a factory binding can take their place where available. Use **Test** to check a reassigned key or button.

Choose MIDI in the device list and click Connect MIDI. The keyboard, gamepads and already saved assignments work without granting MIDI access. Use a supported browser on a secure origin or localhost if the browser restricts local file access. A device appears in the left column with an inferred icon. Change the icon or disable that input in its panel. Icons and the mapping between browser port IDs and logical slots are saved locally. Reconnecting to the same port restores the same slot. A browser assigning a new ID requires a new binding.

Use Learn for a physical control or select a message from the numbered bank. Test previews the same response without invoking a command or moving the project. Choose Absolute for position, Hold for a temporary offset or Adjust for continuous travel. The same choices are available for gamepad controls. A signed destination chooses forward or reverse. Trigger threshold applies to buttons and velocity-sensitive notes. A command fires once until the input drops below the reset threshold.

```text
Web MIDI input → MidiInputs → normalized source and level ┐
Gamepad sample → slot calibration → source and level      ├→ Devices → Router → ControllerHost
Keyboard → source and level                               ┘       ↳ Learn / Test / saved routes

PX-24XXL or generator → track FX → channel chain ┬→ MIDI Monitor and armed MIDI outputs
                                                └→ instruments → Audio To → Audio Mixer
Audio Mixer → Print audio → one pattern as a WAV
Bottom toolbar → Export WAV → whole song, a span of bars or single tracks
```

The KEYBINDINGZ adapter requests input only, with SysEx disabled. It handles note velocities, note-offs, CC, program changes, polyphonic and channel pressure, both halves of the pitch wheel and Start, Continue and Stop. Transport commands use the first channel address for the slot. The input adapter ignores timing clock, active sensing and SysEx. No permission request runs at startup. Releasing an input on unplug drops its hold immediately and keeps the last absolute setting. Saving a gamepad program leaves MIDI bindings intact.

## Use from another application

### Upgrading from 1.28

- Open devices with `desk.launcher.open(name)`. Use `desk.launcher.apps` for the names available to scripts and mappings. `desk.desktop.apps` now lists only independent windows.
- For decoded rack samples, replace `pcm[i]` from `@waterfallmusic/sdk/devices/recordings` with `recording(i + 1).left` from `@waterfallmusic/sdk/devices/tape`. This gives normalized float samples at 32 kHz. The new `rackTakes` strings use a packed format.
- In `@waterfallmusic/sdk/constellation/legowelt`, use `heldNames` in place of `reelNames`. Use `held(i)` to find the corresponding source after the eight synthesized voices.
- `@waterfallmusic/sdk/take-editor` is gone with the panel it drew. Songs keep their takes and play them. `StepSequence` still reads, prints and clears them.
- See [What a song keeps](#what-a-song-keeps) before saving over a 1.28 file.

### Hosting a desk

Choose the smallest part your application needs.

- [Processors](PROCESSORS.md) shows how to import `@waterfallmusic/sdk/processors` without a DOM. Generate notes, process samples or validate a Constellation rack. To build a live graph with `createRack`, supply Web Audio nodes.
- [Elements](ELEMENTS.md) shows how to render `devicePanel` from `@waterfallmusic/sdk/elements` in a shadow root with `deviceStyles`. Keep the rack in your host and render again with the snapshot from the change callback. Your host supplies the clock and audio.
- Use `@waterfallmusic/sdk/host` for the desktop, mixer, transport and song editor. Mount it in a container with a defined size.

For a standalone Music bundle, alias `@waterfallsim/studio/ui/instrument-studios` to `@waterfallmusic/sdk/studio-editors`. Hosts that also open Studio windows should keep Studio's full registration.

```ts
import { mountWaterfallMusic } from "@waterfallmusic/sdk/host";

const desk = mountWaterfallMusic(container, { initialApp: "midi" });
desk.project.sequence.clock(128, 16);
const song = desk.documents.save();
// When the view is removed
desk.close();
```

Each desk owns its project, devices and transport. Read the Constellation snapshot from `desk.project.constellation` and apply a replacement with `desk.project.setConstellation(next)`. The page launcher opts into `page: true` to take the shared controller dispatcher. Embedded desks leave keyboard focus alone. Pass `save(blob, name)` to receive WAVs and track archives, `pictures` for wallpapers or a fresh `project` for a prepared session. Closing releases that project's resources.

Apps and devices share one set of names. `initialApp`, `desk.launcher.open(name)`, mapped keys such as `@open.wf33`, `music_set_app` and `desk.openInstrument({ app: "agate", field })` all take them. `midi`, `mixer`, `lfo`, `octopus`, `sensor` and the other apps open their own windows. A device such as `steps`, `wf33`, `agate` or `generate-millrace` opens where it plays: on the selected track, or on the only track that has it. For any other device the picker opens at it and the song stays as it is. `desk.launcher.close(name)` closes what the name opened. `desk.launcher.apps` lists every name. `desk.desktop.apps` holds just the apps that have a window of their own, so use the launcher for a device.

To show the inserts of a strip your own way, give Studio's `<sound-mixer>` a `stripRack` with `render(track)` and `reveal(track, effect, field)`. Without one it draws its own rack.

The Studio method `FallsAudio.playbackWindow(start, end)` schedules both speaker and stream output in device seconds after resume. Leave out the end to keep playing.

The launcher in `examples/mixer/waterfallmusic/main.ts` exposes `window.waterfallMusic` and its `mount` function for inspection and scripts. Use the Studio loader for Lit styles. `npm run sdk:hosted` produces `.cache/sdk/hosted/waterfallmusic.html`.

| Module                                                             | Public interface                                                                                                                       |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `@waterfallmusic/sdk/returns`                                      | Names, checks and saved form of up to four returns. `MusicProject` adds, removes, names, routes and feeds them                         |
| `@waterfallmusic/sdk/return-strips`                                | `returnStrips` and `returnControls` put the returns into `sound-mixer`. `sendsOf` lists the sends of a strip                           |
| `@waterfallsim/sdk/input`                                          | `midiSource`, `midiKinds`, `validSource`, `sourceLabel`, gamepad sampling and keyboard helpers                                         |
| `@waterfallsim/studio/controls/midi-input`                         | `midiSamples(port, bytes)`, `MidiInputs`, `midiIcon(name)`, `midiIcons`                                                                |
| `@waterfallsim/studio/controls/devices`                            | `new Devices(host)`, `describe()`, `editBindings(batch,revision)`, `program(port)`, `setProgram`, `test`, `midi`                       |
| `@waterfallsim/studio/controls/input-dispatcher`                   | `connectControllers(devices)` returns the disconnect function. It owns focus, polling and release.                                     |
| `@waterfallsim/studio/ui/controller-studio`                        | `controllerApp(devices)` installs KEYBINDINGZ. The simulator subclasses the same component to supply scene-specific paths.             |
| `@waterfallsim/studio/ui/controllers/midi-panel`                   | Reusable `midiPicture(kind)` and `midiPanel` templates                                                                                 |
| `@waterfallmusic/sdk/processors`                                   | `deviceBank`, `generate`, `freshSlot`, `readRack`, `routed`, `createRack` and standalone DSP factories                                 |
| `@waterfallmusic/sdk/elements`                                     | `devicePanel`, `deviceStyles` and `guitarFace` for custom Lit hosts                                                                    |
| `@waterfallmusic/sdk/host`                                         | `mountWaterfallMusic(container, options)`, scoped desktop and teardown                                                                 |
| `@waterfallmusic/sdk/gates`                                        | `gateEnvelope(channel,messages)`, `MidiGates` and Web Audio lookahead                                                                  |
| `@waterfallmusic/sdk/controllers`                                  | `createMusicControllers(mix, open, song?, project?, apps?, transportActive?)`, catalog, read, set, invoke and connect                  |
| `@waterfallmusic/sdk/sequence`                                     | `clock`, `setTrack`, `setStep`, `setChannel`, `messages`, `describe`, `change` events                                                  |
| `@waterfallmusic/sdk/midi-output`                                  | `MidiOutput`, `MidiQueue`, `MidiDestination` and `MidiClock`                                                                           |
| `@waterfallmusic/sdk/receiver`                                     | `receive`, `tuneA`, `tune`, `connect`, `route`, `describe`, `render(sidechain?)`                                                       |
| `@waterfallmusic/sdk/studio`                                       | `createWorkstation`, component exports, MIDI and project APIs                                                                          |
| `@waterfallmusic/sdk/project`                                      | `MusicProject`, `Px24XXL`, `setConstellation`, `tune`, `receive`, `frame`, `describe`                                                  |
| `@waterfallmusic/sdk/track-devices`                                | `catalog`, `addableDevices`, `trackDevices`, `stripDevices`, `songDevices`, `sourceDevice`, `addDevice`, `addStripDevice`, `studioApp` |
| `@waterfallmusic/sdk/detach`                                       | `constellationOn`, `detachConstellation` and `detachStudio` take a device off its track and return the way back                        |
| `@waterfallmusic/sdk/transport`                                    | `MusicTransport`, `renderSong(project, seconds, tap?, options?)`, `renderStrips`, `exportSong`                                         |
| `@waterfallmusic/sdk/export-window`                                | `exportAudio(project, choices, span, { signal, progress })`, the `<music-export>` element and `exportApp`                              |
| `@waterfallmusic/sdk/wave`, `/zip`                                 | `wave(buffer, lead, { bits, full })`, `peakLevel`, `download` and `zip(entries)` without compression                                   |
| `@waterfallmusic/sdk/appearance`                                   | `DesktopPictures` and `installAppearance` for the desktop host                                                                         |
| `@waterfallmusic/sdk/desktop`                                      | `DuetDesktop`, the window host shared by the two examples                                                                              |
| `@waterfallmusic/sdk/ui`                                           | Workstation windows, orb and channel controls                                                                                          |
| `@waterfallmusic/sdk/editors`, `/monitor`, `/midi-mixer`, `/panel` | Reusable Lit panels                                                                                                                    |
| `@waterfallmusic/sdk/orb-bar`, `/still-glass`, `/page-picture`     | The layout of the transport bar, its frosted glass and the one copy of the picture behind it                                           |
| `@waterfallmusic/sdk/water-orb`, `/soft-key`, `/pen-marks`         | `water-orb` and `soft-key`, buttons for any panel, and their hand-drawn icons                                                          |
| `@waterfallmusic/sdk/song-slider`, `/slide-digits`, `/drag-number` | A slider over bars and beats, a running number, and a number to drag or type                                                           |
| `@waterfallmusic/sdk/place-field`                                  | `place-field`, bars, beats and sixteenths to drag or type                                                                              |
| `@waterfallmusic/sdk/time-signature`, `/loop-clock`                | `impliedSignature`, `placeAt`, `readPlace`, `StepRange` and `LoopClock`, which says where a looping song is                            |
| `@waterfallmusic/sdk/loop-audio`                                   | `loopTakes`, `playTake` and `cutLoop`: which part of a recording sounds when only a part of the song repeats                           |
| `@waterfallmusic/sdk/metronome`, `/tap-tempo`                      | `Metronome`, its settings and ticks, and `TapTempo`. The transport has one of each                                                     |
| `@waterfallmusic/sdk/stream-fader`, `/twin-meter`, `/fast-draw`    | A fader with its meter in the groove, and one draw per frame for values that change all the time                                       |
| `@waterfallmusic/sdk/strip-focus`                                  | `StripFocus`, one Tab stop and arrow keys for the row of strips                                                                        |
| `@waterfallmusic/sdk/device-browser`, `/device-finder`             | Device picker with search, tags and folders, and its search on its own                                                                 |
| `@waterfallmusic/sdk/device-card`                                  | `music-device-card`: one device large, with its icons, face and presets                                                                |
| `@waterfallmusic/sdk/device-facts`, `/device-fact-icons`           | What each device and factory preset needs and gives, and an element that shows it as icons                                             |
| `@waterfallmusic/sdk/device-fit`                                   | `trackFit(project, channel)`: what would not work on a track now, and why                                                              |
| `@waterfallmusic/sdk/piano-roll`, `/roll-grid`                     | The Piano Roll window, and its grid as an element of its own: `notes` in, `roll-change` out                                            |
| `@waterfallmusic/sdk/roll-notes`, `/scales`                        | Note edits, keys and chords as plain functions                                                                                         |
| `@waterfallmusic/sdk/device-tags`                                  | Folder, tags, help and search words of each device. `catalog()` takes them from here                                                   |
| `@waterfallmusic/sdk/catalog-stage`                                | `catalogPreview(…)`: the face of a device that is not on a track yet, with any of its presets                                          |
| `@waterfallmusic/sdk/track-chain`, `/channel-strip`, `/note-meter` | `music-track-chain` for a MIDI track or an audio strip, the strip above it and the note meter between devices                          |
| `@waterfallmusic/sdk/track-device-view`, `/device-windows`         | `deviceView` and `previewDevice` draw any device, `DeviceWindows` opens them in windows of their own                                   |
| `@waterfallmusic/sdk/device-launcher`, `/device-removal`           | `DeviceLauncher` opens an app or a device by name, and `takeOff` removes a device with one Undo per project                            |
| `@waterfallmusic/sdk/pattern-slot`                                 | The pattern that an open PX-24XXL edits, which can be another than the one that plays                                                  |
| `@waterfallmusic/sdk/chain-place`, `/chain-signal`, `/chain-size`  | Where devices are and can go, what plays a track and why it is silent, and the lines that resize a chain                               |
| `@waterfallmusic/sdk/midi-effects`, `/midi-effects-panel`          | Per-track note transforms and their editor                                                                                             |
| `@waterfallmusic/sdk/programs`                                     | Factory and User presets for devices and modulation apps via `programSource`, `stepProgram` and `DevicePrograms`                       |
| `@waterfallmusic/sdk/sampler`                                      | `MidiSampler`, internal capture and pad editor                                                                                         |
| `@waterfallmusic/sdk/documents`                                    | MusicDocuments, MusicSong schema and Song Files                                                                                        |
| `@waterfallmusic/sdk/script`                                       | MusicScript, musicFunctions and WaterfallScript console                                                                                |
| `@waterfallmusic/sdk/automation`                                   | `musicCommands` and `musicAutomation` for an existing host                                                                             |

### Use WaterfallScript

Open WaterfallScript in Apps. Enter runs the prompt, Shift + Enter adds a line, and the arrow keys recall single-line commands. Each desk owns its interpreter and history. A submission stages score, channel, patch and routing edits, plus one transport command. A validation or evaluation failure discards the edits and the command.

```js
help();
find("wf33");
clock(120, 16, 25);
track(1, { channel: 2 });
receive("Wf33", 2);
channel(2, { volume: 96 });
step(1, 1);
```

External callers can use `desk.script.run(source)` or construct `new MusicScript(project, transport)`. The interpreter sees named operations and ordinary data. It has no DOM, file, network or device handles. Discover mixer settings with `find` and check each operation with `help("channel")`.

### Use WebMCP or the same API in an embedded host

The standalone launcher offers `music_*` tools. Every mounted desk exposes
`automation.list()`, `call(name, args, signal)`, `run(source)` and `reset()`.
Page mode owns the registration and tears it down at close. An embedded desk
does not take over the page. The host can register it with `automation.offer(signal)`.
Each remote WaterfallScript submission starts with fresh variables. The local
WaterfallScript window and `desk.automation.run` share a session.

```js
const api = window.waterfallMusic.automation;
const options = await api.call("music_find_dials", { search: "audioWf33X" });
const status = await api.call("music_get_status");
const track = await api.call("music_get_track", { track: 16 });
const edit = await api.call("music_run_script", {
	source: "track(16,{channel:14}); channel(14,{pan:64}); track(16)",
});
if (edit.error) throw Error(edit.error);
```

| Area           | Tools following `music_`                                                     |
| -------------- | ---------------------------------------------------------------------------- |
| Clock          | `get_status`, `set_clock`, `transport`, `cue`, `repeat`, `set_tuning`        |
| Score          | `get_track`, `set_track`, `set_step`, `set_lane`, `set_effects`              |
| Patterns       | `set_pattern`, `launch_pattern`                                              |
| MIDI and audio | `get_channels`, `set_channel`, `get_inputs`, `set_input`, `modulate`         |
| KEYBINDINGZ    | `find_dials`, `set_dial`, `find_commands`, `bindings`, `edit_bindings`       |
| Pads           | `sampler_bank`, `route_sampler`, `pad_source`, `edit_pad`, `sampler_history` |
| Desk           | `list_apps`, `set_app`, `script_reference`, `run_script`                     |

The two searches and `bindings` page through 24 results at a time. Read the
binding revision before sending a batch. Use unsigned command IDs and signed
dial IDs in routes. The same action works for `key:j`, `pad:b7` and
`midi:1:4:cc74`. The last example means logical device 1, channel 4, CC74.
Devices stay disconnected until the player connects them.

WaterfallScript also accepts the synchronous desk commands, e.g.
`route_sampler({channel:10,baseNote:36})`. Run one such edit on its own.
Use `track`, `step`, `effects`, `channel` and related score operations for
multi-edit transactions. Binding and sampler changes have separate
histories and cannot join a score transaction. Window and asynchronous
transport commands are WebMCP-only. Scripts can schedule playback with
`play()`, `pause()`, `seek(seconds)` or `stop()`.

### Discover a running desk

```js
const { controls, sequence, receiver } = window.waterfallMusic;
const catalog = controls.describe();
console.log(catalog.commands, catalog.dials, catalog.bindingSchema);
console.log(sequence.describe(), receiver.describe());
controls.invoke("@open.midi");
controls.set("@midi3.volume", 84);
sequence.setTrack(2, { channel: 3, transpose: 0, velocityScale: 100 });
receiver.receive(3);
console.log(sequence.messages());
```

Each name in `desk.launcher.apps` has an `@open.<id>` command. Use **Add device** for chain devices without a launcher name. Use `controls.describe()` to discover the available targets. `@studio` covers the audio mixer, instruments and modulation. MIDI channels use `@midi1` through `@midi16`.

Channels, ports, steps and tracks start at 1. Wire status bytes use zero-based channel bits. Program values are 0–127. WF-33 understands programs 0–3. Other programs retain the local patch. Rendering rounds attacks to the nearest 32-sample kernel block at 48 kHz and includes a 1.5 second release tail.

### Bind two kinds of hardware to the same dial

```js
const { devices } = window.waterfallMusic.controls;
const { revision } = devices.describe();
devices.editBindings(
	["midi:1:4:cc74", "pad:b7"].map((source) => ({
		action: "set",
		source,
		target: "+@midi3.volume",
		amount: 100,
		mode: "Absolute",
	})),
	revision,
);
```

An invalid member or stale revision rejects the whole batch. Read back the revision before another edit. Source IDs use `midi:<port>:<channel>:<message>`. Examples include `midi:1:4:note60`, `midi:3:2:poly36`, `midi:1:2:program0`, `midi:1:1:bend-` and `midi:2:1:pressure`. Hosts that already own a MIDI bridge can call `devices.midi.enqueue(port, bytes)`. The shared dispatcher drains that queue in the focused frame. A host that drives its own frames must call `devices.pollMidi()` before `devices.advanceHost(deltaSeconds)`, clear on blur and disconnect on teardown.

## Design references

The [Yamaha QY700 manual, Mixer, p. 170](https://data.yamaha.com/files/download/other_assets/0/327080/QY700E1.pdf#page=171) and [front panel photographs](https://caskmusic.ca/products/yamaha-qy700-sequencer-used) informed the single-screen channel overview, value readout and keys below the display. The [Yamaha AW4416 review](https://www.soundonsound.com/reviews/yamaha-aw4416) and [MPC60 photo archive](https://en.audiofanzine.com/sampling-sequencer/akai/mpc60/) informed the physical controls and part keys. The faceplate, device icons and launcher art are drawn inside this project.

The input adapter follows the [MIDI Association channel voice messages](https://midi.org/summary-of-midi-1-0-messages) and the [Web MIDI input and access model](https://developer.mozilla.org/en-US/docs/Web/API/Web_MIDI_API).

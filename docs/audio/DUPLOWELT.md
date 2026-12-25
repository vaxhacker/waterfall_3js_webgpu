# Duplowelt

Open **Apps → Rhythm → Duplowelt** and press **Play**. The four tracks join the scene clock on their own mixer strip. Opening a window or loading a file leaves audio off.

For a smaller offline player with just the three instruments, [build Night shift](NIGHT-SHIFT.md).

## Make a loop

1. Try **Night bus**, **Salt flats** or **Switchyard**. A pattern changes the steps, accents, sweep, wear and echo. It keeps your sounds, mutes and track edits.
2. Tap a letter to hear and select a track. **M** mutes it. Light the numbered keys to play sixteenths. An accent makes every hit in its column louder. Use the arrow keys to move between steps and Space to toggle one.
3. Select B, shorten **Gate** and rotate it one step to the right. Raise **Start** until only the end of the rattle remains. **Reverse** measures Start from the other end. Pitch changes both speed and duration.
4. Try **Wear** around 55% and sweep through the mids with **Echo** up. The clock slows inside the sampler, the resolution drops and the pitch wavers. The delay follows the scene tempo at a dotted eighth.
5. **Print bar → D** renders the grid and effects from the start of a bar into a fresh mono sound. Mute A, B and C, clear D, then put D on steps 1 and 11. Try pitching D down an octave and reversing it. **Undo print** brings the previous D sound back. The step grid and knob edits stay where you put them.

The print takes the tempo, swing and control positions at the moment you press it. It starts with an empty delay and ends at the bar line. It never records the microphone, other instruments, returns or mixer inserts. Set D to a single hit on step 1, Pitch and Start to zero, Gate to 6000 ms and Reverse off to play the whole bar through the effects again.

The four built-in sounds are made in the browser. **Step routing** opens modulation for all the rows, mutes and reverse switches. Track controls, patterns and mixer edits belong to the scene. The sample card is local.

## Play your own sounds

Expand **Sample card**. Choose one WAV beside a slot, or drop a set onto the card. **Load set** fills the first slots in filename order, so prefix the files with 01, 02 and so on. Unfilled slots keep their current sound. One unreadable WAV leaves the whole selection unchanged.

Use mono or stereo WAVs from 20 ms to 30 seconds, up to 16 MiB each. Each becomes a levelled mono sample. A and B keep their recorded speed. C and D follow the nearest octave of the scene root. Check **≈** pitch estimates by ear. When detection fails the field starts at 220 Hz. Type the original note’s frequency to correct it.

**Bypass** compares the kit with the built-in sounds. **Eject** clears the whole card, including the print and its undo. There is one card per instrument in this tab, shared by both decks and every window. Loading and printing stay in memory. Reloading the page clears them. Sharing the scene sends neither sample data nor filenames. An audio recording of your mix will include what you play.

## An optional kit

These isolated sounds are on [Legowelt’s sample page](https://www.legowelt.org/samples/). Choose them one at a time in the slots below. The [WF-2080](WF-2080.md) has two slots of its own.

| Track | Pack and filename | Try this |
| --- | --- | --- |
| A | Drumnibus · `BD_Ritmo.wav` | Keep the short, low kick at its original speed. |
| B | Drumnibus · `FX_Quarkulator2.wav` | Take just the opening spray with a 120–180 ms gate. |
| C | Kawai K4 · `Synth-PaperfoilBell2.wav` | Start near 262 Hz. Let the metallic attack ring over B. |
| D | JV-2080 · `atmos-HauntedSeaCucumber 4.wav` | Start near 315 Hz. Reverse it and move Start to find the swell. |

The JV-2080 pack credits Legowelt and Elektrovolt. The site offers [free use in productions and asks people to keep the samples free](https://legowelt.org/legowelt-quasimidi-sirius-sample-pack/). The recordings have no blanket CC0 grant. Keep them outside the repository. The AGPL code and these instructions work without them.

The workflow draws on [Legowelt’s studio tips](https://xlr8r.com/features/artist-tips-legowelt/) and his [sampler effects](https://legowelt.org/smackos-lemuria-vintage-sampler-simulator/). Duplowelt is an independent WaterfallSim instrument.

## Check playback

Run `node --test tests/duplowelt.test.mjs tests/wf2080.test.mjs` for the kernels and sample cards. The Chrome interface suite also loads synthetic WAVs through the file picker, compares output before and after bypass and drives the step keys, power and print controls.

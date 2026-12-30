# Three Legowelt kits

Ruby Dub pairs short Drumnibus hits with a tape kick and two long effects.
Miami Laser uses the Korg Electribe ER-1. Try the three rising toms on
A09–A11. FM Arcade pairs the Yamaha DX200 with a Drum Wizardry clap.
Its last two pads hold a scratch and a stab.

## Build your own copy

Use the original, unpacked WAVs from those four
[Legowelt packs](https://www.legowelt.org/samples/). Run this from the
repository root with Node 24 and FFmpeg built with libsoxr. Pick a new
output directory whose parent exists.

```sh
node tools/legowelt-kits/make.mjs "/path/to/unpacked/packs" "$HOME/Legowelt-MPC"
```

The builder walks subfolders, matches size and SHA-256 against the
[WaterfallMusic catalog](../../examples/mixer/waterfallmusic/legowelt.ts)
and reports missing roles before creating the directory. Renamed files
work. Re-encoded files have different hashes. Nothing is downloaded.
The output contains recordings, including inside the generated HTML.
Keep it private and outside version control.

## Play

- **MPC** — Copy each whole kit folder to a card or drive. In the MPC
  browser, load the kit's `.xpm` on a drum track and select Bank A.
  Leave the 16 WAVs beside the program. These are
  [legacy XML programs for MPC 3 import](https://github.com/inmusic-software/mpc-sdk/blob/main/features/formats/programs/docs/legacy-xml-programs.md).
  Save under a fresh name after import to retain the original program.
  The XML and sample references have been checked locally. Hardware
  playback still needs verification.
- **Browser** — Open the generated `index.html` offline. Select a kit and
  tap a pad or press its key. Escape and **Stop all** cut ringing tails.
  Selecting a kit also stops the previous one. The readout shows the most
  recent pad and its waveform.
- **SFZ** — Open the kit's `.sfz` and play MIDI notes 36–51.
- **WaterfallMusic** — Use [Link folder](../../examples/mixer/waterfallmusic/README.md#play-the-legowelt-banks)
  on the original packs, then choose a kit and **Load bank**. The sampler
  applies editable start and level settings to the originals.

The browser and hardware layouts start at the bottom left. Notes in this
table are for SFZ and WaterfallMusic. On the MPC use the pad numbers.

| Pads   | Keys    | Notes | Sounds                                             |
| ------ | ------- | ----- | -------------------------------------------------- |
| A13–16 | 1 2 3 4 | 48–51 | Second kick, second snare, two accents             |
| A09–12 | Q W E R | 44–47 | Toms and percussion                                |
| A05–08 | A S D F | 40–43 | Closed hat, open hat, auxiliary percussion, cymbal |
| A01–04 | Z X C V | 36–39 | Kick, snare, clap, rim or block                    |

A05 and A06 cut each other off. Play A06 then A05 to check. Each exported
WAV is 44.1 kHz, 16-bit PCM. The builder retains the channel count, trims
quiet edges, fades the boundaries and balances the loudest 115 ms by pad
role. Individual hits peak at or below −5.5 dBFS. Layered hits can sum
louder. Start with the volume down.

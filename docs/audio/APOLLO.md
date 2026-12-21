# APOLLO

Open **Apps → Soundscape → APOLLO** or **Recording → Source → APOLLO**. Raise Level with Master audio enabled. Try 40–60% behind an existing pad, piano or choir. The first call asks the crew for a camera close-up. Listen through the pause for the answer.

The field recorder and radio have independent levels on one Recording strip. Channel mute, solo, inserts and sends affect both. Turn the field recorder down separately to isolate the radio. Presets change only the receiver sound and mode. Opening a window, selecting a preset or tuning a reel never switches on Master audio.

## Listening

**Flight** plays 12 chronological excerpts from four Apollo 11 flight days. Each lasts 3–8 minutes, with all pauses, radio interference, talkback and keying tones inside that stretch. The recordings total 66 minutes 33 seconds before gaps. The source is NASA’s edited highlights, so a jump between mission events can already be present on a reel.

**Scan** follows 72 marked exchanges on the same reels. **Gap** adds a wait after each exchange in Scan, or after each reel in Flight. **Nudge** is off by default. It moves only the next automatic launch toward the nearest beat by at most 24 ms. Speech always plays at its recorded speed.

Choose a start reel and call. Click the amber overview to jump to the nearest mark. With the waveform focused, arrows step through calls, Home and End select the first and last, and Enter replays the current one. The green counter reads time in the original NASA file for the displayed day. RX follows the playing reel. The saved start fields stay put as it advances. Pausing holds the current place.

Low cut and High cut narrow the speaker bandwidth. Tones shapes a small band around the keying tones. Fade changes reception strength over time. Static adds receiver hiss and a trace of hum through the gaps. Set Static and Fade to zero to hear the original noise floor. The signal bar and live trace are taken before the Recording channel.

| Reel | Flight day | NASA file range | What to listen for |
| --- | --- | --- | --- |
| 01 | 2 | 05:03–11:00 | Television framing, circuit breakers and the DSKY display |
| 02 | 2 | 18:38–25:53 | Roll setup, a long flyby data readout and crew readback |
| 03 | 2 | 25:56–32:20 | Uplink, tracking angles and a laser sighting experiment |
| 04 | 3 | 00:01–05:26 | Tunnel transfer and orbit updates |
| 05 | 3 | 05:51–13:08 | Switch checks and secondary coolant loop instructions |
| 06 | 3 | 32:18–35:20 | Radio check, thruster clarification and a long wait |
| 07 | 5 | 00:01–03:56 | Undocking and altitude reports before landing |
| 08 | 7 | 04:08–09:32 | Questions about the suit loop and partial pressures |
| 09 | 7 | 20:57–24:52 | Rotation rates and flight reporting |
| 10 | 7 | 25:07–33:28 | Landing position, a beam of light and sample collection |
| 11 | 7 | 34:42–39:52 | Soup, computer entries and the sleep schedule |
| 12 | 7 | 41:34–46:02 | Antenna checks, flight bulletins and quiet during the coast |

## Source and mastering

Audio and transcripts come from [NASA’s Apollo 11 Audio Highlights](https://www.nasa.gov/history/apollo-11-audio-highlights/). Direct source links and excerpt credits appear in [Third-party notices](../../public/THIRD-PARTY-NOTICES.txt). See [NASA media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) before reusing identifiable voices commercially. No third-party music, broadcast feed, agency insignia or stock effects are included.

The edit list is in [apollo-tapes.json](../../src/sim/apollo-tapes.json). All times are seconds on the source file clock. To reproduce the audio and display envelopes, save the four original NASA MP3s under their original names outside the project, install FFmpeg with libmp3lame, and run `node build/apollo-tapes.mjs /path/to/originals`. Regular builds use the finished clips and need no audio tools.

The mastering pass decodes before seeking, reduces low hum, softens narrow tone bursts around 2.5 kHz, rides levels slowly against speech and rounds peaks. It applies short edge fades without removing time. Mono MP3 at 16 kHz and 40 kb/s takes 19,972,800 bytes for all reels. The script decodes each delivered file again to confirm sample counts and measure it in 40 ms windows. Across the 12 reels, the 95th percentile RMS lies between −20.1 and −19.7 dBFS. The largest decoded sample is −7.4 dBFS. A −36 dBFS threshold finds a 28-second quiet interval on reel 06. The threshold measures signal level and can classify noisy silences as active.

## Playback checks

- `node tests/apollo.test.mjs` checks legacy defaults, routing, presets, source credits, cue ordering, compressed size and timing bounds.
- `npm run play -- --test --background --interface` exercises Chrome at 245–920 px, including level edits, preset changes, keyboard and pointer seeking, mappings, hidden-window idling and offline embedded data.
- Real offline renders send the opening reel through the Recording strip at 32 kHz. The four-second full-level take peaked at 0.195 with RMS 0.0292. Level zero and Recording mute gave exact zeros. An eight-channel render verified the controls against one decoded source. Matching decks joined at 24 kHz within 0.000002 peak sample difference after settling. The scanner crossed from day 3 to day 5 after the requested quiet gap.

The hosted page requests a reel only once the voice is active. One shared shelf holds the last two decoded reels and reuses concurrent requests. It starts reading the next reel around six seconds before the handoff and retries failed reads after six seconds. The standalone HTML stores each recording in its own inert element. Its file size includes the whole archive, while decoding remains lazy.

# A listening map for four channels

Try the onset of a storm, then turn toward the same rain as it shifts in front of you. For a stranger take on water, compare real drops to bubbles patched on a modular synth.

The linked recordings carry [CC0](https://creativecommons.org/publicdomain/zero/1.0/). BigSoundBank offers a speaker check without an account. Sign in to Freesound for the other originals. For a single four-channel file, the web preview loses the rear pair. Keep the source page with each take so you can check the microphone order later.

## Inside Field recorder

The five outdoor takes use front left, front right, rear left and rear right in that order. [Credits, source pages and time ranges](../../packages/waterfall-core/public/THIRD-PARTY-NOTICES.txt) accompany both builds.

- **Two streams**, **Tay at dawn** and **Deer Grove** combine synchronized front and rear pairs from Freesound’s high-quality Vorbis previews. Save each pair as `night-front.ogg` and `night-back.ogg`, then use the prefixes `dawn` and `thunder` for the others. The Tay rear pair is reversed for the listener facing the river. This orientation is inferred from opposing left/right level changes in the birdsong.
- **Bronx falls** and **Sterling dusk** use the [Welikia recordings](https://repository.lsu.edu/landarch_data/1/), files `250915_001.WAV` and `250913_005.WAV`. The Zoom H3-VR stores W, Y, Z and X. Each horizontal corner uses W plus signed contributions from X (front) and Y (left). Z carries height and drops out.
- The same build reads the three stereo WAVs from the Internet Archive. Name them after their item identifiers, followed by `.wav`.

To regenerate the web files and previews, run `node build/nature-takes.mjs /path/to/sources`. Add a fresh second directory to also write five 48 kHz, 24-bit quad WAVs. The WAVs include the player’s 350 ms crossfade and loop at 23.65 seconds. In a multichannel player or DAW, route the four outputs to the matching speakers.

## Check the four speakers first

Download the WAV of [Test 4.0 by Joseph Sardin](https://bigsoundbank.com/test-4-0-quadriphony-s3120.html). Save it as `3120.wav`. Listen quietly. The French voice names front left, front right, rear left and rear right, then all four. In the 879,973-frame original tested here those calls occupy **file channels 1, 3, 2, 4**. The WAV has no speaker mask.

For that file, swap the middle channels and label the result. This only changes the order. A newer version may already be in speaker order.

```sh
ffmpeg -n -guess_layout_max 0 -i 3120.wav -af 'pan=quad|FL=c0|FR=c2|BL=c1|BR=c3' -c:a pcm_s24le speaker-check.wav
```

The four calls should now come from front left at 0 s, front right at 4 s, rear left at 8 s and rear right at 12 s. At 16 s they play together. The tested original has SHA-256 `e1f2bb84d1ae2deaad943f34d8a84dee486c02ca7e03cd050f754a814f2555f0`.

## Make three sounds offline

The [optional generator](../../build/quad-sounds.mjs) synthesizes the following effects from scratch. It uses Node alone. From the checkout, choose a fresh output folder outside the repository.

```sh
node build/quad-sounds.mjs ../waterfall-quad
```

| File | Listen for |
| --- | --- |
| `glass-rain.wav` | The larger drops circle the room twice. A fine spray follows on the other side. |
| `deep-vent.wav` | Air bursts swell into a low metallic rumble. Use speakers or headphones with good bass. |
| `relay-frost.wav` | A loose contact bounces faster as it comes to rest. A coil answers across the room. |

Each file is a 24-second loop at 48 kHz, 24-bit PCM, with the four speaker positions written into the WAV header. The sounds and echoes wrap across the loop boundary. The command leaves existing files alone. These generated sounds are separate from the CC0 recordings below.

## Four speakers in one WAV

BlueDelta gives the order on each of these pages as front left, front right, rear left, rear right. The recordings use a four-mic IRT cross. Start quietly, especially with the first two.

| Start with | Original | Listen for |
| --- | --- | --- |
| [A strike before the rain](https://freesound.org/people/BlueDelta/sounds/446753/) | 1:02 · 48 kHz · 24 bit | The uncompressed attack, followed by the space around it. Leave headroom. |
| [Low thunder and rain](https://freesound.org/people/BlueDelta/sounds/367222/) | 2:02 · 48 kHz · 24 bit | The author slowed this take to 70%. From 1:20 to 1:41 the rain moves to the front. Try a 30-second slice starting at 1:15. |
| [Nightingales, full night take](https://freesound.org/people/BlueDelta/sounds/446212/) | 30:29 · 44.1 kHz · 24 bit | Two villages answer each other with bells at the start. Around 12:46 a roe deer calls. Follow the changing echoes at 13:29 and 17:14. |
| [Two jets crossing overhead](https://freesound.org/people/BlueDelta/sounds/447632/) | 1:03 · 48 kHz · 24 bit | A routing check. The flight should pass from front left toward rear right. |

## Two synthesizer takes

Both are one-minute, four-channel, 96 kHz, 24-bit originals by cabled_mess. The pages give the channel count but leave speaker order unspecified. Check the file layout and confirm orientation before relying on a particular direction.

- [Synthetic watery bubbles](https://freesound.org/people/cabled_mess/sounds/756471/) uses an analog modular patch. Try a tight loop with a sparse natural bed. The original is FLAC. To unpack its four channels without mixing them, run `ffmpeg -i bubbles.flac -c:a pcm_s24le bubbles.wav`.
- [Transmission, layer 3](https://freesound.org/people/cabled_mess/sounds/757446/) is a Doepfer Eurorack signal recorded as WAV. Listen to the gaps between the little bursts before turning up the room.

## A river on one side, a hill on the other

For a longer outdoor take, inchadney recorded the River Tay and Drummond Hill on the same recorder in May 2012. Download both [front](https://freesound.org/people/inchadney/sounds/162879/) and [back](https://freesound.org/people/inchadney/sounds/162881/) files. Each is 36:46.159 at 48 kHz and 24 bits. Keep the same starting sample on both. With the originals named `front.wav` and `back.wav`, make a 30-second test with the same rear orientation as Tay at dawn.

```sh
ffmpeg -i front.wav -i back.wav -filter_complex \
  '[0:a][1:a]join=inputs=2:channel_layout=quad:map=0.0-FL|0.1-FR|1.1-BL|1.0-BR[out]' \
  -map '[out]' -t 30 -c:a pcm_s24le tay-quad.wav
ffprobe -v error -show_entries stream=codec_name,channels,channel_layout,sample_rate tay-quad.wav
```

Expect `pcm_s24le`, `48000`, `4` and `quad`. In FFmpeg, BL and BR mean rear left and rear right. A four-channel Ambisonic recording needs a speaker decoder first. Relabelling its channels cannot place its sounds at the four corners.

## For a stereo sampler

[Richard Devine’s Morphagene reel](https://freesound.org/people/makenoisemusic/sounds/411077/) was published by Make Noise under CC0. It is a stereo, 48 kHz, 32-bit WAV. Cut a short sound from the reel for a sampler. Keep the two channels together.

### Offline listening page

After `npm run build`, run `node build/nature-listening.mjs` with Chrome and FFmpeg installed. Open `.cache/nature-listening/Listen.html` for a stereo preview and eight scenes that work offline. When WF-33 has Brine, it accompanies each scene at 18%. Press its lit button to hear the recording alone.

To add four-speaker downloads, pass the WAV directory from `nature-takes.mjs` as the last argument to `nature-listening.mjs`. Keep the whole output folder together, including the credits.

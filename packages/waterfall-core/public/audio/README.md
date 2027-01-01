# The sample vault

*There’s a forest next to a reactor next to a church. The zoning meeting was incredible.*

[![Mixer with the Falls instrument open over Hidden Sanctuary](../../../../docs/postcards/mixer.webp)](../../../../docs/postcards/mixer.webp)

[Open Hidden Sanctuary](https://thewaterfall.co/#p=cwmo43) · [Mixer · full size](../../../../docs/postcards/mixer.webp)

The top level holds the base WAVs and two loops. The four collections below have individual catalogs. Use the notices to identify a recording before replacing it. The build reads catalog names for both editions.

[THIRD-PARTY-NOTICES.txt](../THIRD-PARTY-NOTICES.txt) · [Listening room](../../../../docs/audio/README.md) · [Audio code](../../src/audio/README.md) · [build.mjs](../../../../build.mjs)

## Pick a seat

| **Field Recorder** | **Microphones** |
| --- | --- |
| [![The Field Recorder and its recording controls over Multnomah Falls](../../../../docs/postcards/field.webp)](../../../../docs/postcards/field.webp) | [![The microphone desk in Field Recorder over Multnomah Falls](../../../../docs/postcards/mics.webp)](../../../../docs/postcards/mics.webp) |

**Next to the water.** Listen to Flowing water, then River falls. The former lives in [water.wav](water.wav) and also feeds Grains. River falls is the first entry in the [field catalog](../../src/sim/field-recordings.json). Switching the recorder leaves the grains on the original sample. Try the [four-channel experiment](../../../../docs/field-recorder/README.md#try-the-display) with Glass rain.

| **Aviary** | **APOLLO** |
| --- | --- |
| [![Aviary with a pair of parrots above the recording, answer and spread controls](../../../../docs/postcards/birds.webp)](../../../../docs/postcards/birds.webp) | [![APOLLO with a lunar globe, tape waveform and radio controls](../../../../docs/postcards/apollo.webp)](../../../../docs/postcards/apollo.webp) |

**Across the valley or above the Moon.** In [Aviary](aviary/README.md), the Great Kiskadee file contains multiple takes. The catalog tells the player where to find each one. In [APOLLO](apollo/README.md), a call has a start and end inside a longer radio reel. Cutting silence out of either file can put the next entrance in the wrong place.

| **SCRIPTURE** | **Grains** |
| --- | --- |
| [![SCRIPTURE shows the reading list, selected text and playback controls](../../../../docs/postcards/scripture.webp)](../../../../docs/postcards/scripture.webp) | [![Grains with its orange sample trace and grain controls](../../../../docs/postcards/grains.webp)](../../../../docs/postcards/grains.webp) |

**In the control room.** [SCRIPTURE](scripture/README.md) has its own fader. Try a spoken phrase against a bed of grains, then mute the grains. If a tail remains, check the returns. Professor Bellowsby has been known to conduct interviews from inside the reverb.

## What lives where

| The thing you hear | Look here first |
| --- | --- |
| A patch of the original river | [Field selection and loop limits](../../src/sim/field-design.ts) |
| A room around the river | [Woods](forest.wav) · [Hall](hall.wav) · [Church](church.wav) · [Reactor](reactor.wav) |
| A field or bird recording | [Field credits](field/README.md) · [Aviary catalog](../../src/sim/aviary-recordings.json) |
| A voice that starts mid-reel | [Apollo call sheet](../../src/sim/apollo-tapes.json) · [Scripture cut list](../../src/sim/scripture-cuts.json) |

The hosted player can fetch a recording when you choose it. For the standalone edition, the build embeds the individual files. Test a new take in both editions, especially after changing a filename, channel order or loop point.

**Explore** &nbsp; [apollo](apollo/README.md) · [aviary](aviary/README.md) · [field](field/README.md) · [scripture](scripture/README.md)

---

[↑ public](../README.md) · [Postcards](../../../../docs/postcards/README.md) · [WaterfallSim](../../../../README.md)

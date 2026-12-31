# WaterfallMusic · 72 rack devices on the bench

The before and after runs completed with zero harness errors. Each pass covered 493 programs, 1,972 event summaries and 921 audio measurements. Of these, 16 event summaries and 0 audio measurements changed. The rows compare recorded statistics. Identical statistics do not establish sample-for-sample equality.

**Setup** · Run `node tests/the-squirts/music.mjs --quick --out <folder>` on the paired instrument rehearsal, `cbf305a74` and `fb1a44ae1`. These builds isolate instrument behavior before the later user-interface and integration edits. This is the rack section of the 170-device review. The generator and Constellation tests are separate.

The event inputs use lengths of 1, 7, 16 and 24 steps. Where the rack provides an audio kernel, its signal tests use impulse, blips and silence at 48 kHz. Δ counts summaries with at least one changed field. Peak is the maximum measured magnitude across that device's programs. A dash means there is no signal measurement. Over counts frames above the harness threshold, summed across the test signals.

## A second signal test

An independent render comparison on the nine core topics exercised 182 programs across 22 changed rack devices with audio output. In this test 166 programs were sample-identical. The largest measured level difference was 0.9 dB on Shard Pad, where notes now follow a held key across the bar. All outputs were finite. The quick pass below uses different signals and compares summaries. It cannot detect every difference in a rendered performance.

The separate controller checks use a held CC16 while moving the Drive knob, a CC11 event before a bar boundary and two ringing bells with different wheel histories. The tests in the last commit include both timed and canceled moves.

## Where the measurements changed

- **Bay Light** · 12 of 20 events differ in automation, bend.
- **Ribbon Bend** · 4 of 20 events differ in automation, pressure.

## Full inventory

| Device | Programs | Events | Δ | Signals | Δ | Peak before | Peak after | Over before → after |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Abyssal Engine | 17 | 68 | 0 | 51 | 0 | 0.41126 | 0.41126 | 0 → 0 |
| Airbrush | 5 | 20 | 0 | 0 | 0 | — | — | 0 → 0 |
| Amp | 9 | 36 | 0 | 27 | 0 | 0.84702 | 0.84702 | 0 → 0 |
| Basin Map | 5 | 20 | 0 | 0 | 0 | — | — | 0 → 0 |
| Bay Light | 5 | 20 | 12 | 0 | 0 | — | — | 0 → 0 |
| Brackish | 5 | 20 | 0 | 15 | 0 | 0.52763 | 0.52763 | 0 → 0 |
| Break Deck | 21 | 84 | 0 | 63 | 0 | 0.76656 | 0.76656 | 0 → 0 |
| Buffer Bend | 7 | 28 | 0 | 21 | 0 | 0.70598 | 0.70598 | 0 → 0 |
| Cabinet | 12 | 48 | 0 | 36 | 0 | 0.43606 | 0.43606 | 0 → 0 |
| Canyon Choir | 5 | 20 | 0 | 0 | 0 | — | — | 0 → 0 |
| Cellarium | 6 | 24 | 0 | 18 | 0 | 0.64514 | 0.64514 | 0 → 0 |
| Chalkline | 5 | 20 | 0 | 15 | 0 | 0.52712 | 0.52712 | 0 → 0 |
| Cirrus Bay | 8 | 32 | 0 | 24 | 0 | 0.31537 | 0.31537 | 0 → 0 |
| Cleave | 5 | 20 | 0 | 0 | 0 | — | — | 0 → 0 |
| Cliff Shift | 5 | 20 | 0 | 0 | 0 | — | — | 0 → 0 |
| Conduit | 5 | 20 | 0 | 0 | 0 | — | — | 0 → 0 |
| Contour Bay | 5 | 20 | 0 | 0 | 0 | — | — | 0 → 0 |
| Crackle Bank | 9 | 36 | 0 | 27 | 0 | 0.41153 | 0.41153 | 0 → 0 |
| Cross Ferry | 5 | 20 | 0 | 15 | 0 | 1 | 1 | 0 → 0 |
| Dicefall | 5 | 20 | 0 | 0 | 0 | — | — | 0 → 0 |
| Drift Bank | 6 | 24 | 0 | 18 | 0 | 0.30598 | 0.30598 | 0 → 0 |
| Driftwood | 5 | 20 | 0 | 0 | 0 | — | — | 0 → 0 |
| DRUMWELT | 15 | 60 | 0 | 45 | 0 | 1 | 1 | 0 → 0 |
| Etch Box | 5 | 20 | 0 | 15 | 0 | 0.55579 | 0.55579 | 0 → 0 |
| Finger Pier | 5 | 20 | 0 | 0 | 0 | — | — | 0 → 0 |
| Foam Curve | 7 | 28 | 0 | 0 | 0 | — | — | 0 → 0 |
| Frost Mill | 5 | 20 | 0 | 15 | 0 | 0.22886 | 0.22886 | 0 → 0 |
| Glassfin | 5 | 20 | 0 | 15 | 0 | 0.54778 | 0.54778 | 0 → 0 |
| Hammer Felt | 7 | 28 | 0 | 0 | 0 | — | — | 0 → 0 |
| Ink Reef | 5 | 20 | 0 | 15 | 0 | 0.59448 | 0.59448 | 0 → 0 |
| Ion Bath | 6 | 24 | 0 | 18 | 0 | 0.26179 | 0.26179 | 0 → 0 |
| Iris Drop | 5 | 20 | 0 | 0 | 0 | — | — | 0 → 0 |
| Jet Steps | 4 | 16 | 0 | 0 | 0 | — | — | 0 → 0 |
| Light Log | 5 | 20 | 0 | 0 | 0 | — | — | 0 → 0 |
| Millwheel | 5 | 20 | 0 | 0 | 0 | — | — | 0 → 0 |
| Moss Grid | 5 | 20 | 0 | 15 | 0 | 0.37528 | 0.37528 | 0 → 0 |
| Octa Slice | 9 | 36 | 0 | 27 | 0 | 0.37398 | 0.37398 | 0 → 0 |
| One Wave | 4 | 16 | 0 | 12 | 0 | 0.36105 | 0.36105 | 0 → 0 |
| Orbit Loom | 22 | 88 | 0 | 0 | 0 | — | — | 0 → 0 |
| Orbit Rain | 5 | 20 | 0 | 0 | 0 | — | — | 0 → 0 |
| Overtone Mill | 16 | 64 | 0 | 48 | 0 | 0.36381 | 0.36381 | 0 → 0 |
| Pedal | 5 | 20 | 0 | 15 | 0 | 0.76336 | 0.76336 | 0 → 0 |
| Phase Well | 10 | 40 | 0 | 30 | 0 | 0.75825 | 0.75825 | 0 → 0 |
| Pillar Chord | 5 | 20 | 0 | 0 | 0 | — | — | 0 → 0 |
| Plumb Line | 5 | 20 | 0 | 0 | 0 | — | — | 0 → 0 |
| Pulse Forge | 19 | 76 | 0 | 57 | 0 | 0.67082 | 0.67082 | 0 → 0 |
| Rain Weir | 6 | 24 | 0 | 18 | 0 | 0.48414 | 0.48414 | 0 → 0 |
| Reed Gate | 6 | 24 | 0 | 0 | 0 | — | — | 0 → 0 |
| Ribbon Bend | 5 | 20 | 4 | 0 | 0 | — | — | 0 → 0 |
| Rivet Roll | 5 | 20 | 0 | 15 | 0 | 0.57856 | 0.57856 | 0 → 0 |
| Rock Echo | 6 | 24 | 0 | 0 | 0 | — | — | 0 → 0 |
| Rucksack | 5 | 20 | 0 | 0 | 0 | — | — | 0 → 0 |
| Rush Cut | 7 | 28 | 0 | 21 | 0 | 0.47082 | 0.47082 | 0 → 0 |
| Sand Clock | 5 | 20 | 0 | 0 | 0 | — | — | 0 → 0 |
| Shard Pad | 8 | 32 | 0 | 24 | 0 | 0.32847 | 0.32847 | 0 → 0 |
| Sky Ladder | 5 | 20 | 0 | 0 | 0 | — | — | 0 → 0 |
| Slipgate | 5 | 20 | 0 | 15 | 0 | 0.60683 | 0.60683 | 0 → 0 |
| Sluice Beat | 5 | 20 | 0 | 15 | 0 | 0.51215 | 0.51215 | 0 → 0 |
| Soundings | 5 | 20 | 0 | 15 | 0 | 0.49476 | 0.49476 | 0 → 0 |
| Spectra Veil | 9 | 36 | 0 | 27 | 0 | 0.52237 | 0.52237 | 0 → 0 |
| Spring Box | 4 | 16 | 0 | 0 | 0 | — | — | 0 → 0 |
| Stairwell | 5 | 20 | 0 | 0 | 0 | — | — | 0 → 0 |
| Still Room | 6 | 24 | 0 | 18 | 0 | 0.38512 | 0.38512 | 0 → 0 |
| Stitch Pool | 5 | 20 | 0 | 0 | 0 | — | — | 0 → 0 |
| Stone Jar | 6 | 24 | 0 | 18 | 0 | 0.30274 | 0.30274 | 0 → 0 |
| Strata Forge | 5 | 20 | 0 | 15 | 0 | 0.11339 | 0.11339 | 0 → 0 |
| Talus | 6 | 24 | 0 | 18 | 0 | 0.33584 | 0.33584 | 0 → 0 |
| Tide Gate | 5 | 20 | 0 | 0 | 0 | — | — | 0 → 0 |
| Tide Glass | 5 | 20 | 0 | 0 | 0 | — | — | 0 → 0 |
| Turnstile | 6 | 24 | 0 | 18 | 0 | 0.75237 | 0.75237 | 0 → 0 |
| Vitreous | 9 | 36 | 0 | 27 | 0 | 0.45607 | 0.45607 | 0 → 0 |
| Windsock | 5 | 20 | 0 | 0 | 0 | — | — | 0 → 0 |

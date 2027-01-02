# WaterfallMusic 1.32 · W/UX visual review

The before captures show `d43c68c77`. The after captures show `c74fa461e`. This gallery keeps the pictures and measurements separate from the application source. Open a capture at its original resolution to judge single pixels.

[![About WaterfallMusic above the MIDI Mixer](after/overlap.png)](after/overlap.png)

## Measurements

| File | What it records |
| --- | --- |
| [Audit](data/audit.json) | Totals and failures for the measured title bands and buttons |
| [Controls](data/controls.csv) · [pixel grids](data/control-grids.json) | Dimensions, perimeter holes, center runs and individual control pixels for 83 states at ten display scales |
| [Lines](data/lines.csv) | One row per uninterrupted stripe on either side of the title. End coordinates are inclusive, so length equals end minus start plus one |
| [Desktop](data/desk.csv) · [720p](data/small.csv) · [2×](data/retina.csv) · [360 px](data/phone.csv) · [320 px](data/narrow.csv) | Navigation, dock, window and title positions and dimensions in CSS pixels. The empty desktop has no window columns |
| [Resize samples](data/bench.json) | Three runs each of the baseline (`before`) and candidate (`master`). The latter is the capture label for `c74fa461e` |

The Chromium runs used a blank song, muted output, software rendering and simulated display densities. The 1×, 1.25×, 1.5×, 1.75× and 2× plates use the original PNG pixels. Six supplemental JPEG views provide context only. The first pass on the Fold comparison is a development version with inset shadows.

The [separate design archive](studies/README.md) indexes 70 earlier Waterfall captures and 41 external reference images with their sources.

## Measured details

| Image | Pixels |
| --- | ---: |
| [comparison-24x.png](plates/comparison-24x.png) | 1512 × 912 |
| [controls-24x.png](plates/controls-24x.png) | 1512 × 1050 |
| [deck-7x.png](plates/deck-7x.png) | 1512 × 1090 |
| [displays-10x.png](plates/displays-10x.png) | 1512 × 1400 |
| [title-12x.png](plates/title-12x.png) | 1512 × 831 |

## Candidate

| Image | Pixels |
| --- | ---: |
| [contrast.jpg](after/contrast.jpg) | 1440 × 872 |
| [desk-about.png](after/desk-about.png) | 1440 × 900 |
| [desk-device.png](after/desk-device.png) | 1440 × 900 |
| [desk-history.png](after/desk-history.png) | 1440 × 900 |
| [desk-interface.jpg](after/desk-interface.jpg) | 1440 × 900 |
| [desk-midi.png](after/desk-midi.png) | 1440 × 900 |
| [desk-tape.jpg](after/desk-tape.jpg) | 1440 × 900 |
| [narrow-about.png](after/narrow-about.png) | 320 × 568 |
| [overlap.png](after/overlap.png) | 1440 × 900 |
| [phone-about.png](after/phone-about.png) | 360 × 800 |
| [phone-device.jpg](after/phone-device.jpg) | 360 × 800 |
| [phone-history.png](after/phone-history.png) | 360 × 800 |
| [phone-interface.jpg](after/phone-interface.jpg) | 360 × 800 |
| [phone-midi.png](after/phone-midi.png) | 360 × 800 |
| [platinum.jpg](after/platinum.jpg) | 1440 × 872 |
| [retina-about.png](after/retina-about.png) | 2274 × 1472 |
| [small-about.png](after/small-about.png) | 1280 × 720 |

## Baseline

| Image | Pixels |
| --- | ---: |
| [desk-desktop.png](before/desk-desktop.png) | 1440 × 900 |
| [desk-device.png](before/desk-device.png) | 1440 × 900 |
| [desk-interface.png](before/desk-interface.png) | 1440 × 900 |
| [desk-midi.png](before/desk-midi.png) | 1440 × 900 |
| [desk-tape.png](before/desk-tape.png) | 1440 × 900 |
| [phone-desktop.png](before/phone-desktop.png) | 360 × 800 |
| [phone-device.png](before/phone-device.png) | 360 × 800 |
| [phone-interface.png](before/phone-interface.png) | 360 × 800 |
| [phone-midi.png](before/phone-midi.png) | 360 × 800 |
| [phone-tape.png](before/phone-tape.png) | 360 × 800 |

## Crops at capture resolution

| Image | Pixels |
| --- | ---: |
| [default-100.png](details/default-100.png) | 540 × 27 |
| [default-125.png](details/default-125.png) | 676 × 33 |
| [default-150.png](details/default-150.png) | 810 × 41 |
| [default-175.png](details/default-175.png) | 944 × 48 |
| [default-200.png](details/default-200.png) | 1080 × 54 |
| [default-300.png](details/default-300.png) | 1620 × 81 |
| [desk-after-deck.png](details/desk-after-deck.png) | 1204 × 115 |
| [desk-before-deck.png](details/desk-before-deck.png) | 1204 × 115 |
| [desk-device-title.png](details/desk-device-title.png) | 760 × 27 |
| [desk-midi-title.png](details/desk-midi-title.png) | 1120 × 27 |
| [folded-100.png](details/folded-100.png) | 540 × 27 |
| [hover-100.png](details/hover-100.png) | 540 × 27 |
| [phone-after-deck.png](details/phone-after-deck.png) | 352 × 147 |
| [phone-before-deck.png](details/phone-before-deck.png) | 352 × 147 |
| [phone-device-title.png](details/phone-device-title.png) | 342 × 42 |
| [phone-midi-title.png](details/phone-midi-title.png) | 342 × 42 |
| [platinum-100.png](details/platinum-100.png) | 540 × 27 |
| [press-100.png](details/press-100.png) | 540 × 27 |
| [w343-100.png](details/w343-100.png) | 343 × 27 |
| [w539-100.png](details/w539-100.png) | 539 × 27 |
| [w621-100.png](details/w621-100.png) | 621 × 27 |
| [w828-100.png](details/w828-100.png) | 828 × 27 |

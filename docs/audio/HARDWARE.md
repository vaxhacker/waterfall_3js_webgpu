# Hardware voices in the existing effects

Start with a dry loop. In Bitcrusher load **SP-1200 · Dust** and back off Mix until the attack still cuts through. Add **1176 · Smack** in Glue and compare matched levels with the bypassed sound. Put **RE-201 · Dub throw** on an occasional hit. Close Input to hear just the repeats. For a wide bed, try **Wandering hall** with a little Wander before adding more decay.

## What changes

The selector changes processing while preserving the other dial positions. A named preset also recalls starting settings. The same algorithms run on individual strips and on Master. Tape has two additional wet-only return heads. Select **ME-201 · Space Echo** in SPACEDUB to expose its delay circuits. Delay presets select that engine. A return or an insert can still be bypassed by its owner.

These are independent implementations of selected behaviors. A reference identifies the listening target or a documented control. Measured hardware matching would require revision-specific inputs and outputs, level calibration, noise floors, transfer curves and checks against the physical units. All voicing coefficients here are design choices. Some sources below document a later revision or an existing emulation. No ROMs, firmware, factory impulse responses or proprietary preset data were used.

## Bitcrusher

The recorder, sample clock, quantizer and playback filter are separate. Use Fold to admit aliases at capture, Images to retain the staircase, and Interpolation when changing playback pitch. Pitch uses overlapping reads of a running stream. At zero semitones it bypasses both moving heads. For a resonant sweep put FUMAR0LE next in the chain. Bitcrusher's former bottom filter stays absent.

| Starting point | Processing |
| --- | --- |
| [Akai S950](https://www.firstpr.com.au/rwi/smem/akai-manuals-2006/S950Manual.pdf#page=8) | Rounded input, clock-dependent six-pole reconstruction and linear replay. The starting clock is 19.2 kHz, at 12 bits. |
| [Akai S1000](https://www.muzines.co.uk/articles/akai-s1000/2303) | A narrower input stage, 16-bit capture and cubic playback. |
| [Akai S3000XL](https://www.stanleyhallstudios.co.uk/manuals/docs/akai/akai_s3000xl_manual.pdf#page=287) | More transient energy through the input stage and a higher replay corner at the same clock. |
| [E-mu SP-1200](https://www.rossum-electro.com/products/sp-1200/) | A hard input limit, 12-bit capture around 26 kHz, held playback and four-pole filtering. No model of individual output socket variations. |
| [E-mu E6400](https://app.dvo7.com/manuals/e-mu-e6400/doc_6c2dc2931c743d228dbbb46e) | Soft compression and a resonant reconstruction pair. Use the separate morph filter below for vowels. |
| [Roland S-760](https://support.roland.com/hc/en-us/articles/201947519-S-760-Technical-Specifications) | A stateful emphasis stage before saturation and four-pole playback. |

## AUDIOWARMER

The input low cut, channel leakage and gated noise belong to each stereo insert. Crosstalk leaks between its two ears. It never reads another track. Existing EQ, gain, Q, pan and channel fader remain on the strip. The six voices model selected amplifier or EQ behaviors. The 550A is an EQ and the 1073 combines a preamp with EQ.

| Reference | Line stage before the shared color stage and ceiling |
| --- | --- |
| [Mackie CR-1604](https://www.manualslib.com/manual/4227565/Mackie-Cr-1604.html) | Compact summing amplifier with a narrow transition to hard rails. |
| [Soundcraft Ghost](https://www.soundcraft.com/en-US/products/ghost) | Soft limiting and a finite rate of change on sharp edges. |
| [Allen & Heath GS3](https://www.muzines.co.uk/articles/allen-and-heath-gs3/9395?theme=1) | Asymmetric bend with short feedback memory. |
| [Neve 1073](https://www.ams-neve.com/outboard/1073-range/1073-mic-preamp-equaliser/) | Low-frequency flux memory changes the asymmetric transfer as the input grows. |
| [SSL 4000 E](https://support.solidstatelogic.com/hc/en-gb/articles/14959276554525-SSL-4K-E-Channel-Strip-Plug-in-User-Guide) | Fast difference feedback lifts the transient before soft clipping. |
| [API 550A](https://apiaudio.com/product/550a-discrete-3-band-eq/) | A presence band narrows as the tone moves away from flat, followed by a discrete-style output bend. |

## Glue

The detector listens to linked stereo levels. Both ears share the gain change and own independent amplifier memory. Color zero isolates the gain computer. Clean preserves the earlier transfer. Attack and release dials provide the starting times for each voice's timing law. The 1176 voice constrains attack to the fast FET range. Keep the default Self source to hear its feedback detector. An external key remains independent of the compressed audio.

| Reference | Detector and recovery |
| --- | --- |
| [dbx 160A](https://dbxpro.com/en-US/products/160a/) | Mean-square detection, wider knee and faster attack with increasing overshoot. |
| [Alesis 3630](https://www.alesis.com/rscdn/980/documents/3630_manual.pdf#page=15) | Peak-biased detection, harder knee and a return shaped by the duration of the hit. |
| [Drawmer DL241](https://www.drawmer.com/products/pro-series/dl241.php) | A slower averaging path with peak catch. |
| [UREI 1176](https://help.uaudio.com/hc/en-us/articles/34530260482324-1176-Classic-FET-Compressor-Manual) | Feedback in the log-level domain, fast attack and an asymmetric line stage. |
| [SSL G Bus](https://support.download.solidstatelogic.com/500%20Modules/G-Series%20Bus%20Compressor%20500%20Module%20User%20Guide.pdf#page=5) | Stereo peak and power detector with a second, longer release memory. |
| [Empirical Labs Distressor](https://help.uaudio.com/hc/en-us/articles/18741515014676-Empirical-Labs-EL8-Distressor-Manual) | Ratio-dependent knee, level-dependent return and mixed even and odd nonlinear terms. |

## Reverb

The last six Room choices are live networks. A modulated read happens **inside** the feedback path. It changes the future tail after input stops. Each line gets a different delay and decay coefficient. The low and high bands lose different amounts of energy per circulation. Early taps and the energy entering the late field are separate. The existing Reverb handles pre-delay, Area blend, output filters and wet mix. Evolving IR is optional.

| Reference | Program and response |
| --- | --- |
| [Lexicon PCM 70](https://lexiconpro.com/en-US/products/pcm70) | Silk plate builds rapidly with dense diffusion and shorter low-frequency decay. |
| [Lexicon 480L](https://adn.harmanpro.com/product_documents/documents/1079_1340211980/480L_V4_ClassicCart_Rv0_Usr_original.pdf#page=10) | Wandering hall staggers injection and interpolates between successive random delay targets. Longer low-frequency decay supports the tail. |
| [Yamaha SPX90 family, II manual](https://data.yamaha.com/files/download/other_assets/1/317181/SPX90IIE.pdf#page=11) | Glass chamber uses a shorter field, rounded values and a restricted top end. |
| [Alesis QuadraVerb](https://quadraverb.nl/manuals/QuadraVerb_Ref_Man_v1.0.pdf#page=96) | Prism cloud combines a smaller bloom, slower wandering paths and darker feedback. |
| [Alesis Midiverb II, period coverage](https://www.worldradiohistory.com/Archive-All-Music/Music-Technology/Music-Technology-1987-10.pdf#page=5) | Dusk room uses the darkest bandwidth and the coarsest internal grid in the bank. |
| [Roland SRV-2000](https://www.synfo.nl/servicemanuals/Roland/ROLAND_SRV-2000_SERVICE_NOTES.pdf#page=1) | Steel room uses bright early reflections and stronger short diffusion. |

## SPACEDUB

The same multi-head transport owns tempo sync, feedback, crossfeed, input cut, ducking and the spring. Voices share recorded history during a change. One processing stage fades into its replacement. On long synced delays the chorus circuits deliberately extend beyond their reference hardware.

| Reference | What to listen for |
| --- | --- |
| [Roland RE-201, RE-202 design notes](https://www.boss.info/global/products/re-202/) | Emphasized attacks enter a saturating preamp, then the same ferric minor-loop model as Tape. Each repeat loses treble. |
| [Roland SDE-3000, SDE-3000D notes](https://www.boss.info/us/products/sde-3000d/) | The gain changes the bandwidth before range-dependent digital conversion. |
| [Korg SDD-3000](https://help.uaudio.com/hc/en-us/articles/33194525793684-Korg-SDD-3000-Digital-Delay-Manual) | An asymmetric preamp, DC rejection and range switching color the repeats. |
| [Eventide H3000 MicroPitch](https://www.eventideaudio.com/plug-ins/micropitch/) | Opposing pitch shifts from pairs of overlapping read heads. Detune sets cents, independent of head count. |
| [Roland Dimension D](https://cdn.roland.com/assets/media/pdf/SDD-320_OM.pdf#page=3) | Opposing stereo motion, moving charge loss and half the free-time setting. |
| [Boss CE-2, CE-2W notes](https://www.boss.info/GLOBAL/products/ce-2w/) | A common triangle clock, darker moving bandwidth and a quarter of the free-time setting. |

## Tape

The analog decks share the motor, record and replay EQ, magnetic coating and playback filters. Speed, stock, bias, saturation, bump, hiss, wow, flutter, warble, wear and trim remain editable. The recorder changes alignment, emphasis, gap response, magnetic operating point and transport stability. These five alignments share the physical model.

| Reference | Recorder |
| --- | --- |
| [Studer A800](https://help.uaudio.com/hc/en-us/articles/4419513099156-Studer-A800-Multichannel-Tape-Recorder-Manual) | Higher flux and residual magnetization with firm bass. |
| [Studer A80](https://tile.loc.gov/storage-services/master/mbrs/recording_preservation/manuals/Studer%20A80-RC%20Professional%20Tape%20Recorders.pdf#page=11) | Lower head resonance and gentler record emphasis. |
| [Ampex ATR-102](https://help.uaudio.com/hc/en-us/articles/32491139365140-Ampex-ATR-102-Mastering-Tape-Recorder-Manual) | Wider playback bandwidth, lower drive sensitivity and a steadier motor. |
| [Tascam 38](https://www.notice-facile.com/en/manual/3267892/teac%2B38-service-manual) | Narrow-track emphasis and earlier magnetic compression. |
| [Tascam 424, MkIII manual](https://cf.tascam.com/wp-content/uploads/downloads/products/old/318/porta_424mkiii_manual.pdf#page=9) | Cassette speed, independent Type II style encode and decode followers, and rounded playback peaks. |
| [Sony PCM-R500](https://www.taperssection.com/reference/pdf/Manual_SonyPCMR500%26700.pdf#page=32) | Separate word clocks at 48 and 44.1 kHz with 16-bit linear words, or 32 kHz with a segmented 12-bit approximation. Trim and mix still apply. Speed and magnetic settings have no effect. |

## FUMAR0LE

Both vents keep their routing, shapes and sweep controls. The display identifies its original reference curve. The instantaneous response of a driven feedback filter depends on the signal and previous state.

| Reference | Circuit |
| --- | --- |
| [Akai S950 schematic](https://s950fx.com/resources/Akai-S950-Schematics.pdf#page=22) | Three second-order sections give the steep low pass its six-pole slope. |
| [E-mu Z-Plane, Rossum Morpheus](https://www.rossum-electro.com/products/morpheus/) | A 14-pole path interpolates an original set of resonator positions and weights. |
| [Moog ladder analysis](https://www.dafx.de/paper-archive/2023/DAFx23_paper_14.pdf) | Four equal poles share a bounded feedback loop. |
| [TB-303 diode ladder analysis](https://timstinchcombe.co.uk/index.php?pge=diode2) | Unequal poles put a different phase and bass response inside the resonant loop. |
| [Korg MS-20 analysis](https://timstinchcombe.co.uk/index.php?pge=korg) | Nonlinear two-pole responses, with high pass into low pass in the preset. |
| [Sherman Filterbank](https://www.sherman.be/index.php/products/filterbank) | Overdrive and local audio-rate frequency modulation with DC rejection. |

## Implementation and verification

The settings catalog owns saved field names, ranges and menus. Banks append to the existing scene order. A model number of zero keeps the prior circuit. New side effects default off. Preserve that ordering when adding future models.

Reusable filter, delay, magnetic, compander and digital recording factories live in `src/audio`. The processors own state per stream. Each side needs independent filter or distortion history. A shared clock or detector is deliberate. A worklet has no access to page imports. Pass its factories explicitly and exercise the minified processor as well as the direct kernel.

Run `node --test tests/hardware.test.mjs` for a short check, including scene links, A/B memories, the DAT worklet and the preset responses. See [TheSquirts](../../tests/the-squirts/README.md) for the full offline test plan, raw interstage levels and blind comparisons.

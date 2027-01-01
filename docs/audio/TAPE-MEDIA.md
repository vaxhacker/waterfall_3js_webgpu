# Magnetic recording from wire to multitrack

A listener turns the wheel back one second. A musician slows a take to half speed. An operator asks a computer to find block 317. All three move a head relative to a medium. The first wants continuity, the second wants a change of pitch, and the third needs the original bytes intact.

Choose the job before copying the machine. **SCRUBZ** moves the speaker monitor. **Tape** prints a sound. An echo feeds a read head back into a write path. A multitrack recorder must remember *where* and *when* each track was armed. The wire, multitrack and computer-drive experiments below are proposals for WaterfallSim and WaterfallMusic.

| Question | Start here |
| --- | --- |
| Why does a hard rewind whistle? | [Monitor transport, A/B results and listening procedure](TAPE-TRANSPORT.md) |
| Why can the mono button undo a stereo recording? | [Speed, head wobble and a reproducible five-speed sweep](TAPE-PHYSICS.md) |
| What does a PDP-11 or VAX drive do between blocks? | [DECtape, nine-track and streaming cartridges](TAPE-DATA.md) |
| What actually runs in the product? | [Tape](TAPE.md), [Service](TAPE-SERVICE.md) and [the reusable deck](../../packages/waterfall-core/src/audio/README.md#reuse-the-tape-deck) |

## A history of problems worth solving

| Period | What changed | What the player gained |
| --- | --- | --- |
| 1898 | Valdemar Poulsen recorded magnetic variations along steel wire in the Telegraphone. [Computer History Museum](https://www.computerhistory.org/storageengine/poulsen-records-voice-on-magnetic-wire/) | Sound could be read electrically without following a groove. The medium still had to pass a pole at a repeatable speed. |
| Late 1920s to 1935 | Fritz Pfleumer worked with magnetic powder on a flexible carrier. AEG and BASF developed the Magnetophon system and showed it in Berlin in 1935. [AES history](https://aes.org/a-history-of-audio-engineering-and-magnetic-recording-before-1943/) and [Engel and Hammar](https://www.aes.org/wp-content/uploads/2025/03/Engel_Hammar-Magnetic_Tape_History.pdf#page=5) | A flat coated web presented a broad surface to the head. It could later carry parallel programs and be cut and spliced. |
| Around 1940 | German work on high-frequency AC bias brought a large improvement in linearity to practical tape recording. Carlson and Carpenter had discovered the principle in 1921. [AES chronology of AC bias](https://aes.org/community/aes-committees/historical-committee/development-of-coated-tape-and-the-magnetophon-in-germany-in-the-1920s-thru-1950s/) | A cleaner recording at ordinary levels and a new alignment tradeoff between distortion, sensitivity and treble. |
| 1947–48 | Jack Mullin demonstrated recorded radio production for Bing Crosby. Ampex delivered the first production 200A machines in April 1948. [Ampex recollections](https://www.ampex.com/wp-content/uploads/2020/07/History-of-the-Early-Days-of-Ampex.pdf#page=4) | A program could be assembled, timed and performed for more than one broadcast. The cut became a creative control. |
| 1951–52 | UNIVAC used metal tape. IBM's 726 used vacuum columns to buffer a moving loop. [Computer History Museum](https://www.computerhistory.org/storageengine/tape-unit-developed-for-data-storage/) | Start and stop in bursts without accelerating a heavy reel for every record. The [data branch](TAPE-DATA.md) pursued integrity and throughput. |
| Mid-1950s | Selective synchronization and the one-inch eight-track system associated with Les Paul made the record gap a monitoring reference. [AES on Les Paul and Ross Snyder](https://aes.org/community/aes-committees/historical-committee/the-les-paul-console/) and [Ampex on Sel-Sync](https://www.ampex.com/wp-content/uploads/2020/07/History-of-the-Early-Days-of-Ampex.pdf#page=9) | A musician could add a part against earlier parts in time and still keep each take separate. |
| 1963 | Philips introduced its compact cassette recorder. [Philips archive](https://www.philips.com/about/news-and-insights/media-library/first-philips-cassette-recorder-1963) | Loading became a one-handed action. Shell, guides and pressure pad became part of the playback system. |
| 1979 onward | TEAC's 144 combined a four-track cassette recorder and mixer. Later Portastudios offered direct recording, cue routing, pitch adjustment, bouncing and synchronization. [TASCAM chronology](https://www.tascam.eu/en/history) and [424 MkIII manual](https://cf.tascam.com/wp-content/uploads/downloads/products/old/318/porta_424mkiii_manual.pdf#page=8) | One person could write, overdub, commit a submix and finish a recording without leaving the instrument. |
| 1987 | Sony released a consumer digital audio tape deck and cassette in Japan. [Sony annual report](https://www.sony.com/en/SonyInfo/IR/library/ar/1988-E.pdf#page=11) | A compact tape could carry sampled audio. A later digital audio transfer has its own sample clock as well as the mechanical transport. |

The [AES Magnetophon abstract](https://aes.org/publications/elibrary-page/?id=11304) and the AES history above differ on the first public machine's suffix. The useful facts here are the demonstration date and the recording process. A model number on an illustration would need stronger provenance.

## Wire deserves its own transport

The steel **is** the carrier of remanent magnetization. The [Library of Congress format guide](https://www.loc.gov/programs/national-recording-preservation-plan/tools-and-resources/vintage-audio-formats-and-equiment-information/guide-to-vintage-audio-formats/) describes a stainless-steel example with about 7,200 ft at 24 inches per second. That works out to an hour. The [Webster-Chicago 81-1 catalog](https://inventory.mrtwv.org/d/1557/Webster-Chicago-81-1) describes 24 IPS as an average. Other machines and early telegraphones differ. The [Northeast Document Conservation Center](https://www.nedcc.org/fundamentals-of-av-preservation-textbook/chapter1-care-and-handling-of-audiovisual-collections/chapter-1-section-3) describes typical wire diameters of 0.004–0.006 inch. The Library's decimal for its particular item differs substantially. Measure an actual specimen before deriving a spool from it.

**Watch the head.** Some recorders move it vertically on purpose. A cam distributes wire over a drum so turns do not pile up at one end. On one documented design the take-up reel drives the wire. Its effective radius grows as wire accumulates. See the [period equipment survey](https://museumofmagneticsoundrecording.org/images/R2R/AESMagneticRecordingEquipment.pdf#page=6) and [Webster-Chicago 228 instructions](https://tile.loc.gov/storage-services/master/mbrs/recording_preservation/manuals/Webster-Chicago%20Model%20228.pdf#page=5). For animation, advance the cam with reel turns. A vertical excursion in a correctly tracking guide does not mean the pitch must wobble.

**Watch the field.** If magnetization lies across the wire, rotation can change its projection onto the pickup and even reverse polarity. A longitudinal pattern is much less sensitive to rotation about the wire axis. See [Tuthill's 1954 service text](https://www.cieri.net/Documenti/Documenti%20audio/How%20to%20Service%20Tape%20Recorders%20-%20C.A.%20Tuthill%20%281954%29.pdf#page=27) and the [1955 twist diagrams](https://www.worldradiohistory.com/BOOKSHELF-ARH/Technology/Hobbyist-Specials/Fawcett-Hi-Fi-Manual-1955.pdf#page=114). Random dropouts on every turn would misrepresent a well-aligned longitudinal recorder.

**Model a small machine.** Store mono flux against wire length. Equate the cylinder of packed wire to the volume of a round strand. With all lengths in the same units, `R² = r² + L d² / (4 W η)`. Here `r` is the empty hub radius, `L` wound length, `d` strand diameter, `W` winding width and `η` the fraction occupied by metal. Count layers discretely if the level wind is visible.

At fixed take-up RPM the speed is `2πR × RPM / 60`. Replaying the same pack at the same radius history largely cancels the recording speed trend. Rewinding onto a different hub can expose it. Test both before adding motor noise, weak contact or a snag. At 24 IPS a 10 kHz cycle occupies 60.96 µm. That relatively long wavelength says little on its own about bandwidth. Head geometry, contact, alloy, field orientation and electronics matter.

## What goes on the reel

The head faces magnetic particles dispersed in a binder. The binder carries additives, including lubricants. A base film bears the tension. A separate back coating can affect winding, static and friction. Each part has a different failure mode. See [IASA on components and stability](https://www.iasa-web.org/tc05/22111-components-magnetic-tapes-and-their-stability) and the [Canadian Conservation Institute on recorded media](https://www.canada.ca/en/conservation-institute/services/preventive-conservation/guidelines-collections/caring-audio-video-data-recording-media.html).

| Layer or stock | What it controls | Simulation choice |
| --- | --- | --- |
| Paper, cellulose acetate, PVC, polyester | Dimensional stability, stretch, handling and pack geometry. Acetate can shrink. Polyester can retain deformation. | Total thickness, elastic compliance, permanent time-map errors and edge curl. A change of backing alone should leave EQ alone. |
| Ferric oxide, usually gamma iron oxide in conventional formulations | Magnetic sensitivity, retentivity and noise depend on particle shape, orientation, packing and dispersion. | Measured input/output curves, coercive field, remanence, calibrated noise spectrum. |
| Chromium dioxide or cobalt-modified oxide | Different bias and equalization requirements. Several Type II stocks achieved similar compatibility with different pigments. | Store formulation separately from the cassette's IEC position and reproduce EQ. |
| [Type III ferrichrome](https://tile.loc.gov/storage-services/master/mbrs/recording_preservation/manuals/Technics%20Stereo%20Cassette%20Deck%20RS-TR575.pdf#page=20) and [Type IV metal particle cassette](https://tile.loc.gov/storage-services/master/mbrs/recording_preservation/manuals/Tascam%20TEAC%20122MKIII%20Master%20Cassette%20Deck.pdf#page=10) | The Fe-Cr position supported ferrichrome formulations. Metal particle tape uses particulate metal in a binder. It needs suitable recording and erase fields. | Separate erase margin, bias optimum and headroom. A metal cassette is mechanically different from recording onto a steel strand. |
| Binder, lubricant and surface | Contact, stick-slip, shedding and transient loss of short wavelengths. A worn or contaminated path can increase spacing. | Time-varying head lift, sparse repeatable dropouts and optionally a separate mechanical sound. |
| Back coating and pack | Slip between turns, winding quality and proximity to the next recorded layer. | Effective thickness, winding tension and long-term print-through. Keep these outside the instantaneous distortion curve. |

**Coercivity** is a field scale for driving a magnetized specimen back through zero on a specified loop. **Remanence** describes what survives when the applied field is removed. **Fluxivity** in nWb/m describes flux per track width at a recorded reference. A meter's 0 VU, the voltage feeding the record amplifier and a digital RMS value each require an explicit calibration.

A symptom alone rarely identifies the chemistry. [Library of Congress preservation research](https://wwws.loc.gov/preservation/scientists/projects/sticky_shed.html) links some deteriorated binders with sticky deposits on guides and heads. A squealing transport can also have different friction or lubrication problems. Visible transfer of material, slowed movement, a changing high end and a noise coming directly from the mechanism are different observations. Record them separately. Avoid repeated test passes on a suspect original.

### A controlled comparison of two stock sheets

The [SM911 technical sheet, p. 4](https://audiomarketing.net/RECTHEMASTERS/fiche_sm911_rtm_2022.pdf#page=4) specifies a polyester base of 30 µm, magnetic coat of 16 µm, total 50 µm and coercivity 25.5 kA/m. The [archived LPR35 specification, p. 4](https://www.fullcompass.com/common/files/10603-LPR35.pdf#page=4) lists 20, 11 and 35 µm respectively for its three thicknesses. [RTM describes LPR35 as a long-play relative of 911](https://us.recordingthemasters.com/products/lpr35). Identify the edition and stock before importing any figure. A [later LPR35 PDF](https://www.recordingthemasters.com/s/fiche_lpr35_rtm_2022.pdf#page=4) yielded inconsistent thickness in text extraction, so this comparison uses the explicitly identified legacy sheet. These are examples, not universal manufacturing tolerances.

A first estimate of length is `L = π(R² − r²) η / t`, with pack and hub radii `R` and `r`, effective fill `η` and **total** thickness `t`. Holding radii and fill constant, changing from 50 to 35 µm gives about 1.43 times as much running time. For replay loss use the **magnetic** thickness. An effective magnetic depth can differ from a caliper measurement. Waterfall's [aligned head](../../packages/waterfall-core/src/audio/tape-head.ts) divides out a nominal response with 11 µm effective depth. Replacing that constant with the 50 µm pack value would change an existing calibration for the wrong physical reason.

### Four levels worth writing on the box

1. Pick a reference flux and replay curve. The [SM911 test sheet](https://audiomarketing.net/RECTHEMASTERS/fiche_sm911_rtm_2022.pdf#page=3) uses 320 nWb/m, 7 µm record and 3 µm replay gaps. The [Waterfall reference](TAPE-SERVICE.md#measurement-basis) maps the nominal level to −18 dBFS RMS.
2. Record a low-level treble tone, sweep bias through its peak and continue to the specified overbias drop. Tone, speed and drop belong together. The [RTM alignment notes](https://www.recordingthemasters.com/faqs-1) and [bias study](https://aes.org/publications/elibrary/elibrary-page/?id=19765) explain why bias changes several aspects of the sound.
3. At 15 IPS, the sheet gives approximately +9 and +12.5 dB at its 1 kHz 1% and 3% limits. At 10 kHz its saturation output is +10.5 dB. At 7½ IPS the 10 kHz figure falls to +0.5 dB under that sheet's conditions. A bright transient can run out of room while a midband meter looks comfortable.
4. Document the noise measurement, bandwidth, weighting and reference. Compare bias noise on a newly recorded quiet section, electronic idle noise, erased material and modulation noise during a tone. One loop of white hiss cannot establish those measurements.

## Track layouts change the workflow

Full-track mono spends the head width on one program. Half-track stereo places a pair in one direction. A consumer stereo cassette uses two tracks in each direction. A four-track Portastudio spends both sides on one timeline. An eight-track cassette narrows the lanes further. Actual track width excludes edges and guards. Dividing nominal width by track count is only an upper bound. See the [CCI digitization guide](https://www.canada.ca/content/dam/cci-icc/documents/services/conservation-preservation-publications/technical-bulletins/tb_30-eng.pdf#page=8) and [AES on head-width mismatch and fringing](https://aes.org/publications/elibrary/elibrary-page/?id=3282).

```text
Across the tape        Schematic lane directions
Stereo cassette       A-L →    A-R →    ← B-R    ← B-L
Four-track project      1 →      2 →      3 →      4 →
Eight-track project     1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 →
```

Three things can ruin a transfer even when everything spins at the right speed. An over-wide reproducer may read a neighboring track. A different recorded width can change bass through fringing. A reversed lane may play intelligible sound backwards. Check each track alone, then a phase-coherent pair in mono. Measure crosstalk with one driven track and the others quiet. Keep frequency-dependent leakage separate from intentional mixer sends.

### A Portastudio session you could actually play

Use the [424 MkIII recorder and mixer](https://cf.tascam.com/wp-content/uploads/downloads/products/old/318/porta_424mkiii_manual.pdf#page=8) and [speed and tape selection](https://cf.tascam.com/wp-content/uploads/downloads/products/old/318/porta_424mkiii_manual.pdf#page=9). This example follows the 424's choices. The original 144 and later eight-track models need their own profiles.

1. **Load.** Choose Type II tape. At the normal 1⅞ IPS, one direction of a nominal C60 lasts about 30 minutes. At 3¾ IPS, the four-track project has about 15 minutes. Keep cassette orientation fixed.
2. **Arm.** Feed a dry pulse to track 1 and room sound to track 2. Direct routing can write all four tracks on this model. An input jack, mixer channel, group bus, tape track and monitor return are different things. Highlight armed tracks and show the route at the destination.
3. **Overdub.** Return tracks 1 and 2 to cue. Record a short transient on 3. Keep the cue mix out of the armed input. On a three-head machine, monitoring an earlier take from a replay gap 1.5 inches away at 15 IPS adds 100 ms. Sync monitoring at the record gap avoids that geometric delay. A combined record/play head needs per-track switching.
4. **Punch.** Roll in before the bar, hear the existing take, replace only the marked interval on track 3 and return to replay. Account separately for erase gap, write gap, monitor switch and software latency. Keep an undoable edit of the replaced span.
5. **Bounce.** Route tracks 1–3 to a group feeding track 4. Solo the destination and compare it with the source sum before reusing a lane. A bounce includes the playback and record stages of that pass. Copying the clip would miss generation loss.
6. **Alternatively, reserve 4 for sync.** The 424's SYNC mode bypasses dbx on track 4 for timecode. Leave it out of the listening mix. That track is unavailable as a bounce destination. Encoded material needs a matched decoder and lineup, as [IASA explains](https://www.iasa-web.org/tc04/magnetic-tapes-noise-reduction). Waterfall's generic companders do not certify compatibility with a commercial decoder.
7. **Mix down.** Set pan and level on playback returns. Print a separate stereo mix. Changing speaker cue level must leave the print intact. Reopen the take and prove that speed, lane directions, arm mask, timing and decoder state survived.

The [488 MkII specifications](https://tetrakansupermonobloc.home.blog/wp-content/uploads/2020/04/tascam-488-mk-ii-user-manual.pdf#page=22) describe eight one-way tracks at 3¾ IPS. [Its routing chart](https://tetrakansupermonobloc.home.blog/wp-content/uploads/2020/04/tascam-488-mk-ii-user-manual.pdf#page=9) gives four record groups. Each can feed one lane of a pair, 1 or 5, 2 or 6, 3 or 7, 4 or 8. Explain a collision beside the arm switch. Eight playback lanes do not guarantee eight simultaneous record paths.

### What to build first

- **Keep monitoring independent.** Pick a scene, hear Live. Return with Back. Use the wheel to find a moment. Keep history local to the listener.
- **Prototype a recorder in its own app.** One shared position in physical length, four independently armed lanes, four visible cue returns, one stereo print. Start with a short sound on lane 1 and add a second pass on lane 2.
- **Define each medium once.** Store dimensions with units, applicable speeds, head geometry, routing limits, EQ, bias alignment and provenance. Validate as JSON. Explorer, the app and the public SDK read the same definition. Store the take, edits and deterministic defect map separately.
- **Respect the audio clock.** Graphics may display reported pack radii and meters. Any connection from the picture to a sound parameter belongs in Sens0R.
- **Reserve faults for experiments.** A clean reference deck should be pleasurable before anyone enables wear. Each fault should be diagnosable by ear and by measurement. Continue with [the head and transport experiments](TAPE-PHYSICS.md).

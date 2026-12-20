# Reverse Label

[Play the eight-scene tour](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=wegsdj) · [Open its first scene](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=yix38a) · [Build a palette](../COLOR.md#cycle-the-inks)

The beat doubles from 84 to 168 BPM and the waterfall breaks up into strips of liquid silver. Turn on sound to hear the drums, or follow the same rhythm in the light.

![Eight live-rendered waterfall settings, from sandstone in daylight to a mirrored waterfall and back at dawn](media/sleeves.webp)

| Scene | Tempo | Try this |
| --- | ---: | --- |
| Radio at the Narrows | 84 | Watch the kick lift the mist and the snare catch the crest. |
| Two Signals West | 84 | Follow the kick in the foam and the snare in the ripples. |
| Capacitor Beach | 112 | Roll the thin film over the sphere. Watch its warm edge respond to the kick. |
| Pocket Archipelago | 112 | Look through the bead at the inverted shore. Hold Julia steady and play the refraction instead. |
| Runout Groove | 168 | Open the mouth of the fall with the kick. Turn down the palette to see the copper underneath. |
| Black on Chrome | 168 | Change the number of mercury cords. The kick opens the gaps and the snare changes the polish. |
| Salt on the Needle | 168 | Change the shutter time. Each snare stroke moves a band of the printed colors. |
| Off Air at Dawn | 84 | Look for the changing foam and shafts of sunlight in the spray. |

## Play the drums

1. Press **L** and open **Rhythm → Shared clock → Drum patterns**. Choose **Air brake**. The three rows cover two bars. They show the actual events including swing and the quieter ghost strokes.
2. Change **Rotate rhythm** one step at a time against the bass line. Keep the accent pattern and move **Drum tuning** to hear the difference between a change in pitch and a change in tempo.
3. Raise **Ghost notes** and pick a **Fill seed**. The variation returns after eight bars. Pull down **Hat trim** if the high notes get in the way of the spray.
4. Open the pink sidechain control beside a mappable slider. Select **Kick**, **Snare** or **Hi-hat**. Try soft, short accents on the rim light or a longer pulse on the edge of the water. **Accent release** stretches this visual pulse. **Drum decay** changes the sound.
5. Open **Macros**. Several faders in each of these scenes move sound and picture together. The score keeps driving the image with sound off. A live microphone or shared tab is optional.

## Score and visual references

The first canyon view takes its palette from [Air’s desert record sleeve in CMJ](https://www.worldradiohistory.com/Archive-All-Music/CMJ/2001/CMJ-719-2001-05-21.pdf#page=2). [Software’s early computer landscapes](https://www.rice.de/10_MUSIK/B_MUSIK_SOFTWARE/Soft_Electronic_Edit_2017.pdf#page=1) suggested the tropical palette and liquid lens. The last fast sequence takes its hard metallic finish from [Metalheadz sleeve design](https://www.behance.net/gallery/191607343/Metalheadz-design-work). The scenes, patterns and synthesizer parts are original. All of them can be edited.

The [two-bar score](../src/sim/break-score.ts) feeds the synthesizer and the picture. The [tour](../src/sim/reverse-label.ts) stores the lighting, camera, palette and routes. [Timing tests](../tests/break-score.test.mjs) compare visual accents with the drum events, including muted playback.

A full 131-second offline pass through the browser mixer at level 55 measured −22.77 dBFS RMS and −10.77 dBFS peak with both tape returns, Glue and Grains running. The largest difference between the stable sections of two adjacent cues was 1.36 dB, including the loop. These figures describe this mix at its stored settings.

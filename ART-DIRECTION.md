# Cascɐdè · Illustrated worlds

[Play](https://vaxhacker.github.io/waterfall_3js_webgpu/) · [Release checklist](RELEASE-CHECKLIST.md) · [All features](FEATURES.md)

Click the scene name to open **Scene library** and search by artist or title. To play a sequence, open **Tours** and search by artist or tour name. The artist links lead to visual references. The scenes are original studies of technique, unaffiliated with the artists and publishers.

A tick records a visual review of a rendered frame and a check that the preset can be rebuilt from editable settings.

[![Oils, cels, adventure graphics, print and ink examples](renders/Print.webp)](CATALOG.md#tours)

For 1.1 the contact review included all 41 shots from The Singing Spine through After the Test Card. Each pair used the opening camera and the camera 7.25 seconds later, with 448 × 252 software WebGPU frames. These samples check framing and silhouettes at two instants. They do not rate likeness or guarantee an artifact-free path between the frames.

## Paper Current

| Artist | Scene | What to adjust and check | Reviewed |
| --- | --- | --- | --- |
| [Basil Wolverton](https://library.osu.edu/site/cartoons/2012/07/06/found-in-the-collection-basil-wolverton-1909-1978/) | The Big Drip | Exaggerate **Overbite** and **Stare**. Stipple the cheeks, keeping each crooked tooth distinct where it meets the stream. | ✓ |
| [Mœbius (Jean Giraud)](https://www.fondationcartier.com/programme/exposition/moebius-transe-forme) | The Apricot Sea | Reduce **Interior lines** until a thin blue outline separates the apricot mesas from the open sky. Search `Jean Giraud` for this scene alone. | ✓ |
| [Jim Woodring](https://www.rawckus.com/jim-woodring-talks-about-frank/) | A Quiet Appetite | Raise **Follow contours** to bend parallel pen strokes around the stems. Leave white around both pupils. | ✓ |
| [Spain Rodriguez](https://www.edlingallery.com/exhibitions/hard-ass-friday-nite-the-art-of-spain-rodriguez) | The Night Crew | Use **Shadow fill** to join the dark factory walls. Keep the gantry distinct above the red channel. | ✓ |
| [Jesse Jacobs](https://www.jessejacobsart.com/comics-1/crawlspace) | Inside the Petal | Vary **Plate count** and **Julia zoom**. Follow a band of flat [screen print color](https://www.lospaziobianco.it/en/colors-shapes-and-the-spirit-interview-with-jesse-jacobs/) as it curls over the lip. | ✓ |
| [Will Sweeney](https://www.itsnicethat.com/articles/will-sweeney-illustration-021017) | Soft Circuit | Raise **Wrist height** above the foliage. Keep **Plate offset** small enough to see each gripper against the vines. | ✓ |

## The Return Ticket

*Platform Zero* closes **Paper Current** and opens this four-scene tour.

| Artist | Scenes in order | What to adjust and check | Reviewed |
| --- | --- | --- | --- |
| [Paul Kirchner](https://www.tanibis.net/en/livres/the-bus/) | Platform Zero · All Change · Up Service · The Return Ticket | Repeat the zero signs with **Fare gates**. Follow the route from rising water to a ceiling track. Save the view of both tracks for the last scene. | ✓ |

## The Black Index

| Artist | Scene | What to adjust and check | Reviewed |
| --- | --- | --- | --- |
| [Jason Limon](https://www.thisiscolossal.com/2022/05/jason-limon-stripped-down/) | Water for Bones | Set **Stare** to zero for hollow sockets. Use **Split toning** to separate aged bone from turquoise water. | ✓ |
| [Daniel Martin Diaz](https://www.danielmartindiaz.com/pages/about) | A Measure of Rain | Move the **Celestial diagram** into open sky. The fine scale and needle should echo the brass orrery without crossing the columns. | ✓ |
| [Takato Yamamoto](https://gallerykogure.com/artists/takato-yamamoto/) | The Lacquer Garden | Raise **Accent threshold** until vermilion picks out fine plant edges and the stone behind the water stays dark. | ✓ |
| [Thomas Ott](https://cartoonmuseum.ch/en/ausstellungen/thomas-ott) | The White Cut | Start with **Scratchboard**. Adjust **Cut spacing** until narrow white scratches describe the pillars above a black floor. | ✓ |
| [Tetsunori Tawaraya](https://tetsunori.com/selected-publication/) | Neon Mycelium | Try **Fluorescent ink** in place of the silver on black in *Grayworld*. Leave dark gaps between the ribs and the caps. | ✓ |

## Machine Garden

| Artist | Scenes in order | What to adjust and check | Reviewed |
| --- | --- | --- | --- |
| [H. R. Giger](https://www.hrgigermuseum.com/hr-giger) | The Singing Spine · Amber Lens · The Brine Organ | Let ribs, vanes and fluted pipes frame the water. Adjust **Oil film** until one rim of light follows the curve from bone to metal. | ✓ |
| [Luan Tie (Dirty Iron)](https://www.gallerynucleus.com/detail/44559/) | Salvage Weather · Weld Light · The Last Dry Dock | Increase **Corrosion** around seams. Use the technicians for scale in daylight. Keep both inspection lamps distinct in the water at night. | ✓ |

The search term `luaan tie` is a tentative match for Luan Tie. Gallery Nucleus confirms the alias Dirty Iron.

## The Quiet Brush

| Technique reference | Scenes in order | What to adjust and check | Reviewed |
| --- | --- | --- | --- |
| [Bob Ross](https://www.pbs.org/video/evening-at-the-falls-QI1F9P/) · wet-on-wet oils | Snow Above Stillwater · Two Little Pines · The Last Warm Light · A Place for the Mist | Blend the distant ridges into mist. Break the white of the fall into short palette knife strokes. Pull [reflections](https://www.pbs.org/video/mountain-reflections-LZQfg7/) straight down, then skim level ripples across them. | ✓ |

## Shared controls and checks

- [x] Check artist names and aliases in **Scene library** and **Tours**.
- [x] Use **Render → Comic ink** for pen lines and paper texture. **Render → Monochrome & ink** adds stippling, scratchboard, color plates and diagrams to any look.
- [x] Change silhouettes independently under **World → Spillway mask**, **Growth & vines**, **Machine garden** and **Transit station**.
- [x] Compare neutral gray, one ink and split tones. Check **Print black point**, **Paper white point** and the red, green and blue sensitivities.
- [x] Check the 1980s cel and DOS adventure looks, rotating checkerball and checkerboard floor.
- [x] Inspect framing at entry and after 7.25 seconds. Rebuild each preset, then restore it from both a share link and a JSON file.

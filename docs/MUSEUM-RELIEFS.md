# Museum reliefs

Start with **Orchid Gate**. Look at the inner edge of the right jamb, beside the water. The figure there comes from a Maya limestone column at The Metropolitan Museum of Art. Turn **Raking light** down and watch the scene light take over. A trace of red remains on the ruler’s face in the museum photograph.

## Controls

Open **World › Landmarks** in any scene.

- **Museum reliefs** sets the strength of the photograph and shallow surface detail. Set it to zero to reveal the original architecture.
- **Relief patina** darkens hollows and worn edges. Rain and spray tint damp recesses green.
- **Raking light** skims warm light across the carved face. Its effect is especially visible under the temple doorway.

A credit identifies the selected objects and their accession numbers. In **World › Cloud Terraces**, the Corbelled gateway, Roof comb temple and Ballcourt walls each carry one carving. The Pyramids and Ancient ruins regions have their own fittings. Excavations that remove those banks also remove their fittings. Scenes with none of these structures leave the photographs unloaded.

## Close views

Open the named scene, set the motion path to **Manual**, and set Entry sway, Continuous sway and roll to zero. In **Motion › Starting view**, enter the target coordinates, view distance, azimuth and elevation. In **Render › Lens & bokeh**, set Field of view, turn Lens blur down to zero and leave Focal length at zero. These views use Museum reliefs at 90% and Relief patina at 22%.

| Scene | Target X, height, Z (m) | Distance (m) | Azimuth | Elevation | Field of view | Raking light |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Orchid Gate | 1.83, 3.40, 0.01 | 3.50 | 5° | −10° | 39° | 43% |
| The White Causeway | −7.85, 8.90, −3.43 | 1.40 | 22.8° | −31° | 33° | 57% |
| The Flooded Ballcourt | 3.96, 7.70, 0.20 | 0.61 | −102° | −9° | 30° | 22% |
| Giza · Nile Above the Stars | 5.25, 4.04, −3.10 | 1.40 | −22° | −8° | 45° | 58% |
| The Sunken Forum | 2.97, 7.85, 1.32 | 1.95 | −17° | −4° | 38° | 56% |

For the waterfall view at **Orchid Gate**, try 2% Lens blur, a 3.5 m Focus distance and 23% Relief patina. In **World › Growth & vines › Climbing & hanging vines**, try 0.65 Climbing vines, 0.57 Hanging vines and 0.83× Ivy leaf size. This leaves the profile visible among the leaves.

## The five objects

The scenes are imagined settings. The Met’s records give the historical context for each object. Each photograph appears once on its own shaped surface. The geometry, missing edges, weathering, placement and simulated light are artistic interpretations. The shader estimates shallow changes of normal from image brightness. These are photographs with studio lighting, so they cannot supply measured depth or original colors.

- **Orchid Gate** carries [Column, object 310540, accession 1978.412.88](https://www.metmuseum.org/art/collection/search/310540). A Maya artist carved this limestone in Mexico in 800–900 CE. The Met suggests it may have flanked a doorway and been partly embedded. Its surviving face wraps around a curved shaft set into the right jamb. [Museum image](https://images.metmuseum.org/CRDImages/ao/web-large/DP-22128-001.jpg)
- **The White Causeway** places [Chakalte’ (Maya), Relief with enthroned ruler, object 313240, accession 1979.206.1047](https://www.metmuseum.org/art/collection/search/313240) beneath a roof comb temple entrance. The Met dates this painted limestone to 770 CE and associates it with a lintel at La Pasadita, Guatemala. Look up from below to see the surviving pigment. [Museum image](https://images.metmuseum.org/CRDImages/ao/web-large/DP104826.jpg)
- **The Flooded Ballcourt** shows [Fragmentary Relief, object 307443, accession 77.8](https://www.metmuseum.org/art/collection/search/307443) in one bay of the upper viewing gallery. The stone comes from Uxmal, Mexico, in the 9th–10th century CE. The Met interprets it as likely part of the brow of a Maya mountain portrait, or *witz*, on the House of the Governor. The ballcourt placement is fictional. [Museum image](https://images.metmuseum.org/CRDImages/ao/web-large/DP-20489-001.jpg)
- **Giza · Nile Above the Stars** fits [Relief Fragment with a Ship Under Sail, object 543894, accession 22.1.13](https://www.metmuseum.org/art/collection/search/543894) into a recess in the right pool marker. This Egyptian limestone preserves traces of paint and dates to about 2465–2458 BCE. Excavators found it reused inside the pyramid of Amenemhat I at Lisht North. The scene title describes the fantasy landscape. [Museum image](https://images.metmuseum.org/CRDImages/eg/web-large/DT256967.jpg)
- **The Sunken Forum** uses the dentils and egg-and-dart carving of the cornice in [Five marble architectural fragments, object 247174, accession 06.970a–e](https://www.metmuseum.org/art/collection/search/247174). The Met links the group tentatively to Domitian’s palace on the Palatine in Rome, about 90–92 CE. Block 06.970a is scaled from 1.778 m to 1.14 m wide to fit the end of the right architrave. [Museum image](https://collectionapi.metmuseum.org/api/collection/v1/iiif/247174/1797360/main-image)

## Credits and storage

The Metropolitan Museum of Art, New York, marks the five objects **Public Domain**. The photographs are available through [The Met Open Access](https://www.metmuseum.org/hubs/open-access) under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The [asset notices](../packages/waterfall-core/public/THIRD-PARTY-NOTICES.txt) include the museum’s credit lines, local filenames and source links.

The five unmodified JPEGs in `packages/waterfall-core/public/museum/` total 584,438 bytes. The hosted edition requests only the needed files. The offline edition carries all five inside `offline.html`. Decoding uses the landscape material queue. The first successful decode creates a five-layer mipmapped texture array. Its side length is one quarter of the main material side, or 128, 256 or 512 pixels. That costs about 0.42, 1.67 or 6.67 MiB including mipmaps. While a photograph is unavailable, the original masonry remains visible.

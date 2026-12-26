# WRLDS.WRL from the VRML archive

Open **Apps → WRLDS.WRL → Materials**. Choose **Orb pavilion**, then **Arcade** and **Marble**. Click the dotted model to add it if needed. Now choose **Windmill**, **Beacon** and **Copper**. The arcade keeps its marble. **Original** restores the selected model’s colors and keeps its form.

<img src="../studio/wrlds-materials.png" width="62%" alt="WRLDS.WRL on desktop with a marble arcade selected"> <img src="../studio/wrlds-phone.png" width="35%" alt="The same arcade in jade at 360 pixels">

Each shelf item keeps its own shape and finish. The seven finishes are Original, Marble, Jade, Cobalt, Obsidian, Copper and Chrome. **Finish mix**, **Pattern scale** and **Gold trim** are shared. The small WebGL previews use the scene meshes with simplified lighting. Judge reflections in the full scene.

| Shelf item | Available forms |
| --- | --- |
| Orb pavilion | Dome, Vault, Arcade, Cross |
| Windmill | Lattice, Beacon |
| Tower pairs | Blocks, Loggia |
| Aircraft | Saucer, Delta |
| Study | Primitives, Doorway |

To find examples in the scene library, search for **jade loggia**, **marble arcade** or **#beacon #copper**. Use **#wrlds-wrl** for the full set.

The [eight source files and extraction notes](../../build/vrml/README.md) trace these adaptations to the [Web3D SIGGRAPH 98 course archive](https://www.web3d.org/x3d/content/examples/Vrml2Sourcebook/Siggraph98Course/index.html). The archive provides VRML97 exports of the course examples. The simulator builds the shapes from local geometry and shades them procedurally.

## Nine Hours per Frame

The earlier version is on the left. The new marble arcade is on the right. The upper pair shows the single chrome sphere. The lower pair shows the ten-sphere return in **Please Stand By**.

![Nine Hours per Frame, with the old dome and the new arcade in each shot](wrlds/nine-hours.webp)

The old dome occupied most of the left side with a single blue mass. The new side bays step down from the central vault. The smaller gold edges still catch light when the image breaks into coarse blocks. The arch stays clear of the chrome throughout both camera moves. A framing test samples each move at 181 positions in a 4:3 frame and requires a gap wider than 5% of the picture.

## Worlds on a Wire

The five stops keep their names, order and timing. Each row pairs the previous scene on the left with the new one on the right.

![Annex D, Temple of the Glowing Orb, The Windmill Demo, Towers on 28.8 and Space Two before and after](wrlds/tour.webp)

1. **Annex D** opens on four steps over the pool. A moving grid and striped sunset give the door a view of its own.
2. **Temple of the Glowing Orb** uses the taller arcade against the dark ridge. The white columns pick up the orb’s blue light.
3. **The Windmill Demo** moves to dusk. A partial copper finish leaves brick and weathering visible under the patina.
4. **Towers on 28.8** frames a water channel with two pairs of jade towers. The repeated arches show through the narrower bands of light.
5. **Space Two** banks three pale aircraft over the lip. The camera angle separates the wings at the opening. A second framing test checks the entire orbit against Jupiter.

**Somebody Left the Lights On** keeps the saucers, with chrome reflecting the aurora. **Low Battery, High Water** uses the Beacon’s silhouette against the green screen.

![Chrome saucers over the city and a windmill against a green sky](wrlds/other-scenes.webp)

## How the choices were made

These are WebGPU captures from the simulator. The first 21 trials compare three treatments of each shot. The short list came from judging the silhouette against the falls, the separation between moving objects and the way a material looks at scene size.

![Seven rows of three treatments, from the door to the ten-sphere return](wrlds/trials.webp)

| Row | What the trials showed |
| --- | --- |
| 1 · Door | All three solid colors flattened the opening. The twilight sky from the middle trial survived, with a new animated horizon inside the frame. |
| 2 · Temple | The dark vault disappeared into the ridge. The jade cross competed with the orb. The marble arcade held the clearest outline. |
| 3 · Mill | Pale stone blended into the daytime sky. The copper version separated the sails from the ridge at dusk. Lowering the mix to 62% kept the masonry visible. |
| 4 · Towers | The brightest cores hid the thin arches. Fewer stories, a wider interval between pairs and smaller windows left room for water reflections. |
| 5 · Flight | The side-on wings ran together across Jupiter. Turning each nose along the orbit let the aircraft bank through the shot. |
| 6–7 · Chrome spheres | Cobalt and chrome darkened the pavilion in the dithered image. Marble made the arch readable in both shots. |

Twelve further trials compare tower spacing and flight paths. The first two rows vary the finishes and framing. The last two refine the camera. The left image in row three keeps both pairs of towers visible. The middle image in row four keeps the planet, the three ships and the waterfall distinct.

![Two rounds of six further studies of the towers and aircraft](wrlds/framing.webp)

## An Arcade on the Canal

[Download the editable tour](wrlds/arcade-on-the-canal.json) with **Download raw file** on GitHub. In a build with these models, choose **Tours → Edit tour → JSON → Open JSON**. The five shots run for one minute. Each transition lasts two seconds.

![Three studies in the tiled canal above three settings for the marble arcade and copper beacon](wrlds/combinations.webp)

The top row uses one camera and a finish mix of 77%. Marble and copper separate the arcade and beacon from the cool walls. Jade and cobalt pick up the tile color, leaving the gold trim to draw the outlines. The obsidian vault and marble beacon reverse the light and dark sides of the picture.

Below, the same marble and copper pair stands at the hotel pool, the night gate and the baths. The gate’s closer camera crops the orb at the waterline. The tour opens at the hotel, visits the three canal studies in order and ends at the baths. You can change either building in **WRLDS.WRL** and save your own cut.

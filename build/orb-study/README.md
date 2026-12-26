# Temple of the Orb

A development experiment for *Nine Hours per Frame* and *Temple of the Glowing Orb*.
The same marble columns, vaulted ceilings and brass ribs appear in the waterfall and its reflection.
The existing pedestal, light, moving orb and rings stay in place.

Run one of these commands from the project root. Restart the server to change layouts.

| Command | Architecture |
| --- | --- |
| `npm run dev -- --orb-study=arcade` | A tall central vault and two lower wings |
| `npm run dev -- --orb-study=bay` | Four columns around the orb |
| `npm run dev -- --orb-study=cross` | Five bays and twelve columns, with shorter outer spans |
| `npm run dev` | The released domed pavilion |

Use the local address printed by the dev server. Open [Nine Hours per Frame](http://127.0.0.1:5173/#p=1knxufk)
or [Temple of the Glowing Orb](http://127.0.0.1:5173/#p=153v32c). The ten-sphere shot is the second visit
to Nine Hours in [Please Stand By](http://127.0.0.1:5173/#t=zfnuhg).
The experiment changes the live model. The library thumbnails still show the released scene.

## Compare the layouts

Each row shows the return in *Please Stand By* and the night scene, with the same camera settings across layouts.

![Released dome](../../docs/studio/orb-original.webp)
![Three arches](../../docs/studio/orb-arcade.webp)
![Single bay](../../docs/studio/orb-bay.webp)
![Five bays](../../docs/studio/orb-cross.webp)

[Arcade detail](../../docs/studio/orb-detail.webp) · [Progressive VGA shot](../../docs/studio/orb-vga.webp)

## Source and changes

David R. Nadeau's [1997 source](https://tecfa.unige.ch/guides/vrml/sig-graph-tutorial/slides/temple.htm)
calls the world *Temple of the Orb*. The [SIGGRAPH 98 course](https://www.web3d.org/x3d/content/examples/Vrml2Sourcebook/Siggraph98Course/interesting.html)
presents it as *Temple of the Glowing Orb*. These files come from the Web3D archive's VRML97 export of the course material.

- [Temple.wrl](https://www.web3d.org/x3d/content/examples/Vrml2Sourcebook/Siggraph98Course/Temple.wrl) is excerpted here to retain the building layout. The example's sound, animation, lighting and floor are omitted.
- [Vault.wrl](https://www.web3d.org/x3d/content/examples/Vrml2Sourcebook/Siggraph98Course/Vault.wrl) supplies the two indexed meshes for each quarter of a vault.
- [Column.wrl](https://www.web3d.org/x3d/content/examples/Vrml2Sourcebook/Siggraph98Course/Column.wrl) supplies the shaft and blocks, their locations and the flared capital mesh.

The study reads numeric fields from these three files at build time. It ignores external references.
The source face coordinates and indices match the archived originals. The outer bays are compressed to
make room for the camera and spinning chrome spheres. The steps, plinth, veined stone, tile patterns and
gilding were made for this experiment. See [credits and license](LICENSE.txt).

The preview plugin substitutes the architecture and materials only in the development bundle. It depends
on the current boundaries of the pavilion builder and fragment shader. A production version should have
a dedicated model entry point and review the contact shadow, which still uses the dome's circular footprint.

Run the existing framing and model tests against each layout with

```sh
for layout in arcade bay cross; do
  ORB_STUDY="$layout" node --test tests/web-worlds.test.mjs || exit 1
done
```

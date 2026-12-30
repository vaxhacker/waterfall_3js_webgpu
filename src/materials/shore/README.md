# Lake cliff weathering

One 1024 × 1024 texture contains three scalar fields. The red channel combines diffuse brightness with ambient occlusion to pick out cracks. Green carries height so the highlights follow the same edges. Blue carries a mask of lichen colonies. The shader projects the texture onto three planes, blends across corners, and takes a second sample at a finer scale. The chosen rock bed supplies the color.

Both scans are [CC0](https://polyhaven.com/license). To rebuild the shipped WebP, put these four originals in one directory.

- [Marble Cliff 01](https://polyhaven.com/a/marble_cliff_01) by Amal Kumar, Poly Haven. Download the 1K [diffuse JPEG](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/marble_cliff_01/marble_cliff_01_diff_1k.jpg), [ambient occlusion PNG](https://dl.polyhaven.org/file/ph-assets/Textures/png/1k/marble_cliff_01/marble_cliff_01_ao_1k.png) and [displacement PNG](https://dl.polyhaven.org/file/ph-assets/Textures/png/1k/marble_cliff_01/marble_cliff_01_disp_1k.png).
- [Lichen Rock](https://polyhaven.com/a/lichen_rock) by Rico Cilliers, Poly Haven. Download the 2K [diffuse JPEG](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/lichen_rock/lichen_rock_diff_2k.jpg).

From the project root, run `node build/cliff-map.mjs /path/to/originals` with ImageMagick 6 and WebP support. The regular build uses the checked-in texture. The texture streams on demand and shares a binding with the gorge map. A 512-pixel atlas uses a 512-pixel copy.

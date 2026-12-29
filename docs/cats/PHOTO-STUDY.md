# Photo research · Oxford-IIIT Pet

Source: [Parkhi, Vedaldi, Zisserman and Jawahar, Cats and Dogs (2012)](https://www.robots.ox.ac.uk/~vgg/data/pets/). The archive README designates research use. No photos, masks or extracted textures are included in the application.

We streamed the archive and selected the 2,371 entries tagged as species 1 in list.txt. We measured 2,366 distinct file digests. Five masks had no known foreground pixels and were excluded: Egyptian_Mau_20, Egyptian_Mau_162, Egyptian_Mau_165, Egyptian_Mau_196 and Persian_259. Exact file uniqueness cannot rule out different images of one cat.

Each row reports medians across images. Use only pixels marked 1 in the supplied trimap. Ignore the background and uncertain boundary. Y is an approximate brightness on the original 0–255 image scale, computed as 0.2126R + 0.7152G + 0.0722B. P05, P50 and P95 are percentiles within each photo. Edge P90 is the 90th percentile of absolute Y differences across horizontal and vertical pixel pairs inside that mask.

| Labeled breed | Images | P05 | P50 | P95 | Edge P90 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Abyssinian | 198 | 38.14 | 95.92 | 174.04 | 17.92 |
| Bengal | 200 | 24.06 | 91.25 | 177.40 | 23.79 |
| Birman | 200 | 25.78 | 135.54 | 214.51 | 13.28 |
| Bombay | 184 | 9.07 | 28.05 | 77.99 | 10.07 |
| British Shorthair | 200 | 36.32 | 90.60 | 165.46 | 23.11 |
| Egyptian Mau | 186 | 41.28 | 122.24 | 197.16 | 28.00 |
| Maine Coon | 200 | 32.98 | 108.16 | 193.06 | 21.66 |
| Persian | 199 | 68.33 | 140.45 | 202.86 | 15.64 |
| Ragdoll | 200 | 53.81 | 154.29 | 222.15 | 13.00 |
| Russian Blue | 200 | 34.61 | 82.91 | 162.83 | 22.97 |
| Siamese | 199 | 18.28 | 113.83 | 213.49 | 16.58 |
| Sphynx | 200 | 41.71 | 124.65 | 201.14 | 15.71 |

## How to use these measurements

Bombay and Ragdoll provide useful challenges for blocked shadows and clipped highlights. Test a dark specimen in shade and a pale specimen in sunlight. Compare macro texture at matched scale and exposure. Do not infer reflectance or hair length from these values. The foreground includes eyes, skin, collars and other details. Camera and illumination vary.

As a negative control, the Sphynx median edge statistic of 15.71 is very close to the Persian value of 15.64. Counting edges alone would reward a renderer that adds noise. Require a matched growth direction and silhouette check.

Reserve the first 32 images by ascending file digest per breed for future visual tests. These 384 images already contributed to the aggregate numbers. A genuinely unseen visual evaluation requires different material.

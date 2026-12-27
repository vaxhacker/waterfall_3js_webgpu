# Moss study notes

## Image pairs

[pairs.json](pairs.json) records each pair of RGB frames, the camera metadata and a count of pixels that differ at all or by more than five 8-bit values in any channel. Each file in renders is an unedited native WebGPU capture. We rendered nine frames at 30 Hz. The before capture overrides only the four changed WGSL files with their contents on main at 066058c1e. All other code, scene settings, assets, image dimensions and camera controls match. The JSON camera belongs to the host scene. The stone preview has its own lens and view controls.

- Landscape 1024 × 576 and portrait 384 × 768, High. The portrait run uses a 1024 material sheet on a desktop GPU.
- Full stone 640 × 640, High, 27° field of view. Hidden Sanctuary light, cover 1.45, hanging length 0.16, spore stalks 0.30, water drops 0.24 and lichen 0.
- Close 512 × 512, Ultra, 5°, turn input −0.8 and tilt 1. The variants starting with sample use cover 2 with habitat, hanging length, stalks, drops and lichen all zero. In the sample filenames the last two numbers give red tips and dryness in tenths. The stone variants retain the full-stone settings.

## Optical data

The original data are from [Salko et al. (2023), Ecology and Evolution](https://doi.org/10.1002/ece3.10197). This analysis uses [Salko, Juola, Burdun, Vasander, Hovi and Rautiainen, Reflectance spectra of nine boreal Sphagnum moss species](https://doi.org/10.17632/wm5fcxdmzd.3), Mendeley Data V3, 2024, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The tables here are derived from the published reflectance factors and water measurements. The authors measured ten samples from each of nine species at four times, viewing from above under illumination at 40°. The first measurement was within 4–6 hours of collection. Each mat is about 21.7 × 21.5 cm.

To reproduce the color analysis, put the V3 CSVs here as raw.csv and smoothed.csv. Obtain the unmodified CIE 2019 [D65](https://cie.co.at/datatable/cie-standard-illuminant-d65) and [1931 2° observer](https://cie.co.at/datatable/cie-1931-colour-matching-functions-2-degree-observer) tables as CIE_std_illum_D65.csv and CIE_xyz_1931_2deg.csv. Run spectra.py, fit.py, holdout.py and moisture.py with Python 3 and NumPy in this directory. They rewrite their derived outputs. Spectra are integrated from 360 to 830 nm at 1 nm spacing. Normalize Y to one for a perfect diffuser, use that white for Lab and display the mean XYZ of each species and time as sRGB.

- [360 observations](observations.csv) and [mean swatches](means.json). After a week 78 of 90 mats were lighter. Mean paired ΔL* was +9.36. Resampling species and then mats gave a central 95% range of +5.87 to +12.51 for the mean across 10,000 draws. The dataset describes nine species in one drying experiment.
- [Holdout errors](unseen.json). Each fold withholds all ten final colors of one species and predicts them from the other eight. The one-color baseline predicts the training mean endpoint. Alternatives add a linear RGB shift to each sample’s starting color. The shift is pooled, grouped by mean fresh a* below −7 or above +5 or in between, or fitted linearly to mean fresh a*. The last two use the held-out group’s fresh measurements.
- [Water sensitivity](moisture.json). The water-only and combined fits also use observed water loss in percentage points. Their mean errors were 6.703 and 6.897 ΔE76. The water information is unavailable in the renderer. Pigment and water loss covary in this study. The shader colors are tuned for scene lighting and the Dryness dial has no time calibration.

## Projection trials

[Axial](confirm.csv) and [diagonal](diagonal.csv) runs on a Vast.ai RTX 4090 test the intersection with the open layer of shoots on a synthetic cylinder. They isolate projection and ray depth from mesh edges and lighting. Both methods sample the same revised atlas. The baseline pbase12 is the earlier moss prototype with a rounded normal, not the full shader on main.

Each dispatch spans 1.42 radians over 1024 columns at a radius of 0.22 m. Across 512 rows, average the absolute change from the previous column in normalized height and tip brightness. Divide the average of the two old projection-boundary steps by the median column step. The peak uses the largest step anywhere. The two boundaries occur at asin(0.5/1.2) and acos(0.5/1.2). For the diagonal bend the first angle becomes asin(0.5√2/1.2). We take the median ratio over eight offsets and three kinds, Cushion, Peat and Star. There are three detail levels and either six or five methods, giving 432 + 360 cases.

Run python3 rollup.py confirm.csv and again with diagonal.csv. After the method, detail level and case count, each line reports median boundary ratio, peak ratio, dispatch time in µs, mean absolute height and brightness error in percent of full scale, normal XY error in percent and percentage of samples above 0.1 error. The 48-step reference shares the new coordinates. Disregard the error columns for pbase12 because it samples different leaf positions. The timer includes CPU encoding, submission and the queue wait amortized over 36 dispatches, with five batches per case.

[timing.txt](timing.txt) reports the separate local whole-frame comparison from development. Base refers to the first moss pass and picked to the second. Each line gives the run, preset index, frame count, median and 90th percentile in milliseconds. A fresh process per run measured 48 frames after 12 warm-up frames. The 61st frame was reserved for readback. We included simulation and the queue wait. Results varied on the control scene, too.

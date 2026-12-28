# FELIS measurement room

Open Geometry.html from the local review folder. The first frame is the low orange tabby. The yellow ruler starts at the withers and ends at the eye. The mint ruler continues to the nose. Switch to Foreleg or Hind leg and check the inside angle, then select any three marks. The original photographs stay unchanged.

## What was labeled

| Material | Subjects or frames | Marks | Use |
| --- | ---: | ---: | --- |
| Nine studio profiles | 9 | 1,369 | 289 hand-marked positions plus 120 sampled edge points per profile |
| Muybridge plate 716, top row | 6 | 204 | One partial stride, 34 marks per exposure |
| Flexed skull mount | 1 | 30 | Bony endpoints and skull angle, no motion inference |
| AP-10K domestic cat records | 349 | 3,285 | Original visible or inferred landmarks on 320 images, plus visual labels by image |
| Total | 365 | 4,888 | 331 distinct source files |

The six exposures share one scan. Each AP-10K instance has its own identifier, such as 40625-2. On a multi-cat photograph the descriptive label belongs to the main animal and can differ from the marked individual. A person reviewing a sheet classified four images as possible steps, one uncertain. A still alone does not establish the phase, speed or supporting side. The much earlier brightness study of 2,366 images is a separate experiment.

## Construction and uncertainty

- The origin is the top left of the decoded source file. The historical plate retains absolute coordinates even when the viewport isolates one exposure. Values are in pixels. The photographs have no common physical scale.
- Two equal-radius circles centered on A and B cross on their perpendicular bisector. The short arc at B measures the angle between BA and BC with an unsigned cross product and dot product. The bearing increases clockwise from image right. Repeated points have no defined angle.
- Hollow diamonds denote estimates under fur, occluded marks or visibility code 1. On a profile, unprefixed limbs are near and far-prefixed ones are opposite. For AP-10K the menus convert the stored names back to anatomical left and right. Eye, paw and nose are usually easier to locate than hip or elbow. Visible annotations can still be uncertain.
- Studio edges come from the largest closed foreground boundary against a plain background. The 120 samples are spaced around that boundary. Thin fur, shadows, cropped toes and whiskers can displace it. The model comparison finds the nearest visible edge of a depth-isolated rendering. An adjacent limb can be closer than the anatomically corresponding point. These one-way errors do not drive the joint fit.
- Move point, Add point and Undo operate in memory. Save labels exports the edited record. Reloading restores the originals. The run table and corpus downloads describe the original annotations. Export all pairs recomputes the current record, including edits.

## What the fitting run tested

A coarse search over gait phase, yaw, elevation and neck carriage precedes smaller adjustments to head turn, skull pitch and tail posture. The registration solves for a shared positive scale and two image offsets. A left-facing comparison reflects the model. It never rescales individual limbs. The profile annotations include broad estimates of visible face angle and camera elevation. In the first three photos the apparently flat far forepaw constrains contact. In the low reach and long step the near hind paw also constrains contact. The shoulder, nose and paw timing still come from the same analytic gait.

Each candidate uses weighted squared distances. Estimated points receive 0.34 weight, the nose and foot endpoints get a 1.65 multiplier, and the tail midpoint and tip get 0.16. Face orientation, skull axis and camera limits penalize implausible views. RMS reports the weighted landmark distance alone. The fixed comparison holds neck drop, pitch trim and tail carriage neutral. Both runs use the revised rig and can fit phase and head turn. This is an in-sample comparison of controls. It cannot establish an improvement over a previous release or generalization to unseen cats.

The final run tried 176,196 candidates on 35 records, including the six independently fitted stills. A separate sequence fit shares camera, posture, scale, starting phase and a constant phase increment across six exposures. It allows only the crop offset to differ by frame. The frame spacing is fitted. No time in seconds is inferred from the historical scan.

| Profile | Fixed RMS in px | Fitted RMS in px | Fitted RMS as % of nose to tail root | Largest gap outside the tail |
| --- | ---: | ---: | ---: | --- |
| Low reach | 27.59 | 17.05 | 5.51 | Far hind toes |
| High tail | 29.40 | 26.41 | 7.63 | Hind toes |
| Long step | 24.01 | 20.45 | 4.73 | Chest |
| Level gaze | 23.65 | 18.76 | 5.01 | Hind toes |
| Outstretched paw | 49.53 | 47.74 | 6.01 | Hind toes |
| Vertical tail | 54.48 | 36.56 | 7.61 | Chest |
| Raised muzzle | 60.88 | 46.35 | 6.34 | Hind toes |
| Coming forward | 39.43 | 35.27 | 9.58 | Hock |
| Folded wrist | 38.27 | 29.60 | 5.16 | Elbow |

The median of the nine normalized errors went from 8.32% to 6.01%. Median normalized nose error went from 5.21% to 1.40%. Two individual nose fits worsened, including the outstretched paw. The other 19 AP-10K fits had a 17.54% median normalized error. Only one fell below 10%. Many cats in this sample are reclined, sitting, foreshortened or looking backward. Treat these as stress cases. The viewer flags large mismatches and leaves the other 330 records available for measurement without displaying a speculative fit.

## Movement review

One review compared three studio photos with their fitted renderings. The other compared the six exposures in order. They identified a curled support paw, overly regular stripes, a shoulder that stayed too high, late elbow extension and an overly rearward trailing hock. Corrections included a contact constraint, narrower flank bars, softer whiskers and eyelids, an earlier reach and a heel that can advance over the toes. Each foot still remains fixed in world space while planted. The animated bones keep their lengths.

Of 16 shoulder and head timing variants, the selected row in motion-variants.csv is named settled. The nose-height RMS relative to the planted hind foot decreased from 6.07 to 4.56 pixels. Shoulder-height RMS decreased from 10.53 to 9.42. Foretoe-height error remained 2.53 pixels. The inferred elbow still differs by about 23 pixels. The near forepaw reaches contact near exposure four. The scan shows almost level nose height through exposure five and a late drop. The rig begins descending early and smooths out that drop. The transition into a gallop is outside this partial-stride study.

## Reproducing the measurements

The local study/input.json contains one array entry per subject. Each entry has an ID, display title, note, group, relative image path, source rectangle, original pixel marks, inferred keys and facing sign. The optional direction array gives the lower and upper face angles and the elevation limit. The optional support array names candidate contacts. Set fitAllowed to false for reference-only records. Keep the study directory next to the generated page.

    node tests/felis-study/run.mjs .cache/felis/study/input.json .cache/felis
    node tests/felis-plates.mjs .cache/felis
    node --test --test-concurrency=1 tests/felis.test.mjs tests/felis-study.test.mjs tests/felis-panel.test.mjs

The table generator emits 123,912 unique pairs, 852 joint angles, 1,080 contour errors and 204 sequence correspondences. The 16-variant comparison is archived separately. Unit coverage includes exact projected coordinates, reflection, angular degeneracy, the fixed sequence clock, ruler counts, ground contacts and neck rotation. No photograph is required to run the tests or build the simulator.

## Reference record

- Hang Yu and colleagues, [AP-10K](https://arxiv.org/abs/2108.12617), NeurIPS 2021. [LibreYOLO conversion](https://huggingface.co/datasets/LibreYOLO/ap10k-pose/blob/main/README.md) of split 1, domestic cat class 23, train and validation only. The dataset card identifies CC BY 4.0. Normalized coordinates were converted to source pixels. Image-level pose and appearance notes are new.
- Eadweard Muybridge, [Animal Locomotion, plate 716](https://www.nga.gov/artworks/220470-plate-number-716-cat-walking-change-galloping), National Gallery of Art. Six exposure rectangles reference one original scan.
- [Felis catus skeleton](https://commons.wikimedia.org/wiki/File:Felis_catus_skeleton_noBG.jpg), Kirill Tsukanov, cutout by Auge=mit, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- [Black mackerel tabby](https://commons.wikimedia.org/wiki/File:Black_mackerel_tabby_DSH_(no_background).jpg), Bhaskaranaidu, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
- The remaining studio photographs and source metadata are in the local research folder, including stock previews. No redistribution rights are assumed. The source files stay outside the repository, release and simulator assets.

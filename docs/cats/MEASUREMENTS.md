# FELIS measurement room

Open Geometry.html from the local review folder. The first frame is the low orange tabby. Fitted subjects open side by side with shared zoom and pan. Click Overlay to superimpose the two images. The live model link transfers the proportions, posture, facing, hair length, coat and lighting. Enable Rulers to inspect distances. The yellow ruler starts at the withers and ends at the eye. The mint ruler continues to the nose. Switch to Foreleg or Hind leg and check the inside angle, then select any three marks. The original photographs stay unchanged.

## What was labeled

| Material | Subjects or frames | Marks | Use |
| --- | ---: | ---: | --- |
| Nine studio profiles | 9 | 1,369 | 289 hand-marked positions plus 120 sampled edge points per profile |
| Muybridge plate 716, top row | 6 | 204 | One partial stride, 34 marks per exposure |
| Flexed skull mount | 1 | 30 | Bony endpoints and skull angle, no motion inference |
| AP-10K domestic cat records | 349 | 3,701 | Original landmarks on 320 images plus 416 additional visual marks on 19 subjects |
| Total | 365 | 5,304 | 331 distinct source files |

The six exposures share one scan. Each AP-10K instance has its own identifier, such as 40625-2. On a multi-cat photograph the descriptive label belongs to the main animal and can differ from the marked individual. A person reviewing a sheet classified four images as possible steps, one uncertain. A still alone does not establish the phase, speed or supporting side. The much earlier brightness study of 2,366 images is a separate experiment.

## Construction and uncertainty

- The origin is the top left of the decoded source file. The historical plate retains absolute coordinates even when the viewport isolates one exposure. Values are in pixels. The photographs have no common physical scale.
- Two equal-radius circles centered on A and B cross on their perpendicular bisector. The short arc at B measures the angle between BA and BC with an unsigned cross product and dot product. The bearing increases clockwise from image right. Repeated points have no defined angle.
- Hollow diamonds denote estimates under fur, occluded marks or visibility code 1. On a profile, unprefixed limbs are near and far-prefixed ones are opposite. For AP-10K the menus convert the stored names back to anatomical left and right. Eye, paw and nose are usually easier to locate than hip or elbow. Visible annotations can still be uncertain.
- Studio edges come from the largest closed foreground boundary against a plain background. The 120 samples are spaced around that boundary. Thin fur, shadows, cropped toes and whiskers can displace it. The model comparison finds the nearest visible edge of a depth-isolated rendering. An adjacent limb can be closer than the anatomically corresponding point. These one-way errors do not drive the joint fit.
- Move point, Add point and Undo operate in memory. Save labels exports the edited record. Reloading restores the originals. The run table and corpus downloads describe the original annotations. Export all pairs recomputes the current record, including edits.

## What the fitting run tested

A coarse search over phase, yaw, elevation and neck carriage precedes a bounded damped least-squares fit. It uses the 3D joints projected through an orthographic camera, a single scale, a reflection for left-facing cats and two image offsets. Body direction is separate from gaze. Six AP-10K records needed a direction correction and the corresponding left and right labels were remapped. The earlier input is retained alongside the visual marks in research/review-four. In Low reach, three far-side points now carry full weight after reinspection.

The fitted build adjusts trunk length, pelvis and shoulder height, head size, neck reach, girth and a common limb-length multiplier. These dimensions stay constant through playback. The search can also tune stride, front-to-back timing, lift, step width, socket position, flexion and small contact offsets for each paw. When available, broad visual camera and head-angle estimates guide the search. Contact constraints keep the supporting feet down in the first three profiles. Low reach also has a raised far hind paw. A mounted specimen has articulation limits different from those of a moving animal.

Curves through visible guides supply the projected tail. The inverse camera transform assigns estimated depth and creates a chain of 22 links. The historical exposures share a curve derived from all six. The two occluded profile tails recede behind the body. These guides constrain what is visible, and the depth remains a hypothesis. Torso volume, paws, claws, whiskers, head, eyes, fur and bones still render from the live model.

The search gives extra weight to reliable features and penalizes extreme adjustments. The reported RMS uses a separate consistent weighting rule. Estimated points have weight 0.34, nose and foot endpoints have a 1.65 multiplier, and tail midpoint and tip have a 0.16 multiplier. Edge samples and custom pins are excluded. The fixed-neck control uses the standard build with neutral neck drop, pitch trim and tail carriage. These are in-sample residuals. Added controls and annotations can reduce them without improving generalization. The photo set is small, and a single perspective cannot determine joint depth.

## Detail review 05

Open Details.html in the local folder. Use the buttons above each row to compare matching crops. Drag to pan the photograph and both renders together. The 2880 × 1904 comparison renders use the same 1024 × 768 source coordinates as the photographs. The Geometry viewer doubles the plate dimensions at 2× zoom. For individual hairs, open Fur or Whiskers in the live model.

For these two rows the error calculation keeps the original marks and their weights. The current solve includes the extra annotations. A new landmark at each far ear and three far foreleg marks on 30 bring the total to five new anatomical marks. The two new sets of hand-marked edge samples are independent of the landmark solve. The edge columns use the median nearest silhouette gap at the larger plate size. The regular contours table uses the standard 1240 × 820 render.

| Photograph | Fixed landmarks | Weighted RMS in px | RMS excluding inferred joints in px | Edge samples | Median edge gap in px |
| --- | ---: | ---: | ---: | ---: | ---: |
| 30 · Silver | 32 | 33.71 → 29.32 | 25.57 → 18.49 | 68 | 8.96 → 6.05 |
| 31 · Cream with dark points | 20 | 72.21 → 62.51 | 57.21 → 37.12 | 66 | 26.29 → 20.56 |

- **30** uses Reach. The front feet overlap, with the far foot hovering over the ledge. The dark mantle, crown marks and chest feathering distinguish this cat from the pale kitten in 29. The near elbow is still high, the chest is too dark and the rear knees are uncertain under the coat.
- **31** uses Fold. The ankle chains rotate down toward the ground, the neck turns across the body and the ears separate asymmetrically. The large inferred knee mismatch remains in the score. Compare the shoulder and the gap between the hocks and brisket. The dark tail exits the image. Its off-screen path is estimated.
- **20** now uses Fold with a tail wrapping toward the observer. The original weighted RMS changed from 28.97 to 25.20 px. Fold increased the error on 24 and 32, which retain their prior actions. The reclining kitten in 32 still needs its own pose.

In the local package, detail/30.csv and detail/31.csv retain the raw projected positions. A blank previous far-ear value means the old version had no landmark there. The revised measurements in runs.csv include the added anatomical points. An edge sample can match a nearby whisker or a different body part. These are in-sample comparisons.

### Paws, coat and whiskers

Paws.html pairs 50 separate source photographs with representative views from the new model. Six Wikimedia images and five other close-ups show claws, pads and fur margins. The other 39 crops use different AP-10K photographs selected from a contact-sheet review. Inspect the original at full size before judging each projection. The same rendered angle appears against several photographs. These are visual comparisons only. Source records and individual observations are in paws/sources.json. Research images stay outside the app and the repository.

The contact study informed the central toe lead, outer digit setback, spread under load, fur fringes, scalloped heel and paired pad edges. A residual ridge at the knuckles and the grip around an object still need work. The live study has no force-based grasp. The two whisker passes cover root positions and curved motion, then taper and light response as the viewing angle changes. Their lengths and stiffness are estimates. Wind and moisture act through procedural guides. The hair model does not resolve individual hair collisions.

### Profile comparison

The current run evaluated 201,472 candidates on 35 fitted records, excluding the shared sequence search. Previous refers to 53fff563c. Each profile has 120 outline samples.

| Profile | Previous RMS in px | Revised RMS in px | Revised RMS as % of nose to tail root | Median outline gap in px, previous → revised |
| --- | ---: | ---: | ---: | ---: |
| Low reach | 9.51 | 9.50 | 3.07 | 2.34 → 2.23 |
| High tail | 9.84 | 9.84 | 2.84 | 3.00 → 3.50 |
| Long step | 13.02 | 13.02 | 3.01 | 3.02 → 3.09 |
| Level gaze | 8.79 | 8.80 | 2.35 | 3.55 → 3.80 |
| Outstretched paw | 19.57 | 19.59 | 2.46 | 6.57 → 6.56 |
| Vertical tail | 13.10 | 13.10 | 2.73 | 4.14 → 3.81 |
| Raised muzzle | 19.18 | 19.22 | 2.63 | 7.70 → 7.99 |
| Coming forward | 14.73 | 14.74 | 4.00 | 6.09 → 6.24 |
| Folded wrist | 13.70 | 13.71 | 2.38 | 6.09 → 5.72 |

The nine profiles have median normalized landmark error of 2.73%. Pooled median outline distance went from 4.06 to 4.17 source pixels. Resolution differs across the photos. The 19 additional AP-10K fits have 9.39% median error. 8 of 19 reach or exceed 10%. The other 330 records remain available for measurement without an automatic fit.

## Movement review

Each of the six exposures shares the same posture controls, build, camera, magnification, starting phase and phase increment. Only the crop translation differs by exposure. The camera frame spacing is fitted. No absolute time in seconds is inferred. The forefoot folds during recovery and opens on approach to contact. The rear digits trail the heel before returning under the limb. Stance anchors are expressed in world coordinates, with the camera following the body. The mounted skeleton, individual stills and shared partial stride each answer different questions.

| Height relative to near hind toe | Previous RMS in px | Revised RMS in px |
| --- | ---: | ---: |
| nose | 3.59 | 3.58 |
| withers | 3.46 | 3.46 |
| foreToe | 1.68 | 1.68 |
| elbow | 17.88 | 17.90 |
| farHindToe | 1.84 | 1.84 |
| farHock | 5.53 | 5.55 |

Review Changes.html in the local package for all 35 comparisons. Inspect the head pitch, far hind paw and folded wrist at full size. The shared walk is only a fraction of a stride. Flexion of the elbow, exact toe contact, the long-haired silhouettes, kittens, foreshortened views and deep crouches remain difficult. A sweep of 16 additional lift variants selected a 0.48 cm pulse over the first 28% of rear-paw recovery. It reduced the height residual at the far hind toe from 2.98 to 1.84 pixels on the same six exposures. The audit samples 181 phases per fitted subject, checks rigid lengths, ankle orientation, held contacts and toe clearance and compares the restored link parameters with each fitted projection. The earlier motion-variants.csv compares the preceding 16 timing variants and is retained as a historical record.

## Reproducing the measurements

Optional posture annotations choose Fold or Reach. The foregroundTail flag gives the estimated tail depth a positive direction and tailExit permits an off-frame guide. The local study/input.json contains one array entry per subject. Each entry has an ID, display title, note, group, relative image path, source rectangle, original pixel marks, inferred keys and facing sign. The optional direction array gives the lower and upper face angles and the elevation limit. The optional support array names candidate contacts. The optional viewHint contains estimated body azimuth, face azimuth and camera elevation in degrees. It enables articulated refinement. The fields coat, light and groom select the appearance. Set fitAllowed to false for reference-only records. Keep the study directory next to the generated page.

    node tests/felis-study/run.mjs .cache/felis/study/input.json .cache/felis
    node tests/felis-study/audit.mjs .cache/felis/measurements.json
    node tests/felis-plates.mjs .cache/felis
    node --test --test-concurrency=1 tests/felis.test.mjs tests/felis-study.test.mjs tests/felis-panel.test.mjs

The table generator emits 138,206 unique pairs, 1,008 joint angles, 1,214 contour errors and 204 sequence correspondences. The 16-variant comparison is archived separately. Unit coverage includes exact projected coordinates, reflection, angular degeneracy, the fixed sequence clock, ruler counts, ground contacts and neck rotation. No photograph is required to run the tests or build the simulator.

## Reference record

- Hang Yu and colleagues, [AP-10K](https://arxiv.org/abs/2108.12617), NeurIPS 2021. [LibreYOLO conversion](https://huggingface.co/datasets/LibreYOLO/ap10k-pose/blob/main/README.md) of split 1, domestic cat class 23, train and validation only. The dataset card identifies CC BY 4.0. Normalized coordinates were converted to source pixels. Image-level pose and appearance notes are new.
- Eadweard Muybridge, [Animal Locomotion, plate 716](https://www.nga.gov/artworks/220470-plate-number-716-cat-walking-change-galloping), National Gallery of Art. Six exposure rectangles reference one original scan.
- [Felis catus skeleton](https://commons.wikimedia.org/wiki/File:Felis_catus_skeleton_noBG.jpg), Kirill Tsukanov, cutout by Auge=mit, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- [Black mackerel tabby](https://commons.wikimedia.org/wiki/File:Black_mackerel_tabby_DSH_(no_background).jpg), Bhaskaranaidu, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
- The remaining studio photographs and source metadata are in the local research folder, including stock previews. No redistribution rights are assumed. The source files stay outside the repository, release and simulator assets.

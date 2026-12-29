# FELIS measurement room

Open Geometry.html from the local review folder. The first frame is the low orange tabby. Fitted subjects open side by side with shared zoom and pan. Click Overlay to superimpose the two images. The live model link transfers the proportions, posture, facing, hair length, coat and lighting. Enable Rulers to inspect distances. The yellow ruler starts at the withers and ends at the eye. The mint ruler continues to the nose. Switch to Foreleg or Hind leg and check the inside angle, then select any three marks. The original photographs stay unchanged.

## What was labeled

| Material | Subjects or frames | Marks | Use |
| --- | ---: | ---: | --- |
| Nine studio profiles | 9 | 1,369 | 289 hand-marked positions plus 120 sampled edge points per profile |
| Muybridge plate 716, top row | 6 | 204 | One partial stride, 34 marks per exposure |
| Flexed skull mount | 1 | 30 | Bony endpoints and skull angle, no motion inference |
| AP-10K domestic cat records | 349 | 3,703 | Original landmarks on 320 images plus 418 additional visual marks on 19 subjects |
| Total | 365 | 5,306 | 331 distinct source files |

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

For subjects with a tail, curves through visible guides supply its projection. The inverse camera transform assigns estimated depth and creates a chain of 22 links. The historical exposures share a curve derived from all six. The two occluded profile tails recede behind the body. These guides constrain what is visible, and the depth remains a hypothesis. Torso volume, paws, claws, whiskers, head, eyes, fur and bones still render from the live model.

The search gives extra weight to reliable features and penalizes extreme adjustments. The reported RMS uses a separate consistent weighting rule. Estimated points have weight 0.34, nose and foot endpoints have a 1.65 multiplier, and tail midpoint and tip have a 0.16 multiplier. Edge samples and custom pins are excluded. The fixed-neck control uses the standard build with neutral neck drop, pitch trim and tail carriage. These are in-sample residuals. Added controls and annotations can reduce them without improving generalization. The photo set is small, and a single perspective cannot determine joint depth.

## At the water’s edge · Review 10

Open Smooth.html in the local review folder. Compare 09 plays the earlier 48 fps films beside the new 60 fps films. When paused, the older camera selects its nearest frame. The two poses coincide in time at each tongue contact. The original player remains at Drink.html. Start with the wide shot, then select Raised paw and Inspect 3D. Drag across the cat to see the supporting legs from the opposite bank. In the film, First lap switches to the close-up. Step forward three frames for the water column. Both cameras and the inspector use the same clock. The upper lip trace, foot markers and exported frame data refer to the model.

| Moment | Time in seconds | What to check |
| --- | ---: | --- |
| Three-paw pause | 1.750 | Right wrist folded, toes suspended, other paws braced |
| Final placement | 2.310 | The right forepaw settles short of the lip of the rock |
| Lean | 2.938 | Shoulders descend farther than the hips |
| First water contact | 3.875 | The curled tongue reaches the pool with the nose clear |
| First withdrawal | 3.925 | A short water column follows the tip |
| Swallow | 5.917 | Head lifting while all four pads remain down |

During the approach a symmetric five-sample average at 28 ms intervals damps head bounce without changing the gait clock. The neck eases into the dip, and the eyes narrow once as the muzzle settles. At contact the upper lip sits 18.75 mm above the surface, down from 22.75 mm in 09. This is vertical clearance rather than anatomical tongue length. The tip reaches zero vertical speed and acceleration as it turns at the waterline. The water ring builds over 30 ms and the reflected silhouette uses bilinear sampling.

The nominal bank ends 18.9 cm ahead of the stopped body origin. The shelf and pool levels differ by 1.35 cm. The terminal step plan moves each last footprint during its swing and holds the planted pad at a fixed world coordinate. The wrist, hock, elbow and knee are solved again after the shift. The shoulders settle before the first drink. A separate tail clock continues during the pause. The test samples 1,501 instants at 240 Hz, including both endpoints, for contact changes, segment lengths, nose clearance and the seven tongue contacts. The foothold test uses the nominal bank edge. It excludes surface roughness, individual hairs and ornamental stones.

The [streamside Bengal photograph](https://www.meowingtons.com/blogs/lolcats/fun-bengal-cat-facts) informed the lifted haunches and low shoulders. The [MIT account of feline lapping](https://news.mit.edu/2010/cat-lapping-1112) informed the curled tongue, surface touch and roughly four laps per second. The durations, paw placement, body proportions and reach are animation choices. No photograph is embedded. The water column, ripples and approximate reflection are visual effects in a separate offline study. There is no fluid solver, weight sensor, full-body motion capture or connection to the live waterfall here.

Run `node tests/felis-drink.mjs .cache/felis-bank` from the checkout with FFmpeg and libx264 installed. Use an empty output directory for a full render. The generator writes Smooth.html and drink10 with 375 wide frames and 188 close-up frames at 1280 × 720 and 60 fps in two silent movies, plus a local model bundle and frame data. The optional comparison uses Drink.html and drink09 from revision 80200e3ea in the same folder. For player-only changes with the same model and previously rendered films, append `--viewer`. The close-up begins at wide frame 187 counting from zero. Each pose uses the exposure midpoint, (frame + 0.5) / 60 seconds. The tips meet the pool at frames 232 through 322, spaced 15 frames apart. Frame data stores times in seconds, distances in centimetres, projected points as fractions of the viewport and the upper lip height in the chin field.

## Stride review 08

Open Motion.html in the local review folder. Walk uses the shared build from 11–16. Stalk uses a standard adult. Both compare d3a796bf6 with the revised motion. Inspect elbow and Inspect toe lift stop at the same instant on both sides. Use the arrow keys to step or select negative speed to reverse. Joints shows the near limbs in mint, the opposite limbs in amber and floor ticks spaced one sixteenth of a stride apart. Live studio opens the revised 3D model at the selected phase. Focus.html and the original studio retain review 07.

The shoulder and hip now ease toward their reach limits before the joint straightens. The chest settles after forepaw contact and the head follows with a smaller dip. The stalk has less vertical movement. During recovery the wrist curls more gradually and the lift accounts for the outside of the toe bed. Both loops use 60 procedural frames per stride with the same camera, clock and coat within each pair. They hold breathing, ear twitches, wind, strand time and tail pose relative to the hips steady. The studio runs these separately.

| Test | 07 | 08 |
| --- | ---: | ---: |
| Walk, largest right elbow angle change per 1/240 stride | 8.89° | 2.88° |
| Walk, largest left elbow angle change per 1/240 stride | 8.19° | 2.89° |
| Stalk, mid-swing samples touching the floor, all four paws | 30 / 184 | 0 / 184 |
| Mean of the six landmark RMS errors at the fixed 07 registration | 10.40 px | 10.57 px |
| Mean absolute error in foreleg gap at the ten heights in 11 | 1.8 px | 1.8 px |

The CSV in motion08/checks.csv samples each limb 240 times per stride. The elbow measurement uses the internal 3D angle from shoulder through elbow to wrist, including the change across the loop boundary. Stalk clearance uses the lowest vertex of the body-view leg mesh above its 0.08 cm floor. Count a touch within 0.01 mm of the floor between 14% and 80% of swing, allowing toe roll near takeoff and landing. The smallest gaps there were 2.18 mm in front and 2.80 mm behind on the revised model. These are consecutive samples in model units. Hair, claws and the separate close-up paw geometry are excluded.

The six photographs span only part of the walk. The elbow reversal and the stalk lie outside that evidence. The slightly higher landmark error uses identical labels, camera, scale, translations, build and fitted times without refitting. Both inner edges in 11 stayed unchanged at all ten measured heights. The audit of the 35 fitted records checked 6,335 poses and 18,743 consecutive stance intervals. The pad anchors held their world positions within 0.0001 cm. These checks do not measure ground forces or validate the entire stride against a real animal.

## Pose review 07

Open Focus.html to compare the photograph, the render from 390d9dfe2 and the model from d3a796bf6. In 11, select Foreleg gap. The slider moves all three rulers between the inner edges of the planted leg and the raised paw. Use the arrow keys to follow the landing through 16. Whole and Detail switch between the complete frame and a matched crop. Changes.html covers all 35 fitted records.

The torso surface stops inside the upper legs. Each lower limb now has a separate mesh from the elbow or stifle through the toes. Its taper, toe spread, fur direction and markings follow the limb. A soft shadow helps distinguish the nearer leg at a crossing. The wrist yields as weight passes over the front pad. The palm stays anchored during stance. Close-up views retain separate pads, claws and dewclaws.

| Foreleg spacing in 11, source px | Photograph | Review 06 | Review 07 |
| --- | ---: | ---: | ---: |
| At row 400 | 21 | 14 | 21 |
| Mean over ten rows | 20.5 | 13.3 | 19.3 |
| Mean absolute difference from photo | — | 7.2 | 1.8 |
| Largest absolute difference | — | 10 | 6 |

At rows 384 through 420 in steps of four, each ruler spans the two facing foreground samples. The local package includes research/review-seven/gap.csv and method.txt with the thresholds and raw readings. Fur, lighting and the printed grid affect the estimated edges. Row 416 remains six pixels too narrow. These ten rows describe the same photograph used during refinement. They cannot establish how the legs separate in depth or how closely a complete stride matches.

The mean of the six shared-fit landmark RMS values moved from 10.39 to 10.40 px. The nine profile studies retained a median normalized landmark error of 2.73%, and the pooled median silhouette gap changed from 4.32 to 4.26 px. At higher magnification the median outline gap rose from 5.80 to 6.29 px for 30 and fell from 15.66 to 15.53 px for 31. Their landmark scores were unchanged. The motion audit sampled 6,335 poses and 25,340 limbs, including 18,743 consecutive planted intervals. Additional tests inspect the mesh at narrow track widths and the rendered gap from both sides.

## Historical pose review 06

Review 06 compared the render from 89973c271 with 390d9dfe2. The first crop follows the suspended front paw on the right of 11. Step through 12–16 using the arrow keys. Whole shows the entire frame and Detail restores the selected crop. The same control works on all 17 frames in this review. The complete gallery in Changes.html includes the other 18 subjects. All photos remain local.

In review 06 the standing rig began to glide the scapula to support the carpus. The wrist and paw form one continuous surface at body scale. Four toe endpoints still drive the common mound, while the sole, forepaw, hock, hind paw and low underside views expose the individual pads. The toes rotate with the paw through recovery. The macro studies still expose the dewclaw, carpal pad and retractable claws.

| Study | Larger of the two forearm inclinations, degrees | Mean front wrist, pad and toe error, px |
| --- | ---: | ---: |
| 17 | 45.84 → 6.97 | 8.11 → 8.26 |
| 18 | 47.82 → 6.91 | 11.07 → 10.51 |
| 26 | 70.07 → 6.91 | 10.44 → 10.96 |
| 34 | 52.87 → 6.93 | 11.37 → 9.64 |

The inclination measures the model elbow-to-wrist line from vertical in its sagittal plane. The narrow range follows from a support constraint. It is an artistic choice for the standing studies. The last column averages distances to the available photo marks on both forelimbs. 18 has four marks and the others have six. The two measurements answer different questions. The changes retain some projection error to keep the supporting joints aligned. The local file research/review-six/wrists.csv breaks the results down by side.

- 23 has a shorter face, a fuller head and an upward tail guide at the image boundary. Skull depth applies to the same local frame for the eyes, ears, whisker roots, jaw, fur and skull.
- 24 uses Sniff, with planted feet, a low neck, sideways search and clearance at the nose and chin. The forepaw at image right is now labeled as the far forepaw. Reinspection located both ears. The still supplies a position, while the duration and sweep of the motion are estimates.
- 28 has a short visible plume above the head. Depth behind the head is estimated. The projection is strongly foreshortened.
- 30 has a smaller nose, rounder lid opening and revised crown, cheek and ruff shading. The near elbow and the lower end of the tail still miss the sill.
- 31 has a rounder lumbar contour and a broader thigh covering the folded hock. The tail exits left. Its depth is estimated. The far shoulder still stands out, and the chest sits low.
- 32 uses Cradle for the lower-left kitten in 40625-1. The back rounds over the pelvis and both forepaws are raised without ground contact shadows. The lap obscures the hind paws. The newly marked far ear is visible, and the hind pad is now flagged as inferred. The second kitten in 40625-2 keeps its own pose.
- 35 explicitly ends the model at the sacral anchor in both fits. The image gives no evidence for a projecting tail. Its breed is unknown. The back remains flatter than the reference.

The detail pass compared the same landmarks and the same edge samples in both versions. The median nearest-edge distance was measured at the larger plate size. The original rows are preserved in research/review-seven/previous-30.csv and previous-31.csv. Sampling near a whisker or a different limb can underestimate the contour gap.

| Study | Marks | Weighted RMS in px | Excluding inferred joints in px | Edge samples | Median outline gap in px |
| --- | ---: | ---: | ---: | ---: | ---: |
| 30 | 36 | 27.61 → 27.64 | 17.56 → 17.68 | 68 | 6.05 → 5.80 |
| 31 | 21 | 61.79 → 61.29 | 37.77 → 37.00 | 66 | 20.56 → 15.66 |

The nine profiles retain 2.73% median normalized landmark error. Their pooled median outline gap increased from 4.17 to 4.32 source pixels. The median across 19 AP-10K fits is 8.40%, with seven at or above 10%. Labels changed in 24 and 32, so those two fits have different evaluation sets. The sample contains 35 fits and 330 reference-only records. The motion audit sampled 6,335 poses and 25,340 limbs. No hock inversion, length violation or abrupt joint displacement was detected at the sampled phases. The motion checks cover joint centers and toe landmarks. They cannot certify the full fur silhouette or unseen anatomy.

## Historical detail review 05

The first detailed pass compared 53fff563c with 89973c271. Drag to pan the photograph and both renders together. The 2880 × 1904 comparison renders use the same 1024 × 768 source coordinates as the photographs. The Geometry viewer doubles the plate dimensions at 2× zoom. For individual hairs, open Fur or Whiskers in the live model.

For these two rows the error calculation keeps the original marks and their weights. The later solve in that pass included the extra annotations. A new landmark at each far ear and three far foreleg marks on 30 bring the total to five new anatomical marks. The two new sets of hand-marked edge samples are independent of the landmark solve. The edge columns use the median nearest silhouette gap at the larger plate size. The regular contours table uses the standard 1240 × 820 render.

| Photograph | Fixed landmarks | Weighted RMS in px | RMS excluding inferred joints in px | Edge samples | Median edge gap in px |
| --- | ---: | ---: | ---: | ---: | ---: |
| 30 · Silver | 32 | 33.71 → 29.32 | 25.57 → 18.49 | 68 | 8.96 → 6.05 |
| 31 · Cream with dark points | 20 | 72.21 → 62.51 | 57.21 → 37.12 | 66 | 26.29 → 20.56 |

- **30** uses Reach. The front feet overlap, with the far foot hovering over the ledge. The dark mantle, crown marks and chest feathering distinguish this cat from the pale kitten in 29. The near elbow is still high, the chest is too dark and the rear knees are uncertain under the coat.
- **31** uses Fold. The ankle chains rotate down toward the ground, the neck turns across the body and the ears separate asymmetrically. The large inferred knee mismatch remains in the score. Compare the shoulder and the gap between the hocks and brisket. The dark tail exits the image. Its off-screen path is estimated.
- **20** now uses Fold with a tail wrapping toward the observer. The original weighted RMS changed from 28.97 to 25.20 px. Fold increased the error on 24 and 32, so those poses were addressed separately in review 06.

In the local package, research/review-six/previous-30.csv and previous-31.csv retain the raw projected positions from review 05. A blank previous far-ear value means the old version had no landmark there. The revised measurements in runs.csv include the added anatomical points. An edge sample can match a nearby whisker or a different body part. These are in-sample comparisons.

### Paws, coat and whiskers

Paws.html pairs 50 separate source photographs with representative views from the new model. Six Wikimedia images and five other close-ups show claws, pads and fur margins. The other 39 crops use different AP-10K photographs selected from a contact-sheet review. Inspect the original at full size before judging each projection. The same rendered angle appears against several photographs. These are visual comparisons only. Source records and individual observations are in paws/sources.json. Research images stay outside the app and the repository.

The contact study informed the central toe lead, outer digit setback, spread under load, fur fringes, scalloped heel and paired pad edges. A residual ridge at the knuckles and the grip around an object still need work. The live study has no force-based grasp. The two whisker passes cover root positions and curved motion, then taper and light response as the viewing angle changes. Their lengths and stiffness are estimates. Wind and moisture act through procedural guides. The hair model does not resolve individual hair collisions.

### Profile comparison

Review 05 evaluated 201,472 candidates on 35 fitted records, excluding the shared sequence search. Previous refers to 53fff563c. Each profile has 120 outline samples.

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

Optional posture annotations choose Fold, Reach, Cradle or Sniff. The tailless flag keeps the sacral anchor only. The optional faceDepth scales the forward axis of the skull from 0.8 to 1.15. The headHint and pitchHint fields guide head size relative to the adult rig and pitch trim in degrees. The foregroundTail flag gives the estimated tail depth a positive direction and tailExit permits an off-frame guide. The local study/input.json contains one array entry per subject. Each entry has an ID, display title, note, group, relative image path, source rectangle, original pixel marks, inferred keys and facing sign. The optional direction array gives the lower and upper face angles and the elevation limit. The optional support array names candidate contacts. The optional viewHint contains estimated body azimuth, face azimuth and camera elevation in degrees. It enables articulated refinement. The fields coat, light and groom select the appearance. Set fitAllowed to false for reference-only records. Keep the study directory next to the generated page.

    node tests/felis-study/run.mjs .cache/felis/study/input.json .cache/felis
    node tests/felis-study/audit.mjs .cache/felis/measurements.json
    node tests/felis-plates.mjs .cache/felis
    node --test --test-concurrency=1 tests/felis.test.mjs tests/felis-study.test.mjs tests/felis-panel.test.mjs

The table generator emits 138,249 unique pairs, 1,007 joint angles, 1,214 contour errors and 204 sequence correspondences. The 16-variant comparison is archived separately. Unit coverage includes exact projected coordinates, reflection, angular degeneracy, the fixed sequence clock, ruler counts, ground contacts and neck rotation. No photograph is required to run the tests or build the simulator.

## Reference record

- Hang Yu and colleagues, [AP-10K](https://arxiv.org/abs/2108.12617), NeurIPS 2021. [LibreYOLO conversion](https://huggingface.co/datasets/LibreYOLO/ap10k-pose/blob/main/README.md) of split 1, domestic cat class 23, train and validation only. The dataset card identifies CC BY 4.0. Normalized coordinates were converted to source pixels. Image-level pose and appearance notes are new.
- Eadweard Muybridge, [Animal Locomotion, plate 716](https://www.nga.gov/artworks/220470-plate-number-716-cat-walking-change-galloping), National Gallery of Art. Six exposure rectangles reference one original scan.
- [Felis catus skeleton](https://commons.wikimedia.org/wiki/File:Felis_catus_skeleton_noBG.jpg), Kirill Tsukanov, cutout by Auge=mit, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- [Black mackerel tabby](https://commons.wikimedia.org/wiki/File:Black_mackerel_tabby_DSH_(no_background).jpg), Bhaskaranaidu, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
- The remaining studio photographs and source metadata are in the local research folder, including stock previews. No redistribution rights are assumed. The source files stay outside the repository, release and simulator assets.

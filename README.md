# Refraction at the first visible surface

On a deep pool the depth march can visit many points before it sees solid ground. The slower part of tracing is then repeated across much of the screen. In this test we keep the original ray path and take advantage of the two textures available at each projected position. The same check runs during bisection.

## Research and implementation

[Mayer, Assarsson and Sintorn, JCGT 2026](https://jcgt.org/published/0015/01/03/) use the local surface plane to seek a refraction intersection. Their discussion of discontinuities matters in WaterfallSim. A jump can find a valid point on the pool floor while missing a nearer post. The first draft restricted the guess to the initial crossing. The extra guard work cancelled the benefit of fewer refinement reads in the earlier 4090 experiment.

[McGuire and Mara, JCGT](https://jcgt.org/published/0003/04/04/) describe traversal that accounts for screen pixel coverage. Here the visual reference is the existing quadratic sample sequence, which can already miss thin features. We preserved it so the timing experiment could isolate the cost of the same intersection decisions.

[NVIDIA’s GPU profiling study](https://developer.nvidia.com/blog/the-peak-performance-analysis-method-for-optimizing-any-gpu-workload/) suggests grouping independent texture requests inside a dynamic march. [Intel’s Xe-LP guide](https://www.intel.com/content/www/us/en/developer/articles/guide/lp-api-developer-optimization-guide.html) also discusses dependencies between texture samples. I tried two and four depth taps at a time, speculative bisection, and fetching the floating-ice marker with depth. Two variants that clamped projected coordinates before reconstructing the hit changed one hit flag in 262,144 trials. I dropped them. Issuing the material read at each existing point was the simplest candidate with a repeatable gain. Only the integer texel index is clamped so the outermost right or bottom edge still addresses the final texel.

The old short circuit could skip an opaque-texture fetch when the ray was in front. The new helper exposes both fetches to the compiler. It permits overlap and can increase bandwidth use. There were no hardware stall counters in this experiment. Screen-space misses, the reach, bisection counts, positive hits on solid objects, and the decision to pass through floating ice stay in place.

## Measurement

Vast RTX 4090, driver 580.178.04, native Dawn on Vulkan, Node 24.22.2, 24 decoded atlas layers. Compared 066058c1e and 015cb550c. Four renderers on one device in repeating A, B, A, B order. The first slot rotates each frame. After frame zero and 24 warm frames, each renderer contributes 160 measured frames at 1920 × 1080, two simulation ticks per frame. The same settings and cameras run on all four. The tables use the mean of all 320 pool pass timestamps per revision per case, without dropping outliers. A block contains 16 successive frame numbers on all four renderers. Positive savings indicate faster pool rendering. These blocks share a workload and device, so they are a consistency check.

| Scene and framing | 1.18 ms | PR ms | Time saved | Blocks faster |
| --- | ---: | ---: | ---: | ---: |
| Hidden Sanctuary, close | 1.6218 | 1.5913 | +1.88% | 10/10 |
| Close, Ultra at ray level 3 | 4.0604 | 4.0202 | +0.99% | 10/10 |
| Close, 0.8 m basin | 1.5686 | 1.5612 | +0.47% | 10/10 |
| Close, 7 m basin | 1.7766 | 1.6617 | +6.47% | 10/10 |
| Hidden Sanctuary, opening | 0.5958 | 0.5968 | -0.17% | 4/10 |
| Close, Low at ray level 1 | 1.3812 | 1.3875 | -0.46% | 1/10 |
| Opening, tracing off | 0.5460 | 0.5472 | -0.23% | 3/10 |
| After the Test Card, level floor | 0.3244 | 0.3236 | +0.25% | 6/10 |
| After the Test Card | 0.2861 | 0.2802 | +2.08% | 8/10 |
| Sky Left on the Floor, level floor | 0.2269 | 0.2304 | -1.53% | 2/10 |
| Sky Left on the Floor | 0.1794 | 0.1778 | +0.91% | 6/10 |

The largest effect was a 0.115 ms reduction on the deep close-up. The median whole GPU frame there went from 7.406 to 7.274 ms in both copies. The unedited Hidden Sanctuary view held at 7.733 ms. Small views and the tracing-off control show differences around the timing noise floor. Individual timestamps on this device advance in 0.065536 ms increments. Low and the level-floor view of Sky Left were slightly slower on average. The measurements support a modest improvement when deep water covers much of the frame. No mobile GPU was measured. A follow-up should measure texture bandwidth and elapsed pass time on tile-based hardware before extending eager reads to other passes.

## Repeat

Use sibling source directories named base and final at the revisions above. Install dependencies in both and set CASCADE_DAWN and CASCADE_MAPS as for the project's native comparison. Use the parent directory as the working directory. The scripts on this evidence branch are isolated diagnostics. The time series contains only GPU timings, patch settings and frame summaries.

```sh
cp bench.mjs review.mjs base/tests/
mkdir -p out
bash measure
node oracle.mjs final
node edge.mjs
bash compare
```

The synthetic comparison executes the old and new WGSL search in one shader, using deterministic depth fields and ice masks. The rays cover all four levels and changing sample budgets. 108,360 of 262,144 rays hit. The hit flag and both coordinates matched exactly for every ray. Both searches see the same generated inputs. The separate edge check uses the real ice reader against a two-by-two RGBA16Float texture at each corner and the final row and column. The 40-case checked-in test uses an analytic reference for the floor, a post, floating ice, an exhausted march and a ray leaving the screen.

Captures use High, a fixed simulation time of 3.17 seconds and frame 8 with no simulation steps. The narrow view changes the aspect ratio on the same desktop GPU. Scene 0 is a close-up of Hidden Sanctuary. Scenes 259, 392 and 444 are After the Test Card, Sky Left on the Floor and Make a Wish. Timings come from separate moving sequences.

For the separate copy-by-copy check, run `bash texture-tests`. The stock render-pairs harness compared 517 final and intermediate texture readbacks with no differences. This includes both basin depths, tracing off, two floor views, the frozen lake, and the eight interleaved Photo samples. These comparisons freeze simulation time. The moving performance runs use GPU timestamps without an image equivalence assertion.

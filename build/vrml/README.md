# Models from the early 3D web

**An early web expedition** · *These buildings predate several of our rocks. Please close the portal when you leave.*

[![Stone steps and flowering vines frame the drop at Orchid Gate](../../docs/postcards/orchid-gate.webp)](https://thewaterfall.co/#p=v8nce9)

[Open Orchid Gate](https://thewaterfall.co/#p=v8nce9) · [Full size](../../docs/postcards/orchid-gate.webp)

Pick a model below and follow its geometry back to the original example. Keep the source notes beside any conversion.

[Temple.wrl](Temple.wrl) · [Column.wrl](Column.wrl) · [TowerPart.wrl](TowerPart.wrl)

## Through the portal

| **Framing** | **Tour** |
| --- | --- |
| [![An early web expedition · Framing](../../docs/reviews/wrlds/framing.webp)](../../docs/reviews/wrlds/framing.webp) | [![An early web expedition · Tour](../../docs/reviews/wrlds/tour.webp)](../../docs/reviews/wrlds/tour.webp) |

These examples come from the [SIGGRAPH 98 course](https://www.web3d.org/x3d/content/examples/Vrml2Sourcebook/Siggraph98Course/index.html)
in the Web3D VRML 2 Sourcebook. The WRL files here are the archive’s VRML97 exports, which include the authors, translation history and references to the originals.
[Temple.wrl](Temple.wrl) retains only the building layout and metadata. See the [Web3D notice](../../packages/waterfall-core/public/THIRD-PARTY-NOTICES.txt) for credits and license terms.

| Source | What WRLDS.WRL uses |
| --- | --- |
| [Vault](Vault.wrl), [Column](Column.wrl), [Temple](Temple.wrl) | Quarter vault, rib and capital meshes, column parts and cross layout. The outer bays are lower and shorter to leave room for the sphere animation. |
| [TowerPart](TowerPart.wrl) | Arches and piers repeated around eight sides of each loggia. |
| [Windmill](Windmill.wrl) | Mill door mesh. A new circular beacon room shares the simulator’s articulated sails, dock and shaft. |
| [Space2](Space2.wrl) | The eight transforms that give the spacecraft its swept wings, canopy, pods and tail. |
| [GlowDoor](GlowDoor.wrl), [Tread](Tread.wrl) | Door, handle, step dimensions and finials. The steps lead to a moving light above the water. |

Run `node build/vrml/extract.mjs` to regenerate `packages/waterfall-core/src/gpu/course-data.ts`.
This is a numeric extractor for these particular files. The runtime uses the resulting geometry and local surface shaders.
It never follows external URLs or loads scripts, artwork or audio from the examples.

---

[↑ build](../README.md) · [Postcards](../../docs/postcards/README.md) · [WaterfallSim](../../README.md)

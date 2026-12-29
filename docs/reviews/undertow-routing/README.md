# Mixer and effects review

## Layout

These are Lit panels in muted desktop Chrome with software rendering. Each pair uses the same settings, available panel width, font scaling and device pixel ratio. Measurements use CSS pixels. The screenshot bounds sometimes round out by one pixel.

| Panel | 960 px before | 960 px after | 390 px before | 390 px after |
| --- | ---: | ---: | ---: | ---: |
| Undertow controls | 1,033 | 745 | 1,981 | 1,070 |
| Undertow routes | 2,660 | 477 Main or 657 per band | 4,998 | 785 Main or 1,113 per band |
| Riptide | 1,138 | 1,048 | 2,232 | 2,016 |
| FUMAR0LE | 921 | 839 | 1,544 | 1,443 |

The original route view stacked every control and its destinations. The new main page has 12 destinations. Each band has 20. The Used list grows with the number connected. That list can still get long in a heavily modulated scene.

- At 960 px, the three split dial centers are at 245.78, 479.98 and 714.19 px. Wet, Pan and Level have 73.84 px between centers on the first band.
- At 390 px, the split centers are at 70.33, 194.98 and 319.66 px. The three smaller dials have 61 px between centers. The four band columns become two and then one below 366 px.
- The window title controls and the device actions have at least 4 px between adjacent hit areas at 320, 390 and 960 px. The 242 px rack uses 2 px between device actions. At 390 px a rack header takes 69 px with a mouse and 95 px under touch emulation.
- Checked panel overflow at 242, 270, 320, 366, 390, 485, 620, 750, 780 and 960 px. Separate FUMAR0LE coverage includes ten widths from 242 through 890 px.

## Walkthrough

- [x] Turn Undertow around, open Band 2, connect A to Gain, and find it in Used. All 92 distinct addresses are present across Main and the four bands. Reduced motion switches directly.
- [x] Return to the engraved face and switch all four bands between Drive, Shape, Gate and Feedback. Saved scenes keep the same controls and ranges.
- [x] Open the waterfall menu on Riptide and compare all nine routings. Change a filter, the circuit and the transfer curve. The curve previews use the DSP function at the live Shape setting.
- [x] Choose a vent shape, slope, sweep and turn length on FUMAR0LE. A change to the saved slope works even while the live shape is moving.
- [x] Toggle Used routes in a window, then override just one device. Unconnected rows hide and the dials stay editable.
- [x] Reorder with the arrows, Home, a mouse drag and an emulated touch drag. Escape cancels the pending drop. Fixed units keep their positions.
- [x] Drag limiter input gain by 30 px from zero and measure +6 dB. The limiter uses 150 px for a full normal drag, up from 130. Shift keeps the 880 px fine setting.

## Pictures

| Surface | Wide | Narrow |
| --- | --- | --- |
| Controls | [Before](before-undertow-960.jpg) · [After](after-undertow-960.jpg) | [Before](before-undertow-390.jpg) · [After](after-undertow-390.jpg) |
| Routes | [Before](before-routes-960.jpg) · [Main](after-routes-960.jpg) · [Band](after-band-960.jpg) | [Before](before-routes-390.jpg) · [Main](after-routes-390.jpg) · [Band](after-band-390.jpg) |
| Riptide | [Before](before-riptide-960.jpg) · [After](after-riptide-960.jpg) | [Before](before-riptide-390.jpg) · [After](after-riptide-390.jpg) |
| FUMAR0LE | [Before](before-fumarole-960.jpg) · [After](after-fumarole-960.jpg) | [Before](before-fumarole-390.jpg) · [After](after-fumarole-390.jpg) |
| Title bars | [Rack](after-rack-960.jpg) | [Rack](after-rack-390.jpg) · [Touch](after-touch-390.jpg) |

![Paths](Route.png) ![Circuits](Circuit.png) ![Bends](Curve.png)
![Filter](filter.png) ![Vents](vent.png) ![Timing](pulses.png)

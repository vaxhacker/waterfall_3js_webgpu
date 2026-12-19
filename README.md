[![Cascɐdè • Waterfall simulator • WebGPU and Three.js](public/social.jpg)](https://vaxhacker.github.io/waterfall_3js_webgpu/)

# Cascɐdè

**[Play Cascɐdè in your browser](https://vaxhacker.github.io/waterfall_3js_webgpu/)** · [Source on GitHub](https://github.com/vaxhacker/waterfall_3js_webgpu) · [AGPL v3](LICENSE) · [World falls](#world-falls) · [Impossible atlas](#impossible-atlas) · [Three original tours](#three-original-tours) · [Performance](#startup-and-frame-budget)

Sculpt a river, skip a stone and pause the splash to fly between the drops. This real-time waterfall simulator uses strict TypeScript, Three.js, WebGPU and Lit. It opens in **Hidden Sanctuary**. The library holds 228 scenes in 29 categories, including 173 using Ultra photorealistic shading.

[All 228 scenes](renders/Gallery.webp) · [Hidden Sanctuary at 4K](renders/Hidden-Sanctuary-4K.webp) · [Ember Grotto](renders/Ember-Grotto.webp) · [Hidden Sanctuary at 16K](renders/Hidden-Sanctuary-16K.webp) · [Feature checklist](FEATURES.md) · [Release checklist](RELEASE-CHECKLIST.md)

**For a one-minute demo**, press **F** or click **Showcase**. Seven live shots take you from an imaginary Grand Canyon spillway to an aurora. Click, scroll or press a key to return to the controls. To change the sequence, choose **Showcase** in the tour editor. For music, enable **Sound** before starting. Some other tours include lightning and flashing effects.

[![A winding mountain river crossing a mossy lip into a white curtain](renders/Headwaters.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEOgjAURdGtkDf-NKXWVjt0Bc4Jg59aoLERUorGEPZuJHd0ktviFvoph6qMobqn9TUE0LbThsJ5CAWuraWwik7iqqjW4qI6wpc_cFIYQ5hj8eMf2hAyP-K6wDVWNNqeCbyWCa7ntASCT5N_wkkC5xzfnODkTvLoWLofs4kppA)

## Start at the brink

[Before the Plunge](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEOgjAURdGtkDf-NKXWVjt0Bc4Jg59aoLERUorGEPZuJHd0ktviFvoph6qMobqn9TUE0LbThsJ5CAWuraWwik7iqqjW4qI6wpc_cFIYQ5hj8eMf2hAyP-K6wDVWNNqeCbyWCa7ntASCT5N_wkkC5xzfnODkTvLoWLofs4kppA) is a good place to see how the water connects. Orbit past the lip, then open **Fluid → Upstream river**. Try **Quiet bend**, **Alpine run** and **Flood tide**. Each button frames the headwaters. In linked mode, discharge passes through the same lip and upstream speed follows `v = Q / (width × depth)`. Unlink to change velocity, chop, turbulence and foam upstream without changing the fall. Keep the switch off for a spring-fed scene.

## World falls

[Niagara](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdikEKwjAUBa9S3vo3xDZWyAHElRcoXXxibIOByE-qSOm53HsyaZnVDNPjGnhk4er3rS5Jss9T8tWZY8ygZaUFhWX0BbavtTo11Kq2o7pRZiB8-A2rt4BnKG7axBiC8C3MGfbQqSOB55Jg7xyzJ7iY3ANWE1gkvDjC6pX0zr4Mf04_LLc) · [Victoria Falls](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEKwjAQBdCryF9Ph0lUtHMAj-CmdDHEqsFAJEkVKb27UN72DbjG0HKJtrtYShW0rLSgWXlMDTp0wj15dmfqHJ9Gws--0E7YHQjv2MITKizeE4rd4lyhbs_9kWBzy9C7pToRQsrhBRWClRI_lqCykmy2Mv4B5fsoOA) · [Multnomah](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdyk0KwjAQhuGryLeeholEqjmAO09QuhhitcHRlvwoUnp3sbyrB94Ol6rlNT1l3J1FNYOWlRYUSfehwHcNmxPtjT1SY03bE77ygWdj7YEwxxLGv7h1hCTXWDO8dcYRpJYJ_iaaB0LQKTzgmSApxbcoPK_EW9vS_wADCih_) · [Latourell](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdyk0KwjAQBtCryLeehDQi1TmAq96gdDHEqMGBSH4UKb27UN72zZik5V6i6uEqqhW0brSiSXnEBp6NsxfydjiTGey4EH7yBRtn_ZHwTi08wc76kVDklnoFDyeC9JbBd9EaCUFzeIEdQUpJH1Gw28jt9rL8AZqmJ-Y)

![Niagara viewed from the river bend, a misty Victoria curtain, Multnomah's bridge and the basalt wall at Latourell](renders/World-Falls.webp)

All 20 **World falls** interpret real places at the scale of the simulator. Each uses the same 6.48 m drop. The broad curtain and spray take cues from [Mosi-oa-Tunya / Victoria Falls](https://whc.unesco.org/en/list/509). Try the Oregon scenes for the two-tier bridge view and the narrow column-lined plunge.

Choose **Twenty falls** to visit them in sequence. Look for the spreading lip at [Iguazú](https://whc.unesco.org/en/list/303), the high, narrow [Yosemite plunge](https://www.nps.gov/yose/planyourvisit/waterfalls.htm), and the shallow terraces at Plitvice. Each image below corresponds to a link in reading order.

![Sixteen more interpretations of real waterfalls, from Iguazú to Shoshone](renders/World-Tour.webp)

[Iguazú Falls](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdyk0KwjAQhuGryLeeholEqnMAwTOULoZYazBQyY-ipRdz68XE8q4eeDucxqrv72dz1BgzaF5oRtE0DgXSNWwOtDV2T401bU946RPCxtod4R6Kv_7FrSMkPYeaIdYZR9BaJshFYx4IPk7-BmGCphQeGiG8EK-tS_8D3_coRw) · [Angel Falls](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEKwjAQBdCryF9PwiQq2tm58RKliyHGGgxWklSR0rsL5W1fj8trjHl31ZwraFlpQdMyxgbpDduOvHVnMs6eBsJPvxDD1h0I79TCA8KWvScUvaW5QtzedkeCzm2C3DXXSAh5Ck8IE7SU9NEM4ZV4s5XhDy_ZJt4) · [Yosemite Falls](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEKwjAQBdCryF9PwiQq2jmAd5DSxRCjBiMtSapI6d2F8ravx3Ws8Z1a3F005wpaVlrQtDxig_SGbUfeujMZZ08D4adfiGHrDoQptfCEsGXvCUVvaa4Qt7fdkaBzGyF3zTUSQh7DC8IELSV9NEN4Jd5sZfgD7TsoRg) · [Kaieteur Falls](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdyk0KwjAQhuGryLeeholEqnMANx6hdDHEqMFAJT9KKb27tLyrB94BN42hhpYPV02pgJaVFlTNz1AhQ8fmQkdjz9RZ04-EWX8QNtaeCJ9Y_WsT946Q9R5bgVhnHEFbnSAPTSUQfJr8G8IEzTl-NUF4Jd7bl_EPwWAoBA) · [Skógafoss](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdik0KgzAQRu_yrccwEYp1rtGluBhSf4KBlCRainiqHqEXK8pbPd7r8Fh-30nHmDNoP2hH0TQNBdJVbFqqjb1TZU3TEz76hrCx9kZ4-eLm0-qGkPTp1ww5g64lQkYNeSC4EN0CYYKm5DcNED6IL66l_wMJ-ybc) · [Dettifoss](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdisEKgzAQBf_lndewEYrtnvsX4mFJYxsaSElWSxH_vShzGmZG3KNZmktroG2nDab1GQ0yduxu1Dt_pc67YSL89Ath5_2F8EkWXof1A6HqIy0NcgRdrEBmzS0SQi7hDWGC1ppWzRDeiU_OZfoDirQl2g) · [Seljalandsfoss](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdyssKwjAQRuF3-dfTMCn1Nq_hsnQxpKlGg5EkVaT03YVwVh-cEVcfHxr1NZcllQLadtpQNd98hYwdmwv1xp6ps-Y0EX76hbCxR8I7VHdv6AlZ57AWiB0MHwi61gRZNBZPcDG5J4QJmnP4aITwTtxqy_QH1-UoPQ) · [Gullfoss](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdil0KgzAQBu_yPa8h1dTCXqCHEB-WqG3oQkp-LEW8uyjzNMMMeFbVJeYM2nbaUCS95gIeGmseLXWm66lpjRsJf_mB7RnwDcW_T3GOkGQKNYNvvbkTpJYIXkTzTPAa_QdsCZJSWEXBdid7cS3jAZd1Jdg) · [Plitvice Lakes](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEKwjAQRuGryL-eholEqnMGF-5LF0MaNTRQSdKKlN5dWt7qg9fhkWJdog-nu46hgNaNVlTNr1AhXcPmRmdjr9RY0_aEn34hbKy9ED6x-vcubh0h6xDnArHOOILOdYI8NZVA8GnyI4QJmnNcNEF4Iz46lv4PxBQoCA) · [Havasu Falls](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdyk0KwjAQBtCryLeehElUtHOA4h1KF0OsGgxU8lOR0rsL5W3fgJsuWtqh15QKaN1oRdX8nCpkMGw78tZdyTh7GQk__UIMW3cifGINLwhb9p6Q9R5bgbij7c4EbXWGPDSViRDSHN4QJmjOcdEE4Y14t5fxD3LZJ18) · [Bản Giốc–Detian Falls](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEKgkAUBuCryL9-Dk8p1FlG1CHExWOyGhpUxrEIEbpCdIRuUaexkwTybb8Sm_nzbqK9nb9P83u8tnWw0kQ7ca4HjRONCOJPdYAuY1YFpSrJKU5UVhHucoOOWXGeEzobzBmaFWcrgpeDHXroJFXFmiBDaKGP4vqaYFxrLtBMEO_tVRw0T8SLpVR_KCIv0A) · [Jog Falls](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEKwjAQRuGryL-eholEqnMAF71C6WJIaw0GIkmqSOndpeWtPng9ujSf7hpjAa0braia56lC-obNjc7GXqmxph0IP_1C2Fh7IbxD9c9d3DpC1jEsBWKdcQRdaoI8NJaJ4GPyLwgTNOfw0QjhjfjoWIY_qmkl6g) · [Tugela Falls](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdyk0KwjAQBtCryLeehElUtHOAnsBd6WKosQYDlfwoUnp3obztG3Brc0h66DWlAlo3WlE1z6FCBsO2I2_dlYyzl5Hw0y_EsHUnwjvW6Qlhy94Tst5jKxB3tN2ZoK0ukIemEghTWqYXhAmac_xogvBGvNvL-AdwOSdZ) · [Sutherland Falls](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdil0KwjAQBq8i3_M2JAWp7gG8gI-lD0sabXCxkp-KlN5dWuZpmOlxr2UKSeU9nm6imkHrRiuKpGco4L6x5kqtcRdqnOkGwk--YGucOxM-sfhpt7YjJBljzeA9SC0z-CGaA8Hr7F9gS5CU4iIKthvZg2MZ_tIoKFE) · [Rhine Falls](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEKwjAQBdCryF9PwiQq2jmAB3BbuhhitMFgJUkVKb27UN729biO6RV3F825gpaVFjQtj9ggvWHbkbfuTMbZ00D46Rdi2LoD4Z1aGCFs2XtC0VuaK8TtbXck6NwmyF1zjYSQp_CEMEFLSR_NEF6JN1sZ_jeYJu0) · [Shoshone Falls](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEKwjAQBdCryF9Ph0lVtHMAL-CydDHEaIvBSJIqUnp3obzt63EdUxnTK-wuFmMBLSstqJYfoUL7Rrijlt2ZGsengfCzL7QRdgfCe6p-hApL2xKy3aa5QN2euyPB5pqgd4slEHxM_gkVguU8fSxCZSXZbGX4A-kCKD4)

## Impossible atlas

What if the Colorado River spilled over a canyon rim? What would rain carve into Mars? Open **What if?** in the scene library or play **Impossible atlas**. These eight invented waterfalls use recognizable places as starting points. They are fictional scenes at simulator scale.

[![Imagined waterfalls in the Grand Canyon, Sahara, Giza, Death Valley, Everest, Valles Marineris, Yellowstone and Antarctica](renders/Impossible-atlas.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdyrEOgjAURuFXaf750rQGg3Z1YHHTjTDcAEpjQ0lbJITwXO4-mZGc6UtOhTLw0IoLD4sfxPcj7n0nrj4mcRutczMvoHWjFYnDs0swVabkmQ5SnyjTsqgJC88wSmp9JIw2Nf1fqsgJgVs7RRidy5zAU_IwD3axIzTONy8YReAQ7JsdjNpI7e1L_QPXMy89)

[Grand Canyon · The Lost Spillway](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdyrEOgjAURuFXaf750rQGg3Z1YHHTjTDcAEpjQ0lbJITwXO4-mZGc6UtOhTLw0IoLD4sfxPcj7n0nrj4mcRutczMvoHWjFYnDs0swVabkmQ5SnyjTsqgJC88wSmp9JIw2Nf1fqsgJgVs7RRidy5zAU_IwD3axIzTONy8YReAQ7JsdjNpI7e1L_QPXMy89) · [Sahara · The Green Return](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdysEKgkAQBuBXWf7zuMxaUc4LdK9u4mGwLSXRGNcixOfq3pMF8l2_Emdt1NT9vu7SRHe0GHt3immyHjQvNCOp3WOClBn7gnIfDpQFv68IH31DMvZhS3i2qW4g7DnPCabXdhohYeOLHUGnNEBu2o2RUHdD_YAwQc3al3YQXohXa6n-bScswA) · [Giza · Nile Above the Stars](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdyrEOgjAQBuBXaf75aA4Cam5zcnNxJAwnVmlsAikFo4TncvfJTMi3fjVO_qPm9zVnH5w5XvvZmdQ5c0kaR9Cy0oKk8eESpM7YVlTaPWW5LRrCW18QtlwRBp_aDpKx5aIkRL35aYTkO3sg6JR6yF3D6Aht6NsnhAkao581QHgl3myl-QN2qizi) · [Death Valley · Badwater Break](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEKgzAQRuGrhH89hqRYbLOUnqEbcTHEtAYDljFWRDxX9z1ZqbzVB6_BLXDu1Z1TCqv6flTN3cI5iKol8ADadtqQWZ4hwzWF0Vc6aXuhwuqqJay8wBlt7Znwitn3f5mqJAh3cZ7gbKlLAs95hHtwmgLBp9EPcIbAIvHNCc7sZI6Opf0BKAMuEw) · [Everest · The White Stair](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdikEKwjAUBa8S3vo3JAWpZu8JLLgoXXxiNMFCJfmtSOm53HsyaZnVMNPhPIcciqjfV7UxqGtMEtRFOGXQstIC4fwIAtdVRp-o1vZIldVNT_jwG85oaw-EVxIfN6sbQuZbmgrcFniSEe7OQwkEP4z-CWcInHOaeYAzK5mdfen_6UEsIQ) · [Valles Marineris · First Rain](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEKwjAQRuGrhH89DYlUqjmAOzcu3JQuhhp1MFiZpIqUnsu9JxPLW33wWhw5pZjNnlXuUSWb78fsRHMxB5Y7aJppQmG9xILQVs5uaWX9hipvm47w5heCs96vCQ8p_fUv19QE5ZOMGcHXtibwWAaEM6ccCX0a-huCI7CqPDkhuJnc0rJ0P0sNLlQ) · [Yellowstone · Sky Vent](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdylEKgkAQBuCryP88LrNWlHONIAjxYbCtxMWVdU1EPFfvnSyQ7_WrcHfeh3lMoXfZ75tduyW7uT6B1o1WJI0vlyBVzqakwtgL5daca8KiMyRnY4-EoU3NG8KGi4IQ9dFOI8QeTHki6JQC5Kl-dITGh6aDMEFjbD_qIbwR7_ZS_wEYByw3) · [Antarctica · The Black Lead](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdy70KwjAUhuFbCd98EhLBn55NZ0e30uGQRhsabElTRUqvy90rE8q7Pm-N87NI9iV6Ub-vunVBXZL4Xl2DtKBlpQVF8iMUcK2tqWhn3Im0M8eG8JE32BLGWHwH1tZYtydkaeM8gd3BVASZywC-S5oCwafB99sjOceXJLBdyW5tpPkDM7ssiQ)

### Design your own fall

**Fluid → Waterfall designer** has 13 starting profiles. Pick Split fan, dial up the ribbon count, pull the waist above the halfway point and add a slow twist. The profile controls the sheet and spray, while the landing width also affects pool forcing. Set Shape mix to zero to compare with an unshaped flow. The bridge and columns belong to the selected site.

![Nine waterfall shapes compared under the same camera and light](renders/Designer.webp)

Left to right, the rows show Natural, Veil, Horsetail, Split fan, Curtain, Corkscrew, Hourglass, Serpentine and Bell.

## Run locally

Use a current desktop browser with WebGPU and hardware acceleration enabled. Use Node 20 or newer for development.

```sh
npm ci --ignore-scripts
npm run play
```

Open [Cascɐdè on localhost](http://127.0.0.1:5173/). For an offline build, run `npm run build` and open `dist/index.html` in Chrome. For deployment, serve the contents of `dist` over HTTPS. All assets are local. The hosted build starts with a small material atlas. Full maps and their mip levels arrive progressively. A short rendered loop covers GPU startup unless the browser requests reduced motion. A diagnostic appears if WebGPU fails.

The hosted edition checks for a new release once a minute while visible. A notification offers an immediate reload or a 15-minute deferral. A countdown saves the scene and slideshow in session storage and reloads the updated build. The first visit from an older build that lacks the checker needs a manual refresh. Development and offline builds skip the check.

## Give someone a tour

**Take a tour** plays Opening night. The arrow beside it opens **Choose a tour**. Pick one of 23 sequences and select **Play tour** for automatic timing or **Present** for manual cues. Advance with the arrow keys or Page Up and Page Down. Jump with the cue picker, Home or End. Press **T** to hold the view while the water keeps moving. Press **Esc** to leave presentation view. **Wait for presenter** works on individual cues.

Click the scene name above the waterfall to browse the wide **Scene library**. The selected card scrolls into view on opening. Search by title, landscape, liquid or texture mode, or choose a category. Hover a card or focus it with the keyboard for an independent 384 × 216 WebGPU preview on larger screens. The main scene holds its last frame while browsing. Smaller screens use the same gallery with stills rendered from the simulation. Click a card or **Load** for an immediate change. **Morph to** blends into the selected scene using the transition timings. Escape returns to the waterfall.

Turn on **Live tiles** for moving previews on the cards themselves. Visible, non-flashing cards take turns using one 256 × 144 renderer capped at 20 fps. Hovering or focusing a card gives priority to the larger preview. Live tiles start off.

![The library showing six animated screensaver scenes and a larger preview of Breakfast at 3 AM](renders/Live-tiles.webp)

The screen icon beside the scene name starts the **slideshow**, which is off on startup. The adjacent arrow opens **Slideshow settings**. Choose a hold time of 1–180 seconds per scene (14 by default). Morph modes with a nonzero duration also allow fractional holds below one second or zero for uninterrupted movement. Fade-out and fade-in each add 0–10 seconds. The timer waits while paused or browsing. Choose **In order** or **Random**. Random shuffles the remaining scenes and exhausts that list before drawing again. Settings apply to the current session.

Hover or focus a transition to watch the current and next presets in a separate WebGPU preview. It shortens the hold and compresses long transitions to three seconds. Click to select **Cut**, **Fade**, **Bitshift**, **Ring mod**, **Iris**, **Wipe**, **Soft morph** or **Cascɐdè morph**. Soft morph eases the numeric controls together. Cascɐdè morph changes water first, then light and finally the lens. Watch the sliders during a morph. Viscosity, density and ISO interpolate logarithmically. Both morphs render the two worlds in motion. The incoming simulation, camera and wave grid take over at the end. Feather, warp and swirl shape the blend. Bitshift breaks the frame into moving strips and reduces the number of color levels. Ring mod sweeps ripples through the color channels. Use Fade for a transition through black. Reduced motion starts with Cut.

Hold **Morph to** or focus it and press ↓ for the quick picker. The picker, slideshow settings and tour editor share the same transition controls. Try a diagonal Wipe with narrow slats, an off-center Iris, or a Ring mod with slow travel and a strong bend. Bitshift controls displacement, strip count, reshuffling and color loss. Morphs expose blend bias, stagger, ripple scale and speed alongside the lens warp.

### Three original tours

Select a title from **Choose a tour** for the timed sequence. The pictures open the first shot. Use the links below each sheet to explore individual scenes. The audio patches are original and play only when you enable sound.

#### Committees of Manitoba

A lost survey film in forty bars. Follow the sun in the opening shot through a deserted substation, a buried lake and an assembly with one vacant seat. A detuned drone and a slow pulse carry the same 75 BPM clock. Search **Boards of Canada**. The tour runs 2 minutes 8 seconds.

[![A series of weathered survey photographs ending under an aurora](renders/Manitoba.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEKgzAQBdCryF9PwkRbrHOKQpfiYrBpDQ1VYrSIePeCvO1rcdc0-BjGb_FY0uo3KlxTV6D9oB1Z09tnSGvYNlRadyPjbN0RNv1BDFt3IUwh9wOELZclIekzLDPEVba5EnTJI-SlcfaEPo79B8IETSmsGiF8EJ_O0v0BH8EqVQ)

[Parhelion Survey, 1973](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEKgzAQBdCryF9PwkRbrHOKQpfiYrBpDQ1VYrSIePeCvO1rcdc0-BjGb_FY0uo3KlxTV6D9oB1Z09tnSGvYNlRadyPjbN0RNv1BDFt3IUwh9wOELZclIekzLDPEVba5EnTJI-SlcfaEPo79B8IETSmsGiF8EJ_O0v0BH8EqVQ) · [The All-Night Substation](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEKwjAQRuGrlH89CUlBLNl5ATe6K12MMbbBYCWZKFJ6dyG81QdvxHUJ3SkldY7zIt2l3oqwxPUF2nbaIJznIHCjMrqno7akDhPhx184ZbQZCO8ofmmydiBkvsda4HpL4Cor3INTCQSfVv-EMwTOOX44wZmdTKst0x8Ygyqw) · [The Lake Keeps Minutes](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEKwjAQBdCrhL-ehLQi1bmCunNXuhjiaEOLLUmqSOndhfK2r8W9V3OVQc1Fdc7mFt9L0QxaN1pRJL20gFvr3ZlqV53IVq7pCD_5gq139YEwxxJ6sHd1Q0jyiEsGV0eCLGUCP2XMSgjjFAawJ0hK8SMj2G_kd3vp_rjyKfs) · [Warm Earth at Station Four](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEKwjAQRuGrhH89htQalez1Ai5clC6GWG2wGplOFCm9u1je6oPX4MzyMAcW7Q2rOSlryk9zzEVA00wTlOXWKUKzcnZDznpPtd23hC9_EJytKk94JY39X_WaIHxJZUTY2S2Bi2aEKw9jR4hDjncER2CR9OYBwc3klpal_QGW6CuE) · [The Vacant Chair](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdysEKgkAQBuBXkf88DqNoxVx7hegiHoZta5eWjHUtQnz3QL7rN-ASfHU1Z69SnYPFDFo3WlEsP3yBDrVwTx0fqW64HQk_-0KFpSe8Y3EBWgtL2xGy3eIyQ5sDnwi2lAl6tzR7gkuTe0KFYDnHjyWobCS7vYx_0LgoIA) · [Seven Names Under Water](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdyssKwjAQRuFXCf96DNOUeslDuBFxUboY0lGLvUiaVqT03cVyVh-cEhedtTdn6XQ0177WaG6SNIKWlRYkiQ9N8OWObeEos-5AzuauInzlA8-WjwXh3aTw_Cs_ZYQodTON8BnbvSPIlAb4u7SjEkI7hBc8EyTGZpYWnlfirW2pfrdQK3U) · [A Vote by Firelight](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdy0sKwjAURuGthH98E24EH83MiUtwUjq4xtgGA5E0VUrp3oVwpt_pcVX3XIN6rOoWS0hxnCpo22lDlTKGCtdrNh0djL2QtuY8EFb5wTHhE6uf4DQbtkdCkWdcZjh7Mh1BlprhXpLmQPAp-3d7pJT4lQTHO3GrkeEPIhso2g) · [The Field Without Us](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEKwjAQBdCrlL-ehElVtHMAT6C4KF0MbbTBQEuSKlJ6d6G87WtxG311DT4O1SOUcVpKdc-gdaMVRdPLF0hr2DZUW3ch4-y5I_z0CzFs3ZEwh9KPELZc14SkQ1gyxB1scyLoUibIU2P2hD5O_RvCBE0pfDRCeCPe7aX7A-QVKgY)

#### The Orchard Above the Storm

A painterly journey from apricot grass to a valley of suspended rocks. Watch for the orange carp and the fire under the seed vault. Eight chapters run for 96 seconds at 90 BPM. Search **Bastion**.

[![A hand-inked fantasy landscape with a parrot crossing, glowing fungi, shoals of carp and a flying archipelago](renders/Orchard.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEOgjAQBdCrkL8emilqlO7YeQMXhMWkgDZOKClFYwh3NyFv-1o8wtSPolrEqWjmFHzMxT2ogradNmRJzyHDtSWbmipjb1Rac-0IP_nClWzsmTCH7F9wbLiqCEn6sC5w9mTqC0HWHOFG0WUgeI3-DccESSl8ROF4Jz4cpfsD1BYrrg)

[Windfall on Apricot Hill](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEOgjAQBdCrkL8emilqlO7YeQMXhMWkgDZOKClFYwh3NyFv-1o8wtSPolrEqWjmFHzMxT2ogradNmRJzyHDtSWbmipjb1Rac-0IP_nClWzsmTCH7F9wbLiqCEn6sC5w9mTqC0HWHOFG0WUgeI3-DccESSl8ROF4Jz4cpfsD1BYrrg) · [The Kingfisher Road](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJxFikEKgzAUBa8ib_0NaRpSzRW6K92Ji49GDQ1VkthSxLuXuunMamAa3CdXXP1zHHyaXCxuM_egbacNmePoMmxTSnFRdBa1olILo1rCh9-wUhhDWHzupl9oQ4jc-zXBnoyoKl3_qQi85hl24JAcoQtz94CVBI7RvzjAyp3k4bG0X8mMLNE) · [The Chanterelle Post](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEKgzAQBdCryF-PYZQW42x7gS66ExdDmjahoUqMLUW8e0He9g24BV9dgr6Lzz4lX12npYC2nTYUzU9fIEPNpqfWNJbqxnQj4adfSM2GrSXMsbgAYcPdiZD1HtcF0rSmPxN0LRPkoWnxBJcm94IwQXOOH00Q3okPRxn_MlUqlA) · [The Carp That Swallowed Summer](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdyksKgzAURuGthH98G64R-8jUJehMHFw0rdJIJMZKEfdeKmf0wWlQD06VEmdVD5JUtYn3YXO9qtZpchG0H7QjSXy5BNtcWBeGMm1uZHRuWsJXNljWfC8I85i64a_8kRGi9OO6wGasr4YgawqwT_GLI3Q-dG9YJkiM40c8LB_EZ-fS_gAw6C4C) · [The Hailstone Stair](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdisEKwjAQBX-lvPM2JAWp7hd411vpYYnRBoORZKtI6b9Ly5yGmQHXKTRnialqfoXmohILaFlpgUp5BAUPrTUn6ow7UutMPxJ-8gVb49yB8I7qp826nlDkFucK3oLMmsF3STUQfMr-CbYEKSV-JIHtSnZnX8Y_SKYpMA) · [Fire in the Seed Vault](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdi0EKwjAUBa8S3vobktJgyQG8gNBN6eKTRhsMVtJfRUrvLoZZDcwMuKQSVXoqmaO6xjipnrcsoP2gHcLlHgV-OFndObK6O5PR7Uj48gfe6KZ1hFeSMP_NNo5QeErbCm_rAt5kgb9xXiMh5CU84A2BS0lvzvDmIFOpyfgDOlMqow) · [Islands of the Updraft](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdy0sKwyAURuGthH98FS30EXfQBXQUMrj4aKRSg5qWErL3gpzpdybca-K3q0MOQ1v88Fhd4dBA-0E7GpenbzCTUHKkk9Q3ElpeZ8KPvzCKsMZmFxihpNJnQmEXtwqjL3Ik8NYyTOBUPcGmbF_94VLihxOMOkj1Opn_42kqPA) · [A Thousand Green Tomorrows](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEOgjAQBdCrkL8emilqlNmx8gLsCIsJVCEiNW2RGMLdTcjbvgZVVg9-iTr32T04N2e1f_sQ_BpB204bkoanS5AmZ1NSYeyNcmuuLeGnKyRnY8-Ez5i6AcKGi4IQtB-XCLEnU14IuiQPeegUHaGbfPeCMEFDGL86QXgnPhyl_QNRWSyZ)

#### Hotline Broward County

A call runs from a pink motel sunset through flood gates and a submerged pool to dawn. Bass moves the water and the backbeat opens the echo. The loop runs 80 seconds at 120 BPM. Search **Hotline Miami**.

[![Neon palms, a midnight spillway, an electric blue ray and a silver sunrise](renders/Broward.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEOgjAQBdCrkL8emilqlDmAa1duCItJRWyoxZSiIYS7m5C3fQ3u6jS6pfCxuAZ9-9iPxc3HAbRutCJr6rsMaUo2NVXGXqi05twSFv1BSjb2SPj47F4QNlxVhKQPP08QezD1iaBzHiFPDVNHcGF0A4QJmpL_aoDwRrzbS_sHy5groA)

[Vacancy in Flamingo Pink](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEOgjAQBdCrkL8emilqlDmAa1duCItJRWyoxZSiIYS7m5C3fQ3u6jS6pfCxuAZ9-9iPxc3HAbRutCJr6rsMaUo2NVXGXqi05twSFv1BSjb2SPj47F4QNlxVhKQPP08QezD1iaBzHiFPDVNHcGF0A4QJmpL_aoDwRrzbS_sHy5groA) · [Westbound on the Canal](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEOgjAQRuGrkH89NBVr0W49hAvCYoQqxKYlZdAYwt2N5K2-5DW4-VnuaYl9kWIhgy-uHDmA1o1WCOenF7im1Kqu6KguFZVGnUxL-PIHTitrCdMo3fCHsYTM_bjMcAer6jOBF0lwDw6zJ3QhdS84TeCcxzcHOL2R3tuX9gd2bysZ) · [Sawgrass Wiretap](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEKgzAQBdCrlL-ehFFajHONLroQF0Oa2tCAksRKEe9ekLd9A-66TVlLuTxiDlUX0H7Qjqp5ChUyGLY9tbZxZBrbjYSfbhDDlp0jLLH6N4Qtd1dC1mdcC6RpbX8j6FpnyEtTCQSfZv-BMEFzjl9NED6IT2cZ_4zkKW0) · [Operator at Lock Nine](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEKwjAQRuGrhH89CUlBLHMG0QOULoYYNTSYMk0VKb27UN7qgzfgNieVVtVIM5caJ3PN7wTadtrQRJ-pgQfrXUdnF8ieRsJPvmDrne8Jc27xdSiEnqByz-sC7gJB1lbBDylLIsRS4wT2BFHNHylgv5M_OpbxD3bxKXc) · [The Bottomless Deep End](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdyksKgzAURuGtyD--DdeIfWRY2h10Jg4uMa3S2EgSW4q491I5ow9Og1vvinPIOYzepVRcnJuK66sDLSstyBIfLsM0O1a1plLpA2lV6ZbwlQ8MKz7WhGnItv-rOpWEKN0wJ5iS1V4TZM4B5i4-OYL1wT5hmCAxDm_xMLwSb21L-wOvCith) · [Last Call at the Spillway](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdy8sKgzAQRuFXCf96DEmhF7PttrsuxcWQpjV0QEnGiojvXpCz_U6HB1c1dxYxrEaHZJ5TFll4BW07bVAun6QIXeNsSyfrb9R4e-0JKy8IjjBljQNC46zzZ0LhV54rgr_YlsCzjghvlpoIUcb4PR4uJf9YENxO7ugg_R9fYysd) · [The Levee Burns](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdi80KwjAQBl-lfOc1JKXBkqNnj72VHpa62mCwkp-KlL67GOY0MDNiWKS5yibSXEp8JdB-0I7M8SEZbjwZ1Vsyqj-TVt1E-PIHTqu2s4S3z_PyN9NaQuSbLwnO1AVc8gp355CEMId1fsJpAsfoNw5w-iBdqcn0A_JqKFQ) · [Dial Tone at Sunrise](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEKwjAQBdCrlL-ehklVtLP2BrorXQwxajA0kiaKlN5dKG_7BpyDxuaaJt9oaS51ymH2oGWlBUXzwxfI0LLpqTP2RK01x5Hw0y-kZWP3hHco7glhw11HyHoLdYbYnekPBK0lQe4aZ09wMbkXhAmac_hohPBKvNnK-AfpfioT)

### Five more shows

| Tour | What happens |
| --- | --- |
| Chasing daylight | A minute from the headwaters through a Lotus fountain to a luminous stone-skipping finale. |
| [100% Electronica](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdy8sKwjAQRuFXkR_cTcKk4KWz71OULoYYNRiMpKkipe9eCGf7nRGO-XgYUvC15Hf0Clo3WlG1PEKFjIZtT511VzLOXibCX38QJnxi9U-IYcvuRCh6i8sMcWfbE3SpGXLXNAeCT9m_2qOlxK8mCG_ErUamHVvuJ2E) | Nine rhythmic scenes. Switch to LFO to see the beat, counterpoint and longer sweeps. The timing drives the image. There is no music track. |
| [The Bell of Briarfall](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdy8sKwjAQRuFXKf96EiaCl87SV9Bd6WKI0QYHK2mqSOm7C-Vsv9PhOqTmki29anNOZqBlpQVVyyNVSOfYt7Tz4UQu-GNP-OkXwoR3rnGAOPYc9oSitzxPkHDwLUHnOkLualMiRBvjc3u0lPxRg_BKvLWR_g9mnydx) | Eleven original fantasy scenes in 80 seconds. Three stones at the ferry reappear at the final pool. |
| Fractal Fever | Six variations on the Julia set, continuously morphed with no hold. |
| Signal orbit | Bitshift and Ring mod cuts lead into a pair of moving worlds. |

The links above open the first shots. Choose a tour by name in **Choose a tour** to run the sequence. Some scenes include flashing lights.

![All nine Electronica presets, including a pulse cascade, bright palms and glowing factory windows](renders/Electronica.webp)

### Build a tour

Open **Choose a tour**. Choose one of 23 shows, including **Opening night**, **Water study**, **Orbital drift**, **Night shift**, **After dark**, **Signal damage** or **Infinite mirrors**. Use **Play tour** to start and the slideshow icon to stop. For a darker show, try **After dark**, which starts at **The Belfry** and passes through **Black Mass**.

1. Select **New** and give your tour a name. The first cue starts with the current preset. Add a **+ Scene** for each additional stop, then choose its preset. Use the arrows to reorder cues and × to remove one.
2. **+ Current settings** adds a snapshot of your tuned scene, including lens settings, interface theme and LFO routes. Each cue starts with a fresh camera frame and physics state. Resolution, HDR and quality follow the playback device.
3. Give each scene a hold time and a transition to the next scene. **Out** and **In** control the two halves of a morph. Turn off **Loop** to finish on the last scene.
4. **Save** keeps the named tour in this browser. Saving with the same name updates it. To capture a second custom scene, save, close the editor, tune the scene, reopen the saved tour and append another snapshot. **JSON** opens an editable copy with **Copy JSON** and **Import tour**.

[Tour definitions and validation](src/sim/tours.ts) use scene names so reordering the library keeps your sequence intact. This example holds the first view for eight seconds, morphs into the next over three seconds and ends after twelve more.

```json
{
  "name": "From dusk to dark",
  "loop": false,
  "cues": [
    { "scene": "Four Stacks", "hold": 8, "mode": "Soft morph", "out": 1, "in": 2 },
    { "scene": "The Belfry", "hold": 12, "mode": "Cut", "out": 0, "in": 0 }
  ]
}
```

### Scenes to try

Press **H** for an unobstructed view. Some presets contain lightning flashes. These are labeled in the menu. Use World → Lightning to lower their intensity or set it to zero.

| Scene | What to watch |
| --- | --- |
| Hidden Sanctuary | Look for light catching the spray between the two banks. Drag to move around the foreground leaves. |
| Black Mass | Blood pours behind an obsidian altar as bats cross the firelight. Change the sigil and colony under **World → Altar & bats**. Change the liquid independently under **Fluid**. |
| The River Stops | Follow the shrinking channels between the ice columns. Try warming the air. |
| Before the Plunge | Look down the river feeding the falls. Double the feed velocity and check the discharge in Live math. |
| Four Stacks | An original four-chimney power station inspired by Battersea at dusk. Try the ink version in **Shift Change**. |
| The Great Red Spot | A mapped Jupiter rises over a methane waterfall. Switch to **Valles Marineris** for Mars. |
| Three Lanterns | Watch colored reflections move over wet stone. Change one lamp’s aim while the other two stay put. |
| Mycelium Engine | Glowing mushrooms and spores repeat in a moving kaleidoscope. |
| Through the Ferns | Move the focus from a near frond to the falling water. |
| Macaw Crossing | Follow the bright feathers across the cascade. Try increasing flock size under World. |
| The Sunken Forum | Fly between the weathered columns and over the arch. |
| Boiling Mud Flats | Watch the clay domes grow, burst and scatter droplets. Compare Hot Springs with the same gravity. |
| Lunar Falls | Throw a ball under lunar gravity and watch how long it stays aloft. |
| Nix • Methane Sea | Look up past the frozen flow to see the rings of the parent planet. |
| Three Against Two | Open LFO to see two repeating signals drive several controls at once. |
| Kiln Run | Follow the beat of the glowing lava in the PlayStation look. |
| Memory Card Sea | Find a ringed planet above the violet water. |
| Tithe of Gold | Watch the sun pick out the weathered stone in the ruined arch. |
| Beat Frequency | Watch two slightly different flow cycles reinforce and cancel every 20 seconds. |

## A smaller simulation panel

![Six Quick settings, search and pinned Favorites](renders/Quick.webp)

**Quick** keeps six controls in reach. Search by setting name or option across every tab. Pin the controls you use to keep them in **Favorites** across scenes. Each advanced group opens on demand. Hover or focus a control for help. Change the delay, size, opacity and width of tips under **Render → Interface glass**.

## Move a slider automatically

Click the waveform beside a slider to reveal **four low-frequency oscillators** and the pink sidechain dot. Click a letter to attach it. Hold it for about half a second or press ↓ to edit a signed amount from −100% to +100%. Negative amounts reverse the motion. Try **Hold** for random jumps and **Smooth random** for a wandering path. Set A to Sine and map it to flow. Select B and map it to A’s rate. With a low depth on B, watch the waterfall breathe faster and slower. Click a lit letter again to detach that route. The inspector shows live values. Saving keeps the underlying settings and routes.

- Choose a waveform, phase, depth and rate, or sync to the shared tempo. Map all four channels to the same control or one channel to dozens of targets. Modulation of viscosity is logarithmic.
- Enable a channel’s envelope to set attack, decay, sustain level, sustain time and release. Loop it or press **Retrigger** for a one-shot. The envelope controls signal strength.
- Start with a small depth for self-modulation. Each 120 Hz control step reads the previous sample of all four oscillators before advancing their phases. This permits feedback without recursive evaluation. The clock remains independent of simulation speed. Pause freezes it.
- The twelve geometry controls that would continuously rebuild the terrain stay manual. The speed control in the bottom dock accepts all four channels.

**Live math** opens on a six-reading overview. Its 13 topic tabs hold all 130 readings. Switch with the arrow keys or jump with Home and End. Values use fixed decimal precision and refresh up to eight times per second. Pausing, stepping and manual edits update them immediately. Choose **Waves → Tune waves** to change π and the wave terms. The plot evaluates the four directional swells along the pool's center line. The GPU adds the simulated waves, foam and impact rings separately.

## Score a scene

Under **Sound**, choose Falls, High tides, Ambient drift, IDM, Abrasive noise, Drones, Deep current, Tape dub or Rain glass. Start with a low volume. The granular voice cuts small overlapping grains from a [field recording of water by Fg2](https://commons.wikimedia.org/wiki/File:Flowing-water-100019.ogg). The six-voice drone adds pitch drift and detuning. Map an LFO to the cutoff or grain rate.

Choose a synthetic gorge or convolution with measured impulse responses from Wheldrake Wood, Central Hall in York, R1 Reactor Hall or First Baptist in Nashville. The [audio credits](public/THIRD-PARTY-NOTICES.txt) identify each recording, license and conversion.

**Sound → Sidechain** also works silently. Select **Audio file**, choose a local track and tap the pink dot on Flow rate. Try Kick on flow, Voice on spray or Hi-hats on light. Filter the input, then adjust attack and release to change how quickly the controls respond. **Mix** listens to the internal audio. **Connect mic** requires browser permission. Disconnect the input to stop listening. Media and permissions stay out of shared scenes.

## Follow light and time

Try [Afterglow with automatic stone skips](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJxFUEFuwjAQ_Eq1Z2PFIQTqI0iF9oRK1R5QD0uyJRaWHTlOUYT4e-XYofJpxrMzO3uEnaprMk8HNJXv0Q3AbuBweLFV34EUfLVg0DW99-RAZrwsGHiHSn80jrrG6npkV4ndojJhav6QKeNBiuUk2FhtH0an_nTS9I61Cll5PjGHlmj0zUJ64irUFKzzkgH23h4uqgXpXU8Muotq9xh2NCBhr8y1IdIQP16NJ_eLOhiuIvWmYp8E173rPMhFRFtsg1TkEaZlRMbLSHyiU-iVDUUT9aVq34CcczHNOMIwlAJ2pM6NH13nkZlK_-dstb0-dtj1BDIvE9oMVeie8TJp12jqDmTB8zu7gUd3Jg_yOMv4M8u5WLGZ4MtvBgNexwixYNAqXzXjUZcFA5fyRcGLeE-QP6g7YlBpW11AZgzQORUPd2fZ-EbJ9x9anbAL). Open **Render → Light & time** to switch recipes or tune each effect independently. Selecting a recipe resets this group.

| Experiment | What to watch |
| --- | --- |
| Sun pool | Look through clear shallow water. Refracted rays from the moving grid land on the bed. Overlapping footprints brighten the stone. Adjust receiver depth, spread, spectral offset and contrast. |
| Silver trails | Flick a splash against dark rock. Bright HDR samples persist with a decay of `2^(−Δt / halfLife)`. Raise the threshold to isolate spray. Lower it for trails across the entire picture. |
| Stopped spray | Shift-click inside the scene to center the lens. The second spray clock can freeze or run backward. Set magnification to 1× to see the same geometry through the border. |
| Rewind / Afterglow | Try reversing the spray while a stone crosses the lens. The water grid, thrown objects and surrounding scene keep their own time. |

**P** or the eyedropper beside Live math toggles a small **Probe**. Move over the image for the output color, a position estimate and a local reading. A compute invocation reads the depth and a wave cell. The pool reports vertical velocity and foam. A tilde marks inferred surfaces. Transparent overlays, a distorted lens, screen filters and a morph can move color away from its underlying depth. HDR hex values are clamped to display range.

Click to pin the sample and open its color editor. GPU tags identify plants, macaws, bats, marine life and thrown objects. Use the hex value, adjust HSL or build a harmony. **Render → Color studio** grades water, stone, plants, sky and fire separately, with further controls for shadows, midtones and highlights.

![Ember Grotto with four color treatments](renders/Color.webp)

![Pinned color probe over the live scene](renders/Probe.webp)

## Compose the image

In **Render → Texture mode**, try **PlayStation** for pixelated textures, vertex snapping and dithered 15-bit color. Set the virtual raster height independently of the output resolution. **Elden Ring** brings weathered gold, low fog and a cool shadow grade to the existing landscape. Both are original style studies. Each has four scenes in **Game worlds**. Under **Interface glass → Text mode**, headings can match the texture, use standard lettering, or take either style independently.

The rows below compare the same view under **Retro, Medieval, Film**, then **Photorealistic, Ultra photorealistic, PlayStation**, then **Elden Ring, Voxel, Comic ink**, and finally **N64, Guild classic, Pulse**. Geometry, camera and plant roots remain fixed.

![Twelve material treatments of Palm Spring at the same instant](renders/Textures.webp)

**Comic ink** has 19 controls and four quick treatments. Try Risograph, move the color plates apart and rotate the screen. For a cleaner line, use Ligne claire and lower Interior lines. **N64** controls three-point texture reconstruction, line count, color depth, fog, dither, horizontal filtering and scan wobble. **Guild classic** has faceted light, mineral seams, moss and painted water. **Pulse** maps moving color bands to world positions. Change their speed, wavelength, fold and spiral arms. All modes share Material finish.

**Medieval** has eight controls and four looks, Book of hours, Reliquary, Blue psalter and Woodcut. Search **OSRS** or **RuneScape** for the eleven original Guild classic scenes in **The Bell of Briarfall**.

[Ice Cathedral](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdyssKgzAQRuFXKf96DBPpdbau-gziYohpDQ1Y4thSxHcvhLP64PS4h3jo1KY4Fs2gbacNpuUZDdI37G7UOn-lxrvLQPjpF8LOnwnvZGGqaAlFx7QuEH90fCLoajPkoXmJhJDn8IIwQUtJH80Q3olrdRn-VEAnOg) · [Obsidian Forge](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdi0EKwjAUBa8ib_0NSWmw_AO49QCli28aazAYSVJFSu8uhlkNzIy4XEuYgzwP55QXD9p22lAlL76Cx6NRgyWjhhNp1U-Er3zAWnW9JbxCdfe_mc4SssxhLWDTFshaE_gmsXiCi8k9wJogOYe3RLDeSTdaMv0A4P4oNA) · [First Snow](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdikEKwjAQRa8ifz0NSUGqcwAv4LJ0McSqwWBkMrVI6d2l5a0e7_W4JK12uL7LDFpWWmCij9HAfePdmVoXTtQE1w2En8xg70I4Ej7J4nOztiOo3NJUwVuQyQr4LrmOhJhLfIE9QVTTVzLYr-R39mX4A5m-JfQ) · [The Melt Line](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdisEKwjAQBX-lvPM2bApS3W_Qm7fSwxKjDQYr6VaR0n-XljkNMx2uQ6wuMVt1Tq8IWlZaYFoe0SBdze5EjfNHqr1re8JPvxB23h8I72Rh2KxpCUVvaZ4gW9DZRshd8xQJIY_hCWGClpI-miG8Eu_sS_8H8_8moA) · [Sunken Keep](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEKwjAQRuGryL-ehkkxqHMFly5LF0OMGhrakiaKlN5dLG_1wetwq-MQxsM1hBm0brSiaH6GAukaNhdqjT1TY82pJ3z1A2HDzhHmWPzrL9sSst5jXSD2aNgRtJYJ8tC0BIJPkx8gTNCc41sThDfivX3pfyH9Js0) · [The Silent Bell](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdy8sKwjAQRuFXKf96EiaCl87SV9Bd6WKI0QYHK2mqSOm7C-Vsv9PhOqTmki29anNOZqBlpQVVyyNVSOfYt7Tz4UQu-GNP-OkXwoR3rnGAOPYc9oSitzxPkHDwLUHnOkLualMiRBvjc3u0lPxRg_BKvLWR_g9mnydx)

![Ice Cathedral, Obsidian Forge, First Snow and Sunken Keep](renders/Ice-and-fire.webp)

**World → Surface** also changes the bounce and slide of an object hitting a ledge. The eight newer surfaces are shown here under fixed lighting.

![Opal, copper, marble, jade, ametrine, lava rock, clay and slate under identical lighting](renders/Surfaces.webp)

For a block landscape, choose **Voxel**, then **World → Surface → Sand**. **Dune Builder** pairs these with pyramids and palms.

Open **Render → Lens & bokeh** to change the sensor width, field of view, f-number, focus distance and aperture effect. Shape out-of-focus highlights with blade count, iris rotation, roundness and stretch. Try a slow focus sweep with foreground leaves. Under **Render → Demoscene**, choose Tunnel, Kaleidoscope, Copper bars or Liquid glass. For stronger image damage, try the **Glitch lab** category.

Use **Render** to stack these stages. Color and display effects stay out of the physics solver.

1. **Film stock & grain** combines exposure gain `2^EV × ISO/100` with bloom, halation, a stock-inspired color curve, contrast and moving grain. Choose Kodak Portra 400 or Gold 200, Fujifilm Velvia 50, CineStill 800T or Ilford HP5 Plus. These are artistic approximations. ISO is independent of the stock name. Double ISO and subtract one EV to keep the same exposure with stronger grain.
2. **Filter** starts at None. JPEG quantizes brightness and shares color within blocks. GIF reduces RGB to 3, 3 and 2 bits with ordered dithering. BBS ANSI picks a glyph by brightness and a terminal color per cell. Interlaced alternates scanlines. CRT adds a phosphor mask, Game Boy uses four greens, VHS adds noise and channel bleed, and Halftone varies ink dot size. DOS uses a sixteen-color palette. VGA approximates a 320 × 200 raster with a color cube and a gray ramp. These simulate appearances. Captures stay PNG.
3. **Glitch & bash** distorts the sampled image with horizontal tears, channel separation and block substitution before the final format treatment. Bash changes the seed. Set speed to zero to hold a pattern, or corruption to zero to bypass it.
4. **HDR** requests a half-float canvas with extended tone mapping when a high-dynamic-range display and compatible WebGPU browser are available. Headroom sets the highlight ceiling. Incompatible setups stay SDR and show a message. PNG capture always uses the SDR transform.
5. **Interface glass** adjusts the windows independently of the image. Try Aero glass or choose the tint, accent, saturation, opacity, blur, sheen, rim light and corners. The JSON and embedded scene include the interface theme, custom values and LFO routes. Captures omit the interface.

## Try this first

1. Select **Splash**, flick upward across the pool, and press **B** while the droplets are airborne. The camera centers on the highest droplet and begins a slow orbit. Scroll to fly closer.
2. Select **Orbit** and drag to take over the camera. Press **.** to advance 1/120 second at a time. **R** returns to the wide shot and **Space** resumes the simulation.
3. Select **Skip** and drag from the near edge toward the falls. Open **Live math** to watch the bounce count. Increase stone spin or switch to honey and repeat.
4. In **Fluid → Stones & balls**, select a rubber ball. Use **Float** to drop or flick it. Skip a stone toward the ball, then change gravity and try again. The same gravity drives both objects.
5. Select **Ember Grotto**, choose **Stick** and click **Toss into fire**. Let the heat rise, click **Pull out**, then **Quench**. You can also drag a hot stick over the water and release it. Resume time if paused. **World → Campfire & steam** controls the flame, its light and the steam.
6. In **Render**, choose **4K** and **Ultra**. Press **C** to save a clean PNG. **H** hides the interface. A minimum of 3840 pixels on the longest axis requires a device that supports a texture that large.

![Lunar Falls, pyramids, a cave hearth and four stacks above the spillway](renders/Landmarks.webp)

## Throw, pour and skip

- Open the arrow beside **Splash** for six patterns and 13 controls. Dial up the spray arc and spiral twist, then add radial jets. Tune the wake separately using the ripple controls in **Fluid**.
- The arrow beside **Pour** opens a nozzle panel. Try Lotus with **Continuous pour**. Drag the source, switch to Orbit and watch from the side. Adjust tilt, heading, jets, spread, radius, breakup, height, speed, spin and pulse. **Stop pour** shuts off a latched jet.
- The arrow beside **Float** opens **Objects**. Pick a door, crate, basketball, tennis ball, beach ball or material. Click to release or flick to throw. Gravity and liquid density affect the entire scene. Boxes use approximate contact bounds.
- **Fluid → Rock skipping** has five throw recipes. Still pond launches a single low stone on a timer. Try Counterpoint for crossing paths, then Prism storm for shifting rings. Adjust the interval, timing jitter, grouping, arc, spread and glow. Pause also stops the schedule.

![Prism storm throwing luminous rings across the pool beside a Fractal Fever view](renders/Remix.webp)

## At the waterline

On the right, the updated foam breaks into pockets where moving water meets stone. The wet band follows wave height, and the reflection bends toward the bank. The left column shows the earlier treatment with the same camera.

![Two views comparing the old and new waterlines](renders/Contact.webp)

The same contact shader runs under daylight, grainy film and neon. These three cameras sit 3.6 m from the point selected on the water.

![Waterline close-ups from The Lost Spillway, Parhelion Survey and Vacancy in Flamingo Pink](renders/Waterline.webp)

**Fluid → Oil & glue** changes how the reflection spreads and breaks across a moving film. Film thickness and the refracted angle determine the round trip through the film. Three spectral bands approximate the colored interference on the pool, fall and droplets.

[Black mirror](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJxNj8FqwzAQRH8lzHktZCWmto4pPTqF9BhyWGzFEVGisJZbivG_FzspLXuamQezc0AdU5TVuw-r2gt3DjSiD7657Dk5WK1MRQ_jdZAAmz_VVhxf5rz4dd7azv3L-db2f3Ifh-4847oon1btRaIsyMmH6-4Ka8qCEH34OPvbUr7eECQOyfWw4zTRiMTSuQR7yLSqyKi8pCxXL0fCN3_BZlrlG8Ldp-ZRZwxBuPXD_MxaVQWBhxRhTxx6R2hCbOYdBBbxnxxg9UR6uQU5_gDdHViN) · [Petrol blue](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJw1jjFvwjAUhP8KuvnFsh0gxSNVx7QDI2J4SkywMLh6cVpVUf57lbTRTXf36XRn1Ckn2XyEuKmDcOdBI_oYmvup4ejhtNpb-kteB4lw5t8dxfN97su1f2s7D2dUuV8Rfrb9jOxWpA4iSeaoIlxDfLw_4GxVEVKIp1t4LgPbkiBpyL6HG6eJRmSWzme4c6HVgawyL1QYVV0IP_wNV2hltoTPkJvbPK6tJQi3YejhTKkOOwIPOcFdOfae0MTUzOcJLBK-OMLpifSiBbn8AtKWVLY) · [Copper tide](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJw1j8FugzAQRH8lmvNi2UAC8bFVj7RSc4xyWIFDrDhxZUyrCvHvFS5ob29mdnbPaHz0Yfdh3a6xgXsDmjA4295PLTsDLUW5p3_yydFAZ1IUh5W8jsFBK3HYLC_B8H0J5dVK3rreQKtN52c3LHpRbkv92N9SYgWNDcGHhVSEq3WP9wd0UdcEb93pZp8mNR4JwY_RDNDTPNOEyKE3EfqcSXGkXKiaMiWqC-GXf9LZqiR82dimOpnnhMCdHQdoVYjjnsBj9NBXdoMhtM63yysEDsF-s4OWM8k0yXL5A1GzX10) · [Prism storm](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJw1zsFugzAMBuBXqf6ziQK0peTYaUc2aT1WPViQ0qhpM5mwaUK8-xTG5JM_-bd9RhNikM2785vGCfcWNGHwrr2fWvYWJldb-oMPjktf7Fd4GcUnqHYrHMXyHUar8rDKa9cvmfp_gp_dkOBQrdI4kSApVBGuzj_eHjD7uiQE508397QwxXJCwhjtADPNM02ILL2NMOdMq5oKlR8oy1V1IfzwN0ymVb4lfLrY3tJyXRQE4c6N6Xyp6h2BxxhgruwHS2h9aNPvBBZxX-xh9Ex6qWXk8gsCYloX)

![Four oil films under the same lighting](renders/Oil.webp)

Aim **Pour** or **Splash** at the hearth in [Copper Mine](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdi0EKwjAUBa8ib_0bktJg-VvXnqB08YlRg8GENFVK6d3FMKuBmQmXlLMvp2t4e9B-0I4q5eEreOqMGi0ZNZ5Jq2EmbPIFa9UPlpBDdc-_md4SitzCuoBNWyBrTeC7xMUTXEzuBdYEKSV8JIL1QbrRkvkHQ9cnCg). **World → Campfire & steam** lets you relight or douse the fire. **Steam & cooling** controls how quickly it cools and how the vapor spreads.

![Copper Mine before and after dousing the fire](renders/Quench.webp)

## Creatures, particles and sky

**World → Particles & fog** includes embers, ash, insects, pollen, mist and river fog. In **Mushrooms**, try Cubensis or Liberty cap. Look below the surface for fish, rays and moon jellies. For an 8K star field, choose the Milky Way panorama based on [Ernie Wright’s NASA star map](https://svs.gsfc.nasa.gov/4851/). Try **Stars & eclipses**, **Sundogs & halos** and **Render → Lens flare** to shape a backlit shot.

[Velvet Meridian](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdy0EKwjAQRuGryL-ehIlQtXMHt92ULoY0ajBYSdNKKb27EN72ez26kNZQTveQ4xj1A9oP2lE0P0OB9IZtS2frbmScvQ6ETX8QJnxj8S-IYcuuIWQd4zJD3MW2BF3KBHlomgPBp8m_66M5x1UThA_iWiXDH52QJ-E) · [The Red Sacrament](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdy8sKwjAQRuFXKf96EiaCl85jqLvSxZBGG4xW0lSR0ncXwtl-p8N1DM05DM1FfdZneBXQutGKovkeCqQzbFvaWXci4-yxJ_z0C2HCOxY_QgxbdntC1iEuM8QdbEvQpUyQm6Y5EHya_KM-mnP8aILwRlyrpP8Dzk4oPA) · [Three Winters](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdy8sKwjAQRuFXkX89CRPBS-c5BBeliyFGGwxWJqkipe8ulLP9To_LaCntrvnVklXQstKCpvZIDdI79h3tfTiTC_40EH76hTDhnVscIY49hwPB9JbnCglH3xF0bhPkrqUmQixTfG6PmuWPFgivxFsbGf47hycm) · [The Glass Observatory](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEKwjAQRuGrlH89hkmLUHIBl27clS7GGG0wEJmklVJ6d7G81QdvwG0KzSVJKc31XoIuUrOuoG2nDVX0FSrccGJzbqk1LVljR8IqXzg23BM-sfrpD9sRVB5xLnC2Mz1B5prhnpJKIPiU_RuOCaIaF0lwvBMfHcv4A8Z4KhQ) · [The Manta Garden](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdyssKgzAQRuFXkX89DZOIvcwLdNVdd-JiiGkNFZUYW4r47qVyVh-cGvcuFDcdshZXTW0YQOtGK7KmZ8iQ-sCmcmSNO5EzpWsIX_1A2PC5Ikwx--6v8mIJSdu4zBDL5ugIuuQR8tB-DgTfj_4FYYKmFN_aQ3gj3tuX5gc14CjC) · [Cubensis Cathedral](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdyssKwjAQRuFXkX89DROJVGfbxyhdjG20wWAlF0VK310sZ_XB6dHVq3_mkA-dltlPSSNo3WhF0XT3BdI3bC50NPZMjTXtQPjqB8LG2hPhFco4_8WtIySdQs0Q64wjaC0L5KYxe8IYl_EBYYKmFN4aIbwR7-3L8AOb2ymc)

![A violet sky, red eclipse, multiple suns, galaxy, mantas and luminous fungi](renders/After-dark.webp)

**World → Screensavers** brings back the spirit of [early desktop screensavers](https://vintageapple.org/macbooks/pdf/Macintosh_Hard_Disk_Management_1992.pdf#page=190) with original animated props. Search **After Dark** or start the **Midnight desktop** tour.

[![Flying toasters, city lights, aquarium, rose plotter, spotlight and a trip through the stars](renders/Desktop.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEKwjAQRuGrhH89DRONVLPTvScoXQwx1dBAS5IqUnp3sbzVB6_DLQcZBylVSVVHdb2D1o1WVMnPUOG6hvWFDtqcqTG67Qlf-cCxNuZEmGP1r7-4tYQsj7gUOGO1JchSJ7hBUgkEnyY_wjFBco5vSXC8Ee_tS_8D7sUoQQ)

[Breakfast at 3 AM](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEKwjAQRuGrhH89DRONVLPTvScoXQwx1dBAS5IqUnp3sbzVB6_DLQcZBylVSVVHdb2D1o1WVMnPUOG6hvWFDtqcqTG67Qlf-cCxNuZEmGP1r7-4tYQsj7gUOGO1JchSJ7hBUgkEnyY_wjFBco5vSXC8Ee_tS_8D7sUoQQ) · [Last Window Awake](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdyrEKwjAURuFXKf98GxKJVO_m7u5QOlzSqKHBSpIapPTdxXKmD06Pq-TS3MJrnGtzqTJ50LrRiiLp4Qu4b7U600GZE7VGdQPhKxWslTFHwjsU9_xLd5aQZAxLBhurLEGWMoPvErMnuDi7CawJklL4SATrjfTevgw_P_so7Q) · [Fish in the Monitor](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdyksKwjAURuGthH98Dbcp9ZEFOHMFpYNLjDYYmpKkipTuXSxn9MHpcQ1lVGFSdfTqlqZQUwatG62okp--wvYH1p2hRpsTGd2agfCVDyxrPneEOVQ3_tVeGkKWe1gKbMP6aAiy1AT7kFg8wcXkXrBMkJzDWyIsb8R7-zL8AOcXKgk) · [Rose Plotter](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEKwjAQRuGryL-eholEqnMKcVu6GGLUYiCSTBUpvbtY3uqDN-BSWtqdczFLFbSstMC03pNBho7difbOH6nzrh8JX_1A2Hl_ILwmi4-_uA-EqtdpbhAfXCDobAVy09wSIeYSnxAmaK3TWzOEV-KtbRl_ZsknWw) · [The Night Watchman](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEKwjAQRuGrlH89CZOCWHIIV4KL0sUQYxOMVtJpRUrvLpS3-uD1uKbYXPKYtLmJhvSSN2jbaYNKHaPC94ZtS2fryJwGwk--8IYtd4RP1pAOOdcRqtzzMsO3jiCLTvAPKXMkhDKFJzwTpNa8SoHnnfjoWIY_5RcocQ) · [Butter Beyond Orion](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdy0sKwyAURuGthH98FS30EYfZQBcQMrgY20ollhttCSF7L8iZfmfEUEsJ0g1hy8vc3SXmBbQftKOwPEOBG5XRPZ20vZGy-joRNv7BGcInFv-CU0YbeyYIz7GucPaiewLXkuEenNZA8Cn7d3tYJH45wZmDTKuR6Q9ZQSlA)

## Shape a scene

| Find it in | Try this |
| --- | --- |
| Fluid → Upstream river | Enable the river and select **River view**. Adjust channel width, depth, speed, length, meander and rapids. When disabled, the flow slider alone sets discharge. |
| Fluid → Spray & droplets | Choose fine and coarse radii in millimeters. Increasing the radius exponent favors smaller drops. |
| Fluid → Hydrodynamics | Adjust turbulence, plunge, chop, foam life, current and damping. Use **Oil & glue** to tune interference colors, stretch and trapped bubbles. |
| World → Skybox | Choose the landscape sky, six photographic panoramas, Aurora or Deep space. Adjust rotation, height, brightness and drift under **Horizon**. |
| World → Rock formations | Vary height, width, tilt and strata. Use **Landmarks** for pyramid tiers, chimney height, window lighting and cave height. |
| World → Palm trees / Alien flora | Shape palms or add luminous mushrooms, tendrils and drifting spores. |
| World → Macaw flock | Choose Lo-fi, Hi-fi or Ultra hi-fi geometry and set flight speed, wings, spacing and feather glow. |
| World → Campfire & steam | Choose an open bank, rock shelter or deep cave. Change convection speed, spark drag, coal glow, light, curl and smoke lift. |
| World → Key light / Fill light / Rim light | Raise power, position each source in three dimensions and aim its beam. Try a low angle across wet stone. Change reflected moonlight, planet light and starlight under **Celestial light**. |
| Fluid → Liquid | **White Ribbon** uses **Elmer’s Glue**, a pearly, viscous material with long strands. Tune surface tension, viscosity, flow and fluidity independently. |
| Fluid → Lip & envelope | Set envelope depth to 100% and reduce sustain to create bursts. Adjust lip width, projection and breakup. Use **Spray & droplets** for size, stretch and shape variation. |
| World → Vegetation & hemp | Switch to **Silver Meadow** for windblown grass, then vary shrub density, hemp height, leaf spread, autumn color and wind sway. |
| World → Weather & storms | Try **Jade Monsoon**, switch the weather to hail or snow, adjust side drift and particle size, then use **Ice waterfall** to freeze the curtain. Some storm presets use flashes. Set Lightning to 0% to disable them. |
| World → Space | Try **Infinite Fold**, **Saddle of Stars** and **Mercury Loop**. Change curvature and use Live math to tune the spatial modulation. |
| Render → Texture mode | Choose Retro, Medieval, Film, Photorealistic or Ultra photorealistic. Texture mode and wave mesh detail are independent. |
| Render → Camera & motion | Choose Drift, Crane, Dolly or Orbit, then adjust easing, speed, lens blur, focus, field of view, roll and cinematic bars. Use Manual to stop the path. |
| Live math → Waves → Tune waves | Change wave number, phase, harmonics, modulation, damping and travel. The plot shows four directional swells. The grid separately simulates the impact waves. |
| Motion → Wind & gusts | Set the wind bearing, gust period, bending and leaf flutter. Use Leaf shower to vary the shape, movement and color of drifting leaves. |
| Fluid → Pool & shoreline | Change the span, bank spacing and depth. Tune reflections, clarity, current, foam and caustics. |
| Fluid → Boiling & mud | Click Bring to boil. Adjust bubble size, vent distribution, kick and vapor. Cooling to the boiling point or fully freezing the cascade stops the vents. |
| World → Planets & moons | Raise a body's angular radius from zero and adjust its position, surface, phase and orbit. |
| World → Lightning | Choose Forked, Chain, Sheet, Florida or Crawler. Increase Lightning to see strikes and tune afterglow, position and branching. |

## Save and remix

Press **X** for a seeded randomizer with preview, reroll, ten recipes and fifteen groups you can lock. Coherent starts from a preset. Remix keeps your current scene as the starting point. All random lets settings vary independently. Tilt and shape bias the distribution. Extreme resolutions, mesh detail and debug views require separate opt-in.

**J → Copy URL** compresses a patch against the named preset and encodes it as Base64url in the fragment. It includes camera and scene clocks, custom colors, LFOs, envelopes and settings. Links depend on the corresponding preset remaining available. Edited scenes may have longer URLs. Use JSON or an original PNG to preserve active objects and the stick.

Press **J** to view, copy, edit or save a scene as JSON. Press **C** to export a clean PNG with that scene in the EXIF ImageDescription field. To restore a scene, press **J → Open PNG / JSON → Apply**, or paste JSON and apply. Keep the original PNG since image optimizers and sharing services can strip metadata. The file records the settings, camera, playback clock, interactive bodies and stick. The computed wave grid, pending input, particle generator state and transient wet marks restart. An imported scene can change resolution. You can edit that value before applying it.

## Catch the splash

- Press **U → Enable replay** before throwing a stone. While playback runs, a rolling buffer retains up to six seconds of silent video at up to 1080p and 30 fps. Press **U** again to keep the latest clip. Scrub, restart or play at quarter, half or normal speed. **Save replay** downloads a normal-speed WebM. Recording stops for review. Enable it again for the next throw. This needs canvas capture and a WebCodecs VP8 encoder.
- Press **V** to record a longer clip. Choose 1–300 seconds, 24, 30, 50 or 60 fps, bitrate and an available WebM or MP4 encoder. Include the simulation’s audio if it is enabled. Stop, preview and choose **Save video**. Video captures the SDR canvas without menus. Turn off replay before recording.
- For a restorable scene, keep the PNG or JSON. Video exports contain the rendered frames.

## Controls

| Control | Action |
| --- | --- |
| 1–6 | Orbit, Pour, Splash, Skip, Float, Stick |
| Click or drag | Use the selected tool. Hold Pour for a continuous stream |
| Alt + drag or middle drag | Orbit with any tool selected |
| Shift + drag or right drag | Pan |
| Wheel or pinch | Zoom |
| WASD, Q / E, Shift | Fly, descend / ascend, boost |
| I | Turn the view upside down |
| X / J | Randomizer / scene JSON |
| Space / period | Play or pause / one physics tick |
| B / R | Freeze and orbit / recenter |
| [ / ] | Previous / next preset |
| P | Toggle the pixel and surface probe |
| F / U / V | Showcase / instant replay / video recorder |
| T / Page Up / Page Down | Hold or resume a tour / previous cue / next cue |
| M / H / C | Live math / toggle controls / save a PNG |
| ? / Escape | Open / close shortcuts |

Hover or keyboard-focus an inspector control for a short explanation. On narrow screens, tap the Cascɐdè symbol for randomization, scene files, inversion, camera, sound, fullscreen and visibility controls. Tap **Simulation** to open the inspector. To change material properties independently, select a liquid first and then adjust the sliders.

## Startup and frame budget

The monitor identifies the adapter when the browser provides a name. **Software adapter** means frames are being rasterized on the CPU. An unavailable GPU timer only means that the browser withheld timestamps. The benchmark runs in SDR and its download records the adapter label, timing support and output type.

Version 1.0.1 decouples frame pacing from WebGPU completion callbacks. Some [Firefox builds batch these callbacks](https://bugzilla.mozilla.org/show_bug.cgi?id=1870699). A bounded queue and occasional asynchronous GPU measurements let the renderer keep sending frames between batches. Frame intervals measure submission cadence, which may differ from the frames a display presents.

The corner indicator reads **SDR** when the browser or display cannot provide [extended WebGPU output](https://developer.mozilla.org/en-US/docs/Web/API/GPUCanvasContext/configure). Hover or press it for the reason. On compatible systems, HDR headroom sets a linear brightness limit relative to reference white. Shadows and midtones stay on the same curve as SDR. The operating system and display can limit the final brightness.

**Performance → Show monitor** displays frame time, FPS, 1% low, tempo and GPU timestamps when available. The timestamps measure graphics passes. The browser does not expose reliable whole-card utilization or temperature. **Quality lock** targets 30–144 FPS. It adjusts Auto resolution and reserves capacity for the incoming scene in a morph. Fixed output dimensions stay fixed. A target cannot guarantee a minimum FPS.

**Waterfall Sim score** runs The Emerald Window, Copper Mine and Symbiotic Sea. At 1080p Ultra or 4K Ultra each shot warms up for 2.5 seconds and measures 8 seconds. A steady 60 FPS scores 1,000. Each scene contributes `0.8 × mean FPS + 0.2 × 1% low`. The result averages the three and multiplies by 1,000 / 60. Compare runs at the same resolution and refresh rate. Quick check is unscored. Download the results as JSON.

### Measurements during development

A cold Chrome 154 profile using SwiftShader at 384 × 216 produced these single-run measurements. The baseline had 174 scenes and the next build had 180, before the final tour additions. Material uploads now run in bounded batches and the terrain worker receives one decoded mesh. The startup path performed no CPU image readbacks.

| Milestone | Baseline | Updated |
| --- | ---: | ---: |
| Initial bytes requested | 3,544,886 | 3,129,802 |
| First contentful paint | 196 ms | 208 ms |
| First canvas submission | 1,049 ms | 1,107 ms |
| First GPU work complete | 13,577 ms | 11,731 ms |
| First 12 full material layers | 84,216 ms | 45,218 ms |

The earliest preview and canvas submission were slightly slower in this run. Detailed materials finished sooner. These software-renderer numbers do not predict hardware FPS.

Separate Chrome tests measured Lit updates and forced layout at 1200 × 800, with two warmups and 25 samples. Median library opening fell from 56.6 to 10.1 ms, filtering and clearing from 40.0 to 10.8 ms, and hover from 0.73 to 0.24 ms. These timings exclude GPU work, decoding and paint. On the 228-scene build, median open, filter and hover cost 13.3, 12.1 and 0.25 ms respectively. Use `npm run play -- --test --interface --ui-performance` for a local comparison.

Shutter history requires one additional 8-byte-per-pixel texture, around 63 MiB at 4K and 1 GiB at 16K. The caustic map is twice the wave grid size along each axis. Activating the time lens draws the primary spray twice. All three effects start off. The **Off** recipe releases the extra targets on the next rendered frame.


| Detail | Wave grid | Ribbon divisions per side | Procedural spray instances | Planar reflection |
| --- | ---: | ---: | ---: | --- |
| Low | 128² | 44 | 2,600 | One third per axis |
| High | 256² | 88 | 8,500 | Half per axis |
| Ultra | 512² | 152 | 24,000 | Full to 4499 px wide, then half per axis |

The app requests a high-performance adapter. Auto uses the device pixel ratio, except on Low where it caps the long edge at 1100 pixels. Under sustained load Auto can scale down to 60% of its starting dimensions and recovers gradually. Fixed resolutions and captures bypass this adjustment. A live morph uses a second renderer with an incoming image capped at 1920 pixels on its long edge until the handoff. High is the normal starting point. Fallback software adapters start on Low. Changing mesh detail rebuilds the wave field. User interaction supports up to 4,096 additional bodies.

Resolution is independent of mesh detail. At 16∶9, 4K, 8K and 16K request 3840 × 2160, 7680 × 4320 and 15360 × 8640. Other aspect ratios preserve framing. The actual dimensions are shown at lower left. The device texture limit clamps the selected size. Memory and browser canvas limits still apply. At 16K, two half-float buffers and one 32-bit depth buffer alone require about 2.47 GiB. If the device runs out of memory, reload to return to Auto. Start at 4K and increase the resolution while watching the live frame rate.

## Extending Cascɐdè

The [Lit controls](src/ui) compose [shared stylesheets](src/ui/styles) inside shadow roots. Use [FlowAction](src/ui/action.ts) for a toolbar action and [SettingsPanel](src/ui/fields.ts) for a settings group. Import the styles a component needs, then place its own rules last. The [build plugin](build/styles.mjs) compiles static CSS once per module. Scene colors, typography and glass controls travel as inherited custom properties. See the [style guide](src/ui/styles/README.md).

A new prop starts in [the prop registry](src/gpu/props.ts). Give it an id, WGSL vertex and fragment entry points, an instance-count function and either a static vertex count or a mesh generator keyed by quality. Macaws use a generated mesh. The grove and bats use procedural vertices. Mark blended draws as transparent and order them after opaque geometry. The registry caches each generated mesh until disposal.

For a slider, add its default and range to [settings](src/sim/settings.ts), give it a [tooltip](src/ui/advice.ts), then use the reusable [SettingsPanel](src/ui/fields.ts) in the inspector. [Texture studio](src/ui/texture.ts) is a small example. The [texture definitions](src/sim/textures.ts) generate slider bounds, initial values and help from one table. New parameters still need a simulation or shader consumer and a test. Keep the order of packed shader uniforms synchronized with [Globals](src/gpu/common.wgsl).

## Implementation

- Three.js supplies cameras, projection and inverse transforms, pointer picking, vectors, and the polyhedra that form the gorge. The renderer in [src/gpu](src/gpu) sends these directly through native WebGPU pipelines and WGSL.
- [Simulation](src/sim/dynamics.ts) integrates interactive bodies at a fixed 120 Hz. Height samples from [the triangulated bed](src/sim/terrain.ts) drive collisions and feed the GPU boundary conditions. Drops add impulses and wet marks. A spatial hash finds neighboring stones and balls, and contact impulses use density, radius and restitution. The physics clock is independent of the camera clock.
- [The compute kernel](src/gpu/waves.wgsl) advances height, vertical velocity, foam and moisture on two alternating grids. The interior approximates ηₜₜ = c²∇²η − γηₜ plus a short-range dispersive correction and localized forcing. The solver substeps until cΔt/Δx ≤ 0.6. The Klein bottle identifies the horizontal edges and reverses the tangent coordinate at the vertical seam.
- [Falling sheets](src/gpu/falls.wgsl) use a flight-time parameter, gravity, seeded turbulence and advected noise. The pool combines computed gradients, directional waves and fine normal perturbations. [Refraction](src/gpu/pool.wgsl) follows Snell's law, marches against scene depth and attenuates each channel using exp(−σd). Droplets use two analytical sphere interfaces. Rays outside the view have limited scene information.
- Photographic modes use local 2K color, normal and packed material maps from [Mossy Rock by Rob Tuytel](https://polyhaven.com/a/mossy_rock) (CC0), sampled on three axes. Ultra adds a second scale of surface detail. Scans of [rock faces](https://polyhaven.com/a/rock_face_02), [mossy boulders](https://polyhaven.com/a/rock_moss_set_01), [ferns](https://polyhaven.com/a/fern_02) and shrubs are instanced in the gorge. The sky uses a [forest panorama](https://polyhaven.com/a/forest_slope). See [asset credits](public/THIRD-PARTY-NOTICES.txt).
- Earth combines [daylight imagery](https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/) with [night lights](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/). Other textures include NASA’s [Blue Marble](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/), the NASA/ESA [Hubble Jupiter map](https://science.nasa.gov/asset/hubble/jupiter-global-map-2019/) and a [Solar System Scope Mars texture](https://www.solarsystemscope.com/textures/) based on NASA data. The maps and sky panoramas are compressed and resampled for the browser. [Full credits and licenses](public/THIRD-PARTY-NOTICES.txt).
- [Thermal and optical models](src/sim/environment.ts) estimate ice growth with a one-phase Stefan approximation and spark motion with gravity and drag. The pool uses a height field. The renderer approximates reflections and refraction with planar and screen-space passes. The highest texture setting still combines scans with procedural geometry, materials and particles.
- [Parameters and presets](src/sim/settings.ts) define the units, ranges, material defaults and initial states. [Lit elements](src/ui) expose them to the inspector. Settings and captures stay local.

## Verification

```sh
npm run check
npm test
npm run build
npm run test:browser
```

For a focused Chrome test, run `npm run play -- --test --desktop`. Replace `--desktop` with `--interface` for every slider and routing target, `--compact` for a small drawing surface, `--tour` for presentation and slides, `--capture` for media export and replay, `--studio` for a simulated microphone and sidechain, `--audio` for audio, `--benchmark` for the unscored benchmark, `--startup` for cold start or `--optics` for the optical effects.

The browser test requires a locally installed Google Chrome. It launches an isolated headless profile with SwiftShader, tests the built application, and saves desktop and mobile screenshots in `.cache/`. Software Vulkan can take several minutes. The app itself doesn't require a running Node process after a production build.

## License

Cascɐdè is licensed under the [GNU Affero General Public License, version 3 only](LICENSE) (`AGPL-3.0-only`). Bundled libraries, recordings, textures and other third-party assets retain their own terms. See [third-party notices and credits](public/THIRD-PARTY-NOTICES.txt).

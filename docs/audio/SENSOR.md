# Sens0R

**Apps → Sens0R** turns motion in the scene into control signals. You can make a splash raise the spray or have the light change with each lightning strike. This works with sound off. A microphone or song connected to [Input](INPUT.md) can keep driving its own settings.

[![Rain hits mapped to Spray with level and trigger displayed side by side](../studio/sensor-linked-19.webp)](../studio/sensor-phone-2x-19.webp)

## Make rain throw spray

1. Choose a rainy preset in [Local Forecast](../REGIONAL-WEATHER.md). Resume the simulation. Open **Apps → Sens0R** and select **Rain**.
2. Watch the two traces. **Level** follows the strength of the rain over time. **Trigger** jumps on individual hits and falls away. Try **Trigger**.
3. Choose **Map Rain trigger**, select **Spray** as the target and look at the proposed range. **Add Spray connection** makes the link. Browsing the targets leaves your scene alone.
4. Watch the Spray row. The first value is the setting you made. The other is what you get with all current modulation. Adjust the amount on this connection if it hardly moves or is pinned at the maximum.
5. Change **Trigger decay** for a shorter burst or longer tail. Use **Retrigger delay** to space the bursts apart. To hear the weather in an instrument, try the same route to a sound parameter with audio already enabled.

Closing the window leaves the connection working. Remove a route from its target row, or use Sens0R’s undo for an edit in this scene.

## Which source belongs where?

| Goal | Use | What changes |
| --- | --- | --- |
| Follow one part of the simulation | **Sens0R → Signals** | Choose Crest, Impact, Spray, Rain, Lightning, Wind, Fire, Pattern, Branching or Pigment. Each offers a level and a trigger. |
| Blend the current, fall and pool | **Sens0R → Water pickup** | Change the weights of the continuous water signals and their reflections. See the readings before the blend. |
| React to objects hitting one area | **Sens0R → Contacts** | Adjust impact sensitivities and pickup radius. The Impact preset also sets shared detector timing, ADSR and depth. |
| Feed the combined Water signal to existing Input connections | **Connect Water** in Sens0R | Replace the current shared source. If a device or tab is active the replacement names it and shows how many shared connections change. |
| Follow a song, microphone or mixer | **Input** | Choose a source, test it, then connect. Incoming EQ and compression are available for external sound. |

![Water pickup showing the contribution of each part of the waterfall](../studio/sensor-water-19.webp)

Water uses the same four lanes as the main input. It changes their meaning to Combined, Crest, Impact and Spray. Replacing a tab or mic releases its capture. Reconnecting it can require browser permission again. The ten scene signals are independent of that switch.

## Four patches to try

Each one lets the scene play an instrument.

Start each from a fresh **Hidden Sanctuary**, High quality, 1× time, no input connected. Open **Mixer** with **L**. Start at low Master volume. Set **Mixes → Follow scene** to **0%** for these comparisons so the overall gain stays independent of flow, ice and camera distance. Enable audio deliberately when ready. Solo the indicated strips and clear those solos afterwards. Leave unspecified settings at the scene values.

**Making a connection.** On a destination slider open its waveform control, then hold the pink dot or focus it and press **↓**. An ordinary click toggles the connection. Choose the full name under **Scene · follow** or **Scene · trigger**. Set the signed amount. Editing connects it. Use relative amounts with **Map range** off unless a range is given. For ranges here use **+100%**, **Scale 1**, **Curve 1**. LFOs A–D can still modulate the same dial, but each dial has only one pink source.

**Shared detector.** Under **Sound → Audio input & sidechain → Scene followers & triggers**, start with Scene depth 100%, Scene trim 0 dB, Follower attack 18 ms, Follower release 225 ms, Scene threshold −18 dB, Retrigger delay 105 ms and Trigger decay 320 ms. Each recipe lists its exceptions. These settings affect all ten scene sensors. Each sensor keeps its own timer. There is no need to connect Water or request a microphone.

### 1. Skip a bass line

**Listen for a brighter first impact and gaps between the later bounces.** Solo **Synth**.

1. Under **Water pickup**, set Plunge line and Reflected energy to 0%, Contact blend to 100%, Pickup radius to 0 m. Leave Skip sensitivity at 1×. Set Drop, Splash, Object and Rain sensitivities to 0×. This isolates skips on the Impact lane, including final water entry. Waterfall pickup can stay at zero.
2. Set Retrigger delay to **160 ms**, Trigger decay to **260 ms**. Under **Mixer → Synth** use the **Orchard dub** pattern, Synth level 0%, Bass glide 0 ms and Filter peak 1,000 Hz. Keep Root pitch 110 Hz and Audio tempo 96 BPM. Choose the pattern in the notes selector. A whole sound preset would also change the tone and level.
3. Map **Impact trigger → Synth level +42%** and **Impact level → Filter peak 1,000–3,600 Hz**. Press **4** for Skip and throw along open water. Try 320 ms to hear fewer contacts. Disconnect the filter mapping to compare a fixed brightness.
4. For a rhythmic variation, set the authored Synth level to 38% and change its trigger amount to **−22%**. The two-bar bass and upper parts now keep time. Impacts leave small holes in the phrase. A positive trigger at nonzero scene depth takes over the clock and plays bass only. Changing the sign changes the performance.

### 2. Scrub a frozen second of water with rain

**Hear one section of the falls replace another while the weather changes.** Solo **Grains**. Keep Low roar and Fine spray on the Falls strip. The live tap is before its fader.

1. Under **Mixer → Water → Granular synth**, set Grain level 40%, Live waterfall 100%, Capture history 1,000 ms, Grain length 180 ms and Grains per second 6. Set Sample position, Grain scatter, Reverse grains, Tuned grains and Burst mix to 0%. Set Transpose to 0 st. Use Grain attack 50% and Grain plateau 0%.
2. Let the live buffer fill. For an obvious contrast, move Fine spray from high to low during capture. Set **Freeze capture** to 1. The water keeps moving. Check that the grain display says **Frozen**.
3. Set **Apps → Local Forecast** to Rain, Fall speed 1× and Lightning 0%. Map **Rain level → Sample position +100%**. Move weather Intensity through 0%, 50% and 100%, pausing at each value. Old, middle and recent material should pass under the grain window. The source determines whether those slices sound distinct.
4. Shrink Capture history to 180 ms. The position can still move while every grain reads the whole buffer. Restore 1,000 ms and roll the capture again. A saved freeze primes a fresh buffer on load. It does not carry the captured samples. See [Live grains](GRAINS.md).

### 3. Grow a phrase

**New shoots play notes. Open branches color the following notes.** Solo **Synth**.

1. Under **World → Growth & vines → Branching vines & roots**, apply **Rain bells**. Keep Growth duration 12 s, Growth head start 0%, Regrowth loop 1, Rain & splash response 1 and Flower glow 0.53×. Make the routes by hand. [Link growth accents](../../src/sim/branch-music.ts) is a nearby shortcut with its own tone, timing and amounts.
2. Set Retrigger delay **355 ms**, Trigger decay **390 ms**. Choose **Firefly keys** in the Synth pattern selector. Set Synth level 0%, Synth register +12 st, Root pitch 196 Hz, Audio tempo 72 BPM, Note length 0.50×, Bass glide 0 ms and Filter peak 920 Hz.
3. Map **Branching trigger → Synth level +42%**, **Branching level → Filter peak +25%** and **Branching trigger → Flower glow +16%**. Choose **Restart scene & growth**. This patch leaves a few seconds of quiet before the first opening.
4. Compare Clear and Rain at 50% intensity, restarting each pass. Then set Rain & splash response to zero. Rain changes how far the leaves spread. The number of notes stays the same. To thin the phrase while preserving the color change, use 710 ms. For a finished arrangement, load [The Bell in the Leaf](../LIVING-SCORE.md#follow-an-instrument).

### 4. Let a fire fall silent

**Douse the picture and hear the generator die away. Relighting plays a low note.** Solo **Fire** and **Synth** together.

1. In **World → Campfire & steam**, turn on Campfire with Firelight 1.5× and Flame height 1.5 m. Leave Oil drums at zero and the stick cold. In **Mixer → Voices → Fire**, start Flame rush, Timber pops and Ember crackle at zero. Keep Fire activity 1× and Spark spread 42%. Use the default Orchard dub Synth with level zero.
2. Map **Fire level → Flame rush +60%**, **Fire level → Timber pops +28%**, **Fire level → Ember crackle +48%** and **Fire trigger → Synth level +32%**. Choose **Douse fire**, wait about two seconds, then **Relight**. A dry pit yields 30%, 14% and 24% respectively. A hot stick or burning barrel can keep the aggregate sensor open.
3. Try heavy Rain without dousing. Rain does not put this pit out. Pour or splash onto the fire for a physical interaction. A falling Fire level does not produce a Fire trigger. Relighting must cross threshold from below. The Fire generator’s own pops remain stochastic.

To leave any comparison, clear solos and reload the starting scene or a previously saved link. Disconnecting a mapping restores its base contribution. Other automation, existing audio tails and manual edits remain.

## When the trace is flat

Check the selected signal name above the graph. **Clear sky** means there are no rain strikes. **Dye off** means there is no pigment to follow. Pausing the scene holds the graph. If Level moves but Trigger never rises, lower **Scene threshold**. The dashed line shows the current threshold. Mapping a source starts a fresh detector so a past hit won't fire again when you connect it.

## Verification

The [device tests](../../tests/sensor-device.mjs) cover a Rain trigger routed to Spray alongside an existing oscillator, an Impact trigger controlling Flow rate by touch, editing, keyboard use and undo. The [environment tests](../../tests/environmental-browser.mjs) check contact settings with an external input. Opening the app alone neither creates audio nor asks for permissions.

The 890 px layout measured 647 px tall on Signals, 756 on Water pickup and 682 on Contacts. The narrow route test used a 375 × 680 viewport at double density. On this test host, the median extra processing time for two 120 Hz ticks was about 0.018 ms with no prior routes, or 0.001 ms with an existing Impact route. The detector measurements exclude painting and GPU readback. Folding, covering or closing the panel releases the temporary meters. Any signals still in use remain active.

[Input](INPUT.md) · [Mixer](../GUIDE.md#mix-the-channels) · [Studio map](../STUDIO-MAP.md)

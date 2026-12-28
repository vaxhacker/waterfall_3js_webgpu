# BAD MATH

Two counters drive a bass drum and a metallic accent. When they land together you hear a harder strike. High ticks gather in the gaps and some hits split into quick rolls.

## Hear the two clocks

1. With audio enabled and WɐtérfɐllSim playing, open **BAD MATH** and raise **Level** gradually. The instrument starts at zero. Opening or closing its window leaves the performance alone.
2. Choose **Split axle** and press **Apply**. For a clear comparison set **Fills** and **Burst** to zero, turn **Chance** up to 100% and press **Cut feedback**.
3. Drag the square under each row. A period of 5 puts a bass hit every five sixteenths. B at 7 adds a metallic accent every seven. From a shared start, they meet again 35 sixteenths later.
4. Move **B offset** from 0 to 1. The first meeting moves to step 15 counting from zero. A keeps its timing. **A+B in** counts down to the next joint trigger before the gate. **No overlap** means those two periods and that offset can never coincide.
5. Raise **Fills** for high ticks. Lower **Chance** to leave holes, then raise **Burst** to squeeze two to four strikes into a single swung sixteenth. The two clock slides set spacing for the generator. Individual marks show its output.

## Let a groove change a little at a time

Apply **Split axle**. Set **Loop length** to 16 sixteenths and turn **Memory** to 80%. On the next pass each step independently has an 80% chance to reuse its previous decision. The other steps ask the two clocks, fills, gate and burst controls for a fresh result. A fresh result can sound the same. Zero keeps the original free-running pattern. At 100% every step repeats.

The bracket between the **Loop length** and **Memory** dials marks the phrase. Press **Freeze** when you hear a phrase you like. The strip turns green and **A+B in** counts down to the next recorded joint hit. The held length stays fixed even if the length dial moves. It holds the last 1–32 steps in time with the clock, including rests, accents, rolls and the random variations in tone and pan. If you have played fewer steps, the opening pattern supplies the missing positions. In preview you get the opening pattern. **Release** lets new choices through again according to Memory. Lower Memory if everything keeps repeating.

While frozen you can still change the sound with **Snap**, **Bend**, **Voice** or the shared root. Changes to the loop length take effect on release. A saved scene or shared link keeps the frozen decisions.

## Shape an impact

Drag the square in **Voice** right to increase FM depth and up to extend decay. The drawing models how the attack changes as the sound dies away. **Snap** adds a sharper noise attack. **Bend** deepens the initial pitch drop.

**Route B** changes one parameter on B hits, including joint strikes. The number beside Route B shows the target after **Amount**. Try **Pitch** with Amount at −50% for a one-octave drop. A positive amount raises pitch. FM depth and bend stay within 0–100%. Body decay tops out at 850 ms after routing. Metallic hits and the early strikes in bursts are shorter.

**Feedback** crosses echoes between the two ears every three 32nd notes. Each repeat loses low and high frequencies. A soft limiter bounds the signal and the return gain cannot exceed 82%, even with modulation. **Cut feedback** zeros the dial and keeps any assigned routes. A live modulation source can still raise it.

Use arrows on a focused control or on the voice plot. Shift takes larger steps on the plot and gives finer control while dragging a knob. Click a value to type it. The pin saves a shortcut. A–D and SC map the same parameters to modulation sources.

## Read the gate

**Preview** shows a simulated pass from the beginning. While running, the marker follows events as they sound. An outline indicates a candidate, a slash a skipped trigger and stacked bars the number of strikes. Changes affect the next unscheduled hit. **Peak** measures either ear before the channel strip, so mixer mute, solo or level can still silence the patch.

The **Seed** determines variation in fills, bursts, tone and stereo position at each shared step. Keep the same seed, settings, clock position and modulation to repeat a passage. A patch preset leaves a Level you set, shared tempo, root, swing, mixer and modulation assignments alone. While the instrument is silent, a patch also [sets its level](MIXES.md#new-sounds-find-their-level). Save the scene to keep those together.

## Patches to try in future scenes

| Setting | Starting patch | Gesture |
| --- | --- | --- |
| Baatara Gorge | Glass shaft | Let the stereo return trace each drop, then shorten Decay as the camera reaches the basin. |
| Blood Falls | Iron teeth | Pull Bend down to leave a metallic scrape over the low impacts. |
| Tumpak Sewu | Undertow | Raise Fills gradually as separate streams come into view. |
| Trümmelbach | Fault line | Bring Feedback up from zero to give the interlocking cracks a short tunnel echo. |

These are listening suggestions. Applying a patch changes only this instrument.

The [instrument design study](../../reports/VST%20instrument%20design%20through%20time.md#show-the-cause-of-a-rhythm-and-the-drift-of-a-receiver) explains the counter display and the distinction between fixed signal paths and controls.

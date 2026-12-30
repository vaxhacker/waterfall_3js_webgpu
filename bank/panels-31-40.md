# Device bank · 31–40

[← Previous group](panels-21-30.md) · [All 94 devices](README.md) · [Next group →](panels-41-50.md)

<a name="panel-31"></a>

## 31 · Shoal Patrol

A 32-band filter whose levels follow a wave travelling across the spectrum. Neighbouring bands go to opposite sides, so the left and right curves differ.

Drag sideways to shift the wave. Arrow keys move it 1 %, Page Up and Page Down 10 %. The white pointer marks your offset and the boat marks where the moving wave is now.

**Sonar** · 32 bands, 31 Hz to 16 kHz

[Measured controls](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/8263d8c3857eae6732013e30b54fc5b05c512d33/callouts/821.webp) · [Feature ledger and limits](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/821)

![Shoal Patrol control guide](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/bb6b450d26b963d19f10b4ff4e5beab81e684e1d/shots/31/slate.jpg)

<a name="panel-32"></a>

## 32 · Ferry-Go-Round

An auto-pan and tremolo effect. A reader travels along two drawn waves, one for the left gain and one for the right, and two buoys mark the part of the trip where the waves count.

Port is left and Starboard is right. The gauges show the gain at the white reader line. Drag a brass buoy to resize the moving span, or use the arrow keys, 5 % at a time with Shift.

**Gauges, chart and buoys** · Buoys stay at least 14 % apart

[Measured controls](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/8263d8c3857eae6732013e30b54fc5b05c512d33/callouts/822.webp) · [Feature ledger and limits](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/822)

![Ferry-Go-Round control guide](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/bb6b450d26b963d19f10b4ff4e5beab81e684e1d/shots/32/slate.jpg)

<a name="panel-33"></a>

## 33 · Otter Space

Four otter pilots each replay short grains of one strip at their own speed. A 4 by 4 grid lets any pilot's sound bend the speed of any other, or its own.

Tap an otter to load its faders below. The number under the name is its base speed, or Muted when its volume is 0. All four keep playing whichever one is selected.

[Measured controls](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/8263d8c3857eae6732013e30b54fc5b05c512d33/callouts/823.webp) · [Feature ledger and limits](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/823)

![Otter Space control guide](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/bb6b450d26b963d19f10b4ff4e5beab81e684e1d/shots/33/slate.jpg)

<a name="panel-34"></a>

## 34 · Wild Rice Cooker

An effect that keeps the last moments of the input and plays them back as short overlapping grains. A curve you draw bends the pitch inside every grain.

Tap anywhere on the pot to freeze. Recording stops and the grains keep using the sound already held. Tap again to record fresh input. The button shows the length in use, set by the Window slider.

**Cooker** · 2 to 1024 ms, starts at 768 ms

[Measured controls](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/8263d8c3857eae6732013e30b54fc5b05c512d33/callouts/824.webp) · [Feature ledger and limits](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/824)

![Wild Rice Cooker control guide](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/bb6b450d26b963d19f10b4ff4e5beab81e684e1d/shots/34/slate.jpg)

<a name="panel-35"></a>

## 35 · Millwheel Meltdown

A filter that steps through a drawn pattern in time with the song. Each of up to 16 steps has its own cutoff and resonance, and the wheel shows which one is playing.

Display only. It turns once per pattern, and the number in the middle is the step playing now.

[Measured controls](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/8263d8c3857eae6732013e30b54fc5b05c512d33/callouts/825.webp) · [Feature ledger and limits](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/825)

![Millwheel Meltdown control guide](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/bb6b450d26b963d19f10b4ff4e5beab81e684e1d/shots/35/slate.jpg)

<a name="panel-36"></a>

## 36 · Bent Reed Saloon

A waveshaper. You draw the curve that turns input level into output level. Silence always stays silent, because the centre point cannot be moved.

Display only. While the song plays, the ten reeds light up in turn, once across in every bar.

[Measured controls](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/8263d8c3857eae6732013e30b54fc5b05c512d33/callouts/826.webp) · [Feature ledger and limits](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/826)

![Bent Reed Saloon control guide](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/bb6b450d26b963d19f10b4ff4e5beab81e684e1d/shots/36/slate.jpg)

<a name="panel-37"></a>

## 37 · Ice Sieve Fizz

A spectral gate. It splits the sound into narrow frequency bins, keeps the ones louder than a threshold, and can distort or shift what is left.

Drag the gold line up or down. Bins louder than the line stay. The bars are a built-in test pattern that moves with the song clock, not a picture of your sound.

**Threshold** · -96 to 0 dB, starts at -56 dB. Page keys move 6 dB

[Measured controls](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/8263d8c3857eae6732013e30b54fc5b05c512d33/callouts/827.webp) · [Feature ledger and limits](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/827)

![Ice Sieve Fizz control guide](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/bb6b450d26b963d19f10b4ff4e5beab81e684e1d/shots/37/slate.jpg)

<a name="panel-38"></a>

## 38 · Chop House Special

A step pattern that chops the sound. The same drawn steps can control volume, a low-pass filter or left and right position.

Roll replaces every step with a new pattern and raises the order number. Complexity sets how busy the next roll will be. Moving it does not change the steps you have now.

**Roll and Complexity** · 0 to 100 %, starts at 60 %. Fills appear from 70 %

[Measured controls](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/8263d8c3857eae6732013e30b54fc5b05c512d33/callouts/828.webp) · [Feature ledger and limits](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/828)

![Chop House Special control guide](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/bb6b450d26b963d19f10b4ff4e5beab81e684e1d/shots/38/slate.jpg)

<a name="panel-39"></a>

## 39 · High Mist Inn

A long stereo reverb. Part of its tail can be shifted in pitch and fed back in, so the echoes climb or sink, and a three-band filter shapes the result.

Display only. The sign shows the Pitch setting, more windows light up as Shimmer rises, and the neon turns pale blue while Freeze is on.

[Measured controls](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/8263d8c3857eae6732013e30b54fc5b05c512d33/callouts/829.webp) · [Feature ledger and limits](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/829)

![High Mist Inn control guide](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/bb6b450d26b963d19f10b4ff4e5beab81e684e1d/shots/39/slate.jpg)

<a name="panel-40"></a>

## 40 · Spray Glass Disco

An effect that cuts each hit in the input into short grains, changes their pitch and timing, and sends them on through an echo with 1 to 4 voices.

The volume shape of each grain. Drag the three gems up or down, or pick one and use the arrow keys. The ball and the shards turn the other way when Reverse is on.

**Grain envelope** · Rise and Fall 0 to 100 %, Body 5 to 100 %

[Measured controls](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/8263d8c3857eae6732013e30b54fc5b05c512d33/callouts/830.webp) · [Feature ledger and limits](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/830)

![Spray Glass Disco control guide](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/bb6b450d26b963d19f10b4ff4e5beab81e684e1d/shots/40/slate.jpg)

[← Previous group](panels-21-30.md) · [All 94 devices](README.md) · [Next group →](panels-41-50.md)

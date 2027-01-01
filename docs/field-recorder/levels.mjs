// From the project root, run node docs/field-recorder/levels.mjs.
// Add --all for the manual setups and shotgun directions. No device input
// or mixer gain. This measures one complete loop at the output of the rig.
import { quiet, soundPage } from '../../build/sound-levels.mjs'
import { launchChrome } from '../../tests/launch-chrome.mjs'

const browser = await launchChrome({ ...quiet, args: [...quiet.args, '--disable-gpu'] })
try {
  const page = await soundPage(browser, `
    import { joinLoop } from './packages/waterfall-core/src/sim/sound-studio'
    import { fieldRecordings } from './packages/waterfall-core/src/sim/field-design'
    import { fieldRoomProcessor, fieldRoomSource } from './packages/waterfall-core/src/audio/field/room-processor'
    import { arrange, layouts, fieldFrame, fieldMics, focusInput, playRail, railSounds } from './packages/waterfall-core/src/sim/field-mic-design'
    window.rig = { joinLoop, fieldRecordings, fieldRoomProcessor, fieldRoomSource, arrange, layouts, fieldFrame, fieldMics, focusInput, playRail, railSounds }
  `)
  const count = await page.evaluate(() => window.rig.fieldRecordings.length)
  console.log('Recording\tSetup\tLUFS\tLU vs Original\tSample peak dBFS')
  for (let take = 0; take < count; take++) {
    const rows = await page.evaluate(async ({ take, all }) => {
      const { joinLoop, fieldRecordings, fieldRoomProcessor, fieldRoomSource, arrange, layouts,
        fieldFrame, fieldMics, focusInput, playRail, railSounds } = window.rig
      const { name, file, format = 'mp3', channels = 2, railTrim } = fieldRecordings[take]
      const rate = 48000
      const path = take ? `audio/field/${file}.${format}` : 'audio/water.wav'
      const url = JSON.parse(document.getElementById('cascade-audio').textContent)[path] ?? path
      const bytes = await (await fetch(url)).arrayBuffer()
      const input = await new OfflineAudioContext(2, 1, rate).decodeAudioData(bytes)
      if (input.numberOfChannels !== channels) throw Error(`Unexpected channels in ${name}`)
      const offset = joinLoop(input), frames = input.length - Math.round(offset * rate)
      const original = new AudioBuffer({ length: frames, numberOfChannels: 2, sampleRate: rate })
      for (const ear of [0, 1]) {
        const front = input.getChannelData(ear).subarray(input.length - frames)
        const out = original.getChannelData(ear)
        out.set(front)
        if (channels === 4) {
          const rear = input.getChannelData(ear + 2).subarray(input.length - frames)
          for (let i = 0; i < frames; i++) out[i] = (out[i] + rear[i]) / 2
        }
      }
      const reference = window.loudness(original, 0)
      const row = (label, { whole, peak }) =>
        [name, label, ...[whole, whole - reference.whole, peak].map(x => x.toFixed(2))].join('\t')
      const rows = [row('Original', reference)]
      const setups = railSounds.map(({ label }, i) => [label, playRail(i, railTrim)])
      if (all) {
        setups.push(['Studio condenser', fieldMics.defaults], ...layouts.map((label, i) => [label, arrange(i)]))
        for (let i = 0; i < channels; i++) setups.push([['FL', 'FR', 'RL', 'RR'][i], focusInput(i, channels)])
      }
      const module = URL.createObjectURL(new Blob([fieldRoomSource()], { type: 'text/javascript' }))
      try {
        for (const [label, mix] of setups) {
          const ctx = new OfflineAudioContext(2, frames, rate)
          await ctx.audioWorklet.addModule(module)
          const mic = new AudioWorkletNode(ctx, fieldRoomProcessor, {
            numberOfInputs: 2, outputChannelCount: [2], channelInterpretation: 'discrete',
            processorOptions: { ...fieldFrame(mix), live: true },
          })
          const source = ctx.createBufferSource()
          source.buffer = input
          source.connect(mic, 0, channels === 4 ? 1 : 0)
          mic.connect(ctx.destination)
          source.start(0, offset)
          rows.push(row(label, window.loudness(await ctx.startRendering(), 0)))
        }
      } finally { URL.revokeObjectURL(module) }
      return rows
    }, { take, all: process.argv.includes('--all') })
    console.log(rows.join('\n'))
  }
} finally {
  await browser.close()
}

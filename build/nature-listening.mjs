// After npm run build, run node build/nature-listening.mjs [quad WAV directory].
// The rehearsal kit stays local. Only sound already in this checkout is used.
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { launchChrome } from '../tests/launch-chrome.mjs'
import { quiet, soundPage } from './sound-levels.mjs'

const out = '.cache/nature-listening'
const loops = process.argv[2]
mkdirSync(out, { recursive: true })
for (const name of ['LICENSE.txt', 'THIRD-PARTY-NOTICES.txt', 'icon.svg', 'icon-180.png', 'intro.webm', 'preview.webp'])
  copyFileSync(join('dist', name), join(out, name))
copyFileSync('dist/offline.html', join(out, 'WaterfallSim.html'))

// Build links with the app's own scene writer. Work by recording name on disk
// so the listening order doesn't depend on the position in the picker.
const browser = await launchChrome(quiet)
async function render() {
  const page = await soundPage(browser, `
    import { SoundMixer } from './packages/waterfall-core/src/sim/sound-morph'
    import { preset } from './packages/waterfall-core/src/sim/settings'
    import { CameraRig } from './packages/waterfall-core/src/sim/camera'
    import { Simulation } from './packages/waterfall-core/src/sim/dynamics'
    import { sceneJSON, restoreScene } from './packages/waterfall-core/src/sim/config'
    import { shareURL, readShare } from './packages/waterfall-core/src/sim/share'
    import { bank } from './build/ready-sounds.mjs'
    import { fieldRecordings } from './packages/waterfall-core/src/sim/field-design'
    import { wf33Sounds } from './packages/waterfall-core/src/sim/wf33-design'
    Object.assign(window, { SoundMixer, preset, CameraRig, Simulation, sceneJSON, restoreScene,
      shareURL, readShare, bank, fieldRecordings, wf33Sounds })`)
  return page.evaluate(async () => {
    const brine = wf33Sounds.findIndex(sound => sound.name === 'Brine')
    const scenes = []
    let demo
    for (const file of ['odenwald', 'tay', 'thunder', 'bronx', 'sterling', 'seran', 'keppel', 'bako']) {
      const index = fieldRecordings.findIndex(take => take.file === file)
      if (index < 0) throw Error('Missing recording ' + file)
      const scene = {
        ...preset(0), ...Object.fromEntries(bank.map(({ key }) => [key, 0])),
        audioFieldTake: index, audioField: 65, audioResponse: 0,
        audioFieldMic1Model: 9, audioFieldRigEnable: 1, audioFieldRigMix: 60, audioFieldRigWet: 10,
        ...(brine < 0 ? {} : { audioWf33: 18, audioWf33Sound: brine, audioWf33Path: 2, audioWf33Bars: 8,
          audioWf33Bright: -12, audioRoot: 98, audioTempo: 88 }),
      }
      const camera = new CameraRig()
      camera.frame(scene)
      const text = sceneJSON(scene, camera, new Simulation(), 0)
      const hash = new URL(await shareURL(text, 'https://cascade.test/')).hash
      const { settings } = restoreScene(await readShare(hash), new CameraRig(), new Simulation())
      if (settings.audioFieldTake !== index || (brine >= 0 && settings.audioWf33Sound !== brine))
        throw Error('Wrong sound in saved link for ' + file)
      scenes.push({ ...fieldRecordings[index], hash })
      demo ??= scene
    }
    const buffer = await window.renderSound(demo, 28)
    const pcm = new Float32Array(buffer.length * 2)
    for (let ear = 0; ear < 2; ear++) {
      const channel = buffer.getChannelData(ear)
      for (let i = 0; i < channel.length; i++) pcm[2 * i + ear] = channel[i]
    }
    const bytes = new Uint8Array(pcm.buffer)
    let raw = ''
    for (let i = 0; i < bytes.length; i += 32768) raw += String.fromCharCode(...bytes.subarray(i, i + 32768))
    return { audio: btoa(raw), scenes, paired: brine >= 0 }
  })
}

const { audio, scenes, paired } = await render().finally(() => browser.close())
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', '-',
  '-af', 'afade=t=out:st=26:d=2', '-b:a', '256k', join(out, 'Preview.mp3')], { input: Buffer.from(audio, 'base64') })

if (loops) mkdirSync(join(out, 'Quad'), { recursive: true })
const escapeHtml = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
const rows = scenes.map(({ name, file, note, channels, hash }, i) => {
  let label = `<span>${channels === 4 ? 'Quad' : 'Stereo'}</span>`
  if (loops && channels === 4) {
    copyFileSync(join(loops, file + '.wav'), join(out, 'Quad', file + '.wav'))
    label = `<a class="wav" download href="Quad/${file}.wav">4.0 WAV ↓</a>`
  }
  return `<li><a class="take" href="WaterfallSim.html${escapeHtml(hash)}">
    <span>0${i + 1}</span><div><strong>${escapeHtml(name)} ↗</strong><p>${escapeHtml(note)}</p></div></a>${label}</li>`
})
const title = paired ? 'Brine' : 'Two streams'
writeFileSync(join(out, 'Listen.html'), `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · WaterfallSim</title><link rel="icon" href="icon.svg">
<style>
body { background:#101e1f; color:#f4f3e9; margin:0; font:16px/1.5 system-ui,sans-serif }
main { width:min(740px,92vw); margin:42px auto }
header, li, .take, footer { display:flex; align-items:center; gap:15px }
img { width:40px }
header, span, .wav { font:600 13px/1.4 ui-monospace,monospace; letter-spacing:.05em; text-transform:uppercase }
header, span, a { color:#9ce3c3 }
h1 { font:normal clamp(60px,13vw,98px)/1 Georgia,serif; letter-spacing:-.04em; margin:20px 0 10px }
p { color:#bfd0c9; margin:5px 0; font-size:15px }
audio { display:block; width:100%; margin:18px 0 26px }
ol { list-style:none; margin:24px 0; padding:0; border-bottom:1px solid #3f5655 }
li { border-top:1px solid #3f5655 }
li:hover { background:#18302f }
.take { align-items:baseline; flex:1; padding:14px 0; text-decoration:none; color:inherit }
a:hover strong { text-decoration:underline; color:#9ce3c3 }
.wav { white-space:nowrap; padding:8px 0; text-underline-offset:4px }
.take p { font-size:14px; max-width:490px }
footer { margin:28px 0; gap:30px }
strong { font-size:18px }
</style>
<main>
<header><img src="icon.svg" alt="">WaterfallSim &nbsp; / &nbsp; Field Recorder</header>
<h1>${title}</h1>
<p>Two streams in the Odenwald${paired ? ', with Brine tracing a slow figure eight' : ''}. Listen to the stereo mix.</p>
<audio controls preload="metadata" src="Preview.mp3"></audio>
<p>Pick a recording and turn on sound in WaterfallSim.${paired ? ' Press the lit Brine button in WF-33 to hear the recording alone.' : ''}</p>
<ol>${rows.join('\n')}</ol>
<p>The simulator mixes to stereo.${loops ? ' Play the 24-bit WAV loops in a multichannel player. Route channels 1–4 to front left, front right, rear left and rear right.' : ''}</p>
<footer><a href="THIRD-PARTY-NOTICES.txt">Recording credits</a><a href="LICENSE.txt">Software license</a></footer>
</main></html>`)
console.log(join(out, 'Listen.html'))

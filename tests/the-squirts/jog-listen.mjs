// Build an offline, click-to-play A/B using a local copy of the reference
// kernel. Both versions receive identical PCM and gestures. Neither opens
// the microphone or connects to a project.
import { build } from 'esbuild'
import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const [, , reference, output] = process.argv
if (!reference || !output) throw Error('Supply a reference jog-kernel.ts and a new output HTML path')
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import { jogKernel as original } from ${JSON.stringify(resolve(reference))}
      import { jogKernel as candidate } from './packages/waterfall-core/src/sim/jog-kernel.ts'
      import { bank, generator } from './tests/the-squirts/jog-signals.mjs'
      const rate = 48000, block = 128
      const byId = id => document.getElementById(id)
      const name = byId('sound'), meter = byId('meter'), status = byId('status')
      for (const id of bank) name.add(new Option(id, id))
      name.value = 'zipper'
      let ctx, current, animation
      function render(make) {
        const sample = generator(name.value, 1973)
        const tape = make(rate, 5)
        const input = new Float32Array(block), left = input.slice(), right = input.slice()
        const sound = ctx.createBuffer(1, rate * 4, rate)
        const out = sound.getChannelData(0)
        tape.command({ type: 'start' })
        for (let i = 0; i < 3375; i++) {
          for (let j = 0; j < block; j++) input[j] = sample(i * block + j, 9)
          if (i === 2062) tape.command({ type: 'step', seconds: -1 })
          if (i === 2250) tape.command({ type: 'live' })
          if (i >= 2438 && i < 2569) tape.command({ type: 'turn', seconds: -8 * block / rate })
          if (i === 2569) tape.command({ type: 'release', inertia: .24 })
          if (i === 2813) tape.command({ type: 'brake', strength: .8 })
          if (i === 3000) tape.command({ type: 'live' })
          tape.process(input, undefined, left, right)
          if (i >= 1875) {
            for (let j = 0; j < block; j++) {
              const index = (i - 1875) * block + j
              const envelope = Math.min(1, index / 720, (out.length - index - 1) / 720)
              out[index] = left[j] * .12 * envelope
            }
          }
        }
        return sound
      }
      function stop() {
        if (current) {
          const { source, gain } = current
          const end = ctx.currentTime + .012
          gain.gain.linearRampToValueAtTime(0, end)
          source.stop(end)
        }
        current = undefined
        cancelAnimationFrame(animation)
        meter.value = 0
        status.textContent = 'Stopped'
        for (const id of ['a','b']) byId(id).setAttribute('aria-pressed', 'false')
      }
      async function play(id) {
        ctx ??= new AudioContext()
        await ctx.resume()
        stop()
        const source = ctx.createBufferSource(), gain = ctx.createGain()
        source.buffer = render(id === 'a' ? original : candidate)
        source.connect(gain).connect(ctx.destination)
        current = { source, gain }
        byId(id).setAttribute('aria-pressed', 'true')
        const begin = ctx.currentTime + .02
        gain.gain.setValueAtTime(1, begin)
        source.start(begin)
        source.onended = () => { if (current?.source === source) stop() }
        function draw() {
          const time = Math.max(0, ctx.currentTime - begin)
          meter.value = time
          status.textContent = time < .5 ? 'Live' : time < 1 ? 'Jump back 1 s' : time < 1.5 ?
            'Live' : time < 1.85 ? 'Reverse 8×' : time < 2.5 ? 'Coast' : time < 3 ? 'Brake' : 'Live'
          animation = requestAnimationFrame(draw)
        }
        draw()
      }
      for (const id of ['a','b']) byId(id).onclick = () => play(id)
      byId('stop').onclick = name.onchange = stop
      document.onkeydown = event => { if(event.key === 'Escape') stop() }
      window.addEventListener('pagehide', stop)
    `,
  },
  bundle: true, write: false, platform: 'browser', minify: true,
})
await writeFile(output, `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>SCRUBZ · Monitor comparison</title>
<style>
*{box-sizing:border-box}body{background:#151c1b;color:#e7e4d9;font:16px/1.5 system-ui;margin:0;padding:5vw}
main{max-width:640px;margin:7vh auto}h1{font-size:clamp(28px,6vw,45px);line-height:1.1;margin:.4em 0}
header{letter-spacing:.18em;color:#f0a459;font:700 14px monospace}
section{margin:28px 0;border:1px solid #bcb5a2;border-radius:13px;padding:clamp(12px,4vw,24px);color:#171a19;background:linear-gradient(167deg,#e3dfd3,#9d9b95)}
button,select{border-radius:5px;font:inherit;padding:11px;color:white;background:#262727;border:1px solid #1e1f20;cursor:pointer}
select{width:100%;margin:6px 0 12px}button[aria-pressed=true]{background:#f39a44;color:#131614}
button:focus-visible,select:focus-visible{outline:3px solid #186cc7}div{display:grid;grid-template-columns:1fr 1fr;gap:9px}
#stop{grid-column:1/-1}output{display:block;text-align:center;padding:12px;background:#211e19;color:#ffd194;font:bold 19px monospace}
progress{accent-color:#eb7d31;width:100%;margin:0 0 10px}small{color:#c4c7bd}
</style><main><header>WATERFALL AUDIO &nbsp; / &nbsp; SCRUBZ</header><h1>Hear the wheel</h1>
<p>Start with your volume low. A and B play the same four-second gesture. Listen for a chirp on the first jump and a whistle on the reverse sweep.</p>
<section><label for="sound">Test signal</label><select id="sound"></select><output id="status">Stopped</output>
<progress value="0" id="meter" max="4" aria-label="Playback"></progress>
<div><button id="a" aria-pressed="false">A · Reference</button><button id="b" aria-pressed="false">B · New wheel</button>
<button id="stop">Stop</button></div></section>
<small>48 kHz · Same monitor gain on both takes · Synthesized locally<br>Each choice restarts the gesture. Escape stops playback.</small></main>
<script>${outputFiles[0].text.replaceAll('</script', '<\\/script')}</script></html>`, { flag: 'wx' })

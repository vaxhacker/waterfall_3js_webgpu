// Prepare a private blind comparison from three *local* renders of the
// same performance. No server, account, sample library or device access.
// Keep the answer key away from the listener until every trial is scored.
import { spawnSync } from 'node:child_process'
import { randomInt, createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const rate = 48000
function ffmpeg(args, input) {
  const result = spawnSync('ffmpeg', ['-hide_banner','-nostats','-threads','1','-filter_threads','1', ...args],
    { input, maxBuffer: 16 * 1024 * 1024 })
  if (result.error) throw result.error
  if (result.status !== 0) throw Error(result.stderr.toString())
  return result
}

// Keep the preparation cost bounded. Give all three files the same 48 kHz
// stereo decoding and reject unrelated recordings rather than guessing.
function load(path) {
  const { stdout } = ffmpeg(['-protocol_whitelist','file','-f','wav','-i',resolve(path),
    '-t','20','-ar',String(rate),'-ac','2','-f','f32le','pipe:1'])
  const pcm = new Float32Array(stdout.buffer,stdout.byteOffset,stdout.byteLength/4)
  if (pcm.length < 4 * rate || !pcm.every(Number.isFinite)) throw Error('Need at least 2 s of finite audio per file')
  return pcm
}

// Positive lag means the candidate arrives later. Search ±250 ms at
// 1/8 resolution, then refine to individual frames. Sum both channels'
// correlation rather than folding to mono (which loses side-only audio).
export function align(reference, candidate) {
  const range = rate / 4
  function score(lag, stride) {
    let aa = 0, bb = 0, ab = 0
    const end = Math.min(reference.length, candidate.length) - 2 * range
    for (let i = 2 * range; i < end; i += stride) {
      const j = i + 2 * lag
      for (let ear = 0; ear < 2; ear++) {
        const a = reference[i+ear], b = candidate[j+ear]
        aa += a*a
        bb += b*b
        ab += a*b
      }
    }
    return ab / Math.sqrt(aa * bb)
  }
  let best = -1, lag = 0
  // Limit the number of probes at each offset. An odd frame stride
  // avoids sampling a single phase of common test tones.
  const frames = Math.min(reference.length,candidate.length) / 2
  const stride = 2 * (Math.floor(frames / 8192) * 2 + 1)
  for (let i = -range; i <= range; i += 8) {
    const value = score(i,stride)
    if (value > best) { best = value; lag = i }
  }
  const rough = lag
  best = -1
  for (let i = rough-8; i <= rough+8; i++) {
    const value = score(i,10)
    if (value > best) { best = value; lag = i }
  }
  if (best < .4) throw Error('Poor correlation. Check the material, polarity, drift and start times.')
  return { lag, correlation: best }
}

function measure(pcm) {
  const input = Buffer.from(pcm.buffer,pcm.byteOffset,pcm.byteLength)
  const log = ffmpeg(['-f','f32le','-ar',String(rate),'-ac','2','-i','pipe:0',
    '-af','ebur128=peak=true:framelog=verbose','-f','null','-'],input).stderr.toString()
  const lufs = Number(/I:\s+([-\d.]+) LUFS/.exec(log)?.[1])
  const peak = Number(/Peak:\s+([-\d.]+) dBFS/.exec(log)?.[1])
  if (!(lufs > -70 && Number.isFinite(peak))) throw Error('Cannot measure loudness or true peak')
  return { lufs, peak }
}

// An optional dry recording exercises the exact minified WaterfallSim
// insert. Process stereo quanta like the worklet and add its correction
// back to the direct path. No loudness gain is applied until alignment.
async function record(input) {
  const { m } = await import('./tape-bench.mjs')
  const program = m.tapePresets.find(x => x.name === '911 · 15')
  const frame = { ...m.headDials.defaults, ...program.patch, Mix: 100 }
  const deck = m.createTapeDeck(rate, { mode: 'insert', fixedQuality: frame.Quality, stripSeed: m.stripTapeSeed('Master') })
  const left = new Float32Array(128), right = left.slice(), a = left.slice(), b = left.slice()
  const output = new Float32Array(input.length)
  for (let i = 0; i < input.length; i += 256) {
    for (let n = 0; n < 128; n++) {
      left[n] = input[i + 2*n] ?? 0
      right[n] = input[i + 2*n + 1] ?? 0
    }
    deck.process(frame,left,right,a,b)
    for (let n = 0; n < 128 && i + 2*n < input.length; n++) {
      output[i + 2*n] = left[n] + a[n]
      output[i + 2*n + 1] = right[n] + b[n]
    }
  }
  return output
}

async function prepare(paths, dir, fromDry) {
  const sources = paths.map(load)
  if (fromDry) sources[1] = await record(sources[1])
  const offsets = sources.map((x,i) => i ? align(sources[0],x) : { lag: 0, correlation: 1 })
  const start = -Math.min(...offsets.map(x => x.lag))
  const end = Math.min(...sources.map((x,i) => x.length / 2 - offsets[i].lag))
  const cuts = sources.map((x,i) => x.subarray(2*(start+offsets[i].lag),2*(end+offsets[i].lag)))
  const levels = cuts.map(measure)
  // Use one conservative listening level. Never clip or independently
  // limit peaks, which would erase a difference under test.
  const target = Math.min(-23,...levels.map(x => x.lufs - x.peak - 2))
  const files = cuts.map((pcm,i) => {
    const gain = 10 ** ((target-levels[i].lufs)/20)
    return Buffer.from(pcm.map(x => x*gain).buffer).toString('base64')
  })
  const order = Array.from({ length: 6 }, () => randomInt(2))
  const roles = ['Hardware','WaterfallSim','Alternate']
  // Shuffle the underlying sources once, then randomize presentation on
  // each trial. Never embed paths, identifying metadata or names in HTML.
  const swap = randomInt(2)
  if (swap) [files[1],files[2]] = [files[2],files[1]]
  const manifest = {
    target, rate, seconds: (end-start)/rate, waterfall: fromDry ? '911 · 15 on dry WAV' : 'provided render',
    files: paths.map((path,i) => ({ role: roles[i], path, sha256: createHash('sha256').update(readFileSync(path)).digest('hex'),
      ...offsets[i], ...levels[i], gainDb: target-levels[i].lufs })),
    A: order.map(n => roles[1+n]),
  }
  mkdirSync(dir)
  writeFileSync(join(dir,'key.json'),JSON.stringify(manifest,null,2))
  writeFileSync(join(dir,'listen.html'),`<!doctype html><meta charset="utf-8"><title>Tape listening test</title>
<style>body{max-width:36rem;margin:8vh auto;padding:1rem;background:#14212a;color:#f3f4ee;font:18px/1.5 system-ui}
button,select{font:inherit;padding:.4em .8em;margin:.2em;border:1px solid #6fd9c3;color:inherit;background:#213a43}
button[aria-pressed=true]{background:#99dfc2;color:#17232a}label{display:block;margin:1em 0}</style>
<h1>Tape listening test</h1><p id="trial"></p>
<main><p>Start with the reference. Switch during playback or stop to return to the beginning.</p>
<button>Reference</button><button>A</button><button>B</button><button>Stop</button>
<form><label>Which is closer to the reference? <select required name="closer"></select></label>
<label>Which would you use? <select required name="prefer"></select></label>
<button>Save and continue</button></form></main>
<script>
const files = ${JSON.stringify(files)}, order = ${JSON.stringify(order.map(n=>n^swap))}
const answers = [], buttons = [...document.querySelectorAll('main > button')]
const trial = document.querySelector('#trial'), form = document.querySelector('form')
for (const select of form.querySelectorAll('select')) {
  for (const v of ['', 'A','B','No difference']) select.add(new Option(v || 'Choose',v))
}
let ctx, playing, start
function stop(){
  playing?.stop()
  playing = null
  buttons.forEach(b => b.setAttribute('aria-pressed','false'))
}
buttons.forEach((button,i) => button.onclick = () => {
  if (i === 3) return stop()
  if (!ctx) {
    ctx = new AudioContext()
    files.forEach((encoded,k) => {
      const pcm = new Float32Array(Uint8Array.from(atob(encoded),x=>x.charCodeAt(0)).buffer)
      const buf = ctx.createBuffer(2,pcm.length/2,48000)
      for (let ch=0;ch<2;ch++) {
        const dst = buf.getChannelData(ch)
        for (let j=0;j<dst.length;j++) dst[j]=pcm[2*j+ch]
      }
      files[k]=buf
    })
  }
  ctx.resume()
  if (!playing) start = ctx.currentTime
  stop()
  playing = ctx.createBufferSource()
  playing.loop = true
  playing.buffer = files[i ? 1 + ((i-1)^order[answers.length]) : 0]
  playing.connect(ctx.destination)
  playing.start(0,(ctx.currentTime-start)%playing.buffer.duration)
  button.setAttribute('aria-pressed','true')
})
function show(){ trial.textContent = 'Trial '+(answers.length+1)+' of '+order.length }
form.onsubmit = e => {
  e.preventDefault()
  stop()
  answers.push(Object.fromEntries(new FormData(form)))
  form.reset()
  if (answers.length < order.length) return show()
  document.querySelector('main').hidden = true
  trial.textContent = 'Complete. Copy these results before closing.'
  document.body.appendChild(document.createElement('pre')).textContent = JSON.stringify(answers,null,2)
}
show()
</script>`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const fromDry = process.argv[2] === '--dry', args = process.argv.slice(fromDry ? 3 : 2)
  if (args.length !== 4) throw Error('Expected [--dry] hardware.wav waterfall-or-dry.wav alternate.wav new-output-directory')
  await prepare(args.slice(0,3),args[3],fromDry)
}

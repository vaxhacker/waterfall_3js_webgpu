// Optional regeneration from the files credited in THIRD-PARTY-NOTICES.
// node build/nature-takes.mjs <source directory> [directory for quad WAV loops]
// Requires FFmpeg with libopus and libmp3lame. No source downloads at build time.
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

const [, , folder, loops] = process.argv
if (!folder) throw Error('Provide a directory of field recordings')
if (loops) mkdirSync(loops, { recursive: true })

// Decode first-order AmbiX (W Y Z X) at ±45° and ±135°. The horizontal
// max-rE decoder uses W and two signed components. Z is vertical.
const horizontal = 'pan=quad|FL=c0+c3+c1|FR=c0+c3-c1|BL=c0-c3+c1|BR=c0-c3-c1'
const takes = [
  // Name, input, start in seconds, high-pass in Hz, gain in dB.
  ['seran', 'aporee_57834_66204.wav', 38, 34, 1.3],
  ['keppel', 'aporee_66153_76475.wav', 15, 65, 11.3],
  ['bako', 'soundica-fs-333225-bako-national-park-borneo-island-rain-fo.wav', 18, 100, 11.8],
  ['odenwald', ['night-front.ogg', 'night-back.ogg'], 9, 52, 16],
  ['tay', ['dawn-front.ogg', 'dawn-back.ogg'], 77, 90, 7.7],
  ['thunder', ['thunder-front.ogg', 'thunder-back.ogg'], 24, 42, 11.5],
  ['bronx', '250915_001.WAV', 142, 60, 10.3, horizontal],
  ['sterling', '250913_005.WAV', 79, 100, 17, horizontal],
]
for (const [name, source, offset, cut, gain, decoder] of takes) {
  const pair = Array.isArray(source)
  const quad = pair || !!decoder
  const inputs = pair ? source : [source]
  // Count decoded samples from the beginning of each pair, independent
  // of Vorbis packet timestamps. Preserve the acoustic delays between mics.
  const slice = `aresample=48000,atrim=start_sample=${offset * 48000}:end_sample=${(offset + 24) * 48000},asetpts=N/SR/TB`
  const rear = name === 'tay' ? '1.1-BL|1.0-BR' : '1.0-BL|1.1-BR'
  const input = pair
    ? `[0:a]${slice}[f];[1:a]${slice}[b];[f][b]join=inputs=2:channel_layout=quad:map=0.0-FL|0.1-FR|${rear}`
    : [slice, decoder].filter(Boolean).join(',')
  const fx = `${input},highpass=f=${cut},volume=${gain}dB,alimiter=limit=0.6:attack=5:release=90:level=0:latency=1,atrim=end_sample=1152000,asetpts=N/SR/TB`
  const codec = quad
    ? ['-c:a', 'libopus', '-mapping_family', '1', '-b:a', '240k', '-vbr', 'constrained']
    : ['-c:a', 'libmp3lame', '-b:a', '224k']
  const wav = quad && loops
  const filter = wav ? `${fx},asplit[web][pcm]` : `${fx}[web]`
  const pcm = execFileSync('ffmpeg', [
    '-nostdin', '-v', 'error', '-y', ...inputs.flatMap(file => ['-i', join(folder, file)]),
    '-filter_complex', filter, '-map', '[web]', '-map_metadata', '-1', ...codec,
    '-flags:a', '+bitexact', '-fflags', '+bitexact', '-threads', '1', `packages/waterfall-core/public/audio/field/${name}.${quad ? 'ogg' : 'mp3'}`,
    ...(wav ? ['-map', '[pcm]', '-f', 'f32le', '-'] : []),
  ], { maxBuffer: 20_000_000 })
  if (wav) {
    // Match joinLoop in sound-studio.ts before converting to 24-bit PCM.
    const samples = new Float32Array(pcm.buffer, pcm.byteOffset, pcm.length / 4)
    if (samples.length !== 24 * 48000 * 4) throw Error(`Incomplete recording: ${name}`)
    const head = 16800
    for (let i = 0; i < head; i++) {
      const theta = i * Math.PI / (2 * head)
      for (let c = 0; c < 4; c++) {
        const j = samples.length - 4 * head + 4 * i + c
        samples[j] = samples[j] * Math.cos(theta) + samples[4 * i + c] * Math.sin(theta)
      }
    }
    execFileSync('ffmpeg', [
      '-v', 'error', '-n', '-f', 'f32le', '-ar', '48000', '-channel_layout', 'quad', '-i', '-',
      '-c:a', 'pcm_s24le', join(loops, name + '.wav'),
    ], { input: samples.subarray(head * 4) })
  }
}
execFileSync(process.execPath, ['build/field-recordings.mjs', '--previews'])

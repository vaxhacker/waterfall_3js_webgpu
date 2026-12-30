import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { legoweltBanks } from '../../examples/mixer/waterfallmusic/legowelt.ts'

const [folder, out] = process.argv.slice(2)
if (!folder || !out) throw Error('Pass an unpacked sample folder and a new output directory.')
const kits = [
  ['lw-ruby-dub', 'RD', 'Drumnibus'],
  ['lw-miami-laser', 'ML', 'Korg ER-1'],
  ['lw-fm-arcade', 'FA', 'Yamaha DX200 + Drum Wizardry'],
].map(([id, code, gear]) => ({ ...legoweltBanks.find(bank => bank.id === id), code, gear }))
const sounds = kits.flatMap(kit => kit.sounds)
const wanted = new Set(sounds.map(s => s.sha256))
const sizes = new Set(sounds.map(s => s.bytes))
const files = new Map()
function scan(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (files.size === wanted.size) return
    const path = join(dir, entry.name)
    if (entry.isDirectory()) scan(path)
    if (!entry.isFile() || !/\.wav$/i.test(entry.name) || !sizes.has(statSync(path).size)) continue
    const bytes = readFileSync(path)
    const hash = createHash('sha256').update(bytes).digest('hex')
    if (wanted.has(hash)) files.set(hash, bytes)
  }
}
scan(folder)
const missing = sounds.filter(s => !files.has(s.sha256))
if (missing.length)
  throw Error(`Missing original WAVs\n${missing.map(s => `${s.pack} / ${s.role}`).join('\n')}`)

// The verified sources are mono or stereo. Keep both channels on the ER-1 stereo hits.
const rate = 44100
function render(sound, index) {
  const bytes = files.get(sound.sha256)
  const channels = bytes.readUInt16LE(bytes.indexOf('fmt ') + 10)
  if (channels !== 1 && channels !== 2) throw Error('Unexpected channel count')
  const raw = execFileSync(
    'ffmpeg',
    [
      '-nostdin',
      '-v',
      'error',
      '-threads',
      '1',
      '-i',
      'pipe:0',
      '-af',
      'aresample=44100:resampler=soxr:precision=28',
      '-f',
      'f32le',
      'pipe:1',
    ],
    { input: bytes, maxBuffer: 8 * 1024 * 1024 },
  )
  const x = Float64Array.from(new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4))
  const frames = x.length / channels
  const mag = Float64Array.from({ length: frames }, (_, i) =>
    Math.max(Math.abs(x[i * channels]), Math.abs(x[(i + 1) * channels - 1])),
  )
  const peak = mag.reduce((p, v) => Math.max(p, v), 0)
  const first = Math.round((sound.startMs * rate) / 1000)
  const end = Math.min(frames, mag.findLastIndex(p => p >= peak * 0.0005) + Math.round(0.022 * rate))
  const length = end - first
  const attack = Math.min(12, Math.max(2, mag.findIndex(p => p >= peak * 0.04) - first))
  const tail = Math.min(220, Math.floor(length / 4))
  const data = x.subarray(first * channels, end * channels)
  // Short edge fades, then match the loudest 115 ms of each hit to its pad role.
  const width = Math.min(length, Math.round(0.115 * rate))
  const energy = new Float64Array(length + 1)
  let loudest = 0,
    maximum = 0
  for (let frame = 0; frame < length; frame++) {
    const edge = Math.min(1, frame / (attack - 1), (length - 1 - frame) / (tail - 1))
    const fade = Math.sin((edge * Math.PI) / 2) ** 2
    let power = 0
    for (let c = 0; c < channels; c++) {
      const v = data[frame * channels + c] * fade
      data[frame * channels + c] = v
      power += v * v
      maximum = Math.max(maximum, Math.abs(v))
    }
    energy[frame + 1] = energy[frame] + power / channels
    if (frame + 1 >= width)
      loudest = Math.max(loudest, (energy[frame + 1] - energy[frame + 1 - width]) / width)
  }
  const target = [-16, -19, -21, -23, -26, -26, -26, -26, -21, -21, -22, -24, -17, -20, -23, -23][index]
  const gain = Math.min(10 ** 0.4, 10 ** (target / 20) / Math.sqrt(loudest), 10 ** (-5.5 / 20) / maximum)
  const wav = Buffer.alloc(44 + data.length * 2)
  wav.write('RIFF')
  wav.writeUInt32LE(wav.length - 8, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(channels, 22)
  wav.writeUInt32LE(rate, 24)
  wav.writeUInt32LE(rate * channels * 2, 28)
  wav.writeUInt16LE(channels * 2, 32)
  wav.writeUInt16LE(16, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(data.length * 2, 40)
  for (let i = 0; i < data.length; i++) wav.writeInt16LE(Math.round(32767 * gain * data[i]), 44 + 2 * i)
  return wav
}

// MPC's legacy reader also uses a line-based header scan. Preserve the indentation,
// double quotes and order of SampleName and SampleFile. Samples live beside the XPM.
function program({ name, pads }) {
  return `<?xml version="1.0" encoding="UTF-8"?>

<MPCVObject>
  <Program type="Drum">
    <ProgramName>${name}</ProgramName>
    <Mono>False</Mono>
    <Instruments>
${pads
  .map(
    ({ file, hat }, i) => `      <Instrument number="${i + 1}">
        <LowNote>0</LowNote>
        <HighNote>127</HighNote>
        <IgnoreBaseNote>True</IgnoreBaseNote>
        <MuteGroup>${hat ? 1 : 0}</MuteGroup>
        <TriggerMode>0</TriggerMode>
        <OneShot>True</OneShot>
        <Layers>
          <Layer number="1">
            <Active>True</Active>
            <VelStart>0</VelStart>
            <VelEnd>127</VelEnd>
            <KeyTrack>False</KeyTrack>
            <SampleName>${file.slice(0, -4)}</SampleName>
            <SampleFile></SampleFile>
          </Layer>
        </Layers>
      </Instrument>`,
  )
  .join('\n')}
    </Instruments>
  </Program>
</MPCVObject>
`
}
function sfz({ pads }) {
  return (
    '<global> ampeg_release=0.005 loop_mode=one_shot\n' +
    pads
      .map(
        ({ file, hat }, i) =>
          '<region> key=' +
          (36 + i) +
          (hat ? ' group=1 off_by=1 off_mode=fast' : '') +
          ' sample=' +
          file +
          '\n',
      )
      .join('')
  )
}

const template = readFileSync(new URL('./player.html', import.meta.url), 'utf8')
const ready = kits.map(({ name, code, gear, sounds }) => ({
  name,
  code,
  gear,
  pads: sounds.map((s, i) => ({
    file: `${code}-A${String(i + 1).padStart(2, '0')}-${s.role.replaceAll(' ', '-')}.wav`,
    label: s.role,
    hat: s.choke === 'hats',
    payload: render(s, i).toString('base64'),
  })),
}))
mkdirSync(out, { mode: 0o700 })
for (const kit of ready) {
  const dir = join(out, kit.name)
  mkdirSync(dir)
  for (const pad of kit.pads) writeFileSync(join(dir, pad.file), Buffer.from(pad.payload, 'base64'))
  writeFileSync(join(dir, `${kit.name}.xpm`), program(kit))
  writeFileSync(join(dir, `${kit.name}.sfz`), sfz(kit))
}
writeFileSync(
  join(out, 'index.html'),
  template.replace('/*BANKS*/[]', () => JSON.stringify(ready).replaceAll('<', '\\u003c')),
)
console.log('Wrote three kits, 48 WAVs and an offline player in', out)

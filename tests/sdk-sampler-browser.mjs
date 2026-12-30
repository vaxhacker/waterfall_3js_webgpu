import assert from 'node:assert/strict'

// A mono 48 kHz WAV with one isolated impulse. Never request a user file or audio device.
function impulseWav() {
  const size = 480
  const wav = Buffer.alloc(44 + size * 2)
  wav.write('RIFF', 0)
  wav.writeUInt32LE(wav.length - 8, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(48000, 24)
  wav.writeUInt32LE(96000, 28)
  wav.writeUInt16LE(2, 32)
  wav.writeUInt16LE(16, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(size * 2, 40)
  wav.writeInt16LE(16384, 44 + 2 * 160)
  return wav
}

async function checkInstrument(page) {
  await page.evaluate(() => {
    const { project: { sampler: bank }, sequence: s } = window.waterfallMusic
    function check(ok, message) {
      if (!ok) throw new Error(message)
    }
    function pcm(channel, expected, label, offset = 0) {
      const actual = bank.render(s)?.getChannelData(channel)
      check(actual, label + ' returned no PCM')
      for (const [i, v] of expected.entries()) {
        const frame = i + offset
        check(Math.abs(actual[frame] - v) < 1e-6, `${label} frame ${frame} expected ${v}, got ${actual[frame]}`)
      }
    }
    function silence(label) {
      check(bank.render(s) === undefined, label + ' unexpectedly rendered')
    }
    function buffer(length, sampleRate = 48000, numberOfChannels = 1) {
      return new AudioBuffer({ length, numberOfChannels, sampleRate })
    }

    s.clock(120, 1)
    s.setPattern(10, { ...s.pattern(10), division: 4, swing: 0 })
    s.setChannel(10, { volume: 127, expression: 127, pan: 64 })
    s.setStep(10, 1, { note: 36, velocity: 127, gate: 1 })
    silence('Empty bank')
    const input = buffer(4, 24000)
    input.getChannelData(0).set([0, 0.5, -0.25, 0])
    bank.loadBuffer(1, input)
    input.getChannelData(0).fill(0)
    const printed = bank.render(s)
    check(printed.length === 6000 && printed.sampleRate === 48000 && printed.numberOfChannels === 2,
      'Expected a stereo 48 kHz cycle at 120 BPM')
    const upsampled = [0, 0.25, 0.5, 0.125, -0.25, -0.125, 0, 0, 0]
    pcm(0, upsampled, 'Linear interpolation')
    pcm(1, upsampled, 'Mono duplication')
    check(bank.waveform(1)[1] === 0.5, 'Loading must copy source data')
    const desc = bank.describe()
    desc.pads[0].level = 0
    desc.channel = 1
    check(bank.pad(1).level === 100 && bank.routing.channel === 10, 'Public descriptions must be detached')
    bank.edit(1, { start: 1, end: 3, reverse: true })
    pcm(0, [-0.25, 0.125, 0.5, 0.5, 0], 'Reverse must stay inside trim')
    bank.edit(1, { reverse: false, cents: 1200 })
    pcm(0, [0.5, -0.25, 0], 'Pad tuning')
    bank.route({ keyPad: 1 })
    s.setStep(10, 1, { note: 72 })
    pcm(0, [0.5, 0], 'Chromatic octave')
    bank.edit(1, { root: 72 })
    pcm(0, [0.5, -0.25, 0], 'Root note')
    s.setStep(10, 1, { velocity: 64 })
    bank.edit(1, { level: 50 })
    s.setChannel(10, { pan: 0, volume: 90, expression: 50 })
    pcm(0, [0.5 * 0.5 * 64 * 90 * 50 / (127 ** 3)], 'Velocity, pad level, volume and expression')
    pcm(1, [0, 0], 'Left pan')
    s.setChannel(10, { pan: 127 })
    pcm(0, [0, 0], 'Right pan')
    bank.edit(1, { level: 0 })
    silence('Pad level zero')
    bank.undo()
    s.setChannel(10, { expression: 0 })
    silence('Expression zero')
    s.setChannel(10, { expression: 127, volume: 0 })
    silence('Volume zero')
    s.setChannel(10, { volume: 127, pan: 64, mute: true })
    silence('Muted channel')
    s.setChannel(10, { mute: false })
    s.setStep(10, 1, { velocity: 0 })
    silence('Velocity zero')
    s.setStep(10, 1, { velocity: 127 })
    bank.route({ channel: 16 })
    silence('Listening on another channel')
    bank.route({ channel: 10, keyPad: 0, baseNote: 112 })
    silence('Outside bank')
    check(bank.padForNote(111) === 0 && bank.padForNote(112) === 1 && bank.padForNote(127) === 16,
      'Invalid MIDI range at upper boundary')

    const stereo = buffer(7000, 48000, 2)
    for (const frame of [0, 59, 60, 5999, 6000]) {
      stereo.getChannelData(0)[frame] = 0.75
      stereo.getChannelData(1)[frame] = -0.625
    }
    s.setStep(10, 1, { note: 127 })
    bank.loadBuffer(16, stereo)
    bank.edit(16, { gate: true })
    pcm(0, [0.75, 0], 'Stop at note off', 59)
    bank.edit(16, { gate: false })
    pcm(1, [-0.625, -0.625], 'One shot beyond gate', 59)
    pcm(1, [-0.625], 'End of cycle', 5999)
    check(bank.render(s).length === 6000, 'One shot ran past cycle')
    s.setTrack(9, { channel: 10 })
    s.setStep(9, 1, { note: 127, velocity: 127, gate: 100 })
    pcm(0, [1], 'Positive summed peak')
    pcm(1, [-1], 'Negative summed peak')
    bank.edit(16, { gate: true })
    pcm(0, [1, 0.75], 'Overlapping releases retain voice identity', 59)
    s.setTrack(9, { mute: true })
    pcm(0, [0.75, 0], 'Track mute', 59)
    s.clock(120, 2)
    s.setStep(10, 1, { velocity: 0 })
    s.setStep(10, 2, { note: 127, velocity: 127 })
    pcm(0, [0, 0.75], 'Step onset', 5999)

    const invalid = buffer(2)
    invalid.getChannelData(0)[0] = NaN
    const before = JSON.stringify(bank.describe())
    let events = 0
    bank.addEventListener('change', () => events++)
    for (const action of [
      () => bank.loadBuffer(0, stereo),
      () => bank.loadBuffer(16, invalid),
      () => bank.loadBuffer(16, buffer(1, 48000, 3)),
      () => bank.loadBuffer(16, buffer(48000 * 30 + 1)),
      () => bank.edit(2, { cents: 40 }),
      () => bank.edit(16, { start: 10, end: 10 }),
      () => bank.edit(16, { end: 7001 }),
      () => bank.edit(16, { level: -1 }),
      () => bank.edit(16, { root: 128 }),
      () => bank.edit(16, { reverse: 1 }),
      () => bank.edit(16, { level: 0, cents: Infinity }),
      () => bank.edit(16, { unknown: true }),
      () => bank.route({ baseNote: 113 }),
      () => bank.route({ channel: 17 }),
      () => bank.route({ keyPad: -1 }),
      () => bank.route({ pads: [] }),
    ]) {
      let rejected = false
      try { action() } catch (error) { rejected = error instanceof RangeError || error instanceof TypeError }
      check(rejected, 'Expected validation to reject ' + String(action))
    }
    check(!events && JSON.stringify(bank.describe()) === before, 'Invalid edits must be atomic')
    bank.edit(16, { level: 80 }, 'level')
    bank.edit(16, { level: 70 }, 'level')
    bank.commit()
    bank.undo()
    check(bank.pad(16).level === 100 && events === 3, 'Dial gesture must undo in one step')
    bank.redo()
    check(bank.pad(16).level === 70, 'Redo must restore the last drag value')
    bank.clear(16)
    silence('Cleared pad')
    bank.undo()
    pcm(0, [0.75 * 0.7], 'Undo clear recovers original sample', 6000)
  })
}

// Synthetic sources exercise the installed library API without a pack, path or
// network. Distinguish same-size decoys, duplicate files and missing siblings.
async function linkedBanks(page) {
  const report = await page.evaluate(async bytes => {
    const {
      project: { sampler },
      sequence,
    } = window.waterfallMusic
    const data = Uint8Array.from(bytes)
    const other = data.slice()
    other[365] ^= 17
    const hash = async b =>
      Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', b)), n =>
        n.toString(16).padStart(2, '0'),
      ).join('')
    const first = {
      role: 'Kick',
      pack: 'Impulse',
      credit: 'Test',
      bytes: data.length,
      sha256: await hash(data),
      root: 36,
      cents: 0,
    }
    const second = { ...first, sha256: await hash(other), role: 'Hit', root: 69, cents: -20, startMs: 2, level: 55 }
    const library = new sampler.library.constructor([{ id: 'duo', name: 'Duo', sounds: [first, second] }])
    const bank = new sampler.constructor(library)
    const input = new File([data], 'local-private.wav')
    const leftover = new Blob([other])
    let events = 0
    bank.addEventListener('change', () => events++)
    const loaded = await library.link([input, new Blob([data]), new Blob([new Uint8Array(data.length)])])
    bank.route({ channel: 11, baseNote: 30, keyPad: 4 })
    const original = JSON.stringify(bank.describe())
    let failed = false
    try {
      bank.loadBank('duo')
    } catch (e) {
      failed = e instanceof RangeError
    }
    if (!failed || JSON.stringify(bank.describe()) !== original || events !== 1)
      throw Error('Partial bank displaced prior pads')
    bank.loadSound(4, 'duo', 1)
    const one = JSON.stringify(bank.describe())
    const linked = await library.link([leftover])
    library.sample('duo', 1).buffer.getChannelData(0).fill(0)
    bank.loadBank('duo')
    if (events !== 3 || bank.routing.channel !== 11 || bank.routing.baseNote !== 36 || bank.routing.keyPad !== 0)
      throw Error('Bank routing or history')
    if (bank.preview(1).getChannelData(0)[160] <= 0) throw Error('A host altered shared audio')
    if (bank.pad(2).root !== 69 || bank.pad(2).cents !== -20) throw Error('Tuning not applied')
    if (bank.pad(2).start !== 96 || bank.pad(2).level !== 55 || bank.pad(1).level !== 100)
      throw Error('Bank trim or level mismatch')
    bank.undo()
    if (JSON.stringify(bank.describe()) !== one) throw Error('Undo should restore one sound and previous mapping')
    bank.redo()
    bank.edit(2, { level: 35 })
    if (bank.origin(2).role !== 'Hit') throw Error('Editing erased provenance')
    library.clear()
    if (!bank.preview(1)) throw Error('Unlink must not silence already loaded PCM')
    if (JSON.stringify([library.describe(), bank.origin(1), bank.describe()]).includes('local-private'))
      throw Error('Filename leaked')
    return { loaded, linked, after: library.describe()[0].linked, steps: sequence.describe() }
  }, Array.from(impulseWav()))
  assert.deepEqual(report.loaded, { added: 1, linked: 1 })
  assert.deepEqual(report.linked, { added: 1, linked: 2 })
  assert.equal(report.after, 0)
  assert.deepEqual(report.steps, await page.evaluate(() => window.waterfallMusic.sequence.describe()))
}

// Optional local acceptance run. CI exercises the same public APIs with the
// impulse fixture above and never downloads, records or redistributes audio.
async function verifySamplePacks(page, folder) {
  await page.evaluate(() => window.waterfallMusic.desktop.open('sampler'))
  const host = page.locator('midi-sampler')
  const [picker] = await Promise.all([
    page.waitForEvent('filechooser'),
    host.getByRole('button', { name: 'Link folder' }).click(),
  ])
  await picker.setFiles(folder, { timeout: 120000 })
  await host
    .locator('sample-shelf')
    .getByRole('status')
    .filter({ hasText: /ready|matches|Could not/ })
    .waitFor({ timeout: 90000 })
  const banks = await page.evaluate(() => window.waterfallMusic.project.sampler.library.describe())
  assert.equal(
    banks.reduce((n, b) => n + b.linked, 0),
    128,
    'Use all 19 packs with the original WAVs',
  )
  await host.getByRole('button', { name: 'Load bank', exact: true }).click()
  assert.equal(await host.getByRole('button', { name: 'Preview', exact: true }).count(), 1)
  const counts = await page.evaluate(async () => {
    const { project, script, automation, sequence, encode } = window.waterfallMusic
    const s = project.sampler
    const check = (ok, m) => {
      if (!ok) throw Error(m)
    }
    const run = (name, args = {}) => automation.waterfallScript.call(name, args)
    const banks = await run('sample_banks')
    const peak = data => data.reduce((n, x) => Math.max(n, Math.abs(x)), 0)
    let count = 0,
      minimum = 2
    sequence.clock(120, 16)
    for (const row of banks) {
      const { id: bank, total } = row
      script.run('load_bank({bank:"' + bank + '"})')
      check(s.origin(1)?.bank === bank, 'Wrong bank loaded')
      check(s.describe().pads.filter(Boolean).length === total, 'Count')
      script.run('bank_sounds({bank:"' + bank + '"})')
      const items = await run('bank_sounds', { bank })
      for (const item of items) {
        const pad = item.slot
        check(s.origin(pad).role === item.role, 'Missing role')
        sequence.setStep(10, 1, { note: 35 + pad, velocity: 127, gate: 100 })
        const buffer = s.render(sequence)
        const volume = Math.max(peak(buffer.getChannelData(0)), peak(buffer.getChannelData(1)))
        check(volume > 0.0001, 'Silent ' + bank + ' ' + pad)
        minimum = Math.min(volume, minimum)
        check(s.preview(pad).duration > 0, 'No preview')
        ++count
      }
    }
    await run('load_bank', { bank: 'dust-circuit' })
    const before = JSON.stringify(s.describe())
    script.run('load_sound({bank:"bass",slot:1,pad:16})')
    check((await run('pad_source', { pad: 16 })).preset.bank === 'bass', 'Wrong swap')
    s.undo()
    check(before === JSON.stringify(s.describe()), 'Undo mismatch')
    for (const row of banks.filter(b => b.total === 16)) {
      await run('load_bank', { bank: row.id })
      sequence.setStep(10, 2, { velocity: 0 })
      sequence.setStep(10, 1, { note: 41, velocity: 127 })
      check(peak(s.render(sequence).getChannelData(0).subarray(6000)) > 0.0001, 'Open hat must ring past step two')
      sequence.setStep(10, 2, { note: 40, velocity: 127 })
      const closed = s.render(sequence).getChannelData(0)
      sequence.setStep(10, 1, { velocity: 0 })
      const justHat = s.render(sequence).getChannelData(0)
      check(
        closed.slice(6000).every((x, i) => x === justHat[i + 6000]),
        'Hats not choking',
      )
    }
    await run('load_bank', { bank: 'dust-circuit' })
    sequence.setStep(10, 1, { note: 36, velocity: 127 })
    const { blob } = await encode()
    const mix = peak(new Int16Array(await blob.arrayBuffer(), 44))
    check(mix > 0, 'No bank in export')
    project.tune({ audioMixGrainsMute: 1 })
    const out = await encode()
    check(peak(new Int16Array(await out.blob.arrayBuffer(), 44)) === 0, 'Grains not muted')
    return { count, minimum, mix }
  })
  assert.equal(counts.count, 128)
  console.log('Passed local sample bank render, preview, choke, Grains and WAV checks', counts)
}

export async function samplerChecks(page) {
  await linkedBanks(page)
  const host = page.locator('midi-sampler')
  const button = name => host.getByRole('button', { name, exact: true })
  const pad = n => host.locator('.pad').nth(n - 1)
  const state = () => page.evaluate(() => window.waterfallMusic.project.sampler.describe())
  const open = () => page.evaluate(() => window.waterfallMusic.desktop.open('sampler'))
  const close = () => page.evaluate(() => window.waterfallMusic.desktop.close('sampler'))
  const viewport = page.viewportSize()
  // A consumer can audition a pad without mounting its panel. Global Stop
  // must release that output even while a second pad is still opening.
  const auditions=await page.evaluate(async()=>{
    const {project:{sampler:bank},transport}=window.waterfallMusic
    const events=[]
    const onChange=()=>events.push(bank.auditioning)
    bank.addEventListener('audition',onChange)
    bank.loadBuffer(1,new AudioBuffer({numberOfChannels:1,sampleRate:48000,length:96000}))
    await bank.audition(1)
    const replacing=bank.audition(1)
    transport.stop()
    await replacing
    bank.removeEventListener('audition',onChange)
    bank.undo()
    return events
  })
  assert.deepEqual(auditions,[true,false,true,false])
  const original = await state()
  assert.equal(original.channel, 10)
  assert.equal(original.pads.length, 16)
  assert.ok(original.pads.every(slot => slot === null))
  await open()
  await button('Load audio').waitFor()
  assert.equal(await host.locator('.pad').count(), 16)
  const sequence = () => page.evaluate(() => window.waterfallMusic.sequence.describe())
  const score = await sequence()
  await pad(16).click()
  assert.equal(await pad(16).getAttribute('aria-pressed'), 'true')
  assert.deepEqual(await state(), original)
  assert.deepEqual(await sequence(), score)
  assert.equal(await button('Undo').isEnabled(), false)
  assert.equal(await host.locator('.tools input[type=file]').count(), 1)
  const folder = host.locator('input[webkitdirectory]')
  assert.equal(await folder.count(), 1)
  assert.equal(await folder.evaluate(element => element.multiple && element.webkitdirectory), true)
  assert.equal(await button('Load bank').isEnabled(), false)
  assert.equal(await host.getByRole('combobox', { name:'Sample bank' }).locator('option').count(), 9)
  await host.getByRole('combobox', { name:'Sample bank' }).selectOption('8')
  assert.deepEqual(await state(), original)
  const [picker] = await Promise.all([page.waitForEvent('filechooser'), button('Load audio').click()])
  assert.equal(picker.isMultiple(), false)
  await picker.setFiles({name: 'test-impulse.wav', mimeType: 'audio/wav', buffer: impulseWav()})
  await button('Replace audio').waitFor()
  const loaded = await state()
  assert.equal(loaded.pads[15].frames, 480)
  assert.equal(loaded.pads[15].channels, 1)
  assert.ok(!JSON.stringify(loaded).includes('test-impulse'))
  assert.equal(await host.locator('.tools input[type=file]').inputValue(), '')
  assert.equal(await page.evaluate(() => !!window.waterfallMusic.project.audio.context), false)

  assert.equal(await button('Preview').count(), 1, 'Loading a pad must not start audio')
  assert.equal(await button('Stop preview').count(), 0)
  await button('Preview').click()
  await button('Preview').waitFor()
  assert.deepEqual(await state(), loaded)
  assert.deepEqual(await sequence(), score)
  const wave = host.locator('.wave')
  await wave.scrollIntoViewIfNeeded()
  const bounds = await wave.boundingBox()
  assert.ok(bounds && bounds.width > 100)
  const move = ratio => page.mouse.move(bounds.x + bounds.width * ratio, bounds.y + bounds.height / 2)
  await move(0.05)
  await page.mouse.down()
  await move(0.15)
  await page.keyboard.press('Escape')
  await page.mouse.up()
  assert.deepEqual(await state(), loaded)
  assert.equal(await page.evaluate(() => window.waterfallMusic.desktop.active), 'sampler')
  await move(0.05)
  await page.mouse.down()
  await move(0.25)
  await page.mouse.up()
  assert.ok(Math.abs((await state()).pads[15].start - 120) < 4)
  await button('Undo').click()
  assert.deepEqual(await state(), loaded)

  const exact = async (name, value) => {
    const input = host.getByRole('spinbutton', { name, exact: true })
    await input.fill(String(value))
    await input.press('Enter')
  }
  await exact('Start', 10)
  await exact('End', 230)
  await exact('Root key', 69)
  await exact('Tune ¢', -700)
  await exact('Level %', 80)
  await button('Gate').click()
  await button('Reverse').click()
  await host.getByRole('combobox', { name: 'Sampler MIDI input' }).selectOption('3')
  await host.getByRole('combobox', { name: 'Sampler mapping' }).selectOption('16')
  const edited = await state()
  assert.equal(edited.channel, 3)
  assert.equal(edited.keyPad, 16)
  assert.deepEqual(edited.pads[15], {
    ...loaded.pads[15], start: 10, end: 230, level: 80, root: 69, cents: -700, gate: true, reverse: true,
  })
  await host.locator('.tools input[type=file]').setInputFiles({
    name: 'invalid.wav', mimeType: 'audio/wav', buffer: Buffer.from('invalid PCM'),
  })
  await host.getByRole('status').filter({hasText:/Could not decode audio/}).waitFor()
  assert.deepEqual(await state(), edited)
  await button('Clear').click()
  assert.equal((await state()).pads[15], null)
  await button('Undo').click()
  assert.deepEqual(await state(), edited)
  await pad(2).click()
  await button('Load audio').waitFor()
  assert.deepEqual(await state(), edited)
  assert.deepEqual(await sequence(), score)
  await close()
  await host.waitFor({state:'detached'})
  await open()
  await pad(16).click()
  await button('Replace audio').waitFor()
  assert.deepEqual(await state(), edited)

  if (viewport) {
    try {
      await page.setViewportSize({ width: 360, height: 780 })
      await wave.scrollIntoViewIfNeeded()
      assert.ok(await host.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'Sampler overflows its phone window')
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    } finally {
      await page.setViewportSize(viewport)
    }
  }
  await close()
  await page.reload()
  assert.deepEqual(await state(), original)
  await checkInstrument(page)
  // One remaining note addresses the top pad. A dry renderer test alone would
  // miss a sampler that was disconnected from export or bypassed the strip.
  const mix = await page.evaluate(async () => {
    const { project, encode } = window.waterfallMusic
    const source = new AudioBuffer({ length: 512, sampleRate: 48000, numberOfChannels: 1 })
    source.getChannelData(0)[100] = 0.75
    project.sampler.loadBuffer(16, source)
    const peak = async () => {
      const { blob } = await encode()
      return new Int16Array(await blob.arrayBuffer(), 44).reduce((n, v) => Math.max(n, Math.abs(v)), 0)
    }
    const live = await peak()
    project.tune({ audioMixGrainsMute: 1 })
    const muted = await peak()
    return { live, muted }
  })
  assert.ok(mix.live > 0, 'Expected a sampler impulse in WAV export')
  assert.equal(mix.muted, 0, 'Sampler bypassed the Grains mute')
  await page.reload()
  if(process.env.WATERFALLMUSIC_LEGOWELT) {
    await verifySamplePacks(page,process.env.WATERFALLMUSIC_LEGOWELT)
    await page.reload()
  }
  console.log('Passed public sampler, import, trim, pad mapping, MIDI gates, resampling, PCM and undo checks')
}

/** Listen through the actual Master graph, including the offline edition's worklet loader. */
import assert from 'node:assert/strict'

export async function checkSpaceAudio(page) {
  const reports = await page.evaluate(async () => {
    const { createInsert, defaults } = window.model
    const rate = 48000, length = rate / 2
    const settings = {
      ...defaults, audioLevel: 55,
      audioFxMasterDubModel: 2, audioFxMasterEchoMode: 0, audioFxMasterEchoTime: 100,
      audioFxMasterEchoAge: 0, audioFxMasterEchoClock: 0, audioFxMasterDubMix: 100,
      audioFxMasterCombMix: 100, audioFxMasterCombSpread: 0, audioFxMasterCombPitch: 69,
    }
    const results = []
    for (const [name, reel] of [['SPACEDUB', false], ['Comb', false], ['SPACEDUB', true]]) {
      const design = !reel ? settings : { ...settings, audioFxMasterEchoRecordValve: 1, audioFxMasterEchoTubePre: 13,
        audioFxMasterEchoPlayValve: 2, audioFxMasterEchoTubePost: 7, audioFxMasterEchoSaturation: 45, audioFxMasterEchoStock: 1 }
      let reference
      for (const mode of ['active', 'quiet', 'bypass', 'unavailable']) {
        const ctx = new OfflineAudioContext(2, length, rate)
        if (mode === 'unavailable') Object.defineProperty(ctx, 'audioWorklet', { value: undefined })
        const volume = mode === 'quiet' ? .1 : 1
        const source = ctx.createBufferSource()
        source.buffer = ctx.createBuffer(2, length, rate)
        source.buffer.getChannelData(0)[0] = .8 * volume
        const chain = createInsert('Master', source, ctx.destination)
        const key = name === 'Comb' ? 'audioFxMasterCombBypass' : 'audioFxMasterDubBypass'
        chain.updateMaster({ ...design, [key]: +(mode === 'bypass') }, [name], false, undefined, volume)
        const stopped = mode === 'unavailable' && name === 'SPACEDUB'
        let reason
        try { await chain.ready } catch (error) { reason = error.message }
        if (stopped ? !reason?.includes(name) : reason) throw Error(reason || 'Expected a named SPACEDUB failure')
        source.start()
        const data = (await ctx.startRendering()).getChannelData(0)
        const { state } = (chain.dub ?? chain.resonator).read()
        chain.close()
        if (mode === 'active') reference = data
        const first = data.findIndex(x => Math.abs(x / volume) > .00001)
        let error = 0
        for (let i = 0; i < length; i++) {
          const expected = stopped ? 0 : mode === 'bypass' || mode === 'unavailable' ? (i ? 0 : .8) : reference[i]
          error = Math.max(error, Math.abs(data[i] / volume - expected))
        }
        results.push({ name, mode, state, first, error, reel, value: reference[4800] })
      }
    }
    return results
  })
  for (const result of reports) {
    const { name, mode, state, first, error } = result
    const expected = mode === 'active' || mode === 'quiet' ? 'active' : mode === 'bypass' ? 'idle' : 'unavailable'
    const detail = JSON.stringify(result)
    assert.equal(state, expected, detail)
    assert.equal(first, mode === 'unavailable' && name === 'SPACEDUB' ? -1 : expected === 'active' ? (name === 'Comb' ? 109 : 4800) : 0, detail)
    assert.ok(error < .0001, detail)
  }
  const [old, updated] = reports.filter(r => r.name === 'SPACEDUB' && r.mode === 'active')
  assert.ok(Math.abs(updated.value - old.value) > .001)
  return reports
}

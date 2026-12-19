export class FallsAudio {
  private ctx?: AudioContext
  private gain?: GainNode
  private filter?: BiquadFilterNode
  enabled = false
  async toggle() {
    if (!this.ctx) {
      const ctx = (this.ctx = new AudioContext())
      const buffer = ctx.createBuffer(2, ctx.sampleRate * 4, ctx.sampleRate)
      for (let c = 0; c < 2; c++) {
        const data = buffer.getChannelData(c)
        let last = 0
        for (let i = 0; i < data.length; i++) {
          const white = Math.random() * 2 - 1
          last = last * 0.973 + white * 0.14
          data[i] = last + white * 0.32
        }
      }
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = true
      this.filter = ctx.createBiquadFilter()
      this.gain = ctx.createGain()
      this.gain.gain.value = 0
      source.connect(this.filter).connect(this.gain).connect(ctx.destination)
      source.start()
    }
    await this.ctx.resume()
    this.enabled = !this.enabled
  }
  update(flow: number, distance: number, paused: boolean) {
    if (!this.ctx) return
    const volume = this.enabled && !paused ? Math.min(0.26, flow * 0.018) / (1 + distance * 0.055) : 0
    this.gain!.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.08)
    this.filter!.frequency.setTargetAtTime(1200 + flow * 140, this.ctx.currentTime, 0.2)
  }
  close() {
    void this.ctx?.close()
  }
}

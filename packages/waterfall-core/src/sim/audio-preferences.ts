/** What one person chose for their own sound hardware. It belongs to the
 * browser, never to a song or a scene, so a shared file can't change it.
 * A missing value is Auto. */
export interface AudioChoice {
  /** Output buffer in sample frames. Auto leaves it to playbackLatency(). */
  readonly buffer?: number | undefined
  /** Sample rate in Hz. Auto follows the device up to 48 kHz. */
  readonly rate?: number | undefined
  /** An output the browser has let this page name. Auto is the system default.
   * One that is missing is tried again whenever playback opens. */
  readonly speaker?: Speaker | undefined
}
export interface Speaker { readonly id: string, readonly label: string }

/** Sample frames, from 2.7 ms to 85 ms at 48 kHz. The browser can round a
 * request up. Chrome on Linux plays 512 when asked for 256. */
export const bufferSizes: readonly number[] = [128, 256, 512, 1024, 2048, 4096]
/** Output Hz. Rates above 48 kHz are opt-in because long rooms can overrun. */
export const sampleRates: readonly number[] = [32000, 44100, 48000, 88200, 96000]

/** Storage can hold an old or edited value. Anything unknown reads as Auto. */
function checked(value: unknown): AudioChoice {
  const { buffer, rate, speaker } = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>
  const { id, label } = (speaker && typeof speaker === 'object' ? speaker : {}) as Record<string, unknown>
  return {
    ...bufferSizes.includes(buffer as number) ? { buffer: buffer as number } : {},
    ...sampleRates.includes(rate as number) ? { rate: rate as number } : {},
    ...typeof id === 'string' && id ? { speaker: { id, label: typeof label === 'string' ? label : '' } } : {},
  }
}

/** One saved choice, shared by everything that plays through it. Sends
 * `change` after an edit, and `speaker` for every choice of a speaker. The owner
 * of the output decides when to reopen. */
export class AudioPreferences extends EventTarget {
  private choice: AudioChoice = {}
  /** Counts speaker choices, apart from the buffer and rate. */
  private turn = 0
  constructor(private readonly key: string) {
    super()
    try {
      this.choice = checked(JSON.parse(localStorage.getItem(key) ?? 'null'))
    } catch {
      // Without storage, or with a damaged entry, everything starts on Auto.
    }
  }
  get value() { return this.choice }
  /** Pass undefined for a field to return it to Auto. */
  set(patch: AudioChoice) {
    if ('speaker' in patch) this.turn++
    const next = checked({ ...this.choice, ...patch }), text = JSON.stringify(next)
    if (text !== JSON.stringify(this.choice)) {
      this.choice = next
      try {
        localStorage.setItem(this.key, text)
      } catch {
        // The choice still holds until this page closes.
      }
      this.dispatchEvent(new Event('change'))
    }
    // Also for the same one again, which may have refused before.
    if ('speaker' in patch) this.dispatchEvent(new Event('speaker'))
  }
  /** Begin choosing a speaker. The browser's own list can stay open for long, so
   * its answer counts only until someone begins or makes another choice. */
  choosing() {
    const turn = ++this.turn
    const current = () => turn === this.turn
    return { current, save: (speaker?: Speaker) => { if (current()) this.set({ speaker }) } }
  }
}

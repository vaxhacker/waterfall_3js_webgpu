import { limiterReadings } from '@waterfallsim/studio/audio/peak-limiter'
import { audioProcessorFailure, audioStartLimit } from '@waterfallsim/sdk/audio/kernel'
import { failRender } from '@waterfallsim/sdk/audio/render'
import { audioModule, sceneFailure } from '@waterfallsim/sdk/audio/module'
import { limiter, type LimiterDesign } from '@waterfallsim/studio/scene/limiter-design'
import {
  limiterAhead, limiterKeys, limiterName, limiterSource, type LimiterMeter, type LimiterOptions,
} from '@waterfallsim/studio/scene/limiter-processor'

type Reading = LimiterMeter & { state: 'loading' | 'active' | 'unavailable' }

const install = audioModule(limiterSource)
const loaded = new WeakSet<BaseAudioContext>()

/** A browser can leave a load pending for good, also once its context has
 * closed. Play must not wait for that, so both end the load as a failure. */
async function installInTime(ctx: BaseAudioContext) {
  const over = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  const ended = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(Error('worklet registration timed out')), audioStartLimit)
    ctx.addEventListener('statechange', () => {
      if (ctx.state === 'closed') reject(Error('context closed'))
    }, { signal: over.signal })
  })
  try {
    await Promise.race([install(ctx), ended])
  } finally {
    clearTimeout(timer)
    over.abort()
  }
}

/** Load the processor of a limiter that is on, ahead of its first scene.
 * Whatever sets a start time waits for this first, or the first notes meet
 * the closed path below. With the limiter off, or its processor already
 * there, nothing has to wait. The answer is false when it could not load. */
export function prepareLimiter(ctx: BaseAudioContext, { audioLimiterBypass }: Pick<LimiterDesign, 'audioLimiterBypass'>) {
  if (!(audioLimiterBypass < 0.5) || loaded.has(ctx)) return
  return installInTime(ctx).then(() => {
    loaded.add(ctx)
    return true
  }, cause => {
    // Stop closes the context during the load. Then nothing has failed.
    if (ctx.state !== 'closed') audioProcessorFailure('Master limiter', 'startup failed', cause)
    return false
  })
}

import { outputGuardCurve } from '@waterfallsim/studio/audio/output-guard'
export { guardKnee, outputGuardCurve } from '@waterfallsim/studio/audio/output-guard'

export function createOutputGuard(ctx: BaseAudioContext) {
  const guard = ctx.createWaveShaper()
  guard.curve = outputGuardCurve()
  return guard
}

/** The recording tap precedes the speaker guard. Only an explicit bypass
 * can send the source straight to that tap. Live, it ends when the worklet
 * is there. A limiter that is on from the start loads in silence. */
export function masterLimiter(source: AudioNode, destination: AudioNode) {
  const ctx = source.context
  const reading: Reading = { state: 'loading', ...limiterReadings() }
  const previous: Partial<LimiterDesign> = {}
  const failure = sceneFailure(ctx)
  let node: AudioWorkletNode | undefined
  let opening: Promise<void> | undefined
  let frame: (LimiterDesign & LimiterOptions) | undefined
  let active = false, closed = false, through = false, release = 0

  let direct = false
  function bypass(on: boolean) {
    if (on === direct) return
    if (on) source.connect(destination)
    else source.disconnect(destination)
    direct = on
  }

  // Requests can share a module load. An earlier activation must
  // never attach a second processor or clear a newer pending request.
  let generation = 0
  function cancelStart() {
    if (!opening) return
    generation++
    opening = undefined
  }

  function detach() {
    const old = node
    if (!old) return
    node = undefined
    old.onprocessorerror = null
    old.port.onmessage = null
    // Initial control setup can fail before this edge exists. Disconnecting
    // an absent edge throws and would prevent cleanup of a partial install.
    if (through) {
      source.disconnect(old)
      through = false
    }
    old.disconnect()
    Object.assign(reading, limiterReadings())
    try {
      old.port.postMessage('close')
    } catch (cause) {
      audioProcessorFailure('Master limiter', 'could not close processor', cause)
    } finally {
      old.port.close()
    }
  }
  function fail(stage: string, cause: unknown) {
    failure.note()
    reading.state = 'unavailable'
    failRender(ctx, 'Master limiter')
    detach()
    // A bypass fade can still be running after the switch turned off.
    bypass(!active)
    audioProcessorFailure('Master limiter', stage + (active ? '. Output muted.' : ''), cause)
  }
  function apply(initial: boolean) {
    if (!node || !frame) return
    const now = ctx.currentTime
    for (const key of limiterKeys) {
      const value = frame[key] ?? limiter.defaults[key]
      if (!initial && previous[key] === value) continue
      const param = node.parameters.get(key)
      if (!param) throw Error(`Missing limiter control ${key}`)
      param.setValueAtTime(value, now)
      previous[key] = value
    }
  }
  async function start(request: number) {
    try {
      await install(ctx)
      if (request !== generation || closed || !active || ctx.state === 'closed') return
      const unit = new AudioWorkletNode(ctx, limiterName, {
        numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2],
        channelCountMode: 'explicit', channelCount: 2,
        // The direct wire ends as this one begins. Even when switching on mid-song,
        // the first block must start at the selected ceiling, never at dry unity.
        processorOptions: {
          immediate: true, limiterCountsMainCut: !!frame?.limiterCountsMainCut,
          limiterRecoversInGaps: !!frame?.limiterRecoversInGaps,
        },
      })
      node = unit
      unit.onprocessorerror = event => {
        if (node === unit) fail('processor stopped', event)
      }
      unit.port.onmessage = (e: MessageEvent<LimiterMeter>) => {
        if (node === unit) Object.assign(reading, e.data)
      }
      apply(true)
      unit.connect(destination)
      bypass(false)
      source.connect(unit)
      through = true
      reading.state = 'active'
    } catch (cause) {
      if (request === generation && !closed && active && ctx.state !== 'closed') fail('startup failed', cause)
    } finally {
      if (request === generation) opening = undefined
    }
  }
  function update(s: LimiterDesign & LimiterOptions) {
    if (closed) return
    frame = s
    const on = s.audioLimiterBypass < 0.5
    if (!on && active) release = ctx.currentTime + 0.14
    active = on
    if (!on && (!node || ctx.currentTime >= release)) {
      cancelStart()
      detach()
      bypass(true)
      return
    }
    // Re-enabling after a failed scene must also close the bypass, even
    // though we will not try the failed module again in that scene.
    // Switched on during play, the limiter has yet to load. The music goes
    // on as before until start() makes the switch. An export waits instead.
    const loading = direct && !node && !failure.lasts && !('startRendering' in ctx)
    if (!loading) bypass(false)
    if (failure.lasts) return
    if (node) {
      try {
        apply(false)
      } catch (cause) {
        fail('control update failed', cause)
      }
    } else if (!opening) {
      reading.state = 'loading'
      opening = start(++generation)
    }
  }
  function retire() {
    active = false
    frame = undefined
    cancelStart()
    detach()
    bypass(false)
  }
  return {
    update,
    get ready() { return opening },
    get meter() { return active ? reading : undefined },
    /** How late the limited sound plays. */
    get seconds() { return active && node ? limiterAhead : 0 },
    // A bypassed limiter can still be fading out its delayed signal.
    get tail() { return node ? limiterAhead : 0 },
    retire,
    close() {
      if (closed) return
      closed = true
      retire()
    },
  }
}

// Keep timing in Node. A slow WebGPU frame can block JavaScript in the page.
export async function reportPhoneSteps(run, {
  now = () => performance.now(),
  write = (tag, data) => console.log(tag, JSON.stringify(data)),
  every = setInterval,
  cancel = clearInterval,
} = {}) {
  const started = now()
  let changed = started
  let step = 'start server'
  let timer
  const log = (status) => {
    const time = now()
    write('Phone check', { step, status, stepMs: Math.round(time - changed), totalMs: Math.round(time - started) })
  }
  function begin(name) {
    if (timer) {
      cancel(timer)
      log('finished')
    }
    changed = now()
    step = name
    log('started')
    // Waiting reports are diagnostic only. Never restart a Playwright timeout.
    timer = every(() => log('waiting'), 30_000)
    timer.unref()
  }
  try {
    begin(step)
    const result = await run(begin)
    log('finished')
    return result
  } catch (error) {
    log('failed')
    throw error
  } finally {
    if (timer) cancel(timer)
  }
}

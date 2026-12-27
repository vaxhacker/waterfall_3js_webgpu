// The test harness also runs on Node 20, before Promise.withResolvers.
export function deferred() {
  let resolve
  const promise = new Promise(done => { resolve = done })
  return { promise, resolve }
}

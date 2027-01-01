import { resolveObjectURL } from 'node:buffer'
import { Worker as Thread } from 'node:worker_threads'

export function waveThread(url) {
  // Run the actual worker source with real transferable buffers and structured-cloned Blobs.
  // The test runner uses --input-type=module. Keep it out of this CommonJS worker.
  return new Thread(`
    const { parentPort, workerData } = require('node:worker_threads')
    globalThis.postMessage = data => parentPort.postMessage(data)
    workerData.text().then(source => {
      require('node:vm').runInThisContext(source)
      parentPort.on('message', data => onmessage({ data }))
    })
  `, { eval: true, execArgv: [], workerData: resolveObjectURL(url) })
}

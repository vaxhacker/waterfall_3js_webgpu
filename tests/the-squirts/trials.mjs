import { parentPort, Worker, workerData } from 'node:worker_threads'
import { prepare } from './rack.mjs'
import { render } from './lab.mjs'

// Each trial starts with its own seed and fresh processors. Return observations
// only. The main thread owns the evidence file and all cross-trial reductions.
function measure(bench, trial) {
  const patches = {}
  try {
    return { id: trial.id, rows: render(bench, trial, patches).rows, patches }
  } catch (error) {
    return { id: trial.id, failure: error.message, patches }
  }
}

if (workerData?.rackTrials) {
  const bench = await prepare()
  parentPort.on('message', trial => parentPort.postMessage(measure(bench, trial)))
}

// A slow long chain must not let later pairs accumulate without bound.
// Keep a small window of trials in flight, draining in original plan order.
export async function runTrials(bench, trials, jobs, write) {
  if (jobs === 1) {
    for (const trial of trials) write(trial, measure(bench, trial))
    return
  }
  const workers = []
  let stopped = false
  try {
    await new Promise((resolve, reject) => {
      const idle = [], queue = []
      const iterator = trials[Symbol.iterator]()
      const dispatch = () => {
        while (idle.length && queue.length < jobs * 4) {
          const next = iterator.next()
          if (next.done) break
          const worker = idle.pop()
          const slot = { trial: next.value }
          queue.push(slot)
          worker.once('message', result => {
            if (stopped) return
            try {
              if (result.id !== slot.trial.id) throw Error('Unexpected rack trial ' + result.id)
              slot.result = result
              idle.push(worker)
              while (queue[0]?.result) {
                const { trial, result } = queue.shift()
                write(trial, result)
              }
              dispatch()
            } catch (error) {
              reject(error)
            }
          })
          worker.postMessage(slot.trial)
        }
        if (!queue.length) resolve()
      }
      for (let i = 0; i < jobs; i++) {
        // The CPU runner uses --input-type=module --eval. A file-backed
        // worker must not inherit those entry-point arguments.
        const worker = new Worker(new URL(import.meta.url), { execArgv: [], workerData: { rackTrials: true } })
        workers.push(worker)
        worker.once('error', reject)
        worker.once('exit', code => {
          if (!stopped) reject(Error('Rack worker exited early with code ' + code))
        })
        idle.push(worker)
      }
      dispatch()
    })
  } finally {
    stopped = true
    await Promise.all(workers.map(worker => worker.terminate()))
  }
}

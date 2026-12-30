// Usage: node tests/lab-capture-stats.mjs ../artifacts/control126 ../artifacts/trialA ...
// Tab-delimited output. Keep each trial / pixel size / case separate.
import assert from 'node:assert/strict'
import { basename, join } from 'node:path'
import { readFileSync, readdirSync } from 'node:fs'

const directories = process.argv.slice(2)
assert(directories.length, 'Pass one or more lab-capture output directories')
const median = values => {
  if (!values.length) return NaN
  const sorted = values.toSorted((a,b) => a-b)
  return (sorted[(sorted.length-1)>>1]+sorted[sorted.length>>1])/2
}
const mean = values => values.reduce((total,x) => total+x,0)/values.length
const p95 = values => values.toSorted((a,b) => a-b)[Math.ceil(.95*values.length)-1]
const row = fields => console.log(fields.map(x => typeof x === 'number' ?
  Number.isFinite(x) ? +x.toFixed(5) : '' : x).join('\t'))
row(['trial','case','flag','width','height','order','pairs','metric','offMedianMs','onMedianMs',
  'offP95Ms','onP95Ms','medianRatioPct','p95RatioPct','pairedMedianDeltaMs','pairedMeanDeltaMs',
  'pairedMadMs','offFirstMedianDeltaMs','onFirstMedianDeltaMs','minBlockMedianDeltaMs','maxBlockMedianDeltaMs',
  'imagePairs','meanRGBChange','maxRGBChange','meanFractionAbove7'])
for (const directory of directories) {
  for (const file of readdirSync(directory).filter(x => /^(eddy|modal|floor|wake|mist|sheet|ember|shoal|lagoon|coral|veil|cold)\.json$/.test(x)).sort()) {
    const r = JSON.parse(readFileSync(join(directory,file),'utf8'))
    const n = r.frames
    assert(n > 0 && r.off.raw.length === n && r.on.raw.length === n)
    assert.deepEqual(r.off.raw.map(v => v.frame),r.on.raw.map(v => v.frame))
    assert.deepEqual(r.off.eye,r.on.eye)
    const first = (Math.ceil(r.plan.before/4) + r.warm + Number(r.order === 'on,off')) % 2
    for (const key of ['elapsedMs','cpuMs','prepareMs','gpuMs']) {
      if (key === 'gpuMs' && !r.timestamps) continue
      const a = r.off.raw.map(x => x[key])
      const b = r.on.raw.map(x => x[key])
      assert(a.every(Number.isFinite) && b.every(Number.isFinite))
      const delta = a.map((x,i) => b[i] - x)
      const mid = median(delta)
      const order = bit => median(delta.filter((_,i) => (i+first)%2 === bit))
      const block = []
      for (let i=0;i+10<=n;i+=10) block.push(median(delta.slice(i,i+10)))
      row([basename(directory),r.name,r.plan.value,r.width,r.height,r.order,n,key,
        median(a),median(b),p95(a),p95(b),100*(median(b)/median(a)-1),100*(p95(b)/p95(a)-1),
        mid,mean(delta),median(delta.map(x => Math.abs(x-mid))),order(0),order(1),Math.min(...block),Math.max(...block),
        r.images.length,mean(r.images.map(x=>x.rgbMAE)),Math.max(...r.images.map(x=>x.max)),
        mean(r.images.map(x=>x.atLeast8/(r.width*r.height)))])
    }
  }
}

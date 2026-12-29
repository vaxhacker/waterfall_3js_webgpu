import { holeModels } from '@waterfallsim/studio/scene/blkhole-design'
import { holeNetworks } from '@waterfallsim/studio/scene/blkhole-tail'
import { drawHole } from '@waterfallsim/studio/ui/hole-sky'
import { modelMenu } from '@waterfallsim/studio/ui/insert-model'

const notes = [
  'Eight paths spread evenly through the tail.',
  'Closely spaced paths, darker highs and gentle motion.',
  'Alternating short and long paths widen the stereo field.',
  'Early reflections bunch together for a soft swell.',
] as const

// Compare the eight long delays at the same Size. All four drawings use
// the same time scale and the exact lengths passed to the worklet.
const longest = Math.max(...holeNetworks.flat())
export const holeMenu = modelMenu('BLKH0LE · Delay lengths', holeModels, i => notes[i]!, (c, w, h, i) => {
  const lengths = holeNetworks[i]!
  const small = w < 200
  if (!small) {
    c.save()
    drawHole(c, w, h, w * .74, h / 2, .52, .8, 0, 1)
    c.restore()
    const shade = c.createLinearGradient(0, 0, w * .61, 0)
    shade.addColorStop(0, '#070d1a')
    shade.addColorStop(.78, '#070d1ad9')
    shade.addColorStop(1, '#070d1a00')
    c.fillStyle = shade
    c.fillRect(0, 0, w * .61, h)
  }
  const span = w * (small ? .9 : .48), inset = w * .04, step = h / (lengths.length + 1)
  lengths.forEach((length, j) => {
    const y = step * (j + 1), size = step * .44
    c.fillStyle = '#c0dbff26'
    c.fillRect(inset, y - 1, span, 2)
    c.fillStyle = j % 2 ? '#c8adff' : '#ffc481'
    c.fillRect(inset, y - size / 2, span * length / longest, size)
  })
})

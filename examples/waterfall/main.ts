import { requiredElements } from '@waterfallsim/sdk/dom'
import { Lab } from '@waterfallsim/studio/runtime'

const find = requiredElements(document)
const message = find<HTMLOutputElement>('output')
const lab = new Lab()
lab.onLoading = (_, label) => { message.value = label }
lab.onError = error => { message.value = error }
lab.onDrawn = () => {
  message.value = ''
  lab.onDrawn = () => {}
}
window.addEventListener('pagehide', () => lab.dispose(), { once: true })
void lab.start(find<HTMLCanvasElement>('canvas'))

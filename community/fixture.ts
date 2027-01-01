// Browser fixture for the real Share dialog without a WebGPU renderer.
import { preset } from '../packages/waterfall-core/src/sim/settings'
import { sceneJSON } from '../packages/waterfall-core/src/sim/config'
import { CameraRig } from '../packages/waterfall-core/src/sim/camera'
import { Simulation } from '../packages/waterfall-core/src/sim/dynamics'
import { CommunityPanel } from '../packages/waterfall-core/src/ui/community-panel'
import { SceneSharing } from '../packages/waterfall-core/src/ui/scene-sharing'

const sharing = new SceneSharing()
const settings = preset(0)
settings.exposure = 1.23
const camera = new CameraRig()
camera.frame(settings)
const initial = JSON.parse(sceneJSON(settings, camera, new Simulation(), 0))
initial.by = 'Private author'
initial.settings.explorerFolders = [{ label: 'Private folder' }]
initial.crossfader = { note: 'Private deck' }
let active = JSON.stringify(initial)
let library: CommunityPanel | undefined
const closeLibrary = () => {
  library?.remove()
  library = undefined
  sharing.clearCommunityLink()
}
sharing.host = {
  browseCommunity: visit => {
    library?.remove()
    if (!visit) return
    library = Object.assign(new CommunityPanel(), visit, { scene: active })
    library.setAttribute('browser', '')
    library.addEventListener('keep-mine', closeLibrary)
    library.addEventListener('use-community', event => {
      sharing.useCommunity((event as CustomEvent).detail)
      closeLibrary()
    })
    document.body.append(library)
  },
  scene: () => active,
  openScene: json => { active = json },
  openTour: () => { throw Error('Unexpected tour') },
  worked: () => true,
  session() {
    const old = active
    return () => { active = old; return true }
  },
}
const button = document.createElement('button')
button.textContent = 'Share'
button.onclick = () => sharing.share()
document.body.style.cssText = 'background:#0b2229;color:#fff;--aqua:#62eed8;--tint:186 37%;--desk-panel:#112e34;--desk-paper:#112e34;--desk-color:#62eed8'
document.body.append(button, sharing)
if (location.hash) sharing.follow(location.hash)

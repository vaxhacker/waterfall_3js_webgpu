import { offerPage } from '@waterfallsim/sdk/automation'
import { Phosphor } from '@phosphor/sdk/studio'

customElements.define('phosphor-studio', Phosphor)
export const phosphor = document.querySelector<Phosphor>('phosphor-studio')!
offerPage(phosphor.automation)

import { offerPage } from '@waterfallsim/sdk/automation'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { DonutDesktop } from '@waterfallsim/donut/desktop'

customElements.define('donut-desktop', DonutDesktop)
offerPage(requiredElements(document)<DonutDesktop>('donut-desktop').automation)

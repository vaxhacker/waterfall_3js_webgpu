import { offerPage } from '@waterfallsim/sdk/automation'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { defineCalculator, type CalculatorSimulator } from '@calculatorsimulator/sdk/app'

defineCalculator()
const app = requiredElements(document)<CalculatorSimulator>('calculator-simulator')
// The standalone page can receive a calculation as its first keystroke.
app.tabIndex = -1
app.focus({ preventScroll: true })
offerPage(app.automation)

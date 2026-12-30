import { startOpening } from '@waterfallsim/studio/graphics/first-device'

// Choose just one asset. The standalone edition already has the raw bytes.
const scans = document.querySelector<HTMLLinkElement>('#field-scans')
if (scans) scans.href = typeof DecompressionStream === 'function' ? scans.dataset.packed! : scans.dataset.raw!

startOpening(document.currentScript?.dataset.starter)

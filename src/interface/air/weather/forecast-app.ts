/**
 * Local Forecast: rain, snow, wind and lightning, and when they pass.
 * Its window is in local-forecast.ts.
 */
import { forecastKeys } from '../../../simulation/air/weather/regional-weather'
import { defineApp } from '../../apps/app-definition'

export const forecastApp = defineApp({
  id: 'forecast',
  title: 'Local Forecast',
  group: 'Sky',
  heading: 'Scene',

  element: 'local-forecast',
  keys: forecastKeys,
  needs: ['settings', 'live', 'pins', 'running', 'readTime', 'readPaces', 'sceneName'],
  active: (s) => {
    if (s.weather !== 'Clear' && s.rain) return s.weather
    return s.lightning ? 'Lightning' : ''
  },

  words:
    'weather storms rain hail snow blizzard drizzle crosswind gusts precipitation wetness mist lightning thunderstorm wind windy clouds winter',
  glyph: 'M6 16a4 4 0 0 1 0-8 6 6 0 0 1 11.8 1A3.5 3.5 0 0 1 18 16H6ZM9 18l-1 3m5-3-1 3m5-3-1 3',
  tags: ['sky', 'weather', 'rain'],
  use: 'Choose a weather pattern and set the timing and strength of passing storms.',
  lore: 'Your local forecast, broadcast from a blue room above the falls.',
})

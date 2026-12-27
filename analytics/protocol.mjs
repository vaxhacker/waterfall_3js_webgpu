// Also serialized into the staged page. Keep this function self-contained.
// A row carries only fixed labels, catalog positions and bounded numbers.
export function eventLevel(event, ms, fps, index, detail = '', value = 0) {
  const integer = (n, max) => Number.isInteger(n) && n >= 0 && n <= max
  if (!integer(ms, 600000) || !integer(fps, 1000) || !Number.isInteger(index) || index < -1 || index > 9999 ||
      !integer(value, 5)) return
  if (event === 'scene' && index === -1 && detail === '' && !value) return 'standard'
  if (fps !== 0) return
  if (['launch', 'ready', 'bundle_failed', 'no_webgpu', 'startup_failed', 'fatal', 'device_lost',
    'gpu_restart', 'gpu_restored', 'gpu_memory', 'gpu_stall', 'js_error', 'rejection'].includes(event))
    return index === -1 && detail === '' && !value ? 'standard' : undefined
  if (ms !== 0) return
  if (['play', 'sound', 'picture', 'minute'].includes(event))
    return index === -1 && detail === '' && !value ? 'extended' : undefined
  if (index < 0) return
  if (event === 'scene_rating' && ['overall', 'picture', 'water', 'camera', 'sound', 'originality'].includes(detail))
    return 'extended'
  if (event === 'app_rating' && ['overall', 'look', 'controls', 'effect', 'speed', 'fun'].includes(detail))
    return 'extended'
  if (detail !== '') return
  if (event === 'scene_favorite' || event === 'app_favorite') return value <= 1 ? 'extended' : undefined
  if (!value && ['scene_select', 'scene_browse', 'scene_random', 'app_launch', 'tour_start', 'tour_complete'].includes(event))
    return 'extended'
}

export const qualityCaps = { low: 0.85, standard: 1, high: 1.4 } as const
export type Quality = keyof typeof qualityCaps
export interface Settings {
  sensitivity: number
  quality: Quality
  debug: boolean
  ambienceVolume?: number
}

export const defaults: Settings = { sensitivity: 1, quality: 'low', debug: false }
export const SETTINGS_KEY = 'lost-signal:settings:v1'
export const MIN_SENSITIVITY = 0.25
export const MAX_SENSITIVITY = 2.5

function sanitize(value: unknown): Settings {
  if (value === null || typeof value !== 'object') return { ...defaults }
  const { sensitivity, quality, debug, ambienceVolume } = value as Partial<Settings>
  return {
    sensitivity: typeof sensitivity === 'number' && Number.isFinite(sensitivity)
      ? Math.min(MAX_SENSITIVITY, Math.max(MIN_SENSITIVITY, sensitivity))
      : defaults.sensitivity,
    quality: quality === 'low' || quality === 'standard' || quality === 'high' ? quality : defaults.quality,
    debug: typeof debug === 'boolean' ? debug : defaults.debug,
    ...(typeof ambienceVolume === 'number' && Number.isFinite(ambienceVolume)
      ? { ambienceVolume: Math.min(1, Math.max(0, ambienceVolume)) } : {}),
  }
}

export function loadSettings(storage: Pick<Storage, 'getItem'>): Settings {
  try {
    return sanitize(JSON.parse(storage.getItem(SETTINGS_KEY) ?? 'null'))
  } catch {
    return { ...defaults }
  }
}

export function saveSettings(storage: Pick<Storage, 'setItem'>, settings: Settings) {
  try {
    storage.setItem(SETTINGS_KEY, JSON.stringify(sanitize(settings)))
  } catch {
    // Storage can be disabled or full. The active settings still work.
  }
}

export function renderScale(quality: Quality, nativeDpr: number, width: number, height: number) {
  const pixelBudget = quality === 'high' ? 4_147_200 : 1_850_000
  return Math.min(qualityCaps[quality], nativeDpr, Math.sqrt(pixelBudget / Math.max(1, width * height)))
}

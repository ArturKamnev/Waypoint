import type { PulsarQuality } from "./pulsar-types"

export const PULSAR_QUALITY: Record<PulsarQuality["level"], PulsarQuality> = {
  high: { level: "high", particleCount: 12000, diskLayers: 2, bloomStrength: 0.86, grain: 0.018, showMagnetosphere: true },
  medium: { level: "medium", particleCount: 6000, diskLayers: 1, bloomStrength: 0.62, grain: 0, showMagnetosphere: true },
  low: { level: "low", particleCount: 2000, diskLayers: 1, bloomStrength: 0.34, grain: 0, showMagnetosphere: false },
}

export const PULSAR_CONFIG = {
  starRadius: 0.34,
  rotationSpeed: 1.25,
  diskSpeed: 0.38,
  magneticTilt: 0.62,
  jetLength: 3.6,
  desktopPosition: [3.35, 0.48, -1.4] as const,
  mobilePosition: [1.15, 1.7, -1.6] as const,
}

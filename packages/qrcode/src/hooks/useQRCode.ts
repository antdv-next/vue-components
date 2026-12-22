import type { QRProps } from '../interface'
import { computed } from 'vue'
import { QrCode, QrSegment } from '../libs/qrcodegen'
import { ERROR_LEVEL_MAP, getImageSettings, getMarginSize } from '../utils'

/** `props` have their defaults applied. */
export function useQRCode(props: QRProps) {
  // Reads only what the encoding needs, so that e.g. a new size does not redo it.
  const cells = computed(() => {
    const { value, level, minVersion, boostLevel } = props
    const values = Array.isArray(value) ? value : [value]
    const segments = values.reduce<QrSegment[]>((acc, val) => {
      acc.push(...QrSegment.makeSegments(val))
      return acc
    }, [])
    return QrCode.encodeSegments(
      segments,
      ERROR_LEVEL_MAP[level!],
      minVersion,
      undefined,
      undefined,
      boostLevel,
    ).getModules()
  })

  return computed(() => {
    const { includeMargin, marginSize, size, imageSettings } = props
    const cs = cells.value
    const margin = getMarginSize(includeMargin!, marginSize)
    return {
      cells: cs,
      margin,
      numCells: cs.length + margin * 2,
      calculatedImageSettings: getImageSettings(cs, size!, margin, imageSettings),
    }
  })
}

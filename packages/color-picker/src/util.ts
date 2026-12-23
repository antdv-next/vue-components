import type { Ref } from 'vue'
import type {
  ColorFormatType,
  ColorGenInput,
  ColorPickerLocale,
  ColorValueType,
  HsbaColorType,
  TransformOffset,
} from './interface'
import { Color } from './color'

export const ColorPickerPrefixCls = 'vc-color-picker'

export const HUE_COLORS = [
  {
    color: 'rgb(255, 0, 0)',
    percent: 0,
  },
  {
    color: 'rgb(255, 255, 0)',
    percent: 17,
  },
  {
    color: 'rgb(0, 255, 0)',
    percent: 33,
  },
  {
    color: 'rgb(0, 255, 255)',
    percent: 50,
  },
  {
    color: 'rgb(0, 0, 255)',
    percent: 67,
  },
  {
    color: 'rgb(255, 0, 255)',
    percent: 83,
  },
  {
    color: 'rgb(255, 0, 0)',
    percent: 100,
  },
]

export function generateColor(color: ColorGenInput): Color {
  if (color instanceof Color) {
    return color
  }
  return new Color(color)
}

export const defaultColor = generateColor('#1677ff')

export const defaultLocale: Required<ColorPickerLocale> = {
  picker: 'Color picker',
  pickerDescription: '2D slider',
  hue: 'Hue',
  alpha: 'Alpha',
  saturation: 'Saturation',
  brightness: 'Brightness',
}

/** Fill missing (or `undefined`) locale keys with the default English labels. */
export function mergeLocale(locale?: ColorPickerLocale): Required<ColorPickerLocale> {
  return Object.fromEntries(
    Object.entries(defaultLocale).map(([key, value]) => [
      key,
      locale?.[key as keyof ColorPickerLocale] ?? value,
    ]),
  ) as Required<ColorPickerLocale>
}

export function formatColorValue(
  color: Color,
  valueFormat?: ColorFormatType | ((value: Color) => string),
): ColorValueType {
  if (!valueFormat) {
    return color
  }

  if (typeof valueFormat === 'function') {
    return valueFormat(color)
  }

  switch (valueFormat) {
    case 'hex':
      return color.toHexString()
    case 'hsb':
      return color.toHsbString()
    case 'rgb':
    default:
      return color.toRgbString()
  }
}

// export function calculateColor(props: {
//   offset: TransformOffset
//   containerRef: Ref<HTMLDivElement>
//   targetRef: Ref<{ transformDomRef: HTMLDivElement }>
//   color?: Color
//   type?: HsbaColorType
// }): Color {
//   const { offset, targetRef, containerRef, color, type } = props
//   const { width, height } = containerRef.value.getBoundingClientRect()
//   const { width: targetWidth, height: targetHeight } = targetRef.value.transformDomRef.getBoundingClientRect()
//   const centerOffsetX = targetWidth / 2
//   const centerOffsetY = targetHeight / 2
//   const saturation = (offset.x + centerOffsetX) / width
//   const bright = 1 - (offset.y + centerOffsetY) / height
//   const hsb = color!.toHsb()
//   const alphaOffset = saturation
//   const hueOffset = ((offset.x + centerOffsetX) / width) * 360
//
//   if (type) {
//     switch (type) {
//       case 'hue':
//         return generateColor({
//           ...hsb,
//           h: hueOffset <= 0 ? 0 : hueOffset,
//         })
//       case 'alpha':
//         return generateColor({
//           ...hsb,
//           a: alphaOffset <= 0 ? 0 : alphaOffset,
//         })
//     }
//   }
//
//   return generateColor({
//     h: hsb.h,
//     s: saturation <= 0 ? 0 : saturation,
//     b: bright >= 1 ? 1 : bright,
//     a: hsb.a,
//   })
// }

export function calculateColor(props: {
  offset: TransformOffset
  containerRef: Ref<HTMLDivElement>
  targetRef: Ref<{ transformDomRef: HTMLDivElement }>
  color?: Color
  type?: HsbaColorType
}): Color {
  const { offset, color, type } = props
  const hsb = color!.toHsb()

  if (type) {
    switch (type) {
      case 'hue':
        return generateColor({
          ...hsb,
          h: offset.x / 100 * 360,
        })
      case 'alpha':
        return generateColor({
          ...hsb,
          a: offset.x / 100,
        })
    }
  }

  return generateColor({
    h: hsb.h,
    s: offset.x / 100,
    b: 1 - offset.y / 100,
    a: hsb.a,
  })
}

export function calcOffset(
  color: Color,
  type?: HsbaColorType,
) {
  const hsb = color.toHsb()

  switch (type) {
    case 'hue':
      return {
        x: (hsb.h / 360) * 100,
        y: 50,
      }
    case 'alpha':
      return {
        x: color.a * 100,
        y: 50,
      }

    // Picker panel
    default:
      return {
        x: hsb.s * 100,
        y: (1 - hsb.b) * 100,
      }
  }
}

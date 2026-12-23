import BaseInput from './BaseInput.vue'
import useCount from './hooks/useCount'
import Input from './input.vue'

export type {
  BaseInputProps,
  CommonInputProps,
  CountConfig,
  HolderRef,
  InputProps,
  InputRef,
  ShowCountFormatter,
  ValueModifiers,
} from './interface'

export { BaseInput }
export {
  useCount,
}

export { resolveOnChange } from './utils/commonUtils'

export default Input

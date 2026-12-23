import type {
  BaseSelectProps,
  BaseSelectPropsWithoutPrivate,
  BaseSelectRef,
  BaseSelectSemanticName,
  CustomTagProps,
  RefOptionListProps,
} from './BaseSelect'
import type {
  BaseOptionType,
  DefaultOptionType,
  DisplayInfoType,
  DisplayValueType,
  DraftValueType,
  FieldNames,
  FilterFunc,
  FlattenOptionData,
  LabelInValueType,
  Mode,
  OnActiveValue,
  OnInternalSelect,
  Placement,
  RawValueType,
  RenderNode,
  SearchConfig,
  SelectHandler,
  SelectProps,
} from './interface'
import { BaseSelect } from './BaseSelect'
import { useBaseProps } from './hooks'
import OptGroup from './OptGroup'
import Option from './Option'
import OptionList from './OptionList.vue'
import Select from './Select.vue'
import { useSelectContext, useSelectProvider } from './SelectContext'

export {
  BaseSelect,
  OptGroup,
  Option,
  OptionList,
  Select,
  useBaseProps,
  useSelectContext,
  useSelectProvider,
}

export type {
  BaseOptionType,
  BaseSelectProps,
  BaseSelectPropsWithoutPrivate,
  BaseSelectRef,
  BaseSelectSemanticName,
  CustomTagProps,
  DefaultOptionType,
  DisplayInfoType,
  DisplayValueType,
  DraftValueType,
  FieldNames,
  FilterFunc,
  FlattenOptionData,
  LabelInValueType,
  Mode,
  OnActiveValue,
  OnInternalSelect,
  Placement,
  RawValueType,
  RefOptionListProps,
  RenderNode,
  SearchConfig,
  SelectHandler,
  SelectProps,
}

export default Select

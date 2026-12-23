import type { InjectionKey, Ref } from 'vue'
import type { FilledPanelClassNames, FilledPanelStyles } from '../hooks/useSemantic'
import type { PanelMode, SharedPanelProps } from '../interface'
import { inject, provide, shallowRef } from 'vue'
import useStableDate from '../hooks/useStableDate'
import { isSameDate } from '../utils/dateUtil'

export interface SharedPanelContextProps {
  classNames: FilledPanelClassNames
  styles: FilledPanelStyles
}

const SharedPanelContextKey: InjectionKey<Ref<SharedPanelContextProps>> = Symbol('SharedPanelContext')

export function provideSharedPanelContext(context: Ref<SharedPanelContextProps>) {
  provide(SharedPanelContextKey, context)
}

export function useSharedPanelContext() {
  return inject(SharedPanelContextKey, null as any) as Ref<SharedPanelContextProps> | null
}

export interface PanelContextProps<DateType extends object = any>
  extends Pick<
    SharedPanelProps<DateType>,
    | 'prefixCls'
    | 'cellRender'
    | 'generateConfig'
    | 'locale'
    | 'onSelect'
    | 'hoverValue'
    | 'hoverRangeValue'
    | 'onHover'
    | 'values'
    | 'pickerValue'

    // Limitation
    | 'disabledDate'
    | 'minDate'
    | 'maxDate'

    // Icon
    | 'prevIcon'
    | 'nextIcon'
    | 'superPrevIcon'
    | 'superNextIcon'
  > {
  panelType: PanelMode
  now: DateType
  classNames: FilledPanelClassNames
  styles: FilledPanelStyles
}

const sharedKeys = [
  'values',
  'pickerValue',
  'prefixCls',
  'disabledDate',
  'minDate',
  'maxDate',
  'cellRender',
  'hoverValue',
  'hoverRangeValue',
  'onHover',
  'locale',
  'generateConfig',
  'onSelect',
  'prevIcon',
  'nextIcon',
  'superPrevIcon',
  'superNextIcon',
] as const

const PanelContextKey: InjectionKey<Ref<PanelContextProps>> = Symbol('PanelContext')

export function providePanelContext<DateType extends object = any>(context: Ref<PanelContextProps<DateType>>) {
  provide(PanelContextKey, context as any)
}

export function usePanelContext<DateType extends object = any>() {
  return inject(PanelContextKey, null as any) as Ref<PanelContextProps<DateType>> | null
}

/**
 * What a panel shares with its header and body. It is one object whose getters read the props,
 * so that each of them follows only what it uses: in Vapor hovering a cell must not run
 * `cellRender` again.
 */
export function useInfo<DateType extends object = any>(
  props: SharedPanelProps<DateType>,
  getPanelType: () => PanelMode,
): Ref<PanelContextProps<DateType>> {
  const sharedContext = useSharedPanelContext()

  // As fresh as the last change of the panel
  const now = useStableDate(props, (generateConfig) => {
    void [props.values, props.pickerValue, props.hoverValue, props.hoverRangeValue]
    return generateConfig.getNow()
  }, isSameDate)

  const info = {
    get now() { return now.value },
    get panelType() { return getPanelType() },
    get classNames() { return sharedContext?.value.classNames },
    get styles() { return sharedContext?.value.styles },
  } as PanelContextProps<DateType>

  sharedKeys.forEach((key) => {
    Object.defineProperty(info, key, { enumerable: true, get: () => props[key] })
  })

  return shallowRef(info)
}

export interface PickerHackContextProps {
  hidePrev?: boolean
  hideNext?: boolean
  hideHeader?: boolean
  onCellDblClick?: () => void
}

const PickerHackContextKey: InjectionKey<Ref<PickerHackContextProps>> = Symbol('PickerHackContext')

export function providePickerHackContext(context: Ref<PickerHackContextProps>) {
  provide(PickerHackContextKey, context)
}

export function usePickerHackContext() {
  return inject(PickerHackContextKey, null as any) as Ref<PickerHackContextProps> | null
}

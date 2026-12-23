import type { InjectionKey, Ref } from 'vue'
import type { ComponentType, StepIconSemanticContextProps, StepsProps } from './interface'
import { inject, provide, ref } from 'vue'

export interface StepsContextProps {
  prefixCls: string
  ItemComponent: ComponentType
  classNames: NonNullable<StepsProps['classNames']>
  styles: NonNullable<StepsProps['styles']>
}

const StepsContext: InjectionKey<Ref<StepsContextProps>> = Symbol('StepsContext')
export function useStepsContext() {
  return inject(StepsContext, ref(null) as any) as Ref<StepsContextProps>
}

export function useStepsProvider(props: Ref<StepsContextProps>) {
  provide(StepsContext, props)
}

const StepIconSemanticKey: InjectionKey<Ref<StepIconSemanticContextProps>> = Symbol('StepIconSemanticContext')

export function useStepIconSemanticContext() {
  return inject(StepIconSemanticKey, ref({})) as Ref<StepIconSemanticContextProps>
}

/** For the icons of one step. */
export function useStepIconSemanticProvider(value: Ref<StepIconSemanticContextProps>) {
  provide(StepIconSemanticKey, value)
}

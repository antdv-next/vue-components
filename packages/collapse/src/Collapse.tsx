import type { Ref } from 'vue'
import type { CollapseProps, Key } from './interface'
import { classNames as classnames } from '@v-c/util'
import useMergedState from '@v-c/util/dist/hooks/useMergedState'
import omit from '@v-c/util/dist/omit'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import { computed, defineComponent, getCurrentInstance, ref, toRaw, toRef } from 'vue'
import { useItems } from './hooks/useItems'

function getActiveKeysArray(activeKey: Key | Array<Key>) {
  let currentActiveKey = activeKey
  if (!Array.isArray(currentActiveKey)) {
    const activeKeyType = typeof currentActiveKey
    currentActiveKey
      = activeKeyType === 'number' || activeKeyType === 'string' || activeKeyType === 'bigint'
        ? [currentActiveKey]
        : []
  }
  return currentActiveKey.map(key => String(key))
}

const defaults = {
  prefixCls: 'vc-collapse',
} as any

const Collapse = defineComponent<CollapseProps>({
  name: 'VcCollapse',
  inheritAttrs: false,
  setup(props = defaults, { attrs, expose, slots }) {
    const refWrapper = ref<HTMLDivElement>()

    const [activeKey, setActiveKey] = useMergedState<
      Key | Key[],
      Ref<Array<Key>>
    >([], {
      value: toRef(props, 'activeKey') as Ref<Key | Key[]>,
      onChange: v => props.onChange?.(v as Key[]),
      defaultValue: props.defaultActiveKey,
      postState: getActiveKeysArray,
    })

    const getActiveKey = (key: Key) => {
      if (props.accordion) {
        return activeKey.value[0] === key ? [] : [key]
      }

      const index = activeKey.value.indexOf(key)
      const isActive = index > -1
      if (isActive) {
        return activeKey.value.filter(item => item !== key)
      }

      return [...activeKey.value, key]
    }
    const onItemClick = (key: Key) => {
      activeKey.value = getActiveKey(key)
      setActiveKey(activeKey.value)
    }

    expose({
      ref: refWrapper,
    })

    // A new array whenever one of the items is changed in place
    const itemsSnapshot = computed(() =>
      Array.isArray(props.items) ? props.items.map(item => ({ ...item })) : undefined,
    )

    // The contents are left alone only if nothing but the active keys has changed. Any other
    // render comes from the user: the vnode is new when the parent has rendered.
    const instance = getCurrentInstance()!
    let rendered: unknown[] = []
    let contentVersion = 0

    return () => {
      const current = [instance.vnode, itemsSnapshot.value, activeKey.value]
      if (
        rendered[0] !== current[0]
        || rendered[1] !== current[1]
        || rendered[2] === current[2]
      ) {
        contentVersion += 1
      }
      rendered = current

      const {
        prefixCls = 'vc-collapse',
        openMotion,
        expandIcon,
        collapsible,
        accordion,
        classNames,
        styles,
        items,
        destroyOnHidden,
      } = toRaw(props)

      const collapseClassName = classnames(prefixCls, (attrs as any).class)

      const mergedProps = { ...props, ...omit(attrs, ['class', 'style']) }

      const mergedChildren = useItems(items, slots.default, {
        prefixCls,
        accordion,
        openMotion,
        expandIcon,
        collapsible,
        onItemClick,
        activeKey: activeKey.value,
        destroyOnHidden,
        classNames,
        styles,
        contentVersion,
      })

      return (
        <div
          ref={refWrapper}
          class={collapseClassName}
          style={(attrs as any).style}
          role={accordion ? 'tablist' : undefined}
          {...pickAttrs(mergedProps, { aria: true, data: true })}
        >
          {mergedChildren}
        </div>
      )
    }
  },
})

export default Collapse

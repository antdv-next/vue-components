import type { Ref } from 'vue'
import type { MenuInfo, MenuMode, SubMenuProps } from '../interface'
import type { SubMenuState } from './interface'
import { classNames } from '@v-c/util'
import warning from '@v-c/util/dist/warning'
import { computed, shallowRef, toRef, watch } from 'vue'
import { useMenuId } from '../context/IdContext'
import { useInheritableContextProvider, useMenuContext } from '../context/MenuContext'
import { usePathUserContext } from '../context/PathContext'
import useActive from '../hooks/useActive'
import useDirectionStyle from '../hooks/useDirectionStyle'
import useIconInfo from '../hooks/useIconInfo'
import { warnItemProp } from '../utils/warnUtil'

/** The state of a sub menu that is shown, and the context of what is in it. */
export default function useSubMenu(
  props: SubMenuProps,
  eventKey: Ref<string | undefined>,
  connectedKeyPath: Ref<(string | undefined)[]>,
  /** Without the `undefined` ones */
  validKeyPath: Ref<string[]>,
  getChildren?: () => any[],
): SubMenuState {
  const eventKeyRef = toRef(() => eventKey.value || '')
  const domDataId = useMenuId(eventKeyRef)

  const menuContext = useMenuContext()
  const pathUserContext = usePathUserContext()

  // ================================ Context Values ================================
  const mode = toRef(() => menuContext?.value?.mode || 'vertical')
  const openKeys = toRef(() => menuContext?.value?.openKeys || [])
  const overflowDisabled = toRef(() => menuContext?.value?.overflowDisabled)
  const activeKey = toRef(() => menuContext?.value?.activeKey)
  const selectedKeys = toRef(() => menuContext?.value?.selectedKeys || [])

  const subMenuPrefixCls = toRef(() => `${menuContext?.value?.prefixCls || 'vc-menu'}-submenu`)
  const mergedDisabled = toRef(() => !!(menuContext?.value?.disabled || props.disabled))

  // ================================ Warn ================================
  if (process.env.NODE_ENV !== 'production' && props.warnKey) {
    warning(false, 'SubMenu should not leave undefined `key`.')
  }

  // ================================ Icon ================================
  const mergedItemIcon = toRef(() => props.itemIcon ?? menuContext?.value?.itemIcon)
  const mergedExpandIcon = toRef(() => props.expandIcon ?? menuContext?.value?.expandIcon)

  // ================================ Open ================================
  const originOpen = computed(() => {
    const key = eventKey.value
    return key ? openKeys.value.includes(key) : false
  })
  const open = toRef(() => !overflowDisabled.value && originOpen.value)

  // =============================== Select ===============================
  const childrenSelected = computed(() => {
    const key = eventKey.value
    return key ? pathUserContext.isSubPathKey(selectedKeys.value, key) : false
  })

  // =============================== Active ===============================
  const { active } = useActive(eventKeyRef, mergedDisabled)

  const childrenActive = shallowRef(false)

  function triggerChildrenActive(newActive: boolean) {
    if (!mergedDisabled.value) {
      childrenActive.value = newActive
    }
  }

  function onInternalMouseEnter(domEvent: MouseEvent) {
    triggerChildrenActive(true)
    props.onMouseEnter?.({
      key: eventKey.value!,
      domEvent,
    })
  }

  function onInternalMouseLeave(domEvent: MouseEvent) {
    triggerChildrenActive(false)
    props.onMouseLeave?.({
      key: eventKey.value!,
      domEvent,
    })
  }

  const mergedActive = computed(() => {
    if (active.value) {
      return active.value
    }
    if (mode.value !== 'inline') {
      const key = eventKey.value
      const currentActiveKey = activeKey.value
      return (
        childrenActive.value
        || (key && currentActiveKey ? pathUserContext.isSubPathKey([currentActiveKey], key) : false)
      )
    }
    return false
  })

  // ========================== DirectionStyle ==========================
  const directionStyle = useDirectionStyle(toRef(() => connectedKeyPath.value.length))

  // =============================== Events ===============================
  function onInternalTitleClick(e: MouseEvent) {
    if (mergedDisabled.value) {
      return
    }
    const key = eventKey.value
    props.onTitleClick?.({
      key: key!,
      domEvent: e,
    })
    if (mode.value === 'inline' && key) {
      menuContext?.value?.onOpenChange?.(key, !originOpen.value)
    }
  }

  // >>>> Context for children click
  function onMergedItemClick(info: MenuInfo) {
    props.onClick?.(warnItemProp(info))
    menuContext?.value?.onItemClick?.(info)
  }

  function onPopupVisibleChange(newVisible: boolean) {
    const key = eventKey.value
    if (mode.value !== 'inline' && key) {
      menuContext?.value?.onOpenChange?.(key, newVisible)
    }
  }

  function onInternalFocus() {
    const key = eventKey.value
    if (key) {
      menuContext?.value?.onActive?.(key)
    }
  }

  // Cache mode
  const triggerModeRef = shallowRef<MenuMode>(mode.value)
  watch(
    mode,
    () => {
      triggerModeRef.value = mode.value !== 'inline' && validKeyPath.value.length > 1 ? 'vertical' : mode.value
    },
    { immediate: true },
  )

  useInheritableContextProvider(() => ({
    classes: props.classes,
    styles: props.styles,
    // Only pass `true`: a `false` would surface as aria-disabled="false" on every child item
    disabled: mergedDisabled.value || undefined,
    onItemClick: onMergedItemClick,
    mode: mode.value === 'horizontal' ? 'vertical' : mode.value,
    itemIcon: mergedItemIcon.value,
    expandIcon: mergedExpandIcon.value,
  }))

  // =============================== Render ===============================
  const getIconInfo = useIconInfo(props, {
    isOpen: () => open.value,
    isSelected: () => childrenSelected.value,
    isSubMenu: () => true,
    disabled: () => mergedDisabled.value,
  })

  // The handlers that are called with an info object must not be listeners too, or the
  // user callback would fire twice.
  function getItemProps() {
    const { type, rootClass, style, class: className, classes, styles } = props
    const prefixCls = subMenuPrefixCls.value
    return {
      role: 'none',
      ...type !== undefined && { type },
      ...rootClass !== undefined && { rootClass },
      component: 'li',
      style: { ...styles?.subItem, ...style },
      class: classNames(
        prefixCls,
        `${prefixCls}-${mode.value}`,
        classes?.subItem,
        className,
        {
          [`${prefixCls}-open`]: open.value,
          [`${prefixCls}-active`]: mergedActive.value,
          [`${prefixCls}-selected`]: childrenSelected.value,
          [`${prefixCls}-disabled`]: mergedDisabled.value,
        },
      ),
      onMouseenter: onInternalMouseEnter,
      onMouseleave: onInternalMouseLeave,
    }
  }

  // Computed: in Vapor it is called again once this changes, and the context changes with every
  // prop of the menu
  const popupRender = computed(() => props.popupRender || menuContext?.value?.popupRender)

  const popupId = toRef(() => domDataId.value && `${domDataId.value}-popup`)

  function getTitleProps() {
    const { title, itemTitle, classes, styles } = props
    return {
      'role': 'menuitem',
      'style': { ...directionStyle.value, ...styles?.subItemTitle },
      'class': classNames(`${subMenuPrefixCls.value}-title`, classes?.subItemTitle),
      'tabindex': mergedDisabled.value ? undefined : -1,
      'title': itemTitle ?? (typeof title === 'string' ? title : undefined),
      'data-menu-id': overflowDisabled.value && domDataId.value ? undefined : domDataId.value,
      'aria-expanded': open.value,
      'aria-haspopup': true,
      'aria-controls': popupId.value,
      'aria-disabled': mergedDisabled.value,
      'onClick': onInternalTitleClick,
      'onFocus': onInternalFocus,
    }
  }

  return {
    props,
    get prefixCls() { return subMenuPrefixCls.value },
    get mode() { return mode.value },
    get triggerMode() { return triggerModeRef.value },
    get open() { return open.value },
    get selected() { return childrenSelected.value },
    get active() { return mergedActive.value },
    get disabled() { return mergedDisabled.value },
    get overflowDisabled() { return overflowDisabled.value },
    get popupId() { return popupId.value },
    get keyPath() { return validKeyPath.value },
    get expandIcon() { return mergedExpandIcon.value },
    get popupRender() { return popupRender.value },
    getIconInfo,
    getItemProps,
    getTitleProps,
    getChildren,
    onPopupVisibleChange,
  }
}

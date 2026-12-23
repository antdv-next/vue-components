# SFC 版的变化清单

> 迁移成 SFC 后，每个 `@v-c/*` 包和上一个版本的差别，写发布说明和升级 antdv-next 时用。开发中的问题见 [sfc-dev-notes.md](./sfc-dev-notes.md)。

每个包最多分三部分：

- **行为变化**：虚拟 DOM 版和 vapor 版都有，升级时要看。

- **vapor 限制**：只影响从 `@v-c/x/vapor` 引入的用户。

- **保留的旧问题**：原来就有，这次没有改，以后可以单独修。

大部分条目来自对照新旧源码和测试，少数时序类的条目没有单独复现。`checkbox` 没有发现使用者能感觉到的差别，所以没有列出。

## 发布和升级

- 先发布 `@v-c/util`，再按依赖顺序发布。`@v-c/tree` 要在 `cascader` 和 `tree-select` 之前，它们用到了 tree 新增的文件。依赖的最低版本要一起提高。
- antdv-next 要更新 68 个快照。差别是空注释、`persisted`、属性顺序（例如走马灯的副本上 `class` 移到了 `tabindex` 前面），以及 progress 早已发布的渐变 id 修复。
- antdv-next 的 `menu/tests/index.test.tsx` 里 “inlineCollapsed Menu.Item Tooltip should support custom props” 要模拟视口尺寸。以前弹层在这个场景里没有对齐，现在会对齐，jsdom 的视口是 0，所以会翻到另一侧。
- antdv-next 的 `reactive-baseline.json` 里，`table-row` 的 `watch` 从 1 变为 2，`computed` 少 1。这是有意的：排序时不再让所有单元格重新排队。
- antdv-next 的 UMD 产物会变大：未压缩 2171 KB → 2202 KB（+1.4%），gzip 552 KB → 585 KB（+5.9%），brotli 424 KB → 445 KB（+4.9%）。模板编译出的代码重复少，压缩率比 JSX 低。其中有几 KB 来自测量时多打进去的一份 `fast-color`。

## 通用

**行为变化**（两种模式）

- 组件的类型文件从 `X.d.ts` 改名为 `X.vue.d.ts`，JS 路径仍是 `X.js`。从深路径引入组件（例如 `@v-c/dialog/dist/Dialog/index.js`）时不再有类型，请从包入口引入。
- 服务端渲染时，由属性传入的文字前后多一对 `<!--[-->`、`<!--]-->` 注释，HTML 快照可能要更新。

**vapor 限制**

- 服务端渲染要用虚拟 DOM 版，vapor 产物不能在服务端渲染。
- 内容传 vnode（`h()` 或 JSX）时，应用要安装 `vaporInteropPlugin`。
- 直接修改普通对象不会更新，换一个新数组、里面仍是同一批对象也不会。请用响应式数据，或换成新的对象。
- 渲染函数只在它读过的响应式数据变化时重新执行，父组件更新不会触发。重新执行时内容会重建，里面组件的状态和焦点会丢失。要保留时，优先用插槽，或者用 `createNode(Comp, () => props)`，把会变的值放在第二个参数里读取。
- 下文的 `createNode` 从 `@v-c/util/dist/vapor/createNode` 引入。
- 返回 vnode 的组件库（例如 `@ant-design/icons-vue`）也要安装 `vaporInteropPlugin` 才能用作图标或内容。
- 用 `createNode(Comp, getProps, { default: () => ... })` 时，插槽函数只执行一次，里面的条件不会再判断。请把条件写在外层渲染函数里，或放进第二个参数作为属性传下去。
- 渲染函数收到的默认节点是组件实例时，不能用 `cloneVNode` 加属性。请外面包一层元素，或用 `@v-c/util/dist/vapor/SlotTarget` 包住它，写成 `createNode(SlotTarget, () => ({ bind: { class: 'a' } }), { default: () => node })`。组件有多个根节点，或者根是插槽、`Teleport` 时加不上，开发环境有警告。

## cascader

**行为变化**（两种模式）

- 多选时原地修改响应式的 `options`，以前仍使用旧数据，勾选新加的选项会报 `Tree missing follow keys`。现在会重新解析。
- 选项的 `label`、`expandIcon`、`loadingIcon`、`checkable` 可以传函数。以前显示函数的源码，现在显示函数的返回值。
- 服务端输出里，`expandIcon`、`notFoundContent` 的文字前后多了 `<!--[-->`、`<!--]-->` 注释。
- 以前从 `dist/Cascader`、`dist/Panel` 引入的类型，改从 `dist/interface` 引入。
- 多选时 `value`、`defaultValue` 可以直接传二维数组，`onChange` 的参数也不再报类型错误。以前在模板里要写 `as any`。

**vapor 限制**

- `expandIcon`、`loadingIcon`、`checkable` 是 DOM 节点时，显示的是副本，事件监听会丢失。是 `createNode` 的实例时不显示。两种情况在开发环境都有警告，请传函数。
- 选项的 `label` 是 DOM 节点时，选择框里显示的是副本，事件监听会丢失。是 `createNode` 的实例时，选择框里不显示。两种情况在开发环境都有警告，请传函数。
- `displayRender` 和 `showSearch.render` 的结果不是文字时，函数会先执行一次用来判断，显示时再执行一次。函数里不要写副作用。
- 挂载后添加或去掉默认插槽，会重新创建弹层，当前展开的路径会重置。

**保留的旧问题**

- `value` 受控但父组件不更新时，`Cascader` 和 `Panel` 内部的值仍会改变。
- 第一次打开时，不会滚动到当前选中的选项。第二次打开起正常。
- `getRawInputElement` 属性无效，总是以默认插槽为准。
- 选项设置了 `isLeaf: false` 时，即使已有子选项，每次点击仍会调用 `loadData`。
- 虚拟 DOM 版里，默认插槽放一个组件作为触发元素时，它的点击监听每次点击会执行两次。vapor 版只执行一次。

## collapse

**行为变化**（两种模式）

- `label`、`header`、`extra`、`children` 传函数时，以前显示函数源码，现在显示返回的内容，类型也允许函数。
- 面板在展开时才创建的情况（首次展开，或设置了 `destroyOnHidden`），`openMotion` 的 `onBeforeEnter`、`onEnter` 以前执行两次，现在执行一次。

**vapor 限制**

- 不支持子元素写法 `<Panel>`，不会渲染任何内容，开发环境有警告。请用 `items`。
- 面板内容只在它读取的响应式数据变化，或内容被替换时更新。虚拟 DOM 下父组件渲染时也会更新。
- 在 `expandIcon` 里直接读取 `isActive`，每次展开收起都会重建图标，图标上的 CSS 过渡不执行。用 `createNode(Icon, () => ({ open: panel.isActive }))`。

**保留的旧问题**

- `activeKey` 受控但父组件没有更新它时，点击仍会展开面板。

## color-picker

**行为变化**（两种模式）

- `panelRender` 收到的面板节点，以前是包含两个子节点的 Fragment，现在是一个组件 vnode。直接返回或包一层不受影响，读取 `panel.children` 的代码要改。
- `ColorBlock` 的 `color` 以前没有声明为必填，现在是必填的字符串，不传时开发环境会警告。
- 服务端渲染时，`ColorPicker` 的字符串 `style` 以前会被拆成单个字符输出，现在按原样输出。
- 深路径里的 `ColorPickerProps`、`ColorBlockProps`、`BaseSliderProps` 移到 `dist/interface`。从包入口引入不受影响。

**vapor 限制**

- `panelRender` 收到的节点不能克隆，不能读 `props`，也不能作为 vnode 的子节点。请返回数组，或用 `createNode(Wrapper, getProps, { default: () => panel })` 包一层。

**保留的旧问题**

- 在色板里拖动后，如果受控的 `value` 没有更新，手柄仍停在松手的位置。

## dialog

**行为变化**（两种模式）

- `title`、`footer`、`closeIcon`（含 `closable.closeIcon`）传函数时，以前显示函数源码，现在显示返回的内容。
- 设置 `forceRender` 且未打开时，以前会执行进入动画并触发 `afterOpenChange(true)`，现在不会。
- 打开动画立即结束时，`afterOpenChange(true)` 以前触发两次，现在触发一次。设置 `destroyOnHidden` 时的例外见下面的旧问题。
- 深路径里的 `PanelProps`、`ContentRef`、`ContentProps` 移到 `dist/Dialog/Content/interface`。

**vapor 限制**

- `modalRender` 收到的是 DOM 节点，不能克隆，也不能作为 vnode 的子节点。用 `createNode(Wrapper, getProps, { default: () => node })` 包一层。
- `modalRender` 重新执行时，内容只会移动，不会重新创建，状态、滚动位置和焦点保留。虚拟 DOM 在外层结构变化时会重新挂载内容。
- `modalRender` 每次返回新的包装时，内容里有焦点的元素会触发一次 `blur` 和 `focus`，`contenteditable` 的光标会回到开头。会频繁变化的值（例如拖拽位置）请写进 `createNode` 的第二个参数，或者每次返回同一个元素，这样内容不会移动。
- `modalRender` 用 `SlotTarget` 直接给内容加属性，之后又去掉 `modalRender` 时，加上的属性会留在内容上。请外面包一层元素。
- `modalRender` 返回 `null` 时，内容也会创建，只是不显示。
- 设置 `destroyOnHidden` 时，内容的 `onUnmounted` 在关闭动画开始时执行，不是结束时。
- 设置 `destroyOnHidden` 时，关闭的同时修改 `transitionName`，面板仍用之前的动画离场。先改动画，下一个 tick 再关闭。
- `panelRef` 传函数时，只在面板挂载和卸载时调用。虚拟 DOM 在更新时也会调用。

**保留的旧问题**

- `focusTrap` 为 `false`，或外层不是 `position: fixed` 时，打开后焦点不会进入弹窗。
- 传给组件的 `data-*` 等属性不会渲染。
- 没有设置动画名时，`afterOpenChange` 可能重复触发。
- 设置 `destroyOnHidden` 且动画时长为 0 时，虚拟 DOM 下 `afterOpenChange(true)` 仍触发两次，vapor 触发一次。
- 打开的弹窗之后又创建了隐藏的 `forceRender` 弹窗时，按 Esc 关不掉前面打开的那个。

## drawer

**行为变化**（两种模式）

- 关闭后，以前焦点不会回到打开前的元素，现在会。设置 `focusTriggerAfterClose: false` 可以关掉。
- 只有 `class`、`style`、`data-*`、`aria-*` 变化时，以前要等下一次 prop 变化才更新，现在立即更新。
- 设置 `forceRender` 且未打开时，以前会执行进入动画并触发 `afterOpenChange(true)`，现在不会。
- 打开动画立即结束时，`afterOpenChange(true)` 以前触发两次，现在触发一次。
- 深路径里的类型移到 `dist/inter`。从包入口引入 `DrawerProps` 不受影响。

**vapor 限制**

- `drawerRender` 收到的是 DOM 节点，不能克隆，也不能作为 vnode 的子节点。用 `createNode(Wrapper, getProps, { default: () => node })` 包一层。
- `drawerRender` 重新执行时，内容只会移动，不会重新创建，状态、滚动位置和焦点保留。虚拟 DOM 在外层结构变化时会重新挂载内容。返回新的包装时的影响和 [dialog](#dialog) 的 `modalRender` 相同。
- `drawerRender` 返回 `null` 时，内容也会创建，只是不显示。
- `panelRef` 传函数时，只在面板挂载和卸载时调用。虚拟 DOM 在更新时也会调用。

**保留的旧问题**

- 没有动画时，第一次打开不触发 `afterOpenChange(true)`；加上 `destroyOnHidden` 后，每次打开都不触发。
- `autoFocus` 为 `false` 时，再次打开后焦点不会进入抽屉。
- 外层抽屉一开始就是打开的，并在首次渲染完成前同时打开两层嵌套抽屉时，中间一层不会显示。请等一个 `nextTick` 再打开。

## dropdown

**行为变化**（两种模式）

- `overlay` 传文字时，以前会把文字当成标签名创建元素，现在显示文字。
- 新增 `overlay` 插槽，同时传了 `overlay` prop 时以插槽为准。
- 从 `dist/Dropdown`、`dist/Overlay` 引入的 `DropdownProps`、`OverlayProps` 移到 `dist/interface`；从包入口引入不受影响。

**vapor 限制**

- `overlay` 函数只在它读过的响应式数据变化时重新执行，并重建内容，里面的状态和焦点会丢失。要保留状态，请用 `overlay` 插槽。
- 弹层里放 `@v-c/menu` 时，菜单项的动态 `:key` 读不到，要同时写 `:event-key`。

**保留的旧问题**

- `open` 受控并一直为 `true` 时，按 Tab 把焦点移回触发元素后，再按 Tab 不会进入弹层。
- `overlay` 是包着 `Menu` 的组件时，要暴露 `focus` 方法，否则用键盘打开后，焦点会落在菜单列表上，不是第一项。

## image

**行为变化**（两种模式）

- `Image` 和 `PreviewGroup` 新增插槽 `#image="{ imageNode, transform, image, current }"` 和 `#actions="{ actionsNode, icons, actions, transform, current, total, image }"`。原来的渲染函数不变。
- `PreviewGroup` 新增插槽 `#count="{ current, total }"`。
- 工具栏图标（`icons`）传函数或组件时，以前显示为文字，现在正常渲染。
- `preview.cover` 只设 `placement` 时，以前显示 `[object Object]`，现在显示空的遮罩。
- `actionsRender` 把默认节点和其中某个图标一起返回时，去掉 `icons` 后以前有一处图标不会消失，现在都会消失。
- 深路径里各组件文件的类型移到 `dist/interface`。从包入口引入不受影响。

**vapor 限制**

- 父组件 `scoped` 样式的标记不会加到 `Image` 的根元素上。用 `:deep()`，或用 `rootClassName` 配合全局样式。
- `imageNode`、`actionsNode` 和 `icons` 里的节点不能克隆，也不能作为 vnode 的子节点。单独返回，或放在数组里返回；模板里用 `<component :is="imageNode" />`。
- 虚拟 DOM 父组件传进来的插槽，不能渲染上面这些节点。请在 vapor 组件里写插槽。

**保留的旧问题**

- 点击图片打开 `PreviewGroup` 时，`onOpenChange` 拿到的 `current` 是上一次的值。
- 模板里的 `#actionsRender` 插槽只能收到第一个参数，拿不到工具栏的操作。请用 `#actions="{ actions }"`。

## input

**行为变化**（两种模式）

- 非受控时，`exceedFormatter` 裁剪后输入框始终显示裁剪结果，光标停在输入的位置。之前内容已达上限时，多输入的字符会留在输入框里，光标会跳到末尾。
- `prefix`、`suffix`、`addonBefore`、`addonAfter`、`allowClear.clearIcon` 可以传函数，会调用并显示返回的内容。之前显示的是函数源码。
- `BaseInput` 新增插槽 `input`、`prefix`、`suffix`、`addonBefore`、`addonAfter`、`clearIcon`。插槽优先于同名 prop。
- 新增导出类型 `HolderRef`。它在深路径里从 `dist/BaseInput` 移到了 `dist/interface`。
- SSR 输出里，原生 `input` 不再有重复的 `autocomplete` 和 `maxlength`。属性顺序改为固定，不再随传入顺序变化，HTML 快照可能要更新。

**vapor 限制**

- `BaseInput` 的默认插槽里放组件时，`value`、`class`、`style` 等只会加到组件的根元素上，不会成为组件的 props。请改用 `input` 插槽：把插槽参数 `inputProps` 绑到自己的组件，`value` 不在里面，要自己传。两种模式都可以这样写。

**保留的旧问题**

- 受控时，`exceedFormatter` 裁剪后光标会跳到末尾。
- 小写的 `maxlength`、`readonly`、`autocomplete` 不生效，要写 `maxLength`、`readOnly`、`autoComplete`。

## input-number

**行为变化**（两种模式）

- `prefix`、`suffix`、`allowClear.clearIcon` 可以传函数，会调用并显示返回的内容。之前显示的是函数源码。
- `style` 传字符串时会生效。之前会丢失。
- 类型 `InputNumberProps`、`InputNumberRef`、`StepHandlerProps` 在深路径里移到了 `dist/interface`，从包入口引入不受影响。之前在 `dist/InputNumber` 和 `dist/StepHandler`。

**保留的旧问题**

- `class` 不生效，要用 `className`。
- `tabIndex` 不会传给输入框，可以改用小写的 `tabindex`。
- 没有 `autoFocus` 属性。请用原生的 `autofocus`。

## listy

**行为变化**（两种模式）

- 虚拟滚动时，行只在用到的数据变化时重新渲染。直接修改普通对象的列表项后，虚拟 DOM 下要更换 `items` 或 `itemRender` 才会刷新，改 `classNames` 等其他 prop 不再顺带刷新。
- 吸顶标题在滚动时不再反复调用 `group.title`，切换到另一组时才调用。
- `scrollTo` 的 `key`、`groupKey` 类型从 `string` 放宽为 `Key`，可以传数字。

**vapor 限制**

- 直接修改普通对象的列表项不会更新，更换 `items` 数组也不行。请用响应式数据，或换成新的列表项对象。
- 列表项或它的序号变化时，`itemRender` 的内容会重建。在前面插入数据时，可见的行都会重建；在末尾追加时会保留。
- 更换 `items` 后，`group.title` 的内容会重建。
- `group.title` 返回 DOM 节点时，每次调用都要创建新节点，因为标题会同时显示在行里和吸顶位置。

**保留的旧问题**

- 虚拟滚动时，吸顶标题不会被下一组标题顶出去，因为负的 `top` 没有带单位，浏览器会忽略。
- 开启 `sticky` 时，如果目标所在组的标题还没有渲染过，`scrollTo({ key, align: 'top' })` 会用 `itemHeight` 当作标题高度，目标可能被标题遮住一部分。

## mentions

**行为变化**（两种模式）

- 字符串形式的 `style`（例如 `style="resize: none"`）里的 `resize` 会作用到 `textarea`。之前只支持对象形式。
- `suffix` 可以传函数，会调用并显示返回的内容。之前显示的是函数源码。
- 弹层关闭时，不再因为挂载或 `options` 变化调用 `filterOption`。之前会调用。
- 同一次更新里去掉一个属性、又传入另一个值为 `undefined` 的属性时，去掉的属性会从元素上移除。之前会残留。
- 深路径 `dist/MentionsContext` 不再导出组件 `MentionsProvider`，改为函数 `useMentionsProvider`。
- 深路径 `dist/Mentions` 里的类型移到了 `dist/interface`，从包入口引入不受影响。

**vapor 限制**

- 不支持用 `<Option>` 子元素写选项，会被忽略，开发环境有警告。请用 `options`。
- `popupRender` 不能把菜单放进 vnode 元素。要包一层时写 `createNode(Wrapper, () => props, { default: () => menu })`；也可以返回数组，把其他节点和菜单并排放。
- 增加、去掉或更换 `popupRender` 时，菜单会重新挂载。
- `label` 或 `notFoundContent` 传 DOM 节点时，只能显示在一个地方。请传每次都新建节点的函数。

**保留的旧问题**

- 光标后面还有文字时，选中选项后光标会跳到文本末尾。
- 输入框内部滚动后，弹层位置偏低。
- 受控时父组件不更新 `value`，输入框仍显示刚输入的文字。
- `hidden` 不生效。

## menu

**行为变化**（两种模式）

- 行内子菜单第一次打开时，`motion` 的进入钩子以前执行两次，现在执行一次。使用 transition 桩组件的快照里，`persisted` 的值会变化。
- `popupRender` 以前在弹层关闭时也会执行，现在只在弹层渲染时执行。
- `items` 的 `label`、`extra`，`SubMenu` 和 `MenuItemGroup` 的 `title`，以及 `overflowedIndicator` 可以传函数，函数返回要显示的内容。类型也相应放宽。
- 菜单项移到另一个父级后，以前会丢失 key：父级没有选中样式，键盘导航也找不到这一项。现在正常。
- `Duplicated key` 警告以前会在菜单项移动时误报，现在只在 key 真正重复时出现，时间晚一个微任务。
- `_internalRenderSubMenuItem` 以前只在创建时读取一次，现在运行中修改也会生效。添加或去掉它时，子菜单的元素会重新创建，焦点会丢失。
- `_internalRenderSubMenuItem` 收到的节点，以前是子菜单 `<li>` 的 vnode，现在是内部组件的 vnode。直接返回没有影响，读取 `node.props` 的代码要改。
- 以前从 `dist/Menu` 引入的 `MenuProps` 等类型，改从包入口或 `dist/interface` 引入。
- 深路径 `dist/hooks/useMemoCallback.js` 已删除。`dist/context` 下的 `PathContext.js`、`PrivateContext.js`、`MenuContext.js`、`IdContext.js` 不再导出 Provider 组件。

**vapor 限制**

- 水平菜单的子元素放不下时，不会收进“更多”弹层，开发环境有警告。请用 `items`，或设置 `disabledOverflow`。
- `MenuItem`、`SubMenu` 的动态 `:key` 读不到，请同时传 `:event-key`。静态的 `key` 可以直接用。
- 使用子元素时，`defaultActiveFirst` 激活的是最先创建的一项。之后插到最前面的项不会成为第一项。
- 事件参数里的 `info.item` 是 `undefined`。
- 使用子元素时，事件参数里的 `itemData.label` 是 `undefined`。使用 `items` 时，`itemData.itemIcon` 不包含 `iconRender` 的结果。
- `popupRender`、`_internalRenderMenuItem`、`_internalRenderSubMenuItem` 收到的是组件实例。可以直接返回，不能克隆，也不能作为 vnode 的子节点。
- `_internalRenderMenuItem`、`_internalRenderSubMenuItem` 读到的状态（例如 `active`、`selected`）变化时，会重新创建内容，焦点会丢失。只读取需要的状态。
- 同一个 DOM 节点显示在多处时（例如所有菜单项共用的 `itemIcon`），其他位置用的是副本，事件监听会丢失，开发环境有警告。请传函数。
- 使用 `labelRender` 时，子菜单和分组的标题没有原生 `title` 提示。子菜单可以在数据里写 `title`。

**保留的旧问题**

- 虚拟 DOM 版里，`items` 的 `label`、`icon` 会作为属性出现在菜单项的 `<li>` 上。vapor 版没有。
- 使用 `items` 时，菜单项的 `<li>` 上有 `itemdata="[object Object]"`。
- 虚拟 DOM 模板里只写 `event-key="x"`、不写 `key` 时无效，会使用自动生成的 key，并有警告。请写 `key`。
- 水平菜单的弹层不会以触发元素的宽度作为最小宽度。
- `SubMenu` 的 `onTitleMouseEnter`、`onTitleMouseLeave` 不会触发。
- `SubMenu` 上的 `data-*` 等其他属性不会出现在 DOM 上。
- 菜单项的 `onMouseEnter`、`onMouseLeave` 只在创建时读取一次，之后换成新函数无效。
- 虚拟 DOM 版里设置了 `defaultActiveFirst` 时，菜单每次重新渲染都会把激活项重置为第一项。
- `Menu` 上只有 `class`、`style`、`tabindex` 和 `onKeydown` 有效，`data-*` 等其他属性会被丢弃。
- 虚拟 DOM 版里，没有写 `key` 的菜单项和分割线的 `<li>` 上有多余的 `warnkey` 属性，分割线还有 `eventkey`。vapor 版没有。

## mutate-observer

**行为变化**（两种模式）

- 默认插槽有多个根节点时，以前只渲染第一个，其他的不显示；现在全部渲染并监听。
- 没有子节点时的 `need children props` 提示，以前每次渲染都输出，现在只在创建时输出一次。
- 深路径 `dist/Wrapper` 已删除。

**vapor 限制**

- 子节点是组件时，始终监听它的根元素；虚拟 DOM 下会优先用组件自己暴露的 `$el`。

## notification

**行为变化**（两种模式）

- `title`、`description`、`icon`、`actions`、`closable.closeIcon` 传函数时，以前显示函数源码，现在显示返回的内容。前四个的类型也允许函数。
- 同一个 tick 内先暂停又恢复计时，以前计时停住，通知不会自动关闭；现在继续计时。
- 深路径 `dist/Notification` 等组件文件里的类型移到 `dist/interface`。从包入口引入不受影响。

**vapor 限制**

- `useNotification` 返回的 holder 是组件，用 `<Holder />` 渲染，不能在渲染函数里调用 `holder()`。
- `renderNotifications` 收到的节点不能作为 vnode 的子节点。用 `createNode(Wrapper, getProps, { default: () => node })` 包一层。
- 在 `renderNotifications` 的外层组件里 `provide` 的内容，通知列表读不到。请在 holder 的上层 `provide`。

**保留的旧问题**

- `props` 选项里的 `onMouseenter`、`onMouseleave` 每次触发两次。
- 在 holder 挂载前调用 `api.open()`（例如在 `setup` 里），通知要等下一次调用 api 才显示。
- `key` 是数字的通知，点关闭按钮或计时结束后不会移除。
- 只设 `showProgress`、不设 `duration` 时，按默认的 4.5 秒关闭，但不显示进度条。

## overflow

**行为变化**（两种模式）

- 同一次更新里去掉 `prefix`、加上 `suffix` 时，以前会一直算上 `prefix` 的宽度，隐藏放得下的项；现在宽度正确。
- `component` 传 `null` 时，以前什么都不渲染并有警告，现在渲染 `div`。
- `prefix`、`suffix` 是函数或插槽时，虚拟 DOM 下每次渲染会调用两次，第一次用来判断有没有内容。
- 新增作用域插槽 `#item`、`#rawItem`（参数 `{ item, index }`）和 `#rest`、`#rawRest`（参数 `{ omittedItems }`）。原来的插槽和 props 不变。
- 实例新增 `nativeElement`，指向根元素。
- 深路径 `dist/context` 不再导出 `OverflowContextProvider`，请从包入口引入。
- 类型 `OverflowProps` 从 `dist/Overflow` 移到 `dist/interface`；从包入口引入不受影响。

**vapor 限制**

- 组件 ref 上没有 `$el`，请用 `nativeElement`。
- `prefix`、`suffix` 是函数或插槽时，即使没有返回内容，也会渲染外层元素。没有内容时请传 `undefined`，或不传插槽。
- `renderItem`、`renderRawItem`、`renderRest`、`renderRawRest` 的参数变化时会重建内容。要保留状态，请用 `#item`、`#rawItem`、`#rest`、`#rawRest`。
- 配合 interop 插件时，函数返回的 vnode 上的 `ref` 不会被赋值，Vue 会警告 `Missing ref owner context`。请改用插槽。
- 渲染函数重建自定义的 `Overflow.Item` 时，`visibleChange` 可能用相同的值再触发一次。

**保留的旧问题**

- 每次变化时，`onVisibleChange` 会被调用两次。

## pagination

**行为变化**（两种模式）

- 非受控时，同一个 tick 内连续翻页两次，以前第二次仍按旧页码计算，现在按新页码计算。
- 切换 `simple`，或同时切换 `showTotal` 和 `simple` 时，以前按钮上的焦点会移动或丢失，现在保留。
- 深路径 `dist/PaginationItem` 以前导出函数，现在是内部组件，请不要引用。
- 深路径里的 `PagerProps` 移到 `dist/interface`，`PaginationItemProps` 移到 `dist/itemProps`。

**vapor 限制**

- `itemRender` 收到的默认节点是 DOM 元素，不能作为 vnode 的子节点。直接修改并返回它，或用 `createNode` 包一层。
- 在 `itemRender` 里用 `createNode` 创建的组件收不到 `disabled`。禁用时点击和按键仍会被拦截，`li` 上有 `aria-disabled`。
- 禁用项的点击在 `li` 处停止，不会冒泡到外层元素。
- 页码参数变化时，`itemRender` 返回的内容会重建。焦点会恢复，其他状态丢失。
- `simple` 输入框里未提交的数字，在无关的 prop 变化后仍保留。虚拟 DOM 会重置。
- `prevIcon`、`nextIcon` 传函数时，`aria-label` 和 `tabindex` 在 `<li>` 上；虚拟 DOM 下传 vnode 时，在图标元素上。

**保留的旧问题**

- `pageSize` 从有值变为 `undefined` 时，页数变成 `NaN`。
- 声明了 `role`，但不会渲染。
- `simple` 模式加 `goButton` 时，`<span>` 里会有一个 `<li>`。
- 快速跳转输入框里不合法的字符不会被清除。

## picker

**行为变化**（两种模式）

- `Picker`、`RangePicker` 的 `onMouseenter`、`onMouseleave`，以及 `RangePicker` 的 `onMousedown`，以前不会触发，现在会。
- `RangePicker` 的 `onClick` 有多个监听时，以前报错，现在都会执行。
- 掩码输入（`format: { type: 'mask' }`）时，以前可能显示 `2026-2-10` 这样的错误文字，直到下次渲染。现在按键后立即恢复正确内容。
- `RangePicker` 当前字段未确认时，焦点移到另一个字段，以前要等下次渲染才移回，现在立即移回。`onFocus`、`onBlur` 会更早触发。
- 设置了 `defaultPickerValue` 时，弹层打开期间修改其他属性，以前面板会跳回默认月份，并以 `reset` 触发 `onPickerValueChange`，现在不会。
- `prefix`、`suffix`、`suffixIcon`、`clearIcon`、`removeIcon`、`separator`、`prevIcon`、`nextIcon`、`superPrevIcon`、`superNextIcon` 可以传函数。以前显示函数的源码，现在显示函数的返回值。
- 自定义输入组件没有暴露 `focus` 时，以前调用 `focus()` 会报错，现在会使用它内部的 `<input>`。
- `panelRender` 收到的默认节点，以前是 `div` 的 vnode，现在是组件的 vnode。直接返回或包一层没有影响，读取 `node.type` 或 `node.children` 的代码要改。
- `cellRender` 的 `info.today` 以前每次渲染面板都重新取当前时间，现在同一天内是同一个对象，里面的时分秒可能不是最新的。
- 单选 `Picker` 的自定义 `components.input` 收到的属性名从 `ariaRequired` 改为 `aria-required`。服务端输出和 jsdom 里的 `ariarequired` 也随之改为 `aria-required`。
- 弹层面板元素上以前有多余的 `renderextrafooter`、`internalmode`、`multiplepanel`、`range`、`needconfirm` 属性，现在没有。
- 年份面板的标题（例如 `2020-2029`）从三个文本节点变成一个。快照需要更新。
- `dateRender`、`monthCellRender` 的弃用警告以前会重复出现，现在不会。
- `dist/PickerTrigger/util.js`、`dist/utils/getClearIcon.js` 已删除，其他 JS 路径不变。
- 属性类型请从包入口、`dist/PickerInput/interface` 或 `dist/PickerPanel/interface` 引入。

**vapor 限制**

- `panelRender` 的默认节点是组件实例，不能放进 JSX 或作为 vnode 的子节点。可以直接返回、放进数组，或用 Vue 的 `insert` 插入元素。
- `cellRender` 的 `originNode` 是 DOM 元素，不能用 `cloneVNode`。请直接修改它，或把它放进新的元素。
- `RangePicker` 有两个面板时，`prevIcon`、`nextIcon`、`superPrevIcon`、`superNextIcon` 传 DOM 节点只会显示在一个面板里。请传函数。
- 多选时，`removeIcon` 传 DOM 节点只会显示在一个标签上。请传函数。
- `cellRender`、`panelRender`、`renderExtraFooter` 只在读到的响应式数据变化时重新执行。虚拟 DOM 版每次打开弹层都会重新执行后两个。请在函数里读取响应式数据。
- `components` 和 `inputRender` 要传 vapor 能渲染的组件。返回 vnode 的函数组件需要安装 interop 插件。

**保留的旧问题**

- `aria-*` 属性不会传到输入框，只有 `role` 会。
- 单选 `Picker` 的 `aria-required` 始终是 `false`。
- `autofocus` 无效。
- 原生写法 `onKeydown` 不触发，要用 `onKeyDown`。
- `class` 属性无效，要用 `className`、`rootClassName` 或 `classNames.root`。
- `data-*` 属性会被丢弃。
- `-input-active` 类名从不出现。
- 自定义底部按钮组件时，可能出现 Vue 警告“received a Component that was made a reactive object”。

## portal

**行为变化**（两种模式）

- 从 `dist/Portal` 引入的类型（`PortalProps`、`GetContainer`、`EscCallback` 等）移到 `dist/interface`；`PortalProps` 仍可从包入口引入。

**vapor 限制**

- 只有一个子节点且是组件时，实例的 `elementEl` 是该组件的根元素；虚拟 DOM 下是组件实例。

**保留的旧问题**

- `getContainer`（trigger 的 `getPopupContainer`）返回 `ShadowRoot` 时不被接受，内容仍放到 `body`。返回 shadow root 里面的元素可以。

## progress

**行为变化**（两种模式）

- `Circle` 使用 `steps`、`Line` 传多个 `percent` 时，每一段的过渡时间都是 0.3s。之前从第二段起是 0s，没有过渡效果。
- `Line` 的 `style` 传字符串时会生效。之前会丢失。
- 深路径 `dist/common` 不再导出 `defaultProps`。

**保留的旧问题**

- `Line` 的 `class` 不生效，要用 `className`。

## qrcode

**行为变化**（两种模式）

- 深路径 `dist/interface` 不再导出 `defaults`。
- 深路径 `dist/hooks/useQRCode` 的参数从 `Ref` 改为 props 对象，返回值里不再有 `qrcode`。

## rate

**行为变化**（两种模式）

- `characterRender` 的第一个参数是组件 vnode，之前是 `<li>` vnode。用 `cloneVNode` 加属性、监听、`ref` 仍会作用到 `<li>`。读取它的 `type` 或 `props` 的代码要改。
- `character` 可以直接传组件。
- 类型 `RateProps` 在深路径里从 `dist/Rate` 移到了 `dist/interface`，从包入口引入不受影响。

**vapor 限制**

- `character` 传 DOM 节点时，显示的是它的副本，副本上没有事件监听。传 `createNode` 创建的节点时不显示。两种情况开发环境都有警告，请传函数或组件。
- `character` 传函数时，每颗星调用两次，虚拟 DOM 是一次。之后只有函数读取过的值变化才会再调用。
- `characterRender` 收到的是组件实例，不能用 `cloneVNode`，也不能放进 vnode。可以原样返回、放进数组，或作为插槽内容，写法是 `createNode(Wrapper, () => props, { default: () => origin })`。

**保留的旧问题**

- `onUpdate:value` 有声明但不会调用，所以 `v-model:value` 无效，要用 `onChange`。
- `character` 传“元素里套组件”的 vnode（例如 `<b><Icon /></b>`）时，卸载后只有一部分组件会执行卸载钩子。直接传组件 vnode 没有这个问题。

## resize-observer

**行为变化**（两种模式）

- 子节点为空或多于一个的提示，以前每次渲染都检查，现在只在挂载时检查。
- 深路径 `dist/SingleObserver` 已删除。
- 深路径 `dist/Collection.js` 从具名导出 `Collection` 变为默认导出。也可以用 `ResizeObserver.Collection`。
- `CollectionContext` 从 `dist/Collection` 移到 `dist/context`。
- 类型 `CollectionProps`、`ResizeInfo` 从 `dist/Collection` 移到 `dist/interface`。

**vapor 限制**

- 子节点是组件时，始终监听它的根元素，不看组件暴露的 `elementEl` 或 `__$el`。
- 子组件没有根元素时（例如只有 `Portal`），不会监听；虚拟 DOM 下可以通过上面两个字段找到元素。请把 `ResizeObserver` 放到 `Portal` 里面。
- 根部是 `ResizeObserver` 的组件，在外面写 `v-show` 不生效。请自己渲染根元素，再用 `useResizeObserver` 监听。
- 根部是 `ResizeObserver` 的组件，外层组件的 `scoped` 样式选不中里面的元素；虚拟 DOM 下可以。

## segmented

**行为变化**（两种模式）

- 使用 `itemRender` 时，第一个参数是组件 vnode，之前是 `<label>` vnode。用 `cloneVNode` 加属性、类名仍会作用到 `<label>`。读取它的 `type` 或 `children` 的代码要改。

**vapor 限制**

- `itemRender` 收到的是组件实例，不能用 `cloneVNode`，也不能放进 vnode。要包一层时写 `createNode(Wrapper, () => props, { default: () => node })`。
- 使用 `itemRender` 时，选项的 `class`、`style` 和额外字段只加在选项自己的节点上。虚拟 DOM 还会传给 `itemRender` 返回的组件。外层组件需要这些值时，从第二个参数的 `item` 里取。

**保留的旧问题**

- 仅虚拟 DOM：`itemRender` 返回的外层组件会收到 `-item` 类名，滑块可能量错元素。外层组件设置 `inheritAttrs: false` 可以避免。
- 选项里的额外字段（例如 `tooltip`）会变成 DOM 属性。

## select

**行为变化**（两种模式）

- `useBaseProps()` 和 `useSelectContext()` 以前每次变化都返回新对象，现在一直是同一个对象，读取字段时才取最新值。`watch(baseProps, ...)` 不再触发，要改为监听字段，例如 `() => baseProps.value?.open`。
- `useSelectContext()` 以前还带有类型里没有声明的 `valueOptions` 和 `labelOptions`，现在没有。
- `popupRender` 以前在弹层关闭时也会随每次渲染执行，现在只在弹层渲染时执行。
- `popupMatchSelectWidth` 为数字时，以前会把 `width` 写进用户传入的 `popupStyle` 对象，现在不会修改它。
- `components.root` 传组件时，以前会把组件自己的 `props` 定义当作属性传进去，现在不会。
- 选项的 `label`、`placeholder`、`clearIcon` 可以传函数。以前显示函数的源码，现在显示函数的返回值。
- 服务端输出里，由属性传入的文字前后多了 `<!--[-->`、`<!--]-->` 注释。快照需要更新。
- 以前从 `dist/Select` 引入的 `SelectProps` 等类型，改从包入口或 `dist/interface` 引入。
- 深路径 `dist/SelectInput/Affix.js` 已删除。

**vapor 限制**

- `<Option>`、`<OptGroup>` 作为子元素无效，开发环境有警告。请用 `options`。
- `components.input`、`components.root`、`getInputElement`、`getRawInputElement` 请传标签名、组件或 DOM 节点。传 `createNode(Comp)` 的结果时，属性会作为普通属性加到它的根元素上。输入框不是根元素的组件，要直接传组件本身。
- `popupRender` 收到的是组件实例。可以直接返回，或放在数组里返回，不能克隆，也不能作为 vnode 的子节点。
- `popupRender` 没有使用收到的列表时，列表仍会创建：`onActive` 会触发，`aria-activedescendant` 也会设置。
- 弹层打开时设置或更换 `popupRender`，会重新创建列表，并再次触发 `onActive`。
- 渲染函数只在它读到的响应式数据变化时重新执行。普通变量变化后，内容不会更新。
- 选项的 `label` 是 DOM 节点时，显示的是副本，事件监听会丢失。`label` 是 `createNode` 的实例时不显示。两种情况在开发环境都有警告，请传函数。
- 父组件的 scoped 样式对 Select 的根元素不生效。请用全局样式，或在外层元素下使用 `:deep()`。

**保留的旧问题**

- `maxLength` 不会设置到 `<input>` 上。
- `showScrollBar` 不会传给虚拟列表。
- `onMouseEnter`、`onMouseLeave` 不会触发。请用 `@mouseenter`、`@mouseleave`。
- `@mousedown`、`@keydown`、`@focusin` 等小写事件监听会被丢弃。请用 `onMouseDown`、`onKeyDown`、`onFocus` 等属性。
- 弹层里的元素失去焦点时，Select 收不到 `blur`。
- `aria-*` 和 `role` 加在根元素上，不在输入框上。
- 单选模式使用自定义输入框（`components.input`、`getInputElement`）时，不显示选中的值。
- 虚拟 DOM 版里，选项的 `label` 是 vnode 时，屏幕阅读器读到的是 `[object Object]`。TreeSelect 和 Cascader 也一样。vapor 版读出 `value`。
- `Select` 的实例没有 `nativeElement`，只有 `BaseSelect` 有。
- 受控的 `searchValue` 没有被父组件更新时，输入框仍显示用户输入的文字。
- 初始选中数量已达到 `maxCount` 时，输入框仍可以输入。
- 自定义根元素传 vnode，且它自带的事件监听 Select 也会设置时，监听会执行两次。
- 用 `v-bind` 和 `@change` 让 `onChange` 变成数组时，选择会报错。TreeSelect 和 Cascader 也一样。
- 受控的 `open` 改为 `undefined` 时，开发环境有 `visible` 的类型警告。TreeSelect 和 Cascader 也一样。
- `v-show` 无效，开发环境有警告。TreeSelect 和 Cascader 也一样。
- 虚拟 DOM 版里，`<Option>` 配合 `optionLabelProp="children"` 时，选中后显示的是 `value`。请用 `options` 和 `label`。

## slick

**行为变化**（两种模式）

- 新增 `items` 属性，配合默认插槽 `{ item, index, cloned }` 写幻灯片。`cloned` 只在 vapor 的副本里是 `true`。插槽对每张幻灯片和它的每一份副本各渲染一次，所以带状态的内容各有各的状态。虚拟 DOM 版的子元素写法不变，两个都传时用 `items`。
- `prevArrow`、`nextArrow` 可以传函数。传 Fragment 时只显示第一个元素，但它会有 `class` 和点击事件；以前全部显示，但点击无效。
- 修复：`variableWidth` 且没有 `centerMode` 时，轨道多移了一张幻灯片的距离。
- 修复：同时设置 `adaptiveHeight` 和 `vertical` 时，列表不再只有一张幻灯片高，会显示完整的 `slidesToShow` 张。
- 修复：短距离拖动后，配合 `focusOnSelect` 点击幻灯片没有反应，要等下一次渲染才恢复。
- `onReInit` 只在设置或幻灯片变化时触发。以前传了 `style` 时，每次渲染都会触发，并重新检查图片。
- 深路径 `dist/InnerSlider` 用 `slides` 接收幻灯片，不再读子元素。`dist/default-props` 里 `appendDots`、`customPaging` 的默认值是 `undefined`，默认的圆点由组件自己渲染。
- 深路径 `dist/utils/innerSliderUtils` 不再导出 `filterSettings`。

**vapor 限制**

- 幻灯片只能用 `items` 加默认插槽。首尾的副本要把同一份内容显示多次，而 vapor 的节点只能在一个地方。直接写子元素时不显示内容，开发环境有警告。
- `variableWidth` 时宽度留在内容上，不移到外层的 `.slick-slide`。显示效果相同，读 `.slick-slide` 内联宽度的代码要改。
- `prevArrow`、`nextArrow` 用 `createNode` 时要放在函数里：`() => createNode(Arrow)`。直接传实例时，箭头隐藏过一次就会被卸载，再显示时不再更新。
- 插槽里的模板 `ref` 会指向最后渲染的副本，副本消失后变成 `null`。插槽参数 `cloned` 表示这是不是副本，可以写 `:ref="cloned ? undefined : setRef"`。
- 每张幻灯片要有一个根元素。有多个根元素时内容能显示，但没有宽度，开发环境有 `<transition>` 警告。
- 插槽里读到的外部状态变化时，不触发 `onReInit`。

**保留的旧问题**

- `adaptiveHeight` 只在挂载、设置或幻灯片变化、懒加载的图片加载完时量高度，切换幻灯片时不量，更高的幻灯片会被截断。`rtl` 时量的不是当前这张；幻灯片里还有一个轮播时，可能量到里面的。
- `lazyLoad` 时从第一张往前翻，或从最后一张往后翻回第一张，停下后显示的是空白，因为只加载了副本。`fade` 时没有这个问题。
- 幻灯片全部删掉再加回来，当前位置是 `-1`，显示最后一张的副本，`beforeChange`、`afterChange` 也会收到 `-1`。
- `onSwipe`、`onLazyLoad` 不会触发，antdv-next 走马灯的 `swipe`、`lazyLoad` 事件也一样。
- 挂载时给整个页面的 `.slick-slide` 设置 `onfocus` 和 `onblur`，同一页有多个轮播时，后挂载的会盖掉前面的。
- 服务端输出没有幻灯片宽度，客户端挂载后才计算。

## slider

**行为变化**（两种模式）

- `range.editable` 下按 Delete 或 Backspace，以前总是删除第一个滑块并丢失焦点；现在删除当前聚焦的滑块，焦点移到留下的滑块上。
- `marks` 的标签是函数时，以前显示函数源码，现在显示返回的内容。
- `marks` 的标签是 DOM 节点时，以前被当成 `{ style, label }` 对象，现在作为标签显示。
- `@v-c/slider/dist/context` 不再导出 `UnstableProvider`，请从 `@v-c/slider` 导入。
- 深路径里的 `SliderProps`、`SliderRef`、`RenderProps` 等类型移到 `dist/interface`。从包入口引入的 `SliderProps`、`SliderRef` 不受影响。

**vapor 限制**

- `handleRender`、`activeHandleRender` 收到的 `node` 不能克隆，不能读 `props`，也不能作为 vnode 的子节点。请返回数组，例如 `[node, createNode(Tip, () => ({ value: info.value }))]`。
- 在 `handleRender` 里直接读取 `value` 或 `dragging`（包括解构参数），每次变化都会重建滑块元素并重新聚焦。请放到 `createNode` 的 getter 里读取。
- 滑块的 `blur` 监听、`handleStyle` 和 `aria-hidden`，虚拟 DOM 加在返回内容的根元素上，vapor 加在 `node` 上。返回内容里没有 `node` 时，这些都不生效。

**保留的旧问题**

- `dotStyle` 不生效。
- `autoFocus` 在挂载时不生效。
- 不触发 `update:value`，所以 `v-model:value` 只能从外到内生效。
- `marks` 的键不是数字时，位置是 `NaN`，并有 Vue 警告。

## steps

**行为变化**（两种模式）

- `itemRender` 和 `itemWrapperRender` 收到的是组件 vnode，之前是元素 vnode。用 `cloneVNode` 加 `class`、`style`、属性、监听仍然有效。读取它的 `type` 或 `children` 的代码要改。
- `title`、`subTitle`、`content`、`description` 可以传函数，会调用并显示返回的内容。之前显示的是函数源码。
- `Steps` 的 `style` 传字符串时会生效。之前会丢失。
- 深路径 `dist/Rail` 已删除。`dist/StepIcon` 不再导出 `StepIconSemanticContextProvider` 和 `useStepIconSemanticContext`。
- 深路径 `dist/Steps` 和 `dist/Step` 里的类型移到了 `dist/interface`。`dist/UnstableContext` 没有变化。

**vapor 限制**

- `iconRender`、`itemRender`、`itemWrapperRender` 收到的是组件实例，不能用 `cloneVNode`，也不能放进 vnode。要包一层时写 `createNode(Wrapper, () => props, { default: () => node })`。

## switch

**行为变化**（两种模式）

- `checkedChildren` 和 `unCheckedChildren` 传函数时会调用并显示返回的内容。之前显示的是函数源码。

## table

**行为变化**（两种模式）

- 打开或关闭横向滚动时，以前会重新挂载整个表格，现在不会。单元格和展开行里的状态会保留。
- 运行中修改 `prefixCls`，以前表头单元格、汇总单元格和粘性滚动条仍用旧前缀，现在会一起更新。
- 列的 `title` 和 `caption` 可以传函数。以前显示函数的源码，现在显示函数的返回值。
- 表格的 `title`、`footer` 传字符串时，以前报错，现在直接显示。
- 每个表体行比以前多两个空文本节点，服务端输出多一对 `<!--[--><!--]-->`。快照需要更新。
- 没有类名的 `Summary.Row`，服务端输出以前有 `class=""`，现在没有。
- 以前从 `dist/Table` 引入的 `TableProps`，改从包入口或 `dist/interface` 引入。`VirtualTableProps` 改从包入口或 `dist/VirtualTable/interface` 引入。
- 三个深路径导出换了文件：`DEFAULT_PREFIX` 在 `dist/constant.js`，`getCellProps` 在 `dist/Body/cellProps.js`，`getColumnWidth` 在 `dist/VirtualTable/cellUtil.js`。
- 单独引入 `dist/Table.js` 时，默认导出以前带 `Column`、`ColumnGroup`、`Summary`、`EXPAND_COLUMN`、`INTERNAL_HOOKS`，现在不带。请从包入口引入。
- `<Column>` 写成模板里的短横线形式（`data-index`、`min-width`、`class-name` 等），或只写属性名（`ellipsis`、`fixed`、`hidden`、`resizable`）时，以前无效，现在有效。只影响虚拟 DOM 版。
- `components.body` 的类型 `CustomizeScrollBody` 里，`info.ref` 改为函数。运行时一直是函数，以前的类型写成了 `Ref`。

**vapor 限制**

- `<Column>`、`<ColumnGroup>` 作为子元素无效，开发环境有警告。请用 `columns`。
- 记录换成内容不同的新对象时，这一行 `render`、`bodyCell` 返回的内容会重新创建，里面组件的状态和焦点会丢失。需要保留时，直接修改响应式记录。
- 记录是普通对象、原地修改后再替换 `data` 时，展开行的内容不会更新。请用响应式记录，或换成新的记录对象。
- 自定义展开图标（`expandIcon`、`components.ExpandIcon`）只在读到的响应式数据变化时更新，普通对象的改动不会反映出来。请用响应式记录。
- `onCell` 每次返回同一个被修改的普通对象时，要等替换 `data` 才更新。请返回新对象，或用响应式对象。
- `render` 只声明一个或两个参数时，行序号变化后不会重新执行。用到序号时要声明第三个参数，三个参数都不能带默认值，也不能写成 `(value, ...rest)`。
- `expandedRowRender` 只声明一个参数时，不跟随行序号变化。要跟随 `expanded`，必须声明四个参数，都不能带默认值。
- 列的 `title` 是组件实例时，测量列宽不会计算标题。请写成返回组件的函数。
- `summary` 会多执行一次，用来读取 `fixed`。函数里不要写副作用。
- `columnTitle` 函数收到的 `expandIcon` 不是 vnode，不能用 `cloneVNode`。请直接返回它。
- `components.body` 传函数时，替换 `data` 会重新创建整个内容。
- 自定义 `components.body` 时，`info.scrollbarSize` 要在 `createNode` 的第二个参数里读取。先解构出来会让整个内容重新创建。

**保留的旧问题**

- 表头固定或粘性时（包括 `VirtualTable`），`onHeaderRow` 不会被调用，表头外层元素还会多出 `scroll="[object Object]"` 属性。
- `VirtualTable` 的 `expandedRowClassName` 传字符串会报错，只能传函数。
- 只传 `title`、不传 `expandable` 时，开发环境会误报展开相关属性已移到 `expandable`。
- `render` 返回带 `props.children` 的旧格式时，`children` 会设置到 `<td>` 上，并出现 Vue 警告。
- 虚拟 DOM 版里，列标题节点上的 `ref` 拿到的是隐藏测量行里的副本，不是表头里的元素。vapor 版正常。
- 虚拟 DOM 版里，`components.body.wrapper` 用 `TransitionGroup` 时，行的增删没有动画。vapor 版有。
- 虚拟 DOM 版里，`data` 中的值是函数时不显示内容，vapor 版会执行并显示。请用列的 `render`。

## tabs

**行为变化**（两种模式）

- 有动画的面板首次显示，或 `destroyOnHidden` 后再次显示时，进入钩子以前执行两次，现在执行一次。
- `forceRender` 创建隐藏的面板时，以前会执行进入钩子，现在不执行。
- 设置 `more.onOpenChange` 时，以前打开“更多”菜单会报错 `props.onOpenChange is not a function`，现在正常调用。
- `label` 可以传函数。以前显示函数源码，现在显示返回的内容。
- `Tabs` 新增插槽 `#renderTabBar="{ props, TabNavListComponent }"`，没有传同名 prop 时使用。
- 默认标签栏新增插槽 `#tab="{ node, tab, index }"`。原来的默认插槽和 `children` 不变。
- `children` 和默认插槽拿到的标签节点，以前是 `div` 的 vnode，现在是组件 vnode。用 `cloneVNode` 加的监听、`class`、`style` 仍有效，`node.key` 和 `node.props['data-node-key']` 仍可读；`ref` 拿到的是组件实例，要用 `$el` 取元素。
- `renderTabBar` 在有和没有之间切换时，以前可以保留标签栏，现在会重新创建，滚动位置、焦点和打开的菜单会丢失。
- 传 `id` 时，开发环境不再出现 `Invalid watch source` 警告。

**vapor 限制**

- `children`、默认插槽、`#tab` 和 `more.popupRender` 收到的节点是组件实例，没有 `key` 和 `props`，不能作为 vnode 的子节点。返回数组，或在插槽里用 `<component :is="node" />`。
- `label` 或图标传 DOM 节点时，“更多”菜单里显示的是不带监听的副本，开发环境有警告。请改传函数。
- 在 `renderTabBar` 函数里直接读取某个 prop，它变化时会重建标签栏。请把 `props` 整个传给默认标签栏。
- 首次显示的面板，进入钩子在另一个面板的离开钩子之后执行。虚拟 DOM 相反。
- 运行中打开 `destroyOnHidden` 时，隐藏的面板直接移除，不执行离开钩子。

**保留的旧问题**

- `id` 只加在根元素上，标签、面板和“更多”按钮的 id 不使用它。
- 标签按钮默认没有 `id` 和 `aria-controls`，面板的 `aria-labelledby` 指向不存在的元素。
- 删除当前标签后，总是选中第一个标签，不是相邻的。
- `tabBarExtraContent` 传数组时不显示。
- 挂载时会触发一次 `onTabScroll`，方向是 `right` 或 `bottom`。
- “更多”菜单上的 `role="listbox"`、`aria-label`、`aria-activedescendant` 没有生效。
- 读屏文字 `Tab x of y` 中，x 按全部标签计，y 只计可用的标签。

## textarea

**行为变化**（两种模式）

- `style` 传字符串时会生效。之前会丢失。
- `suffix` 可以传函数，会调用并显示返回的内容。之前显示的是函数源码。
- 点清除按钮时，用脚本直接写进输入框的文字也会清空。之前这类文字可能留下来。

**vapor 限制**

- 单独使用受控的 `ResizableTextArea` 时，如果父组件不接受新值，输入的文字会留在输入框里。虚拟 DOM 会在下一次渲染时还原。需要还原时请用 `TextArea`。
- 用脚本直接改了输入框的文字后，无关的更新不会把它还原。虚拟 DOM 会在下一次渲染时还原。

**保留的旧问题**

- 没有外层元素时，`hidden` 不生效。有 `suffix`、`allowClear` 或字数统计时才有外层元素。
- `styles.clear` 不生效。
- `maxLength` 只用于计数，不会成为原生的 `maxlength`，所以不限制输入。
- `onInput` 被合并成多个监听（数组）时，输入会报错 `props.onInput is not a function`。

## tooltip

**行为变化**（两种模式）

- `overlay` 从必填变为可选，不传时不再有 `Missing required prop` 警告。
- 不传 `overlay` 时，以前子元素仍会带上指向空提示的 `aria-describedby`，现在不带。
- 新增 `overlay` 插槽，同时传了 `overlay` prop 时以插槽为准。
- 从 `dist/Tooltip` 引入的类型（`TooltipProps`、`TooltipRef` 等）移到 `dist/interface`；从包入口引入不受影响。

**vapor 限制**

- `overlay` 函数只在它读过的响应式数据变化时重新执行，并重建内容，里面的状态和焦点会丢失。要保留状态，请用 `overlay` 插槽。
- 子元素自己的 `aria-describedby` 只在打开时读取一次。打开期间修改它，或把目标换成另一个元素，都不会更新。
- 子组件把属性转给内部元素时，它自己的 `aria-describedby` 会被提示的 id 替换，不会合并。
- 使用 `UniqueProvider` 时，切换到另一个 tooltip 会重建 `.vc-tooltip-container` 元素；虚拟 DOM 下沿用原来的元素。

**保留的旧问题**

- `popupVisible` 在类型里有声明，但没有效果。请用 `visible`。

## tour

**行为变化**（两种模式）

- `title`、`description`、`closeIcon` 传函数时，以前显示函数的源码，现在显示函数的返回值。
- 新增 `panel` 插槽，参数和 `renderPanel` 的第一个参数相同，当前步骤在 `current` 字段里；同时传了 `renderPanel` 时以插槽为准。
- 类型 `DefaultPanelProps` 从 `dist/TourStep/DefaultPanel` 移到 `dist/interface`。

**vapor 限制**

- `renderPanel` 函数读过的数据变化时会重建面板，里面的状态和焦点会丢失。要保留状态，请用 `panel` 插槽。
- 在步骤对象里写 `onClose`、`onNext` 等监听（不在 `TourStepInfo` 类型里）会替换 tour 自己的处理，关闭和切换不再生效；虚拟 DOM 下两者都执行。请用 `Tour` 的 `onClose`、`onChange`。

**保留的旧问题**

- 服务端渲染打开状态的 tour 时，弹层在服务端不输出，客户端激活时报不匹配。
- 打开时只改 `builtinPlacements`，面板不会重新定位。

## tree

**行为变化**（两种模式）

- 多个 `loadData` 在同一时刻完成时，以前只保留最后一个节点的结果，其他节点会再次加载。现在全部记录，`onLoad` 也会收到全部 key。
- `checkable`、`draggable.icon` 可以传函数。以前显示函数的源码，现在显示函数的返回值。`checkable` 的类型也相应放宽。
- 使用 `<TreeNode>` 子元素时，节点上 `aria-expanded` 现在在 `aria-selected` 前面，以前在最后。快照需要更新。
- `draggable.icon` 等文字内容前后多了空文本节点，服务端输出多了 `<!--[-->`、`<!--]-->` 注释。
- 以前从 `dist/Tree` 引入的类型，改从包入口或 `dist/interface` 引入。
- `scrollTo({ key, autoExpand: true })` 以前类型报错，现在可以直接写。

**vapor 限制**

- `<TreeNode>` 作为子元素无效，开发环境有警告。请用 `treeData`。
- `convertTreeToData` 总是返回空数组，开发环境有警告。
- Tree 的 `icon`、`switcherIcon`、`checkable`、`draggable.icon` 会显示在每个节点上。传 DOM 节点时，用的是副本，事件监听会丢失；传 `createNode` 的实例时不显示。两种情况在开发环境都有警告，请传函数。
- `switcherIcon` 函数收到的对象始终读取最新的属性，不是当时的副本。
- `icon`、`titleRender` 和函数形式的 `title` 只在读到的响应式数据变化时重新执行。
- 同时使用 `motion`、`height` 和 `scrollTo({ key, align: 'top', autoExpand: true })`，且节点靠近列表末尾时，vapor 版会把节点滚到顶部，虚拟 DOM 版会差一段距离。

**保留的旧问题**

- 节点数据里的 `data-*`、`aria-*` 只在展开和收起的动画期间出现在 DOM 上。
- `motion` 没有 `name` 时没有过渡效果，展开动画也不会自己结束。
- 初始展开的节点在服务端渲染时也会调用 `loadData`。
- Tree 上的 `class` 无效。请用 `className`。
- `loadedKeys` 受控但父组件不更新，而且 `loadData` 完成后仍没有子节点时，会不停地重新加载，页面会卡死。TreeSelect 的 `treeLoadedKeys` 也一样。

## tree-select

**行为变化**（两种模式）

- 子节点都选中、只显示父节点时（`SHOW_PARENT`、`SHOW_ALL`），以前 `treeTitleRender` 会收到 `undefined`，`n => n.title` 会报错。现在收到的是节点数据。
- 节点的 `title` 是函数时，以前选择框里显示函数的源码，现在显示函数的返回值。
- 以前从 `dist/TreeSelect` 引入的 `TreeSelectProps`、`SearchConfig`，改从 `dist/interface` 引入。`TreeSelectProps` 也可以从包入口引入。

**vapor 限制**

- `<TreeNode>` 作为子元素无效，开发环境有警告。请用 `treeData`。
- `onChange` 里的 `triggerNode` 和 `allCheckedNodes` 是普通对象 `{ type, key, props, children }`，不是 vnode，`isVNode()` 返回 `false`。
- `treeTitleRender` 的结果不是文字，或者 `title` 是函数时，`onChange` 的标签列表和 `tagRender` 的 `label` 收到的是函数。
- 每个选中的节点会多执行一次 `treeTitleRender`，用来判断结果是不是文字。函数里不要写副作用。
- 渲染函数只在它读到的响应式数据变化时重新执行。
- 挂载后添加、去掉或更换 `popupRender`，会重新创建弹层内容。非受控的展开状态和当前激活项会重置。

**保留的旧问题**

- `treeExpandedKeys` 没有包含父节点时，父节点一开始是展开的，下次更新后才收起。
- `value` 受控但父组件不更新时，显示的内容仍会改变。
- `maxCount: null` 会禁用所有节点。
- `allCheckedNodes` 总是按 `props.value` 排序，不看 `fieldNames`。
- 虚拟 DOM 版里，函数形式的 `title` 在选择框里收不到节点数据，读取参数的函数会报错。vapor 版能收到。
- `treeDataSimpleMode` 的节点既没有 `id` 也没有 `pId` 时，会无限递归并报错。
- `treeDataSimpleMode` 会往用户传入的 `children` 数组里添加节点。
- 弹层打开时，选择框位置变化但大小不变，弹层不会跟着移动，可能差几个像素。

## trigger

**行为变化**（两种模式）

- 第一次打开时，进入动画的钩子以前执行两次，现在执行一次。
- 第一次打开时，`afterOpenChange(true)` 以前可能触发两次，现在触发一次。
- 设置 `forceRender` 时，隐藏的弹层以前在挂载时就执行进入动画的钩子，现在打开时才执行。
- `UniqueProvider` 的背景容器首次显示时，进入钩子也从两次变成一次。
- 默认插槽以前取第一个非空节点，遇到文字就不显示弹层；现在取第一个元素或组件。
- 传给 `Trigger` 的监听是数组时（例如 `mergeProps` 合并出来的），以前触发时报错，现在依次执行。
- `popup` 从必填变为可选。
- 新增 `popup` 插槽，同时传了 `popup` prop 时以插槽为准。
- 新增 `target` 插槽，参数为 `{ open, bind, setRef }`，由使用者自己把监听和 ref 绑到元素上；它会替代默认插槽。
- 没有弹层或箭头时，占位注释有些地方从 `<!---->` 变成 `<!--v-if-->`，保留注释的快照会变。
- `Trigger` 的类型从 `DefineSetupFnComponent` 变为 `DefineComponent`，带有插槽和实例成员的类型。
- 深路径 `dist/Popup/PopupContent` 已删除。
- 深路径 `dist/Popup/Arrow.js` 从具名导出 `Arrow` 变为默认导出。
- 嵌套的点击弹层都打开时，点击外部以前可能只关闭外层，现在会一起关闭。

**vapor 限制**

- `popup` 函数只在它读过的响应式数据变化时重新执行，父组件更新不会触发。读取非响应式数据时，要调用实例的 `forceAlign()`。
- `forceAlign()` 不会重新渲染 `popup` 插槽。插槽内容随响应式数据自己更新，状态会保留。
- 普通的重新定位只移动弹层，不再调用 `popup` 函数；虚拟 DOM 下仍会调用。
- 默认插槽里有多个根节点时，全部会显示，但都不绑定监听，开发环境还会有 `<transition>` 警告；虚拟 DOM 下只渲染第一个元素并绑定。请只放一个元素或组件。
- 目标组件没有根元素时（例如内容全部在 `Teleport` 里），弹层找不到目标。请用 `target` 插槽，把 `setRef` 和 `bind` 交给真正的元素。

**保留的旧问题**

- 设置 `autoDestroy` 时，关闭后弹层立即移除，没有离场动画，也不触发 `afterOpenChange(false)`。
- `UniqueProvider` 的弹层打开时只改 `popupPlacement`，弹层会停在屏幕外，直到下一次定位。

## upload

**行为变化**（两种模式）

- 焦点在上传区域时按 Enter，会打开文件选择框并触发 `onClick`。之前没有反应。焦点在里面的按钮或输入框上时不处理，和之前一样。不需要时设置 `openFileDialogOnClick: false`，点击也会随之不再打开。
- `onMouseEnter` 和 `onMouseLeave` 会触发。之前不会。

**保留的旧问题**

- `multiple: false` 时，拖入或粘贴的文件不受 `accept` 限制。
- `capture`、`data-*`、`aria-*` 会同时出现在根元素和 `input` 上。

## virtual-list

**行为变化**（两种模式）

- 数据减少到不需要虚拟滚动时，滚动位置以前会跳回 0；现在保持原位，最多到内容底部。
- 虚拟 DOM 下滚动时，以前可见的行全部重新渲染，现在只渲染新出现的行。所以行插槽里的非响应式数据不再随滚动刷新，要等 `data` 换成新数组、插槽变化或响应式数据变化。
- `extraRender` 以前每次滚动都会拿到新的 `info` 对象；现在始终是同一个对象，字段是 getter，读到的是当前值。需要旧值时请自己保存。
- `extraRender` 的返回值类型从 `VNode` 变为 `any`。
- 列表未启用虚拟滚动时，`extraRender` 里的 `getSize` 以前可能用旧的行高，现在会随行高更新。
- 虚拟 DOM 下，一行的内容是文字加元素时，以前只渲染文字，现在只渲染元素。每行请只写一个根元素。
- `style` 传字符串时，以前会被拆成单个字符，现在正常生效。
- 从 `dist/List` 引入的类型移到 `dist/interface`，`ScrollOffset`、`ScrollOffsetInfo` 在 `dist/hooks/useScrollTo`；从包入口引入不受影响。

**vapor 限制**

- 直接修改普通对象的列表项不会更新，换一个新数组也不行。请用响应式数据，或换成新的列表项对象。
- 一行有多个根节点时会全部渲染，但只测量第一个的高度。每行请只写一个根元素。
- `extraRender` 直接读取 `scrollTop` 时，每次滚动都会重建内容。请返回 `createNode(Component, () => ({ top: info.scrollTop }))`，这样只更新 prop。

**保留的旧问题**

- `height` 改为 0 或 `undefined` 后，`getScrollInfo().y` 可能还是原来的值。

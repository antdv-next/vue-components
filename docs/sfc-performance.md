# SFC 组件的性能优化（vdom + vapor）

> 每个包改成 SFC 时，都要按第四节走一遍，再提交。
> 接入 `./vapor` 的步骤见 [CLAUDE.md](../CLAUDE.md)；同步上游见 [sync-react-component.md](./sync-react-component.md)；迁移中遇到的问题见 [sfc-dev-notes.md](./sfc-dev-notes.md)。

## 一、为什么要单独做

vapor 不会自动更快。Checkbox 第一版照搬 TSX 的写法，vapor 的挂载和更新都比 vdom 慢。改掉下面几处写法之后，更新才反超，挂载仍比 vdom 慢。

`pnpm bench checkbox --against 4f6a739d` 的结果（1000 个 Checkbox，3 轮取中位数，单位 ms）：

| 版本 | 首次挂载 | 预热后挂载 | 全部更新 20 次 | 只更新一个 20 次 |
| --- | ---: | ---: | ---: | ---: |
| 迁移前的 TSX（4f6a739d） | 28.8 | 12.8 | 96.3 | 2.3 |
| SFC，vdom | 25.7 | 10.3 | 73.2 | 2.4 |
| SFC，vapor | 28.6 | 13.3 | 52.8 | 0.6 |
| 下限，vdom | 16.5 | 5.2 | 42.7 | 2.1 |
| 下限，vapor | 14.5 | 4.4 | 29.4 | 0.6 |

vapor 的优势在更新：只改一个时约快 4 倍，因为 vdom 要重新比对全部 1000 个。挂载则比 vdom 慢约 3 成。

每一步的贡献（vapor，数值依次累加。这组来自整理前的临时脚本，父组件写法不同，只看相对变化，不要和上表比较）：

| 写法 | 挂载 | 全部更新 20 次 |
| --- | --- | --- |
| 照搬 TSX | 19.9 ms | 189 ms |
| 换掉 `useMergedState` | 18.1 ms | 182 ms |
| 再改成按列表读取透传的 props | 14.5 ms | 105 ms |
| 再用 `computed` 缓存透传对象 | 14.5 ms | 77 ms |

最后把 `classNames` 的对象写法换成字符串拼接，更新又降到 64 ms 左右。

全部包的对比见 [`all-packages.md`](../perf/results/all-packages.md)，里面也列出了比迁移前慢的地方。单个包的说明放在 [`perf/results/`](../perf/results)。并行迁移时，各包只改自己的文件。

## 二、原理：两种模式的开销不在同一处

- **vdom**：父组件传入的 props 变化时，整个组件重新渲染。开销主要是渲染函数和 diff。
- **vapor**：没有 diff，开销在**依赖追踪**。`props` 是代理，每读一个 key 就建立一个依赖。
- **vapor 模板里的绑定会合并**：Checkbox 编译后，根节点和 `<input>` 的所有绑定都在同一个 `renderEffect` 里。其中任何一个依赖变化，模板里调用的函数都会全部重跑。

## 三、写法规则

### 1. 不要展开整个 `props`（影响最大）

`const { a, b, ...rest } = props` 和 `{ ...props }` 在 vapor 里会逐个读取并追踪所有 prop，包括用不到的。之后任何一个变化都会重建整个对象。采样中，这一个函数占更新耗时的 48%。

```ts
// ❌
const { checked, disabled, ...inputProps } = toRaw(props)

// ✅ 只读需要透传的
const forwardedProps = ['id', 'name', 'tabIndex', 'onFocus'] as const
const inputAttrs = computed(() => {
  const res: Record<string, any> = {}
  for (const key of forwardedProps) {
    if (props[key] !== undefined)
      res[key] = props[key]
  }
  const { class: _class, style: _style, ...rest } = attrs
  return Object.assign(res, rest)
})
```

- **新增要透传的 prop 时，必须同时加进列表**，漏了不会报错。
- 列表顺序按原来输出的属性顺序排，避免 SSR 输出和下游快照变化。
- 事件回调里可以展开（例如 `onChange` 的 `target`）：不在 effect 里，不会追踪。

`toRaw(props)` 是 vdom 渲染函数的优化（#164），**对 vapor 无效**：vapor 的 props 没有原始对象，`toRaw` 返回的仍是会追踪的代理。

### 2. 模板里不要直接调用较重的函数

用 `computed` 缓存，尤其是返回对象、给 `v-bind` 用的函数。只拼一个字符串的可以直接调用。

⚠️ **在 `computed` 里用 `attrs` 时，至少要读一个 key。** vdom 下 `useAttrs()` 只在读取 key 时追踪，`for...in` 和 `Object.keys` 不追踪。只遍历的话，挂载后才加上的 `data-*` 不会更新。上面的写法解构了 `class`，所以没有这个问题。

**经常变的值不要放进透传对象。** Switch 的 `checked` 原来也在列表里，每次切换都要重建整个对象。改成在模板里单独写 `:checked="checked"` 之后，vapor 的全部更新从 76 ms 降到 50 ms，vdom 从 126 ms 降到 114 ms。

`computed` 里也只读需要的 prop。qrcode 原来把所有参数合成一个对象再计算，改一下 `size` 就要重新编码；分开读取后，只有内容、纠错级别等变化时才重新编码。

### 3. 减少每个实例的 `ref` / `watch`

`useMergedState` 每个实例要建 2 个 ref 和 2 个 watcher。只需要“受控优先，否则用内部值”时，1 个 ref 加 1 个 `computed` 就够了：

```ts
const inner = shallowRef({ checked: props.defaultChecked })
const rawValue = computed(() => {
  const state = inner.value
  if (props.checked === undefined)
    return state.checked
  // 受控时清掉内部值，切回非受控后从未选中开始，与 useMergedState 一致
  state.checked = undefined
  return props.checked
})
```

用到 `postState` 或 `onChange` 的不能直接套用，要逐个核对。

### 4. 简单的 class 用字符串拼接

根节点 class 在每次更新时都会算。只有几个开关时直接拼接，用户传入的 `attrs.class` 仍交给 `classNames`。

### 5. 确实需要的开销就留着

| 项目 | 1000 个实例的挂载耗时 | 结论 |
| --- | --- | --- |
| 透传属性（整套去掉时） | 约 4 ms | 功能需要，不能去掉 |
| `onMounted` + `onBeforeUnmount` | 约 2 ms | 有用就留，没用到的删掉 |

试过把透传的 props 逐个写成静态绑定、去掉 `v-bind`：只省约 2 ms，而且会丢掉 `data-*` / `aria-*`，不值得改。

### 6. 用 prop 传内容：`useRenderNode`

`checkedChildren` 这类 prop 可以是文字、vnode、数组或函数。用 `@v-c/util` 的 `useRenderNode`，两种模式写法相同：

```vue
<script setup lang="ts">
const renderNode = useRenderNode() // 在 setup 里调用
</script>

<template>
  <component :is="renderNode(checkedChildren)" />
</template>
```

- 纯 vapor 应用没有 vnode，可以传文字、DOM 节点或返回它们的函数；装了 `vaporInteropPlugin` 才能传 vnode。
- 不要再用 `v-if` 把文字单独分出来：每处会多出一个 Fragment，Switch 的 vdom 挂载因此从 15 ms 变成 20 ms。

### 7. 拿插槽根元素：`SlotRoot`

TSX 里的做法是克隆插槽的 vnode 再加 ref。vapor 没有 vnode，模板 ref 和自定义指令也都穿不过 `<slot />`，所以用 `SlotRoot`：

```vue
<SlotRoot :on-root="onRoot">
  <slot />
</SlotRoot>
```

- `onRoot(root, key, exposed)` 在根元素出现或被替换时调用，移除时 `root` 为 `null`。`exposed` 是组件根用 `expose()` 暴露的方法，两种模式都有；没调用过 `expose()` 时是 `undefined`。`key` 只用来区分多个根，不要依赖具体的值。vdom 下 `root` 可能是组件实例，用 `getDOM` 或 `createElementRef` 取元素；vapor 下一定是元素。根是 `out-in` 模式的 `<Transition>` 时，vdom 不会通知换上来的新元素（TSX 版也一样）。
- 它在 vdom 下多一层组件。Portal 直接用它时，更新耗时翻倍（19 → 39 ms）。实例多、又不要求插槽就是组件根节点时，vdom 改用同一文件里的 `useSlotRoots`，写法参考 `packages/portal/src/Portal.vue`。
- 两种模式的实现分别在 `SlotRoot.ts` 和 `SlotRoot.vapor.ts`，改一个时要同时看另一个。

### 8. 给插槽子元素加属性：`SlotTarget`

替代 `cloneVNode(child, props)`。`childProps` 用 `computed`，标识变了才会重新应用：

```vue
<SlotTarget :bind="childProps" :on-root="setTarget">
  <slot />
</SlotTarget>
```

- `class`、`style`、事件与子元素自己的合并，其他属性以传入的为准。
- vapor 下撤掉一个属性后，不会恢复子元素自己写的同名属性。要合并 `aria-describedby` 这类属性时，只在有内容要追加时才绑定合并后的值，用完就撤掉绑定，再把原值写回同一个元素，写法见 [useDescribedTarget.ts](../packages/tooltip/src/hooks/useDescribedTarget.ts)。一直绑着合并后的值，会让后来替换上来的元素也带上它。
- 可以嵌套：外层加的属性会合并到里面，同名时以外层为准。前提是中间的组件按第 11 条自己绑定 attrs。用 `useSlotTarget` 时要自己把 `attrs` 合并进 `bind`。
- 只能有一个子元素或组件。有多个时，vdom 只渲染第一个，vapor 全部渲染但都不加属性。只有文字时原样渲染。
- 外层的 `<Transition>` 能正常作用到子元素上。
- 子元素是我们自己写的，就用插槽参数让它自己绑定，vapor 下更新快一倍多。
- 实例多时，vdom 改用同一文件里的 `useSlotTarget`，少一层组件。写法参考 `perf/bench/cases/slot-target.item.vue`，数据见 `perf/results/slot-target.md`。

### 9. 渲染函数：参数和默认节点

```vue
<script setup lang="ts">
const renderNode = useRenderNode()
const originNode = () => createNode(Item, () => ({ label: props.label }))
</script>

<template>
  <component :is="renderNode(itemRender, item, { get originNode() { return originNode() } })" />
</template>
```

- 参数变化时，vapor 会重新创建函数返回的内容，里面组件的状态会丢；vdom 会保留。
- `createNode` 的 props 写成函数，vapor 才能只更新变化的部分。
- **默认节点必须写成 getter**，在函数运行时才创建。提前创建的节点不属于这次运行：函数重新运行后，vapor 里它已经被卸载，却还显示在页面上；没用到的也不会释放。每读一次 getter 就创建一个，函数里先解构出来再用。
- vapor 下默认节点可以单独返回，也可以和 vnode 并排放在数组里，但不能当 vnode 的子节点（`h('div', [originNode])` 会显示 `[object Object]`）。

### 10. 受控状态：`useControlled`

`const [value, setValue] = useControlled(() => props.value, props.defaultValue)`，只有一个 `shallowRef` 和一个 `computed`。需要 `postState` 时才用 `useMergedState`。

### 11. 两种模式行为不同的地方

- **根节点要自己绑定 attrs**：设 `inheritAttrs: false`，再写 `v-bind`。靠自动透传时，vapor 移除一个透传属性后，不会恢复组件自己写的同名属性；vdom 下外层把属性全部撤掉时，根组件不会更新，旧属性会留下。例如 Circle 传入 `role` 再去掉，`role="presentation"` 就没了。
- **根节点旁边不要写注释**。开发构建会保留注释，组件就变成了多根节点。
- **属性与 `v-bind` 的先后决定谁生效**。`vue/attributes-order` 的自动修复会改变这个顺序，已在 ESLint 配置里关掉。
- **vapor 不会把外层组件的 scope id 传给插槽内容**。根节点是 `<slot />` 的组件（如 ResizeObserver），外层隔一层组件写的 `scoped` 样式选不中里面的元素，vdom 版可以。
- **vapor 的生产构建里，模板在 `setup` 里面执行**，子组件在父组件的 `setup` 返回前就创建了，测试里不是这样。不要靠“`setup` 前赋值、返回后还原”的模块变量给子组件传值。
- **`<Transition>` 里用 `v-show` 时，自己写上 `persisted: true`**。vdom 的生产编译在 `v-bind` 传参时不会补这个标记，开发编译会补。漏了的话，测试正常，发布产物却会把进入钩子执行两次。例外：同一个子元素还会被 `v-if` 移除时（如 `destroyOnHidden`），一直为 `true` 会让离场动画消失，要按情况给值，见 collapse 的 `hooks/isPersisted.ts`。
- **根部是 `<ResizeObserver>` 或其他插槽出口的组件，vapor 下 `v-show` 不生效**。改成自己渲染根元素，再用 `useResizeObserver` 监听它。
- **vapor 会保留内容相同的旧对象**。父组件换了一个新对象，但每个字段都相同时，子组件拿到的仍是旧对象。所以不要把 prop 或插槽参数里的对象和列表里的对象比较引用，改用 key 或 index；也不要靠“换一个内容相同的新对象”来强制刷新。
- **`<Transition>` 里的 `v-show`、`v-if` 用 `useAfterMotion(() => props.open)` 的值**。Vapor 先更新插槽内容，再更新 `<Transition>` 自己的 props。动效和显示状态在同一次更新里变化时，直接写 `v-show="open"` 会用到上一次的动效。`v-if` 里装着使用者的内容时，只能推迟出现，不能推迟移除，否则关闭时会用已经清空的数据再渲染一次（见 dialog 的 `Content/index.vue`）。
- **用户的渲染函数只能写在 `<component :is="renderNode(fn)">` 里**，不要在 `v-if` 等模板表达式里调用。用户用 JSX 写并克隆组件时，更新会报 `Cannot read properties of null (reading 'emitsOptions')`。`h()` 写的用例测不出来。
- **可选的事件 prop 写成 `onXxx?.($event)`**，vapor 下没传时直接绑定会报错。手动调用监听时要兼容数组，Vue 合并多个监听后传进来的就是数组。
- **vdom 的 SSR 输出里，prop 传入的文字两边会有 `<!--[-->` 注释**。`useRenderNode` 用 Fragment 渲染文字，避开 Vue 从组件换成文字再换回来时的报错。不影响激活，下游的 SSR 快照会变。
- **`dist/vapor` 不能做服务端渲染**，里面是 DOM 模板。服务端要用 vdom 产物。

## 四、每个组件的检查流程

1. **先定行为**：现有用例在 vdom 和 vapor 两种模式下都通过，再开始优化。
2. **搜索可疑写法**：

   ```bash
   grep -rnE "\.\.\.(props|attrs)\b|= (toRaw\()?props\)?$|useMergedState[<(]" packages/<name>/src
   ```

3. **测基线**：在 `perf/bench/cases/` 加 `<name>.vue`，每行渲染一个组件，并用上 `rows` 里的值。最好再加 `<name>.floor.vue`，只保留最少的绑定，作为下限。可以参考 `checkbox` 的几个文件。

   ```bash
   pnpm bench <name> --against <迁移前的 commit>
   ```

   脚本需要本机装有 Google Chrome。包声明了 `./vapor` 入口才会测 vapor。`--count` 调整行数，`--rounds` 调整轮数。
4. **采样后再改**：用 Chrome 打开脚本最后打印的目录里对应的页面，在 Performance 面板录制，同时在控制台运行 `bench.run()`，看耗时集中在哪个函数。每次只改一处，改完重测，没有效果的改动撤掉。
5. **核对行为没变**：重点是挂载后增删属性、受控与非受控切换、显式传 `undefined`、SSR 输出。为改动补用例，并故意改坏一次，确认用例会失败。
6. **记录结果**：把数字写进 `perf/results/<name>.md`。发现新规律就补到本文。

仓库里还有哪些包用 `useMergedState`，用上面的命令查。展开 `props` / `attrs` 的写法更普遍，涉及 80 多个文件。

`perf/` 里的测试会统计每个实例的 `computed` / `watch` 数量，增加就会失败。它只跑 vdom，也不测耗时，适合用来防止回退（`pnpm vitest run --project perf`）。实例多的组件（表格单元格、菜单项、树节点等）建议加一个场景。

## 五、测量时容易出错的地方

`pnpm bench` 已经处理了生产构建、预热、交替运行和旧产物的问题。自己写用例或脚本时仍要注意：

- **用生产构建**。playground 是开发构建，只能看行为，不能看性能。
- **父组件按常见写法传值**。`v-bind="{ checked }"` 和 `:checked="checked"` 的结果差很多：vdom 更新分别是 195 ms 和 143 ms。
- **区分首次和预热后的挂载**。首次包含 JIT 预热，vapor 从 37 ms 降到 20 ms 只是因为预热。
- **各版本交替运行，取中位数**，不要跑完一个再跑下一个。
- **差距在 10% 以内的，多跑几次再下结论**。同一个版本两次运行之间就有几个百分点的波动。
- **耗时很短的操作要分批计时**。一次垃圾回收就能让“只更新一个”从 0.7 ms 变成 3 ms。
- **确认跑的是新产物**。构建失败时可能静默用了旧文件，Checkbox 就因此得到过错误结论。
- **功能补齐后再比较**。Checkbox 的草稿版 vapor 更新只要 86 ms，但它缺功能，数字没有意义。
- **“更新全部”和“只更新一个”分开看**，而且传真实的数组数据。如果每一行的表达式都依赖同一个响应式变量，改一个也会让所有行重算，看不出 vapor 的优势。

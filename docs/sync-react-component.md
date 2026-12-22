# 同步 react-component 的注意事项

> 同步流程（读取游标、列出待同步 PR、生成清单）见 `.agents/skills/cross-repo-pr-sync`。
> 本文只写移植代码时的注意点，重点是**已改成 SFC 的包**。

## 一、`next` 与 `feat/sfc` 并行期间

上游修复会继续进 `next`，那里的包还是 TSX。合并到 `feat/sfc` 时，git 不会把改动带进 SFC。用 Checkbox 模拟过，结果是：

```
CONFLICT (modify/delete): packages/checkbox/src/index.tsx deleted in HEAD and modified in next.
```

- **不能直接删掉 `index.tsx` 了事**，那样修复会丢失，而且没有任何提示。先看 `next` 改了什么，手动移植到 `.vue`，再删除旧文件。
- 合并前先列出受影响的提交（合并后共同祖先会变，就查不到了）：

  ```bash
  git log --oneline HEAD..origin/next -- packages/checkbox/src
  ```

- 新增的测试一般能自动合并。**先合并测试并确认它失败，再移植实现**，这样能发现漏掉的修复。
- `.sync-upstream.json` 的游标只在 `next` 上推进。它表示“`next` 已同步”，不代表 SFC 版也有这个修复。
- 尽早、多次合并 `next`，不要攒到最后。

## 二、文件对应关系

| 上游 | TSX 包 | SFC 包（以 checkbox 为例） |
| --- | --- | --- |
| `src/index.tsx` 的渲染与逻辑 | `src/index.tsx` | `src/Checkbox.vue` |
| 类型 | `src/index.tsx` | `src/interface.ts` |
| 模块级状态、Context 的 key | 同文件或 `.ts` | 必须放在 `.ts`（两种产物共用一份） |
| `tests/*.test.tsx` | `tests/` | `tests/`，两种模式各跑一遍 |

拆文件时尽量保留上游的函数名和顺序，方便以后对照 diff。

## 三、每个上游 PR 先判断

1. **只和 React 有关**（`forwardRef`、`memo`、StrictMode、合成事件）：通常跳过，但要看清 PR 是否顺带改了行为。
2. **这边是否已经修过**：先用上游的测试跑一遍，不要直接照搬实现。
3. **性能改动**：`useMemo` / `useCallback` / `memo` 不要逐个翻译，它们解决的是 React 的重渲染。按 [sfc-performance.md](./sfc-performance.md) 判断是否需要。
4. **依赖升级**：改动在 `@rc-component/util`、`trigger` 等底层包时，先同步底层包，发布时也先发底层包。

## 四、React 与 Vue 的行为差异

| 上游写法 | 移植时注意 | 出过的问题 |
| --- | --- | --- |
| `{...rest}` 透传 | 未声明的属性走 `attrs`，会自动透传。**上游新增的 prop 如果在这边声明成 prop，SFC 里还要加进 `forwardedProps`** | #109 |
| 布尔 prop 未传 | Vue 会转成 `false`。需要区分“没传”时，默认值写 `undefined`。`withDefaults` 里只给布尔 prop 写，其他的不用 | #185 |
| 受控 `checked` / `value` | 父组件不接受更新时，React 会还原原生输入框，Vue 不会，要手动还原 | #125 |
| `a && b`、`x \|\| y` | 判断条件逐字保留，不要顺手加或去掉真值判断；`0` 和 `''` 可能是有效内容 | #156、#135、#136 |
| 模板里的 `v-if="icon"` | 同上，`0` 会被当成没有内容 | #135 |
| 后面的事件覆盖前面的 | Vue 的 JSX 和 `v-bind` 会**合并**监听器，两个都会执行 | #183 |
| 不可变数据，按引用比较 | Vue 用户会原地修改数组或对象，只比较引用会漏更新 | #163、#165 |
| `useEffect` / `useLayoutEffect` | 按执行时机选 `watch` 的 `flush` 或 `onMounted`，清理逻辑也要移植 | |
| ref 回调里读元素 | 使用 `createElementRef`，见 [function-ref-element-resolve.md](./function-ref-element-resolve.md) | #623（antdv-next） |
| `cloneElement` 改子元素 | vapor 没有 vnode。只为拿到子元素的 DOM 时，用 `@v-c/util` 的 `SlotRoot`（见 [sfc-performance.md](./sfc-performance.md) 第三节第 7 条）；要改子元素的 props 时，仍需先定方案 | |
| `useId` 等较新的 API | 确认 peer 范围内最低的 Vue 版本有导出 | progress 1.1.4 |

## 五、SFC 包额外检查

- [ ] 不使用 `h`、`cloneVNode`，不引用 `@v-c/util` 的 `Portal` 等 vdom 组件（部分情况构建会报错，但不要只靠它）
- [ ] 新依赖的 `@v-c/*` 组件包已有 `./vapor` 入口
- [ ] 模板没有写 `vapor` 标记
- [ ] 上游新增的 props 已加进 `interface.ts`，需要透传的已加进 `forwardedProps`
- [ ] 新增用例在 `@v-c/<name>` 和 `vapor/<name>` 两个测试项目里都通过
- [ ] 没有引入展开 `props`、额外 watcher 等写法，见 [sfc-performance.md](./sfc-performance.md)
- [ ] `vite build` 和 `vite build --mode vapor` 都通过
- [ ] 提交信息写上游 PR，例如 `fix(checkbox): … (react-component/checkbox#123)`

## 六、迁移前核对上游差异

把包改成 SFC 时，顺便和上游当前版本比较一遍。Checkbox 目前与上游的差异：

- 上游 `focus(options)` 接受 `FocusOptions`，这边忽略参数。
- 上游 `onChange` 的 `target.type` 有默认值 `'checkbox'`，这边没传就是 `undefined`。

Progress 目前与上游的差异：

- 上游每次渲染后都会更新 `transitionDuration`，100 ms 内连续更新时关掉动画。这边只在挂载时设置一次。

以上几处在 TSX 版里就存在，迁移时没有改动。

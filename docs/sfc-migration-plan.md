# SFC 迁移开发清单（vdom + vapor）

> 目标：每个包只写一份 SFC，同时产出 `@v-c/x`（vdom）和 `@v-c/x/vapor`。
> 写法与性能要求见 [sfc-performance.md](./sfc-performance.md)，接入步骤见 [CLAUDE.md](../CLAUDE.md)，同步上游见 [sync-react-component.md](./sync-react-component.md)，迁移中遇到的问题见 [sfc-dev-notes.md](./sfc-dev-notes.md)，每个包的变化见 [sfc-changes.md](./sfc-changes.md)。
> 依赖关系由脚本统计。难点来自逐包阅读源码；标“已复现”的跑过代码，其余只读过源码。

## 一、总览

共 43 个包：

| 状态 | 数量 | 包 |
| --- | ---: | --- |
| 已迁移 | 39 | 其余全部 |
| 不需要整包迁移 | 4 | util（要补公共能力）、async-validator、fast-color、mini-decimal |
| 待迁移 | 0 | — |

没有循环依赖。顺序如下，**后一批里的包只等自己的依赖，不用等前一批全部完成**：

```mermaid
flowchart LR
  P0[阶段 0：公共部分] --> trigger & virtual-list & overflow & input
  P0 --> leaf[14 个独立包]
  trigger --> tooltip & dropdown & tour & select & menu & picker
  overflow --> select & menu & picker
  virtual-list --> select & tree & table & listy
  input --> textarea
  select --> tree-select & cascader
  tree --> tree-select
  menu --> tabs & mentions
  dropdown --> tabs
  textarea --> mentions
```

**关键路径**：阶段 0 → trigger → select → tree-select。几乎一样长的是 trigger → menu → tabs / mentions。virtual-list → tree 要与 trigger 同时开始，否则会拖住 tree-select。

难度：S 很小；M 与 progress 相当；L 有多个组件和一处硬骨头；XL 必须拆成多次提交。

## 二、阶段 0：公共部分（串行，一个人负责）

多数包的难点是同几类问题。先在这里解决一次，否则每个包都会各写一套。

### 0a. 基线

- [x] 提交 resize-observer、portal 和 `SlotRoot`
- [x] 合并 `origin/next`，合并后全量测试通过
- [x] 确认第五节的决定

### 0b. 构建与测试工具

- [x] 包内的 `x.vapor.ts` 生效，不再只限于 `util`
- [x] 共享 `.ts` 里有 vdom 代码时构建直接失败，会指出文件和 API。引用了其他组件包的 `.ts`（如 cascader 的 hook）改为每种产物各一份，里面不能定义 `Symbol`
- [x] 测试别名和 tsconfig `paths` 用通配规则覆盖所有包，精确匹配。新增包不用再登记
- [x] `vitest.vapor.ts` 补上 `tsx-resolve-types`；`mountVapor` 支持传插槽
- [x] `pnpm typecheck` 能检查 `.vue`，存量报错已清零。没有新增依赖，见 `scripts/typecheck.mjs`。rate 自己关掉了严格空检查，单独检查，迁移时再打开
- [x] PR 上的 CI：测试、类型、lint、两种构建。lint 的存量错误冻结在 `eslint-suppressions.json`，只拦新增的
- [x] 性能基线和结果按场景拆成单独文件：`perf/reactive-baseline/`、`perf/results/`

### 0c. `util` 公共能力

写法和限制见 [`sfc-performance.md`](sfc-performance.md) 第三节。

| | 能力 | 用途 | 主要使用者 |
| --- | --- | --- | --- |
| [x] | `useRenderNode(node, ...args)` | 渲染 prop 传入的内容或渲染函数。修复了 vapor 下旧组件不卸载、vdom 下“组件 → 文字 → 组件”报错、改写用户数组三个问题 | 几乎所有包 |
| [x] | `SlotRoot` | 拿插槽根元素，以及组件根暴露的方法（第三个参数）。不再误报传送出去的内容 | trigger、dropdown、tour |
| [x] | `SlotTarget` | 给插槽子元素加事件、class、aria，替代 `cloneVNode` | trigger、tooltip、dropdown、input、select、pagination |
| [x] | `createNode` | 给渲染函数传“默认节点”，如 `itemRender(node)` | steps、segmented、picker、dialog、image 等 |
| [x] | `useSlotData.vapor.ts` | vapor 下返回空数据，开发环境警告，不再抛错 | select、tree、tree-select、mentions |
| [x] | `useSlotSource`、`useControlled` | 判断父组件是否换了插槽；`useMergedState` 的轻量版 | virtual-list、collapse；用 `useMergedState` 的包 |
| [x] | 动画的真实浏览器用例 | `Transition` / `TransitionGroup` 配合 `getTransitionProps`，两种模式的类名、时机、位移一致，不需要另写封装 | dialog、drawer、notification、collapse、menu |

## 三、各批次

“用例”是现有测试里 `it` / `test` 的数量，很少的要先补用例再迁移。

### 第一批 A：会挡住别人的（优先，可并行）

| 包 | 难度 | 行数 | 用例 | 难点 |
| --- | --- | ---: | ---: | --- |
| [x] trigger | XL | 3872 | 41 | 克隆子元素加事件和 ref；弹层内容改为插槽；嵌套触发器；7 个包直接依赖它 |
| [x] virtual-list | L | 3759 | 48 | 行内容不能多余重渲染，用带 key 的行组件加稳定的行数据，`v-memo` 不适合滚动窗口 |
| [x] overflow | M | 741 | 2 | 6 个渲染函数；先和 menu 的横向溢出需求对齐，再定 API；用例太少 |
| [x] input | L | 1027 | 28 | `BaseInput` 给子元素加 props，这个约定 textarea、mentions 都要用 |

### 第一批 B：没有人等它们（可并行，用来填空档）

| 包 | 难度 | 行数 | 用例 | 需要阶段 0 的 | 难点 |
| --- | --- | ---: | ---: | --- | --- |
| [x] mutate-observer | S | 123 | 1 | **无，现在就能做** | 换成 `SlotRoot` 即可 |
| [x] upload | M | 857 | 65 | **无，现在就能做** | 先修事件名的 bug（第六节） |
| [x] input-number | M | 1080 | 31 | **无，现在就能做** | 前后缀的插槽与 prop 二选一；实际不依赖 input |
| [x] rate | M | 431 | 2 | 1、4 | 同一个字符渲染两次；用例太少 |
| [x] segmented | M | 591 | 6 | 1、4、7 | 滑块动画，适合第一个验证动画 |
| [x] steps | M | 640 | 25 | 1、4 | 三层嵌套的渲染函数；保留 `dist/UnstableContext` 路径 |
| [x] color-picker | M | 1539 | 30 | 1、4 | 组件多但都小 |
| [x] slider | L | 2480 | 28 | 1、3、4 | `handleRender` 的使用者会克隆默认节点 |
| [x] pagination | L | 2939 | 17 | 1、3、4 | 检查用户渲染了什么元素，再决定无障碍属性放哪 |
| [x] dialog | L | 824 | 20 | 1、4、7 | `modalRender` 包裹默认内容 |
| [x] drawer | M | 896 | 9 | 1、4、7 | 渲染时写状态，要改成 `computed` |
| [x] image | XL | 2467 | 53 | 1、4、7 | 三个渲染函数和一组预制按钮 |
| [x] notification | L | 1543 | 23 | 1、4、7 | `useNotification` 返回 vnode；列表动画 |
| [x] collapse | L | 755 | 63 | 1、4、6、7 | 子元素写法要读 vnode，vapor 先只支持 `items` |

dialog、drawer 的测试用到了 trigger，不要和 trigger 的改造放在同一次合并里。

### 第二批（依赖就绪即可开始，相互不依赖）

| 包 | 难度 | 行数 | 用例 | 等谁 | 难点 |
| --- | --- | ---: | ---: | --- | --- |
| [x] select | XL | 4750 | 73 | trigger、virtual-list、overflow | 自定义输入框；`Option` 子元素；大量渲染函数 |
| [x] menu | XL | 3273 | 55 | trigger、overflow | 横向溢出加子元素写法是全仓库最难的一处，先做 `items` |
| [x] tree | XL | 3731 | 52 | virtual-list | `TreeNode` 子元素；靠强制重渲染刷新的回调 |
| [x] tooltip | M | 332 | 12 | trigger | 合并子元素自己的 `aria-describedby` |
| [x] dropdown | L | 498 | 19 | trigger | 需要菜单实例的 `focus()`；测试用到 menu |
| [x] tour | L | 1161 | 5 | trigger | 用组件当触发目标；用例太少 |
| [x] textarea | M | 868 | 19 | input | 跟随 `BaseInput` 的约定 |
| [x] listy | M | 1180 | 12 | virtual-list | 吸顶分组头 |
| [x] table | XL | 6704 | 161 | virtual-list | 单元格内容、列子元素、汇总行位置 |
| [x] picker | XL | 13989 | 149 | trigger、overflow | 量最大，多数是机械改写；props 类型编译器解析不了 |

人手不够时先做 select、menu、tree，因为第三批在等它们。

### 第三批

| 包 | 难度 | 行数 | 用例 | 等谁 | 难点 |
| --- | --- | ---: | ---: | --- | --- |
| [x] tree-select | L | 1927 | 33 | select、tree | 透传 BaseSelect 的全部 props |
| [x] cascader | L | 2413 | 16 | select | 只用到 tree 的纯函数，从 `@v-c/tree/dist/utils/` 的 `dataUtil.js`、`conductUtil.js`、`keyUtil.js` 引入。`treeUtil.js` 里有读 vnode 的代码，vapor 构建会拒绝 |
| [x] tabs | L | 2352 | 33 | menu、dropdown | 已经是 `.vue`，但内容多用 `h()` 写成，仍要完整迁移 |
| [x] mentions | L | 1248 | 5 | menu、textarea、trigger | 依赖最多；用例太少 |

### 最后做

- [x] **slick**（XL，2968 行，12 个用例）：无限循环要把同一张幻灯片渲染多份，vapor 用新增的 `items` 加作用域插槽。没有其他包依赖它
- [ ] **vapor 的子元素写法**：`Option`、`TreeNode`、`Column`、`Panel` 等，用一个公共的注册方案统一做；然后是 menu 横向溢出加子元素
- [ ] 废弃 `util` 里的 `RenderComponent`、`PortalWrapper`、`Portal`
- [x] 用打包产物跑完整的 antdv-next 测试、类型和 UMD 构建，结果见 [sfc-changes.md](./sfc-changes.md#发布和升级)
- [ ] 发预发布版：先 `util`，再按依赖顺序

### 可以提前做的准备（只产出 vdom，不用等依赖）

- tabs：把 `h()` 改成模板，去掉 `RenderComponent`
- 所有“用例太少”的包先补用例

## 四、XL 包怎么拆

| 包 | 提交顺序 |
| --- | --- |
| trigger | 补用例 → context 改成纯 hook → Popup / Arrow / Mask → Trigger → UniqueProvider → vapor 入口与基准 |
| select | 叶子组件 → SelectInput → SelectTrigger / BaseSelect → OptionList → Select 与 vapor 入口 |
| menu | context 与叶子组件 → MenuItem → SubMenu → `items` 模式与 vapor 入口 → 子元素写法（最后做） |
| tree | 先在 TSX 里去掉渲染时写状态 → 叶子组件 → NodeList / Tree 与 vapor 入口 |
| table | 准备与用例 → 叶子组件 → Cell → 行与表头 → Table → VirtualTable 与 vapor 入口 |
| picker | props 声明与用例 → 面板 → 选择框 → 弹层与 SinglePicker / RangePicker → vapor 入口 |
| image | 按钮类 → Preview → Image → PreviewGroup → vapor 入口 |
| slick | 状态抽成 `.ts` → 箭头与圆点 → 轨道（vdom）→ vapor 入口 |

## 五、需要决定的事

| # | 问题 | 建议 | 影响 |
| --- | --- | --- | --- |
| 1 | vapor 下怎么给触发元素加事件和属性 | 默认用 `SlotTarget`，保持现有用法；select、menu 等内部自己写的子元素改用插槽参数，跳过这层开销 | trigger 及全部下游 |
| 2 | vapor 首版是否支持 `<Option>`、`<Column>` 等子元素写法 | 首版只支持 `options` / `items` / `columns` / `treeData`，子元素写法放到最后统一做 | select、tree、table、menu、collapse 等 |
| 3 | 渲染函数在 vapor 下怎么用 | 推荐插槽，函数形式保留；vdom 签名不变 | 约一半的包 |
| 4 | picker、select、image 等的 props 类型编译器解析不了 | 改写类型让它能解析，并用测试比对前后的 prop 列表 | picker、select、tree-select、cascader、image |
| 5 | 直接修改非响应式数据是否要更新 | vapor 要求响应式数据或新数组；vdom 保持现状 | table、cascader、tabs、tree |
| 6 | 同一份内容要显示多处时传了 DOM 节点 | 要求改传函数或组件，开发环境警告 | rate、menu、select、tree |
| 7 | slick 的 vapor 版 | 已定：用 `items` 加作用域插槽，子元素写法只有 vdom 支持 | slick |
| 8 | `BaseInput` 在 vapor 下改用插槽参数 | 接受，input 开工前定 | input、textarea、mentions |

以上建议已采纳。决定 1 的数据见 [`perf/results/slot-target.md`](../perf/results/slot-target.md)：vapor 下 `SlotTarget` 每个实例挂载多约 7 µs，可以接受。完整的 Trigger 迁移后再确认一次。

只在根元素上加监听虽然更快，但子元素更新自己的 class 时会冲掉我们加的 class，焦点事件也收不到，所以不能单独用。

## 六、迁移前先单独修的 bug

在 `next` 上用 TSX 修，并补用例，不要混进迁移里。

- [x] slider：可编辑的多滑块按 Delete，删掉的是第一个，而不是当前聚焦的（已复现）
- [x] upload：根元素的 `mouseenter` 和回车键不触发，事件名大小写不对（已复现）。修好后按回车会打开文件选择框，属于行为变化
- [x] picker：`useRootProps` 有同样的事件名写法（已确认，`onMouseenter`、`onMouseleave` 等不触发）
- [x] drawer：关闭后焦点回不到触发元素，读了已经解包的 ref（已在 Chrome 里确认）
- [x] virtual-list：非虚拟滚动时内容高度可能一直是 0（读源码判断）

## 七、并行时的规则

1. 一个包一个 worktree、一个分支，只改 `packages/<name>/` 和自己的基准用例。
2. `util`、`scripts/`、公共文档、lockfile 只由一个人改。
3. 基准一个一个跑，同时跑会互相影响。
4. 一个包迁移期间，`next` 上不要改它。每批结束后合并一次 `next`。
5. 每批结束后跑全量测试，再用打包产物跑 antdv-next 的相关测试。

每个包完成的标准：

- [ ] 迁移前先补齐缺的用例，在旧源码上通过
- [ ] 同一套用例在两种模式下通过，并有纯 vapor 应用的用例
- [ ] 两种构建都通过，导出、实例方法、组件名和深路径不变
- [ ] 核对 `getCurrentInstance()` 的用法：vapor 下它返回 `null`
- [ ] 布尔 prop 写明默认值 `undefined`，不展开 `props`
- [ ] 模板里的 `:is` 不传与组件同名的标签字符串，否则会渲染成自己
- [ ] 故意改坏一次，确认用例会失败
- [ ] 跑过基准并记录，playground 两种模式都能看

## 八、演示

- [x] 演示全部改成 SFC，没有 TSX 和 `h()`，每个包合并成一个演示页，同一份在 vdom 和 vapor 下运行
- [x] 每个演示都在 Chrome 里用两种模式打开过，没有空白或报错。table 的 `jsx`、tree-select 的 `TreeNode children` 和 slick 的 `ChildElements` 在 vapor 下显示等价写法
- [x] slick 的 31 个演示在两种模式下做过同样的操作（点击、拖动、键盘、改窗口宽度），逐步比较 DOM 和位置，结果一致

## 九、还没有验证的

- 同一个应用里同时用 vdom 的 antdv-next 和 vapor 的 `@v-c/*`
- Chrome 以外的浏览器，以及触屏操作

已经验证的：Trigger 在 vapor 下的对齐、嵌套悬停和点击外部关闭，以及 collapse、menu 的展开收起动画，都在真实浏览器里两种模式各操作一遍并比较过；rate 已有共用节点的开发环境警告；menu 横向溢出在 vapor 下只支持 `items`，见 [sfc-changes.md](./sfc-changes.md)。

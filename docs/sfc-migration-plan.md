# SFC 迁移开发清单（vdom + vapor）

> 目标：每个包只写一份 SFC，同时产出 `@v-c/x`（vdom）和 `@v-c/x/vapor`。
> 写法与性能要求见 [sfc-performance.md](./sfc-performance.md)，接入步骤见 [CLAUDE.md](../CLAUDE.md)，同步上游见 [sync-react-component.md](./sync-react-component.md)。
> 依赖关系由脚本统计。难点来自逐包阅读源码；标“已复现”的跑过代码，其余只读过源码。

## 一、总览

共 43 个包：

| 状态 | 数量 | 包 |
| --- | ---: | --- |
| 已迁移 | 6 | checkbox、switch、progress、qrcode、resize-observer、portal |
| 不需要整包迁移 | 4 | util（要补公共能力）、async-validator、fast-color、mini-decimal |
| 待迁移 | 33 | 见第三节 |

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

- [ ] 提交 resize-observer、portal 和 `SlotRoot`。不提交的话，新开的 worktree 里没有这些代码
- [ ] 合并 `origin/next`（6 个提交，涉及 slider、table、tree-select、trigger）。目前没有重叠文件，等这些包改成 SFC 后再合并就要手工移植
- [ ] 确认第五节的决定，至少前 4 条

### 0b. 构建与测试工具

- [ ] **包内的 `x.vapor.ts` 不生效**（已复现）：现在只有 `util` 里的有效，其他包的 vapor 产物会指向 vdom 版的 `x.js`
- [ ] **共享 `.ts` 里的 vdom 代码会混进 vapor 产物，而且不报错**：例如 `defineComponent`、`h()`。已知位置：`trigger`、`slider`、`menu`、`mentions` 的 context 文件，以及 `cascader` 引用 `@v-c/tree` 的 3 个 hook。要让构建直接失败
- [ ] 测试别名和 tsconfig `paths` 改为按包目录自动生成、精确匹配。现在是前缀匹配，`@v-c/input-number` 会落到 `input`；`paths` 也不全，SFC 的 props 类型来自其他包时会编译失败
- [ ] `vitest.vapor.ts` 补上 `tsx-resolve-types`，否则 TSX 写的 trigger、menu 在 vapor 测试里拿不到 props；`mountVapor` 支持传插槽
- [ ] 类型检查换成能识别 `.vue` 的工具（如 `vue-tsc`，需新增开发依赖），清掉存量报错后作为门槛
- [ ] PR 上加 CI：测试、类型、lint、两种构建。现在只有发布相关的流程
- [ ] 拆开每个包都要改的公共文件：`perf/reactive-baseline.json`、文档里的性能表，避免并行分支冲突

### 0c. `util` 公共能力（按顺序）

| # | 能力 | 说明 | 主要使用者 |
| --- | --- | --- | --- |
| 1 | `useRenderNode` 支持参数，并修复泄漏 | **现有缺陷（已复现）**：vapor 下函数返回的内容里有组件时，每次重新渲染都不卸载旧组件。switch 已经在用 | 几乎所有包 |
| 2 | `SlotRoot` 跳过传送出去的内容 | **现有缺陷（已复现）**：插槽里有 Teleport 时，会把弹层误报为根元素。另外要能拿到组件根暴露的方法 | trigger、dropdown、tour |
| 3 | `SlotTarget`：给插槽子元素加事件、class、aria | 替代 `cloneVNode`。原型在两种模式下结果一致，但 vapor 开销偏高，见第五节决定 1 | trigger、tooltip、dropdown、input、select、pagination |
| 4 | `createNode`：给渲染函数传“默认节点” | 如 `itemRender(node)`、`cellRender(current, { originNode })` | steps、segmented、picker、dialog、image 等 |
| 5 | `useSlotData.vapor.ts` | 现在在 vapor 下会直接抛错。先返回空数据并在开发环境警告 | select、tree、tree-select、mentions |
| 6 | `useSlotSource`、`useControlled` | 前者判断父组件是否换了插槽，从 virtual-list 提取；后者是 `useMergedState` 的轻量版 | virtual-list、collapse；9 个用 `useMergedState` 的包 |
| 7 | 动画的真实浏览器用例 | `Transition` / `TransitionGroup` 的原型在两种模式下一致，不需要另写封装，但 jsdom 证明不了 CSS 时序 | dialog、drawer、notification、collapse、menu |

完成标准：每项都有双模式测试和纯 vapor 用例，`SlotTarget` 有完整 Trigger 场景的基准数据。

## 三、各批次

“用例”是现有测试里 `it` / `test` 的数量，很少的要先补用例再迁移。

### 第一批 A：会挡住别人的（优先，可并行）

| 包 | 难度 | 行数 | 用例 | 难点 |
| --- | --- | ---: | ---: | --- |
| [ ] trigger | XL | 3872 | 41 | 克隆子元素加事件和 ref；弹层内容改为插槽；嵌套触发器；7 个包直接依赖它 |
| [ ] virtual-list | L | 3759 | 48 | 行内容不能多余重渲染，vdom 下要用 `v-memo` |
| [ ] overflow | M | 741 | 2 | 6 个渲染函数；先和 menu 的横向溢出需求对齐，再定 API；用例太少 |
| [ ] input | L | 1027 | 28 | `BaseInput` 给子元素加 props，这个约定 textarea、mentions 都要用 |

### 第一批 B：没有人等它们（可并行，用来填空档）

| 包 | 难度 | 行数 | 用例 | 需要阶段 0 的 | 难点 |
| --- | --- | ---: | ---: | --- | --- |
| [ ] mutate-observer | S | 123 | 1 | **无，现在就能做** | 换成 `SlotRoot` 即可 |
| [ ] upload | M | 857 | 65 | **无，现在就能做** | 先修事件名的 bug（第六节） |
| [ ] input-number | M | 1080 | 31 | **无，现在就能做** | 前后缀的插槽与 prop 二选一；实际不依赖 input |
| [ ] rate | M | 431 | 2 | 1、4 | 同一个字符渲染两次；用例太少 |
| [ ] segmented | M | 591 | 6 | 1、4、7 | 滑块动画，适合第一个验证动画 |
| [ ] steps | M | 640 | 25 | 1、4 | 三层嵌套的渲染函数；保留 `dist/UnstableContext` 路径 |
| [ ] color-picker | M | 1539 | 30 | 1、4 | 组件多但都小 |
| [ ] slider | L | 2480 | 28 | 1、3、4 | `handleRender` 的使用者会克隆默认节点 |
| [ ] pagination | L | 2939 | 17 | 1、3、4 | 检查用户渲染了什么元素，再决定无障碍属性放哪 |
| [ ] dialog | L | 824 | 20 | 1、4、7 | `modalRender` 包裹默认内容 |
| [ ] drawer | M | 896 | 9 | 1、4、7 | 渲染时写状态，要改成 `computed` |
| [ ] image | XL | 2467 | 53 | 1、4、7 | 三个渲染函数和一组预制按钮 |
| [ ] notification | L | 1543 | 23 | 1、4、7 | `useNotification` 返回 vnode；列表动画 |
| [ ] collapse | L | 755 | 63 | 1、4、6、7 | 子元素写法要读 vnode，vapor 先只支持 `items` |

dialog、drawer 的测试用到了 trigger，不要和 trigger 的改造放在同一次合并里。

### 第二批（依赖就绪即可开始，相互不依赖）

| 包 | 难度 | 行数 | 用例 | 等谁 | 难点 |
| --- | --- | ---: | ---: | --- | --- |
| [ ] select | XL | 4750 | 73 | trigger、virtual-list、overflow | 自定义输入框；`Option` 子元素；大量渲染函数 |
| [ ] menu | XL | 3273 | 55 | trigger、overflow | 横向溢出加子元素写法是全仓库最难的一处，先做 `items` |
| [ ] tree | XL | 3731 | 52 | virtual-list | `TreeNode` 子元素；靠强制重渲染刷新的回调 |
| [ ] tooltip | M | 332 | 12 | trigger | 合并子元素自己的 `aria-describedby` |
| [ ] dropdown | L | 498 | 19 | trigger | 需要菜单实例的 `focus()`；测试用到 menu |
| [ ] tour | L | 1161 | 5 | trigger | 用组件当触发目标；用例太少 |
| [ ] textarea | M | 868 | 19 | input | 跟随 `BaseInput` 的约定 |
| [ ] listy | M | 1180 | 12 | virtual-list | 吸顶分组头 |
| [ ] table | XL | 6704 | 161 | virtual-list | 单元格内容、列子元素、汇总行位置 |
| [ ] picker | XL | 13989 | 149 | trigger、overflow | 量最大，多数是机械改写；props 类型编译器解析不了 |

人手不够时先做 select、menu、tree，因为第三批在等它们。

### 第三批

| 包 | 难度 | 行数 | 用例 | 等谁 | 难点 |
| --- | --- | ---: | ---: | --- | --- |
| [ ] tree-select | L | 1927 | 33 | select、tree | 透传 BaseSelect 的全部 props |
| [ ] cascader | L | 2413 | 16 | select | 只用到 tree 的纯函数，改成深路径引入后不用等 tree |
| [ ] tabs | L | 2352 | 33 | menu、dropdown | 已经是 `.vue`，但内容多用 `h()` 写成，仍要完整迁移 |
| [ ] mentions | L | 1248 | 5 | menu、textarea、trigger | 依赖最多；用例太少 |

### 最后做

- [ ] **slick**（XL，2968 行，12 个用例）：无限循环要把同一张幻灯片渲染多份，vapor 需要新 API。没有其他包依赖它
- [ ] **vapor 的子元素写法**：`Option`、`TreeNode`、`Column`、`Panel` 等，用一个公共的注册方案统一做；然后是 menu 横向溢出加子元素
- [ ] 废弃 `util` 里的 `RenderComponent`、`PortalWrapper`、`Portal`
- [ ] 用打包产物跑完整的 antdv-next 测试、类型和构建
- [ ] 发预发布版：先 `util`，再按依赖顺序

### 可以提前做的准备（只产出 vdom，不用等依赖）

- select、menu、tree 的叶子组件；table 的叶子组件；picker 的面板（整个包最大的一块）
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
| 7 | slick 的 vapor 版 | 首轮不做，之后用 `items` 加作用域插槽 | slick |
| 8 | `BaseInput` 在 vapor 下改用插槽参数 | 接受，input 开工前定 | input、textarea、mentions |

决定 1 的依据（1000 个，生产构建，只测了包裹层，不是完整的 Trigger）：

| 做法 | 挂载 | 全部更新 20 次 |
| --- | ---: | ---: |
| `SlotTarget`，vapor | 约 25 ms | 约 240 ms |
| `SlotTarget`，vdom | 约 10 ms | 约 102 ms |
| 只在根元素上加监听，vapor | 约 6.5 ms | 约 25 ms |

只加监听虽然快，但子元素更新自己的 class 时会冲掉我们加的 class，焦点事件也收不到，所以不能单独用。

## 六、迁移前先单独修的 bug

在 `next` 上用 TSX 修，并补用例，不要混进迁移里。

- [ ] slider：可编辑的多滑块按 Delete，删掉的是第一个，而不是当前聚焦的（已复现）
- [ ] upload：根元素的 `mouseenter` 和回车键不触发，事件名大小写不对（已复现）。修好后按回车会打开文件选择框，属于行为变化
- [ ] picker：`useRootProps` 有同样的事件名写法（读源码判断）
- [ ] drawer：关闭后焦点可能回不到触发元素，读了已经解包的 ref（读源码判断）
- [ ] virtual-list：非虚拟滚动时内容高度可能一直是 0（读源码判断）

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
- [ ] 布尔 prop 写明默认值 `undefined`，不展开 `props`
- [ ] 模板里的 `:is` 不传与组件同名的标签字符串，否则会渲染成自己
- [ ] 故意改坏一次，确认用例会失败
- [ ] 跑过基准并记录，playground 两种模式都能看

## 八、还没有验证的

- 完整的 Trigger 在 vapor 下的对齐、嵌套悬停、点击外部关闭，以及它的整体性能
- 真实浏览器里的动画结束时机、`height: auto`、列表位移
- 从 `SlotRoot` 拿组件根暴露的方法（dropdown、tour、select 需要）
- `v-memo` 用在真实 virtual-list 上的滚动表现
- menu 横向溢出在 vapor 下的做法
- 同一个应用里同时用 vdom 的 antdv-next 和 vapor 的 `@v-c/*`

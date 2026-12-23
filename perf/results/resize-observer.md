# resize-observer

`pnpm bench resize-observer --against 4f6a739d`（1000 个，5 轮，取中位数，单位 ms）：

| 版本 | 首次挂载 | 预热后挂载 | 全部更新 20 次 | 只更新一个 20 次 |
| --- | ---: | ---: | ---: | ---: |
| TSX | 21.3 | 9.5 | 84.1 | 69.0 |
| SFC，vdom | 15.4 | 6.6 | 41.4 | 32.7 |
| SFC，vapor | 16.4 | 5.6 | 17.5 | 0.5 |

变快是因为去掉了每个子节点外面的 `SingleObserver`，也不再为每个实例建 watcher 监听目标元素。

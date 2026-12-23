<script setup lang="ts">
import Tree from '../src'
import './assets/index.less'

const treeData = [
  {
    key: '0-0',
    title: 'parent 1',
    children: [
      {
        key: '0-0-0',
        title: 'click title can trigger expand even selectable is false because expandAction is \'click\'',
        children: [{ key: '0-0-0-0', title: 'leaf-1' }],
      },
    ],
  },
]
</script>

<template>
  <div class="expandAction-demo">
    <h2>expandAction</h2>
    <p>expand on click, even selectable is false</p>
    <Tree
      prefix-cls="vc-tree"
      :default-expanded-keys="['0-0']"
      expand-action="click"
      :selectable="false"
      :tree-data="treeData"
    />
  </div>
</template>

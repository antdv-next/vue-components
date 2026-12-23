<script setup lang="ts">
import Basic from './basic.vue'
import BigData from './big-data.vue'
import Checkable from './checkable.vue'
import Controlled from './controlled.vue'
import CustomContents from './custom-contents.vue'
import CustomIcons from './custom-icons.vue'
import Debug from './debug.vue'
import Disable from './disable.vue'
import Dynamic from './dynamic.vue'
import FieldNames from './fieldNames.vue'
import Filter from './filter.vue'
import Form from './form.vue'
import LoadData from './load-data.vue'
import MultipleWithMaxCount from './mutiple-with-maxCount.vue'
import Search from './search.vue'
import Single from './single.vue'
import TreeNodeChildren from './tree-node-children.vue'
import TreeNodeData from './tree-node-data.vue'
import TreeNodeLabelProp from './treeNodeLabelProp.vue'
import Width from './width.vue'
</script>

<template>
  <Story title="TreeSelect">
    <Variant title="basic">
      <Basic />
    </Variant>
    <Variant title="controlled">
      <Controlled />
    </Variant>
    <Variant title="dynamic">
      <Dynamic />
    </Variant>
    <Variant title="filter">
      <Filter />
    </Variant>
    <Variant title="disable">
      <Disable />
    </Variant>
    <Variant title="custom-icons">
      <CustomIcons />
    </Variant>
    <Variant title="big-data">
      <BigData />
    </Variant>
    <Variant title="fieldNames">
      <FieldNames />
    </Variant>
    <Variant title="treeNodeLabelProp">
      <TreeNodeLabelProp />
    </Variant>
    <Variant title="TreeNode children" vdom-only="用 <TreeNode> 子元素写节点">
      <TreeNodeChildren />
      <template #vapor>
        <TreeNodeData />
      </template>
    </Variant>
    <Variant title="width">
      <Width />
    </Variant>
    <Variant title="mutiple-with-maxCount">
      <MultipleWithMaxCount />
    </Variant>
    <Variant title="debug">
      <Debug />
    </Variant>
    <Variant title="form">
      <Form />
    </Variant>
    <Variant title="Single, with search">
      <Single />
    </Variant>
    <Variant title="Checkable, strategies and maxCount">
      <Checkable />
    </Variant>
    <Variant title="Search in a virtual list">
      <Search />
    </Variant>
    <Variant title="Load data in simple mode">
      <LoadData />
    </Variant>
    <Variant title="Titles, icons and field names">
      <CustomContents />
    </Variant>
  </Story>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import Menu, { Divider, Item, ItemGroup, SubMenu } from '../src'
import motions from './parts/motion'

const inline = ref(true)
const extra = ref(false)
const selected = ref<string[]>([])
</script>

<template>
  <p>
    <label><input v-model="inline" type="checkbox"> inline</label>
    <label><input v-model="extra" type="checkbox"> one more item</label>
    <output>{{ selected }}</output>
  </p>
  <Menu
    :mode="inline ? 'inline' : 'vertical'"
    :default-motions="motions"
    @select="info => selected = info.selectedKeys"
  >
    <Item key="one">
      One
    </Item>
    <Item v-if="extra" key="extra">
      One more
    </Item>
    <SubMenu key="sub" title="Sub menu">
      <Item key="sub-1">
        First
      </Item>
      <SubMenu key="deep" title="Deeper">
        <Item key="deep-1">
          Deepest
        </Item>
      </SubMenu>
    </SubMenu>
    <Divider />
    <ItemGroup title="Group">
      <Item key="off" disabled>
        Disabled
      </Item>
      <Item key="last">
        Last
      </Item>
    </ItemGroup>
  </Menu>
</template>

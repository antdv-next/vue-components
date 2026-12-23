<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Menu, { Item as MenuItem, SubMenu } from '../src'
import { inlineMotion } from './parts/antdMotions'
import Title from './parts/Title.vue'
import './assets/index.less'

function handleClick(info: any) {
  console.log(`clicked ${info.key}`)
  console.log(info)
}

const title = (text: string) => createNode(Title, () => ({ text, class: 'submenu-title-wrapper' }))

const inline = ref(false)
const openKeys = ref(['1'])

function handleOpenChange(keys: string[]) {
  console.log('openKeys changed: ', keys)
  openKeys.value = keys
}
</script>

<template>
  <div :style="{ margin: '20px', width: '200px' }">
    <label><input v-model="inline" type="checkbox">Inline</label>
    <Menu
      mode="inline"
      :open-keys="openKeys"
      :inline-collapsed="!inline"
      :selected-keys="['3']"
      :motion="inline ? inlineMotion : undefined"
      @open-change="handleOpenChange"
      @click="handleClick"
    >
      <SubMenu key="1" :title="() => title('sub menu')">
        <MenuItem key="1-1">
          0-1
        </MenuItem>
        <MenuItem key="1-2">
          0-2
        </MenuItem>
      </SubMenu>
      <SubMenu key="4" :title="() => title('offset sub menu 2')" :popup-offset="[10, 15]">
        <MenuItem key="4-1">
          inner inner
        </MenuItem>
        <SubMenu key="4-2" :title="() => title('sub menu 1')">
          <SubMenu key="4-2-0" :title="() => title('sub 4-2-0')">
            <MenuItem key="4-2-0-1">
              inner inner
            </MenuItem>
            <MenuItem key="4-2-0-2">
              inner inner2
            </MenuItem>
          </SubMenu>
          <MenuItem key="4-2-1">
            inn
          </MenuItem>
          <SubMenu key="4-2-2" :title="() => title('sub menu 4')">
            <MenuItem key="4-2-2-1">
              inner inner
            </MenuItem>
            <MenuItem key="4-2-2-2">
              inner inner2
            </MenuItem>
          </SubMenu>
          <SubMenu key="4-2-3" :title="() => title('sub menu 3')">
            <MenuItem key="4-2-3-1">
              inner inner
            </MenuItem>
            <MenuItem key="4-2-3-2">
              inner inner2
            </MenuItem>
          </SubMenu>
        </SubMenu>
      </SubMenu>
      <MenuItem key="2">
        1
      </MenuItem>
      <MenuItem key="3">
        outer
      </MenuItem>
      <MenuItem key="5" disabled>
        disabled
      </MenuItem>
      <MenuItem key="6">
        outer3
      </MenuItem>
    </Menu>
  </div>
</template>

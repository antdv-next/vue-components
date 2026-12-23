<script setup lang="ts">
import AnimationDraggable from './animation-draggable.vue'
import Animation from './animation.vue'
import Basic from './basic.vue'
import BigData from './bigData.vue'
import CheckedKeys from './checkedKeys.vue'
import Contextmenu from './contextmenu.vue'
import Controlled from './controlled.vue'
import CustomSwitcherIcon from './customSwitcherIcon.vue'
import DragDrop from './dragDrop.vue'
import Draggable from './draggable.vue'
import DraggableAllowDrop from './draggableAllowDrop.vue'
import Dropdown from './dropdown.vue'
import Dynamic from './dynamic.vue'
import ExpandAction from './expandAction.vue'
import ExpandNestNode from './expandNestNode.vue'
import FieldNames from './fieldNames.vue'
import Icon from './icon.vue'
import IconTitle from './iconTitle.vue'
import Keyboard from './keyboard.vue'
import LoadData from './loadData.vue'
import MotionScroll from './motionScroll.vue'
import Selectable from './selectable.vue'
</script>

<template>
  <Story title="Tree">
    <Variant title="basic">
      <Basic />
    </Variant>
    <Variant title="controlled">
      <Controlled />
    </Variant>
    <Variant title="fieldNames">
      <FieldNames />
    </Variant>
    <Variant title="dynamic">
      <Dynamic />
    </Variant>
    <Variant title="draggable">
      <Draggable />
    </Variant>
    <Variant title="draggableAllowDrop">
      <DraggableAllowDrop />
    </Variant>
    <Variant title="animation">
      <Animation />
    </Variant>
    <Variant title="animationDraggable">
      <AnimationDraggable />
    </Variant>
    <Variant title="expandAction">
      <ExpandAction />
    </Variant>
    <Variant title="expandNestNode">
      <ExpandNestNode />
    </Variant>
    <Variant title="selectable">
      <Selectable />
    </Variant>
    <Variant title="icon">
      <Icon />
    </Variant>
    <Variant title="customSwitcherIcon">
      <CustomSwitcherIcon />
    </Variant>
    <Variant title="dropdown">
      <Dropdown />
    </Variant>
    <Variant title="contextmenu">
      <Contextmenu />
    </Variant>
    <Variant title="bigData">
      <BigData />
    </Variant>
    <Variant title="Checked and selected keys">
      <CheckedKeys />
    </Variant>
    <Variant title="Motion and scrollTo">
      <MotionScroll />
    </Variant>
    <Variant title="Drag and drop">
      <DragDrop />
    </Variant>
    <Variant title="Load data">
      <LoadData />
    </Variant>
    <Variant title="Icons and titles">
      <IconTitle />
    </Variant>
    <Variant title="Virtual, with the keyboard">
      <Keyboard />
    </Variant>
  </Story>
</template>

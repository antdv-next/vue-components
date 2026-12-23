<script setup lang="ts">
import ActionsRender from './actionsRender.vue'
import ActionsRenderSlot from './actionsRenderSlot.vue'
import Album from './album.vue'
import Basic from './basic.vue'
import Controlled from './controlled.vue'
import ControlledWithGroup from './controlledWithGroup.vue'
import CoverPlacement from './coverPlacement.vue'
import Events from './events.vue'
import Fallback from './fallback.vue'
import Group from './group.vue'
import GroupItems from './groupItems.vue'
import ImageRender from './imageRender.vue'
import Placeholder from './placeholder.vue'
import PreviewGroup from './previewGroup.vue'
import PreviewGroupItems from './previewGroupItems.vue'
import PreviewSrc from './previewSrc.vue'
import Slots from './slots.vue'
import Status from './status.vue'
import Thumbnail from './thumbnail.vue'
import './assets/index.less'
</script>

<template>
  <Story title="Image">
    <Variant title="actionsRender">
      <ActionsRender />
    </Variant>
    <Variant title="actionsRenderSlot">
      <ActionsRenderSlot />
    </Variant>
    <Variant title="album">
      <Album />
    </Variant>
    <Variant title="basic">
      <Basic />
    </Variant>
    <Variant title="controlled">
      <Controlled />
    </Variant>
    <Variant title="controlledWithGroup">
      <ControlledWithGroup />
    </Variant>
    <Variant title="coverPlacement">
      <CoverPlacement />
    </Variant>
    <Variant title="fallback">
      <Fallback />
    </Variant>
    <Variant title="imageRender">
      <ImageRender />
    </Variant>
    <Variant title="placeholder">
      <Placeholder />
    </Variant>
    <Variant title="previewGroup">
      <PreviewGroup />
    </Variant>
    <Variant title="previewGroupItems">
      <PreviewGroupItems />
    </Variant>
    <Variant title="thumbnail">
      <Thumbnail />
    </Variant>
    <Variant title="Width, movable and events">
      <Events />
    </Variant>
    <Variant title="Another image in the preview">
      <PreviewSrc />
    </Variant>
    <Variant title="Fallback and placeholder">
      <Status />
    </Variant>
    <Variant title="Slots">
      <Slots />
    </Variant>
    <Variant title="Group">
      <Group />
    </Variant>
    <Variant title="Group with items">
      <GroupItems />
    </Variant>
  </Story>
</template>

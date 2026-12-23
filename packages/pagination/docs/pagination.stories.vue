<script setup lang="ts">
import AlignDemo from './align.vue'
import BasicDemo from './basic.vue'
import ChangingPropsDemo from './changingProps.vue'
import ControlledDemo from './controlled.vue'
import IconsDemo from './icons.vue'
import ItemRenderDemo from './itemRender.vue'
import ItemRenderComponentDemo from './itemRenderComponent.vue'
import JumperDemo from './jumper.vue'
import JumperWithGoButtonDemo from './jumperWithGoButton.vue'
import LessPagesDemo from './lessPages.vue'
import LocaleDemo from './locale.vue'
import MoreDemo from './more.vue'
import OptionsDemo from './options.vue'
import ShowSizeChangerDemo from './showSizeChanger.vue'
import ShowTitleDemo from './showTitle.vue'
import ShowTotalDemo from './showTotal.vue'
import SimpleDemo from './simple.vue'
import SimpleGoButtonDemo from './simpleGoButton.vue'
import SizerDemo from './sizer.vue'
import StylesDemo from './styles.vue'
</script>

<template>
  <Story title="Pagination">
    <Variant title="align">
      <AlignDemo />
    </Variant>

    <Variant title="basic">
      <BasicDemo />
    </Variant>

    <Variant title="controlled">
      <ControlledDemo />
    </Variant>

    <Variant title="itemRender">
      <ItemRenderDemo />
    </Variant>

    <Variant title="jumper">
      <JumperDemo />
    </Variant>

    <Variant title="jumperWithGoButton">
      <JumperWithGoButtonDemo />
    </Variant>

    <Variant title="lessPages">
      <LessPagesDemo />
    </Variant>

    <Variant title="locale">
      <LocaleDemo />
    </Variant>

    <Variant title="more">
      <MoreDemo />
    </Variant>

    <Variant title="showSizeChanger">
      <ShowSizeChangerDemo />
    </Variant>

    <Variant title="showTitle">
      <ShowTitleDemo />
    </Variant>

    <Variant title="showTotal">
      <ShowTotalDemo />
    </Variant>

    <Variant title="simple">
      <SimpleDemo />
    </Variant>

    <Variant title="sizer">
      <SizerDemo />
    </Variant>

    <Variant title="styles">
      <StylesDemo />
    </Variant>

    <Variant title="changing props">
      <ChangingPropsDemo />
    </Variant>

    <Variant title="options">
      <OptionsDemo />
    </Variant>

    <Variant title="simple goButton">
      <SimpleGoButtonDemo />
    </Variant>

    <Variant title="itemRender component">
      <ItemRenderComponentDemo />
    </Variant>

    <Variant title="icons">
      <IconsDemo />
    </Variant>
  </Story>
</template>

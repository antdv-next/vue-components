<script setup lang="ts">
import AdaptiveHeight from './AdaptiveHeight.vue'
import AppendDots from './AppendDots.vue'
import AsNavFor from './AsNavFor.vue'
import AutoPlay from './AutoPlay.vue'
import AutoPlayMethods from './AutoPlayMethods.vue'
import CenterMode from './CenterMode.vue'
import ChildElements from './ChildElements.vue'
import CustomArrows from './CustomArrows.vue'
import CustomPaging from './CustomPaging.vue'
import CustomSlides from './CustomSlides.vue'
import DynamicSlides from './DynamicSlides.vue'
import Fade from './Fade.vue'
import FocusOnSelect from './FocusOnSelect.vue'
import LazyLoad from './LazyLoad.vue'
import MultipleItems from './MultipleItems.vue'
import MultipleRows from './MultipleRows.vue'
import PauseOnHover from './PauseOnHover.vue'
import PreviousNextMethods from './PreviousNextMethods.vue'
import Resizable from './Resizable.vue'
import Responsive from './Responsive.vue'
import Rtl from './Rtl.vue'
import SimpleSlider from './SimpleSlider.vue'
import SlickGoTo from './SlickGoTo.vue'
import SlideChangeHooks from './SlideChangeHooks.vue'
import SwipeToSlide from './SwipeToSlide.vue'
import UnevenSetsFinite from './UnevenSetsFinite.vue'
import UnevenSetsInfinite from './UnevenSetsInfinite.vue'
import VariableWidth from './VariableWidth.vue'
import VerticalMode from './VerticalMode.vue'
import VerticalModeWhenUnslick from './VerticalModeWhenUnslick.vue'
import VerticalSwipeToSlide from './VerticalSwipeToSlide.vue'

import './assets/slick.css'
import './assets/slick-theme.css'
import './assets/docs.css'
</script>

<template>
  <Story title="Slick">
    <Variant title="Simple">
      <div class="content">
        <SimpleSlider />
      </div>
    </Variant>
    <Variant title="AdaptiveHeight">
      <div class="content">
        <AdaptiveHeight />
      </div>
    </Variant>
    <Variant title="AppendDots">
      <div class="content">
        <AppendDots />
      </div>
    </Variant>
    <Variant title="AsNavFor">
      <div class="content">
        <AsNavFor />
      </div>
    </Variant>
    <Variant title="AutoPlay">
      <div class="content">
        <AutoPlay />
      </div>
    </Variant>
    <Variant title="AutoPlayMethods">
      <div class="content">
        <AutoPlayMethods />
      </div>
    </Variant>
    <Variant title="CenterMode">
      <div class="content">
        <CenterMode />
      </div>
    </Variant>
    <Variant title="ChildElements" vdom-only="用子元素写幻灯片：首尾要多显示几份，vapor 的节点只能在一个地方">
      <div class="content">
        <ChildElements />
      </div>
      <template #vapor>
        <div class="content">
          <CustomSlides />
        </div>
      </template>
    </Variant>
    <Variant title="CustomArrows">
      <div class="content">
        <CustomArrows />
      </div>
    </Variant>
    <Variant title="CustomPaging">
      <div class="content">
        <CustomPaging />
      </div>
    </Variant>
    <Variant title="CustomSlides">
      <div class="content">
        <CustomSlides />
      </div>
    </Variant>
    <Variant title="DynamicSlides">
      <div class="content">
        <DynamicSlides />
      </div>
    </Variant>
    <Variant title="Fade">
      <div class="content">
        <Fade />
      </div>
    </Variant>
    <Variant title="FocusOnSelect">
      <div class="content">
        <FocusOnSelect />
      </div>
    </Variant>
    <Variant title="LazyLoad">
      <div class="content">
        <LazyLoad />
      </div>
    </Variant>
    <Variant title="MultipleItems">
      <div class="content">
        <MultipleItems />
      </div>
    </Variant>
    <Variant title="MultipleRows">
      <div class="content">
        <MultipleRows />
      </div>
    </Variant>
    <Variant title="PauseOnHover">
      <div class="content">
        <PauseOnHover />
      </div>
    </Variant>
    <Variant title="PreviousNextMethods">
      <div class="content">
        <PreviousNextMethods />
      </div>
    </Variant>
    <Variant title="Resizable">
      <div class="content">
        <Resizable />
      </div>
    </Variant>
    <Variant title="Responsive">
      <div class="content">
        <Responsive />
      </div>
    </Variant>
    <Variant title="Rtl">
      <div class="content">
        <Rtl />
      </div>
    </Variant>
    <Variant title="SlickGoTo">
      <div class="content">
        <SlickGoTo />
      </div>
    </Variant>
    <Variant title="SlideChangeHooks">
      <div class="content">
        <SlideChangeHooks />
      </div>
    </Variant>
    <Variant title="SwipeToSlide">
      <div class="content">
        <SwipeToSlide />
      </div>
    </Variant>
    <Variant title="UnevenSetsFinite">
      <div class="content">
        <UnevenSetsFinite />
      </div>
    </Variant>
    <Variant title="UnevenSetsInfinite">
      <div class="content">
        <UnevenSetsInfinite />
      </div>
    </Variant>
    <Variant title="VariableWidth">
      <div class="content">
        <VariableWidth />
      </div>
    </Variant>
    <Variant title="VerticalMode">
      <div class="content">
        <VerticalMode />
      </div>
    </Variant>
    <Variant title="VerticalModeWhenUnslick">
      <div class="content">
        <VerticalModeWhenUnslick />
      </div>
    </Variant>
    <Variant title="VerticalSwipeToSlide">
      <div class="content">
        <VerticalSwipeToSlide />
      </div>
    </Variant>
  </Story>
</template>

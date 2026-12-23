import { describe, expect, it } from 'vitest'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Steps from '../src'

describe('steps on the server', () => {
  // The Vapor output holds DOM templates, a server has to render the Virtual DOM one
  it.skipIf((Steps as any).__vapor)('renders the same markup as ever', async () => {
    const html = await renderToString(createSSRApp(() => (
      <Steps
        id="root"
        style={{ color: 'red' }}
        onChange={() => {}}
        items={[{ 'title': 'A', 'subTitle': 'sub', 'data-a': '1' } as any, { title: <b>B</b>, content: 0, disabled: true, class: 'cls' }]}
      />
    )))
    // Text passed as a prop has comments around it
    expect(html.replace(/<!--.*?-->/g, '')).toMatchInlineSnapshot(`"<div class="vc-steps vc-steps-horizontal vc-steps-title-horizontal" style="color:red;" id="root"><div data-a="1" role="button" tabindex="0" class="vc-steps-item vc-steps-item-process vc-steps-item-active" style=""><div class="vc-steps-item-wrapper" style=""><div class="vc-steps-item-icon" style=""></div><div class="vc-steps-item-section" style=""><div class="vc-steps-item-header" style=""><div class="vc-steps-item-title" style="">A</div><div title="sub" class="vc-steps-item-subtitle" style="">sub</div><div class="vc-steps-item-rail vc-steps-item-rail-wait" style=""></div></div></div></div></div><div class="vc-steps-item vc-steps-item-wait vc-steps-item-disabled cls" style=""><div class="vc-steps-item-wrapper" style=""><div class="vc-steps-item-icon" style=""></div><div class="vc-steps-item-section" style=""><div class="vc-steps-item-header" style=""><div class="vc-steps-item-title" style=""><b>B</b></div></div><div class="vc-steps-item-content" style="">0</div></div></div></div></div>"`)
  })
})

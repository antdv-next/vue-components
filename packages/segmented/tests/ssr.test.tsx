import { describe, expect, it } from 'vitest'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Segmented from '../src'

describe('segmented on the server', () => {
  // The Vapor output holds DOM templates, a server has to render the Virtual DOM one
  it.skipIf((Segmented as any).__vapor)('renders the same markup as ever', async () => {
    const html = await renderToString(createSSRApp(() => (
      <Segmented
        id="root"
        class="custom"
        style={{ color: 'red' }}
        name="group"
        options={['a', { 'value': 'b', 'label': 'B', 'disabled': true, 'data-a': '1' } as any]}
        classNames={{ label: 'cls' }}
        styles={{ item: { top: 0 } }}
      />
    )))
    // Text passed as a prop has comments around it
    expect(html.replace(/<!--.*?-->/g, '')).toMatchInlineSnapshot(`"<div role="radiogroup" aria-label="segmented control" tabindex="0" style="color:red;" aria-orientation="horizontal" id="root" class="vc-segmented custom custom"><div class="vc-segmented-group"><label class="vc-segmented-item vc-segmented-item-selected vc-segmented-item-selected-text" style="top:0;"><input name="group" class="vc-segmented-item-input" type="radio" checked><div class="vc-segmented-item-label cls" title="a" style="">a</div></label><label class="vc-segmented-item vc-segmented-item-disabled vc-segmented-item" style="top:0;" data-a="1"><input name="group" class="vc-segmented-item-input" type="radio" disabled><div class="vc-segmented-item-label cls" title="B" style="">B</div></label></div></div>"`)
  })
})

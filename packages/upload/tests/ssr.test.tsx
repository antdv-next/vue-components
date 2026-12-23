import { describe, expect, it } from 'vitest'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Upload from '../src'

describe('upload on the server', () => {
  // The Vapor output holds DOM templates, a server has to render the Virtual DOM one
  it.skipIf((Upload as any).__vapor)('renders the same markup as ever', async () => {
    const html = await renderToString(createSSRApp(() => (
      <Upload id="id" class="custom" style={{ color: 'red' }} data-a="1" foreign="x" directory multiple accept=".png" {...{ capture: 'user' }}>
        <b>upload</b>
      </Upload>
    )))
    expect(html.replace(/<!--.*?-->/g, '')).toMatchInlineSnapshot(`"<span class="vc-upload custom" tabindex="0" role="button" style="color:red;" data-a="1" foreign="x" capture="user"><input data-a="1" id="id" name="file" type="file" style="display:none;" directory="directory" webkitdirectory="webkitdirectory" multiple accept=".png" capture="user"><b>upload</b></span>"`)

    const plain = await renderToString(createSSRApp(() => <Upload />))
    expect(plain.replace(/<!--.*?-->/g, '')).toMatchInlineSnapshot(`"<span class="vc-upload" tabindex="0" role="button" style=""><input name="file" type="file" style="display:none;"></span>"`)
  })
})

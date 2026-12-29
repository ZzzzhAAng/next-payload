import type { Page, RichTextSectionBlock } from '../../src/payload-types'

export function linkText(
  value: number | Partial<Page>,
  url = 'https://example.com/a?x=1&y=2',
): RichTextSectionBlock {
  const link = {
    type: 'link',
    version: 3,
    fields: { linkType: 'internal', doc: { relationTo: 'pages', value }, newTab: true },
    children: [{ type: 'text', version: 1, format: 1, text: 'Target' }],
  }
  const external = {
    ...link,
    fields: { linkType: 'custom', url },
    children: [{ type: 'text', version: 1, format: 0, text: 'External' }],
  }
  return {
    blockType: 'richTextSection',
    richText: {
      root: {
        type: 'root',
        format: '',
        indent: 0,
        version: 1,
        direction: 'ltr',
        children: [{ type: 'paragraph', version: 1, children: [link, external] }],
      },
    },
  }
}

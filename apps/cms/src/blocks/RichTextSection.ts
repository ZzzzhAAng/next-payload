import { lexicalEditor, LinkFeature } from '@payloadcms/richtext-lexical'
import type { Block } from 'payload'

export const RichTextSection: Block = {
  slug: 'richTextSection',
  interfaceName: 'RichTextSectionBlock',
  fields: [
    {
      name: 'richText',
      type: 'richText',
      required: true,
      // The DTO layer converts Lexical to HTML; relationship nodes have no
      // HTML converter, so they are disabled for this field.
      editor: lexicalEditor({
        features: ({ defaultFeatures }) =>
          defaultFeatures
            .filter(({ key }) => key !== 'relationship')
            .map((feature) =>
              feature.key === 'link' ? LinkFeature({ enabledCollections: ['pages'] }) : feature,
            ),
      }),
    },
  ],
}

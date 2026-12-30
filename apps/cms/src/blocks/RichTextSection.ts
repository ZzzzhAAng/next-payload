import { lexicalEditor, LinkFeature } from '@payloadcms/richtext-lexical'
import type { Block, Field } from 'payload'

export const richTextField = (name: string, required = true): Field => ({
  name,
  type: 'richText',
  required,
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
})

export const RichTextSection: Block = {
  slug: 'richTextSection',
  interfaceName: 'RichTextSectionBlock',
  fields: [richTextField('richText')],
}

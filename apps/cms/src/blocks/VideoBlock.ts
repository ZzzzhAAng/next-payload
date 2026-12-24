import type { Block } from 'payload'

export const VideoBlock: Block = {
  slug: 'video',
  interfaceName: 'VideoBlock',
  fields: [
    {
      name: 'mode',
      type: 'select',
      required: true,
      defaultValue: 'embed',
      options: [
        { label: '外链嵌入 (Embed URL)', value: 'embed' },
        { label: '站内上传 (Uploaded video)', value: 'upload' },
      ],
    },
    {
      name: 'embedUrl',
      type: 'text',
      label: 'Embed URL',
      admin: {
        condition: (_data, siblingData) => siblingData?.mode === 'embed',
      },
    },
    {
      name: 'video',
      type: 'upload',
      relationTo: 'media',
      label: '视频文件',
      admin: {
        condition: (_data, siblingData) => siblingData?.mode === 'upload',
      },
    },
    {
      name: 'poster',
      type: 'upload',
      relationTo: 'media',
      label: '封面图',
    },
    {
      name: 'caption',
      type: 'text',
    },
  ],
}

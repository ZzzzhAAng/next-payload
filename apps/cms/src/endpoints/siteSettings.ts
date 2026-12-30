import type { Endpoint } from 'payload'

import { toSiteSettingsDTO } from './dto'

export const siteSettingsDTOEndpoint: Endpoint = {
  path: '/dto',
  method: 'get',
  handler: async (req) => {
    const settings = await req.payload.findGlobal({
      slug: 'site-settings',
      depth: 2,
      overrideAccess: false,
      user: req.user,
    })

    return Response.json(toSiteSettingsDTO(settings, process.env.MEDIA_ORIGIN || req.origin))
  },
}

import type { Endpoint } from 'payload'

import { toNavigationDTO } from './dto'

export const navigationDtoEndpoint: Endpoint = {
  path: '/dto',
  method: 'get',
  handler: async (req) => {
    const navigation = await req.payload.findGlobal({
      slug: 'navigation',
      depth: 0,
      overrideAccess: false,
      user: req.user,
    })

    return Response.json(toNavigationDTO(navigation))
  },
}

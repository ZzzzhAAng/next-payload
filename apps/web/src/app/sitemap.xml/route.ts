import { discoveryResponse } from '@/lib/discovery'

export const dynamic = 'force-dynamic'
export function GET() {
  return discoveryResponse('sitemap.xml')
}

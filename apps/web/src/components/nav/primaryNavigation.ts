import type { NavigationDTO } from '@repo/types'

export const solutionsPath = '/coohomcloud/Solutions/AIGC'
export const researchPath = '/coohomcloud/CoreCompetency/Paper'
export const datasetsPath = '/coohomcloud/CoreCompetency/Data'
export const aboutPath = '/coohomcloud/About'

export function solutionHref(href: string, index: number) {
  return href === solutionsPath ? `${href}#sol-${index}` : href
}

/** Keep the CMS news group accessible under Research in the compact site navigation. */
export function primaryNavigation({ items }: NavigationDTO) {
  const news = items.find((item) => item.href === '/news')
  if (!news || !items.some((item) => item.href === researchPath)) return items

  const links = news.children.some((child) => child.href === news.href)
    ? news.children
    : [news, ...news.children]
  return items
    .filter((item) => item !== news)
    .map((item) =>
      item.href === researchPath ? { ...item, children: [...item.children, ...links] } : item,
    )
}

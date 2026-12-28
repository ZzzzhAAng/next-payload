import type { CardGridCardDTO, Locale } from '@repo/types'

// The original dataset grid shares the same Chinese cards between locales and
// has no thumbnail fields populated. Match by name, never by the filtered index.
const catalog: Record<string, { image: string; name: string; description: string }> = {
  冰箱: {
    image:
      'https://qhstaticssl.kujiale.com/image/jpeg/1786347967203/71D3263D7D47B6A1EB6BA32CAEC7A636.jpeg',
    name: 'Refrigerator',
    description: 'A refrigerator with articulated doors, drawers and hinged joints.',
  },
  微波炉: {
    image:
      'https://qhstaticssl.kujiale.com/image/jpeg/1786348013319/B41686F9B71525327F70B1F2CAB864C3.jpeg',
    name: 'Microwave oven',
    description: 'An articulated microwave with a hinged door and adjustable controls.',
  },
  '家居场景【Mesh】': {
    image:
      'https://qhstaticssl.kujiale.com/image/png/1786347649155/AA3530A769269ABED2D2CAE479C134AA.png',
    name: 'Home scene [Mesh]',
    description:
      'A furnished home with living, dining and sleeping areas, a kitchen and a bathroom.',
  },
  '家居场景【Mesh + 3DGS】': {
    image:
      'https://qhstaticssl.kujiale.com/image/png/1786347774029/12EE9C90603ABC6EAF3BD655A80E486A.png',
    name: 'Home scene [Mesh + 3DGS]',
    description: 'A duplex apartment combining mesh geometry and 3D Gaussian splatting.',
  },
  '家居场景【UE】': {
    image:
      'https://qhstaticssl.kujiale.com/image/jpeg/1786500527855/D75DED2AB836298CDCFDE542BB7E18CE.jpg',
    name: 'Home scene [UE]',
    description: 'A furnished home in Unreal Engine with living spaces, bedrooms and a kitchen.',
  },
  '家居场景【3DGS】': {
    image:
      'https://qhstaticssl.kujiale.com/image/png/1786500527528/6CD3474BAD8373F09339CAC882A09DC4.png',
    name: 'Home scene [3DGS]',
    description:
      'A restaurant scene with a counter, dining tables and chairs reconstructed using 3D Gaussian splatting.',
  },
  商店: {
    image:
      'https://qhstaticssl.kujiale.com/image/png/1786347774383/71A65533897C13B0344519AED714D6E0.png',
    name: 'Store',
    description: 'A small retail store with shelves and individually modeled products.',
  },
  '工业/物流': {
    image:
      'https://qhstaticssl.kujiale.com/image/png/1786347774239/6CE48D0BF358F9EDF0AB5F730E41D741.png',
    name: 'Industrial and logistics',
    description: 'An industrial space with storage racks and conveyor equipment.',
  },
  室外场景: {
    image:
      'https://qhstaticssl.kujiale.com/image/png/1786347774336/5E43DBC247FC3F9F34C5D66A763972CD.png',
    name: 'Outdoor scene',
    description: 'An outdoor playground with multiple play structures.',
  },
  室内漫游随机轨迹合成数据集: {
    image:
      'https://qhstaticssl.kujiale.com/image/png/1786347896248/E363AEA58F1A06C7C0C8DD1A36C1BCC7.png',
    name: 'Synthetic indoor walkthroughs',
    description:
      'Random camera trajectories through a home, with poses, depth, labels, normals, rendered views and segmentation maps.',
  },
}

export function dataset(card: CardGridCardDTO, locale: Locale) {
  const entry = Object.hasOwn(catalog, card.title) ? catalog[card.title] : undefined
  const fallback = locale === 'en' ? entry : undefined
  const parts = card.description?.split(' · ') ?? []
  const description = parts.pop() ?? ''
  return {
    title: fallback?.name ?? card.title,
    description:
      fallback && /[\u4e00-\u9fff]/.test(description) ? fallback.description : description,
    image: card.icon?.url ?? entry?.image,
    formats: parts,
    category: parts.some((format) => ['PNG', 'JPG', 'JPEG'].includes(format)) ? '2D' : '3D',
    href: card.href,
  }
}

/**
 * Seeds the SpatialVerse homepage (new design) into the CMS from the content
 * snapshot in `seed-home-data.json`.
 *
 * The snapshot holds DATA only (copy, links, asset URLs). The shapes it is
 * written into come from the DTO contract / block definitions; this script
 * never redefines a contract.
 *
 * Run: node --import tsx/esm --env-file=.env scripts/seed-home.ts
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { getPayload, type Payload } from 'payload'

import config from '../src/payload.config'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const data = JSON.parse(
  await readFile(path.join(dirname, 'seed-home-data.json'), 'utf8'),
) as SeedData

type Cta = { label: string; href: string }

type SeedData = {
  settings: Record<string, unknown>
  navigation: { label_zh: string; label_en: string; href: string }[]
  hero: {
    label: string
    heading: string
    subheading: string
    description: string
    image: string
    primaryCta: Cta
    secondaryCta: Cta
  }
  stats: { value: string; label: string }[]
  solutions: {
    label: string
    heading: string
    description: string
    linkLabel: string
    linkHref: string
    cards: { title: string; description: string; image: string; href: string }[]
  }
  research: {
    label: string
    heading: string
    description: string
    linkLabel: string
    linkHref: string
    items: { venue: string; year: string; title: string; image: string; href: string }[]
  }
  cta: {
    heading: string
    subheading: string
    buttonLabel: string
    buttonHref: string
    backgroundImage: string
  }
  categories: { slug: string; name_zh: string; name_en: string }[]
  secondaryPages: {
    slug: string
    title_zh: string
    title_en: string
    heading_zh: string
    heading_en: string
    subtitle_zh: string
    subtitle_en: string
  }[]
}

const mediaCache = new Map<string, number>()

async function ensureMedia(payload: Payload, url: string, alt: string): Promise<number> {
  const cached = mediaCache.get(url)
  if (cached) return cached

  const filename = decodeURIComponent(url.split('/').pop() ?? 'asset')
  const existing = await payload.find({
    collection: 'media',
    where: { filename: { equals: filename } },
    limit: 1,
    depth: 0,
  })

  let id: number
  if (existing.docs[0]) {
    id = existing.docs[0].id
  } else {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`Failed to download ${url}: ${response.status}`)
    const buffer = Buffer.from(await response.arrayBuffer())
    const uploadDir = path.join(tmpdir(), 'spatialverse-seed')
    await mkdir(uploadDir, { recursive: true })
    const filePath = path.join(uploadDir, filename)
    await writeFile(filePath, buffer)
    const media = await payload.create({ collection: 'media', data: { alt }, filePath })
    id = media.id
  }

  mediaCache.set(url, id)
  return id
}

async function deleteBySlug(payload: Payload, collection: 'pages', slugs: string[]) {
  await payload.delete({ collection, where: { slug: { in: slugs } } })
}

async function main() {
  const payload = await getPayload({ config })

  // ---- media (downloaded assets referenced by the blocks) ----
  const heroImage = await ensureMedia(payload, data.hero.image, data.hero.heading)
  const ctaImage = await ensureMedia(payload, data.cta.backgroundImage, data.cta.heading)
  const solutionIcons = await Promise.all(
    data.solutions.cards.map((card) => ensureMedia(payload, card.image, card.title)),
  )
  const researchImages = await Promise.all(
    data.research.items.map((item) => ensureMedia(payload, item.image, item.title)),
  )

  // ---- pages ----
  const allSlugs = ['home', ...data.secondaryPages.map((page) => page.slug)]
  await deleteBySlug(payload, 'pages', allSlugs)

  const heroZh = {
    blockType: 'hero' as const,
    label: data.hero.label,
    heading: data.hero.heading,
    subheading: data.hero.subheading,
    description: data.hero.description,
    image: heroImage,
    primaryCta: data.hero.primaryCta,
    secondaryCta: data.hero.secondaryCta,
  }

  const heroEn = {
    ...heroZh,
    label: 'Spatial Intelligence Engine',
    subheading: 'SpatialVerse is the physical data engine built for spatial intelligence and physical AI.',
    description:
      'SpatialVerse empowers embodied intelligence, multimodal spatial models, world models, AIGC and other agents to achieve higher-order physical intelligence.',
    primaryCta: { label: 'Learn more', href: data.hero.primaryCta.href },
    secondaryCta: { label: 'Download sample datasets', href: data.hero.secondaryCta.href },
  }

  const statsZh = {
    blockType: 'stats' as const,
    items: data.stats,
  }
  const statsEn = {
    blockType: 'stats' as const,
    items: [
      { value: '480M+', label: '3D assets' },
      { value: '500M+', label: '3D scenes' },
      { value: '300K+', label: 'Daily 2D renders' },
      { value: '10K+', label: 'Customers and users' },
    ],
  }

  const solutionsZh = {
    blockType: 'cardGrid' as const,
    label: data.solutions.label,
    heading: data.solutions.heading,
    description: data.solutions.description,
    linkLabel: data.solutions.linkLabel,
    linkHref: data.solutions.linkHref,
    cards: data.solutions.cards.map((card, index) => ({
      icon: solutionIcons[index],
      title: card.title,
      description: card.description,
      href: card.href,
    })),
  }

  const solutionsEn = {
    ...solutionsZh,
    label: 'Solutions',
    heading: 'Solutions',
    description: 'Hover over the tiles to explore the core solution areas of SpatialVerse.',
    linkLabel: 'Explore our solutions',
    cards: [
      {
        icon: solutionIcons[0],
        title: 'World Reconstruction',
        description:
          'Reconstruct real 3D spaces and individual objects in multiple structured formats including 3DGS, OpenUSD and GLB.',
        href: data.solutions.linkHref,
      },
      {
        icon: solutionIcons[1],
        title: 'SimReady Assets',
        description:
          'High-fidelity OpenUSD SimReady scenes and assets, compatible with NVIDIA IsaacSim, MuJoCo, Motphys and more.',
        href: data.solutions.linkHref,
      },
      {
        icon: solutionIcons[2],
        title: '2D Synthetic Images',
        description:
          'Rendered from a proprietary engine with large-scale 3D spaces: RGB, semantic, depth, normals, point clouds and more.',
        href: data.solutions.linkHref,
      },
      {
        icon: solutionIcons[3],
        title: 'Data Collection',
        description:
          'Simulation-based data collection services for embodied intelligence and physical AI model training.',
        href: data.solutions.linkHref,
      },
      {
        icon: solutionIcons[4],
        title: 'Model Evaluation',
        description:
          '3D scenes and assets for evaluating embodied and spatial models.',
        href: data.solutions.linkHref,
      },
    ],
  }

  const researchZh = {
    blockType: 'researchList' as const,
    label: data.research.label,
    heading: data.research.heading,
    description: data.research.description,
    linkLabel: data.research.linkLabel,
    linkHref: data.research.linkHref,
    items: data.research.items.map((item, index) => ({
      venue: item.venue,
      year: item.year,
      title: item.title,
      image: researchImages[index],
      href: item.href,
    })),
  }

  const researchEn = {
    ...researchZh,
    label: 'Research',
    heading: 'Research & Insights',
    description: 'Key milestones in SpatialVerse academic research and open source.',
    linkLabel: 'Learn more',
  }

  const ctaZh = {
    blockType: 'ctaBanner' as const,
    heading: data.cta.heading,
    subheading: data.cta.subheading,
    buttonLabel: data.cta.buttonLabel,
    buttonHref: data.cta.buttonHref,
    backgroundImage: ctaImage,
  }

  const ctaEn = {
    ...ctaZh,
    heading: 'Partner with us to explore spatial intelligence',
    subheading:
      'Any questions, partnership ideas, or want to learn more? We would love to hear from you.',
    buttonLabel: 'Contact us',
  }

  await payload.create({
    collection: 'pages',
    data: {
      title_zh: '首页',
      title_en: 'Home',
      slug: 'home',
      _status: 'published',
      content_zh: [heroZh, statsZh, solutionsZh, researchZh, ctaZh],
      content_en: [heroEn, statsEn, solutionsEn, researchEn, ctaEn],
      seo_zh: {
        title: 'SpatialVerse 群核空间智能平台',
        description: data.settings.siteDescription_zh as string,
      },
      seo_en: {
        title: 'SpatialVerse | Spatial Intelligence Engine',
        description: data.settings.siteDescription_en as string,
      },
    },
  })

  for (const page of data.secondaryPages) {
    const heroBlock = (heading: string, subtitle: string, label: string) => ({
      blockType: 'hero' as const,
      label,
      heading,
      subheading: subtitle,
    })

    await payload.create({
      collection: 'pages',
      data: {
        title_zh: page.title_zh,
        title_en: page.title_en,
        slug: page.slug,
        _status: 'published',
        content_zh: [heroBlock(page.heading_zh, page.subtitle_zh, page.title_zh)],
        content_en: [heroBlock(page.heading_en, page.subtitle_en, page.title_en)],
      },
    })
  }

  // ---- categories ----
  for (const category of data.categories) {
    const existing = await payload.find({
      collection: 'categories',
      where: { slug: { equals: category.slug } },
      limit: 1,
      depth: 0,
    })

    if (existing.docs[0]) {
      await payload.update({
        collection: 'categories',
        id: existing.docs[0].id,
        data: {
          name_zh: category.name_zh,
          name_en: category.name_en,
          slug: category.slug,
        },
      })
    } else {
      await payload.create({ collection: 'categories', data: category })
    }
  }

  // ---- globals ----
  await payload.updateGlobal({
    slug: 'navigation',
    data: { items: data.navigation },
  })

  await payload.updateGlobal({
    slug: 'site-settings',
    data: data.settings,
  })

  console.log('Seeded: home page, 4 secondary pages, categories, navigation, site settings.')
  console.log(
    `Media: hero ${heroImage}, cta ${ctaImage}, ${solutionIcons.length} solution icons, ${researchImages.length} research images.`,
  )
  process.exit(0)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})

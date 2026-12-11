// schema.org builders shared by every page, so search engines and AI answer
// engines see one consistent description of the site, its tools and its FAQs.
import { SITE_NAME, SITE_URL } from '../components/SEO'
import { PRICES } from './pricing'

export const ORG_ID = `${SITE_URL}/#organization`
export const WEBSITE_ID = `${SITE_URL}/#website`

export const organization = () => ({
  '@type': 'Organization',
  '@id': ORG_ID,
  name: SITE_NAME,
  url: SITE_URL,
  logo: { '@type': 'ImageObject', url: `${SITE_URL}/logo.png` },
  // Add profile URLs here (LinkedIn, X, Product Hunt, Play Store) as they go live;
  // they tie the brand together for Google's Knowledge Graph and AI answer engines.
  sameAs: [] as string[],
})

export const website = () => ({
  '@type': 'WebSite',
  '@id': WEBSITE_ID,
  name: SITE_NAME,
  url: SITE_URL,
  publisher: { '@id': ORG_ID },
  inLanguage: 'en',
})

export const webApplication = (opts: { name: string; path: string; description: string; featureList?: string[]; freeOnly?: boolean }) => ({
  '@type': 'WebApplication',
  '@id': `${SITE_URL}${opts.path}#app`,
  name: opts.name,
  url: `${SITE_URL}${opts.path}`,
  description: opts.description,
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Any (web browser)',
  browserRequirements: 'Requires JavaScript',
  isAccessibleForFree: true,
  publisher: { '@id': ORG_ID },
  ...(opts.featureList ? { featureList: opts.featureList } : {}),
  offers: opts.freeOnly ? [{ '@type': 'Offer', name: 'Free', price: '0', priceCurrency: 'INR' }] : [
    { '@type': 'Offer', name: 'Free', price: '0', priceCurrency: 'INR' },
    { '@type': 'Offer', name: 'Pro, monthly', price: String(PRICES.INR.monthly), priceCurrency: 'INR' },
    { '@type': 'Offer', name: 'Pro, monthly', price: String(PRICES.USD.monthly), priceCurrency: 'USD' },
  ],
})

export const faqPage = (path: string, faqs: [string, string][]) => ({
  '@type': 'FAQPage',
  '@id': `${SITE_URL}${path}#faq`,
  mainEntity: faqs.map(([question, answer]) => ({
    '@type': 'Question',
    name: question,
    acceptedAnswer: { '@type': 'Answer', text: answer },
  })),
})

export const howTo = (path: string, name: string, steps: string[]) => ({
  '@type': 'HowTo',
  '@id': `${SITE_URL}${path}#howto`,
  name,
  step: steps.map((text, i) => ({ '@type': 'HowToStep', position: i + 1, text })),
})

export const breadcrumbs = (trail: [string, string][]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: trail.map(([name, path], i) => ({
    '@type': 'ListItem', position: i + 1, name, item: `${SITE_URL}${path}`,
  })),
})

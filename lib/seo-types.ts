export type SearchIntent = 'locality' | 'navigational' | 'informational';
export type PageStatus = 'live' | 'draft';
export type IndexingStatus = 'index' | 'noindex';

export interface ProjectHighlight {
  name: string;
  developer: string;
  microLocation: string;
  configuration: string;
  priceRange: string;
  carpetArea: string;
  reraId: string;
  possessionStatus: string;
}

export interface PriceBandRow {
  microMarket: string;
  ratePerSqFt: string;
  typicalBudget: string;
  carpetRange: string;
}

export interface PageFaq {
  question: string;
  answer: string;
}

export interface InternalLinkRef {
  slug: string;
  anchorText: string;
  context: string;
}

export interface SeoPageRecord {
  id: string;
  pageName: string;
  slug: string;
  city: string;
  intent: SearchIntent;
  primaryKeyword: string;
  relatedKeywords: string[];
  metaTitle: string;
  metaDescription: string;
  h1: string;
  directAnswer: string;
  heroImage: string;
  heroImageAlt: string;
  priceIntro: string;
  priceBands: PriceBandRow[];
  projectsIntro: string;
  topProjects: ProjectHighlight[];
  connectivityIntro: string;
  connectivityPoints: string[];
  amenitiesIntro: string;
  amenitiesList: string[];
  reraSummary: string;
  reraChecklist: string[];
  faqs: PageFaq[];
  internalLinks: InternalLinkRef[];
  ctaHeadline: string;
  ctaCopy: string;
  status: PageStatus;
  indexing: IndexingStatus;
  updatedAt: string;
  createdAt: string;
}

export interface EnquiryRecord {
  id: string;
  name: string;
  phone: string;
  email: string;
  preferredLocality: string;
  budgetRange: string;
  sourceSlug: string;
  notes: string;
  createdAt: string;
}

export interface SiteConfig {
  brandName: string;
  customDomain: string;
  contactPhone: string;
  contactEmail: string;
  updatedAt: string;
}

export interface SeoStoreData {
  config: SiteConfig;
  pages: SeoPageRecord[];
  enquiries: EnquiryRecord[];
}

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { DEFAULT_SITE_CONFIG, SEED_SEO_PAGES } from './seed-pages';
import {
  EnquiryRecord,
  IndexingStatus,
  PageStatus,
  SearchIntent,
  SeoPageRecord,
  SeoStoreData,
  SiteConfig,
} from './seo-types';

import os from 'node:os';

const PRIMARY_DATA_DIR = path.join(process.cwd(), 'data');
const FALLBACK_DATA_DIR = path.join(os.tmpdir(), 'brickledger-data');
const STORE_FILENAME = 'seo-store.json';

async function resolveStorePath(): Promise<string> {
  try {
    await fs.mkdir(PRIMARY_DATA_DIR, { recursive: true });
    await fs.access(PRIMARY_DATA_DIR, fs.constants.W_OK);
    return path.join(PRIMARY_DATA_DIR, STORE_FILENAME);
  } catch {
    await fs.mkdir(FALLBACK_DATA_DIR, { recursive: true });
    return path.join(FALLBACK_DATA_DIR, STORE_FILENAME);
  }
}

const RESERVED_SLUGS = new Set([
  'admin',
  'api',
  'guides',
  'robots.txt',
  'sitemap.xml',
  'favicon.ico',
  '_next',
]);

let writeQueue: Promise<unknown> = Promise.resolve();

function enqueueWrite<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.catch(() => undefined);
  return next;
}

export function normalizeSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/^\/+|\/+$/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
}

export function isValidSlug(slug: string): boolean {
  if (!slug || RESERVED_SLUGS.has(slug)) return false;
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}

async function readStoreCandidate(filePath: string): Promise<SeoStoreData | null> {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw) as SeoStoreData;
    if (Array.isArray(parsed.pages) && parsed.config) {
      const mergedConfig: SiteConfig = {
        ...DEFAULT_SITE_CONFIG,
        ...parsed.config,
        customDomain: parsed.config.customDomain?.trim() || DEFAULT_SITE_CONFIG.customDomain,
      };
      return {
        config: mergedConfig,
        pages: parsed.pages,
        enquiries: Array.isArray(parsed.enquiries) ? parsed.enquiries : [],
      };
    }
  } catch {
    return null;
  }
  return null;
}

async function ensureStoreFile(): Promise<SeoStoreData> {
  const storePath = await resolveStorePath();
  const existing =
    (await readStoreCandidate(storePath)) ||
    (await readStoreCandidate(path.join(PRIMARY_DATA_DIR, STORE_FILENAME)));
  if (existing) {
    return existing;
  }

  const initial: SeoStoreData = {
    config: DEFAULT_SITE_CONFIG,
    pages: SEED_SEO_PAGES,
    enquiries: [],
  };
  await writeStoreAtomic(initial);
  return initial;
}

async function writeStoreAtomic(data: SeoStoreData): Promise<void> {
  const storePath = await resolveStorePath();
  await fs.mkdir(path.dirname(storePath), { recursive: true });
  const tempPath = `${storePath}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tempPath, storePath);
}

export async function readSeoStore(): Promise<SeoStoreData> {
  return ensureStoreFile();
}

export async function getAllPages(): Promise<SeoPageRecord[]> {
  const store = await ensureStoreFile();
  return store.pages;
}

export async function getLivePages(): Promise<SeoPageRecord[]> {
  const store = await ensureStoreFile();
  return store.pages.filter((p) => p.status === 'live');
}

export async function getIndexableLivePages(): Promise<SeoPageRecord[]> {
  const store = await ensureStoreFile();
  return store.pages.filter((p) => p.status === 'live' && p.indexing === 'index');
}

export async function getPageBySlug(slug: string): Promise<SeoPageRecord | null> {
  const store = await ensureStoreFile();
  const clean = normalizeSlug(slug);
  return store.pages.find((p) => p.slug === clean) ?? null;
}

export async function getSiteConfig(): Promise<SiteConfig> {
  const store = await ensureStoreFile();
  return store.config;
}

export function resolveSiteOrigin(config: SiteConfig, requestOrigin?: string): string {
  const custom = config.customDomain?.trim().replace(/\/+$/, '');
  if (custom && /^https?:\/\//i.test(custom)) {
    return custom;
  }
  const envPublic = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '');
  if (envPublic && /^https?:\/\//i.test(envPublic)) {
    return envPublic;
  }
  const appUrl = process.env.APP_URL?.trim().replace(/\/+$/, '');
  if (appUrl && /^https?:\/\//i.test(appUrl) && appUrl !== 'MY_APP_URL') {
    return appUrl;
  }
  if (requestOrigin && /^https?:\/\//i.test(requestOrigin)) {
    return requestOrigin.replace(/\/+$/, '');
  }
  return 'http://localhost:3000';
}

export async function updateSiteConfig(
  patch: Partial<Pick<SiteConfig, 'customDomain' | 'contactPhone' | 'contactEmail'>>
): Promise<SiteConfig> {
  return enqueueWrite(async () => {
    const store = await ensureStoreFile();
    const updated: SiteConfig = {
      ...store.config,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    await writeStoreAtomic({ ...store, config: updated });
    return updated;
  });
}

export async function upsertSeoPage(input: Partial<SeoPageRecord> & { id?: string }): Promise<SeoPageRecord> {
  return enqueueWrite(async () => {
    const store = await ensureStoreFile();
    const now = new Date().toISOString();
    const normalized = normalizeSlug(input.slug || input.primaryKeyword || input.pageName || '');
    if (!isValidSlug(normalized)) {
      throw new Error('Invalid or reserved slug. Use lowercase letters, numbers, and hyphens.');
    }

    const existingIndex = input.id
      ? store.pages.findIndex((p) => p.id === input.id)
      : store.pages.findIndex((p) => p.slug === normalized);

    const duplicateSlug = store.pages.find(
      (p, idx) => p.slug === normalized && idx !== existingIndex
    );
    if (duplicateSlug) {
      throw new Error(`Slug "/${normalized}" is already in use by "${duplicateSlug.pageName}".`);
    }

    const brand = store.config.brandName || 'BrickLedger';
    const basePrimary = (input.primaryKeyword || input.pageName || 'Property Guide').trim();
    const metaTitle = clampMetaTitle(input.metaTitle || `${basePrimary}: Guide | ${brand}`, brand);
    const metaDescription = clampMetaDescription(
      input.metaDescription ||
        `Explore ${basePrimary} with verified prices, local micro-markets, RERA insights, and connectivity details. Book a free site visit with ${brand}.`,
      basePrimary
    );

    if (existingIndex >= 0) {
      const prev = store.pages[existingIndex];
      const updated: SeoPageRecord = {
        ...prev,
        ...input,
        id: prev.id,
        slug: normalized,
        primaryKeyword: basePrimary,
        metaTitle,
        metaDescription,
        h1: (input.h1 || prev.h1 || basePrimary).trim(),
        pageName: (input.pageName || input.h1 || prev.pageName).trim(),
        updatedAt: now,
      };
      const nextPages = [...store.pages];
      nextPages[existingIndex] = updated;
      await writeStoreAtomic({ ...store, pages: nextPages });
      return updated;
    }

    const created: SeoPageRecord = buildStructuredSeoPage({
      primaryKeyword: basePrimary,
      slug: normalized,
      city: input.city || inferCityFromKeyword(basePrimary),
      intent: input.intent || inferIntentFromKeyword(basePrimary, brand),
      relatedKeywords: input.relatedKeywords,
      metaTitle,
      metaDescription,
      h1: input.h1 || basePrimary,
      pageName: input.pageName || input.h1 || basePrimary,
      directAnswer: input.directAnswer,
      status: input.status || 'live',
      indexing: input.indexing || 'index',
      internalLinks: input.internalLinks,
      existingPages: store.pages,
      brand,
    });

    await writeStoreAtomic({
      ...store,
      pages: [created, ...store.pages],
    });
    return created;
  });
}

export async function patchPageStatus(
  id: string,
  patch: { status?: PageStatus; indexing?: IndexingStatus }
): Promise<SeoPageRecord> {
  return enqueueWrite(async () => {
    const store = await ensureStoreFile();
    const idx = store.pages.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Page not found');
    const updated: SeoPageRecord = {
      ...store.pages[idx],
      status: patch.status ?? store.pages[idx].status,
      indexing: patch.indexing ?? store.pages[idx].indexing,
      updatedAt: new Date().toISOString(),
    };
    const nextPages = [...store.pages];
    nextPages[idx] = updated;
    await writeStoreAtomic({ ...store, pages: nextPages });
    return updated;
  });
}

export async function deleteSeoPage(id: string): Promise<void> {
  return enqueueWrite(async () => {
    const store = await ensureStoreFile();
    const nextPages = store.pages.filter((p) => p.id !== id);
    if (nextPages.length === store.pages.length) {
      throw new Error('Page not found');
    }
    await writeStoreAtomic({ ...store, pages: nextPages });
  });
}

export async function addEnquiry(
  input: Omit<EnquiryRecord, 'id' | 'createdAt'>
): Promise<EnquiryRecord> {
  return enqueueWrite(async () => {
    const store = await ensureStoreFile();
    const record: EnquiryRecord = {
      id: `enq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: input.name.trim().slice(0, 80),
      phone: input.phone.trim().slice(0, 30),
      email: input.email.trim().slice(0, 120),
      preferredLocality: input.preferredLocality.trim().slice(0, 100),
      budgetRange: input.budgetRange.trim().slice(0, 60),
      sourceSlug: input.sourceSlug.trim().slice(0, 100),
      notes: input.notes.trim().slice(0, 400),
      createdAt: new Date().toISOString(),
    };
    await writeStoreAtomic({
      ...store,
      enquiries: [record, ...store.enquiries],
    });
    return record;
  });
}

export async function bulkGenerateSeoPages(
  items: Array<{ keyword: string; city?: string; intent?: SearchIntent; status?: PageStatus }>
): Promise<{ created: SeoPageRecord[]; skipped: string[] }> {
  return enqueueWrite(async () => {
    const store = await ensureStoreFile();
    const brand = store.config.brandName || 'BrickLedger';
    const existingSlugs = new Set(store.pages.map((p) => p.slug));
    const created: SeoPageRecord[] = [];
    const skipped: string[] = [];

    for (const rawItem of items) {
      const kw = rawItem.keyword.trim();
      if (!kw) continue;
      const slug = normalizeSlug(kw);
      if (!isValidSlug(slug) || existingSlugs.has(slug)) {
        skipped.push(kw);
        continue;
      }
      existingSlugs.add(slug);
      const city = rawItem.city?.trim() || inferCityFromKeyword(kw);
      const intent = rawItem.intent || inferIntentFromKeyword(kw, brand);
      const record = buildStructuredSeoPage({
        primaryKeyword: kw,
        slug,
        city,
        intent,
        status: rawItem.status || 'live',
        indexing: 'index',
        existingPages: [...created, ...store.pages],
        brand,
      });
      created.push(record);
    }

    if (created.length > 0) {
      await writeStoreAtomic({
        ...store,
        pages: [...created, ...store.pages],
      });
    }

    return { created, skipped };
  });
}

function clampMetaTitle(raw: string, brand: string): string {
  const suffix = ` | ${brand}`;
  const clean = raw.trim();
  const base = clean.endsWith(suffix)
    ? clean.slice(0, clean.length - suffix.length).trim()
    : clean.replace(/\s*\|\s*[^|]+$/, '').trim();
  const maxBase = 60 - suffix.length;
  const trimmedBase = base.length > maxBase ? base.slice(0, maxBase).trim() : base;
  return `${trimmedBase}${suffix}`;
}

function clampMetaDescription(raw: string, primaryKeyword: string): string {
  let clean = raw.trim();
  if (!clean.toLowerCase().includes(primaryKeyword.toLowerCase())) {
    clean = `${primaryKeyword}: ${clean}`;
  }
  if (clean.length > 160) {
    clean = `${clean.slice(0, 157).trim()}...`;
  }
  if (clean.length < 130) {
    clean = `${clean} Book a free site visit today.`.slice(0, 160);
  }
  return clean;
}

function inferCityFromKeyword(keyword: string): string {
  const lower = keyword.toLowerCase();
  const knownCities = [
    ['dombivli', 'Dombivli'],
    ['thane', 'Thane'],
    ['kharghar', 'Navi Mumbai'],
    ['panvel', 'Panvel'],
    ['ulwe', 'Navi Mumbai'],
    ['vashi', 'Navi Mumbai'],
    ['airoli', 'Navi Mumbai'],
    ['baner', 'Pune'],
    ['wakad', 'Pune'],
    ['hinjewadi', 'Pune'],
    ['kharadi', 'Pune'],
    ['pune', 'Pune'],
    ['mira road', 'Mira-Bhayandar'],
    ['borivali', 'Mumbai'],
    ['kandivali', 'Mumbai'],
    ['dadar', 'Mumbai'],
    ['andheri', 'Mumbai'],
    ['bandra', 'Mumbai'],
    ['mulund', 'Mumbai'],
    ['mumbai', 'Mumbai'],
    ['kalyan', 'Kalyan'],
    ['badlapur', 'Badlapur'],
  ] as const;
  for (const [needle, city] of knownCities) {
    if (lower.includes(needle)) return city;
  }
  return 'MMR & Pune';
}

function inferIntentFromKeyword(keyword: string, brand: string): SearchIntent {
  const lower = keyword.toLowerCase();
  if (lower.includes(brand.toLowerCase())) return 'navigational';
  if (
    lower.includes('rera') ||
    lower.includes('stamp duty') ||
    lower.includes('loan') ||
    lower.includes('guide') ||
    lower.includes('check') ||
    lower.includes('checklist') ||
    lower.includes('calculator')
  ) {
    return 'informational';
  }
  return 'locality';
}

function selectHeroImage(city: string, slug: string): { src: string; alt: string } {
  const key = `${city} ${slug}`.toLowerCase();
  if (key.includes('dombivli') || key.includes('kalyan') || key.includes('badlapur')) {
    return {
      src: '/images/2-bhk-flats-dombivli-east-township.webp',
      alt: `${city} residential apartment towers and landscaped avenue`,
    };
  }
  if (key.includes('thane') || key.includes('mulund')) {
    return {
      src: '/images/flats-in-thane-west-lakefront-towers.webp',
      alt: `${city} contemporary residential towers near lake and green hills`,
    };
  }
  if (key.includes('kharghar') || key.includes('panvel') || key.includes('navi mumbai')) {
    return {
      src: '/images/ready-to-move-flats-kharghar-navi-mumbai.webp',
      alt: `${city} planned residential boulevard and apartment complexes`,
    };
  }
  if (key.includes('pune') || key.includes('baner') || key.includes('interior')) {
    return {
      src: '/images/2-bhk-apartment-living-room-interior.webp',
      alt: `${city} sunlit modern apartment living room interior`,
    };
  }
  return {
    src: '/images/brickledger-residential-skyline-hero.webp',
    alt: `${city} modern residential skyline at golden hour`,
  };
}

function buildStructuredSeoPage(opts: {
  primaryKeyword: string;
  slug: string;
  city: string;
  intent: SearchIntent;
  relatedKeywords?: string[];
  metaTitle?: string;
  metaDescription?: string;
  h1?: string;
  pageName?: string;
  directAnswer?: string;
  status: PageStatus;
  indexing: IndexingStatus;
  internalLinks?: SeoPageRecord['internalLinks'];
  existingPages: SeoPageRecord[];
  brand: string;
}): SeoPageRecord {
  const now = new Date().toISOString();
  const { primaryKeyword, slug, city, intent, brand } = opts;
  const hero = selectHeroImage(city, slug);

  // Deterministic variation hash so batch-created pages remain distinct in structure and copy
  let hash = 0;
  for (let i = 0; i < slug.length; i += 1) {
    hash = (hash * 31 + slug.charCodeAt(i)) % 100000;
  }

  const baseRate = 7800 + (hash % 11) * 750;
  const lowBudget = Math.round((baseRate * 620) / 100000);
  const highBudget = Math.round(((baseRate + 2400) * 760) / 100000);

  const defaultRelated = [
    `${primaryKeyword} price list`,
    `${city} RERA approved projects`,
    `${primaryKeyword} connectivity & station access`,
    `${city} ready possession vs under construction`,
  ];

  const metaTitle = clampMetaTitle(
    opts.metaTitle || `${primaryKeyword}: Price & Guide | ${brand}`,
    brand
  );
  const metaDescription = clampMetaDescription(
    opts.metaDescription ||
      `Compare ${primaryKeyword} with verified ${city} price bands, micro-location access, RERA records, and floor sizes. Book a free site visit today.`,
    primaryKeyword
  );

  const autoLinks = opts.existingPages
    .filter((p) => p.status === 'live' && p.indexing === 'index' && p.slug !== slug)
    .sort((a, b) => (a.city === city ? -1 : 1) - (b.city === city ? -1 : 1))
    .slice(0, 3)
    .map((p) => ({
      slug: p.slug,
      anchorText: `${p.primaryKeyword} guide`,
      context: `Compare ${p.city} rates, RERA rules, and project timelines.`,
    }));

  return {
    id: `page-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    pageName: (opts.pageName || opts.h1 || primaryKeyword).trim(),
    slug,
    city,
    intent,
    primaryKeyword,
    relatedKeywords:
      opts.relatedKeywords && opts.relatedKeywords.length > 0
        ? opts.relatedKeywords
        : defaultRelated,
    metaTitle,
    metaDescription,
    h1: (opts.h1 || primaryKeyword).trim(),
    directAnswer:
      opts.directAnswer ||
      `${primaryKeyword} in ${city} currently spans Rs ${lowBudget} Lakhs to Rs ${highBudget} Lakhs depending on micro-pocket proximity to rail or metro transit, carpet efficiency, and ready-to-move Occupation Certificate (OC) status. Evaluating cost strictly on MahaRERA carpet area ensures apples-to-apples comparisons across towers.`,
    heroImage: hero.src,
    heroImageAlt: hero.alt,
    priceIntro: `Local rates for ${primaryKeyword} vary between established central nodes near transit hubs and newer gated townships on arterial growth roads.`,
    priceBands: [
      {
        microMarket: `${city} Central / Transit Core`,
        ratePerSqFt: `Rs ${(baseRate + 1600).toLocaleString('en-IN')} – ${(baseRate + 2900).toLocaleString('en-IN')}`,
        typicalBudget: `Rs ${lowBudget + 12}L – ${highBudget}L`,
        carpetRange: '620 – 780 sq.ft.',
      },
      {
        microMarket: `${city} Growth Corridor & Townships`,
        ratePerSqFt: `Rs ${baseRate.toLocaleString('en-IN')} – ${(baseRate + 1300).toLocaleString('en-IN')}`,
        typicalBudget: `Rs ${lowBudget}L – ${highBudget - 8}L`,
        carpetRange: '605 – 745 sq.ft.',
      },
    ],
    projectsIntro: `Verified residential options matching ${primaryKeyword} with clear MahaRERA documentation and bank APF approvals.`,
    topProjects: [
      {
        name: `${city} Transit Residency`,
        developer: 'Verified Local Cluster',
        microLocation: `Central ${city}`,
        configuration: primaryKeyword,
        priceRange: `Rs ${lowBudget + 6}L – ${highBudget}L`,
        carpetArea: '640 – 760 sq.ft.',
        reraId: `P517000${String(10000 + (hash % 89999))}`,
        possessionStatus: 'Ready & Select Ongoing Wings',
      },
      {
        name: `${city} Greenview Enclave`,
        developer: 'Township Cluster',
        microLocation: `${city} Arterial Road`,
        configuration: primaryKeyword,
        priceRange: `Rs ${lowBudget}L – ${lowBudget + 16}L`,
        carpetArea: '610 – 715 sq.ft.',
        reraId: `P517000${String(20000 + ((hash * 3) % 79999))}`,
        possessionStatus: 'Phased Possession 2027',
      },
    ],
    connectivityIntro: `Commute efficiency in ${city} shapes both daily quality of life and long-term resale liquidity.`,
    connectivityPoints: [
      `Suburban Rail & Metro Access: Check walking or feeder-auto distance to the primary ${city} station.`,
      `Highway & Arterial Links: Direct connectivity toward employment hubs reduces peak-hour commute time.`,
      `Social Ecosystem: Established schools, multi-specialty hospitals, and daily retail within a 15-minute radius.`,
    ],
    amenitiesIntro: `Compare long-term society maintenance alongside headline clubhouse features in ${city}.`,
    amenitiesList: [
      'Covered stilt or podium car parking verified in allotment letter',
      'Solar water heating, rainwater harvesting, and STP water recycling',
      'Multi-purpose fitness zone, walking track, and 24x7 gated security',
    ],
    reraSummary: `Verify MahaRERA registration, QPR slab updates, and Occupation Certificate timelines before paying a booking amount for ${primaryKeyword}.`,
    reraChecklist: [
      'Inspect MahaRERA Form 1, 2, 3 and recent QPR filings',
      'Verify pure RERA carpet area separate from dry balconies or decks',
      'Confirm 5% GST vs zero-GST OC applicability in the written cost sheet',
    ],
    faqs: [
      {
        question: `What is the typical budget needed for ${primaryKeyword}?`,
        answer: `Most buyers budget between Rs ${lowBudget} Lakhs and Rs ${highBudget} Lakhs depending on tower location in ${city}, floor rise, and covered parking.`,
      },
      {
        question: `How can I verify RERA approval before booking in ${city}?`,
        answer: `Enter the project's 12-character P-number on the official MahaRERA portal to confirm sanctioned floors, revised completion dates, and zero litigation blocks.`,
      },
    ],
    internalLinks: opts.internalLinks && opts.internalLinks.length > 0 ? opts.internalLinks : autoLinks,
    ctaHeadline: `Book a Free ${city} Site Visit`,
    ctaCopy: `Get verified floor plans, carpet-area comparisons, and all-inclusive cost sheets for ${primaryKeyword}.`,
    status: opts.status,
    indexing: opts.indexing,
    updatedAt: now,
    createdAt: now,
  };
}
